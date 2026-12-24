// O mapa: arrastar, aproximar (roda, dois dedos, botões ou teclas), procurar e destacar biomas.
(() => {
  const M = window.MAPA, tela = document.getElementById('mapa'); if (!M || !tela) return; const g = tela.getContext('2d'), $ = s => document.querySelector(s), raiz = document.body.dataset.raiz;
  const simples = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const caminho = (l, fecha) => { const p = new Path2D(); for (const pts of l) { p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); if (fecha) p.closePath(); } return p; };
  const camadas = M.camadas.map(c => ({ b: c.b, c: c.c, p: caminho(c.p, true) })), lagos = caminho(M.lagos, true), rios = caminho(M.rios), estradas = caminho(M.estradas), reinos = M.reinos.map(r => ({ nome: r.nome, p: caminho(r.p, true) }));
  let esc = 1, ox = 0, oy = 0, menor = .1, W = 0, H = 0, dpr = 1, destaque = '', escolhido = null, pedido = 0, comReinos = false; const mostra = new Set(['cidade', 'capital', 'ruina', 'covil', 'portal', 'campo', 'cais', 'marco']);
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; desenhar(); }); };

  const cor = { cidade: '#fff', capital: '#ffd94a', ruina: '#b9402f', covil: '#ffd94a', portal: '#5b6cf0', campo: '#4fae4a', cais: '#17506e', marco: '#614540' }, ordem = { cais: 0, ruina: 1, campo: 2, portal: 3, marco: 4, covil: 5, cidade: 6, capital: 7 };
  const lugares = [...M.lugares].sort((a, b) => ordem[a.tipo] - ordem[b.tipo]);
  function marca(l, x, y, r) {
    g.beginPath(); if (l.tipo === 'ruina') { g.moveTo(x, y - r * 1.25); g.lineTo(x + r * 1.25, y); g.lineTo(x, y + r * 1.25); g.lineTo(x - r * 1.25, y); g.closePath(); } else if (l.tipo === 'cidade' || l.tipo === 'capital' || l.tipo === 'cais') g.rect(x - r, y - r, r * 2, r * 2); else g.arc(x, y, r, 0, 7);
    g.fillStyle = cor[l.tipo]; g.fill(); g.lineWidth = l === escolhido ? 4 : 2; g.strokeStyle = l === escolhido ? '#e3581b' : '#14313f'; g.stroke();
  }
  const raio = l => (l.tipo === 'capital' ? 8 : l.tipo === 'cidade' || l.tipo === 'covil' ? 6.5 : l.tipo === 'cais' ? 4 : 5) * Math.min(1.5, Math.max(.8, Math.sqrt(esc / menor) * .62));

  function desenhar() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#8ecae6'; g.fillRect(0, 0, W, H); g.translate(ox, oy); g.scale(esc, esc); g.lineJoin = 'round';
    for (const c of camadas) { g.globalAlpha = destaque && c.b !== destaque ? .22 : 1; g.fillStyle = c.c; g.fill(c.p); g.strokeStyle = c.c; g.lineWidth = .8 / esc; g.stroke(c.p); }
    g.globalAlpha = destaque ? .4 : 1; if (M.cratera) { const [x, y, r, a] = M.cratera; g.beginPath(); g.ellipse(x, y, r, r * a, 0, 0, 7); g.fillStyle = '#614540'; g.fill(); }
    g.fillStyle = g.strokeStyle = '#3fa0d1'; g.fill(lagos); g.lineWidth = Math.max(1.6 / esc, 1.8); g.stroke(rios); g.strokeStyle = '#8a6a45'; g.lineWidth = Math.max(1.4 / esc, 1); g.stroke(estradas); g.globalAlpha = 1;
    if (comReinos) { g.setLineDash([9 / esc, 6 / esc]); g.lineWidth = 2.4 / esc; g.strokeStyle = '#8a1f4b'; for (const r of reinos) g.stroke(r.p); g.setLineDash([]); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.textAlign = 'center'; const caixas = [];
    for (const l of lugares) { if (!mostra.has(l.tipo)) continue; l.tx = l.x * esc + ox; l.ty = l.y * esc + oy; if (l.tx < -30 || l.ty < -30 || l.tx > W + 30 || l.ty > H + 30) continue; marca(l, l.tx, l.ty, raio(l)); }
    // nomes: os mais importantes primeiro, e só se couberem
    for (const l of [...lugares].reverse()) {
      if (!mostra.has(l.tipo) || l.tx === undefined || l.tx < 0 || l.ty < 0 || l.tx > W || l.ty > H) continue; const grande = l.tipo === 'capital' || l.tipo === 'cidade'; if (l !== escolhido && !grande && esc < menor * (l.tipo === 'covil' ? 1.5 : 3.2)) continue;
      g.font = `700 ${l.tipo === 'capital' ? 18 : grande ? 16 : 14}px "Alegreya Sans", sans-serif`; const w = g.measureText(l.nome).width / 2 + 3, y = l.ty + raio(l) + 15, q = [l.tx - w, y - 14, l.tx + w, y + 4]; if (l !== escolhido && caixas.some(c => q[0] < c[2] && q[2] > c[0] && q[1] < c[3] && q[3] > c[1])) continue; caixas.push(q);
      g.lineWidth = 4; g.strokeStyle = 'rgb(255 255 255 / .88)'; g.strokeText(l.nome, l.tx, y); g.fillStyle = '#14313f'; g.fillText(l.nome, l.tx, y);
    }
    // escala
    const metros = [100, 200, 500, 1000, 2000, 5000].find(m => m / M.metros * esc > 70) || 10000, e = $('.escala'); e.firstElementChild.style.width = metros / M.metros * esc + 'px'; e.lastElementChild.textContent = metros >= 1000 ? metros / 1000 + ' km' : metros + ' m'; balao();
  }

  function medir() { const r = tela.getBoundingClientRect(); const primeira = !W; const cx = W / 2, cy = H / 2; W = r.width; H = r.height; dpr = Math.min(2, devicePixelRatio || 1); tela.width = W * dpr; tela.height = H * dpr; menor = Math.min(W / M.largura, H / M.altura) * .97; if (primeira) tudo(); else { ox += W / 2 - cx; oy += H / 2 - cy; } pedir(); }
  function tudo() { esc = menor; ox = (W - M.largura * esc) / 2; oy = (H - M.altura * esc) / 2; pedir(); }
  function segurar() { esc = Math.min(menor * 40, Math.max(menor * .8, esc)); const f = 80; ox = Math.min(W - f, Math.max(f - M.largura * esc, ox)); oy = Math.min(H - f, Math.max(f - M.altura * esc, oy)); }
  function aproximar(k, x = W / 2, y = H / 2) { const antes = esc; esc = Math.min(menor * 40, Math.max(menor * .8, esc * k)); const r = esc / antes; ox = x - (x - ox) * r; oy = y - (y - oy) * r; segurar(); pedir(); }
  function irPara(l) { escolhido = l; const quer = Math.max(esc, menor * 5); esc = quer; ox = W / 2 - l.x * esc; oy = H / 2 - l.y * esc; segurar(); mostra.add(l.tipo); pedir(); }

  const b = $('#balao');
  function balao() {
    if (!escolhido) { b.hidden = true; return; } if (b.dataset.id !== escolhido.id) { b.dataset.id = escolhido.id; const n = document.createElement('strong'), t = document.createElement('p'); n.textContent = escolhido.nome; t.textContent = escolhido.texto + '.'; b.replaceChildren(n, t); if (escolhido.url) { const a = document.createElement('a'); a.href = raiz + escolhido.url; a.textContent = 'Abrir a página'; b.append(a); } }
    const x = escolhido.x * esc + ox, y = escolhido.y * esc + oy; b.hidden = x < 0 || y < 0 || x > W || y > H; const meia = Math.min(152, W / 2); b.style.left = Math.min(W - meia, Math.max(meia, x)) + 'px'; b.style.top = y + 'px'; b.classList.toggle('embaixo', y < 150);
  }

  // ---------------- mouse, dedos e teclas
  const dedos = new Map(); let andou = 0, distancia = 0;
  tela.addEventListener('pointerdown', e => { tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.offsetX, e.offsetY]); andou = 0; distancia = 0; });
  tela.addEventListener('pointermove', e => {
    if (!dedos.has(e.pointerId)) { const l = perto(e.offsetX, e.offsetY, 0); tela.style.cursor = l ? 'pointer' : ''; tela.title = l ? l.nome : ''; return; }
    const a = dedos.get(e.pointerId), n = [e.offsetX, e.offsetY]; dedos.set(e.pointerId, n); andou += Math.hypot(n[0] - a[0], n[1] - a[1]);
    if (dedos.size === 2) { const [p, q] = [...dedos.values()], dist = Math.hypot(p[0] - q[0], p[1] - q[1]); if (distancia) aproximar(dist / distancia, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); distancia = dist; } else { ox += n[0] - a[0]; oy += n[1] - a[1]; segurar(); pedir(); }
  });
  const perto = (x, y, folga) => { let melhor = null, dm = 1e9; for (const l of lugares) { if (!mostra.has(l.tipo) || l.tx === undefined) continue; const dd = Math.hypot(l.tx - x, l.ty - y); if (dd < raio(l) + 5 + folga && dd < dm) { dm = dd; melhor = l; } } return melhor; };
  const soltar = e => { if (!dedos.delete(e.pointerId)) return; distancia = 0; if (e.type === 'pointerup' && andou < 6 && !dedos.size) { escolhido = perto(e.offsetX, e.offsetY, e.pointerType === 'touch' ? 12 : 3); if (escolhido) history.replaceState(null, '', '#' + escolhido.id); pedir(); } };
  tela.addEventListener('pointerup', soltar); tela.addEventListener('pointercancel', soltar);
  tela.addEventListener('wheel', e => { e.preventDefault(); aproximar(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), e.offsetX, e.offsetY); }, { passive: false });
  tela.addEventListener('keydown', e => { const p = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (p) { ox += p[0]; oy += p[1]; segurar(); pedir(); } else if (e.key === '+' || e.key === '=') aproximar(1.4); else if (e.key === '-') aproximar(1 / 1.4); else if (e.key === 'Escape') { escolhido = null; pedir(); } else return; e.preventDefault(); });
  for (const z of document.querySelectorAll('[data-zoom]')) z.addEventListener('click', () => +z.dataset.zoom ? aproximar(+z.dataset.zoom > 0 ? 1.7 : 1 / 1.7) : (escolhido = null, tudo()));

  // ---------------- painel
  const lista = $('#lugares'), busca = $('#busca-no-mapa'), bioma = $('#bioma-no-mapa'), porNome = [...M.lugares].sort((a, c) => ordem[c.tipo] - ordem[a.tipo] || a.nome.localeCompare(c.nome));
  function listar() { const q = simples(busca.value.trim()); lista.replaceChildren(...porNome.filter(l => mostra.has(l.tipo) && (!q || simples(l.nome + ' ' + l.texto).includes(q))).map(l => { const li = document.createElement('li'), bt = document.createElement('button'), t = document.createElement('small'); bt.type = 'button'; bt.textContent = l.nome; t.textContent = l.texto; bt.append(t); bt.addEventListener('click', () => { irPara(l); history.replaceState(null, '', '#' + l.id); if (innerWidth < 832) tela.scrollIntoView({ block: 'center' }); }); li.append(bt); return li; })); }
  busca.addEventListener('input', listar); bioma.addEventListener('change', () => { destaque = bioma.value; history.replaceState(null, '', destaque ? '#bioma_' + destaque : ' '); pedir(); });
  for (const c of document.querySelectorAll('.painel-do-mapa input[type=checkbox]')) c.addEventListener('change', () => { if (c.value === 'reinos') comReinos = c.checked; else for (const t of c.value === 'cidade' ? ['cidade', 'capital'] : [c.value]) c.checked ? mostra.add(t) : mostra.delete(t); if (escolhido && !mostra.has(escolhido.tipo)) escolhido = null; listar(); pedir(); });
  function doEndereco() { let h; try { h = decodeURIComponent(location.hash.slice(1)); } catch { return; } if (h.startsWith('bioma_')) { bioma.value = destaque = h.slice(6); pedir(); } else { const l = M.lugares.find(x => x.id === h); if (l) irPara(l); } }
  new ResizeObserver(medir).observe(tela); addEventListener('hashchange', doEndereco); medir(); listar(); doEndereco(); document.fonts?.ready.then(pedir);
})();
