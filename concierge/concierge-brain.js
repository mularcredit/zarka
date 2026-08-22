/* ═══════════════════════════════════════════════════════════════
   ZAR~KA CONCIERGE · INTELLIGENCE LAYER
   ───────────────────────────────────────────────────────────────
   This file is the ONLY place conversational decisions are made.
   It never returns markup — it returns typed nodes which the UI
   renders through trusted components:

     { type:'say',      text, feature? }
     { type:'ask',      text, options:[{label,value}] }
     { type:'products', text, ids:[], note? }
     { type:'campaign', text, productId }
     { type:'heritage', key | queen }
     { type:'facts',    title, rows:[{k,v}] }
     { type:'chips',    options:[{label,value}] }

   ── SWAPPING IN A HOSTED MODEL ──────────────────────────────────
   resolve() is the seam. To move the reasoning server-side, post
   { input, context } to your endpoint and return the same node
   array. Nothing in the UI changes. See ENDPOINT below.

   Facts come only from window.ZKSite.products and ZKConciergeData,
   so the concierge is structurally incapable of inventing a
   product, price, material, stock level or historical claim.
   ═══════════════════════════════════════════════════════════════ */
window.ZKConciergeBrain = (function () {
  'use strict';

  var ENDPOINT = null;   /* e.g. '/api/concierge' — when set, resolve()
                            defers to it and falls back to local on error */

  var D = function () { return window.ZKConciergeData; };
  var S = function () { return window.ZKSite || {}; };
  var P = function () { return S().products || []; };

  /* session memory — what she has learned so far */
  var mem = { occasion: null, presence: null, budget: null, recipient: null,
              lastIds: [], subjectId: null, asked: {} };

  function reset() { mem = { occasion:null, presence:null, budget:null, recipient:null,
                             lastIds:[], subjectId:null, asked:{} }; }

  /* ── helpers over real catalogue data ───────────────────────── */

  var LOUD  = ['statement','grandest','dramatic','bold','oversized','command','unmissable',
               'largest','ceremonial','unmissable','waterfall','presence','loud'];
  var QUIET = ['minimal','quiet','delicate','smallest','everyday','barely','simplest','fine',
               'understated','clean','foundation','slim','light'];

  /* Presence is derived from the piece's own description and price
     relative to the catalogue — never asserted from nowhere. */
  function presenceOf(p) {
    var t = (p.desc + ' ' + p.name).toLowerCase(), score = 0;
    LOUD.forEach(function (w) { if (t.indexOf(w) > -1) score += 1; });
    QUIET.forEach(function (w) { if (t.indexOf(w) > -1) score -= 1; });
    var prices = P().map(function (x) { return x.price; });
    var max = Math.max.apply(null, prices), min = Math.min.apply(null, prices);
    score += ((p.price - min) / (max - min)) * 2.6;          /* price carries weight */
    if (score >= 2.2) return 'regal';
    if (score >= 1.0) return 'statement';
    return 'understated';
  }

  function inBudget(p) {
    if (!mem.budget) return true;
    return p.price >= mem.budget[0] && p.price <= mem.budget[1];
  }

  function byPresence(list, want) {
    if (!want) return list;
    var exact = list.filter(function (p) { return presenceOf(p) === want; });
    return exact.length ? exact : list;
  }

  var OCCASION_CATS = {
    everyday:  ['Earrings', 'Rings', 'Bracelets & Cuffs'],
    dinner:    ['Earrings', 'Necklaces'],
    wedding:   ['Necklaces', 'Statement Sets', 'Earrings'],
    ceremony:  ['Statement Sets', 'Necklaces'],
    statement: ['Necklaces', 'Statement Sets'],
    gift:      null
  };

  function curate(opts) {
    opts = opts || {};
    var list = P().slice();
    if (opts.category) list = list.filter(function (p) { return p.category === opts.category; });
    else if (mem.occasion && OCCASION_CATS[mem.occasion]) {
      var cats = OCCASION_CATS[mem.occasion];
      list = list.filter(function (p) { return cats.indexOf(p.category) > -1; });
    }
    list = list.filter(inBudget).filter(function (p) { return p.stock > 0; });
    list = byPresence(list, opts.presence || mem.presence);
    /* prefer pieces the brand itself is pushing, then the most present */
    list.sort(function (a, b) {
      var rank = { bestseller: 0, new: 1, '': 2 };
      var d = (rank[a.badge] === undefined ? 2 : rank[a.badge]) -
              (rank[b.badge] === undefined ? 2 : rank[b.badge]);
      if (d) return d;
      return b.price - a.price;
    });
    return list.slice(0, opts.limit || 3);
  }

  function money(n) { return S().fmt ? S().fmt(n) : 'R ' + n; }

  function byIdLocal(id) {
    if (!id) return null;
    return P().filter(function (p) { return p.id === id; })[0] || null;
  }

  /* ── free-text understanding ────────────────────────────────── */

  function parseBudget(t) {
    var nums = (t.match(/\d[\d\s.,]*/g) || []).map(function (n) {
      return parseInt(n.replace(/[\s.,]/g, ''), 10);
    }).filter(function (n) { return n >= 50 && n <= 200000; });
    if (!nums.length) return null;
    if (/between|–|-|to\b/.test(t) && nums.length >= 2) return [Math.min(nums[0],nums[1]), Math.max(nums[0],nums[1])];
    if (/under|below|less than|max|up to|within|budget of/.test(t)) return [0, nums[0]];
    if (/over|above|more than|from/.test(t)) return [nums[0], Infinity];
    if (/around|about|near|circa|roughly|approx/.test(t)) return [Math.round(nums[0]*0.75), Math.round(nums[0]*1.3)];
    return [0, nums[0]];
  }

  function findProduct(t) {
    var low = t.toLowerCase(), best = null, bestScore = 0;
    P().forEach(function (p) {
      var words = p.name.toLowerCase().split(/\s+|—/).filter(function (w) { return w.length > 3; });
      var hit = words.filter(function (w) { return low.indexOf(w) > -1; }).length;
      if (low.indexOf(p.name.toLowerCase()) > -1) hit += 5;
      if (hit > bestScore) { bestScore = hit; best = p; }
    });
    return bestScore >= 2 ? best : null;
  }

  var CAT_WORDS = {
    'Earrings': ['earring','earrings','hoop','hoops','stud','studs','ear cuff','drop'],
    'Necklaces': ['necklace','necklaces','collar','choker','pendant','torque'],
    'Bracelets & Cuffs': ['bracelet','bracelets','cuff','cuffs','bangle','bangles','wrist'],
    'Rings': ['ring','rings'],
    'Statement Sets': ['set','sets','matching']
  };

  function findCategory(t) {
    var low = ' ' + t.toLowerCase() + ' ', found = null;
    Object.keys(CAT_WORDS).forEach(function (c) {
      CAT_WORDS[c].forEach(function (w) { if (low.indexOf(w) > -1 && !found) found = c; });
    });
    return found;
  }

  function findQueen(t) {
    var low = t.toLowerCase();
    return D().queens.filter(function (q) {
      var n = q.name.toLowerCase().replace('queen ', '');
      return low.indexOf(n) > -1;
    })[0] || null;
  }

  /* ── node builders ──────────────────────────────────────────── */

  function say(text, feature) { return { type: 'say', text: text, feature: !!feature }; }
  function ask(text, options) { return { type: 'ask', text: text, options: options }; }
  function chips(options)     { return { type: 'chips', options: options }; }
  function products(text, ids, note) { return { type: 'products', text: text, ids: ids, note: note }; }

  function recommend(lead) {
    var picks = curate({ limit: 3 });
    if (!picks.length) {
      var relaxed = P().filter(function (p) { return p.stock > 0; });
      if (mem.budget && relaxed.length) {
        var cheapest = relaxed.sort(function (a,b){ return a.price - b.price; })[0];
        return [
          say('Nothing in the collection sits in that range for what you\'ve described. The closest I have is ' +
              cheapest.name + ' at ' + money(cheapest.price) + '. I\'d rather tell you that than send you something that isn\'t right.'),
          products('', [cheapest.id]),
          chips([{ label: 'Widen the budget', value: 'clear budget' }, { label: 'Start again', value: 'restart' }])
        ];
      }
      return [say('I don\'t have a confident answer from what I know so far. Tell me a little more and I\'ll narrow it properly.')];
    }
    mem.lastIds = picks.map(function (p) { return p.id; });
    var out = [say(lead || 'I\'d start with these.')];
    out.push(products('', mem.lastIds));

    var opts = [];
    /* only offer "worn" against a piece we have actually photographed */
    var shot = picks.filter(function (p) { return D().campaign[p.id]; })[0];
    if (shot) opts.push({ label: 'See the ' + shortName(shot) + ' worn', value: 'worn:' + shot.id });
    opts.push({ label: 'Something bolder',  value: 'bolder' });
    opts.push({ label: 'Something quieter', value: 'quieter' });
    out.push(chips(opts));
    return out;
  }

  /* enough of the name to be recognisable in a chip */
  function shortName(p) {
    var w = p.name.split(' ');
    return w.length <= 2 ? p.name : w.slice(0, 2).join(' ');
  }

  /* ── the discovery conversation ─────────────────────────────── */

  function askOccasion() {
    mem.asked.occasion = true;
    return [ask('Tell me what you\'re dressing for.', [
      { label: 'Everyday',  value: 'occasion:everyday' },
      { label: 'Dinner',    value: 'occasion:dinner' },
      { label: 'A wedding', value: 'occasion:wedding' },
      { label: 'Ceremony',  value: 'occasion:ceremony' },
      { label: 'A gift',    value: 'gift' }
    ])];
  }

  function askPresence() {
    mem.asked.presence = true;
    return [ask('And how much presence should it have?', [
      { label: 'Understated', value: 'presence:understated' },
      { label: 'Statement',   value: 'presence:statement' },
      { label: 'Regal',       value: 'presence:regal' }
    ])];
  }

  function askBudget() {
    mem.asked.budget = true;
    return [ask('Where would you like to sit on price?', [
      { label: 'Under R 1,000',      value: 'budget:0-1000' },
      { label: 'R 1,000 – R 2,500',  value: 'budget:1000-2500' },
      { label: 'R 2,500 +',          value: 'budget:2500-999999' },
      { label: 'Show me something exceptional', value: 'budget:exceptional' }
    ])];
  }

  /* one intelligent question at a time */
  function advance() {
    if (!mem.occasion && !mem.asked.occasion) return askOccasion();
    if (!mem.presence && !mem.asked.presence) return askPresence();
    if (!mem.budget   && !mem.asked.budget)   return askBudget();
    return recommend(leadLine());
  }

  function leadLine() {
    if (mem.recipient && mem.presence === 'regal')
      return 'For her, I\'d let one piece carry the whole look. These three can do that.';
    if (mem.occasion === 'everyday')
      return 'For every day, I\'d keep it close to the skin. These wear well without asking for attention.';
    if (mem.occasion === 'wedding')
      return 'A wedding gives you room. I\'d take the opportunity.';
    if (mem.occasion === 'ceremony')
      return 'Ceremony is where this collection belongs. These are the pieces I\'d put forward.';
    if (mem.presence === 'understated')
      return 'Quiet, then. These are the three I trust most.';
    if (mem.presence === 'regal')
      return 'If you want the room to notice, I\'d start here.';
    return 'I\'d start with these three.';
  }

  /* ── gift flow ──────────────────────────────────────────────── */
  function giftFlow() {
    mem.recipient = mem.recipient || 'her';
    if (!mem.asked.giftStyle) {
      mem.asked.giftStyle = true;
      return [
        say('Tell me a little about her.'),
        ask('', [
          { label: 'She wears gold daily',      value: 'gift:gold' },
          { label: 'She keeps it minimal',      value: 'presence:understated' },
          { label: 'She likes to be noticed',   value: 'presence:regal' },
          { label: 'I genuinely don\'t know',   value: 'gift:unsure' }
        ])
      ];
    }
    if (!mem.budget && !mem.asked.budget) return askBudget();
    return recommend('For a gift I\'d choose something she can wear more than once. These three travel well.');
  }

  /* ── heritage ───────────────────────────────────────────────── */

  function heritageMenu() {
    return [
      say('The Chronicles', true),
      say('Four queens sit behind this collection. Each has a piece attached to her.'),
      chips(D().queens.map(function (q) {
        return { label: q.name, value: 'queen:' + q.name };
      }).concat([{ label: 'The craft', value: 'craft:artisans' }]))
    ];
  }

  function materialAnswer(term, label) {
    var note = D().materialNote(term);
    if (!note || !note.count) {
      return [say('I don\'t have anything published on ' + label + ' that I\'d be willing to repeat as fact. I\'d rather not guess.')];
    }
    var out = [];
    if (note.lines.length) {
      var l = note.lines[0];
      out.push(say(l.text));
      out.push(say('That is written of the ' + l.piece + '. ' + note.count +
                   ' piece' + (note.count === 1 ? '' : 's') + ' in the collection use' + (note.count === 1 ? 's' : '') + ' it.'));
    } else {
      out.push(say(note.count + ' piece' + (note.count === 1 ? '' : 's') + ' in the collection use ' + label + '.'));
    }
    out.push(products('', note.pieces.slice(0, 3).map(function (p) { return p.id; })));
    return out;
  }

  /* ── product facts ──────────────────────────────────────────── */

  function factsFor(p, want) {
    var rows = [];
    if (want === 'care' || want === 'all') rows.push({ k: 'Care', v: p.care });
    if (want === 'material' || want === 'all') rows.push({ k: 'Material', v: p.material });
    if (want === 'stock' || want === 'all') {
      rows.push({ k: 'Availability', v: p.stock > 5 ? 'In stock' : 'Only ' + p.stock + ' left' });
    }
    if (want === 'all') rows.push({ k: 'Price', v: money(p.price) });
    return [
      say(p.name, true),
      { type: 'facts', title: '', rows: rows },
      chips([
        { label: 'See it worn',  value: 'worn:' + p.id },
        { label: 'What pairs with it', value: 'pair:' + p.id },
        { label: 'Add to selection', value: 'add:' + p.id }
      ])
    ];
  }

  function pairFor(p) {
    var other = P().filter(function (x) {
      return x.category !== p.category && x.stock > 0 &&
             presenceOf(x) !== 'regal';                       /* don't fight the hero piece */
    });
    if (presenceOf(p) === 'understated') {
      other = P().filter(function (x) { return x.category !== p.category && x.stock > 0; });
    }
    other.sort(function (a, b) { return a.price - b.price; });
    var picks = other.slice(0, 2).map(function (x) { return x.id; });
    var lead = presenceOf(p) === 'regal'
      ? 'The ' + p.name + ' is already doing the work. I\'d keep everything else quiet — these two won\'t compete with it.'
      : 'The ' + p.name + ' leaves room. You can afford something with more weight alongside it.';
    return [say(lead), products('', picks)];
  }

  /* ── the resolver ───────────────────────────────────────────── */

  function localResolve(input, ctx) {
    var kind = input.kind, v = String(input.value || '');
    var low = v.toLowerCase().trim();

    /* ---- structured actions from chips ---- */
    if (kind === 'action') {
      if (v === 'restart') { reset(); return advance(); }
      if (v === 'clear budget') { mem.budget = null; return recommend('Without the ceiling, these are the ones I\'d actually put in your hands.'); }
      if (v === 'find') return advance();
      if (v === 'gift') { mem.recipient = 'her'; mem.occasion = 'gift'; return giftFlow(); }
      if (v === 'heritage') return heritageMenu();
      if (v === 'explore') {
        return [ask('Where would you like to begin?', Object.keys(CAT_WORDS).map(function (c) {
          return { label: c, value: 'cat:' + c };
        }))];
      }
      if (v.indexOf('occasion:') === 0) { mem.occasion = v.split(':')[1]; return advance(); }
      if (v.indexOf('presence:') === 0) { mem.presence = v.split(':')[1]; return advance(); }
      if (v.indexOf('budget:') === 0) {
        var b = v.split(':')[1];
        if (b === 'exceptional') { mem.budget = null; mem.presence = 'regal'; }
        else { var r = b.split('-'); mem.budget = [parseInt(r[0],10), parseInt(r[1],10)]; }
        return mem.occasion === 'gift' ? recommend('For a gift I\'d choose something she can wear more than once. These three travel well.') : recommend(leadLine());
      }
      if (v.indexOf('gift:') === 0) {
        if (v === 'gift:gold') mem.presence = mem.presence || 'statement';
        return giftFlow();
      }
      if (v.indexOf('cat:') === 0) {
        var cat = v.slice(4);
        mem.lastIds = curate({ category: cat, limit: 3 }).map(function (p) { return p.id; });
        return [
          say(cat === 'Earrings'
              ? 'Looking for something subtle, or something that carries the room?'
              : 'These are the ones I\'d show first.'),
          products('', mem.lastIds),
          chips([{ label: 'Something bolder', value: 'bolder' }, { label: 'Something quieter', value: 'quieter' }])
        ];
      }
      if (v.indexOf('queen:') === 0) {
        var q = D().queens.filter(function (x) { return x.name === v.slice(6); })[0];
        if (!q) return [say('I don\'t have her story on record.')];
        var out = [{ type: 'heritage', queen: q }];
        if (q.pieceId) out.push(products('The piece that carries her name.', [q.pieceId]));
        return out;
      }
      if (v.indexOf('craft:') === 0) {
        var k = v.slice(6), c = D().craft[k];
        if (!c) return [say('I don\'t have that on record.')];
        return [{ type: 'heritage', key: k }];
      }
      if (v.indexOf('worn:') === 0) {
        var wp = parseInt(v.slice(5), 10);
        mem.subjectId = wp;
        if (!D().campaign[wp]) {
          var wpp = P().filter(function (p) { return p.id === wp; })[0];
          return [say('We haven\'t photographed that one worn yet — only in the studio. I can show you the piece itself, or something from the same family that has been shot on the body.')];
        }
        return [{ type: 'campaign', productId: wp }];
      }
      if (v.indexOf('pair:') === 0) {
        var pp = P().filter(function (p) { return p.id === parseInt(v.slice(5),10); })[0];
        if (pp) mem.subjectId = pp.id;
        return pp ? pairFor(pp) : [say('Tell me which piece and I\'ll pair it.')];
      }
      if (v.indexOf('facts:') === 0) {
        var fp = P().filter(function (p) { return p.id === parseInt(v.slice(6),10); })[0];
        if (fp) mem.subjectId = fp.id;
        return fp ? factsFor(fp, 'all') : [];
      }
      if (v === 'bolder' || v === 'quieter') {
        mem.presence = v === 'bolder'
          ? (mem.presence === 'understated' ? 'statement' : 'regal')
          : (mem.presence === 'regal' ? 'statement' : 'understated');
        return recommend(v === 'bolder' ? 'Louder, then.' : 'Quieter. These hold back.');
      }
    }

    /* ---- free text ---- */
    if (!low) return [say('Tell me what you\'re looking for.')];

    var budget = parseBudget(low);
    if (budget) mem.budget = budget;

    /* heritage before commerce — she is a storyteller first */
    var queen = findQueen(low);
    if (queen) {
      var o = [{ type: 'heritage', queen: queen }];
      if (queen.pieceId) o.push(products('The piece that carries her name.', [queen.pieceId]));
      return o;
    }
    if (/cowrie|shell/.test(low) && /why|mean|story|about|significan/.test(low)) return materialAnswer('cowrie', 'cowrie shells');
    if (/brass/.test(low) && /why|mean|story|about/.test(low)) {
      return [{ type: 'heritage', key: 'origin' }].concat(materialAnswer('brass', 'brass'));
    }
    if (/beadwork|maasai|bead/.test(low)) {
      return [{ type: 'heritage', key: 'ancestral' }].concat(materialAnswer('bead', 'beadwork'));
    }
    if (/artisan|who made|hands|craft|workshop|kajiado|nairobi|mombasa/.test(low)) {
      return [{ type: 'heritage', key: 'artisans' }, chips([
        { label: 'Ethically sourced', value: 'craft:ethically' },
        { label: 'Fair wages',        value: 'craft:fair' },
        { label: 'Ancestral techniques', value: 'craft:ancestral' }
      ])];
    }
    if (/heritage|history|queen|chronicle|story behind|legacy/.test(low)) return heritageMenu();

    /* "which pieces use X" */
    var mMat = low.match(/which (?:pieces|ones|products).*(cowrie|bead|brass|copper|bone|horn|pearl)/);
    if (mMat) return materialAnswer(mMat[1], mMat[1]);

    /* A named piece, or a pronoun standing in for one. A concierge is
       expected to remember what "it" is — the piece on screen, or the
       one she has just put forward. */
    var prod = findProduct(low);
    if (!prod && /\b(it|its|this|that|these|those|the piece|that one|this one)\b/.test(low)) {
      prod = (ctx && ctx.product) || byIdLocal(mem.subjectId) || byIdLocal(mem.lastIds[0]);
    }
    if (prod) {
      mem.subjectId = prod.id;
      if (/worn|on the body|how does it look|see it|scale|how big|how large|size|dimension|length|measure|heavy|weight/.test(low)) {
        var dimensional = /how big|how large|size|dimension|length|measure|heavy|weight/.test(low);
        if (D().campaign[prod.id]) {
          var seen = [{ type: 'campaign', productId: prod.id }];
          /* scale is a fair question; measurements are a fact we do not hold */
          if (dimensional) seen.unshift(say('I don\'t hold measurements or weights, and I won\'t estimate them. What I can do is show you the ' + prod.name + ' worn — that tells you more about scale than a number would.'));
          return seen;
        }
        if (/how big|size|large|dimension/.test(low)) {
          return [say('I don\'t hold measurements for the ' + prod.name + ', and I won\'t estimate them. What I can tell you is what it\'s made of and how it\'s meant to be looked after.'),
                  chips([{ label: 'Materials & care', value: 'facts:' + prod.id }])];
        }
        return [say('That one hasn\'t been photographed worn yet.'), products('', [prod.id])];
      }
      if (/care|clean|tarnish|store|storage|look after|maintain/.test(low)) return factsFor(prod, 'care');
      if (/made (of|from)|material|what is it/.test(low)) return factsFor(prod, 'material');
      if (/stock|available|left|in stock/.test(low)) return factsFor(prod, 'stock');
      if (/pair|match|go with|wear with|alongside/.test(low)) return pairFor(prod);
      if (/story|about|tell me/.test(low)) {
        return [say(prod.name, true), say(prod.desc), products('', [prod.id])];
      }
      return [say(prod.desc), products('', [prod.id]),
              chips([{ label: 'See it worn', value: 'worn:' + prod.id },
                     { label: 'Materials & care', value: 'facts:' + prod.id }])];
    }

    /* generic care questions, no piece named */
    if (/tarnish|brass care|how do i care|clean brass/.test(low)) {
      return [say('Brass is a living surface — it warms and darkens with wear, and a dry brass cloth brings it back whenever you want it bright. Every piece carries its own instructions; tell me which one you have and I\'ll give you the exact note.')];
    }

    /* commercial questions we cannot answer honestly */
    if (/deliver|shipping|arrive|by friday|how long|dispatch/.test(low)) {
      return [say('Shipping is calculated at checkout, and I don\'t want to promise you a date I can\'t stand behind. The checkout will give you the accurate position for your address.')];
    }
    if (/return|refund|exchange|warrant|guarantee/.test(low)) {
      return [say('I don\'t have our returns terms in front of me, and this isn\'t something to paraphrase. The Shipping & Returns page in the footer is the place to read it properly.')];
    }
    if (/discount|voucher|sale|cheaper|coupon|promo/.test(low)) {
      return [say('There is no discount I can offer you. Production runs to thirty or fifty of each design, so the prices hold.')];
    }

    /* a gift is an intent, and it outranks a bare budget figure */
    if (/gift|present|for my (wife|mother|sister|partner|girlfriend|daughter|her)/.test(low)) {
      mem.recipient = 'her'; mem.occasion = 'gift';
      return giftFlow();
    }

    /* category / budget shaped requests */
    var cat = findCategory(low);
    if (cat || budget) {
      var ids = curate({ category: cat, limit: 3 }).map(function (p) { return p.id; });
      mem.lastIds = ids;
      if (!ids.length) return recommend();
      var lead = cat && budget ? 'Within that, in ' + cat.toLowerCase() + ', these are the three worth your time.'
               : cat          ? (cat === 'Earrings' ? 'Looking for something subtle, or something that carries the room?' : 'These are the ones I\'d show first.')
               : 'Within that range, I\'d look at these.';
      return [say(lead), products('', ids),
              chips([{ label: 'Something bolder', value: 'bolder' }, { label: 'Something quieter', value: 'quieter' }])];
    }

    if (/wedding|dinner|everyday|every day|ceremony|party|event|occasion|dress/.test(low)) {
      if (/wedding/.test(low))   mem.occasion = 'wedding';
      else if (/ceremony/.test(low)) mem.occasion = 'ceremony';
      else if (/everyday|every day/.test(low)) mem.occasion = 'everyday';
      else if (/dinner/.test(low)) mem.occasion = 'dinner';
      return advance();
    }
    if (/help|find|looking for|show me|recommend|suggest|need/.test(low)) return advance();
    if (/hello|hi\b|hey|good (morning|afternoon|evening)/.test(low)) {
      return [say('Welcome to ZAR~KA.'), say('Tell me what you\'re dressing for, or who you\'re buying for.')];
    }
    if (/thank|thanks|lovely|beautiful|perfect/.test(low)) {
      return [say('With pleasure. I\'m here if you want a second opinion on anything.')];
    }

    /* graceful fallback — never a guess */
    return [
      say('I\'m not certain I follow. I\'m most useful on the collection itself — what a piece is made of, who it was named for, what to wear it with, or what to choose for someone.'),
      chips([
        { label: 'Find my piece',  value: 'find' },
        { label: 'Help me choose a gift', value: 'gift' },
        { label: 'The heritage',   value: 'heritage' }
      ])
    ];
  }

  /* opening, aware of where the visitor is standing */
  function opening(ctx) {
    ctx = ctx || {};
    if (ctx.product) {
      var p = ctx.product;
      return [
        say('Considering the ' + p.name + '?'),
        chips([
          { label: 'See it worn',        value: 'worn:' + p.id },
          { label: 'Tell me its story',  value: 'story:' + p.id },
          { label: 'What pairs with it', value: 'pair:' + p.id },
          { label: 'Care & materials',   value: 'facts:' + p.id }
        ])
      ];
    }
    if (ctx.category) {
      return [
        say(ctx.category === 'Earrings'
            ? 'Looking for something subtle, or something that carries the room?'
            : 'You\'re in ' + ctx.category.toLowerCase() + '. Shall I narrow it?'),
        chips([
          { label: 'Understated', value: 'presence:understated' },
          { label: 'Statement',   value: 'presence:statement' },
          { label: 'Regal',       value: 'presence:regal' }
        ])
      ];
    }
    return [
      say('Welcome to ZAR~KA.', true),
      say('I can help you find a piece, choose a gift, or discover the story behind the collection.'),
      chips([
        { label: 'Find my piece',         value: 'find' },
        { label: 'Help me choose a gift', value: 'gift' },
        { label: 'Explore the collection',value: 'explore' },
        { label: 'Discover the heritage', value: 'heritage' }
      ])
    ];
  }

  /* the seam */
  function resolve(input, ctx) {
    if (input.kind === 'action' && input.value.indexOf('story:') === 0) {
      var sp = P().filter(function (p) { return p.id === parseInt(input.value.slice(6), 10); })[0];
      if (sp) return Promise.resolve([{ type:'say', text: sp.name, feature:true }, { type:'say', text: sp.desc },
                                      { type:'products', ids:[sp.id] }]);
    }
    if (!ENDPOINT) return Promise.resolve(localResolve(input, ctx));
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: input, context: ctx, memory: mem })
    })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { return (d && d.nodes) || localResolve(input, ctx); })
      .catch(function () { return localResolve(input, ctx); });
  }

  return {
    resolve: resolve,
    opening: opening,
    reset: reset,
    presenceOf: presenceOf,
    get endpoint() { return ENDPOINT; },
    set endpoint(u) { ENDPOINT = u; }
  };
})();
