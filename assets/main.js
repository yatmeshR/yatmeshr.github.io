(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = v => Math.max(0, Math.min(1, v));

  // Name letters drop in one by one
  let n = 0;
  $$('h1 .word').forEach(w => {
    w.innerHTML = [...w.textContent].map(c => `<span class="ch" style="--i:${n++}">${c}</span>`).join('');
  });

  // Typewriter
  const roles = ['Software Developer', 'Full-Stack Developer', 'UI/UX Engineer', 'Mobile App Developer', 'API Integration Expert'];
  const tw = $('#typed');
  let r = 0, i = calm ? roles[0].length : 0, back = false;
  (function type() {
    tw.textContent = roles[r].slice(0, i);
    if (calm) return;
    let wait = back ? 40 : 80;
    if (!back && i === roles[r].length) { back = true; wait = 1800; }
    else if (back && i === 0) { back = false; r = (r + 1) % roles.length; }
    else i += back ? -1 : 1;
    setTimeout(type, wait);
  })();

  // YR.bot
  const answers = {
    projects: 'Yatmesh built tools for kitchen operations, smart lighting, finance, HR and cloud kitchen orders.',
    skills: 'The main tools are Flutter, Dart, Riverpod and Python.',
    experience: 'Yatmesh joined DITS in April 2024 after interning at Futurehire.',
    contact: 'Email Yatmesh at yatmesh2001@gmail.com.'
  };
  const bot = $('dialog');
  $('#guide').onclick = () => bot.showModal();
  $$('[data-topic]').forEach(b => b.onclick = () => {
    const key = b.dataset.topic, a = document.createElement('a');
    a.href = '#' + key; a.textContent = 'Explore ↓'; a.onclick = () => bot.close();
    $('#reply').replaceChildren(answers[key] + ' ', a);
  });

  // Reveal + count-up
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('[data-count]', e.target).forEach(el => {
      const end = +el.dataset.count, from = performance.now();
      (function step(now) {
        const k = calm ? 1 : clamp((now - from) / 1400);
        el.firstElementChild.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      })(from);
    });
    io.unobserve(e.target);
  }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));

  // 3D tilt with light following the pointer, magnetic buttons, cursor glow
  if (fine && !calm) {
    $$('.tilt').forEach(el => {
      el.addEventListener('pointermove', e => {
        const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        const max = b.width > 700 ? 4 : 11;
        el.style.setProperty('--ry', (x - .5) * max + 'deg');
        el.style.setProperty('--rx', (.5 - y) * max + 'deg');
        el.style.setProperty('--mx', x * 100 + '%');
        el.style.setProperty('--my', y * 100 + '%');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    $$('.cta, .ghost').forEach(el => {
      el.addEventListener('pointermove', e => {
        const b = el.getBoundingClientRect();
        el.style.translate = `${(e.clientX - b.left - b.width / 2) * .18}px ${(e.clientY - b.top - b.height / 2) * .3}px`;
      });
      el.addEventListener('pointerleave', () => el.style.translate = '');
    });
    const glow = $('#glow');
    addEventListener('pointermove', e => { glow.style.opacity = 1; glow.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; });
  }

  // Scroll-linked motion
  const hero = $('#hero'), intro = $('.intro'), fly = $('.flythrough'), veil = $('.veil'), hint = $('.scroll-hint'), guide = $('#guide');
  const nav = $('nav'), bar = $('#progress'), timeline = $('.timeline'), beam = $('.beam'), deck = $$('.project');
  let velocity = 0, lastY = scrollY;
  function onScroll() {
    const y = scrollY, vh = innerHeight;
    velocity += y - lastY; lastY = y;
    nav.classList.toggle('scrolled', y > hero.offsetHeight - vh * .5);
    bar.style.transform = `scaleX(${clamp(y / (document.documentElement.scrollHeight - vh))})`;

    if (!calm) {
      const p = window.heroProgress = clamp(y / (hero.offsetHeight - vh));
      intro.style.opacity = clamp(1 - p * 3.2);
      intro.style.transform = `translate3d(0,${-p * 260}px,0) scale(${1 + p * .5})`;
      intro.style.visibility = p > .33 ? 'hidden' : '';
      hint.style.opacity = clamp(1 - p * 8);
      const f = clamp((p - .42) / .25);
      fly.style.opacity = f;
      fly.style.transform = `perspective(700px) translateZ(${(f - 1) * 420}px)`;
      veil.style.opacity = clamp((p - .45) / .55);
      guide.style.visibility = p > .4 ? 'hidden' : '';
    }

    const t = timeline.getBoundingClientRect();
    beam.style.transform = `scaleY(${calm ? 1 : clamp((vh * .7 - t.top) / t.height)})`;

    // earlier project cards sink back as the next one lands on top
    deck.forEach((card, k) => {
      const next = deck[k + 1];
      if (calm || !next || getComputedStyle(card).position !== 'sticky') { card.style.transform = card.style.filter = ''; return; }
      const gap = next.getBoundingClientRect().top - card.getBoundingClientRect().top;
      const q = clamp(1 - (gap - 16) / card.offsetHeight);
      card.style.transform = `perspective(1200px) rotateX(${-q * 6}deg) scale(${1 - q * .07})`;
      card.style.filter = q ? `brightness(${1 - q * .45})` : '';
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  // Skill sphere (drag to spin)
  const sphere = $('#sphere');
  const words = ['Flutter', 'Dart', 'Riverpod', 'Python', 'PHP', 'JavaScript', 'Java', 'C', 'Flutter Web', 'REST APIs', 'WebSockets', 'Node.js', 'CodeIgniter', 'FastAPI', 'Flask', 'MySQL', 'Firebase', 'MongoDB', 'Git', 'Figma', 'Razorpay', 'DXF Rendering', 'Data Viz', 'IoT', 'Excel / PDF', 'Repository Pattern', 'Service Layers', 'Typed Models', 'UI / UX'];
  const colours = ['#fff3ce', '#ffbc79', '#ff7ac0', '#b98cff', '#7fe3ff'];
  const points = words.map((word, k) => {
    const el = document.createElement('span');
    el.textContent = word; el.style.color = colours[k % colours.length];
    sphere.append(el);
    const y = 1 - (k + .5) / words.length * 2, q = Math.sqrt(1 - y * y), a = k * 2.39996;
    return { el, x: Math.cos(a) * q, y, z: Math.sin(a) * q };
  });

  // Glass cube
  const cube = $('.cube'), cubeWrap = $('.cube-wrap');
  const spin = (el, fn) => {
    let held = null;
    el.addEventListener('pointerdown', e => { held = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (held) { fn(e.clientX - held[0], e.clientY - held[1]); held = [e.clientX, e.clientY]; } });
    el.addEventListener('pointerup', () => held = null);
    el.addEventListener('pointercancel', () => held = null);
  };
  let sx = .003, sy = .0012, cy = 30, cx = -18, cv = .35;
  spin(sphere, (dx, dy) => { sx = dx * .0012; sy = dy * .0012; });
  spin(cubeWrap, (dx, dy) => { cy += dx * .5; cx -= dy * .5; cv = dx * .08 || cv; });

  const seen = new Set();
  const vio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
  vio.observe(sphere); vio.observe(cubeWrap);

  // Floating 3D dust that streaks past when you scroll
  const dust = $('#dust'), d = dust.getContext('2d');
  let w, h;
  const size = () => { w = dust.width = innerWidth; h = dust.height = innerHeight; };
  addEventListener('resize', size); size();
  const motes = Array.from({ length: calm ? 0 : innerWidth < 740 ? 35 : 90 }, () => ({
    x: Math.random() - .5, y: Math.random() - .5, z: Math.random() * .9 + .1,
    c: Math.random() < .6 ? '255,188,121' : '190,130,255'
  }));

  function paint() {
    const R = Math.min(sphere.clientWidth * .38, sphere.clientHeight * .46);
    if (seen.has(sphere) || calm) {
      points.forEach(p => {
        const ca = Math.cos(sx), sa = Math.sin(sx), cb = Math.cos(sy), sb = Math.sin(sy);
        const x = p.x * ca + p.z * sa, z = p.z * ca - p.x * sa;
        const y = p.y * cb - z * sb;
        p.x = x; p.y = y; p.z = z * cb + p.y * sb;
        const depth = (p.z + 1) / 2;
        p.el.style.transform = `translate(-50%,-50%) translate(${p.x * R}px,${p.y * R}px) scale(${.55 + depth * .65})`;
        p.el.style.opacity = .25 + depth * .75;
        p.el.style.zIndex = Math.round(depth * 50);
      });
      sx += (.0028 - sx) * .02; sy += (.001 - sy) * .02;
    }
    if (calm) return;
    if (seen.has(cubeWrap)) {
      cy += cv; cv += (.35 - cv) * .02;
      cube.style.transform = `rotateX(${cx}deg) rotateY(${cy}deg)`;
    }

    d.clearRect(0, 0, w, h);
    const boost = Math.max(-60, Math.min(60, velocity)); velocity *= .86;
    motes.forEach(m => {
      m.z -= .0006 + boost * .00018; m.y -= .00025;
      if (m.z < .1) m.z += .9; else if (m.z > 1) m.z -= .9;
      if (m.y < -.6) m.y += 1.2;
      const x = w / 2 + m.x * w * .55 / m.z, y = h / 2 + m.y * h * .55 / m.z;
      const rad = Math.min(3.2, .7 / m.z), tail = boost * .012 / m.z;
      d.strokeStyle = `rgba(${m.c},${Math.min(.7, (1 - m.z) * .9)})`;
      d.lineWidth = rad; d.lineCap = 'round';
      d.beginPath(); d.moveTo(x, y); d.lineTo(x + (x - w / 2) * tail * .1, y + (y - h / 2) * tail * .1 + .1); d.stroke();
    });
    requestAnimationFrame(paint);
  }
  paint();
})();
