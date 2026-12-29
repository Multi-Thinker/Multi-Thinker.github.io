from pathlib import Path
import json,math,random,struct,gzip,argparse,hashlib,shutil
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]
d=root/'dist/assets/og';d.mkdir(parents=True,exist_ok=True)
cfg=json.loads((root/'config/site.json').read_text());og=cfg['og'];mono=og['fontMono'];bold=og['fontBold']
parser=argparse.ArgumentParser();parser.add_argument('--id');parser.add_argument('--force',action='store_true');args=parser.parse_args()
rows=json.loads((root/'src/og-index.json').read_text())
if args.id and not any(r['id']==args.id for r in rows):parser.error('unknown OG id: '+args.id)
cache=root/'.cache/og';cache.mkdir(parents=True,exist_ok=True)
version=hashlib.sha256(Path(__file__).read_bytes()+(root/'src/portrait.sha256').read_bytes()+json.dumps([og,cfg['site']],sort_keys=True).encode()).hexdigest()
def font(path,size):
 return ImageFont.truetype(path,size)
def wrap(txt,w,draw,f):
 lines=[];s=''
 for token in txt.split():
  if s and draw.textlength(s+' '+token,font=f)>w:lines.append(s);s=token
  else:s=(s+' '+token).strip()
 if s:lines.append(s)
 return lines
packed=gzip.decompress((root/'src/portrait.bin.gz').read_bytes())
n,m,k=struct.unpack_from('<III',packed)
points=list(struct.iter_unpack('<hhhbbbBBB',packed[12:12+min(n,54000*12)]))
for row in rows:
 if args.id and row['id']!=args.id:continue
 key=hashlib.sha256((version+json.dumps(row,sort_keys=True)).encode()).hexdigest();cached=cache/(key+'.png');output=d/(row['id']+'.png')
 if cached.exists() and not args.force:shutil.copyfile(cached,output);continue
 im=Image.new('RGB',(og['width'],og['height']),og['background']);g=ImageDraw.Draw(im)
 for x in range(0,og["width"],og["gridStep"]):g.line((x,0,x,630),fill=og['grid'])
 for y in range(0,og["height"],og["gridStep"]):g.line((0,y,1200,y),fill=og['grid'])
 for x,y,dx,dy in [(36,36,1,1),(1164,36,-1,1),(36,594,1,-1),(1164,594,-1,-1)]:
  g.line((x,y+dy*42,x,y,x+dx*42,y),fill=og['frame'],width=3)
 g.text((70,80),cfg['site']['name'].lower()+'_ / '+row['section'],font=font(mono,og['headerSize']),fill=og['frame'])
 f=font(bold,og['titleSize']);lines=wrap(row['heading'],650,g,f)
 if len(lines)>3:f=font(bold,og['smallTitleSize']);lines=wrap(row['heading'],650,g,f)
 y=180
 for line in lines:g.text((70,y),line,font=f,fill=og['title']);y+=f.size+10
 for line in wrap(row['description'],620,g,font(mono,og['descriptionSize']))[:3]:g.text((70,y+25),line,font=font(mono,og['descriptionSize']),fill=og['muted']);y+=27
 g.text((70,545),cfg['site']['origin'].split('://')[1],font=font(mono,og['footerSize']),fill=og['frame'])
 cx,cy=936,318
 for r in (75,140,220):g.ellipse((cx-r,cy-r,cx+r,cy+r),outline=og['radar'],width=1)
 if row['section']=='about':
  for x,y,z,nx,ny,nz,R,G,B in sorted(points,key=lambda q:q[2]):
   if nz < -11:continue
   light=max(.12,min(1,.27+.73*(-.28*nx+.48*ny+.83*nz)/127))
   lum=(.2126*R+.7152*G+.0722*B)/255;power=max(.18,min(1.05,(.42+.85*light)*(.42+1.45*lum**.8)))
   t=max(0,min(1,.5+y/32000*.35-x/32000*.25));color=tuple(min(255,round(v*power)) for v in (45+90*t,175+78*t,238-55*t))
   X=cx+x/32000*205;Y=cy-y/32000*205;g.ellipse((X-.7,Y-.7,X+.7,Y+.7),fill=color)
 elif row['id']=='playbook-entity-fifo':
  for j in range(3):
   Y=cy-110+j*110
   g.text((755,Y-25),['A','B','C'][j],font=font(mono,og['descriptionSize']),fill=og['frame'])
   g.line((786,Y,1130,Y),fill='#5aa99a',width=2)
   for k in range(5):
    X=810+k*59;g.rectangle((X-18,Y-18,X+18,Y+18),fill='#102b2b',outline='#6bd1b1',width=2);g.text((X-7,Y-12),str(k+1),font=font(mono,20),fill='#ceffdf')
   g.polygon([(1130,Y),(1117,Y-8),(1117,Y+8)],fill=og['frame'])
 else:
  rng=random.Random(row['id'])
  for i in range(150):
   a=i*2.39996;r=185*math.sqrt((i+.5)/150);X=cx+math.cos(a)*r;Y=cy+math.sin(a)*r;g.ellipse((X-1.8,Y-1.8,X+1.8,Y+1.8),fill=rng.choice(og['dots']))
 im.save(output,optimize=True);shutil.copyfile(output,cached)
print('Generated',len(list(d.glob('*.png'))),'OG preview images')
