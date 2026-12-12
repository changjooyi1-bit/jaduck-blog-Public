/* JADUCK post extras: heart likes, share buttons and comments (Disqus) */
(function () {
  var box = document.getElementById('post-extras');
  if (!box) return;
  var canon = document.querySelector('link[rel="canonical"]');
  var url = canon ? canon.href : location.href.split('#')[0];
  var title = (document.querySelector('h1') || {}).textContent || document.title;
  var slug = location.pathname.replace(/^.*\//, '').replace(/\.html$/, '') || 'home';
  var u = encodeURIComponent(url), t = encodeURIComponent(title);
  var API = 'https://abacus.jasoncameron.dev';
  var NS = 'jaduck-co-kr', KEY = 'like-' + slug.slice(0, 55), LS = 'jaduck-liked-' + slug;

  var css = document.createElement('style');
  css.textContent =
    '.px{margin-top:52px;padding:26px 22px 8px;border-radius:18px;background:var(--surface,#fff);border:1px solid var(--line,#e7e5e0)}' +
    '.px-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px 24px;padding-bottom:22px;border-bottom:1px solid var(--line,#e7e5e0)}' +
    '.px-q{font-size:1.05rem;font-weight:700;margin:0 0 10px}' +
    '.px-heart{display:inline-flex;align-items:center;gap:10px;font:inherit;font-weight:700;font-size:1rem;color:#d6336c;' +
    'background:#fff0f4;border:1.5px solid #f6c3d3;border-radius:999px;padding:10px 20px 10px 14px;cursor:pointer;transition:background .15s,border-color .15s}' +
    '.px-heart svg{width:26px;height:26px;fill:none;stroke:#d6336c;stroke-width:2;transition:transform .25s cubic-bezier(.3,1.6,.5,1)}' +
    '.px-heart:hover{border-color:#d6336c}' +
    '.px-heart[aria-pressed="true"]{background:#d6336c;border-color:#d6336c;color:#fff}' +
    '.px-heart[aria-pressed="true"] svg{fill:#fff;stroke:#fff}' +
    '.px-heart.pop svg{transform:scale(1.35)}' +
    '.px-heart .n{font-variant-numeric:tabular-nums;min-width:1ch}' +
    '.px-sharewrap{display:flex;flex-direction:column;gap:10px}' +
    '.px-sharewrap .lab{font-size:.85rem;color:var(--muted,#78716c);margin:0}' +
    '.px-icons{display:flex;gap:10px;align-items:center}' +
    '.px-i{width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;border:0;cursor:pointer;' +
    'font:700 1rem/1 system-ui,sans-serif;color:#fff;text-decoration:none;transition:transform .15s}' +
    '.px-i:hover{transform:translateY(-2px)}' +
    '.px-i svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '.px-i.share{background:var(--accent,#4f7c6a)}.px-i.copy{background:var(--ink,#1c1917)}' +
    '.px-i.naver{background:#03c75a}.px-i.fb{background:#1877f2;font-family:Georgia,serif;font-size:1.25rem}.px-i.x{background:#000}' +
    '.px-msg{font-size:.85rem;color:var(--accent,#4f7c6a);min-height:1.3em;margin:10px 0 0}' +
    '.px-c{font-size:1.05rem;font-weight:700;margin:22px 0 4px}' +
    '#disqus_thread{min-height:240px}' +
    '@media(prefers-reduced-motion:reduce){.px-heart svg,.px-i{transition:none}}' +
    '@media(prefers-color-scheme:dark){.px-heart{background:#3a1a25;border-color:#6b2c40;color:#ff8fb1}.px-heart svg{stroke:#ff8fb1}}';
  document.head.appendChild(css);

  var heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5l-1.45-1.32C5.4 14.36 2 11.28 2 7.5 2 4.42 4.42 2 7.5 2c1.74 0 3.41.81 4.5 2.09C13.09 2.81 14.76 2 16.5 2 19.58 2 22 4.42 22 7.5c0 3.78-3.4 6.86-8.55 11.54L12 20.5z"/></svg>';
  var shareIco = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
  var linkIco = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1 1"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1-1"/></svg>';

  box.className = 'px';
  box.innerHTML =
    '<div class="px-top">' +
      '<div><p class="px-q">War dieser Beitrag hilfreich?</p>' +
      '<button type="button" class="px-heart" aria-pressed="false">' + heart + '<span>Gefällt mir</span><span class="n"></span></button></div>' +
      '<div class="px-sharewrap"><p class="lab">Mit Freunden teilen</p><div class="px-icons">' +
        '<button type="button" class="px-i share" aria-label="Teilen">' + shareIco + '</button>' +
        '<button type="button" class="px-i copy" aria-label="Link kopieren">' + linkIco + '</button>' +
        '<a class="px-i naver" aria-label="Auf Naver teilen" href="https://share.naver.com/web/shareView?url=' + u + '&title=' + t + '" target="_blank" rel="noopener">N</a>' +
        '<a class="px-i fb" aria-label="Auf Facebook teilen" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '" target="_blank" rel="noopener">f</a>' +
        '<a class="px-i x" aria-label="Auf X teilen" href="https://twitter.com/intent/tweet?url=' + u + '&text=' + t + '" target="_blank" rel="noopener">X</a>' +
      '</div></div>' +
    '</div>' +
    '<p class="px-msg" role="status"></p>' +
    '<p class="px-c">Kommentare</p>' +
    '<div id="disqus_thread"></div>';

  var msg = box.querySelector('.px-msg');
  function say(s) { msg.textContent = s; clearTimeout(say.t); say.t = setTimeout(function () { msg.textContent = ''; }, 3000); }

  /* likes */
  var hb = box.querySelector('.px-heart'), num = hb.querySelector('.n');
  var liked = false;
  try { liked = localStorage.getItem(LS) === '1'; } catch (e) {}
  function paint(n) { hb.setAttribute('aria-pressed', String(liked)); if (typeof n === 'number') num.textContent = n; }
  paint();
  fetch(API + '/get/' + NS + '/' + KEY).then(function (r) { return r.ok ? r.json() : { value: 0 }; })
    .then(function (d) { paint(d.value || 0); }).catch(function () {});
  hb.addEventListener('click', function () {
    hb.classList.add('pop'); setTimeout(function () { hb.classList.remove('pop'); }, 250);
    if (liked) { say('Du hast schon auf „Gefällt mir“ geklickt. Danke dir!'); return; }
    liked = true; try { localStorage.setItem(LS, '1'); } catch (e) {}
    var cur = parseInt(num.textContent, 10) || 0; paint(cur + 1);
    fetch(API + '/hit/' + NS + '/' + KEY).then(function (r) { return r.json(); })
      .then(function (d) { if (d && typeof d.value === 'number') paint(d.value); }).catch(function () {});
    say('Danke für dein „Gefällt mir“!');
  });

  /* share */
  function copy() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { say('Der Link wurde kopiert.'); }, function () { prompt('Kopiere diesen Link', url); });
    } else { prompt('Kopiere diesen Link', url); }
  }
  box.querySelector('.px-i.copy').addEventListener('click', copy);
  box.querySelector('.px-i.share').addEventListener('click', function () {
    if (navigator.share) { navigator.share({ title: title, url: url }).catch(function () {}); }
    else { copy(); }
  });

  /* comments */
  window.disqus_config = function () {
    this.page.url = url;
    this.page.identifier = 'post-' + slug;
    this.page.title = title;
    this.language = 'ko';
  };
  var loaded = false;
  function load() {
    if (loaded) return; loaded = true;
    var s = document.createElement('script');
    s.src = 'https://jaduck.disqus.com/embed.js';
    s.setAttribute('data-timestamp', +new Date());
    document.body.appendChild(s);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '600px' });
    io.observe(box);
  } else { load(); }
})();
