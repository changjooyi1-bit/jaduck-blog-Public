/* JADUCK post extras: share buttons, likes (Disqus reactions) and comments (Disqus) */
(function () {
  var box = document.getElementById('post-extras');
  if (!box) return;
  var canon = document.querySelector('link[rel="canonical"]');
  var url = canon ? canon.href : location.href.split('#')[0];
  var title = (document.querySelector('h1') || {}).textContent || document.title;
  var slug = location.pathname.replace(/^.*\//, '').replace(/\.html$/, '') || 'home';
  var u = encodeURIComponent(url), t = encodeURIComponent(title);

  var css = document.createElement('style');
  css.textContent =
    '.px{margin-top:48px;padding-top:28px;border-top:1px solid var(--line,#e7e5e0)}' +
    '.px h2{font-size:1.15rem;margin:0 0 6px}' +
    '.px .px-lead{color:var(--muted,#78716c);font-size:.92rem;margin:0 0 14px}' +
    '.px-share{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}' +
    '.px-share a,.px-share button{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:.9rem;font-weight:600;' +
    'padding:9px 14px;border-radius:999px;border:1.5px solid var(--line,#e7e5e0);background:var(--surface,#fff);color:var(--ink,#1c1917);text-decoration:none;cursor:pointer}' +
    '.px-share .px-like{background:var(--accent,#4f7c6a);border-color:var(--accent,#4f7c6a);color:#fff}' +
    '.px-share a:hover,.px-share button:hover{border-color:var(--accent,#4f7c6a)}' +
    '.px-msg{font-size:.85rem;color:var(--accent,#4f7c6a);min-height:1.2em;margin:0 0 18px}' +
    '#disqus_thread{min-height:260px}';
  document.head.appendChild(css);

  box.className = 'px';
  box.innerHTML =
    '<h2>이 글이 도움이 됐나요?</h2>' +
    '<p class="px-lead">아래 👍 Upvote를 누르면 좋아요가 쌓여요. 궁금한 점은 댓글로 남겨 주세요. 로그인 없이 손님으로도 쓸 수 있어요.</p>' +
    '<div class="px-share">' +
    '<button type="button" class="px-like">👍 좋아요</button>' +
    '<button type="button" class="px-native">공유하기</button>' +
    '<button type="button" class="px-copy">링크 복사</button>' +
    '<a href="https://share.naver.com/web/shareView?url=' + u + '&title=' + t + '" target="_blank" rel="noopener">네이버</a>' +
    '<a href="https://www.facebook.com/sharer/sharer.php?u=' + u + '" target="_blank" rel="noopener">페이스북</a>' +
    '<a href="https://twitter.com/intent/tweet?url=' + u + '&text=' + t + '" target="_blank" rel="noopener">X</a>' +
    '</div>' +
    '<p class="px-msg" role="status"></p>' +
    '<div id="disqus_thread"></div>';

  var msg = box.querySelector('.px-msg');
  function say(s) { msg.textContent = s; setTimeout(function () { msg.textContent = ''; }, 3000); }
  function copy() {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { say('링크를 복사했어요.'); }, function () { prompt('이 링크를 복사하세요', url); });
    } else { prompt('이 링크를 복사하세요', url); }
  }
  box.querySelector('.px-copy').addEventListener('click', copy);
  var nativeBtn = box.querySelector('.px-native');
  if (navigator.share) {
    nativeBtn.addEventListener('click', function () { navigator.share({ title: title, url: url }).catch(function () {}); });
  } else {
    nativeBtn.style.display = 'none';
  }
  box.querySelector('.px-like').addEventListener('click', function () {
    document.getElementById('disqus_thread').scrollIntoView({ behavior: 'smooth', block: 'start' });
    say('아래 반응 중 👍 Upvote를 눌러 주세요.');
  });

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
