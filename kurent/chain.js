/* =========================================================
   KURENT — a corrente viva (secção "As linhas")
   Três elos entrelaçados num canvas. O preenchimento escuro corre
   de elo em elo como água: a frente vai rápida, a cauda vai atrás
   e estica, depois junta-se. O elo que recebe o peso desce um pouco
   e a onda passa aos vizinhos, como uma corrente com um disco.
   ========================================================= */
(function () {
  'use strict';
  const root = document.querySelector('[data-chain]');
  if (!root) return;
  const canvas = root.querySelector('.chain__canvas');
  const list = root.querySelector('.vertentes');
  const links = Array.from(list.querySelectorAll('.vertente'));
  const ctx = canvas.getContext && canvas.getContext('2d');
  if (!ctx || links.length < 2) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const PAD = 24;                     // canvas passa 24px para cada lado
  const INK = '#0D0D0D', LINE = '#8C8A84', BG_CUT = 'destination-out';
  const STROKE = 2;
  const HOME = Math.max(0, links.findIndex((l) => l.classList.contains('vertente--active')));

  const rings = document.createElement('canvas');
  const rctx = rings.getContext('2d');

  let dpr = 1, W = 0, H = 0, axis = 'x', geo = [];
  let target = HOME;
  // preenchimento: duas pontas com molas diferentes (frente rápida, cauda lenta)
  const fill = { a: 0, b: 0, va: 0, vb: 0 };
  // onda: deslocamento perpendicular de cada elo
  const wave = links.map(() => ({ o: 0, v: 0 }));
  const pending = [];
  let running = false, last = 0, leaveTimer = 0;

  root.classList.add('chain--live');

  function measure() {
    axis = getComputedStyle(list).flexDirection === 'column' ? 'y' : 'x';
    const r = root.getBoundingClientRect();
    W = r.width + PAD * 2; H = r.height + PAD * 2;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [canvas, rings]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    geo = links.map((el) => {
      const rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      const x = el.offsetLeft + PAD, y = el.offsetTop + PAD, w = el.offsetWidth, h = el.offsetHeight;
      return { x, y, w, h, r: Math.min(rad, w / 2, h / 2),
        s: axis === 'x' ? x : y, e: axis === 'x' ? x + w : y + h };
    });
  }

  function snap(i) {
    fill.a = geo[i].s; fill.b = geo[i].e; fill.va = fill.vb = 0;
  }

  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // deslocamento do elo i pela onda (perpendicular à corrente)
  const dx = (i) => (axis === 'x' ? 0 : wave[i].o);
  const dy = (i) => (axis === 'x' ? wave[i].o : 0);

  function coverage(i) {
    const g = geo[i];
    const lo = g.s + (i > 0 ? geo[i - 1].e - g.s : 0);
    const hi = g.e - (i < geo.length - 1 ? g.e - geo[i + 1].s : 0);
    const a = Math.min(fill.a, fill.b), b = Math.max(fill.a, fill.b);
    return Math.max(0, Math.min(b, hi) - Math.max(a, lo)) / Math.max(1, hi - lo);
  }

  function draw() {
    const n = geo.length;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // 1) preenchimento: desenhado elo a elo, cada parte recortada ao seu elo
    //    (e com o deslocamento da onda desse elo), para nunca sair da corrente
    const a = Math.min(fill.a, fill.b), b = Math.max(fill.a, fill.b);
    for (let i = 0; i < n; i++) {
      const g = geo[i];
      if (b <= g.s || a >= g.e) continue;
      ctx.fillStyle = links[target].dataset.fill || INK;
      const x = g.x + dx(i), y = g.y + dy(i);
      ctx.save();
      rr(ctx, x, y, g.w, g.h, g.r);
      ctx.clip();
      const len = b - a, r = Math.min(g.r, len / 2);
      if (axis === 'x') rr(ctx, a, y, len, g.h, r);
      else rr(ctx, x, a, g.w, len, r);
      ctx.fill();
      ctx.restore();
    }

    // 2) contornos entrelaçados: em cima (ou à esquerda, na vertical) passa o elo anterior,
    //    em baixo passa o seguinte. Cada contorno abre uma folga no que está por baixo.
    rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rctx.clearRect(0, 0, W, H);
    const half = (i, first) => {
      const g = geo[i];
      const x = g.x + dx(i), y = g.y + dy(i);
      rctx.save();
      rctx.beginPath();
      if (axis === 'x') { if (first) rctx.rect(0, 0, W, y + g.h / 2); else rctx.rect(0, y + g.h / 2, W, H); }
      else { if (first) rctx.rect(0, 0, x + g.w / 2, H); else rctx.rect(x + g.w / 2, 0, W, H); }
      rctx.clip();
      rr(rctx, x, y, g.w, g.h, g.r);
      rctx.globalCompositeOperation = BG_CUT;
      rctx.lineWidth = STROKE * 4; rctx.strokeStyle = '#000'; rctx.stroke();
      rctx.globalCompositeOperation = 'source-over';
      // contorno escuro só quando a água cobre o elo de ponta a ponta
      const full = Math.min(fill.a, fill.b) <= g.s + 2 && Math.max(fill.a, fill.b) >= g.e - 2;
      rctx.lineWidth = STROKE; rctx.strokeStyle = full ? (links[target].dataset.fill || INK) : LINE; rctx.stroke();
      rctx.restore();
    };
    for (let i = n - 1; i >= 0; i--) half(i, true);   // metades de cima: a esquerda por cima
    for (let i = 0; i < n; i++) half(i, false);       // metades de baixo: a direita por cima
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(rings, 0, 0);

    // 3) texto: segue a onda e acende quando a água o cobre
    for (let i = 0; i < n; i++) {
      links[i].style.transform = wave[i].o ? `translate(${dx(i)}px, ${dy(i)}px)` : '';
      links[i].classList.toggle('is-lit', coverage(i) > 0.5);
    }
  }

  function spring(x, v, to, k, c, dt) {
    const acc = -k * (x - to) - c * v;
    v += acc * dt; x += v * dt;
    return [x, v];
  }

  function step(t) {
    const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
    last = t;
    const g = geo[target];
    const goingForward = (g.s + g.e) / 2 >= (fill.a + fill.b) / 2;
    // a ponta da frente é rígida; a de trás é mole e chega depois
    const lead = { k: 230, c: 27 }, trail = { k: 70, c: 15 };
    const A = goingForward ? trail : lead, B = goingForward ? lead : trail;
    [fill.a, fill.va] = spring(fill.a, fill.va, g.s, A.k, A.c, dt);
    [fill.b, fill.vb] = spring(fill.b, fill.vb, g.e, B.k, B.c, dt);

    const now = performance.now();
    for (let p = pending.length - 1; p >= 0; p--) {
      if (now >= pending[p].at) { wave[pending[p].i].v += pending[p].v; pending.splice(p, 1); }
    }
    let energy = Math.abs(fill.va) + Math.abs(fill.vb) + Math.abs(fill.a - g.s) + Math.abs(fill.b - g.e);
    for (const w of wave) {
      [w.o, w.v] = spring(w.o, w.v, 0, 140, 9, dt);
      energy += Math.abs(w.o) + Math.abs(w.v) * 0.1;
    }
    draw();
    if (energy > 0.15 || pending.length) requestAnimationFrame(step);
    else { snap(target); for (const w of wave) { w.o = 0; w.v = 0; } draw(); running = false; }
  }

  function kick() {
    if (running) return;
    running = true; last = performance.now();
    requestAnimationFrame(step);
  }

  function go(i) {
    if (i === target) return;
    target = i;
    links.forEach((l, k) => l.setAttribute('aria-current', k === i ? 'true' : 'false'));
    if (reduce.matches) { snap(i); draw(); return; }
    // o peso cai no elo novo e a onda espalha-se pelos vizinhos
    const now = performance.now();
    links.forEach((_, k) => {
      const d = Math.abs(k - i);
      const strength = d === 0 ? 260 : d === 1 ? 130 : 60;
      pending.push({ i: k, v: strength, at: now + d * 85 });
    });
    kick();
  }

  links.forEach((el, i) => {
    el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(leaveTimer); go(i); } });
    el.addEventListener('focus', () => { clearTimeout(leaveTimer); go(i); });
    el.addEventListener('click', () => { clearTimeout(leaveTimer); go(i); });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); links[Math.min(links.length - 1, i + 1)].focus(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); links[Math.max(0, i - 1)].focus(); }
    });
  });
  // ao sair, a água volta devagar ao elo de agora
  root.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => go(HOME), 700);
  });
  list.addEventListener('focusout', (e) => {
    if (!list.contains(e.relatedTarget)) { clearTimeout(leaveTimer); leaveTimer = setTimeout(() => go(HOME), 700); }
  });

  function relayout() { measure(); snap(target); draw(); }
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(relayout, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  window.addEventListener('load', relayout);
  relayout();
})();
