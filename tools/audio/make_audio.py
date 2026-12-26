"""Makes every sound in the game: `npm run audio`. Needs python3 with numpy and scipy, and ffmpeg with libvorbis and libopus.

    python3 tools/audio/make_audio.py            everything
    python3 tools/audio/make_audio.py wharf sfx   one tune, or only the effects
Also writes src/audio/tunes.ts, which tells the player each tune's length, beat and key.
"""
import json, pathlib, re, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy import signal
from scipy.io import wavfile
import band, sfx, synth as S
from tunes import TUNES

ROOT = pathlib.Path(__file__).resolve().parents[2]; OUT = ROOT / 'assets/audio'
PAD = .08          # spare sound on both sides of a loop, so the player can loop well inside the file
MIX = dict(bass=-20, spoons=-29, accordion=-27, clarinet=-20.5, full=-25)       # loudness of each player, LUFS
RATE = dict(bass=20, spoons=16, accordion=24, clarinet=26, full=28)              # Opus, kilobits a second


def loudness(y):
    with tempfile.NamedTemporaryFile(suffix='.wav') as f:
        wavfile.write(f.name, S.SR, y.astype(np.float32))
        e = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f.name, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', e)[-1])


def write(path, y, *codec):
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(S.SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact',
                    '-c:a', *codec, str(path)], input=y.astype('<f4').tobytes(), check=True)


def tune(name):
    s, stems = band.render(name); p = int(PAD * S.SR); out = {}
    for k, y in stems.items():
        y = y * 10 ** ((MIX[k] - loudness(y)) / 20); pk = np.abs(y).max()
        if pk > .89: y = np.tanh(y / .89 * 1.05) * .89 if pk < 1.3 else y * .89 / pk
        out[k] = y; write(OUT / 'music' / f'{name}-{k}.ogg', np.concatenate([y[-p:], y, y[:p]]), 'libopus', '-b:a', f'{RATE[k]}k', '-vbr', 'constrained', '-application', 'audio')
    return name, s.secs, 60 / TUNES[name]['bpm'], TUNES[name]['key'], float(np.abs(sum(out.values())).max()), loudness(sum(out.values()))


def effect(name):
    f, level = sfx.SOUNDS[name]; y = f(); n = len(y); y = y - y.mean() * edges_ok(n)
    # Felt loudness: the strongest tenth of a second, ignoring what a phone speaker cannot play.
    h = S.high(y, 250); e = np.sqrt(signal.fftconvolve(h ** 2, np.ones(4800) / 4800).max()); y = y * 10 ** ((level - 11) / 20) / e
    pk = np.abs(y).max(); y = np.tanh(y / .92) * .92 if pk > .7 else y
    y[-480:] *= np.linspace(1, 0, 480); write(OUT / 'sfx' / f'{name}.ogg', y, 'libvorbis', '-q:a', '3'); return name, n / S.SR, pk


def edges_ok(n): return S.edges(n, .002, .01)


if __name__ == '__main__':
    want = sys.argv[1:]; tunes = [t for t in TUNES if not want or t in want]
    with ProcessPoolExecutor() as ex:
        info = list(ex.map(tune, tunes))
        if not want or 'sfx' in want:
            for n, d, pk in ex.map(effect, sfx.SOUNDS): print(f'{n:9} {d:5.2f}s  peak before limiting {pk:.2f}')
    for i in info: print('{:9} {:5.1f}s  peak of all five {:.2f}  {:.1f} LUFS'.format(i[0], i[1], i[4], i[5]))
    if not want:
        rows = '\n'.join(f"  {n}: {{ secs: {round(s, 9)}, beat: {round(b, 6)}, key: {(k + 5) % 12 - 5} }},   // {json.dumps(TUNES[n]['title'])[1:-1]}" for n, s, b, k, *_ in info)
        (ROOT / 'src/audio/tunes.ts').write_text(f'''/** Written by tools/audio/make_audio.py. Lengths and beats in seconds; key in half steps from C. */
export const PAD = {PAD};
export const TUNE = {{
{rows}
}} as const;
export type Tune = keyof typeof TUNE;
''')
    print('total', round(sum(f.stat().st_size for f in OUT.rglob('*.ogg')) / 1e6, 2), 'MB')
