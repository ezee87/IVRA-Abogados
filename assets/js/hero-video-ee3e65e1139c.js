(() => {
  const hero = document.querySelector('#inicio.hero--video');
  const video = hero?.querySelector('.hero__video');
  if (!video) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const launcher = document.querySelector('.home .ivra-launch');
  if (launcher && 'IntersectionObserver' in window) {
    const footer = document.querySelector('.home .site-footer');
    const finalCTA = document.querySelector('.home .editorial-contact');
    const team = document.querySelector('.home #equipo');
    const sections = [hero, finalCTA, footer, team];
    const visibility = new Map();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        visibility.set(entry.target, entry.target === hero
          ? entry.isIntersecting
          : entry.intersectionRatio >= .35);
      }
      if (visibility.size < sections.length) return;
      document.body.classList.toggle('footer-in-view', visibility.get(footer));
      launcher.classList.toggle('is-obscured', [hero, finalCTA, footer].some(section => visibility.get(section)));
      launcher.classList.toggle('is-over-team', visibility.get(team));
      launcher.hidden = false;
    }, {threshold: [0, .35]});
    sections.forEach(section => observer.observe(section));
  }

  // Measure the actual serif lines so the reveal follows the responsive layout.
  const revealCopy = () => {
    if (reducedMotion.matches || !Element.prototype.animate || window.scrollY >= hero.offsetHeight) return;
    const heading = hero.querySelector('h1');
    const phrases = [...heading.childNodes];
    const lines = [];
    const range = document.createRange();
    for (const phrase of heading.querySelectorAll(':scope > span')) {
      const node = phrase.firstChild;
      for (const match of node.textContent.matchAll(/\S+/g)) {
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const top = Math.round(range.getBoundingClientRect().top);
        if (lines.at(-1)?.top !== top) lines.push({ top, words: [] });
        lines.at(-1).words.push(match[0]);
      }
    }
    const elements = lines.map(({words}) => {
      const line = document.createElement('span');
      line.style.display = 'block';
      line.textContent = words.join(' ');
      return line;
    });
    heading.replaceChildren(...elements.flatMap((line, i) => i ? [' ', line] : [line]));
    const animations = [];
    const enter = (element, delay, duration, from) => {
      animations.push(element.animate([from, {opacity: 1, transform: 'none', clipPath: 'inset(-12% 0 -12%)'}],
        {delay, duration, easing: 'cubic-bezier(.2,.72,.22,1)', fill: 'backwards'}));
    };
    enter(hero.querySelector('.eyebrow'), 0, 480, {opacity: 0});
    elements.forEach((line, i) => enter(line, 90 + i * 85, 600,
      {opacity: 0, transform: 'translateY(.32em)', clipPath: 'inset(0 0 96%)'}));
    enter(hero.querySelector('.lead'), 540, 470, {opacity: 0, transform: 'translateY(7px)'});
    enter(hero.querySelector('.button'), 730, 460, {opacity: 0, transform: 'translateY(5px)'});
    const restore = () => {
      window.removeEventListener('resize', restore);
      reducedMotion.removeEventListener('change', restore);
      animations.forEach(animation => animation.cancel());
      heading.replaceChildren(...phrases);
    };
    window.addEventListener('resize', restore, {once: true});
    reducedMotion.addEventListener('change', restore, {once: true});
    Promise.allSettled(animations.map(animation => animation.finished)).then(restore);
  };
  document.fonts.ready.then(revealCopy);
  const mobile = matchMedia('(max-width: 767px)');
  const tablet = matchMedia('(max-width: 1099px)');
  const selectedSource = () => mobile.matches ? video.dataset.srcMobile : tablet.matches ? video.dataset.srcTablet : video.dataset.src;
  const selectPoster = () => {
    video.poster = mobile.matches ? video.dataset.posterMobile : tablet.matches ? video.dataset.posterTablet : video.dataset.poster;
  };
  let inView = true;
  let blocked = false;
  let failed = false;
  let frameRequest = null;
  const showPoster = () => hero.classList.remove('is-video-playing');
  const cancelFrame = () => {
    if (frameRequest !== null) video.cancelVideoFrameCallback?.(frameRequest);
    frameRequest = null;
  };
  const pause = () => {
    cancelFrame();
    video.pause();
  };
  const revealFrame = () => {
    if (!reducedMotion.matches && !blocked && !failed && !video.paused && video.readyState >= 2) {
      hero.classList.add('is-video-playing');
    }
  };
  const play = () => {
    if (reducedMotion.matches || document.hidden || !inView || blocked || failed) return;
    video.muted = true;
    video.defaultMuted = true;
    if (video.getAttribute('src') !== selectedSource()) {
      showPoster();
      video.src = selectedSource();
    }
    video.play().catch(() => {
      blocked = true;
      pause();
      showPoster();
    });
  };
  video.addEventListener('playing', () => {
    cancelFrame();
    if (video.requestVideoFrameCallback) {
      frameRequest = video.requestVideoFrameCallback(() => {
        frameRequest = null;
        revealFrame();
      });
    } else revealFrame();
  });
  video.addEventListener('pause', showPoster);
  video.addEventListener('error', () => {
    failed = true;
    pause();
    showPoster();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) {
      pause();
      showPoster();
      video.removeAttribute('src');
      video.load();
    } else {
      blocked = false;
      play();
    }
  });
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : play());
  const changeFormat = () => {
    selectPoster();
    if (video.getAttribute('src') === selectedSource()) return;
    pause();
    showPoster();
    blocked = false;
    failed = false;
    play();
  };
  mobile.addEventListener('change', changeFormat);
  tablet.addEventListener('change', changeFormat);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      inView ? play() : pause();
    }, { rootMargin: '100px' });
    observer.observe(hero);
  }
  // No source is attached for reduced motion or without JavaScript: no video download.
  selectPoster();
  play();
})();
