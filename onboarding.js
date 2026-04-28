// BharLab Onboarding Tutorial
(function() {
  'use strict';
  var OB = window.BharLabOnboarding = {};

  var CSS = '.ob-backdrop{position:fixed;inset:0;background:rgba(0,0,0,0.55);z-index:99991;}'
    + '.ob-spotlight{position:fixed;z-index:99992;border-radius:14px;box-shadow:0 0 0 9999px rgba(0,0,0,0.55);transition:all 0.4s cubic-bezier(.4,0,.2,1);pointer-events:none;}'
    + '.ob-card{position:fixed;z-index:99993;background:#fff;border-radius:20px;padding:24px 26px;max-width:340px;width:calc(100vw - 32px);box-shadow:0 20px 60px rgba(0,0,0,0.22);animation:obIn 0.3s ease;}'
    + '@keyframes obIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}'
    + '.ob-step-lbl{font-size:0.7em;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;}'
    + '.ob-title{font-size:1.05rem;font-weight:800;color:#1F2937;margin-bottom:8px;}'
    + '.ob-body{font-size:0.88em;color:#555;line-height:1.6;margin-bottom:18px;}'
    + '.ob-actions{display:flex;gap:10px;align-items:center;}'
    + '.ob-next{flex:1;padding:11px;background:linear-gradient(90deg,#138808,#22c55e);color:#fff;border:none;border-radius:10px;font-size:0.9em;font-weight:700;cursor:pointer;}'
    + '.ob-skip{padding:10px 14px;background:#f3f4f6;color:#6b7280;border:none;border-radius:10px;font-size:0.85em;font-weight:600;cursor:pointer;}'
    + '.ob-dots{display:flex;gap:6px;margin-right:auto;}'
    + '.ob-dot{width:7px;height:7px;border-radius:50%;background:#e5e7eb;transition:background 0.2s;}'
    + '.ob-dot.on{background:#138808;}'
    + '.ob-prog{height:3px;background:#f1f5f9;border-radius:2px;margin-bottom:14px;overflow:hidden;}'
    + '.ob-prog-fill{height:100%;background:linear-gradient(90deg,#138808,#22c55e);border-radius:2px;transition:width 0.4s;}'
    + '.ob-arrow{position:fixed;z-index:99994;font-size:1.5rem;animation:obBounce 1s infinite;pointer-events:none;}'
    + '@keyframes obBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}';

  var _steps=[], _cur=0, _key='', _card=null, _spot=null, _arrow=null, _back=null;

  function injectCSS() {
    if (document.getElementById('ob-css')) return;
    var s = document.createElement('style'); s.id='ob-css'; s.textContent=CSS;
    document.head.appendChild(s);
  }

  OB.start = function(steps, storageKey) {
    if (!steps || !steps.length) return;
    if (storageKey && localStorage.getItem(storageKey)) return;
    injectCSS();
    _steps=steps; _cur=0; _key=storageKey||'';

    _back = document.createElement('div'); _back.className='ob-backdrop';
    document.body.appendChild(_back);

    _spot = document.createElement('div'); _spot.className='ob-spotlight';
    document.body.appendChild(_spot);

    _arrow = document.createElement('div'); _arrow.className='ob-arrow'; _arrow.textContent='👆';
    document.body.appendChild(_arrow);

    showStep(0);
  };

  OB.next = function() { _cur < _steps.length-1 ? showStep(++_cur) : finish(); };
  OB.skip = function() { finish(); };

  function showStep(idx) {
    var step = _steps[idx];
    if (_card) { _card.remove(); _card=null; }

    var targetEl = step.target ? document.querySelector(step.target) : null;
    positionSpot(targetEl);

    var isLast = idx === _steps.length-1;
    var pct = Math.round((idx+1)/_steps.length*100);
    var dots = _steps.map(function(_,i){ return '<div class="ob-dot'+(i===idx?' on':'')+'"></div>'; }).join('');

    _card = document.createElement('div'); _card.className='ob-card';
    _card.innerHTML =
      '<div class="ob-prog"><div class="ob-prog-fill" style="width:'+pct+'%"></div></div>'
      +'<div class="ob-step-lbl">Step '+(idx+1)+' of '+_steps.length+'</div>'
      +'<div class="ob-title">'+(step.icon||'')+' '+step.title+'</div>'
      +'<div class="ob-body">'+step.body+'</div>'
      +'<div class="ob-actions">'
      +'<div class="ob-dots">'+dots+'</div>'
      +'<button class="ob-skip" onclick="BharLabOnboarding.skip()">Skip</button>'
      +'<button class="ob-next" onclick="BharLabOnboarding.next()">'+(isLast?'🎉 Shuru Karo!':'Aage →')+'</button>'
      +'</div>';
    document.body.appendChild(_card);
    positionCard(targetEl);
  }

  function positionSpot(el) {
    if (!el) { _spot.style.display='none'; _arrow.style.display='none'; return; }
    el.scrollIntoView({ behavior:'smooth', block:'center' });
    setTimeout(function() {
      var r = el.getBoundingClientRect(), p=10;
      _spot.style.cssText = 'position:fixed;left:'+(r.left-p)+'px;top:'+(r.top-p)+'px;width:'+(r.width+p*2)+'px;height:'+(r.height+p*2)+'px;border-radius:14px;box-shadow:0 0 0 9999px rgba(0,0,0,0.55);transition:all 0.4s;pointer-events:none;z-index:99992;';
      _arrow.style.cssText = 'position:fixed;left:'+(r.left+r.width/2-12)+'px;top:'+(r.top-42)+'px;z-index:99994;font-size:1.5rem;display:block;animation:obBounce 1s infinite;pointer-events:none;';
    }, 100);
  }

  function positionCard(targetEl) {
    var vw=window.innerWidth, vh=window.innerHeight;
    var cw=Math.min(340,vw-32), ch=_card.offsetHeight||220;
    var left, top;
    if (targetEl) {
      var r=targetEl.getBoundingClientRect();
      top=r.bottom+20; left=Math.max(16,Math.min(r.left,vw-cw-16));
      if (top+ch>vh-16) top=Math.max(16,r.top-ch-20);
    } else {
      top=Math.max(16,(vh-ch)/2); left=Math.max(16,(vw-cw)/2);
    }
    _card.style.cssText='position:fixed;left:'+left+'px;top:'+top+'px;width:'+cw+'px;z-index:99993;background:#fff;border-radius:20px;padding:24px 26px;box-shadow:0 20px 60px rgba(0,0,0,0.22);animation:obIn 0.3s ease;';
  }

  function finish() {
    if (_card)  { _card.remove();  _card=null;  }
    if (_spot)  { _spot.remove();  _spot=null;  }
    if (_arrow) { _arrow.remove(); _arrow=null; }
    if (_back)  { _back.remove();  _back=null;  }
    if (_key)   { localStorage.setItem(_key, '1'); }
  }
})();
