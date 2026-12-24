(() => {
  // Lightbox: only on pages that have the photo list and the dialog.
  const photoData = document.getElementById('ak-photo-data');
  const dialog = document.getElementById('dr-lightbox');
  if (photoData && dialog) {
  const photos = JSON.parse(photoData.textContent);
  const img = dialog.querySelector('img');
  const cap = dialog.querySelector('figcaption');
  let current = 0;
  let opener = null;

  const ghost = dialog.querySelector('.dr-ghost');
  const frame = dialog.querySelector('.dr-frame');
  const slow = matchMedia('(prefers-reduced-motion: reduce)');
  let ticket = 0;

  // Image and caption change together, only once the new photo has decoded.
  // Until then the old frame dissolves out and a soft placeholder breathes at the new photo's size.
  async function show(i) {
    current = (i + photos.length) % photos.length;
    const p = photos[current];
    const mine = ++ticket;
    dialog.dataset.state = 'loading';
    const fit = Math.min(frame.clientWidth / p.width, (innerHeight - 150) / p.height);
    ghost.style.width = `${Math.round(p.width * fit)}px`;
    ghost.style.height = `${Math.round(p.height * fit)}px`;
    const next = new Image();
    next.src = p.src;
    await next.decode().catch(() => {});
    if (mine !== ticket) return;
    img.src = p.src;
    img.alt = p.caption;
    cap.textContent = `${p.title}. ${p.caption}`;
    dialog.dataset.state = 'ready';
    for (const d of [1, -1]) new Image().src = photos[(current + d + photos.length) % photos.length].src;
  }

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-photo]');
    if (t) {
      opener = t;
      show(Number(t.dataset.photo));
      dialog.showModal();
      return;
    }
    if (!dialog.open) return;
    if (e.target.closest('[data-close]') || e.target === dialog) dialog.close();
    const step = e.target.closest('[data-step]');
    if (step) show(current + Number(step.dataset.step));
  });
  dialog.addEventListener('close', () => opener?.focus());
  document.addEventListener('keydown', (e) => {
    if (!dialog.open) return;
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
  let x0 = null;
  dialog.addEventListener('touchstart', (e) => { x0 = e.changedTouches[0].clientX; }, { passive: true });
  dialog.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 45) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
  }

  // Background rotator on /photographs/: smoothly crossfade through all visible photos.
  const rotator = document.querySelector('.dr-bg-rotator');
  if (rotator && photoData && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const photos = JSON.parse(photoData.textContent);
    const layers = rotator.querySelectorAll('span');
    if (photos.length > 1 && layers.length === 2) {
      let active = 0;
      let idx = 0;
      let busy = false;
      setInterval(async () => {
        if (document.hidden || busy) return;
        busy = true;
        idx = (idx + 1) % photos.length;
        const src = photos[idx].src;
        const pre = new Image();
        pre.src = src;
        await pre.decode().catch(() => {});
        const nextLayer = 1 - active;
        layers[nextLayer].style.backgroundImage = `url("${src}")`;
        layers[nextLayer].classList.add('is-active');
        layers[active].classList.remove('is-active');
        active = nextLayer;
        busy = false;
      }, 6500);
    }
  }

  // Phone menu: close it after a link, so same-page anchors don't leave it open.
  const menu = document.querySelector('.dr-menu');
  menu?.addEventListener('click', (e) => { if (e.target.closest('nav a')) menu.open = false; });

  // Stats count up once when they appear; the markup keeps the final number.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = (el) => {
    const end = Number(el.textContent);
    const t0 = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / 1200);
      el.textContent = Math.round(end * (k === 1 ? 1 : 1 - 2 ** (-10 * k)));
      if (k < 1) requestAnimationFrame(tick);
    };
    el.textContent = 0;
    requestAnimationFrame(tick);
  };

  // Entrances: one observer, staggered by data-delay, once.
  const items = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (!calm) en.target.querySelectorAll('.dr-stats dd').forEach(count);
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  } else {
    items.forEach((el) => el.classList.add('in'));
  }

  // Footage: play only while on screen, never under reduced motion.
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hero = document.querySelector('.dr-bgvideo');
  if (hero && still) hero.pause();
  const clips = document.querySelectorAll('video[data-autoplay]');
  if (still || !('IntersectionObserver' in window)) { clips.forEach((v) => v.controls = true); }
  else {
    const vo = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.preload = 'auto'; en.target.play().catch(() => {}); } else en.target.pause();
    }), { threshold: 0.35 });
    clips.forEach((v) => vo.observe(v));
  }
})();
