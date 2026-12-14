(() => {
  'use strict';
  const modal = document.createElement('dialog');
  modal.id = 'crack-room-dialog';
  modal.setAttribute('aria-labelledby', 'cr-room-heading');
  modal.innerHTML = '<button class="cr-room-title" type="button"><span id="cr-room-heading"></span><svg viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true"></svg></button><p class="cr-room-status" id="cr-room-status" aria-live="polite"></p><form novalidate><div class="cr-room-field"><label class="cr-room-label" for="cr-room-code">Room Code</label><input id="cr-room-code" class="cr-room-code" name="code" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-describedby="cr-room-status"></div><div class="cr-room-actions"><button type="button" class="cr-room-action secondary cr-room-back">Back</button><button type="submit" class="cr-room-action cr-room-primary"></button></div></form>';
  document.body.append(modal);
  const title = modal.querySelector('.cr-room-title');
  const heading = title.firstElementChild;
  const cracks = title.lastElementChild;
  const status = modal.querySelector('.cr-room-status');
  const field = modal.querySelector('.cr-room-field');
  const code = modal.querySelector('.cr-room-code');
  const primary = modal.querySelector('.cr-room-primary');
  const back = modal.querySelector('.cr-room-back');
  const form = modal.querySelector('form');
  let mode = 'join', kind = 'form', count = 0, resetTimer = 0;
  const labelImages = {
    'Host Game':'host-game', 'Join Game':'join-game', 'Back':'back', 'Cancel':'cancel',
    'Copy Code':'copy-code', 'Copied!':'copied', 'Joining…':'joining'
  };
  const assetBase = new URL('.', document.currentScript.src);
  function label(node, text) {
    node.replaceChildren();
    const accessible=document.createElement('span');
    accessible.textContent=text;
    node.append(accessible);
    if (!labelImages[text]) return;
    const img=new Image();
    img.alt='';
    img.className='cr-room-wordmark';
    img.setAttribute('aria-hidden','true');
    img.onload=() => {
      if (accessible.parentNode!==node) return;
      accessible.classList.add('cr-room-sr');
      node.append(img);
    };
    img.src=new URL('cr-room-'+labelImages[text]+'.png',assetBase).href;
  }

  const bridge = (method, value) => {
    const instance = window.CRACKUnity;
    if (!instance) return false;
    if (typeof value === 'string') instance.SendMessage('CloudLobbyPanel', method, value);
    else instance.SendMessage('CloudLobbyPanel', method);
    return true;
  };
  function resetCracks() {
    clearTimeout(resetTimer);
    count = 0;
    cracks.replaceChildren();
    title.classList.remove('shake', 'has-cracks');
  }
  function crack(event) {
    if (count >= 5) resetCracks();
    const bounds = title.getBoundingClientRect();
    const x = event.detail ? Math.max(26, Math.min(374, (event.clientX - bounds.left) * 400 / bounds.width)) : 195 + ((count % 2) ? 38 : -25);
    const y = event.detail ? Math.max(14, Math.min(50, (event.clientY - bounds.top) * 64 / bounds.height)) : 31;
    const d = count % 2 ? -1 : 1;
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d', 'M '+(x-12*d)+' 0 l '+(7*d)+' '+(y*.46)+' '+(-5*d)+' '+(y*.28)+' '+(10*d)+' '+(y*.26)+' '+(12*d)+' 8 '+(-4*d)+' 10 '+(15*d)+' '+Math.max(4,46-y)+' M '+x+' '+y+' l '+(-16*d)+' 7 '+(-5*d)+' 12 '+(-20*d)+' 8 M '+x+' '+y+' l '+(24*d)+' -6 '+(10*d)+' 4 '+(28*d)+' -8');
    cracks.appendChild(path);
    count++;
    title.classList.add('has-cracks');
    title.classList.remove('shake');
    requestAnimationFrame(() => { if (modal.open && count) title.classList.add('shake'); });
    clearTimeout(resetTimer);
    resetTimer = setTimeout(resetCracks, count >= 5 ? 530 : 2700);
  }
  function setStatus(text, error=false) {
    status.textContent = String(text || '');
    status.dataset.error = String(error);
  }
  function hide() {
    resetCracks();
    code.value = '';
    if (modal.open) modal.close();
    document.querySelector('#unity-canvas')?.focus({preventScroll:true});
  }
  function close() {
    if (!bridge('BrowserRoomClose')) hide();
  }
  function state(next, message, value) {
    const previous = kind;
    kind = next;
    if (mode === 'join') {
      const pending = kind === 'pending';
      code.readOnly = pending;
      primary.disabled = pending;
      label(primary,pending ? 'Joining…' : 'Join Game');
      label(back,pending ? 'Cancel' : 'Back');
      if (kind === 'error') {
        code.setAttribute('aria-invalid', 'true');
        code.focus();
      }
    } else {
      const ready = kind === 'ready';
      field.hidden = !ready;
      code.readOnly = true;
      code.value = ready ? value : '';
      primary.disabled = !ready;
      label(primary,'Copy Code');
      if (ready && previous !== 'ready') primary.focus();
    }
    setStatus(message, kind === 'error');
  }
  function open(next) {
    mode = next === 'invite' ? 'invite' : 'join';
    resetCracks();
    label(heading,mode === 'invite' ? 'Host Game' : 'Join Game');
    title.setAttribute('aria-label', 'Crack the '+heading.textContent+' title');
    field.hidden = mode === 'invite';
    code.placeholder = mode === 'join' ? 'Paste room code' : '';
    code.removeAttribute('aria-invalid');
    code.value = '';
    label(back,'Back');
    if (document.pointerLockElement) document.exitPointerLock();
    if (!modal.open) modal.showModal();
    state(mode === 'invite' ? 'pending' : 'form',
      mode === 'invite' ? 'Getting your room code…' : 'Enter the room code from your host.', '');
    (mode === 'join' ? code : back).focus();
  }
  async function copyCode() {
    if (kind !== 'ready' || !/^[a-f0-9]{32}$/.test(code.value)) return;
    const value = code.value;
    let copied = false;
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch {
      if (!modal.open || code.value !== value) return;
      code.focus(); code.select();
      try { copied = document.execCommand('copy'); } catch { /* code remains selected */ }
    }
    if (!modal.open || code.value !== value) return;
    if (copied) {
      label(primary,'Copied!');
      setStatus('Room code copied.');
      primary.focus();
    } else {
      setStatus('Code selected. Press Ctrl+C or ⌘C to copy.', true);
    }
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (mode === 'invite') { void copyCode(); return; }
    if (kind === 'pending') return;
    const value = code.value.trim().toLowerCase();
    if (!/^[a-f0-9]{32}$/.test(value)) {
      code.setAttribute('aria-invalid', 'true');
      setStatus('Enter the 32-character code from your host.', true);
      code.focus();
      return;
    }
    if (!bridge('BrowserRoomJoin', value)) setStatus('The game is still starting. Try again in a moment.', true);
  });
  code.addEventListener('input', () => {
    code.removeAttribute('aria-invalid');
    if (status.dataset.error === 'true') setStatus('Enter the room code from your host.');
  });
  code.addEventListener('click', () => { if (mode === 'invite') code.select(); });
  title.addEventListener('click', crack);
  back.addEventListener('click', close);
  modal.addEventListener('cancel', event => { event.preventDefault(); close(); });
  modal.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
  });
  window.CrackRoomDialog = {open,state,hide};
})();
