#!/usr/bin/env python3
"""Звук для нових стінгерів (src/stingers/): тональний, у ре-мінорі, без шипіння.

Часи подій — у кадрах (60 fps), ті самі, що в об'єктах T відповідних компонентів.
Запуск (з папки motion):
  .venv/bin/python scripts/gen-stingers-audio.py [hex kickoff stripes replay slpk]
  →  public/stinger-<назва>.wav
"""
import sys

import numpy as np
from pedalboard import Pedalboard, Reverb

from sound import (
    LPF12, LPF24, Mix, SR, ar, fades, fr, ladder, lowpass, peak_to, phase, run, secs, sine, stereo, supersaw, tt,
)


def note(semi):
    """Частота ноти: півтони від ре малої октави (D3)."""
    return 146.83 * 2 ** (semi / 12)


# натуральний ре-мінор без «брудних» ступенів: D F G A C
PENTA = [0, 3, 5, 7, 10]


def penta(i):
    return note(PENTA[i % 5] + 12 * (i // 5))


def room(x, size=0.6, wet=0.2, tail=0.5, damping=0.5):
    x = np.atleast_2d(x)
    if x.shape[0] == 1:
        x = stereo(x[0])
    return run(Pedalboard([Reverb(room_size=size, damping=damping, wet_level=wet, dry_level=0.9, width=1.0)]), x, tail=tail)


# ---------- Голоси ----------
def pluck(f, tau=0.12, pan=0.0):
    """Дерев'яна «маримба»: основний тон, октава з квінтою, м'яка атака."""
    n = secs(tau * 6)
    t = tt(n)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / tau)
    y += 0.28 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t / (tau * 0.22))
    y += 0.2 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t / (tau * 0.5))
    return stereo(fades(lowpass(y * np.minimum(1, t / 0.0025), 5000), 0.001, 0.02), pan)


def clack(f=196.0, weight=1.0, pan=0.0):
    """Щільний «клац» — механізм став на місце."""
    n = secs(0.4)
    t = tt(n)
    punch = np.tanh(2.2 * sine(50 + 150 * np.exp(-t / 0.014)) * ar(n, 0.001, 0.055)) * weight
    wood = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in ((1, 0.8, 0.09), (2.41, 0.4, 0.04), (3.9, 0.22, 0.022)))
    return stereo(punch + 0.7 * wood * np.minimum(1, t / 0.001), pan)


def whoosh(f0, f1, length, peak=0.4, seed=1, bright=2600, pan=None):
    """Тональний «вжух»: пилки ковзають від f0 до f1, фільтр відкривається до піка й закривається."""
    n = secs(length)
    p = np.linspace(0, 1, n)
    f = f0 * (f1 / f0) ** p
    env = np.where(p < peak, (p / peak) ** 1.8, ((1 - p) / (1 - peak)) ** 1.4)
    r = np.random.default_rng(seed)
    chans = []
    for side, det in ((0, (-14, -3, 8)), (1, (-8, 4, 13))):
        o = supersaw(f, det, seed + side) + 0.5 * sine(f / 2)
        air = ladder(r.standard_normal(n), 300 + 1300 * env, LPF12) * 0.35
        chans.append(ladder(o + air, 240 + bright * env, LPF24, res=0.15) * env)
    y = np.vstack(chans)
    if pan is not None:
        a = (np.linspace(pan[0], pan[1], n) + 1) * np.pi / 4
        y = y * np.vstack([np.cos(a), np.sin(a)]) * np.sqrt(2)
    return y


def chord(semis, length, tau=0.4, bright=3400, seed=10):
    n = secs(length)
    t = tt(n)
    out = []
    for side in (0, 1):
        o = sum(supersaw(np.full(n, note(s)), (-9, 0, 8), seed + 7 * side + k) for k, s in enumerate(semis)) / len(semis)
        o += 0.35 * sine(np.full(n, note(semis[0]) / 2))
        cut = 280 + bright * np.minimum(1, t / 0.012) * np.exp(-t / 0.2) + 450 * np.exp(-t / 0.8)
        y = ladder(o, cut, LPF24, res=0.22, drive=1.4)
        out.append(np.tanh(2 * y / np.max(np.abs(y))) * ar(n, 0.006, tau))
    return np.vstack(out)


def hit(semis=(0, 7, 12, 15), length=1.1, sub=1.0, tau=0.42):
    """Удар: саб, панч, дзвін м'яча, акорд — у спільному залі."""
    n = secs(length)
    t = tt(n)
    low = np.tanh(1.7 * sine(31 + 44 * np.exp(-t / 0.08)) * ar(n, 0.003, 0.45)) * sub
    punch = np.tanh(2.4 * sine(52 + 180 * np.exp(-t / 0.02)) * ar(n, 0.001, 0.085))
    modes = ((330, 1.0, 0.3), (521, 0.6, 0.22), (763, 0.4, 0.15), (1046, 0.24, 0.1))
    bell = np.vstack([sum(a * np.sin(2 * np.pi * f * k * t + ph) * np.exp(-t / d) for f, a, d in modes) for k, ph in ((1, 0), (1.003, 0.3))])
    body = peak_to(stereo(punch), -5) + peak_to(bell * np.minimum(1, t / 0.0015), -10) + peak_to(chord(semis, length, tau), -2)
    return room(body, 0.8, 0.28, 0.0)[:, :n] + 0.55 * stereo(low)


def thud():
    """М'яч падає на точку: глухий відскок із коротким дзвоном."""
    n = secs(0.45)
    t = tt(n)
    y = np.tanh(2 * sine(58 + 90 * np.exp(-t / 0.02)) * ar(n, 0.001, 0.09))
    y += sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in ((293.7, 0.35, 0.12), (463, 0.18, 0.07), (690, 0.1, 0.04)))
    return room(y, 0.5, 0.18, 0.3)


def inhale(semis, length):
    """Зворотний реверб акорду: наростає й обривається точно на ударі."""
    head = chord(semis, 0.35)
    wet = run(Pedalboard([Reverb(room_size=0.95, damping=0.4, wet_level=1.0, dry_level=0.0, width=1.0)]), head, tail=1.2)
    n = secs(length)
    return wet[:, ::-1][:, -n:] * np.linspace(0, 1, n) ** 2.2


def roll(length, peak, left_to_right=True, seed=3):
    """Величезний м'яч котиться повз: низький гул із биттям швів, панорама за рухом."""
    n = secs(length)
    t = tt(n)
    x = (t - peak) / (length * 0.42)
    prox = 1 / np.sqrt(1 + (2.1 * x) ** 2)
    f = 73.42 * (1 - 0.07 * np.tanh(2.2 * x))
    seams = 0.72 + 0.28 * np.sin(2 * np.pi * phase(np.full(n, 17.0)))
    y = supersaw(f, (-10, 0, 9), seed) + 0.8 * supersaw(2 * f, (-6, 7), seed + 1) + 0.9 * sine(f / 2 * 1.5)
    y += ladder(np.random.default_rng(seed).standard_normal(n), 180 + 500 * prox, LPF12) * 0.6
    y = np.tanh(1.3 * ladder(y * seams, 200 + 1900 * prox ** 1.5, LPF24, res=0.2)) * prox ** 1.3
    pan = np.clip(np.tanh(1.6 * x), -0.85, 0.85)
    return stereo(fades(y, 0.03, 0.06), pan if left_to_right else -pan)


# ---------- Стінгери ----------
def hexes():
    m = Mix(fr(100))
    # хвиля сот від країв до центру: ноти піднімаються й сходяться до центру панорами
    k = 13
    for i in range(k):
        p = i / (k - 1)
        m.add(room(pluck(penta(2 + i), 0.1, (1 if i % 2 else -1) * 0.85 * (1 - p)), 0.5, 0.22), fr(3 + 27 * p), -17 + 4 * p)
    m.add(whoosh(73, 147, fr(36), 0.75, 21), 0, -11)
    m.add(inhale((0, 7, 12, 15), fr(18)), fr(41) - fr(18), -9)
    m.add(hit(), fr(41), -2)
    # перевертаються назад: та сама хвиля вниз, від центру до країв
    for i in range(k):
        p = i / (k - 1)
        m.add(room(pluck(penta(14 - i), 0.11, (1 if i % 2 else -1) * 0.85 * p), 0.5, 0.22), fr(61 + 25 * p), -13 - 5 * p)
    m.add(whoosh(196, 73, fr(36), 0.35, 23), fr(59), -8)
    return m, 'stinger-hex.wav'


def kickoff():
    m = Mix(fr(94))
    m.add(whoosh(98, 220, fr(24), 0.72, 31, 2400), 0, -7)  # кадр стискається в коло
    m.add(thud(), fr(27), -6)
    for i, s in enumerate((12, 19)):  # розмітка розбігається
        m.add(room(pluck(note(s), 0.16, (-0.5, 0.5)[i]), 0.7, 0.3), fr(30 + 2.5 * i), -15)
    m.add(inhale((0, 7, 12, 15), fr(12)), fr(39) - fr(12), -10)
    m.add(hit(sub=1.15), fr(39), -1.5)
    # ворота розходяться: важкий низький рух і відповідь октавою вище
    m.add(whoosh(147, 55, fr(32), 0.36, 33, 2200), fr(60), -5)
    m.add(whoosh(220, 98, fr(24), 0.4, 35, 1800), fr(66), -13)
    return m, 'stinger-kickoff.wav'


def stripes():
    m = Mix(fr(66))
    for i in range(5):  # смуги влітають по черзі зліва і справа
        s = 1 if i % 2 else -1
        m.add(whoosh(110 * 1.12 ** i, 165 * 1.12 ** i, fr(14), 0.45, 41 + i, 2400, (0.9 * s, 0.2 * s)), fr(0.5 + 2.4 * i), -11)
    m.add(room(clack(196), 0.45, 0.15), fr(19.5), -6)
    m.add(hit((0, 7, 12, 19), 0.75, sub=0.7, tau=0.24), fr(21), -4)
    for i in range(4):
        s = -1 if i % 2 else 1
        m.add(whoosh(220 / 1.12 ** i, 110 / 1.12 ** i, fr(20), 0.4, 51 + i, 2400, (0.15 * s, 0.9 * s)), fr(35.5 + 2 * i), -9)
    return m, 'stinger-stripes.wav'


def replay():
    m = Mix(fr(84))
    m.add(roll(fr(30), fr(13)), 0, -3)
    # три ноти вгору — і ті самі ноти, програні задом наперед, як плівка
    motif = np.zeros((2, secs(0.75)))
    for i, s in enumerate((12, 15, 19)):
        y = room(pluck(note(s), 0.2, (-0.35, 0, 0.35)[i]), 0.6, 0.25)
        i0 = secs(0.075 * i)
        w = min(y.shape[1], motif.shape[1] - i0)
        motif[:, i0:i0 + w] += y[:, :w]
    m.add(motif, fr(21), -8)
    m.add(clack(147, 0.8), fr(44), -9)  # клавіша перемотки
    back = motif[:, ::-1]
    fast = np.vstack([np.interp(np.arange(0, back.shape[1], 1.55), np.arange(back.shape[1]), c) for c in back])
    m.add(fast, fr(46), -10)
    # стрічка розганяється: тон із легким тремтінням
    n = secs(fr(24))
    p = np.linspace(0, 1, n)
    wob = 1 + 0.025 * np.sin(2 * np.pi * phase(12 + 16 * p))
    tape = ladder(supersaw(147 * 2 ** (1.3 * p ** 1.4) * wob, (-8, 0, 9), 61), 350 + 1500 * p, LPF24, res=0.2) * np.sin(np.pi * p ** 0.8) ** 1.5
    m.add(stereo(tape), fr(44), -13)
    m.add(roll(fr(32), fr(16), False, 5), fr(52), -3)
    return m, 'stinger-replay.wav'


def slpk():
    m = Mix(fr(92))
    lands = [23.5, 28.5, 33.5, 38.5]
    pans = [-0.7, -0.25, 0.25, 0.7]
    semis = [0, 3, 7, 12]
    for i, end in enumerate(lands):
        t0 = 5 * i
        # барабан цокає щоразу, як повз центр проходить літера; цокання сповільнюється
        for q in np.linspace(0, 1, 11)[1:-1]:
            m.add(pluck(note(semis[i] + 12), 0.03, pans[i]), fr(t0 + (end - t0) * q ** 1.7), -22)
        m.add(whoosh(131, 82, fr(15), 0.3, 71 + i, 1900, (pans[i], pans[i])), fr(t0), -13)
        m.add(room(clack(note(semis[i]), 1.0, pans[i] * 0.7), 0.4, 0.14), fr(end), -6)
        m.add(room(pluck(note(semis[i] + 12), 0.2, pans[i]), 0.6, 0.25), fr(end), -10)
    m.add(hit((0, 7, 12, 15, 19), 0.95, tau=0.34), fr(42.5), -2)  # кольори міняються місцями
    for i in range(4):  # панелі складаються
        m.add(whoosh(196 / 1.13 ** i, 98 / 1.13 ** i, fr(18), 0.45, 81 + i, 2300, (pans[i], pans[i])), fr(60 + 3 * i), -9)
        m.add(room(clack(note(semis[3 - i]), 0.6, pans[i] * 0.7), 0.4, 0.14), fr(72 + 3 * i), -14)
    return m, 'stinger-slpk.wav'


ALL = {'hex': hexes, 'kickoff': kickoff, 'stripes': stripes, 'replay': replay, 'slpk': slpk}

if __name__ == '__main__':
    for name in sys.argv[1:] or ALL:
        track, file = ALL[name]()
        out = track.save(file)
        # контроль: шипіння (вище 4 кГц) має лишатись часткою відсотка
        spec = np.abs(np.fft.rfft(out.mean(0))) ** 2
        freq = np.fft.rfftfreq(out.shape[1], 1 / SR)
        rms = 20 * np.log10(np.sqrt(np.mean(out ** 2)))
        print(f'  >4 кГц: {100 * spec[freq > 4000].sum() / spec.sum():.2f} %   RMS {rms:.1f} дБ')
