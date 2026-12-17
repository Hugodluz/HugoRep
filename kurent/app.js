/* =========================================================
   KURENT — app logic (loja, pré-encomenda, lista de espera)
   ========================================================= */
(function () {
  'use strict';

  const CFG = window.KURENT_CONFIG;
  const PRODUCTS = window.KURENT_PRODUCTS;
  const ATHLETES = window.KURENT_ATHLETES;
  const BRANDS = window.KURENT_BRANDS || {};
  const brandImg = (key, tone, cls) => { const b = BRANDS[key]; return b ? `<img class="${cls}" src="${b[tone]}" alt="${b.name}">` : ''; };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  const fmt = CFG.currency === 'CVE' ? null : new Intl.NumberFormat(CFG.locale, { style: 'currency', currency: CFG.currency });
  const PO = CFG.preorder || { open: false, depositPct: 50, depositHours: 48, maxPerItem: 3, delivery: [], paymentMethods: [] };
  const canPreorder = (p) => PO.open !== false && p.preorder !== false;
  const money = (n) => fmt ? fmt.format(n) : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' CVE';
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const PILLAR_LABEL = { movement: 'Streetlifting', sportlife: 'Sport Life', team: 'KRT team', krtp: 'Keep Rising Through Pain' };

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
    },
    set(key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage unavailable */ }
    }
  };

  /* ---------------- Product image ----------------
     Real photo from p.images[colourName]; otherwise a neutral "photo coming soon" tile. */
  function imagesFor(p, colorIdx = 0) {
    const color = p.colors[colorIdx] || p.colors[0];
    const set = p.images && (p.images[color.name] || Object.values(p.images)[0]);
    return set ? [].concat(set) : [];
  }
  function productArt(p, colorIdx = 0, thumb = false, view = 0) {
    const color = p.colors[colorIdx] || p.colors[0];
    const vid = p.videos && p.videos[color.name];
    if (vid) {
      if (thumb) return `<img class="photo photo--dark" src="${vid.poster}" alt="${p.name} in ${color.name}" loading="lazy">`;
      return `<video class="media-video product-video" src="${vid.src}" poster="${vid.poster}" muted loop playsinline preload="metadata" aria-label="${p.name} in ${color.name}"></video>`;
    }
    const imgs = imagesFor(p, colorIdx);
    if (imgs.length) {
      const label = p.imageLabels ? ' (' + (p.imageLabels[view] || '') + ')' : '';
      return `<img class="photo" src="${imgs[Math.min(view, imgs.length - 1)]}" alt="${p.name}${label}" loading="lazy">`;
    }
    return `<div class="no-photo" role="img" aria-label="${p.name}: fotografia em breve"><span>Fotografia em breve</span></div>`;
  }


  function swatchStyle(sw) {
    if (sw === 'camo-blue') return 'background: radial-gradient(circle at 30% 30%, #3f5677 30%, transparent 31%), radial-gradient(circle at 70% 65%, #1b2638 28%, transparent 29%), #2a3a52';
    if (sw === 'camo-olive') return 'background: radial-gradient(circle at 30% 30%, #626a43 30%, transparent 31%), radial-gradient(circle at 70% 65%, #33371f 28%, transparent 29%), #4a4f33';
    return `background:${sw}`;
  }

  /* ---------------- Product grid ---------------- */
  function renderProducts() {
    $$('.products').forEach((grid) => {
      const pillar = grid.dataset.pillar;
      const cat = grid.dataset.category;
      const items = [];
      PRODUCTS.filter((p) => p.pillar === pillar && (!cat || p.category === cat)).forEach((p) => {
        if (p.splitColors) p.colors.forEach((c, i) => items.push({ p, ci: i, split: true }));
        else items.push({ p, ci: 0, split: false });
      });
      grid.innerHTML = items.map(({ p, ci, split }) => {
        const imgs = imagesFor(p, ci);
        return `
        <article class="card product-card reveal${canPreorder(p) ? '' : ' product-card--soon'}" data-id="${p.id}" data-color="${ci}">
          <button class="product-card__hit" data-open="${p.id}" aria-label="View ${p.name}">
            <span class="product-card__media${imgs.length > 1 ? ' has-alt' : ''}" data-art>
              ${productArt(p, ci)}
              ${imgs.length > 1 ? `<img class="photo photo--alt" src="${imgs[1]}" alt="" aria-hidden="true" loading="lazy">` : ''}
              ${canPreorder(p) ? '<span class="badge--preorder">Pré-encomenda</span>' : '<span class="badge--soon">Pré-encomenda em breve</span>'}
              ${imgs.length > 1 ? `<span class="product-card__views" aria-hidden="true">${(p.imageLabels || []).join(' / ') || imgs.length + ' vistas'}</span>` : ''}
            </span>
            <span class="product-card__text">
              ${p.brand ? brandImg(p.brand, grid.dataset.tone === 'white' ? 'white' : 'black', 'product-card__brand') : ''}
              <span class="product-card__name">${p.name}</span>
              <span class="product-card__price">${p.price != null ? money(p.price) : (canPreorder(p) ? '' : 'Pré-encomenda em breve')}</span>
            </span>
          </button>
        </article>`;
      }).join('');
    });

    // swatch -> swap card art
    $$('.card').forEach((card) => {
      const p = byId(card.dataset.id);
      $$('[data-swatch]', card).forEach((sw) => sw.addEventListener('click', () => {
        $$('[data-swatch]', card).forEach((s) => s.classList.remove('is-active'));
        sw.classList.add('is-active');
        card.dataset.color = sw.dataset.swatch;
        $('[data-art]', card).innerHTML = productArt(p, +sw.dataset.swatch);
        wireVideos(card);
      }));
      $('[data-open]', card).addEventListener('click', () => openProduct(p.id, +(card.dataset.color || 0)));
    });
  }

  /* ---------------- Modal / overlay helpers ---------------- */
  const overlay = $('#overlay');
  let openLayer = null;
  let lastFocus = null;

  function showLayer(el) {
    if (openLayer && openLayer !== el) hideLayer(openLayer, true);
    lastFocus = document.activeElement;
    openLayer = el;
    overlay.hidden = false;
    if (el.classList.contains('drawer')) { el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false'); }
    else el.hidden = false;
    requestAnimationFrame(() => { overlay.classList.add('is-visible'); el.classList.add('is-visible'); });
    document.body.classList.add('no-scroll');
    const focusable = el.querySelector('button, [href], input, select');
    if (focusable) setTimeout(() => focusable.focus(), 50);
  }
  function hideLayer(el, swapping) {
    if (!el) return;
    el.classList.remove('is-visible');
    if (el.classList.contains('drawer')) { el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true'); }
    else setTimeout(() => { if (!el.classList.contains('is-visible')) el.hidden = true; }, 250);
    if (!swapping) {
      overlay.classList.remove('is-visible');
      setTimeout(() => { if (!openLayer) overlay.hidden = true; }, 250);
      document.body.classList.remove('no-scroll');
      openLayer = null;
      if (lastFocus) lastFocus.focus();
    }
  }
  overlay.addEventListener('click', () => hideLayer(openLayer));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openLayer) hideLayer(openLayer); });
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => hideLayer(b.closest('.modal, .drawer'))));

  /* ---------------- Product detail ---------------- */
  const pm = { product: null, color: 0, size: null, view: 0 };

  function openProduct(id, colorIdx = 0) {
    const p = byId(id);
    pm.product = p; pm.color = colorIdx; pm.size = null; pm.view = 0;
    const modal = $('#productModal');
    modal.dataset.pillar = p.pillar;
    $('#pmPillar').innerHTML = p.brand ? brandImg(p.brand, 'black', 'pm__brand') : (PILLAR_LABEL[p.pillar] + (p.category === 'art' ? ' · Galeria' : ''));
    $('#pmTitle').textContent = p.name;
    $('#pmPrice').innerHTML = (p.price != null ? money(p.price) : '') + (p.limited ? ` <span class="badge badge--limited">${p.edition === 1 ? 'Peça única' : 'Edição limitada'}</span>` : '');
    $('#pmDesc').textContent = p.description;
    const meaning = $('#pmMeaning');
    if (p.meaning) { meaning.hidden = false; meaning.innerHTML = `<span>Significado</span><p>${p.meaning}</p>`; } else meaning.hidden = true;
    $('#pmDetails').innerHTML = p.details.map((d) => `<li>${d}</li>`).join('');
    const TECH = window.KURENT_TECH || {};
    const techBox = $('#pmTech');
    if (techBox) {
      const t = (p.tech || []).filter((k) => TECH[k]);
      techBox.hidden = !t.length;
      techBox.innerHTML = t.length ? `<p class="pm__label">${p.techNote || 'Especificação técnica'}</p><ul class="tech">${t.map((k) => `<li class="tech__item">${TECH[k].icon}<span><b>${TECH[k].name}</b>${TECH[k].text}</span></li>`).join('')}</ul>` : '';
    }
    $('#pmStock').textContent = p.limited
      ? (p.edition === 1 ? 'Peça única. Quando sair, não volta.' : `Edição limitada de ${p.edition} peças. Não volta a ser feita.`)
      : (canPreorder(p) ? `Pré-encomenda: reservas agora, pagas ${PO.depositPct}% de sinal depois de confirmarmos contigo. Entrega na Praia.` : 'Disponível brevemente para pré-encomenda.');
    renderPmOptions();
    showLayer(modal);
  }

  function renderPmOptions() {
    const p = pm.product;
    const views = imagesFor(p, pm.color);
    $('#pmMedia').innerHTML = productArt(p, pm.color, false, pm.view) + (views.length > 1
      ? `<div class="pm__views" role="group" aria-label="Vistas">${views.map((src, k) => `<button class="pm__view${k === pm.view ? ' is-active' : ''}" data-view="${k}" aria-pressed="${k === pm.view}"><img src="${src}" alt=""><span>${(p.imageLabels && p.imageLabels[k]) || 'Vista ' + (k + 1)}</span></button>`).join('')}</div>`
      : '');
    $$('#pmMedia [data-view]').forEach((b) => b.addEventListener('click', () => { pm.view = +b.dataset.view; renderPmOptions(); }));
    wireVideos($('#pmMedia'));
    $('#pmColors').innerHTML = `<p class="pm__label">Cor: <strong>${p.colors[pm.color].name}</strong></p>
      <div class="swatches swatches--lg">${p.colors.map((c, i) => `<button class="swatch${i === pm.color ? ' is-active' : ''}" style="${swatchStyle(c.swatch)}" data-c="${i}" aria-label="${c.name}" aria-pressed="${i === pm.color}"></button>`).join('')}</div>`;
    $('#pmSizes').innerHTML = p.sizes.length
      ? `<p class="pm__label">Tamanho${pm.size ? `: <strong>${pm.size}</strong>` : ''}</p>
         <div class="sizes">${p.sizes.map((s) => `<button class="size${s === pm.size ? ' is-active' : ''}" data-s="${s}" aria-pressed="${s === pm.size}">${s}</button>`).join('')}</div>`
      : '';
    $$('#pmColors [data-c]').forEach((b) => b.addEventListener('click', () => { pm.color = +b.dataset.c; pm.view = 0; renderPmOptions(); }));
    $$('#pmSizes [data-s]').forEach((b) => b.addEventListener('click', () => { pm.size = b.dataset.s; renderPmOptions(); }));
    const add = $('#pmAdd');
    add.disabled = !canPreorder(p);
    add.textContent = !canPreorder(p) ? 'Pré-encomenda em breve' : (p.sizes.length && !pm.size ? 'Escolhe um tamanho' : 'Adicionar à pré-encomenda');
  }

  $('#pmAdd').addEventListener('click', () => {
    const p = pm.product;
    if (!canPreorder(p)) return;
    if (p.sizes.length && !pm.size) {
      $('#pmSizes').classList.remove('shake'); void $('#pmSizes').offsetWidth; $('#pmSizes').classList.add('shake');
      return;
    }
    const ok = addToCart(p.id, p.colors[pm.color].name, pm.size);
    if (ok) {
      hideLayer($('#productModal'), true);
      openCart();
    }
  });

  /* ---------------- Cart ---------------- */
  let cart = store.get('kurent_cart', []);
  const lineKey = (id, color, size) => [id, color, size || ''].join('|');
  const maxQty = () => PO.maxPerItem || 3;

  function addToCart(id, color, size) {
    const p = byId(id);
    const key = lineKey(id, color, size);
    const line = cart.find((l) => l.key === key);
    if (line) {
      if (line.qty >= maxQty(p)) { toast(p.edition === 1 ? 'Peça única: já está no teu carrinho.' : 'Chegaste à quantidade máxima desta peça.'); return line.qty > 0; }
      line.qty++;
    } else cart.push({ key, id, color, size, qty: 1 });
    saveCart();
    toast(`Adicionado à pré-encomenda: ${p.name}`);
    return true;
  }
  function saveCart() { store.set('kurent_cart', cart); renderCart(); }

  function totals() {
    const subtotal = cart.reduce((s, l) => s + byId(l.id).price * l.qty, 0);
    const deposit = Math.round((subtotal * (PO.depositPct || 0) / 100) / 100) * 100;
    return { subtotal, deposit, total: subtotal, count: cart.reduce((s, l) => s + l.qty, 0) };
  }


  function renderCart() {
    cart = cart.filter((l) => { const p = byId(l.id); return p && canPreorder(p) && p.price != null; }); // drop removed / not-available products
    const t = totals();
    const count = $('#cartCount');
    count.textContent = t.count;
    count.classList.toggle('has-items', t.count > 0);
    count.classList.remove('bump'); void count.offsetWidth; if (t.count) count.classList.add('bump');

    const items = $('#cartItems');
    if (!cart.length) {
      items.innerHTML = `<div class="cart-empty"><p>Ainda não escolheste nenhuma peça.</p><a href="#movement" class="btn btn--ghost btn--sm" data-close-cart>Ver as peças</a></div>`;
      $('#cartFoot').hidden = true;
    } else {
      items.innerHTML = cart.map((l) => {
        const p = byId(l.id);
        const ci = Math.max(0, p.colors.findIndex((c) => c.name === l.color));
        return `<div class="line" data-key="${l.key}">
          <div class="line__art" data-pillar="${p.pillar}">${productArt(p, ci, true)}</div>
          <div class="line__info">
            <p class="line__name">${p.name}</p>
            <p class="line__meta">${l.color}${l.size ? ' · ' + l.size : ''}</p>
            <div class="qty">
              <button data-q="-1" aria-label="Menos uma">−</button>
              <span>${l.qty}</span>
              <button data-q="1" aria-label="Mais uma" ${l.qty >= maxQty(p) ? 'disabled' : ''}>+</button>
            </div>
          </div>
          <div class="line__end">
            <p class="line__price">${money(p.price * l.qty)}</p>
            <button class="line__remove" data-remove>Remover</button>
          </div>
        </div>`;
      }).join('');
      $('#cartFoot').hidden = false;
    }
    $('#cartSubtotal').textContent = money(t.subtotal);
    $('#cartTotal').textContent = money(t.deposit);

    $$('.line').forEach((row) => {
      const line = cart.find((l) => l.key === row.dataset.key);
      $$('[data-q]', row).forEach((b) => b.addEventListener('click', () => {
        line.qty += +b.dataset.q;
        if (line.qty <= 0) cart = cart.filter((l) => l !== line);
        saveCart();
      }));
      $('[data-remove]', row).addEventListener('click', () => { cart = cart.filter((l) => l !== line); saveCart(); });
    });
    const closeLink = $('[data-close-cart]', items);
    if (closeLink) closeLink.addEventListener('click', () => hideLayer($('#cartDrawer')));
  }

  function openCart() { showLayer($('#cartDrawer')); }
  $('#cartOpen').addEventListener('click', openCart);

  /* ---------------- Pré-encomenda ----------------
     Guardar: 1) PO.endpoint (Google Apps Script, site público) ou
              2) base de dados do artifact (link de pré-visualização do Claude).
     A confirmação só aparece depois de o pedido ficar guardado. */
  const fieldError = (input, msg) => {
    const field = input.closest('.field');
    if (field) {
      field.classList.toggle('has-error', !!msg);
      const err = $('.field__error', field);
      if (err) err.textContent = msg || '';
    }
    return !msg;
  };
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const normPhone = (v) => {
    let d = String(v || '').replace(/[^\d+]/g, '');
    if (d.startsWith('+')) d = d.slice(1);
    if (d.startsWith('00')) d = d.slice(2);
    if (d.length === 7) d = '238' + d;              // número local de Cabo Verde
    return d;
  };
  const phoneOk = (d) => /^238\d{7}$/.test(d) || /^\d{9,15}$/.test(d);
  const newOrderId = () => {
    const t = Date.now().toString(36).toUpperCase().slice(-5);
    const r = Math.random().toString(36).slice(2, 5).toUpperCase();
    return 'PE-' + t + r;
  };
  const waLink = (text) => PO.whatsapp ? `https://wa.me/${PO.whatsapp}?text=${encodeURIComponent(text)}` : '';

  function renderTerms() {
    const deliveryBox = $('#coDelivery');
    deliveryBox.innerHTML = (PO.delivery || []).map((d, k) => `<label><input type="radio" name="delivery" value="${esc(d.id)}" ${k === 0 ? 'checked' : ''}> <span>${esc(d.label)}${d.price ? ' · ' + money(d.price) : ''}</span></label>`).join('');
    $('#coTerms').innerHTML = `<p>Condições da pré-encomenda</p><ul>
      <li>Venda e entrega só na ${esc(PO.city || 'Praia')}.</li>
      <li>O pedido só fica confirmado depois de pagares o sinal de ${PO.depositPct}% (${esc((PO.paymentMethods || []).join(', '))}).</li>
      <li>Tens ${PO.depositHours} horas para pagar o sinal depois do nosso contacto. Sem sinal, a reserva é cancelada.</li>
      <li>O sinal não é devolvido se desistires depois de confirmada a produção.</li>
      <li>Máximo de ${maxQty()} unidades por peça e tamanho.${PO.deadline ? ' Pré-encomenda aberta até ' + esc(PO.deadline) + '.' : ''}</li>
      <li>Os preços podem ainda ser ajustados antes da confirmação; avisamos sempre antes de pagares.</li>
    </ul>`;
  }

  function renderSummary() {
    const t = totals();
    $('#coSummary').innerHTML = `<h4>Resumo</h4>
      <ul>${cart.map((l) => { const p = byId(l.id); return `<li><span>${l.qty} × ${esc(p.name)}<small>${esc(l.color)}${l.size ? ' · ' + esc(l.size) : ''}</small></span><span>${money(p.price * l.qty)}</span></li>`; }).join('')}</ul>
      <div class="totals">
        <div><span>Total</span><span>${money(t.total)}</span></div>
        <div class="totals__grand"><span>Sinal (${PO.depositPct}%) a pagar depois</span><span>${money(t.deposit)}</span></div>
      </div>`;
  }

  $$('#coDetails input, #coDetails textarea').forEach((el) => el.addEventListener('input', () => fieldError(el, '')));
  $('#co-accept').addEventListener('change', () => { $('#co-accept-error').textContent = ''; });

  function showStep(done) {
    $('.co__lede').hidden = !!done;
    $('#coDetails').hidden = !!done;
    $('#coDone').hidden = !done;
    $('#coSummary').hidden = !!done;
  }

  $$('[data-deposit-pct]').forEach((el) => { el.textContent = PO.depositPct; });
  $$('[data-deposit-hours]').forEach((el) => { el.textContent = PO.depositHours; });

  $('#checkoutBtn').addEventListener('click', () => {
    if (!cart.length) return;
    if (PO.open === false) { toast('A pré-encomenda está fechada de momento.'); return; }
    renderTerms();
    renderSummary();
    $('#coError').hidden = true;
    showStep(false);
    showLayer($('#checkoutModal'));
  });

  /* storage */
  let dbP = null, userP = null;
  const getCap = (name) => (window.claude && typeof window.claude.use === 'function') ? window.claude.use(name).catch(() => null) : Promise.resolve(null);
  const getDb = () => (dbP = dbP || getCap('db'));
  const getUser = () => (userP = userP || getCap('user'));

  async function saveToEndpoint(order) {
    const res = await fetch(PO.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(order) });
    if (!res.ok) throw new Error('http_' + res.status);
    let body = null;
    try { body = await res.json(); } catch (e) { /* not JSON */ }
    if (!body || body.ok !== true) throw new Error((body && body.error) || 'not_confirmed');
  }

  async function saveToDb(order) {
    const db = await getDb();
    const user = await getUser();
    if (!db || !user) throw new Error('no_storage');
    const uid = await user.id();
    if (!uid) throw new Error('no_user');
    const ref = db.doc('preorders/' + uid);
    let snap = null;
    try { snap = await ref.get(); } catch (e) { snap = null; }
    const prev = snap && snap.exists ? (snap.data() || {}) : {};
    const orders = Array.isArray(prev.orders) ? prev.orders.slice() : [];
    if (orders.some((o) => o.id === order.id)) return;      // already saved (retry)
    orders.push(order);
    await ref.set({ orders, updatedAt: new Date().toISOString() });
    // read back: confirm the order is really stored
    const check = await ref.get();
    const saved = check && check.exists && (check.data().orders || []).some((o) => o.id === order.id);
    if (!saved) throw new Error('not_confirmed');
  }

  async function saveOrder(order) {
    if (PO.endpoint) return saveToEndpoint(order);
    return saveToDb(order);
  }

  let pending = store.get('kurent_preorder_pending', null);   // order kept until it is stored

  function readForm(f) {
    const fd = new FormData(f);
    return {
      name: String(fd.get('name') || '').trim(),
      phone: normPhone(fd.get('phone')),
      email: String(fd.get('email') || '').trim().toLowerCase(),
      zone: String(fd.get('zone') || '').trim(),
      delivery: String(fd.get('delivery') || ''),
      notes: String(fd.get('notes') || '').trim()
    };
  }

  $('#coDetails').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const c = readForm(f);
    let ok = true;
    ok = fieldError($('#co-name'), c.name.length < 3 ? 'Escreve o teu nome' : '') && ok;
    ok = fieldError($('#co-phone'), !phoneOk(c.phone) ? 'Escreve um número válido (ex.: 9XX XX XX)' : '') && ok;
    ok = fieldError($('#co-email'), c.email && !emailOk(c.email) ? 'Escreve um email válido' : '') && ok;
    ok = fieldError($('#co-zone'), c.zone.length < 2 ? 'Diz-nos a tua zona na Praia' : '') && ok;
    const accepted = $('#co-accept').checked;
    $('#co-accept-error').textContent = accepted ? '' : 'Tens de aceitar as condições para enviar.';
    if (!ok || !accepted) { const first = $('.has-error input', f) || $('#co-accept'); if (first) first.focus(); return; }
    if (!cart.length) return;

    const t = totals();
    const sameCart = pending && JSON.stringify(pending.items.map((x) => [x.productId, x.size, x.qty, x.unitPrice])) === JSON.stringify(cart.map((l) => [l.id, l.size, l.qty, byId(l.id).price]));
    const order = (sameCart && pending.customer.phone === c.phone) ? pending : {
      id: newOrderId(),
      createdAt: new Date().toISOString(),
      status: 'pendente',
      customer: c,
      items: cart.map((l) => { const p = byId(l.id); return { productId: p.id, name: p.name, color: l.color, size: l.size || '', qty: l.qty, unitPrice: p.price }; }),
      total: t.total,
      deposit: t.deposit,
      depositPct: PO.depositPct,
      currency: CFG.currency,
      city: PO.city || '',
      source: location.hostname || 'site'
    };
    pending = order; store.set('kurent_preorder_pending', order);

    const btn = $('#coSubmit');
    btn.disabled = true; btn.textContent = 'A registar…';
    $('#coError').hidden = true;
    try {
      await saveOrder(order);
      pending = null; store.set('kurent_preorder_pending', null);
      const mine = store.get('kurent_preorders', []); mine.push({ id: order.id, createdAt: order.createdAt }); store.set('kurent_preorders', mine);
      $('[data-co-name]').textContent = c.name.split(' ')[0];
      $('[data-co-order]').textContent = order.id;
      $('[data-co-phone]').textContent = '+' + c.phone;
      $('[data-co-deposit]').textContent = money(order.deposit);
      $('[data-co-hours]').textContent = PO.depositHours;
      const wa = waLink(`Olá Kurent! Fiz a pré-encomenda ${order.id} em nome de ${c.name}.`);
      const waBtn = $('#coWhats'); waBtn.hidden = !wa; if (wa) waBtn.href = wa;
      cart = []; saveCart();
      f.reset();
      showStep(true);
    } catch (err) {
      const code = String((err && (err.code || err.message)) || '');
      const wa = waLink(`Olá Kurent! Quero fazer uma pré-encomenda (${order.id}): ` + order.items.map((x) => `${x.qty}× ${x.name} ${x.size}`).join(', '));
      const why = code === 'no_storage' || code === 'no_user'
        ? 'Neste momento não conseguimos registar pedidos a partir daqui.'
        : (code === 'not_granted' || code === 'permission_denied' ? 'Não tens permissão para registar pedidos nesta página.' : 'Não foi possível registar o pedido.');
      $('#coError').innerHTML = `${esc(why)} O teu pedido não se perdeu: carrega outra vez em "Enviar pré-encomenda".${wa ? ` Ou <a href="${esc(wa)}" target="_blank" rel="noopener">envia-nos pelo WhatsApp</a>.` : ''}`;
      $('#coError').hidden = false;
    } finally {
      btn.disabled = false; btn.textContent = 'Enviar pré-encomenda';
    }
  });

  /* ---------------- Waitlist ---------------- */
  const wl = $('#waitlistForm');
  wl.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#wl-name'), email = $('#wl-email');
    let ok = fieldError(name, name.value.trim() ? '' : 'Diz-nos o teu primeiro nome');
    ok = fieldError(email, !email.value.trim() ? 'O email é obrigatório' : !emailOk(email.value.trim()) ? 'Escreve um email válido' : '') && ok;
    if (!ok) { $('.has-error input', wl).focus(); return; }

    const ig = $('#wl-ig').value.trim().replace(/^@?/, '@');
    const entry = {
      firstName: name.value.trim(),
      email: email.value.trim().toLowerCase(),
      interest: (new FormData(wl)).get('interest') || 'Movement',
      instagram: ig === '@' ? '' : ig,
      createdAt: new Date().toISOString(),
      source: 'kurent-site'
    };

    const btn = $('button[type=submit]', wl);
    btn.disabled = true; btn.textContent = 'A entrar…';

    const list = store.get('kurent_waitlist', []);
    if (!list.some((x) => x.email === entry.email)) list.push(entry);
    store.set('kurent_waitlist', list);

    try {
      if (CFG.waitlistEndpoint) {
        const res = await fetch(CFG.waitlistEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(entry)
        });
        if (!res.ok) throw new Error(res.status);
      } else {
        // link do Claude: guarda na base de dados do artifact (uma inscrição por pessoa)
        const db = await getDb(), user = await getUser();
        const uid = user && await user.id();
        if (db && uid) {
          await db.doc('waitlist/' + uid).set(entry);
          const chk = await db.doc('waitlist/' + uid).get();
          if (!chk.exists) throw new Error('not_confirmed');
        }
      }
    } catch (err) {
      btn.disabled = false; btn.textContent = 'Entrar na lista de espera';
      toast('Não foi possível registar a inscrição. Tenta outra vez.');
      return;
    }

    $('[data-name]', $('#waitlistSuccess')).textContent = entry.firstName;
    wl.hidden = true;
    $('#waitlistSuccess').hidden = false;
    $('#waitlistSuccess').classList.add('is-visible');
  });

  // Dev helper: in the browser console run kurentExportWaitlist() to download a CSV
  window.kurentExportWaitlist = function () {
    const list = store.get('kurent_waitlist', []);
    const cols = ['firstName', 'email', 'interest', 'instagram', 'createdAt'];
    const csv = [cols.join(',')].concat(list.map((r) => cols.map((c) => `"${String(r[c] || '').replace(/"/g, '""')}"`).join(','))).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = 'kurent-waitlist.csv';
    a.click();
    return list.length + ' entries';
  };

  /* ---------------- Countdown ---------------- */
  function startCountdown() {
    const el = $('[data-countdown]');
    if (!el) return;
    const target = new Date(CFG.nextDropDate).getTime();
    const pad = (n) => String(n).padStart(2, '0');
    const tick = () => {
      let diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 864e5); diff -= d * 864e5;
      const h = Math.floor(diff / 36e5); diff -= h * 36e5;
      const m = Math.floor(diff / 6e4); diff -= m * 6e4;
      const s = Math.floor(diff / 1e3);
      $('[data-unit=d]', el).textContent = pad(d);
      $('[data-unit=h]', el).textContent = pad(h);
      $('[data-unit=m]', el).textContent = pad(m);
      $('[data-unit=s]', el).textContent = pad(s);
      if (target - Date.now() <= 0) { $('.drop__label', $('#krtpDrop')).innerHTML = '<span class="badge badge--limited">Live</span> The drop is open'; clearInterval(timer); }
    };
    tick();
    const timer = setInterval(tick, 1000);
  }

  /* ---------------- Muted videos: play only while visible ---------------- */
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const videoIO = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      const v = en.target;
      if (en.isIntersecting && !reduceMotion) { v.muted = true; const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); }
      else v.pause();
    });
  }, { threshold: 0.25 }) : null;
  function wireVideos(scope = document) {
    $$('video.media-video', scope).forEach((v) => {
      v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '');
      if (v.dataset.wired) return;
      v.dataset.wired = '1';
      if (videoIO) videoIO.observe(v);
    });
  }

  /* ---------------- Sport Life: movement selector ---------------- */
  function wireSportLife() { $$('[data-sl]').forEach(wireStage); }
  function wireStage(root) {
    const tabs = $$('.sl-act', root), panels = $$('.sl-panel', root), hot = $('.sl-hotspot', root), view = $('.sl-view', root);
    const tee = byId('sl-sport-life-tee');
    const priceEl = $('[data-sl-price]', root);
    if (priceEl) priceEl.textContent = tee && tee.price != null ? money(tee.price) : '';
    const DUR = 5200;
    let cur = -1, timer = null, auto = !matchMedia('(prefers-reduced-motion: reduce)').matches, inView = false;

    function placeHot() {
      if (!hot) return;
      const pnl = panels[cur];
      const img = pnl && $('img', pnl);
      if (!img || !pnl.dataset.hx || !img.naturalWidth) { hot.hidden = true; return; }
      const vw = view.clientWidth, vh = view.clientHeight;
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const sc = Math.max(vw / iw, vh / ih);                // object-fit: cover
      const dw = iw * sc, dh = ih * sc;
      const ox = (vw - dw) / 2, oy = (vh - dh) / 2;          // object-position: center
      const x = ox + dw * (+pnl.dataset.hx / 100), y = oy + dh * (+pnl.dataset.hy / 100);
      hot.style.left = Math.min(vw - 30, Math.max(30, x)) + 'px';
      hot.style.top = Math.min(vh - 30, Math.max(30, y)) + 'px';
      hot.classList.toggle('sl-hotspot--left', x > vw * 0.6);
      hot.hidden = !tee;
    }
    function show(i, fromUser) {
      if (i === cur) return;
      cur = i;
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.classList.toggle('is-on', k === i); });
      panels.forEach((pn, k) => {
        pn.classList.toggle('is-on', k === i);
        const v = $('video', pn);
        if (!v) return;
        if (k === i && inView) { v.muted = true; v.preload = 'auto'; const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } else v.pause();
      });
      root.style.setProperty('--sl-c', getComputedStyle(tabs[i]).getPropertyValue('--c'));
      const img = $('img', panels[i]);
      if (img && !img.complete) img.addEventListener('load', placeHot, { once: true });
      placeHot();
      if (fromUser) auto = false;
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      root.classList.toggle('is-auto', auto && inView);
      if (auto && inView) timer = setTimeout(() => show((cur + 1) % panels.length), DUR);
    }
    tabs.forEach((t, k) => {
      t.addEventListener('click', () => show(k, true));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); const n = (k + 1) % tabs.length; tabs[n].focus(); show(n, true); }
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); const n = (k - 1 + tabs.length) % tabs.length; tabs[n].focus(); show(n, true); }
      });
    });
    if (hot) hot.addEventListener('click', () => { if (tee) openProduct(tee.id); });
    view.addEventListener('mouseenter', () => { clearTimeout(timer); root.classList.remove('is-auto'); });
    view.addEventListener('mouseleave', schedule);
    window.addEventListener('resize', placeHot);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((en) => {
        inView = en[0].isIntersecting;
        const v = panels[cur] && $('video', panels[cur]);
        if (v) { if (inView) { v.muted = true; const pr = v.play(); if (pr && pr.catch) pr.catch(() => {}); } else v.pause(); }
        schedule();
      }, { threshold: 0.35 }).observe(root);
    }
    show(0);
  }

  /* ---------------- Carousel (stories) ---------------- */
  function wireCarousels() {
    $$('[data-carousel]').forEach((c) => {
      const track = $('[data-track]', c), prev = $('[data-prev]', c), next = $('[data-next]', c), bar = $('[data-progress]', c);
      const step = () => { const first = track.firstElementChild; return first ? first.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 16) : 300; };
      const update = () => {
        const max = track.scrollWidth - track.clientWidth;
        const ratio = track.scrollWidth ? track.clientWidth / track.scrollWidth : 1;
        bar.style.width = Math.max(ratio * 100, 8) + '%';
        bar.style.transform = `translateX(${max > 0 ? (track.scrollLeft / max) * ((1 / Math.max(ratio, .08)) - 1) * 100 : 0}%)`;
        prev.disabled = track.scrollLeft <= 2;
        next.disabled = track.scrollLeft >= max - 2;
      };
      prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
      next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
      track.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
      update();
    });
  }

  /* ---------------- Media ---------------- */
  function renderVideo() {
    const slot = $('#videoSlot');
    if (CFG.youtubeId) {
      slot.hidden = false;
      slot.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(CFG.youtubeId)}?rel=0" title="Vídeo em destaque Kurent" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    } else {
      slot.hidden = true;
      return;
    }
  }
  function wireSocials() {
    $$('[data-social]').forEach((a) => {
      const url = CFG.socials[a.dataset.social];
      if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
      else { const li = a.closest('li'); (li || a).hidden = true; }
    });
  }

  /* ---------------- Athletes ---------------- */
  function renderAthletes() {
    if (!$('#athletesGrid')) return;
    $('#athletesGrid').innerHTML = ATHLETES.map((a, i) => `
      <article class="tile tile--athlete reveal">
        <div class="tile__media">
          ${a.photo ? `<img src="${a.photo}" alt="${a.name} da Kurent" loading="lazy">` : `<span class="tile__mono" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>`}
        </div>
        <span class="tile__text">
          <span class="tile__title">${a.name}</span>
          <span class="tile__sub">${a.discipline}${a.base ? " · " + a.base : ""}</span>
        </span>
      </article>`).join('');
  }

  /* ---------------- Header / nav ---------------- */
  function wireHeader() {
    const header = $('.header');
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    const btn = $('#menuBtn'), nav = $('#nav'), side = $('#sideMenu');
    btn.addEventListener('click', () => { showLayer(side); btn.setAttribute('aria-expanded', 'true'); });
    $$('[data-menu-link]', side).forEach((l) => l.addEventListener('click', () => hideLayer(side)));
    new MutationObserver(() => { if (!side.classList.contains('is-open')) btn.setAttribute('aria-expanded', 'false'); })
      .observe(side, { attributes: true, attributeFilter: ['class'] });

    // active section highlight + dark-section header theme
    const links = $$('a', nav);
    const sections = ['movement', 'sportlife', 'media', 'eventos', 'linhas', 'join'].map((id) => document.getElementById(id));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id));
          document.body.dataset.section = en.target.id;
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => s && io.observe(s));
  }

  /* ---------------- Reveal on scroll ---------------- */
  function wireReveal() {
    const els = $$('.reveal');
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((el) => el.classList.add('is-in')); return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach((el) => io.observe(el));
  }

  /* ---------------- Toast ---------------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg; t.classList.add('is-visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('is-visible'), 2400);
  }

  /* ---------------- Init ---------------- */
  renderProducts();
  renderAthletes();
  renderVideo();
  wireSocials();
  renderCart();
  wireVideos();
  wireCarousels();
  wireSportLife();
  startCountdown();
  wireHeader();
  wireReveal();
  $('#year').textContent = new Date().getFullYear();
})();
