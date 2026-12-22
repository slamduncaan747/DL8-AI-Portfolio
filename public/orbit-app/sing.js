// Microphone audio never enters the model prompt. Hold raw PCM only during review.
let melodyWorklet=null
async function leadInput(ctx,accept){
 if(ctx.audioWorklet&&typeof AudioWorkletNode==='function'){
 try{
 if(!melodyWorklet){
 const code=`class OrbitCapture extends AudioWorkletProcessor{
 constructor(){super();this.buffer=new Float32Array(512);this.used=0}
 process(inputs){
 const data=inputs[0]?.[0]
 if(data)for(let i=0;i<data.length;i++){
 if(!this.used)this.start=(currentFrame+i)/sampleRate
 this.buffer[this.used++]=data[i]
 if(this.used===512){this.port.postMessage({samples:this.buffer,time:this.start},[this.buffer.buffer]);this.buffer=new Float32Array(512);this.used=0}
 }
 return true
 }}
 registerProcessor('orbit-capture',OrbitCapture)`
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
 melodyWorklet=ctx.audioWorklet.addModule(url).finally(()=>URL.revokeObjectURL(url))
 }
 await melodyWorklet
 const node=new AudioWorkletNode(ctx,'orbit-capture',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]})
 node.port.onmessage=({data})=>accept(data.samples,data.time)
 return node
 }catch{}
 }
 const node=ctx.createScriptProcessor(1024,1,1)
 node.onaudioprocess=e=>{const x=e.inputBuffer.getChannelData(0);accept(x,ctx.currentTime-x.length/ctx.sampleRate)}
 return node
}
function stopLeadMic(t){
 clearInterval(t.timer);clearTimeout(t.timeout)
 if(t.node?.port)t.node.port.close()
 if(t.node)t.node.onaudioprocess=null
 t.source?.disconnect();t.node?.disconnect();t.silent?.disconnect()
 t.stream?.getTracks().forEach(track=>track.stop())
 t.node=t.source=t.stream=null;t.capturing=false
}
function stopLeadPreview(t){
 t.turn=(t.turn||0)+1
 clearTimeout(t.previewTimer);clearInterval(t.cursorTimer);t.cursor=null
 $('takeStop').hidden=true
 if(t.rawSource){t.rawSource.stop();t.rawSource=null}
 if(t.preview){t.preview.stop();t.preview=null}
}
function leaveLead(t){
 stopLeadMic(t);stopLeadPreview(t)
 rec=null;$('singBox').close();$('hum').textContent='Sing or whistle'
 if(t.listen&&!document.hidden){handsFree=true;retries=0;startListening()}
}
function abandonLead(){
 const t=rec
 if(!t?.singing)return
 leaveLead(t)
 if(t.playing&&!playing)play(true,t.position)
 if(!t.playing&&playing)play(false)
 say('Take discarded. Your song is unchanged.')
}
function plotLead(t){
 const canvas=$('takePlot'),ctx=canvas.getContext('2d')
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const ratio=Math.min(2,window.devicePixelRatio||1)
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 ctx.setTransform(ratio,0,0,ratio,0,0)
 const {notes,frames}=t.tracker,at=t.edit?(t.original.at(-1)?.end||0)+.14:frames.at(-1)?.time||0
 const spanSec=t.edit?Math.max(1,at+.1):Math.max(4,Math.min(at+.35,9))
 const from=t.edit?0:Math.max(at+.35-spanSec,0)
 const shown=notes.filter(n=>n.end>from),center=shown.length?Math.round((Math.min(...shown.map(x=>x.midi))+Math.max(...shown.map(x=>x.midi)))/2):60
 const distance=Math.max(7,...shown.map(n=>Math.abs(n.midi-center)+2))
 const line=(h-16)/(2*distance)
 const x=sec=>32+(sec-from)*(w-43)/spanSec,y=m=>h/2+(center-m)*line
 ctx.font='10px system-ui';ctx.textBaseline='middle'
 for(let m=center-distance;m<=center+distance;m++){
 ctx.fillStyle=m%12===0?'#c7b6fa38':'#cec0fc12';ctx.fillRect(30,y(m),w-30,1)
 if(m%Math.max(3,Math.ceil(17/line))===0){ctx.fillStyle='#ac9dc1';ctx.fillText(midiLabel(m),4,y(m))}
 }
 const beat=60/s.bpm,first=notes[0]?.start||0
 for(let i=Math.floor((from-first)/beat);i<=(from+spanSec-first)/beat;i++){
 ctx.fillStyle=i%4?'#ffffff0b':'#ffffff22';ctx.fillRect(x(i*beat+first),0,1,h)
 }
 t.boxes=[]
 notes.forEach((n,i)=>{
 const l=x(n.start),top=y(n.midi)-line*.4,width=Math.max(3,x(n.end)-l)
 t.boxes.push({l,top,width,line})
 ctx.fillStyle=t.edit&&t.selected===i?'#ffd491':'#72dec1a8'
 ctx.beginPath();ctx.roundRect(l,top,width,line*.8,Math.min(4,width/2));ctx.fill()
 if(width>26&&line>12){ctx.fillStyle='#101528';ctx.fillText(midiLabel(n.midi),l+4,y(n.midi))}
 })
 ctx.strokeStyle=t.edit?'#e4dbff77':'#fff1ec';ctx.lineWidth=1.65;ctx.beginPath()
 let connected=false
 for(let i=t.edit?0:Math.max(0,frames.length-Math.ceil(spanSec*100)-10);i<frames.length;i++){
 const f=frames[i];if(f.time>at)break;if(!f.pitch){connected=false;continue}
 ctx[connected?'lineTo':'moveTo'](x(f.time),y(f.pitch));connected=true
 }
 ctx.stroke()
 if(t.edit&&t.cursor!=null){ctx.fillStyle='#fff8cb';ctx.fillRect(x(t.cursor),0,1.8,h)}
 if(!t.edit){
 ctx.fillStyle='#ffbc9f';ctx.fillRect(x(at),0,1.5,h)
 const last=frames.at(-1)
 $('takePitch').textContent=last?.pitch?midiLabel(last.pitch):'—'
 $('takePitch').title=last?.pitch?Math.round(midiHz(last.pitch))+' Hz':''
 $('takeTime').textContent=at.toFixed(1)+' s'
 $('takeLevel').value=Math.min(1,Math.sqrt((last?.rms||0)*6))
 }
}
function paintLead(t){
 if(rec!==t)return
 if(t.edit){
 const n=t.tracker.notes[t.selected]
 $('takePitch').textContent=n?midiLabel(n.midi):'—'
 $('takeSelected').textContent=n?'Note '+(t.selected+1)+' · '+midiLabel(n.midi):'Tap a note'
 $('takeStatus').textContent=t.tracker.notes.length+' notes · '+s.bpm+' BPM'
 $('takeHint').textContent=(t.truncated?'Trimmed to song length. ':'')+'Drag to correct pitch. The fine line is your original take.'
 $('takeDrop').disabled=t.tracker.notes.length===1
 }else if(t.capturing){
 const heard=t.tracker.notes.length
 $('takeStatus').textContent=heard?(t.tracker.notes.at(-1).whistle?'Whistling':'Capturing')+' · '+heard+(heard===1?' note':' notes'):'Sing, hum or whistle whenever you’re ready'
 $('takeHint').textContent=heard?$('takeAuto').checked?'Pause for 1.7 seconds to finish.':'Tap Finish at the end of your phrase.':'One melody at a time, close to the microphone.'
 $('takeDone').disabled=!heard
 }
 plotLead(t)
}
function takeSettings(t){
 const n=clone(s),notes=t.tracker.notes
 if(!n.ch.length){
 const bars=Math.ceil((notes.at(-1).end-notes[0].start-.035)*n.bpm/240)
 fit(n,Math.min(32,Math.max(1,bars)))
 }
 const v=leadVoice(leadChoice.sound,leadChoice.tone)
 let name=t.replace||'lead'
 if(!t.replace)for(let j=2;n.sounds.some(x=>x.name===name);j++)name='lead '+j
 Object.assign(v,{name,seed:t.seed,sung:true})
 const auto=leadOctave(notes,v),octave=$('takeOct').value==='auto'?auto:+$('takeOct').value
 $('takeAutoOct').textContent='Auto'+(auto?' ('+(auto>0?'+':'−')+Math.abs(auto)+')':'')
 if(!s.ch.length)melodyHarmony(n,shapeMelody(notes,n,0))
 $('takeKeyText').textContent=' Fit '+n.key
 v.notes=shapeMelody(notes,n,$('takeBar').checked?0:t.phase,{timing:+$('takeGrid').value,octave,inKey:$('takeKey').checked})
 if(t.replace)n.sounds[n.sounds.findLastIndex(p=>p.name===t.replace)]=v
 else n.sounds.push(v)
 n.focus=name
 return {n:!s.sounds.length&&$('takeBacking').checked?backMelody(n):check(n),v}
}
async function auditionLead(t,mode){
 if(!t?.edit||rec!==t)return
 unlock();stopLeadPreview(t)
 if(playing)play(false)
 const {n,v}=takeSettings(t),turn=t.turn=(t.turn||0)+1
 // Fetch the chosen instrument first, so the preview is the sound you picked.
 const heard=mode==='band'?n:{...n,sounds:[v]}
 if(mode!=='raw'&&window.AudioContext&&requests(heard).some(q=>!samples.has(q.id)&&!missing.has(q.id))){
 const valid=()=>rec===t&&t.turn===turn
 $('takeHint').textContent='Loading '+v.timbre+'…'
 await preload(heard,()=>{},valid).catch(()=>{})
 if(!valid())return
 paintLead(t)
 }
 const started=audio.currentTime
 $('takeStop').hidden=false
 t.cursorTimer=setInterval(()=>{if(rec!==t)return;t.cursor=audio.currentTime-started+t.tracker.notes[0].start-(mode==='raw'?.08:.045);plotLead(t)},43)
 if(mode==='raw'){
 const b=audio.createBuffer(1,t.length,t.rate);b.copyToChannel(t.data.subarray(0,t.length),0)
 const source=t.rawSource=audio.createBufferSource();source.buffer=b;source.connect(audio.destination)
 source.onended=()=>{if(t.rawSource===source){t.rawSource=null;stopLeadPreview(t);paintLead(t)}}
 source.start(0,Math.max(0,t.tracker.notes[0].start-.08))
 }else{
 const preview=t.preview=live??(live=makeLive(audio))
 const start=$('takeBar').checked?0:Math.max(0,Math.floor(t.phase))
 preview.queue(heard,start)
 t.previewTimer=setTimeout(()=>{stopLeadPreview(t);paintLead(t)},Math.min(span(n)*15/n.bpm,t.tracker.notes.at(-1).end-t.tracker.notes[0].start+.55)*1000+40)
 }
}
function keepLead(t){
 if(!t?.edit||rec!==t)return
 const {n,v}=takeSettings(t)
 leaveLead(t)
 commit(n,title(v.timbre)+' part · '+v.notes.length+' notes')
 emitEvent({event:'transcribe_notes',track:v.name,inst:v.timbre,notes:v.notes.map(([time,m,d,g])=>({beat:time/4,midi:m,hz:+midiHz(m).toFixed(2),dur:+(d*15/n.bpm).toFixed(3),velocity:g}))})
 say(title(v.timbre)+' part added · try “give the lead a harmony” or “sing it again”.')
}
function finishLead(t){
 if(rec!==t||t.edit)return
 stopLeadMic(t)
 if(!t.tracker.notes.length)return leadProblem(t,'No clear notes yet. Hold each note a little longer, or open an audio file.')
 t.tracker.settle?.()
 t.edit=true;t.selected=0;t.original=t.tracker.notes.map(n=>({...n}))
 const unit=15/s.bpm
 t.phase=s.ch.length&&t.backing&&s.sounds.length?((t.offset+t.tracker.notes[0].start/unit)%span(s)+span(s))%span(s):0
 $('takeBar').checked=!t.phase
 $('backLabel').hidden=!!s.sounds.length;$('takeBacking').checked=false
 $('takeCapture').hidden=true;$('takeEdit').hidden=false;$('singBox').dataset.state='edit'
 $('takeTitle').textContent='Your melody'
 paintLead(t)
 if(t.listen&&!t.file){keepLead(t);return}
 auditionLead(t,'band')
}
function leadProblem(t,text){
 if(rec!==t)return
 stopLeadMic(t)
 $('takeStatus').textContent=text;$('takeHint').textContent='Check microphone access, or choose an audio file.'
 $('takeDone').textContent='Retry';$('takeDone').disabled=false
 $('singBox').dataset.state='error'
}
// Headset microphones put Bluetooth headphones into call quality. Prefer a wired
// or built-in microphone unless the person picked one.
const leadMic={id:'',list:[]}
const WIRELESS=/airpods|buds|bluetooth|hands-?free|headset|beats|bose|jabra|wh-|wf-/i
async function listMics(){
 const list=await navigator.mediaDevices.enumerateDevices?.().catch(()=>[])||[]
 leadMic.list=list.filter(d=>d.kind==='audioinput'&&d.label&&d.deviceId!=='communications')
}
function betterMic(){
 if(leadMic.id)return leadMic.id
 const usual=leadMic.list.find(d=>d.deviceId==='default')||leadMic.list[0]
 if(!usual||!WIRELESS.test(usual.label))return ''
 return leadMic.list.find(d=>d.deviceId!=='default'&&/built-?in|macbook|internal|imac/i.test(d.label)&&!WIRELESS.test(d.label))?.deviceId||''
}
// Echo cancellation and noise suppression treat a steady whistle as noise and
// change how the song sounds while the microphone is open. Keep all of it off.
const openMic=id=>navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1,...(id?{deviceId:{exact:id}}:{})}})
async function leadStream(){
 await listMics()
 let id=betterMic(),stream
 try{stream=await openMic(id)}catch(e){if(!id)throw e;leadMic.id=id='';stream=await openMic('')}
 if(!leadMic.list.length){
 await listMics()
 const better=betterMic()
 if(better&&better!==id){stream.getTracks().forEach(x=>x.stop());stream=await openMic(better)}
 }
 return stream
}
function showMics(stream){
 const now=stream.getAudioTracks()[0]?.getSettings?.().deviceId||leadMic.id
 if(leadMic.list.length)$('takeMic').replaceChildren(...leadMic.list.map(d=>new Option(d.label.replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/i,''),d.deviceId,false,d.deviceId===now)))
 $('takeMicRow').hidden=leadMic.list.length<2
}
async function singLead(replace='',file=null,previous=null){
 if(rec||thinking)return
 const old=replace&&!previous&&s.sounds.findLast(v=>v.name===replace)
 if(old&&!old.harmonics&&findLeadSound(old.timbre||''))chooseLeadSound(findLeadSound(old.timbre))
 unlock()
 if(!replace&&s.sounds.length>=32)return say('Remove one part to make room for a lead.')
 const t=rec={singing:true,replace,playing:previous?.playing??playing,listen:previous?.listen??handsFree,position:previous?.position??live?.read()?.step??0,rate:audio.sampleRate,seed:Math.floor(Math.random()*99999),tracker:melodyTracker(),length:0,offset:0,file:!!file}
 endListening()
 // From speakers the song would drown out the performance.
 t.backing=!!$('takeSong').checked&&!file
 $('takeSongRow').hidden=!s.sounds.length
 if(playing&&!t.backing)play(false)
 else if(!playing&&t.backing&&s.sounds.length)play(true,t.position)
 const box=$('singBox')
 $('takeCapture').hidden=false;$('takeEdit').hidden=true;$('takeTitle').textContent=replace?'Replace this part':'Sing or whistle a part'
 $('takeStatus').textContent=file?'Reading audio…':'Connecting microphone…'
 $('takeHint').textContent='Your recording stays on this device.'
 $('takeDone').textContent='Finish';$('takeDone').disabled=true;$('takeKey').checked=false
 $('takeInput').value='';$('takePitch').textContent='—';$('takeTime').textContent='0.0 s';$('takeLevel').value=0
 box.dataset.state='ready'
 if(!box.open)box.showModal()
 plotLead(t)
 try{
 const limit=s.ch.length?loopSeconds():Math.min(60,32*240/s.bpm)
 if(file){
 if(file.size>32000000)throw Error('Choose a shorter file.')
 const b=await audio.decodeAudioData(await file.arrayBuffer())
 if(rec!==t)return
 t.truncated=b.duration>limit;t.rate=b.sampleRate;t.data=b.getChannelData(0).slice(0,Math.floor(limit*t.rate));t.length=t.data.length
 t.tracker=readMelody(t.data,t.rate)
 return finishLead(t)
 }
 const stream=await leadStream()
 if(rec!==t){stream.getTracks().forEach(track=>track.stop());return}
 t.stream=stream;showMics(stream)
 t.data=new Float32Array(Math.ceil((limit+15)*t.rate))
 let reported=0
 const consume=pitchReader(t.rate,t.tracker.push)
 const node=await leadInput(audio,(data,time)=>{
 if(rec!==t||!t.capturing)return
 if(!t.length){
 const status=t.backing?live?.read():null
 t.offset=status?status.step+(time-audio.currentTime-(audio.outputLatency||0))*s.bpm/15:0
 }
 const chunk=data.subarray(0,t.data.length-t.length)
 for(let i=0;i<chunk.length;i+=8)t.loudest=Math.max(t.loudest||0,Math.abs(chunk[i]))
 t.data.set(chunk,t.length);t.length+=chunk.length;consume(chunk)
 const notes=t.tracker.notes,seconds=t.length/t.rate
 if(notes.length>reported){
 for(const note of notes.slice(reported))emitEvent({event:'transcribe.note_on',track:'topline',midi:note.midi,hz:+midiHz(note.midi).toFixed(1),start:+note.start.toFixed(3)})
 reported=notes.length
 }
 if(notes.length&&(seconds-notes[0].start>=limit||notes.length>=500||($('takeAuto').checked&&seconds-t.tracker.last>=1.7)))finishLead(t)
 else if(!notes.length&&seconds>12)leadProblem(t,(t.loudest||0)<.002?'This microphone is silent. Choose another one below, or check its input level.':'Sound is coming in, but no clear notes yet. Try holding each note a little longer.')
 })
 if(rec!==t){node.port?.close();node.disconnect();return}
 t.node=node;t.source=audio.createMediaStreamSource(stream);t.silent=audio.createGain();t.silent.gain.value=0
 t.source.connect(node);node.connect(t.silent).connect(audio.destination)
 t.capturing=true;box.dataset.state='record'
 t.timer=setInterval(()=>paintLead(t),43)
 t.timeout=setTimeout(()=>finishLead(t),(limit+14)*1000)
 stream.getAudioTracks()[0].onended=()=>{if(t.capturing)finishLead(t)}
 paintLead(t)
 }catch{leadProblem(t,file?'Unable to read this audio file.':'Microphone unavailable.')}
}
function retryLead(file=null){
 const old=rec;if(!old?.singing)return
 stopLeadMic(old);stopLeadPreview(old);rec=null
 if(old.playing&&!playing)play(true,old.position)
 singLead(old.replace,file,old)
}
function initMelody(){
 $('takeMic').onchange=()=>{leadMic.id=$('takeMic').value;if(rec&&!rec.edit)retryLead()}
 $('takeSong').onchange=()=>{if(rec&&!rec.edit)retryLead()}
 initTone(()=>auditionLead(rec,'solo'))
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden&&rec?.singing&&rec.capturing){rec.listen=false;abandonLead()}})
 const el=$('singBox'),canvas=$('takePlot')
 el.oncancel=e=>{e.preventDefault();abandonLead()}
 $('takeCancel').onclick=abandonLead
 $('takeDone').onclick=()=>rec?.capturing?finishLead(rec):retryLead()
 $('takeStop').onclick=()=>{stopLeadPreview(rec);paintLead(rec)}
 $('takeBacking').onchange=()=>auditionLead(rec,'band')
 $('takeRetry').onclick=()=>retryLead()
 $('takeFile').onclick=()=>$('takeInput').click()
 $('takeInput').onchange=e=>{if(e.target.files[0])retryLead(e.target.files[0])}
 $('takeKeep').onclick=()=>keepLead(rec)
 for(const [id,mode] of [['Solo','solo'],['Band','band'],['Raw','raw']])$('take'+id).onclick=()=>auditionLead(rec,mode)
 for(const id of ['takeGrid','takeOct','takeKey','takeBar'])$(id).onchange=()=>auditionLead(rec,'solo')
 $('takeMidi').onclick=()=>{const {n,v}=takeSettings(rec);save('Orbit-lead.mid',midi({...n,sounds:[v]}),'audio/midi')}
 $('takeWav').onclick=()=>{
 const {data,rate,length}=rec
 const x=Float32Array.from({length:Math.floor(length*SR/rate)},(_,i)=>data[Math.floor(i*rate/SR)])
 save('Orbit-take.wav',wav(x),'audio/wav')
 }
 function edit(delta){
 const t=rec;if(!t?.edit)return
 stopLeadPreview(t)
 const note=t.tracker.notes[t.selected]
 if(delta)note.midi=clamp(note.midi+delta,24,112)
 else if(t.tracker.notes.length>1){t.tracker.notes.splice(t.selected,1);t.selected=Math.min(t.selected,t.tracker.notes.length-1)}
 paintLead(t)
 }
 $('takeUp').onclick=()=>edit(1);$('takeDown').onclick=()=>edit(-1);$('takeDrop').onclick=()=>edit(0)
 $('takeReset').onclick=()=>{stopLeadPreview(rec);rec.tracker.notes=rec.original.map(x=>({...x}));rec.selected=0;paintLead(rec)}
 canvas.onkeydown=e=>{if(['ArrowUp','ArrowDown','Delete'].includes(e.key)){e.preventDefault();edit(e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0)}}
 canvas.onpointerdown=e=>{
 const t=rec;if(!t?.edit)return
 const i=t.boxes.findIndex(b=>e.offsetX>=b.l-2&&e.offsetX<=b.l+b.width+2&&Math.abs(e.offsetY-b.top)<Math.max(12,b.line))
 if(i<0)return
 stopLeadPreview(t);t.selected=i;t.drag={y:e.clientY,m:t.tracker.notes[i].midi,line:t.boxes[i].line}
 canvas.setPointerCapture(e.pointerId);paintLead(t)
 }
 canvas.onpointermove=e=>{
 const t=rec;if(!t?.drag)return
 t.tracker.notes[t.selected].midi=clamp(t.drag.m+Math.round((t.drag.y-e.clientY)/t.drag.line),24,112)
 paintLead(t)
 }
 canvas.onpointerup=canvas.onpointercancel=()=>{if(rec)rec.drag=null}
}
