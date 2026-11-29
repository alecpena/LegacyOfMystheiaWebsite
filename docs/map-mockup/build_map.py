"""Generates mystheia-map-mockup.svg: a hand-simplified, GB-like island used only as a layout mockup.
Run: python3 docs/map-mockup/build_map.py   (writes the SVG next to this file)."""
import os

# (lon, lat) clockwise from Land's End. Deliberately coarse; this is a silhouette, not a survey.
PTS = [(-5.7,50.07),(-5.1,49.97),(-4.15,50.35),(-3.65,50.22),(-3.0,50.65),(-2.45,50.55),(-1.95,50.7),(-1.1,50.78),
 (0.25,50.73),(0.97,50.92),(1.4,51.15),(1.4,51.4),(0.7,51.5),(1.3,51.95),(1.75,52.48),(1.3,52.93),(0.4,52.85),(0.35,53.15),
 (0.1,53.58),(-0.1,54.1),(-0.6,54.48),(-1.15,54.62),(-1.4,55.0),(-2.0,55.77),(-2.6,56.05),(-2.6,56.35),(-2.6,56.6),
 (-2.08,57.15),(-1.78,57.5),(-3.3,57.7),(-3.9,57.85),(-3.9,58.0),(-3.05,58.45),(-3.1,58.64),(-3.4,58.66),(-5.0,58.62),
 (-5.2,57.9),(-5.7,57.3),(-6.1,56.7),(-5.6,56.1),(-5.8,55.3),(-5.0,55.75),(-4.7,55.45),(-4.9,54.7),(-3.6,54.85),(-3.4,54.5),
 (-2.9,54.1),(-3.05,53.8),(-3.0,53.4),(-3.4,53.3),(-4.6,53.4),(-4.7,52.85),(-4.1,52.5),(-4.5,52.1),(-5.3,51.88),(-5.0,51.6),
 (-4.0,51.6),(-3.2,51.45),(-2.7,51.55),(-3.4,51.2),(-4.5,51.02),(-4.9,50.55)]
X=lambda lon:(lon+6.5)*52+175   # 52 px per degree of longitude vs 85 per degree of latitude keeps the island's proportions
Y=lambda lat:(59.2-lat)*85
P=[(X(a),Y(b)) for a,b in PTS]

def spline(pts,closed=True,t=0.5):
    n=len(pts); d=f"M{pts[0][0]:.1f} {pts[0][1]:.1f}"
    for i in range(n if closed else n-1):
        p0=pts[(i-1)%n]; p1=pts[i]; p2=pts[(i+1)%n]; p3=pts[(i+2)%n]
        c1=(p1[0]+(p2[0]-p0[0])*t/3, p1[1]+(p2[1]-p0[1])*t/3)
        c2=(p2[0]-(p3[0]-p1[0])*t/3, p2[1]-(p3[1]-p1[1])*t/3)
        d+=f" C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}"
    return d+" Z"
LAND=spline(P)
W,H=800,880
SPLIT=400                      # y of the boundary: Forbidden Lands above, the Southern Regions below
NB,SB,DIV=505,655,420          # north band ends / south band starts / west|east divide
CX,CY,CR=425,565,56            # Central Lands circle
POLY={
 'north':f"0,{SPLIT} {W},{SPLIT} {W},{NB} 0,{NB}",
 'west':f"0,{NB} {DIV},{NB} {DIV},{SB} 0,{SB}",
 'east':f"{DIV},{NB} {W},{NB} {W},{SB} {DIV},{SB}",
 'south':f"0,{SB} {W},{SB} {W},{H} 0,{H}",
}
TONE={'forbidden':'#9aa7b4','north':'#7f9ab8','west':'#8aa07a','east':'#6fb08a','south':'#d6a85e','central':'#c8aa6a'}
# (lines, subtitle, label position, anchor, point inside the region the leader touches)
LAB={
 'north':(['THE OMINOUS','NORTH'],'Voracin Empire',(560,452),'start',(415,450)),
 'west':(['THE UNFORGIVING','WEST'],'clans · nomads',(250,560),'end',(330,575)),
 'east':(['THE PRISTINE','EAST'],'rainforest · World Tree',(640,575),'start',(540,580)),
 'south':(['THE FLOURISHING','SOUTH'],'Sovereign States',(480,676),'middle',None),
 'forbidden':(['THE FORBIDDEN','LANDS'],'closest to the Ominous North · origin of the Porceelies',(480,185),'start',(385,230)),
}

o=[]
w=o.append
w(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-labelledby="t d">')
w('<title id="t">Mystheia, schematic mockup</title><desc id="d">A hand-simplified island silhouette. The northern half is the Forbidden Lands; the lower half holds the Ominous North, the Unforgiving West, the Pristine East, the Flourishing South and the Central Lands where they meet. Layout mockup only, not a canonical map.</desc>')
w(f'''<defs>
<radialGradient id="sea" cx="45%" cy="45%" r="80%"><stop offset="0" stop-color="#1b2a2a"/><stop offset="1" stop-color="#0b100d"/></radialGradient>
<linearGradient id="mist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd8e0" stop-opacity=".30"/><stop offset="1" stop-color="#cfd8e0" stop-opacity=".06"/></linearGradient>
<filter id="soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
<pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="7" stroke="#c8aa6a" stroke-opacity=".12" stroke-width="1"/></pattern>
<clipPath id="land"><path d="{LAND}"/></clipPath>
<clipPath id="upper"><rect width="{W}" height="{SPLIT}"/></clipPath>''')
w('</defs>')
w(f'<rect width="{W}" height="{H}" fill="url(#sea)"/>')
for gw,op in [(40,.07),(22,.10),(9,.16)]:
    w(f'<path d="{LAND}" fill="none" stroke="#c8aa6a" stroke-opacity="{op}" stroke-width="{gw}" stroke-linejoin="round"/>')
w(f'<path d="{LAND}" fill="#1b2318"/>')
w('<g clip-path="url(#land)">')
for rid in ['south','west','east','north']:
    w(f'<polygon points="{POLY[rid]}" fill="{TONE[rid]}" fill-opacity=".30" stroke="{TONE[rid]}" stroke-opacity=".75" stroke-width="1.4"/>')
w(f'<circle cx="{CX}" cy="{CY}" r="{CR}" fill="#6f6338" fill-opacity="1" stroke="#e3cd92" stroke-opacity=".9" stroke-width="1.4" stroke-dasharray="5 4"/>')
w('<g clip-path="url(#upper)"><rect width="800" height="400" fill="url(#mist)"/><rect width="800" height="400" fill="url(#hatch)"/>')
w('<g filter="url(#soft)" fill="#dfe6ec" fill-opacity=".26"><ellipse cx="300" cy="110" rx="90" ry="20"/><ellipse cx="360" cy="240" rx="80" ry="22"/><ellipse cx="400" cy="340" rx="70" ry="18"/></g></g>')
w('</g>')
w(f'<path d="{LAND}" fill="none" stroke="#e3cd92" stroke-width="2.2" stroke-linejoin="round"/>')
w(f'<g clip-path="url(#land)"><line x1="0" y1="{SPLIT}" x2="{W}" y2="{SPLIT}" stroke="#e3cd92" stroke-width="2" stroke-dasharray="9 6"/></g>')

def label(lines,sub,x,y,anchor,col='#f2ead2',size=13):
    t=''.join(f'<tspan x="{x}" dy="{0 if i==0 else size+4}">{l}</tspan>' for i,l in enumerate(lines))
    ys=y+(len(lines)-1)*(size+4)+17
    w(f'<g text-anchor="{anchor}" font-family="Georgia, \'Times New Roman\', serif"><text x="{x}" y="{y}" fill="{col}" font-size="{size}" letter-spacing="2" font-weight="600">{t}</text>'
      f'<text x="{x}" y="{ys}" fill="{col}" fill-opacity=".8" font-size="11" font-style="italic">{sub}</text></g>')
for rid,(lines,sub,(x,y),anchor,pt) in LAB.items():
    if pt:
        ex=x-10 if anchor=='start' else x+10
        w(f'<polyline points="{pt[0]},{pt[1]} {ex},{y-4} {x+(-6 if anchor=="start" else 6)},{y-4}" fill="none" stroke="#e3cd92" stroke-opacity=".6" stroke-width="1"/><circle cx="{pt[0]}" cy="{pt[1]}" r="2.6" fill="#e3cd92"/>')
    label(lines,sub,x,y,anchor,col='#e6edf3' if rid=='forbidden' else '#f2ead2',size=15 if rid=='forbidden' else 13)
# Central Lands label inside its circle
w(f'<g text-anchor="middle" font-family="Georgia, serif" fill="#f6efd6"><text x="{CX}" y="{CY-4}" font-size="11" font-weight="600" letter-spacing="1.6">THE CENTRAL</text><text x="{CX}" y="{CY+10}" font-size="11" font-weight="600" letter-spacing="1.6">LANDS</text><text x="{CX}" y="{CY+25}" font-size="10" font-style="italic" fill-opacity=".85">crossroads</text></g>')
# half markers in the east sea
w(f'<g font-family="Georgia, serif" fill="#e3cd92" fill-opacity=".8" font-size="11" letter-spacing="3" ><text x="24" y="{SPLIT-9}">NORTHERN HALF</text><text x="24" y="{SPLIT+19}">SOUTHERN REGIONS</text></g>')
w(f'<line x1="24" y1="{SPLIT}" x2="170" y2="{SPLIT}" stroke="#e3cd92" stroke-opacity=".6" stroke-dasharray="9 6"/>')
w('<g transform="translate(730,70)" font-family="Georgia, serif" fill="#e3cd92"><circle r="26" fill="none" stroke="#c8aa6a" stroke-opacity=".6"/><path d="M0 -24 L5 0 L0 24 L-5 0 Z" fill="#c8aa6a" fill-opacity=".8"/><path d="M-24 0 L0 -4 L24 0 L0 4 Z" fill="#c8aa6a" fill-opacity=".4"/><text y="-32" text-anchor="middle" font-size="12" font-weight="700">N</text></g>')
w(f'<g font-family="Georgia, serif" fill="#c3c6b8" font-size="11" text-anchor="middle"><text x="{W/2}" y="{H-42}" font-style="italic">Schematic mockup · hand-simplified outline · not a canonical map</text>')
w(f'<text x="{W/2}" y="{H-24}" fill-opacity=".7">Shapes, sizes and borders carry no lore meaning until an approved map replaces this.</text></g>')
w('</svg>')
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'mystheia-map-mockup.svg')
open(out,'w').write('\n'.join(o)+'\n'); print('wrote',out)

# ---- The same geometry as site data: src/content/map/schematic.json (read by the V2 map page) ----
import json
REGIONS=[ # id, label, articleId, tone, blurb, shape, dashed
 ('forbidden','The Forbidden Lands','forbidden-lands','mist','The territory closest to the Ominous North, where the Porceelies originated.',{'type':'polygon','points':f"0,0 {W},0 {W},{SPLIT} 0,{SPLIT}"},True),
 ('south','The Flourishing South','flourishing-south','south','Home to the Sovereign States, with developed infrastructure, formal education and trade.',{'type':'polygon','points':POLY['south']},False),
 ('west','The Unforgiving West','unforgiving-west','west','Independent settlements, clan and nomadic groups, with strong survival and navigation skills.',{'type':'polygon','points':POLY['west']},False),
 ('east','The Pristine East','pristine-east','east','Rainforest, jungle, wetlands, grassland and the World Tree.',{'type':'polygon','points':POLY['east']},False),
 ('north','The Ominous North','ominous-north','north','Home of the Voracin Empire, annexed settlements and Wargram communities.',{'type':'polygon','points':POLY['north']},False),
 ('central','The Central Lands','central-lands','central','A crossroads where the four regions meet; no single power controls them.',{'type':'circle','cx':CX,'cy':CY,'r':CR},False),
]
LABELS={ # lines, sub, x, y, anchor, pin (a point inside the region; also where the leader line ends)
 'forbidden':(['THE FORBIDDEN','LANDS'],'closest to the Ominous North',480,185,'start',(385,230)),
 'north':(['THE OMINOUS','NORTH'],'Voracin Empire',560,452,'start',(415,450)),
 'west':(['THE UNFORGIVING','WEST'],'clans · nomads',250,560,'end',(330,575)),
 'east':(['THE PRISTINE','EAST'],'rainforest · World Tree',640,575,'start',(540,580)),
 'south':(['THE FLOURISHING','SOUTH'],'Sovereign States',480,676,'middle',(480,705)),
 'central':(['THE CENTRAL','LANDS'],'crossroads',CX,CY-4,'middle',(CX,CY+36)),
}
def site_json():
    regs=[]
    for rid,label,aid,tone,blurb,shape,dashed in REGIONS:
        lines,sub,x,y,anchor,pin=LABELS[rid]
        r={'id':rid,'label':label,'articleId':aid,'tone':tone,'blurb':blurb,'shape':shape,
           'name':{'lines':lines,'sub':sub,'x':x,'y':y,'anchor':anchor,'pin':list(pin),'leader':rid not in ('south','central')}}
        if dashed: r['dashed']=True
        regs.append(r)
    return {'title':'Schematic map of Mystheia',
     'notice':'This is a schematic of how the regions relate, not a canonical map. The island outline is a hand-simplified silhouette used as a stand-in; shapes, sizes and borders carry no lore meaning. It follows the Compendium: the Forbidden Lands lie in the north, closest to the Ominous North, and the four principal regions meet around the Central Lands. Replace it with the approved world map once one exists.',
     'viewBox':[60,20,740,800],'focus':[190,20,440,810],'land':LAND,'regions':regs}
if __name__=='__main__' and os.environ.get('WRITE_SITE_JSON','1')=='1':
    target=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','src','content','map','schematic.json')
    open(target,'w').write(json.dumps(site_json(),indent=2,ensure_ascii=False)+'\n'); print('wrote',os.path.normpath(target))
