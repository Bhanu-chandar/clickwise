"""
Build the Overleaf (LaTeX) source of the HCI term paper from the Word version.

    python3 scripts/paper_tex.py

The markdown source of the term paper was lost in a reorganisation, so the
.docx is now the authority. This reads it in document order — headings,
paragraphs with their inline formatting, tables, figures and code blocks —
and writes a self-contained LaTeX project under "Term Paper/overleaf/".

The output targets pdfLaTeX with only standard packages, so it compiles on
Overleaf with no configuration.
"""
import pathlib
import re
import shutil

from docx import Document
from docx.table import Table
from docx.text.paragraph import Paragraph

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'Term Paper' / 'ClickWise_HCI_Term_Paper.docx'
OUT = ROOT / 'Term Paper' / 'overleaf'
FIGS = OUT / 'figures'

# pdfLaTeX has no glyphs for these; the box-drawing ones come from an
# ASCII-art diagram, which survives the substitution intact.
CHARS = {
    '─': '-', '│': '|', '┌': '+', '┐': '+',
    '└': '+', '┘': '+', '┴': '+', '├': '+',
    '┤': '+', '┬': '+', '┼': '+',
    '→': r'$\rightarrow$', '←': r'$\leftarrow$',
    '≈': r'$\approx$', '▶': r'$\blacktriangleright$',
    '▼': r'$\blacktriangledown$', '₹': r'\rupee{}',
    '—': '---', '–': '--', '…': r'\ldots{}',
    '‘': '`', '’': "'", '“': '``', '”': "''",
    '×': r'$\times$', '≥': r'$\geq$', '≤': r'$\leq$',
    '·': r'$\cdot$', ' ': '~',
}
ESCAPES = {
    '\\': r'\textbackslash{}', '&': r'\&', '%': r'\%', '$': r'\$',
    '#': r'\#', '_': r'\_', '{': r'\{', '}': r'\}',
    '~': r'\textasciitilde{}', '^': r'\textasciicircum{}',
}


def tex_escape(text):
    text = re.sub(r'"([^"]*)"', lambda m: '``' + m.group(1) + "''", text)
    out = []
    for ch in text:
        if ch in ESCAPES:
            out.append(ESCAPES[ch])
        elif ch in CHARS:
            out.append(CHARS[ch])
        else:
            out.append(ch)
    return ''.join(out)


def plain(text):
    """For verbatim blocks: substitute the missing glyphs, escape nothing."""
    return ''.join(CHARS.get(c, c) if ord(c) > 127 else c for c in text)


def runs_to_tex(paragraph):
    """Keep bold, italic and monospace from the Word runs."""
    parts = []
    for run in paragraph.runs:
        if not run.text:
            continue
        text = tex_escape(run.text)
        mono = (run.font.name or '').lower().startswith('consolas')
        if mono:
            text = r'\texttt{%s}' % text
        if run.bold:
            text = r'\textbf{%s}' % text
        if run.italic:
            text = r'\emph{%s}' % text
        parts.append(text)
    return ''.join(parts).strip()


def is_mono(paragraph):
    runs = [r for r in paragraph.runs if r.text.strip()]
    return bool(runs) and all((r.font.name or '').lower().startswith('consolas')
                              for r in runs)


def image_of(paragraph):
    for run in paragraph.runs:
        for blip in run._r.findall(
                './/{http://schemas.openxmlformats.org/drawingml/2006/main}blip'):
            rid = blip.get('{http://schemas.openxmlformats.org/officeDocument/'
                           '2006/relationships}embed')
            if rid:
                return rid
    return None


def label_for(kind, number):
    return f'{kind}:{number}'


def table_to_tex(table, caption, number):
    rows = [[cell.text.strip() for cell in row.cells] for row in table.rows]
    cols = max(len(r) for r in rows)
    # Size the columns by the longest cell each has to hold, as the Word
    # version does, so a message column is not squeezed to one word a line.
    weights = [min(max(max((len(r[c]) for r in rows if c < len(r)), default=1), 6), 110) ** 0.75
               for c in range(cols)]
    total = sum(weights)
    spec = ''.join('p{%.3f\\textwidth}' % max(0.07, 0.94 * w / total) for w in weights)

    lines = [r'\begin{table}[htbp]', r'\centering', r'\small']
    if caption:
        lines.append(r'\caption{%s}' % tex_escape(caption))
        lines.append(r'\label{%s}' % label_for('tab', number))
    lines.append(r'\begin{tabular}{%s}' % spec)
    lines.append(r'\hline')
    for i, row in enumerate(rows):
        cells = [tex_escape(c) for c in row] + [''] * (cols - len(row))
        if i == 0:
            cells = [r'\textbf{%s}' % c for c in cells]
        lines.append(' & '.join(cells) + r' \\')
        lines.append(r'\hline')
    lines += [r'\end{tabular}', r'\end{table}', '']
    return lines


def build():
    doc = Document(SRC)
    OUT.mkdir(parents=True, exist_ok=True)
    if FIGS.exists():
        shutil.rmtree(FIGS)
    FIGS.mkdir()

    # Flatten the body so tables and paragraphs stay in document order.
    items = []
    for child in doc.element.body.iterchildren():
        if child.tag.endswith('}p'):
            items.append(Paragraph(child, doc))
        elif child.tag.endswith('}tbl'):
            items.append(Table(child, doc))

    body = []
    fig_no = tab_no = 0
    pending_table = None
    started = False
    i = 0
    mono_block = []

    def flush_mono():
        if mono_block:
            body.append(r'\begin{verbatim}')
            body.extend(mono_block)
            body.append(r'\end{verbatim}')
            body.append('')
            mono_block.clear()

    while i < len(items):
        item = items[i]

        if isinstance(item, Table):
            flush_mono()
            tab_no += 1
            body.extend(table_to_tex(item, pending_table, tab_no))
            pending_table = None
            i += 1
            continue

        style = item.style.name
        text = item.text.strip()

        # Everything before the abstract is the Word title page; LaTeX makes
        # its own.
        if not started:
            if style == 'Heading 1' and text == 'Abstract':
                started = True
            else:
                i += 1
                continue

        rid = image_of(item)
        if rid:
            flush_mono()
            part = doc.part.related_parts[rid]
            ext = pathlib.Path(part.partname).suffix or '.png'
            fig_no += 1
            name = f'figure-{fig_no}{ext}'
            (FIGS / name).write_bytes(part.blob)
            caption = ''
            if i + 1 < len(items) and isinstance(items[i + 1], Paragraph):
                nxt = items[i + 1].text.strip()
                m = re.match(r'^Figure\s+\d+\.\s*(.+)$', nxt)
                if m:
                    caption = m.group(1)
                    i += 1
            body += [
                r'\begin{figure}[htbp]', r'\centering',
                r'\includegraphics[width=0.92\linewidth]{figures/%s}' % name,
                r'\caption{%s}' % tex_escape(caption),
                r'\label{%s}' % label_for('fig', fig_no),
                r'\end{figure}', '',
            ]
            i += 1
            continue

        if not text:
            i += 1
            continue

        m = re.match(r'^Table\s+\d+\.\s*(.+)$', text)
        if m and style == 'Normal':
            flush_mono()
            pending_table = m.group(1)
            i += 1
            continue

        if style.startswith('Heading'):
            flush_mono()
            if text == 'Abstract':
                body += [r'\begin{abstract}', '%%ABSTRACT%%', r'\end{abstract}', '']
                # Its prose is inlined from the source separately; skip the
                # paragraphs here or the abstract appears twice.
                i += 1
                while i < len(items) and not (
                        isinstance(items[i], Paragraph)
                        and items[i].style.name.startswith('Heading')):
                    i += 1
                continue
            if text == 'References':
                body += [r'\section*{References}',
                         r'\addcontentsline{toc}{section}{References}',
                         r'\begin{thebibliography}{20}', '%%BIB%%',
                         r'\end{thebibliography}', '']
                i += 1
                continue
            name = re.sub(r'^\d+(\.\d+)*\.?\s*', '', text)
            cmd = 'section' if style == 'Heading 1' else 'subsection'
            body += [r'\%s{%s}' % (cmd, tex_escape(name)), '']
            i += 1
            continue

        if is_mono(item):
            mono_block.append(plain(item.text))
            i += 1
            continue
        flush_mono()

        if style == 'List Bullet':
            run = [r'\begin{itemize}']
            while i < len(items) and isinstance(items[i], Paragraph) \
                    and items[i].style.name == 'List Bullet':
                run.append(r'  \item %s' % runs_to_tex(items[i]))
                i += 1
            run += [r'\end{itemize}', '']
            body += run
            continue

        if style == 'List Number':
            run = [r'\begin{enumerate}']
            while i < len(items) and isinstance(items[i], Paragraph) \
                    and items[i].style.name == 'List Number':
                run.append(r'  \item %s' % runs_to_tex(items[i]))
                i += 1
            run += [r'\end{enumerate}', '']
            body += run
            continue

        body += [runs_to_tex(item), '']
        i += 1

    flush_mono()
    return '\n'.join(body), fig_no, tab_no


if __name__ == '__main__':
    tex, figures, tables = build()
    (OUT / 'body.tex').write_text(tex, encoding='utf-8')
    print(f'wrote {OUT / "body.tex"}')
    print(f'  {figures} figures, {tables} tables')
