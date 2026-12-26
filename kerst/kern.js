// Gedeeld door laptop en telefoon: hulpjes, spreuken, talenten en geluid.
'use strict';
const $ = (s, w = document) => w.querySelector(s), $$ = (s, w = document) => [...w.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kies = (a) => a[Math.floor(Math.random() * a.length)], klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const hussel = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const la = { pak(k) { try { return JSON.parse(localStorage.getItem('sterrenburcht-' + k)); } catch { return null; } }, leg(k, v) { try { localStorage.setItem('sterrenburcht-' + k, JSON.stringify(v)); } catch { /* vol of privémodus */ } } };
const en = (L) => (L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' en ' + L.at(-1));
const PREFIX = 'sterrenburcht-fb88-';
const KLEUREN = ['#c8283a', '#d98d1f', '#2f8a55', '#2f6fd6'], LETTERS = ['A', 'B', 'C', 'D'];
const DIEREN = { vos: 'Vos', rendier: 'Rendier', uil: 'Uil', konijn: 'Konijn', draak: 'Draak', pinguin: 'Pinguïn', kat: 'Kat', egel: 'Egel', ijsbeer: 'IJsbeer', das: 'Das', wasbeer: 'Wasbeer', muis: 'Muis' };
/// Speciale tovenaars: vrij te spelen met winststerren. [naam, prijs, geheim?]
const SPECIAAL = { panda: ['Panda', 3], elf: ['Kerstelf', 3], koek: ['Peperkoekman', 5], spook: ['Spookje', 6], yeti: ['Yeti', 8], robot: ['Robot', 10], feniks: ['Feniks', 12], eenhoorn: ['Eenhoorn', 15], sterrenhert: ['Sterrenhert', 40, 1] };
const SABOTAGE = {
  ijs: ['🧊', 'IJskluister', 'De antwoorden zijn bevroren: tik het ijs stuk', '#8fe6ff'],
  sneeuw: ['❄️', 'Sneeuwjacht', 'Je scherm sneeuwt dicht: veeg het schoon', '#eaf6ff'],
  letters: ['🪶', 'Letterdief', 'De helft van de letters is gestolen', '#ffd27a'],
  spiegel: ['🪞', 'Spiegelspreuk', 'Alles staat in spiegelschrift', '#cfc4ff'],
  wervel: ['🌪️', 'Wervelwind', 'De antwoorden wisselen steeds van plek', '#9fd0ff'],
  elfen: ['🧝', 'Elfenbende', 'Brutale elfen gaan voor de antwoorden zitten', '#9dffa8'],
  kaars: ['🕯️', 'Kaarslicht', 'Het licht gaat uit: zoek met je vinger', '#ffb45e'],
  krimp: ['🔍', 'Krimpdrank', 'De antwoorden zijn piepklein', '#ff9fd6'],
  runen: ['🗝️', 'Runenslot', 'Tik eerst de runen op volgorde', '#ffe08a'],
  dubbel: ['👥', 'Dubbelgangers', 'Nepantwoorden vol tikfouten: trap er niet in', '#c08bff'],
  tol: ['🎡', 'Tolbetovering', 'Het hele bord draait rond', '#ff8f7a'],
  papier: ['🎁', 'Pakpapier', 'De antwoorden zijn ingepakt, en pakken zichzelf weer in', '#ff7a8c'],
};
const HULP = {
  vijftig: ['✂️', 'Halveerspreuk', 'Twee foute antwoorden verdwijnen', '#9dffa8'],
  dubbelster: ['🌟', 'Dubbelster', 'Deze vraag telt voor jou dubbel', '#ffe08a'],
  schild: ['🛡️', 'IJsschild', 'Sabotages kaatsen terug naar de afzender', '#8fe6ff'],
  bol: ['🔮', 'Glazen bol', 'Je ziet wat de anderen kiezen', '#c08bff'],
  bliksem: ['⚡', 'Bliksemveer', 'Goed? Dan krijg je de volle snelheidsbonus en 150 extra', '#fff3a0'],
  dief: ['🧤', 'Puntendief', 'Goed? Dan steel je 300 punten van de koploper', '#ff9f6b'],
  sok: ['🧦', 'Warme sok', 'Ook een fout antwoord levert 500 punten op', '#ff8fa3'],
  echo: ['🔔', 'Tweede kans', 'Fout? Dan mag je nog één keer kiezen', '#ffd27a'],
};
const TALENT = {
  bezem: ['🧹', 'Inhaalbezem', 6, 'Sta je in de onderste helft? Dan tellen je goede antwoorden 30% extra'],
  jas: ['🧥', 'Dikke winterjas', 5, 'Sabotages werken bij jou maar half zo sterk'],
  amulet: ['🧿', 'Spiegelamulet', 6, 'De eerste sabotage kaatst terug. Laadt op bij elke winkel'],
  hoed: ['🎩', 'Diepe hoed', 4, 'Je mag voortaan uit een extra kaart kiezen'],
  staf: ['🪄', 'Scherpe toverstaf', 5, 'Jouw sabotages zijn een stuk sterker'],
  klaver: ['🍀', 'Geluksklaver', 5, 'Professor Vlok helpt je al bij een kleine achterstand'],
  beurs: ['👛', 'Toverbeurs', 4, 'Een extra munt bij elk goed antwoord'],
  koek: ['🍪', 'Troostkoek', 4, 'Sta je in de onderste helft? Dan geeft een fout antwoord toch 250 punten'],
  laars: ['🥾', 'Zevenmijlslaars', 9, 'Je begint in de finale een tree hoger'],
};
/// Garderobe: kleren voor de lol, zonder krachten. [plaatje, naam, prijs, plek, met winststerren?]; per plek draag je er één.
const KLEDING = {
  muts: ['🎅', 'Kerstmuts', 1, 'hoofd'], gewei: ['🦌', 'Gewei', 2, 'hoofd'], pet: ['🚁', 'Draaipet', 2, 'hoofd'], kroon: ['👑', 'Kroontje', 4, 'hoofd'],
  snor: ['🥸', 'Deftige snor', 1, 'gezicht'], zonbril: ['🕶️', 'Zonnebril', 2, 'gezicht'], sterbril: ['🤩', 'Sterrenbril', 3, 'gezicht'],
  strik: ['🎀', 'Vlinderstrik', 1, 'hals'], lampjes: ['💡', 'Kerstlampjes', 3, 'hals'],
  feest: ['🥳', 'Feesthoed', 1, 'hoofd'], piraat: ['🏴‍☠️', 'Piraat', 2, 'hoofd', 1], aureool: ['😇', 'Aureool', 3, 'hoofd', 1],
  neus: ['🔴', 'Rode neus', 1, 'gezicht'], monocle: ['🧐', 'Monocle', 2, 'gezicht', 1],
  bel: ['🔔', 'Rinkelbel', 2, 'hals'], medaille: ['🏅', 'Medaille', 3, 'hals', 1],
  zuurstok: ['🍭', 'Zuurstok', 2, 'hand'], sterrenkring: ['💫', 'Sterrenkring', 6, 'sfeer', 1],
  gitaar: ['🎸', 'Gitaar', 2, 'rug', 1], raket: ['🚀', 'Raketrugzak', 4, 'rug', 1], drakenvleugel: ['🐲', 'Drakenvleugels', 5, 'rug', 1],
  cape: ['🦸', 'Sterrencape', 2, 'rug'], ballonnen: ['🎈', 'Ballonnen', 3, 'rug'], vleugels: ['🧚', 'Elfenvleugels', 4, 'rug'],
};
/// Ook toverspullen hebben een plek. Wat je niet laat zien zit in je rugzak: de kracht werkt gewoon door.
const PLEK = { bezem: 'rug', jas: 'jas', amulet: 'hals', hoed: 'hoofd', staf: 'hand', klaver: 'oor', beurs: 'heup', koek: 'zak', laars: 'voeten' }, plekVan = (k) => KLEDING[k]?.[3] || PLEK[k];
/// Alles wat te zien is: per plek één ding. Een toverding waarover je niets gekozen hebt, is gewoon te zien.
const draagt = (p) => { const A = p.aan || {}, U = {}; for (const k of p.talent || []) if (A[PLEK[k]] === undefined || A[PLEK[k]] === k) U[PLEK[k]] = k; for (const [w, k] of Object.entries(A)) if (KLEDING[k] && (p.kast || []).includes(k)) U[w] = k; return Object.values(U); };
/// Kleren die een telefoon van een vorig spel meebrengt, nagekeken.
const kastVan = (d) => { const kast = [...new Set(Array.isArray(d?.kast) ? d.kast : [])].filter((k) => typeof k === 'string' && Object.hasOwn(KLEDING, k)), aan = {}; for (const k of Object.values(d?.aan || {})) if (kast.includes(k)) aan[plekVan(k)] = k; const vrij = [...new Set(Array.isArray(d?.vrij) ? d.vrij : [])].filter((k) => typeof k === 'string' && Object.hasOwn(SPECIAAL, k)); return { kast, aan, vrij, win: Math.max(0, Math.min(9999, Math.round(+d?.win) || 0)) }; };
/// Winststerren over: alles wat je ooit won, min wat je ermee kocht. Zo klopt het ook als je op twee laptops speelt.
const sterren = (p) => Math.max(0, (p.win || 0) - (p.kast || []).reduce((n, k) => n + (KLEDING[k]?.[4] ? KLEDING[k][2] : 0), 0) - (p.vrij || []).reduce((n, k) => n + (SPECIAAL[k]?.[1] || 0), 0));
const magDier = (p, k) => typeof k === 'string' && (Object.hasOwn(DIEREN, k) || (p?.vrij || []).includes(k));
const isSpreuk = (k) => !!(SABOTAGE[k] || HULP[k]), prijs = (k) => (TALENT[k] ? TALENT[k][2] : SABOTAGE[k] ? 2 : 3), TAS_MAX = 3;
/// Competitief: een goed antwoord begint op 1500 punten en zakt in twintig seconden naar 500.
const waard = (ms, dur) => 500 + Math.round(100 * klem(1 - (ms - 800) / Math.min(dur, 20000))) * 10;
const RACE = { tik: 65, dur: 25 }; // zoveel stappen tot de finish, en hooguit zoveel seconden
const GEBEURTENIS = {
  goud: ['👑', 'Gouden vraag', 'Alle punten tellen dubbel!'],
  storm: ['🌨️', 'Toverstorm', 'Professor Vlok betovert iedereen tegelijk'],
  jacht: ['🎯', 'Jacht op de koploper', 'Iedereen krijgt een kaart, behalve nummer één'],
  stil: ['🤫', 'Stille nacht', 'Geen spreuken, alleen je eigen kennis'],
  gul: ['🎅', 'Gulle ronde', 'Iedereen krijgt een kaart, zelfs de koploper'],
};
const spreuk = (k) => SABOTAGE[k] || HULP[k];

// ── Geluid: klokjes en celesta, alles zelf gemaakt ──
const Geluid = {
  c: null, aan: true, muziekAan: true,
  start() { if (!this.c) try { const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.uit = c.createGain(); this.uit.gain.value = 1.8; const d = c.createDelay(), f = c.createGain(), l = c.createBiquadFilter(); d.delayTime.value = .23; f.gain.value = .27; l.type = 'lowpass'; l.frequency.value = 2600; const k = this.eind = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 6; k.release.value = .2; k.connect(c.destination); this.uit.connect(k); this.uit.connect(d); d.connect(l).connect(f).connect(d); f.connect(k); } catch { /* geen geluid */ } if (this.c?.state === 'suspended') this.c.resume(); },
  toon(f, t, d, v = .1, soort = 'sine', f2) { const c = this.c; if (!c || !this.aan) return; const o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t; o.type = soort; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(this.uit); o.start(s); o.stop(s + d + .05); },
  bel(f, t = 0, v = .12, d = .9) { this.toon(f, t, d, v); this.toon(f * 2.01, t, d * .6, v * .38); this.toon(f * 4.03, t, d * .3, v * .16); },
  ruis(t, d, v = .1, f = 1200, f2 = 300) { const c = this.c; if (!c || !this.aan) return; const b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(), n = c.currentTime + t; s.buffer = b; q.type = 'bandpass'; q.Q.value = 1.2; q.frequency.setValueAtTime(f, n); q.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + d * .25); g.gain.exponentialRampToValueAtTime(.0001, n + d); s.connect(q).connect(g).connect(this.uit); s.start(n); },
  speel(k) {
    this.start(); if (!this.c || !this.aan) return; const B = (...a) => this.bel(...a), N = (...a) => this.toon(...a), r = (L, s, v, d) => L.forEach((f, i) => B(f, i * s, v, d));
    ({ klik: () => N(1150, 0, .06, .09), binnen: () => r([880, 1319], .07, .11, .5), erbij: () => r([659, 880, 1175], .09, .11), deuren: () => { this.ruis(0, 1.1, .16, 160, 90); r([392, 523, 659, 784], .14, .09); }, open: () => { this.ruis(0, .8, .10, 400, 1800); r([523, 659, 784, 1047, 1319], .08, .11, 1.3); }, start: () => r([523, 784, 1047], .1, .12), tik: () => N(1500, 0, .04, .05), tok: () => N(880, 0, .1, .1, 'triangle'),
      goed: () => { r([523, 659, 784, 1047], .1, .14, 1.2); }, fout: () => { N(233, 0, .3, .11, 'triangle', 208); N(196, .24, .55, .11, 'triangle', 165); }, niemand: () => [392, 370, 349, 311].forEach((f, i) => N(f, i * .32, i > 2 ? 1 : .32, .1, 'triangle', f * .97)),
      sabotage: () => { this.ruis(0, .7, .16, 2400, 200); N(880, 0, .6, .08, 'sawtooth', 110); }, hulp: () => r([784, 988, 1175, 1568, 1976], .06, .1, .8), kaart: () => { this.ruis(0, .16, .1, 3000, 900); B(988, .08, .08); }, munt: () => r([1319, 1760], .07, .1, .5), winkel: () => r([659, 784, 988, 784, 1175], .11, .1), stap: () => B(kies([659, 784, 880, 1047]), 0, .1, .5), goud: () => r([784, 988, 1175, 1568, 1175, 1568, 1976], .09, .13, 1.4), trap: () => { this.ruis(0, 1.6, .15, 120, 260); r([262, 330, 392, 523, 659, 784, 1047], .13, .12, 1.2); },
      eind: () => { [[523, 0], [523, .18], [523, .36], [698, .54], [880, .9], [784, 1.26], [698, 1.44], [880, 1.62], [1047, 1.98]].forEach(([f, t]) => { B(f, t, .15, 1.2); B(f / 2, t, .08, 1); }); r([1047, 1319, 1568, 2093], .1, .1, 2); } }[k] || (() => {}))();
  },
  // Effecten per spreuk: k = naam van de kaart.
  spreukklank(k) {
    this.start(); if (!this.c || !this.aan) return; const B = (...a) => this.bel(...a), N = (...a) => this.toon(...a), R = (...a) => this.ruis(...a), x = (n, f) => { for (let i = 0; i < n; i++) f(i, Math.random()); };
    ({ ijs: () => { x(9, (i, r) => B(1400 + r * 2200, i * .045, .07, .5)); R(.1, .5, .12, 6000, 2500); N(180, .32, .25, .2, 'triangle', 70); }, sneeuw: () => { R(0, .7, .16, 700, 2200); N(120, .5, .3, .28, 'sine', 45); R(.5, .3, .2, 500, 150); }, letters: () => x(12, (i, r) => { R(i * .06, .05, .12, 2500 + r * 2500, 1800); N(700 + r * 900, i * .06, .05, .04, 'square'); }), spiegel: () => x(8, (i) => B(2093 / (1 + i * .13), i * .07, .08, .7)), wervel: () => { R(0, .5, .2, 250, 1500); R(.4, .8, .2, 1500, 300); N(220, 0, .5, .05, 'sawtooth', 660); N(660, .5, .6, .05, 'sawtooth', 200); }, elfen: () => x(9, (i, r) => N(1100 + (i % 3) * 260 + r * 90, i * .085, .07, .1, 'triangle', 1500 + (i % 3) * 200)), kaars: () => { R(0, .35, .22, 1800, 200); N(330, .3, .9, .09, 'sine', 110); }, krimp: () => { N(300, 0, .7, .13, 'sine', 2400); x(5, (i) => N(1800 + i * 200, .55 + i * .06, .07, .07)); }, runen: () => { x(4, (i) => { N(310 - i * 30, i * .13, .12, .16, 'square', 200); R(i * .13, .07, .2, 3500, 1500); }); N(95, .55, .35, .28, 'triangle', 60); }, dubbel: () => [523, 659, 784].forEach((f, i) => { B(f, i * .1, .1, .6); B(f * 1.03, i * .1 + .07, .09, .6); }), tol: () => { N(160, 0, 1.1, .1, 'sawtooth', 900); x(8, (i) => N(900 + i * 40, i * .12 - i * i * .004, .05, .07)); }, papier: () => { x(10, (i, r) => R(i * .055, .07, .16, 1500 + r * 4500, 900)); B(1319, .6, .1, .6); },
      vijftig: () => { [0, .16].forEach((t) => { R(t, .07, .2, 5000, 2500); N(1700, t, .05, .1, 'square', 2300); }); B(1568, .34, .1); }, dubbelster: () => [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => B(f, i * .055, .1, 1.1)), schild: () => { N(130, 0, .9, .16, 'triangle', 262); B(1047, .1, .12, 1.4); B(1568, .18, .1, 1.4); }, bol: () => [330, 415, 494, 622].forEach((f, i) => { N(f, i * .12, 1.1, .07); B(f * 4, i * .12, .04, 1); }), bliksem: () => { R(0, .12, .4, 7000, 900); R(.08, .9, .28, 400, 80); N(1900, 0, .12, .1, 'sawtooth', 200); }, dief: () => x(7, (i, r) => B(1760 + (i % 2) * 330 + r * 60, i * .07, .09, .4)), sok: () => [523, 440, 523, 659].forEach((f, i) => { N(f, i * .15, .4, .11, 'triangle'); B(f * 2, i * .15, .04, .6); }), echo: () => [0, .32, .64].forEach((t, i) => B(1047, t, .2 / (i + 1), 1.4)) }[k] || (() => this.speel('sabotage')))();
  },
  sfx(k) { this.start(); if (!this.c || !this.aan) return; const B = (...a) => this.bel(...a), N = (...a) => this.toon(...a), R = (...a) => this.ruis(...a); ({ plof: () => { N(150, 0, .22, .24, 'sine', 50); R(0, .22, .22, 900, 200); }, muntregen: () => { for (let i = 0; i < 20; i++) B(1500 + Math.random() * 1400, i * .1 + Math.random() * .08, .05, .3); }, pijl: () => { N(500, 0, .75, .06, 'sine', 1900); R(.78, .5, .3, 900, 90); N(90, .78, .4, .25, 'sine', 40); for (let i = 0; i < 9; i++) R(.95 + i * .05, .04, .1, 5000, 3000); }, storm: () => { R(0, 1.6, .24, 300, 1300); R(1.3, 1.8, .22, 1300, 250); R(.6, .8, .3, 160, 60); }, stap: () => { N(210, 0, .06, .1, 'triangle', 120); N(190, .13, .06, .09, 'triangle', 110); }, deurdoor: () => [659, 880, 1109, 1319].forEach((f, i) => N(f, i * .05, .22, .07, 'sine', f * 1.3)), land: () => { N(170, 0, .14, .18, 'sine', 70); B(1175, .06, .07, .4); }, pakjes: () => { for (let i = 0; i < 11; i++) N(170 + Math.random() * 130, .5 + i * .12, .1, .15, 'triangle', 80); B(1568, .2, .08); }, alarm: () => [0, .28, .56].forEach((t) => { N(587, t, .16, .1, 'square', 740); }), fanfare: () => [[523, 0], [659, .12], [784, .24], [1047, .4]].forEach(([f, t]) => { N(f, t, .35, .09, 'sawtooth'); B(f * 2, t, .06); }) }[k] || (() => {}))(); },
  // Kerstmuziek als speeldoos. Alleen heel oude, rechtenvrije melodieën. Noot = toon + octaaf : tellen; akkoorden per maat.
  LIED: {
    jingle: { bpm: 178, maat: 4, bel: 1, n: 'E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2 E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 G4:1 G4:1 F4:1 D4:1 C4:4', a: 'C C C C F C D G C C C C F C G C' },
    wens: { bpm: 150, maat: 3, bel: 1, op: 1, n: 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 G4:1 C5:1 C5:1 C5:1 B4:2 B4:1 C5:1 B4:1 A4:1 G4:2 D5:1 E5:1 D5:1 C5:1 G5:1 G4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2', a: 'C F D G E Am G C C G D G G C G C' },
    hal: { bpm: 158, maat: 4, bel: 1, n: 'G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 D4:1.5 E4:.5 F4:1 D4:1 E4:1.5 F4:.5 G4:1 D4:1 E4:.5 F#4:.5 G4:1 A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:2 G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4:1 D4:1 C4:2', a: 'C C G C C C G C G C G G C C F C' },
    boom: { bpm: 104, maat: 3, op: 1, n: 'G4:1 C5:.75 C5:.25 C5:1 D5:1 E5:.75 E5:.25 E5:1.5 E5:.5 D5:.5 E5:.5 F5:1 B4:1 D5:1 C5:1 G4:1 C5:.75 C5:.25 C5:1 D5:1 E5:.75 E5:.25 E5:1.5 E5:.5 D5:.5 E5:.5 F5:1 B4:1 D5:1 C5:1.5 G5:.5 G5:.5 E5:.5 A5:1.5 G5:.5 G5:.5 F5:.5 F5:1.5 F5:.5 F5:.5 D5:.5 G5:1.5 F5:.5 F5:.5 E5:.5 E5:1 G4:1 C5:.75 C5:.25 C5:1 D5:1 E5:.75 E5:.25 E5:1.5 E5:.5 D5:.5 E5:.5 F5:1 B4:1 D5:1 C5:1', a: 'C C G C C C G C C Dm G C C C G C' },
    stil: { bpm: 84, maat: 3, n: 'G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:.5 D4:1 C4:6', a: 'C C C C G G C C F F C C F F C C G G C C C G C C' },
    klokken: { bpm: 158, maat: 3, n: 'C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 E5:1 D5:.5 E5:.5 C5:1 E5:1 D5:.5 E5:.5 C5:1 E5:1 D5:.5 E5:.5 C5:1 E5:1 D5:.5 E5:.5 C5:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1 C5:1 B4:.5 C5:.5 A4:1', a: 'Am Em F Em Am Em F Em Am G F Em Am Em F E' },
    vreugde: { bpm: 144, maat: 4, bel: 1, n: 'C5:2 B4:1.5 A4:.5 G4:3 F4:1 E4:2 D4:2 C4:3 G4:1 A4:3 A4:1 B4:3 B4:1 C5:3 C5:1 C5:1 B4:1 A4:1 G4:1 G4:1.5 F4:.5 E4:1 C5:1 C5:1 B4:1 A4:1 G4:1 G4:1.5 F4:.5 E4:1 E4:1 E4:1 E4:1 E4:1 E4:.5 F4:.5 G4:3 F4:.5 E4:.5 D4:1 D4:1 D4:1 D4:.5 E4:.5 F4:3 E4:.5 D4:.5 C4:1 C5:2 A4:1 G4:1.5 F4:.5 E4:1 F4:1 E4:2 D4:2 C4:4', a: 'C C G C F G C C C C C C C G G C C G C' },
  },
  SFEER: { vrolijk: [['jingle', 'wens', 'hal', 'vreugde'], .62], rustig: [['stil', 'boom', 'klokken'], .34], spanning: [['klokken'], .55], feest: [['vreugde', 'jingle', 'wens'], .8] },
  freq(n) { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** (({ C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] ? 1 : 0)) / 12 + (+m[3] - 4)); },
  /// Zet de muziek op een sfeer; hetzelfde lied speelt door als de sfeer gelijk blijft.
  muziek(sfeer) {
    if (sfeer !== undefined) this.wens = sfeer; const w = this.muziekAan && this.aan ? this.wens : ''; if (!this.c) return; if (w === this.nu && this.lus) return; clearInterval(this.lus); this.lus = null; this.nu = w; const c = this.c; if (this.mg) { const g = this.mg; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, .25); setTimeout(() => g.disconnect(), 1600); this.mg = null; } if (!w) return;
    const [L, vol] = this.SFEER[w], mg = this.mg = c.createGain(); mg.gain.value = 0; mg.gain.setTargetAtTime(vol, c.currentTime + .1, .5); mg.connect(this.uit); let rij = [], t = c.currentTime + .4; const T = (f, s, d, v, soort = 'sine') => { const o = c.createOscillator(), g = c.createGain(); o.type = soort; o.frequency.value = f; g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(v, s + .006); g.gain.exponentialRampToValueAtTime(.0001, s + d); o.connect(g).connect(mg); o.start(s); o.stop(s + d + .03); };
    const ruis = this.rb ||= (() => { const b = c.createBuffer(1, 4000, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < 4000; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / 4000) ** 2; return b; })(), rinkel = (s, v) => { const o = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); o.buffer = ruis; f.type = 'highpass'; f.frequency.value = 7000; g.gain.value = v; o.connect(f).connect(g).connect(mg); o.start(s); };
    let E = [], ei = 0; const laad = () => { if (!rij.length) { rij = hussel(L); if (rij.length > 1 && rij[0] === this.vorig) rij.push(rij.shift()); } const naam = this.vorig = rij.shift(), q = this.LIED[naam], b = 60 / q.bpm; E = []; ei = 0; let p = 0; for (const x of q.n.split(' ')) { const [n, d] = x.split(':'); const f = this.freq(n) * 2; E.push([p * b, (s) => { T(f, s, Math.min(1.8, d * b * 1.5 + .35), .075); T(f * 2, s, .5, .024); T(f * 4.02, s, .16, .011); T(f / 2, s, d * b * .9 + .2, .02, 'triangle'); }]); p += +d; } q.a.split(' ').forEach((a, m) => { const g = this.freq(a[0] + '3'), k = a.length > 1 ? [1, 1.189, 1.498] : [1, 1.26, 1.498]; for (let i = 0; i < q.maat; i++) { const s = ((q.op || 0) + m * q.maat + i) * b; E.push([s, i === 0 ? (z) => { T(g / 2, z, b * 1.8, .075, 'triangle'); } : (z) => { if (q.maat === 4 && i === 2) T(g / 2 * 1.498, z, b * 1.3, .05, 'triangle'); k.forEach((r) => T(g * r * 2, z, b * .8, .014, 'triangle')); }]); if (q.bel) { E.push([s, (z) => rinkel(z, i ? .05 : .08)]); E.push([s + b / 2, (z) => rinkel(z, .028)]); } } }); E.sort((x, y) => x[0] - y[0]); this.duur = p * b; };
    laad(); this.lus = setInterval(() => { if (c.state !== 'running') return; if (t < c.currentTime - 1.5) t = c.currentTime + .1 - (E[ei]?.[0] || 0); while (ei < E.length && t + E[ei][0] < c.currentTime + .35) { const s = t + E[ei][0]; if (s >= c.currentTime) E[ei][1](s); ei++; } if (ei >= E.length && c.currentTime > t + this.duur - .3) { t += this.duur + 1.1; laad(); } }, 60);
  },
};
