"""Contrary Cards: the card sounds Starchasers doesn't have, synthesised from scratch (numpy only, no samples).

Run: python3 scripts/audio/card_sfx.py OUTDIR  ->  OUTDIR/<name>.wav (44.1 kHz mono)
Then scripts/audio/build.sh encodes them with the Starchasers sounds into public/audio/.
Bells sit on the Starchasers motif notes (D E F# A B, D major) so they agree with its music.
"""
import numpy as np, os, sys, wave

SR = 44100
rng = np.random.default_rng(7)
N = lambda m: 440 * 2 ** ((m - 69) / 12)


def T(d): return np.arange(int(SR * d)) / SR


def band(x, lo, hi):
    """Brick-ish band filter in the frequency domain with soft edges."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))


def room(x, wet=.25, decay=1.1):
    """Convolution with a short dark noise tail: a soft room, nothing metallic."""
    ir_t = T(decay)
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 6 / decay)
    ir = band(ir, 200, 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    n = len(x) + len(ir)
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)
    return np.concatenate([x, np.zeros(len(ir))]) * (1 - wet) + y * wet * 3


def env(n, a=.005, dec=.2):
    t = np.arange(n) / SR
    return np.clip(t / a, 0, 1) * np.exp(-np.maximum(t - a, 0) / dec)


def bell(m, d=1.6, v=1.0):
    """A soft glass bell: a few inharmonic partials, quick attack, long decay."""
    t = T(d)
    f = N(m)
    x = np.zeros_like(t)
    for ratio, amp, dec in ((1, 1, .9), (2.0, .35, .5), (2.76, .18, .3), (4.07, .08, .18), (.5, .2, 1.2)):
        x += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / (dec * d / 1.6))
    return v * x * np.clip(t / .004, 0, 1)


def swish(d, lo, hi, peak=.4, v=1.0):
    """Paper on felt: band noise that swells and falls."""
    t = T(d)
    n = band(rng.standard_normal(len(t)), lo, hi)
    n /= np.max(np.abs(n)) + 1e-9
    u = t / d
    e = (u / peak) ** 2 * (u < peak) + np.exp(-(u - peak) / (1 - peak) * 4) * (u >= peak)
    return v * n * e


def thump(d=.14, f0=140, f1=55, v=1.0):
    t = T(d)
    f = f0 * (f1 / f0) ** (t / d)
    return v * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), .002, d / 3)


def mix(*parts):
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        out[:len(p)] += p
    return out


def at(x, sec):
    return np.concatenate([np.zeros(int(SR * sec)), x])


def save(out, name, x, peak=.8):
    x = x - np.mean(x)
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    fade = min(len(x), int(SR * .01))
    x[-fade:] *= np.linspace(1, 0, fade)
    with wave.open(os.path.join(out, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype('<i2').tobytes())


def main(out):
    os.makedirs(out, exist_ok=True)
    # draw: a card slides off the deck into the hand
    save(out, 'card_draw', room(swish(.22, 1800, 7000, .35), .12, .4), .55)
    # play: the card lands on the mat (soft thump under a short slide)
    save(out, 'card_play', room(mix(swish(.12, 1500, 6000, .6, .7), at(thump(), .09)), .15, .5), .7)
    # flip: one Fate card turned over in a fight, short so a run of flips stays crisp
    save(out, 'card_flip', mix(swish(.07, 2500, 9000, .3), at(thump(.05, 400, 200, .25), .045)), .5)
    # chant: a Word joins the Chant; first, second, third Word climb D, F#, A
    for i, m in enumerate((74, 78, 81)):
        save(out, f'chant_{i + 1}', room(mix(bell(m, 1.8), at(bell(m + 12, 1.2, .25), .02)), .3, 1.4), .5)
    # essence: something reaches the Essence: a quick rising run on the motif into a held shimmer
    run = [62, 64, 66, 69, 74, 76, 78, 81]
    parts = [at(bell(m, 1.4, .6 + .05 * i), .055 * i) for i, m in enumerate(run)]
    parts.append(at(swish(1.0, 3000, 12000, .2, .25), .0))
    save(out, 'essence', room(mix(*parts), .35, 1.6), .6)
    # value: a Value turns face up: a low bell and its fifth, plainly
    save(out, 'value', room(mix(bell(62, 2.2), at(bell(69, 2.0, .6), .12), thump(.2, 90, 45, .5)), .35, 1.6), .6)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'out')
