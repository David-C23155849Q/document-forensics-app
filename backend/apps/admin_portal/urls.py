
from django.urls import path

from . import views

app_name = "admin_portal"

urlpatterns = [
    path("", views.admin_dashboard, name="dashboard"),
    path("login/", views.admin_login, name="login"),
    path("logout/", views.admin_logout, name="logout"),

    # User management
    path("users/", views.admin_users, name="users"),
    path("users/create/", views.admin_create_user, name="create-user"),

    # Account lifecycle management
    path(
        "users/<int:user_id>/deactivate/",
        views.admin_deactivate_user,
        name="deactivate-user",
    ),
    path(
        "users/<int:user_id>/reactivate/",
        views.admin_reactivate_user,
        name="reactivate-user",
    ),
    path(
        "users/<int:user_id>/delete/",
        views.admin_delete_user,
        name="delete-user",
    ),
    path(
        "users/<int:user_id>/edit/",
        views.admin_edit_user,
        name="edit-user",
    ),
        path(
        "users/<int:user_id>/export/pdf/",
        views.admin_user_pdf,
        name="export-user-pdf",
    ),
    path(
        "users/<int:user_id>/",
        views.admin_user_detail,
        name="user-detail",
    ),
    path(
        "users/export/pdf/",
        views.admin_users_pdf,
        name="export-users-pdf",
    ),
]
