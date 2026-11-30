#!/usr/bin/env python3
"""Generate a transparent, north-up Whistler–Blackcomb contour SVG from Mapzen DEM."""
import gzip, io, urllib.request, argparse
from pathlib import Path
import numpy as np
import contourpy
from scipy.ndimage import gaussian_filter

URL = 'https://elevation-tiles-prod.s3.amazonaws.com/skadi/N50/N50W123.hgt.gz'
# Geographic crop encompasses both mountains and the intervening valley.
WEST, SOUTH, EAST, NORTH = -122.985, 50.045, -122.825, 50.145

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
    z=gaussian_filter(z,1.25)
    # Equirectangular local projection: correct longitude distance at this latitude.
    width=640; height=round(width*(NORTH-SOUTH)/((EAST-WEST)*np.cos(np.deg2rad((NORTH+SOUTH)/2))))
    x=(lon[ix]-WEST)/(EAST-WEST)*width; y=(NORTH-lat[iy])/(NORTH-SOUTH)*height
    cg=contourpy.contour_generator(x=x,y=y,z=z)
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" role="img" aria-labelledby="title desc">', '<title id="title">Whistler and Blackcomb topography</title>', '<desc id="desc">North-up elevation contours at 100 metre intervals, derived from Mapzen Terrain Tiles. Decorative map, not for navigation.</desc>', '<defs><radialGradient id="fade"><stop offset="0.55" stop-color="white"/><stop offset="1" stop-color="black"/></radialGradient><mask id="edge"><rect width="100%" height="100%" fill="url(#fade)"/></mask></defs>', '<g fill="none" stroke="#526d5b" stroke-linecap="round" stroke-linejoin="round" mask="url(#edge)">']
    for level in range(700,3000,100):
        paths=[]
        for line in cg.lines(level):
            if len(line)<5: continue
            # Decimate to display resolution: the illustration renders at a few
            # hundred px, so DEM-native point density is invisible weight.
            pts=np.vstack([line[::3], line[-1:]])
            paths.append('M'+'L'.join(f'{px:.0f},{py:.0f}' for px,py in pts))
        if paths: out.append(f'<path d="{" ".join(paths)}" stroke-width="{1.25 if level%500==0 else .7}" opacity="{.75 if level%500==0 else .48}"/>')
    out.extend(['</g>','<!-- Source: Mapzen Terrain Tiles / AWS Open Data. https://github.com/tilezen/joerd/blob/master/docs/attribution.md -->','</svg>'])
    Path(a.output).write_text('\n'.join(out)); print(f'Wrote {a.output}')
if __name__=='__main__': main()
