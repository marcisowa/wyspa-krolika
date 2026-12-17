// ====== Wyspa Królika – logika (zadania, dialogi, sklep, zapis) ======
const $ = s => document.querySelector(s);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };

// ====== zapis ======
const KEY = 'wyspa-krolika-v1';
let S = null; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const TAU = Math.PI * 2; let ui = true;
const FX = { burst() {}, preview() {} };
const FURS = ['#fbf7f2', '#f6dcbc', '#cdc8d8', '#c99a6e', '#f9c3d5'];
const ITEMS = [
  { id: 'bow', n: 'Kokardka', e: '🎀', s: 'ear', p: 0 }, { id: 'flower', n: 'Kwiatek', e: '🌼', s: 'ear', p: 10 },
  { id: 'glasses', n: 'Okulary', e: '👓', s: 'face', p: 15 }, { id: 'straw', n: 'Kapelusz', e: '👒', s: 'head', p: 20 },
  { id: 'scarf', n: 'Szalik', e: '🧣', s: 'neck', p: 25 }, { id: 'cap', n: 'Czapka', e: '🧢', s: 'head', p: 30 },
  { id: 'tophat', n: 'Cylinder', e: '🎩', s: 'head', p: 40 }, { id: 'crown', n: 'Korona', e: '👑', s: 'head', p: 60 }];
const IT = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const VIL = {
  fox: { name: 'Lisica Ruda', col: '#f08a3c' }, owl: { name: 'Sowa Mądrala', col: '#a7774e' },
  frog: { name: 'Żabka Kumka', col: '#5cb85c' }, sq: { name: 'Wiewiórka Pestka', col: '#c8693a' },
  pen: { name: 'Pingwin Pik', col: '#3d8fd6' }, bear: { name: 'Miś Bruno', col: '#e8505b' }, seal: { name: 'Foczka Fela', col: '#7c93b0' },
};
// ====== dźwięk i mowa ======
let AC = null;
// iPhone: nagrania lektora mają grać także przy wyciszonym przełączniku
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
function tone(f, d = .12, type = 'sine', v = .15, delay = 0) {
  if (!S || !S.sound) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (e) {}
}
const sfx = {
  tap: () => tone(660, .07, 'triangle', .06),
  ok: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .2, 'triangle', .12, i * .08)),
  bad: () => tone(200, .25, 'sine', .12),
  coin: () => { tone(988, .08, 'square', .04); tone(1319, .22, 'square', .04, .08); },
};
let plVoice = null;
function loadVoices() { const v = speechSynthesis.getVoices(); plVoice = v.find(x => /^pl/i.test(x.lang) && /zosia|ewa|female|kobieta/i.test(x.name)) || v.find(x => /^pl/i.test(x.lang)) || null; }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function ttsSay(t) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(t.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu, '').replace('➜', ''));
  u.lang = 'pl-PL'; if (plVoice) u.voice = plVoice; u.rate = .95; u.pitch = 1.15; speechSynthesis.speak(u);
}
// lektor: nagrane kwestie (assets/vo1/<głos>/<nr>.mp3), a głos systemowy tylko awaryjnie
const VO = { idx: null, dir: 'assets/vo1/', buf: new Map(), src: [], tok: 0 };
fetch(VO.dir + 'vo.json').then(r => r.json()).then(j => VO.idx = j).catch(() => {});
const VOICES = ['nar', 'owl', 'fox', 'frog', 'sq', 'gull'];
const vnorm = t => ' ' + t.toLowerCase().replace(/[^a-ząćęłńóśźż]+/g, ' ') + ' ';
function voFind(t, v) {
  if (!VO.idx) return null;
  let n = vnorm(S && S.name ? t.split(S.name).join(' króliczku ') : t).replace(/ króliczku /g, ' ').trim().replace(/ +/g, ' ');
  for (const w of [v, ...VOICES]) { const k = VO.idx[w] && VO.idx[w].t[n]; if (k) return [w, [k]]; }
  return null;
}
function voClip(v, i) {
  const id = v + '/' + i;
  if (!VO.buf.has(id)) VO.buf.set(id, fetch(VO.dir + id + '.mp3').then(r => r.arrayBuffer()).then(b => new Promise((ok, no) => AC.decodeAudioData(b, ok, no))).catch(e => { VO.buf.delete(id); throw e; }));
  return VO.buf.get(id);
}
function shush() { VO.tok++; VO.src.forEach(s => { try { s.stop(); } catch (e) {} }); VO.src = []; if ('speechSynthesis' in window) speechSynthesis.cancel(); }
// say(tekst, głos?, klucze?) – klucze to kolejne nagrania; bez kluczy szukamy nagrania po tekście
function say(t, v, keys) {
  shush();
  if (!S || !S.sound) return;
  let ids = null;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    if (!keys) { const f = voFind(t, v); if (f) [v, keys] = f; }
    const I = keys && VO.idx && VO.idx[v];
    if (I && keys.every(k => I.k[k])) ids = keys.flatMap(k => I.k[k]);
  } catch (e) {}
  if (!ids) return ttsSay(t);
  const tok = VO.tok;
  Promise.all(ids.map(i => voClip(v, i))).then(bs => {
    if (tok !== VO.tok) return;
    let at = AC.currentTime + .03;
    for (const b of bs) { const s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(at); at += b.duration - .02; VO.src.push(s); }
  }).catch(() => { if (tok === VO.tok) ttsSay(t); });
  if (VO.buf.size > 160) for (const k of [...VO.buf.keys()].slice(0, 60)) VO.buf.delete(k);
}
// po starcie gry: dociągnij wszystkie nagrania do pamięci podręcznej (gra działa potem offline)
function voWarm() {
  if (!VO.idx || !('caches' in window)) return;
  const urls = []; for (const v in VO.idx) for (let i = 0; i < VO.idx[v].n; i++) urls.push(VO.dir + v + '/' + i + '.mp3');
  let k = 0; const next = () => { if (k >= urls.length) return; const u = urls[k++]; caches.match(u).then(m => m || fetch(u)).catch(() => {}).then(() => setTimeout(next, 10)); };
  for (let j = 0; j < 4; j++) next();
}

// ====== zadania edukacyjne ======
const monet = n => n === 1 ? 'monetę' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) ? 'monety' : 'monet';
const PRAISE = ['Brawo!', 'Super!', 'Świetnie!', 'Doskonale!', 'Ekstra!', 'Wspaniale!'];
function numOpts(a, mx = 100) { const s = new Set([a]); const d = [1, -1, 10, -10, 2, -2, 3, -3]; let k = 0; while (s.size < 3 && k++ < 60) { const v = a + pick(d); if (v >= 0 && v <= mx + 10) s.add(v); } return shuffle([...s]); }
const num = (v, gap) => `<div class="num${gap ? ' gap' : ''}">${gap ? '?' : v}</div>`;
const fillGap = a => () => { const g = $('#tvis .gap'); if (g) { g.textContent = a; g.classList.add('filled'); } };
const WORDS = {
  'ó': [['⛰️', 'g{ó}ra'], ['👑', 'kr{ó}l'], ['🥒', 'og{ó}rek'], ['🐰', 'kr{ó}lik'], ['🧂', 's{ó}l'], ['🌹', 'r{ó}ża'], ['🐢', 'ż{ó}łw'], ['✏️', 'oł{ó}wek'], ['🍯', 'mi{ó}d'], ['🐿️', 'wiewi{ó}rka'], ['🐝', 'pszcz{ó}łka']],
  'u': [['👂', '{u}cho'], ['👢', 'b{u}t'], ['👗', 's{u}kienka'], ['🦘', 'kang{u}r'], ['🌷', 't{u}lipan'], ['🦆', 'kacz{u}szka'], ['🐔', 'k{u}ra'], ['🍲', 'z{u}pa'], ['🎶', 'm{u}zyka']],
  'ż': [['🐸', '{ż}aba'], ['🦒', '{ż}yrafa'], ['⛵', '{ż}aglówka'], ['🛏️', 'łó{ż}ko'], ['🥄', 'ły{ż}ka'], ['🗼', 'wie{ż}a'], ['🧑‍🚒', 'stra{ż}ak']],
  'rz': [['🏞️', '{rz}eka'], ['🌊', 'mo{rz}e'], ['🌳', 'd{rz}ewo'], ['🍄', 'g{rz}yb'], ['🌰', 'o{rz}ech'], ['⛈️', 'bu{rz}a'], ['🚪', 'd{rz}wi'], ['🧑‍🍳', 'kucha{rz}']],
  'h': [['🍵', '{h}erbata'], ['🛴', '{h}ulajnoga'], ['🚁', '{h}elikopter'], ['🍔', '{h}amburger'], ['🦛', '{h}ipopotam'], ['🏨', '{h}otel']],
  'ch': [['🍞', '{ch}leb'], ['☁️', '{ch}mura'], ['🐹', '{ch}omik'], ['🥕', 'mar{ch}ewka'], ['🪰', 'mu{ch}a'], ['👦', '{ch}łopiec']],
};
const PAIR = { 'ó': 'u', 'u': 'ó', 'ż': 'rz', 'rz': 'ż', 'h': 'ch', 'ch': 'h' };
const CATS = { ou: ['ó', 'u'], zrz: ['ż', 'rz'], hch: ['h', 'ch'] };
const FRUIT = [['🍎', 'jabłek'], ['🍓', 'truskawek'], ['🐚', 'muszelek'], ['🌰', 'żołędzi'], ['🍄', 'grzybków'], ['🌸', 'kwiatków']];
const GOODS = [['🍐', 'gruszka'], ['🧃', 'sok'], ['🍪', 'ciastko'], ['🎈', 'balonik'], ['🍭', 'lizak'], ['🧁', 'babeczka']];
const MAX = [20, 50, 100];
// Śnieżna Wyspa: trudniejsza ortografia
const WORDS2 = {
  'ąę': [['🐍', 'w{ą}ż'], ['🕷️', 'paj{ą}k'], ['📖', 'ksi{ą}żka'], ['🐰', 'zaj{ą}c'], ['🌾', 'm{ą}ka'], ['🌙', 'miesi{ą}c'], ['✋', 'r{ę}ka'], ['🎣', 'w{ę}dka'], ['🦢', 'łab{ę}dź'], ['🌛', 'ksi{ę}życ'], ['🍖', 'mi{ę}so'], ['🪨', 'w{ę}giel']],
  'Aa': [['🏙️', '{W}arszawa'], ['🇵🇱', '{P}olska'], ['🏰', '{K}raków'], ['🌊', '{W}isła'], ['👧', '{A}nia'], ['👦', '{T}omek'], ['🐶', '{B}urek'], ['🏔️', '{T}atry'], ['📅', '{p}oniedziałek'], ['🌸', '{m}aj'], ['☀️', '{l}ipiec'], ['🐱', '{k}ot']],
  'ow': [['🐱', 'dużo kot{ów}'], ['🏠', 'dużo dom{ów}'], ['🐦', 'dużo ptak{ów}'], ['🌷', 'dużo kwiat{ów}'], ['🎈', 'dużo balon{ów}'], ['🚗', 'dużo samochod{ów}'], ['🍦', 'dużo lod{ów}'], ['🍅', 'dużo pomidor{ów}'], ['⏰', 'dużo zegar{ów}']],
};
const alt2 = g => ({ 'ą': 'on', 'ę': 'en', 'ów': 'uw' })[g] || (g === g.toUpperCase() ? g.toLowerCase() : g.toUpperCase());
const HINT2 = { 'ąę': 'Słychać „on” albo „en”, a piszemy…?', 'Aa': 'Imiona i nazwy miejsc piszemy wielką literą. Dni, miesiące i zwykłe słowa – małą.', 'ow': 'Kogo? Czego? Dużo…' };
const baskets = (e, n) => { let h = ''; for (let i = 0; i < n; i += 10) h += '<div class="basket">' + `<span>${e}</span>`.repeat(Math.min(10, n - i)) + '</div>'; return h; };
let usedWords = [];
const GEN = {
  fox(lv) {
    const [e, nm] = pick(FRUIT), n = ri([3, 10, 20][lv], MAX[lv]);
    let h = ''; for (let i = 0; i < n; i += 10) h += '<div class="basket">' + `<span>${e}</span>`.repeat(Math.min(10, n - i)) + '</div>';
    return { q: `Ile jest ${nm}?`, vo: ['q_' + nm], html: h, hint: 'W pełnym koszyczku jest 10. Dotknij, żeby zaznaczyć policzone.', opts: numOpts(n), ans: n, tap: true };
  },
  frog(lv) {
    const mx = MAX[lv], k = ri(0, 3);
    if (k === 0) { const a = ri(0, mx - 1); return { q: `Która liczba jest zaraz po liczbie ${a}?`, vo: ['q_after', 'n' + a], html: num(a) + '<span class="arrow">➜</span>' + num(0, 1), opts: numOpts(a + 1), ans: a + 1, done: fillGap(a + 1) }; }
    if (k === 1) { const a = ri(1, mx); return { q: `Która liczba jest tuż przed liczbą ${a}?`, vo: ['q_before', 'n' + a], html: num(0, 1) + '<span class="arrow">➜</span>' + num(a), opts: numOpts(a - 1), ans: a - 1, done: fillGap(a - 1) }; }
    if (k === 2) { const a = ri(0, mx); let b = ri(0, mx); while (b === a) b = ri(0, mx); return { q: 'Która liczba jest większa?', vo: ['q_more'], html: '<div class="big-emoji">🐸⚖️</div>', opts: [a, b], ans: Math.max(a, b) }; }
    const s = pick([1, 2, 5, 10].slice(0, lv + 2)), a = ri(0, Math.max(0, mx - 3 * s));
    return { q: 'Jakiej liczby brakuje?', vo: ['q_gap'], html: num(a) + num(a + s) + num(0, 1) + num(a + 3 * s), opts: numOpts(a + 2 * s), ans: a + 2 * s, done: fillGap(a + 2 * s) };
  },
  sq(lv) {
    const mx = MAX[lv], g = shuffle([...GOODS]);
    if (Math.random() < .5) {
      const a = ri(1, mx - 1), b = ri(1, Math.max(1, mx - a));
      return { q: `${g[0][1][0].toUpperCase() + g[0][1].slice(1)} kosztuje ${a}, a ${g[1][1]} ${b}. Ile to razem?`, vo: ['c_' + g[0][1], 'n' + a, 'a_' + g[1][1], 'n' + b, 'q_sum'], html: `<div class="price">${g[0][0]}<b>${a} 🪙</b></div><span class="arrow">+</span><div class="price">${g[1][0]}<b>${b} 🪙</b></div>`, opts: numOpts(a + b), ans: a + b };
    }
    const a = ri(3, mx), b = ri(1, a - 1);
    return { q: `Masz w portfelu ${a} ${monet(a)}. ${g[0][1][0].toUpperCase() + g[0][1].slice(1)} kosztuje ${b}. Ile ci zostanie?`, vo: ['q_have', 'n' + a, 'c_' + g[0][1], 'n' + b, 'q_left'], html: `<div class="price">👛<b>${a} 🪙</b></div><span class="arrow">−</span><div class="price">${g[0][0]}<b>${b} 🪙</b></div>`, opts: numOpts(a - b), ans: a - b };
  },
  pen(lv) {
    const b = pick([[2, 5, 10], [2, 3, 4, 5, 10], [2, 3, 4, 5, 6, 7, 8, 9, 10]][lv]), a = ri(1, [5, 8, 10][lv]), n = a * b;
    const h = n <= 20 ? Array.from({ length: a }, () => baskets('🐟', b)).join('') : '';
    return { q: `Ile to jest ${a} razy ${b}?`, vo: ['q_is', 'n' + a, 'razy', 'n' + b], html: `<div class="eq">${a} × ${b} = <span class="gap">?</span></div>` + h, hint: h ? `${a} razy po ${b} ${b === 1 ? 'rybce' : b < 5 ? 'rybki' : 'rybek'} – możesz policzyć!` : 'Pomyśl o tabliczce mnożenia.', opts: numOpts(n), ans: n, tap: !!h, done: fillGap(n) };
  },
  bear(lv) {
    const b = pick([[2, 5, 10], [2, 3, 4, 5], [2, 3, 4, 5, 6, 7, 8, 9, 10]][lv]), c = ri(1, [5, 10, 10][lv]), a = b * c;
    const h = a <= 20 ? baskets('❄️', a) + `<div class="big-emoji sm">${'☃️'.repeat(b)}</div>` : '';
    return { q: `Ile to jest ${a} podzielić przez ${b}?`, vo: ['q_is', 'n' + a, 'przez', 'n' + b], html: `<div class="eq">${a} : ${b} = <span class="gap">?</span></div>` + h, hint: h ? 'Rozdziel śnieżki po równo między bałwanki.' : 'Ile razy ' + b + ' mieści się w ' + a + '?', opts: numOpts(c, 10), ans: c, tap: !!h, done: fillGap(c) };
  },
  seal(lv, cat) {
    const cs = cat === 'all' ? Object.keys(WORDS2) : [cat], c = pick(cs);
    let e, w, tries = 0; do { [e, w] = pick(WORDS2[c]); } while (usedWords.includes(w) && tries++ < 20);
    usedWords.push(w); if (usedWords.length > 12) usedWords.shift();
    const [, pre, g, post] = w.match(/^(.*)\{(.+)\}(.*)$/), full = pre + g + post;
    return { q: `Jak napiszesz słowo: ${full}?`, vo: ['q_word', 'w_' + full], html: `<div class="big-emoji">${e}</div><div class="word">${pre}<span class="gap">?</span>${post}</div>`, hint: HINT2[c], opts: shuffle([g, alt2(g)]), ans: g, done: fillGap(g), okSay: full };
  },
  owl(lv, cat) {
    const letters = cat === 'all' ? Object.keys(PAIR) : CATS[cat];
    let e, w, tries = 0; do { [e, w] = pick(WORDS[pick(letters)]); } while (usedWords.includes(w) && tries++ < 20);
    usedWords.push(w); if (usedWords.length > 12) usedWords.shift();
    const [, pre, g, post] = w.match(/^(.*)\{(.+)\}(.*)$/), full = pre + g + post;
    return { q: `Jak napiszesz słowo: ${full}?`, vo: ['q_word', 'w_' + full], html: `<div class="big-emoji">${e}</div><div class="word">${pre}<span class="gap">?</span>${post}</div>`, opts: shuffle([g, PAIR[g]]), ans: g, done: fillGap(g), okSay: full };
  },
};

// ====== UI: dialogi ======
let DQ = null, typing = null;
function talk(who, lines, choices) {
  ui = true; DQ = { who, v: Object.keys(VIL).find(k => VIL[k] === who), lines: lines.map(l => l.replace(/\{n\}/g, S.name)), choices };
  $('#dname').textContent = who.name;
  $('#dialog').classList.remove('hidden'); nextLine();
}
function nextLine() {
  const l = DQ.lines.shift(), el = $('#dtext'); let i = 0; el.textContent = ''; $('#dchoices').innerHTML = ''; $('#dnext').style.visibility = 'hidden';
  say(l, DQ.v); clearInterval(typing);
  typing = setInterval(() => { i += 2; el.textContent = l.slice(0, i); if (i >= l.length) endType(); }, 30);
  DQ.cur = l;
}
function endType() {
  clearInterval(typing); typing = null; $('#dtext').textContent = DQ.cur;
  if (!DQ.lines.length && DQ.choices) {
    for (const [lab, cls, fn] of DQ.choices) { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = lab; b.onclick = e => { e.stopPropagation(); sfx.tap(); fn(); }; $('#dchoices').appendChild(b); }
  } else $('#dnext').style.visibility = 'visible';
}
function closeDialog() { clearInterval(typing); $('#dialog').classList.add('hidden'); DQ = null; ui = false; }
$('#dialog').onclick = () => { if (!DQ) return; if (typing) return endType(); if (DQ.lines.length) return nextLine(); if (!DQ.choices) closeDialog(); };
const later = ['Może później', 'w', closeDialog];
function openVil(id) {
  const v = VIL[id];
  if (id === 'fox') talk(v, ['Cześć, {n}! Zebrałam mnóstwo owoców, ale ciągle mylę się w liczeniu.', 'Pomożesz mi policzyć?'], [['Pomogę! ✨', 'g', () => startTask('fox')], later]);
  if (id === 'frog') talk(v, ['Kum kum! Uwielbiam zagadki z liczbami.', 'Zagramy?'], [['Zagrajmy! 🐸', 'g', () => startTask('frog')], later]);
  if (id === 'owl') talk(v, ['Hu hu! Witaj w mojej szkółce, {n}.', 'Ćwiczymy trudne litery. Co wybierasz?'],
    [['ó / u', 'b', () => startTask('owl', 'ou')], ['ż / rz', 'p', () => startTask('owl', 'zrz')], ['h / ch', 'g', () => startTask('owl', 'hch')], ['Wszystko', '', () => startTask('owl', 'all')], later]);
  if (id === 'sq') talk(v, ['Dzień dobry, {n}! Witaj w moim sklepiku.', 'Możesz coś kupić albo pomóc mi liczyć monety.'],
    [['Zadanie 🧮', 'g', () => startTask('sq')], ['Sklep 🛍️', 'p', () => { closeDialog(); openShop(true); }], ['Pa pa!', 'w', closeDialog]]);
  if (id === 'pen') talk(v, ['Cześć, {n}! Jestem Pingwin Pik.', 'Pomożesz mi z mnożeniem?'], [['Pomogę! ✨', 'g', () => startTask('pen')], later]);
  if (id === 'bear') talk(v, ['Dzień dobry, {n}! Jestem Miś Bruno.', 'Dzielę śnieżki po równo. Pomożesz mi?'], [['Pomogę! ❄️', 'g', () => startTask('bear')], later]);
  if (id === 'seal') talk(v, ['Hej, {n}! Jestem Foczka Fela.', 'Poćwiczymy pisanie? Co wybierasz?'],
    [['ą / ę', 'b', () => startTask('seal', 'ąę')], ['Wielka litera', 'p', () => startTask('seal', 'Aa')], ['dużo …ów', 'g', () => startTask('seal', 'ow')], ['Wszystko', '', () => startTask('seal', 'all')], later]);
}

// ====== UI: zadania ======
let TK = null;
function startTask(id, cat) {
  closeDialog(); ui = true; const v = VIL[id];
  TK = { id, v, lv: S.lv[id] || 0, cat, i: 0, ok: 0, coins: 0, lock: false };
  $('#tname').textContent = v.name; $('#task').classList.remove('hidden'); nextQ();
}
function dots() { $('#tdots').innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="${i < TK.i ? 'ok' : ''}"></span>`).join(''); }
function nextQ() {
  const t = TK.t = GEN[TK.id](TK.lv, TK.cat); TK.tries = 0; dots();
  $('#tq').innerHTML = ''; $('#tq').append(t.q + ' '); const rp = document.createElement('button'); rp.className = 'rep'; rp.textContent = '🔈'; rp.onclick = () => say(t.q, TK.id, t.vo); $('#tq').append(rp);
  $('#tvis').innerHTML = t.html; $('#thint').textContent = t.hint || ''; $('#tfb').textContent = '';
  const o = $('#topts'); o.innerHTML = '';
  t.opts.forEach((a, i) => { const b = document.createElement('button'); b.className = 'btn ' + ['b', 'p', 'g'][i % 3]; b.textContent = a; b.onclick = () => answer(b, a); o.appendChild(b); });
  if (t.tap) $('#tvis').querySelectorAll('span').forEach(s => s.onclick = () => { s.classList.toggle('done'); sfx.tap(); });
  say(t.q, TK.id, t.vo);
}
function answer(b, a) {
  if (TK.lock) return;
  if (String(a) === String(TK.t.ans)) {
    TK.lock = true; sfx.ok(); b.classList.add('right'); if (!TK.tries) TK.ok++;
    const g = TK.tries ? 1 : 2; TK.coins += g; addCoins(g); if (TK.t.done) TK.t.done();
    const pi = ri(0, PRAISE.length - 1), p = PRAISE[pi]; $('#tfb').textContent = p + ' 🎉';
    say(TK.t.okSay ? TK.t.okSay + '. ' + p : p, TK.id, [...(TK.t.okSay ? ['w_' + TK.t.okSay] : []), 'p' + pi]);
    TK.i++; dots(); setTimeout(() => { TK.lock = false; TK.i < 5 ? nextQ() : finish(); }, 1500);
  } else {
    TK.tries++; sfx.bad(); b.disabled = true; b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    $('#tfb').textContent = 'Spróbuj jeszcze raz 💪'; say('Spróbuj jeszcze raz!', TK.id, ['try']);
  }
}
function finish() {
  const good = TK.ok >= 4, bonus = good ? 5 : 2; addCoins(bonus); TK.coins += bonus;
  S.rounds[TK.id] = (S.rounds[TK.id] || 0) + (good ? 1 : 0);
  const nl = Math.min(2, Math.floor(S.rounds[TK.id] / 2)), up = nl > TK.lv; S.lv[TK.id] = nl; if (good) S.stars++; save(); hud();
  $('#tq').textContent = good ? 'Wspaniale!' : 'Dobra robota!'; $('#thint').textContent = ''; $('#tfb').textContent = '';
  $('#tvis').innerHTML = `<div class="big-emoji">${good ? '⭐' : '🌱'}</div><div class="won">+${TK.coins} 🪙</div>${up ? '<div class="won">Poziom w górę! 🚀</div>' : ''}`;
  const v = TK.v, o = $('#topts'); o.innerHTML = ''; const b = document.createElement('button'); b.className = 'btn g'; b.textContent = 'Dziękuję! 💖';
  b.onclick = () => { closeTask(); burst('💖'); talk(v, ['Dziękuję, {n}! Wróć do mnie jeszcze!']); }; o.appendChild(b);
  say((good ? 'Wspaniale! Zdobyłaś gwiazdkę!' : 'Dobra robota!') + (up ? ' Poziom w górę!' : ''), TK.id, [good ? 'fin_good' : 'fin_ok', ...(up ? ['lvl'] : [])]);
}
function closeTask() { $('#task').classList.add('hidden'); ui = false; TK = null; }
$('#tx').onclick = () => { sfx.tap(); closeTask(); };

// ====== UI: sklep / szafa ======
let shopMode = false;
function openShop(isShop) {
  ui = true; shopMode = isShop; $('#shname').textContent = isShop ? 'Sklep Pestki' : 'Twoja szafa'; $('#shop').classList.remove('hidden'); renderShop();
  if (isShop) say('Co chcesz kupić?', 'sq', ['shop']);
}
function renderShop() {
  const g = $('#shgrid'); g.innerHTML = '';
  for (const it of ITEMS) {
    const own = S.owned.includes(it.id), on = S.wear[it.s] === it.id;
    if (!shopMode && !own) continue;
    const b = document.createElement('button');
    b.className = 'item' + (on ? ' on' : '') + (own ? ' own' : '') + (!own && S.coins < it.p ? ' no' : '');
    b.innerHTML = `<span class="ie">${it.e}</span>${it.n}<b>${own ? (on ? 'Zdejmij' : 'Załóż') : it.p + ' 🪙'}</b>`;
    b.onclick = () => {
      if (!own) { if (S.coins < it.p) { sfx.bad(); say('Oj, masz za mało monet.', 'sq', ['poor']); return; } S.coins -= it.p; S.owned.push(it.id); S.wear[it.s] = it.id; sfx.coin(); burst('✨'); say(`Kupiłaś: ${it.n}!`, 'sq', ['b_' + it.id]); }
      else { S.wear[it.s] = on ? null : it.id; sfx.tap(); }
      save(); hud(); renderShop();
    };
    g.appendChild(b);
  }
}
$('#shx').onclick = () => { sfx.tap(); $('#shop').classList.add('hidden'); ui = false; };
$('#bWear').onclick = () => { if (ui) return; sfx.tap(); openShop(false); };
$('#bSnd').onclick = () => { S.sound = !S.sound; if (!S.sound) shush(); save(); hud(); sfx.tap(); };
function hud() { $('#coins').textContent = '🪙 ' + S.coins; $('#stars').textContent = '⭐ ' + S.stars; $('#bSnd').textContent = S.sound ? '🔊' : '🔇'; }
function addCoins(n) { S.coins += n; save(); hud(); sfx.coin(); const p = $('#coins'); p.classList.add('pop'); setTimeout(() => p.classList.remove('pop'), 180); }
function burst(e) { FX.burst(e); }

// ====== ekran startowy ======
let pickFur = (S && S.fur) || FURS[0];
FURS.forEach(f => { const b = document.createElement('button'); b.style.background = f; b.onclick = () => { pickFur = f; sfx.tap(); document.querySelectorAll('#furs button').forEach(x => x.classList.toggle('on', x === b)); }; if (f === pickFur) b.classList.add('on'); $('#furs').appendChild(b); });
if (S) { $('#nm').value = S.name; $('#sub').textContent = `Witaj ponownie, ${S.name}!`; $('#go').textContent = 'Graj dalej! 🌸'; }
$('#go').onclick = () => {
  const name = ($('#nm').value.trim() || 'Puszek').slice(0, 12);
  if (!S) S = { name, fur: pickFur, wear: { ear: 'bow' }, owned: ['bow'], coins: 10, stars: 0, lv: {}, rounds: {}, sound: true, intro: false };
  S.name = name; S.fur = pickFur; if (!S.found) S.found = []; save(); hud(); FX.start && FX.start(); setTimeout(voWarm, 4000);
  $('#start').classList.add('hidden'); ui = false; sfx.ok(); try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
  if (!S.intro) { S.intro = true; save(); talk(VIL.owl, ['Witaj na Wyspie Królika, {n}!', 'Lewym kółkiem chodzisz, a różowym przyciskiem skaczesz!', 'Podejdź do zwierzątka i naciśnij dymek 💬, żeby porozmawiać.', 'Zwierzątka z wykrzyknikiem potrzebują twojej pomocy. Za każde zadanie dostaniesz monety!', 'W sklepie Wiewiórki Pestki kupisz za nie ubranka. Powodzenia!']); }
};
$('#nm').addEventListener('keydown', e => { if (e.key === 'Enter') $('#nm').blur(); });
function openBoat() {
  const M = { name: 'Kapitan Mewa', col: '#5aa0d8' }, go = id => [['Płyniemy! ⛵', 'g', () => { closeDialog(); say('Cała naprzód!', 'gull', ['go']); FX.sail(id); }], later];
  if (FX.where && FX.where() === 'snow') return talk(M, ['Ahoj, {n}!', 'Wracamy na Wyspę Królika?'], go('isl'));
  if (S.stars < 3) return talk(M, ['Ahoj, {n}! Ta łódka zabierze cię kiedyś na nowe wyspy.', 'Zbierz najpierw trzy gwiazdki, a potem popłyniemy na Śnieżną Wyspę!']);
  talk(M, ['Ahoj, {n}!', 'Płyniemy na Śnieżną Wyspę?'], go('snow'));
}

if (S) hud();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
