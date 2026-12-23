"""
Backend test suite for Christmas Competition Management System.
Covers: auth, users, categories, registrations (with tokens & queue), settings,
CSV export, reset-event, role authorization, and Socket.IO reachability.
"""
import os
import io
import csv
import time
from concurrent.futures import ThreadPoolExecutor
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://church-event-live.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN = {"username": "admin", "password": "admin123"}
REG = {"username": "registration", "password": "reg123"}
JUDGE = {"username": "judge", "password": "judge123"}


# ---------- helpers ----------
def _login(creds):
    r = requests.post(f"{API}/auth/login", json=creds, timeout=15)
    assert r.status_code == 200, f"Login failed for {creds['username']}: {r.status_code} {r.text}"
    data = r.json()
    return data["token"], data["user"]


def _hdr(token):
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ---------- session-scoped fixtures ----------
@pytest.fixture(scope="module")
def admin_token():
    tok, _ = _login(ADMIN)
    return tok


@pytest.fixture(scope="module")
def reg_token():
    tok, _ = _login(REG)
    return tok


@pytest.fixture(scope="module")
def judge_token():
    tok, _ = _login(JUDGE)
    return tok


@pytest.fixture(scope="module")
def categories(admin_token):
    r = requests.get(f"{API}/categories", timeout=15)
    assert r.status_code == 200
    return r.json()


# ============ Health ============
class TestHealth:
    def test_root(self):
        r = requests.get(f"{API}/", timeout=10)
        assert r.status_code == 200
        data = r.json()
        assert data.get("status") == "ok"


# ============ Auth ============
class TestAuth:
    def test_login_admin(self):
        r = requests.post(f"{API}/auth/login", json=ADMIN, timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert "token" in d and isinstance(d["token"], str) and len(d["token"]) > 0
        assert d["user"]["username"] == "admin"
        assert d["user"]["role"] == "admin"

    def test_login_registration(self):
        r = requests.post(f"{API}/auth/login", json=REG, timeout=15)
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "registration"

    def test_login_judge(self):
        r = requests.post(f"{API}/auth/login", json=JUDGE, timeout=15)
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "judge"

    def test_login_invalid(self):
        r = requests.post(f"{API}/auth/login", json={"username": "admin", "password": "wrong"}, timeout=15)
        assert r.status_code == 401

    def test_me_with_token(self, admin_token):
        r = requests.get(f"{API}/auth/me", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert d["username"] == "admin"
        assert d["role"] == "admin"

    def test_me_without_token(self):
        r = requests.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 401


# ============ Categories ============
class TestCategories:
    def test_default_categories_seeded(self):
        r = requests.get(f"{API}/categories", timeout=15)
        assert r.status_code == 200
        cats = r.json()
        prefixes = {c["prefix"] for c in cats}
        expected = {"KAS", "KAJ", "KOS", "KOJ", "LB", "CH"}
        assert expected.issubset(prefixes), f"Missing categories. Got {prefixes}"
        # Ensure sorted by display_order
        orders = [c["display_order"] for c in cats if c["prefix"] in expected]
        assert orders == sorted(orders)

    def test_create_category_admin(self, admin_token):
        # Use a time-based unique prefix to avoid collision on re-runs
        unique_prefix = f"T{int(time.time()) % 100000}"[:5]
        payload = {"name": "TEST_Category", "prefix": unique_prefix.lower(), "display_order": 99, "active": True}
        r = requests.post(f"{API}/categories", json=payload, headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["prefix"] == unique_prefix.upper()  # Upper-cased
        assert d["name"] == "TEST_Category"
        # cleanup
        requests.delete(f"{API}/categories/{d['id']}", headers=_hdr(admin_token), timeout=15)

    def test_create_category_duplicate(self, admin_token):
        r = requests.post(f"{API}/categories", json={"name": "Dup", "prefix": "KAS"},
                          headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 400

    def test_create_category_non_admin_forbidden(self, reg_token):
        r = requests.post(f"{API}/categories", json={"name": "X", "prefix": "XXA"},
                          headers=_hdr(reg_token), timeout=15)
        assert r.status_code == 403


# ============ Reset then Registration Flow ============
class TestRegistrationFlow:
    """Uses a fresh state (reset event) so token numbers and queue positions are deterministic."""

    @pytest.fixture(scope="class", autouse=True)
    def reset_state(self):
        tok, _ = _login(ADMIN)
        r = requests.post(f"{API}/reset-event", headers=_hdr(tok), timeout=20)
        assert r.status_code == 200
        yield
        # final cleanup
        requests.post(f"{API}/reset-event", headers=_hdr(tok), timeout=20)

    def test_registration_unauth_401(self, categories):
        cat = next(c for c in categories if c["prefix"] == "KAS")
        r = requests.post(f"{API}/registrations",
                          json={"church_name": "X", "category_id": cat["id"],
                                "incharge_name": "Y", "mobile": "1"}, timeout=15)
        assert r.status_code == 401

    def test_registration_judge_forbidden(self, judge_token, categories):
        cat = next(c for c in categories if c["prefix"] == "KAS")
        r = requests.post(f"{API}/registrations",
                          json={"church_name": "X", "category_id": cat["id"],
                                "incharge_name": "Y", "mobile": "1"},
                          headers=_hdr(judge_token), timeout=15)
        assert r.status_code == 403

    def test_registration_tokens_per_category(self, reg_token, categories):
        kas = next(c for c in categories if c["prefix"] == "KAS")
        kaj = next(c for c in categories if c["prefix"] == "KAJ")

        # Create 2 KAS + 1 KAJ
        rows = []
        for i, cat in enumerate([kas, kas, kaj]):
            payload = {"church_name": f"TEST_Church_{i}", "category_id": cat["id"],
                       "incharge_name": f"TEST_I_{i}", "mobile": f"90000000{i:02d}"}
            r = requests.post(f"{API}/registrations", json=payload,
                              headers=_hdr(reg_token), timeout=15)
            assert r.status_code == 200, r.text
            rows.append(r.json())

        assert rows[0]["token"] == "KAS-001"
        assert rows[1]["token"] == "KAS-002"
        assert rows[2]["token"] == "KAJ-001"
        # queue positions insertion-order
        assert rows[0]["queue_position"] == 0
        assert rows[1]["queue_position"] == 1
        assert rows[2]["queue_position"] == 2
        # persist ids
        pytest.reg_ids = [r["id"] for r in rows]

    def test_public_state_now_next_waiting(self, reg_token):
        r = requests.get(f"{API}/public/state", timeout=15)
        assert r.status_code == 200
        s = r.json()
        assert s["now"] is not None and s["now"]["token"] == "KAS-001"
        assert s["next"] is not None and s["next"]["token"] == "KAS-002"
        assert len(s["waiting"]) == 1
        assert s["waiting"][0]["token"] == "KAJ-001"
        assert s["completed"] == []
        # Public endpoint: no contact details
        for row in [s["now"], s["next"], *s["waiting"]]:
            assert "mobile" not in row
            assert "incharge_name" not in row

    def test_update_registration_as_registration_role(self, reg_token):
        rid = pytest.reg_ids[0]
        r = requests.patch(f"{API}/registrations/{rid}",
                           json={"church_name": "TEST_Updated"},
                           headers=_hdr(reg_token), timeout=15)
        assert r.status_code == 200
        # verify
        lst = requests.get(f"{API}/registrations", headers=_hdr(reg_token), timeout=15).json()
        updated = next(x for x in lst if x["id"] == rid)
        assert updated["church_name"] == "TEST_Updated"

    def test_update_registration_judge_forbidden(self, judge_token):
        rid = pytest.reg_ids[0]
        r = requests.patch(f"{API}/registrations/{rid}",
                           json={"church_name": "hack"},
                           headers=_hdr(judge_token), timeout=15)
        assert r.status_code == 403

    def test_judge_cannot_read_contact_details(self, judge_token):
        for path in ("registrations", "stats", "users", "export/csv"):
            r = requests.get(f"{API}/{path}", headers=_hdr(judge_token), timeout=15)
            assert r.status_code == 403, path

    def test_mark_completed_by_judge(self, judge_token):
        rid = pytest.reg_ids[0]  # KAS-001 (position 0)
        r = requests.post(f"{API}/registrations/{rid}/complete",
                          headers=_hdr(judge_token), timeout=15)
        assert r.status_code == 200
        # Public state: now should now be KAS-002
        s = requests.get(f"{API}/public/state", timeout=15).json()
        assert s["now"]["token"] == "KAS-002"
        assert s["now"]["queue_position"] == 0
        assert len(s["completed"]) == 1
        assert s["completed"][0]["token"] == "KAS-001"
        assert s["completed"][0]["status"] == "completed"
        assert s["completed"][0]["completed_at"]  # the judge page shows this time
        assert "mobile" not in s["completed"][0] and "incharge_name" not in s["completed"][0]

    def test_reorder_waiting_admin(self, admin_token):
        # remaining waiting: KAS-002 (pos0), KAJ-001 (pos1)
        # Reorder them: KAJ-001 first, then KAS-002
        remaining = requests.get(f"{API}/registrations", headers=_hdr(admin_token), timeout=15).json()
        waiting = [x for x in remaining if x["status"] == "waiting"]
        waiting_sorted = sorted(waiting, key=lambda x: x["queue_position"])
        kas2 = waiting_sorted[0]["id"]
        kaj1 = waiting_sorted[1]["id"]
        r = requests.post(f"{API}/registrations/reorder/waiting",
                          json={"ids": [kaj1, kas2]},
                          headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        s = requests.get(f"{API}/public/state", timeout=15).json()
        assert s["now"]["token"] == "KAJ-001"
        assert s["next"]["token"] == "KAS-002"

    def test_reorder_waiting_non_admin_forbidden(self, reg_token):
        r = requests.post(f"{API}/registrations/reorder/waiting",
                          json={"ids": []},
                          headers=_hdr(reg_token), timeout=15)
        assert r.status_code == 403

    def test_arrange_by_category(self, admin_token, reg_token, judge_token):
        h = _hdr(admin_token)
        cats = requests.get(f"{API}/categories", timeout=15).json()
        by = {c["prefix"]: c["id"] for c in cats}
        extra = []
        for prefix in ("GSC", "KAS", "GSC", "KAJ"):
            r = requests.post(f"{API}/registrations", headers=h, timeout=15, json={
                "church_name": "Arrange Test", "category_id": by[prefix], "incharge_name": "Nobody", "mobile": "0000000000"})
            assert r.status_code == 200, r.text
            extra.append(r.json()["id"])

        def queue():
            regs = requests.get(f"{API}/registrations", headers=h, timeout=15).json()
            w = sorted((x for x in regs if x["status"] == "waiting"), key=lambda x: x["queue_position"])
            assert [x["queue_position"] for x in w] == list(range(len(w)))
            return [x["token"] for x in w]

        def arrange(prefixes, keep, token=admin_token):
            ids = [by[p] for p in prefixes] + [c["id"] for c in cats if c["prefix"] not in prefixes]
            return requests.post(f"{API}/registrations/reorder/by-category", headers=_hdr(token), timeout=15,
                                 json={"category_ids": ids, "keep_first": keep}).status_code

        try:
            for other in (reg_token, judge_token):
                assert arrange(["GSC"], True, other) == 403
            before = queue()
            assert before[0].startswith("KAJ")

            def grouped(tokens, order):
                return [t for p in order for t in tokens if t.startswith(p + "-")]

            # The team on stage stays; everyone else is grouped
            assert arrange(["GSC", "KAS", "KAJ"], True) == 200
            assert queue() == before[:1] + grouped(before[1:], ["GSC", "KAS", "KAJ"])
            # Before the event the first team moves as well
            now = queue()
            assert arrange(["KAS", "GSC", "KAJ"], False) == 200
            assert queue() == grouped(now, ["KAS", "GSC", "KAJ"])
            # The chosen order is remembered
            after = [c["prefix"] for c in requests.get(f"{API}/categories", timeout=15).json()]
            assert after[:3] == ["KAS", "GSC", "KAJ"]
        finally:
            for rid in extra:
                requests.delete(f"{API}/registrations/{rid}", headers=h, timeout=15)
            requests.post(f"{API}/registrations/reorder/by-category", headers=h, timeout=15,
                          json={"category_ids": [c["id"] for c in cats], "keep_first": False})
            regs = requests.get(f"{API}/registrations", headers=h, timeout=15).json()
            w = sorted((x for x in regs if x["status"] == "waiting"), key=lambda x: x["token"])
            requests.post(f"{API}/registrations/reorder/waiting", headers=h, timeout=15, json={"ids": [x["id"] for x in w]})

    def test_delete_registration_compacts_queue(self, admin_token):
        # Delete current position-0 (KAJ-001)
        s = requests.get(f"{API}/public/state", timeout=15).json()
        rid = s["now"]["id"]
        r = requests.delete(f"{API}/registrations/{rid}", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        s2 = requests.get(f"{API}/public/state", timeout=15).json()
        assert s2["now"]["token"] == "KAS-002"
        assert s2["now"]["queue_position"] == 0

    def test_csv_export_admin(self, admin_token):
        r = requests.get(f"{API}/export/csv", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        assert "text/csv" in r.headers.get("content-type", "")
        assert r.content.startswith(b"\xef\xbb\xbf")  # Excel needs this to show Tamil
        rows = list(csv.reader(io.StringIO(r.content.decode("utf-8-sig"))))
        assert rows[0] == ["Token", "Church", "Category", "Incharge", "Mobile",
                           "Registration Time", "Completion Time", "Status"]
        # Should include KAS-001 (completed) and KAS-002 (waiting)
        tokens_in_csv = [row[0] for row in rows[1:]]
        assert "KAS-001" in tokens_in_csv
        assert "KAS-002" in tokens_in_csv

    def test_csv_export_non_admin_forbidden(self, reg_token):
        r = requests.get(f"{API}/export/csv", headers=_hdr(reg_token), timeout=15)
        assert r.status_code == 403

    def test_reset_event_admin(self, admin_token, categories):
        r = requests.post(f"{API}/reset-event", headers=_hdr(admin_token), timeout=20)
        assert r.status_code == 200
        # After reset, no registrations
        lst = requests.get(f"{API}/registrations", headers=_hdr(admin_token), timeout=15).json()
        assert lst == []
        # New KAS registration should resume from 001
        kas = next(c for c in categories if c["prefix"] == "KAS")
        rr = requests.post(f"{API}/registrations",
                           json={"church_name": "TEST_After_Reset", "category_id": kas["id"],
                                 "incharge_name": "X", "mobile": "1"},
                           headers=_hdr(admin_token), timeout=15)
        assert rr.status_code == 200
        assert rr.json()["token"] == "KAS-001"

    # These stay in this class so they never run beside tests that share the queue.
    def test_queue_helpers(self, admin_token, reg_token, judge_token, categories):
        requests.post(f"{API}/reset-event", headers=_hdr(admin_token), timeout=20)
        kas = next(c for c in categories if c["prefix"] == "KAS")

        def register(i):
            return requests.post(f"{API}/registrations", headers=_hdr(reg_token), timeout=30,
                                 json={"church_name": f"TEST_P{i}", "category_id": kas["id"],
                                       "incharge_name": "X", "mobile": "1"})

        # Many desks at the same moment: every token and position is different
        with ThreadPoolExecutor(12) as pool:
            made = list(pool.map(register, range(12)))
        assert [r.status_code for r in made] == [200] * 12
        assert len({r.json()["token"] for r in made}) == 12
        assert sorted(r.json()["queue_position"] for r in made) == list(range(12))

        def state():
            return requests.get(f"{API}/public/state", timeout=15).json()

        def act(reg_id, action, token=judge_token):
            return requests.post(f"{API}/registrations/{reg_id}/{action}", headers=_hdr(token), timeout=15).status_code

        s = state()
        first, second = s["now"]["id"], s["next"]["id"]

        # Not here: the next one is called, the first one follows
        assert act(first, "defer", reg_token) == 403
        assert act(second, "defer") == 409
        assert act(first, "defer") == 200
        s = state()
        assert (s["now"]["id"], s["next"]["id"]) == (second, first)

        # Undo a completion: back on stage, nobody lost
        assert act(second, "restore") == 400
        assert act(second, "complete") == 200
        assert state()["now"]["id"] == first
        assert act(second, "restore", reg_token) == 403
        assert act(second, "restore") == 200
        s = state()
        assert (s["now"]["id"], s["next"]["id"], s["completed"]) == (second, first, [])
        positions = [s["now"], s["next"], *s["waiting"]]
        assert [p["queue_position"] for p in positions] == list(range(12))

        requests.post(f"{API}/reset-event", headers=_hdr(admin_token), timeout=20)

    def test_form_list(self, admin_token, reg_token, judge_token, categories):
        def call(method, path, token, **kw):
            return requests.request(method, f"{API}/{path}", headers=_hdr(token), timeout=30, **kw)

        # Names and phone numbers: never without a login, never for the judge
        assert requests.get(f"{API}/form-list", timeout=15).status_code == 401
        assert call("GET", "form-list", judge_token).status_code == 403
        assert call("GET", "form-list", reg_token).status_code == 200
        assert call("GET", "form-link", reg_token).status_code == 403
        assert call("PUT", "form-link", reg_token, json={"url": ""}).status_code == 403
        assert call("PUT", "form-link", admin_token, json={"url": "http://127.0.0.1/x"}).status_code == 400

        # One sign-up gets one token, even when two desks press at the same moment
        kas = next(c for c in categories if c["prefix"] == "KAS")
        body = {"church_name": "TEST_Form", "category_id": kas["id"], "incharge_name": "X", "mobile": "1", "form_key": "TEST_key"}
        with ThreadPoolExecutor(6) as pool:
            made = list(pool.map(lambda _: call("POST", "registrations", reg_token, json=body), range(6)))
        assert sorted(r.status_code for r in made) == [200] + [409] * 5
        reg_id = next(r.json()["id"] for r in made if r.status_code == 200)
        assert call("DELETE", f"registrations/{reg_id}", admin_token).status_code == 200
        again = call("POST", "registrations", reg_token, json=body)
        assert again.status_code == 200
        call("DELETE", f"registrations/{again.json()['id']}", admin_token)

    def test_delete_category_in_use(self, admin_token, categories):
        # Create a registration then try to delete the category (must be same class/worker
        # to avoid xdist parallel state interference).
        cat = next(c for c in categories if c["prefix"] == "CH")
        reg_payload = {"church_name": "TEST_Church_InUse", "category_id": cat["id"],
                       "incharge_name": "TEST", "mobile": "9999999999"}
        rr = requests.post(f"{API}/registrations", json=reg_payload, headers=_hdr(admin_token), timeout=15)
        assert rr.status_code == 200, rr.text
        reg_id = rr.json()["id"]
        try:
            dr = requests.delete(f"{API}/categories/{cat['id']}", headers=_hdr(admin_token), timeout=15)
            assert dr.status_code == 400
        finally:
            requests.delete(f"{API}/registrations/{reg_id}", headers=_hdr(admin_token), timeout=15)


# ============ Settings ============
class TestSettings:
    def test_get_settings_public(self):
        r = requests.get(f"{API}/settings", timeout=15)
        assert r.status_code == 200
        s = r.json()
        assert "event_title" in s
        assert isinstance(s.get("event_title"), str) and len(s["event_title"]) > 0

    def test_update_settings_admin(self, admin_token):
        # Get current
        original = requests.get(f"{API}/settings", timeout=15).json()
        new_title = "TEST_TITLE_" + str(int(time.time()))
        r = requests.patch(f"{API}/settings", json={"event_title": new_title},
                           headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        # Verify persisted
        after = requests.get(f"{API}/settings", timeout=15).json()
        assert after["event_title"] == new_title
        # Restore
        requests.patch(f"{API}/settings", json={"event_title": original["event_title"]},
                       headers=_hdr(admin_token), timeout=15)

    def test_announcement(self, admin_token):
        def save(text):
            return requests.patch(f"{API}/settings", json={"announcement": text},
                                  headers=_hdr(admin_token), timeout=15).status_code
        before = requests.get(f"{API}/settings", timeout=15).json().get("announcement", "")
        assert save("உணவு இடைவேளை") == 200
        s = requests.get(f"{API}/public/state", timeout=15).json()
        assert s["settings"]["announcement"] == "உணவு இடைவேளை"
        assert save("x" * 201) == 422
        assert save("") == 200
        assert requests.get(f"{API}/settings", timeout=15).json()["announcement"] == ""
        save(before)

    def test_update_settings_non_admin_forbidden(self, reg_token):
        r = requests.patch(f"{API}/settings", json={"event_title": "hack"},
                           headers=_hdr(reg_token), timeout=15)
        assert r.status_code == 403


# ============ User Management ============
class TestUsers:
    def test_list_users_admin(self, admin_token):
        r = requests.get(f"{API}/users", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200
        users = r.json()
        # No password_hash exposed
        assert all("password_hash" not in u for u in users)
        assert any(u["username"] == "admin" for u in users)

    def test_list_users_non_admin_forbidden(self, reg_token):
        r = requests.get(f"{API}/users", headers=_hdr(reg_token), timeout=15)
        assert r.status_code == 403

    def test_create_update_delete_user(self, admin_token):
        uname = f"TEST_user_{int(time.time())}"
        # CREATE
        r = requests.post(f"{API}/users",
                          json={"username": uname, "password": "p@ss1234", "role": "judge"},
                          headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 200, r.text
        uid = r.json()["id"]
        assert r.json()["role"] == "judge"

        # duplicate username -> 400
        d = requests.post(f"{API}/users",
                          json={"username": uname, "password": "x", "role": "judge"},
                          headers=_hdr(admin_token), timeout=15)
        assert d.status_code == 400

        # login as new judge
        lg = requests.post(f"{API}/auth/login", json={"username": uname, "password": "p@ss1234"}, timeout=15)
        assert lg.status_code == 200

        # PATCH password + deactivate
        p = requests.patch(f"{API}/users/{uid}",
                           json={"password": "newpw1234", "active": False},
                           headers=_hdr(admin_token), timeout=15)
        assert p.status_code == 200
        # Old password now fails
        lg2 = requests.post(f"{API}/auth/login", json={"username": uname, "password": "p@ss1234"}, timeout=15)
        assert lg2.status_code == 401
        # Disabled account fails even with new password
        lg3 = requests.post(f"{API}/auth/login", json={"username": uname, "password": "newpw1234"}, timeout=15)
        assert lg3.status_code == 401

        # DELETE
        dr = requests.delete(f"{API}/users/{uid}", headers=_hdr(admin_token), timeout=15)
        assert dr.status_code == 200

    def test_cannot_delete_self(self, admin_token):
        me = requests.get(f"{API}/auth/me", headers=_hdr(admin_token), timeout=15).json()
        r = requests.delete(f"{API}/users/{me['id']}", headers=_hdr(admin_token), timeout=15)
        assert r.status_code == 400


# ============ Socket.IO reachability ============
class TestSocketIO:
    def test_socketio_endpoint_reachable(self):
        # A GET to socket.io endpoint (without proper handshake) still returns 200 with an error payload
        # from python-socketio, confirming the path is mounted.
        r = requests.get(f"{BASE_URL}/api/socketio/", timeout=15)
        # python-socketio returns 400 for a bad request to the endpoint but the endpoint IS mounted.
        # If the path is not mounted, we'd get FastAPI 404. So we assert not 404.
        assert r.status_code != 404, f"Socket.IO path not mounted (got {r.status_code}: {r.text[:200]})"


# ============ Gate: teams register themselves with the QR at the entrance ============
class TestGate:
    def test_gate_flow(self, admin_token, reg_token, judge_token, categories):
        def call(method, path, token=None, **kw):
            headers = _hdr(token) if token else {}
            return requests.request(method, f"{API}/{path}", headers=headers, timeout=30, **kw)

        kas = next(c for c in categories if c["prefix"] == "KAS")
        kaj = next(c for c in categories if c["prefix"] == "KAJ")
        made = []
        try:
            # Only the admin switches it; the desk and admin may show the code; nobody else
            assert call("PUT", "gate", reg_token, json={"enabled": True}).status_code == 403
            assert call("GET", "gate/code").status_code == 401
            assert call("GET", "gate/code", judge_token).status_code == 403

            assert call("PUT", "gate", admin_token, json={"enabled": False}).status_code == 200
            assert call("GET", "gate/code", reg_token).json() == {"enabled": False}
            assert call("POST", "gate/ticket", json={"code": "1.abc"}).json()["detail"] == "gate_closed"

            assert call("PUT", "gate", admin_token, json={"enabled": True}).json() == {"enabled": True}
            code = call("GET", "gate/code", reg_token).json()["code"]
            # A made-up code, or an old one, is refused
            slot = int(code.split(".")[0])
            for bad in ["", "abc", f"{slot}.000000000000", f"{slot - 5}.{code.split('.')[1]}"]:
                r = call("POST", "gate/ticket", json={"code": bad})
                assert r.status_code == 400 and r.json()["detail"] == "code_expired", bad
            ticket = call("POST", "gate/ticket", json={"code": code}).json()["ticket"]

            # The ticket is not a login
            assert call("GET", "registrations", ticket).status_code == 401

            body = {"ticket": ticket, "church_name": "  TEST_Gate   Church ", "category_id": kas["id"],
                    "incharge_name": "Leader", "mobile": "+91 98400 00001"}
            # Checked fields
            assert call("POST", "gate/register", json={**body, "mobile": "12345"}).json()["detail"] == "bad_mobile"
            assert call("POST", "gate/register", json={**body, "category_id": "nope"}).json()["detail"] == "bad_category"
            assert call("POST", "gate/register", json={**body, "ticket": "x.y.z"}).status_code == 401

            first = call("POST", "gate/register", json=body)
            assert first.status_code == 200, first.text
            one = first.json()
            made.append(one["id"])
            assert one["existing"] is False and one["confirmed"] is False and one["token"].startswith("KAS-") and one["church_name"] == "TEST_Gate Church"

            # Until the desk confirms: in the desk's list only, and a repeat gives back the same sign-up
            assert one["id"] not in call("GET", "registrations", reg_token).text
            assert one["id"] not in requests.get(f"{API}/public/state", timeout=15).text
            status = lambda i: call("GET", f"gate/requests/{i}/status").json()
            assert status(one["id"]) == {"status": "pending"}
            for no in [None, judge_token]:
                want = 403 if no else 401
                assert call("GET", "gate/requests", no).status_code == want
                assert call("POST", f"gate/requests/{one['id']}/approve", no).status_code == want
                assert call("DELETE", f"gate/requests/{one['id']}", no).status_code == want
            assert [r["mobile"] for r in call("GET", "gate/requests", reg_token).json() if r["id"] == one["id"]] == ["9840000001"]
            again = call("POST", "gate/register", json={**body, "mobile": "9840000002"}).json()
            assert again["existing"] is True and again["id"] == one["id"] and again["token"] == one["token"]

            # Its number is taken already: the desk's next team in this category gets another one
            desk = call("POST", "registrations", reg_token, json={"church_name": "TEST_Gate Desk", "category_id": kas["id"],
                                                                  "incharge_name": "X", "mobile": "9840000009"}).json()
            made.append(desk["id"])
            assert int(desk["token"].split("-")[1]) == int(one["token"].split("-")[1]) + 1

            # The desk confirms: same token, last in the queue; pressing twice changes nothing
            yes = call("POST", f"gate/requests/{one['id']}/approve", reg_token)
            assert yes.status_code == 200 and yes.json()["token"] == one["token"], yes.text
            assert yes.json()["queue_position"] > desk["queue_position"]
            assert call("POST", f"gate/requests/{one['id']}/approve", admin_token).json()["token"] == one["token"]
            assert status(one["id"]) == {"status": "confirmed"}
            assert one["id"] not in call("GET", "gate/requests", reg_token).text

            # Same phone, or same church name, in the same category: the same token comes back
            again = call("POST", "gate/register", json={**body, "church_name": "Another name"}).json()
            assert again["existing"] is True and again["token"] == one["token"]
            again = call("POST", "gate/register", json={**body, "mobile": "9840000002", "church_name": "test_gate church"}).json()
            assert again["existing"] is True and again["token"] == one["token"]
            again = call("POST", "gate/register", json={**body, "mobile": "9840000003", "church_name": "Test_Gate C.S.I. Church"}).json()
            assert again["existing"] is True and again["token"] == one["token"]

            # Saved cleaned, marked as from the gate, on the queue, no phone number in public
            reg = next(r for r in call("GET", "registrations", reg_token).json() if r["id"] == one["id"])
            assert reg["mobile"] == "9840000001" and reg["source"] == "gate" and reg["status"] == "waiting"
            assert "9840000001" not in requests.get(f"{API}/public/state", timeout=15).text

            # Another category is a new sign-up
            other = call("POST", "gate/register", json={**body, "category_id": kaj["id"]}).json()
            made.append(other["id"])
            assert other["existing"] is False
            assert call("POST", f"gate/requests/{other['id']}/approve", reg_token).json()["token"].startswith("KAJ-")

            # One scan cannot make endless registrations
            for i in range(2):
                r = call("POST", "gate/register", json={**body, "church_name": f"TEST_Gate {i}", "mobile": f"98400001{i}0"}).json()
                made.append(r["id"])
            r = call("POST", "gate/register", json={**body, "church_name": "TEST_Gate 9", "mobile": "9840000190"})
            assert r.status_code == 429

            # A sign-up the desk removes never joins the queue
            assert call("DELETE", f"gate/requests/{made[-1]}", reg_token).status_code == 200
            assert status(made[-1])["status"] == "gone"
            assert call("POST", f"gate/requests/{made[-1]}/approve", reg_token).status_code == 404

            # Turning the gate off, or off and on again, ends the ticket
            call("PUT", "gate", admin_token, json={"enabled": False})
            assert call("POST", "gate/register", json=body).json()["detail"] == "gate_closed"
            call("PUT", "gate", admin_token, json={"enabled": True})
            assert call("POST", "gate/register", json=body).json()["detail"] == "ticket_expired"
        finally:
            call("PUT", "gate", admin_token, json={"enabled": False})
            for rid in made:
                call("DELETE", f"gate/requests/{rid}", admin_token)
                call("DELETE", f"registrations/{rid}", admin_token)

    def test_gate_links_form_signup(self, admin_token, reg_token, categories):
        """A team that also signed up in the Google Form shows as done in the desk's list."""
        def call(method, path, token=None, **kw):
            return requests.request(method, f"{API}/{path}", headers=_hdr(token) if token else {}, timeout=30, **kw)

        before = call("GET", "form-link", admin_token).json().get("url", "")
        link = call("PUT", "form-link", admin_token, json={"url": "https://docs.google.com/spreadsheets/d/TEST_gate_sheet_id_0123456789/edit"})
        if link.status_code != 200:
            pytest.skip("No test sheet is served here")
        made = None
        try:
            entries = call("GET", "form-list", reg_token).json()["entries"]
            entry = next(e for e in entries if e["mobile"] and len(e["category_ids"]) == 1)
            cat_id = entry["category_ids"][0]
            call("PUT", "gate", admin_token, json={"enabled": True})
            code = call("GET", "gate/code", reg_token).json()["code"]
            ticket = call("POST", "gate/ticket", json={"code": code}).json()["ticket"]
            r = call("POST", "gate/register", json={"ticket": ticket, "church_name": "TEST_Gate Form", "category_id": cat_id,
                                                     "incharge_name": "X", "mobile": entry["mobile"]}).json()
            made = r["id"]
            assert call("POST", f"gate/requests/{made}/approve", reg_token).status_code == 200
            reg = next(x for x in call("GET", "registrations", reg_token).json() if x["id"] == made)
            assert reg["form_key"] == entry["key"]
        finally:
            call("PUT", "gate", admin_token, json={"enabled": False})
            if made:
                call("DELETE", f"registrations/{made}", admin_token)
            call("PUT", "form-link", admin_token, json={"url": before})
