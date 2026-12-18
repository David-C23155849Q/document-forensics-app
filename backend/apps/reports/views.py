
import csv
import json
from io import BytesIO
from xml.sax.saxutils import escape

from django.http import HttpResponse
from django.utils import timezone

from pathlib import Path
from rest_framework import permissions
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.renderers import JSONRenderer


from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image,
)

from apps.audit.services import log_action
from apps.events.models import ForensicEvent
from apps.submissions.models import Submission

from .services import ReportService


NAVY = colors.HexColor("#14243A")
BLUE = colors.HexColor("#2563EB")
LIGHT_BLUE = colors.HexColor("#EAF1FF")
LIGHT_GREY = colors.HexColor("#F3F5F8")
MID_GREY = colors.HexColor("#64748B")
DARK = colors.HexColor("#1E293B")
BORDER = colors.HexColor("#DCE2EA")
WARNING_BG = colors.HexColor("#FFF7E6")
WARNING_TEXT = colors.HexColor("#854D0E")

LOGO_PATH = (
    Path(__file__).resolve().parents[3]
    / "lecturer-dashboard"
    / "public"
    / "docusphere-logo.png"
)


def _check_access(user, submission):
    if user.role == "STUDENT" and submission.student_id != user.id:
        raise PermissionDenied("Not your submission.")

    if user.role == "LECTURER" and submission.assignment.lecturer_id != user.id:
        raise PermissionDenied("Not your assignment.")


def _safe(value):
    if value is None or value == "":
        return "Not available"

    if isinstance(value, (dict, list)):
        value = json.dumps(value, ensure_ascii=False, default=str)

    return escape(str(value))


def _duration(seconds):
    seconds = max(0, int(seconds or 0))
    hours, remainder = divmod(seconds, 3600)
    minutes, seconds = divmod(remainder, 60)

    if hours:
        return f"{hours}h {minutes}m"
    if minutes:
        return f"{minutes}m {seconds}s"
    return f"{seconds}s"


def _make_styles():
    base = getSampleStyleSheet()

    return {
        "title": ParagraphStyle(
            "ReportTitle",
            parent=base["Title"],
            fontName="Helvetica-Bold",
            fontSize=24,
            leading=29,
            textColor=NAVY,
            alignment=TA_LEFT,
            spaceAfter=5,
        ),
        "subtitle": ParagraphStyle(
            "ReportSubtitle",
            parent=base["Normal"],
            fontSize=9,
            leading=13,
            textColor=MID_GREY,
            spaceAfter=10,
        ),
        "heading": ParagraphStyle(
            "SectionHeading",
            parent=base["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=16,
            textColor=NAVY,
            spaceBefore=12,
            spaceAfter=6,
        ),
        "body": ParagraphStyle(
            "ReportBody",
            parent=base["BodyText"],
            fontSize=8.5,
            leading=12,
            textColor=DARK,
            spaceAfter=5,
        ),
        "small": ParagraphStyle(
            "SmallText",
            parent=base["BodyText"],
            fontSize=7,
            leading=9,
            textColor=MID_GREY,
        ),
        "table_header": ParagraphStyle(
            "TableHeader",
            parent=base["Normal"],
            fontName="Helvetica-Bold",
            fontSize=7,
            leading=9,
            textColor=NAVY,
        ),
        "table_cell": ParagraphStyle(
            "TableCell",
            parent=base["Normal"],
            fontSize=7.5,
            leading=10,
            textColor=DARK,
            wordWrap="CJK",
        ),
        "notice": ParagraphStyle(
            "Notice",
            parent=base["BodyText"],
            fontSize=8,
            leading=12,
            textColor=WARNING_TEXT,
        ),
    }


def _p(value, style):
    return Paragraph(_safe(value), style)


def _section(title, styles):
    return Paragraph(escape(title), styles["heading"])


def _table(data, widths):
    table = Table(data, colWidths=widths, repeatRows=1, hAlign="LEFT")

    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), LIGHT_BLUE),
        ("TEXTCOLOR", (0, 0), (-1, -1), DARK),
        ("GRID", (0, 0), (-1, -1), 0.35, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ("RIGHTPADDING", (0, 0), (-1, -1), 6),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [
            colors.white,
            LIGHT_GREY,
        ]),
    ]))

    return table


def _collect_key_events(timeline, limit=5):
    """Select a small number of significant recorded events."""
    selected = []

    important_types = {
        "large_insertion",
        "large_deletion",
        "replacement",
    }

    for date_group in timeline or []:
        for session in date_group.get("sessions", []):
            for event in session.get("events", []):
                event_type = str(event.get("type", "")).lower()

                if event_type not in important_types:
                    continue

                selected.append({
                    "id": event.get("id"),
                    "type": event_type,
                    "timestamp": event.get("timestamp"),
                    "words": event.get("words_affected", 0),
                    "characters": event.get("characters_affected", 0),
                    "confidence": event.get("confidence"),
                })

    # Prioritise events with the largest recorded word changes.
    selected.sort(
        key=lambda item: int(item["words"] or 0),
        reverse=True,
    )

    return selected[:limit]


def _build_pdf(report):
    buffer = BytesIO()
    styles = _make_styles()

    document = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=17 * mm,
        leftMargin=17 * mm,
        topMargin=18 * mm,
        bottomMargin=17 * mm,
        title="DocuSphere Submission Summary",
        author="DocuSphere",
        subject="Academic document activity summary",
    )

    story = []

    student = report.get("student") or {}
    assignment = report.get("assignment") or {}
    submission = report.get("submission") or {}
    activity = report.get("activity_summary") or {}
    event_summary = report.get("event_summary") or {}
    ml = report.get("ml_indicators")

    # ---------------------------------------------------------
    # REPORT TITLE AND SUBMISSION DETAILS
    # ---------------------------------------------------------

    # ---------------------------------------------------------
    # DOCUSPHERE BRANDED REPORT HEADER
    # ---------------------------------------------------------

    logo = Image(
        str(LOGO_PATH),
        width=20 * mm,
        height=20 * mm,
    )

    header_text = [
        Paragraph("DocuSphere", styles["title"]),
        Paragraph(
            "DOCUMENT ACTIVITY SUMMARY",
            styles["subtitle"],
        ),
    ]

    header = Table(
        [[logo, header_text]],
        colWidths=[25 * mm, 142 * mm],
        hAlign="LEFT",
    )

    header.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ("TOPPADDING", (0, 0), (-1, -1), 0),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))

    story.append(header)
    story.append(Spacer(1, 3 * mm))

    details = [
        ["STUDENT", _p(student.get("name"), styles["table_cell"])],
        ["STUDENT ID", _p(student.get("id"), styles["table_cell"])],
        ["ASSIGNMENT", _p(assignment.get("title"), styles["table_cell"])],
        ["COURSE", _p(assignment.get("course"), styles["table_cell"])],
        ["SUBMISSION ID", _p(submission.get("id"), styles["table_cell"])],
        ["STATUS", _p(submission.get("status"), styles["table_cell"])],
        ["SUBMITTED", _p(submission.get("submitted_at"), styles["table_cell"])],
        ["FINAL WORD COUNT", _p(submission.get("final_word_count", 0), styles["table_cell"])],
    ]

    details_table = Table(
        details,
        colWidths=[38 * mm, 129 * mm],
    )

    details_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), LIGHT_BLUE),
        ("TEXTCOLOR", (0, 0), (-1, -1), DARK),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("GRID", (0, 0), (-1, -1), 0.35, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]))

    story.append(details_table)
    story.append(Spacer(1, 5 * mm))

    story.append(Paragraph(
        "This document summarises recorded activity associated with the "
        "submission and highlights selected events for lecturer review.",
        styles["body"],
    ))

    story.append(Paragraph(
        f"Report generated: {_safe(timezone.now().strftime('%d %B %Y, %H:%M'))}",
        styles["small"],
    ))

    # ---------------------------------------------------------
    # ACTIVITY SUMMARY
    # ---------------------------------------------------------

    story.append(_section("1. Activity summary", styles))

    summary_rows = [
        ["MEASUREMENT", "RECORDED VALUE"],
        ["Writing sessions", str(activity.get("session_count", report.get("sessions", 0)))],
        ["Active writing time", _duration(activity.get("total_active_seconds", 0))],
        ["Idle time", _duration(activity.get("total_idle_seconds", 0))],
        ["Total recorded events", str(event_summary.get("total_events", 0))],
        ["Largest insertion", f"{event_summary.get('max_insertion_words', 0)} words"],
        ["Large insertions", str(report.get("large_insertions", 0))],
        ["Large deletions", str(report.get("large_deletions", 0))],
        ["Replacement events", str(report.get("replacement_events", 0))],
    ]

    story.append(_table(
        [
            [_p(cell, styles["table_header"] if index == 0 else styles["table_cell"])
             for cell in row]
            for index, row in enumerate(summary_rows)
        ],
        [90 * mm, 77 * mm],
    ))

    # ---------------------------------------------------------
    # KEY FINDINGS
    # ---------------------------------------------------------

    story.append(_section("2. Key findings", styles))

    findings = [
        (
            "Large insertions",
            report.get("large_insertions", 0),
            "Significant increases in document content detected between recorded states.",
        ),
        (
            "Large deletions",
            report.get("large_deletions", 0),
            "Significant removals of document content detected between recorded states.",
        ),
        (
            "Replacement events",
            report.get("replacement_events", 0),
            "Recorded changes involving replacement of existing content.",
        ),
    ]

    finding_rows = [[
        _p("INDICATOR", styles["table_header"]),
        _p("COUNT", styles["table_header"]),
        _p("DESCRIPTION", styles["table_header"]),
    ]]

    for name, count, description in findings:
        finding_rows.append([
            _p(name, styles["table_cell"]),
            _p(count, styles["table_cell"]),
            _p(description, styles["table_cell"]),
        ])

    story.append(_table(
        finding_rows,
        [37 * mm, 17 * mm, 113 * mm],
    ))

    story.append(Paragraph(
        "These classifications describe measured document changes. "
        "A large insertion does not, by itself, establish that content "
        "was pasted, externally generated or written by another person.",
        styles["small"],
    ))

    # ---------------------------------------------------------
    # SELECTED EVIDENCE
    # ---------------------------------------------------------

    story.append(_section("3. Selected evidence", styles))

    key_events = _collect_key_events(report.get("timeline"), limit=5)

    if key_events:
        evidence_rows = [[
            _p("EVENT ID", styles["table_header"]),
            _p("EVENT TYPE", styles["table_header"]),
            _p("WORDS", styles["table_header"]),
            _p("TIMESTAMP", styles["table_header"]),
        ]]

        for event in key_events:
            evidence_rows.append([
                _p(event.get("id"), styles["table_cell"]),
                _p(event.get("type", "").replace("_", " ").title(), styles["table_cell"]),
                _p(event.get("words"), styles["table_cell"]),
                _p(event.get("timestamp"), styles["table_cell"]),
            ])

        story.append(_table(
            evidence_rows,
            [22 * mm, 39 * mm, 17 * mm, 89 * mm],
        ))
    else:
        story.append(Paragraph(
            "No large insertion, large deletion or replacement events "
            "were identified in the available event timeline.",
            styles["body"],
        ))

    story.append(Paragraph(
        "Only the five largest qualifying events are shown here. "
        "The full activity timeline remains available in DocuSphere.",
        styles["small"],
    ))

    # ---------------------------------------------------------
    # TRACE AI / ML INDICATORS
    # ---------------------------------------------------------

    story.append(_section("4. Automated analysis indicators", styles))

    if ml:
        ml_rows = [
            [
                _p("MEASUREMENT", styles["table_header"]),
                _p("VALUE", styles["table_header"]),
            ],
            [
                _p("Anomaly score", styles["table_cell"]),
                _p(ml.get("anomaly_score"), styles["table_cell"]),
            ],
            [
                _p("Model version", styles["table_cell"]),
                _p(ml.get("model_version"), styles["table_cell"]),
            ],
        ]

        story.append(_table(ml_rows, [55 * mm, 112 * mm]))

        story.append(Paragraph(
            "Automated indicators are intended to guide further examination. "
            "An anomaly score is not a probability of misconduct and is "
            "not independent proof of authorship.",
            styles["body"],
        ))
    else:
        story.append(Paragraph(
            "No machine-learning analysis is available for this submission.",
            styles["body"],
        ))

    # ---------------------------------------------------------
    # METHODOLOGY AND LIMITATIONS
    # ---------------------------------------------------------

    story.append(_section("5. Methodology and limitations", styles))

    story.append(Paragraph(
        _safe(report.get("methodology")),
        styles["body"],
    ))

    story.append(Paragraph(
        _safe(report.get("limitations")),
        styles["body"],
    ))

    # ---------------------------------------------------------
    # ACADEMIC INTEGRITY NOTICE
    # ---------------------------------------------------------

    story.append(_section("6. Academic integrity notice", styles))

    notice = Table(
        [[Paragraph(_safe(report.get("disclaimer")), styles["notice"])]],
        colWidths=[167 * mm],
    )

    notice.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), WARNING_BG),
        ("BOX", (0, 0), (-1, -1), 0.7, colors.HexColor("#E8C779")),
        ("TEXTCOLOR", (0, 0), (-1, -1), WARNING_TEXT),
        ("LEFTPADDING", (0, 0), (-1, -1), 9),
        ("RIGHTPADDING", (0, 0), (-1, -1), 9),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
    ]))

    story.append(notice)
    story.append(Spacer(1, 4 * mm))

    story.append(Paragraph(
        "This report supports academic review; it does not make a finding "
        "of misconduct. Any determination requires human examination of "
        "the evidence, consideration of the surrounding circumstances "
        "and an opportunity for the student to explain the recorded activity.",
        styles["body"],
    ))

    # ---------------------------------------------------------
    # PAGE HEADER AND FOOTER
    # ---------------------------------------------------------

    def draw_page(canvas, doc):
        canvas.saveState()

        width, height = A4

        canvas.setStrokeColor(BORDER)
        canvas.setLineWidth(0.5)
        canvas.line(
            17 * mm,
            height - 12 * mm,
            width - 17 * mm,
            height - 12 * mm,
        )

        canvas.setFont("Helvetica-Bold", 8)
        canvas.setFillColor(NAVY)
        canvas.drawString(17 * mm, height - 9 * mm, "DOCUSPHERE")

        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(DARK)
        canvas.drawRightString(
            width - 17 * mm,
            height - 9 * mm,
            f"Submission #{submission.get('id', '')}",
        )

        canvas.setStrokeColor(BORDER)
        canvas.line(
            17 * mm,
            13 * mm,
            width - 17 * mm,
            13 * mm,
        )

        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(DARK)
        canvas.drawString(
            17 * mm,
            8 * mm,
            "Confidential academic review document",
        )

        canvas.drawRightString(
            width - 17 * mm,
            8 * mm,
            f"Page {doc.page}",
        )

        canvas.restoreState()

    document.build(
        story,
        onFirstPage=draw_page,
        onLaterPages=draw_page,
    )

    buffer.seek(0)
    return buffer.getvalue()


class ReportView(APIView):
    renderer_classes = [JSONRenderer]
    format = None
    permission_classes = [permissions.IsAuthenticated]

    def perform_content_negotiation(self, request, force=False):
        return JSONRenderer(), JSONRenderer.media_type

    def get(self, request, submission_id):
        submission = Submission.objects.filter(id=submission_id).first()

        if not submission:
            return Response({"detail": "Not found."}, status=404)

        _check_access(request.user, submission)

        fmt = request.query_params.get("format", "json").lower()

        if fmt not in ("json", "csv", "pdf"):
            return Response(
                {"detail": "Unsupported report format. Use json, csv or pdf."},
                status=400,
            )

        report = ReportService(submission).build()

        if fmt == "pdf":
            pdf_content = _build_pdf(report)

            log_action(
                request.user,
                "report.exported",
                submission,
                request,
                metadata={"format": "pdf"},
            )

            response = HttpResponse(
                pdf_content,
                content_type="application/pdf",
            )
            response["Content-Disposition"] = (
                f'attachment; filename="DocuSphere_Submission_{submission.id}.pdf"'
            )
            return response

        log_action(
            request.user,
            "report.exported",
            submission,
            request,
            metadata={"format": fmt},
        )

        if fmt == "csv":
            response = HttpResponse(content_type="text/csv")
            response["Content-Disposition"] = (
                f'attachment; filename="submission_{submission.id}_events.csv"'
            )

            writer = csv.writer(response)
            writer.writerow([
                "timestamp",
                "event_type",
                "words_affected",
                "characters_affected",
                "confidence",
            ])

            for event in ForensicEvent.objects.filter(
                submission=submission
            ).order_by("timestamp"):
                writer.writerow([
                    event.timestamp,
                    event.event_type,
                    event.words_affected,
                    event.characters_affected,
                    event.classification_confidence,
                ])

            return response

        return Response(report)
