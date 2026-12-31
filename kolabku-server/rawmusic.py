#!/usr/bin/env python3
"""KolabKu background music made in code (numpy). Every note is synthesised here, every pattern and
melody is our own, so there is nothing to license and no copyrighted melody.

Styles (pick in the app):  fast (product demo, default), chill (lifestyle/food), festive (sale season),
funny (comedy).  Country flavours (option "Local style"): MY fast, ID dangdut-style kendang groove,
PH bright pop, TH luk-thung style pentatonic pluck + ching, VN chill pentatonic, BR samba-style surdo,
tamborim and agogo, TA (India-Tamil) kuthu-style thappu groove with drone, TR darbuka maqsum groove
with a hicaz-scale pluck.

usage: rawmusic.py STYLE SECONDS OUT.wav
"""
import sys, wave
import numpy as np

SR = 44100
RNG = np.random.default_rng(7)
NOISE = RNG.uniform(-1, 1, SR)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def env_t(d):
    return np.arange(int(SR * d)) / SR


# ---------------------------------------------------------------- instruments
def kick(g=1.0, d=0.32, low=48, sweep=95):
    t = env_t(d); return g * np.sin(2 * np.pi * (low * t + sweep / 30 * (1 - np.exp(-30 * t)))) * np.exp(-11 * t)

def snare(g=0.6, d=0.22):
    t = env_t(d); n = NOISE[:len(t)]
    return g * (0.7 * n * np.exp(-22 * t) + 0.35 * np.sin(2 * np.pi * 190 * t) * np.exp(-25 * t))

def clap(g=0.5):
    t = env_t(0.2); n = NOISE[:len(t)]
    e = sum(np.exp(-60 * np.clip(t - o, 0, None)) * (t >= o) for o in (0, 0.012, 0.024))
    return g * n * e * np.exp(-12 * t)

def hat(g=0.18, d=0.05):
    t = env_t(d); n = np.diff(NOISE[:len(t) + 1]); return g * n * np.exp(-70 * t)

def tom(f, g=0.7, d=0.35, dec=9, bend=0.5):
    t = env_t(d); return g * np.sin(2 * np.pi * f * (t + bend / 20 * (1 - np.exp(-20 * t)))) * np.exp(-dec * t)

def tek(g=0.35, f=750):
    t = env_t(0.09); return g * (0.6 * NOISE[:len(t)] + np.sin(2 * np.pi * f * t)) * np.exp(-45 * t)

def bell(f, g=0.25, d=0.9):
    t = env_t(d); return g * (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-6 * t)
                              + 0.25 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-12 * t)) * np.exp(-4 * t)

def ching(g=0.12):
    t = env_t(0.4); return g * (np.sin(2 * np.pi * 3150 * t) + 0.8 * np.sin(2 * np.pi * 4410 * t) + 0.5 * np.sin(2 * np.pi * 6230 * t)) * np.exp(-9 * t)

def agogo(f, g=0.22):
    t = env_t(0.25); return g * (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2.0 * f * t)) * np.exp(-14 * t)

def pluck(f, g=0.25, d=0.35, bright=6, dec=7, slide=0.0):
    t = env_t(d); ph = 2 * np.pi * f * (t + slide * t * t)
    s = sum((1.0 / k) * np.sin(k * ph) * np.exp(-(dec + k * bright * 0.4) * t) for k in range(1, 7))
    return g * s * np.minimum(1, t * 400)

def keys(f, g=0.18, d=0.9):  # soft electric-piano
    t = env_t(d); return g * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-5 * t)) * np.exp(-2.5 * t) * np.minimum(1, t * 200)

def drone(f, d, g=0.07):
    t = env_t(d); s = sum((1.0 / k) * np.sin(2 * np.pi * f * k * t) for k in range(1, 9))
    return g * s * np.minimum(1, t * 6) * np.minimum(1, (d - t) * 6)

def bass(f, g=0.35, d=0.4, dec=4):
    t = env_t(d); return g * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-dec * t) * np.minimum(1, t * 300)

def tuba(f, g=0.4, d=0.25):
    t = env_t(d); s = sum((0.8 ** k) * np.sin(2 * np.pi * f * k * t) for k in range(1, 5))
    return g * s * np.minimum(1, t * 60) * np.exp(-7 * t)

def whistle(f0, f1, g=0.18, d=0.45):
    t = env_t(d); f = f0 + (f1 - f0) * t / d
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t * 50) * np.minimum(1, (d - t) * 20)

def boing(g=0.25):
    t = env_t(0.5); f = 220 * (1 + 0.35 * np.sin(2 * np.pi * 14 * t) * np.exp(-5 * t))
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-6 * t)


# ---------------------------------------------------------------- arranging
class Loop:
    def __init__(self, bpm, bars=4, steps=16):
        self.step = 60.0 / bpm / 4 if steps == 16 else 60.0 / bpm / (steps / 4)
        self.steps, self.bars = steps, bars
        self.buf = np.zeros(int(SR * self.step * steps * bars) + SR)

    def at(self, bar, step, sound):
        o = int(SR * self.step * (bar * self.steps + step))
        self.buf[o:o + len(sound)] += sound[: max(0, len(self.buf) - o)]

    def every(self, steps, fn, bars=None):
        for b in range(self.bars if bars is None else bars):
            for s in steps:
                self.at(b, s, fn(b, s) if callable(fn) else fn)

    def out(self):
        return self.buf[: int(SR * self.step * self.steps * self.bars)]


def chords_of(roots, kind):
    ints = {"maj": (0, 4, 7), "min": (0, 3, 7), "maj7": (0, 4, 7, 11), "min7": (0, 3, 7, 10)}
    return [[r + i for i in ints[k]] for r, k in zip(roots, kind)]


def style_fast():   # product demo: punchy 4-on-floor, offbeat hat, minor plucks
    L = Loop(128)
    ch = chords_of([57, 53, 48, 55], ["min", "maj", "maj", "maj"])
    L.every([0, 4, 8, 12], kick())
    L.every([2, 6, 10, 14], hat())
    L.every([4, 12], clap(0.35))
    L.every([0, 3, 6, 10, 12], lambda b, s: sum(pluck(hz(n + 12), 0.12, 0.3) for n in ch[b]))
    L.every([0, 8], lambda b, s: bass(hz(ch[b][0] - 12), 0.4, 0.5))
    return L.out()

def style_chill():  # lifestyle / food: slow, soft keys, rim, no hard kick
    L = Loop(84)
    ch = chords_of([50, 55, 52, 57], ["min7", "maj7", "min7", "maj7"])
    L.every([0, 10], kick(0.45, low=45, sweep=40))
    L.every([4, 12], tek(0.14, 1800))
    L.every([2, 6, 10, 14], hat(0.07))
    L.every([0], lambda b, s: sum(keys(hz(n), 0.11, 2.6) for n in ch[b]))
    L.every([7], lambda b, s: keys(hz(ch[b][2] + 12), 0.08, 1.2))
    L.every([0, 8], lambda b, s: bass(hz(ch[b][0] - 12), 0.28, 0.9, 2))
    return L.out()

def style_festive():  # sale season: bright major, hand drums, bells
    L = Loop(120)
    ch = chords_of([60, 65, 67, 60], ["maj"] * 4)
    pent = [72, 74, 76, 79, 81, 84]
    L.every([0, 6, 8, 14], tom(110, 0.6))
    L.every([3, 11], tek(0.3)); L.every([4, 12], clap(0.4)); L.every([2, 10], tom(180, 0.35, 0.2, 14))
    L.every([0, 2, 4, 7, 8, 10, 12, 15], lambda b, s: bell(hz(pent[(b * 3 + s) % 6]), 0.12, 0.6))
    L.every([0, 8], lambda b, s: sum(pluck(hz(n), 0.1, 0.5) for n in ch[b]))
    L.every([0, 8], lambda b, s: bass(hz(ch[b][0] - 12), 0.35))
    return L.out()

def style_funny():  # comedy: bouncy oom-pah, staccato chords, slide whistle and boing
    L = Loop(112)
    ch = chords_of([60, 65, 67, 60], ["maj"] * 4)
    L.every([0, 8], lambda b, s: tuba(hz(ch[b][0] - 24)))
    L.every([4, 12], lambda b, s: tuba(hz(ch[b][2] - 24), 0.3))
    L.every([4, 12], lambda b, s: sum(pluck(hz(n), 0.09, 0.12, dec=25) for n in ch[b]))
    L.every([0, 8], kick(0.5)); L.every([4, 12], snare(0.3))
    L.at(1, 12, whistle(500, 1400)); L.at(3, 12, whistle(1400, 450)); L.at(2, 8, boing())
    return L.out()

def style_dangdut():  # ID: kendang "dung-tak" groove, minor pluck lead
    L = Loop(132)
    ch = chords_of([57, 62, 64, 57], ["min", "min", "maj", "min"])
    L.every([0, 7, 10], tom(95, 0.7, 0.4, 8, 0.8)); L.every([4, 12], tek(0.35, 900)); L.every([14], tom(160, 0.4, 0.25, 12))
    L.every([2, 6, 10, 14], hat(0.08))
    mel = [69, 72, 71, 69, 67, 69, 64, 67]
    L.every([0, 3, 6, 8, 11, 14], lambda b, s: pluck(hz(mel[(b * 2 + s) % 8] + 12), 0.13, 0.35, slide=0.02))
    L.every([0, 8], lambda b, s: bass(hz(ch[b][0] - 12), 0.35))
    return L.out()

def style_pop():  # PH: bright upbeat pop
    L = Loop(118)
    ch = chords_of([60, 67, 69, 65], ["maj", "maj", "min", "maj"])
    L.every([0, 6, 8], kick()); L.every([4, 12], snare(0.45)); L.every(range(0, 16, 2), hat(0.12))
    L.every([0, 2, 4, 6, 8, 10, 12, 14], lambda b, s: sum(pluck(hz(n + 12), 0.08, 0.2, dec=12) for n in ch[b]))
    L.every([0, 3, 8, 11], lambda b, s: bass(hz(ch[b][0] - 12), 0.38, 0.35))
    return L.out()

def style_thai():  # TH: luk-thung style: pentatonic phin-like pluck, ching on offbeats, tom groove
    L = Loop(138)
    pent = [64, 67, 69, 71, 74, 76]
    L.every([0, 8], tom(85, 0.7)); L.every([6, 14], tom(130, 0.4, 0.25, 12)); L.every([4, 12], tek(0.3, 1100))
    L.every([2, 6, 10, 14], ching(0.09))
    seq = [0, 2, 3, 2, 4, 3, 2, 0, 1, 2, 4, 5, 4, 2, 1, 0]
    L.every(range(0, 16, 2), lambda b, s: pluck(hz(pent[seq[(b * 8 + s // 2) % 16]] + 12), 0.14, 0.22, bright=9, dec=10, slide=0.05))
    L.every([0, 8], lambda b, s: bass(hz(52 if b % 2 == 0 else 57), 0.35))
    return L.out()

def style_vn():  # VN: chill with a pentatonic keys melody
    L = Loop(92)
    ch = chords_of([57, 53, 55, 52], ["min7", "maj7", "maj", "min"])
    pent = [69, 72, 74, 76, 79]
    L.every([0, 10], kick(0.5, low=45, sweep=50)); L.every([4, 12], clap(0.2)); L.every(range(2, 16, 4), hat(0.06))
    L.every([0], lambda b, s: sum(keys(hz(n), 0.09, 2.5) for n in ch[b]))
    L.every([0, 3, 6, 10, 12], lambda b, s: keys(hz(pent[(b + s) % 5] + 12), 0.08, 0.7))
    L.every([0, 8], lambda b, s: bass(hz(ch[b][0] - 12), 0.28, 0.8, 2))
    return L.out()

def style_samba():  # BR: surdo (strong on 2), tamborim syncopation, agogo
    L = Loop(104)
    L.every([0], tom(70, 0.45, 0.5, 5)); L.every([8], tom(62, 0.85, 0.6, 4))
    L.every([0, 3, 6, 8, 10, 13], tek(0.22, 1500))
    L.every([0, 2, 5, 7, 8, 10, 13, 15], hat(0.1))
    L.every([0, 3, 6, 8, 12], lambda b, s: agogo(880 if s in (0, 8) else 660, 0.15))
    ch = chords_of([62, 67, 60, 57], ["min7", "maj", "maj7", "min7"])
    L.every([0, 3, 7, 10, 14], lambda b, s: sum(pluck(hz(n), 0.07, 0.22, dec=14) for n in ch[b]))
    L.every([0, 8], lambda b, s: bass(hz(ch[b][0] - 12), 0.35))
    return L.out()

def style_kuthu():  # India-Tamil: thappu-style 3+3+2 groove, drone, phrygian-dominant pluck
    L = Loop(132)
    L.every([0, 3, 6, 8, 11, 14], tom(105, 0.8, 0.3, 10, 1.0)); L.every([2, 5, 10, 13], tek(0.35, 1300))
    L.every([4, 12], clap(0.35))
    for b in range(4):
        L.at(b, 0, drone(hz(50), L.step * 16, 0.05))
    scale = [62, 63, 66, 67, 69, 70, 72, 74]
    seq = [0, 2, 3, 4, 3, 2, 1, 0, 4, 5, 6, 5, 4, 3, 2, 1]
    L.every(range(0, 16, 2), lambda b, s: pluck(hz(scale[seq[(b * 8 + s // 2) % 16]] + 12), 0.13, 0.25, slide=0.03))
    return L.out()

def style_turkish():  # TR: darbuka maqsum (doum tek-tek doum tek), hicaz pluck
    L = Loop(116)
    L.every([0, 6], tom(90, 0.75, 0.35, 9)); L.every([2, 4, 10, 12, 14], tek(0.32, 1000)); L.every([8], tom(90, 0.55))
    hic = [64, 65, 68, 69, 71, 72, 74, 76]
    seq = [0, 1, 2, 1, 3, 2, 1, 0, 3, 4, 5, 4, 3, 2, 1, 0]
    L.every(range(0, 16, 2), lambda b, s: pluck(hz(hic[seq[(b * 8 + s // 2) % 16]] + 12), 0.14, 0.28, slide=0.02))
    L.every([0, 8], lambda b, s: bass(hz(52), 0.35))
    return L.out()

STYLES = {"fast": style_fast, "chill": style_chill, "festive": style_festive, "funny": style_funny,
          "dangdut": style_dangdut, "pop": style_pop, "thai": style_thai, "vn": style_vn,
          "samba": style_samba, "kuthu": style_kuthu, "turkish": style_turkish}
LOCAL = {"MY": "fast", "ID": "dangdut", "PH": "pop", "TH": "thai", "VN": "vn", "BR": "samba", "TA": "kuthu", "TR": "turkish"}


def make(style, seconds, path):
    loop = STYLES.get(style, style_fast)()
    n = int(SR * seconds)
    y = np.tile(loop, int(np.ceil(n / len(loop))) + 1)[:n]
    y = y / (np.max(np.abs(y)) + 1e-9) * 0.89             # peak -1 dB
    rms = np.sqrt(np.mean(y ** 2)) + 1e-9
    y = np.tanh(y * min(3.0, 0.16 / rms)) * 0.92           # similar loudness across styles, soft limit
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32000).astype("<i2").tobytes())
    return path


if __name__ == "__main__":
    make(sys.argv[1], float(sys.argv[2]), sys.argv[3])
