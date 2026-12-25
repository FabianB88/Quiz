"""De spelers van Sterrenburcht: dierentovenaars uit losse, beweegbare delen (lijf, hoofd, armL, armR, hoed, staart).
blender -b --factory-startup -P figuren.py -- <uitmap>   maakt figuren.glb. Kleur en schaduw in kieren zitten in de hoekpunten."""
import bpy, bmesh, math, random, sys, os
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
UIT = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
pi, sin, cos = math.pi, math.sin, math.cos

def hexk(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def mat(n, ruw, metaal=0, gloed=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = ruw; b.inputs['Metallic'].default_value = metaal
    v = m.node_tree.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Kleur'; m.node_tree.links.new(v.outputs[0], b.inputs['Base Color'])
    return m
STOF, GLANS, GLOED = mat('stof', .78), mat('glans', .16), mat('gloed', .4)

class Deel:
    """Verzamelt vormen tot één mesh met kleur per vlakhoek; draaipunt = scharnier."""
    def __init__(s, naam, spil=(0, 0, 0)): s.naam, s.spil, s.v, s.f, s.k, s.m = naam, Vector(spil), [], [], [], []
    def voeg(s, V, F, kleur, m=0, M=None):
        o = len(s.v); s.v += [(M @ Vector(p)) if M else Vector(p) for p in V]
        k = kleur if callable(kleur) else (lambda p, c=hexk(kleur): c)
        for f in F: s.f.append([o + i for i in f]); s.k.append([k(Vector(V[i])) for i in f]); s.m.append(m)
    def bol(s, p, r, kleur, n=18, rot=None, m=0, vorm=None):
        r = (r, r, r) if isinstance(r, (int, float)) else r; V, F = [], []; h = n * 2 // 3
        for i in range(h + 1):
            t = pi * i / h
            for j in range(n):
                a = 2 * pi * j / n; q = Vector((sin(t) * cos(a), sin(t) * sin(a), cos(t)))
                if vorm: q = Vector(vorm(q))
                V.append(q)
        for i in range(h):
            for j in range(n): F.append([i*n+j, (i+1)*n+j, (i+1)*n+(j+1) % n, i*n+(j+1) % n])
        M = Matrix.Translation(p) @ (rot.to_matrix().to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*r, 1)); s.voeg(V, F, kleur, m, M)
    def draai(s, prof, kleur, n=32, m=0, M=None, rand=None, krom=None, gat=None):
        """Draaivorm uit [(straal, hoogte)...]; rand(a, t) vervormt de straal, krom(z) verschuift het midden."""
        V, F = [], []; L = len(prof)
        for i, (r, z) in enumerate(prof):
            for j in range(n):
                a = 2 * pi * j / n; q = r * (rand(a, i / (L - 1)) if rand else 1); d = krom(z) if krom else (0, 0, 0)
                V.append((q * cos(a) + d[0], q * sin(a) + d[1], z + d[2]))
        for i in range(L - 1):
            for j in range(n): F.append([i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j])
        s.voeg(V, F, kleur, m, M)
    def buis(s, P, R, kleur, n=10, m=0, plat=1):
        P = [Vector(p) for p in P]; V, F = [], []; ref = Vector((0, 0, 1))
        for i, p in enumerate(P):
            t = (P[min(i+1, len(P)-1)] - P[max(i-1, 0)]).normalized(); a = t.cross(ref if abs(t.dot(ref)) < .95 else Vector((1, 0, 0))).normalized(); b = t.cross(a)
            r = R[i] if isinstance(R, (list, tuple)) else R
            for j in range(n): h = 2*pi*j/n; V.append(p + a * cos(h) * r + b * sin(h) * r * plat)
        for i in range(len(P) - 1):
            for j in range(n): F.append([i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j])
        F.append(list(range(n))[::-1]); F.append([(len(P)-1)*n+j for j in range(n)]); s.voeg(V, F, kleur, m)
    def ster(s, p, r, kleur, norm=(0, -1, 0), dik=.03, m=2, punten=5):
        V = []; q = Vector((0, 0, 1)).rotation_difference(Vector(norm).normalized())
        for i in range(punten * 2): a = pi/2 + pi*i/punten; e = r if i % 2 == 0 else r * .45; V.append((e*cos(a), e*sin(a), 0))
        V += [(0, 0, dik), (0, 0, -dik)]; N = punten * 2; F = [[i, (i+1) % N, N] for i in range(N)] + [[(i+1) % N, i, N+1] for i in range(N)]
        s.voeg(V, F, kleur, m, Matrix.Translation(p) @ q.to_matrix().to_4x4())

def maak(naam, delen, glad=True):
    ouder = bpy.data.objects.new(naam, None); bpy.context.scene.collection.objects.link(ouder)
    alle, vlak = [], []
    for d in delen:
        o = len(alle); alle += d.v; vlak += [[o + i for i in f] for f in d.f]
    boom = BVHTree.FromPolygons(alle, vlak); rng = random.Random(4); R = []
    while len(R) < 26:
        q = Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-1, 1)))
        if .1 < q.length < 1: R.append(q.normalized())
    for d in delen:
        me = bpy.data.meshes.new(f'{naam}_{d.naam}'); me.from_pydata([p - d.spil for p in d.v], [], d.f); me.update()
        bm = bmesh.new(); bm.from_mesh(me); lg = bm.faces.layers.int.new('nr')
        for i, f in enumerate(bm.faces): f[lg] = i
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.verts.ensure_lookup_table(); ao = {}
        for v in bm.verts:
            n = v.normal; p = v.co + d.spil + n * .012; hit = tot = 0
            for q in R:
                c = q.dot(n)
                if c <= .05: continue
                tot += c; h = boom.ray_cast(p, q, .55)
                if h[0]: hit += c * (1 - h[3] / .55) ** .6
            ao[v.index] = 1 - .72 * (hit / tot if tot else 0)
        # kleur per hoek terugzoeken op afstand: vlakken houden hun volgorde
        data = []
        for f in bm.faces:
            f.smooth = glad; K = d.k[f[lg]]; f.material_index = d.m[f[lg]]
            orig = [d.v[i] - d.spil for i in d.f[f[lg]]]
            for l in f.loops:
                i = min(range(len(orig)), key=lambda e: (orig[e] - l.vert.co).length_squared); a = ao[l.vert.index] if d.m[f[lg]] != 2 else 1
                data.append([min(1, c * (a ** (1 if j == 0 else 1.12))) for j, c in enumerate(K[i])] + [1])
        bm.faces.layers.int.remove(lg); bm.to_mesh(me); bm.free()
        at = me.color_attributes.new('Kleur', 'FLOAT_COLOR', 'CORNER')
        for i, c in enumerate(data): at.data[i].color = c
        me.color_attributes.active_color = at
        for m in (STOF, GLANS, GLOED): me.materials.append(m)
        ob = bpy.data.objects.new(f'{naam}_{d.naam}', me); ob.location = d.spil; ob.parent = ouder; bpy.context.scene.collection.objects.link(ob)
        mod = ob.modifiers.new('hoek', 'EDGE_SPLIT'); mod.split_angle = 1.15; mod.use_edge_sharp = False
    return ouder

GOUD = '#f3bf45'
def lijf(D):
    """Mantel met plooien, gouden zoom, das en gesp; schoentjes eronder."""
    b = Deel('lijf'); k, k2, das1, das2 = D['mantel'], D['voering'], D['das'][0], D['das'][1]
    plooi = lambda a, t: 1 + (.085 * cos(a * 9 + .5) + .03 * cos(a * 4)) * max(0, 1 - t * 1.45) ** 1.2
    prof = [(.50, .07), (.515, .11), (.50, .17), (.465, .27), (.42, .38), (.375, .50), (.34, .61), (.315, .70), (.29, .77), (.24, .83), (.13, .87)]
    def km(p):
        z = p.z
        if z < .145: return hexk(GOUD)
        a = math.atan2(p.y, p.x); voor = abs((a + pi/2 + pi) % (2*pi) - pi)
        return hexk(k2) if voor < .27 - .1 * z else hexk(k)
    b.draai(prof, km, 54, rand=plooi); b.draai([(.02, .10), (.49, .075)], k2, 54, rand=plooi)
    b.draai([(.347, .565), (.372, .572), (.372, .612), (.345, .62)], '#6b4025', 40); b.bol((0, -.372, .592), (.055, .02, .045), GOUD, 12, m=1)
    for x in (-1, 1): b.bol((x*.17, -.3, .055), (.115, .19, .075), '#4a2b1c', 16); b.bol((x*.17, -.47, .075), (.045, .05, .045), '#5c3825', 10)
    for i in range(26):   # das: strepen rond de hals
        a = 2*pi*i/26; b.bol((.235*cos(a), .215*sin(a), .855 + .018*sin(a*2)), (.085, .07, .085), das1 if i // 2 % 2 else das2, 10, Quaternion((0, 0, 1), a + pi/2))
    for x, L in ((.1, .34), (.2, .26)):
        P = [(x + .02*sin(i/9*3), -.262 - .105*(i/9), .84 - L*(i/9)) for i in range(10)]
        b.buis(P, [.066]*10, lambda p, a=das1, c=das2, L=L: hexk(a if int((.84 - p.z)/L*5.99) % 2 else c), 14, plat=.36)
    if D.get('embleem', 1): b.ster((-.17, -.318, .70), .06, GOUD, (-.4, -1, .25), m=1)
    return b
def arm(D, z, staf=False):
    a = Deel('armR' if z < 0 else 'armL', (z*.27, 0, .76)); P = [(z*.25, 0, .75), (z*.36, -.03, .67), (z*.45, -.08, .56), (z*.505, -.135, .47)]
    a.buis(P, [.085, .105, .13, .158], D['mantel'], 18); a.buis([(z*.494, -.125, .485), (z*.512, -.142, .455)], [.164, .168], GOUD, 18)
    h = (z*.525, -.165, .425); a.bol(h, (.09, .09, .085), D.get('poot', D['vacht']), 14)
    a.bol((z*.47, -.21, .45), (.035, .04, .04), D.get('poot', D['vacht']), 8)
    if staf:
        a.buis([(z*.52, -.10, .38), (z*.53, -.25, .52), (z*.545, -.41, .69)], [.022, .019, .011], '#7a4a2a', 8); a.bol((z*.525, -.16, .43), (.03, .03, .03), GOUD, 8, m=1)
        a.bol((z*.547, -.425, .706), .03, '#fff3b0', 10, m=2)
    return a
H = Vector((0, 0, .92))   # nek
def ogen(h, D, x=.165, y=-.40, z=1.27, r=.098, wit='#ffffff'):
    global OOG; iris = D.get('oog', '#6b3d1e'); kopdeel = h; h = OOG = Deel('ogen', (0, y, z))
    for s in (-1, 1):
        kijk = Vector((s*.22, -1, .06)).normalized(); p = Vector((s*x, y, z)); q = Vector((0, 0, 1)).rotation_difference(kijk)
        h.bol(p, (r, r*.62, r*1.16), wit, 18, m=1)
        voor = p + Vector((s*.012 - s*.02, -r*.50, .004)); h.bol(voor, (r*.70, r*.86, r*.24), iris, 18, q, m=1); h.bol(voor + kijk*r*.10, (r*.44, r*.56, r*.20), '#120b0d', 16, q, m=1)
        h.bol(voor + kijk*r*.22 + Vector((-.022, 0, .034)), (r*.19, r*.10, r*.21), '#ffffff', 10, m=2); h.bol(voor + kijk*r*.24 + Vector((.02, 0, -.026)), r*.085, '#ffffff', 8, m=2)
        wk = D.get('brauw', '#3a2415'); kopdeel.buis([(s*(x-.075), y-.040, z+r*1.50), (s*x, y-.055, z+r*1.62), (s*(x+.085), y-.004, z+r*1.36)], [.010, .017, .009], wk, 8)
def mond(h, y, z, b=.07, k='#4a2018'): h.buis([(-b, y+.018, z+.018), (-b*.5, y, z-.008), (0, y-.004, z+.004), (b*.5, y, z-.008), (b, y+.018, z+.018)], [.007, .011, .010, .011, .007], k, 7)
def kop(h, D, r=(.43, .40, .39), kl=None, z=1.24): h.bol((0, 0, z), r, kl or D['vacht'], 34, vorm=lambda q: (q.x*(1+.10*max(0, -q.z)), q.y, q.z*(1 if q.z > 0 else .93)))
def oor(h, x, z, b, l, k, bin_, kant=.35, y=.03, punt=1.0, dik=.4):
    for s in (-1, 1):
        q = Quaternion((0, 1, 0), s*kant); vorm = lambda p: (p.x*(1-punt*.55*max(0, p.z)), p.y, p.z)
        h.bol((s*x, y, z), (b, b*dik, l), k, 16, q, vorm=vorm); h.bol(Vector((s*x, y, z)) + Vector((0, -b*dik*.55, -.01)), (b*.62, b*dik*.6, l*.74), bin_, 14, q, vorm=vorm)

def vos(D):
    h = Deel('hoofd', H); w = '#fff4e4'
    kv = lambda p: hexk(w) if p.y < -.25 and p.z < -.12 + .35*abs(p.x) else hexk(D['vacht']); h.bol((0, 0, 1.24), (.43, .39, .37), kv, 40, vorm=lambda q: (q.x*(1+.14*max(0, -q.z)), q.y, q.z))
    h.bol((0, -.37, 1.125), (.165, .24, .115), w, 22, vorm=lambda q: (q.x*(1-.42*max(0, -q.y)), q.y, q.z*(1-.25*max(0, -q.y)))); h.bol((0, -.40, 1.175), (.11, .20, .08), D['vacht'], 18, vorm=lambda q: (q.x*(1-.42*max(0, -q.y)), q.y, q.z))
    h.bol((0, -.60, 1.165), (.052, .042, .042), '#241311', 14, m=1); mond(h, -.545, 1.075, .06); oor(h, .285, 1.60, .135, .23, D['vacht'], '#40201a', .28); ogen(h, D, .175, -.335, 1.27)
    return h
def uil(D):
    h = Deel('hoofd', H); kop(h, D, (.45, .40, .41))
    for s in (-1, 1):
        q = Vector((0, 0, 1)).rotation_difference(Vector((s*.3, -1, .05)).normalized()); h.bol((s*.165, -.31, 1.25), (.215, .235, .07), '#f7e6c8', 24, q); h.bol((s*.165, -.325, 1.25), (.165, .18, .07), D['vlek'], 22, q)
        for i in range(3): h.bol((s*(.24+.05*i), .02, 1.60+.035*i), (.07-.012*i, .06, .11), D['vacht'], 12, Quaternion((0, 1, 0), s*(.5+.1*i)))
    ogen(h, D, .165, -.375, 1.255, .118); h.bol((0, -.42, 1.14), (.05, .085, .085), '#f0a02c', 16, vorm=lambda q: (q.x*(1-.5*max(0, -q.z)), q.y, q.z), m=1)
    for i in range(9): a = -1.1+i*.275; h.bol((.36*sin(a), -.33*cos(a), .985), (.045, .03, .05), D['vlek'] if i % 2 else '#f7e6c8', 8)
    return h
def das(D):
    h = Deel('hoofd', H); kv = lambda p: hexk('#26232b') if .20 < abs(p.x) < .62 and p.y < .62 and p.z > -.62 else hexk('#fbf6ec'); h.bol((0, 0, 1.24), (.42, .40, .37), kv, 44)
    h.bol((0, -.36, 1.12), (.17, .22, .13), '#fbf6ec', 22, vorm=lambda q: (q.x*(1-.3*max(0, -q.y)), q.y, q.z)); h.bol((0, -.575, 1.165), (.068, .05, .05), '#241311', 14, m=1); mond(h, -.54, 1.055, .075); oor(h, .33, 1.50, .1, .11, '#26232b', '#fbf6ec', .5, punt=.2); ogen(h, D, .175, -.345, 1.265, .092)
    return h
def egel(D):
    h = Deel('hoofd', H); kop(h, D, (.40, .37, .36)); rng = random.Random(2)
    for i in range(170):   # stekels
        t = math.acos(1 - 2*(i+.5)/170); a = i*2.39996; q = Vector((sin(t)*cos(a), sin(t)*sin(a), cos(t)))
        if q.y < -.30 - .25*max(0, -q.z) + .28*max(0, q.z) or q.z < -.62: continue
        p = Vector((q.x*.40, q.y*.38+.03, 1.25+q.z*.38)); e = (q + Vector((0, .35, .12))).normalized()*(.17+rng.random()*.05); h.buis([p-e*.1, p+e*.5, p+e], [.045, .03, .003], lambda v, c=(D['vlek'], '#f0dcb8')[i % 3 == 0]: hexk(c), 5)
    h.bol((0, -.36, 1.13), (.12, .19, .10), D['vacht'], 20, vorm=lambda q: (q.x*(1-.45*max(0, -q.y)), q.y, q.z)); h.bol((0, -.555, 1.16), (.055, .05, .05), '#241311', 14, m=1); mond(h, -.47, 1.06, .06); oor(h, .33, 1.44, .085, .09, D['vacht'], '#d98a78', .6, y=-.12, punt=.1); ogen(h, D, .165, -.335, 1.265, .094)
    return h
def rendier(D):
    h = Deel('hoofd', H); kop(h, D, (.38, .37, .38)); h.bol((0, -.34, 1.10), (.20, .23, .155), '#e8cda6', 24); h.bol((0, -.565, 1.165), .078, D.get('neus', '#e0252f'), 18, m=1); mond(h, -.535, 1.03, .085)
    oor(h, .42, 1.40, .085, .165, D['vacht'], '#e8b79c', 1.25); ogen(h, D, .155, -.325, 1.30, .092)
    for s in (-1, 1):
        G = '#c99a5c'; A = [Vector((s*.15, .02, 1.56)), Vector((s*.25, .04, 1.74)), Vector((s*.38, .02, 1.88)), Vector((s*.41, -.02, 2.06))]; h.buis(A, [.042, .036, .03, .014], G, 9)
        h.buis([A[1], A[1]+Vector((-s*.03, -.05, .15)), A[1]+Vector((-s*.04, -.06, .22))], [.028, .022, .009], G, 8); h.buis([A[2], A[2]+Vector((s*.10, -.02, .05)), A[2]+Vector((s*.17, -.02, .14))], [.026, .02, .009], G, 8)
    return h
def pinguin(D):
    h = Deel('hoofd', H); kv = lambda p: hexk('#fdfaf4') if p.y < -.30 and ((abs(p.x)-.36)**2/.17 + (p.z-.05)**2/.36 < 1 or (p.z < -.05 and abs(p.x) < .66)) else hexk(D['vacht']); h.bol((0, 0, 1.24), (.41, .385, .39), kv, 48)
    h.bol((0, -.42, 1.155), (.115, .15, .055), '#f59b25', 20, vorm=lambda q: (q.x*(1-.35*max(0, -q.y)), q.y, q.z), m=1); h.bol((0, -.41, 1.115), (.085, .11, .035), '#d97e14', 16, m=1); ogen(h, D, .155, -.345, 1.29, .092)
    for s in (-1, 1): h.bol((s*.27, -.315, 1.14), (.055, .02, .038), '#ffb3a8', 12)
    return h
def konijn(D):
    h = Deel('hoofd', H); kop(h, D, (.385, .37, .365)); w = '#ffffff'
    for s in (-1, 1): h.bol((s*.068, -.36, 1.115), (.095, .075, .078), w, 16)
    h.bol((0, -.43, 1.165), (.038, .03, .028), '#e8798c', 12, m=1)
    for s in (-1, 1): h.bol((s*.022, -.40, 1.03), (.021, .014, .038), w, 8, m=1)
    V = D['vacht']; h.buis([(-.15, .03, 1.52), (-.20, .05, 1.76), (-.22, .03, 1.98), (-.20, .0, 2.12)], [.07, .095, .085, .03], V, 14, plat=.45); h.buis([(-.15, -.005, 1.56), (-.198, .005, 1.76), (-.215, -.015, 1.96)], [.03, .055, .035], '#f4a9b2', 12, plat=.4)
    h.buis([(.15, .03, 1.52), (.24, .05, 1.76), (.36, .0, 1.86), (.47, -.06, 1.76)], [.07, .095, .085, .03], V, 14, plat=.45); ogen(h, D, .165, -.325, 1.27, .096)
    return h
def ijsbeer(D):
    h = Deel('hoofd', H); kop(h, D, (.43, .39, .38)); h.bol((0, -.36, 1.115), (.175, .16, .125), '#ffffff', 22); h.bol((0, -.51, 1.175), (.07, .05, .05), '#241a1c', 14, m=1); mond(h, -.505, 1.065, .07); oor(h, .33, 1.54, .115, .115, D['vacht'], '#e9bcb4', .4, punt=.05); ogen(h, D, .165, -.345, 1.275, .084)
    for s in (-1, 1): h.bol((s*.29, -.325, 1.13), (.06, .02, .042), '#ffb8ae', 12)
    return h
def kat(D):
    h = Deel('hoofd', H); kop(h, D, (.42, .375, .355))
    for s in (-1, 1):
        h.bol((s*.058, -.365, 1.12), (.082, .07, .065), D['vlek'], 16)
        for i in range(3): h.buis([(s*.12, -.40, 1.12+.02*(i-1)), (s*.30, -.42, 1.13+.05*(i-1)), (s*.45, -.37, 1.12+.075*(i-1))], [.006, .005, .002], '#f4efe6', 5)
    h.bol((0, -.425, 1.165), (.036, .028, .026), '#e8798c', 12, m=1); mond(h, -.42, 1.065, .06, '#1a1012'); oor(h, .27, 1.57, .14, .19, D['vacht'], '#e59aa6', .3); ogen(h, D, .175, -.325, 1.27, .108); return h
def wasbeer(D):
    h = Deel('hoofd', H); kv = lambda p: hexk('#332e38') if p.y < -.42 and -.18 < p.z - .10*abs(p.x) < .30 and abs(p.x) > .10 else hexk('#f4efe8') if p.y < -.34 and (p.z < -.14 or .28 < p.z < .56) else hexk(D['vacht']); h.bol((0, 0, 1.24), (.43, .385, .36), kv, 48, vorm=lambda q: (q.x*(1+.10*max(0, -q.z)), q.y, q.z))
    h.bol((0, -.37, 1.12), (.13, .18, .10), '#f4efe8', 20, vorm=lambda q: (q.x*(1-.35*max(0, -q.y)), q.y, q.z)); h.bol((0, -.545, 1.155), (.05, .042, .042), '#241311', 14, m=1); mond(h, -.50, 1.06, .06); oor(h, .32, 1.54, .11, .125, D['vacht'], '#f4efe8', .4, punt=.3); ogen(h, {**D, 'brauw': '#f4efe8'}, .175, -.335, 1.265, .092); return h
def draak(D):
    h = Deel('hoofd', H); V = D['vacht']; kop(h, D, (.39, .37, .37)); h.bol((0, -.36, 1.115), (.215, .22, .135), V, 24); h.bol((0, -.36, 1.05), (.19, .195, .085), D['vlek'], 22)
    for s in (-1, 1):
        h.bol((s*.085, -.555, 1.185), (.036, .03, .03), V, 10); h.bol((s*.085, -.582, 1.185), (.015, .012, .017), '#1c3a2a', 8); h.buis([(s*.17, .05, 1.53), (s*.22, .10, 1.70), (s*.20, .20, 1.84)], [.062, .045, .006], '#f3dfae', 12)
        for i in range(3): h.buis([(s*.36, .02, 1.36-.09*i), (s*(.50-.02*i), .09, 1.42-.11*i), (s*(.59-.05*i), .13, 1.45-.13*i)], [.06, .04, .005], D['vlek'], 8, plat=.4)
        h.buis([(s*.075, -.50, 1.045), (s*.075, -.525, 1.0)], [.018, .003], '#ffffff', 7)
    for i in range(5): a = .1+i*.42; h.buis([(0, .36*sin(a)-.05, 1.24+.36*cos(a)), (0, .52*sin(a)-.03, 1.24+.50*cos(a))], [.055, .004], D['vlek'], 8)
    ogen(h, D, .165, -.32, 1.30, .10); return h
def muis(D):
    h = Deel('hoofd', H); kop(h, D, (.37, .36, .35)); h.bol((0, -.35, 1.12), (.12, .19, .095), D['vacht'], 20, vorm=lambda q: (q.x*(1-.45*max(0, -q.y)), q.y, q.z)); h.bol((0, -.55, 1.15), .045, '#ef8294', 14, m=1); mond(h, -.47, 1.05, .055)
    for s in (-1, 1):
        q = Quaternion((0, 1, 0), s*.5); h.bol((s*.38, .06, 1.55), (.215, .05, .215), D['vacht'], 22, q); h.bol((s*.375, .03, 1.545), (.155, .05, .155), '#f4a9b2', 20, q)
        for i in range(2): h.buis([(s*.10, -.43, 1.12+.03*i), (s*.36, -.42, 1.10+.08*i)], [.005, .002], '#5a4a4a', 5)
    ogen(h, D, .15, -.32, 1.27, .094); return h

def punthoed(D, z=1.565, s=1.0, kant=.0):
    p = Deel('hoed', (0, .02, z)); k, b = D['hoed'], D['hoedband']; krom = lambda q: ((q-z)**2*.33*(1 if kant >= 0 else -1), .02+(q-z)*.10+(q-z)**2*.12, 0)
    p.draai([(.0, z-.005), (.30*s, z-.012), (.44*s, z-.028), (.475*s, z-.016), (.44*s, z+.008), (.30*s, z+.03), (.272*s, z+.05), (.262*s, z+.13), (.212*s, z+.27), (.155*s, z+.42), (.10*s, z+.55), (.05*s, z+.66), (.0, z+.71)], k, 36, rand=lambda a, t: 1+(.05*cos(2*a+.6)+.022*cos(5*a) if t < .45 else .025*cos(3*a)), krom=lambda q: krom(q) if q > z+.12 else (0, .02, 0))
    p.draai([(.276*s, z+.042), (.288*s, z+.05), (.284*s, z+.105), (.266*s, z+.112)], b, 36, krom=lambda q: (0, .02, 0)); p.ster((0, -.272*s, z+.08), .052, GOUD, (0, -1, .1), m=1)
    for x, y, q, r in ((-.115, -.165, .25, .042), (.10, -.15, .34, .034), (.0, -.12, .46, .03), (-.16, .0, .36, .03), (.17, .06, .2, .036)):
        d = krom(z+q); n = Vector((x, y-.02, .06)); L = Vector((x, y, 0)).length; R = (.262-(q-.13)*.345)*s+.012; p.ster((x/L*R+d[0], y/L*R+d[1], z+q), r, '#ffe9a0', n, .012)
    top = krom(z+.70); p.bol((top[0], top[1], z+.71), .035, GOUD, 12, m=1); return p
def muts(D, z=1.50):
    p = Deel('hoed', (0, .02, z)); k, b = D['hoed'], D['hoedband']; krom = lambda q: ((q-z)**2*1.15, .04+(q-z)*.05, -(max(0, q-z-.22))**2*1.4)
    p.draai([(.34, z), (.325, z+.08), (.285, z+.18), (.22, z+.29), (.15, z+.40), (.09, z+.50), (.04, z+.57)], k, 34, krom=krom)
    for i in range(30): a = 2*pi*i/30; p.bol((.345*cos(a), .325*sin(a)+.03, z+.005), (.062, .062, .058), '#fff7ea' if b == 'bont' else b, 9)
    d = krom(z+.57); p.bol((d[0], d[1], z+.57+d[2]), .082, '#fff7ea', 14); p.ster((-.06, -.335, z+.10), .05, '#ffe9a0', (-.1, -1, .3), .015); return p
def krans(D, z=1.55):
    p = Deel('hoed', (0, .02, z)); rng = random.Random(7)
    for i in range(26):
        a = 2*pi*i/26; c = Vector((.30*cos(a), .28*sin(a)+.02, z+.01*sin(3*a))); q = Quaternion((0, 0, 1), a+.7+rng.uniform(-.4, .4)) @ Quaternion((0, 1, 0), rng.uniform(-.7, .1)); p.bol(c, (.105, .04, .022), ('#2f7d43', '#3c9551', '#23653a')[i % 3], 9, q, vorm=lambda e: (e.x, e.y*(1-.35*abs(cos(e.x*7))), e.z))
    for i in range(7): a = 2*pi*i/7-pi/2; p.bol((.325*cos(a), .305*sin(a)+.02, z+.045), .036, '#e0252f', 11, m=1)
    p.ster((0, -.30, z+.13), .085, '#ffe08a', (0, -1, .05), .03); return p

def staart(D, soort):
    t = Deel('staart', (0, .32, .32)); V, L = D['vacht'], D.get('vlek', '#ffffff')
    if soort == 'pluim':
        P = [(0, .30, .30), (.06, .50, .28), (.13, .68, .40), (.17, .74, .60), (.14, .70, .82), (.10, .64, .97)]; punt = D.get('staartpunt', '#fff4e4'); t.buis(P, [.05, .13, .18, .18, .13, .02], lambda p: hexk(punt) if p.z > .74 else hexk(V), 16)
    if soort == 'ring': P = [Vector((.03*i, .30+.055*i-.002*i*i, .26+.004*i*i)) for i in range(13)]; [t.bol(p, (.105 if i < 11 else .07, .075, .10), V if i // 2 % 2 else '#332e38', 12) for i, p in enumerate(P)]
    if soort == 'dun': t.buis([(0, .30, .25), (.10, .55, .16), (.28, .68, .26), (.34, .66, .48), (.24, .62, .62)], [.035, .03, .026, .022, .012] if D.get('muis') else [.05, .05, .048, .045, .03], '#ef9fa9' if D.get('muis') else V, 10)
    if soort == 'bol': t.bol((0, .44, .33), .13, '#ffffff' if V != '#ffffff' else V, 14)
    if soort == 'draak': t.buis([(0, .28, .22), (.10, .55, .13), (.27, .72, .15), (.42, .74, .30)], [.15, .11, .075, .03], V, 14); t.bol((.46, .74, .37), (.09, .03, .10), L, 12, vorm=lambda q: (q.x*(1-.6*max(0, q.z)), q.y, q.z))
    return t if t.v else None

DAS = {'rood': ('#c8283a', '#fbf3e6'), 'groen': ('#2f8a55', '#eef2ea'), 'blauw': ('#2f6fd6', '#e9eef7'), 'paars': ('#7b3fb5', '#f0c4e4')}
def T(vacht, mantel, voering, das_, hoed, band, kap='punt', **x): return dict(vacht=vacht, mantel=mantel, voering=voering, das=DAS[das_], hoed=hoed, hoedband=band, kap=kap, **x)
DIEREN = {
 'vos': (vos, T('#e8752a', '#23407e', '#f0c667', 'rood', '#23407e', '#c8283a', staart='pluim', oog='#7a4a14', poot='#40201a')),
 'uil': (uil, T('#8a5c3c', '#5b2f86', '#c9a2e6', 'groen', '#5b2f86', '#f3bf45', vlek='#c08a58', oog='#e79a1a', poot='#8a5c3c')),
 'das': (das, T('#4a4650', '#8f2433', '#f3d9a4', 'groen', '#8f2433', 'bont', 'muts', oog='#4a2f1a', poot='#26232b', staart='bol')),
 'egel': (egel, T('#e6bd8c', '#2c6e4d', '#d7ecb0', 'rood', '#2c6e4d', '#6b4025', 'krans', vlek='#6a4128', oog='#3f2413')),
 'rendier': (rendier, T('#a9713f', '#b3283a', '#f7ead2', 'groen', '#2f7d43', '#e0252f', 'krans', oog='#3a2010', poot='#5a3820', staart='bol')),
 'pinguin': (pinguin, T('#2b3350', '#1c7f94', '#d5f3f5', 'rood', '#1c7f94', 'bont', 'muts', oog='#25528a', poot='#2b3350')),
 'konijn': (konijn, T('#f3ece6', '#c24f86', '#ffe0ec', 'blauw', '#c24f86', '#ffffff', 'krans', oog='#8a3558', staart='bol')),
 'ijsbeer': (ijsbeer, T('#f4f6fa', '#2f62b8', '#d8ecff', 'rood', '#2f62b8', '#eef4ff', oog='#2b3a55', staart='bol')),
 'kat': (kat, T('#3a3346', '#c9871f', '#fff0c2', 'paars', '#4a2a7a', '#c9871f', vlek='#51485f', oog='#6fc13a', brauw='#8d82a0', staart='dun')),
 'wasbeer': (wasbeer, T('#8b8894', '#3f7d3a', '#e6f2c8', 'blauw', '#3f7d3a', 'bont', 'muts', oog='#5a3a1a', poot='#332e38', staart='ring')),
 'draak': (draak, T('#4fae6a', '#6a2a8a', '#f3c5f0', 'rood', '#6a2a8a', '#f3bf45', vlek='#f2d06b', oog='#d8541f', brauw='#2c6e4d', staart='draak')),
 'muis': (muis, T('#b9b2bd', '#d9622b', '#ffe6bf', 'blauw', '#23407e', '#d9622b', oog='#33212b', muis=1, staart='dun')),
}
for i, (n, (f, D)) in enumerate(DIEREN.items()):
    delen = [lijf(D), f(D), arm(D, 1), arm(D, -1, True)]; delen.append(OOG)
    delen.append({'punt': punthoed, 'muts': muts, 'krans': krans}[D['kap']](D)); s = staart(D, D.get('staart')); delen += [s] if s else []
    maak(n, delen)

# Professor Vlok, de sneeuwpop die het spel leidt
b = Deel('lijf'); W = '#f6f9ff'; b.bol((0, 0, .42), (.52, .50, .46), W, 36); b.bol((0, 0, .98), (.37, .35, .33), W, 32)
for z, y in ((.62, -.475), (.90, -.345), (1.05, -.345)): b.bol((0, y, z), .036, '#20202a', 12, m=1)
for i in range(26): a = 2*pi*i/26; b.bol((.245*cos(a), .225*sin(a), 1.245+.015*sin(2*a)), (.085, .07, .08), '#7b3fb5' if i // 2 % 2 else GOUD, 10, Quaternion((0, 0, 1), a+pi/2))
b.buis([(.14+.03*sin(i/9*3), -.27-.075*sin(i/9*pi), 1.22-.42*i/9) for i in range(10)], [.07]*10, lambda p: hexk('#7b3fb5' if int((1.22-p.z)/.42*5.99) % 2 else GOUD), 14, plat=.36)
cape = lambda a, t: 1+.06*cos(a*8)*(1-t); V, F = [], []; n, m_ = 30, 9
for i in range(m_+1):
    t = i/m_
    for j in range(n+1): a = .18*pi+(.64*pi)*j/n*1.0; a = pi*.5+(j/n-.5)*1.25*pi; r = (.66-.40*t)*cape(a, t); V.append((r*cos(a), r*sin(a)*.98, .10+1.12*t))
for i in range(m_):
    for j in range(n): F.append([i*(n+1)+j, i*(n+1)+j+1, (i+1)*(n+1)+j+1, (i+1)*(n+1)+j])
b.voeg(V, F, '#4a2a7a'); b.voeg([(x*.965, y*.965, z) for x, y, z in V], [f[::-1] for f in F], '#e7b93f')
N = Vector((0, 0, 1.27)); h = Deel('hoofd', N); h.bol((0, 0, 1.55), (.345, .33, .32), W, 34); D = dict(oog='#2f6fd6', brauw='#ffffff'); ogen(h, D, .135, -.27, 1.60, .085)
h.buis([(0, -.30, 1.50), (.01, -.47, 1.495), (.02, -.62, 1.475)], [.055, .036, .006], '#f2832a', 14)
for s in (-1, 1): h.buis([(s*.01, -.335, 1.425), (s*.12, -.35, 1.405), (s*.22, -.30, 1.45), (s*.25, -.27, 1.50)], [.045, .042, .026, .006], '#ffffff', 10); h.bol((s*.21, -.265, 1.50), (.045, .02, .032), '#ffb8ae', 10)
h.buis([(-.07, -.325, 1.345), (0, -.335, 1.33), (.07, -.325, 1.345)], [.008, .012, .008], '#4a2018', 7)
h.draai([(.098, -.008), (.108, -.008), (.108, .008), (.098, .008)], GOUD, 28, 1, Matrix.Translation((.135, -.345, 1.60)) @ Matrix.Rotation(pi/2, 4, 'X')); h.buis([(.24, -.33, 1.58), (.29, -.27, 1.45), (.25, -.24, 1.32)], .006, GOUD, 6, 1)
def tak(z):
    a = Deel('armR' if z < 0 else 'armL', (z*.32, 0, 1.06)); K = '#6b4630'; P = [(z*.30, 0, 1.06), (z*.50, -.05, 1.0), (z*.66, -.14, 1.08), (z*.76, -.20, 1.20)]; a.buis(P, [.035, .03, .026, .02], K, 8)
    for d in ((.09, -.02, .10), (.0, -.03, .13), (-.09, -.04, .07)): a.buis([P[3], Vector(P[3])+Vector((z*d[0], d[1], d[2]))], [.017, .006], K, 6)
    if z < 0: a.buis([(z*.74, -.10, 1.02), (z*.77, -.24, 1.24), (z*.82, -.42, 1.54)], [.024, .021, .012], '#4a2a1a', 8); a.ster((z*.825, -.435, 1.575), .085, '#fff0a0', (0, -1, .3), .03)
    return a
maak('vlok', [b, h, OOG, tak(1), tak(-1), punthoed(dict(hoed='#4a2a7a', hoedband=GOUD), 1.80, .92)])
if '--bekijk' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=os.path.join(UIT, 'figuren.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(UIT, 'figuren.glb'), export_format='GLB', export_apply=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_texcoords=False)
print('KLAAR', sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'), 'vlakken', round(os.path.getsize(os.path.join(UIT, 'figuren.glb'))/1e6, 2), 'MB')
