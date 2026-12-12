/* JADUCK 여행 동선 애니메이션 지도
   필요: d3 v7, topojson-client v3, 페이지 안의 <div id="routeMap" data-base="">  */
(function () {
  const root = document.getElementById('routeMap');
  if (!root || !window.d3 || !window.topojson) return;
  const base = root.dataset.base || '';
  const SOURCES = [base + 'assets/countries-50m.json', 'https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json'];

  // 도시: [경도, 위도, 이름, 라벨 dx, 라벨 dy, 정렬, 세계지도에서 라벨 표시]
  const C = {
    icn: [126.44, 37.46, 'Incheon', 10, 4, 'start', 1],
    pvg: [121.80, 31.14, 'Shanghai', -10, 12, 'end', 1],
    fra: [8.68, 50.11, 'Frankfurt', 10, -10, 'start', 1],
    mai: [8.27, 49.99, 'Mainz', -10, 4, 'end', 0],
    hei: [8.69, 49.40, 'Heidelberg', 10, 16, 'start', 0],
    cgn: [6.96, 50.94, 'Köln', -10, -6, 'end', 0],
    bru: [4.35, 50.85, 'Brüssel', 0, -14, 'middle', 0],
    par: [2.35, 48.86, 'Paris', 0, 22, 'middle', 0],
    lon: [-0.13, 51.51, 'London', 0, -14, 'middle', 1]
  };
  // 구간: [출발, 도착, 종류, 아이콘·수단, 구간 이름, 걸리는 시간]
  const LEGS = [
    ['icn', 'pvg', 'plane', '✈ China Eastern Airlines', 'Incheon → Shanghai', '2 Std. 40 Min.'],
    ['pvg', 'fra', 'plane', '✈ China Eastern Airlines', 'Shanghai → Frankfurt', '12 Std.'],
    ['fra', 'mai', 'train', '🚆 S-Bahn', 'Flughafen Frankfurt → Mainz', 'ca. 30 Min.'],
    ['mai', 'hei', 'train', '🚆 IC', 'Mainz → Heidelberg', 'ca. 1 Std.'],
    ['hei', 'cgn', 'train', '🚆 IC', 'Heidelberg → Köln', 'ca. 2 Std.'],
    ['cgn', 'bru', 'train', '🚄 ICE', 'Köln → Brüssel', 'ca. 2 Std. 15 Min.'],
    ['bru', 'par', 'train', '🚄 Eurostar', 'Brüssel → Paris', '1 Std. 22 Min.'],
    ['par', 'lon', 'train', '🚄 Eurostar (Eurotunnel)', 'Paris → London', '2 Std. 33 Min.'],
    ['lon', 'pvg', 'back', '✈ China Eastern Airlines', 'London Heathrow → Shanghai', '11 Std. 15 Min.'],
    ['pvg', 'icn', 'back', '✈ China Eastern Airlines', 'Shanghai → Incheon', '2 Std. 5 Min.']
  ];
  // 다음 구간을 타기 전에 머무는 곳: 구간 번호 → 안내 문구
  const LAYOVER = {
    1: '⏳ Zwischenstopp in Shanghai · 6 Std. 45 Min. Wartezeit am Flughafen',
    5: '⛪ Stopover in Köln · ca. 3 Std. · Gepäck abgeben und den Kölner Dom besichtigen',
    9: '⏳ Zwischenstopp in Shanghai · 2 Std. 40 Min. Wartezeit am Flughafen'
  };
  const VISITED = new Set(['410', '276', '056', '250', '826']);
  const ll = k => [C[k][0], C[k][1]];

  const css = `
  .rm{--sea:#e6eef5;--land:#f6f3ec;--edge:#cfc7b8;--visit:#fbe7a1;--route:#E4572E;--ink:#1F3A5F;--halo:#fff;position:relative;border-radius:16px;overflow:hidden;background:var(--sea);border:1px solid rgba(0,0,0,.06)}
  @media (prefers-color-scheme:dark){.rm{--sea:#142231;--land:#26313d;--edge:#3b4856;--visit:#4a4426;--ink:#f1e7c8;--halo:#142231}}
  :root[data-theme=light] .rm{--sea:#e6eef5;--land:#f6f3ec;--edge:#cfc7b8;--visit:#fbe7a1;--ink:#1F3A5F;--halo:#fff}
  :root[data-theme=dark] .rm{--sea:#142231;--land:#26313d;--edge:#3b4856;--visit:#4a4426;--ink:#f1e7c8;--halo:#142231}
  .rm svg{display:block;width:100%;height:100%}
  .rm .land{fill:var(--land);stroke:var(--edge);stroke-width:.6}
  .rm .land.v{fill:var(--visit)}
  .rm .leg{fill:none;stroke:var(--route);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
  .rm .leg.plane,.rm .leg.back{stroke-dasharray:2 7}
  .rm .leg.back{stroke:#2f6db3}
  .rm .dot{fill:var(--ink);stroke:var(--halo);stroke-width:2}
  .rm .lbl{font:700 13px/1 "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;fill:var(--ink);paint-order:stroke;stroke:var(--halo);stroke-width:4px;stroke-linejoin:round;opacity:0;transition:opacity .4s}
  .rm .lbl.on{opacity:1}
  .rm .pulse{fill:none;stroke:#E4572E;stroke-width:3}
  .rm-cap{position:absolute;left:12px;top:12px;background:rgba(31,58,95,.92);color:#fff;border-radius:999px;padding:6px 14px;font:600 13px/1.4 "Pretendard","Apple SD Gothic Neo","Malgun Gothic",sans-serif;max-width:calc(100% - 24px)}
  .rm-btn{position:absolute;right:12px;bottom:12px;min-height:40px;padding:0 14px;border-radius:999px;border:0;background:#1F3A5F;color:#fff;font:600 13px/1 "Pretendard","Apple SD Gothic Neo",sans-serif;cursor:pointer}
  .rm-btn:focus-visible{outline:3px solid #F4D35E;outline-offset:2px}
  .rm-legs{list-style:none;display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0;padding:0}
  @media (max-width:560px){.rm-legs{flex-wrap:nowrap;overflow-x:auto;padding-bottom:6px}.rm-legs li{flex:none}}
  .rm-legs li{font-size:13px;padding:6px 12px;border-radius:999px;border:1px solid rgba(0,0,0,.1);opacity:.55;transition:opacity .3s,background .3s}
  .rm-legs li.on{opacity:1;background:rgba(244,211,94,.35)}
  .rm-legs li.done{opacity:.9}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  root.innerHTML = '';
  const box = document.createElement('div'); box.className = 'rm'; root.appendChild(box);
  const cap = document.createElement('div'); cap.className = 'rm-cap'; cap.textContent = 'Karte wird geladen…'; box.appendChild(cap);
  const btn = document.createElement('button'); btn.className = 'rm-btn'; btn.type = 'button'; btn.textContent = '▶ Nochmal ansehen'; box.appendChild(btn);
  const list = document.createElement('ol'); list.className = 'rm-legs'; root.appendChild(list);
  LEGS.forEach(l => { const li = document.createElement('li'); li.textContent = l[3].split(' ')[0] + ' ' + l[4] + ' · ' + l[5]; li.title = l[3]; list.appendChild(li); });

  const svg = d3.select(box).insert('svg', ':first-child').attr('role', 'img').attr('aria-label', 'Karte der Reiseroute: von Incheon über Shanghai nach Frankfurt, Mainz, Heidelberg, Köln, Brüssel, Paris und London, dann über Shanghai zurück nach Incheon');
  const gLand = svg.append('g'), gLeg = svg.append('g'), gDot = svg.append('g'), gLbl = svg.append('g'), gMk = svg.append('g');
  const proj = d3.geoMercator(), path = d3.geoPath(proj);
  let W = 0, H = 0, s0 = 1, t0 = [0, 0], view = null, WORLD, EUROPE, countries = null, landSel = null;

  const plane = gMk.append('path').attr('d', 'M0,-11 L2.6,-3 L11,2 L11,4.2 L2.6,1.8 L2.2,8 L5,10 L5,11.6 L0,10.4 L-5,11.6 L-5,10 L-2.2,8 L-2.6,1.8 L-11,4.2 L-11,2 L-2.6,-3 Z').attr('fill', '#1F3A5F').attr('stroke', '#fff').attr('stroke-width', 1.2).style('display', 'none');
  svg.append('defs').append('clipPath').attr('id', 'rmDuckClip').append('circle').attr('r', 20);
  const duck = gMk.append('g').style('display', 'none');
  duck.append('circle').attr('r', 22).attr('fill', '#fff');
  duck.append('image').attr('href', base + 'assets/jaduck-profile.png').attr('width', 40).attr('height', 40).attr('x', -20).attr('y', -20).attr('clip-path', 'url(#rmDuckClip)');

  const pulse = gMk.insert('circle', ':first-child').attr('class', 'pulse').attr('r', 8).style('display', 'none');
  pulse.append('animate').attr('attributeName', 'r').attr('values', '6;26').attr('dur', '1.2s').attr('repeatCount', 'indefinite');
  pulse.append('animate').attr('attributeName', 'opacity').attr('values', '1;0').attr('dur', '1.2s').attr('repeatCount', 'indefinite');
  async function stop(i, me, ms) {
    const p = pt(LEGS[i][0]); pulse.attr('cx', p[0]).attr('cy', p[1]).style('display', null);
    cap.textContent = LAYOVER[i]; await wait(ms); pulse.style('display', 'none'); return me === run;
  }

  function size() {
    W = box.clientWidth; H = Math.max(300, Math.min(520, Math.round(W * 0.62)));
    box.style.height = H + 'px'; svg.attr('viewBox', `0 0 ${W} ${H}`);
    proj.scale(1).translate([0, 0]);
    proj.fitExtent([[24, 48], [W - 24, H - 24]], { type: 'MultiPoint', coordinates: [[-8, 27], [134, 61]] });
    s0 = proj.scale(); t0 = proj.translate();
    const narrow = W < 560;
    const p0 = proj([-2.6, 53.4]), p1 = proj([11.2, 47.9]);
    WORLD = [W / 2, H / 2, W];
    const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
    EUROPE = [(p0[0] + p1[0]) / 2 + (narrow ? dx * .04 : 0), (p0[1] + p1[1]) / 2, Math.max(dx * (narrow ? 1.3 : 1.12), dy * 1.2 * W / H)];
  }
  function setView(v) {
    view = v; const k = W / v[2];
    proj.scale(s0 * k).translate([(t0[0] - v[0]) * k + W / 2, (t0[1] - v[1]) * k + H / 2]);
  }
  function drawLand() { if (landSel) landSel.attr('d', path); }
  function pt(k) { return proj(ll(k)); }

  // 진행 상태
  let legT = LEGS.map(() => 0), reached = new Set();
  function legCoords(i, t) {
    const [a, b, mode] = LEGS[i];
    if (t <= 0) return [ll(a)];
    const fly = mode !== 'train';
    const f = fly ? d3.geoInterpolate(ll(a), ll(b)) : (u => [ll(a)[0] + (ll(b)[0] - ll(a)[0]) * u, ll(a)[1] + (ll(b)[1] - ll(a)[1]) * u]);
    const n = fly ? 80 : 12, out = [];
    for (let j = 0; j <= n; j++) { const u = (j / n) * t; out.push(f(u)); }
    return out;
  }
  function drawOverlay(activeIdx) {
    const legs = gLeg.selectAll('path').data(LEGS);
    legs.enter().append('path').merge(legs)
      .attr('class', d => 'leg ' + d[2])
      .attr('d', (d, i) => { const c = legCoords(i, legT[i]); return c.length > 1 ? d3.line()(c.map(p => proj(p))) : null; });
    const keys = Object.keys(C).filter(k => reached.has(k));
    const dots = gDot.selectAll('circle').data(keys, d => d);
    dots.exit().remove();
    dots.enter().append('circle').attr('class', 'dot').attr('r', 5).merge(dots).attr('cx', k => pt(k)[0]).attr('cy', k => pt(k)[1]);
    const lbl = gLbl.selectAll('text').data(Object.keys(C), d => d);
    lbl.enter().append('text').attr('class', 'lbl').text(k => C[k][2]).merge(lbl)
      .attr('x', k => pt(k)[0] + C[k][3]).attr('y', k => pt(k)[1] + C[k][4]).attr('text-anchor', k => C[k][5])
      .classed('on', k => reached.has(k) && (view === WORLD ? C[k][6] === 1 : !['icn', 'pvg'].includes(k)));
    list.querySelectorAll('li').forEach((li, i) => { li.classList.toggle('on', i === activeIdx); li.classList.toggle('done', legT[i] >= 1 && i !== activeIdx); });
    if (activeIdx >= 0 && legT[activeIdx] > 0 && legT[activeIdx] < 1) {
      const c = legCoords(activeIdx, legT[activeIdx]), p = proj(c[c.length - 1]), q = proj(c[Math.max(0, c.length - 2)]);
      if (LEGS[activeIdx][2] !== 'train') {
        const ang = Math.atan2(p[1] - q[1], p[0] - q[0]) * 180 / Math.PI + 90;
        plane.style('display', null).attr('transform', `translate(${p[0]},${p[1]}) rotate(${ang})`); duck.style('display', 'none');
      } else { duck.style('display', null).attr('transform', `translate(${p[0]},${p[1] - 14})`); plane.style('display', 'none'); }
    } else { plane.style('display', 'none'); duck.style('display', 'none'); }
  }

  const ease = d3.easeCubicInOut;
  function tween(ms, fn) {
    return new Promise(res => {
      const t0 = performance.now();
      function step(now) { if (run !== myRun) return res(); const u = Math.min(1, (now - t0) / ms); fn(ease(u)); u < 1 ? requestAnimationFrame(step) : res(); }
      const myRun = run; requestAnimationFrame(step);
    });
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let run = 0, playing = false;

  const capText = i => LEGS[i][3] + ' · ' + LEGS[i][4] + ' · ' + LEGS[i][5];
  function finalState() {
    legT = LEGS.map(() => 1); reached = new Set(Object.keys(C));
    setView(WORLD); drawLand(); drawOverlay(-1);
    cap.textContent = 'Incheon → Shanghai → Frankfurt → … → London → Shanghai → Incheon';
  }
  async function leg(i, me, ms) {
    cap.textContent = capText(i);
    await tween(ms, u => { legT[i] = u; drawOverlay(i); }); if (me !== run) return false;
    reached.add(LEGS[i][1]); drawOverlay(i);
    return true;
  }
  async function play() {
    const me = ++run;
    legT = LEGS.map(() => 0); reached = new Set(['icn']);
    setView(WORLD); drawLand(); drawOverlay(-1);
    cap.textContent = 'Los geht\'s! Flughafen Incheon, Terminal 1';
    await wait(800); if (me !== run) return;
    if (!await leg(0, me, 1300)) return;
    if (!await stop(1, me, 1500)) return;
    if (!await leg(1, me, 4000)) return;
    cap.textContent = 'Angekommen in Frankfurt! Ab jetzt reisen wir mit dem Zug';
    const zin = d3.interpolateZoom(WORLD, EUROPE);
    await tween(2000, u => { setView(zin(u)); drawLand(); drawOverlay(-1); }); if (me !== run) return;
    setView(EUROPE);
    for (let i = 2; i <= 7; i++) {
      if (LAYOVER[i] && !await stop(i, me, 2200)) return;
      if (!await leg(i, me, 1500)) return;
      await wait(500); if (me !== run) return;
    }
    cap.textContent = 'Das neue Jahr in London begrüßt – und jetzt geht\'s nach Hause!';
    await wait(900); if (me !== run) return;
    const zout = d3.interpolateZoom(EUROPE, WORLD);
    await tween(2000, u => { setView(zout(u)); drawLand(); drawOverlay(-1); }); if (me !== run) return;
    setView(WORLD);
    if (!await leg(8, me, 4000)) return;
    if (!await stop(9, me, 1500)) return;
    if (!await leg(9, me, 1300)) return;
    drawOverlay(-1);
    cap.textContent = 'Angekommen in Incheon! 13 Tage, 4 Länder – unsere Reise ist zu Ende 🎉';
  }

  btn.addEventListener('click', () => { if (reduce) { finalState(); return; } play(); });
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  (async function load() {
    for (const u of SOURCES) {
      try { const r = await fetch(u); if (!r.ok) continue; const topo = await r.json(); countries = topojson.feature(topo, topo.objects.countries).features; break; } catch (e) { /* 다음 소스 */ }
    }
    if (!countries) { cap.textContent = 'Die Karte konnte nicht geladen werden. Bitte lade die Seite neu.'; return; }
    size();
    landSel = gLand.selectAll('path').data(countries).enter().append('path').attr('class', d => 'land' + (VISITED.has(String(d.id).padStart(3, '0')) ? ' v' : ''));
    finalState();
    if (reduce) return;
    let started = false;
    const io = new IntersectionObserver(es => { if (!started && es.some(e => e.isIntersecting)) { started = true; play(); io.disconnect(); } }, { threshold: 0.35 });
    io.observe(box);
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { const v = view === WORLD ? 'w' : 'e'; size(); setView(v === 'w' ? WORLD : EUROPE); drawLand(); drawOverlay(-1); }, 150); });
  })();
})();
