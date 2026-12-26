#!/usr/bin/env python3
"""Makes one Short from video/shorts/<slug>.json. See video/README.md.

  make.py <slug>                 the whole Short: MP4, captions, thumbnail and upload text
  make.py <slug> --stills        one picture per line, with captions, to check before the full render
  make.py <slug> --stills 5,30   pictures at those seconds
"""
import argparse, json, subprocess, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from lib import captions, voice
from lib.common import VIDEO, load
FPS = 30

def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, a)], check=True)

def main():
    sys.stdout.reconfigure(line_buffering=True); p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument('slug'); p.add_argument('--stills', nargs='?', const='lines'); a = p.parse_args()
    s, work, out = load(a.slug); T = voice.make(s, work); end = captions.make(s, T, work, out); print(f"Voice: {T['total']:.1f} seconds")
    if not 45 <= T['total'] <= 60: print('Warning: aim for 45 to 60 seconds')
    m = subprocess.run(['npx', 'tsx', 'video/export-model.ts', f'video/shorts/{a.slug}.json'], cwd=VIDEO.parent, capture_output=True, text=True)
    if m.returncode: sys.exit(next((x for x in m.stderr.splitlines() if 'Error' in x), m.stderr))
    model = json.loads(m.stdout)
    from lib.scene import Scene
    sc = Scene(s, model, T, work); fonts = VIDEO / '.cache'
    # One encode: frames, end card faded in, captions burned in.
    look = f"[1]format=rgba,fade=in:st={end}:d=0.4:alpha=1[e];[0][e]overlay=eof_action=pass,ass={work / 'captions.ass'}:fontsdir={fonts}"
    if a.stills:
        ts = [l['end'] - .15 for l in T['lines']] if a.stills == 'lines' else [float(x) for x in a.stills.split(',')]; pics = []
        for i, t in enumerate(ts):
            f, _ = sc.frame(round(t * FPS) / FPS); o = work / f'still-{i:02d}.jpg'; pics.append(o)
            at = f'setpts=PTS+{t}/TB'; ff('-i', f, '-i', work / 'end.png', '-filter_complex', f'[0]{at}[p];[1]{at}[q];' + look.replace('[1]', '[q]').replace('[0]', '[p]') + ',scale=360:-1', '-frames:v', 1, o)
        ff(*[x for o in pics for x in ('-i', o)], '-filter_complex', (''.join(f'[{i}]' for i in range(len(pics))) + f"xstack=inputs={len(pics)}:fill=black:layout=" + '|'.join(f'{i % 6 * 360}_{i // 6 * 640}' for i in range(len(pics)))) if len(pics) > 1 else 'null', '-frames:v', 1, out / 'stills.jpg')
        print(f"Look at {out / 'stills.jpg'}"); return
    n = int(T['total'] * FPS); seq = work / 'seq'; seq.mkdir(exist_ok=True); t0 = time.time(); drawn = 0
    for old in seq.iterdir(): old.unlink()
    for i in range(n):
        f, new = sc.frame(i / FPS); drawn += new; (seq / f'{i:05d}.jpg').symlink_to(f)
        if i % 150 == 0: print(f'Frame {i} of {n}, {drawn} drawn, {time.time() - t0:.0f} s', flush=True)
    render = time.time() - t0; mp4 = out / f"{s['slug']}.mp4"; tmp = out / 'tmp.mp4'; t0 = time.time()
    ff('-framerate', FPS, '-i', seq / '%05d.jpg', '-loop', 1, '-framerate', FPS, '-t', T['total'], '-i', work / 'end.png', '-i', work / 'voice48.wav', '-filter_complex', look + ',format=yuv420p[v]', '-map', '[v]', '-map', '2:a',
       '-c:v', 'libx264', '-preset', 'slow', '-crf', 19, '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-t', T['total'], '-movflags', '+faststart', tmp)
    tmp.rename(mp4); ff('-ss', s.get('thumbnail', 5), '-i', mp4, '-frames:v', 1, '-q:v', 2, out / f"{s['slug']}-thumbnail.jpg")
    q = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration', '-of', 'json', mp4], capture_output=True, text=True, check=True).stdout); v = next(x for x in q['streams'] if x['codec_type'] == 'video')
    assert (v['width'], v['height'], v['r_frame_rate']) == (1080, 1920, '30/1') and any(x['codec_type'] == 'audio' for x in q['streams']) and abs(float(q['format']['duration']) - T['total']) < .2, 'The MP4 is not what was asked for'
    print(f"{mp4}\n{float(q['format']['duration']):.1f} seconds, {mp4.stat().st_size / 1e6:.0f} MB. Drew {drawn} of {n} frames in {render / 60:.0f} minutes; finished in {time.time() - t0:.0f} seconds.")

if __name__ == '__main__': main()
