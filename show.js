// Research slideshow: native scroll-snap track with arrows, dots, keyboard,
// auto-advance (paused on hover, focus, hidden tab, or by the Pause button),
// and only the visible slide's video playing.
{
  const show = document.getElementById('show');
  const track = document.getElementById('track');
  if (show && track) {
    const slides = [...track.querySelectorAll('.slide')];
    const dotsBox = document.getElementById('dots');
    const pauseBtn = document.getElementById('pause');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DWELL = 9000;
    let cur = 0, timer = null, userPaused = reduce, hovering = false, ytOpen = false;

    dotsBox.innerHTML = slides.map((s, i) =>
      `<button class="dot" type="button" aria-label="Go to slide ${i + 1}" data-i="${i}"></button>`).join('');
    const dots = [...dotsBox.children];

    const go = (i, smooth = true) => {
      i = (i + slides.length) % slides.length;
      track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: smooth && !reduce ? 'smooth' : 'auto' });
      setActive(i);
    };

    const setActive = (i) => {
      cur = i;
      dots.forEach((d, j) => d.setAttribute('aria-current', j === i ? 'true' : 'false'));
      slides.forEach((s, j) => {
        s.setAttribute('aria-hidden', j === i ? 'false' : 'true');
        const v = s.querySelector('video');
        if (!v) return;
        if (j === i && !reduce) { v.preload = 'auto'; v.play().catch(() => {}); }
        else v.pause();
      });
      // warm up the next slide's video
      const nv = slides[(i + 1) % slides.length].querySelector('video');
      if (nv && nv.preload === 'none') nv.preload = 'metadata';
    };

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(slides.indexOf(e.target));
    }, { root: track, threshold: 0.6 });
    slides.forEach((s) => io.observe(s));

    const running = () => !userPaused && !hovering && !ytOpen && !document.hidden;
    const tick = () => {
      clearTimeout(timer);
      if (running()) timer = setTimeout(() => { go(cur + 1); tick(); }, DWELL);
    };
    const setPaused = (p) => {
      userPaused = p;
      pauseBtn.textContent = p ? 'Play' : 'Pause';
      pauseBtn.setAttribute('aria-label', p ? 'Play slideshow' : 'Pause slideshow');
      tick();
    };

    document.getElementById('prev').addEventListener('click', () => { go(cur - 1); tick(); });
    document.getElementById('next').addEventListener('click', () => { go(cur + 1); tick(); });
    dotsBox.addEventListener('click', (e) => { const b = e.target.closest('.dot'); if (b) { go(+b.dataset.i); tick(); } });
    pauseBtn.addEventListener('click', () => setPaused(!userPaused));
    show.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); tick(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); tick(); }
    });
    show.addEventListener('pointerenter', () => { hovering = true; tick(); });
    show.addEventListener('pointerleave', () => { hovering = false; tick(); });
    show.addEventListener('focusin', () => { hovering = true; tick(); });
    show.addEventListener('focusout', () => { hovering = false; tick(); });
    track.addEventListener('pointerdown', () => setPaused(true), { once: true });
    document.addEventListener('visibilitychange', tick);

    // YouTube interview slides: load the player only when clicked.
    track.addEventListener('click', (e) => {
      const b = e.target.closest('.yt');
      if (!b) return;
      const id = b.dataset.yt.replace(/[^A-Za-z0-9_-]/g, '');
      const f = document.createElement('iframe');
      f.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
      f.title = 'YouTube video';
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      b.replaceWith(f);
      ytOpen = true; tick();
    });

    if (reduce) setPaused(true);
    setActive(0);
    tick();
  }
}
