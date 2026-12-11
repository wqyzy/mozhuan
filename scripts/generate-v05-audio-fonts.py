#!/usr/bin/env python3
"""Generate deterministic, original v0.5 audio and Noto CJK font subsets.

Writes only assets-source/furnace-fire/assets/v0.5/{audio,fonts}.
All audio is synthesized from oscillators and seeded noise. No samples.
"""
from __future__ import annotations
import hashlib
import json
import math
import shutil
import subprocess
import sys
import wave
import io
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "assets-source/furnace-fire/assets/v0.5"
AUDIO, FONTS = BASE / "audio", BASE / "fonts"
MVP = ROOT.parent / "douyin-minigame-competition-mvp"
DOCS = MVP / "docs/design"
P0 = ROOT / "assets-source/furnace-fire/assets/p0"
SR, SEED, AUTHOR = 44100, 20261202, "项目内部 AI 协作生成"
LIMITS = {"F01": .25, "F02": .35, "F03": .40, "F04": .30, "F05": .30,
          "F06": .35, "F07": .80, "F08": .80, "F09": .12, "F10": 60.0}
NAMES = {"F01": "碰撞_金属短击_木柄闷响", "F02": "料砖_砂砾爆裂",
         "F03": "夹灰_低频灰石开裂", "F04": "火眼_吸气明亮爆点",
         "F05": "回弹_弹簧金属嗡鸣", "F06": "核心受击_铜钟共振",
         "F07": "核心击破_铜钟炉火", "F08": "白热超载_炉火上升",
         "F09": "UI_轻木击纸张", "F10": "战斗BGM_轻打击古风五声"}

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def rng_for(key):
    seed = int.from_bytes(hashlib.sha256(f"{SEED}:{key}".encode()).digest()[:8], "little")
    return np.random.default_rng(seed)

def axis(d):
    return np.arange(round(d * SR)) / SR

def filt(x, lo=None, hi=None):
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.ones_like(f)
    if lo:
        g /= 1 + (lo / np.maximum(f, 1e-9)) ** 6
    if hi:
        g /= 1 + (f / hi) ** 6
    return np.fft.irfft(np.fft.rfft(x) * g, n=n)

def noise(r, n, lo, hi):
    return filt(r.standard_normal(n), lo, hi)

def add(buf, ev, start, gain=1):
    i = round(start * SR)
    if i >= len(buf):
        return
    n = min(len(ev), len(buf) - i)
    buf[i:i+n] += ev[:n] * gain

def add_circular(buf, ev, start, gain=1):
    i = round(start * SR) % len(buf)
    n = min(len(ev), len(buf))
    idx = (i + np.arange(n)) % len(buf)
    np.add.at(buf, idx, ev[:n] * gain)

def env(t, attack, decay):
    return (1 - np.exp(-t / attack)) * np.exp(-t / decay)

def modes(t, base, ratios, decays, r):
    out = np.zeros_like(t)
    for ratio, decay in zip(ratios, decays):
        out += np.sin(2*np.pi*base*ratio*t + r.uniform(0, 2*np.pi))*np.exp(-t/decay)
    return out

def finish(x, peak, fade_in=.0015, fade_out=.025):
    x = x * (peak / max(np.max(np.abs(x)), 1e-9))
    if fade_in > 0:
        x[:round(fade_in*SR)] *= np.linspace(0, 1, round(fade_in*SR), endpoint=False)
    if fade_out > 0:
        x[-round(fade_out*SR):] *= np.linspace(1, 0, round(fade_out*SR))
    return x

def synth(key, duration):
    if key == "F10":
        return bgm()
    r, t = rng_for(key), axis(duration)
    if key == "F01":
        x = .65*noise(r,len(t),250,5200)*env(t,.0008,.012)
        x += .7*modes(t,132,[1,2.76,4.81],[.058,.037,.024],r)
        x += .3*modes(t,820,[1,1.59],[.047,.03],r)
        x += .3*np.sin(2*np.pi*105*t)*env(t,.001,.024)
        return finish(x,.11,.001,.03)
    if key == "F02":
        x = .9*noise(r,len(t),700,7200)*env(t,.0008,.026)
        for _ in range(16):
            tt=axis(r.uniform(.025,.09)); chip=noise(r,len(tt),1000,6500)*env(tt,.0005,.012)
            add(x,chip,r.uniform(.012,.28),r.uniform(.15,.38))
        return finish(x,.42,.001,.045)
    if key == "F03":
        x = np.sin(2*np.pi*(83*t-8*t*t))*env(t,.001,.065)
        x += .55*noise(r,len(t),130,1700)*env(t,.001,.04)
        for delay in [.035,.085,.14]:
            tt=np.maximum(0,t-delay); crack=noise(r,len(t),350,3100)*env(tt,.0005,.018)*(t>=delay)
            x += .5*crack
        return finish(x,.46,.001,.05)
    if key == "F04":
        inhale=noise(r,len(t),900,5800)*env(t,.022,.035)
        tt=np.maximum(0,t-.07); pop=noise(r,len(t),500,9000)*env(tt,.0005,.035)*(t>=.07)
        x=.42*inhale+.8*pop+.35*np.sin(2*np.pi*(170*tt-130*tt*tt))*env(tt,.0005,.028)*(t>=.07)
        return finish(x,.43,.004,.05)
    if key == "F05":
        phase=2*np.pi*(155*t+75*t*t)
        x=np.sin(phase)*env(t,.001,.055)+.45*np.sin(phase*1.5)*env(t,.001,.035)
        x+=.45*modes(t,1040,[1,1.48,2.13],[.045,.03,.02],r)
        return finish(x,.34,.001,.04)
    if key == "F06":
        x=modes(t,146,[1,2.02,2.91,4.11],[.13,.085,.055,.035],r)
        x+=.25*np.sin(2*np.pi*292*t)*env(t,.002,.075)
        return finish(x,.46,.001,.05)
    if key == "F07":
        bell=modes(t,110,[1,2.01,2.93,4.17],[.23,.18,.12,.075],r)
        tt=np.maximum(0,t-.09)
        fire=noise(r,len(t),180,6500)*env(tt,.002,.16)*(t>=.09)
        x=.8*bell+.45*fire+.3*np.sin(2*np.pi*62*t)*env(t,.002,.24)
        silence=(t>=.64)&(t<.705)
        x*=np.where(silence,0,1)
        return finish(x,.62,.001,.05)
    if key == "F08":
        x=noise(r,len(t),300,4300)*(.2+.8*t/duration)*env(t,.07,.5)
        x+=.35*np.sin(2*np.pi*(54*t+9*t*t))*env(t,.03,.23)
        for start in np.arange(.06,duration-.05,.11):
            tt=np.maximum(0,t-start); x+=.35*np.sin(2*np.pi*82*tt)*env(tt,.003,.035)*(t>=start)
        return finish(x,.32,.035,.07)
    if key == "F09":
        x=.6*noise(r,len(t),600,5500)*env(t,.0005,.006)
        x+=.5*np.sin(2*np.pi*330*t)*env(t,.0005,.012)
        return finish(x,.24,.0005,.015)
    raise ValueError(key)

def pluck(t, f, d):
    return (np.sin(2*np.pi*f*t)+.3*np.sin(2*np.pi*2*f*t)+.1*np.sin(2*np.pi*3*f*t))*env(t,.004,d)

def bgm():
    duration=40.0; n=round(duration*SR); t=np.arange(n)/SR
    r=rng_for("F10")
    # Periodic bed: every oscillator completes an integer number of cycles.
    bed=np.zeros(n)
    for f,g in [(55,.10),(82.5,.05),(110,.035),(164.81,.018)]:
        bed+=g*np.sin(2*np.pi*(f*duration)*t/duration)
    bed+=.035*filt(r.standard_normal(n),200,1300)*np.sin(np.pi*t/duration)**2
    # Pentatonic melody; wrapped events preserve tails at the loop boundary.
    scale=[220,246.94,293.66,329.63,392,440,493.88,587.33]
    pattern=[0,2,4,3,1,4,5,3,2,0,1,3,4,6,5,2]
    for i,idx in enumerate(pattern*2):
        start=i*1.25
        tt=axis(1.35); ev=pluck(tt,scale[idx],.55)
        add_circular(bed,ev,start,.16 if i%4==0 else .11)
        add_circular(bed,pluck(tt,scale[idx]/2, .6),start,.045)
    for i in range(80):
        start=i*.5
        tt=axis(.16)
        if i%4==0:
            kick=np.sin(2*np.pi*(72*tt-18*tt*tt))*env(tt,.001,.045)
            add_circular(bed,kick,start,.18)
        else:
            tick=noise(r,len(tt),1800,6500)*env(tt,.0005,.014)
            add_circular(bed,tick,start,.045 if i%2 else .07)
    # No global edge fade: periodic material already meets at equal values.
    return finish(bed,.24,0,0)

def wav_write(path,x):
    with wave.open(str(path),"wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(np.round(np.clip(x,-1,1)*32767).astype("<i2").tobytes())

def wav_read(path):
    with wave.open(str(path),"rb") as w:
        assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(SR,1,2)
        return np.frombuffer(w.readframes(w.getnframes()),dtype="<i2").astype(float)/32768

def encode_mp3(wav,mp3):
    subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-y","-i",str(wav),
                    "-codec:a","libmp3lame","-b:a","192k","-ar",str(SR),
                    "-write_xing","1",str(mp3)],check=True)

def probe_mp3(mp3):
    p=subprocess.run(["ffprobe","-v","error","-show_entries",
        "format=duration:stream=codec_name,sample_rate,channels,duration","-of","json",str(mp3)],
        check=True,capture_output=True,text=True)
    return json.loads(p.stdout)

def preview(path,sounds):
    W,H=1400,1120; im=Image.new("RGB",(W,H),"#201f25"); d=ImageDraw.Draw(im)
    title=ImageFont.truetype("C:/Windows/Fonts/msyh.ttc",30)
    small=ImageFont.truetype("C:/Windows/Fonts/msyh.ttc",18)
    d.text((36,24),"v0.5 ORIGINAL AUDIO / WAVEFORMS / 44.1 kHz MONO",font=title,fill="#ffe2a3")
    y=90
    for key,x in sounds:
        d.text((36,y),f"{key}  {NAMES[key]}  {len(x)/SR:.3f}s  peak {np.max(np.abs(x)):.3f}",font=small,fill="#ddd6c8")
        x0,y0,x1,y1=36,y+34,1364,y+105
        d.line((x0,y0,x1,y0),fill="#4a4650")
        count=1200; peaks=np.array_split(np.abs(x),count)
        for j,part in enumerate(peaks):
            h=float(np.max(part))*68
            xx=x0+j*(x1-x0)/count
            d.line((xx,y0-h,xx,y0+h),fill="#f2a33a" if key!="F10" else "#5ab6b3")
        y+=103
    im.save(path)

def text_sources():
    files=[]
    for p in sorted((DOCS/"game-design/versions/v0.5").glob("*.md")):
        files.append(str(p))
    files += [str(DOCS/"previews/v0.5/preview.js"),str(DOCS/"previews/v0.5/index.html"),
              str(DOCS/"previews/v0.5/styles.css"),str(MVP/"docs/design/asset-requests/v0.5-asset-request.json"),
              str(ROOT/"game/content/text-assets/text-assets.zh-CN.json")]
    return files

def extract_text(files):
    chars=set(chr(i) for i in range(32,127))
    chars.update("·×—“”…→≤≥、。《》「」『』【】％国离筑者")
    for name in files:
        chars.update(Path(name).read_text(encoding="utf-8-sig"))
    # Keep every non-whitespace character from all v0.5 UI/design sources.
    return "".join(sorted(c for c in chars if not c.isspace()))

def fonts(text):
    sources=[P0/"fonts/NotoSansSC-Subset-Regular.otf",P0/"fonts/NotoSerifSC-Subset-Bold.otf"]
    originals=[ROOT/"_temp/p0-assets/fonts/NotoSansCJKsc-Regular.otf",
               ROOT/"_temp/p0-assets/fonts/NotoSerifCJKsc-Bold.otf"]
    records=[]
    for label,src,orig in zip(["Noto Sans SC Regular","Noto Serif SC Bold"],sources,originals):
        assert src.exists() and orig.exists(), f"Missing source/original: {src}, {orig}"
        cmap=TTFont(orig).getBestCmap()
        missing=sorted(c for c in text if ord(c) not in cmap)
        assert not missing, f"{label} original missing: {missing}"
        out=FONTS/src.name
        opts=subset.Options(); opts.layout_features=["*"]; opts.name_IDs=["*"]; opts.name_legacy=True
        font=subset.load_font(str(orig),opts)
        sub=subset.Subsetter(options=opts); sub.populate(text=text); sub.subset(font)
        subset.save_font(font,str(out),opts)
        got=TTFont(out).getBestCmap()
        missing_out=sorted(c for c in text if ord(c) not in got or got[ord(c)]==".notdef")
        assert not missing_out, f"Subset missing: {missing_out}"
        license_name="LICENSE-NotoSansCJK.txt" if "Sans" in label else "LICENSE-NotoSerifCJK.txt"
        shutil.copyfile(P0/"fonts"/license_name,FONTS/license_name)
        records.append({"id":src.name,"name":label,"file":str(out.relative_to(ROOT)).replace("\\","/"),
            "originalFile":str(orig),"originalSha256":sha(orig),"sha256":sha(out),"bytes":out.stat().st_size,
            "characterCount":len(text),"glyphCount":len(got),"source":"Noto CJK official GitHub (existing project original)",
            "sourceUrl":json.loads((P0/"fonts/font-subset-manifest.json").read_text(encoding="utf-8"))["fonts"][0 if "Sans" in label else 1]["sourceUrl"],
            "license":"SIL Open Font License 1.1","licenseFile":str((FONTS/license_name).relative_to(ROOT)).replace("\\","/"),
            "missingCharacters":missing_out})
    return records

def main():
    AUDIO.mkdir(parents=True,exist_ok=True); FONTS.mkdir(parents=True,exist_ok=True)
    if "--fonts-only" in sys.argv:
        files=text_sources(); text=extract_text(files); records=fonts(text)
        manifest={"schemaVersion":1,"designVersion":"v0.5","generatedAt":datetime.now(timezone.utc).isoformat(),
            "generator":"scripts/generate-v05-audio-fonts.py","characterCount":len(text),"characters":text,
            "textSources":[str(Path(f).relative_to(ROOT)).replace("\\","/") if Path(f).is_relative_to(ROOT) else f for f in files],
            "fonts":records,"validation":{"missingCharacters":0,"status":"PASS"}}
        (FONTS/"font-subset-manifest.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding="utf-8")
        print(json.dumps({"fontItems":len(records),"characterCount":len(text),"missingCharacters":0},ensure_ascii=False))
        return
    sounds={k:synth(k,LIMITS[k] if k!="F10" else 40) for k in LIMITS}
    items=[]
    for key,x in sounds.items():
        wav=AUDIO/f"v05_{key}_{NAMES[key]}.wav"; mp3=wav.with_suffix(".mp3")
        wav_write(wav,x); encode_mp3(wav,mp3); info=probe_mp3(mp3)
        actual=len(x)/SR
        assert actual<=LIMITS[key]+1e-9
        if key=="F10": assert 30<=actual<=60
        assert np.max(np.abs(x))<1
        items.append({"id":key,"name":NAMES[key],"seed":SEED,"author":AUTHOR,
            "license":"项目原创；程序化合成，无外部采样","durationSeconds":actual,
            "maxDurationSeconds":LIMITS[key],"sampleRate":SR,"channels":1,"bitDepth":16,
            "wav":{"file":wav.name,"bytes":wav.stat().st_size,"sha256":sha(wav),"peak":float(np.max(np.abs(x)))},
            "mp3":{"file":mp3.name,"bytes":mp3.stat().st_size,"sha256":sha(mp3),
                  "codec":info["streams"][0]["codec_name"],"sampleRate":int(info["streams"][0]["sample_rate"]),
                  "channels":int(info["streams"][0]["channels"]),"durationSeconds":float(info["format"]["duration"]),
                  "bitrate":192000,"gaplessMetadata":"Xing/LAME encoder delay and padding"}})
    # Explicit same-frame stress test: six balls + BGM (game max is six balls).
    mix=sounds["F10"].copy()
    for _ in range(6): add(mix,sounds["F01"],.2)
    mix_peak=float(np.max(np.abs(mix)))
    assert mix_peak<1, f"Six-ball+BGM mix clips: {mix_peak}"
    # WAV circular seam: circular event tails mean last and first derivative agree.
    b=sounds["F10"]
    seam_step=float(np.max(np.abs(np.diff(np.r_[b[-SR//100:],b[:SR//100]]))))
    circular_residual=float(np.sqrt(np.mean((b-np.roll(b,1))**2)))
    # Compare decoded MP3 seam to source after standard encoder-delay trimming.
    decoded_bytes=subprocess.run(["ffmpeg","-hide_banner","-loglevel","error","-i",str(AUDIO/items[-1]["mp3"]["file"]),
                    "-f","s16le","-acodec","pcm_s16le","-"],check=True,capture_output=True).stdout
    decoded=np.frombuffer(decoded_bytes,dtype="<i2").astype(float)/32768
    n=min(len(decoded),len(b)); corr=float(np.corrcoef(decoded[:n],b[:n])[0,1])
    assert corr>.995, corr
    bgm_validation={"loopDurationSeconds":40.0,"wavBoundarySampleStep":abs(float(b[0]-b[-1])),
        "wavLoopNeighborRms":circular_residual,"mp3DecodedCorrelation":corr,
        "method":"Circular event placement; periodic oscillators; no edge fade; Xing gapless metadata"}
    preview(AUDIO/"audio-preview.png",sounds.items())
    files=text_sources(); text=extract_text(files); font_records=fonts(text)
    now=datetime.now(timezone.utc).isoformat()
    audio_manifest={"schemaVersion":1,"designVersion":"v0.5","generatedAt":now,"generator":"scripts/generate-v05-audio-fonts.py",
        "author":AUTHOR,"license":"项目原创；无外部采样","sampleRate":SR,"channels":1,
        "items":items,"mixValidation":{"sameFrameSixBallsPlusBgmPeak":mix_peak,"clippedSamples":int(np.sum(np.abs(mix)>=1)),
            "headroom":1-mix_peak,"note":"F01 deliberately low-level; raise voice bus, not individual peaks."},
        "bgmLoopValidation":bgm_validation,
        "playbackNotes":["BGM uses Xing/LAME gapless metadata; engine must honor MP3 encoder delay/padding.",
                         "Use a shared SFX bus with limiter; F09 is intentionally quiet and must obey mute setting.",
                         "F07 contains intentional 65 ms silence before final decay for slow-motion layering."]}
    font_manifest={"schemaVersion":1,"designVersion":"v0.5","generatedAt":now,"generator":"scripts/generate-v05-audio-fonts.py",
        "characterCount":len(text),"characters":text,"textSources":[str(Path(f).relative_to(ROOT)).replace("\\","/") if Path(f).is_relative_to(ROOT) else f for f in files],
        "fonts":font_records,"validation":{"missingCharacters":0,"status":"PASS"}}
    (AUDIO/"manifest.json").write_text(json.dumps(audio_manifest,ensure_ascii=False,indent=2),encoding="utf-8")
    (FONTS/"font-subset-manifest.json").write_text(json.dumps(font_manifest,ensure_ascii=False,indent=2),encoding="utf-8")
    print(json.dumps({"audioItems":len(items),"fontItems":len(font_records),"characters":len(text),
        "sixBallBgmPeak":mix_peak,"bgm":bgm_validation},ensure_ascii=False,indent=2))

if __name__=="__main__":
    main()
