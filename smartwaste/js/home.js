(function () {
  const DASHBOARD = '/dashboard.html';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function authLink() {
    const link = document.getElementById('navAuthLink');
    const heroPrimary = document.getElementById('heroPrimary');
    const ctaDash = document.getElementById('ctaDashboard');
    if (!Auth?.isLoggedIn?.()) return;

    if (link) {
      link.href = DASHBOARD;
      link.textContent = 'Dashboard';
      link.classList.add('home-nav-login');
    }
    if (heroPrimary) {
      heroPrimary.href = DASHBOARD;
      heroPrimary.textContent = 'Open dashboard';
    }
    if (ctaDash) ctaDash.hidden = false;
  }

  function initNav() {
    const nav = document.getElementById('homeNav');
    const toggle = document.getElementById('navToggle');
    const links = document.getElementById('navLinks');

    toggle?.addEventListener('click', () => {
      const open = links?.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.querySelectorAll('.home-nav-links a[href^="#"]').forEach((a) => {
      a.addEventListener('click', () => links?.classList.remove('open'));
    });

    if (!reducedMotion) {
      const onScroll = () => {
        nav?.classList.toggle('home-nav--scrolled', window.scrollY > 24);
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  }

  function initReveal() {
    const els = document.querySelectorAll('.home-reveal');
    if (!els.length) return;

    if (reducedMotion) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    els.forEach((el) => io.observe(el));
  }

  function animateCount(el, target, duration = 1200) {
    const end = Number(target);
    if (!Number.isFinite(end)) return;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(end * eased));
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function initMockCounters() {
    if (reducedMotion) {
      document.querySelectorAll('[data-mock-count]').forEach((el) => {
        el.textContent = el.getAttribute('data-mock-count');
      });
      return;
    }

    const visual = document.querySelector('.home-hero-visual');
    if (!visual) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.querySelectorAll('[data-mock-count]').forEach((el) => {
            animateCount(el, el.getAttribute('data-mock-count'), 900);
          });
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.4 }
    );
    io.observe(visual);
  }

  function initParallax() {
    if (reducedMotion) return;
    const visual = document.querySelector('.home-hero-visual');
    const orbs = document.querySelector('.home-hero-orbs');
    if (!visual) return;

    window.addEventListener(
      'scroll',
      () => {
        const y = window.scrollY;
        if (y > window.innerHeight) return;
        visual.style.transform = `translateY(${y * 0.06}px)`;
        if (orbs) orbs.style.transform = `translateY(${y * 0.03}px)`;
      },
      { passive: true }
    );
  }

  function initFeedTicker() {
    const feed = document.querySelector('.home-mock-feed');
    if (!feed || reducedMotion) return;
    const items = [...feed.querySelectorAll('.home-mock-feed-item')];
    if (items.length < 2) return;

    let idx = 0;
    setInterval(() => {
      items.forEach((el, i) => el.classList.toggle('active', i === idx));
      idx = (idx + 1) % items.length;
    }, 2800);
    items[0]?.classList.add('active');
  }

  document.addEventListener('DOMContentLoaded', () => {
    refreshIcons(document);
    authLink();
    initNav();
    initReveal();
    document.querySelectorAll('#hero .home-reveal').forEach((el) => {
      el.classList.add('is-visible');
    });
    initMockCounters();
    initParallax();
    initFeedTicker();

    document.querySelectorAll('.home-feature-card').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        if (reducedMotion) return;
        const rect = card.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${x}%`);
        card.style.setProperty('--my', `${y}%`);
      });
    });
  });
})();
