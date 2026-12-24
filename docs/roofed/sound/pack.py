"""Puts the short MP3 files end to end in hits.bin and prints the PACK list for sound.js.

  python cut_audio.py <recordings> <instruments> <songs> wav   (needs numpy and scipy)
  powershell -File encode.ps1 wav mp3      (Windows, uses its own encoder)
  python pack.py mp3 ../../../public/games/roofed/audio

The sounds of a first rally come first, so they are ready while the rest still loads.
"""
import pathlib, shutil, sys
src, out = map(pathlib.Path, sys.argv[1:3])
first = ['note', 'tap', 'whistle-1', 'spike-1', 'spike-2', 'smash-1', 'serve-1', 'set-1', 'set-2', 'pass-1', 'pass-2', 'floor-1', 'jump-1', 'land-1', 'cheer-1']
loops = [f for f in sorted(src.glob('*.mp3')) if f.stem.startswith(('amb-', 'song-'))]
short = first + [f.stem for f in sorted(src.glob('*.mp3')) if f.stem not in first and f not in loops]
data = [(n, (src / f'{n}.mp3').read_bytes()) for n in short]
(out / 'hits.bin').write_bytes(b''.join(d for _, d in data))
for f in loops: shutil.copy(f, out / f.name)
print("const PACK = '" + ', '.join(f'{n} {len(d)}' for n, d in data) + "'")
