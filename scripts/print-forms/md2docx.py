import re, sys, os, zipfile
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.section import WD_ORIENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = __import__("pathlib").Path(__file__).resolve().parents[2].as_posix()
OUT = ROOT + "/Print-AR"
FONT = "Arial"
BODY = 12.5
AR = re.compile(r"[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]")


def set_fonts(rpr_parent, size=None, bold=None):
    rpr = rpr_parent.get_or_add_rPr()
    rf = rpr.find(qn("w:rFonts"))
    if rf is None:
        rf = OxmlElement("w:rFonts"); rpr.insert(0, rf)
    for a in ("asciiTheme", "hAnsiTheme", "cstheme", "eastAsiaTheme"):
        k = qn("w:" + a)
        if k in rf.attrib: del rf.attrib[k]
    for a in ("ascii", "hAnsi", "cs", "eastAsia"):
        rf.set(qn("w:" + a), FONT)
    if size:
        for tag in ("w:sz", "w:szCs"):
            e = rpr.find(qn(tag))
            if e is None:
                e = OxmlElement(tag); rpr.append(e)
            e.set(qn("w:val"), str(int(size * 2)))
    if bold:
        for tag in ("w:b", "w:bCs"):
            if rpr.find(qn(tag)) is None:
                rpr.append(OxmlElement(tag))
    return rpr


DOC = {"rtl": True, "compact": False}
LAT = re.compile(r"[A-Za-z]")


def is_rtl(text):
    t = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text or "")
    t = re.sub(r"^[-*+]\s+\[[ xX]\]\s+|^[-*+]\s+|^\d+[.)]\s+", "", t.strip())
    for ch in t:
        if AR.match(ch): return True
        if LAT.match(ch): return False
    return DOC["rtl"]


def bidi(p, text=None):
    if not is_rtl(text): return
    ppr = p._p.get_or_add_pPr()
    if ppr.find(qn("w:bidi")) is None:
        b = OxmlElement("w:bidi"); ppr.insert(0, b)


# Word reorders numeric tokens inside right-to-left text (24/1/2027 -> 2027/1/24,
# 3/1–14/1/2027 -> 2027/1/14–1/3, 600–900 -> 900–600, 15% -> %15).
# Wrapping each token in LRM marks (U+200E, invisible) keeps it left-to-right.
# Applied to the docx run text only; the markdown sources stay clean.
LRM = "\u200e"
NUM_LTR = re.compile(
    r"(?<![A-Za-z0-9_/.])(?<!\d[:\-–])"   # not inside a longer token or URL
    r"(?:US\$\s?\d[\d,.]*(?:\s?[–-]\s?\d[\d,.]*)?"          # US$ 600, US$ 600–900
    r"|\d+(?:[.,]\d+)*(?:\s?[/:–-]\s?\d+(?:[.,]\d+)*)+%?"   # dates, D/M, ranges, times
    r"|\d+(?:[.,]\d+)*%"                                       # 15% (Word shows %15)
    r")"
    r"(?![A-Za-z0-9_/]|[:\-–]\d)")


def ltr_nums(text):
    # idempotent: drop marks added earlier (by a caller or a recursive call), then re-mark
    return NUM_LTR.sub(lambda m: LRM + m.group(0) + LRM, text.replace(LRM, ""))


def add_run(p, text, bold=False, hl=False, size=None, mono=False, _split=True):
    size = size or BODY
    text = ltr_nums(text)
    ppr0 = p._p.pPr
    if _split and (ppr0 is None or ppr0.find(qn("w:bidi")) is None) and AR.search(text):
        idx = [k for k, ch in enumerate(text) if AR.match(ch)]
        i0, j = idx[0], idx[-1] + 1
        while j < len(text) and text[j] in ")]»:.،؟!":
            j += 1
        mid = text[i0:j]
        if not LAT.search(mid):
            r = None
            if text[:i0]: add_run(p, text[:i0], bold, hl, size, mono, False)
            r = add_run(p, mid, bold, hl, size, mono, False)
            rpr = r._r.get_or_add_rPr(); rpr.append(OxmlElement("w:rtl"))
            if text[j:]: add_run(p, text[j:], bold, hl, size, mono, False)
            return r
    r = p.add_run(text)
    rpr = set_fonts(r._r, size=size, bold=bold)
    if mono:
        rf = rpr.find(qn("w:rFonts"))
        rf.set(qn("w:ascii"), "Consolas"); rf.set(qn("w:hAnsi"), "Consolas")
    if hl:
        h = OxmlElement("w:highlight"); h.set(qn("w:val"), "yellow"); rpr.append(h)
    ppr = p._p.pPr
    p_rtl = ppr is not None and ppr.find(qn("w:bidi")) is not None
    if p_rtl and AR.search(text):
        rpr.append(OxmlElement("w:rtl"))
    return r


LINK = re.compile(r"\[([^\]]*)\]\(([^)]*)\)")
TOK = re.compile(r"\*\*|\[[^\]]+\]|`[^`]*`")


def inline(p, text, size=None, bold_all=False):
    size = size or BODY
    text = LINK.sub(r"\1", text)
    text = re.sub(r"<br\s*/?>", " ", text)
    bold = False
    pos = 0
    for m in TOK.finditer(text):
        if m.start() > pos:
            add_run(p, text[pos:m.start()], bold=bold or bold_all, size=size)
        t = m.group(0)
        if t == "**":
            bold = not bold
        elif t.startswith("`"):
            add_run(p, t[1:-1], bold=bold or bold_all, size=size, mono=True)
        elif t.strip("[] ") == "":
            add_run(p, "☐", bold=bold or bold_all, size=size)
        else:
            add_run(p, t, bold=bold or bold_all, size=size, hl=True)
        pos = m.end()
    if pos < len(text):
        add_run(p, text[pos:], bold=bold or bold_all, size=size)


def bi_split(text):
    """For English-first bilingual docs: split 'English · Arabic' into two parts."""
    if DOC["rtl"]:
        return None
    idx = [m.start() for m in re.finditer(r" · ", text)]
    for k in idx:
        a, b = text[:k], text[k + 3:]
        if LAT.search(a) and is_rtl(b) and a.count("**") % 2 == 0 and b.count("**") % 2 == 0 \
                and not AR.search(a.split(" · ")[-1]):
            # make sure 'a' ends the English part: first strong char of b is Arabic
            return a.rstrip(), b.strip()
    return None


def para(doc, text="", size=None, bold_all=False, indent=0, space_after=4, align=None, style=None, dir_text=None):
    p = doc.add_paragraph(style=style) if style else doc.add_paragraph()
    dt = dir_text if dir_text is not None else text
    bidi(p, dt)
    pf = p.paragraph_format
    pf.space_after = Pt(2 if DOC["compact"] else space_after); pf.space_before = Pt(0)
    pf.line_spacing = 1.0 if DOC["compact"] else 1.15
    if indent:
        if is_rtl(dt): pf.right_indent = Cm(indent)
        else: pf.left_indent = Cm(indent)
    if align:
        p.alignment = align
    if text:
        inline(p, text, size=size, bold_all=bold_all)
    return p


def hr(doc):
    p = para(doc, space_after=6)
    ppr = p._p.get_or_add_pPr()
    bdr = OxmlElement("w:pBdr"); b = OxmlElement("w:bottom")
    for k, v in (("val", "single"), ("sz", "6"), ("space", "1"), ("color", "808080")):
        b.set(qn("w:" + k), v)
    bdr.append(b); ppr.append(bdr)


def table_bidi(t):
    if not DOC["rtl"]: return
    tblPr = t._tbl.tblPr
    bv = OxmlElement("w:bidiVisual"); tblPr.append(bv)


def cell_text(cell, text, size, bold=False, center=False, shade=None):
    sp = bi_split(text.strip())
    if sp:
        cell_text(cell, sp[0], size, bold, center, shade)
        p2 = cell.add_paragraph(); bidi(p2, sp[1]); p2.paragraph_format.space_after = Pt(1)
        if center: p2.alignment = WD_ALIGN_PARAGRAPH.CENTER
        inline(p2, sp[1], size=size - 0.5, bold_all=bold)
        return
    p = cell.paragraphs[0]
    bidi(p, text)
    p.paragraph_format.space_after = Pt(1)
    if center:
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    inline(p, text.strip(), size=size, bold_all=bold)
    if shade:
        tcPr = cell._tc.get_or_add_tcPr()
        s = OxmlElement("w:shd"); s.set(qn("w:val"), "clear"); s.set(qn("w:color"), "auto"); s.set(qn("w:fill"), shade)
        tcPr.append(s)


def split_row(line):
    line = line.strip()
    if line.startswith("|"): line = line[1:]
    if line.endswith("|"): line = line[:-1]
    return [c for c in line.split("|")]


def pipe_table(doc, rows):
    header = split_row(rows[0])
    body = [split_row(r) for r in rows[2:]]
    ncol = len(header)
    size = BODY - 0.5 if ncol <= 4 else (11.5 if ncol <= 7 else 10.5)
    t = doc.add_table(rows=1 + len(body), cols=ncol)
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    table_bidi(t)
    # repeat header
    trPr = t.rows[0]._tr.get_or_add_trPr(); th = OxmlElement("w:tblHeader"); trPr.append(th)
    for i, h in enumerate(header):
        cell_text(t.cell(0, i), h, size, bold=True, center=True, shade="E7E6E6")
    for r, row in enumerate(body, start=1):
        row = (row + [""] * ncol)[:ncol]
        for i, c in enumerate(row):
            s = c.strip()
            center = bool(re.fullmatch(r"[☐\s\d😞🙁😐🙂😀#]*", s)) or len(s) <= 3
            cell_text(t.cell(r, i), c, size + (4 if s and set(s) <= set("☐ ") else 0), center=center)
        # min row height for empty write-in rows
        if all(not c.strip() or c.strip() == "☐" for c in row):
            tr = t.rows[r]._tr.get_or_add_trPr(); h = OxmlElement("w:trHeight")
            h.set(qn("w:val"), "510"); h.set(qn("w:hRule"), "atLeast"); tr.append(h)
    # column widths proportional to content length
    usable = DOC["usable"]
    def plen(x):
        return len(re.sub(r"\*\*|`|\[([^\]]*)\]\([^)]*\)", r"\1", x.strip()))
    lens = []
    for i in range(ncol):
        col = [header[i]] + [(r + [""] * ncol)[i] for r in body]
        lens.append(min(max([plen(c) for c in col] + [4]), 60))
    tot = sum(lens)
    widths = [usable * l / tot for l in lens]
    minw = 1.6
    widths = [max(w, minw) for w in widths]
    scale = usable / sum(widths)
    widths = [w * scale for w in widths]
    tblPr = t._tbl.tblPr
    lay = OxmlElement("w:tblLayout"); lay.set(qn("w:type"), "fixed"); tblPr.append(lay)
    t.autofit = False
    for i, w in enumerate(widths):
        t.columns[i].width = Cm(w)
        for c in t.columns[i].cells:
            c.width = Cm(w)
    para(doc, space_after=2)


def box(doc, w_px, h_px):
    t = doc.add_table(rows=1, cols=1)
    t.style = "Table Grid"
    table_bidi(t)
    w = Cm(w_px / 110 * 2.8); h = Cm(h_px / 90 * 2.3)
    t.cell(0, 0).width = w
    tr = t.rows[0]._tr.get_or_add_trPr(); e = OxmlElement("w:trHeight")
    e.set(qn("w:val"), str(int(h.emu / 635))); e.set(qn("w:hRule"), "exact"); tr.append(e)
    bidi(t.cell(0, 0).paragraphs[0])
    para(doc, space_after=2)


def build(lines, out_path, landscape=False, compact=False):
    global BODY
    first = next((l for l in lines if l.startswith("# ")), "")
    DOC["rtl"] = True; DOC["rtl"] = is_rtl(first[2:])
    DOC["compact"] = compact
    BODY = 12 if compact else 12.5
    doc = Document()
    sec = doc.sections[0]
    sec.page_width, sec.page_height = Cm(21.0), Cm(29.7)
    if landscape:
        sec.orientation = WD_ORIENT.LANDSCAPE
        sec.page_width, sec.page_height = Cm(29.7), Cm(21.0)
    for m in ("left_margin", "right_margin"):
        setattr(sec, m, Cm(2.0))
    sec.top_margin = sec.bottom_margin = Cm(1.8)
    DOC["usable"] = (sec.page_width - sec.left_margin - sec.right_margin) / 360000
    if compact:
        sec.left_margin = sec.right_margin = Cm(1.6)
        sec.top_margin = sec.bottom_margin = Cm(1.3)
        DOC["usable"] = (sec.page_width - sec.left_margin - sec.right_margin) / 360000
    sectPr = sec._sectPr
    if DOC["rtl"]:
        sectPr.append(OxmlElement("w:bidi"))
    # styles: Normal and headings
    st = doc.styles["Normal"]
    set_fonts(st.element, size=BODY)
    if DOC["rtl"]:
        ppr = st.element.get_or_add_pPr(); ppr.insert(0, OxmlElement("w:bidi"))
    for name in ("Heading 1", "Heading 2", "Heading 3"):
        s = doc.styles[name]
        set_fonts(s.element, bold=True)
        s.font.color.rgb = RGBColor(0, 0, 0)
    # default rtl language
    sizes = {1: 17, 2: 14.5, 3: 13.5}

    i = 0
    n = len(lines)
    while i < n:
        raw = lines[i].rstrip("\n")
        s = raw.strip()
        if not s or re.fullmatch(r"</?div[^>]*>", s):
            i += 1; continue
        if re.fullmatch(r"-{3,}|\*{3,}", s):
            hr(doc); i += 1; continue
        m = re.match(r"<table>.*width=\"(\d+)\".*height=\"(\d+)\"", s)
        if m:
            box(doc, int(m.group(1)), int(m.group(2))); i += 1; continue
        m = re.match(r"(#{1,6})\s+(.*)", s)
        if m:
            lvl = min(len(m.group(1)), 3)
            p = para(doc, style="Heading %d" % lvl, space_after=6, dir_text=m.group(2))
            p.paragraph_format.space_before = Pt(10 if lvl > 1 else 0)
            p.paragraph_format.keep_with_next = True
            if lvl == 1:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            inline(p, m.group(2), size=sizes[lvl], bold_all=True)
            for r in p.runs:
                r.font.color.rgb = RGBColor(0, 0, 0)
            i += 1; continue
        if s.startswith("|"):
            rows = []
            while i < n and lines[i].strip().startswith("|"):
                rows.append(lines[i]); i += 1
            pipe_table(doc, rows); continue
        lead = len(raw) - len(raw.lstrip(" "))
        ind = 0.8 * (lead // 2) if lead else 0
        if s.startswith(">"):
            # gather blockquote block
            block = []
            while i < n and lines[i].strip().startswith(">"):
                block.append(lines[i].strip()[1:].strip()); i += 1
            paras, cur = [], []
            for b in block:
                if b: cur.append(b)
                elif cur: paras.append(" ".join(cur)); cur = []
            if cur: paras.append(" ".join(cur))
            for q in paras:
                p = para(doc, q, indent=ind + 0.8, space_after=5)
                p.paragraph_format.left_indent = Cm(0.8); p.paragraph_format.right_indent = Cm(0.8)
                ppr = p._p.get_or_add_pPr(); bdr = OxmlElement("w:pBdr"); b = OxmlElement("w:right")
                for k, v in (("val", "single"), ("sz", "18"), ("space", "8"), ("color", "A6A6A6")):
                    b.set(qn("w:" + k), v)
                bdr.append(b); ppr.append(bdr)
            continue
        m = re.match(r"[-*+]\s+\[( |x|X)\]\s+(.*)", s)
        if m:
            body = m.group(2); sp = bi_split(body)
            p = para(doc, indent=ind + 0.3, dir_text=body, space_after=1 if sp else 4)
            add_run(p, ("☑" if m.group(1).strip() else "☐") + "  ", size=BODY + 1)
            inline(p, sp[0] if sp else body)
            if sp:
                p2 = para(doc, sp[1], indent=ind + 0.3, size=BODY - 0.5)
                p2.paragraph_format.right_indent = Cm(1.0)
            i += 1; continue
        m = re.match(r"[-*+]\s+(.*)", s)
        if m:
            p = para(doc, indent=ind + 0.3, dir_text=m.group(1))
            add_run(p, "•  "); inline(p, m.group(1)); i += 1; continue
        m = re.match(r"(\d+)[.)]\s+(.*)", s)
        if m:
            p = para(doc, indent=ind + 0.3, dir_text=m.group(2))
            add_run(p, m.group(1) + ". "); inline(p, m.group(2)); i += 1; continue
        sp = bi_split(s) if not s.startswith("#") else None
        if sp and not re.search(r"\.{4,}", s):
            para(doc, sp[0], indent=ind, space_after=1); para(doc, sp[1], indent=ind)
        else:
            para(doc, s, indent=ind)
        i += 1
    doc.save(out_path)


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        # <!-- ... --> blocks are staff-only notes: never printed
        return re.sub(r"<!--.*?-->", "", f.read(), flags=re.S).splitlines()


def section(lines, start_pat, end_pat):
    out, on = [], False
    for l in lines:
        if not on and re.match(start_pat, l.strip()):
            on = True; continue
        if on and re.match(end_pat, l.strip()):
            break
        if on: out.append(l)
    return out


JOBS = [
    ("01 استمارة موافقة ولي الأمر", "docs/consent/guardian-consent-ar.md"),
    ("02 نص الموافقة الشفهية للمتدرّبين","docs/consent/assent-script-ar.md"),
    ("03 كتاب طلب الموافقة من المدرسة أو المديرية", "docs/consent/school-permission-letter-ar.md"),
    ("04 ورقة معلومات المشاركين البالغين", "docs/consent/adult-info-sheet-ar.md"),
    ("05 استمارة موافقة المشارك البالغ", "docs/consent/adult-consent-form-ar.md"),
    ("06 كتاب طلب الموافقة من الكلية", "docs/consent/college-permission-letter-ar.md"),
    ("07 استمارة الإذن بالتصوير", "docs/consent/media-release-ar.md"),
    ("08 استمارة الرأي - ورقة المتدرّب فقط", None),
    ("09 استمارة الرأي - النسخة الكاملة", "docs/pilot/feedback-form-ar.md"),
    ("10 سجل تشغيل اختبار الكلية", "docs/pilot/run-sheet.md"),
    ("11 قائمة تحقق المدرّب","docs/consent/trainer-checklist.md"),
    ("12 طلب مراجعة أخلاقيات البحث", "docs/ethics/ethics-review-request.ar.md"),
    ("13 حزمة يوم التجربة الأولى للمدرّب والفريق", "docs/pilot/pilot0-day-pack.ar.md"),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, src in JOBS:
        path = os.path.join(OUT, name + ".docx")
        if src is None:
            fb = read("docs/pilot/feedback-form-ar.md")
            part = section(fb, r"## ورقة الطالب", r"-{3,}$")
            title = ["# استمارة الرأي القصيرة (للمتدرّب): SolarMind-XR", ""]
            build(title + part, path)
        else:
            build(read(src), path, landscape=src.endswith("run-sheet.md"), compact=src.endswith("guardian-consent-ar.md"))

    for name, _ in JOBS:
        path = os.path.join(OUT, name + ".docx")
        with zipfile.ZipFile(path) as z:
            assert z.testzip() is None
            x = z.read("word/document.xml").decode("utf-8")
            ok = x.count("<w:bidi/>")
            hl = x.count('w:highlight w:val="yellow"')
            md = len(re.findall(r"\*\*|\]\(", x))
        print(f"{os.path.getsize(path):>7}  bidi={ok}  highlights={hl}  md_leftovers={md}  {name}.docx")


if __name__ == "__main__":
    main()
