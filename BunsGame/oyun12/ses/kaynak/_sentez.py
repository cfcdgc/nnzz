# Code-synthesised takes (4 Dec, chef: close the take-count reds without credits): one more take for finger_tap
# (fingernail on brass) and counter_reset (counter wheel ratchet + stop). Written as raw takes into ham/ so the master
# gates and levels them like any generated take.   python ses/kaynak/_sentez.py
import os, subprocess, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); HAM = os.path.join(HERE, 'ham'); SR = 48000
rng = np.random.default_rng(36)

def bp_noise(n, lo, hi):
    x = rng.standard_normal(n); X = np.fft.rfft(x); f = np.fft.rfftfreq(n, 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, n)

def mode(freq, dur, decay, amp, phase=0.0):
    t = np.arange(int(dur * SR)) / SR
    return amp * np.sin(2 * np.pi * freq * t + phase) * np.exp(-t / decay)

def place(buf, x, at):
    i = int(at * SR); buf[i:i + len(x)] += x[:max(0, len(buf) - i)]

def tap(buf, at, scale=1.0):
    click = bp_noise(int(0.004 * SR), 1800, 7000) * np.exp(-np.arange(int(0.004 * SR)) / (0.0008 * SR))
    place(buf, 0.9 * scale * click / (np.abs(click).max() + 1e-9), at)
    for fr, dc, a in ((1180, 0.09, 0.35), (2830, 0.06, 0.28), (4410, 0.035, 0.16), (6120, 0.02, 0.08)):  # small brass plate modes
        place(buf, mode(fr * (1 + rng.uniform(-0.01, 0.01)), 0.3, dc, a * scale, rng.uniform(0, 6.28)), at)
    place(buf, mode(240, 0.08, 0.018, 0.35 * scale), at)                                                 # finger body

def finger_tap():
    b = np.zeros(int(0.34 * SR)); tap(b, 0.0, 1.0); tap(b, 0.085, 0.7)                                  # two quick taps
    return b

def counter_reset():
    b = np.zeros(int(0.42 * SR))
    for k, at in enumerate((0.0, 0.038, 0.074, 0.108, 0.140)):                                          # ratchet pawl clicks
        n = int(0.006 * SR); c = bp_noise(n, 1500, 5000) * np.exp(-np.arange(n) / (0.0012 * SR))
        place(b, (0.55 + 0.08 * k) * c / (np.abs(c).max() + 1e-9), at)
        place(b, mode(1900 + 120 * k, 0.05, 0.012, 0.18), at)
    n = int(0.012 * SR); c = bp_noise(n, 600, 4500) * np.exp(-np.arange(n) / (0.003 * SR))             # wheel stops: clack
    place(b, 0.9 * c / (np.abs(c).max() + 1e-9), 0.19)
    place(b, mode(320, 0.12, 0.03, 0.45), 0.19); place(b, mode(1450, 0.15, 0.04, 0.22), 0.19)
    return b

def write(name, x):
    x = x / (np.abs(x).max() + 1e-9) * 0.7
    wav = os.path.join(HAM, name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-q:a', '2', os.path.join(HAM, name + '.mp3')], check=True)
    os.remove(wav); print('synth', name + '.mp3')

write('finger_tap_3', finger_tap())
write('counter_reset_3', counter_reset())
