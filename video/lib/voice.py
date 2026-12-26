"""Step 1. Narration: one Kokoro recording per line. The lengths set the timing of everything else."""
import hashlib, json, subprocess
import numpy as np, soundfile as sf
from .common import CACHE, VIDEO
RATE = 24000

def make(s, work):
    pron = json.loads((VIDEO / 'pronunciations.json').read_text()); voice, speed = s.get('voice', 'bm_george'), s.get('speed', 1.1)
    k = None; parts = [np.zeros(int(.25 * RATE), np.float32)]; lines = []; t = .25
    (work / 'voice').mkdir(exist_ok=True)
    for i, l in enumerate(s['lines']):
        say = l['say']
        for a, b in pron['words'].items(): say = say.replace(a, b)
        key = hashlib.sha256(json.dumps([say, voice, speed, pron['phonemes']]).encode()).hexdigest()[:16]; f = work / 'voice' / f'{key}.wav'
        if not f.exists():
            if k is None:
                from kokoro_onnx import Kokoro
                k = Kokoro(str(CACHE / 'kokoro-v1.0.onnx'), str(CACHE / 'voices-v1.0.bin'))
            ph = k.tokenizer.phonemize(say, 'en-gb')
            for a, b in pron['phonemes'].items(): ph = ph.replace(a, b)
            a, _ = k.create(ph, voice=voice, speed=speed, is_phonemes=True)
            loud = np.where(np.abs(a) > .01)[0]; sf.write(f, a[max(0, loud[0] - 600):loud[-1] + 1500], RATE, subtype='FLOAT')
        a, _ = sf.read(f, dtype='float32')
        gap = 1.6 if i == len(s['lines']) - 1 else l.get('pause', .16); g = np.zeros(int(gap * RATE), np.float32)
        lines.append({'id': l['id'], 'start': round(t, 3), 'end': round(t + len(a) / RATE, 3)}); parts += [a, g]; t += (len(a) + len(g)) / RATE
    raw = work / 'voice.wav'; sf.write(raw, np.concatenate(parts), RATE)
    # YouTube plays at about -14 LUFS. Two passes, so the level is measured rather than guessed.
    want = 'I=-14.5:TP=-1.5:LRA=11'
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', f'loudnorm={want}:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
    m = json.loads(err[err.rindex('{'):err.rindex('}') + 1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f"loudnorm={want}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}", '-ar', '48000', work / 'voice48.wav'], check=True)
    timing = {'lines': lines, 'total': round(t, 3)}; (work / 'timing.json').write_text(json.dumps(timing)); return timing
