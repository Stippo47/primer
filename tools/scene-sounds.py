"""Copies the scenes' picked library sounds into sounds/, levelled beside the voice, the whooshes softened and
stretched, and prints each file's measures for KINDS in js/sfx.js.

    python tools/scene-sounds.py [--ffmpeg ffmpeg] [--dry]

The picks are the designer's, by ear (2026-11-19, docs/DECISIONS.md "library sounds picked"); the files come
from sounds/library/candidates/ (CC0, sources in sounds/library/SOURCES.md) and keep their names there.

Level. Every file is set so its loudest 50 ms sits at LEVEL dBFS: 15 dB under the narrators' voice peaks (the
90th percentile of their 50 ms loudness is about -9 dBFS in all four), the middle of the 13 to 17 dB the second
study measured (docs/research/kurzgesagt-study-2.md, 2.5). The level is in the file: a phone ignores a player's
volume.

Whooshes, softened (asked for: "soften them a bit and maybe extend the duration when needed"):
  - a gentle low-pass (two poles at 5.2 kHz) and a high shelf 4 dB down above 2.5 kHz, so the hiss on top
    goes and the body of the rush stays;
  - a slower attack: the gain rises along an eased curve ((t/T)^1.6) from nothing to full over the first 90%
    of the time to the sound's loudest moment, so it swells in rather than starting on a rush;
  - three lengths of each: as recorded, 1.5 times as long and twice as long (-long, -longer), stretched with
    ffmpeg's atempo (0.667 and 0.5), which slows a sound without changing its pitch. A scene picks the length
    whose body (the time it's within 10 dB of its loudest) is closest to its move (js/sfx.js, takeFor).
Everything else is only levelled. Each file is mono AAC, 44.1 kHz, 96 kbps, faded 5 ms at both ends.
"""
import argparse
import json
import pathlib
import shutil
import subprocess
import sys
import wave

import numpy as np

RATE = 44100
LEVEL = -24.0          # dBFS, the loudest 50 ms of every file
BODY_DB = 10.0         # a whoosh's body: the time it's within this many dB of its loudest 20 ms
HERE = pathlib.Path(__file__).resolve().parent.parent
CAND = HERE / 'sounds' / 'library' / 'candidates'
OUT = HERE / 'sounds'

# kind -> the candidates' numbers picked for it
PICKS = {
    'whoosh': [1, 6, 7, 8],
    'cut': [1, 2],
    'swell': [1],
    'pop': [1, 3, 4],
    'chime': [1, 7],
    'wind': [1, 2, 4],
    'wind-eerie': [2, 5],      # wind 2 and 5, kept for creepier moments
    'fizz': [4],
    'rumble': [1, 2, 3, 4, 5, 7, 8, 9],
}
FILE_KIND = {'wind-eerie': 'wind'}   # where a kind's candidates are filed
SOFTEN = 'lowpass=f=5200:p=2,highshelf=f=2500:g=-4:t=q:w=0.7'
LENGTHS = [('', 1.0), ('-long', 1.5), ('-longer', 2.0)]


def decode(ffmpeg, path, af=None):
    cmd = [ffmpeg, '-hide_banner', '-loglevel', 'error', '-i', str(path)]
    if af:
        cmd += ['-af', af]
    cmd += ['-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-']
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32).astype(np.float64)


def rms(x, ms):
    n = max(1, int(RATE * ms / 1000))
    if len(x) <= n:
        return np.array([np.sqrt(np.mean(x ** 2))]), n
    c = np.cumsum(np.concatenate([[0.0], x ** 2]))
    return np.sqrt(np.maximum(0, (c[n:] - c[:-n]) / n)), n


def db(v):
    return float(20 * np.log10(max(float(v), 1e-9)))


def measures(x):
    """peak: when its loudest 20 ms is (s); len: how long it's within BODY_DB of that (s); loud: its loudest 50 ms (dBFS)."""
    r20, n20 = rms(x, 20)
    k = int(np.argmax(r20))
    above = np.nonzero(r20 >= r20[k] * 10 ** (-BODY_DB / 20))[0]
    r50, _ = rms(x, 50)
    return {'peak': round((k + n20 / 2) / RATE, 3), 'len': round((above[-1] - above[0] + n20) / RATE, 3),
            'loud': round(db(r50.max()), 1), 'top': round(db(np.abs(x).max()), 1), 'dur': round(len(x) / RATE, 3)}


def slow_attack(x):
    m = measures(x)
    t_end = 0.9 * m['peak']
    n = int(t_end * RATE)
    if n > 8:
        x = x.copy()
        x[:n] *= (np.arange(n) / n) ** 1.6
    return x


def edges(x, ms=5):
    n = int(RATE * ms / 1000)
    x = x.copy()
    ramp = np.linspace(0, 1, n)
    x[:n] *= ramp
    x[-n:] *= ramp[::-1]
    return x


def level(x):
    r50, _ = rms(x, 50)
    return x * 10 ** ((LEVEL - db(r50.max())) / 20)


def write(ffmpeg, x, m4a):
    wav = m4a.with_suffix('.wav')
    with wave.open(str(wav), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run([ffmpeg, '-hide_banner', '-loglevel', 'error', '-y', '-i', str(wav), '-ac', '1', '-ar', str(RATE), '-c:a', 'aac', '-b:a', '96k',
                    '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', str(m4a)], check=True)
    wav.unlink()


def candidate(kind, n):
    found = sorted(CAND.glob(f'{FILE_KIND.get(kind, kind)}-{n}-*.m4a'))
    if len(found) != 1:
        sys.exit(f'no single candidate {FILE_KIND.get(kind, kind)}-{n}')
    return found[0]


def main():
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--ffmpeg', default='ffmpeg')
    ap.add_argument('--dry', action='store_true', help="measure only, write nothing")
    a = ap.parse_args()
    if not shutil.which(a.ffmpeg) and not pathlib.Path(a.ffmpeg).exists():
        sys.exit('scene-sounds needs ffmpeg on PATH, or --ffmpeg.')
    table, made = {}, {}
    for kind, nums in PICKS.items():
        table[kind] = []
        for n in nums:
            src = candidate(kind, n)
            takes = LENGTHS if kind == 'whoosh' else [('', 1.0)]
            entry = None
            for suffix, stretch in takes:
                name = src.stem + suffix
                if name not in made:
                    af = ','.join(filter(None, [f'atempo={1 / stretch:.4f}' if stretch != 1 else '', SOFTEN if kind == 'whoosh' else '']))
                    x = decode(a.ffmpeg, src, af or None)
                    if kind == 'whoosh':
                        x = slow_attack(x)
                    x = level(edges(x))
                    m4a = OUT / f'{name}.m4a'
                    if not a.dry:
                        write(a.ffmpeg, x, m4a)
                        x = decode(a.ffmpeg, m4a)   # measured as it will play
                    made[name] = measures(x)
                m = made[name]
                take = {'file': name, 'peak': m['peak'], 'len': m['len']}
                if entry is None:
                    entry = take
                else:
                    entry.setdefault('long', []).append(take)
            table[kind].append(entry)
    for name, m in made.items():
        print(f'{name:32} peak {m["peak"]:6.3f} s  body {m["len"]:6.3f} s  of {m["dur"]:6.3f} s  loudest {m["loud"]:6.1f} dBFS  top {m["top"]:6.1f} dBFS', file=sys.stderr)
    print(json.dumps(table))


if __name__ == '__main__':
    main()
