function zip(files){
 let data=[],dir=[],offset=0,le=(x,l=4)=>Array.from({length:l},(_,i)=>x>>8*i&255),count=le(files.length,2)
 for(let [name,x] of files){
 let crc=-1;for(let b of x){crc^=b;for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}
 let common=[20,0,0,0,0,0,0,0,33,0,...le(~crc),...le(x.length),...le(x.length),...le(name.length,2),0,0],str=Array.from(name,c=>c.charCodeAt(0))
 let head=new Uint8Array([80,75,3,4,...common,...str]);data.push(head,x)
 dir.push(80,75,1,2,20,0,...common,...Array(10).fill(0),...le(offset),...str);offset+=head.length+x.length
 }
 return new Blob([...data,new Uint8Array(dir),new Uint8Array([80,75,5,6,0,0,0,0,...count,...count,...le(dir.length),...le(offset),0,0])])
}
function wav(x){
 let channels=x.right?2:1,b=new ArrayBuffer(44+x.length*3*channels),d=new DataView(b),put=(i,v)=>d.setUint32(i,v,true)
 Array.from('RIFF    WAVEfmt     ').forEach((c,i)=>d.setUint8(i,c.charCodeAt(0)))
 put(4,b.byteLength-8);put(16,16);put(20,1+channels*65536);put(24,SR);put(28,SR*3*channels);put(32,24*65536+3*channels);put(36,0x61746164);put(40,x.length*3*channels)
 for(let j=0;j<channels;j++)(j?x.right:x).forEach((v,i)=>{let k=(i*channels+j)*3+44,y=Math.round(clamp(v,-1,1)*8388607);d.setUint8(k,y);d.setUint8(k+1,y>>8);d.setUint8(k+2,y>>16)});return new Uint8Array(b)
}
function cancelTake(){
 if(!rec)return
 if(rec.singing)return abandonLead()
 let {stream,node,source,timer}=rec;clearInterval(timer);node?.disconnect();source?.disconnect();stream?.getTracks().forEach(t=>t.stop());rec=null;if(!src&&!live?.read())playing=false
 $('hum').textContent='Whistle or sing';$('vocal').textContent='Record vocals'
 for(let id of ['hum','vocal'])$(id).classList.remove('hot')
 say('Recording canceled')
}
async function record(lead){
 if(lead)return rec?.quick?finishLead(rec):singLead('',null,null,true)
 if(rec)return cancelTake()
 const resumeListening=handsFree
 if(!s.ch.length){s=clone(s);fit(s,4)}
 endListening();unlock()
 let ticket=rec={},id=lead?'hum':'vocal';$(id).classList.add('hot');$(id).textContent='Cancel';say('Allow the microphone. Wear headphones to avoid recording the speakers.')
 try{
 let stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
 if(ticket!==rec){stream.getTracks().forEach(t=>t.stop());return}
 ticket.stream=stream
 if(!playing){if(s.sounds.length)play(true);else{origin=audio.currentTime+1.5;playing=true}}
 let source=ticket.source=audio.createMediaStreamSource(stream),node=ticket.node=audio.createScriptProcessor(1024,1,1)
 let start=origin+Math.ceil((audio.currentTime+.85-origin)/loopSeconds())*loopSeconds(),len=loopSeconds(),x=new Float32Array(Math.round(len*SR)),offset=0
 node.onaudioprocess=e=>{
 if(rec!==ticket)return
 let d=e.inputBuffer.getChannelData(0),t=e.playbackTime-2*d.length/audio.sampleRate-start
 if(!Number.isFinite(t))t=audio.currentTime-start
 offset=Math.max(offset,Math.round(t*SR))
 while(offset<x.length){let j=Math.round((offset/SR-t)*audio.sampleRate);if(j>=d.length)break;x[offset++]=d[Math.max(0,j)]}
 if(offset>=x.length){cancelTake();finishTake(x,lead)
 if(resumeListening&&!document.hidden){handsFree=true;retries=0;startListening()}}
 }
 source.connect(node);node.connect(audio.destination)
 ticket.timer=setInterval(()=>{let t=(audio.currentTime-start)/len;if(t>1.2){cancelTake();return say('Capture timed out. Try another microphone.')}say(t<0?'Get ready • '+Math.ceil(-t*span(s)/4)+' beats to bar one':'Recording • bar '+Math.min(s.ch.length,1+Math.floor(t*s.ch.length))+' of '+s.ch.length)},60)
 }catch(e){cancelTake();say('Mic unavailable • Allow microphone access.')}
}
function save(filename,data,type){
 let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([data],{type}));link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function finishTake(x,lead){
 let n=clone(s),peak=x.reduce((p,v)=>Math.max(p,Math.abs(v)),0)
 if(peak<.01)return say('No signal. Check your microphone.')
 let v
 if(lead){let notes=transcribe(x);if(!notes.length)return say('Try a clearer melody.');v=make('lead',{notes,program:80})}
 else v=make('voice',{mode:'voice',audio:x.map(y=>y*.6/peak)})
 mem.clear()
 n.sounds.push(v);n.focus=v.name;commit(n,lead?'Your melody':'Your vocal')
 if(lead)emitEvent({event:'transcribe_notes',track:'topline',notes:v.notes.map(([t,m,d])=>({beat:t/4,hz:+(440*2**((m-69)/12)).toFixed(2),dur:+(d*15/n.bpm).toFixed(4),midi:m}))})
 else emitEvent({event:'record.complete',track:'voice',dur:x.length/SR})
}
function midi(n,plain=false){
 const str=x=>Array.from(x,c=>c.charCodeAt(0)),be=(n,l)=>Array.from({length:l},(_,i)=>n>>8*(l-i-1)&255),vl=n=>{let a=[n&127];while(n>>=7)a.unshift(128|n&127);return a}
 let chunks=[],count=0
 function chunk(events){let last=0,d=[];for(let [t,...msg] of events.sort((a,b)=>a[0]-b[0])){d.push(...vl(t-last),...msg);last=t}d.push(...vl(span(n)*120-last),255,47,0);chunks.push(...str('MTrk'),...be(d.length,4),...d);count++}
 chunk([[0,255,81,3,...be(Math.round(6e7/n.bpm),3)]])
 for(let v of n.sounds){if(v.muted)continue;let notes=score(n,v);if(!notes.length)continue
 let c=['kick','snare','hat'].includes(v.mode)?9:plain?0:count%15>=9?count%15+1:count%15,e=[[0,255,3,v.name.length,...str(v.name.replace(/[^ -~]/g,"_"))]]
 if(c!==9&&!plain)e.push([0,192+c,Math.max(0,programFor(v))])
 for(let {t,m,d,g} of notes)e.push([Math.round(t*120),144+c,Math.round(m),clamp(Math.round(expression(v,{t,m,g})*(plain?1:Math.min(1,v.gain/.7))),1,127)],[Math.min(span(n)*120,Math.round((t+d)*120)),128+c,Math.round(m),0]);chunk(e)}
 return new Uint8Array([...str('MThd'),0,0,0,6,0,1,...be(count,2),1,224,...chunks])
}

function parts(n){
 let files=[],drums=[]
 for(let [i,v] of n.sounds.entries()){
 if(v.muted||!score(n,v).length)continue
 if(['kick','snare','hat'].includes(v.mode))drums.push(v)
 else files.push([(i+1)+'-'+v.name.replace(/[^a-z0-9]/gi,'-')+'.mid',midi({...n,sounds:[v]},true)])
 }
 if(drums.length)files.push(['Drums.mid',midi({...n,sounds:drums},true)])
 return files
}
