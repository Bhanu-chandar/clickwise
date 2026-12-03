"""
Build the HCI term paper as a Word document from the markdown source.

    scripts/paper.py

Produces docs/ClickWise_HCI_Term_Paper.docx: title page, abstract, numbered
sections, captioned tables and figures, IEEE references and page numbers.
The markdown in docs/ remains the editable source.
"""
import io
import re
import pathlib

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs' / 'ClickWise_HCI_Term_Paper.md'
OUT = ROOT / 'docs' / 'ClickWise_HCI_Term_Paper.docx'
SHOTS = ROOT / 'docs' / 'screenshots'

BODY_FONT = 'Times New Roman'
BODY_SIZE = Pt(11)

# Figures are anchored to the heading they should follow.
FIGURES = [
    ('4.2 The Classifier', 'theme-midnight.png', 6.3,
     'ClickWise analysing a KYC-phishing message. The verdict, the question '
     '"what this message asks you to do", and the evidence marked in the '
     'message itself.'),
    ('4.5 Link Checker', 'fig-link-anatomy.png', 5.9,
     'The link-checker anatomy view. The registrable domain is highlighted and '
     'labelled "The real domain"; everything before it is chosen freely by '
     'whoever owns that domain.'),
    ('7.2 Implications for Design', 'fig-why-not-demand.png', 5.4,
     'Safety advice, lexically dense with scam vocabulary, correctly reported '
     'as Low risk — with the contrastive reason stated: the message tells the '
     'reader NOT to act.'),
    ('4.8 Theming', 'theme-contrast.png', 6.3,
     'The high-contrast theme. Solid borders replace the translucency and '
     'shadow that carry structure elsewhere; every colour clears WCAG AAA.'),
]


def set_cell_background(cell, hex_colour):
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:fill'), hex_colour)
    cell._tc.get_or_add_tcPr().append(shd)


def add_page_numbers(section):
    """A PAGE field in the footer — python-docx has no API for this."""
    p = section.footer.paragraphs[0]
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run()
    for kind, text in (('begin', None), (None, 'PAGE'), ('end', None)):
        el = OxmlElement('w:fldChar') if kind else OxmlElement('w:instrText')
        if kind:
            el.set(qn('w:fldCharType'), kind)
        else:
            el.set(qn('xml:space'), 'preserve')
            el.text = text
        run._r.append(el)
    run.font.name = BODY_FONT
    run.font.size = Pt(10)


def style_document(doc):
    normal = doc.styles['Normal']
    normal.font.name = BODY_FONT
    normal.font.size = BODY_SIZE
    normal.paragraph_format.space_after = Pt(8)
    normal.paragraph_format.line_spacing = 1.15
    # Headings in the body font, black, so the paper reads as one document.
    for name, size, bold in (('Heading 1', 14, True), ('Heading 2', 12, True), ('Heading 3', 11, True)):
        s = doc.styles[name]
        s.font.name = BODY_FONT
        s.font.size = Pt(size)
        s.font.bold = bold
        s.font.color.rgb = RGBColor(0, 0, 0)
        s.paragraph_format.space_before = Pt(14 if size > 11 else 10)
        s.paragraph_format.space_after = Pt(6)


def title_page(doc, meta):
    def line(text, size=12, bold=False, after=6, before=0):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(after)
        p.paragraph_format.space_before = Pt(before)
        r = p.add_run(text)
        r.bold = bold
        r.font.size = Pt(size)
        r.font.name = BODY_FONT
        return p

    line('', after=60)
    line('UNIVERSITY OF HYDERABAD', 16, True, after=4)
    line('School of Computer and Information Sciences', 12, after=40)
    line('Term Paper', 13, True, after=4)
    line('Human–Computer Interaction', 12, after=44)
    line(meta['title'], 15, True, after=10)
    line(meta['subtitle'], 12, after=56)
    line('Submitted by', 11, after=10)
    line(meta['author'], 12, True, after=3)
    line(f"Roll No. {meta['roll']}", 11, after=3)
    line(meta['programme'], 11, after=44)
    line('Submitted to', 11, after=10)
    line(meta['supervisor'], 12, True, after=56)
    line(meta['date'], 11)
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def add_runs(paragraph, text):
    """Render **bold**, *italic* and `code` inline."""
    for part in re.split(r'(\*\*.+?\*\*|(?<!\*)\*(?!\*).+?(?<!\*)\*(?!\*)|`[^`]+`)', text):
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


def add_table(doc, rows, number, caption):
    cap = doc.add_paragraph()
    cap.paragraph_format.space_before = Pt(10)
    cap.paragraph_format.space_after = Pt(4)
    r = cap.add_run(f'Table {number}. ')
    r.bold = True
    r.font.size = Pt(10)
    add_runs(cap, caption)
    for run in cap.runs[1:]:
        run.font.size = Pt(10)

    table = doc.add_table(rows=len(rows), cols=len(rows[0]))
    table.style = 'Table Grid'
    table.autofit = True
    for ri, row in enumerate(rows):
        for ci, cell_text in enumerate(row):
            cell = table.cell(ri, ci)
            cell.text = ''
            p = cell.paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.space_before = Pt(2)
            add_runs(p, cell_text)
            for run in p.runs:
                run.font.size = Pt(9.5)
                run.font.name = BODY_FONT
                if ri == 0:
                    run.bold = True
            if ri == 0:
                set_cell_background(cell, 'E8EAEE')
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def add_figure(doc, filename, width_in, number, caption):
    path = SHOTS / filename
    if not path.exists():
        print(f'  ! missing figure {filename}')
        return
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(4)
    p.add_run().add_picture(str(path), width=Inches(width_in))

    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(12)
    r = cap.add_run(f'Figure {number}. ')
    r.bold = True
    r.font.size = Pt(10)
    r2 = cap.add_run(caption)
    r2.font.size = Pt(10)
    r2.italic = True


def add_code(doc, lines):
    for line in lines:
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(0)
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.left_indent = Inches(0.35)
        r = p.add_run(line if line.strip() else ' ')
        r.font.name = 'Consolas'
        r.font.size = Pt(9)
    doc.add_paragraph().paragraph_format.space_after = Pt(4)


def build(meta):
    md = io.open(SRC, encoding='utf-8').read()
    body = md[md.index('## Abstract'):]

    doc = Document()
    style_document(doc)
    for section in doc.sections:
        section.top_margin = section.bottom_margin = Inches(1)
        section.left_margin = section.right_margin = Inches(1)
    title_page(doc, meta)
    # The title page carries no number; the abstract is page 1.
    section = doc.sections[0]
    section.different_first_page_header_footer = True
    pg = OxmlElement('w:pgNumType')
    pg.set(qn('w:start'), '0')
    section._sectPr.append(pg)
    add_page_numbers(section)

    lines = body.split('\n')
    table_no = fig_no = 0
    pending_caption = None
    i = 0
    last_heading = ''

    while i < len(lines):
        line = lines[i]
        stripped = line.strip()

        # table caption, e.g. "**Table 4.** Held-out performance (…)."
        m = re.match(r'^\*\*Table \d+\.\*\*\s*(.+)$', stripped)
        if m:
            pending_caption = m.group(1)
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
            table_no += 1
            add_table(doc, rows, table_no, pending_caption or '')
            pending_caption = None
            continue

        if stripped.startswith('---'):
            i += 1
            continue

        if stripped.startswith('#'):
            level = len(stripped) - len(stripped.lstrip('#'))
            text = stripped.lstrip('# ').strip()
            if text in ('Abstract', 'References') or re.match(r'^\d+\.\s', text):
                doc.add_heading(text, level=1)
            else:
                doc.add_heading(text, level=min(level, 3))
            last_heading = text
            # Figures sit immediately under their anchor heading.
            for anchor, fname, width, cap in FIGURES:
                if anchor == text:
                    fig_no += 1
                    add_figure(doc, fname, width, fig_no, cap)
            i += 1
            continue

        if stripped.startswith(('- ', '* ')):
            p = doc.add_paragraph(style='List Bullet')
            p.paragraph_format.space_after = Pt(4)
            add_runs(p, stripped[2:])
            i += 1
            continue

        if re.match(r'^\d+\.\s', stripped):
            p = doc.add_paragraph(style='List Number')
            p.paragraph_format.space_after = Pt(4)
            add_runs(p, re.sub(r'^\d+\.\s', '', stripped))
            i += 1
            continue

        if not stripped:
            i += 1
            continue

        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        # References hang, so the bracketed number stands clear.
        if last_heading == 'References' and stripped.startswith('['):
            p.paragraph_format.left_indent = Inches(0.4)
            p.paragraph_format.first_line_indent = Inches(-0.4)
            p.paragraph_format.space_after = Pt(6)
        add_runs(p, stripped)
        i += 1

    doc.save(OUT)
    print(f'wrote {OUT}')
    print(f'  {table_no} tables, {fig_no} figures')


if __name__ == '__main__':
    build({
        'title': 'ClickWise: An Explainable, Offline Classifier and Interface '
                 'for Digital Scam Awareness in Three Indian Languages',
        'subtitle': '',
        'author': 'K Bhanu Chandar',
        'roll': '22MCCE16',
        'programme': 'IMTECH',
        'supervisor': 'Dr Nagmani Molakatala',
        'date': '25 November 2026',
    })
