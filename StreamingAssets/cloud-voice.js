(() => {
  'use strict';
  const source = document.currentScript.src;
  let closeRoom = () => {};

  function open(url) {
    closeRoom();
    if (!isSecureContext || !window.AudioContext || !window.AudioWorkletNode) return;

    let socket, context, node, stream, mic, pending;
    let holding = false, ended = false;
    const listener = new AbortController();
    const listen = (target, type, fn, capture = false) =>
      target.addEventListener(type, fn, {capture, signal: listener.signal});

    function setTalk(on) {
      holding = on;
      if (stream) for (const track of stream.getAudioTracks()) track.enabled = on;
      node?.port.postMessage({kind: 'talk', on});
    }

    function close() {
      if (ended) return;
      ended = true;
      listener.abort();
      setTalk(false);
      mic?.disconnect();
      for (const track of stream?.getTracks() ?? []) track.stop();
      node?.disconnect();
      if (socket && socket.readyState < WebSocket.CLOSING) socket.close();
      if (context && context.state !== 'closed') context.close().catch(() => {});
    }
    closeRoom = close;

    function unlock() {
      if (context?.state === 'suspended') context.resume().catch(() => {});
    }

    listen(window, 'pointerup', unlock, true);
    listen(window, 'keydown', unlock, true);
    listen(window, 'blur', () => setTalk(false));
    listen(document, 'visibilitychange', () => {
      if (document.hidden) {
        setTalk(false);
        node?.port.postMessage({kind:'flush'});
      }
    });

    listen(window, 'keydown', async event => {
      if (event.code !== 'KeyV' || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!document.pointerLockElement && document.activeElement?.id !== 'unity-canvas') return;
      if (document.hidden || ended) return;
      event.preventDefault();
      setTalk(true);
      if (stream || pending || !navigator.mediaDevices?.getUserMedia) return;
      try {
        pending = navigator.mediaDevices.getUserMedia({
          audio:{channelCount:1, echoCancellation:true, noiseSuppression:true, autoGainControl:true},
          video:false
        });
        const allowed = await pending;
        if (ended || !holding) {
          for (const track of allowed.getTracks()) track.stop();
          return;
        }
        stream = allowed;
        mic = context.createMediaStreamSource(stream);
        if (node) mic.connect(node);
      } catch (error) {
        setTalk(false);
        if (!ended) console.warn('[CRACK voice] Microphone unavailable:', error.message);
      } finally {
        pending = null;
      }
    }, true);
    listen(window, 'keyup', event => {
      if (event.code === 'KeyV' && holding) setTalk(false);
    }, true);

    (async () => {
      try {
        context = new AudioContext({latencyHint:'interactive'});
        unlock();
        socket = new WebSocket(url);
        socket.binaryType = 'arraybuffer';
        socket.onclose = close;
        socket.onerror = close;
        socket.onmessage = ({data}) => {
          if (node && !document.hidden && data instanceof ArrayBuffer && data.byteLength === 324) {
            const id = new DataView(data).getUint32(0, true);
            node.port.postMessage({kind:'audio', id, frame:new Uint8Array(data, 4)}, [data]);
          }
        };
        await context.audioWorklet.addModule(new URL('cloud-voice-worklet.js', source));
        if (ended) return;
        node = new AudioWorkletNode(context, 'room-voice-audio', {numberOfInputs:1, numberOfOutputs:1, outputChannelCount:[1]});
        node.connect(context.destination);
        mic?.connect(node);
        node.port.postMessage({kind:'talk', on:holding});
        node.port.onmessage = ({data}) => {
          if (data.kind === 'audio' && holding && socket.readyState === WebSocket.OPEN && socket.bufferedAmount < 2048) {
            socket.send(data.frame);
          }
        };
      } catch (error) {
        if (!ended) console.warn('[CRACK voice] Voice unavailable:', error.message);
        close();
      }
    })();
  }

  window.CRACKRoomVoice = {open, close: () => closeRoom()};
})();
