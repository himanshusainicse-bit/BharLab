// BharLab PWA — Service Worker registration + Install prompt
(function () {

  // ── Register Service Worker ──────────────────────────────────────────────
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js')
        .then(function (reg) {
          console.log('[BharLab SW] Registered, scope:', reg.scope);
        })
        .catch(function (err) {
          console.warn('[BharLab SW] Registration failed:', err);
        });
    });
  }

  // ── Install Prompt (Add to Home Screen) ──────────────────────────────────
  var _deferredPrompt = null;
  var DISMISSED_KEY   = 'bharlabPwaPromptDismissed';

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    _deferredPrompt = e;

    // Don't show if user already dismissed
    if (localStorage.getItem(DISMISSED_KEY)) return;

    // Show after 3 seconds
    setTimeout(showInstallBanner, 3000);
  });

  // Hide banner when app is installed
  window.addEventListener('appinstalled', function () {
    hideBanner();
    _deferredPrompt = null;
    localStorage.setItem(DISMISSED_KEY, '1');
    showToastMsg('🎉 BharLab app install ho gaya!');
  });

  function showInstallBanner() {
    if (document.getElementById('pwa-install-banner')) return;

    // Inject styles
    if (!document.getElementById('pwa-css')) {
      var s = document.createElement('style');
      s.id = 'pwa-css';
      s.textContent =
        '#pwa-install-banner{'
        + 'position:fixed;bottom:16px;left:50%;transform:translateX(-50%) translateY(120px);'
        + 'z-index:99998;background:#fff;border-radius:18px;'
        + 'padding:16px 18px;max-width:360px;width:calc(100vw - 32px);'
        + 'box-shadow:0 8px 32px rgba(0,0,0,0.18);'
        + 'display:flex;align-items:center;gap:14px;'
        + 'border:1.5px solid #e5e7eb;'
        + 'transition:transform 0.4s cubic-bezier(.4,0,.2,1);}'
        + '#pwa-install-banner.show{transform:translateX(-50%) translateY(0);}'
        + '#pwa-install-banner .pwa-icon{width:48px;height:48px;border-radius:12px;flex-shrink:0;}'
        + '#pwa-install-banner .pwa-text{flex:1;min-width:0;}'
        + '#pwa-install-banner .pwa-title{font-weight:800;font-size:0.92em;color:#1F2937;margin-bottom:2px;}'
        + '#pwa-install-banner .pwa-sub{font-size:0.78em;color:#6b7280;line-height:1.4;}'
        + '#pwa-install-banner .pwa-install-btn{'
        + 'background:linear-gradient(90deg,#138808,#22c55e);color:#fff;border:none;'
        + 'padding:9px 16px;border-radius:10px;font-size:0.85em;font-weight:700;'
        + 'cursor:pointer;white-space:nowrap;}'
        + '#pwa-install-banner .pwa-close{'
        + 'position:absolute;top:8px;right:10px;background:none;border:none;'
        + 'color:#aaa;font-size:1.1em;cursor:pointer;padding:2px 6px;line-height:1;}'
        + '#pwa-toast{'
        + 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);'
        + 'background:#1F2937;color:#fff;padding:11px 22px;border-radius:12px;'
        + 'font-size:0.88em;font-weight:600;z-index:99999;'
        + 'box-shadow:0 4px 20px rgba(0,0,0,0.2);'
        + 'animation:pwaFadeIn 0.3s ease;}'
        + '@keyframes pwaFadeIn{from{opacity:0;transform:translateX(-50%) translateY(8px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}';
      document.head.appendChild(s);
    }

    var banner = document.createElement('div');
    banner.id = 'pwa-install-banner';
    banner.innerHTML =
      '<img class="pwa-icon" src="images/logo.png" alt="BharLab">'
      + '<div class="pwa-text">'
      + '<div class="pwa-title">📲 BharLab App Install Karo</div>'
      + '<div class="pwa-sub">Home screen pe add karo — app jaisi speed, bina Play Store ke!</div>'
      + '</div>'
      + '<button class="pwa-install-btn" onclick="window.pwaInstall()">Install</button>'
      + '<button class="pwa-close" onclick="window.pwaDismiss()" title="Close">✕</button>';
    document.body.appendChild(banner);

    // Trigger animation
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        banner.classList.add('show');
      });
    });
  }

  function hideBanner() {
    var b = document.getElementById('pwa-install-banner');
    if (!b) return;
    b.style.transform = 'translateX(-50%) translateY(120px)';
    setTimeout(function () { if (b.parentNode) b.remove(); }, 400);
  }

  function showToastMsg(msg) {
    var t = document.getElementById('pwa-toast');
    if (t) t.remove();
    t = document.createElement('div');
    t.id = 'pwa-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 3000);
  }

  // ── Public API ────────────────────────────────────────────────────────────
  window.pwaInstall = function () {
    if (!_deferredPrompt) return;
    _deferredPrompt.prompt();
    _deferredPrompt.userChoice.then(function (result) {
      if (result.outcome === 'accepted') {
        showToastMsg('⏳ Install ho raha hai...');
      } else {
        localStorage.setItem(DISMISSED_KEY, '1');
      }
      _deferredPrompt = null;
      hideBanner();
    });
  };

  window.pwaDismiss = function () {
    hideBanner();
    localStorage.setItem(DISMISSED_KEY, '1');
  };

})();
