#!/usr/bin/env python3
"""Generate a Whistler–Blackcomb wireframe ridgeline SVG from Mapzen DEM.

Real elevation data, drawn as stacked south-facing profiles with painter's-
algorithm occlusion (each nearer profile is filled with the page background,
hiding the lines behind it). The standalone file uses light-theme colors;
the site inlines it and swaps them for CSS variables so dark mode works.
"""
import gzip, urllib.request, argparse
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter

URL = 'https://elevation-tiles-prod.s3.amazonaws.com/skadi/N50/N50W123.hgt.gz'
# Band across both mountains: Whistler (2,181 m) west, Blackcomb (2,436 m) east.
WEST, SOUTH, EAST, NORTH = -122.985, 50.045, -122.84, 50.128
ROWS, COLS = 34, 170          # profiles (south→north) × points per profile
STROKE, PAPER = '#526d5b', '#f5f4ef'   # swapped for CSS vars when inlined

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--output', default='whistler-topography.svg')
    p.add_argument('--tile', type=Path, default=Path('N50W123.hgt.gz'))
    a=p.parse_args()
    if not a.tile.exists():
        with urllib.request.urlopen(URL, timeout=90) as r: a.tile.write_bytes(r.read())
    raw=gzip.decompress(a.tile.read_bytes())
    n=int((len(raw)//2)**0.5)
    if len(raw)!=2*n*n: raise ValueError('Invalid HGT tile')
    z=np.frombuffer(raw,dtype='>i2').reshape(n,n).astype(float)
    lon=np.linspace(-123,-122,n); lat=np.linspace(51,50,n)
    ix=np.flatnonzero((lon>=WEST)&(lon<=EAST)); iy=np.flatnonzero((lat>=SOUTH)&(lat<=NORTH))
    z=z[np.ix_(iy,ix)]; z[z==-32768]=np.nan
    if not np.isfinite(z).all(): raise ValueError('Unexpected missing elevation data')
    z=gaussian_filter(z,2.0)
    # Sample the grid; tile rows run north→south, so flip to draw back (north)
    # rows first and keep the viewer on the south side of the valley.
    ri=np.linspace(0,z.shape[0]-1,ROWS).round().astype(int)
    ci=np.linspace(0,z.shape[1]-1,COLS).round().astype(int)
    g=z[np.ix_(ri,ci)]
    zn=(g-g.min())/(g.max()-g.min())
    # Oblique projection: nearer rows sit lower and drift right; height in px.
    W,H,SPREAD,RELIEF,DRIFT=640,330,168,130,56
    xs=np.linspace(16,W-16-DRIFT,COLS)
    parts=[]
    for r in range(ROWS):
        t=r/(ROWS-1)                      # 0 = north/back, 1 = south/front
        x=xs+t*DRIFT; y=26+t*SPREAD+RELIEF-zn[ROWS-1-r]*RELIEF
        pts=' '.join(f'{px:.0f},{py:.1f}' for px,py in zip(x,y))
        first,last=f'{x[0]:.0f}',f'{x[-1]:.0f}'
        parts.append(f'<polygon points="{first},{H} {pts} {last},{H}" fill="{PAPER}" stroke="none"/>')
        parts.append(f'<polyline points="{pts}" fill="none" stroke="{STROKE}" stroke-width="{1.4 if r==ROWS-1 else 0.85}" opacity="{0.45+0.55*t:.2f}" stroke-linejoin="round" stroke-linecap="round"/>')
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc">',
         '<title id="title">Whistler and Blackcomb ridgelines</title>',
         '<desc id="desc">Wireframe elevation profiles across Whistler and Blackcomb mountains, derived from Mapzen Terrain Tiles. Decorative, not for navigation.</desc>',
         *parts,
         '<!-- Source: Mapzen Terrain Tiles / AWS Open Data. https://github.com/tilezen/joerd/blob/master/docs/attribution.md -->','</svg>']
    Path(a.output).write_text('\n'.join(out)); print(f'Wrote {a.output}')
if __name__=='__main__': main()
