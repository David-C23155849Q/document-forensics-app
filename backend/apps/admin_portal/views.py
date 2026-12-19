from xml.sax.saxutils import escape
from functools import wraps

from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.views.decorators.http import require_POST

from apps.accounts.models import User, StudentProfile, LecturerProfile
from apps.audit.models import AuditLog
from apps.audit.services import log_action

# pdf stuff
from django.contrib.staticfiles import finders
from reportlab.platypus import Image as PDFImage
from io import BytesIO

from django.http import HttpResponse

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)


def admin_required(view_func):
    """Restrict portal access to administrator accounts."""

    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated:
            return redirect("admin_portal:login")

        if (
            request.user.role != User.Role.ADMIN
            or not request.user.is_active
            or request.user.is_deleted
        ):
            messages.error(
                request,
                "You are not authorised to access this portal."
            )
            return redirect("admin_portal:login")

        return view_func(request, *args, **kwargs)

    return wrapper


def admin_login(request):
    """Authenticate administrators using Django sessions."""

    if request.user.is_authenticated:
        if (
            request.user.role == User.Role.ADMIN
            and request.user.is_active
            and not request.user.is_deleted
        ):
            return redirect("admin_portal:dashboard")

    if request.method == "POST":
        username = request.POST.get("username", "").strip()
        password = request.POST.get("password", "")

        user = authenticate(
            request,
            username=username,
            password=password,
        )

        if (
            user is not None
            and user.role == User.Role.ADMIN
            and user.is_active
            and not user.is_deleted
        ):
            login(request, user)
            return redirect("admin_portal:dashboard")

        messages.error(request, "Invalid administrator credentials.")

    return render(request, "admin_portal/login.html")


@login_required(login_url="admin_portal:login")
@admin_required
def admin_dashboard(request):
    """Display the administration overview."""

    context = {
        "total_users": User.objects.filter(is_deleted=False).count(),
        "total_students": User.objects.filter(
            role=User.Role.STUDENT,
            is_deleted=False,
        ).count(),
        "total_lecturers": User.objects.filter(
            role=User.Role.LECTURER,
            is_deleted=False,
        ).count(),
        "total_admins": User.objects.filter(
            role=User.Role.ADMIN,
            is_deleted=False,
        ).count(),
        "active_users": User.objects.filter(
            is_active=True,
            is_deleted=False,
        ).count(),
        "inactive_users": User.objects.filter(
            is_active=False,
            is_deleted=False,
        ).count(),
        "recent_audit_logs": AuditLog.objects.select_related("user")[:10],
    }

    return render(request, "admin_portal/dashboard.html", context)


def _get_filtered_users(request):
    """Return the user queryset filtered using directory parameters."""

    users = User.objects.filter(
        is_deleted=False
    ).select_related(
        "student_profile",
        "lecturer_profile",
    ).order_by("-date_joined")

    search_query = request.GET.get("q", "").strip()
    selected_role = request.GET.get("role", "").strip()
    selected_status = request.GET.get("status", "").strip()

    if search_query:
        users = users.filter(
            Q(username__icontains=search_query)
            | Q(first_name__icontains=search_query)
            | Q(last_name__icontains=search_query)
            | Q(email__icontains=search_query)
            | Q(student_profile__student_number__icontains=search_query)
            | Q(lecturer_profile__staff_number__icontains=search_query)
        )

    if selected_role in User.Role.values:
        users = users.filter(role=selected_role)

    if selected_status == "active":
        users = users.filter(is_active=True)
    elif selected_status == "inactive":
        users = users.filter(is_active=False)

    return users, search_query, selected_role, selected_status

@login_required(login_url="admin_portal:login")
@admin_required
def admin_users(request):
    """List, search and filter registered accounts."""

    users, search_query, selected_role, selected_status = (
        _get_filtered_users(request)
    )

    context = {
        "users": users,
        "total_users": User.objects.filter(is_deleted=False).count(),
        "search_query": search_query,
        "selected_role": selected_role,
        "selected_status": selected_status,
        "roles": User.Role.choices,
    }

    return render(request, "admin_portal/users.html", context)

@login_required(login_url="admin_portal:login")
@admin_required
def admin_users_pdf(request):
    """Export the currently filtered user directory as a PDF."""

    users, search_query, selected_role, selected_status = (
        _get_filtered_users(request)
    )

    buffer = BytesIO()

    page_width, page_height = landscape(A4)

    document = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        rightMargin=12 * mm,
        leftMargin=12 * mm,
        topMargin=17 * mm,
        bottomMargin=18 * mm,
        title="DocuSphere User Directory",
        author="DocuSphere Administration",
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=19,
        leading=23,
        textColor=colors.HexColor("#25245f"),
        alignment=TA_LEFT,
        spaceAfter=5,
    )

    subtitle_style = ParagraphStyle(
        "ReportSubtitle",
        parent=styles["Normal"],
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#718096"),
        spaceAfter=12,
    )

    cell_style = ParagraphStyle(
        "TableCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7,
        leading=9,
        textColor=colors.HexColor("#344054"),
    )

    header_style = ParagraphStyle(
        "TableHeader",
        parent=cell_style,
        fontName="Helvetica-Bold",
        fontSize=7,
        textColor=colors.white,
    )

    story = []

    generated_at = timezone.localtime(timezone.now())

    # --------------------------------------------------
    # PDF HEADER WITH DOCUSPHERE LOGO
    # --------------------------------------------------

    logo_path = finders.find("images/docusphere-logo.png")

    if logo_path:
        logo = PDFImage(logo_path, width=25 * mm, height=25 * mm)
        logo.hAlign = "LEFT"

        header_title = [
            Paragraph("DocuSphere", title_style),
            Paragraph(
                "USER DIRECTORY REPORT",
                ParagraphStyle(
                    "ReportLabel",
                    parent=subtitle_style,
                    fontName="Helvetica-Bold",
                    textColor=colors.HexColor("#6259cb"),
                ),
            ),
        ]

        header_table = Table(
            [[logo, header_title]],
            colWidths=[32 * mm, 230 * mm],
        )

        header_table.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ]))

        story.append(header_table)

    else:
        story.append(Paragraph("DocuSphere", title_style))
        story.append(Paragraph("USER DIRECTORY REPORT", subtitle_style))

    story.append(Spacer(1, 4 * mm))


    story.append(
        Paragraph(
            f"Generated: {generated_at.strftime('%d %B %Y, %H:%M')}",
            subtitle_style,
        )
    )

    role_labels = dict(User.Role.choices)

    filter_parts = []

    if search_query:
        filter_parts.append(f"Search: {search_query}")

    if selected_role in role_labels:
        filter_parts.append(
            f"Role: {role_labels[selected_role]}"
        )

    if selected_status in ("active", "inactive"):
        filter_parts.append(
            f"Status: {selected_status.capitalize()}"
        )

    filter_description = (
        " | ".join(filter_parts)
        if filter_parts
        else "No filters applied"
    )

    story.append(
        Paragraph(
            f"<b>Applied filters:</b> {escape(filter_description)}",
            subtitle_style,
        )
    )

    story.append(
        Paragraph(
            f"<b>Total matching accounts:</b> {users.count()}",
            subtitle_style,
        )
    )

    story.append(Spacer(1, 5 * mm))

    headers = [
        "FULL NAME",
        "USERNAME",
        "EMAIL",
        "ROLE",
        "IDENTIFICATION",
        "STATUS",
        "DATE JOINED",
    ]

    table_data = [
        [Paragraph(heading, header_style) for heading in headers]
    ]

    for account in users:
        if account.first_name or account.last_name:
            full_name = (
                f"{account.first_name} {account.last_name}"
            ).strip()
        else:
            full_name = account.username

        identification = "—"

        if account.role == User.Role.STUDENT:
            profile = getattr(account, "student_profile", None)
            if profile:
                identification = profile.student_number or "—"

        elif account.role == User.Role.LECTURER:
            profile = getattr(account, "lecturer_profile", None)
            if profile:
                identification = profile.staff_number or "—"

        status = "Active" if account.is_active else "Inactive"

        row = [
            full_name,
            account.username,
            account.email or "—",
            account.get_role_display(),
            identification,
            status,
            account.date_joined.strftime("%d %b %Y"),
        ]

        table_data.append([
            Paragraph(escape(str(value)), cell_style)
            for value in row
        ])

    column_widths = [
        42 * mm,
        34 * mm,
        60 * mm,
        35 * mm,
        37 * mm,
        30 * mm,
        35 * mm,
    ]

    user_table = Table(
        table_data,
        colWidths=column_widths,
        repeatRows=1,
        hAlign="LEFT",
    )

    user_table.setStyle(
        TableStyle([
            (
                "BACKGROUND",
                (0, 0),
                (-1, 0),
                colors.HexColor("#35316f"),
            ),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 7),
            ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            (
                "LINEBELOW",
                (0, 0),
                (-1, 0),
                1,
                colors.HexColor("#25245f"),
            ),
            (
                "LINEBELOW",
                (0, 1),
                (-1, -1),
                0.4,
                colors.HexColor("#e7eaf0"),
            ),
            (
                "ROWBACKGROUNDS",
                (0, 1),
                (-1, -1),
                [
                    colors.white,
                    colors.HexColor("#f7f8fc"),
                ],
            ),
        ])
    )

    story.append(user_table)

    def add_page_number(canvas, doc):
        canvas.saveState()

        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#8993a5"))

        canvas.drawString(
            12 * mm,
            9 * mm,
            "DocuSphere Administration | Confidential",
        )

        canvas.drawRightString(
            page_width - 12 * mm,
            9 * mm,
            f"Page {doc.page}",
        )

        canvas.restoreState()

    document.build(
        story,
        onFirstPage=add_page_number,
        onLaterPages=add_page_number,
    )

    pdf = buffer.getvalue()
    buffer.close()

    response = HttpResponse(
        pdf,
        content_type="application/pdf",
    )

    response["Content-Disposition"] = (
        f'attachment; filename="docusphere-user-directory-'
        f'{generated_at.strftime("%Y%m%d-%H%M")}.pdf"'
    )

    return response


@login_required(login_url="admin_portal:login")
@admin_required
def admin_user_detail(request, user_id):
    """Display detailed information about an account."""

    account = get_object_or_404(
        User.objects.select_related(
            "student_profile",
            "lecturer_profile",
        ),
        id=user_id,
        is_deleted=False,
    )

    context = {
        "account": account,
        "student_profile": getattr(account, "student_profile", None),
        "lecturer_profile": getattr(account, "lecturer_profile", None),
    }

    return render(
        request,
        "admin_portal/user_detail.html",
        context,
    )


@login_required(login_url="admin_portal:login")
@admin_required
def admin_user_pdf(request, user_id):
    """Export the profile of one specific user as a PDF."""

    account = get_object_or_404(
        User.objects.select_related(
            "student_profile",
            "lecturer_profile",
        ),
        id=user_id,
        is_deleted=False,
    )

    buffer = BytesIO()
    page_width, page_height = A4

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=20 * mm,
        leftMargin=20 * mm,
        topMargin=20 * mm,
        bottomMargin=22 * mm,
        title=f"DocuSphere Account Report - {account.username}",
        author="DocuSphere Administration",
    )

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "IndividualReportTitle",
        parent=styles["Title"],
        fontName="Helvetica-Bold",
        fontSize=19,
        leading=23,
        textColor=colors.HexColor("#25245f"),
        alignment=TA_LEFT,
        spaceAfter=5,
    )

    subtitle_style = ParagraphStyle(
        "IndividualReportSubtitle",
        parent=styles["Normal"],
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#718096"),
    )

    label_style = ParagraphStyle(
        "ProfileLabel",
        parent=styles["Normal"],
        fontName="Helvetica-Bold",
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#667085"),
    )

    value_style = ParagraphStyle(
        "ProfileValue",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=colors.HexColor("#26354b"),
    )

    story = []

    generated_at = timezone.localtime(timezone.now())

    # --------------------------------------------------
    # DOCUSPHERE HEADER AND LOGO
    # --------------------------------------------------

    logo_path = finders.find("images/docusphere-logo.png")

    header_title = [
        Paragraph("DocuSphere", title_style),
        Paragraph(
            "INDIVIDUAL ACCOUNT REPORT",
            ParagraphStyle(
                "IndividualReportLabel",
                parent=subtitle_style,
                fontName="Helvetica-Bold",
                textColor=colors.HexColor("#6259cb"),
            ),
        ),
    ]

    if logo_path:
        logo = PDFImage(
            logo_path,
            width=23 * mm,
            height=23 * mm,
        )

        header_table = Table(
            [[logo, header_title]],
            colWidths=[30 * mm, 145 * mm],
        )

        header_table.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ]))

        story.append(header_table)

    else:
        story.extend(header_title)

    story.append(Spacer(1, 5 * mm))

    story.append(
        Paragraph(
            f"Generated: {generated_at.strftime('%d %B %Y, %H:%M')}",
            subtitle_style,
        )
    )

    story.append(Spacer(1, 7 * mm))

    # --------------------------------------------------
    # ACCOUNT IDENTITY
    # --------------------------------------------------

    full_name = (
        f"{account.first_name} {account.last_name}"
    ).strip() or account.username

    story.append(
        Paragraph(
            escape(full_name),
            ParagraphStyle(
                "AccountName",
                parent=styles["Heading1"],
                fontName="Helvetica-Bold",
                fontSize=17,
                textColor=colors.HexColor("#25245f"),
                spaceAfter=4,
            ),
        )
    )

    story.append(
        Paragraph(
            f"@{escape(account.username)}",
            subtitle_style,
        )
    )

    story.append(Spacer(1, 6 * mm))

    # --------------------------------------------------
    # ACCOUNT INFORMATION
    # --------------------------------------------------

    profile_rows = [
        ("ACCOUNT ID", f"#{account.id}"),
        ("FIRST NAME", account.first_name or "—"),
        ("LAST NAME", account.last_name or "—"),
        ("USERNAME", account.username),
        ("EMAIL ADDRESS", account.email or "No email provided"),
        ("ACCOUNT ROLE", account.get_role_display()),
        (
            "ACCOUNT STATUS",
            "Active" if account.is_active else "Inactive",
        ),
        (
            "DATE JOINED",
            timezone.localtime(
                account.date_joined
            ).strftime("%d %B %Y"),
        ),
        (
            "REGISTRATION TIME",
            timezone.localtime(
                account.date_joined
            ).strftime("%H:%M"),
        ),
        (
            "LAST LOGIN",
            timezone.localtime(
                account.last_login
            ).strftime("%d %B %Y, %H:%M")
            if account.last_login else "Never",
        ),
    ]

    # Add student-specific information.
    if account.role == User.Role.STUDENT:
        profile = getattr(account, "student_profile", None)

        profile_rows.extend([
            (
                "STUDENT NUMBER",
                profile.student_number if profile else "—",
            ),
            (
                "PROGRAMME",
                profile.programme if profile else "—",
            ),
            (
                "DEPARTMENT",
                profile.department if profile else "—",
            ),
        ])

    # Add lecturer-specific information.
    elif account.role == User.Role.LECTURER:
        profile = getattr(account, "lecturer_profile", None)

        profile_rows.extend([
            (
                "STAFF NUMBER",
                profile.staff_number if profile else "—",
            ),
            (
                "DEPARTMENT",
                profile.department if profile else "—",
            ),
        ])

    elif account.role == User.Role.ADMIN:
        profile_rows.append(
            ("ACCESS LEVEL", "System Administrator")
        )

    profile_data = [
        [
            Paragraph(escape(label), label_style),
            Paragraph(escape(str(value)), value_style),
        ]
        for label, value in profile_rows
    ]

    profile_table = Table(
        profile_data,
        colWidths=[55 * mm, 115 * mm],
        hAlign="LEFT",
    )

    profile_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), colors.white),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 11),
        ("RIGHTPADDING", (0, 0), (-1, -1), 11),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        (
            "ROWBACKGROUNDS",
            (0, 0),
            (-1, -1),
            [
                colors.HexColor("#f7f8fc"),
                colors.white,
            ],
        ),
        (
            "LINEBELOW",
            (0, 0),
            (-1, -1),
            0.4,
            colors.HexColor("#e7eaf0"),
        ),
        (
            "BOX",
            (0, 0),
            (-1, -1),
            0.6,
            colors.HexColor("#e7eaf0"),
        ),
    ]))

    story.append(profile_table)
    story.append(Spacer(1, 10 * mm))

    # --------------------------------------------------
    # CONFIDENTIALITY NOTICE
    # --------------------------------------------------

    story.append(
        Paragraph(
            "<b>Confidentiality Notice</b><br/>"
            "This document contains account information intended "
            "for authorised DocuSphere administration purposes. "
            "Handle and distribute it appropriately.",
            ParagraphStyle(
                "ConfidentialityNotice",
                parent=styles["Normal"],
                fontSize=8,
                leading=12,
                textColor=colors.HexColor("#718096"),
                backColor=colors.HexColor("#f5f6fb"),
                borderColor=colors.HexColor("#e4e7f0"),
                borderWidth=0.5,
                borderPadding=9,
            ),
        )
    )

    # --------------------------------------------------
    # FOOTER
    # --------------------------------------------------

    def add_page_number(canvas, doc):
        canvas.saveState()

        canvas.setFont("Helvetica", 8)
        canvas.setFillColor(colors.HexColor("#8993a5"))

        canvas.drawString(
            20 * mm,
            12 * mm,
            "DocuSphere Administration | Confidential",
        )

        canvas.drawRightString(
            page_width - 20 * mm,
            12 * mm,
            f"Page {doc.page}",
        )

        canvas.restoreState()

    document.build(
        story,
        onFirstPage=add_page_number,
        onLaterPages=add_page_number,
    )

    pdf = buffer.getvalue()
    buffer.close()

    safe_username = "".join(
        character for character in account.username
        if character.isalnum() or character in ("-", "_")
    )

    response = HttpResponse(
        pdf,
        content_type="application/pdf",
    )

    response["Content-Disposition"] = (
        f'attachment; filename="docusphere-user-{safe_username}.pdf"'
    )

    return response


@login_required(login_url="admin_portal:login")
@admin_required
def admin_create_user(request):
    """Create a user and the appropriate role-specific profile."""

    if request.method == "GET":
        return render(
            request,
            "admin_portal/create_user.html",
            {"roles": User.Role.choices},
        )

    username = request.POST.get("username", "").strip()
    email = request.POST.get("email", "").strip()
    first_name = request.POST.get("first_name", "").strip()
    last_name = request.POST.get("last_name", "").strip()
    role = request.POST.get("role", "").strip()

    password = request.POST.get("password", "")
    confirm_password = request.POST.get("confirm_password", "")

    student_number = request.POST.get("student_number", "").strip()
    staff_number = request.POST.get("staff_number", "").strip()

    programme = request.POST.get("programme", "").strip()
    student_department = request.POST.get("student_department", "").strip()
    lecturer_department = request.POST.get("lecturer_department", "").strip()

    if not username or not password:
        messages.error(request, "Username and password are required.")
        return redirect("admin_portal:create-user")

    if role not in User.Role.values:
        messages.error(request, "Please select a valid account role.")
        return redirect("admin_portal:create-user")

    if User.objects.filter(username__iexact=username).exists():
        messages.error(request, "That username is already registered.")
        return redirect("admin_portal:create-user")

    if email and User.objects.filter(email__iexact=email).exists():
        messages.error(request, "That email address is already registered.")
        return redirect("admin_portal:create-user")

    if password != confirm_password:
        messages.error(request, "The passwords do not match.")
        return redirect("admin_portal:create-user")

    if role == User.Role.STUDENT:
        if not student_number:
            messages.error(request, "Student number is required.")
            return redirect("admin_portal:create-user")

        if StudentProfile.objects.filter(
            student_number=student_number
        ).exists():
            messages.error(request, "That student number is already registered.")
            return redirect("admin_portal:create-user")

    if role == User.Role.LECTURER:
        if not staff_number:
            messages.error(request, "Staff number is required.")
            return redirect("admin_portal:create-user")

        if LecturerProfile.objects.filter(
            staff_number=staff_number
        ).exists():
            messages.error(request, "That staff number is already registered.")
            return redirect("admin_portal:create-user")

    candidate = User(
        username=username,
        email=email,
        first_name=first_name,
        last_name=last_name,
        role=role,
    )

    try:
        validate_password(password, user=candidate)
    except ValidationError as error:
        for message in error.messages:
            messages.error(request, message)
        return redirect("admin_portal:create-user")

    try:
        with transaction.atomic():
            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name,
                role=role,
            )

            if role == User.Role.STUDENT:
                StudentProfile.objects.create(
                    user=user,
                    student_number=student_number,
                    programme=programme,
                    department=student_department,
                )

            elif role == User.Role.LECTURER:
                LecturerProfile.objects.create(
                    user=user,
                    staff_number=staff_number,
                    department=lecturer_department,
                )

            log_action(
                request.user,
                "account.created",
                obj=user,
                request=request,
                metadata={"role": role},
            )

        messages.success(
            request,
            f"Account for {username} was created successfully."
        )

    except IntegrityError:
        messages.error(
            request,
            "The account could not be created because some information "
            "is already registered."
        )
        return redirect("admin_portal:create-user")

    return redirect("admin_portal:users")



@login_required(login_url="admin_portal:login")
@admin_required
def admin_edit_user(request, user_id):
    """Edit account details and role-specific profile information."""

    account = get_object_or_404(
        User.objects.select_related(
            "student_profile",
            "lecturer_profile",
        ),
        id=user_id,
        is_deleted=False,
    )

    student_profile = getattr(account, "student_profile", None)
    lecturer_profile = getattr(account, "lecturer_profile", None)

    if request.method == "POST":
        email = request.POST.get("email", "").strip()
        first_name = request.POST.get("first_name", "").strip()
        last_name = request.POST.get("last_name", "").strip()

        student_number = request.POST.get("student_number", "").strip()
        programme = request.POST.get("programme", "").strip()
        student_department = request.POST.get(
            "student_department", ""
        ).strip()

        staff_number = request.POST.get("staff_number", "").strip()
        lecturer_department = request.POST.get(
            "lecturer_department", ""
        ).strip()

        if email and User.objects.filter(
            email__iexact=email
        ).exclude(id=account.id).exists():
            messages.error(request, "That email address is already registered.")
            return redirect("admin_portal:edit-user", user_id=account.id)

        if account.role == User.Role.STUDENT:
            if not student_number:
                messages.error(request, "Student number is required.")
                return redirect("admin_portal:edit-user", user_id=account.id)

            duplicate = StudentProfile.objects.filter(
                student_number=student_number
            ).exclude(
                user=account
            )

            if duplicate.exists():
                messages.error(request, "That student number is already registered.")
                return redirect("admin_portal:edit-user", user_id=account.id)

        elif account.role == User.Role.LECTURER:
            if not staff_number:
                messages.error(request, "Staff number is required.")
                return redirect("admin_portal:edit-user", user_id=account.id)

            duplicate = LecturerProfile.objects.filter(
                staff_number=staff_number
            ).exclude(
                user=account
            )

            if duplicate.exists():
                messages.error(request, "That staff number is already registered.")
                return redirect("admin_portal:edit-user", user_id=account.id)

        old_values = {
            "email": account.email,
            "first_name": account.first_name,
            "last_name": account.last_name,
        }

        try:
            with transaction.atomic():
                account.email = email
                account.first_name = first_name
                account.last_name = last_name

                account.save(update_fields=[
                    "email",
                    "first_name",
                    "last_name",
                ])

                if account.role == User.Role.STUDENT:
                    if student_profile:
                        student_profile.student_number = student_number
                        student_profile.programme = programme
                        student_profile.department = student_department
                        student_profile.save()
                    else:
                        StudentProfile.objects.create(
                            user=account,
                            student_number=student_number,
                            programme=programme,
                            department=student_department,
                        )

                elif account.role == User.Role.LECTURER:
                    if lecturer_profile:
                        lecturer_profile.staff_number = staff_number
                        lecturer_profile.department = lecturer_department
                        lecturer_profile.save()
                    else:
                        LecturerProfile.objects.create(
                            user=account,
                            staff_number=staff_number,
                            department=lecturer_department,
                        )

                log_action(
                    request.user,
                    "account.updated",
                    obj=account,
                    request=request,
                    metadata={
                        "before": old_values,
                        "after": {
                            "email": email,
                            "first_name": first_name,
                            "last_name": last_name,
                            "student_number": (
                                student_number
                                if account.role == User.Role.STUDENT
                                else None
                            ),
                            "staff_number": (
                                staff_number
                                if account.role == User.Role.LECTURER
                                else None
                            ),
                        },
                    },
                )

        except IntegrityError:
            messages.error(
                request,
                "The account could not be updated because some information "
                "is already registered."
            )
            return redirect("admin_portal:edit-user", user_id=account.id)

        messages.success(
            request,
            f"Account {account.username} was updated successfully."
        )
        return redirect("admin_portal:users")

    return render(
        request,
        "admin_portal/edit_user.html",
        {
            "account": account,
            "student_profile": student_profile,
            "lecturer_profile": lecturer_profile,
        },
    )


def _is_last_active_admin(user):
    """Determine whether an account is the last active administrator."""

    if user.role != User.Role.ADMIN or not user.is_active:
        return False

    active_admin_count = User.objects.filter(
        role=User.Role.ADMIN,
        is_active=True,
        is_deleted=False,
    ).count()

    return active_admin_count <= 1


@require_POST
@login_required(login_url="admin_portal:login")
@admin_required
def admin_deactivate_user(request, user_id):
    """Deactivate an account without deleting its records."""

    account = get_object_or_404(
        User,
        id=user_id,
        is_deleted=False,
    )

    if account.id == request.user.id:
        messages.error(request, "You cannot deactivate your own account.")
        return redirect("admin_portal:users")

    if not account.is_active:
        messages.warning(request, "This account is already inactive.")
        return redirect("admin_portal:users")

    if _is_last_active_admin(account):
        messages.error(
            request,
            "You cannot deactivate the last active administrator."
        )
        return redirect("admin_portal:users")

    account.is_active = False
    account.save(update_fields=["is_active"])

    log_action(
        request.user,
        "account.deactivated",
        obj=account,
        request=request,
    )

    messages.success(
        request,
        f"Account {account.username} was deactivated successfully."
    )

    return redirect("admin_portal:users")


@require_POST
@login_required(login_url="admin_portal:login")
@admin_required
def admin_reactivate_user(request, user_id):
    """Reactivate an account that has not been deleted."""

    account = get_object_or_404(
        User,
        id=user_id,
        is_deleted=False,
    )

    if account.is_active:
        messages.warning(request, "This account is already active.")
        return redirect("admin_portal:users")

    account.is_active = True
    account.save(update_fields=["is_active"])

    log_action(
        request.user,
        "account.reactivated",
        obj=account,
        request=request,
    )

    messages.success(
        request,
        f"Account {account.username} was reactivated successfully."
    )

    return redirect("admin_portal:users")


@require_POST
@login_required(login_url="admin_portal:login")
@admin_required
def admin_delete_user(request, user_id):
    """Soft-delete an account while preserving academic records."""

    account = get_object_or_404(
        User,
        id=user_id,
        is_deleted=False,
    )

    if account.id == request.user.id:
        messages.error(request, "You cannot delete your own account.")
        return redirect("admin_portal:users")

    if _is_last_active_admin(account):
        messages.error(
            request,
            "You cannot delete the last active administrator."
        )
        return redirect("admin_portal:users")

    account.is_deleted = True
    account.is_active = False
    account.deleted_at = timezone.now()

    account.save(
        update_fields=[
            "is_deleted",
            "is_active",
            "deleted_at",
        ]
    )

    log_action(
        request.user,
        "account.deleted",
        obj=account,
        request=request,
        metadata={
            "username": account.username,
            "role": account.role,
        },
    )

    messages.success(
        request,
        f"Account {account.username} was retired successfully."
    )

    return redirect("admin_portal:users")


@require_POST
@login_required(login_url="admin_portal:login")
@admin_required
def admin_logout(request):
    """Log out the administrator."""

    logout(request)
    return redirect("admin_portal:login")
