from pathlib import Path
from PIL import Image, ImageDraw
from pypdf import PdfReader

root = Path(__file__).resolve().parent / 'final_render'
pdf = PdfReader(root / 'final.pdf')
dest = root / 'review_pairs'
dest.mkdir(exist_ok=True)
for i in range(1, len(pdf.pages) + 1, 2):
    pages = [Image.open(root / f'page-{n:02}.png').convert('RGB')
             for n in range(i, min(i + 2, len(pdf.pages) + 1))]
    w, h = pages[0].size
    sheet = Image.new('RGB', (2 * w + 20, h + 30), '#d0d0d0')
    for j, page in enumerate(pages):
        sheet.paste(page, (j * (w + 20), 30))
    ImageDraw.Draw(sheet).text((10, 8), f'PAGES {i}-{min(i+1,len(pdf.pages))}', fill='black')
    sheet.save(dest / f'pair-{i:02}.png')
print(f'Created review images for {len(pdf.pages)} pages')
