(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const nodes = [...document.querySelectorAll('[data-reveal]')];
  if (!motion.matches && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('reveal-pending');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -20px' });
    nodes.forEach(node => {
      // Content already visible at load should never wait for a scroll.
      if (node.getBoundingClientRect().top < innerHeight) return;
      node.classList.add('reveal-pending');
      observer.observe(node);
    });
    motion.addEventListener('change', () => {
      if (motion.matches) {
        observer.disconnect();
        nodes.forEach(node => node.classList.remove('reveal-pending'));
      }
    });
  }
  const path = location.pathname;
  document.querySelectorAll('header a[href], footer a[href], .wp-block-navigation__responsive-container a[href]').forEach(link => {
    if (new URL(link.href).pathname === path && !new URL(link.href).hash) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  // The approved client catalog is rendered as static HTML by scripts/build.mjs.
  const anchor = location.hash.match(/^#profesional-([1-4])$/);
  if (path === '/equipo/' && anchor) {
    const card = document.getElementById(`profesional-${anchor[1]}`);
    requestAnimationFrame(() => card?.scrollIntoView({ block: 'start', behavior: 'instant' }));
  }
})();
