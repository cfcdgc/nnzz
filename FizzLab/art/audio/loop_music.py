"""Make generated music tracks (tools/make-music.js) loop without a seam: trim silence, crossfade the last
3 seconds into the first 3, level, write 112 kbps MP3. Runs in Blender's Python:
    blender --background --factory-startup --python loop_music.py -- <raw_dir> <out_dir>"""
import sys, os, glob
import numpy as np
import aud

SR = 44100
argv = sys.argv[sys.argv.index('--') + 1:]
RAW, OUT = os.path.abspath(argv[0]), os.path.abspath(argv[1])
for f in sorted(glob.glob(os.path.join(RAW, 'music_*.mp3'))):
    x = np.asarray(aud.Sound(f).resample(SR, False).data(), dtype=np.float64)
    if x.ndim == 1:
        x = np.repeat(x[:, None], 2, axis=1)
    mag = np.abs(x).max(axis=1)
    on = np.nonzero(mag > mag.max() * 10 ** (-45 / 20))[0]
    x = x[on[0]:on[-1] + 1]
    F = 3 * SR
    t = np.linspace(0, np.pi / 2, F)[:, None]
    head = x[:F] * np.sin(t) + x[-F:] * np.cos(t)        # equal-power: the end of the track melts into its start
    y = np.concatenate([head, x[F:-F]])
    p = (y ** 2).mean(axis=1)
    w = 3 * SR
    c = np.concatenate([[0], np.cumsum(p)])
    loud = np.sqrt(np.median((c[w:] - c[:-w])[::SR] / w))
    y *= min(10 ** (-15 / 20) / loud, 10 ** (-1.5 / 20) / np.abs(y).max())
    name = os.path.basename(f)
    aud.Sound.buffer(np.ascontiguousarray(y.astype(np.float32)), SR).write(os.path.join(OUT, name), rate=SR, channels=aud.CHANNELS_STEREO,
        format=aud.FORMAT_FLOAT32, container=aud.CONTAINER_MP3, codec=aud.CODEC_MP3, bitrate=112000)
    print('LOOPED', name, f'{len(y) / SR:.1f}s', f'peak {20 * np.log10(np.abs(y).max()):.1f} dB')
