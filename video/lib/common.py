"""Shared by every step: paths, the script file and word cues."""
import json, re, sys
from pathlib import Path
VIDEO = Path(__file__).resolve().parent.parent
CACHE = VIDEO / '.cache'

def load(slug):
    p = VIDEO / 'shorts' / f'{slug}.json'
    if not p.exists(): sys.exit(f'No script at {p}')
    s = json.loads(p.read_text()); work = CACHE / 'work' / slug; out = VIDEO / 'out' / slug
    work.mkdir(parents=True, exist_ok=True); out.mkdir(parents=True, exist_ok=True)
    return s, work, out

def cue(line, word):
    """How far through the line (0 to 1) a word starts. 'word#2' means its second appearance."""
    w, _, n = word.partition('#'); found = [m.start() for m in re.finditer(re.escape(w.lower()), line['say'].lower())]
    k = int(n or 1) - 1
    if k >= len(found): sys.exit(f"Line {line['id']}: \"{word}\" isn't in \"{line['say']}\"")
    return found[k] / len(line['say'])
