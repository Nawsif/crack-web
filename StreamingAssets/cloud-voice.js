(() => {
  'use strict';
  const source = document.currentScript?.src ?? new URL('StreamingAssets/cloud-voice.js',document.baseURI).href;
  let closeCurrent=()=>{};
  function open(url){
    closeCurrent();
    const box=document.createElement('div');
    box.style.cssText='position:fixed;top:12px;right:12px;z-index:2147483640;display:flex;gap:8px;align-items:center;padding:6px;background:#191719e8;color:white;font:13px sans-serif;border-radius:6px';
    const label=document.createElement('span');label.textContent='Voice off';
    const enable=document.createElement('button');enable.type='button';enable.textContent='Enable voice';
    const talk=document.createElement('button');talk.type='button';talk.textContent='Hold to talk (V)';talk.disabled=true;
    talk.style.touchAction='none';
    box.append(label,enable,talk);document.body.append(box);
    let ws,context,node,stream,mic,requested,holding=false,ended=false,enabled=false,starting=false,keyHeld=false;
    const setTalk=on=>{
      holding=on;
      if(stream)for(const track of stream.getAudioTracks())track.enabled=on;
      node?.port.postMessage({kind:'talk',on});
      if(enabled)label.textContent=on&&stream?'Transmitting…':'Voice ready';
    };
    const teardown=()=>{
      setTalk(false);enabled=false;
      mic?.disconnect();mic=null;
      if(stream)for(const track of stream.getTracks())track.stop();
      stream=null;requested=null;
      if(ws){const old=ws;ws=null;old.close();}
      node?.disconnect();node=null;
      if(context){const old=context;context=null;old.close().catch(()=>{});}
      talk.disabled=true; enable.textContent='Enable voice';
    };
    closeCurrent=()=>{
      ended=true;teardown();box.remove();
      window.removeEventListener('blur',release);
      document.removeEventListener('visibilitychange',hidden);
      window.removeEventListener('keydown', keyDown, true);
      window.removeEventListener('keyup', keyUp, true);
    };
    const release=()=>{keyHeld=false;setTalk(false);};
    const hidden=()=>{if(document.hidden){release();node?.port.postMessage({kind:'flush'});}};
    window.addEventListener('blur',release);
    document.addEventListener('visibilitychange',hidden);
    enable.addEventListener('click',async()=>{
      if(enabled){teardown();label.textContent='Voice off';return;}
      if(starting)return;
      if(!window.AudioContext||!isSecureContext){label.textContent='Voice needs HTTPS or localhost';return;}
      starting=true;enable.disabled=true;
      try{
        context=new AudioContext({latencyHint:'interactive'});
        await context.resume();
        await context.audioWorklet.addModule(new URL('cloud-voice-worklet.js',source));
        if(ended)return;
        node=new AudioWorkletNode(context,'room-voice-audio',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
        node.connect(context.destination);
        ws=new WebSocket(url);
        ws.binaryType='arraybuffer';
        node.port.onmessage=({data})=>{
          if(data.kind==='audio'&&holding&&ws?.readyState===1&&ws.bufferedAmount<2048)ws.send(data.frame);
        };
        ws.onmessage=({data})=>{
          if(data instanceof ArrayBuffer&&data.byteLength===324){
            const id=new DataView(data).getUint32(0,true);
            node?.port.postMessage({kind:'audio',id,frame:new Uint8Array(data,4)},[data]);
          }
        };
        ws.onopen=()=>{if(!ended){enabled=true;talk.disabled=false;enable.textContent='Turn off';label.textContent='Voice ready';}};
        ws.onclose=()=>{if(ws&& !ended){teardown();label.textContent='Voice disconnected';}};
        ws.onerror=()=>{if(!ended){teardown();label.textContent='Voice connection failed';}};
        label.textContent='Connecting voice…';
      }catch{teardown();if(!ended)label.textContent='Voice is not available in this browser';}
      finally{starting=false;enable.disabled=false;}
    });
    const press=async e=>{
      if(!enabled||ended)return;
      if(e.type==='keydown'&&(e.repeat||(e.code!=='Space'&&e.code!=='Enter'&&e.code!=='KeyV')))return;
      e.preventDefault();
      if(e.type==='pointerdown')try{talk.setPointerCapture(e.pointerId);}catch{}
      setTalk(true);
      if(stream||requested)return;
      const intended=context;
      const pending=navigator.mediaDevices?.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
      if(!pending){setTalk(false);label.textContent='Microphone unavailable';return;}
      requested=pending;
      try{
        const allowed=await pending;
        if(!enabled||ended||context!==intended){for(const t of allowed.getTracks())t.stop();return;}
        stream=allowed;
        mic=context.createMediaStreamSource(stream);
        mic.connect(node);
        setTalk(holding);
      }catch{if(!ended&&context===intended){setTalk(false);label.textContent='Microphone permission denied';}}
      finally{if(requested===pending)requested=null;}
    };
    const keyDown=e=>{
      if(!enabled||ended||e.repeat||e.code!=='KeyV'||e.ctrlKey||e.metaKey||e.altKey)return;
      const active=document.activeElement;
      if(!document.pointerLockElement && active?.tagName!=='CANVAS')return;
      keyHeld=true;press(e);
    };
    const keyUp=e=>{if(e.code==='KeyV'&&keyHeld)release();};
    window.addEventListener('keydown',keyDown,true);
    window.addEventListener('keyup',keyUp,true);
    talk.addEventListener('pointerdown',press);
    talk.addEventListener('keydown',press);
    for(const evt of ['pointerup','pointercancel','lostpointercapture','keyup','blur'])talk.addEventListener(evt,release);
  }
  window.CRACKRoomVoice={open,close:()=>closeCurrent()};
})();