"""The smaller copies of the large pictures, for iPads and the lighter graphics. Needs Pillow.

Run it after changing a picture in tex/. It prints the names that belong in SMALL, in src/scene.js.
"""
import glob
import os

from PIL import Image

TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tex')
names = []
for path in sorted(glob.glob(os.path.join(TEX, '*.webp'))):
    name = os.path.basename(path)[:-5]
    picture = Image.open(path)
    limit = 2048 if name.startswith('bg') else 1024
    if max(picture.size) <= limit:
        continue
    scale = limit / max(picture.size)
    size = [round(side * scale) for side in picture.size]
    quality = 90 if name.endswith(('_n', '_h')) else 86
    picture.resize(size, Image.LANCZOS).save(os.path.join(TEX, 'small', name + '.webp'), quality=quality, method=6)
    names.append(name)
print(' '.join(names))
