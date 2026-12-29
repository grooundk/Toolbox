// Startseite, Suche, Kategorien und Navigation
const POPULAR = ['calc', 'todo', 'pass', 'count'];
let category = load('cat', 'Alle');

function card([id, icon, name, , text], parent) {
  const a = add(parent, 'a', { className: 'card', href: '#' + id });
  add(a, 'i', { textContent: icon }); add(a, 'b', { textContent: name }); add(a, 'small', { textContent: text });
}

function drawHome() {
  const q = $('#search').value.trim().toLowerCase();
  $('#cats').textContent = '';
  for (const c of ['Alle', ...new Set(TOOLS.map(t => t[3]))])
    button($('#cats'), c, () => { category = c; save('cat', c); drawHome(); }).className = c === category ? 'on' : '';
  const filtering = q || category !== 'Alle';
  $('#popular').textContent = $('#all').textContent = '';
  $('#popular').hidden = $('#heading').hidden = !!filtering;
  TOOLS.filter(t => POPULAR.includes(t[0])).forEach(t => card(t, $('#popular')));
  const found = TOOLS.filter(t => (category === 'Alle' || t[3] === category) && (t[2] + ' ' + t[4] + ' ' + t[3]).toLowerCase().includes(q));
  found.forEach(t => card(t, $('#all')));
  if (!found.length) add($('#all'), 'p', { textContent: 'Kein Tool gefunden.' });
}

function route() {
  const tool = TOOLS.find(t => t[0] === location.hash.slice(1));
  const view = $('#tool');
  $('#home').hidden = !!tool; view.hidden = !tool; view.textContent = '';
  if (tool) {
    button(view, '← Alle Tools', () => location.hash = '');
    const panel = add(view, 'div', { className: 'panel' });
    add(panel, 'h2', { textContent: tool[1] + ' ' + tool[2] });
    tool[5](panel);
  }
  scrollTo(0, 0);
}

$('#search').oninput = drawHome;
addEventListener('hashchange', route);
drawHome(); route();
