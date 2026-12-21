#!/usr/bin/env python3
"""Звук для стінгера UC RL: тональний саунд-дизайн (NumPy + SciPy + Pedalboard від Spotify).

Шари прив'язані до кадрів у src/Stinger.jsx (60 fps, 100 кадрів = 1.667 с):
  0.00–0.55 с  рев бусту: м'яч пролітає повз (ефект Доплера, найближче на кадрі 13), зліва направо
  0.38–0.63 с  «вдих»: зворотний реверб удару + тональний райзер (емблема летить із камери)
  0.633 с      удар (кадр 38): саб-гул, панч, дзвін м'яча, акорд ре-мінор із ревербом
  0.80–0.88 с  розсічення (кадри 48–53): металевий «шінг» + швидкий тональний «зіп», зліва направо
  0.90–1.67 с  виліт шарів (кадри 54 і 59): низьке «вжух» з падінням висоти, широке стерео

Запуск (з папки motion):
  python3 -m venv .venv && .venv/bin/pip install -r requirements-audio.txt
  .venv/bin/python scripts/gen-stinger-audio.py   →  public/stinger.wav
"""
import numpy as np
from pedalboard import Distortion, Pedalboard, Reverb

from sound import (
    LPF12, LPF24, Mix, SR, ar, bandpass, fades, fr, ladder, lowpass, peak_to, phase, run, secs, sine, stereo, supersaw, tt,
)

mix = Mix(fr(100))
add = mix.add

T_PASS = fr(13)  # м'яч найближче до камери
T_SLAM = fr(23)  # емблема вилітає з камери
T_HIT = fr(38)  # удар
T_SLASH = fr(48)  # лінія розсікає кадр
T_SLASH1 = fr(53)
T_OPEN = fr(54)  # розходиться чорний шар
T_OPEN2 = fr(59)  # розходиться жовтий шар

rng = np.random.default_rng(1991)
# ---------- 1. Рев бусту: м'яч пролітає повз ----------
def boost_pass():
    n = secs(0.6)
    t = tt(n)
    v, d, c = 72.0, 3.2, 343.0  # швидкість, відстань до камери, швидкість звуку
    x = v * (t - T_PASS)
    r = np.hypot(x, d)
    dop = c / (c + v * x / r)  # Доплер: вище при наближенні, нижче при віддаленні
    prox = d / r
    f0 = 146.83  # ре малої октави — «двигун»
    eng = supersaw(f0 * dop, (-14, -6, 5, 12), 1) + 0.55 * supersaw(2 * f0 * dop, (-7, 8), 2)
    eng += 0.7 * sine(0.5 * f0 * dop)
    flame = ladder(rng.standard_normal(n), 300 + 1400 * prox, LPF12) * 0.3  # темний рев полум'я, без шипіння
    y = Pedalboard([Distortion(drive_db=13)])(((eng + flame) * 0.5).astype(np.float32)[None, :], SR)[0]
    y = ladder(y, 420 + 5600 * prox ** 1.4, LPF24, res=0.25)  # повітря глушить верх, коли м'яч далеко
    y *= prox ** 1.15
    y = fades(y, 0.05, 0.08)
    return stereo(y, np.clip(x / r, -1, 1) * 0.85)


# ---------- 3. Удар (будується раніше, бо з нього робиться «вдих») ----------
CHORD = (146.83, 220.0, 293.66, 349.23)  # ре-мінор: D3 A3 D4 F4 (низ тримає саб-гул)


def braam(n, seed):
    t = tt(n)
    osc = sum(supersaw(np.full(n, f), (-9, 0, 8), seed + k) for k, f in enumerate(CHORD)) / len(CHORD)
    osc += 0.35 * sine(np.full(n, CHORD[0] / 2))
    cut = 300 + 3800 * np.minimum(1, t / 0.012) * np.exp(-t / 0.22) + 500 * np.exp(-t / 0.9)
    y = ladder(osc, cut, LPF24, res=0.25, drive=1.6)
    y = np.tanh(2.2 * y / (np.max(np.abs(y)) or 1))  # насичення: обертони в середині, акорд чути на малих динаміках
    return y * ar(n, 0.006, 0.42)


def impact():
    n = secs(1.15)
    t = tt(n)
    sub = sine(31 + 44 * np.exp(-t / 0.08)) * ar(n, 0.003, 0.5)
    sub = np.tanh(1.7 * sub) / np.tanh(1.7)  # гармоніки, щоб удар чути і на колонках ноутбука
    punch = sine(52 + 190 * np.exp(-t / 0.02)) * ar(n, 0.001, 0.09)
    punch = np.tanh(2.4 * punch)
    click = bandpass(rng.standard_normal(n), 1200, 5000) * ar(n, 0.0005, 0.004)
    # «дзвін» м'яча: модальний синтез — негармонічні обертони з різним згасанням
    modes = ((330, 1.0, 0.32), (521, 0.6, 0.24), (763, 0.42, 0.17), (1046, 0.28, 0.12), (1459, 0.18, 0.08))
    bonk_l = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in modes)
    bonk_r = sum(a * np.sin(2 * np.pi * f * 1.003 * t + 0.3) * np.exp(-t / d) for f, a, d in modes)
    att = np.minimum(1, t / 0.0015)
    chord = np.vstack([braam(n, 10), braam(n, 20)])  # різні розстроювання ліворуч і праворуч — ширина
    body = (
        peak_to(stereo(punch), -5)
        + peak_to(stereo(click), -18)
        + peak_to(np.vstack([bonk_l, bonk_r]) * att, -8)
        + peak_to(chord, -2)
    )
    body = run(Pedalboard([Reverb(room_size=0.82, damping=0.45, wet_level=0.3, dry_level=0.85, width=1.0)]), body)[:, :n]
    return body, sub, peak_to(chord, -2)


# ---------- 2. «Вдих» перед ударом ----------
def inhale(chord):
    # зворотний реверб: хвіст удару, розвернутий у часі, закінчується точно на ударі
    head = chord[:, :secs(0.35)]
    wet = run(Pedalboard([Reverb(room_size=0.95, damping=0.35, wet_level=1.0, dry_level=0.0, width=1.0)]), head, tail=1.2)
    rev = wet[:, ::-1]
    L = secs(T_HIT - T_SLAM + 0.04)
    rev = rev[:, -L:] * (np.linspace(0, 1, L) ** 2.2)
    # тональний райзер: тиха пилка, що піднімається і відкривається фільтром
    n = L
    t = tt(n)
    p = t / t[-1]
    f = 110 * 2 ** (2.0 * p ** 1.6)
    ris = supersaw(f, (-10, 0, 10), 30)
    ris = ladder(ris, 400 + 3600 * p ** 2, LPF24, res=0.3) * p ** 2.5
    return rev, stereo(ris)


# ---------- 4. Розсічення ----------
def slash():
    n = secs(0.45)
    t = tt(n)
    fc = 1046 * (1 + 0.05 * (1 - np.exp(-t / 0.04)))
    idx = 4.5 * np.exp(-t / 0.05) + 0.35
    shing = np.sin(2 * np.pi * phase(fc) + idx * np.sin(2 * np.pi * phase(fc * 1.414)))
    shing += 0.45 * np.sin(2 * np.pi * phase(fc * 1.5) + 0.6 * idx * np.sin(2 * np.pi * phase(fc * 2.13)))
    shing *= ar(n, 0.0015, 0.085)
    shing = lowpass(shing, 5000)
    dur = T_SLASH1 - T_SLASH
    zf = 380 * (2600 / 380) ** np.clip(t / dur, 0, 1)
    zip_ = sine(zf) * np.sin(np.pi * np.clip(t / (dur + 0.02), 0, 1)) ** 2
    pan = np.clip(-0.75 + 1.5 * t / dur, -0.75, 0.75)
    y = peak_to(stereo(shing, pan), -5) + peak_to(stereo(zip_, pan), -6)
    return run(Pedalboard([Reverb(room_size=0.35, damping=0.7, wet_level=0.12, dry_level=0.95, width=1.0)]), y)[:, :n]


# ---------- 5. Виліт шарів ----------
def whoosh(seed, f0, length):
    n = secs(length)
    t = tt(n)
    f = f0 * 2 ** (-1.0 * (1 - np.exp(-t / 0.22)))  # падіння на октаву
    chans = []
    for side, det in ((0, (-16, -4, 9)), (1, (-9, 5, 15))):
        o = supersaw(f, det, seed + side) + 0.3 * sine(f / 2)
        air = ladder(rng.standard_normal(n), 2200 * np.exp(-t / 0.18) + 300, LPF12) * 0.3
        cut = 480 + 3600 * np.exp(-t / 0.18) * np.minimum(1, t / 0.035)
        chans.append(ladder(o + air, cut, LPF24, res=0.18))
    return np.vstack(chans) * ar(n, 0.045, 0.28)


def opening():
    a = whoosh(40, 98, 0.75)
    b = whoosh(50, 131, 0.6)
    out = np.zeros((2, secs(0.75)))
    out += peak_to(a, -2)
    i = secs(T_OPEN2 - T_OPEN)
    out[:, i:i + b.shape[1]] += peak_to(b, -7)[:, :out.shape[1] - i]
    return run(Pedalboard([Reverb(room_size=0.7, damping=0.5, wet_level=0.18, dry_level=0.9, width=1.0)]), out)[:, :out.shape[1]]


# ---------- Зведення ----------
hit_body, hit_sub, hit_chord = impact()
rev, ris = inhale(hit_chord)

add(boost_pass(), 0.0, -4)
add(rev, T_HIT - rev.shape[1] / SR, -7)
add(ris, T_HIT - ris.shape[1] / SR, -13)
add(hit_body, T_HIT, -2)
add(stereo(hit_sub), T_HIT, -7)
add(slash(), T_SLASH, -8)
add(opening(), T_OPEN, -5)

mix.save('stinger.wav')
