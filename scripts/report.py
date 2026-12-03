"""
Build the project report as a Word document from the markdown source.

    python3 scripts/report.py

Produces Project Report/ClickWise_Project_Report.docx: title page, declaration,
abstract, a table of contents, lists of figures and tables, numbered chapters,
captioned tables and figures, IEEE references, appendices and page numbers.
The markdown remains the editable source.
"""
import io
import re
import pathlib

from docx import Document
from docx.enum.text import (WD_ALIGN_PARAGRAPH, WD_BREAK, WD_TAB_ALIGNMENT,
                            WD_TAB_LEADER)
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'Project Report' / 'ClickWise_Project_Report.md'
OUT = ROOT / 'Project Report' / 'ClickWise_Project_Report.docx'
SHOTS = ROOT / 'screenshots'

BODY_FONT = 'Times New Roman'
BODY_SIZE = Pt(11)

# Figures sit immediately under the heading they illustrate, in this order.
FIGURES = [
    ('1.2 Motivation', '01-home.png', 4.4,
     'The ClickWise landing page. One action is offered: paste a message.'),
    ('5.2 Layer 1 — Concepts, Not Keywords', '03-verdict-critical.png', 4.4,
     'A KYC-phishing message reported Critical. The verdict leads with what the '
     'message asks the reader to do, not with a score.'),
    ('5.4 Layer 3 — Interaction Features', '04-evidence-and-techniques.png', 4.4,
     'Evidence and techniques. Each finding points at the fragment of the '
     'message that produced it, so the reader can check the reasoning.'),
    ('6.2 Message Analyser', '06-verdict-low-advice.png', 4.4,
     'Safety advice, dense with scam vocabulary, correctly reported Low — with '
     'the contrastive reason given: the message tells the reader not to act.'),
    ('6.3 Link Checker', 'fig-link-anatomy.png', 4.4,
     'The link-checker anatomy view. The registrable domain is highlighted and '
     'labelled; everything before it is chosen freely by whoever owns it.'),
    ('6.4 Multilingual Implementation', '12-hindi.png', 4.4,
     'The interface in Hindi. All 666 keys are translated, including the '
     'analyser, the guides and the quiz.'),
    ('6.4 Multilingual Implementation', '14-hinglish.png', 4.4,
     'A romanised Hinglish fraud, analysed rather than rejected: the imperative '
     '"PIN enter karo" is detected as a demand.'),
    ('6.5 Theming and Accessibility', 'theme-contrast.png', 4.4,
     'The high-contrast theme. Solid borders replace the translucency that '
     'carries structure elsewhere; every colour clears WCAG AAA.'),
    ('6.6 Awareness Modules', '10-quiz.png', 4.4,
     'The quiz. Every answer is followed by the reasoning, correct or not.'),
    ('8.5 The Working System', '07-no-keywords-caught.png', 4.4,
     'A complete fraud containing no scam vocabulary at all — no link, no OTP, '
     'no threat — reported High on structure alone.'),
    ('8.5 The Working System', '08-prompt-injection.png', 4.4,
     'Prompt injection. The message instructs the analyser to return a score '
     'of zero; it is reported Critical, and the attempt is named as a finding.'),
    ('8.5 The Working System', '16-mobile-verdict.png', 2.5,
     'A verdict at 390 px. The band, the score and the request stay above the fold.'),
]


def shade(cell, hex_colour):
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:fill'), hex_colour)
    cell._tc.get_or_add_tcPr().append(shd)


def field(paragraph, instruction, size=10):
    """Insert a Word field — python-docx has no API for these."""
    run = paragraph.add_run()
    begin = OxmlElement('w:fldChar')
    begin.set(qn('w:fldCharType'), 'begin')
    instr = OxmlElement('w:instrText')
    instr.set(qn('xml:space'), 'preserve')
    instr.text = instruction
    sep = OxmlElement('w:fldChar')
    sep.set(qn('w:fldCharType'), 'separate')
    end = OxmlElement('w:fldChar')
    end.set(qn('w:fldCharType'), 'end')
    for el in (begin, instr, sep, end):
        run._r.append(el)
    run.font.name = BODY_FONT
    run.font.size = Pt(size)


def add_page_numbers(section):
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    field(p, 'PAGE')


def force_font(style):
    """Clear the theme font a heading style inherits, so it uses BODY_FONT."""
    rpr = style.element.get_or_add_rPr()
    fonts = rpr.find(qn('w:rFonts'))
    if fonts is None:
        fonts = OxmlElement('w:rFonts')
        rpr.append(fonts)
    for attr in ('asciiTheme', 'hAnsiTheme', 'cstheme', 'eastAsiaTheme'):
        if fonts.get(qn(f'w:{attr}')) is not None:
            del fonts.attrib[qn(f'w:{attr}')]
    for attr in ('ascii', 'hAnsi', 'cs'):
        fonts.set(qn(f'w:{attr}'), BODY_FONT)


def style_document(doc):
    normal = doc.styles['Normal']
    normal.font.name = BODY_FONT
    normal.font.size = BODY_SIZE
    normal.paragraph_format.space_after = Pt(8)
    normal.paragraph_format.line_spacing = 1.15
    force_font(normal)
    for name, size in (('Heading 1', 15), ('Heading 2', 12.5), ('Heading 3', 11.5)):
        s = doc.styles[name]
        s.font.name = BODY_FONT
        force_font(s)
        s.font.size = Pt(size)
        s.font.bold = True
        s.font.color.rgb = RGBColor(0, 0, 0)
        s.paragraph_format.space_before = Pt(16 if size > 13 else 11)
        s.paragraph_format.space_after = Pt(6)
        s.paragraph_format.keep_with_next = True


def centred(doc, text, size=12, bold=False, after=6, before=0, italic=False):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_after = Pt(after)
    p.paragraph_format.space_before = Pt(before)
    r = p.add_run(text)
    r.bold = bold
    r.italic = italic
    r.font.size = Pt(size)
    r.font.name = BODY_FONT
    return p


def page_break(doc):
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def title_page(doc, meta):
    centred(doc, '', after=36)
    centred(doc, 'UNIVERSITY OF HYDERABAD', 17, True, after=4)
    centred(doc, 'School of Computer and Information Sciences', 12, after=34)
    centred(doc, 'PROJECT REPORT', 13, True, after=4)
    centred(doc, meta['course'], 11.5, after=38)
    centred(doc, meta['title'], 15.5, True, after=8)
    centred(doc, meta['subtitle'], 12, after=10, italic=True)
    centred(doc, meta['theme'], 11, after=44)
    centred(doc, 'Submitted by', 11, after=10)
    centred(doc, meta['author'], 13, True, after=3)
    centred(doc, f"Roll No. {meta['roll']}", 11.5, after=3)
    centred(doc, meta['programme'], 11.5, after=38)
    centred(doc, 'Under the guidance of', 11, after=10)
    centred(doc, meta['supervisor'], 13, True, after=44)
    centred(doc, meta['date'], 11)
    page_break(doc)


def dotted_entry(doc, text, page, indent=0.0, bold=False):
    """One contents line: text at the left, page number at the right margin."""
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_after = Pt(2)
    pf.space_before = Pt(6 if bold else 0)
    pf.left_indent = Inches(indent)
    pf.tab_stops.add_tab_stop(Inches(6.4), WD_TAB_ALIGNMENT.RIGHT, WD_TAB_LEADER.DOTS)
    r = p.add_run(text)
    r.bold = bold
    r.font.size = Pt(10.5)
    r.font.name = BODY_FONT
    r = p.add_run(f'\t{page}')
    r.bold = bold
    r.font.size = Pt(10.5)
    r.font.name = BODY_FONT


def contents_page(doc, outline, figures, tables, pages):
    """outline/figures/tables are built by scan(); pages maps a key to a number."""
    at = lambda key: pages.get(key, '—')

    doc.add_heading('Table of Contents', level=1)
    for level, text in outline:
        dotted_entry(doc, text, at(('h', text)), indent=0.0 if level == 1 else 0.3,
                     bold=level == 1)
    page_break(doc)

    doc.add_heading('List of Figures', level=1)
    for n, cap in figures:
        dotted_entry(doc, f'Figure {n}. {cap}', at(('f', str(n))))

    doc.add_heading('List of Tables', level=1)
    for n, cap in tables:
        dotted_entry(doc, f'Table {n}. {cap}', at(('t', str(n))))
    page_break(doc)


def scan(lines):
    """Pre-pass: the headings, figures and captioned tables, in document order."""
    outline, figures, tables = [], [], []
    fig_no = 0
    pending = None
    for line in lines:
        stripped = line.strip()
        m = re.match(r'^\*\*Table ([\d.A-C]+)\*\*\s*[—-]\s*(.+)$', stripped)
        if m:
            pending = m.groups()
            continue
        if stripped.startswith('|'):
            if pending and not re.fullmatch(r'\|[\s:|-]+\|', stripped):
                tables.append((pending[0], plain(pending[1])))
                pending = None
            continue
        if stripped.startswith('#'):
            level = len(stripped) - len(stripped.lstrip('#'))
            text = stripped.lstrip('# ').strip()
            outline.append((1 if level == 2 else 2, text))
            for anchor, fname, _w, cap in FIGURES:
                if anchor == text and (SHOTS / fname).exists():
                    fig_no += 1
                    figures.append((fig_no, plain(cap)))
    return outline, figures, tables


def plain(text):
    """Strip inline markup, and shorten a caption for the list of figures."""
    text = re.sub(r'\*\*(.+?)\*\*', r'\1', text)
    text = re.sub(r'`([^`]+)`', r'\1', text).strip()
    first = re.split(r'(?<=[.!?])\s', text)[0]
    return first if len(first) > 20 else text


def add_runs(paragraph, text):
    """Render **bold**, *italic* and `code` inline."""
    parts = re.split(r'(\*\*.+?\*\*|(?<!\*)\*(?!\*).+?(?<!\*)\*(?!\*)|`[^`]+`)', text)
    for part in parts:
        if not part:
            continue
        if part.startswith('**') and part.endswith('**'):
            paragraph.add_run(part[2:-2]).bold = True
        elif part.startswith('`') and part.endswith('`'):
            r = paragraph.add_run(part[1:-1])
            r.font.name = 'Consolas'
            r.font.size = Pt(9.5)
        elif part.startswith('*') and part.endswith('*'):
            paragraph.add_run(part[1:-1]).italic = True
        else:
            paragraph.add_run(part)


def caption(doc, kind, number, text, centre):
    p = doc.add_paragraph()
    if centre:
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(0 if centre else 10)
    p.paragraph_format.space_after = Pt(12 if centre else 4)
    p.paragraph_format.keep_with_next = not centre
    r = p.add_run(f'{kind} {number}')
    r.bold = True
    r.font.size = Pt(9.5)
    r = p.add_run(f'. {text}')
    r.font.size = Pt(9.5)
    r.italic = centre
    return p


def add_table(doc, rows, cap, number=None):
    if cap:
        caption(doc, 'Table', number, cap, centre=False)
    cols = max(len(r) for r in rows)
    table = doc.add_table(rows=len(rows), cols=cols)
    table.style = 'Table Grid'
    # Equal columns squeeze a long message column to a word per line. Size each
    # one by the length of what it has to hold.
    table.autofit = False
    layout = OxmlElement('w:tblLayout')
    layout.set(qn('w:type'), 'fixed')
    table._tbl.tblPr.append(layout)
    weights = []
    for ci in range(cols):
        longest = max((len(r[ci]) for r in rows if ci < len(r)), default=1)
        weights.append(min(max(longest, 6), 110) ** 0.75)
    total = sum(weights)
    widths = [Inches(max(0.72, 6.5 * w / total)) for w in weights]
    # cell.width alone is not enough: Word and LibreOffice lay a fixed table
    # out from w:tblGrid, so the grid has to carry the same numbers.
    grid = table._tbl.find(qn('w:tblGrid'))
    for col, width in zip(grid.findall(qn('w:gridCol')), widths):
        col.set(qn('w:w'), str(width.twips))
    for ri, row in enumerate(rows):
        for ci, text in enumerate(row):
            cell = table.cell(ri, ci)
            cell.width = widths[ci]
            cell.text = ''
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.space_before = Pt(2)
            add_runs(p, text)
            for run in p.runs:
                run.font.size = Pt(8.5)
                run.font.name = BODY_FONT
                if ri == 0:
                    run.bold = True
            if ri == 0:
                shade(cell, 'E8EAEE')
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def add_figure(doc, filename, width_in, cap, number):
    path = SHOTS / filename
    if not path.exists():
        print(f'  ! missing figure {filename}')
        return False
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.keep_with_next = True
    p.add_run().add_picture(str(path), width=Inches(width_in))
    caption(doc, 'Figure', number, cap, centre=True)
    return True


def add_code(doc, lines):
    for line in lines:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.left_indent = Inches(0.3)
        r = p.add_run(line if line.strip() else ' ')
        r.font.name = 'Consolas'
        r.font.size = Pt(8.5)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def build(meta, pages=None):
    pages = pages or {}
    md = io.open(SRC, encoding='utf-8').read()
    body = md[md.index('## Declaration'):]
    outline, fig_list, tab_list = scan(body.split('\n'))

    doc = Document()
    style_document(doc)
    for section in doc.sections:
        section.top_margin = section.bottom_margin = Inches(1)
        section.left_margin = section.right_margin = Inches(1)
    title_page(doc, meta)
    contents_page(doc, outline, fig_list, tab_list, pages)

    section = doc.sections[0]
    section.different_first_page_header_footer = True
    pg = OxmlElement('w:pgNumType')
    pg.set(qn('w:start'), '0')
    section._sectPr.append(pg)
    add_page_numbers(section)

    lines = body.split('\n')
    tables = figures = 0
    pending = None
    last_heading = ''
    i = 0

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        # "**Table 7.1** — Selected acceptance cases."
        m = re.match(r'^\*\*Table ([\d.A-C]+)\*\*\s*[—-]\s*(.+)$', stripped)
        if m:
            pending = m.groups()
            i += 1
            continue

        if stripped.startswith('```'):
            block = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith('```'):
                block.append(lines[i])
                i += 1
            add_code(doc, block)
            i += 1
            continue

        if stripped.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].strip().startswith('|'):
                cells = [c.strip() for c in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r':?-{2,}:?', c) for c in cells):
                    rows.append(cells)
                i += 1
            add_table(doc, rows, pending[1] if pending else None,
                      pending[0] if pending else None)
            if pending:
                tables += 1
            pending = None
            continue

        if stripped.startswith('---'):
            i += 1
            continue

        if stripped.startswith('#'):
            level = len(stripped) - len(stripped.lstrip('#'))
            text = stripped.lstrip('# ').strip()
            top = level == 2
            if top and last_heading:
                page_break(doc)
            doc.add_heading(text, level=1 if top else 2)
            last_heading = text
            for anchor, fname, width, cap in FIGURES:
                if anchor == text and add_figure(doc, fname, width, cap, figures + 1):
                    figures += 1
            i += 1
            continue

        if stripped.startswith(('- ', '* ')):
            p = doc.add_paragraph(style='List Bullet')
            p.paragraph_format.space_after = Pt(4)
            add_runs(p, stripped[2:])
            i += 1
            continue

        m = re.match(r'^(\d+)\.\s+(.*)$', stripped)
        if m:
            p = doc.add_paragraph()
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.left_indent = Inches(0.4)
            p.paragraph_format.first_line_indent = Inches(-0.4)
            p.paragraph_format.tab_stops.add_tab_stop(Inches(0.4))
            p.add_run(f'{m.group(1)}.\t')
            add_runs(p, m.group(2))
            i += 1
            continue

        if not stripped:
            i += 1
            continue

        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        if last_heading == 'References' and stripped.startswith('['):
            p.paragraph_format.left_indent = Inches(0.4)
            p.paragraph_format.first_line_indent = Inches(-0.4)
            p.paragraph_format.space_after = Pt(6)
        add_runs(p, stripped)
        i += 1

    doc.save(OUT)
    print(f'wrote {OUT}')
    print(f'  {figures} figures, {tables} captioned tables')


META = {
    'course': 'Human–Computer Interaction',
    'title': 'ClickWise',
    'subtitle': 'An Explainable, Offline Scam-Awareness Assistant '
                'for Three Indian Languages',
    'theme': 'Theme: Surakshit Bharat',
    'author': 'K Bhanu Chandar',
    'roll': '22MCCE16',
    'programme': 'IMTECH',
    'supervisor': 'Dr Nagmani Molakatala',
    'date': '30 November 2026',
    }


if __name__ == '__main__':
    build(META)
