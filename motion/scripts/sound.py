"""Спільні блоки синтезу для звуків стінгерів UC RL (NumPy + SciPy + Pedalboard від Spotify)."""
import os

import numpy as np
from pedalboard import (
    Compressor,
    HighpassFilter,
    HighShelfFilter,
    LadderFilter,
    Limiter,
    LowShelfFilter,
    LowpassFilter,
    Pedalboard,
)
from scipy import signal
from scipy.io import wavfile

SR = 48000
FPS = 60


def fr(frame):
    return frame / FPS


LPF24 = LadderFilter.Mode.LPF24
LPF12 = LadderFilter.Mode.LPF12


# ---------- Будівельні блоки ----------
def tt(n):
    return np.arange(n) / SR


def secs(s):
    return int(round(s * SR))


def cents(c):
    return 2 ** (c / 1200)


def phase(freq, p0=0.0):
    return np.cumsum(freq) / SR + p0


def sine(freq, p0=0.0):
    return np.sin(2 * np.pi * phase(freq, p0))


def saw(freq, p0=0.0):
    """Пилка без аліасингу (polyBLEP)."""
    ph = phase(freq, p0) % 1.0
    dt = np.clip(np.asarray(freq, dtype=float) / SR, 1e-7, 0.5)
    dt = np.broadcast_to(dt, ph.shape)
    y = 2 * ph - 1
    m = ph < dt
    x = ph[m] / dt[m]
    y[m] -= x + x - x * x - 1
    m = ph > 1 - dt
    x = (ph[m] - 1) / dt[m]
    y[m] -= x * x + x + x + 1
    return y


def supersaw(freq, detunes, seed):
    r = np.random.default_rng(seed)
    return sum(saw(freq * cents(c), r.random()) for c in detunes) / len(detunes)


def ladder(x, cutoff, mode=LPF24, res=0.15, drive=1.0, block=64):
    """Муг-фільтр зі змінною частотою зрізу (cutoff — масив на кожен семпл)."""
    cutoff = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    lf = LadderFilter(mode=mode, cutoff_hz=float(cutoff[0]), resonance=res, drive=drive)
    out = np.zeros(len(x), dtype=np.float32)
    for i in range(0, len(x), block):
        lf.cutoff_hz = float(np.clip(cutoff[i], 20, SR * 0.45))
        chunk = x[i:i + block].astype(np.float32)[None, :]
        y = lf.process(chunk, SR, reset=(i == 0))[0]
        out[i:i + len(y)] = y
    return out


def bandpass(x, lo, hi, order=4):
    sos = signal.butter(order, [lo, hi], btype='band', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def lowpass(x, hi, order=4):
    sos = signal.butter(order, hi, btype='low', fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def ar(n, attack, tau):
    """Огинаюча: лінійна атака, експоненційний спад."""
    t = tt(n)
    return np.minimum(1.0, t / max(attack, 1e-5)) * np.exp(-np.maximum(0.0, t - attack) / tau)


def fades(x, fin=0.004, fout=0.03):
    n = x.shape[-1]
    a, b = secs(fin), secs(fout)
    e = np.ones(n)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if b:
        e[-b:] *= np.linspace(1, 0, b) ** 2
    return x * e


def stereo(m, pan=0.0):
    """Моно → стерео з рівнопотужною панорамою (pan від -1 до 1, може бути масивом)."""
    a = (np.asarray(pan) + 1) * np.pi / 4
    return np.vstack([m * np.cos(a), m * np.sin(a)]) * np.sqrt(2)


def run(board, x, tail=0.0):
    x = np.atleast_2d(x).astype(np.float32)
    if tail:
        x = np.concatenate([x, np.zeros((x.shape[0], secs(tail)), np.float32)], axis=1)
    return board(x, SR)


def peak_to(x, db):
    p = np.max(np.abs(x)) or 1.0
    return x * (10 ** (db / 20) / p)


class Mix:
    """Доріжка заданої тривалості (с): додавай шари, потім master() і save()."""

    def __init__(self, dur):
        self.dur = dur
        self.n = int(round(SR * dur))
        self.bus = np.zeros((2, self.n + SR))

    def add(self, x, t0, db):
        x = np.atleast_2d(x)
        if x.shape[0] == 1:
            x = stereo(x[0])
        x = fades(peak_to(x, db), 0.002, 0.04)
        i0 = secs(t0)
        n = min(x.shape[1], self.bus.shape[1] - i0)
        self.bus[:, i0:i0 + n] += x[:, :n]

    def master(self):
        board = Pedalboard([
            HighpassFilter(cutoff_frequency_hz=28),
            LowShelfFilter(cutoff_frequency_hz=110, gain_db=-3),
            Compressor(threshold_db=-14, ratio=2.5, attack_ms=6, release_ms=150),
            HighShelfFilter(cutoff_frequency_hz=7500, gain_db=-4),
            LowpassFilter(cutoff_frequency_hz=15000),
            Limiter(threshold_db=-1.5, release_ms=90),
        ])
        out = run(board, peak_to(self.bus, -3))[:, :self.n]
        return peak_to(fades(out, 0.003, 0.07), -1.0)

    def save(self, name):
        path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', name)
        out = self.master()
        wavfile.write(path, SR, (out.T * 32767).astype(np.int16))
        print(name, round(self.dur, 3), 's')
        return out
