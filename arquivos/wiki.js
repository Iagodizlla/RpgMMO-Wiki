// Menu, busca, filtros, tabelas que ordenam e a paisagem do início. Sem nada de fora.
(() => {
  const d = document, raiz = d.body.dataset.raiz, $ = (s, e = d) => e.querySelector(s), $$ = (s, e = d) => [...e.querySelectorAll(s)];
  const simples = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  d.documentElement.classList.add('js');

  const menu = $('#menu'), abre = $('.abre-menu');
  abre.addEventListener('click', () => { const a = menu.classList.toggle('aberto'); abre.setAttribute('aria-expanded', a); });

  // ---------------- busca do topo
  const campo = $('#busca'), lista = $('#achados'); let achados = [], qual = -1;
  const indice = (window.BUSCA || []).map(([nome, tipo, url]) => ({ nome, tipo, url, s: simples(nome) }));
  const nota = (i, q, partes) => i.s === q ? 0 : i.s.startsWith(q) ? 1 : partes.every(p => (' ' + i.s).includes(' ' + p)) ? 2 : partes.every(p => i.s.includes(p)) ? 3 : 9;
  function procurar() {
    const q = simples(campo.value.trim()); qual = -1; if (!q) return fechar(); const partes = q.split(/\s+/);
    achados = indice.map(i => [nota(i, q, partes), i]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1].nome.length - b[1].nome.length || a[1].nome.localeCompare(b[1].nome)).slice(0, 14).map(x => x[1]);
    lista.replaceChildren(...(achados.length ? achados.map((a, k) => { const li = d.createElement('li'), l = d.createElement('a'), t = d.createElement('small'); li.role = 'option'; li.id = 'achado-' + k; l.href = raiz + a.url; l.tabIndex = -1; l.textContent = a.nome; t.textContent = a.tipo; l.append(t); li.append(l); return li; }) : [Object.assign(d.createElement('p'), { textContent: 'Nada com esse nome. Tente só uma parte dele.' })]));
    lista.hidden = false; campo.setAttribute('aria-expanded', 'true'); marcar(achados.length ? 0 : -1);
  }
  function marcar(k) { qual = k; [...lista.children].forEach((li, i) => li.setAttribute('aria-selected', i === k)); if (k >= 0) { campo.setAttribute('aria-activedescendant', 'achado-' + k); lista.children[k].scrollIntoView({ block: 'nearest' }); } else campo.removeAttribute('aria-activedescendant'); }
  function fechar() { lista.hidden = true; campo.setAttribute('aria-expanded', 'false'); }
  campo.addEventListener('input', procurar); campo.addEventListener('focus', () => campo.value && procurar());
  campo.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (achados.length) marcar((qual + (e.key === 'ArrowDown' ? 1 : -1) + achados.length) % achados.length); }
    else if (e.key === 'Enter' && achados[qual]) location.href = raiz + achados[qual].url; else if (e.key === 'Escape') fechar();
  });
  d.addEventListener('click', e => { if (!e.target.closest('.busca')) fechar(); else if (e.target.closest('#achados a')) fechar(); });
  d.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(d.activeElement.tagName)) { e.preventDefault(); campo.focus(); } });

  // ---------------- filtros das listas
  for (const f of $$('.filtro')) {
    const linhas = $$(f.dataset.alvo).map(el => ({ el, s: simples(el.textContent) })), saida = $('output', f);
    const filtrar = () => {
      const v = Object.fromEntries(new FormData(f)), partes = simples(v.texto || '').split(/\s+/).filter(Boolean); let n = 0;
      for (const l of linhas) { const ok = partes.every(p => l.s.includes(p)) && ['tipo', 'raridade'].every(c => !v[c] || l.el.dataset[c] === v[c]); l.el.hidden = !ok; if (ok) n++; }
      for (const g of $$('.grupo')) g.hidden = !$('li:not([hidden])', g);
      const tudo = !partes.length && !v.tipo && !v.raridade; saida.textContent = tudo ? '' : n === 0 ? 'Nenhum. Mude o filtro.' : `${n} de ${linhas.length}`;
    };
    f.addEventListener('input', filtrar); f.addEventListener('submit', e => e.preventDefault()); filtrar();
  }

  // ---------------- tabelas que ordenam pelo título da coluna
  const valor = td => { if (td.dataset.ordem) return +td.dataset.ordem; const t = td.textContent.trim(), n = parseFloat(t.replace(/\./g, '').replace(',', '.').replace(/[^\d.\-]/g, '')); return td.classList.contains('n') && !isNaN(n) ? n : simples(t); };
  const raro = { comum: 0, incomum: 1, raro: 2, exotico: 2.5, epico: 3, lendario: 4 };
  for (const t of $$('table.ordenavel')) $$('thead th', t).forEach((th, k) => {
    if (!th.textContent.trim()) return; const b = d.createElement('button'); b.type = 'button'; b.append(...th.childNodes); th.append(b);
    b.addEventListener('click', () => {
      const desce = th.getAttribute('aria-sort') === 'ascending' || (!th.hasAttribute('aria-sort') && th.classList.contains('n')), corpo = t.tBodies[0]; $$('thead th', t).forEach(x => x.removeAttribute('aria-sort')); th.setAttribute('aria-sort', desce ? 'descending' : 'ascending');
      const l = [...corpo.rows].map(r => { let v = valor(r.cells[k]); if (v in raro) v = raro[v]; return [v, r]; }).sort((a, b) => (typeof a[0] === 'number' ? a[0] - b[0] : a[0].localeCompare(b[0])) * (desce ? -1 : 1)); corpo.append(...l.map(x => x[1]));
    });
  });

  // ---------------- paisagem do início: arrastar com o mouse
  const p = $('.panorama');
  if (p) {
    let x0 = null, s0 = 0, andou = false;
    p.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; x0 = e.clientX; s0 = p.scrollLeft; andou = false; });
    addEventListener('pointermove', e => { if (x0 === null) return; if (Math.abs(e.clientX - x0) > 4) { andou = true; p.classList.add('puxando'); } p.scrollLeft = s0 - (e.clientX - x0); });
    addEventListener('pointerup', () => { x0 = null; p.classList.remove('puxando'); }); p.addEventListener('click', e => { if (andou) { e.preventDefault(); andou = false; } }, true); p.addEventListener('dragstart', e => e.preventDefault());
  }
})();
