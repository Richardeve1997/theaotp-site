"""Lighter copies of the page's biggest stills, made from the .webp ones: an .avif beside each, and the two tiny pictures of the wall that _build.mjs puts inside the page.
Run it after changing one of those .webp files, then node kit/_build.mjs. Needs Pillow 11.3 or later."""
from pathlib import Path
from PIL import Image
M = Path(__file__).parent / 'media'
for n in ('wall-s', 'wall-a', 'wall-b', 'three', 'skill', 'pack/wall', 'pack/take', 'pack/brand'):
    i = Image.open(M / f'{n}.webp').convert('RGB'); i.save(M / f'{n}.avif', quality=50, speed=2)
    print(n, i.size, f"{(M / f'{n}.webp').stat().st_size / 1e3:.0f} KB > {(M / f'{n}.avif').stat().st_size / 1e3:.0f} KB")
(M / 'tiny').mkdir(exist_ok=True)
for n in ('wall-a', 'wall-b'):
    Image.open(M / f'{n}.webp').convert('RGB').resize((600, 356), Image.LANCZOS).save(M / 'tiny' / f'{n}.avif', quality=35, speed=0)
    print('tiny', n, f"{(M / 'tiny' / f'{n}.avif').stat().st_size / 1e3:.1f} KB")
