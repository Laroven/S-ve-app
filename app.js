/* Verdure — moteur du prototype.
   Rejoue les écrans du canevas (format .dc.html) : modèles {{…}}, <sc-for>, <sc-if>,
   <dc-import>, événements, état, navigation entre écrans et transitions. */
(function () {
  'use strict';
  var SCREENS = window.SEVE_SCREENS || {};
  var IMAGES = window.SEVE_IMAGES || {};
  var START = 'Bienvenue';
  var ORDER = ['Bienvenue', 'Connexion', 'Inscription', 'Appairage', 'Accueil', 'Potager', 'Plante', 'Lumiere', 'Entretien',
    'Expertise', 'Timelapse', 'Story', 'Communaute', 'Cuisine', 'Recette', 'Boutique', 'Produit', 'Panier', 'Profil'];
  var LABELS = {
    Bienvenue: 'Bienvenue', Connexion: 'Connexion', Inscription: 'Création de compte', Appairage: 'Appairage',
    Accueil: 'Accueil', Potager: 'Mon Potager', Plante: 'Fiche plante', Lumiere: 'Contrôle lumineux', Entretien: 'Entretien',
    Expertise: 'Expertise', Timelapse: 'Studio Time-lapse', Story: 'Ready-to-Story', Communaute: 'Communauté',
    Cuisine: 'Cuisine', Recette: 'Fiche recette', Boutique: 'Boutique', Produit: 'Fiche produit', Panier: 'Panier', Profil: 'Profil'
  };

  /* ---------- logique des composants ---------- */
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    if (typeof p === 'function') p = p(this.state, this.props);
    this.state = Object.assign({}, this.state, p);
    if (this.__schedule) this.__schedule();
  };
  DCLogic.prototype.forceUpdate = function () { if (this.__schedule) this.__schedule(); };
  DCLogic.prototype.renderVals = function () { return {}; };

  var DEFS = {};
  function def(name) {
    if (DEFS[name]) return DEFS[name];
    var s = SCREENS[name];
    if (!s) throw new Error('Écran introuvable : ' + name);
    var t = document.createElement('template');
    t.innerHTML = s.tpl;
    var Cls = new Function('DCLogic', s.js + '\nreturn Component;')(DCLogic);
    return (DEFS[name] = { tpl: t.content, css: s.css, Cls: Cls });
  }

  /* ---------- modèles ---------- */
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  function lookup(path, scope) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    if (/^'.*'$/.test(path)) return path.slice(1, -1);
    var v = scope, parts = path.split('.');
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = lookup(p, scope); return v == null ? '' : String(v); });
  }
  function resolveImg(v) {
    if (typeof v === 'string' && v.indexOf('img:') === 0) return IMAGES[v.slice(4)] || '';
    return v;
  }
  function camel(s) { return s.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }); }

  function build(node, scope, out) {
    for (var c = node.firstChild; c; c = c.nextSibling) buildNode(c, scope, out);
  }
  function buildNode(t, scope, out) {
    if (t.nodeType === 3) { out.appendChild(document.createTextNode(interp(t.nodeValue, scope))); return; }
    if (t.nodeType !== 1) return;
    var tag = t.localName;
    if (tag === 'sc-if') {
      var m = WHOLE.exec(t.getAttribute('value') || '');
      if (m && lookup(m[1], scope)) build(t, scope, out);
      return;
    }
    if (tag === 'sc-for') {
      var lm = WHOLE.exec(t.getAttribute('list') || '');
      var list = lm ? lookup(lm[1], scope) : null;
      var as = t.getAttribute('as') || 'item';
      (list || []).forEach(function (item, idx) {
        var sc = Object.create(scope); sc[as] = item; sc.$index = idx;
        build(t, sc, out);
      });
      return;
    }
    if (tag === 'dc-import') {
      var props = {};
      for (var i = 0; i < t.attributes.length; i++) {
        var a = t.attributes[i];
        if (a.name === 'name' || a.name.indexOf('hint-') === 0) continue;
        var wm = WHOLE.exec(a.value);
        props[camel(a.name)] = wm ? lookup(wm[1], scope) : interp(a.value, scope);
      }
      var d = def(t.getAttribute('name'));
      var inst = new d.Cls(props);
      build(d.tpl, Object.assign({}, inst.renderVals()), out);
      return;
    }
    var el = document.createElementNS(t.namespaceURI, tag);
    for (var j = 0; j < t.attributes.length; j++) {
      var at = t.attributes[j], name = at.name;
      if (name.indexOf('hint-') === 0) continue;
      var whole = WHOLE.exec(at.value);
      if (name.indexOf('on') === 0 && whole) {
        var fn = lookup(whole[1], scope);
        if (typeof fn === 'function') {
          var ev = name.slice(2) === 'change' ? 'input' : name.slice(2);
          (el.__ev || (el.__ev = {}))[ev] = fn;
          el['on' + ev] = fn;
        }
        continue;
      }
      var val = whole ? lookup(whole[1], scope) : interp(at.value, scope);
      if (val == null || val === false) continue;
      if (name === 'src' || name === 'href') val = resolveImg(val);
      el.setAttribute(name, String(val));
    }
    if (tag === 'input' && el.hasAttribute('value')) el.value = el.getAttribute('value');
    build(t.content || t, scope, el);
    out.appendChild(el);
  }

  /* ---------- mise à jour sans tout reconstruire (garde le défilement) ---------- */
  function morphNode(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) { a.parentNode.replaceChild(b, a); return; }
    if (a.nodeType === 3) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    var i, at;
    for (i = a.attributes.length - 1; i >= 0; i--) { at = a.attributes[i]; if (!b.hasAttribute(at.name)) a.removeAttribute(at.name); }
    for (i = 0; i < b.attributes.length; i++) {
      at = b.attributes[i];
      if (a.getAttribute(at.name) !== at.value) {
        a.setAttribute(at.name, at.value);
        if (at.name === 'value' && 'value' in a) a.value = at.value;
      }
    }
    var ea = a.__ev || {}, eb = b.__ev || {}, k;
    for (k in ea) if (!(k in eb)) a['on' + k] = null;
    for (k in eb) a['on' + k] = eb[k];
    a.__ev = eb;
    morphChildren(a, b);
  }
  function morphChildren(a, b) {
    var an = Array.prototype.slice.call(a.childNodes), bn = Array.prototype.slice.call(b.childNodes), i;
    for (i = 0; i < bn.length; i++) { if (i < an.length) morphNode(an[i], bn[i]); else a.appendChild(bn[i]); }
    for (i = bn.length; i < an.length; i++) a.removeChild(an[i]);
  }

  /* ---------- écrans & navigation ---------- */
  var viewport, cssEl, current = null;

  function mount(name) {
    var d = def(name);
    var inst = new d.Cls({});
    var host = document.createElement('div');
    host.className = 'host';
    var queued = false;
    function render() {
      queued = false;
      var vals;
      try { vals = inst.renderVals() || {}; } catch (e) { console.error(name, e); return; }
      var tmp = document.createElement('div');
      build(d.tpl, Object.assign({}, vals), tmp);
      if (!host.firstChild) { while (tmp.firstChild) host.appendChild(tmp.firstChild); }
      else morphChildren(host, tmp);
    }
    inst.__schedule = function () { if (!queued) { queued = true; requestAnimationFrame(render); } };
    render();
    return { name: name, inst: inst, host: host, css: d.css };
  }

  function show(name) {
    if (!SCREENS[name] || name === 'TabBar') name = START;
    if (current && current.name === name) return;
    var next = mount(name);
    cssEl.textContent = next.css;
    var prev = current;
    current = next;
    viewport.appendChild(next.host);
    if (prev) {
      if (prev.inst.componentWillUnmount) try { prev.inst.componentWillUnmount(); } catch (e) {}
      prev.inst.__schedule = null;
      prev.host.classList.add('leaving');
      setTimeout(function () { if (prev.host.parentNode) prev.host.parentNode.removeChild(prev.host); }, 320);
    }
    if (next.inst.componentDidMount) try { next.inst.componentDidMount(); } catch (e) { console.error(e); }
    document.title = 'Verdure — ' + (LABELS[name] || name);
    var links = document.querySelectorAll('#menu a');
    for (var i = 0; i < links.length; i++) links[i].classList.toggle('on', links[i].getAttribute('data-s') === name);
  }

  function go(name) { location.hash = '/' + name; }
  function fromHash() { return (location.hash || '').replace(/^#\/?/, '') || START; }

  /* ---------- cadre & mise à l'échelle ---------- */
  function isPhone() {
    return window.matchMedia('(hover: none) and (pointer: coarse)').matches || window.innerWidth < 600;
  }
  function fit() {
    var phone = isPhone();
    document.documentElement.classList.toggle('phone', phone);
    var dev = document.getElementById('device');
    var vw = window.innerWidth, vh = window.innerHeight, s;
    if (phone) s = Math.min(vw / 393, vh / 852);
    else s = Math.min((vh - 48) / 880, (vw - (vw > 1100 ? 560 : 48)) / 421, 1);
    dev.style.transform = 'scale(' + s + ')';
  }

  function init() {
    viewport = document.getElementById('screen');
    cssEl = document.getElementById('screen-css');
    var menu = document.getElementById('menu-list');
    ORDER.forEach(function (n, i) {
      var a = document.createElement('a');
      a.href = '#/' + n; a.setAttribute('data-s', n);
      a.textContent = (i < 9 ? '0' : '') + (i + 1) + '  ' + LABELS[n];
      menu.appendChild(a);
    });
    // liens entre écrans
    viewport.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a) return;
      var href = a.getAttribute('href');
      var m = /([A-Za-z0-9_-]+)\.dc\.html/.exec(href);
      if (m) { e.preventDefault(); go(m[1]); return; }
      if (href === '#' || href.charAt(0) === '#') e.preventDefault();
    });
    // empêche la soumission des formulaires de démonstration
    viewport.addEventListener('submit', function (e) { e.preventDefault(); });
    // active les états :active sur iOS
    document.addEventListener('touchstart', function () {}, { passive: true });
    window.addEventListener('hashchange', function () { show(fromHash()); });
    window.addEventListener('resize', fit);
    fit();
    show(fromHash());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
