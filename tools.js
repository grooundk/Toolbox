// Hilfsfunktionen
const $ = s => document.querySelector(s);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('tb_' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('tb_' + k, JSON.stringify(v)); } catch {} };
function rand(n) { // fairer Zufall von 0 bis n-1
  const a = new Uint32Array(1), max = 4294967296 - (4294967296 % n);
  do crypto.getRandomValues(a); while (a[0] >= max);
  return a[0] % n;
}
const pick = list => list[rand(list.length)];
function add(p, tag, props = {}) { const e = Object.assign(document.createElement(tag), props); p.append(e); return e; }
const button = (p, text, fn) => add(p, 'button', { textContent: text, onclick: fn });
const output = p => add(p, 'div', { className: 'out' });
function field(p, label, props = {}, tag = 'input') { const l = add(p, 'label', { textContent: label }); return add(l, tag, props); }
const select = (p, label, options) => { const s = field(p, label, {}, 'select'); options.forEach(o => add(s, 'option', { textContent: o })); return s; };
const copy = (p, get) => button(p, 'Kopieren', e => navigator.clipboard.writeText(get()).then(() => e.target.textContent = 'Kopiert ✓', () => e.target.textContent = 'Bitte von Hand markieren'));

// Rechner ohne eval: Punkt vor Strich und Klammern
function calc(text) {
  const t = text.replace(/,/g, '.').match(/\d+\.?\d*|[-+*/()]/g) || []; let i = 0;
  const factor = () => { const x = t[i++]; if (x === '-') return -factor(); if (x === '(') { const v = sum(); if (t[i++] !== ')') throw 0; return v; } if (!/\d/.test(x)) throw 0; return Number(x); };
  const product = () => { let v = factor(); while (t[i] === '*' || t[i] === '/') v = t[i++] === '*' ? v * factor() : v / factor(); return v; };
  const sum = () => { let v = product(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + product() : v - product(); return v; };
  const v = sum(); if (i < t.length || !isFinite(v)) throw 0; return Math.round(v * 1e10) / 1e10;
}

// Liste mit Abhaken und Löschen (To-do und Lernplaner)
function list(p, key, inputs, format) {
  let items = load(key, []);
  const fields = inputs.map(([label, type]) => field(p, label, { type }));
  button(p, 'Hinzufügen', () => {
    if (fields.some(f => !f.value.trim())) return;
    items.push({ v: fields.map(f => f.value.trim()), done: false });
    fields.forEach(f => f.value = ''); draw();
  });
  const ul = add(p, 'ul');
  function draw() {
    save(key, items); ul.textContent = '';
    if (key === 'plan') items.sort((a, b) => a.v[1].localeCompare(b.v[1]));
    items.forEach((it, i) => {
      const li = add(ul, 'li', { className: it.done ? 'done' : '' });
      add(li, 'input', { type: 'checkbox', checked: it.done, onchange: () => { it.done = !it.done; draw(); } });
      add(li, 'span', { textContent: format(it.v) });
      button(li, '✕', () => { items.splice(i, 1); draw(); });
    });
  }
  draw();
}

const TOOLS = [
 ['text', '✨', 'Textverbesserer', 'Text', 'Leerzeichen, Großschreibung, Doppelwörter', p => {
   const t = field(p, 'Dein Text', {}, 'textarea'); let o;
   button(p, 'Verbessern', () => {
     let s = t.value.trim().replace(/[ \t]+/g, ' ').replace(/ ([,.!?;:])/g, '$1')
       .replace(/(?<!\p{L})(\p{L}+) \1(?!\p{L})/giu, '$1')
       .replace(/(^|[.!?]\s+|\n)(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());
     if (s && !/[.!?]$/.test(s)) s += '.';
     o.textContent = s;
   });
   o = output(p); copy(p, () => o.textContent);
   add(p, 'small', { textContent: 'Arbeitet mit festen Regeln, ohne KI. Prüfe das Ergebnis.' });
 }],
 ['ideas', '💡', 'Ideen-Generator', 'Kreativ', 'Neue Projektideen', p => {
   let o; button(p, 'Neue Idee', () => o.textContent = `${pick(['Eine App', 'Ein Spiel', 'Ein Video', 'Eine Website', 'Ein Poster'])} ${pick(['für Schüler', 'für Haustierfans', 'für Sportler', 'für deine Nachbarschaft', 'für Hobbyköche'])}, ${pick(['bei der man Punkte sammelt', 'ganz in Retro-Optik', 'mit einer Tagesaufgabe', 'zum Mitmachen mit Freunden', 'in nur 60 Sekunden erklärt'])}`);
   o = output(p); copy(p, () => o.textContent);
 }],
 ['calc', '🧮', 'Taschenrechner', 'Rechnen', 'Mit Klammern', p => {
   const i = field(p, 'Rechnung', { inputMode: 'decimal' }), keys = add(p, 'div', { className: 'keys' });
   const run = () => { try { i.value = String(calc(i.value)).replace('.', ','); } catch { i.value = 'Fehler'; } };
   for (const k of '()⌫/789*456-123+C0,=') button(keys, k, () => {
     if (k === '=') return run();
     if (i.value === 'Fehler' || k === 'C') i.value = '';
     if (k === '⌫') i.value = i.value.slice(0, -1); else if (k !== 'C') i.value += k;
   });
   i.onkeydown = e => { if (e.key === 'Enter') run(); };
 }],
 ['countdown', '⏳', 'Countdown', 'Planen', 'Zeit bis zu einem Termin', p => {
   const d = field(p, 'Zieldatum', { type: 'datetime-local', value: load('date', '') }), o = output(p);
   const tick = () => {
     if (!o.isConnected) return clearInterval(timer);
     let s = Math.floor((new Date(d.value) - Date.now()) / 1000);
     o.textContent = !d.value ? 'Wähle ein Datum.' : s <= 0 ? 'Es ist so weit! 🎉' : `${s / 86400 | 0} Tage, ${s / 3600 % 24 | 0} Std, ${s / 60 % 60 | 0} Min, ${s % 60} Sek`;
   };
   const timer = setInterval(tick, 1000); d.onchange = () => { save('date', d.value); tick(); }; tick();
 }],
 ['plan', '📚', 'Lernplaner', 'Planen', 'Lernaufgaben nach Datum', p => list(p, 'plan', [['Fach und Thema', 'text'], ['Bis wann?', 'date']], v => `${v[1].split('-').reverse().join('.')} · ${v[0]}`)],
 ['names', '🏷️', 'Namensgenerator', 'Kreativ', 'Namen für Projekte und Teams', p => {
   let o; button(p, 'Namen erzeugen', () => o.textContent = Array.from({ length: 5 }, () => pick(['Nova', 'Pixel', 'Turbo', 'Luna', 'Echo', 'Volt', 'Frost', 'Orbit']) + pick(['Hub', 'Werk', 'Labs', 'Fox', 'Welle', 'Box', 'Crew', 'Rush'])).join('\n'));
   o = output(p); copy(p, () => o.textContent);
 }],
 ['todo', '✅', 'To-do-Liste', 'Planen', 'Aufgaben abhaken', p => list(p, 'todo', [['Neue Aufgabe', 'text']], v => v[0])],
 ['count', '🔢', 'Wortzähler', 'Text', 'Wörter und Zeichen zählen', p => {
   const t = field(p, 'Dein Text', {}, 'textarea'), o = output(p);
   (t.oninput = () => o.textContent = `Wörter: ${(t.value.match(/\S+/g) || []).length}\nZeichen: ${[...t.value].length}\nOhne Leerzeichen: ${[...t.value.replace(/\s/g, '')].length}`)();
 }],
 ['pass', '🔐', 'Passwort-Generator', 'Zufall', 'Starke Passwörter', p => {
   const n = field(p, 'Länge (8 bis 64)', { type: 'number', min: 8, max: 64, value: load('len', 16) }); let o;
   button(p, 'Erzeugen', () => {
     const len = Math.min(64, Math.max(8, parseInt(n.value) || 16)); n.value = len; save('len', len);
     const chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!?#$%&*+-=';
     o.textContent = Array.from({ length: len }, () => chars[rand(chars.length)]).join('');
   });
   o = output(p); copy(p, () => o.textContent);
 }],
 ['color', '🎨', 'Farb-Generator', 'Kreativ', 'Farbpaletten erzeugen', p => {
   let box; const make = () => { box.textContent = ''; for (let i = 0; i < 5; i++) { const c = '#' + rand(16777216).toString(16).padStart(6, '0');
     const b = button(box, c, () => navigator.clipboard.writeText(c).then(() => b.textContent = 'Kopiert ✓', () => {}));
     b.style.cssText = `background:${c};color:${parseInt(c.slice(3, 5), 16) > 130 ? '#000' : '#fff'};padding:30px 12px`; } };
   button(p, 'Neue Farben', () => make()); box = add(p, 'div'); make();
 }],
 ['units', '📏', 'Einheiten-Umrechner', 'Rechnen', 'Länge, Gewicht, Temperatur', p => {
   const U = { 'Länge': { m: 1, km: 1000, cm: .01, mm: .001, Zoll: .0254, Meile: 1609.344 }, 'Gewicht': { kg: 1, g: .001, t: 1000, Pfund: .5 }, 'Volumen': { Liter: 1, ml: .001, 'm³': 1000 }, 'Temperatur': { '°C': 0, '°F': 0, K: 0 } };
   const kind = select(p, 'Art', Object.keys(U)), v = field(p, 'Wert', { type: 'number', value: 1 }), from = select(p, 'Von', []), to = select(p, 'Nach', []), o = output(p);
   const run = () => {
     let x = parseFloat(v.value); if (isNaN(x)) return o.textContent = 'Gib eine Zahl ein.';
     if (kind.value === 'Temperatur') { const c = from.value === '°F' ? (x - 32) / 1.8 : from.value === 'K' ? x - 273.15 : x; x = to.value === '°F' ? c * 1.8 + 32 : to.value === 'K' ? c + 273.15 : c; }
     else x = x * U[kind.value][from.value] / U[kind.value][to.value];
     o.textContent = `${x.toLocaleString('de-DE', { maximumFractionDigits: 6 })} ${to.value}`;
   };
   const fill = () => { for (const s of [from, to]) { s.textContent = ''; Object.keys(U[kind.value]).forEach(u => add(s, 'option', { textContent: u })); } to.selectedIndex = 1; run(); };
   kind.onchange = fill; v.oninput = from.onchange = to.onchange = run; fill();
 }],
 ['random', '🎲', 'Zufallsgenerator', 'Zufall', 'Zahlen und Auswahl', p => {
   const a = field(p, 'Von', { type: 'number', value: 1 }), b = field(p, 'Bis', { type: 'number', value: 100 }); let o;
   button(p, 'Zahl ziehen', () => { const x = Math.ceil(+a.value), y = Math.floor(+b.value); o.textContent = y >= x && y - x < 4e9 ? x + rand(y - x + 1) : 'Prüfe den Bereich.'; });
   const t = field(p, 'Oder eine Liste (ein Eintrag pro Zeile)', {}, 'textarea');
   button(p, 'Eintrag ziehen', () => { const l = t.value.split('\n').filter(s => s.trim()); o.textContent = l.length ? pick(l) : 'Die Liste ist leer.'; });
   o = output(p);
 }]
];
