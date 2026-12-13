#!/usr/bin/env python3
"""
Full Broadcast Sound Design & Dynamic Musical Score Builder for UBILART Builder (44.0s, 48kHz Stereo).
Combines licensed foley/music assets from skills/brag/assets/ with frame-accurate procedural synthesis:
- Dynamic 4-act musical progression (calm curious intro -> comedic pizzicato & sad trombone ->
  energetic creative groove -> high-energy celebration & finale stinger)
- Every required SFX synchronized to exact animation timestamps:
  * Ad price popups (100k, 150k, 200k shock impact, UBILART Production shimmer)
  * Pocket fabric turnout, 10₽ metallic coin ring + floor bounces + rolling spin
  * Kirieshka crouton crispy comedic bounce
  * Sad comedic pause ("wah-wah-waaaah" + cricket chirp)
  * Glowing lightbulb "DING!" shimmer + cartoon sprint footsteps & whoosh
  * Real keyboard typing + browser Enter + zoom whoosh
  * Real UBILART Builder UI clicks, switches, preview chime
  * Export button click + ZIP build swoosh + published live site fanfare!
  * Smartphone banking notification chimes (+6 000₽, +112 000₽ jackpot chime, +11 000₽, +3 000₽, accelerating cascade!)
  * Finale musical chord resolution.
"""

import subprocess
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
DURATION = 44.0
N_SAMPLES = int(SR * DURATION)

ROOT = Path('/home/user/motion')
BRAG_ASSETS = ROOT / 'skills/brag/assets'
AUDIO_OUT = ROOT / 'project/audio'
SFX_OUT = AUDIO_OUT / 'sfx'
MUSIC_OUT = AUDIO_OUT / 'music'
SFX_OUT.mkdir(parents=True, exist_ok=True)
MUSIC_OUT.mkdir(parents=True, exist_ok=True)


def load_audio_ffmpeg(path: Path, sr: int = SR) -> np.ndarray:
    """Decode any audio file (.mp3/.ogg/.wav) to float32 stereo @ 48kHz using ffmpeg."""
    cmd = [
        'ffmpeg', '-v', 'error', '-i', str(path),
        '-f', 'f32le', '-acodec', 'pcm_f32le', '-ac', '2', '-ar', str(sr), 'pipe:1'
    ]
    raw = subprocess.check_output(cmd)
    arr = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()
    return arr


def place_stereo(mix: np.ndarray, clip: np.ndarray, time_sec: float, gain: float = 1.0, pan: float = 0.0):
    """Mix a mono or stereo clip into stereo buffer `mix` at `time_sec` with constant-power pan (-1..+1)."""
    if clip.ndim == 1:
        angle = (pan + 1.0) * (np.pi / 4.0)
        left_g = np.cos(angle) * gain
        right_g = np.sin(angle) * gain
        st = np.column_stack([clip * left_g, clip * right_g])
    else:
        angle = (pan + 1.0) * (np.pi / 4.0)
        st = np.column_stack([clip[:, 0] * np.cos(angle) * 1.35 * gain, clip[:, 1] * np.sin(angle) * 1.35 * gain])

    start = int(round(time_sec * SR))
    if start >= len(mix) or start + len(st) <= 0:
        return
    c0 = max(0, -start)
    m0 = max(0, start)
    length = min(len(st) - c0, len(mix) - m0)
    if length > 0:
        mix[m0:m0 + length] += st[c0:c0 + length]


def env_adsr(n: int, attack=0.006, decay=0.08, sustain=0.35, release=0.12) -> np.ndarray:
    t = np.linspace(0, n / SR, n, endpoint=False)
    dur = n / SR
    out = np.ones(n, dtype=np.float32) * sustain
    a_n = max(1, int(attack * SR))
    d_n = max(1, int(decay * SR))
    r_n = max(1, int(release * SR))
    out[:min(a_n, n)] = np.linspace(0, 1.0, min(a_n, n))
    if a_n < n:
        end_d = min(a_n + d_n, n)
        out[a_n:end_d] = np.linspace(1.0, sustain, end_d - a_n)
    if r_n < n:
        out[-r_n:] *= np.linspace(1.0, 0.0, r_n)
    return out


# ---------- PROCEDURAL CUSTOM CARTOON & PRODUCT SFX ----------

def synth_pop_card(pitch_hz=320.0, dur=0.22) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = pitch_hz * (1.0 + 1.35 * np.exp(-t * 28.0))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sig = (np.sin(phase) + 0.35 * np.sin(2 * phase)) * np.exp(-t * 15.0)
    sig[:int(0.004 * SR)] *= np.linspace(0, 1, int(0.004 * SR))
    return sig.astype(np.float32)


def synth_shock_boom() -> np.ndarray:
    """Comedic dramatic hit for 'от 200 000 ₽' & '+112 000 ₽'."""
    n = int(0.65 * SR)
    t = np.arange(n) / SR
    f = 155.0 * np.exp(-t * 5.5) + 42.0
    ph = 2 * np.pi * np.cumsum(f) / SR
    sub = np.tanh(1.8 * np.sin(ph)) * np.exp(-t * 5.2)
    # High cartoon boing harmonic
    boing_f = 520 + 140 * np.sin(2 * np.pi * 16 * t) * np.exp(-t * 4)
    boing = 0.28 * np.sin(2 * np.pi * np.cumsum(boing_f) / SR) * np.exp(-t * 6.5)
    sig = sub + boing
    sig[:160] *= np.linspace(0, 1, 160)
    return sig.astype(np.float32)


def synth_coin_10rub() -> np.ndarray:
    """Authentic metallic ringing 10-ruble coin: initial bright ping + 2 bounces + rapid rolling wobble!"""
    dur = 1.75
    n = int(dur * SR)
    out = np.zeros(n, dtype=np.float32)

    modes = [2635.0, 4180.0, 5890.0, 7420.0, 9120.0]
    amps = [1.0, 0.72, 0.48, 0.32, 0.2]

    # Bounce hits relative to coin drop (t=0.42s first floor hit, 0.72s 2nd bounce, 0.94..1.55s rolling flutter)
    hits = [
        (0.0, 0.35, 18.0),    # leaving pocket metallic brush
        (0.42, 1.00, 6.5),    # main ring on parquet!
        (0.72, 0.68, 8.0),    # second bounce
        (0.94, 0.45, 11.0),   # third bounce into roll
        (1.09, 0.30, 15.0),
        (1.20, 0.24, 18.0),
        (1.29, 0.20, 20.0),
        (1.36, 0.16, 22.0),
        (1.42, 0.13, 25.0),
        (1.47, 0.10, 28.0),
    ]
    for h_time, h_gain, decay in hits:
        s0 = int(h_time * SR)
        hn = min(int(0.55 * SR), n - s0)
        if hn <= 0:
            continue
        ht = np.arange(hn) / SR
        ping = np.zeros(hn, dtype=np.float32)
        for fm, am in zip(modes, amps):
            detune = 1.0 + 0.004 * np.sin(2 * np.pi * 19 * ht)
            ping += am * np.sin(2 * np.pi * fm * detune * ht) * np.exp(-ht * decay)
        ping[:80] *= np.linspace(0, 1, 80)
        out[s0:s0 + hn] += ping * h_gain * 0.32
    return out


def synth_kirieshka_bounce() -> np.ndarray:
    """Crispy hollow rye crouton bounce ('tuk-krshh ... tuk!')."""
    dur = 0.95
    n = int(dur * SR)
    out = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(42)

    bounces = [(0.38, 1.0, 680.0), (0.70, 0.58, 760.0), (0.86, 0.28, 820.0)]
    for bt, bg, f0 in bounces:
        s0 = int(bt * SR)
        bn = min(int(0.14 * SR), n - s0)
        if bn <= 0:
            continue
        t = np.arange(bn) / SR
        # Woody crispy pop + filtered crunch burst
        pop = np.sin(2 * np.pi * (f0 * np.exp(-t * 26)) * t) * np.exp(-t * 36)
        crunch = rng.standard_normal(bn).astype(np.float32) * np.exp(-t * 48)
        sos = butter(2, [1200 / (SR / 2), 5400 / (SR / 2)], btype='bandpass', output='sos')
        crunch = sosfilt(sos, crunch)
        hit = (0.65 * pop + 0.55 * crunch) * bg
        hit[:60] *= np.linspace(0, 1, 60)
        out[s0:s0 + bn] += hit
    return out


def synth_sad_trombone() -> np.ndarray:
    """Classic comedic 'Wah-Wah-Wah-Waaaaah' muted brass slide for the empty-pockets pause!"""
    notes = [
        (0.00, 0.30, 311.13, 305.0),  # Eb4
        (0.32, 0.30, 293.66, 288.0),  # D4
        (0.64, 0.30, 277.18, 271.0),  # Db4
        (0.96, 0.88, 261.63, 233.08), # C4 sliding sadly down to Bb3 with vibrato!
    ]
    n = int(1.92 * SR)
    out = np.zeros(n, dtype=np.float32)
    for t0, d, f_start, f_end in notes:
        s0 = int(t0 * SR)
        ln = int(d * SR)
        t = np.arange(ln) / SR
        f = np.linspace(f_start, f_end, ln)
        if d > 0.5:
            f *= (1.0 + 0.018 * np.sin(2 * np.pi * 6.2 * t))
        ph = 2 * np.pi * np.cumsum(f) / SR
        # Brass-like rich odd+even harmonics with "wah" filter sweep
        brass = (
            1.0 * np.sin(ph)
            + 0.65 * np.sin(2 * ph)
            + 0.45 * np.sin(3 * ph)
            + 0.28 * np.sin(4 * ph)
            + 0.16 * np.sin(5 * ph)
        )
        env = env_adsr(ln, attack=0.025, decay=0.08, sustain=0.72, release=0.14)
        # "Wah" vowel envelope
        wah = 0.55 + 0.45 * np.sin(np.minimum(1.0, t / 0.18) * np.pi)
        out[s0:s0 + ln] += (brass * env * wah * 0.26).astype(np.float32)
    sos = butter(3, 1950 / (SR / 2), btype='lowpass', output='sos')
    return sosfilt(sos, out).astype(np.float32)


def synth_lightbulb_idea() -> np.ndarray:
    """Bright magical Eureka bell + upward harp sparkle!"""
    n = int(1.15 * SR)
    t = np.arange(n) / SR
    # Bell fundamental A5 + E6 + C#7 + A6
    bell = (
        0.55 * np.sin(2 * np.pi * 880.0 * t) * np.exp(-t * 3.8)
        + 0.40 * np.sin(2 * np.pi * 1318.5 * t) * np.exp(-t * 4.5)
        + 0.30 * np.sin(2 * np.pi * 1760.0 * t) * np.exp(-t * 5.5)
        + 0.22 * np.sin(2 * np.pi * 2637.0 * t) * np.exp(-t * 7.5)
    )
    # Fast upward sparkle arpeggio
    arp_freqs = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0, 2349.32]
    spark = np.zeros(n, dtype=np.float32)
    for i, af in enumerate(arp_freqs):
        st = int(i * 0.032 * SR)
        sn = min(int(0.32 * SR), n - st)
        tt = np.arange(sn) / SR
        spark[st:st + sn] += 0.22 * np.sin(2 * np.pi * af * tt) * np.exp(-tt * 9.5)
    sig = (bell + spark).astype(np.float32)
    sig[:120] *= np.linspace(0, 1, 120)
    return sig


def synth_whoosh(dur=0.36, f_low=180.0, f_high=1600.0) -> np.ndarray:
    n = int(dur * SR)
    rng = np.random.default_rng(99)
    noise = rng.standard_normal(n).astype(np.float32)
    sos = butter(2, [f_low / (SR / 2), f_high / (SR / 2)], btype='bandpass', output='sos')
    shaped = sosfilt(sos, noise)
    t = np.linspace(0, 1, n)
    env = np.sin(t * np.pi) ** 1.8
    return (shaped * env * 0.42).astype(np.float32)


def synth_bank_chime(pitch_mult=1.0, jackpot=False) -> np.ndarray:
    """Crisp modern mobile banking incoming-payment notification chime ('Ding-Bling!')."""
    dur = 0.78 if jackpot else 0.46
    n = int(dur * SR)
    out = np.zeros(n, dtype=np.float32)

    notes = [(0.0, 1046.5 * pitch_mult), (0.075, 1567.98 * pitch_mult)]
    if jackpot:
        notes.append((0.15, 2093.0 * pitch_mult))
        notes.append((0.22, 2637.02 * pitch_mult))

    for nt, nf in notes:
        s0 = int(nt * SR)
        ln = n - s0
        tt = np.arange(ln) / SR
        tone = (
            0.70 * np.sin(2 * np.pi * nf * tt) * np.exp(-tt * 7.5)
            + 0.30 * np.sin(2 * np.pi * (nf * 2.0) * tt) * np.exp(-tt * 13.0)
        )
        tone[:80] *= np.linspace(0, 1, 80)
        out[s0:] += tone * 0.42
    return out.astype(np.float32)


def synth_publish_fanfare() -> np.ndarray:
    """Triumphant warm major chord shimmer when site goes LIVE in Scene 5 + Finale Stinger!"""
    dur = 1.95
    n = int(dur * SR)
    t = np.arange(n) / SR
    # D major9 / A majoruplifting voicing
    freqs = [293.66, 440.0, 554.37, 659.25, 880.0, 1108.73, 1318.51]
    sig = np.zeros(n, dtype=np.float32)
    for i, f in enumerate(freqs):
        st = int(i * 0.022 * SR)
        ln = n - st
        tt = np.arange(ln) / SR
        voice = (
            0.65 * np.sin(2 * np.pi * f * tt)
            + 0.25 * np.sin(2 * np.pi * f * 2.0 * tt)
        ) * np.exp(-tt * (1.8 + i * 0.22))
        voice[:180] *= np.linspace(0, 1, 180)
        sig[st:] += voice * 0.22
    return sig.astype(np.float32)


def synth_comedic_pizzicato_bed(dur=5.0) -> np.ndarray:
    """Light, sneaky, funny pizzicato strings loop for Scene 2 (8.0 - 13.0s)."""
    n = int(dur * SR)
    out = np.zeros((n, 2), dtype=np.float32)
    # Tiptoe pizzicato notes before the sad pause at localT=2.9s
    steps = [
        (0.05, 196.0, -0.2),
        (0.42, 233.08, 0.2),
        (0.78, 261.63, -0.15),
        (1.42, 196.0, 0.2),
        (1.78, 233.08, -0.2),
        (2.15, 293.66, 0.15),
    ]
    for st, f, pan in steps:
        ln = int(0.28 * SR)
        tt = np.arange(ln) / SR
        pluck = (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(4 * np.pi * f * tt)) * np.exp(-tt * 14.0)
        pluck[:60] *= np.linspace(0, 1, 60)
        place_stereo(out, pluck.astype(np.float32), st, gain=0.28, pan=pan)
    return out


def build_master_soundtrack():
    music_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    sfx_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    # 1. DYNAMIC LICENSED + ORIGINAL MUSICAL SCORE ACROSS 4 ACTS
    track_calm = load_audio_ffmpeg(BRAG_ASSETS / 'music/happy-beats-business-moves-vol-9-by-ende-dot-app.mp3')
    track_upbeat = load_audio_ffmpeg(BRAG_ASSETS / 'music/happy-beats-business-moves-vol-1-by-ende-dot-app.mp3')

    # Act 1 (0.0 – 8.0s): Warm low-passed intro groove (curious search -> fades before empty pockets)
    act1_len = int(8.0 * SR)
    act1 = track_calm[:act1_len].copy()
    sos_warm = butter(2, 1650 / (SR / 2), btype='lowpass', output='sos')
    act1[:, 0] = sosfilt(sos_warm, act1[:, 0])
    act1[:, 1] = sosfilt(sos_warm, act1[:, 1])
    env1 = np.ones(act1_len, dtype=np.float32) * 0.26
    env1[:int(0.4 * SR)] *= np.linspace(0, 1, int(0.4 * SR))
    env1[int(6.6 * SR):] *= np.linspace(1.0, 0.06, act1_len - int(6.6 * SR))
    music_bus[:act1_len] += act1 * env1[:, None]

    # Act 2 (8.0 – 13.0s): Funny tiptoe pizzicato strings + Sad Trombone on comedic pause!
    pizz = synth_comedic_pizzicato_bed(5.0)
    s2_start = int(8.0 * SR)
    music_bus[s2_start:s2_start + len(pizz)] += pizz

    sad_tromb = synth_sad_trombone()
    sf.write(SFX_OUT / 'sad_trombone.wav', sad_tromb, SR)
    place_stereo(music_bus, sad_tromb, 11.02, gain=0.85, pan=0.0)

    # Act 3 & Act 4 (13.35 – 44.0s): Energetic Creative Beat -> Boosts during Joy & Finale!
    act3_start = int(13.35 * SR)
    act3_len = N_SAMPLES - act3_start
    # Start upbeat track from an energetic beat drop offset (e.g., 4.0s in)
    offset = int(4.0 * SR)
    if offset + act3_len <= len(track_upbeat):
        up_seg = track_upbeat[offset:offset + act3_len].copy()
    else:
        reps = (act3_len // len(track_upbeat)) + 2
        up_seg = np.tile(track_upbeat, (reps, 1))[:act3_len].copy()

    # Dynamic volume automation:
    # - 13.35..34.0s (Scenes 3, 4, 5): lively supportive bed (0.30)
    # - 34.0..41.0s (Scene 6 Joy & Notifications): swells up to 0.46!
    # - 41.0..44.0s (Scene 7 Finale): strong commercial finish -> clean musical fade at 43.3..44.0s!
    env3 = np.ones(act3_len, dtype=np.float32) * 0.30
    env3[:int(0.45 * SR)] = np.linspace(0.0, 0.30, int(0.45 * SR))
    joy_idx = int((34.0 - 13.35) * SR)
    fin_idx = int((41.0 - 13.35) * SR)
    end_fade_idx = int((43.25 - 13.35) * SR)
    env3[joy_idx:fin_idx] = np.linspace(0.32, 0.47, fin_idx - joy_idx)
    env3[fin_idx:end_fade_idx] = 0.45
    env3[end_fade_idx:] = np.linspace(0.45, 0.0, act3_len - end_fade_idx)

    music_bus[act3_start:] += up_seg * env3[:, None]
    sf.write(MUSIC_OUT / 'score_bed.wav', np.clip(music_bus, -0.98, 0.98), SR)

    # 2. LOAD REAL FOLEY SAMPLES FROM SKILLS/BRAG
    key_samples = [
        load_audio_ffmpeg(BRAG_ASSETS / f'sfx/keyboard/keypress-{i:03d}.wav')
        for i in range(1, 12)
    ]
    ui_click = load_audio_ffmpeg(BRAG_ASSETS / 'sfx/ui/mouseclick1.ogg')
    ui_pop1 = load_audio_ffmpeg(BRAG_ASSETS / 'sfx/interface/drop_001.ogg')
    ui_pop2 = load_audio_ffmpeg(BRAG_ASSETS / 'sfx/interface/drop_002.ogg')
    ui_switch = load_audio_ffmpeg(BRAG_ASSETS / 'sfx/interface/switch_002.ogg')
    foot_wood = [
        load_audio_ffmpeg(BRAG_ASSETS / f'sfx/impact/footstep_wood_00{i}.ogg')
        for i in range(5)
    ]
    cloth_rustle = load_audio_ffmpeg(BRAG_ASSETS / 'sfx/casino/cards-pack-open-1.ogg')
    metal_ting = load_audio_ffmpeg(BRAG_ASSETS / 'sfx/impact/impactMetal_light_002.ogg')

    # Save standalone custom SFX stems for project organization!
    coin_sfx = synth_coin_10rub()
    crouton_sfx = synth_kirieshka_bounce()
    idea_sfx = synth_lightbulb_idea()
    boom_sfx = synth_shock_boom()
    chime_sfx = synth_bank_chime(1.0, jackpot=False)
    jackpot_sfx = synth_bank_chime(1.08, jackpot=True)
    fanfare_sfx = synth_publish_fanfare()
    whoosh_sfx = synth_whoosh(0.38)

    sf.write(SFX_OUT / 'coin_10rub_roll.wav', coin_sfx, SR)
    sf.write(SFX_OUT / 'kirieshka_bounce.wav', crouton_sfx, SR)
    sf.write(SFX_OUT / 'lightbulb_idea.wav', idea_sfx, SR)
    sf.write(SFX_OUT / 'price_shock_boom.wav', boom_sfx, SR)
    sf.write(SFX_OUT / 'phone_payment_chime.wav', chime_sfx, SR)
    sf.write(SFX_OUT / 'publish_success_fanfare.wav', fanfare_sfx, SR)

    # --- SCENE 1 SFX (0.0 – 8.0s) ---
    # Keyboard typing search query (0.12..1.18s)
    for i, kt in enumerate(np.linspace(0.12, 1.15, 11)):
        place_stereo(sfx_bus, key_samples[i % len(key_samples)], float(kt), gain=0.45, pan=-0.25)

    # 3 Giant Price Cards popping up: 1.30s (100k), 2.30s (150k), 3.30s (200k + boom!)
    place_stereo(sfx_bus, synth_pop_card(310), 1.30, gain=0.65, pan=0.35)
    place_stereo(sfx_bus, ui_pop1, 1.31, gain=0.55, pan=0.35)

    place_stereo(sfx_bus, synth_pop_card(390), 2.30, gain=0.70, pan=0.4)
    place_stereo(sfx_bus, ui_pop2, 2.31, gain=0.60, pan=0.4)

    place_stereo(sfx_bus, synth_pop_card(480), 3.30, gain=0.75, pan=0.35)
    place_stereo(sfx_bus, boom_sfx, 3.32, gain=0.72, pan=0.15)

    # 4.75s: UBILART PRODUCTION honest offer shimmer!
    place_stereo(sfx_bus, whoosh_sfx, 4.68, gain=0.55, pan=0.2)
    place_stereo(sfx_bus, synth_bank_chime(0.82, jackpot=False), 4.76, gain=0.58, pan=0.25)

    # 6.55s: Empty wallet realization pop
    place_stereo(sfx_bus, synth_pop_card(240, 0.18), 6.55, gain=0.45, pan=-0.35)

    # Transition wipe at 8.0s
    place_stereo(sfx_bus, whoosh_sfx, 7.86, gain=0.55, pan=0.0)

    # --- SCENE 2 SFX (8.0 – 13.0s): POCKETS, 10₽ COIN & KIRIESHKA CROUTON ---
    # Left pocket turnout fabric rustle (8.55s) + 10₽ coin drop & roll (8.82s)!
    place_stereo(sfx_bus, cloth_rustle, 8.52, gain=0.62, pan=-0.18)
    place_stereo(sfx_bus, coin_sfx, 8.82, gain=0.95, pan=-0.12)
    place_stereo(sfx_bus, metal_ting, 9.24, gain=0.52, pan=-0.15)  # floor impact accent!

    # Right pocket turnout fabric rustle (9.95s) + Kirieshka crispy bounce (10.18s)!
    place_stereo(sfx_bus, cloth_rustle, 9.92, gain=0.62, pan=0.18)
    place_stereo(sfx_bus, crouton_sfx, 10.18, gain=0.95, pan=0.18)

    # Transition wipe at 13.0s
    place_stereo(sfx_bus, whoosh_sfx, 12.86, gain=0.55, pan=0.0)

    # --- SCENE 3 SFX (13.0 – 18.0s): EUREKA LIGHTBULB, SPRINT & URL TYPING ---
    place_stereo(sfx_bus, idea_sfx, 13.06, gain=0.88, pan=-0.12)
    place_stereo(sfx_bus, ui_pop2, 13.34, gain=0.52, pan=0.25)

    # Cartoon sprint footsteps (14.75..15.68s) + dash whoosh
    place_stereo(sfx_bus, synth_whoosh(0.45, 250, 2200), 14.76, gain=0.65, pan=0.0)
    for i, ft in enumerate(np.linspace(14.78, 15.62, 6)):
        place_stereo(sfx_bus, foot_wood[i % len(foot_wood)], float(ft), gain=0.68, pan=-0.1 + i * 0.06)

    # Rapid keyboard typing of https://oskaaavlad-droid.github.io/svoikastomer/ (15.78..17.12s)
    for i, kt in enumerate(np.linspace(15.78, 17.10, 18)):
        place_stereo(sfx_bus, key_samples[i % len(key_samples)], float(kt), gain=0.52, pan=-0.15)

    # Enter press + camera zoom into real UBILART Builder!
    place_stereo(sfx_bus, ui_click, 17.23, gain=0.78, pan=0.35)
    place_stereo(sfx_bus, synth_whoosh(0.52, 200, 2400), 17.46, gain=0.75, pan=0.0)

    # --- SCENE 4 SFX (18.0 – 29.0s): REAL UBILART BUILDER INTERACTIONS ---
    place_stereo(sfx_bus, ui_click, 19.65, gain=0.72, pan=-0.1)
    for i, kt in enumerate(np.linspace(20.15, 20.85, 7)):
        place_stereo(sfx_bus, key_samples[(i + 3) % len(key_samples)], float(kt), gain=0.42, pan=0.2)
    place_stereo(sfx_bus, ui_click, 21.25, gain=0.75, pan=0.35)    # fill #7047EF click
    place_stereo(sfx_bus, ui_pop1, 21.30, gain=0.52, pan=0.35)

    place_stereo(sfx_bus, ui_switch, 22.85, gain=0.68, pan=-0.35)  # Sections mode
    place_stereo(sfx_bus, ui_click, 23.75, gain=0.72, pan=-0.35)   # Elements panel
    place_stereo(sfx_bus, ui_switch, 24.85, gain=0.68, pan=0.35)   # Animation tab
    place_stereo(sfx_bus, ui_click, 25.55, gain=0.72, pan=0.35)    # Select Fade
    place_stereo(sfx_bus, ui_click, 27.02, gain=0.78, pan=0.30)    # Preview modal click
    place_stereo(sfx_bus, synth_bank_chime(0.9, False), 27.12, gain=0.48, pan=0.0)

    # --- SCENE 5 SFX (29.0 – 34.0s): EXPORT BUTTON, ZIP DOWNLOAD & LIVE SITE ---
    place_stereo(sfx_bus, synth_whoosh(0.4, 220, 1800), 29.08, gain=0.52, pan=0.25)
    place_stereo(sfx_bus, ui_click, 29.98, gain=0.88, pan=0.4)     # Click purple "Экспорт" button!
    place_stereo(sfx_bus, ui_pop2, 30.35, gain=0.62, pan=0.0)      # Export modal opens
    place_stereo(sfx_bus, ui_click, 31.08, gain=0.90, pan=0.0)     # Click "Скачать ZIP сайта"!
    place_stereo(sfx_bus, synth_bank_chime(1.12, False), 31.22, gain=0.68, pan=0.0)
    # 32.15s: Live published site opens + confetti burst!
    place_stereo(sfx_bus, fanfare_sfx, 32.15, gain=0.88, pan=0.0)
    place_stereo(sfx_bus, whoosh_sfx, 33.86, gain=0.55, pan=0.0)

    # --- SCENE 6 SFX (34.0 – 41.0s): INCOMING PAYMENT NOTIFICATIONS CASCADE! ---
    notif_events = [
        (34.45, 1.00, False),  # +6 000 ₽
        (35.85, 1.06, True),   # +112 000 ₽ (JACKPOT + shock boom!)
        (36.95, 1.12, False),  # +11 000 ₽
        (37.65, 1.18, False),  # +3 000 ₽
        (38.15, 1.22, False),  # +24 500 ₽
        (38.52, 1.26, False),  # +18 000 ₽
        (38.84, 1.30, True),   # +45 000 ₽
        (39.12, 1.34, False),  # +9 500 ₽
        (39.38, 1.38, False),  # +32 000 ₽
        (39.62, 1.44, True),   # +67 000 ₽
        (39.86, 1.50, False),  # +15 000 ₽
    ]
    for nt, pm, is_jp in notif_events:
        place_stereo(sfx_bus, synth_bank_chime(pm, jackpot=is_jp), nt, gain=0.72 if is_jp else 0.58, pan=0.28)
    place_stereo(sfx_bus, boom_sfx, 35.86, gain=0.58, pan=-0.15)  # comedic jaw-drop hit on +112 000 ₽!

    # Transition wipe into Finale Packshot at 41.0s
    place_stereo(sfx_bus, whoosh_sfx, 40.86, gain=0.60, pan=0.0)

    # --- SCENE 7 SFX (41.0 – 44.0s): COMMERCIAL FINALE ACCENT ---
    place_stereo(sfx_bus, synth_pop_card(360, 0.2), 41.22, gain=0.52, pan=0.0)
    place_stereo(sfx_bus, ui_pop2, 41.68, gain=0.55, pan=0.0)
    place_stereo(sfx_bus, fanfare_sfx, 41.72, gain=0.92, pan=0.0)

    # 3. MASTERING: gentle sidechain-like headroom + soft limiter to -1.0 dBFS
    master = music_bus + sfx_bus
    peak = np.max(np.abs(master))
    if peak > 0.89:
        master = np.tanh(master / peak * 1.15) / np.tanh(1.15) * 0.89

    out_wav = AUDIO_OUT / 'master_mix.wav'
    sf.write(out_wav, master, SR, subtype='PCM_16')
    print(f'Master audio rendered: {out_wav} ({DURATION}s, peak={np.max(np.abs(master)):.3f})')


if __name__ == '__main__':
    build_master_soundtrack()
