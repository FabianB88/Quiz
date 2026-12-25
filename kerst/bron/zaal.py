"""De grote zaal van Sterrenburcht met ingebakken kaarslicht, plus losse stukken: deurpost, deurblad, trede, kroonzuil, kaars.
blender -b --factory-startup -P zaal.py -- <uitmap>"""
import bpy, math, random, sys, os
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
UIT = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.read_factory_settings(use_empty=True)
pi, sin, cos = math.pi, math.sin, math.cos; rng = random.Random(12)
def hexk(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]; return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c]
def mat(n):
    m = bpy.data.materials.new(n); m.use_nodes = True; v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Kleur'; m.node_tree.links.new(v.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); return m
BAK, GLOED = mat('bak'), mat('gloed')
class Bouw:
    def __init__(s): s.v, s.f, s.k, s.g = [], [], [], []
    def voeg(s, V, F, k, gloed=0, M=None):
        o = len(s.v); s.v += [(M @ Vector(p)) if M else Vector(p) for p in V]; c = hexk(k) if isinstance(k, str) else k
        for f in F: s.f.append([o+i for i in f]); s.k.append(c); s.g.append(gloed)
    def blok(s, p, m, k, af=.03, M=None, wissel=.08):
        """Blok met afgeschuinde randen; de kleur wisselt een beetje per blok."""
        a, b, c = m[0]/2, m[1]/2, m[2]/2; e = min(af, a*.45, b*.45, c*.45); V = []
        for sx in (-1, 1):
            for sy in (-1, 1):
                for sz in (-1, 1): V += [(sx*a, sy*(b-e), sz*(c-e)), (sx*(a-e), sy*b, sz*(c-e)), (sx*(a-e), sy*(b-e), sz*c)]
        ix = lambda sx, sy, sz, w: ((sx > 0)*4+(sy > 0)*2+(sz > 0))*3+w; F = []
        for z in (-1, 1):
            F.append([ix(z, -1, -1, 0), ix(z, 1, -1, 0), ix(z, 1, 1, 0), ix(z, -1, 1, 0)][::z]); F.append([ix(-1, z, -1, 1), ix(1, z, -1, 1), ix(1, z, 1, 1), ix(-1, z, 1, 1)][::-z]); F.append([ix(-1, -1, z, 2), ix(1, -1, z, 2), ix(1, 1, z, 2), ix(-1, 1, z, 2)][::z])
        for y in (-1, 1):
            for z in (-1, 1): F.append([ix(-1, y, z, 1), ix(1, y, z, 1), ix(1, y, z, 2), ix(-1, y, z, 2)][::(1 if y*z < 0 else -1)])
        for x in (-1, 1):
            for z in (-1, 1): F.append([ix(x, -1, z, 0), ix(x, 1, z, 0), ix(x, 1, z, 2), ix(x, -1, z, 2)][::(1 if x*z > 0 else -1)])
        for x in (-1, 1):
            for y in (-1, 1): F.append([ix(x, y, -1, 0), ix(x, y, 1, 0), ix(x, y, 1, 1), ix(x, y, -1, 1)][::(1 if x*y < 0 else -1)])
        for x in (-1, 1):
            for y in (-1, 1):
                for z in (-1, 1): F.append([ix(x, y, z, 0), ix(x, y, z, 1), ix(x, y, z, 2)][::(1 if x*y*z > 0 else -1)])
        w = 1+rng.uniform(-wissel, wissel); c = [q*w for q in (hexk(k) if isinstance(k, str) else k)]; s.voeg(V, F, c, 0, Matrix.Translation(p) @ (M or Matrix()))
    def draai(s, p, prof, k, n=16, gloed=0, M=None, rand=None):
        V, F = [], []
        for i, (r, z) in enumerate(prof):
            for j in range(n): a = 2*pi*j/n; q = r*(rand(a, i) if rand else 1); V.append((q*cos(a), q*sin(a), z))
        for i in range(len(prof)-1):
            for j in range(n): F.append([i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j])
        s.voeg(V, F, k, gloed, Matrix.Translation(p) @ (M or Matrix()))
    def bol(s, p, r, k, n=10, gloed=0, schaal=(1, 1, 1)):
        s.draai(p, [(max(1e-4, sin(pi*i/(n//2+1)))*r*schaal[0], -cos(pi*i/(n//2+1))*r*schaal[2]) for i in range(n//2+2)], k, n, gloed)
    def buis(s, P, r, k, n=6, gloed=0):
        P = [Vector(p) for p in P]; V, F = [], []
        for i, p in enumerate(P):
            t = (P[min(i+1, len(P)-1)]-P[max(i-1, 0)]).normalized(); a = t.cross(Vector((0, 1, .01))).normalized(); b = t.cross(a); q = r[i] if isinstance(r, list) else r
            for j in range(n): h = 2*pi*j/n; V.append(p+a*cos(h)*q+b*sin(h)*q)
        for i in range(len(P)-1):
            for j in range(n): F.append([i*n+j, (i+1)*n+j, (i+1)*n+(j+1) % n, i*n+(j+1) % n])
        s.voeg(V, F, k, gloed)
    def plaat(s, V, k, gloed=0): s.voeg(V, [list(range(len(V)))], k, gloed)
    def ster(s, p, r, k, gloed=1, dik=.06, punten=5):
        V = [((r if i % 2 == 0 else r*.45)*cos(pi/2+pi*i/punten), 0, (r if i % 2 == 0 else r*.45)*sin(pi/2+pi*i/punten)) for i in range(punten*2)]+[(0, -dik, 0), (0, dik, 0)]; N = punten*2
        s.voeg(V, [[i, (i+1) % N, N] for i in range(N)]+[[(i+1) % N, i, N+1] for i in range(N)], k, gloed, Matrix.Translation(p))

STEEN, STEEN2, LICHT = '#8d86a3', '#7b7594', '#b9b0c4'; HOUT, HOUT2 = '#7a4a2a', '#5b351e'; GOUD = '#eab54a'
def boog(x, b, h0, n=14):
    """Spitsboog: twee cirkels; geeft punten van links onder via de punt naar rechts onder."""
    R = b*1.05; L = []; mx = R-b/2; top = math.acos(mx/R)
    for i in range(n+1): a = top*i/n; L.append((x+mx-R*cos(a), h0+R*sin(a)))
    for i in range(n-1, -1, -1): a = top*i/n; L.append((x-mx+R*cos(a), h0+R*sin(a)))
    return L
W0, WB, WH, WA = [-6.6, 0, 6.6], 3.7, 1.7, 5.1   # ramen: midden, breedte, onderkant, begin van de boog
def in_raam(x, z, m=0):
    for c in W0:
        if abs(x-c) < WB/2+m and z > WH-m:
            if z < WA: return True
            R = WB*1.05+m; mx = WB*1.05-WB/2
            if (abs(x-c)+mx)**2+(z-WA)**2 < R*R: return True
    return False
def zaal():
    b = Bouw(); Y = 9
    # vloer: tegels in ruit, met een sterrencirkel
    for i in range(-13, 14):
        for j in range(-9, 11):
            x, y = i*1.0, j*1.0; r = math.hypot(x, y-1.2); k = '#6f6788' if (i+j) % 2 else '#8e85a2'
            if abs(r-3.6) < .5: k = '#8a6a3a'
            b.blok((x, y, -.1), (.985, .985, .2), k, .025, wissel=.10)
    for i in range(34):   # loper
        y = -8.8+i*.5; b.blok((0, y, .02), (2.7, .5, .05), '#9c2233', .004, wissel=.02)
        for s in (-1, 1): b.blok((s*1.22, y, .036), (.13, .5, .04), GOUD, .004, wissel=.02)
    # achterwand van blokken, met ramen uitgespaard
    for r in range(21):
        z = .25+r*.5; x = -13+(r % 2)*.55
        while x < 13:
            w = rng.choice([.9, 1.1, 1.3]); c = x+w/2
            if not (in_raam(c-w*.42, z, .28) or in_raam(c+w*.42, z, .28) or in_raam(c, z, .28)): b.blok((c, Y+.3+rng.uniform(-.035, .035), z), (w-.03, .6, .47), STEEN if rng.random() < .7 else STEEN2, .05, wissel=.14)
            x += w
    b.plaat([(-13, Y+.32, 0), (13, Y+.32, 0), (13, Y+.32, WH-.2), (-13, Y+.32, WH-.2)], '#4b4560')
    for x0, x1 in ((-13, -8.75), (-4.45, -2.15), (2.15, 4.45), (8.75, 13)): b.plaat([(x0, Y+.34, WH-.3), (x1, Y+.34, WH-.3), (x1, Y+.34, 11), (x0, Y+.34, 11)], '#5a5370')
    for c in W0:   # het vlak boven de spitsboog dicht
        L = boog(c, WB+.3, WA, 9)
        for (x0, z0), (x1, z1) in zip(L, L[1:]): b.plaat([(x0, Y+.35, z0+.12), (x1, Y+.35, z1+.12), (x1, Y+.35, 11), (x0, Y+.35, 11)], '#5a5370')
        for z in (-1, 1): b.plaat(sorted([(c+z*(WB/2+.15), Y+.35, WH-.2), (c+z*(WB/2+.6), Y+.35, WH-.2)])+sorted([(c+z*(WB/2+.15), Y+.35, 11), (c+z*(WB/2+.6), Y+.35, 11)], reverse=True), '#5a5370')
    for c in W0:   # raamlijsten, stijlen en maaswerk
        L = [(c-WB/2, WH)]+[(c-WB/2, WH+(WA-WH)*i/6) for i in range(1, 6)]+boog(c, WB, WA, 9)+[(c+WB/2, WA-(WA-WH)*i/6) for i in range(1, 7)]
        for (x0, z0), (x1, z1) in zip(L, L[1:]):
            d = math.hypot(x1-x0, z1-z0); a = math.atan2(z1-z0, x1-x0); q = Matrix.Rotation(-a, 4, 'Y'); n = Vector((-sin(a), 0, cos(a)))
            b.blok(Vector(((x0+x1)/2, Y+.12, (z0+z1)/2))+n*.17, (d+.02, .75, .36), LICHT, .05, q, .07); b.blok(Vector(((x0+x1)/2, Y+.0, (z0+z1)/2))+n*.42, (d+.05, .42, .16), LICHT, .04, q, .05)
        b.blok((c, Y-.06, WH-.13), (WB+.9, .95, .26), LICHT, .05)
        for x in (-WB/6, WB/6): b.blok((c+x, Y+.2, (WH+WA+1.35)/2), (.11, .2, WA+1.35-WH), LICHT, .03)
        for z in (WH+1.7, WA): b.blok((c, Y+.2, z), (WB, .16, .09), LICHT, .02)
        P = [(c+.62*cos(2*pi*i/18), Y+.2, WA+1.62+.62*sin(2*pi*i/18)) for i in range(19)]; b.buis(P, .06, LICHT); b.ster((c, Y+.2, WA+1.62), .56, '#c9973a', 0, .07)
    def zuil(x, y, r=.52, h=8.6):
        b.draai((x, y, 0), [(r*1.75, 0), (r*1.75, .32), (r*1.5, .4), (r*1.5, .62), (r*1.12, .74), (r*1.12, .86), (r, .92), (r, h*.3), (r, h*.6), (r, h-.7), (r*1.15, h-.62), (r*1.15, h-.5), (r*1.6, h-.12), (r*1.75, h)], STEEN, 24, rand=lambda a, i: 1+(.07*abs(cos(a*4)) if 5 < i < 10 else 0))
    for x in (-3.3, 3.3): zuil(x, Y-.35, .40)
    for x in (-10.4, 10.4):
        for y in (-1.2, 3.4, 8.0): zuil(x, y, .58)
        for i, y in enumerate((-1.2, 3.4)):   # zijbogen
            L = boog(0, 4.0, 6.2, 8)
            for (a0, z0), (a1, z1) in zip(L, L[1:]): d = math.hypot(a1-a0, z1-z0); a = math.atan2(z1-z0, a1-a0); b.blok((x, y+2.3+(a0+a1)/2, (z0+z1)/2), (.7, d+.03, .42), LICHT, .05, Matrix.Rotation(a, 4, 'X'), .06)
        for r in range(20):
            for j in range(9): b.blok((x+(.75 if x > 0 else -.75), -5+j*1.6+(r % 2)*.8, .25+r*.5), (.5, 1.57, .47), STEEN2, .05, wissel=.13)
    for z in (9.2,):   # houten balken
        for y in (7.6, 4.2, .8): b.blok((0, y, z+.3), (24, .5, .55), HOUT2, .06)
        for x in (-7, -2.4, 2.4, 7): b.blok((x, 4, z+.75), (.42, 12, .4), HOUT, .06)
    # banieren met eigen embleem: ster boven de besneeuwde toren
    for x, k in ((-3.3, '#8f2433'), (3.3, '#24507a'), (-10.02, '#2c6e4d'), (10.02, '#5b2f86')):
        zij = abs(x) > 9; y = Y-.92 if not zij else 5.7; f = (lambda u, w, v: (x+u, y+w, v)) if not zij else (lambda u, w, v: (x-(1 if x > 0 else -1)*(.2-w), y+u, v)); n = 8
        for i in range(n):
            u0, u1 = -.62+1.24*i/n, -.62+1.24*(i+1)/n; g = lambda u: .055*sin(u*11); o = lambda u: 4.0+abs(u)*.75
            for v0, v1 in ((7.6, 6.7), (6.7, 5.6), (5.6, None)): b.voeg([f(u0, g(u0), v1 or o(u0)), f(u1, g(u1), v1 or o(u1)), f(u1, g(u1), v0), f(u0, g(u0), v0)], [[0, 1, 2, 3], [3, 2, 1, 0]], k if 0 < i < n-1 else GOUD)
        if not zij:
            b.buis([(x-.8, y, 7.65), (x+.8, y, 7.65)], .05, GOUD); b.ster((x, y-.12, 6.55), .36, '#ffdf8a', 0, .06); [b.ster((x+u, y-.12, v), r, '#fff1c4', 0, .05) for u, v, r in ((-.27, 5.75, .13), (.27, 5.75, .13), (0, 5.25, .17))]
    # kerstbomen
    for sx in (-1, 1):
        cx, cy = sx*7.7, 5.1; b.draai((cx, cy, 0), [(.62, 0), (.7, .5), (.75, .55), (.62, .56)], '#8f2433', 16); b.draai((cx, cy, .4), [(.2, 0), (.16, 1.0)], HOUT2, 8)
        for L in range(7):
            z = 1.05+L*.80; R = 2.05-L*.255; n = 15-L
            for i in range(n):
                a = 2*pi*i/n+L*.5; q = Vector((cos(a), sin(a), 0)); t = Vector((-sin(a), cos(a), 0)); m = Vector((cx, cy, z)); k = ('#1f5a38', '#2b7348', '#184a30')[(i+L) % 3]; w = R*.27
                p0, p1, p2 = m+q*.12+Vector((0, 0, .85)), m+q*R*.62+Vector((0, 0, .18)), m+q*R+Vector((0, 0, -.16)); d = Vector((0, 0, .17)); b.voeg([p0, p1+t*w, p2+t*w*.35, p2-t*w*.35, p1-t*w, p1-d*1.4], [[0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 4, 5], [4, 0, 5], [0, 4, 3, 2, 1]], k); b.voeg([p1+t*w*.8+d*.15, p2+t*w*.33+d*.2, p2-t*w*.33+d*.2, p1-t*w*.8+d*.15, p1+q*-.12+d*.5], [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0]], '#eef4ff')
                if (i+L) % 2 == 0: b.bol(p2+Vector((0, 0, -.12)), .115, ('#d8283a', '#f0b93c', '#3f7fd8', '#c55aa8')[(i//2+L) % 4], 10)
                else: b.bol(p2+Vector((0, 0, .02))+q*.03, .05, '#ffe6a0', 6, 1)
        b.ster((cx, cy, 6.75), .55, '#ffeaa0', 1, .13)
        for dx, dy, m, k, l in ((-1.3, -1.5, .75, '#c8283a', '#fbf3e6'), (-.35, -1.95, .55, '#2f6fd6', GOUD), (.75, -1.7, .85, '#2f8a55', '#c8283a'), (1.6, -1.1, .5, '#7b3fb5', GOUD), (.3, -2.5, .42, GOUD, '#c8283a')):
            h = m*(.7+.3*(dx > 0)); q = Matrix.Rotation(dx*.7, 4, 'Z'); b.blok((cx+dx, cy+dy, h/2), (m, m*.9, h), k, .03, q, .02); b.blok((cx+dx, cy+dy, h/2+.006), (m*.17, m*.92, h+.02), l, .01, q, .02); b.blok((cx+dx, cy+dy, h/2+.006), (m*1.02, m*.17, h+.02), l, .01, q, .02)
            for z in (-1, 1): b.bol(Vector((cx+dx, cy+dy, h+.07))+q @ Vector((z*.1, 0, 0)), .1, l, 8, 0, (1.1, .6, .6))
    # slingers met lichtjes
    for x0, x1, y, z in ((-10, -3.3, Y-.9, 8.3), (-3.3, 3.3, Y-.9, 8.6), (3.3, 10, Y-.9, 8.3)):
        for i in range(27):
            t = i/26; p = Vector((x0+(x1-x0)*t, y, z-1.15*4*t*(1-t))); 
            for e in range(5): a = rng.uniform(0, 2*pi); q = Vector((rng.uniform(-.3, .3), .22*cos(a), .22*sin(a))); b.voeg([p+q*.1, p+q+Vector((.06, 0, .02)), p+q*1.35, p+q+Vector((-.06, 0, -.02))], [[0, 1, 2, 3], [3, 2, 1, 0]], ('#1f5a38', '#2f7d4a')[e % 2])
            if i % 2: b.bol(p+Vector((0, -.2, -.05)), .065, '#ffdf90', 7, 1)
            elif i % 4 == 0: b.bol(p+Vector((0, -.2, -.12)), .12, '#d8283a', 9)
    # vuurkorven
    for x in (-3.3, 3.3):
        y = 6.6; b.draai((x, y, 0), [(.42, 0), (.42, .08), (.1, .16), (.07, .6), (.07, 1.15), (.16, 1.25), (.5, 1.6), (.56, 1.72), (.47, 1.72), (.3, 1.45), (0, 1.4)], '#3b3440', 14)
        for i in range(6): b.bol((x+.22*cos(i), y+.22*sin(i), 1.66), .13, '#ff9a3c', 7, 1)
    return b
LAMPEN = [((-3.3, 6.4, 2.35), (1.0, .56, .24), 3.0), ((3.3, 6.4, 2.35), (1.0, .56, .24), 3.0), ((-7.6, 2.9, 3.0), (1.0, .72, .38), 2.1), ((7.6, 2.9, 3.0), (1.0, .72, .38), 2.1), ((0, 2.0, 6.4), (1.0, .76, .46), 4.2), ((-4.5, -3, 5.5), (1.0, .74, .45), 3.0), ((4.5, -3, 5.5), (1.0, .74, .45), 3.0), ((-9.0, 1.2, 4.4), (1.0, .6, .3), 1.6), ((9.0, 1.2, 4.4), (1.0, .6, .3), 1.6), ((0, 12.5, 7.5), (.42, .62, 1.0), 6.5)]
def zet(naam, b, licht=True, vast=None):
    me = bpy.data.meshes.new(naam); me.from_pydata(b.v, [], b.f); me.update(); me.materials.append(BAK); me.materials.append(GLOED); boom = BVHTree.FromPolygons(b.v, b.f); r2 = random.Random(3); R = []
    while len(R) < 12:
        q = Vector((r2.uniform(-1, 1), r2.uniform(-1, 1), r2.uniform(-1, 1)))
        if .2 < q.length < 1: R.append(q.normalized())
    D = []; mem = {}
    for p, k, g in zip(me.polygons, b.k, b.g):
        p.material_index = g; n = p.normal; c0 = p.center
        for li in p.loop_indices:
            v = me.loops[li].vertex_index
            if g: D += [*[min(1, x) for x in k], 1]; continue
            P = b.v[v].lerp(c0, .06)+n*.02; hit = tot = 0
            for q in R:
                c = q.dot(n)
                if c < .1: continue
                tot += c; h = boom.ray_cast(P, q, 1.5)
                if h[0]: hit += c*(1-h[3]/1.5)**.7
            ao = 1-.85*(hit/tot if tot else 0); L = [.115*ao, .12*ao, .215*ao]
            if licht:
                for lp, lk, ls in LAMPEN:
                    d = Vector(lp)-P; a = d.length; d /= a; c = n.dot(d)*.85+.15
                    if c <= 0: continue
                    w = ls*c/(1+a*a*.13)
                    if w < .012: continue
                    if boom.ray_cast(P, d, a-.35)[0] and n.dot(d) < 2: w *= .14
                    w *= .4+.6*ao; L = [L[i]+lk[i]*w for i in range(3)]
            else: z = .5+.5*n.z; L = [x*2.2+ao*(.30+.42*max(0, -n.y*.75+n.z*.5+.1))*f for x, f in zip(L, (1.0, .86, .72))]
            D += [*[min(1, k[i]*L[i]*.98) for i in range(3)], 1]
    at = me.color_attributes.new('Kleur', 'FLOAT_COLOR', 'CORNER'); at.data.foreach_set('color', D); me.color_attributes.active_color = at
    o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o); return o

zet('zaal', zaal())
# deur: post en blad (scharnier links op x = -1.12)
p = Bouw(); L = [(-1.2, 0)]+[(-1.2, 2.45*i/5) for i in range(1, 5)]+boog(0, 2.4, 2.45, 8)+[(1.2, 2.45-2.45*i/5) for i in range(1, 6)]
for (x0, z0), (x1, z1) in zip(L, L[1:]):
    d = math.hypot(x1-x0, z1-z0); a = math.atan2(z1-z0, x1-x0); n = Vector((-sin(a), 0, cos(a))); q = Matrix.Rotation(-a, 4, 'Y'); p.blok(Vector(((x0+x1)/2, 0, (z0+z1)/2))+n*.2, (d+.02, .6, .4), LICHT, .05, q, .1); p.blok(Vector(((x0+x1)/2, -.12, (z0+z1)/2))+n*.44, (d+.06, .55, .12), GOUD, .03, q, .03)
p.blok((0, -.1, .06), (3.4, 1.1, .12), STEEN, .04); p.ster((0, -.36, 4.95), .3, '#ffe9a0', 1, .1); zet('deurpost', p, False)
d = Bouw(); B = [(x+1.12, z) for x, z in boog(0, 2.24, 2.4, 9)]
for i in range(6):
    x0, x1 = 2.24*i/6, 2.24*(i+1)/6; top = lambda x: max(z for (xa, za), (xb, zb) in zip(B, B[1:]) for z in [za+(zb-za)*((x-xa)/(xb-xa) if xb != xa else 0)] if xa-1e-6 <= x <= xb+1e-6)
    m = [x0+.012, x1-.012]; V = [(m[0], -.07, .13), (m[1], -.07, .13), (m[1], -.07, top(m[1])-.03), (m[0], -.07, top(m[0])-.03)]; V += [(x, .07, z) for x, _, z in V]; d.voeg(V, [[0, 1, 2, 3], [7, 6, 5, 4], [0, 3, 7, 4], [1, 5, 6, 2], [3, 2, 6, 7]], [(.86 if i % 2 else .62)]*3)
for z in (.75, 2.3):
    d.blok((1.0, -.1, z), (1.9, .06, .15), '#4a3f52', .015); [d.bol((.25+i*.38, -.15, z), .05, GOUD, 8) for i in range(5)]
d.draai((1.86, -.17, 1.5), [(.09, 0), (.13, .03), (.13, .07), (.09, .1)], GOUD, 14, 0, Matrix.Rotation(pi/2, 4, 'X')); zet('deurblad', d, False)
t = Bouw()   # één zwevende trede, 1 breed (wordt geschaald per speler)
for i in range(3): t.blok((-.333+i*.333, 0, -.09), (.327, .92, .18), LICHT, .03, wissel=.08); t.blok((-.333+i*.333, .03, -.26), (.327, .8, .16), STEEN, .04, wissel=.1)
t.blok((0, -.455, -.055), (1.0, .03, .05), GOUD, .008); zet('trede', t, False)
k = Bouw(); k.draai((0, 0, 0), [(.8, 0), (.8, .12), (.62, .18), (.62, .3), (.4, .42), (.34, .9), (.4, 1.35), (.6, 1.5), (.6, 1.62), (0, 1.64)], LICHT, 28); k.draai((0, 0, 0), [(.405, .86), (.36, .9), (.405, .94)], GOUD, 28); zet('kroonzuil', k, False)
k = Bouw(); k.draai((0, 0, 0), [(.42, 0), (.46, .04), (.46, .13), (.42, .17)], GOUD, 24)
for i in range(5):
    a = 2*pi*i/5-pi/2; k.voeg([(.45*cos(a-.42), .45*sin(a-.42), .15), (.45*cos(a+.42), .45*sin(a+.42), .15), (.5*cos(a), .5*sin(a), .58)], [[0, 1, 2], [2, 1, 0]], '#ffd66e'); k.bol((.51*cos(a), .51*sin(a), .62), .06, '#fff0b0', 8, 1); k.bol((.47*cos(a), .47*sin(a), .09), .05, ('#d8283a', '#3f9fe8')[i % 2], 8)
k.draai((0, 0, 0), [(.40, .1), (.36, .32), (.2, .46), (0, .5)], '#8f2433', 20); zet('kroon', k, False)
k = Bouw(); k.draai((0, 0, 0), [(0, -.18), (.055, -.17), (.055, .15), (.045, .17), (0, .155)], '#f7ecd2', 9); k.draai((0, 0, 0), [(0, .17), (.032, .21), (.026, .27), (0, .36)], '#ffd27a', 7, 1); zet('kaars', k, False)
bpy.ops.export_scene.gltf(filepath=os.path.join(UIT, 'zaal.glb'), export_format='GLB', export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_texcoords=False, export_normals=False)
print('KLAAR', {o.name: len(o.data.polygons) for o in bpy.data.objects}, round(os.path.getsize(os.path.join(UIT, 'zaal.glb'))/1e6, 2), 'MB')
