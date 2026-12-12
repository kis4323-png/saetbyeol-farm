(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ① 인트로: 커피가 차오르면 바다가 열린다 (방문당 한 번) */
  const intro = document.getElementById('intro');
  const hero = document.getElementById('hero');
  const startHero = () => requestAnimationFrame(() => hero.classList.add('go'));
  let seen = false;
  try { seen = sessionStorage.getItem('arapapa-intro') === '1'; } catch (e) {}
  const endIntro = () => {
    intro.classList.add('fade');
    setTimeout(() => { intro.classList.add('done'); document.body.classList.remove('locked'); }, 600);
    setTimeout(startHero, 250);
    try { sessionStorage.setItem('arapapa-intro', '1'); } catch (e) {}
  };
  if (seen || reduce || new URLSearchParams(location.search).has('nointro')) {
    intro.classList.add('done');
    startHero();
  } else {
    document.body.classList.add('locked');
    requestAnimationFrame(() => intro.classList.add('play'));
    const t1 = setTimeout(() => intro.classList.add('open'), 3000);
    const t2 = setTimeout(endIntro, 4700);
    document.getElementById('introSkip').addEventListener('click', () => { clearTimeout(t1); clearTimeout(t2); endIntro(); });
  }

  /* 헤더 */
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('solid', window.scrollY > window.innerHeight * 0.6);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const toggle = document.getElementById('menuToggle'), nav = document.getElementById('nav');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open); nav.classList.toggle('open', open);
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { toggle.setAttribute('aria-expanded', false); nav.classList.remove('open'); }));

  /* 지금 영업 중 (제주 시간 기준) */
  const status = document.getElementById('openStatus');
  const renderStatus = () => {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Seoul' }));
    const m = now.getHours() * 60 + now.getMinutes();
    const open = 10 * 60, last = 18 * 60 + 30, close = 19 * 60;
    let text, closed = false;
    if (m < open) { text = `오늘 10:00 오픈`; closed = true; }
    else if (m < last) { const left = last - m; text = left <= 60 ? `영업 중 · 라스트 오더까지 ${left}분` : '지금 영업 중 · ~19:00'; }
    else if (m < close) { text = '라스트 오더 마감 · 19:00 종료'; closed = true; }
    else { text = '영업 종료 · 내일 10:00 오픈'; closed = true; }
    status.innerHTML = `<i></i>${text}`;
    status.classList.toggle('closed', closed);
  };
  renderStatus(); setInterval(renderStatus, 60000);

  /* 히어로 슬라이드: 빵과 배경색이 함께 바뀜 */
  const slides = [...hero.querySelectorAll('.slide')];
  const bars = [...hero.querySelectorAll('.hc-bar')];
  hero.querySelectorAll('.hero-word[data-word]').forEach(el => {
    const dot = el.querySelector('.dot');
    el.setAttribute('aria-label', el.dataset.word + '.');
    el.innerHTML = [...el.dataset.word].map((c, i) => `<span class="w" style="--i:${i}" aria-hidden="true">${c}</span>`).join('');
    if (dot) { dot.classList.add('w'); dot.style.setProperty('--i', el.dataset.word.length); dot.setAttribute('aria-hidden', 'true'); el.appendChild(dot); }
  });
  let cur = 0, leaveTimer = 0;
  const show = n => {
    n = (n + slides.length) % slides.length;
    if (n === cur) return;
    const prev = slides[cur], next = slides[n];
    clearTimeout(leaveTimer);
    slides.forEach(s => s.classList.remove('is-leaving'));
    prev.classList.remove('is-active'); prev.classList.add('is-leaving');
    next.classList.add('is-active');
    leaveTimer = setTimeout(() => prev.classList.remove('is-leaving'), 800);
    hero.style.setProperty('--bgc', next.dataset.bg);
    hero.style.setProperty('--accent', next.dataset.accent);
    bars.forEach((b, i) => { b.classList.toggle('is-active', i === n); b.setAttribute('aria-selected', i === n); });
    cur = n;
  };
  bars.forEach((b, i) => b.addEventListener('click', () => show(i)));
  document.getElementById('heroPrev').addEventListener('click', () => show(cur - 1));
  document.getElementById('heroNext').addEventListener('click', () => show(cur + 1));
  /* 진행 막대가 다 차면 다음 빵으로 */
  bars.forEach(b => b.querySelector('i').addEventListener('animationend', () => { if (b.classList.contains('is-active')) show(cur + 1); }));
  hero.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hero.classList.add('paused'); });
  hero.addEventListener('pointerleave', () => hero.classList.remove('paused'));
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea,select')) return;
    const r = hero.getBoundingClientRect();
    if (r.bottom < window.innerHeight * 0.4) return;
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });
  /* 휴대폰: 옆으로 밀어서 넘기기 */
  let sx = null, sy = 0;
  hero.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  hero.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) show(cur + (dx < 0 ? 1 : -1));
    sx = null;
  }, { passive: true });

  /* 히어로: 마우스를 따라 빵이 살짝 움직임 */
  if (!reduce && window.matchMedia('(pointer: fine)').matches) {
    let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0;
    const tick = () => {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      hero.style.setProperty('--px', cx.toFixed(3)); hero.style.setProperty('--py', cy.toFixed(3));
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(tick) : 0;
    };
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    hero.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(tick); });
  }

  /* 스크롤 등장 */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* 메뉴 탭 */
  const tabs = document.querySelectorAll('.tabs button');
  tabs.forEach(b => b.addEventListener('click', () => {
    tabs.forEach(t => t.setAttribute('aria-selected', t === b));
    document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.dataset.panel === b.dataset.tab));
  }));

  /* ⑥ 창문 너머로 나가는 스크롤 */
  const win = document.getElementById('view'), frame = document.getElementById('windowFrame'), copy = document.getElementById('windowCopy');
  const onWin = () => {
    const r = win.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
    const e = 1 - Math.pow(1 - p, 2);
    const mobile = window.innerWidth < 700;
    frame.style.setProperty('--win', `${(mobile ? 26 : 22) * (1 - e)}%`);
    frame.style.setProperty('--winx', `${(mobile ? 10 : 30) * (1 - e)}%`);
    copy.style.setProperty('--wcopy', Math.max(0, (p - 0.45) / 0.4).toFixed(3));
  };
  window.addEventListener('scroll', onWin, { passive: true }); window.addEventListener('resize', onWin); onWin();

  /* 물멍: 잔잔한 파도 소리 (파일 없이 브라우저에서 생성) */
  const waveBtn = document.getElementById('waveBtn');
  let ctx, gain;
  const startWaves = () => {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); let last = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; } }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const swell = ctx.createGain(); swell.gain.value = 0.5;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.45; lfo.connect(lfoAmt).connect(swell.gain);
    gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(lp).connect(swell).connect(gain).connect(ctx.destination);
    src.start(); lfo.start();
  };
  waveBtn.addEventListener('click', () => {
    const on = waveBtn.getAttribute('aria-pressed') !== 'true';
    waveBtn.setAttribute('aria-pressed', on);
    waveBtn.title = on ? '파도 소리 끄기' : '파도 소리 켜기';
    if (!ctx) startWaves();
    ctx.resume();
    gain.gain.cancelScheduledValues(ctx.currentTime);
    gain.gain.linearRampToValueAtTime(on ? 0.35 : 0, ctx.currentTime + 1.2);
  });

  /* 공유 */
  document.getElementById('shareBtn').addEventListener('click', async () => {
    const data = { title: '북촌 아라파파', text: '북촌포구 오션뷰 베이커리 카페, 북촌 아라파파', url: location.href };
    if (navigator.share) { try { await navigator.share(data); } catch (e) {} }
    else { try { await navigator.clipboard.writeText(location.href); document.getElementById('shareBtn').textContent = '링크를 복사했어요'; } catch (e) {} }
  });
})();
