"""Step 3. Captions (burned in, and as an SRT file), headings, the end card and the upload text."""
import json, re
from PIL import Image, ImageDraw, ImageFont
from .common import CACHE
MARK = ('ArchiMate® and TOGAF® are registered trademarks of The Open Group. '
        'Techies Help is independent and not affiliated with The Open Group.')
font = lambda n, s: ImageFont.truetype(str(CACHE / f'{n}.ttf'), s)
fit = lambda text, name, size, width: min(size, int(size * width / max(1, font(name, size).getlength(text))))

def chunks(t):
    """Short, readable captions: split at punctuation first, then evenly."""
    out = []
    for part in re.split(r'(?<=[.,?:;])\s+', t):
        ws = part.split(); n = max(1, -(-len(' '.join(ws)) // 26)); k = -(-len(ws) // n); out += [' '.join(ws[i:i + k]) for i in range(0, len(ws), k)]
    m = []
    for c in out:
        if m and len(m[-1]) + len(c) < 24: m[-1] += ' ' + c
        else: m.append(c)
    return m

def stamp(s, srt):
    if srt: ms = round(s * 1000); return f'{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}'
    cs = round(s * 100); return f'{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}'

def make(s, timing, work, out):
    T = {l['id']: (l['start'], l['end']) for l in timing['lines']}; cues = []
    for l in s['lines']:
        a, b = T[l['id']]; cs = chunks(l['say']); tot = sum(map(len, cs)); p = a
        for c in cs: q = p + (b - a) * len(c) / tot; cues.append([p, q, c]); p = q
    for x, y in zip(cues, cues[1:]): x[1] = y[0] if y[0] - x[1] < .6 else x[1] + .25
    cues[-1][1] += .4
    (out / f"{s['slug']}.srt").write_text('\n'.join(f'{n}\n{stamp(a, 1)} --> {stamp(b, 1)}\n{c}\n' for n, (a, b, c) in enumerate(cues, 1)))
    # Headings: the title until the build starts, then a small one, then each line's own.
    first = next((l for l in s['lines'] if 'floor' in l), s['lines'][1]); end = T[s['lines'][-1]['id']][0]; small = ' '.join(s['title'])
    marks = [(0, 'Title', s['title'], None)]
    for l in s['lines'][:-1]:
        if l['id'] == first['id']: marks.append((T[l['id']][0] - .1, 'Head', [small], None))
        if 'heading' in l:
            h = l['heading']; marks.append((T[l['id']][0], 'Big', [h['text']], h.get('sub')) if h else (T[l['id']][0], 'Head', [small], None))
    size = lambda t, base: min(fit(x, 'bold', base, 940) for x in t)
    ev = []
    for i, (a, st, t, sub) in enumerate(marks):
        b = marks[i + 1][0] - (.25 if marks[i + 1][1] == 'Head' else .15) if i + 1 < len(marks) else end - .2
        base = {'Title': 118, 'Head': 50, 'Big': 84}[st]
        ev.append(f"Dialogue: 0,{stamp(a, 0)},{stamp(b, 0)},{st},,0,0,0,,{{\\fad({0 if a == 0 else 200},200)\\fs{size(t, base)}}}" + '\\N'.join(t) + (f'\\N{{\\fs{size([sub], 50)}\\b0\\c&H00CFBFB4&}}{sub}' if sub else ''))
    ev += [f'Dialogue: 1,{stamp(a, 0)},{stamp(b, 0)},Cap,,0,0,0,,{{\\fs{size([c], 72)}}}{c}' for a, b, c in cues]
    sty = lambda n, sz, col, o, al, mv: f'Style: {n},Atkinson Hyperlegible Next,{sz},{col},{col},&H00100A07,&HB0000000,-1,0,0,0,100,100,0,0,1,{o},0,{al},70,70,{mv},1'
    (work / 'captions.ass').write_text('\n'.join(['[Script Info]', 'PlayResX: 1080', 'PlayResY: 1920', 'WrapStyle: 0', 'ScaledBorderAndShadow: yes', '', '[V4+ Styles]',
        'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
        sty('Cap', 72, '&H00FFFFFF', 5, 8, 1465), sty('Title', 118, '&H00FFFFFF', 4, 8, 130), sty('Head', 50, '&H00B0C63C', 3, 8, 150), sty('Big', 84, '&H00FFFFFF', 4, 8, 135),
        '', '[Events]', 'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text', *ev]) + '\n')
    card(s['endCard'], work); upload(s, out); return end

def card(e, work):
    im = Image.new('RGBA', (1080, 1920), (7, 10, 16, 228)); d = ImageDraw.Draw(im)
    def put(y, t, name, size, col, width=940): d.text((540, y), t, font=font(name, fit(t, name, size, width)), fill=col, anchor='mm')
    d.rounded_rectangle((455, 430, 625, 600), 36, fill='#3cc6b0'); put(516, 'th', 'mono', 84, '#06080c')
    put(700, e['kicker'], 'regular', 54, '#b4bfcf')
    for i, t in enumerate(e['title']): put(800 + 115 * i, t, 'bold', 112, '#ffffff')
    y = 915 + 115 * max(0, len(e['title']) - 2); w = font('bold', 82).getlength('techieshelp.com')
    d.rounded_rectangle((540 - w / 2 - 50, y + 115, 540 + w / 2 + 50, y + 255), 30, fill='#3cc6b0'); put(y + 184, 'techieshelp.com', 'bold', 82, '#06080c')
    for i, t in enumerate(('ArchiMate® and TOGAF® are registered trademarks of The Open Group.', 'Techies Help is independent and not affiliated with it.')): put(y + 375 + 40 * i, t, 'regular', 30, '#b4bfcf')
    im.save(work / 'end.png')

def upload(s, out):
    u = s['upload']; links = '\n\n'.join(f"{x['label']}:\nhttps://techieshelp.com{x['path']}" for x in u['links'])
    (out / f"{s['slug']}-upload.txt").write_text(f"""TITLE
{u['title']}

DESCRIPTION
{u['description']}

{links}

The example is fictional. The narration is a generated voice.

{MARK}

{' '.join(u['hashtags'])}

TAGS
{', '.join(u['tags'])}

SETTINGS
Altered or synthetic content: Yes
Language: English (United Kingdom)
Captions: upload {s['slug']}.srt
""")
