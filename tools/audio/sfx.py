"""Every sound effect, made from the same kit as the band: water, wood, enamel, brass and felt.

Chimes that sit over the music are written in C and hold no third where the tune may be minor. The player shifts them to the key of
the tune (see src/audio/tunes.ts).
"""
import numpy as np
import synth as S
from synth import SR, T, band, low, high, edges, modes, partials, hz

R = lambda n: np.random.default_rng(n)
SOUNDS = {}


def sound(level, voice=False):
    """level: how loud it should feel, in dB, against the others."""
    def deco(f): SOUNDS[f.__name__.rstrip('_')] = (f, level); return f
    return deco


def mix(d, *parts):
    """Lay sounds on a line: (start, sound, loudness)."""
    y = np.zeros(int(d * SR))
    for at, x, g in parts: i = int(at * SR); n = min(len(x), len(y) - i); y[i:i + n] += x[:n] * g
    return y


def bubble(f, d=.09, rise=1.0):
    """One bubble closing: a round tone that climbs as it shrinks."""
    t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + rise * (t / d) ** 1.6)) / SR) * np.exp(-t / (d * .32)) * edges(len(t), .003, d * .3)


def noise(d, seed): return R(seed).normal(size=int(d * SR))


def sweep(d, seed, f0, f1, width=.6, bend=1.):
    """Noise whose colour slides from one pitch to another."""
    x = noise(d, seed); n = len(x); y = np.zeros(n); hop = 960; w = np.hanning(hop * 2 + 1)[:-1]
    for i in range(-hop, n, hop):
        c = f0 * (f1 / f0) ** (min(1, max(0, i / n)) ** bend); a, b = max(0, i), min(n, i + 2 * hop)
        seg = np.zeros(2 * hop); seg[a - i:b - i] = x[a:b]
        F = np.fft.rfft(seg); f = np.fft.rfftfreq(2 * hop, 1 / SR); F *= np.exp(-.5 * (np.log2(np.maximum(f, 1) / c) / width) ** 2) * np.sqrt(1000 / c)
        y[a:b] += (np.fft.irfft(F, 2 * hop) * w)[a - i:b - i]
    return y


def bubbles(d, seed, n, lo, hi, g=1.):
    r = R(seed); return mix(d, *[(r.uniform(0, d - .13), bubble(r.uniform(lo, hi), r.uniform(.04, .11), r.uniform(.4, 1.2)), g * r.uniform(.3, 1)) for _ in range(n)])


def wood(f=420, d=.14, g=.5, seed=2): return modes(d, [(f, 1, .022), (f * 2.41, .5, .013), (f * 4.2, .25, .008), (f * .52, .5, .03)], g, seed, (900, 5000))
def enamel(f=1900, ring=.12, seed=4): return modes(ring * 5, [(f, .8, ring), (f * 1.51, .5, ring * .7), (f * 2.63, .35, ring * .45), (f * 3.9, .2, ring * .25)], .35, seed)
def g(m, v=1.): return S.glock(m, 0, v, None)


@sound(-3)
def plop():      # an ingredient leaves the water
    return mix(.3, (0, bubble(420, .11, 1.5), 1), (.055, bubble(820, .06, .8), .4), (0, band(noise(.2, 1), 1400, 6500) * np.exp(-T(.2) / .035), .16), (.12, bubble(1250, .04, .5), .18))
@sound(-6)
def board():     # and lands on wood
    return mix(.2, (0, wood(330, .18, .55), 1), (0, low(noise(.08, 3), 300) * np.exp(-T(.08) / .018), 1.4))
@sound(-6)
def covered():   # something is in the way: two soft felt bumps
    b = lambda f: np.sin(2 * np.pi * f * T(.11)) * np.exp(-T(.11) / .028) * edges(int(.11 * SR), .004, .04) + .35 * np.sin(2 * np.pi * f * 2.5 * T(.11)) * np.exp(-T(.11) / .018)
    return mix(.28, (0, b(230), 1), (.1, b(190), .85), (0, band(noise(.05, 4), 300, 1200) * edges(int(.05 * SR), .003, .04), .25))
@sound(-4)
def cook():      # into the pan, a shake, and the lid goes on
    d = 1.05; t = T(d); siz = high(noise(d, 5), 2600) * (np.exp(-t / .3) * edges(len(t), .02, .3)); crack = np.zeros(len(t)); r = R(6)
    for _ in range(45): i = int(r.uniform(.02, .8) * SR); crack[i] += r.uniform(-1, 1) * 9
    return mix(d, (0, siz, .3), (0, band(crack, 1800, 9000), .5), (.05, bubbles(.8, 7, 14, 240, 620), .3), (0, enamel(980, .07), .35), (.78, enamel(1450, .06, 8), .5), (.86, enamel(1450, .04, 9), .22))
@sound(-3)
def served():    # a happy customer
    return mix(1.2, (0, g(79), .8), (.09, g(84), .9), (.18, g(91), .7), (0, S.uke(60, .5, 1, None), .5), (.02, S.uke(67, .5, 1, None), .5))
@sound(-4)
def crack():     # ice, first tap
    r = R(8); y = mix(.35, *[(at, modes(.12, [(r.uniform(1700, 5200), .7, .012), (r.uniform(2500, 8000), .5, .007)], .8, 10 + i, (2500, 12000), .003), v) for i, (at, v) in enumerate([(0, 1), (.018, .6), (.045, .75), (.06, .3), (.11, .35), (.17, .18)])])
    return y + mix(.35, (0, np.sin(2 * np.pi * 160 * T(.1)) * np.exp(-T(.1) / .02), .7))
@sound(-3)
def smash():     # ice, broken through
    r = R(9); bits = [(r.uniform(0, .4) ** 1.4, modes(.2, [(r.uniform(2200, 7500), .7, r.uniform(.015, .05)), (r.uniform(3500, 9500), .4, .015)], .3, 30 + i), r.uniform(.15, .55)) for i in range(16)]
    return mix(.75, (0, high(noise(.12, 11), 1500) * np.exp(-T(.12) / .02), .6), (0, np.sin(2 * np.pi * 130 * T(.14)) * np.exp(-T(.14) / .03), .9), *bits, (.12, bubble(380, .12, 1.4), .8), (.24, bubble(600, .08), .4))
@sound(-9)
def leaves():    # a wet rustle
    r = R(12); d = .38; y = np.zeros(int(d * SR))
    for _ in range(26): L = int(r.uniform(.01, .04) * SR); i = int(r.beta(1.6, 2.4) * (len(y) - L)); y[i:i + L] += r.normal(size=L) * np.hanning(L) * r.uniform(.2, 1)
    return band(y, 1500, 8500) + mix(d, (0, sweep(d, 13, 900, 2200) * edges(int(d * SR), .06, .25), .3))
@sound(-6)
def horn():      # a passing boat, two notes a fourth apart, from round the bend
    d = 1.25; t = T(d); y = np.zeros(len(t)); k = np.arange(1, 15)
    for f, a in ((174.6, 1), (233.1, .9), (175.4, .5)): y += a * partials(f, t, k ** -.55 * np.exp(-((k * f - 700) / 1100) ** 2))
    y = np.tanh(y * .6) * edges(len(t), .07, .3); return y + .3 * np.convolve(y, S.room(.8), 'same')
@sound(-9)
def slosh():     # the tub tips
    d = .85; e = edges(int(d * SR), .22, .5); return mix(d, (0, sweep(d, 14, 380, 900, .8) * e, 1), (.12, sweep(.6, 15, 1300, 700, .6) * edges(int(.6 * SR), .15, .4), .3), (.15, bubbles(.65, 16, 9, 260, 620), .35))
@sound(-4)
def drain():     # out comes the plug: pop, swirl, glugs, last gurgle
    d = 2.0; parts = [(0, bubble(300, .09, 1.8), 1.3), (.06, sweep(1.8, 17, 1000, 330, .5) * edges(int(1.8 * SR), .15, .7), .5)]; at = .2; i = 0
    while at < 1.7: parts.append((at, bubble(210 + 9 * i + 60 * (i % 3), .13, .9), .85 - at * .2)); at += .17 - at * .045; i += 1
    return mix(d, *parts, (1.62, bubbles(.35, 18, 9, 500, 1100), .5))
@sound(-6)
def saucer():    # china set down on wood
    return mix(.8, (0, enamel(2350, .16, 19), .8), (.075, enamel(2390, .1, 20), .4), (.125, enamel(2370, .07, 21), .22), (0, wood(300, .15, .3), .6))
@sound(-4)
def ladle():     # a tin dip, then up through the water
    return mix(.75, (0, enamel(1250, .16, 22), .5), (.03, bubble(330, .13, 1.6), 1), (.13, bubble(520, .1, 1.3), .7), (.2, band(noise(.4, 23), 1500, 6000) * edges(int(.4 * SR), .02, .36), .07), (.26, bubble(900, .05, .7), .3), (.35, bubble(1150, .05, .7), .22), (.45, bubble(1000, .05, .7), .15))
@sound(-4)
def rinse():     # the board tipped back in
    return mix(1.1, (0, sweep(1.0, 24, 1500, 480, .9) * edges(int(1.0 * SR), .05, .75), .8), *[(.1 + i * .085, bubble(f, .12, 1.3), .9 - i * .08) for i, f in enumerate((360, 430, 310, 480, 390, 540))], (.4, bubbles(.6, 25, 9, 500, 1000), .3))
@sound(-6)
def back():      # time runs backwards for a moment
    d = .62; t = T(d); w = sweep(d, 26, 420, 2100, .5) * (t / d) ** 2 * edges(len(t), .01, .03)
    return mix(1.0, (0, w, .7), (.3, S.whistle(79, .12, 1, R(1)), .35), (.43, S.whistle(74, .12, 1, R(2)), .35), (.56, S.whistle(72, .25, 1, R(3)), .4), (.58, wood(520, .12, .4), .4))
@sound(-5)
def button():    # a coat button dropped in the tin
    return mix(.7, (0, enamel(2900, .05, 27), .7), (.07, enamel(3050, .045, 28), .5), (.12, enamel(2960, .04, 29), .3), (.03, g(91), .5), (.11, g(96), .5))
@sound(-9)
def tap():       # menus
    return wood(760, .09, .35, 5)
@sound(-5)
def full():      # the board is full: rueful, never scolding
    r = R(3); return mix(1.0, (0, S.bass(43, .3, 1, r), .7), (.24, S.bass(38, .7, 1, r), .8), (0, S.clarinet(67, .2, .8, r), .4), (.24, S.clarinet(62, .5, .7, r), .4), (.0, S.spoon(2, .8, r), .4), (.24, S.spoon(2, .8, r), .5))
@sound(-3)
def recipe():    # a page turns in the cookbook
    page = band(noise(.22, 31), 1200, 8000) * edges(int(.22 * SR), .1, .1) * (1 + .7 * np.sin(2 * np.pi * 38 * T(.22)))
    return mix(1.7, (0, page, .22), *[(.17 + i * .085, g(m), .7) for i, m in enumerate((72, 79, 84, 86, 91))], *[(.51 + .012 * i, S.uke(m, .6, 1, None), .4) for i, m in enumerate((60, 67, 72))])
@sound(-1)
def win():       # the whole band, one flourish
    r = R(4); q = .19; mel = [(0, .9, 67), (1, .9, 72), (2, .9, 76), (3, 1.4, 79), (4.5, .45, 76), (5, .9, 81), (6, .9, 83), (7, 4.2, 84)]
    p = [(b * q, S.clarinet(m, d * q, .9, r), .75) for b, d, m in mel] + [(b * q, g(m + 12), .28) for b, d, m in mel]
    for b, d, ch, lo in ((0, 1, (60, 64, 67), 36), (3, 1.4, (60, 65, 69), 41), (5, 1.6, (59, 62, 65), 43), (7, 4.2, (60, 64, 67), 36)):
        p += [(b * q, S.accordion(m, d * q, 1, r), .34) for m in ch] + [(b * q, S.bass(lo, d * q, 1, r), .75)] + [(b * q + .011 * j, S.uke(m + 12, .6, 1, r), .4) for j, m in enumerate(ch)]
    p += [(b * q, S.spoon(i % 2, 1, r), .4) for i, b in enumerate((0, 1, 2, 3, 4, 4.5, 5, 6, 6.33, 6.66, 7))] + [(9 * q, S.spoon(2, 1, r), .4), (10 * q, S.bass(36, .3, 1, r), .7), (10 * q, S.spoon(0, 1, r), .5)]
    y = mix(3.0, *p); return y + .16 * np.convolve(y, S.room(.7))[:len(y)]
@sound(-5)
def bell():      # the brass bell at the hatch
    return mix(1.3, (0, modes(1.3, [(1568, .8, .33), (1575, .5, .3), (3136, .5, .2), (4704, .3, .1), (784, .35, .4), (6500, .15, .05)], .4, 33), 1), (.13, modes(1.1, [(1568, .5, .3), (3136, .3, .16), (4704, .2, .08)], .3, 34), .6))
@sound(-3)
def hammer():    # three knocks on a plank
    k = lambda v, s: wood(250 + s * 8, .2, .9, 40 + s) * v; return mix(.75, (0, k(.8, 1), 1), (.2, k(.9, 2), 1), (.4, k(1, 0), 1), (0, enamel(3600, .02, 41), .2), (.2, enamel(3650, .02, 42), .2), (.4, enamel(3500, .025, 43), .25))
@sound(-5)
def lamp():      # a latch, a match, a warm glow
    return mix(1.6, (0, enamel(2700, .018, 44), .8), (.12, sweep(.45, 45, 2600, 700, .7) * edges(int(.45 * SR), .02, .4), .5), *[(.3 + .07 * i, S.whistle(m, .9, .7, R(5 + i)), .22) for i, m in enumerate((60, 67, 72, 79))], (.42, g(91), .35))
@sound(-7)
def tick():      # Rush, last five seconds
    return mix(.12, (0, modes(.1, [(2300, .8, .009), (3700, .4, .006), (1150, .4, .014)], .4, 46), 1))


# ---- the regulars, one small noise each, like felt toys that can talk --------------------------------------------
def voice(f, amps, noise_=0., seed=1):
    """A buzz that follows a pitch line, coloured by two soft formants."""
    n = len(f); ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(np.sin(ph * k) / k ** .7 for k in range(1, 26) if f.max() * k < 9000)
    return sum(a * band(y, c * .8, c * 1.25, 1) for c, a in amps) + noise_ * R(seed).normal(size=n)
def line(d, *pts): t = T(d); return np.interp(t / d, *zip(*pts))
@sound(-9)
def stilt():     # Mrs Stilt the heron: a short, refined honk
    one = lambda d, a, b: voice(line(d, (0, a), (.3, a * 1.12), (1, b)), ((900, 1), (2100, .8)), .02) * edges(int(d * SR), .015, .06)
    return mix(.5, (0, one(.13, 330, 300), .7), (.18, one(.24, 370, 290), 1))
@sound(-9)
def bram():      # Bram the frog: rib-bit
    def rib(d, a, b, rate): t = T(d); return voice(line(d, (0, a), (1, b)), ((600, 1), (1500, .7))) * (np.sin(np.pi * rate * t) ** 2) ** .8 * edges(len(t), .01, .04)
    return mix(.42, (0, rib(.13, 150, 190, 46), .8), (.17, rib(.19, 170, 290, 52), 1))
@sound(-10)
def teasel():    # Teasel the hedgehog: snuffle, snuffle, squeak
    sn = lambda s: band(noise(.08, s), 900, 3500, 1) * edges(int(.08 * SR), .03, .04); t = T(.1)
    return mix(.5, (0, sn(50), .5), (.11, sn(51), .6), (.25, np.sin(2 * np.pi * np.cumsum(line(.1, (0, 1150), (.5, 1600), (1, 1350))) / SR) * edges(len(t), .015, .05), .5))
@sound(-9)
def burdock():   # Burdock the badger: a pleased hrrmph
    d = .4; t = T(d); return voice(line(d, (0, 105), (.35, 135), (1, 88)), ((430, 1), (950, .6)), .015) * (1 + .35 * np.sin(2 * np.pi * 27 * t)) * edges(len(t), .05, .2)
@sound(-10)
def dawdle():    # Dawdle the snail: a slow, small ooh
    d = .55; f = line(d, (0, 480), (.4, 700), (1, 560)) * (1 + .012 * np.sin(2 * np.pi * 6 * T(d))); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + .2 * np.sin(2 * ph) + .08 * np.sin(3 * ph)) * edges(len(f), .09, .25)
