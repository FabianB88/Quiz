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
  start() { if (!this.c) try { const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.uit = c.createGain(); this.uit.gain.value = .9; const d = c.createDelay(), f = c.createGain(), l = c.createBiquadFilter(); d.delayTime.value = .23; f.gain.value = .27; l.type = 'lowpass'; l.frequency.value = 2600; this.uit.connect(c.destination); this.uit.connect(d); d.connect(l).connect(f).connect(d); f.connect(c.destination); } catch { /* geen geluid */ } if (this.c?.state === 'suspended') this.c.resume(); },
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
  /// Zacht deuntje onder de vragen (eigen melodie), stopt vanzelf bij muziek(false).
  muziek(aan) { clearInterval(this.lus); this.lus = null; if (!aan || !this.muziekAan || !this.c) return; const M = [[440, 523, 659], [440, 587, 698], [392, 494, 659], [349, 440, 523], [440, 523, 784], [415, 494, 659]]; let i = 0; const stap = () => { if (this.c.state !== 'running') return; const a = M[Math.floor(i / 6) % M.length], n = a[[0, 1, 2, 1, 2, 1][i % 6]]; this.bel(n * (i % 12 > 8 ? 2 : 1), 0, .022, .8); if (i % 6 === 0) this.toon(a[0] / 2, 0, 1.4, .028, 'triangle'); i++; }; this.lus = setInterval(stap, 270); },
};
