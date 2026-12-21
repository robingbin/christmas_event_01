"""Reads the answers of a Google Form from its Google Sheet (shared as "Anyone with the link - Viewer")."""
import csv
import hashlib
import io
import os
import re
import unicodedata
import urllib.error
import urllib.request

# Only this address is ever contacted. The setting exists so tests can use a local stand-in.
SHEETS_BASE = os.environ.get("GOOGLE_SHEETS_BASE", "https://docs.google.com").rstrip("/")
MAX_BYTES = 2_000_000


class SheetError(Exception):
    """The message is shown to the admin."""


def parse_sheet_url(url: str) -> tuple:
    """Return (sheet id, tab id) from a Google Sheets link."""
    m = re.match(r"https://docs\.google\.com/spreadsheets/(?:u/\d+/)?d/([A-Za-z0-9_-]{20,})(?:[/?#]|$)", url.strip())
    if not m:
        raise SheetError("This is not a Google Sheets link. Open the form's answers sheet and copy its address.")
    gid = re.search(r"[?#&]gid=(\d+)", url)
    return m.group(1), gid.group(1) if gid else ""


def download(sheet_id: str, gid: str = "") -> str:
    url = f"{SHEETS_BASE}/spreadsheets/d/{sheet_id}/export?format=csv" + (f"&gid={gid}" if gid else "")
    try:
        with urllib.request.urlopen(url, timeout=20) as res:
            if "text/csv" not in res.headers.get("Content-Type", ""):
                raise SheetError("Google asks for a login. Share the sheet as \"Anyone with the link - Viewer\".")
            data = res.read(MAX_BYTES + 1)
    except urllib.error.HTTPError as e:
        if e.code in (400, 401, 403, 404, 410):
            raise SheetError("The sheet cannot be opened. Check the link and share it as \"Anyone with the link - Viewer\".")
        raise SheetError(f"Google answered with error {e.code}. It is tried again every minute.")
    except OSError:
        raise SheetError("Google cannot be reached. Check the internet connection.")
    if len(data) > MAX_BYTES:
        raise SheetError("The sheet is too large.")
    return data.decode("utf-8-sig", errors="replace")


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", text or "")).strip().lower()


# The first matching column wins. "pastorate" comes before "team" because its title also contains "church name".
COLUMNS = [
    ("submitted", ("timestamp", "நேரமுத்திரை")),
    ("event", ("நிகழ்ச்சி", "event", "category", "program")),
    ("pastorate", ("சேகர", "pastorate")),
    ("incharge_name", ("பொறுப்பாளர்", "ஆசான்", "incharge", "in charge", "leader")),
    ("mobile", ("தொலைபேசி", "கைபேசி", "mobile", "phone")),
    ("team", ("சபையின் பெயர்", "குழு", "church", "team")),
]


def parse_entries(text: str) -> list:
    rows = list(csv.reader(io.StringIO(text, newline="")))
    heads = [_norm(h) for h in rows[0]] if rows else []
    where = {}
    for field, words in COLUMNS:
        for i, head in enumerate(heads):
            if i not in where.values() and any(_norm(w) in head for w in words):
                where[field] = i
                break
    if "event" not in where or "team" not in where:
        raise SheetError("This sheet has no columns for the event and the church or team name. Check that it is the form's answers sheet.")

    entries, seen = [], {}
    for row in rows[1:]:
        e = {f: re.sub(r"\s+", " ", row[where[f]]).strip()[:200] if f in where and where[f] < len(row) else "" for f, _ in COLUMNS}
        if not (e["team"] or e["pastorate"] or e["mobile"]):
            continue
        # The submit time names an answer, so correcting a name or number in the sheet keeps its token
        base = e["submitted"] or hashlib.sha256("|".join(e.values()).encode()).hexdigest()[:16]
        seen[base] = seen.get(base, 0) + 1
        e["key"] = base if seen[base] == 1 else f"{base} #{seen[base]}"
        entries.append(e)
    return entries


KINDS = [
    ("களியல்", "kaliyal"),
    ("கோலாட்ட", "kolattam"),
    ("குழுப்பாடல்", "குழு பாடல்", "group song", "choir"),
    ("லாரி", "பவனி", "lorry"),
]
SPLITS = [
    [("சீனியர்", "senior"), ("ஜூனியர்", "ஜுனியர்", "junior")],
    [("நிறுவன", "institution"), ("சபை", "church")],
]


def _has(text: str, words) -> bool:
    return any(_norm(w) in text for w in words)


def match_categories(event: str, categories: list) -> list:
    """Ids of the categories an answer can belong to. More than one means the desk has to choose."""
    ev = _norm(event)
    found = [(c["id"], _norm(c["name"])) for c in categories]
    exact = [i for i, name in found if name == ev]
    if exact:
        return exact
    kind = next((k for k in KINDS if _has(ev, k)), None)
    if not kind:
        return []
    found = [(i, name) for i, name in found if _has(name, kind)]
    for split in SPLITS:
        wanted = next((w for w in split if _has(ev, w)), None)
        if wanted:
            found = [f for f in found if _has(f[1], wanted)] or [f for f in found if not any(_has(f[1], w) for w in split)]
    return [i for i, _ in found]
