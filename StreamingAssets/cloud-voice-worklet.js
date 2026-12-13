class RoomVoiceAudio extends AudioWorkletProcessor {
  constructor() {
    super();
    this.talking = false;
    this.phase = 0;
    this.frame = new Uint8Array(320);
    this.used = 0;
    this.peers = new Map();
    this.port.onmessage = ({data}) => {
      if (data.kind === 'talk') {
        this.talking = data.on;
        this.used = 0;
        this.phase = 0;
      } else if (data.kind === 'audio') {
        let peer = this.peers.get(data.id);
        if (!peer) {
          if (this.peers.size >= 8) return;
          peer = {frames:[],at:0,clock:0,ready:false,idle:0};
          this.peers.set(data.id,peer);
        }
        peer.idle=0;
        if (peer.frames.length >= 6) {
          peer.frames.splice(0,peer.frames.length-3);
          peer.at=0;
        }
        peer.frames.push(data.frame);
        if (peer.frames.length >= 3) peer.ready=true;
      } else if (data.kind === 'flush') this.peers.clear();
    };
  }
  encode(x) {
    const n=Math.min(1,Math.abs(x));
    const c=Math.log1p(255*n)/Math.log(256);
    return Math.round(127.5+(x<0?-127.5:127.5)*c);
  }
  decode(b) {
    const q=(b-127.5)/127.5;
    return Math.sign(q)*Math.expm1(Math.abs(q)*Math.log(256))/255;
  }
  process(inputs,outputs) {
    const input=inputs[0]?.[0];
    if(this.talking&&input)for(let i=0;i<input.length;i++){
      this.phase+=16000;
      if(this.phase>=sampleRate){
        this.phase-=sampleRate;
        this.frame[this.used++]=this.encode(input[i]);
        if(this.used===320){
          this.port.postMessage({kind:'audio',frame:this.frame},[this.frame.buffer]);
          this.frame=new Uint8Array(320);this.used=0;
        }
      }
    }
    const out=outputs[0]?.[0];
    if(!out)return true;
    for(const [id,peer] of this.peers){
      peer.idle+=out.length;
      if(peer.idle>sampleRate*2){this.peers.delete(id);continue;}
      if(!peer.ready)continue;
      for(let i=0;i<out.length;i++){
        const frame=peer.frames[0];
        if(!frame){peer.ready=false;break;}
        const a=this.decode(frame[peer.at]);
        const b=this.decode(peer.at===319?(peer.frames[1]?.[0]??frame[319]):frame[peer.at+1]);
        out[i]+=0.8*(a+(b-a)*peer.clock);
        peer.clock+=16000/sampleRate;
        while(peer.clock>=1){
          peer.clock-=1;
          if(++peer.at===320){peer.at=0;peer.frames.shift();break;}
        }
      }
    }
    for(let i=0;i<out.length;i++)out[i]=Math.max(-1,Math.min(1,out[i]));
    return true;
  }
}
registerProcessor('room-voice-audio',RoomVoiceAudio);