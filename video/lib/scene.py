"""Step 2. The Blender scene: our own ArchiMate shapes as slabs on glass floors.

Flat ambient light and one hard sun, so there is no random noise and four samples a pixel are enough without a
graphics card. Frames are stored under a hash of what is on screen, so a small edit re-renders only what changed.
"""
import hashlib, io, json, math, os, re, time
import bpy, cv2, numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix, Vector
from PIL import ImageFont
from svgelements import SVG, Close, Line, Move, Path as SvgPath, Shape
from .common import CACHE, cue
W, H, D = 1080, 1920, .3        # frame size; slab depth
BOX_H, FLOOR_W, FPS = 1.5, 8.3, 30
SLAB = {'business': '#FFF07A', 'application': '#8FEAF5', 'technology': '#A9E88C', 'physical': '#A9E88C', 'strategy': '#FFD98A', 'motivation': '#C9C4FF', 'implementation': '#FFC4C4', 'other': '#E4E9F0', 'common': '#E4E9F0'}
FLOOR = {'business': '#F2E44E', 'application': '#4FD6E8', 'technology': '#7ED957', 'physical': '#7ED957', 'strategy': '#F0B94A', 'motivation': '#A79BFF', 'implementation': '#FF9C9C', 'other': '#9FB2C8', 'common': '#9FB2C8'}
INK = '#1c2229'

def srgb(h):
    c = [int(h.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
ease = lambda x: 0 if x <= 0 else 1 if x >= 1 else x * x * (3 - 2 * x)
def spring(x):
    if x <= 0: return 0
    if x >= 1: return 1
    x -= 1; return 1 + 2.35 * x ** 3 + 1.35 * x * x

class Scene:
    def __init__(self, s, model, timing, work):
        self.s, self.m, self.work, self.total = s, model, work, timing['total']
        self.T = {l['id']: (l['start'], l['end']) for l in timing['lines']}
        self.plan(); self.setup(); self.build(); self.cameras()
        src = open(__file__, 'rb').read() + json.dumps([s['floors'], model], sort_keys=True).encode() + (CACHE / 'bold.ttf').read_bytes()
        self.geometry = hashlib.sha256(src).hexdigest()

    # ---------- what happens when ----------
    def at(self, line, word=None, lead=.12):
        a, b = self.T[line['id']]; return a if word is None else a + (b - a) * cue(line, word) - lead

    def plan(self):
        s, fl = self.s, self.s['floors']; n = len(fl); gap = min(3.55, 7.9 / max(1, n - 1)); self.floors = {}; self.pos = {}
        els = {e['id']: e for e in self.m['elements']}
        for i, f in enumerate(fl):
            z = ((n - 1) / 2 - i) * gap; k = len(f['slots']); w = 2.2 if k <= 3 else 1.52; step = 2.88 if k <= 3 else 2.09
            self.floors[f['id']] = {'z': z, 'i': i, **f}
            for j, id in enumerate(f['slots']):
                if id is None: continue
                if id not in els: raise SystemExit(f'Floor {f["id"]}: no element called {id}')
                self.pos[id] = {'x': (j - (k - 1) / 2) * step, 'z': z, 'w': w, 'floor': i, 'slot': j}
        self.els = {k: els[k] for k in self.pos}; self.show = {}; self.hide_at = {}; self.floor_t = {}; self.focus = []; draw = {}
        for l in s['lines']:
            if 'floor' in l: self.floor_t[l['floor']] = self.T[l['id']][0] - .1
            for id, w in l.get('show', {}).items(): self.show[id] = self.at(l, w)
            for id, w in l.get('hide', {}).items(): self.hide_at[id] = self.at(l, w)
            for r, w in l.get('draw', {}).items(): draw[r] = self.at(l, w)
            f = l.get('focus')
            if f in ('square', 'rounded'):
                beh = {k for k, e in self.els.items() if self.m['types'][e['type']]['aspect'] == 'behaviour'}
                f = [{'elements': sorted(beh if f == 'rounded' else set(self.els) - beh), 'relations': []}]
            for i, x in enumerate(f or []):
                a = self.at(l, x.get('at'), 0); b = self.at(l, f[i + 1]['at'], 0) if i + 1 < len(f) else self.T[l['id']][1] + .15
                self.focus.append((a, b, set(x.get('elements', [])), set(x.get('relations', []))))
        missing = [k for k in self.els if k not in self.show] + [k for k in self.floors if k not in self.floor_t]
        if missing: raise SystemExit(f'Never shown: {", ".join(missing)}')
        self.rels = {}
        for r in self.m['relationships']:
            key = f"{r['source']}>{r['target']}"
            if r['source'] not in self.pos or r['target'] not in self.pos or key in s.get('skipRelations', []): continue
            a, b = self.pos[r['source']], self.pos[r['target']]
            if abs(a['floor'] - b['floor']) > 1 or (a['floor'] == b['floor'] and abs(a['slot'] - b['slot']) != 1):
                raise SystemExit(f'{key}: the two ends must be neighbours on one floor, or on neighbouring floors. Move them, or list it in skipRelations.')
            both = max(self.show[r['source']], self.show[r['target']])
            self.rels[key] = {**r, 't': max(draw.get(key, both + .4), both + .2)}
        bad = [k for k in [*draw, *(x for f in self.focus for x in f[3])] if k not in self.rels] + [k for f in self.focus for k in f[2] if k not in self.pos]
        if bad: raise SystemExit(f'Unknown in draw or focus: {", ".join(bad)}')
        self.start = min(self.floor_t.values()) + .1; self.finished = s.get('opening', 'finished') == 'finished'; self.first = min(self.floor_t, key=self.floor_t.get)

    # ---------- Blender ----------
    def setup(self):
        bpy.ops.wm.read_factory_settings(use_empty=True); self.sc = sc = bpy.context.scene; r = self.r = sc.render
        r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = W, H; r.use_persistent_data = True; r.threads_mode = 'FIXED'; r.threads = os.cpu_count()
        c = sc.cycles; c.samples = int(os.environ.get('SPP', 4)); c.use_adaptive_sampling = c.use_denoising = False; c.max_bounces = c.diffuse_bounces = c.glossy_bounces = c.transmission_bounces = 0
        c.transparent_max_bounces = 12; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.4
        sc.view_settings.view_transform = 'Standard'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'; r.image_settings.compression = 0
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; new = nt.nodes.new
        tc, sx, cr = new('ShaderNodeTexCoord'), new('ShaderNodeSeparateXYZ'), new('ShaderNodeValToRGB')
        nt.links.new(tc.outputs['Window'], sx.inputs[0]); nt.links.new(sx.outputs['Y'], cr.inputs[0]); nt.links.new(cr.outputs[0], nt.nodes['Background'].inputs[0])
        e = cr.color_ramp.elements; e[0].color = e[1].color = (*srgb('#070a10'), 1); e.new(.52).color = (*srgb('#122833'), 1)
        self.font = bpy.data.fonts.load(str(CACHE / 'bold.ttf')); self.pil = ImageFont.truetype(str(CACHE / 'bold.ttf'), 1000)
        self.ink, _ = self.solid(INK, .1, .95)
        cam = bpy.data.cameras.new('c'); cam.lens_unit = 'FOV'; cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(34); self.cam = self.link(bpy.data.objects.new('c', cam)); sc.camera = self.cam
        sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3; sun.angle = 0; o = self.link(bpy.data.objects.new('sun', sun)); o.rotation_euler = [math.radians(x) for x in (48, 14, -28)]

    def link(self, o, parent=None): self.sc.collection.objects.link(o); o.parent = parent; return o
    def _mat(self):
        m = bpy.data.materials.new('m'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); return m, n, n.nodes.new('ShaderNodeOutputMaterial')
    def solid(self, col, lit=.42, amb=.62):
        m, n, o = self._mat(); a, d, em = (n.nodes.new(x) for x in ('ShaderNodeAddShader', 'ShaderNodeBsdfDiffuse', 'ShaderNodeEmission')); c = srgb(col)
        d.inputs[0].default_value = (*[x * lit for x in c], 1); em.inputs[0].default_value = (*c, 1); em.inputs[1].default_value = amb
        n.links.new(d.outputs[0], a.inputs[0]); n.links.new(em.outputs[0], a.inputs[1]); n.links.new(a.outputs[0], o.inputs[0]); return m, em
    def glow(self, col, strength=1, alpha=1):
        m, n, o = self._mat(); em = n.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (*srgb(col), 1); em.inputs[1].default_value = strength * alpha; last = em
        if alpha < 1:
            last = n.nodes.new('ShaderNodeAddShader'); t = n.nodes.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (1 - alpha,) * 3 + (1,); n.links.new(em.outputs[0], last.inputs[0]); n.links.new(t.outputs[0], last.inputs[1])
        n.links.new(last.outputs[0], o.inputs[0]); return m, em
    def poly(self, rings, depth, m, parent, loc, bevel=0, line=0):
        """2D rings facing the viewer: extruded, or drawn as a thin outline when `line` is set."""
        c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '3D' if line else '2D'; c.fill_mode = 'FULL' if line else 'BOTH'
        if line: c.bevel_depth, c.bevel_resolution = line, 1
        else: c.extrude, c.bevel_depth, c.bevel_resolution = depth / 2, bevel, 2
        for pts, closed in rings:
            sp = c.splines.new('POLY'); sp.points.add(len(pts) - 1); sp.use_cyclic_u = closed
            for p, q in zip(sp.points, pts): p.co = (*q, 0, 1)
        c.materials.append(m); o = bpy.data.objects.new('p', c); o.rotation_euler = (math.pi / 2, 0, 0); o.location = loc; return self.link(o, parent)
    def text(self, t, size, m, parent, loc, align='CENTER', ext=.004):
        c = bpy.data.curves.new('t', 'FONT'); c.body = t; c.font = self.font; c.size = size; c.align_x, c.align_y = align, 'CENTER'; c.extrude = ext; c.space_line = .86; c.resolution_u = 6
        c.materials.append(m); o = bpy.data.objects.new('t', c); o.rotation_euler = (math.pi / 2, 0, 0); o.location = loc; return self.link(o, parent)
    def outline(self, w, h, aspect):
        if aspect == 'motivation': c = .22; return [(-w/2+c, -h/2), (w/2-c, -h/2), (w/2, -h/2+c), (w/2, h/2-c), (w/2-c, h/2), (-w/2+c, h/2), (-w/2, h/2-c), (-w/2, -h/2+c)]
        if aspect != 'behaviour': return [(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)]
        r = .3; return [(cx + r * math.cos(math.radians(a + 11.25 * i)), cz + r * math.sin(math.radians(a + 11.25 * i))) for cx, cz, a in ((w/2-r, -h/2+r, -90), (w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180)) for i in range(9)]
    def icon(self, svg, parent, x, z, y, fill):
        """Our own 16 x 16 icon from Archi.svg.ts, in relief."""
        k, sc = 0, .029
        for el in SVG.parse(io.StringIO(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16">{svg}</svg>')).elements():
            if not isinstance(el, Shape): continue
            filled = el.fill.value is not None and str(el.fill) != 'none'; dark = filled and str(el.fill).lower() == '#2b2b2b'; rings = []
            for sub in SvgPath(el).as_subpaths():
                sp = SvgPath(sub); pts = []
                for g in sp:
                    if isinstance(g, Move): pts.append(g.end)
                    elif not isinstance(g, Close): n = 1 if isinstance(g, Line) else 14; pts += [g.point(i / n) for i in range(1, n + 1)]
                closed = any(isinstance(g, Close) for g in sp) or (len(pts) > 2 and abs(pts[0] - pts[-1]) < 1e-3); q = [((p.x - 8) * sc, (8 - p.y) * sc) for p in pts]
                if closed and len(q) > 2 and math.dist(q[0], q[-1]) < 1e-4: q = q[:-1]
                if len(q) > 1: rings.append((q, closed))
            yy = y - .012 * k; k += 1; solid = [r for r in rings if r[1]]
            if filled and solid: self.poly(solid, .02, self.ink if dark else fill, parent, (x, yy, z))
            if not dark: self.poly(rings, 0, self.ink, parent, (x, yy - .012, z), line=.017)
    def label(self, name, width):
        """The largest text that fits, on one to three lines."""
        ws = name.split(); best = (0, name)
        for n in range(1, min(3, len(ws)) + 1):
            cuts = [()] if n == 1 else [(i,) for i in range(1, len(ws))] if n == 2 else [(i, j) for i in range(1, len(ws)) for j in range(i + 1, len(ws))]
            for c in cuts:
                e = (0, *c, len(ws)); ls = [' '.join(ws[a:b]) for a, b in zip(e, e[1:])]; size = min(.37 if n < 3 else .32, width / max(self.pil.getlength(x) / 1000 for x in ls))
                if size > best[0] + .02: best = (size, '\n'.join(ls))
        return best

    def build(self):
        self.root, self.lit, self.fobj = {}, {}, {}
        for id, e in self.els.items():
            t, p = self.m['types'][e['type']], self.pos[id]; w = p['w']; o = self.link(bpy.data.objects.new(id, None)); o.location = (p['x'], 0, p['z']); self.root[id] = o
            m, self.lit[id] = self.solid(e.get('color') or SLAB[t['layer']]); shape = [(self.outline(w, BOX_H, t['aspect']), True)]; mid = BOX_H / 2 + .03; head = e['type'] in ('data-object', 'business-object')
            self.poly(shape, D, m, o, (0, 0, mid), bevel=.012); self.poly(shape, 0, self.ink, o, (0, -D/2 - .012, mid), line=.013)
            if head: self.poly([([(-w/2, 0), (w/2, 0)], False)], 0, self.ink, o, (0, -D/2 - .012, BOX_H + .03 - .36), line=.013)
            if t['icon']: self.icon(t['icon'], o, w/2 - .31, BOX_H + .03 - .31, -D/2 - .02, m)
            size, txt = self.label(e['name'], w - (.42 if t['icon'] and w > 2 else .22))
            if size < .22: print(f'Warning: "{e["name"]}" is too long to read on a phone. Give it a shorter name.')
            self.text(txt, size, self.ink, o, (-.1 if t['icon'] else 0, -D/2 - .014, mid - (.2 if head else .13 if t['icon'] else 0)), ext=.002)
        for id, f in self.floors.items():
            layers = [self.m['types'][self.els[k]['type']]['layer'] for k in f['slots'] if k]; col = f.get('color') or FLOOR[layers[0] if layers else 'other']; o = self.link(bpy.data.objects.new('floor', None)); o.location = (0, 0, f['z']); self.fobj[id] = o
            bpy.ops.mesh.primitive_cube_add(size=1); g = bpy.context.object; g.scale = (FLOOR_W, 2.5, .07); g.location = (0, .15, -.035); g.data.materials.append(self.glow(col, 1, .13)[0]); g.parent = o
            edge, _ = self.glow(col, 1.25); c = bpy.data.curves.new('e', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .022; sp = c.splines.new('POLY'); sp.points.add(3); sp.use_cyclic_u = True
            for p, q in zip(sp.points, ((-4.15, -1.1), (4.15, -1.1), (4.15, 1.4), (-4.15, 1.4))): p.co = (*q, 0, 1)
            c.materials.append(edge); self.link(bpy.data.objects.new('e', c), o)
            # The label sits on the side that no line from the floor below crosses.
            below = [p for r in self.rels.values() for p in [sorted((self.pos[r['source']], self.pos[r['target']]), key=lambda q: q['floor'])] if p[0]['floor'] == f['i'] and p[1]['floor'] == f['i'] + 1]
            left = any(p[k]['x'] < -.5 for p in below for k in (0, 1)); right = f.get('labelSide', 'right' if left else 'left') == 'right'
            size = min(.36, 7.6 / (self.pil.getlength(f['label']) / 1000)); self.text(f['label'], size, edge, o, (4.1 if right else -4.1, -1.14, -.3), align='RIGHT' if right else 'LEFT').visible_shadow = False
        self.lines = {k: self.relation(r) for k, r in self.rels.items()}

    def anchor(self, id, side):
        p = self.pos[id]; return Vector({'l': (p['x'] - p['w']/2, 0, p['z'] + BOX_H/2 + .03), 'r': (p['x'] + p['w']/2, 0, p['z'] + BOX_H/2 + .03), 't': (p['x'], 0, p['z'] + BOX_H + .05), 'b': (p['x'], 0, p['z'])}[side])
    def relation(self, r):
        """Line style and ends from REL_STYLE, the same table Diagram Studio draws with."""
        A, B = self.pos[r['source']], self.pos[r['target']]
        sides = ('r', 'l') if A['x'] < B['x'] else ('l', 'r')
        if A['floor'] != B['floor']: sides = ('t', 'b') if A['floor'] > B['floor'] else ('b', 't')
        a, b = self.anchor(r['source'], sides[0]), self.anchor(r['target'], sides[1]); st = self.m['relStyle'][r['type']]; u = (b - a).normalized(); L = (b - a).length
        end, start, dash = (st.get('end') or '')[3:], (st.get('start') or '')[3:], st.get('dash'); m, em = self.glow('#FFFFFF')
        off = .42 if start.startswith('dia') else .1 if start == 'dot' else 0; L0 = L - off - {'tri': .26, 'fill': .22, '': 0}.get(end, .02); dots = bool(dash) and dash.startswith('1.5')
        n = max(3, round(L0 / (.1 if dots else .19))) if dash else 1; share = 1 if not dash else .45 if dots else .58; seg = []; heads = []
        for i in range(n):
            bpy.ops.mesh.primitive_cylinder_add(radius=.034, depth=1, vertices=10); o = bpy.context.object; o.data.transform(Matrix.Translation((0, 0, .5))); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = u.to_track_quat('Z', 'Y')
            o.location = a + u * (off + L0 * i / n); o.data.materials.append(m); seg.append((o, i / n, L0 / n * share))
        side = u.cross(Vector((0, -1, 0)))
        def head(pts, at, closed, fill, late):
            v = [u * p + side * q for p, q in pts]; c = bpy.data.curves.new('h', 'CURVE'); c.dimensions = '3D'; c.bevel_depth, c.bevel_resolution = .034, 1; sp = c.splines.new('POLY'); sp.points.add(len(v) - 1); sp.use_cyclic_u = closed
            for p, q in zip(sp.points, v): p.co = (*q, 1)
            c.materials.append(m); objs = [bpy.data.objects.new('h', c)]
            if fill: me = bpy.data.meshes.new('f'); me.from_pydata(v, [], [list(range(len(v)))]); me.materials.append(m); objs.append(bpy.data.objects.new('f', me))
            for o in objs: o.location = at; self.link(o); heads.append((o, late))
        if end in ('open', 'small'): k = .24 if end == 'open' else .19; head([(-k, k * .62), (0, 0), (-k, -k * .62)], b, False, False, 1)
        if end in ('tri', 'fill'): head([(-.26, .17), (0, 0), (-.26, -.17)], b, True, end == 'fill', 1)
        if start.startswith('dia'): head([(0, 0), (.21, .13), (.42, 0), (.21, -.13)], a, True, start == 'dia', 0)
        if start == 'dot': head([(.08 + .08 * math.cos(i * math.pi / 6), .08 * math.sin(i * math.pi / 6)) for i in range(12)], a, True, True, 0)
        return seg, heads, em

    # ---------- camera ----------
    def cameras(self):
        """Keys are (time, height looked at, distance, azimuth, elevation). A line's own `camera` changes its key."""
        S = self.start; ls = self.s['lines']; end = self.T[ls[-1]['id']][0]; keys = []
        if self.finished: keys += [(0, .75, 33.5, -30, 21), (self.T[ls[1]['id']][0] if self.T[ls[1]['id']][0] < S else S * .6, .75, 31.5, -20, 18), (S - .5, .75, 31.2, -18, 18)]
        order = sorted(self.floor_t, key=self.floor_t.get); seen = []
        for i, f in enumerate(order):
            seen.append(self.floors[f]['z']); t = self.floor_t[f] + .1; look = sum(seen) / len(seen) + (.1 if len(seen) == 1 else .75); d = 29.5 + .5 * i
            nxt = self.floor_t[order[i + 1]] - .1 if i + 1 < len(order) else None
            if i == 0 and not self.finished: keys.append((0, look, d + 1.5, -24, 18))
            keys.append((t + (.4 if i == 0 else .9), look, d, (-17, -13, -12, -11)[i], (16, 15, 14, 14)[i]))
            if nxt: keys.append((nxt, look, d - .2, (8, 10, 11)[i], 15))
        k = keys[-1]; rest = [l for l in ls[:-1] if self.T[l['id']][0] > k[0] and 'heading' in l]; t1 = self.T[rest[0]['id']][0] if rest else k[0] + (end - k[0]) * .5
        keys += [(max(t1 - .3, k[0] + .5), .75, 30.6, 10, 14), (max(t1 + 1, k[0] + 1.8), .75, 31, -14, 16), (end, .75, 31.5, 22, 15), (self.total, .75, 33, 30, 17)]
        for l in ls:
            if 'camera' in l:
                c, t = l['camera'], self.T[l['id']][0]; old = self.view(keys, t); keys = [x for x in keys if abs(x[0] - t) > .6]; look = self.floors[c['floor']]['z'] + .75 if 'floor' in c else old[0]
                keys.append((t, look, c.get('distance', old[1]), c.get('azimuth', old[2]), c.get('elevation', old[3])))
        self.keys = sorted(keys)
    @staticmethod
    def view(keys, t):
        for a, b in zip(keys, keys[1:]):
            if t <= b[0]: break
        f = ease((t - a[0]) / max(.01, b[0] - a[0])); return [p + (q - p) * f for p, q in zip(a[1:], b[1:])]

    # ---------- one moment ----------
    def state(self, t):
        gone = lambda before, d: 1 - ease((t - (self.start - before)) / d) if self.finished else 0
        o_line, o_box, o_floor = gone(.85, .2), gone(.68, .34), gone(.4, .4); sig = []; win = lambda a, b: ease((t - a) / .3) * (1 - ease((t - b) / .35))
        def vis(o, k):
            h = k < .01
            for c in o.children: c.hide_render = h
        for id, o in self.fobj.items():
            k = 1 if id == self.first and self.finished else max(o_floor, ease((t - self.floor_t[id]) / .55)); o.scale = (max(k, .001),) * 2 + (1,); vis(o, k); sig.append(k)
        up = {}
        for id, o in self.root.items():
            k = max(o_box, spring((t - self.show[id]) / .5) * (1 - ease((t - self.hide_at.get(id, 1e9)) / .4))); up[id] = k; o.scale = (1, 1, max(k, .001)); vis(o, k); f = 0
            for a, b, els, rels in self.focus: f += ((.5 if rels else .55) if id in els else (-.5 if rels else -.72)) * win(a, b)
            v = .62 * (1 + f * .85); self.lit[id].inputs[1].default_value = v; sig += [k, v]
        dim = max([win(a, b) for a, b, _, rels in self.focus if not rels], default=0)
        for id, (seg, heads, em) in self.lines.items():
            r = self.rels[id]; k = max(o_line, min(1, max(0, (t - r['t']) / .55)))
            if min(up[r['source']], up[r['target']]) < .6: k = min(k, 0 if t > self.start else o_line)
            for o, at, ln in seg: f = 1 if k >= 1 else min(1, max(0, (k - at) * len(seg))); o.scale = (1, 1, max(ln * f, .0001)); o.hide_render = f <= 0
            for o, late in heads: o.hide_render = not (k >= 1 if late else k > 0)
            g = max([win(a, b) for a, b, _, rels in self.focus if id in rels], default=0); em.inputs[0].default_value = (*[1 + (x - 1) * g for x in srgb('#3CC6B0')], 1); v = 1 + .5 * g - .55 * dim; em.inputs[1].default_value = v; sig += [k, g, v]
        look, d, az, el = self.view(self.keys, t); az, el = math.radians(az), math.radians(el); tgt = Vector((0, 0, look - .75)); pos = tgt + d * Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
        self.cam.location = pos; self.cam.rotation_euler = (tgt - pos).to_track_quat('-Z', 'Y').to_euler(); sig += [look, d, az, el]
        return hashlib.sha256((self.geometry + str(self.sc.cycles.samples) + ','.join(f'{x:.5f}' for x in sig)).encode()).hexdigest()[:20]

    def bounds(self):
        """The part of the frame with something in it. The rest is a still background, rendered once."""
        bpy.context.view_layer.update(); xs, ys = [], []
        pts = [Vector((x, y, f['z'] + z)) for id, f in self.floors.items() if self.fobj[id].scale[0] > .01 for x in (-4.3, 4.3) for y in (-1.3, 1.5) for z in (-.65, 1.8)]
        for p in pts: q = world_to_camera_view(self.sc, self.cam, p); xs.append(q.x); ys.append(q.y)
        if not xs: return None
        b = [max(0, min(xs) - .01), min(1, max(xs) + .01), max(0, min(ys) - .01), min(1, max(ys) + .01)]; return b if b[0] < b[1] and b[2] < b[3] else None

    def shoot(self, border):
        r = self.r; tmp = str(self.work / 'tmp.png'); r.filepath = tmp; r.use_border = r.use_crop_to_border = border is not None
        if border: r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = border
        bpy.ops.render.render(write_still=True); return cv2.imread(tmp)

    def frame(self, t):
        """Renders the moment, or finds it already rendered. Returns the file."""
        f = self.work / 'frames' / f'{self.state(t)}.jpg'
        if f.exists(): return f, False
        f.parent.mkdir(exist_ok=True); plate = self.work / 'plate.png'
        if not plate.exists():
            for o in self.sc.objects: o.hide_render = True
            cv2.imwrite(str(plate), self.shoot(None))
            for o in self.sc.objects: o.hide_render = False
            self.state(t)
        im = cv2.imread(str(plate)); b = self.bounds()
        if b:
            part = self.shoot(b); h, w = part.shape[:2]; x = min(W - w, int(self.r.border_min_x * W)); y = min(H - h, H - int(self.r.border_max_y * H)); im[y:y + h, x:x + w] = part
        tmp = f.with_name('tmp.jpg'); cv2.imwrite(str(tmp), im, [cv2.IMWRITE_JPEG_QUALITY, 95]); tmp.rename(f); return f, True
