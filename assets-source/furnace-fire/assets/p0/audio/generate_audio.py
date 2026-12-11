#!/usr/bin/env python3
"""Deterministic procedural audio for Furnace Fire P0.

All sounds are synthesized from oscillators and seeded noise. No external
samples, recordings, speech, or third-party IP are used. Output is mono
22050 Hz 16-bit PCM WAV.
"""
from __future__ import annotations

import hashlib
import json
import math
import wave
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

SR = 22050
BITS = 16
CHANNELS = 1
ROOT = Path(__file__).resolve().parent
SEED = 20261201


def time_axis(duration: float) -> np.ndarray:
    return np.arange(int(round(duration * SR)), dtype=np.float64) / SR


def rng_for(name: str) -> np.random.Generator:
    digest = hashlib.sha256(f"{SEED}:{name}".encode("utf-8")).digest()
    return np.random.default_rng(int.from_bytes(digest[:8], "little"))


def fade_edges(x: np.ndarray, fade_in: float = 0.004, fade_out: float = 0.025) -> np.ndarray:
    y = x.copy()
    ni = min(len(y), max(1, int(fade_in * SR)))
    no = min(len(y), max(1, int(fade_out * SR)))
    if ni:
        y[:ni] *= np.linspace(0.0, 1.0, ni, endpoint=False)
    if no:
        y[-no:] *= np.linspace(1.0, 0.0, no, endpoint=True)
    return y


def fft_filter(x: np.ndarray, low: float | None = None, high: float | None = None) -> np.ndarray:
    """Zero-phase spectral filter with smooth shoulders."""
    n = len(x)
    if n == 0:
        return x
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    gain = np.ones_like(freqs)
    if low is not None and low > 0:
        gain *= 1.0 / (1.0 + (low / np.maximum(freqs, 1e-9)) ** 6)
    if high is not None and high < SR / 2:
        gain *= 1.0 / (1.0 + (freqs / high) ** 6)
    return np.fft.irfft(spec * gain, n=n)


def noise_burst(rng: np.random.Generator, n: int, low: float | None, high: float | None) -> np.ndarray:
    return fft_filter(rng.standard_normal(n), low=low, high=high)


def add_at(buf: np.ndarray, event: np.ndarray, start: float, gain: float = 1.0) -> None:
    i = int(round(start * SR))
    if i >= len(buf):
        return
    take = min(len(event), len(buf) - i)
    if take > 0:
        buf[i:i + take] += event[:take] * gain


def add_circular(buf: np.ndarray, event: np.ndarray, start: float, gain: float = 1.0) -> None:
    i = int(round(start * SR)) % len(buf)
    remaining = event
    pos = i
    while len(remaining):
        take = min(len(remaining), len(buf) - pos)
        buf[pos:pos + take] += remaining[:take] * gain
        remaining = remaining[take:]
        pos = 0


def metallic_modes(t: np.ndarray, base: float, ratios: list[float], decays: list[float], rng: np.random.Generator) -> np.ndarray:
    out = np.zeros_like(t)
    for ratio, decay in zip(ratios, decays):
        phase = rng.uniform(0.0, 2.0 * math.pi)
        detune = 1.0 + rng.uniform(-0.0015, 0.0015)
        out += np.sin(2.0 * math.pi * base * ratio * detune * t + phase) * np.exp(-t / decay)
    return out


def pluck(t: np.ndarray, freq: float, duration: float, rng: np.random.Generator, warmth: float = 1.0) -> np.ndarray:
    attack = 1.0 - np.exp(-t / 0.006)
    body = np.sin(2 * math.pi * freq * t) * np.exp(-t / (duration * 0.42))
    body += 0.34 * warmth * np.sin(2 * math.pi * freq * 2.002 * t + 0.2) * np.exp(-t / (duration * 0.22))
    body += 0.16 * warmth * np.sin(2 * math.pi * freq * 3.006 * t + 0.7) * np.exp(-t / (duration * 0.14))
    body += 0.07 * np.sin(2 * math.pi * freq * 4.01 * t + 1.1) * np.exp(-t / (duration * 0.09))
    return body * attack


def normalize(x: np.ndarray, peak: float) -> np.ndarray:
    m = float(np.max(np.abs(x)))
    if m <= 1e-12:
        return x
    return x * (peak / m)


def write_wav(path: Path, x: np.ndarray) -> None:
    x = np.clip(x, -1.0, 1.0)
    pcm = np.round(x * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(CHANNELS)
        wf.setsampwidth(BITS // 8)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def hammer() -> np.ndarray:
    name = "sfx_hammer"
    rng = rng_for(name)
    t = time_axis(0.48)
    transient = noise_burst(rng, len(t), 180.0, 4200.0) * np.exp(-t / 0.014)
    body = metallic_modes(t, 118.0, [1.0, 2.71, 4.92, 7.31], [0.070, 0.047, 0.031, 0.020], rng)
    ring = metallic_modes(t, 690.0, [1.0, 1.63, 2.41], [0.105, 0.072, 0.045], rng)
    wood = np.sin(2 * math.pi * 96.0 * t) * np.exp(-t / 0.026)
    out = 0.70 * transient + 0.60 * body + 0.24 * ring + 0.22 * wood
    return fade_edges(normalize(out, 0.82), 0.0015, 0.045)


def brick_break() -> np.ndarray:
    name = "sfx_brick_break"
    rng = rng_for(name)
    t = time_axis(0.72)
    crack = noise_burst(rng, len(t), 420.0, 6200.0) * np.exp(-t / 0.024)
    grit = np.zeros_like(t)
    for _ in range(18):
        start = rng.uniform(0.018, 0.43)
        dur = rng.uniform(0.018, 0.085)
        n = int(dur * SR)
        tt = np.arange(n) / SR
        chip = noise_burst(rng, n, rng.uniform(650, 1500), rng.uniform(3600, 6500))
        chip *= np.exp(-tt / rng.uniform(0.008, 0.025))
        add_at(grit, chip, start, rng.uniform(0.18, 0.48))
    thud = np.sin(2 * math.pi * 128.0 * t) * np.exp(-t / 0.060)
    thud += 0.45 * np.sin(2 * math.pi * 226.0 * t) * np.exp(-t / 0.035)
    out = 0.74 * crack + grit + 0.34 * thud
    return fade_edges(normalize(out, 0.78), 0.001, 0.055)


def catch_bead() -> np.ndarray:
    name = "sfx_catch"
    rng = rng_for(name)
    t = time_axis(0.24)
    tap = noise_burst(rng, len(t), 160.0, 3100.0) * np.exp(-t / 0.010)
    iron = metallic_modes(t, 176.0, [1.0, 2.83, 4.61], [0.036, 0.027, 0.018], rng)
    hot = metallic_modes(t, 930.0, [1.0, 1.48], [0.048, 0.030], rng)
    out = 0.52 * tap + 0.62 * iron + 0.14 * hot
    return fade_edges(normalize(out, 0.56), 0.001, 0.035)


def quench() -> np.ndarray:
    name = "sfx_quench"
    rng = rng_for(name)
    t = time_axis(1.05)
    attack = 1.0 - np.exp(-t / 0.012)
    hiss = noise_burst(rng, len(t), 1100.0, 8200.0)
    hiss *= attack * (0.72 * np.exp(-t / 0.42) + 0.28 * np.exp(-t / 0.95))
    steam = fft_filter(rng.standard_normal(len(t)), low=180.0, high=3300.0)
    steam *= attack * np.exp(-t / 0.58)
    plunge = np.sin(2 * math.pi * (88.0 * t - 18.0 * t * t)) * np.exp(-t / 0.055)
    bubbles = np.zeros_like(t)
    for start, f0, dur in [(0.045, 150, 0.12), (0.12, 220, 0.10), (0.22, 118, 0.14), (0.38, 190, 0.09), (0.57, 135, 0.11)]:
        n = int(dur * SR)
        tt = np.arange(n) / SR
        phase = 2 * math.pi * (f0 * tt + 420.0 * tt * tt)
        bubble = np.sin(phase) * np.sin(np.pi * tt / dur) ** 2 * np.exp(-tt / (dur * 0.65))
        add_at(bubbles, bubble, start, 0.18)
    out = 0.68 * hiss + 0.30 * steam + 0.34 * plunge + bubbles
    return fade_edges(normalize(out, 0.70), 0.003, 0.075)


def coin() -> np.ndarray:
    name = "sfx_coin"
    rng = rng_for(name)
    t = time_axis(0.62)
    tick = noise_burst(rng, len(t), 700.0, 5100.0) * np.exp(-t / 0.008)
    first = metallic_modes(t, 760.0, [1.0, 1.69, 2.27, 3.11, 4.18], [0.24, 0.19, 0.14, 0.10, 0.07], rng)
    tt = np.maximum(0.0, t - 0.095)
    second = metallic_modes(tt, 845.0, [1.0, 1.71, 2.39, 3.23], [0.20, 0.15, 0.11, 0.08], rng)
    second *= (t >= 0.095)
    out = 0.26 * tick + 0.64 * first + 0.38 * second
    return fade_edges(normalize(out, 0.58), 0.001, 0.055)


def ware_in() -> np.ndarray:
    name = "sfx_ware_in"
    rng = rng_for(name)
    t = time_axis(0.55)
    tray = np.sin(2 * math.pi * 104.0 * t) * np.exp(-t / 0.052)
    tray += 0.46 * np.sin(2 * math.pi * 188.0 * t) * np.exp(-t / 0.031)
    rustle = noise_burst(rng, len(t), 500.0, 4300.0) * np.exp(-t / 0.085)
    tt = np.maximum(0.0, t - 0.055)
    clink = metallic_modes(tt, 470.0, [1.0, 1.62, 2.53, 3.82], [0.16, 0.12, 0.08, 0.05], rng)
    clink *= (t >= 0.055)
    out = 0.55 * tray + 0.22 * rustle + 0.40 * clink
    return fade_edges(normalize(out, 0.62), 0.002, 0.050)


def fail() -> np.ndarray:
    name = "sfx_fail"
    rng = rng_for(name)
    t = time_axis(0.95)
    fall_phase = 2 * math.pi * (132.0 * t - 24.0 * t * t)
    low = np.sin(fall_phase) * (1.0 - np.exp(-t / 0.012)) * np.exp(-t / 0.38)
    low += 0.38 * np.sin(2 * math.pi * 66.0 * t) * np.exp(-t / 0.52)
    air = fft_filter(rng.standard_normal(len(t)), low=35.0, high=780.0)
    air *= (1.0 - np.exp(-t / 0.025)) * np.exp(-t / 0.31)
    knocks = np.zeros_like(t)
    for start, gain in [(0.015, 0.32), (0.18, 0.21), (0.36, 0.13)]:
        n = int(0.16 * SR)
        tt = np.arange(n) / SR
        k = np.sin(2 * math.pi * 92.0 * tt) * np.exp(-tt / 0.032)
        k += 0.25 * noise_burst(rng, n, 120.0, 1200.0) * np.exp(-tt / 0.012)
        add_at(knocks, k, start, gain)
    out = 0.52 * low + 0.30 * air + knocks
    return fade_edges(normalize(out, 0.60), 0.004, 0.085)


def ui_click() -> np.ndarray:
    name = "sfx_ui_click"
    rng = rng_for(name)
    t = time_axis(0.16)
    tick = noise_burst(rng, len(t), 250.0, 2900.0) * np.exp(-t / 0.006)
    wood = np.sin(2 * math.pi * 410.0 * t) * np.exp(-t / 0.018)
    brass = metallic_modes(t, 610.0, [1.0, 1.91], [0.022, 0.014], rng)
    out = 0.35 * tick + 0.46 * wood + 0.24 * brass
    return fade_edges(normalize(out, 0.44), 0.0008, 0.025)


def bell() -> np.ndarray:
    name = "sfx_bell"
    rng = rng_for(name)
    t = time_axis(1.20)
    strike = noise_burst(rng, len(t), 380.0, 3600.0) * np.exp(-t / 0.012)
    bronze = metallic_modes(t, 392.0, [1.0, 2.01, 2.74, 4.07, 5.43], [0.92, 0.70, 0.51, 0.34, 0.23], rng)
    hum = np.sin(2 * math.pi * 196.0 * t) * np.exp(-t / 0.62)
    out = 0.25 * strike + 0.72 * bronze + 0.18 * hum
    return fade_edges(normalize(out, 0.64), 0.0015, 0.085)


def periodic_noise(n: int, low: float, high: float, partials: int, rng: np.random.Generator) -> np.ndarray:
    """Band-limited cyclic noise made from integer-cycle sinusoids."""
    t = np.arange(n, dtype=np.float64) / SR
    out = np.zeros(n, dtype=np.float64)
    lo = max(1, int(low * n / SR))
    hi = min(n // 2 - 1, int(high * n / SR))
    if hi < lo:
        hi = lo
    picks = np.linspace(lo, hi, partials).astype(int)
    for k in picks:
        amp = 1.0 / (k ** 0.72)
        out += amp * np.sin(2 * math.pi * k * t / n + rng.uniform(0.0, 2 * math.pi))
    return out / max(1e-9, np.max(np.abs(out)))


def bgm_loop() -> np.ndarray:
    name = "bgm_furnace_loop"
    rng = rng_for(name)
    duration = 12.0
    n = int(duration * SR)
    t = np.arange(n, dtype=np.float64) / SR

    # Cyclic furnace bed: low rumble, warm air, and a soft 55 Hz hum.
    rumble = periodic_noise(n, 18.0, 145.0, 72, rng)
    air = periodic_noise(n, 120.0, 1250.0, 96, rng)
    hum_freq = round(55.0 * duration) / duration
    hum = np.sin(2 * math.pi * hum_freq * t + 0.4)
    breath = 0.78 + 0.22 * np.sin(2 * math.pi * t / 4.0 + 0.8)
    bed = 0.16 * rumble + 0.035 * air + 0.025 * hum * breath

    # Sparse pentatonic plucks. Tails wrap across the loop boundary.
    melody = [
        (0.00, 293.66, 1.9, 0.18), (0.75, None, 0.0, 0.0),
        (1.50, 349.23, 1.7, 0.15), (2.25, 392.00, 1.6, 0.14),
        (3.00, 440.00, 2.0, 0.17), (3.75, None, 0.0, 0.0),
        (4.50, 392.00, 1.7, 0.14), (5.25, 349.23, 1.6, 0.13),
        (6.00, 293.66, 2.0, 0.17), (6.75, None, 0.0, 0.0),
        (7.50, 523.25, 1.9, 0.15), (8.25, 440.00, 1.7, 0.14),
        (9.00, 392.00, 1.9, 0.15), (9.75, 349.23, 1.7, 0.13),
        (10.50, None, 0.0, 0.0), (11.25, 293.66, 1.8, 0.12),
    ]
    for start, freq, note_dur, gain in melody:
        if freq is None:
            continue
        note_n = int(note_dur * SR)
        tt = np.arange(note_n) / SR
        event = pluck(tt, freq, note_dur, rng, warmth=0.85)
        event = fade_edges(event, 0.003, 0.08)
        add_circular(bed, event, start, gain)

    # Soft bass on bar starts, quantized to integer cycles for seamless phase.
    for start, freq, gain in [(0.0, 73.42, 0.10), (3.0, 110.0, 0.075), (6.0, 82.41, 0.095), (9.0, 98.0, 0.075)]:
        note_dur = 2.6
        note_n = int(note_dur * SR)
        tt = np.arange(note_n) / SR
        qfreq = round(freq * duration) / duration
        event = np.sin(2 * math.pi * qfreq * tt) * (1.0 - np.exp(-tt / 0.035)) * np.exp(-tt / 0.95)
        event += 0.18 * np.sin(2 * math.pi * qfreq * 2 * tt) * np.exp(-tt / 0.42)
        add_circular(bed, fade_edges(event, 0.005, 0.10), start, gain)

    # Muted wood/frame-drum pulse at 80 BPM, with wrapped transients.
    for beat in range(16):
        start = beat * 0.75
        accent = 1.0 if beat % 4 == 0 else (0.68 if beat % 2 == 0 else 0.45)
        dur = 0.16
        nn = int(dur * SR)
        tt = np.arange(nn) / SR
        pulse = np.sin(2 * math.pi * (92.0 * tt - 36.0 * tt * tt)) * np.exp(-tt / 0.035)
        pulse += 0.20 * noise_burst(rng, nn, 180.0, 1700.0) * np.exp(-tt / 0.010)
        add_circular(bed, fade_edges(pulse, 0.001, 0.025), start, 0.095 * accent)

    # A few tiny ember crackles, also circular so none are cut at the seam.
    for start, gain in [(0.33, 0.045), (2.08, 0.032), (4.84, 0.040), (7.41, 0.030), (10.12, 0.038), (11.62, 0.026)]:
        dur = 0.065
        nn = int(dur * SR)
        tt = np.arange(nn) / SR
        crackle = noise_burst(rng, nn, 1400.0, 7200.0) * np.exp(-tt / 0.009)
        add_circular(bed, fade_edges(crackle, 0.0005, 0.012), start, gain)

    # Repair the loop seam over 60 ms while preserving the head sample and
    # its local slope. This removes quantization/phase discontinuities without
    # shortening the 12-second loop or fading the music at the boundary.
    seam_fade = int(0.060 * SR)
    seam_w = np.linspace(0.0, 1.0, seam_fade)
    seam_w = seam_w * seam_w * (3.0 - 2.0 * seam_w)
    head_slope = bed[1] - bed[0]
    seam_target = bed[0] + head_slope * np.arange(-seam_fade + 1, 1) / SR
    bed[-seam_fade:] = bed[-seam_fade:] * (1.0 - seam_w) + seam_target * seam_w

    bed = np.tanh(bed * 1.15)
    bed = normalize(bed, 0.50)
    return bed.astype(np.float64)


ASSETS = [
    ("sfx_hammer", "锤击铁器", hammer, "sfx"),
    ("sfx_brick_break", "青砖碎裂", brick_break, "sfx"),
    ("sfx_catch", "老钳接珠", catch_bead, "sfx"),
    ("sfx_quench", "淬火白汽", quench, "sfx"),
    ("sfx_coin", "炉钱相碰", coin, "sfx"),
    ("sfx_ware_in", "器物入库", ware_in, "sfx"),
    ("sfx_fail", "炉火低压", fail, "sfx"),
    ("sfx_ui_click", "界面轻触", ui_click, "sfx"),
    ("sfx_bell", "小铜钟鸣", bell, "sfx"),
    ("bgm_furnace_loop", "炉铺循环乐", bgm_loop, "bgm"),
]


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def wav_metrics(path: Path) -> dict:
    with wave.open(str(path), "rb") as wf:
        frames = wf.getnframes()
        sr = wf.getframerate()
        channels = wf.getnchannels()
        sw = wf.getsampwidth()
        raw = wf.readframes(frames)
    pcm = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768.0
    seam = float(abs(pcm[0] - pcm[-1])) if len(pcm) else 0.0
    typical = float(np.median(np.abs(np.diff(pcm)))) if len(pcm) > 1 else 0.0
    return {
        "frames": frames,
        "durationSeconds": frames / sr,
        "sampleRate": sr,
        "channels": channels,
        "bitsPerSample": sw * 8,
        "peak": float(np.max(np.abs(pcm))),
        "rms": float(np.sqrt(np.mean(pcm * pcm))),
        "loopSeamAbsStep": seam,
        "medianAbsSampleStep": typical,
    }


def main() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    records = []
    metric_map = {}
    for asset_id, name, fn, kind in ASSETS:
        path = ROOT / f"{asset_id}.wav"
        audio = fn()
        write_wav(path, audio)
        metrics = wav_metrics(path)
        metric_map[asset_id] = metrics
        record = {
            "id": asset_id,
            "name": name,
            "svg": None,
            "png": None,
            "width": None,
            "height": None,
            "format": "wav",
            "path": path.name,
            "source": "Project-original deterministic procedural synthesis in generate_audio.py; no external samples",
            "license": "project-original",
            "status": "ready",
            "sha256": sha256(path),
            "durationSeconds": round(metrics["durationSeconds"], 6),
            "sampleRate": metrics["sampleRate"],
            "channels": metrics["channels"],
            "bitsPerSample": metrics["bitsPerSample"],
            "kind": kind,
            "peak": round(metrics["peak"], 6),
            "rms": round(metrics["rms"], 6),
            "bytes": path.stat().st_size,
        }
        if kind == "bgm":
            record["loopable"] = True
            record["loopSeamAbsStep"] = round(metrics["loopSeamAbsStep"], 8)
            record["medianAbsSampleStep"] = round(metrics["medianAbsSampleStep"], 8)
        records.append(record)

    sfx = [r for r in records if r["kind"] == "sfx"]
    bgm = [r for r in records if r["kind"] == "bgm"]
    checks = {
        "assetCount": len(records),
        "sfxCount": len(sfx),
        "bgmCount": len(bgm),
        "allWavHeaderValid": all(r["sampleRate"] == SR and r["channels"] == CHANNELS and r["bitsPerSample"] == BITS for r in records),
        "allSfxDurationInRange": all(0.15 <= r["durationSeconds"] <= 1.2 for r in sfx),
        "bgmDurationInRange": all(8.0 <= r["durationSeconds"] <= 16.0 for r in bgm),
        "allPeaksBelowFullScale": all(0.0 < r["peak"] < 1.0 for r in records),
        "allNonSilent": all(r["rms"] > 0.0005 for r in records),
        "allSha256Present": all(len(r["sha256"]) == 64 for r in records),
        "bgmSeamStepBelowMedianTimesTen": all(r["loopSeamAbsStep"] <= max(0.0001, r["medianAbsSampleStep"] * 10.0) for r in bgm),
    }
    manifest = {
        "taskId": "task-4",
        "schemaVersion": 1,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "generator": "generate_audio.py",
        "generatorSha256": sha256(Path(__file__).resolve()),
        "designReferences": [
            "docs/design/2026-12-01-p0-asset-batch-delivery.md",
            "docs/design/game-design/versions/v0.4/art-audio.md",
        ],
        "sampleRate": SR,
        "channels": CHANNELS,
        "bitsPerSample": BITS,
        "sourcePolicy": "All audio is synthesized locally from mathematical oscillators and seeded noise. No external audio, samples, recordings, voices, or third-party IP.",
        "license": "project-original",
        "checks": checks,
        "assets": records,
    }
    manifest_path = ROOT / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"manifest": manifest_path.name, "checks": checks, "assets": [{"id": r["id"], "durationSeconds": r["durationSeconds"], "sha256": r["sha256"]} for r in records]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
