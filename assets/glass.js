/* Language switch: Korean pages at the root, English under /en/, German under /de/ (added to every page's top bar) */
(function () {
  if (window.__jaduckLang) return; window.__jaduckLang = true;
  function add() {
    var path = location.pathname;
    if (/^\/admin/.test(path)) return;
    var m = path.match(/^\/(en|de|zh)(\/|$)/), cur = m ? m[1] : 'ko', base = m ? (path.slice(3) || '/') : path;
    var host = document.querySelector('.nav .wrap') || document.querySelector('.nav');
    if (!host || host.querySelector('.jd-lang')) return;
    var box = document.createElement('div');
    box.className = 'jd-lang'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Language');
    [['ko', '한', '한국어'], ['en', 'EN', 'English'], ['de', 'DE', 'Deutsch'], ['zh', '中', '简体中文']].forEach(function (L) {
      var a = document.createElement('a');
      a.textContent = L[1]; a.title = L[2]; a.lang = L[0] === 'zh' ? 'zh-CN' : L[0]; a.hreflang = L[0] === 'zh' ? 'zh-Hans' : L[0];
      a.href = (L[0] === 'ko' ? '' : '/' + L[0]) + (base === '/' && L[0] !== 'ko' ? '/' : base) + location.hash;
      if (L[0] === cur) { a.className = 'on'; a.setAttribute('aria-current', 'true'); }
      box.appendChild(a);
    });
    if (!host.querySelector('.nav-links,.links,.visits,.menu-btn,.nav-cta')) box.style.marginLeft = 'auto';
    var btn = host.querySelector('.menu-btn');
    if (btn) host.insertBefore(box, btn); else host.appendChild(box);
  }
  if (document.readyState !== 'loading') add(); else document.addEventListener('DOMContentLoaded', add);
})();

/* JADUCK · Liquid glass lens that follows the cursor.
   Chromium (Chrome/Edge/Whale/Samsung desktop): real refraction — an SVG displacement map bends what is under the lens,
   and a turbulence layer makes it wobble like water while it moves.
   Safari/Firefox: the same lens shape with a frosted blur instead of refraction.
   Mouse/trackpad only; touch screens and "reduce motion" are left alone. */
(function () {
  if (window.__jaduckLens) return; window.__jaduckLens = true;
  var mm = window.matchMedia ? function (q) { return matchMedia(q).matches; } : function () { return false; };
  if (!mm('(pointer: fine)') || mm('(prefers-reduced-motion: reduce)')) return;

  var S = 80;                                   // lens diameter (px)
  var ua = navigator.userAgent;
  var blink = !!window.chrome && !/Firefox|FxiOS|CriOS|iP(hone|ad|od)/.test(ua);

  // displacement map: neutral grey outside, a convex lens inside (gentle magnify in the middle, strong bend at the rim)
  function lensMap(size) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), img = g.createImageData(size, size), d = img.data, r = size / 2;
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
      var nx = (x + .5 - r) / r, ny = (y + .5 - r) / r, q = Math.sqrt(nx * nx + ny * ny), i = (y * size + x) * 4, ox = 0, oy = 0;
      if (q < 1 && q > 0) {
        var f = .10 * q + .90 * Math.pow(q, 6);        // how far to pull the sample toward the centre
        ox = -nx / q * f; oy = -ny / q * f;
      }
      d[i] = 128 + 127 * ox; d[i + 1] = 128 + 127 * oy; d[i + 2] = 128; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c.toDataURL();
  }

  var NS = 'http://www.w3.org/2000/svg', wob, turb;
  if (blink) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
    svg.innerHTML =
      '<filter id="jd-lens" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" result="noise"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G" result="wob"/>' +
      '<feImage href="' + lensMap(S) + '" x="0" y="0" width="' + S + '" height="' + S + '" preserveAspectRatio="none" result="map"/>' +
      '<feDisplacementMap in="wob" in2="map" scale="26" xChannelSelector="R" yChannelSelector="G"/>' +
      '</filter>';
    document.body.appendChild(svg);
    turb = svg.querySelector('feTurbulence');
    wob = svg.querySelectorAll('feDisplacementMap')[0];
  }


  /* ---- lens rim on images inside post cards: the edges bend inward like looking through thick glass (Chromium) ---- */
  if (blink) {
    var rimCache = {}, rimSvg = svg;
    function rimMap(w, h, rad, band) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        // signed distance to the rounded rectangle edge, and the outward normal
        var px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - (w / 2 - rad), qy = Math.abs(py) - (h / 2 - rad);
        var ax = Math.max(qx, 0), ay = Math.max(qy, 0), out = Math.hypot(ax, ay), dist = rad - (out + Math.min(Math.max(qx, qy), 0));
        var nx, ny;
        if (qx > 0 && qy > 0) { nx = ax / (out || 1); ny = ay / (out || 1); } else if (qx > qy) { nx = 1; ny = 0; } else { nx = 0; ny = 1; }
        nx *= Math.sign(px) || 1; ny *= Math.sign(py) || 1;
        var k = dist < band ? Math.pow(1 - Math.max(dist, 0) / band, 2) : 0, i = (y * w + x) * 4;
        d[i] = 128 - 127 * nx * k; d[i + 1] = 128 - 127 * ny * k; d[i + 2] = 128; d[i + 3] = 255;
      }
      g.putImageData(img, 0, 0); return c.toDataURL();
    }
    function rimFilter(w, h, rad) {
      var key = w + 'x' + h + 'r' + rad; if (rimCache[key]) return rimCache[key];
      var id = 'jd-rim-' + key, band = Math.max(6, Math.min(16, Math.round(Math.min(w, h) * .14)));
      var f = document.createElementNS(NS, 'filter');
      f.setAttribute('id', id); f.setAttribute('x', '0'); f.setAttribute('y', '0'); f.setAttribute('width', '100%'); f.setAttribute('height', '100%');
      f.setAttribute('color-interpolation-filters', 'sRGB');
      f.innerHTML = '<feImage href="' + rimMap(w, h, rad, band) + '" x="0" y="0" width="' + w + '" height="' + h + '" preserveAspectRatio="none" result="m"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="m" scale="' + (band * 2.4).toFixed(0) + '" xChannelSelector="R" yChannelSelector="G"/>';
      rimSvg.appendChild(f); return (rimCache[key] = id);
    }
    function rimAll() {
      var els = document.querySelectorAll('.fcard img,.row img,.art img,.hero-art img,.featured-cover');
      for (var j = 0; j < els.length; j++) {
        var el = els[j], r = el.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
        if (w < 40 || h < 30 || w > 1400) continue;
        var rad = Math.round(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 10);
        rad = Math.min(rad, Math.floor(Math.min(w, h) / 2));
        el.style.filter = 'url(#' + rimFilter(w, h, rad) + ')';
        el.style.clipPath = 'inset(0 round ' + rad + 'px)';   // keep the rounded corners after the bend
      }
    }
    var rimT; function rimSoon() { clearTimeout(rimT); rimT = setTimeout(rimAll, 150); }
    if (document.readyState === 'complete') rimAll(); else window.addEventListener('load', rimAll);
    window.addEventListener('resize', rimSoon);
  }

  var lens = document.createElement('div');
  lens.className = 'jd-lens' + (blink ? ' refract' : '');
  lens.setAttribute('aria-hidden', 'true');
  lens.style.width = lens.style.height = S + 'px';
  document.body.appendChild(lens);

  var tx = -999, ty = -999, x = tx, y = ty, vx = 0, vy = 0, shown = false, grow = 1, growT = 1, t0 = performance.now(), raf = 0;
  function tick(now) {
    var nx = x + (tx - x) * .2, ny = y + (ty - y) * .2;
    vx = vx * .6 + (nx - x) * .4; vy = vy * .6 + (ny - y) * .4; x = nx; y = ny;
    grow += (growT - grow) * .18;
    var sp = Math.min(Math.hypot(vx, vy), 40), st = sp / 40 * .22, ang = Math.atan2(vy, vx) * 180 / Math.PI;
    // position with left/top: the refraction map is laid out in the lens's own box, which a translate would leave behind
    lens.style.left = (x - S / 2).toFixed(1) + 'px'; lens.style.top = (y - S / 2).toFixed(1) + 'px';
    lens.style.transform = 'rotate(' + ang + 'deg) scale(' + (grow * (1 + st)).toFixed(3) + ',' + (grow * (1 - st * .7)).toFixed(3) + ') rotate(' + (-ang) + 'deg)';
    if (wob) {
      var t = (now - t0) / 1000;
      wob.setAttribute('scale', (4 + sp * .9).toFixed(1));                 // calm ripple at rest, more wobble while moving
      turb.setAttribute('baseFrequency', (0.016 + 0.004 * Math.sin(t * 1.7)).toFixed(4) + ' ' + (0.02 + 0.004 * Math.cos(t * 1.3)).toFixed(4));
    }
    raf = shown || sp > .05 ? requestAnimationFrame(tick) : 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(tick); }

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    tx = e.clientX; ty = e.clientY;
    if (!shown) { shown = true; x = tx; y = ty; lens.classList.add('on'); }
    var a = e.target && e.target.closest && e.target.closest('a,button,.stop,[role=button]');
    growT = a ? 1.18 : 1; kick();
  }, { passive: true });
  document.addEventListener('pointerdown', function () { growT = .86; kick(); }, { passive: true });
  document.addEventListener('pointerup', function () { growT = 1; kick(); }, { passive: true });
  document.addEventListener('mouseout', function (e) { if (!e.relatedTarget) { shown = false; lens.classList.remove('on'); } });
  window.addEventListener('blur', function () { shown = false; lens.classList.remove('on'); });
})();
