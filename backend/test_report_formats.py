from rest_framework.test import APIClient
from django.contrib.auth import get_user_model

user = get_user_model().objects.get(username="lecturer1")

client = APIClient()
client.force_authenticate(user=user)

for fmt in ["pdf", "json", "csv"]:
    response = client.get(
        f"/api/v1/submissions/16/report/?format={fmt}"
    )

    print(
        fmt.upper(),
        "STATUS:", response.status_code,
        "TYPE:", response.get("Content-Type"),
        "SIZE:", len(response.content)
    )
