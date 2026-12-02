"""Genie Loophole (BG28) ambience bed amb_lamp, built in code (0 credits).
Two ElevenLabs takes failed: the first was a 90 Hz hum (99 % of the energy under 150 Hz, no crackle), the second came back
at -68 dB RMS (silence). This builds the bed the brief asks for: a very quiet warm room tone inside a brass vessel and a lamp
wick that crackles now and then, with next to no energy above 4 kHz and no steady hiss.
Everything is circular over exactly 15 s (noise shaped in the FFT domain, partials with whole cycles, crackles wrapped), so
the loop has no seam.   python art/ses/amb_lamp_sentez.py  ->  art/ses/ham/amb_lamp.wav (48 kHz stereo)"""
import os, wave
import numpy as np

SR, SEC = 48000, 15.0
N = int(SR * SEC)
rng = np.random.default_rng(2812)
f = np.fft.rfftfreq(N, 1 / SR)


def shaped_noise(lo, hi, tilt):
    """circular noise with energy only between lo and hi Hz, spectral tilt in dB/octave, smooth 4th order edges"""
    spec = (rng.standard_normal(len(f)) + 1j * rng.standard_normal(len(f)))
    ff = np.maximum(f, 1.0)
    g = (ff / 200.0) ** (tilt / 6.02)
    g *= 1 / (1 + (lo / ff) ** 8) * 1 / (1 + (ff / hi) ** 8)
    x = np.fft.irfft(spec * g, N)
    return x / np.sqrt(np.mean(x ** 2))


def lowpass(x, hi):
    X = np.fft.rfft(x)
    X *= 1 / (1 + (np.maximum(f, 1.0) / hi) ** 10)
    return np.fft.irfft(X, N)


t = np.arange(N) / SR
out = np.zeros((2, N))
# 1. warm room tone: band 140-2400 Hz, falling 4.5 dB/octave, slow breathing level (two whole LFO cycles over 15 s)
breath = 1 + 0.18 * np.sin(2 * np.pi * (2 / SEC) * t) + 0.08 * np.sin(2 * np.pi * (5 / SEC) * t + 1.3)
for ch in range(2):
    out[ch] += 0.020 * shaped_noise(140, 2400, -4.5) * breath
# 2. the brass vessel resonating: soft partials (whole cycles in 15 s: k/15 Hz), slowly beating, mostly above 150 Hz
for fr, a, ph in [(165.0, 0.0040, 0.0), (220.0, 0.0055, 1.1), (330.0, 0.0030, 2.0), (441.0, 0.0018, 0.4), (662.0, 0.0008, 2.7)]:
    beat = 1 + 0.35 * np.sin(2 * np.pi * (3 / SEC) * t + ph)
    for ch in range(2):
        out[ch] += a * beat * np.sin(2 * np.pi * fr * t + ph + 0.3 * ch)
# 3. the wick: sparse crackles (short decaying bursts, band 350-2600 Hz), sometimes a small cluster of pops
crack = np.zeros((2, N))
starts = [14.744]                                          # one crackle where the master's crossfade puts the loop seam (14.75 s)
pos = rng.uniform(0.2, 0.6)
while pos < SEC - 0.05:
    starts.append(pos)
    if rng.random() < 0.25:                                   # a cluster of 2-4 small pops
        for _ in range(rng.integers(1, 4)):
            starts.append(pos + rng.uniform(0.02, 0.14))
    pos += rng.uniform(0.35, 1.6)
for s0 in starts:
    L = int(SR * rng.uniform(0.004, 0.018))
    burst = rng.standard_normal(L) * np.exp(-np.arange(L) / (L / rng.uniform(3.0, 6.0)))
    burst *= rng.uniform(0.25, 1.0)
    pan = rng.uniform(-0.6, 0.6)
    i0 = int(s0 * SR)
    idx = (i0 + np.arange(L)) % N                            # wrapped: the loop stays seamless
    crack[0, idx] += burst * (1 - pan) * 0.5
    crack[1, idx] += burst * (1 + pan) * 0.5
Cb = np.fft.rfft(crack, axis=1)
ff = np.maximum(f, 1.0)
Cb *= 1 / (1 + (350 / ff) ** 6) * 1 / (1 + (ff / 2600) ** 8)
crack = np.fft.irfft(Cb, N, axis=1)
crack *= 0.09 / (np.max(np.abs(crack)) + 1e-12)
out += crack
# 4. everything under 3.4 kHz (the brief: little energy above 4 kHz, no hiss)
for ch in range(2):
    out[ch] = lowpass(out[ch], 3400)
out *= 0.5 / np.max(np.abs(out))                               # raw at -6 dBFS peak; the master sets the level
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ham', 'amb_lamp.wav')
pcm = (np.clip(out.T, -1, 1) * 32767).astype('<i2')
with wave.open(dst, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
S = np.abs(np.fft.rfft(out.mean(0))) ** 2
band = lambda a, b: S[(f >= a) & (f < b)].sum() / S.sum()
print('amb_lamp.wav %.1f s, crackles %d, <150 %.3f 150-300 %.3f 300-2k %.3f 2-4k %.3f >4k %.5f' % (SEC, len(starts), band(0, 150), band(150, 300), band(300, 2000), band(2000, 4000), band(4000, SR / 2)))
