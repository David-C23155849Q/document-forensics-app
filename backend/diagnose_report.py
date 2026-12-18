from django.conf import settings
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model
from django.urls import resolve

print("\n========== MIDDLEWARE ==========")
for item in settings.MIDDLEWARE:
    print(item)

print("\n========== REST FRAMEWORK SETTINGS ==========")
print(getattr(settings, "REST_FRAMEWORK", {}))

print("\n========== URL RESOLUTION ==========")
match = resolve("/api/v1/submissions/16/report/")
print("View:", match.func)
print("URL name:", match.url_name)
print("Arguments:", match.kwargs)

print("\n========== NORMAL API REQUEST ==========")
user = get_user_model().objects.get(username="lecturer1")
client = APIClient()
client.force_authenticate(user=user)

response = client.get(
    "/api/v1/submissions/16/report/?format=pdf",
    HTTP_ACCEPT="application/pdf",
)

print("Status:", response.status_code)
print("Content type:", response.get("Content-Type"))
print("Response:", response.content[:300])
print("Resolved exception:", getattr(response, "exception", None))
