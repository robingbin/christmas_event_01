"""Reading the Google Form sheet. No server or internet needed; all people here are made up."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import google_form as gf  # noqa: E402

HEAD = "Timestamp,கலந்துக்கொள்ள விரும்பும் நிகழ்ச்சி?,சபையின் பெயர்/குழு பெயர்,சேகர சபையின் பெயர்,ஆசான் அல்லது பொறுப்பாளர் பெயர்,தொலைபேசி எண்\n"
CATS = [{"id": p, "name": n} for p, n in [
    ("KAS", "Kaliyal Senior"), ("KAJ", "Kaliyal Junior"), ("KOS", "Kolattam Senior"), ("KOJ", "Kolattam Junior"),
    ("CH", "Choir"), ("GSC", "Group Song - Churches"), ("GSI", "Group Song - Institutions")]]


def test_link():
    sid = "1AbCdEfGhIjKlMnOpQrStUvWxYz_0123456789-abcde"
    assert gf.parse_sheet_url(f"https://docs.google.com/spreadsheets/d/{sid}/edit?usp=sharing") == (sid, "")
    assert gf.parse_sheet_url(f" https://docs.google.com/spreadsheets/d/{sid}/edit?gid=77#gid=77 ") == (sid, "77")
    for bad in ("", "https://forms.gle/abc", f"http://127.0.0.1/spreadsheets/d/{sid}/", f"https://docs.google.com.evil.test/spreadsheets/d/{sid}/"):
        with pytest.raises(gf.SheetError):
            gf.parse_sheet_url(bad)


def test_rows():
    text = HEAD + '9/13/2026 21:27:06,களியல்-சீனியர்," Test  Team ",Test Pastorate,Leader,9000000001\n,,,,,\n' \
        + "9/13/2026 21:27:06,கோலாட்டம்,Second,,Leader,9000000002\n"
    a, b = gf.parse_entries(text)
    assert (a["team"], a["pastorate"], a["incharge_name"], a["mobile"]) == ("Test Team", "Test Pastorate", "Leader", "9000000001")
    assert a["key"] != b["key"]
    # A corrected name keeps the same key
    assert gf.parse_entries(text.replace("Second", "Fixed"))[1]["key"] == b["key"]
    for bad in ("", "a,b\n1,2\n"):
        with pytest.raises(gf.SheetError):
            gf.parse_entries(bad)


@pytest.mark.parametrize("event,expected", [
    ("களியல்-சீனியர்", ["KAS"]), ("களியல்-ஜூனியர்", ["KAJ"]), ("கோலாட்டம்", ["KOS", "KOJ"]),
    ("குழுப்பாடல்-சபைகள்", ["GSC"]), ("குழுப்பாடல்-நிறுவனங்கள்", ["GSI"]), ("Choir", ["CH"]), ("நாடகம்", [])])
def test_categories(event, expected):
    assert gf.match_categories(event, CATS) == expected


def test_group_song_without_its_own_category():
    assert gf.match_categories("குழுப்பாடல்-சபைகள்", CATS[:5]) == ["CH"]
