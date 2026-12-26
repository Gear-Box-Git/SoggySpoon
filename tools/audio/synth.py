"""The instruments, built from sums of sines and shaped noise. No recordings are used anywhere."""
import numpy as np
from functools import lru_cache
from scipy import fft, signal

SR = 48000
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR


def band(x, lo, hi, order=2):
    """Keep one band of a one-off sound."""
    return signal.sosfilt(signal.butter(order, [lo, min(hi, SR * .49)], 'band', fs=SR, output='sos'), x)


def low(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'low', fs=SR, output='sos'), x)
def high(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'high', fs=SR, output='sos'), x)


def edges(n, a, r):
    """An envelope that rises over a seconds and falls over r."""
    e = np.ones(n); a, r = min(n // 2, int(a * SR)), min(n // 2, int(r * SR))
    if a: e[:a] = .5 - .5 * np.cos(np.pi * np.arange(a) / a)
    if r: e[-r:] = .5 + .5 * np.cos(np.pi * np.arange(r) / r)
    return e


def partials(f, t, amps, taus=None, phase=None, stiff=0.):
    y = np.zeros(len(t))
    for i, a in enumerate(amps):
        k = i + 1; fk = f * k * np.sqrt(1 + stiff * k * k)
        if a == 0 or fk > 15000: continue
        s = a * np.sin(2 * np.pi * fk * t + (phase[i] if phase is not None else 0))
        y += s * np.exp(-t / taus[i]) if taus is not None else s
    return y


@lru_cache(None)
def _bass(m, ms):
    d = ms / 1000; t = T(d + .09); k = np.arange(1, 19); f = hz(m)
    amps = np.abs(np.sin(np.pi * k * .19)) / k ** .75; amps[0] *= .8
    glide = f * (t + .006 * .02 * (1 - np.exp(-t / .02)))          # the string starts a hair sharp
    y = np.zeros(len(t))
    for i, a in enumerate(amps):
        y += a * np.sin(2 * np.pi * glide * k[i] * np.sqrt(1 + 6e-5 * k[i] ** 2)) * np.exp(-t * (1 + .32 * i) / 1.05)
    r = np.random.default_rng(m)
    y += band(r.normal(size=len(t)), 500, 2200) * np.exp(-t / .008) * .5       # the finger leaving the string
    y *= edges(len(t), .003, .07)
    return np.tanh(y * 1.1) / 1.1


def bass(m, d, v, rng): return _bass(m, int(round(min(d, 1.9) * 50) * 20)) * v


REED = np.array([1, .8, .72, .6, .55, .42, .33, .27, .2, .17, .13, .1, .08, .06, .05, .04])


@lru_cache(None)
def _reed(m, ms):
    t = T(ms / 1000 + .07); r = np.random.default_rng(m * 7); y = np.zeros(len(t))
    for cents, g in ((-5.5, 1), (6.5, .9)):
        y += g * partials(hz(m) * 2 ** (cents / 1200), t, REED, phase=r.uniform(0, 6.28, 16))
    y += .28 * partials(hz(m - 12), t, REED[:9], phase=r.uniform(0, 6.28, 9))
    return y * .3


def accordion(m, d, v, rng, swell=False):
    y = _reed(m, int(round(d * 50) * 20)); n = len(y)
    e = edges(n, .11 if swell else .022, .13 if swell else .06)
    if swell: e = e * (.72 + .28 * np.sin(np.pi * np.linspace(0, 1, n)))
    else: e = e * (.62 + .38 * np.exp(-np.arange(n) / SR / .12))
    return y * e * v


def clarinet(m, d, v, rng, slur=False):
    t = T(d + .035); n = len(t); f = hz(m)
    vib = 1 + np.where(t > .28, 1, t / .28) * .0035 * np.sin(2 * np.pi * 5.1 * t + rng.uniform(0, 6)) * (d > .35)
    scoop = 2 ** (-(.12 if slur else .35) / 12 * np.exp(-t / .018))
    ph = 2 * np.pi * np.cumsum(f * vib * scoop) / SR
    e = edges(n, .018 if slur else .032, .04) * (.86 + .14 * np.exp(-t / .15)) * (1 - .12 * t / max(d, .3))
    hi = max(0., min(1., (m - 64) / 20))
    a = [1, .05 + .12 * hi, .62 - .25 * hi, .06 + .08 * hi, .34 - .16 * hi, .09, .2 - .08 * hi, .07, .11, .05, .06, .03, .03]
    y = np.zeros(n); bright = e * (.75 + .25 * v)
    for i, g in enumerate(a):
        if f * (i + 1) > 12000: break
        y += g * bright ** (1 + .28 * i) * np.sin(ph * (i + 1) + i * .7)
    y += band(rng.normal(size=n), 1500, 5000) * e * .012
    return y * v * .55


def whistle(m, d, v, rng):
    t = T(d + .03); n = len(t)
    ph = 2 * np.pi * np.cumsum(hz(m) * (1 + .003 * np.sin(2 * np.pi * 4.6 * t) * np.clip(t / .3, 0, 1))) / SR
    e = edges(n, .03, .05)
    return (np.sin(ph) + .16 * np.sin(2 * ph) + .07 * np.sin(3 * ph) + band(rng.normal(size=n), 2000, 6000) * .02) * e * v * .5


@lru_cache(None)
def _uke(m):
    t = T(.55); k = np.arange(1, 15)
    return partials(hz(m), t, np.abs(np.sin(np.pi * k * .29)) / k ** .8, .3 / (1 + .3 * (k - 1)), stiff=8e-5) * edges(len(t), .002, .06) * .5


def uke(m, d, v, rng): y = _uke(m); n = min(len(y), int((d + .06) * SR)); return y[:n] * edges(n, 0, .05) * v


@lru_cache(None)
def _glock(m):
    t = T(1.3); f = hz(m)
    y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / q) for a, r, q in ((1, 1, .42), (.3, 2.756, .14), (.13, 5.404, .05)) if f * r < 16000)
    return y * edges(len(t), .001, .1) * .5


def glock(m, d, v, rng): return _glock(m) * v


def modes(d, parts, click=0., seed=1, ck=(1500, 9000), ct=.002):
    """A struck thing: (frequency, loudness, ring time) for each way it rings, plus the click of being hit."""
    t = T(d); y = sum(a * np.sin(2 * np.pi * f * t + i) * np.exp(-t / q) for i, (f, a, q) in enumerate(parts))
    if click: y = y + band(np.random.default_rng(seed).normal(size=len(t)), *ck) * np.exp(-t / ct) * click
    return y * edges(len(t), .0005, d * .2)


@lru_cache(None)
def _spoon(kind):
    k = [1, 1.09, .8][kind]
    return modes(.13, [(1180 * k, .9, .016), (2130 * k, .7, .011), (3420 * k, .4, .007), (560 * k, .5, .014)], .8, kind + 3)


def spoon(kind, v, rng): return _spoon(kind) * v * .7


def shaker(v, rng):
    n = int(.075 * SR); return high(rng.normal(size=n), 5200) * edges(n, .018, .05) * v * .22


def tambourine(v, rng):
    t = T(.2); y = high(rng.normal(size=len(t)), 6000) * .3
    for f in (6100, 7350, 8800, 10100): y += .16 * np.sin(2 * np.pi * f * t + f)
    return y * np.exp(-t / .045) * edges(len(t), .001, .03) * v * .4


# ---- working on a loop, where the end runs into the start ----------------------------------------------------
def put(buf, y, at):
    """Add a sound to a loop. Whatever rings past the end carries on from the start."""
    L = len(buf); i = int(round(at * SR)) % L
    while len(y): k = min(len(y), L - i); buf[i:i + k] += y[:k]; y = y[k:]; i = 0


def room(secs=.55, seed=5):
    t = T(secs); r = np.random.default_rng(seed)
    x = band(r.normal(size=len(t)), 250, 5500) * np.exp(-t / (secs / 5)); x[:int(.011 * SR)] = 0
    return x / np.sqrt((x ** 2).sum())


def loop_fx(x, wet=.15, eq=(), secs=.55):
    """Tone and room for a loop, done all at once around the circle so that the join cannot be heard."""
    L = len(x); X = fft.rfft(x); f = fft.rfftfreq(L, 1 / SR); g = np.ones(len(f))
    for c, db, w in eq: g *= 10 ** (db / 20 * np.exp(-.5 * (np.log2(np.maximum(f, 1) / c) / w) ** 2))
    g *= (f / 45) ** 2 / (1 + (f / 45) ** 2) / np.sqrt(1 + (f / 13500) ** 8)
    return fft.irfft(X * g * (1 + wet * fft.rfft(room(secs), L)), L)


def echo(y, secs): return signal.fftconvolve(y, room(secs))[:len(y)]
