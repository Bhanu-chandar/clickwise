"""
Build the project report twice, so the contents pages carry real page numbers.

    scripts/report_build.py

Pass 1 writes the document with placeholder page numbers, converts it to PDF,
and reads back the page each heading and caption landed on. Pass 2 rebuilds
with those numbers. The placeholder pass has exactly as many contents lines as
the final one, so the numbers it measures are the numbers that survive.
"""
import pathlib
import re
import subprocess
import sys

import pymupdf

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import report  # noqa: E402

OUT = report.OUT
PDF = OUT.with_suffix('.pdf')
SOFFICE = '/opt/homebrew/bin/soffice'


def to_pdf():
    subprocess.run(
        [SOFFICE, '--headless', '--convert-to', 'pdf', '--outdir', str(OUT.parent), str(OUT)],
        check=True, capture_output=True,
    )


def measure():
    """Where did each heading and caption land? Keyed as contents_page expects."""
    doc = pymupdf.open(PDF)
    headings, captions = {}, {}
    # The contents pages list every caption too; only the body counts.
    body_start = next(
        (i for i in range(doc.page_count) if 'Declaration' in doc[i].get_text()
         and 'Table of Contents' not in doc[i].get_text()), 0)
    for index in range(doc.page_count):
        for block in doc[index].get_text('dict')['blocks']:
            for line in block.get('lines', []):
                spans = line['spans']
                if not spans:
                    continue
                text = ''.join(s['text'] for s in spans).strip()
                size = max(s['size'] for s in spans)
                # Headings are 12.5pt or larger; contents lines are 10.5pt.
                if size >= 11.4 and text and text not in headings:
                    headings[text] = index
                m = re.match(r'^(Figure|Table) ([\d.A-C]+)\.', text)
                if m and size < 11.4 and index >= body_start:
                    key = ('f' if m.group(1) == 'Figure' else 't', m.group(2))
                    captions.setdefault(key, index)
    pages = {('h', k): v for k, v in headings.items()}
    pages.update(captions)
    return pages


if __name__ == '__main__':
    print('pass 1 — placeholder contents')
    report.build(report.META)
    to_pdf()
    pages = measure()
    print(f'  measured {len(pages)} entries')

    print('pass 2 — real page numbers')
    report.build(report.META, pages)
    to_pdf()
    doc = pymupdf.open(PDF)
    print(f'wrote {PDF}\n  {doc.page_count} pages')
