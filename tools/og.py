from pathlib import Path
import json,math,random,struct,base64,re
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]
d=root/'dist/assets/og';d.mkdir(parents=True,exist_ok=True)
mono='/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
bold='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
def font(path,size):
 return ImageFont.truetype(path,size)
def wrap(txt,w,draw,f):
 lines=[];s=''
 for token in txt.split():
  if s and draw.textlength(s+' '+token,font=f)>w:lines.append(s);s=token
  else:s=(s+' '+token).strip()
 if s:lines.append(s)
 return lines
raw=re.search(r'"th-portrait-data"\s*:\s*"([^"]+)"',(root/'assets/portrait-data.js').read_text()).group(1)
bytes_=base64.b64decode(raw);points=list(struct.iter_unpack('<hhhbbbBBB',bytes_[:54000*12]))
for row in json.loads((root/'src/og-index.json').read_text()):
 im=Image.new('RGB',(1200,630),'#071113');g=ImageDraw.Draw(im)
 for x in range(0,1200,40):g.line((x,0,x,630),fill='#102524')
 for y in range(0,630,40):g.line((0,y,1200,y),fill='#102524')
 for x,y,dx,dy in [(36,36,1,1),(1164,36,-1,1),(36,594,1,-1),(1164,594,-1,-1)]:
  g.line((x,y+dy*42,x,y,x+dx*42,y),fill='#79d4b8',width=3)
 g.text((70,80),'talha habib_ / '+row['section'],font=font(mono,25),fill='#79d4b8')
 f=font(bold,55);lines=wrap(row['heading'],650,g,f)
 if len(lines)>3:f=font(bold,43);lines=wrap(row['heading'],650,g,f)
 y=180
 for line in lines:g.text((70,y),line,font=f,fill='#e4efed');y+=f.size+10
 for line in wrap(row['description'],620,g,font(mono,19))[:3]:g.text((70,y+25),line,font=font(mono,19),fill='#99b7b4');y+=27
 g.text((70,545),'talhahabib.com',font=font(mono,21),fill='#79d4b8')
 cx,cy=936,318
 for r in (75,140,220):g.ellipse((cx-r,cy-r,cx+r,cy+r),outline='#284c49',width=1)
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
   g.text((755,Y-25),['A','B','C'][j],font=font(mono,19),fill='#79d4b8')
   g.line((786,Y,1130,Y),fill='#5aa99a',width=2)
   for k in range(5):
    X=810+k*59;g.rectangle((X-18,Y-18,X+18,Y+18),fill='#102b2b',outline='#6bd1b1',width=2);g.text((X-7,Y-12),str(k+1),font=font(mono,20),fill='#ceffdf')
   g.polygon([(1130,Y),(1117,Y-8),(1117,Y+8)],fill='#79d4b8')
 else:
  rng=random.Random(row['id'])
  for i in range(150):
   a=i*2.39996;r=185*math.sqrt((i+.5)/150);X=cx+math.cos(a)*r;Y=cy+math.sin(a)*r;g.ellipse((X-1.8,Y-1.8,X+1.8,Y+1.8),fill=rng.choice(['#53ad9a','#85d9bc','#5dabc7']))
 im.save(d/(row['id']+'.png'),optimize=True)
print('Generated',len(list(d.glob('*.png'))),'OG preview images')
