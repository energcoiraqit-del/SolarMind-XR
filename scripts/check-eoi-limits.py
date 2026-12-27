#!/usr/bin/env python3
"""Check the EOI form answers in docs/proposal/12-eoi-form-answers.md against the form's limits.

Each answer block in that file looks like:

    <!-- answer id="Q17" min="100" max="150" unit="words" -->
    ```text
    ...answer...
    ```
    Counted: 142 words, 880 characters.

The script counts words (runs of non-space characters, as the Jotform word
counter does) and characters, checks min/max, checks that the "Counted:" line
matches, and flags [PLACEHOLDERS]. Exit code 1 if any limit or stated count is wrong.

Usage: python scripts/check-eoi-limits.py [path-to-12-eoi-form-answers.md]
"""
import re
import sys
from pathlib import Path

DEFAULT = Path(__file__).resolve().parent.parent / "docs" / "proposal" / "12-eoi-form-answers.md"

BLOCK = re.compile(
    r'<!-- answer id="(?P<id>[^"]+)" min="(?P<min>\d+)" max="(?P<max>\d+)" unit="(?P<unit>words|chars)" -->\s*'
    r"```text\n(?P<text>.*?)\n```\s*\n(?P<counted>Counted:[^\n]*)?",
    re.S,
)
COUNTED = re.compile(r"Counted:\s*([\d,]+)\s*words?,\s*([\d,]+)\s*characters")
PLACEHOLDER = re.compile(r"\[[A-Z][^\]]*\]")


def main() -> int:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT
    doc = path.read_text(encoding="utf-8")
    failures = 0
    rows = []
    for m in BLOCK.finditer(doc):
        text = m.group("text").strip()
        words = len(re.findall(r"\S+", text))
        chars = len(text)
        lo, hi, unit = int(m.group("min")), int(m.group("max")), m.group("unit")
        value = words if unit == "words" else chars
        problems = []
        if value < lo:
            problems.append(f"below minimum {lo} {unit}")
        if value > hi:
            problems.append(f"above maximum {hi} {unit}")
        stated = COUNTED.search(m.group("counted") or "")
        if not stated:
            problems.append("no 'Counted:' line")
        else:
            sw, sc = (int(x.replace(",", "")) for x in stated.groups())
            if (sw, sc) != (words, chars):
                problems.append(f"stated count {sw} words/{sc} chars is wrong")
        ph = PLACEHOLDER.findall(text)
        status = "FAIL: " + "; ".join(problems) if problems else "OK"
        if problems:
            failures += 1
        note = f" (placeholders: {len(ph)}, recount after filling)" if ph else ""
        rows.append(f"{m.group('id'):<10} {words:>4} words {chars:>5} chars  limit {lo}-{hi} {unit:<5}  {status}{note}")
    if not rows:
        print(f"No answer blocks found in {path}")
        return 1
    print(f"Checked {len(rows)} answers in {path}")
    print("\n".join(rows))
    print("ALL OK" if failures == 0 else f"{failures} answer(s) FAILED")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
