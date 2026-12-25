// Controleert kerst/vragen.js en (als het bestaat) kerst/vragen-extra.js en kerst/vragen-makkelijk.js samen, ook tegen de oude ../vragen.js.
// Gebruik: node kerst/controleer-vragen.mjs   (exitcode 1 bij fouten)
import fs from 'node:fs';
import vm from 'node:vm';

const bestand = naam => new URL(naam, import.meta.url);
const lees = (naam, window = {}) => {
  window.window = window;
  vm.runInNewContext(fs.readFileSync(bestand(naam), 'utf8'), window, { filename: naam });
  return window;
};
const nieuw = lees('./vragen.js');
const eigen = nieuw.VRAGEN?.length || 0;
const metExtra = fs.existsSync(bestand('./vragen-extra.js'));
if (metExtra) lees('./vragen-extra.js', nieuw);
const totExtra = nieuw.VRAGEN?.length || 0;
const metMakkelijk = fs.existsSync(bestand('./vragen-makkelijk.js'));
if (metMakkelijk) lees('./vragen-makkelijk.js', nieuw);
const oud = lees('../vragen.js');

const CATEGORIEEN = ['Kerst in de wereld', 'Winter & weer', 'Sprookjes & sagen', 'Magie & mythen', 'Dieren', 'Planten & bos', 'Ruimte', 'Het lichaam', 'Uitvindingen', 'Nederland', 'Europa', 'Verre landen', 'Geschiedenis', 'Kunst & musea', 'Muziek', 'Film', 'Series & tv', 'Boeken & strips', 'Sport', 'Spelletjes', 'Eten', 'Snoep & drankjes', 'Spreekwoorden', 'Rekenen & raadsels', 'Beroemde mensen'];
const EXTRA = ['Wetenschap', 'Techniek', 'Romeinen', 'Oude beschavingen', 'Disney', 'Fantasyfilms', 'Filmklassiekers', 'Popmuziek', 'Aardrijkskunde', 'Natuurwonderen', 'Jaren 80 & 90', 'Computers & internet'];
const MAX = { q: 110, a: 28, w: 110, koppel: 18, sorteer: 22 };
const STOP = new Set('aan alle als bij dat dan de den der deze die dit door een elk elke en er ervan gaat haar heb hebben heeft heet heten hem het hij hoe hoeveel hun iemand iets in is je jaar kan komt kun land maar men met meer meest meeste naar niet noem nog of om onder ook op over samen staat stad te toen tot uit van veel voor waar waarmee waarvan wanneer was wat welk welke werd wie won wordt worden zat ze zich zijn zit zo'.split(' '));

const fouten = [], waarschuwingen = [];
const fout = t => fouten.push(t);
const tekst = v => typeof v === 'string' && v.trim() !== '' && v === v.trim();
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const woorden = s => new Set(norm(s).split(' ').filter(x => x.length > 2 && !STOP.has(x)));
const dubbel = lijst => lijst.map(norm).filter((x, i, l) => l.indexOf(x) !== i);

// Gewone vragen
const V = nieuw.VRAGEN || [];
const bron = i => i < eigen ? 'vragen.js' : i < totExtra ? 'vragen-extra.js' : 'vragen-makkelijk.js';
const perCat = Object.fromEntries([...CATEGORIEEN, ...EXTRA].map(c => [c, 0]));   // als eerste label
const totaal = { ...perCat };                                                     // als eerste, tweede of derde label
let makkelijk = 0, pittig = 0, weetjes = 0, langst = 0;
V.forEach((v, i) => {
  const wie = `${bron(i)} "${v.q}"`;
  const labels = Array.isArray(v.c) ? v.c : [v.c];
  if (labels.length < 1 || labels.length > 3) fout(`${wie}: ${labels.length} labels, het moeten er 1 tot 3 zijn`);
  if (new Set(labels).size !== labels.length) fout(`${wie}: hetzelfde label staat er dubbel`);
  labels.forEach((c, n) => {
    if (!Object.hasOwn(perCat, c)) return fout(`${wie}: onbekende categorie "${c}"`);
    if (n === 0) perCat[c]++;
    totaal[c]++;
  });
  if (!tekst(v.q)) fout(`${wie}: lege of slordige vraagtekst`);
  else if (v.q.length > MAX.q) fout(`${wie}: vraag is ${v.q.length} tekens`);
  if (!Array.isArray(v.a) || v.a.length !== 4) return fout(`${wie}: geen 4 antwoorden`);
  v.a.forEach(a => {
    if (!tekst(a)) fout(`${wie}: leeg antwoord`);
    else if (a.length > MAX.a) fout(`${wie}: antwoord "${a}" is ${a.length} tekens`);
  });
  // '€ 1' en '€ 1,50' blijven na normaliseren verschillend; alleen echt gelijke vallen op.
  if (dubbel(v.a).length) fout(`${wie}: dubbele antwoorden`);
  if ('d' in v && v.d !== 1 && v.d !== 2) fout(`${wie}: d moet 1 of 2 zijn of ontbreken`);
  if (v.d === 1) makkelijk++;
  if (v.d === 2) pittig++;
  if ('w' in v) {
    weetjes++;
    if (!tekst(v.w)) fout(`${wie}: leeg weetje`);
    else if (v.w.length > MAX.w) fout(`${wie}: weetje is ${v.w.length} tekens`);
  }
  Object.keys(v).filter(k => !['c', 'q', 'a', 'd', 'w'].includes(k)).forEach(k => fout(`${wie}: onbekend veld ${k}`));
  if (Array.isArray(v.a) && v.a[0].length > 3 && norm(v.q).includes(norm(v.a[0]))) waarschuwingen.push(`${wie}: het antwoord "${v.a[0]}" staat in de vraag`);
  const langste = Math.max(...v.a.slice(1).map(a => a.length));
  if (v.a[0].length > langste) langst++;
  if (v.a[0].length > langste + 5) waarschuwingen.push(`${wie}: juiste antwoord valt op door lengte (${v.a.join(' | ')})`);
});
for (const c of CATEGORIEEN) if (perCat[c] < 10) fout(`Categorie ${c}: maar ${perCat[c]} vragen met dit als eerste label`);
if (metExtra) for (const c of EXTRA) if (totaal[c] < 10) waarschuwingen.push(`Categorie ${c}: maar ${totaal[c]} vragen (alle labels samen)`);
if (weetjes < 200) fout(`Maar ${weetjes} weetjes`);

// Dubbele vragen, binnen de nieuwe lijst en tegen de oude
const alles = [...V.map((v, i) => ({ ...v, bron: bron(i) })), ...(oud.VRAGEN || []).map(v => ({ ...v, bron: 'oud' }))]
  .filter(v => Array.isArray(v.a));
alles.forEach(v => { v.n = norm(v.q); v.j = norm(v.a[0]); v.s = woorden(v.q); });
for (let i = 0; i < V.length; i++) for (let k = i + 1; k < alles.length; k++) {
  const x = alles[i], y = alles[k];
  if (!x || x.bron === 'oud') continue;
  if (x.n === y.n) { fout(`Dubbele vraag (${x.bron} en ${y.bron}): "${x.q}"`); continue; }
  const gelijk = [...x.s].filter(w => y.s.has(w));
  if (x.j === y.j && gelijk.length >= 2) waarschuwingen.push(`${x.bron} lijkt op ${y.bron}: "${x.q}" <> "${y.q}" [${x.a[0]}; ${gelijk.join(', ')}]`);
}

// Speciale rondes
const K = nieuw.KOPPEL || [], S = nieuw.SORTEER || [], G = nieuw.SCHAT || [];
if (K.length !== 12) fout(`KOPPEL heeft ${K.length} rondes in plaats van 12`);
if (S.length < 12) fout(`SORTEER heeft ${S.length} rondes, minstens 12 nodig`);
if (G.length !== 20) fout(`SCHAT heeft ${G.length} vragen in plaats van 20`);
for (const [naam, lijst] of [['KOPPEL', K.map(k => k.t)], ['SORTEER', S.map(s => s.t)], ['SCHAT', G.map(g => g.q)]])
  dubbel(lijst).forEach(d => fout(`${naam}: dubbele titel of vraag "${d}"`));
K.forEach(k => {
  if (!tekst(k.t)) fout('KOPPEL: ronde zonder titel');
  if (!Array.isArray(k.p) || k.p.length !== 6) return fout(`KOPPEL "${k.t}": geen 6 paren`);
  k.p.forEach(p => {
    if (!Array.isArray(p) || p.length !== 2) return fout(`KOPPEL "${k.t}": kapot paar`);
    p.forEach(x => { if (!tekst(x) || x.length > MAX.koppel) fout(`KOPPEL "${k.t}": "${x}" is leeg of te lang (${String(x).length})`); });
  });
  dubbel(k.p.flat()).forEach(d => fout(`KOPPEL "${k.t}": dubbel item "${d}"`));
});
S.forEach(s => {
  if (![s.t, s.l, s.r].every(tekst)) fout(`SORTEER "${s.t}": titel of kant ontbreekt`);
  if (!Array.isArray(s.i) || s.i.length !== 12) return fout(`SORTEER "${s.t}": geen 12 items`);
  s.i.forEach(([x, kant]) => {
    if (!tekst(x) || x.length > MAX.sorteer) fout(`SORTEER "${s.t}": "${x}" is leeg of te lang`);
    if (kant !== 0 && kant !== 1) fout(`SORTEER "${s.t}": "${x}" heeft geen geldige kant`);
  });
  const rechts = s.i.filter(x => x[1] === 1).length;
  if (rechts < 5 || rechts > 7) fout(`SORTEER "${s.t}": scheve verdeling ${12 - rechts}/${rechts}`);
  dubbel(s.i.map(x => x[0])).forEach(d => fout(`SORTEER "${s.t}": dubbel item "${d}"`));
});
G.forEach(g => {
  if (!tekst(g.q) || g.q.length > MAX.q) fout(`SCHAT "${g.q}": vraag leeg of te lang`);
  if (!Number.isInteger(g.n) || g.n < 0 || g.n > 1e6) fout(`SCHAT "${g.q}": ongeldig getal ${g.n}`);
  if (typeof g.e !== 'string') fout(`SCHAT "${g.q}": eenheid ontbreekt`);
  if (!tekst(g.w) || g.w.length > MAX.w) fout(`SCHAT "${g.q}": weetje leeg of te lang (${String(g.w).length})`);
});

console.log('Eerste label / alle labels');
console.log(Object.keys(perCat).map(c => `${String(perCat[c]).padStart(4)} ${String(totaal[c]).padStart(4)}  ${c}`).join('\n'));
const deel = n => `${n} (${Math.round(100 * n / V.length)}%)`;
console.log(`\n${V.length} vragen (${eigen} uit vragen.js, ${metExtra ? totExtra - eigen + ' uit vragen-extra.js' : 'vragen-extra.js bestaat nog niet'}, ${metMakkelijk ? V.length - totExtra + ' uit vragen-makkelijk.js' : 'vragen-makkelijk.js bestaat nog niet'}), ${weetjes} weetjes. Koppel ${K.length}, sorteer ${S.length}, schat ${G.length}. Oude lijst: ${(oud.VRAGEN || []).length}.`);
console.log(`Verdeling: makkelijk ${deel(makkelijk)}, gewoon ${deel(V.length - makkelijk - pittig)}, pittig ${deel(pittig)}. Juiste antwoord is het langst bij ${deel(langst)}.`);
if (waarschuwingen.length) console.log(`\n${waarschuwingen.length} waarschuwingen (zelf bekijken):\n- ${waarschuwingen.join('\n- ')}`);
if (fouten.length) { console.error(`\n${fouten.length} FOUTEN:\n- ${fouten.join('\n- ')}`); process.exit(1); }
console.log('\nGeen fouten.');
