"""Run python3 scripts/mix-intro.py after editing app/intro.json. Requires FFmpeg."""
from array import array
import json
from pathlib import Path
import subprocess
import wave

root = Path(__file__).resolve().parents[1]
cue = json.loads((root / 'app/intro.json').read_text())
rate = 32000
skill_span = 5 * cue['skillDuration']
mix = [0.] * round((cue['skills'] + skill_span) * rate)


def read(name):
    return array('f', subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', str(root / 'sfx' / name),
        '-ar', str(rate), '-ac', '1', '-f', 'f32le', '-'
    ]))


def layer(source, start, offset, length, gain, fade, speed=1):
    first = round(rate * start)
    count = min(round(length * rate), len(mix) - first)
    for i in range(count):
        pos = round(offset * rate + i * speed)
        if pos >= len(source):
            break
        envelope = min(1, i / (.006 * rate), (count - i) / (fade * rate))
        mix[first + i] += source[pos] * gain * envelope


slap = read('Comic Whip Slap.mp3')
for i in range(1, 10):
    layer(slap, i * cue['letter'] - .04, .1, cue['letter'], .5, .145)

# Whoosh peaks at 485 ms in the source. Place that peak just after each movement starts.
whoosh = read('soundreality-whoosh-velocity-383019.mp3')
for key, gain, speed in [
    ('sweep', .18, 1.3), ('editor', .32, 1.15), ('ampersand', .14, 1.65),
    ('storyteller', .34, 1.05), ('portrait', .42, .8), ('greeting', .18, 1.4),
    ('name', .31, 1.1),
]:
    speed *= 1.25 if key == 'sweep' else 1.4
    layer(whoosh, cue[key], .30, .64 / speed, gain, .12, speed)

# The three ascending pops land on 0+, 1+ and 2+.
pop = read('music-1s-a87263e43a75.wav')
for index, speed in enumerate((.72, .91, 1.16)):
    at = cue['countStart'] + index * cue['countStep']
    layer(pop, at - .015 / speed, .015, .11 / speed, .85, .018, speed)

# Camera shutter: first tick at 215 ms, closing click at 490 ms.
shutter = read('music-1s-c6bb637e67a0.wav')
speed = (.490 - .215) / (cue['summaryLock'] - cue['summary'])
layer(shutter, cue['summary'] - .025 / speed, .19, .425 / speed, 1.45, .05, speed)

# A single continuous chime spans the five staggered stars.
layer(read('Magic Shimmer Chime.mp3'), cue['skills'], .09, skill_span, 5, .10)
peak = max(map(abs, mix))
assert peak < 1, f'Mix clips at {peak}'
with wave.open(str(root / 'public/sfx/portfolio.wav'), 'wb') as output:
    output.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
    output.writeframes(bytes(2 * round(rate * cue['audioLead'])))
    output.writeframes(array('h', (round(x * 32767) for x in mix)).tobytes())
print(f'{len(mix)/rate:.2f}s, peak {peak:.3f}')

# Serve the exact same PCM samples in a smaller lossless stream.
subprocess.run([
    'ffmpeg', '-y', '-v', 'error', '-i', str(root / 'public/sfx/portfolio.wav'),
    '-c:a', 'flac', '-compression_level', '12', '-map_metadata', '-1',
    str(root / 'public/sfx/portfolio.flac')
], check=True)
