{
const $ = s => document.querySelector(s);
const app = $('#app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = { get(k){ try { return JSON.parse(localStorage.getItem(k)); } catch(e) { return null; } }, set(k,v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} } };
const PREFIX = 'sinterquiz-fb88-';
const KLEUR = ['#c8102e','#e08a1e','#2e9e5b','#2f6fd6','#8e44ad','#d6336c','#138d90','#7a5c2e'];
const LET = ['A','B','C','D'];
const MIJTER = '<svg class="mijter" viewBox="-34 -14 68 80"><path d="M-28 52c0-30 10-52 28-62 18 10 28 32 28 62z" fill="#c8102e" stroke="#f2b632" stroke-width="3"/><path d="M-28 52h56v10h-56z" fill="#f2b632"/><path d="M-3 6h6v34h-6zM-11 16h22v6h-22z" fill="#f2b632"/></svg>';
const HANDICAPS = {ijs:['Bevroren','Tik je scherm eerst 7 keer los'], noten:['Pepernotenregen','Veeg eerst alle pepernoten weg'], hussel:['Husselpiet','Je knoppen wisselen steeds van plek'], traag:['Roetvertraging','Je knoppen werken pas na 4 seconden'], letters:['Gatenkaas','De helft van de letters is weg'], spiegel:['Spiegelpiet','Je antwoorden staan in spiegelschrift']};
const POWERUPS = {p5050:['50/50','Twee foute antwoorden verdwijnen'], voorsprong:['Voorsprong','Je krijgt 2 seconden cadeau'], dubbel:['Dubbel rad','Win je, dan draai je twee keer']};

// ---------- Geluid ----------
const Snd = {
  c:null,
  init(){ if(!this.c){ try{ this.c = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } if(this.c && this.c.state==='suspended') this.c.resume(); },
  n(f,t,d,type='square',v=.1,f2){ const c=this.c; if(!c) return; const o=c.createOscillator(), g=c.createGain(), s=c.currentTime+t;
    o.type=type; o.frequency.setValueAtTime(f,s); if(f2) o.frequency.exponentialRampToValueAtTime(f2,s+d);
    g.gain.setValueAtTime(.0001,s); g.gain.exponentialRampToValueAtTime(v,s+.012); g.gain.exponentialRampToValueAtTime(.0001,s+d);
    o.connect(g).connect(c.destination); o.start(s); o.stop(s+d+.05); },
  play(k){ this.init(); if(!this.c) return; const N=(...a)=>this.n(...a);
    switch(k){
      case 'join': N(660,0,.08,'square',.08); N(990,.08,.14,'square',.08); break;
      case 'stem': [392,523,659].forEach((f,i)=>N(f,i*.1,.12,'square',.08)); break;
      case 'start': [523,659,784,1047].forEach((f,i)=>N(f,i*.08,.1,'triangle',.18)); N(1047,.34,.4,'triangle',.15); N(784,.34,.4,'triangle',.1); break;
      case 'tik': N(1300,0,.035,'square',.05); break;
      case 'tok': N(700,0,.09,'square',.09); break;
      case 'binnen': N(880,0,.07,'sine',.15); N(1320,.06,.08,'sine',.1); break;
      case 'goed': [523,659,784].forEach((f,i)=>N(f,i*.11,.12,'triangle',.2)); N(1047,.33,.45,'triangle',.2); break;
      case 'fout': N(170,0,.35,'square',.1,110); break;
      case 'niemand': N(392,0,.3,'sawtooth',.08,370); N(370,.35,.3,'sawtooth',.08,349); N(349,.7,.3,'sawtooth',.08,330); N(330,1.05,.9,'sawtooth',.08,290); break;
      case 'radtik': N(1500,0,.025,'square',.045); break;
      case 'prijs': [392,523,659,784].forEach((f,i)=>N(f,i*.12,.14,'square',.09)); [523,659,784,1047].forEach(f=>N(f,.5,.9,'triangle',.08)); break;
      case 'handicap': N(220,0,.6,'sawtooth',.09,70); N(330,.05,.5,'square',.04,90); break;
      case 'powerup': [880,1175,1568,2093].forEach((f,i)=>N(f,i*.06,.1,'sine',.12)); break;
      case 'boost': N(200,0,.7,'sawtooth',.08,1800); [1047,1319,1568].forEach((f,i)=>N(f,.7+i*.09,.15,'triangle',.15)); break;
      case 'klik': N(1000,0,.03,'sine',.08); break;
      case 'eind': [523,523,523,659,587,587,587,698,659,784,1047].forEach((f,i)=>N(f,i*.14,.13,'square',.08)); N(1047,1.6,1.2,'triangle',.15); break;
    }
  }
};

const params = new URLSearchParams(location.search);
if (params.get('c')) speler(params.get('c').toUpperCase()); else tv();

// =====================================================================
// TV / SPELLEIDER
// =====================================================================
function tv(){
  const opgeslagen = store.get('sq-host');
  const S = opgeslagen || { code:null, players:{}, qn:0, len:20, dur:60, stapel:100, v2:1, used:{}, log:[] };
  if (!S.v2) { S.dur = 60; S.v2 = 1; }
  if (S.qn > 0 && !S.rondeAf) S.qn--;
  if (!S.qn) S.players = {};   // geen spel bezig: oude namen weg, open telefoons melden zich vanzelf weer   // onafgemaakte ronde na verversen opnieuw spelen
  const seq = {};
  let kaarten = {};
  const heeft = (id, e) => (effecten[id]||[]).includes(e);
  const effNaam = e => (HANDICAPS[e]||POWERUPS[e])[0];
  let peer = null, fase = 'lobby', cur = null, timer = null, stemmen = {}, cats = [], effecten = {}, eligible = [], rot = 0, uitslagData = null;
  const conns = {}, laatste = {}, gezien = {};
  const isOn = id => conns[id] && conns[id].open && Date.now() - (gezien[id]||0) < 10000;
  const save = () => store.set('sq-host', S);
  const lijst = () => Object.entries(S.players).map(([id,p]) => ({id,...p}));
  const online = () => lijst().filter(p => isOn(p.id));

  function send(id, msg){ msg.n = (seq[id] = (seq[id]||0) + 1); laatste[id] = msg; const c = conns[id]; if (c && c.open) try { c.send(msg); } catch(e){} }
  function bcast(fn){ for (const p of lijst()) { const m = fn(p); if (m) send(p.id, m); } }
  function lobbyMsg(){ return { t:'lobby', namen: lijst().map(p=>p.name) }; }

  function maakCode(){ const L='ABCDEFGHJKLMNPQRSTUVWXYZ'; let c=''; for(let i=0;i<4;i++) c+=L[Math.floor(Math.random()*L.length)]; return c; }
  let pogingen = 0;
  function verbind(){
    if (!S.code) S.code = maakCode();
    peer = new Peer(PREFIX + S.code);
    peer.on('open', () => { save(); render(); });
    peer.on('error', e => {
      if (e.type === 'unavailable-id') {
        peer.destroy();
        // Na verversen houdt de server de oude code nog even vast: zelfde code opnieuw proberen, zodat telefoons terugkomen
        if (Object.keys(S.players).length && pogingen++ < 15) setTimeout(verbind, 2000); else { S.code = maakCode(); verbind(); }
      } else console.warn(e);
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch(e){} });
    peer.on('connection', conn => {
      conn.on('data', d => ontvang(conn, d));
      conn.on('close', () => { for (const id in conns) if (conns[id] === conn) { delete conns[id]; zij(); } });
    });
  }

  function ontvang(conn, d){
    if (!d || typeof d !== 'object') return;
    if (d.t === 'join') {
      const id = String(d.id).slice(0,40), name = String(d.name||'').trim().slice(0,18) || 'Piet';
      const nieuw = !S.players[id];
      if (nieuw) S.players[id] = { name, kleur: KLEUR[Object.keys(S.players).length % KLEUR.length], pts:0, wins:0, kados:0 };
      else S.players[id].name = name;
      conns[id] = conn; gezien[id] = Date.now(); save(); Snd.play('join');
      conn.send({ t:'welkom', kleur:S.players[id].kleur, name, bezig: fase !== 'lobby' });
      if (fase === 'lobby') { bcast(lobbyMsg); render(); } else { if (laatste[id]) conn.send(laatste[id]); else send(id, { t:'wacht', tekst:'Je bent er weer bij! De volgende ronde komt eraan.' }); zij(); }
      return;
    }
    const id = Object.keys(conns).find(k => conns[k] === conn); if (!id) return;
    gezien[id] = Date.now();
    if (d.t === 'sync') { const l = laatste[id]; if (l && l.n !== d.n) conn.send(l); else conn.send({ t:'pong' }); return; }
    if (d.t === 'kaart' && fase === 'sabotage' && kaarten[id] && !kaarten[id].klaar) { kaartKeus(id, d.keus, d.doel); return; }
    if (d.t === 'stem' && fase === 'stem' && eligible.includes(id) && cats.includes(d.cat)) {
      stemmen[id] = d.cat; Snd.play('klik'); toonStemmen();
      if (eligible.some(isOn) && eligible.every(e => stemmen[e] || !isOn(e))) eindStem();
    }
    if (d.t === 'antw' && fase === 'vraag' && cur && d.qid === cur.qid && eligible.includes(id) && !cur.ans[id]) {
      let ms = performance.now() - cur.openAt;
      if (heeft(id,'voorsprong')) ms = Math.max(0, ms - 2000);
      cur.ans[id] = { i: Number(d.i), ms };
      send(id, { t:'binnen', ms });
      Snd.play('binnen'); zij();
      if (eligible.some(isOn) && eligible.every(e => cur.ans[e] || !isOn(e))) onthul();
    }
  }

  // ---------- Schermen ----------
  function kop(extra=''){
    const f = Math.min(3, Math.floor(S.qn / (S.len/4 + .0001)));
    return `<header class="kop">${MIJTER}<h1>Sinterquiz</h1>${S.qn ? `<span class="fase">Vraag ${Math.min(S.qn,S.len)}/${S.len} · ${esc(FASE_NAMEN[f])} · stapel ±${S.stapel}</span>` : ''}${extra}</header>`;
  }
  function zijHTML(){
    const ps = lijst().sort((a,b)=>b.pts-a.pts);
    return `<h3>Stand</h3>` + (ps.length ? ps.map(p => {
      const on = conns[p.id] && conns[p.id].open, e = effecten[p.id], ans = cur && cur.ans[p.id] && fase==='vraag', stemde = (fase==='stem' && stemmen[p.id]) || (fase==='sabotage' && kaarten[p.id] && kaarten[p.id].klaar);
      const uit = (fase==='vraag'||fase==='stem') && !eligible.includes(p.id);
      return `<div class="speler ${ans||stemde?'ok':''} ${uit?'weg':''}"><span class="av" style="background:${p.kleur}">${esc(p.name[0]||'?')}</span>
        <span class="nm">${esc(p.name)} ${on?'':'<span class="stip uit" title="offline"></span>'}<br><span class="kd">${p.wins}× gewonnen</span>
        ${(e||[]).map(x=>`<br><span class="eff ${POWERUPS[x]?'pu':''}">${esc(effNaam(x))}</span>`).join('')}</span>
        <span class="pt">${p.pts}</span>${fase==='lobby'?`<button class="btn licht" data-weg="${esc(p.id)}" title="Verwijder" style="min-height:36px;padding:4px 12px">×</button>`:''}</div>`;
    }).join('') : '<p class="hint">Nog niemand binnen</p>');
  }
  function zij(){ const z = $('.zij'); if (z) z.innerHTML = zijHTML(); }
  function scherm(inhoud, knop){
    app.innerHTML = `<div class="tv">${kop()}<section class="podium">${inhoud}${knop?`<div class="acties">${knop}</div>`:''}</section><aside class="zij">${zijHTML()}</aside></div>`;
  }
  function qr(url, el){ try { const q = qrcode(0,'M'); q.addData(url); q.make(); el.innerHTML = q.createSvgTag({cellSize:6, margin:2, scalable:true}); } catch(e){ el.textContent = url; } }
  const joinUrl = () => location.origin + location.pathname + '?c=' + S.code;

  function render(){
    if (fase !== 'lobby') return;
    const bezig = S.qn > 0;
    scherm(`<div class="lobby"><div>
        <p class="cat">Pak je telefoon, scan de code of ga naar de link en vul in:</p>
        <div class="code">${esc(S.code||'....')}</div>
        <p class="hint" style="word-break:break-all">${esc(joinUrl())}</p>
      </div><div class="qr" id="qr"></div></div>
      <div class="instel">
        <label>Vragen <select id="len">${[12,16,20,25,30,35,40,45,50].map(n=>`<option ${n==S.len?'selected':''}>${n}</option>`).join('')}</select></label>
        ${bezig ? `<label>Laatst gespeelde vraag <input id="qnr" type="number" min="0" value="${S.qn}" style="width:90px;padding:6px;border-width:2px"></label>` : ''}
        <label>Seconden <select id="dur">${[25,30,35,40,50,60].map(n=>`<option ${n==S.dur?'selected':''}>${n}</option>`).join('')}</select></label>
        <label>Kado's op de stapel <input id="stapel" type="number" min="0" value="${S.stapel}" style="width:100px;padding:6px;border-width:2px"></label>
      </div>
      <p class="hint">Iedereen stemt eerst op een categorie, daarna beantwoordt iedereen de vraag. Goed gaat voor snel. De snelste goede draait aan het rad, en soms krijgt nummer 2 een superboost. Wie achter staat krijgt powerups, de koploper handicaps. Spatiebalk = volgende stap.</p>`,
      `<button class="btn rood" id="hoofd">${bezig ? `Verder spelen (vraag ${S.qn+1})` : 'Start het spel'}</button><span class="hint">${online().length} van ${lijst().length} telefoons verbonden</span><button class="btn licht hidden"></button>${bezig || lijst().length ? '<button class="btn licht" id="reset">Nieuw spel</button>' : ''}`);
    if (S.code) qr(joinUrl(), $('#qr'));
    $('#len').onchange = e => { S.len = +e.target.value; save(); };
    $('#dur').onchange = e => { S.dur = +e.target.value; save(); };
    if ($('#qnr')) $('#qnr').onchange = e => { S.qn = Math.max(0, Math.min(S.len - 1, +e.target.value||0)); S.rondeAf = true; S.bonusKlaar = false; save(); render(); };
    $('#stapel').onchange = e => { S.stapel = Math.max(0, +e.target.value||0); save(); };
    $('#hoofd').onclick = () => { if (!S.qn) for (const p of lijst()) if (!isOn(p.id)) delete S.players[p.id]; save(); Snd.play('start'); volgende(); };
    if ($('#reset')) $('#reset').onclick = () => { if (!$('#reset').dataset.z) { $('#reset').dataset.z=1; $('#reset').textContent='Zeker weten? Klik nog eens'; return; }
      S.qn=0; S.rondeAf=true; S.bonusKlaar=false; /* S.used blijft: nieuw spel krijgt alleen nieuwe vragen */ for (const id in conns) { try { conns[id].send({ t:'reset' }); } catch(e){} } S.players={}; for (const k in laatste) delete laatste[k]; S.code = maakCode(); pogingen = 99; try { peer.destroy(); } catch(e){} save(); verbind(); render(); };
  }

  // ---------- Rondes ----------
  const faseNr = () => Math.min(3, Math.floor((S.qn-1) / (S.len/4)));
  function volgende(){
    clearInterval(timer);
    if (!online().length && lijst().length) {
      fase = 'wachtspelers';
      scherm(`<div class="aankondig"><h2>Wachten op spelers...</h2><p style="font-size:22px">Nog geen telefoon verbonden. Laat iedereen de pagina op de telefoon even openen of verversen.</p></div>`, `<button class="btn" id="hoofd">Opnieuw proberen</button>`);
      $('#hoofd').onclick = volgende; setTimeout(() => { if (fase === 'wachtspelers' && online().length) volgende(); }, 3000);
      return;
    }
    if (S.qn >= S.len) return einde();
    S.qn++; S.rondeAf = false; save(); cur = null; effecten = {}; stemmen = {};
    const ps = online().length ? online() : lijst();
    const wins = ps.map(p=>p.wins), minW = Math.min(...wins), maxW = Math.max(...wins);
    const underdog = S.qn > 3 && S.qn % 4 === 0 && minW < maxW && ps.length >= 3;
    eligible = underdog ? ps.filter(p=>p.wins===minW).map(p=>p.id) : ps.map(p=>p.id);
    S.underdog = underdog;
    fase = 'aankondig';
    const f = faseNr();
    scherm(`<div class="aankondig pop"><p class="cat">Vraag ${S.qn} van ${S.len} · ${esc(FASE_NAMEN[f])}</p>
      <h2>${underdog ? 'Underdog-ronde!' : f===3 ? 'Finale-vraag!' : 'Nieuwe ronde'}</h2>
      ${underdog ? `<p style="font-size:24px">Alleen ${eligible.map(id=>esc(S.players[id].name)).join(', ')} spelen mee. De rest kijkt toe.</p>`:''}
      ${f>=2 ? `<p style="font-size:22px">Punten tellen ${f===3?'dubbel':'1,5 keer'}, de prijzen worden groter.</p>`:''}
</div>`, `<button class="btn" id="hoofd">Kies categorie</button>`);
    bcast(p => ({ t:'wacht', tekst: underdog && !eligible.includes(p.id) ? 'Underdog-ronde: jij kijkt deze keer toe.' : 'Nieuwe ronde!' }));
    $('#hoofd').onclick = stem;
    setTimeout(() => { if (fase === 'aankondig') stem(); }, underdog ? 6000 : 3000);
  }

  function beschikbaar(){
    const c = {}; VRAGEN.forEach((v,i) => { if (!S.used['v'+i]) c[v.c] = (c[v.c]||0)+1; });
    if (MUZIEK.some((m,i)=>!S.used['m'+i])) c['Muziek'] = 1;
    let k = Object.keys(c); if (k.length < 4) { S.used = {}; return beschikbaar(); } return k;
  }
  function stem(){
    if (fase !== 'aankondig') return;
    fase = 'stem'; stemmen = {};
    const b = beschikbaar(); cats = shuffle(b).slice(0,4);
    scherm(`<p class="cat">Stem op je telefoon</p><div class="vraag">Welke categorie wordt het?</div>
      <div class="opties">${cats.map((c,i)=>`<div class="optie c${i}"><span class="l">${LET[i]}</span><span style="flex:1">${esc(c)}</span><span class="big" id="sv${i}">0</span></div>`).join('')}</div>
      <div class="balk"><i id="balk"></i></div>`, `<button class="btn" id="hoofd">Stemmen sluiten</button>`);
    $('#hoofd').onclick = eindStem;
    bcast(p => eligible.includes(p.id) ? { t:'stem', cats } : { t:'wacht', tekst:'De anderen kiezen een categorie.' });
    Snd.play('stem'); aftellen(12, eindStem);
  }
  function toonStemmen(){ cats.forEach((c,i)=>{ const el=$('#sv'+i); if(el) el.textContent = Object.values(stemmen).filter(x=>x===c).length; }); zij(); }
  function eindStem(){
    if (fase !== 'stem') return; clearInterval(timer);
    const tel = cats.map(c => Object.values(stemmen).filter(x=>x===c).length), max = Math.max(...tel);
    const keus = rnd(cats.filter((c,i)=>tel[i]===max));
    fase = 'gekozen';
    document.querySelectorAll('.optie').forEach((el,i)=>el.classList.add(cats[i]===keus?'goed':'fout'));
    Snd.play('goed');
    setTimeout(() => sabotage(keus), 1600);
  }

  // Kaarten: wie achter staat kiest een powerup voor zichzelf of gooit een handicap naar een ander
  let sabCat = null;
  function sabotage(cat){
    effecten = {}; kaarten = {}; sabCat = cat;
    const ps = eligible.map(id => ({ id, ...S.players[id] })).filter(p => conns[p.id] && conns[p.id].open);
    if (S.underdog || S.qn < 2 || ps.length < 2) return vraag(cat);
    const ord = ps.slice().sort((a,b)=>b.pts-a.pts);
    const krijgers = ord.filter(p => p.pts < ord[0].pts).slice(-2);
    if (!krijgers.length) return vraag(cat);
    fase = 'sabotage';
    for (const p of krijgers) {
      kaarten[p.id] = { pu: rnd(Object.keys(POWERUPS)), hc: rnd(Object.keys(HANDICAPS)), klaar:false };
      send(p.id, { t:'kaart', pu:kaarten[p.id].pu, hc:kaarten[p.id].hc, doelen: ps.filter(x=>x.id!==p.id).map(x=>({ id:x.id, name:x.name })) });
    }
    bcast(p => kaarten[p.id] ? null : { t:'wacht', tekst:'Spanning! Er worden kaarten gespeeld...' });
    scherm(`<p class="cat">Categorie: ${esc(cat)}</p><div class="vraag">Kaarten op tafel!</div>
      <p style="font-size:24px">${krijgers.map(p=>esc(p.name)).join(' en ')} ${krijgers.length>1?'kiezen':'kiest'}: een powerup voor zichzelf, of een handicap naar iemand anders gooien.</p>
      <div class="effecten" id="gespeeld"></div><div class="balk"><i id="balk"></i></div>`, `<button class="btn" id="hoofd">Door naar de vraag</button>`);
    $('#hoofd').onclick = () => eindSabotage();
    Snd.play('stem');
    aftellen(15, () => eindSabotage());
  }
  function kaartKeus(id, keus, doel){
    const k = kaarten[id]; k.klaar = true;
    const naam = S.players[id].name; let html;
    if (keus === 'hc' && S.players[doel] && doel !== id && eligible.includes(doel)) {
      (effecten[doel] = effecten[doel] || []).push(k.hc);
      S.players[id].gegooid = (S.players[id].gegooid||0) + 1; S.players[doel].geraakt = (S.players[doel].geraakt||0) + 1; save();
      html = `<div class="effect pop"><b>${esc(naam)}</b> gooit <b>${esc(effNaam(k.hc))}</b> naar <b>${esc(S.players[doel].name)}</b>!</div>`;
      Snd.play('handicap');
    } else {
      (effecten[id] = effecten[id] || []).push(k.pu);
      html = `<div class="effect pop"><b>${esc(naam)}</b> neemt <b>${esc(effNaam(k.pu))}</b></div>`;
      Snd.play('powerup');
    }
    const g = $('#gespeeld'); if (g) g.insertAdjacentHTML('beforeend', html);
    zij();
    if (fase === 'sabotage' && Object.values(kaarten).every(x=>x.klaar)) { clearInterval(timer); setTimeout(eindSabotage, 2500); }
  }
  function eindSabotage(){
    if (fase !== 'sabotage') return; clearInterval(timer);
    for (const id in kaarten) if (!kaarten[id].klaar) { kaartKeus(id, 'pu'); send(id, { t:'wacht', tekst:'Te laat! Je kreeg automatisch je powerup.' }); }
    fase = 'na-sabotage'; setTimeout(() => vraag(sabCat), 1500);
  }

  function vraag(cat){
    let q;
    if (cat === 'Muziek' && MUZIEK.length) {
      const vrij = MUZIEK.map((m,i)=>i).filter(i=>!S.used['m'+i]); const i = rnd(vrij); S.used['m'+i]=1; const m = MUZIEK[i];
      q = { cat, tekst:'In welk jaar kwam dit nummer uit?', a:m.a, muziek:m, pittig:false };
    } else {
      const vrij = VRAGEN.map((v,i)=>i).filter(i=>VRAGEN[i].c===cat && !S.used['v'+i]); const i = rnd(vrij); S.used['v'+i]=1; const v = VRAGEN[i];
      q = { cat, tekst:v.q, a:v.a, pittig: v.d===2 };
    }
    save();
    const volg = shuffle([0,1,2,3]);
    cur = { ...q, qid: S.qn + '-' + Date.now(), opts: volg.map(k=>q.a[k]), goed: volg.indexOf(0), ans:{} };
    if (q.muziek) {
      fase = 'luister';
      const url = 'https://open.spotify.com/search/' + encodeURIComponent(q.muziek.s + ' ' + q.muziek.r);
      scherm(`<p class="cat">Muziek · Hitster-ronde</p><div class="muziek"><div class="qr" id="mqr"></div>
        <div><div class="vraag">Scan de code en speel het nummer af</div><p style="font-size:20px">Wie scant: niet verklappen wat je ziet! Laat het even spelen en start dan de vraag.</p></div></div>`,
        `<button class="btn rood" id="hoofd">Start de vraag</button>`);
      qr(url, $('#mqr')); $('#hoofd').onclick = open;
      bcast(p => ({ t:'wacht', tekst:'Muziekronde! Luister goed...', eff: effecten[p.id]||null }));
    } else open();
  }

  function open(){
    if (fase === 'vraag') return;
    fase = 'vraag'; cur.openAt = performance.now();
    const dur = S.dur + (cur.muziek ? 5 : 0);
    scherm(`<p class="cat">${esc(cur.cat)}${cur.pittig?' · <span style="color:#fff;background:var(--rood);padding:2px 10px;border-radius:99px">Pittig: 1,5× punten</span>':''}</p>
      <div class="vraag">${esc(cur.tekst)}</div>
      <div class="opties">${cur.opts.map((o,i)=>`<div class="optie c${i}"><span class="l">${LET[i]}</span><span style="opacity:.7">Kijk op je telefoon</span></div>`).join('')}</div>
      <div class="balk"><i id="balk"></i></div>`, `<button class="btn licht" id="hoofd">Nu onthullen</button>`);
    $('#hoofd').onclick = onthul;
    bcast(p => {
      if (!eligible.includes(p.id)) return { t:'wacht', tekst:'Je kijkt deze vraag toe.' };
      const m = { t:'vraag', qid:cur.qid, tekst:cur.tekst, opts:cur.opts, dur, eff: effecten[p.id]||[] };
      if (heeft(p.id,'p5050')) m.weg = shuffle([0,1,2,3].filter(i=>i!==cur.goed)).slice(0,2);
      return m;
    });
    Snd.play('start'); aftellen(dur, onthul, true);
  }

  function aftellen(sec, klaar, tikken){
    clearInterval(timer); const t0 = performance.now(); let vorige = sec;
    timer = setInterval(() => {
      const over = sec - (performance.now()-t0)/1000, b = $('#balk');
      if (b) b.style.width = Math.max(0, over/sec*100) + '%';
      const s = Math.ceil(over); if (tikken && s !== vorige && s <= 5 && s > 0) Snd.play(s<=3?'tok':'tik'); vorige = s;
      if (over <= 0) { clearInterval(timer); klaar(); return; }
      if (fase === 'vraag' && cur && eligible.some(isOn) && eligible.every(e => cur.ans[e] || !isOn(e))) { clearInterval(timer); onthul(); }
      else if (fase === 'stem' && eligible.some(isOn) && eligible.every(e => stemmen[e] || !isOn(e))) { clearInterval(timer); eindStem(); }
    }, 100);
  }

  function prijsTekst(sj, extraN){
    const left = Math.max(0, S.len - S.qn + 1), P = Math.max(1, online().length || lijst().length);
    const n = S.qn <= 10 ? 1 : 2, N = n + 1;
    const m = rnd(KADO_SOORT), m2 = rnd(KADO_SOORT.filter(x=>x!==m));
    const kad = k => k===1 ? 'een kado' : k + " kado's";
    const vul = s => s.replace(/\{m2\}/g,m2).replace(/\{m\}/g,m).replace(/\{kn\}/g,kad(n)).replace(/\{kN\}/g,kad(N)).replace(/\{n\}/g,n).replace(/\{N\}/g,N);
    const telmap = { '0':0,'1':1,'2':2,'n':n,'N':N,'2n':2*n,'2N':2*N,'P':P,'2P':2*P };
    return { kort: vul(sj[0]), lang: vul(sj[1]), tel: telmap[sj[2]] ?? 0 };
  }

  function onthul(){
    if (fase !== 'vraag') return; clearInterval(timer); fase = 'uitslag';
    const f = faseNr(), mult = (f===3?2:f===2?1.5:1) * (cur.pittig?1.5:1), dur = (S.dur + (cur.muziek?5:0))*1000;
    const rij = eligible.map(id => ({ id, p:S.players[id], a:cur.ans[id] }));
    const goed = rij.filter(r => r.a && r.a.i === cur.goed).sort((x,y)=>x.a.ms-y.a.ms);
    const fout = rij.filter(r => !r.a || r.a.i !== cur.goed);
    goed.forEach(r => { r.p.goed = (r.p.goed||0) + 1; if (cur.pittig) r.p.pittig = (r.p.pittig||0) + 1; r.p.snel = Math.min(r.p.snel||1e9, r.a.ms); });
    goed.forEach((r,k) => { r.plus = Math.round((500 + 500*Math.max(0,1-r.a.ms/dur) + (k===0?200:0)) * mult / 10) * 10; r.p.pts += r.plus; });
    const winnaar = goed[0] || null, tweede = goed[1] || null;
    S.rondeAf = true;
    const boost = !!(tweede && Math.random() < .3 + .08*f);
    uitslagData = { winnaar, tweede, boost };
    save();
    scherm(`<p class="cat">${esc(cur.cat)}</p><div class="vraag">${esc(cur.tekst)}</div>
      <div class="opties">${cur.opts.map((o,i)=>`<div class="optie c${i} ${i===cur.goed?'goed':'fout'}"><span class="l">${LET[i]}</span>${esc(o)}</div>`).join('')}</div>
      ${cur.muziek ? `<p style="font-size:22px">${esc(cur.muziek.s)} · ${esc(cur.muziek.r)} (${esc(cur.muziek.a[0])})</p>`:''}
      <div class="uitslag">${goed.map((r,k)=>`<div class="rij"><span class="pos">${k+1}</span>${esc(r.p.name)}<span class="t">${(r.a.ms/1000).toFixed(2)} s</span><span class="plus">+${r.plus}</span></div>`).join('')}
      ${fout.map(r=>`<div class="rij mis"><span class="pos">×</span>${esc(r.p.name)}<span class="t">${r.a ? 'fout' : 'te laat'}</span><span class="plus"></span></div>`).join('')}</div>
      ${!winnaar ? '<div class="vraag" style="color:var(--goud)">Niemand had het goed. Sint houdt de kado\'s nog even vast.</div>':''}`,
      winnaar ? `<button class="btn rood" id="hoofd">${esc(winnaar.p.name)} draait aan het rad</button>` : `<button class="btn" id="hoofd">Volgende vraag</button>`);
    $('#hoofd').onclick = winnaar ? () => rad(winnaar, heeft(winnaar.id,'dubbel') ? 2 : 1) : volgende;
    Snd.play(winnaar ? 'goed' : 'niemand');
    bcast(p => {
      if (!eligible.includes(p.id)) return { t:'uitslag', kijker:true, juist:cur.opts[cur.goed], winnaar: winnaar && winnaar.p.name, pts:p.pts };
      const k = goed.findIndex(r=>r.id===p.id);
      return { t:'uitslag', goed:k>=0, rank:k+1, plus:k>=0?goed[k].plus:0, juist:cur.opts[cur.goed], winnaar: winnaar && winnaar.p.name, jij: winnaar && winnaar.id===p.id, pts:p.pts };
    });
  }

  function radSVG(segs){
    const n = segs.length, seg = 360/n, R = 200, C = 210;
    const pt = a => [C + R*Math.cos(a*Math.PI/180), C + R*Math.sin(a*Math.PI/180)];
    const kl = ['#c8102e','#f2b632','#2e9e5b','#2f6fd6'];
    return `<svg viewBox="0 0 420 420" id="radsvg" style="transform:rotate(${rot}deg)">` + segs.map((s,i) => {
      const a0 = -90 + i*seg, a1 = a0 + seg, [x0,y0] = pt(a0), [x1,y1] = pt(a1), mid = a0 + seg/2;
      const kleur = kl[i%4], tk = i%4===1 ? '#2b1400' : '#fff';
      return `<path d="M${C} ${C}L${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}z" fill="${kleur}" stroke="#fff4e0" stroke-width="3"/>
        <g transform="translate(${C} ${C}) rotate(${mid})"><text x="118" y="6" text-anchor="middle" font-family="Nunito" font-weight="900" font-size="${s.kort.length>14?13:16}" fill="${tk}">${esc(s.kort)}</text></g>`;
    }).join('') + `<circle cx="${C}" cy="${C}" r="30" fill="#fff4e0" stroke="#f2b632" stroke-width="6"/></svg>`;
  }

  function rad(w, keer){
    fase = 'rad';
    const f = S.qn <= 10 ? Math.min(faseNr(), 1) : faseNr();
    const pool = PRIJS_SJABLONEN[f].concat(f>0 ? PRIJS_SJABLONEN[f-1].slice(0,2) : []);
    const segs = shuffle(pool).slice(0,8).map(sj => prijsTekst(sj));
    while (segs.length < 8) segs.push(prijsTekst(rnd(pool)));
    scherm(`<div class="radwrap"><div class="rad"><div class="pijl"></div>${radSVG(segs)}</div>
      <div><p class="cat">${esc(w.p.name)} draait${keer===2?' (Dubbel rad: twee keer!)':''}</p><div class="prijs" id="prijs">...</div></div></div>`, '');
    const i = Math.floor(Math.random()*segs.length), seg = 360/segs.length;
    const doel = ((-(i+.5)*seg + (Math.random()-.5)*seg*.6) % 360 + 360) % 360;
    const basis = rot - (rot % 360) + 360*6;
    rot = basis + doel;
    requestAnimationFrame(() => requestAnimationFrame(() => { const s = $('#radsvg'); if (s) s.style.transform = `rotate(${rot}deg)`; }));
    const ticks = 6*segs.length; for (let k=1;k<=ticks;k++) { const t = 1 - Math.pow(1-k/ticks, 1/3); setTimeout(()=>Snd.play('radtik'), t*5300); }
    setTimeout(() => {
      const pr = segs[i];
      $('#prijs').innerHTML = `<span class="pop" style="display:block">${esc(pr.lang)}</span>`;
      Snd.play('prijs');
      w.p.wins++; S.stapel = Math.max(0, S.stapel - pr.tel); save(); zij();
      const fs = $('.fase'); if (fs) fs.textContent = `Vraag ${S.qn}/${S.len} · ${FASE_NAMEN[faseNr()]} · stapel ±${S.stapel}`;
      bcast(p => ({ t:'prijs', naam:w.p.name, tekst:pr.lang, jij:p.id===w.id }));
      const acties = $('.acties') || $('.podium').appendChild(Object.assign(document.createElement('div'),{className:'acties'}));
      const { tweede, boost } = uitslagData;
      if (keer > 1) acties.innerHTML = `<button class="btn rood" id="hoofd">Nog een keer draaien</button>`;
      else if (boost) acties.innerHTML = `<button class="btn rood" id="hoofd">Superboost?!</button>`;
      else acties.innerHTML = `<button class="btn" id="hoofd">Volgende vraag</button>`;
      $('#hoofd').onclick = keer > 1 ? () => rad(w, 1) : boost ? () => superboost(tweede) : volgende;
    }, 5700);
  }

  function superboost(t){
    fase = 'boost';
    const pr = prijsTekst(rnd(BOOST_SJABLONEN));
    S.stapel = Math.max(0, S.stapel - pr.tel); save();
    scherm(`<div class="aankondig pop"><h2>Superboost!</h2><p style="font-size:26px">Nummer 2, <b>${esc(t.p.name)}</b>, mag ook:</p><div class="prijs">${esc(pr.lang)}</div></div>`,
      `<button class="btn" id="hoofd">Volgende vraag</button>`);
    $('#hoofd').onclick = volgende; Snd.play('boost');
    bcast(p => ({ t:'prijs', naam:t.p.name, tekst:pr.lang, jij:p.id===t.id, boost:true }));
  }

  function bonussen(){
    const ps0 = lijst();
    const prijs = (titel, uitleg, pts, waarde, beter) => {
      const kand = ps0.filter(p => waarde(p) != null);
      if (!kand.length) return null;
      const best = kand.reduce((m,p) => beter(waarde(p), m) ? waarde(p) : m, waarde(kand[0]));
      const wie = kand.filter(p => waarde(p) === best);
      return { titel, uitleg, pts, wie, best };
    };
    return [
      prijs('Meeste rad-winst', 'Vaakst als snelste goed', 3000, p => p.wins || null, (a,b)=>a>b),
      prijs('Kennisbank', 'Meeste vragen goed', 2500, p => p.goed || null, (a,b)=>a>b),
      prijs('Snelste vinger', 'Snelste goede antwoord van de avond', 750, p => p.snel && p.snel < 1e9 ? Math.round(p.snel) : null, (a,b)=>a<b),
      prijs('Durfal', 'Meeste pittige vragen goed', 2000, p => p.pittig || null, (a,b)=>a>b),
      prijs('Saboteur', 'Meeste handicaps gegooid', 1500, p => p.gegooid || null, (a,b)=>a>b),
      prijs('Pechvogel', 'Vaakst een handicap gekregen', 2500, p => p.geraakt || null, (a,b)=>a>b),
    ].filter(Boolean);
  }
  function einde(){
    fase = 'einde';
    const awards = bonussen();
    if (!S.bonusKlaar) { for (const a of awards) for (const p of a.wie) S.players[p.id].pts += a.pts; S.bonusKlaar = true; save(); }
    const ps = lijst().sort((a,b)=>b.pts-a.pts);
    scherm(`<div class="aankondig"><h2>Bonuspunten!</h2>
      <div class="uitslag" style="width:min(820px,100%)">${awards.map((a,k)=>`<div class="rij pop" style="animation-delay:${k*1.2}s;animation-fill-mode:backwards"><span style="flex:1"><b style="color:var(--goud)">${esc(a.titel)}</b><br><span style="font-size:.75em;opacity:.8">${esc(a.uitleg)}${a.titel==='Snelste vinger'?` (${(a.best/1000).toFixed(2)} s)`:''}</span></span>${a.wie.map(p=>esc(p.name)).join(' & ')}<span class="plus">+${a.pts}</span></div>`).join('')}</div>
      <div id="eindstand" class="hidden" style="width:min(820px,100%)"><h2 style="font-size:clamp(36px,4vw,64px)">Eindstand</h2>
      <div class="pod">${[1,0,2].map(k => ps[k] ? `<div class="pk p${k+1}"><div class="pav" style="background:${ps[k].kleur}">${k===0?MIJTER:''}<span>${esc(ps[k].name[0]||'?')}</span></div>
        <div class="pnm">${esc(ps[k].name)}</div><div class="ppt">${ps[k].pts}</div><div class="pblok"><span>${k+1}</span></div></div>` : '').join('')}</div>
      ${ps.length>3 ? `<div class="uitslag">${ps.slice(3).map((p,k)=>`<div class="rij"><span class="pos">${k+4}</span>${esc(p.name)}<span class="t">${p.wins}× rad</span><span class="plus">${p.pts}</span></div>`).join('')}</div>`:''}
      ${ps[0] ? `<p style="font-size:28px"><b style="color:var(--goud)">${esc(ps[0].name)}</b> is de Sinterquiz-kampioen!</p>`:''}</div></div>`,
      `<button class="btn rood" id="hoofd">Toon eindstand</button>`);
    awards.forEach((a,k) => setTimeout(() => Snd.play('powerup'), k*1200 + 200));
    $('#hoofd').onclick = () => {
      $('#eindstand').classList.remove('hidden'); $('#eindstand').scrollIntoView({ behavior:'smooth' }); Snd.play('eind');
      const kl = ['#c8102e','#f2b632','#2e9e5b','#2f6fd6','#fff4e0'];
      for (let i=0;i<120;i++) { const c = document.createElement('i'); c.className = 'confetti'; c.style.left = Math.random()*100+'vw'; c.style.background = kl[i%5];
        c.style.animationDelay = (Math.random()*2.5)+'s'; c.style.animationDuration = (3+Math.random()*3)+'s'; document.body.appendChild(c); }
      bcast(p => ({ t:'einde', pos: ps.findIndex(x=>x.id===p.id)+1, pts:S.players[p.id].pts, kampioen: ps[0] && ps[0].name,
        bonus: awards.filter(a=>a.wie.some(w=>w.id===p.id)).map(a=>a.titel+' +'+a.pts) }));
      const h = $('#hoofd'); h.textContent = 'Terug naar start'; h.onclick = () => { fase = 'lobby'; render(); };
    };
    bcast(() => ({ t:'wacht', tekst:'Bonuspunten worden uitgedeeld... kijk naar de TV!' }));
  }

  document.addEventListener('keydown', e => { if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') { e.preventDefault(); const h = $('#hoofd'); if (h) h.click(); } });
  document.addEventListener('click', () => Snd.init(), { once:true });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-weg]'); if (!b || fase !== 'lobby') return;
    const id = b.dataset.weg; try { conns[id] && conns[id].send({ t:'reset' }); } catch(x){}
    delete S.players[id]; delete laatste[id]; save(); bcast(lobbyMsg); render();
  });
  // Eenmalig: 30 vragen wordt 35 (en een per ongeluk bereikt einde terugdraaien)
  if (!S.v3) {
    S.v3 = 1;
    if (S.len === 30) {
      S.len = 35;
      if (S.bonusKlaar) { for (const a of bonussen()) for (const p of a.wie) S.players[p.id].pts = Math.max(0, S.players[p.id].pts - a.pts); S.bonusKlaar = false; }
      if (S.qn > 30) S.qn = 30;
      S.rondeAf = true;
    }
    save();
  }
  render(); verbind();
}

// =====================================================================
// TELEFOON / SPELER
// =====================================================================
function speler(code){
  let pid = store.get('sq-pid'); if (!pid) { pid = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('sq-pid', pid); }
  let lastN = 0, lastSeen = Date.now(), ooitBinnen = false, herverbinden = false;
  let naam = store.get('sq-naam') || '', peer = null, conn = null, kleur = '#c8102e', vraagNu = null, gekozen = null, husselT = null, wachtTekst = '';
  const wrap = h => { app.innerHTML = `<div class="tel">${MIJTER.replace('class="mijter"','class="mijter" style="align-self:center;width:56px"')}<h1>Sinterquiz</h1>${h}</div>`; };
  const effLabel = es => (es||[]).map(e => `<span class="label ${HANDICAPS[e]?'h':''}">${esc((HANDICAPS[e]||POWERUPS[e])[0])}: ${esc((HANDICAPS[e]||POWERUPS[e])[1])}</span>`).join('');
  const gaten = t => [...t].map(c => /[\p{L}\p{N}]/u.test(c) && Math.random() < .5 ? '_' : c).join('');
  const verlaat = () => { document.querySelectorAll('.overlay,.pnoot').forEach(el=>el.remove()); clearInterval(husselT); };

  function joinScherm(fout){
    wrap(`<div class="kaart"><label>Spelcode<input id="code" value="${esc(code)}" maxlength="4" autocapitalize="characters"></label>
      <label>Je naam<input id="naam" value="${esc(naam)}" maxlength="18" placeholder="Bijvoorbeeld Oma Truus"></label>
      ${fout?`<p style="color:#ffb3b3">${esc(fout)}</p>`:''}<button class="btn rood" id="go">Doe mee</button></div>`);
    $('#go').onclick = () => { Snd.init(); waak(); naam = $('#naam').value.trim(); code = $('#code').value.trim().toUpperCase(); if (!naam) return $('#naam').focus(); store.set('sq-naam', naam); verbind(); wrap('<div class="kaart mijnstatus">Verbinden...</div>'); };
  }
  function verbind(){
    if (herverbinden) return; herverbinden = true; setTimeout(() => herverbinden = false, 4000);
    if (peer) try { peer.destroy(); } catch(e){}
    lastSeen = Date.now();
    const p = peer = new Peer();
    p.on('open', () => {
      const c = conn = p.connect(PREFIX + code, { reliable:true, serialization:'json' });
      c.on('open', () => { lastN = 0; c.send({ t:'join', id:pid, name:naam }); });
      c.on('data', ontvang);
      c.on('close', () => { if (conn === c) { wrap('<div class="kaart mijnstatus">Verbinding herstellen...</div>'); setTimeout(verbind, 1500); } });
    });
    p.on('error', e => {
      if (p !== peer) return;
      if (ooitBinnen) { wrap('<div class="kaart mijnstatus">Verbinding herstellen...<p class="hint">Staat de TV nog aan?</p></div>'); setTimeout(verbind, 3000); }
      else joinScherm(e.type === 'peer-unavailable' ? 'Spel niet gevonden. Klopt de code en staat de TV aan?' : 'Verbinden lukt niet: ' + e.type);
    });
  }
  setInterval(() => {
    if (!ooitBinnen) return;
    if (conn && conn.open) try { conn.send({ t:'sync', n:lastN }); } catch(e){}
    if (Date.now() - lastSeen > 6000) verbind();
  }, 2500);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && naam && ooitBinnen && (!conn || !conn.open || Date.now() - lastSeen > 4000)) verbind(); waak(); });
  let lock = null; async function waak(){ try { if (!lock && navigator.wakeLock && !document.hidden) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } } catch(e){} }

  function ontvang(d){
    if (!d || typeof d !== 'object') return;
    lastSeen = Date.now();
    if (d.t === 'pong') return;
    if (d.t === 'reset') { ooitBinnen = false; const c = conn; conn = null; try { c.close(); } catch(e){} joinScherm('Er is een nieuw spel gestart. Doe opnieuw mee.'); return; }
    if (d.n) { if (d.n === lastN) return; lastN = d.n; }
    if (d.t === 'welkom') { ooitBinnen = true; waak(); if (d.bezig) { kleur = d.kleur; wrap('<div class="kaart mijnstatus">Je bent er weer bij!<br>Even wachten...</div>'); return; } }
    if (d.t === 'welkom') { kleur = d.kleur; }
    if (d.t !== 'vraag' && d.t !== 'binnen') verlaat();
    if (d.t === 'welkom' || d.t === 'lobby') wrap(`<div class="kaart mijnstatus"><span class="groot" style="color:${esc(kleur)}">${esc(naam)}</span>Je doet mee! Wacht tot het spel begint.${d.namen?`<p class="hint">${d.namen.map(esc).join(' · ')}</p>`:''}</div>`);
    if (d.t === 'wacht') { wachtTekst = d.tekst; wrap(`<div class="kaart mijnstatus">${esc(d.tekst)}</div>`); }
    if (d.t === 'kaart') {
      Snd.play('powerup');
      wrap(`<div class="kaart"><div class="vraagt">Jij mag een kaart spelen!</div>
        <button class="btn" id="kpu" style="text-align:left">Powerup voor jezelf<br><span style="font-weight:600">${esc(POWERUPS[d.pu][0])}: ${esc(POWERUPS[d.pu][1])}</span></button>
        <div class="kaart" style="border-color:var(--rood)"><b>Of gooi een handicap: ${esc(HANDICAPS[d.hc][0])}</b><span class="hint">${esc(HANDICAPS[d.hc][1])}. Naar wie?</span>
        ${d.doelen.map(x=>`<button class="btn rood" data-doel="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div></div>`);
      const klaar = t => { Snd.play('klik'); wrap(`<div class="kaart mijnstatus">${esc(t)}</div>`); };
      $('#kpu').onclick = () => { conn.send({ t:'kaart', keus:'pu' }); klaar('Powerup gepakt!'); };
      document.querySelectorAll('[data-doel]').forEach(b => b.onclick = () => { conn.send({ t:'kaart', keus:'hc', doel:b.dataset.doel }); klaar('Handicap gegooid naar ' + b.textContent + '!'); });
    }
    if (d.t === 'stem') {
      wrap(`<div class="kaart"><div class="vraagt">Stem op een categorie</div></div><div class="knoppen">${d.cats.map((c,i)=>`<button class="knop c${i}" data-c="${esc(c)}"><span class="l">${LET[i]}</span>${esc(c)}</button>`).join('')}</div>`);
      document.querySelectorAll('.knop').forEach(b => b.onclick = () => { conn.send({ t:'stem', cat:b.dataset.c }); Snd.play('klik'); document.querySelectorAll('.knop').forEach(x=>{ x.disabled = true; }); b.classList.add('gekozen'); });
    }
    if (d.t === 'vraag') vraag(d);
    if (d.t === 'binnen' && !$('.knop')) { wrap(`<div class="kaart mijnstatus">Je antwoord is binnen (${(d.ms/1000).toFixed(2)} s). Wacht op de uitslag.</div>`); return; }
    if (d.t === 'binnen') { verlaat(); const k = document.querySelectorAll('.knop'); k.forEach((x,i)=>{ x.disabled = true; if (i===gekozen) x.classList.add('gekozen'); }); const s = $('#stat'); if (s) s.innerHTML = `Antwoord binnen in <b>${(d.ms/1000).toFixed(2)} s</b>`; }
    if (d.t === 'uitslag') {
      Snd.play(d.kijker ? 'klik' : d.goed ? 'goed' : 'fout');
      wrap(`<div class="kaart mijnstatus">${d.kijker ? 'Je keek toe.' : d.goed ? `<span class="groot">Goed!</span>Plek ${d.rank} · +${d.plus} punten` : `<span class="groot" style="color:#ff8a8a">Helaas</span>Het was: ${esc(d.juist)}`}
        <p>${d.winnaar ? (d.jij ? 'Jij was het snelst! Draai aan het rad op de TV.' : esc(d.winnaar) + ' was het snelst.') : 'Niemand had het goed.'}</p><p class="hint">Jouw punten: ${d.pts}</p></div>`);
    }
    if (d.t === 'prijs') { Snd.play(d.boost ? 'boost' : 'prijs'); wrap(`<div class="kaart mijnstatus"><span class="groot">${d.jij ? (d.boost?'Superboost!':'Jij!') : esc(d.naam)}</span>${esc(d.tekst)}</div>`); }
    if (d.t === 'einde') { Snd.play('eind'); wrap(`<div class="kaart mijnstatus"><span class="groot">#${d.pos}</span>${d.pts} punten${(d.bonus||[]).length?`<p>Bonus: ${d.bonus.map(esc).join(', ')}</p>`:''}<p>Kampioen: ${esc(d.kampioen)}</p></div>`); }
  }

  function vraag(d){
    vraagNu = d; gekozen = null; verlaat();
    const E = d.eff || [], heb = e => E.includes(e);
    if (E.some(e=>HANDICAPS[e])) Snd.play('handicap'); else if (E.length) Snd.play('powerup');
    const optTxt = o => heb('letters') ? gaten(o) : o;
    wrap(`<div class="kaart"><div class="vraagt">${esc(d.tekst)}</div>${effLabel(d.eff)}<div class="balk"><i id="balk"></i></div><div class="mijnstatus" id="stat" style="font-size:17px"></div></div>
      <div class="knoppen" id="knoppen">${d.opts.map((o,i)=>`<button class="knop c${i}" data-i="${i}" ${d.weg&&d.weg.includes(i)?'disabled style="visibility:hidden"':''}><span class="l">${LET[i]}</span><span ${heb('spiegel')?'style="display:inline-block;transform:scale(-1,1)"':''}>${esc(optTxt(o))}</span></button>`).join('')}</div>`);
    const t0 = performance.now(), bt = setInterval(() => { const b = $('#balk'); if (!b || vraagNu !== d) return clearInterval(bt); b.style.width = Math.max(0, 100 - (performance.now()-t0)/(d.dur*10)) + '%'; }, 100);
    document.querySelectorAll('.knop').forEach(b => b.onclick = () => { if (gekozen !== null) return; gekozen = +b.dataset.i; Snd.play('klik'); conn.send({ t:'antw', qid:d.qid, i:gekozen }); document.querySelectorAll('.knop').forEach(x=>x.disabled=true); b.classList.add('gekozen'); });
    if (heb('ijs')) {
      let n = 7; const o = document.createElement('div'); o.className = 'overlay ijs'; o.innerHTML = `Bevroren!<small>Tik nog <span id="ijsn">7</span> keer</small>`;
      o.onclick = () => { n--; Snd.play('klik'); if (n <= 0) o.remove(); else o.querySelector('#ijsn').textContent = n; o.style.opacity = .4 + n/12; }; document.body.appendChild(o);
    }
    if (heb('noten')) {
      const blok = document.createElement('div'); blok.className = 'overlay'; document.body.appendChild(blok); let rest = 8;
      for (let k=0;k<8;k++) { const p = document.createElement('button'); p.className = 'pnoot'; p.setAttribute('aria-label','pepernoot');
        p.style.left = (5 + Math.random()*70) + 'vw'; p.style.top = (35 + Math.random()*50) + 'vh';
        p.onclick = () => { p.remove(); Snd.play('klik'); if (--rest === 0) blok.remove(); }; document.body.appendChild(p); }
    }
    if (heb('hussel')) { const k = $('#knoppen'); husselT = setInterval(() => { const v = shuffle([0,1,2,3]); k.querySelectorAll('.knop').forEach((b,i)=>b.style.order = v[i]); }, 1100); }
    if (heb('traag')) { const ks = document.querySelectorAll('.knop'); ks.forEach(b=>b.disabled=true); let s = 4; const st = $('#stat'); st.textContent = `Roetvertraging: ${s}`;
      const iv = setInterval(() => { s--; if (vraagNu !== d) return clearInterval(iv); if (s<=0) { clearInterval(iv); st.textContent=''; if (gekozen===null) ks.forEach((b,i)=>{ if(!(d.weg&&d.weg.includes(i))) b.disabled=false; }); } else st.textContent = `Roetvertraging: ${s}`; }, 1000); }
  }

  if (naam && code) { verbind(); wrap('<div class="kaart mijnstatus">Verbinden...</div>'); } else joinScherm();
}
}
