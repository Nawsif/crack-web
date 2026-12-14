(function () {
  'use strict';
  function start() {
  var style = document.createElement('style');
  style.textContent = "  #loading-screen{position:fixed;inset:0;z-index:10;display:grid;place-items:center;background:#111;transition:opacity 650ms ease,visibility 650ms ease}\n  #loading-screen.is-finished{opacity:0;visibility:hidden;pointer-events:none}\n  #loading-screen[hidden]{display:none}\n  .loading-intro{perspective:700px;text-align:center;animation:intro-enter 1.1s cubic-bezier(.16,1,.3,1) both}\n  #loading-credit{--tilt-x:0deg;--tilt-y:0deg;--glow-x:50%;--glow-y:50%;position:relative;display:inline-block;padding:20px 8px;color:#eee;font-size:clamp(28px,6vw,64px);letter-spacing:-.055em;text-decoration:none;transform:rotateX(var(--tilt-x)) rotateY(var(--tilt-y));transition:transform 180ms ease;isolation:isolate}\n  #loading-credit::before{content:\"\";position:absolute;inset:-45px -60px;z-index:-1;pointer-events:none;background:radial-gradient(ellipse at var(--glow-x) var(--glow-y),#8eafff30,transparent 65%);filter:blur(20px);opacity:.5;transition:opacity 300ms}\n  #loading-credit:hover::before{opacity:1}\n  #loading-credit::after{content:\"\";position:absolute;left:8px;right:8px;bottom:10px;height:2px;background:linear-gradient(90deg,#9dbaff,#fff,#c7adff);transform:scaleX(0);transform-origin:center;transition:transform 300ms cubic-bezier(.16,1,.3,1)}\n  #loading-credit:hover::after,#loading-credit:focus-visible::after{transform:scaleX(1)}\n  #loading-credit:focus-visible{outline:2px solid #b6c9ff;outline-offset:12px;border-radius:4px}\n  .credit-letter{display:inline-block;white-space:pre;animation:letter-drift 3.8s ease-in-out infinite;animation-delay:calc(var(--i) * -140ms)}\n  .credit-ink{display:inline-block;background:linear-gradient(110deg,#a1a7bb 10%,#fff 30%,#b9cdff 45%,#d8bfff 55%,#fff 65%,#a1a7bb 90%);background-size:250% 100%;background-clip:text;-webkit-background-clip:text;color:transparent;animation:credit-shimmer 5s ease-in-out infinite;animation-delay:calc(var(--i) * -140ms)}\n  @keyframes intro-enter{from{opacity:0;transform:translateY(20px);filter:blur(8px)}to{opacity:1;transform:translateY(0);filter:blur(0)}}\n  @keyframes letter-drift{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-5px) rotate(-2deg)}}\n  @keyframes credit-shimmer{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}\n  @media(prefers-reduced-motion:reduce){#loading-screen,#loading-credit,#loading-credit::after{transition:none}.loading-intro,.credit-letter,.credit-ink{animation:none}#loading-credit{transform:none}}\n";
  style.textContent += "\n  .intro-loader{width:min(232px,70vw);margin:8px auto 0;color:#c3c8dc;font:500 12px/1.4 system-ui,sans-serif;letter-spacing:.035em}\n  .intro-loader-bar{display:block;width:100%;height:6px;border:0;border-radius:999px;overflow:hidden;appearance:none;background:#303342;color:#b9cdff}\n  .intro-loader-bar::-webkit-progress-bar{background:#303342;border-radius:999px}\n  .intro-loader-bar::-webkit-progress-value{background:linear-gradient(90deg,#9dbaff,#dbc8ff);border-radius:999px;transition:width 160ms ease}\n  .intro-loader-bar::-moz-progress-bar{background:linear-gradient(90deg,#9dbaff,#dbc8ff);border-radius:999px}\n  .intro-loader-text{display:block;margin-top:8px;min-height:1.4em;font-variant-numeric:tabular-nums}\n  @media(prefers-reduced-motion:reduce){.intro-loader-bar::-webkit-progress-value{transition:none}}\n";
  document.head.appendChild(style);
  var host = document.createElement('div');
  host.innerHTML = "<div id=\"loading-screen\" aria-label=\"Game loading\">\n  <div class=\"loading-intro\">\n  <a id=\"loading-credit\" href=\"http://zaddy.ftp.sh\" target=\"_blank\" rel=\"noopener noreferrer\">port by zaddy</a>\n  <div class=\"intro-loader\">\n    <progress class=\"intro-loader-bar\" max=\"100\" value=\"0\" aria-label=\"Game loading progress\"></progress>\n    <span class=\"intro-loader-text\" aria-hidden=\"true\">Preparing download…</span>\n  </div>\n  </div>\n</div>\n";
  var screen = host.firstElementChild;
  document.body.appendChild(screen);
  var loadingScreen = document.getElementById('loading-screen');
  var credit = document.getElementById('loading-credit');
  credit.setAttribute('aria-label', credit.textContent);
  Array.from(credit.textContent).forEach(function (letter, i) {
    var outer = document.createElement('span');
    outer.className = 'credit-letter';
    outer.style.setProperty('--i', i);
    outer.setAttribute('aria-hidden', 'true');
    var ink = document.createElement('span');
    ink.className = 'credit-ink';
    ink.textContent = letter;
    outer.appendChild(ink);
    if (i === 0) credit.textContent = '';
    credit.appendChild(outer);
  });
  loadingScreen.addEventListener('pointermove', function (event) {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var rect = credit.getBoundingClientRect();
    var x = Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / (rect.width / 2)));
    var y = Math.max(-1, Math.min(1, (event.clientY - rect.top - rect.height / 2) / 160));
    credit.style.setProperty('--tilt-x', (-y * 8) + 'deg');
    credit.style.setProperty('--tilt-y', (x * 12) + 'deg');
    credit.style.setProperty('--glow-x', (50 + x * 40) + '%');
    credit.style.setProperty('--glow-y', (50 + y * 35) + '%');
  });
  loadingScreen.addEventListener('pointerleave', function () {
    credit.style.setProperty('--tilt-x', '0deg');
    credit.style.setProperty('--tilt-y', '0deg');
    credit.style.setProperty('--glow-x', '50%');
    credit.style.setProperty('--glow-y', '50%');
  });
  var bar = screen.querySelector('.intro-loader-bar');
  var label = screen.querySelector('.intro-loader-text');
  var introStarted = Date.now(), introFinishing = false;
  function showProgress(event) {
    if (!Number.isFinite(event.detail)) return;
    var percent = Math.max(bar.value, Math.min(99, Math.floor(event.detail * 100 + 1e-6)));
    bar.value = percent;
    label.textContent = (percent >= 90 ? 'Starting game… ' : 'Loading… ') + percent + '%';
  }
  function finishIntro() {
    if (introFinishing) return;
    introFinishing = true;
    window.removeEventListener('game-load-progress', showProgress);
    bar.value = 100;
    label.textContent = 'Ready · 100%';
    setTimeout(function () {
      loadingScreen.classList.add('is-finished');
      setTimeout(function () { loadingScreen.remove(); }, 650);
    }, Math.max(200, 1800 - (Date.now() - introStarted)));
  }

  function abortIntro() {
    window.removeEventListener('game-load-progress', showProgress);
    window.removeEventListener('game-ready', finishIntro);
    screen.remove();
  }
  window.addEventListener('game-load-progress', showProgress);
  window.addEventListener('game-ready', finishIntro, { once: true });
  window.addEventListener('game-load-error', abortIntro, { once: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
