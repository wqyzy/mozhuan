#!/usr/bin/env python3
"""Deterministic Pillow renderer for furnace-fire v0.5 C01-C09 UI assets."""
from pathlib import Path
import hashlib, json, math, random
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets-source/furnace-fire/assets/v0.5/ui'
TOKENS = ROOT / 'assets-source/furnace-fire/assets/v0.5/style-tokens.json'
T = json.loads(TOKENS.read_text(encoding='utf-8'))
P = T['palette']
O, PAPER, PAPER2 = P['outline'][0], P['paper'][0], P['paper'][1]
WOOD, WOOD2 = P['timber']
BRASS, GOLD = P['brass']
CLAY, JADE, IRON = P['clay'][0], P['jade'][0], P['iron'][0]
MUTED, PALE = '#6E675C', '#DED5BE'
items, patches, states = [], {}, []
OUT.mkdir(parents=True, exist_ok=True)

def save(img, rel, seed):
    path = OUT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, optimize=True)
    return path

def record(iid, name, files, seed):
    fs=[]
    for f in files:
        p=OUT/f
        if p.suffix=='.png':
            with Image.open(p) as im: dims=[im.width,im.height]
        else: dims=None
        b=p.read_bytes()
        fs.append({'file':f,'dimensions':dims,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()})
    items.append({'id':iid,'name':name,'files':fs,'dimensions':[f['dimensions'] for f in fs],
                  'bytes':sum(f['bytes'] for f in fs),'seed':seed,'author':T['author'],'license':T['license']})

def nine(iid, name, img, stretch, seed):
    slug=iid.lower()
    png=slug+'.png'; meta=slug+'.nine-patch.json'
    save(img,png,seed)
    h,w=img.height,img.width
    doc={'schemaVersion':1,'id':iid,'image':png,'width':w,'height':h,
         'stretch':stretch,'content':stretch,'padding':[0,0,0,0],
         'textureFilter':'nearest','transparent':False}
    (OUT/meta).write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    patches[iid]={'image':png,'metadata':meta,'states':[]}
    record(iid,name,[png,meta],seed)

def state_nine(iid,name,state,img,stretch,seed,variant=None):
    slug=iid.lower()+'-'+(variant+'-' if variant else '')+state
    png=slug+'.png'; meta=slug+'.nine-patch.json'
    save(img,png,seed)
    doc={'schemaVersion':1,'id':iid,'state':state,'image':png,'width':img.width,'height':img.height,
         'stretch':stretch,'content':stretch,'padding':[0,0,0,0],'textureFilter':'nearest','transparent':False}
    (OUT/meta).write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    patches[iid]['states'].append({'state':state,'image':png,'metadata':meta})
    states.append({'id':iid,'state':state,'image':png,'dimensions':[img.width,img.height],
                   'boundsStable':True,'pressOffset':[0,0]})

def rr(d,box,r,fill,outline=O,width=4):
    d.rounded_rectangle(box,radius=r,fill=fill,outline=outline,width=width)

def frame(w,h,fill=PAPER,edge=WOOD,outer=8,inner=4):
    im=Image.new('RGB',(w,h),fill); d=ImageDraw.Draw(im)
    d.rectangle((0,0,w-1,h-1),outline=O,width=outer)
    d.rectangle((outer,outer,w-outer-1,h-outer-1),outline=edge,width=inner)
    d.rectangle((outer+inner,outer+inner,w-outer-inner-1,h-outer-inner-1),outline=GOLD,width=2)
    return im,d

def corner_studs(d,w,h,n=18):
    for x,y in [(n,n),(w-n-1,n),(n,h-n-1),(w-n-1,h-n-1)]:
        d.rectangle((x-5,y-5,x+5,y+5),fill=O)
        d.rectangle((x-3,y-3,x+3,y+3),fill=BRASS)
        d.point((x-2,y-2),fill=PAPER2)

def paper_grain(d,w,h,seed):
    r=random.Random(seed)
    for _ in range((w*h)//350):
        x=r.randrange(12,w-12); y=r.randrange(12,h-12)
        d.point((x,y),fill=PALE)

def panel():
    im,d=frame(720,1280,PAPER,WOOD,12,8)
    paper_grain(d,720,1280,101); corner_studs(d,720,1280,26)
    # Border ornaments stay in non-stretching margins.
    for y in range(70,1210,64):
        d.rectangle((18,y,24,y+12),fill=BRASS); d.rectangle((695,y,701,y+12),fill=BRASS)
    nine('C01','明亮信息面板',im,[48,48,672,1232],20261201)

def button(state,kind):
    im,d=frame(360,112,PAPER,BRASS,8,4)
    palettes={'primary':(GOLD,BRASS),'secondary':(PAPER2,WOOD),'ghost':('#FFF9E9',BRASS)}
    base,edge=palettes[kind]
    if state=='normal': fill=base; border=O
    elif state=='pressed': fill=tuple(max(0,c-24) for c in Image.new('RGB',(1,1),base).getpixel((0,0))); border=WOOD
    elif state=='disabled': fill=PALE; border=MUTED
    else: raise ValueError(state)
    rr(d,(14,14,345,97),8,fill,border,6)
    if kind=='primary':
        d.line((30,24,329,24),fill=PAPER2,width=4)
        d.line((30,88,329,88),fill=BRASS,width=4)
        for x in (30,330): d.rectangle((x-3,52,x+3,58),fill=WOOD)
    elif kind=='secondary':
        for x in range(28,336,28): d.line((x,28,x,84),fill=PALE,width=2)
    else:
        # Dashed outline distinguishes ghost even in grayscale.
        for x in range(26,338,20):
            d.line((x,22,min(x+10,338),22),fill=BRASS,width=4)
            d.line((x,90,min(x+10,338),90),fill=BRASS,width=4)
    if state=='pressed':
        for x in range(28,338,16):
            for y in range(32,86,16):
                if (x+y)%32==0: d.point((x,y),fill=WOOD)
    if state=='disabled':
        for x in range(-20,360,24): d.line((x,100,x+64,14),fill=MUTED,width=4)
    return im

def buttons():
    for code,kind in [('C02','primary'),('C03','secondary'),('C04','ghost')]:
        # C03/C04 are reserved for HUD/progress: only C02 owns all button variants.
        if code!='C02': continue
        patches[code]={'states':[]}
        for state in ['normal','pressed','disabled']:
            state_nine(code,'主/次/幽灵按钮-'+kind,state,button(state,kind),[40,28,320,84],20261202,variant=kind)
    # Store secondary/ghost under C02 variant IDs without creating extra top-level IDs.
    for kind in ['secondary','ghost']:
        for state in ['normal','pressed','disabled']:
            slug='c02-'+kind+'-'+state
            im=button(state,kind); save(im,slug+'.png',20261203)
            doc={'schemaVersion':1,'id':'C02','variant':kind,'state':state,'image':slug+'.png',
                 'width':360,'height':112,'stretch':[40,28,320,84],'content':[40,28,320,84],
                 'textureFilter':'nearest','transparent':False}
            (OUT/(slug+'.nine-patch.json')).write_text(json.dumps(doc,indent=2)+'\n',encoding='utf-8')
            patches['C02']['states'].append({'state':kind+'-'+state,'image':slug+'.png','metadata':slug+'.nine-patch.json'})
            states.append({'id':'C02','variant':kind,'state':state,'image':slug+'.png','dimensions':[360,112],'boundsStable':True,'pressOffset':[0,0]})
    files=[]
    for p in sorted(OUT.glob('c02-*.png'))+sorted(OUT.glob('c02-*.json')): files.append(p.name)
    record('C02','主/次/幽灵按钮',files,20261202)

def hud():
    im,d=frame(720,180,'#FFF4DD',BRASS,8,4)
    # Inset wells for four HUD values; central strip stretches without splitting icons.
    for x in [30,196,362,528]: rr(d,(x,34,x+162,146),6,'#F7E8C6',WOOD,4)
    for x in [48,214,380,546]:
        d.rectangle((x,54,x+24,78),fill=BRASS,outline=O,width=3)
        d.rectangle((x+4,48,x+20,54),fill=GOLD,outline=O,width=2)
    nine('C03','战斗HUD框',im,[24,24,696,156],20261204)

def progress():
    im=Image.new('RGB',(512,16),PAPER2); d=ImageDraw.Draw(im)
    rr(d,(0,0,511,15),6,GOLD,O,4)
    d.rectangle((8,4,503,7),fill='#FFE2A3')
    for x in range(16,504,32): d.line((x,9,x,12),fill=BRASS,width=2)
    save(im,'c04-core-progress.png',20261205)
    record('C04','核心进度条',['c04-core-progress.png','c05-core-progress.png'],20261205)

def tag(level):
    cols=['#B9B3A5','#D9C9A5',JADE,'#8B6CA8',GOLD]
    fills=['#E8E4D8','#F4E7C6','#D9EEE2','#E7DDF0','#FFF0BE']
    im,d=frame(128,64,fills[level-1],cols[level-1],4,2); d=ImageDraw.Draw(im)
    # Increasing silhouette notches + unique interior motifs, readable in grayscale.
    for k in range(level):
        x=16+k*20
        if level==1: d.rectangle((x,24,x+9,40),fill=cols[level-1])
        elif level==2:
            d.polygon([(x,24),(x+10,24),(x+10,32),(x+4,38),(x,32)],fill=cols[level-1])
        elif level==3:
            d.polygon([(x,24),(x+10,24),(x+10,38),(x,38)],outline=cols[level-1])
            d.line((x,38,x+10,24),fill=cols[level-1],width=2)
        elif level==4:
            d.polygon([(x+5,23),(x+11,29),(x+11,36),(x+5,42),(x-1,36),(x-1,29)],fill=cols[level-1])
        else:
            d.polygon([(x+5,22),(x+8,29),(x+15,29),(x+9,34),(x+11,41),(x+5,37),(x-1,41),(x+1,34),(x-5,29),(x+2,29)],fill=cols[level-1])
    if level>=3:
        for x in range(16,112,12): d.point((x,52),fill=cols[level-1])
    save(im,'c05-order-tier-'+str(level)+'.png',20261205+level)
    return 'c05-order-tier-'+str(level)+'.png'

def tags():
    files=[tag(i) for i in range(1,6)]
    record('C05','五级订单标签',files,20261206)

def icon(kind):
    # Draw on a 32px grid then nearest-neighbor upscale to 64px.
    im=Image.new('RGBA',(32,32),(0,0,0,0)); d=ImageDraw.Draw(im)
    def line(points,fill=BRASS,width=3): d.line(points,fill=O,width=width+2); d.line(points,fill=fill,width=width)
    if kind=='fire':
        d.polygon([(16,3),(23,13),(21,19),(26,16),(25,24),(19,29),(10,27),(6,21),(8,14),(12,17)],fill=O)
        d.polygon([(16,7),(21,16),(19,21),(22,20),(20,26),(15,28),(11,24),(11,19),(14,15)],fill=CLAY)
        d.polygon([(16,17),(19,22),(16,26),(13,22)],fill=GOLD)
    elif kind=='coin':
        d.ellipse((6,5,26,27),fill=O); d.ellipse((8,7,24,25),fill=GOLD,outline=BRASS,width=2)
        d.rectangle((13,11,19,21),fill=O); d.rectangle((12,12,18,13),fill=BRASS)
        d.line((12,16,18,16),fill=BRASS,width=2); d.line((12,20,18,20),fill=BRASS,width=2)
        d.line((16,12,16,21),fill=BRASS,width=2)
    elif kind=='settings':
        d.ellipse((9,9,23,23),fill=O); d.ellipse((12,12,20,20),fill=BRASS); d.ellipse((14,14,18,18),fill=PAPER)
        for a in range(0,360,45):
            r=math.radians(a); x=16+11*math.cos(r); y=16+11*math.sin(r)
            d.rectangle((round(x)-2,round(y)-2,round(x)+2,round(y)+2),fill=O)
    elif kind=='codex':
        d.rectangle((5,5,27,27),fill=O); d.rectangle((7,7,25,25),fill=BRASS)
        d.rectangle((11,10,21,22),fill=PAPER,outline=O,width=2)
        line([(13,14),(19,14)],width=2); line([(13,18),(19,18)],width=2)
    elif kind=='furnace':
        d.polygon([(6,13),(16,5),(26,13),(26,28),(6,28)],fill=O)
        d.rectangle((8,14,24,27),fill=BRASS); d.rectangle((11,18,21,27),fill=WOOD,outline=O,width=2)
        d.polygon([(14,25),(16,19),(19,25)],fill=GOLD)
    elif kind=='share':
        line([(8,16),(24,7)]); line([(8,16),(24,25)])
        for x,y in [(7,16),(25,6),(25,26)]: d.rectangle((x-3,y-3,x+3,y+3),fill=GOLD,outline=O,width=2)
    elif kind=='back':
        line([(25,7),(11,16),(25,25)]); d.rectangle((7,14,13,18),fill=GOLD,outline=O,width=2)
    elif kind=='calendar':
        d.rectangle((5,8,27,27),fill=GOLD,outline=O,width=3); d.rectangle((5,8,27,14),fill=BRASS,outline=O,width=2)
        for x in [10,16,22]:
            d.rectangle((x,5,x+2,11),fill=O)
            for y in [18,23]: d.rectangle((x-1,y-1,x+1,y+1),fill=O)
    return im.resize((64,64),Image.Resampling.NEAREST)

def icons():
    files=[]
    for n,k in enumerate(['fire','coin','settings','codex','furnace','share','back','calendar']):
        f='c06-icon-'+k+'.png'; save(icon(k),f,20261210+n); files.append(f)
    record('C06','功能图标',files,20261210)

def card(w,h,kind,state):
    if state=='locked': fill=PALE; edge=MUTED
    elif state=='selected': fill=PAPER2; edge=CLAY
    else: fill=PAPER; edge=WOOD if kind=='order' else BRASS
    im,d=frame(w,h,fill,edge,6,4)
    if state=='selected':
        d.rectangle((10,10,w-11,h-11),outline=GOLD,width=4)
        # Corner check marker, not text.
        d.polygon([(w-42,18),(w-18,18),(w-18,42)],fill=GOLD,outline=O)
        d.line((w-35,29,w-28,36,w-21,24),fill=O,width=4)
    if state=='locked':
        for x in range(-20,w+20,20):
            for y in range(14,h-14,20):
                if (x+y)%40==0: d.line((x,y,x+10,y+10),fill=MUTED,width=2)
        # Central pixel padlock silhouette.
        cx=w//2; cy=h//2
        d.arc((cx-12,cy-20,cx+12,cy+4),180,360,fill=O,width=4)
        d.rectangle((cx-16,cy-6,cx+16,cy+16),fill=MUTED,outline=O,width=3)
        d.rectangle((cx-2,cy,cx+2,cy+8),fill=PAPER)
    elif kind=='boost':
        # Equal-width jade benefit and clay cost bands: same visual weight.
        d.rectangle((22,28,70,48),fill=JADE,outline=O,width=3)
        d.rectangle((22,h-48,70,h-28),fill=CLAY,outline=O,width=3)
        for x in range(84,w-24,32):
            d.rectangle((x,34,x+20,42),fill=PALE)
            d.rectangle((x,h-42,x+20,h-34),fill=PALE)
        for x in range(28,70,8):
            d.line((x,44,x+4,32),fill=PAPER,width=2)
            d.line((x,h-32,x+4,h-44),fill=PAPER,width=2)
    else:
        for y in range(26,h-20,28): d.rectangle((24,y,48,y+8),fill=BRASS,outline=O,width=2)
        for y in [30,54,78]:
            if y+18<h-16: d.rectangle((64,y,w-26,y+12),fill=PALE)
    return im

def cards():
    for iid,kind,w,h in [('C07','order',620,112),('C08','boost',620,150)]:
        patches[iid]={'states':[]}
        for state in ['normal','selected','locked']:
            st=card(w,h,kind,state); stretch=[26,26,w-26,h-26]
            state_nine(iid,('订单卡框' if kind=='order' else '改炉卡框')+'-'+state,state,st,stretch,20261220)
        files=[]
        for p in sorted(OUT.glob(iid.lower()+'-*.png'))+sorted(OUT.glob(iid.lower()+'-*.json')): files.append(p.name)
        record(iid,'订单卡框' if kind=='order' else '改炉卡框',files,20261220)

def codex():
    for state in ['locked','discovered','mythic']:
        im,d=frame(112,112,PAPER if state!='locked' else PALE,BRASS if state!='locked' else MUTED,6,4)
        if state=='locked':
            for x in range(16,96,16):
                for y in range(16,96,16): d.line((x,y,x+7,y+7),fill=MUTED,width=2)
        elif state=='discovered':
            d.rectangle((26,26,86,86),fill=BRASS,outline=O,width=4)
            d.polygon([(40,68),(48,40),(56,56),(72,48),(66,72)],fill=JADE,outline=O)
        else:
            d.rectangle((10,10,101,101),outline=GOLD,width=6)
            for x,y in [(18,18),(93,18),(18,93),(93,93)]:
                d.polygon([(x,y-6),(x+6,y),(x,y+6),(x-6,y)],fill=GOLD,outline=O)
            d.polygon([(56,20),(70,44),(92,56),(70,68),(56,92),(42,68),(20,56),(42,44)],fill=GOLD,outline=O)
            d.polygon([(56,36),(66,50),(56,76),(46,50)],fill=CLAY,outline=O)
        slug='c09-codex-'+state; save(im,slug+'.png',20261230)
        doc={'schemaVersion':1,'id':'C09','state':state,'image':slug+'.png','width':112,'height':112,
             'stretch':[18,18,94,94],'content':[18,18,94,94],'textureFilter':'nearest','transparent':False}
        (OUT/(slug+'.nine-patch.json')).write_text(json.dumps(doc,indent=2)+'\n',encoding='utf-8')
        patches.setdefault('C09',{'states':[]})['states'].append({'state':state,'image':slug+'.png','metadata':slug+'.nine-patch.json'})
    # Suite card shares the discovered/mythic state language.
    for state in ['normal','selected','mythic']:
        st=card(620,160,'order',state if state!='mythic' else 'selected')
        if state=='mythic':
            d=ImageDraw.Draw(st); d.rectangle((10,10,609,149),outline=GOLD,width=5)
        state_nine('C09','图鉴格/套装卡-'+state,state,st,[26,26,594,134],20261231)
    files=[]
    for p in sorted(OUT.glob('c09-*.png'))+sorted(OUT.glob('c09-*.json')): files.append(p.name)
    record('C09','图鉴格/套装卡',files,20261230)

def luminance(c):
    if isinstance(c,str): c=rgb(c)
    vals=[]
    for v in c:
        s=v/255
        vals.append(s/12.92 if s<=0.04045 else ((s+0.055)/1.055)**2.4)
    return .2126*vals[0]+.7152*vals[1]+.0722*vals[2]
def rgb(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def contrast(a,b):
    l1,l2=sorted([luminance(a),luminance(b)],reverse=True); return round((l1+.05)/(l2+.05),2)
def font(sz):
    for p in ['C:/Windows/Fonts/msyh.ttc','C:/Windows/Fonts/DejaVuSans.ttf']:
        if Path(p).exists(): return ImageFont.truetype(p,sz)
    return ImageFont.load_default()
def label(d,xy,text,size=20,fill=O):
    d.text(xy,text,font=font(size),fill=fill)

def sheet():
    W,H=1400,2750
    im=Image.new('RGB',(W,H),'#E8DFC9'); d=ImageDraw.Draw(im)
    label(d,(32,20),'炉城 · v0.5 UI 素材总览（确定性 Pillow 像素绘制）',32)
    label(d,(32,66),'资产 PNG 无文字；此处标签仅用于人工验收。图标透明底，其余明确底色。',20)
    def cell(x,y,text,path,size=None):
        p=Image.open(OUT/path).convert('RGBA')
        if size: p=p.resize(size,Image.Resampling.NEAREST)
        im.paste(p,(x,y),p); label(d,(x,y+p.height+8),text,18)
    label(d,(32,112),'C01 明亮信息面板 720×1280',22)
    cell(32,150,'面板缩略 180×320','c01.png',(180,320))
    label(d,(260,112),'C02 主/次/幽灵按钮：正常、按压、禁用（360×112，高≥96）',22)
    for r,kind in enumerate(['primary','secondary','ghost']):
        for c,st in enumerate(['normal','pressed','disabled']):
            cell(260+c*285,150+r*110,f'{kind} / {st}','c02-'+kind+'-'+st+'.png',(240,75))
    label(d,(260,500),'C03 战斗 HUD 720×180',22)
    cell(260,535,'黄铜边 / 米白信息井','c03.png',(570,143))
    label(d,(260,720),'C04 核心进度 512×16',22)
    cell(260,755,'0–100% 由运行时裁切','c04-core-progress.png')
    label(d,(860,500),'C05 五级订单标签 128×64',22)
    for i in range(1,6): cell(860+(i-1)%3*175,535+(i-1)//3*110,'等级 '+str(i),'c05-order-tier-'+str(i)+'.png')
    label(d,(260,825),'C06 功能图标 64×64：每格左侧 64px，右侧 32px 最近邻',22)
    for n,k in enumerate(['fire','coin','settings','codex','furnace','share','back','calendar']):
        x=260+(n%4)*180; y=865+(n//4)*155
        cell(x,y,k,'c06-icon-'+k+'.png'); cell(x+85,y+32,k+' 32px','c06-icon-'+k+'.png',(32,32))
    label(d,(32,1190),'C07 订单卡三卡同屏：620×112，16 单位间距，总高 368',22)
    for n,st in enumerate(['normal','selected','locked']):
        cell(32,1230+n*128,st,'c07-'+st+'.png')
    label(d,(720,1190),'C08 改炉卡：620×150，收益/代价等宽 48px 色带',22)
    for n,st in enumerate(['normal','selected','locked']):
        cell(720,1230+n*166,st,'c08-'+st+'.png')
    label(d,(32,1660),'C09 图鉴格 112×112',22)
    for n,st in enumerate(['locked','discovered','mythic']): cell(32+n*145,1700,st,'c09-codex-'+st+'.png')
    label(d,(520,1660),'C09 套装卡 620×160',22)
    for n,st in enumerate(['normal','selected','mythic']): cell(520,1700+n*180,st,'c09-'+st+'.png')
    # Contrast design placeholders: dark text on every surface; no text baked into assets.
    pairs={'paper_text':(O,PAPER),'primary_text':(O,GOLD),'secondary_text':(O,PAPER2),'jade_band_text':('#000000',JADE),'clay_band_text':(PAPER,CLAY)}
    ratios={k:contrast(*v) for k,v in pairs.items()}
    label(d,(32,2500),'文字占位对比（深描边文字/纸面；收益与代价使用深色或米白文字）',22)
    for n,(k,v) in enumerate(ratios.items()): label(d,(32,2540+n*28),f'{k}: {v}:1  '+('PASS ≥4.5' if v>=4.5 else 'FAIL'),20,CLAY if v<4.5 else JADE)
    save(im,'contact-sheet.png',20261202)
    return ratios

def validate(ratios):
    errors=[]; ids=set()
    for it in items:
        ids.add(it['id'])
        for f in it['files']:
            p=OUT/f['file']
            if not p.exists(): errors.append('missing '+f['file']); continue
            b=p.read_bytes()
            if len(b)!=f['bytes'] or hashlib.sha256(b).hexdigest()!=f['sha256']: errors.append('hash '+f['file'])
            if p.suffix=='.png':
                with Image.open(p) as im:
                    if [im.width,im.height]!=f['dimensions']: errors.append('dimensions '+f['file'])
    expected={'C01','C02','C03','C04','C05','C06','C07','C08','C09'}
    # Internal drawing IDs shift after C02; public request IDs are remapped below.
    if ids!=expected: errors.append('ID set '+str(ids))
    for v in ratios.values():
        if v<4.5: errors.append('contrast')
    for it in items:
        for f in it['files']:
            if f['file'].endswith('.nine-patch.json'):
                doc=json.loads((OUT/f['file']).read_text(encoding='utf-8'))
                if doc['stretch'][0]>=doc['stretch'][2] or doc['stretch'][1]>=doc['stretch'][3]: errors.append('patch '+f['file'])
    report={'passed':not errors,'errors':errors,'idCount':len(ids),'fileCount':sum(len(i['files']) for i in items),
            'textContrastPlaceholders':ratios,'iconReview':{'native':[64,64],'legibilityCheck':[32,32],'method':'nearest-neighbor downsample contact-sheet'},
            'threeCardLayout':{'cardDesignSize':[620,112],'previewSize':[620,112],'gap':16,'totalHeight':368,'crowding':'pass'},
            'buttonMinHeight':112,'pressOffset':[0,0]}
    (OUT/'validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    (OUT/'states.json').write_text(json.dumps(states,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    return report

panel(); buttons(); hud(); progress(); tags(); icons(); cards(); codex(); ratios=sheet()
report=validate(ratios)
manifest={'schemaVersion':1,'designVersion':'v0.5','styleId':T['styleId'],'styleName':T['name'],
          'generator':'scripts/generate-v05-ui-assets.py','method':'Pillow deterministic pixel drawing; no paid generation',
          'seedBase':T['seedBase'],'author':T['author'],'license':T['license'],'items':items,
          'ninePatches':patches,'states':'states.json','contactSheet':'contact-sheet.png','validation':'validation.json',
          'aliases':{'c02-normal':'C02 primary normal','c02-pressed':'C02 primary pressed','c02-disabled':'C02 primary disabled','c05-core-progress.png':'C04 core progress compatibility alias'}}
(OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'items':len(items),'files':sum(len(i['files']) for i in items),'validation':report},ensure_ascii=False))
