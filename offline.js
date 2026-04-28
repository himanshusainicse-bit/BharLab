// BharLab Offline Banner — include on any page, works automatically
(function () {
  var ID = 'blab-offline-banner';

  function injectStyles() {
    if (document.getElementById(ID + '-css')) return;
    var s = document.createElement('style');
    s.id = ID + '-css';
    s.textContent =
      '#' + ID + '{'
      + 'position:fixed;top:0;left:0;right:0;z-index:999999;'
      + 'background:linear-gradient(90deg,#1F2937,#374151);color:#fff;'
      + 'padding:10px 16px;display:flex;align-items:center;'
      + 'justify-content:space-between;gap:12px;'
      + 'font-family:"Segoe UI",sans-serif;font-size:0.88em;font-weight:600;'
      + 'box-shadow:0 3px 16px rgba(0,0,0,0.35);'
      + 'transform:translateY(-110%);transition:transform 0.35s cubic-bezier(.4,0,.2,1);'
      + 'will-change:transform;}'
      + '#' + ID + '.visible{transform:translateY(0);}'
      + '#' + ID + ' .ob-left{display:flex;align-items:center;gap:10px;flex:1;min-width:0;}'
      + '#' + ID + ' .ob-dot{width:9px;height:9px;border-radius:50%;flex-shrink:0;'
      + 'background:#ef4444;animation:obPulse 1.4s ease-in-out infinite;}'
      + '#' + ID + '.back-online .ob-dot{background:#4ade80;animation:none;}'
      + '#' + ID + '.back-online{background:linear-gradient(90deg,#14532d,#166534);}'
      + '@keyframes obPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(.75)}}'
      + '#' + ID + ' .ob-msg{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}'
      + '#' + ID + ' .ob-retry{background:rgba(255,255,255,0.15);color:#fff;border:1.5px solid rgba(255,255,255,0.3);'
      + 'padding:5px 14px;border-radius:20px;font-size:0.82em;font-weight:700;cursor:pointer;'
      + 'white-space:nowrap;transition:background 0.2s;flex-shrink:0;}'
      + '#' + ID + ' .ob-retry:hover{background:rgba(255,255,255,0.25);}';
    document.head.appendChild(s);
  }

  function createBanner() {
    if (document.getElementById(ID)) return;
    var el = document.createElement('div');
    el.id = ID;
    el.innerHTML =
      '<div class="ob-left">'
      + '<div class="ob-dot"></div>'
      + '<span class="ob-msg" id="ob-msg-text">📡 Internet nahi hai — kuch features kaam nahi karenge.</span>'
      + '</div>'
      + '<button class="ob-retry" onclick="window.location.reload()">🔄 Retry</button>';
    document.body.appendChild(el);
  }

  function showOffline() {
    var el = document.getElementById(ID);
    if (!el) return;
    el.classList.remove('back-online');
    document.getElementById('ob-msg-text').textContent = '📡 Internet nahi hai — kuch features kaam nahi karenge.';
    el.classList.add('visible');
  }

  function showBackOnline() {
    var el = document.getElementById(ID);
    if (!el) return;
    el.classList.add('back-online');
    document.getElementById('ob-msg-text').textContent = '✅ Wapas online ho gaye! Page refresh ho raha hai...';
    el.classList.add('visible');
    setTimeout(function () { window.location.reload(); }, 1800);
  }

  function hideBanner() {
    var el = document.getElementById(ID);
    if (el) el.classList.remove('visible');
  }

  function init() {
    injectStyles();

    // Wait for body
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', init);
      return;
    }

    createBanner();

    // Initial state
    if (!navigator.onLine) showOffline();

    window.addEventListener('offline', showOffline);
    window.addEventListener('online',  showBackOnline);
  }

  // Run immediately or after DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

