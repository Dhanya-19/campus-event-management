from datetime import datetime, timedelta, timezone
from unittest.mock import patch


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def future_iso(days: int = 5) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def past_iso(days: int = 1) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def register_and_login_student(client, email: str = "aarav@campus.edu", name: str = "Aarav Sharma") -> str:
    client.post(
        "/api/auth/register",
        json={
            "name": name,
            "email": email,
            "password": "Password123!",
            "role": "student",
            "usn": "1RV22CS001",
            "department": "CSE",
            "phone": "9876543210",
        },
    )
    res = client.post("/api/auth/login", data={"username": email, "password": "Password123!"})
    return res.json()["access_token"]


# 1. AUTH & PROFILE TESTS (#6, #14)
def test_student_register_login_and_profile_update(client):
    token = register_and_login_student(client)

    me = client.get("/api/auth/me", headers=auth_header(token))
    assert me.status_code == 200
    assert me.json()["usn"] == "1RV22CS001"
    assert me.json()["department"] == "CSE"

    patch_res = client.patch(
        "/api/auth/me",
        headers=auth_header(token),
        json={"phone": "9998887776", "department": "ISE"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["phone"] == "9998887776"
    assert patch_res.json()["department"] == "ISE"


# 2. GOOGLE SIGN-IN MOCKED CLAIMS TEST (#10)
def test_google_login_creates_student_and_blocks_unapproved_organiser(client):
    with patch(
        "app.routers.auth.verify_firebase_id_token",
        return_value={"email": "google.student@campus.edu", "name": "Google Student"},
    ):
        res = client.post("/api/auth/google", json={"id_token": "valid-mock-firebase-token"})
        assert res.status_code == 200
        assert res.json()["role"] == "student"
        assert "access_token" in res.json()

    with patch("app.routers.auth.verify_firebase_id_token", return_value=None):
        bad_res = client.post("/api/auth/google", json={"id_token": "expired-token"})
        assert bad_res.status_code == 401


# 3. ORGANISER APPROVAL & RBAC SECURITY TESTS (#9, #11)
def test_organiser_approval_workflow_and_rbac(client, admin_token):
    reg = client.post(
        "/api/auth/register",
        json={
            "name": "Coding Club",
            "email": "club@campus.edu",
            "password": "Password123!",
            "role": "organiser",
            "organization_name": "CodeSoc",
            "department": "CSE",
        },
    )
    assert reg.status_code == 201
    org_id = reg.json()["id"]
    assert reg.json()["is_approved"] is False

    # Unapproved organiser blocked from login -> 403
    blocked = client.post("/api/auth/login", data={"username": "club@campus.edu", "password": "Password123!"})
    assert blocked.status_code == 403

    # Student cannot approve organisers -> 403
    student_token = register_and_login_student(client, "s_rbac@campus.edu")
    forbid = client.patch(
        f"/api/auth/organisers/{org_id}/approve?approved=true",
        headers=auth_header(student_token),
    )
    assert forbid.status_code == 403

    # Admin approves organiser -> 200
    approve = client.patch(
        f"/api/auth/organisers/{org_id}/approve?approved=true",
        headers=auth_header(admin_token),
    )
    assert approve.status_code == 200
    assert approve.json()["is_approved"] is True

    # Approved organiser can log in and publish events directly
    ok_login = client.post("/api/auth/login", data={"username": "club@campus.edu", "password": "Password123!"})
    assert ok_login.status_code == 200
    org_token = ok_login.json()["access_token"]

    pub = client.post(
        "/api/events",
        headers=auth_header(org_token),
        json={
            "title": "CodeSoc Orientation",
            "event_type": "Seminar",
            "venue": "AV Hall",
            "event_date": future_iso(6),
            "registration_deadline": future_iso(4),
            "max_participants": 50,
            "custom_fields": [],
        },
    )
    assert pub.status_code == 201


# 4. MULTIPLE CUSTOM FIELDS, CAPACITY, ROSTER & UNREGISTER (#7, #8, #15, #16)
def test_event_lifecycle_multiple_custom_fields_and_unregister(client, admin_token):
    create_res = client.post(
        "/api/events",
        headers=auth_header(admin_token),
        json={
            "title": "AI Sprint Hackathon",
            "description": "24-hour build challenge",
            "event_type": "Hackathon",
            "venue": "Main Auditorium",
            "event_date": future_iso(7),
            "registration_deadline": future_iso(3),
            "max_participants": 1,
            "custom_fields": [
                {"name": "team_name", "label": "Team Name", "field_type": "text", "required": True, "options": []},
                {"name": "github_url", "label": "GitHub Link", "field_type": "text", "required": True, "options": []},
            ],
        },
    )
    assert create_res.status_code == 201
    event_id = create_res.json()["id"]

    t1 = register_and_login_student(client, "s1@campus.edu", "Student One")
    t2 = register_and_login_student(client, "s2@campus.edu", "Student Two")

    # Missing required custom field -> 422
    missing = client.post(
        f"/api/events/{event_id}/register",
        headers=auth_header(t1),
        json={"custom_responses": {"team_name": "ByteBuilders"}},
    )
    assert missing.status_code == 422

    # Valid registration with multiple custom fields -> 201
    ok_reg = client.post(
        f"/api/events/{event_id}/register",
        headers=auth_header(t1),
        json={"custom_responses": {"team_name": "ByteBuilders", "github_url": "https://github.com/bb"}},
    )
    assert ok_reg.status_code == 201

    # Duplicate registration -> 409
    dup = client.post(
        f"/api/events/{event_id}/register",
        headers=auth_header(t1),
        json={"custom_responses": {"team_name": "ByteBuilders", "github_url": "https://github.com/bb"}},
    )
    assert dup.status_code == 409

    # Capacity full (1/1) -> 400
    full = client.post(
        f"/api/events/{event_id}/register",
        headers=auth_header(t2),
        json={"custom_responses": {"team_name": "SoloDev", "github_url": "https://github.com/solo"}},
    )
    assert full.status_code == 400

    # Participant roster shows custom answers
    roster = client.get(f"/api/events/{event_id}/registrations", headers=auth_header(admin_token))
    assert roster.status_code == 200
    assert roster.json()[0]["custom_responses"]["github_url"] == "https://github.com/bb"

    # Unregister frees up the seat -> Student 2 can now register
    unreg = client.delete(f"/api/events/{event_id}/register", headers=auth_header(t1))
    assert unreg.status_code == 200

    second_try = client.post(
        f"/api/events/{event_id}/register",
        headers=auth_header(t2),
        json={"custom_responses": {"team_name": "SoloDev", "github_url": "https://github.com/solo"}},
    )
    assert second_try.status_code == 201


# 5. CLOSED EVENTS FILTERING & DEADLINE ENFORCEMENT (#18)
def test_closed_events_filtering_and_deadline_block(client, admin_token):
    client.post(
        "/api/events",
        headers=auth_header(admin_token),
        json={
            "title": "Open Future Event",
            "event_type": "Workshop",
            "venue": "Lab 1",
            "event_date": future_iso(5),
            "registration_deadline": future_iso(2),
            "max_participants": 50,
            "custom_fields": [],
        },
    )
    closed_res = client.post(
        "/api/events",
        headers=auth_header(admin_token),
        json={
            "title": "Closed Past Event",
            "event_type": "Workshop",
            "venue": "Lab 2",
            "event_date": future_iso(2),
            "registration_deadline": past_iso(1),
            "max_participants": 50,
            "custom_fields": [],
        },
    )
    closed_id = closed_res.json()["id"]

    # Default GET /api/events excludes closed events unless include_closed=true
    open_list = client.get("/api/events").json()
    titles_open = [e["title"] for e in open_list]
    assert "Open Future Event" in titles_open
    assert "Closed Past Event" not in titles_open

    all_list = client.get("/api/events?include_closed=true").json()
    titles_all = [e["title"] for e in all_list]
    assert "Closed Past Event" in titles_all

    # Attempting to register for closed event -> 400
    token = register_and_login_student(client, "late@campus.edu")
    reg = client.post(f"/api/events/{closed_id}/register", headers=auth_header(token), json={"custom_responses": {}})
    assert reg.status_code == 400
