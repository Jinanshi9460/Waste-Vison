const UI = {
  hideAppLoader() {
    const loader = document.getElementById('appLoader');
    if (loader) {
      loader.classList.add('hidden');
      setTimeout(() => loader.remove(), 500);
    }
  },

  pageEnter(contentEl) {
    if (!contentEl) return;
    contentEl.classList.remove('page-enter');
    void contentEl.offsetWidth;
    contentEl.classList.add('page-enter');
  },

  setLoading(btn, loading) {
    if (!btn) return;
    if (loading) {
      btn.dataset.originalText = btn.innerHTML;
      btn.disabled = true;
      btn.innerHTML = '<span class="btn-spinner"></span> Please wait…';
    } else {
      btn.disabled = false;
      if (btn.dataset.originalText) btn.innerHTML = btn.dataset.originalText;
    }
  },

  toast(message, type = 'info') {
    const stack = document.getElementById('toastStack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.setAttribute('role', 'status');
    el.textContent = message;
    stack.appendChild(el);
    requestAnimationFrame(() => el.classList.add('toast--visible'));
    setTimeout(() => {
      el.classList.remove('toast--visible');
      setTimeout(() => el.remove(), 300);
    }, 3200);
  },

  initMobileNav() {
    const sidebar = document.getElementById('sidebar');
    const btn = document.getElementById('mobileMenuBtn');
    const backdrop = document.getElementById('sidebarBackdrop');
    if (!sidebar || !btn) return;

    const close = () => {
      sidebar.classList.remove('mobile-open');
      backdrop?.classList.remove('visible');
    };
    const open = () => {
      sidebar.classList.add('mobile-open');
      backdrop?.classList.add('visible');
    };

    btn.addEventListener('click', () => {
      sidebar.classList.contains('mobile-open') ? close() : open();
    });
    backdrop?.addEventListener('click', close);
    sidebar.querySelectorAll('.nav-item').forEach((item) => {
      item.addEventListener('click', close);
    });
  },
};

window.UI = UI;
