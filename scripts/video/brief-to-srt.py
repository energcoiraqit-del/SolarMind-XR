#!/usr/bin/env python3
"""Build the pitch-video subtitle files from the video brief.

Source of truth: docs/demo/video-brief.en.md, section 2 (shot table with the
"VO (AR, ...)" and "Subtitle (EN)" columns) and section 2.2 (timing method:
words per second and the flag threshold). docs/demo/video-brief.ar.md is read
too and must carry the same lines and slots, so the two briefs cannot drift.

Output:
  docs/demo/subtitles/pitch-en.srt   English subtitles (burned in + sidecar)
  docs/demo/subtitles/pitch-ar.srt   Arabic subtitles, UTF-8, each line
                                     wrapped in U+200F (RLM) so mixed Latin
                                     text, digits and end punctuation stay in
                                     place in right-to-left rendering.

Rules applied:
  - every shot with a VO line gets cues that start at the shot start and end
    no later than the shot end (minus a small gap);
  - max 42 characters per line (combining marks such as Arabic diacritics are
    not counted), max 2 lines per cue; longer lines become consecutive cues,
    split at sentence or clause punctuation where possible;
  - cue timing for BOTH languages follows the same window per shot, sized to
    the slower of the two spoken estimates plus a short hold, because the
    English subtitles run under the Arabic voice. Times are estimates; align
    them to the recorded VO in the editor.
  - FAIL (exit 2) if any line's spoken time, counted by the brief's own
    method, is over its slot; also fail if it is over the brief's flag
    threshold (90%) unless --allow-flagged is given (then it only warns).

Usage:
  python scripts/video/brief-to-srt.py            # write the .srt files
  python scripts/video/brief-to-srt.py --check    # exit 1 if files are stale
  python scripts/video/brief-to-srt.py --force    # write even if a line is too
                                                  # long (reported, exit 3)
Exit codes: 0 ok, 1 stale (--check), 2 brief error / timing rule broken,
3 files written with --force despite a broken timing rule.
"""
from __future__ import annotations

import argparse
import re
import sys
import unicodedata
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BRIEF_EN = ROOT / "docs" / "demo" / "video-brief.en.md"
BRIEF_AR = ROOT / "docs" / "demo" / "video-brief.ar.md"
OUT_DIR = ROOT / "docs" / "demo" / "subtitles"

MAX_CHARS = 42
MAX_LINES = 2
HOLD_S = 1.0      # extra on-screen time after the estimated speech ends
END_GAP_S = 0.1   # a cue never touches the next shot's first cue
MIN_CUE_S = 1.2   # shortest readable cue
RLM = "\u200f"
EMPTY = {"", "—", "-", "–"}


FORCED: list[bool] = []


class BriefError(Exception):
    pass


def die(msg: str, code: int = 2) -> None:
    print(f"ERROR: {msg}", file=sys.stderr)
    sys.exit(code)


# --------------------------------------------------------------------------
# Markdown table parsing
# --------------------------------------------------------------------------

def split_row(line: str) -> list[str]:
    s = line.strip()
    if not (s.startswith("|") and s.endswith("|")):
        raise BriefError(f"not a table row: {line!r}")
    s = s[1:-1]
    cells, cur, i = [], [], 0
    while i < len(s):
        if s[i] == "\\" and i + 1 < len(s) and s[i + 1] == "|":
            cur.append("|")
            i += 2
            continue
        if s[i] == "|":
            cells.append("".join(cur).strip())
            cur = []
        else:
            cur.append(s[i])
        i += 1
    cells.append("".join(cur).strip())
    return cells


def find_table(text: str, must_have: list[str], label: str) -> list[dict[str, str]]:
    """Return the rows (as header->cell dicts) of the first table whose header
    contains every string in must_have (case-insensitive)."""
    lines = text.splitlines()
    for i, line in enumerate(lines):
        if not line.strip().startswith("|"):
            continue
        low = line.lower()
        if all(m.lower() in low for m in must_have):
            header = split_row(line)
            if i + 1 >= len(lines) or not re.match(r"^\s*\|[\s:\-|]+\|\s*$", lines[i + 1]):
                raise BriefError(f"{label}: header row found but no separator row after it")
            rows = []
            for row in lines[i + 2:]:
                if not row.strip().startswith("|"):
                    break
                cells = split_row(row)
                if len(cells) != len(header):
                    raise BriefError(
                        f"{label}: row has {len(cells)} cells, header has {len(header)}: {row[:80]!r}")
                rows.append(dict(zip(header, cells)))
            if not rows:
                raise BriefError(f"{label}: table is empty")
            return rows
    raise BriefError(f"{label}: no table with columns {must_have}")


def col(header_keys, *needles: str) -> str:
    for k in header_keys:
        if all(n.lower() in k.lower() for n in needles):
            return k
    raise BriefError(f"no column containing {needles} in {list(header_keys)}")


def strip_md(s: str) -> str:
    s = re.sub(r"\*\*(.+?)\*\*", r"\1", s)
    s = re.sub(r"(?<!\w)\*(.+?)\*(?!\w)", r"\1", s)
    s = re.sub(r"`([^`]*)`", r"\1", s)
    s = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)
    return re.sub(r"\s+", " ", s).strip()


TIME_RE = re.compile(r"(\d+):(\d{2})\s*[–—-]\s*(\d+):(\d{2})")


def parse_slot(cell: str, label: str) -> tuple[int, int]:
    m = TIME_RE.search(cell)
    if not m:
        raise BriefError(f"{label}: cannot read time range from {cell!r}")
    a = int(m[1]) * 60 + int(m[2])
    b = int(m[3]) * 60 + int(m[4])
    if b <= a:
        raise BriefError(f"{label}: slot end before start in {cell!r}")
    return a, b


@dataclass
class Shot:
    n: int
    start: int
    end: int
    ar: str
    en: str

    @property
    def slot(self) -> int:
        return self.end - self.start


def read_shots(path: Path, lang_of_brief: str) -> list[Shot]:
    text = path.read_text(encoding="utf-8")
    if lang_of_brief == "en":
        rows = find_table(text, ["VO (AR", "Subtitle (EN)"], path.name)
        k = rows[0].keys()
        c_n, c_t = col(k, "#"), col(k, "time")
        c_len = col(k, "length")
        c_ar, c_en = col(k, "vo (ar"), col(k, "subtitle (en)")
    else:
        rows = find_table(text, ["التعليق (عربي", "الترجمة (إنجليزي)"], path.name)
        k = rows[0].keys()
        c_n, c_t = col(k, "#"), col(k, "الزمن")
        c_len = col(k, "الطول")
        c_ar, c_en = col(k, "التعليق"), col(k, "الترجمة")
    shots = []
    for r in rows:
        label = f"{path.name} shot {r[c_n]!r}"
        try:
            n = int(strip_md(r[c_n]))
        except ValueError:
            raise BriefError(f"{label}: shot number is not an integer")
        a, b = parse_slot(r[c_t], label)
        m = re.search(r"\d+", r[c_len])
        if not m or int(m[0]) != b - a:
            raise BriefError(f"{label}: length column {r[c_len]!r} does not match time {r[c_t]!r}")
        ar, en = strip_md(r[c_ar]), strip_md(r[c_en])
        if (ar in EMPTY) != (en in EMPTY):
            raise BriefError(f"{label}: one language has a line and the other has none")
        shots.append(Shot(n, a, b, "" if ar in EMPTY else ar, "" if en in EMPTY else en))
    # Slots must be contiguous, numbered 1..N and start at 0:00.
    for i, s in enumerate(shots):
        if s.n != i + 1:
            raise BriefError(f"{path.name}: shots not numbered 1..N (found {s.n} at position {i + 1})")
        prev_end = 0 if i == 0 else shots[i - 1].end
        if s.start != prev_end:
            raise BriefError(f"{path.name}: shot {s.n} starts at {s.start}s, previous ends at {prev_end}s")
    return shots


def read_method(text: str) -> tuple[float, float, float]:
    """Rates and flag threshold from section 2.2 of the English brief."""
    m_ar = re.search(r"Arabic VO\s*\**\s*([\d.]+)\s*words/s", text)
    m_en = re.search(r"English subtitle\s*\**\s*([\d.]+)\s*words/s", text)
    m_fl = re.search(r"over\s*\**\s*(\d+)%\s*\**\s*of its slot", text)
    if not (m_ar and m_en and m_fl):
        raise BriefError("section 2.2: cannot read the words/second rates or the flag threshold")
    return float(m_ar[1]), float(m_en[1]), int(m_fl[1]) / 100.0


def read_expected_counts(text: str) -> dict[int, tuple[int, int]]:
    """Spoken word counts ('after' values) from the 2.2 table, used as a
    self-check of the word-counting rules below."""
    try:
        rows = find_table(text, ["AR words", "EN words"], "section 2.2")
    except BriefError:
        return {}
    k = rows[0].keys()
    c_n, c_ar, c_en = col(k, "#"), col(k, "ar words"), col(k, "en words")

    def after(cell: str) -> int | None:
        part = cell.split("→")[-1]
        m = re.search(r"\((\d+)\s*spoken\)", part) or re.search(r"\d+", part)
        return int(m[1] if m.re.groups else m[0]) if m else None

    out = {}
    for r in rows:
        if not re.fullmatch(r"\d+", strip_md(r[c_n])):
            continue
        a, e = after(r[c_ar]), after(r[c_en])
        if a is not None and e is not None:
            out[int(strip_md(r[c_n]))] = (a, e)
    return out


# --------------------------------------------------------------------------
# Spoken word count (section 2.2 rules)
# --------------------------------------------------------------------------

DATE_RE = re.compile(r"^\d{1,2}/\d{1,2}/\d{4}$")
PRODUCT = "solarmind-xr"


def number_words(n: int, lang: str) -> int:
    """Words a number takes when read aloud (0-99 exact; larger rough)."""
    if n < 13:
        return 1
    if n < 20:
        return 2 if lang == "ar" else 1   # خمسة عشر / fifteen
    if n < 100:
        return 1 if n % 10 == 0 else 2   # أربعة وعشرون / twenty-four
    return 1 + number_words(n % 100, lang) if n % 100 else 2


def spoken_words(text: str, lang: str) -> int:
    total = 0
    for tok in text.split():
        core = tok.strip(".,;:!?،؛؟«»\"'()[]")
        if not core:
            continue
        if core.lower() == PRODUCT:
            total += 4                      # Solar-Mind-X-R
        elif DATE_RE.match(core):
            total += 7 if lang == "ar" else 5
        elif core.isdigit():
            total += number_words(int(core), lang)
        else:
            total += 1
    return total


# --------------------------------------------------------------------------
# Line splitting
# --------------------------------------------------------------------------

def vlen(s: str) -> int:
    """Visible characters: combining marks (Arabic diacritics) not counted."""
    return sum(1 for ch in s if not unicodedata.combining(ch) and ch not in (RLM,))


def wrap_two(words: list[str]) -> list[str] | None:
    """Balanced wrap into 1 or 2 lines of <= MAX_CHARS, or None."""
    one = " ".join(words)
    if vlen(one) <= MAX_CHARS:
        return [one]
    best = None
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        if vlen(a) <= MAX_CHARS and vlen(b) <= MAX_CHARS:
            # Shortest longest line wins, but a break after a sentence end
            # (or a comma) is preferred and a break right after ":" avoided.
            last = words[i - 1]
            bonus = 10 if re.search(r"[.!?;؟؛]$", last) else 5 if re.search(r"[,،]$", last) else 0
            if last.endswith(":"):
                bonus = -10
            score = max(vlen(a), vlen(b)) - bonus
            if best is None or score < best[0]:
                best = (score, [a, b])
    return best[1] if best else None


CLAUSE_END = re.compile(r"[.!?;؟؛]$")   # ":" introduces what follows, so it never ends a cue
SOFT_END = re.compile(r"[,،]$")


def split_units(text: str) -> list[list[str]]:
    """Split into sentence/clause units (lists of words)."""
    units, cur = [], []
    for w in text.split():
        cur.append(w)
        if CLAUSE_END.search(w):
            units.append(cur)
            cur = []
    if cur:
        units.append(cur)
    return units


def chunk_unit(words: list[str]) -> list[list[str]]:
    """Cut one unit that does not fit a cue into cue-sized pieces, preferring
    to cut after a comma, else at the longest prefix that fits."""
    out = []
    while words:
        if wrap_two(words):
            out.append(words)
            break
        fit = 0
        for i in range(1, len(words) + 1):
            if wrap_two(words[:i]):
                fit = i
            else:
                break
        if fit == 0:
            raise BriefError(f"a single word is longer than {MAX_CHARS} characters: {words[0]!r}")
        cut = fit
        for j in range(fit, max(fit // 2, 1) - 1, -1):
            if SOFT_END.search(words[j - 1]):
                cut = j
                break
        out.append(words[:cut])
        words = words[cut:]
    return out


def to_cues(text: str) -> list[list[str]]:
    """Text -> list of cues, each a list of 1-2 lines."""
    pieces: list[list[str]] = []
    for unit in split_units(text):
        pieces.extend(chunk_unit(unit))
    # Merge short consecutive pieces when they still fit in one cue.
    merged: list[list[str]] = []
    for p in pieces:
        if merged and wrap_two(merged[-1] + p):
            merged[-1] = merged[-1] + p
        else:
            merged.append(p)
    cues = []
    for words in merged:
        lines = wrap_two(words)
        assert lines and len(lines) <= MAX_LINES
        cues.append(lines)
    return cues


# --------------------------------------------------------------------------
# Timing and SRT output
# --------------------------------------------------------------------------

def ts(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3_600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"


def timed_cues(shot: Shot, cues: list[list[str]], lang: str, window: float):
    weights = [max(spoken_words(" ".join(c), lang), 1) for c in cues]
    total = sum(weights)
    out, t = [], float(shot.start)
    for i, (c, w) in enumerate(zip(cues, weights)):
        dur = window * w / total
        end = shot.start + window if i == len(cues) - 1 else t + dur
        out.append((t, end, c))
        t = end
    for a, b, _ in out:
        if b - a < MIN_CUE_S - 1e-9:
            print(f"WARNING: shot {shot.n} ({lang}): a cue is only {b - a:.2f}s on screen", file=sys.stderr)
    return out


def build(allow_flagged: bool, force: bool = False) -> dict[str, str]:
    en_text = BRIEF_EN.read_text(encoding="utf-8")
    rate_ar, rate_en, flag = read_method(en_text)
    shots = read_shots(BRIEF_EN, "en")
    shots_ar = read_shots(BRIEF_AR, "ar")

    # The two briefs must agree, line for line.
    if len(shots) != len(shots_ar):
        raise BriefError(f"briefs disagree: {len(shots)} shots (EN) vs {len(shots_ar)} (AR)")
    for a, b in zip(shots, shots_ar):
        for field in ("start", "end", "ar", "en"):
            if getattr(a, field) != getattr(b, field):
                raise BriefError(
                    f"shot {a.n}: '{field}' differs between video-brief.en.md and video-brief.ar.md:\n"
                    f"  EN brief: {getattr(a, field)!r}\n  AR brief: {getattr(b, field)!r}")
    total = shots[-1].end
    if total != 120:
        print(f"WARNING: shots total {total}s, the brief requires 120s (2:00)", file=sys.stderr)

    expected = read_expected_counts(en_text)
    errors, srt = [], {"en": [], "ar": []}
    print(f"Method from brief: AR {rate_ar} words/s, EN {rate_en} words/s, flag over {flag:.0%} of slot")
    print(f"{'#':>2} {'slot':>5} {'AR w':>5} {'AR s':>6} {'AR %':>5} {'EN w':>5} {'EN s':>6} {'EN %':>5}  cues AR/EN")
    for s in shots:
        if not s.en:
            print(f"{s.n:>2} {s.slot:>4}s  (no VO)")
            continue
        wa, we = spoken_words(s.ar, "ar"), spoken_words(s.en, "en")
        ta, te = wa / rate_ar, we / rate_en
        pa, pe = ta / s.slot, te / s.slot
        if s.n in expected and expected[s.n] != (wa, we):
            print(f"WARNING: shot {s.n}: counted {wa}/{we} spoken words (AR/EN), section 2.2 says "
                  f"{expected[s.n][0]}/{expected[s.n][1]}", file=sys.stderr)
        for lang, p, t in (("AR", pa, ta), ("EN", pe, te)):
            if p > 1.0:
                errors.append(f"shot {s.n} {lang}: spoken time {t:.1f}s is over its {s.slot}s slot ({p:.0%})")
            elif p > flag:
                msg = f"shot {s.n} {lang}: spoken time {t:.1f}s is {p:.0%} of its {s.slot}s slot (flag: over {flag:.0%})"
                if allow_flagged:
                    print(f"WARNING: {msg}", file=sys.stderr)
                else:
                    errors.append(msg)
        window = min(s.slot - END_GAP_S, max(ta, te) + HOLD_S)
        ca, ce = to_cues(s.ar), to_cues(s.en)
        print(f"{s.n:>2} {s.slot:>4}s {wa:>5} {ta:>5.1f}s {pa:>5.0%} {we:>5} {te:>5.1f}s {pe:>5.0%}  {len(ca)}/{len(ce)}")
        srt["ar"].extend(timed_cues(s, ca, "ar", window))
        srt["en"].extend(timed_cues(s, ce, "en", window))
    if errors:
        msg = "timing rule broken (section 2.2 of the brief):\n  " + "\n  ".join(errors)
        if not force:
            raise BriefError(msg)
        FORCED.append(True)
        print(f"ERROR (written anyway because of --force; fix the brief): {msg}", file=sys.stderr)

    files = {}
    for lang, cues in srt.items():
        blocks = []
        for i, (a, b, lines) in enumerate(cues, 1):
            for ln in lines:
                if vlen(ln) > MAX_CHARS:
                    raise BriefError(f"internal: line over {MAX_CHARS} chars: {ln!r}")
            if lang == "ar":
                lines = [f"{RLM}{ln}{RLM}" for ln in lines]
            blocks.append(f"{i}\n{ts(a)} --> {ts(b)}\n" + "\n".join(lines) + "\n")
        files[f"pitch-{lang}.srt"] = "\n".join(blocks)
    return files


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--check", action="store_true", help="do not write; exit 1 if the .srt files are out of date")
    ap.add_argument("--allow-flagged", action="store_true",
                    help="lines over the brief's flag threshold (but within the slot) only warn")
    ap.add_argument("--force", action="store_true",
                    help="write the files even if a line breaks the timing rule (still reported as ERROR, exit 3)")
    args = ap.parse_args()
    try:
        files = build(args.allow_flagged, args.force)
    except BriefError as e:
        die(str(e))
    stale = []
    for name, content in files.items():
        p = OUT_DIR / name
        if args.check:
            if not p.exists() or p.read_text(encoding="utf-8") != content:
                stale.append(name)
        else:
            OUT_DIR.mkdir(parents=True, exist_ok=True)
            p.write_bytes(content.encode("utf-8"))   # UTF-8, no BOM, LF
            print(f"wrote {p.relative_to(ROOT)} ({content.count(' --> ')} cues)")
    if stale:
        die("out of date, run scripts/video/brief-to-srt.py: " + ", ".join(stale), 1)
    if args.check:
        print("subtitles are in sync with the brief")
    if args.force and FORCED:
        sys.exit(3)


if __name__ == "__main__":
    main()
