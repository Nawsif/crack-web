(() => {
  'use strict';
  const canvas = document.getElementById('unity-canvas');
  if (!canvas || typeof canvas.requestPointerLock !== 'function') return;
  const ask = canvas.requestPointerLock.bind(canvas);
  const exit = document.exitPointerLock?.bind(document);
  const hint = document.createElement('div');
  hint.id = 'crack-mouse-hint';
  hint.setAttribute('role', 'status');
  hint.hidden = true;
  canvas.after(hint);
  let wanted = false, running = false, token = 0, guard = 0, options;
  const owns = () => document.pointerLockElement === canvas;
  const canShow = () => !document.hidden && !document.querySelector('#loading-screen, dialog[open]');
  function syncHint(text = 'Click the game to capture your mouse') {
    hint.textContent = text;
    hint.hidden = !(wanted && !running && !document.pointerLockElement && canShow());
  }
  function stopped() {
    wanted = running = false;
    ++token;
    clearTimeout(guard);
    syncHint();
  }
  if (exit) {
    document.exitPointerLock = function () {
      stopped();
      return exit();
    };
  }
  function failed(id, error) {
    if (id !== token) return;
    running = false;
    clearTimeout(guard);
    if (error && error.name !== 'NotAllowedError' && error.name !== 'SecurityError' && error.name !== 'AbortError') {
      console.error('CRACK mouse capture:', error);
    }
    syncHint(error?.name === 'SecurityError' ? 'Mouse capture is unavailable in this view' : undefined);
  }
  function request() {
    if (!wanted || running || owns() || document.pointerLockElement) return;
    if (document.hidden || document.querySelector('dialog[open]') || navigator.userActivation?.isActive === false) {
      syncHint();
      return;
    }
    const id = ++token;
    running = true;
    syncHint();
    guard = setTimeout(() => failed(id), 1500);
    try {
      const result = options === undefined ? ask() : ask(options);
      if (result && typeof result.catch === 'function') result.catch(error => failed(id, error));
    } catch (error) {
      failed(id, error);
    }
  }
  canvas.requestPointerLock = function (settings) {
    wanted = true;
    options = settings;
    request();
    // Unity uses the event-driven API and does not consume a returned Promise.
    // Keep expected native denials from becoming unhandled Unity exceptions.
  };
  canvas.addEventListener('click', event => { if (event.isTrusted) request(); }, true);
  document.addEventListener('pointerlockchange', () => {
    if (owns() && !wanted && exit) { exit(); return; }
    running = false;
    clearTimeout(guard);
    syncHint();
  });
  document.addEventListener('pointerlockerror', () => { if (running) failed(token); });
  document.addEventListener('visibilitychange', () => syncHint());
  window.addEventListener('game-ready', () => setTimeout(syncHint, 950));
  window.addEventListener('game-load-error', stopped);
})();
