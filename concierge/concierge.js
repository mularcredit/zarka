/* ═══════════════════════════════════════════════════════════════
   ZAR~KA CONCIERGE · PRESENTATION LAYER
   ───────────────────────────────────────────────────────────────
   Renders the typed nodes returned by ZKConciergeBrain. Holds no
   opinions about jewellery and states no facts of its own — every
   product string comes from the catalogue, every heritage string
   from ZKConciergeData.

   The store is reached through one contract, window.ZKSite:
     products  quickViewId  category  currency
     fmt()  addToCart()  openQuickView()  toggleCart()
   There is no second cart.
   ═══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var BASE = './jewelry/';
  var AVATAR = BASE + 'concierge/concierge-avatar.png';
  var PORTRAIT = BASE + 'concierge/concierge-portrait.png';

  var els = {};
  var open = false;
  var busy = false;
  var started = false;
  var lastFocus = null;

  var S = function () { return window.ZKSite || {}; };
  var P = function () { return S().products || []; };
  var byId = function (id) { return P().filter(function (p) { return p.id === id; })[0]; };
  var money = function (n) { return S().fmt ? S().fmt(n) : 'R ' + n; };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ─────────────────────────────────────────────
     CONTEXT — where is the visitor standing?
     ───────────────────────────────────────────── */
  function context() {
    var ctx = { page: 'home', product: null, category: null };
    var qvOpen = document.getElementById('quickViewOverlay');
    if (qvOpen && qvOpen.classList.contains('open') && S().quickViewId) {
      ctx.product = byId(S().quickViewId);
      ctx.page = 'product';
      return ctx;
    }
    var cat = document.getElementById('catPage');
    if (cat && cat.classList.contains('open') && S().category) {
      ctx.category = S().category;
      ctx.page = 'category';
      return ctx;
    }
    /* otherwise, whichever section fills the viewport */
    var best = null, bestArea = 0;
    ['collection', 'women-of-power', 'artisan', 'brand-story'].forEach(function (id) {
      var s = document.getElementById(id);
      if (!s) return;
      var b = s.getBoundingClientRect();
      var vis = Math.min(b.bottom, innerHeight) - Math.max(b.top, 0);
      if (vis > bestArea) { bestArea = vis; best = id; }
    });
    if (bestArea > innerHeight * 0.4) ctx.page = best;
    return ctx;
  }

  /* ─────────────────────────────────────────────
     BUILD
     ───────────────────────────────────────────── */
  function build() {
    /* launcher */
    var L = el('button', 'zk-cc zk-cc-launcher');
    L.type = 'button';
    L.setAttribute('aria-label', 'Open the ZAR~KA jewellery concierge');
    L.setAttribute('aria-expanded', 'false');

    var portrait = el('img', 'zk-cc-launcher__portrait');
    portrait.src = PORTRAIT;
    portrait.alt = '';
    portrait.setAttribute('aria-hidden', 'true');
    portrait.decoding = 'async';

    var card = el('div', 'zk-cc-launcher__card');
    card.appendChild(el('span', 'zk-cc-launcher__rule'));
    card.appendChild(el('span', 'zk-cc-launcher__label', 'Ask your concierge'));
    if (!sessionStorage.getItem('zk_cc_seen')) card.appendChild(el('span', 'zk-cc-launcher__dot'));

    L.appendChild(portrait);
    L.appendChild(card);
    L.addEventListener('click', openPanel);

    /* panel */
    var W = el('div', 'zk-cc zk-cc-panel');
    W.id = 'zkConcierge';
    W.setAttribute('role', 'dialog');
    W.setAttribute('aria-modal', 'false');
    W.setAttribute('aria-label', 'ZAR~KA Concierge');
    W.hidden = true;

    var head = el('div', 'zk-cc-header');
    var av = el('img', 'zk-cc-header__avatar');
    av.src = AVATAR; av.alt = ''; av.setAttribute('aria-hidden', 'true');
    var htext = el('div', 'zk-cc-header__text');
    htext.appendChild(el('div', 'zk-cc-header__name', 'ZAR~KA Concierge'));
    htext.appendChild(el('div', 'zk-cc-header__role', 'Personal Jewellery Curator'));
    var close = el('button', 'zk-cc-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close the concierge');
    close.addEventListener('click', closePanel);
    head.appendChild(av); head.appendChild(htext); head.appendChild(close);

    var thread = el('div', 'zk-cc-thread');
    thread.id = 'zkCcThread';
    thread.setAttribute('role', 'log');
    thread.setAttribute('aria-live', 'polite');
    thread.setAttribute('aria-relevant', 'additions');

    var comp = el('form', 'zk-cc-composer');
    var input = el('textarea', 'zk-cc-composer__input');
    input.rows = 1;
    input.placeholder = 'Ask about a piece, occasion or gift…';
    input.setAttribute('aria-label', 'Message the concierge');
    var send = el('button', 'zk-cc-send');
    send.type = 'submit';
    send.disabled = true;
    send.setAttribute('aria-label', 'Send');
    send.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M4 12h15M13 6l6 6-6 6"/></svg>';
    comp.appendChild(input); comp.appendChild(send);

    input.addEventListener('input', function () {
      send.disabled = !input.value.trim();
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 96) + 'px';
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); comp.requestSubmit ? comp.requestSubmit() : submit(e); }
    });
    comp.addEventListener('submit', submit);

    W.appendChild(head); W.appendChild(thread); W.appendChild(comp);

    document.body.appendChild(L);
    document.body.appendChild(W);

    els = { launcher: L, panel: W, thread: thread, input: input, send: send, comp: comp };

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && open) { closePanel(); }
    });
  }

  /* ─────────────────────────────────────────────
     OPEN / CLOSE
     ───────────────────────────────────────────── */
  function openPanel() {
    lastFocus = document.activeElement;
    sessionStorage.setItem('zk_cc_seen', '1');
    var dot = els.launcher.querySelector('.zk-cc-launcher__dot');
    if (dot) dot.remove();

    els.panel.hidden = false;
    requestAnimationFrame(function () { els.panel.classList.add('is-open'); });
    els.launcher.hidden = true;
    els.launcher.setAttribute('aria-expanded', 'true');
    open = true;

    if (!started) {
      started = true;
      var ctx = context();
      /* the quick-view modal sits above the panel by design. If they opened
         the concierge from it, they want to talk about that piece, so keep
         the context and step the modal out of the way. */
      if (ctx.product && S().closeQuickView) S().closeQuickView(null);
      render(window.ZKConciergeBrain.opening(ctx));
    }
    setTimeout(function () { els.input.focus(); }, 260);
  }

  function closePanel() {
    els.panel.classList.remove('is-open');
    els.launcher.hidden = false;
    els.launcher.setAttribute('aria-expanded', 'false');
    open = false;
    setTimeout(function () { if (!open) els.panel.hidden = true; }, 300);
    /* the launcher owns this disclosure, so focus returns there — unless
       the visitor came from somewhere still on screen and focusable */
    if (lastFocus && lastFocus.focus && document.contains(lastFocus) &&
        lastFocus !== document.body && lastFocus.offsetParent !== null) {
      lastFocus.focus();
    } else {
      els.launcher.focus();
    }
  }

  /* ─────────────────────────────────────────────
     SEND
     ───────────────────────────────────────────── */
  function submit(e) {
    if (e) e.preventDefault();
    var v = els.input.value.trim();
    if (!v || busy) return;
    els.input.value = '';
    els.input.style.height = 'auto';
    els.send.disabled = true;
    pushUser(v);
    ask({ kind: 'text', value: v });
  }

  /* a few chip actions belong to the UI, not the brain */
  function act(value) {
    if (value === 'viewcart') {
      if (S().toggleCart) S().toggleCart();
      return;
    }
    if (busy) return;
    ask({ kind: 'action', value: value });
  }

  function ask(input) {
    busy = true;
    var loader = renderLoader();
    scroll();
    var t0 = Date.now();
    window.ZKConciergeBrain.resolve(input, context()).then(function (nodes) {
      /* she should never appear to answer before she has considered */
      var wait = Math.max(0, 520 - (Date.now() - t0));
      setTimeout(function () {
        loader.remove();
        render(nodes || []);
        busy = false;
      }, wait);
    }).catch(function () {
      loader.remove();
      render([{ type: 'say', text: 'Something went wrong at my end. Ask me again.' }]);
      busy = false;
    });
  }

  /* ─────────────────────────────────────────────
     RENDERERS — one per node type
     ───────────────────────────────────────────── */
  function render(nodes) {
    nodes.forEach(function (n) {
      var node;
      switch (n.type) {
        case 'say':      node = renderSay(n);      break;
        case 'ask':      node = renderAsk(n);      break;
        case 'chips':    node = renderChips(n);    break;
        case 'products': node = renderProducts(n); break;
        case 'campaign': node = renderCampaign(n); break;
        case 'heritage': node = renderHeritage(n); break;
        case 'facts':    node = renderFacts(n);    break;
        default: return;
      }
      if (node) { node.classList.add('zk-cc-node'); els.thread.appendChild(node); }
    });
    scroll();
  }

  function renderSay(n) {
    var w = el('div', 'zk-cc-say' + (n.feature ? ' zk-cc-say--feature' : ''));
    if (!n.feature) w.appendChild(el('div', 'zk-cc-say__who', 'Concierge'));
    var b = el('div', 'zk-cc-say__body');
    String(n.text).split('\n\n').forEach(function (para) {
      b.appendChild(el('p', null, para));
    });
    w.appendChild(b);
    return w;
  }

  function pushUser(text) {
    var u = el('div', 'zk-cc-user zk-cc-node', text);
    els.thread.appendChild(u);
    scroll();
  }

  function chipRow(options, primaryFirst) {
    var row = el('div', 'zk-cc-chips');
    options.forEach(function (o, i) {
      var b = el('button', 'zk-cc-chip' + (primaryFirst && i === 0 ? ' zk-cc-chip--primary' : ''), o.label);
      b.type = 'button';
      b.addEventListener('click', function () {
        row.remove();
        pushUser(o.label);
        act(o.value);
      });
      row.appendChild(b);
    });
    return row;
  }

  function renderAsk(n) {
    var w = el('div');
    if (n.text) w.appendChild(renderSay({ text: n.text }));
    w.appendChild(chipRow(n.options));
    return w;
  }

  function renderChips(n) { return chipRow(n.options, true); }

  function renderProducts(n) {
    var w = el('div');
    if (n.text) w.appendChild(renderSay({ text: n.text }));
    (n.ids || []).forEach(function (id) {
      var p = byId(id);
      if (p) w.appendChild(productCard(p));
    });
    return w;
  }

  function productCard(p) {
    var c = el('article', 'zk-cc-card');

    var media = el('div', 'zk-cc-card__media');
    var img = el('img', 'zk-cc-card__img');
    img.src = BASE + p.img;
    img.alt = p.name;
    img.loading = 'lazy';
    img.decoding = 'async';
    media.appendChild(img);
    if (p.stock <= 3) {
      media.appendChild(el('span', 'zk-cc-card__flag zk-cc-card__flag--low', 'Only ' + p.stock + ' left'));
    } else if (p.badge === 'bestseller') {
      media.appendChild(el('span', 'zk-cc-card__flag', 'Best seller'));
    } else if (p.badge === 'new') {
      media.appendChild(el('span', 'zk-cc-card__flag', 'New'));
    }
    c.appendChild(media);

    var b = el('div', 'zk-cc-card__body');
    b.appendChild(el('div', 'zk-cc-card__cat', p.category));
    b.appendChild(el('h4', 'zk-cc-card__name', p.name));
    b.appendChild(el('div', 'zk-cc-card__material', p.material));
    b.appendChild(el('p', 'zk-cc-card__note', firstSentence(p.desc)));
    var price = el('div', 'zk-cc-card__price', money(p.price));
    price.setAttribute('data-price', p.price);   /* live currency switching */
    b.appendChild(price);

    var acts = el('div', 'zk-cc-card__actions');
    var view = el('button', 'zk-cc-btn', 'View piece');
    view.type = 'button';
    view.addEventListener('click', function () {
      if (S().openQuickView) S().openQuickView(p.id);
    });
    var add = el('button', 'zk-cc-btn zk-cc-btn--solid', 'Add to cart');
    add.type = 'button';
    add.addEventListener('click', function () { addPiece(p, add); });
    acts.appendChild(view); acts.appendChild(add);
    b.appendChild(acts);

    c.appendChild(b);
    return c;
  }

  function firstSentence(s) {
    var m = String(s).match(/^[^.!?]*[.!?]/);
    return m ? m[0].trim() : String(s);
  }

  /* uses the site's cart — never a second one */
  function addPiece(p, btn) {
    /* forward-compatible: if a piece ever carries options, choose them properly */
    if (p.options && p.options.length) {
      if (S().openQuickView) S().openQuickView(p.id);
      render([{ type: 'say', text: 'That one has options to choose. I\'ve opened it so you can set them.' }]);
      return;
    }
    if (!S().addToCart) return;
    S().addToCart(p.id, 1);
    btn.textContent = 'Added';
    btn.classList.add('is-done');
    btn.disabled = true;
    render([
      { type: 'say', text: 'Added to your selection.' },
      { type: 'chips', options: [
        { label: 'View cart', value: 'viewcart' },
        { label: 'Keep exploring', value: 'find' }
      ] }
    ]);
  }

  function renderCampaign(n) {
    var p = byId(n.productId);
    var meta = window.ZKConciergeData.campaign[n.productId];
    if (!p || !meta) return renderSay({ text: 'I don\'t have that one photographed worn.' });
    var w = el('div', 'zk-cc-campaign');
    w.appendChild(renderSay({
      text: 'Photography of the piece shows the object. This shows its presence — which for something this scale is the part that matters.'
    }));
    var f = el('div', 'zk-cc-campaign__frame');
    var img = el('img');
    img.src = BASE + meta.img;
    img.alt = p.name + ', worn';
    img.loading = 'lazy';
    f.appendChild(img);
    w.appendChild(f);
    w.appendChild(el('div', 'zk-cc-campaign__cap', meta.caption));
    w.appendChild(productCard(p));
    return w;
  }

  function renderHeritage(n) {
    var D = window.ZKConciergeData;
    var w = el('div', 'zk-cc-heritage');
    if (n.queen) {
      var q = n.queen;
      w.appendChild(el('div', 'zk-cc-heritage__eyebrow', q.era));
      w.appendChild(el('h4', 'zk-cc-heritage__title', q.name));
      if (q.title) w.appendChild(el('div', 'zk-cc-heritage__sub', q.title));
      if (q.quote) w.appendChild(el('blockquote', 'zk-cc-heritage__quote', q.quote));
      var body = el('div', 'zk-cc-heritage__body');
      q.paragraphs.slice(0, 3).forEach(function (p) { body.appendChild(el('p', null, p)); });
      w.appendChild(body);
      w.appendChild(el('div', 'zk-cc-heritage__src', 'From ' + q.source));
      return w;
    }
    var c = D.craft[n.key];
    if (!c) return renderSay({ text: 'I don\'t have that on record.' });
    w.appendChild(el('div', 'zk-cc-heritage__eyebrow', c.eyebrow));
    w.appendChild(el('h4', 'zk-cc-heritage__title', c.title));
    var cb = el('div', 'zk-cc-heritage__body');
    c.paragraphs.forEach(function (p) { cb.appendChild(el('p', null, p)); });
    w.appendChild(cb);
    w.appendChild(el('div', 'zk-cc-heritage__src', 'From ' + c.source));
    return w;
  }

  function renderFacts(n) {
    var w = el('div', 'zk-cc-facts');
    (n.rows || []).forEach(function (r) {
      var row = el('div', 'zk-cc-facts__row');
      row.appendChild(el('div', 'zk-cc-facts__k', r.k));
      row.appendChild(el('div', 'zk-cc-facts__v', r.v));
      w.appendChild(row);
    });
    return w;
  }

  function renderLoader() {
    var w = el('div', 'zk-cc-loader zk-cc-node');
    w.innerHTML =
      '<svg class="zk-cc-loader__ring" viewBox="0 0 24 24" aria-hidden="true">' +
        '<circle class="a1" cx="12" cy="12" r="10.2"/>' +
        '<circle class="a2" cx="12" cy="12" r="7.2"/>' +
        '<circle class="a3" cx="12" cy="12" r="4.4"/>' +
      '</svg>';
    w.appendChild(el('span', 'zk-cc-loader__word', 'Considering'));
    els.thread.appendChild(w);
    return w;
  }

  function scroll() {
    requestAnimationFrame(function () {
      els.thread.scrollTop = els.thread.scrollHeight;
    });
  }

  /* ─────────────────────────────────────────────
     BOOT
     ───────────────────────────────────────────── */
  function boot() {
    if (!window.ZKConciergeBrain || !window.ZKConciergeData || !window.ZKSite) return;
    build();
    /* keep concierge prices in step with the site's currency switcher */
    var sel = document.getElementById('currencySelect');
    if (sel) sel.addEventListener('change', function () {
      els.thread.querySelectorAll('.zk-cc-card__price[data-price]').forEach(function (n) {
        n.textContent = money(parseInt(n.dataset.price, 10));
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.ZKConcierge = {
    open: function () { if (!open) openPanel(); },
    close: closePanel,
    ask: function (t) { if (!open) openPanel(); pushUser(t); ask({ kind: 'text', value: t }); }
  };
})();
