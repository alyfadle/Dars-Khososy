
/* Medad PRO unified navigation layer */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);

  const primary = [
    ['dashboard', 'الرئيسية', '⌂'],
    ['students', 'الطلاب', '♙'],
    ['attendance', 'الحضور', '✓'],
    ['finance', 'التحصيل', 'ج']
  ];

  const labels = [
    ['guardians', 'أولياء الأمور', '☎'],
    ['teachers', 'المدرسون', '♟'],
    ['groups', 'المجموعات', '▦'],
    ['schedule', 'الجدول', '◷'],
    ['exams', 'الامتحانات', '✎'],
    ['treasury', 'الخزينة والتقارير', '▤'],
    ['homework', 'الواجبات', '▧'],
    ['branches', 'الفروع والقاعات', '⌖'],
    ['settings', 'الإعدادات', '⚙']
  ];

  let current = 'dashboard';
  let menu = null;

  function active(id) {
    current = id || 'dashboard';

    const primaryId = current === 'groups' ? 'students' : current;

    document.querySelectorAll('#medad-bottom-nav [data-ui-go]')
      .forEach(button => {
        button.classList.toggle(
          'active',
          button.dataset.uiGo === primaryId
        );
      });

    document.querySelectorAll('#medad-pro-side [data-mp]')
      .forEach(button => {
        button.classList.toggle(
          'active',
          button.dataset.mp === current
        );
      });
  }

  function closeMenu() {
    if (menu) menu.classList.remove('open');
  }

  function navigate(id) {
    if (!window.MedadPRO ||
        typeof window.MedadPRO.go !== 'function') return;

    window.MedadPRO.go(id);
    active(id);
    closeMenu();
  }

  function buildMenu() {
    if (menu) return;

    menu = document.createElement('div');
    menu.id = 'medad-more-menu';

    menu.innerHTML =
      '<div class="medad-more-head">' +
        '<strong>كل أقسام مِداد</strong>' +
        '<button type="button" aria-label="إغلاق">✕</button>' +
      '</div>' +

      labels.map(([id, label, icon]) =>
        '<button type="button" data-ui-go="' + id + '">' +
          '<span>' + icon + '</span>' + label +
        '</button>'
      ).join('');

    document.body.appendChild(menu);

    menu.querySelector('.medad-more-head button')
      .addEventListener('click', closeMenu);

    menu.addEventListener('click', event => {
      const button = event.target.closest('[data-ui-go]');
      if (button) navigate(button.dataset.uiGo);
    });

    document.addEventListener('click', event => {
      if (
        menu &&
        menu.classList.contains('open') &&
        !menu.contains(event.target) &&
        !event.target.closest('[data-ui-more]')
      ) {
        closeMenu();
      }
    });
  }

  function buildBottomNav() {
    const oldNav = $('bottom-nav');
    if (!oldNav) return;

    oldNav.id = 'medad-bottom-nav';

    oldNav.innerHTML =
      primary.map(([id, label, icon]) =>
        '<button type="button" class="nav-btn" data-ui-go="' + id + '">' +
          '<span class="ico">' + icon + '</span>' +
          label +
        '</button>'
      ).join('') +

      '<button type="button" class="nav-btn" data-ui-more>' +
        '<span class="ico">⋯</span>المزيد' +
      '</button>';

    oldNav.addEventListener('click', event => {
      const more = event.target.closest('[data-ui-more]');
      const button = event.target.closest('[data-ui-go]');

      if (more) {
        buildMenu();
        menu.classList.toggle('open');
      } else if (button) {
        navigate(button.dataset.uiGo);
      }
    });
  }

  function installStyles() {
    if ($('medad-unified-style')) return;

    const style = document.createElement('style');
    style.id = 'medad-unified-style';

    style.textContent = `
      #medad-pro-side {
        display: block;
      }

      #medad-bottom-nav {
        display: none;
      }

      #medad-more-menu {
        display: none;
      }

      #medad-more-menu.open {
        display: block;
        position: fixed;
        z-index: 9998;
        left: 12px;
        right: 12px;
        bottom: 78px;
        max-height: min(70vh, 560px);
        overflow: auto;
        padding: 12px;
        border: 1px solid var(--border);
        border-radius: 18px;
        background: var(--surface);
        box-shadow: 0 18px 55px rgba(0,0,0,.55);
        backdrop-filter: blur(18px);
      }

      .medad-more-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 5px 5px 12px;
        margin-bottom: 6px;
        border-bottom: 1px solid var(--border);
        color: var(--accent);
      }

      .medad-more-head button,
      #medad-more-menu > [data-ui-go] {
        border: 0;
        background: transparent;
        color: var(--text);
        font: inherit;
        cursor: pointer;
      }

      #medad-more-menu > [data-ui-go] {
        display: flex;
        align-items: center;
        gap: 12px;
        width: 100%;
        text-align: right;
        padding: 11px 9px;
        border-radius: 10px;
      }

      #medad-more-menu > [data-ui-go]:active {
        background: var(--surface2);
        color: var(--accent);
      }

      @media (max-width: 760px) {
        body {
          padding-bottom:
            calc(76px + env(safe-area-inset-bottom)) !important;
        }

        #medad-pro-shell {
          display: block !important;
        }

        #medad-pro-side {
          display: none !important;
        }

        #medad-bottom-nav {
          display: flex !important;
          position: fixed;
          bottom: 0;
          left: 0;
          right: 0;
          z-index: 9997;
          justify-content: space-around;
          gap: 2px;
          padding: 7px 3px calc(7px + env(safe-area-inset-bottom));
          background: rgba(15,22,38,.97);
          border-top: 1px solid var(--border);
          backdrop-filter: blur(16px);
        }

        #medad-bottom-nav .nav-btn {
          flex: 1;
          min-width: 0;
          padding: 4px 2px;
          font-size: .66rem;
          white-space: nowrap;
        }

        #medad-bottom-nav .nav-btn .ico {
          font-size: 1.2rem;
        }
      }

      @media (min-width: 761px) {
        #medad-pro-side {
          display: block !important;
        }

        #medad-bottom-nav {
          display: none !important;
        }

        #medad-more-menu {
          display: none !important;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function boot() {
    if (!window.MedadPRO) return;

    installStyles();
    buildBottomNav();
    buildMenu();

    const originalGo = window.MedadPRO.go.bind(window.MedadPRO);

    window.MedadPRO.go = function (id) {
      const result = originalGo(id);
      active(id);
      return result;
    };

    if (typeof window.switchTab === 'function') {
      const oldSwitch = window.switchTab;

      window.switchTab = function (id) {
        const result = oldSwitch.apply(this, arguments);
        active(id);
        return result;
      };
    }

    document.querySelectorAll('#medad-pro-side [data-mp]')
      .forEach(button => {
        button.addEventListener('click', () => {
          active(button.dataset.mp);
          closeMenu();
        });
      });

    const appMain = $('app-main');

    if (appMain && appMain.classList.contains('hidden')) {
      const observer = new MutationObserver(() => {
        if (!appMain.classList.contains('hidden')) {
          active('dashboard');
        }
      });

      observer.observe(appMain, {
        attributes: true,
        attributeFilter: ['class']
      });
    }

    window.addEventListener('resize', closeMenu, {
      passive: true
    });

    active('dashboard');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, {
      once: true
    });
  } else {
    boot();
  }

})();
