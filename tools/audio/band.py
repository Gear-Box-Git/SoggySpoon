"""Turns the written tunes into five players: who plays what, when, and how hard."""
import re
import numpy as np
import synth as S
from tunes import TUNES

STEMS = ['bass', 'spoons', 'accordion', 'clarinet', 'full']
PC = dict(c=0, d=2, e=4, f=5, g=7, a=9, b=11)
LEN = dict(e=.5, q=1., h=2., w=4., s=.25)
KINDS = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10)}


def note(tok):
    m = re.fullmatch(r'(?:([a-g])(#|b)?(\d)|r)([eqhws])(\.)?', tok)
    if not m: raise ValueError(tok)
    p = None if m[1] is None else 12 * (int(m[3]) + 1) + PC[m[1]] + {'#': 1, 'b': -1, None: 0}[m[2]]
    return p, LEN[m[4]] * (1.5 if m[5] else 1)


def chord(c):
    m = re.fullmatch(r'([A-G])(#|b)?(m7|m|7)?', c)
    r = (PC[m[1].lower()] + {'#': 1, 'b': -1, None: 0}[m[2]]) % 12
    return r, KINDS[m[3] or '']


class Score:
    def __init__(s, name):
        t = s.t = TUNES[name]; s.name = name; s.beats = t['beats']; s.mel = []; s.ch = []; s.sections = []
        bar = 0
        for part in t['form'].split():
            chords, mel = t['parts'][part]; chords = [c.split() for c in chords.split('|')]; bars = [b.split() for b in mel.split('|')]
            assert len(chords) == len(bars) == 8, (name, part, len(chords), len(bars))
            s.sections.append((part, bar))
            for c, b in zip(chords, bars):
                at = bar * s.beats
                for k, x in enumerate(c): s.ch.append((at + k * s.beats / len(c), s.beats / len(c), *chord(x)))
                for tok in b:
                    p, d = note(tok)
                    if p is not None: s.mel.append((at, d, p))
                    at += d
                assert abs(at - (bar + 1) * s.beats) < 1e-6, (name, part, bar, b, at)
                bar += 1
        s.bars = bar; s.total = bar * s.beats
        s.len = round(s.total * 60 / t['bpm'] * 100) * (S.SR // 100)      # a whole number of samples at 44.1 kHz too, or the join clicks
        s.secs = s.len / S.SR

    def at(s, beat):
        """Beats to seconds, with the swing leaning on every off beat."""
        i = np.floor(beat + 1e-9); f = beat - i; w = s.t['swing']
        return (i + (f * 2 * w if f <= .5 else w + (f - .5) * 2 * (1 - w))) * 60 / s.t['bpm']

    def chord_at(s, beat):
        beat %= s.total
        return next(c for c in s.ch if c[0] - 1e-6 <= beat < c[0] + c[1] - 1e-6)


def near(pc, to, lo, hi): return min((m for m in range(lo, hi + 1) if m % 12 == pc % 12), key=lambda m: abs(m - to))


def voicing(root, kind, prev):
    """Three close notes around middle C, moving as little as possible from the last chord."""
    pcs = [(root + k) % 12 for k in (kind if len(kind) == 3 else (kind[1], kind[2], kind[3]))]; best = None
    for base in range(53, 65):
        v = sorted(near(p, base + 5, base, base + 11) for p in pcs)
        cost = sum(abs(a - b) for a, b in zip(v, prev)) + .3 * abs(np.mean(v) - 61)
        if best is None or cost < best[0]: best = (cost, v)
    return best[1]


def arrange(name):
    s = Score(name); feel = s.t['feel']; B = s.beats; rng = np.random.default_rng(sum(map(ord, name)))
    ev = {k: [] for k in STEMS}
    hum = lambda ms=5: rng.normal(0, ms / 1000)
    add = lambda st, fn, beat, dur, vel, *a, ms=5, lag=0, **k: ev[st].append((fn, s.at(beat) + hum(ms) + lag, dur * 60 / s.t['bpm'], vel * rng.uniform(.92, 1.06), a, k))

    # Double bass: it opens every level alone, so it walks and answers rather than only marking time.
    prev = 40; plan = []
    for i, (b, d, r, kind) in enumerate(s.ch):
        nxt = s.ch[(i + 1) % len(s.ch)][2]; root = near(r, prev + (0 if i % 8 else -2), 31, 45); up = lambda k: root + k
        third, fifth = kind[1], 7 if root + 7 <= 50 else -5; goal = near(nxt, root, 31, 45); lead = goal + (-1 if goal > root else 1 if goal < root else -5 if root > 36 else 7)
        end = (i + 1) % 8 == 0
        if d < B: plan += [(b, 1, root, .95), (b + 1, 1, up(fifth) if nxt == r else lead, .75)]
        elif feel == 'waltz':
            if i % 2 == 0: plan += [(b, 2, root, .95), (b + 2, 1, up(fifth), .7)]
            else: plan += [(b, 1, root, .92), (b + 1, 1, up(third), .68), (b + 2, 1, lead if nxt != r else up(fifth), .74)]
        elif feel == 'jig':
            plan += [(b, 1.5, root, .95), (b + 1.5, 1, up(fifth), .8), (b + 2.5, .5, lead if nxt != r else up(third), .62)]
        elif feel == 'engine':
            for k, (n, v) in enumerate([(0, .95), (0, .5), (12 if root < 38 else 0, .7), (0, .5), (fifth, .85), (fifth, .45), (third, .66), (None, .6)]):
                plan.append((b + k / 2, .42, lead if n is None else up(n), v))
        elif feel == 'night':
            plan += [(b, 1.5, root, .9), (b + 1.5, .5, up(fifth), .6), (b + 2, 1, up(12) if root < 38 else up(third), .72), (b + 3, 1, lead, .66)]
        elif feel == 'stroll' or (feel == 'oompah' and i % 4 == 3) or end:
            plan += [(b, 1, root, .95), (b + 1, 1, up(third), .72), (b + 2, 1, up(fifth), .85)] + ([(b + 3, .5, up(third), .62), (b + 3.5, .5, lead, .66)] if end or i % 4 == 1 else [(b + 3, 1, lead, .72)])
        else: plan += [(b, 1.4, root, .95), (b + 2, 1, up(fifth), .84)] + ([(b + 3.5, .5, lead, .6)] if i % 2 else [])
        prev = root
    for b, d, m, v in plan: add('bass', 'bass', b, d * .94, v, m)

    # Wooden spoons.
    pat = dict(waltz=[(0, 2, .5), (1, 0, .8), (1.5, 1, .35), (2, 0, .7)], jig=[(0, 2, .75), (.5, 1, .35), (1, 0, .55), (1.5, 2, .8), (2, 1, .4), (2.5, 0, .6)],
               night=[(1, 0, .6), (2.5, 1, .3), (3, 0, .65), (3.5, 1, .32)], engine=[(0, 2, .7), (.5, 1, .38), (.75, 1, .32), (1, 0, .85), (1.5, 1, .4), (2, 2, .65), (2.5, 1, .38), (2.75, 1, .32), (3, 0, .85), (3.5, 1, .45)],
               stroll=[(0, 2, .4), (1, 0, .8), (1.5, 1, .38), (2, 2, .4), (3, 0, .8), (3.5, 1, .45)], oompah=[(0, 2, .55), (1, 0, .85), (1.5, 1, .45), (2, 2, .5), (2.5, 1, .35), (3, 0, .85), (3.5, 1, .5)])[feel]
    for bar in range(s.bars):
        fill = bar % 8 == 7 and feel != 'night'
        for b, k, v in pat:
            if fill and b >= B - 1: continue
            if v < .4 and rng.random() < .25: continue
            add('spoons', 'spoon', bar * B + b, 0, v, k, ms=4)
        if fill:                                         # a run down the fingers into the next eight bars
            n = 3 if feel == 'jig' else 4
            for j in range(n): add('spoons', 'spoon', bar * B + B - 1 + j / n, 0, .45 + .13 * j, j % 2, ms=2)

    # Accordion: chops on the off beats, longer breaths in the middle section.
    v3 = [57, 60, 64]
    for b, d, r, kind in s.ch:
        v3 = voicing(r, kind, v3); bar = int(b // B); part = [p for p, a in s.sections if a <= bar][-1]; long = feel == 'night' or part[0] in 'BC'
        hit = lambda at, dur, v, sw=False: [add('accordion', 'accordion', b + at, dur, v, m, ms=3, swell=sw) for m in v3]
        if long: hit(0, d * .97, .62, True)
        if feel == 'night': continue
        off = dict(waltz=[1, 2], jig=[1, 2.5], engine=[.5, 1.5, 2.5, 3.5])[feel] if feel in ('waltz', 'jig', 'engine') else [1, 3]
        for o in off:
            if o < d: hit(o, .3 if feel == 'engine' else .42, .5 if long else .8)
        if feel == 'stroll' and d == B and not long: hit(3.5, .3, .45)

    # Clarinet carries the tune, softly leaning on the first beat of each bar.
    last_end = -9; seen = set()
    for b, d, m in s.mel:
        strong = b % B < .01; sec = max(a for _, a in s.sections if a * B <= b + 1e-6); again = any(p[0] == 'A' and a < sec for p, a in s.sections) and [p for p, a in s.sections if a == sec][0][0] == 'A'
        slur = abs(b - last_end) < .01 and not strong
        if again and d >= 1.5 and (sec, int(b // B) // 4) not in seen:       # second time round, an ornament now and then
            seen.add((sec, int(b // B) // 4)); add('clarinet', 'clarinet', b, .11, .6, m + 2, ms=0, lag=-.075)
        add('clarinet', 'clarinet', b, d * (.97 if d < 2 else .93), .92 if strong else .8 if b % 1 < .01 else .7, m, ms=4, slur=slur); last_end = b + d
    # The full band: ukulele, bells, a whistle in harmony and something to shake.
    for bar in range(s.bars):
        at = bar * B
        strum = dict(waltz=[(0, .9), (1, .6), (1.5, .4), (2, .65)], jig=[(0, .9), (1, .5), (1.5, .8), (2.5, .5)], night=[(0, .8), (2, .6), (3.5, .4)])[feel] if feel in ('waltz', 'jig', 'night') else [(0, .85), (1, .65), (1.5, .45), (2.5, .5), (3, .7), (3.5, .45)]
        for b, v in strum:
            _, _, r, kind = s.chord_at(at + b); notes = sorted(near(r + k, 66, 60, 74) for k in kind)
            for j, m in enumerate(notes if b % 1 < .01 else notes[::-1]): add('full', 'uke', at + b, 1.1, v * .62, m, ms=1, lag=j * .011)
        for k in range(int(B * 2)): add('full', 'shaker', at + k / 2, 0, .5 if k % 2 else .8, ms=3)
        for b in ([1] if B == 3 else [1, 3]): add('full', 'tambourine', at + b, 0, .5 if feel != 'night' else .2, ms=3)
    for b, d, m in s.mel:
        _, _, r, kind = s.chord_at(b); tones = {(r + k) % 12 for k in kind}
        if d >= 1:
            h = next((m - k for k in range(3, 10) if (m - k) % 12 in tones), m - 12); add('full', 'whistle', b, d * .92, .62, h + (12 if h < 60 else 0), ms=5)
        if b % 1 < .01 and m % 12 in tones: add('full', 'glock', b, 0, .6 if b % B < .01 else .42, m + 12, ms=3)
    return s, ev


FX = dict(bass=dict(wet=.07, eq=((120, 3, .6), (420, 4, .7), (900, 5, .6))), spoons=dict(wet=.16), accordion=dict(wet=.16, eq=((1500, 3, .8), (200, -4, .6))),
          clarinet=dict(wet=.22, eq=((1300, 2, .7),)), full=dict(wet=.2, eq=((3000, -2, .8),)))


def render(name):
    s, ev = arrange(name); out = {}
    for st in STEMS:
        buf = np.zeros(s.len); rng = np.random.default_rng(len(name) * 31 + STEMS.index(st))
        for fn, at, dur, vel, a, k in ev[st]:
            f = getattr(S, fn)
            y = f(*a, vel, rng) if fn in ('spoon', 'shaker', 'tambourine') else f(a[0], dur, vel, rng, **k)
            S.put(buf, y, at)
        fx = dict(FX[st]); fx['secs'] = .9 if name in ('lock', 'tunnel') else .55
        if name in ('lock', 'tunnel'): fx['wet'] *= 1.7
        out[st] = S.loop_fx(buf, **fx)
    return s, out
