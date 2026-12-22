// Low notes are warm and high notes cool, the order light splits in.
const pitchInk=(m,bright)=>'hsl('+Math.max(8,Math.min(285,8+(m-45)*6.2))+' 92% '+(bright?76:66)+'%)'
// Microphone audio never enters the model prompt. Hold raw PCM only during review.
let melodyWorklet=null
async function leadInput(ctx,accept,song){
 if(ctx.audioWorklet&&typeof AudioWorkletNode==='function'){
 try{
 if(!melodyWorklet){
 const code=`class OrbitCapture extends AudioWorkletProcessor{
 constructor(){super();this.buffer=new Float32Array(512);this.song=new Float32Array(512);this.used=0}
 process(inputs){
 const data=inputs[0]?.[0],song=inputs[1]?.[0]
 if(data)for(let i=0;i<data.length;i++){
 if(!this.used)this.start=(currentFrame+i)/sampleRate
 this.song[this.used]=song?song[i]:0;this.buffer[this.used++]=data[i]
 if(this.used===512){this.port.postMessage({samples:this.buffer,song:this.song,time:this.start},[this.buffer.buffer,this.song.buffer]);this.buffer=new Float32Array(512);this.song=new Float32Array(512);this.used=0}
 }
 return true
 }}
 registerProcessor('orbit-capture',OrbitCapture)`
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
 melodyWorklet=ctx.audioWorklet.addModule(url).finally(()=>URL.revokeObjectURL(url))
 }
 await melodyWorklet
 const node=new AudioWorkletNode(ctx,'orbit-capture',{numberOfInputs:2,numberOfOutputs:1,outputChannelCount:[1],channelCount:1,channelCountMode:'explicit'})
 node.port.onmessage=({data})=>accept(data.samples,data.time,song?data.song:null)
 if(song)song.connect(node,0,1)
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
 if(t.song){try{t.song.disconnect(t.node)}catch{}t.song=null}
 live?.duck?.(1)
 t.source?.disconnect();t.node?.disconnect();t.silent?.disconnect()
 t.stream?.getTracks().forEach(track=>track.stop())
 t.node=t.source=t.stream=null;t.capturing=false
}
function stopLeadPreview(t){
 t.turn=(t.turn||0)+1
 clearTimeout(t.previewTimer);clearInterval(t.cursorTimer);t.cursor=null
 $('singBox').dataset.playing=''
 if(t.banding){t.banding=false;if(playing&&s.sounds.length)live?.queue(s,0)}
 if(t.rawSource){t.rawSource.stop();t.rawSource=null}
 if(t.preview){t.preview.stop();t.preview=null}
}
function leaveLead(t){
 stopLeadMic(t);stopLeadPreview(t)
 rec=null;$('singBox').close();showQuick('')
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
const BLACK=[1,3,6,8,10],GUTTER=46,RULER=20
function plotLead(t){
 const canvas=$('takePlot'),ctx=canvas.getContext('2d')
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const ratio=Math.min(2,window.devicePixelRatio||1)
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 ctx.setTransform(ratio,0,0,ratio,0,0)
 const {notes,frames}=t.tracker,edit=!!t.edit,first=notes[0]?.start||0,unit=15/s.bpm,phase=edit?t.phase||0:0,timing=edit?+$('takeGrid').value||0:0
 const pitchOf=n=>edit?n.shown??n.midi:n.midi
 // Show each note where it will play once the timing setting has been applied.
 const place=sec=>{const u=(sec-first)/unit+phase;return first+(u+(Math.round(u)-u)*timing-phase)*unit}
 const starts=notes.map(n=>edit?place(n.start):n.start),ends=notes.map((n,i)=>Math.min(starts[i]+n.end-n.start,starts[i+1]??Infinity))
 const at=edit?Math.max(ends.at(-1)||0,t.original.at(-1)?.end||0)+.14:frames.at(-1)?.time||0
 const from=edit?Math.max(0,first-.12):Math.max(at+.35-Math.max(4,Math.min(at+.35,9)),0)
 const spanSec=edit?Math.max(1,at-from):Math.max(4,Math.min(at+.35,9))
 // Hold the view still while a note is being dragged.
 if(!t.drag||!t.view){
 const shown=notes.filter(n=>n.end>from).map(pitchOf),center=shown.length?Math.round((Math.min(...shown)+Math.max(...shown))/2):67
 t.view={center,distance:Math.max(6,...shown.map(m=>Math.abs(m-center)+2))}
 }
 const {center,distance}=t.view,line=(h-RULER)/(2*distance+1)
 const x=sec=>GUTTER+(sec-from)*(w-GUTTER-10)/spanSec,y=m=>RULER+(h-RULER)/2+(center-m)*line
 ctx.font='500 11px Geist,system-ui';ctx.textBaseline='middle'
 // Lanes and keys
 const picked=edit&&notes[t.selected]?pitchOf(notes[t.selected]):frames.at(-1)?.pitch?Math.round(frames.at(-1).pitch):null
 for(let m=center-distance;m<=center+distance;m++){
 const dark=BLACK.includes((m%12+12)%12),top=y(m)-line/2
 ctx.fillStyle=dark?'#00000040':'#ffffff06';ctx.fillRect(GUTTER,top,w-GUTTER,line)
 if(m===picked){ctx.fillStyle='#ffffff12';ctx.fillRect(GUTTER,top,w-GUTTER,line)}
 ctx.fillStyle=m===picked?'#fff':dark?'#1d1f23':'#c4c6ca';ctx.fillRect(0,top+.5,dark&&m!==picked?GUTTER-14:GUTTER-3,line-1)
 if(m%12===0||m===picked){
 ctx.fillStyle='#ffffff14';if(m%12===0)ctx.fillRect(GUTTER,y(m)+line/2-.5,w-GUTTER,1)
 if(line>9){ctx.fillStyle='#0c0d0f';ctx.textAlign='right';ctx.fillText(midiLabel(m),GUTTER-8,y(m)+.5)}
 }
 }
 // Bars and beats
 ctx.textAlign='left';ctx.fillStyle='#ffffff08';ctx.fillRect(0,0,w,RULER)
 const beats=notes.length?[Math.ceil(((from-first)/unit+phase)/4),Math.floor(((from+spanSec-first)/unit+phase)/4)]:[0,-1]
 for(let i=beats[0];i<=beats[1];i++){
 const px=x(first+(i*4-phase)*unit),bar=i%4===0;if(px<GUTTER)continue
 ctx.fillStyle=bar?'#ffffff30':'#ffffff10';ctx.fillRect(px,bar?0:RULER,1,h)
 if(bar&&edit){const bars=s.ch.length||Infinity;ctx.fillStyle='#a2a5ab';ctx.fillText(String((i/4%bars+bars||i/4)%bars+1||i/4+1),px+6,RULER/2+.5)}
 }
 ctx.save();ctx.beginPath();ctx.rect(GUTTER,RULER,w-GUTTER,h-RULER);ctx.clip()
 // The pitch as it was actually performed
 ctx.strokeStyle=edit?'#ffffff3d':'#fff';ctx.lineWidth=edit?1.2:1.8;ctx.lineJoin='round';ctx.beginPath()
 let connected=false
 for(let i=edit?0:Math.max(0,frames.length-Math.ceil(spanSec*100)-10);i<frames.length;i++){
 const f=frames[i];if(f.time>at)break;if(!f.pitch){connected=false;continue}
 ctx[connected?'lineTo':'moveTo'](x(f.time),y(f.pitch));connected=true
 }
 if(edit)ctx.stroke()
 t.boxes=[]
 notes.forEach((n,i)=>{
 const l=x(starts[i]),m=pitchOf(n),tall=Math.min(line-1,24),top=y(m)-tall/2,width=Math.max(5,x(ends[i])-l-1.5),chosen=edit&&t.selected===i
 const lit=t.cursor!=null&&t.cursor>=starts[i]&&t.cursor<ends[i]
 t.boxes.push({l,top,width,line,tall})
 ctx.fillStyle=chosen||lit?'#fff':pitchInk(m,t.hover===i)
 if(chosen&&t.drag){ctx.shadowColor=pitchInk(m);ctx.shadowBlur=16}
 ctx.beginPath();ctx.roundRect(l,top,width,tall,Math.min(5,width/2,tall/2));ctx.fill();ctx.shadowBlur=0
 if(width>30&&tall>12){ctx.fillStyle='#0c0d0f';ctx.fillText(midiLabel(m),l+7,top+tall/2+.5)}
 })
 if(!edit)ctx.stroke()
 ctx.restore()
 if(edit&&t.cursor!=null&&x(t.cursor)>=GUTTER){ctx.fillStyle='#fff';ctx.fillRect(x(t.cursor)-.75,0,1.5,h)}
 if(!edit){
 ctx.fillStyle='#ff5a36';ctx.fillRect(x(at),RULER,1.5,h)
 const last=frames.at(-1)
 $('takePitch').textContent=last?.pitch?midiLabel(last.pitch):'—'
 $('takePitch').title=last?.pitch?Math.round(midiHz(last.pitch))+' Hz':''
 $('takeTime').textContent=at.toFixed(1)+' s'
 $('takeLevel').value=Math.min(1,Math.sqrt((last?.rms||0)*6))
 }
}
function paintModes(t){for(const [id,mode] of [['Band','band'],['Solo','solo'],['Raw','raw']])$('take'+id).setAttribute?.('aria-pressed',String(t.mode===mode))}
// Clean-up is on unless the person turns it off, and their choice carries to the next take.
function setClean(t,on){
 const song=s.sounds.some(v=>v.name!==t.replace)
 leadChoice.rough=!on;t.clean=on
 const {notes,did}=on?cleanTake(t.raw,15/s.bpm):{notes:t.raw.map(n=>({...n})),did:null}
 t.tracker.notes=notes;t.original=notes.map(n=>({...n}));t.selected=0;t.view=null
 $('takeClean').checked=on;$('takeGrid').value=on&&song?'1':'.32';$('takeKey').checked=on&&song
 const count=(n,one,many)=>n?[n+' '+(n===1?one:many)]:[]
 const list=did?[...count(did.strays,'stray note removed','stray notes removed'),...count(did.slides,'slide smoothed','slides smoothed'),...count(did.joined,'broken note joined','broken notes joined'),...count(did.octaves,'octave jump fixed','octave jumps fixed'),...(song?['timing and key matched to the song']:[])]:[]
 t.cleaned=on?list.length?title(list.join(', '))+'.':'Nothing needed fixing.':'Showing the take as you performed it.'
}
const remember=t=>{(t.steps??=[]).push({notes:t.tracker.notes.map(n=>({...n})),selected:t.selected});if(t.steps.length>60)t.steps.shift()}
// Play the selected note on the chosen instrument, at the pitch it will have in the song.
function tapNote(t){
 const {n,v}=takeSettings(t),note=t.tracker.notes[t.selected]
 if(!note)return
 live??=window.AudioContext?makeLive(audio):null
 live?.tap?.(v,n,clamp((note.shown??note.midi)+t.shift,24,108),.85,clamp(note.end-note.start,.22,.7))
}
function paintLead(t){
 if(rec!==t)return
 if(t.quick)return paintQuick(t)
 if(t.edit){
 const n=t.tracker.notes[t.selected],now=n&&(n.shown??n.midi)
 $('takePitch').textContent=n?midiLabel(now):'—'
 $('takeSelected').textContent=n?midiLabel(now):'—'
 $('takeStatus').textContent=t.tracker.notes.length+(t.tracker.notes.length===1?' note':' notes')+' · '+s.bpm+' BPM'
 $('takeHint').textContent=(t.truncated?'Trimmed to song length. ':'')+'Drag a note up or down to change it. The thin line is what you performed.'
 $('takeCleaned').textContent=t.cleaned||''
 $('takeDrop').disabled=t.tracker.notes.length===1;$('takeUndo').disabled=!t.steps?.length
 }else if(t.capturing){
 const heard=t.tracker.notes.length
 $('takeStatus').textContent=heard?(t.tracker.notes.at(-1).whistle?'Whistling':'Capturing')+' · '+heard+(heard===1?' note':' notes'):'Sing, hum or whistle whenever you’re ready'
 $('takeHint').textContent=heard?$('takeAuto').checked?'Pause for '+t.rest.toFixed(1)+' seconds to finish.':'Tap Finish at the end of your phrase.':'The song keeps playing. Stay close to the microphone.'
 $('takeDone').disabled=!heard
 }
 plotLead(t)
}
// Keep the tune, and move only the notes that would clash with the chord under them.
function fitHarmony(rows,n){
 const scale=scaleOf(n.ch),bars=n.ch.map((_,i)=>harmonyAt(n,scale,i))
 return rows.map(row=>{
 const [t,m,d,g]=row,e=rowNote.get(row)
 // A pitch set by hand is a decision. Leave it alone.
 if(e?.fixed)return row
 const h=bars[Math.min(bars.length-1,t>>4)],pool=[...h.passing,...h.rich]
 const out=[t,nearestTone(m,pool),d,g]
 if(e)rowNote.set(out,e)
 return out
 })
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
 v.notes=shapeMelody(notes,n,$('takeBar').checked?0:t.phase,{timing:+$('takeGrid').value,octave,inKey:$('takeKey').checked&&(!n.sounds.some(x=>!x.sung&&x.name!==t.replace)||'song')})
 if($('takeKey').checked&&n.sounds.some(x=>!x.sung&&x.name!==t.replace))v.notes=fitHarmony(v.notes,n)
 t.shift=octave*12;for(const row of v.notes){const e=rowNote.get(row);if(e)e.shown=row[1]-t.shift}
 if(t.replace){const i=n.sounds.findLastIndex(p=>p.name===t.replace);v.gain=leadChoice.tone.gain??n.sounds[i].gain;n.sounds[i]=v}
 else n.sounds.push(v)
 n.focus=name
 return {n:!s.sounds.length&&$('takeBacking').checked?backMelody(n):check(n),v}
}
async function auditionLead(t,mode){
 if(!t?.edit||rec!==t)return
 unlock();t.mode=mode;paintModes(t)
 // The song carries on underneath: the new part joins it on the next beat.
 const inSong=mode==='band'&&s.sounds.length>0&&typeof live?.output==='object'
 if(!inSong){stopLeadPreview(t);if(playing)play(false)}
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
 $('singBox').dataset.playing='1'
 if(inSong){
 clearInterval(t.cursorTimer)
 if(!playing)play(true,Math.max(0,Math.floor(t.phase)))
 t.banding=true;live.queue(n,0)
 const lead=($('takeBar').checked?0:t.phase),N=span(n),unit=15/n.bpm
 t.cursorTimer=setInterval(()=>{const at=live?.read();if(rec!==t||!at)return;t.cursor=((at.step-lead)%N+N)%N*unit+t.tracker.notes[0].start;plotLead(t)},43)
 return
 }
 const started=audio.currentTime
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
 t.banding=false;leaveLead(t)
 commit(n,title(v.timbre)+' part · '+v.notes.length+' notes')
 emitEvent({event:'transcribe_notes',track:v.name,inst:v.timbre,notes:v.notes.map(([time,m,d,g])=>({beat:time/4,midi:m,hz:+midiHz(m).toFixed(2),dur:+(d*15/n.bpm).toFixed(3),velocity:g}))})
 say(title(v.timbre)+' part added · try “give the lead a harmony” or “sing it again”.')
}
function showEditor(t){
 $('backLabel').hidden=!!s.sounds.length;$('takeBacking').checked=false
 $('takeCapture').hidden=true;$('takeEdit').hidden=false;$('singBox').dataset.state='edit'
 $('takeTitle').textContent='Your melody';$('takeKeep').textContent=t.replace?'Save changes':'Add to song'
 takeSettings(t);paintModes(t)
 paintLead(t)
}
// The quick version: no dialog. Whistle over the song, pause, and the part is in.
let lastTake=null
function showQuick(state,text=''){
 $('quick').hidden=!state;$('quick').dataset.state=state
 $('hum').textContent=state==='record'?'Finish':'Whistle or sing'
 $('hum').classList.toggle?.('hot',state==='record')
 $('quickText').textContent=text
 for(const [id,when] of [['quickDone','record'],['quickAgain','done error'],['quickPlot','record']])$(id).hidden=!when.split(' ').includes(state)
 $('quickAs').hidden=state==='error';$('quickMore').textContent=state==='done'?'Edit notes':'Details'
}
function paintQuick(t){
 const notes=t.tracker.notes,last=t.tracker.frames.at(-1)
 $('quickPitch').textContent=last?.pitch?midiLabel(last.pitch):'—'
 $('quickText').textContent=!t.capturing?'Opening the microphone…':notes.length?notes.length+(notes.length===1?' note':' notes')+' · pause to finish':s.sounds.length?'Whistle or sing along…':'Whistle, sing or hum…'
 const canvas=$('quickPlot'),w=canvas.clientWidth,h=canvas.clientHeight,ctx=canvas.getContext?.('2d')
 if(!w||!h||!ctx)return
 const k=Math.min(2,window.devicePixelRatio||1);canvas.width=w*k;canvas.height=h*k;ctx.setTransform(k,0,0,k,0,0)
 const at=last?.time||0,from=at-5,shown=t.tracker.frames.slice(-520).filter(f=>f.pitch&&f.time>from)
 const heard=notes.filter(n=>n.end>from).map(n=>n.midi)
 const lo=Math.min(...heard,...(heard.length?[]:[60]))-3,hi=Math.max(...heard,...(heard.length?[]:[72]))+3
 const x=sec=>(sec-from)/5*w,y=m=>h-(m-lo)/(hi-lo)*h
 for(const n of notes)if(n.end>from){ctx.fillStyle=pitchInk(n.midi);ctx.beginPath();ctx.roundRect(x(n.start),y(n.midi)-3,Math.max(3,x(n.end)-x(n.start)),6,3);ctx.fill()}
 ctx.fillStyle='#fff';for(const f of shown)ctx.fillRect(x(f.time),y(f.pitch)-.8,1.8,1.6)
}
function keepQuick(t){
 $('takeOct').value='auto'
 const {n,v}=takeSettings(t)
 leaveLead(t);commitTake(t,n,v)
}
function commitTake(t,n,v){
 commit(n,title(v.timbre)+' part · '+v.notes.length+' notes')
 emitEvent({event:'transcribe_notes',track:v.name,inst:v.timbre,notes:v.notes.map(([time,m,d,g])=>({beat:time/4,midi:m,hz:+midiHz(m).toFixed(2),dur:+(d*15/n.bpm).toFixed(3),velocity:g}))})
 t.replace=v.name;lastTake=t
 showQuick('done','Added · '+v.notes.length+(v.notes.length===1?' note':' notes'))
 $('quickPitch').textContent='✓'
 say('Say “give the lead a harmony”, or name another change.')
}
// The performance stays editable until the next one: open it in the full recorder.
function editTake(t=lastTake){
 if(!t||rec||thinking)return
 if(!s.sounds.some(v=>v.name===t.replace))t.replace=''
 rec=t;t.quick=false;t.listen=handsFree;t.playing=playing;endListening();unlock()
 showQuick('');$('singBox').showModal();showEditor(t);auditionLead(t,'band')
}
function quickSoundChanged(){
 if(rec||$('quick').dataset.state!=='done'||!lastTake||!s.sounds.some(v=>v.name===lastTake.replace))return
 const {n,v}=takeSettings(lastTake);commitTake(lastTake,n,v)
}
function openDetails(){
 const t=rec
 if(!t?.quick)return lastTake&&$('quick').dataset.state==='done'?editTake():singLead()
 t.quick=false;showQuick('');preparePanel(t);$('takeStatus').textContent='';$('singBox').dataset.state='record'
 if(t.stream)showMics(t.stream)
 $('singBox').showModal();paintLead(t)
}
function finishLead(t){
 if(rec!==t||t.edit)return
 stopLeadMic(t)
 if(!t.tracker.notes.length)return leadProblem(t,t.quick?'No clear notes yet. Try again, a little closer to the microphone.':'No clear notes yet. Hold each note a little longer, or open an audio file.')
 t.tracker.settle?.()
 t.edit=true;t.steps=[];t.raw=t.tracker.notes.map(n=>({...n}))
 setClean(t,!leadChoice.rough)
 const unit=15/s.bpm
 t.phase=s.ch.length&&t.backing&&s.sounds.length?((t.offset+t.tracker.notes[0].start/unit)%span(s)+span(s))%span(s):0
 $('takeBar').checked=!t.phase
 if(t.quick)return keepQuick(t)
 showEditor(t)
 if(t.listen&&!t.file){keepLead(t);return}
 auditionLead(t,'band')
}
function leadProblem(t,text){
 if(rec!==t)return
 stopLeadMic(t)
 if(t.quick){leaveLead(t);if(!t.playing&&playing)play(false);showQuick('error',text);return}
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
function preparePanel(t){
 const file=t.file
 $('takeSongRow').hidden=!s.sounds.length
 $('takeCapture').hidden=false;$('takeEdit').hidden=true;$('takeTitle').textContent=t.replace?'Replace this part':'Sing or whistle a part'
 $('takeStatus').textContent=file?'Reading audio…':'Connecting microphone…'
 $('takeHint').textContent='Your recording stays on this device.'
 $('takeDone').textContent='Finish';$('takeDone').disabled=!t.tracker.notes.length;$('takeKey').checked=false
 $('takeInput').value='';$('takePitch').textContent='—';$('takeTime').textContent='0.0 s';$('takeLevel').value=0
}
async function singLead(replace='',file=null,previous=null,quick=false){
 if(rec||thinking)return
 const old=replace&&!previous&&s.sounds.findLast(v=>v.name===replace)
 if(old&&!old.harmonics&&findLeadSound(old.timbre||''))chooseLeadSound(findLeadSound(old.timbre))
 unlock()
 if(!replace&&s.sounds.length>=32)return say('Remove one part to make room for a lead.')
 const t=rec={singing:true,replace,playing:previous?.playing??playing,listen:previous?.listen??handsFree,position:previous?.position??live?.read()?.step??0,rate:audio.sampleRate,seed:Math.floor(Math.random()*99999),tracker:melodyTracker(),length:0,offset:0,file:!!file,quick:quick&&!file}
 endListening()
 // The song keeps going, a little quieter, so there is something to play along to.
 t.backing=s.sounds.length>0&&!file
 t.rest=t.backing?Math.max(1.7,Math.min(3,240/s.bpm)):1.7
 if(t.backing&&!playing)play(true,t.position)
 if(file&&playing)play(false)
 const box=$('singBox')
 if(t.quick){showQuick('record','Opening the microphone…');$('takeAuto').checked=true}
 else{showQuick('');preparePanel(t);box.dataset.state='ready';if(!box.open)box.showModal()}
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
 const lag=clamp(stream.getAudioTracks()[0]?.getSettings?.().latency||0,0,.12)
 if(t.backing)live?.duck?.(+($('takeSong').value||.6))
 t.data=new Float32Array(Math.ceil((limit+15)*t.rate))
 let reported=0
 const consume=pitchReader(t.rate,t.tracker.push)
 const node=await leadInput(audio,(data,time,song)=>{
 if(rec!==t||!t.capturing)return
 if(!t.length){
 const status=t.backing?live?.read():null
 t.offset=status?status.step+(time-audio.currentTime-lag-(audio.outputLatency||0))*s.bpm/15:0
 }
 const chunk=data.subarray(0,t.data.length-t.length)
 for(let i=0;i<chunk.length;i+=8)t.loudest=Math.max(t.loudest||0,Math.abs(chunk[i]))
 t.data.set(chunk,t.length);t.length+=chunk.length;consume(chunk,song||undefined)
 const notes=t.tracker.notes,seconds=t.length/t.rate
 // A stray blip is not a phrase: wait for real playing before a pause can end the take.
 const enough=!t.backing||notes.reduce((q,n)=>q+n.end-n.start,0)>.5
 if(notes.length>reported){
 for(const note of notes.slice(reported))emitEvent({event:'transcribe.note_on',track:'topline',midi:note.midi,hz:+midiHz(note.midi).toFixed(1),start:+note.start.toFixed(3)})
 reported=notes.length
 }
 if(notes.length&&(seconds-notes[0].start>=limit||notes.length>=500||($('takeAuto').checked&&enough&&seconds-t.tracker.last>=t.rest)))finishLead(t)
 else if(!notes.length&&seconds>Math.max(12,t.backing?limit+4:0))leadProblem(t,(t.loudest||0)<.002?'This microphone is silent. Choose another one below, or check its input level.':'Sound is coming in, but no clear notes yet. Try holding each note a little longer.')
 },t.backing?live?.output:null)
 if(rec!==t){node.port?.close();node.disconnect();return}
 t.node=node;t.song=t.backing&&node.port?live?.output:null;t.source=audio.createMediaStreamSource(stream);t.silent=audio.createGain();t.silent.gain.value=0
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
 singLead(old.replace,file,old,old.quick)
}
function initMelody(){
 $('takeMic').onchange=()=>{leadMic.id=$('takeMic').value;if(rec&&!rec.edit)retryLead()}
 $('takeSong').oninput=()=>{if(rec?.capturing)live?.duck?.(+$('takeSong').value)}
 initTone(()=>rec?auditionLead(rec,rec.banding?'band':'solo'):quickSoundChanged())
 $('quickDone').onclick=()=>finishLead(rec);$('quickAgain').onclick=()=>singLead($('quick').dataset.state==='done'?lastTake?.replace:'',null,null,true)
 $('quickMore').onclick=openDetails;$('quickClose').onclick=()=>rec?.quick?abandonLead():showQuick('');$('recorder').onclick=()=>rec?.quick?openDetails():singLead()
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden&&rec?.singing&&rec.capturing){rec.listen=false;abandonLead()}})
 const el=$('singBox'),canvas=$('takePlot')
 el.oncancel=e=>{e.preventDefault();abandonLead()}
 $('takeCancel').onclick=abandonLead
 $('takeDone').onclick=()=>rec?.capturing?finishLead(rec):retryLead()
 const halt=()=>{rec.banding=false;stopLeadPreview(rec);if(playing)play(false);paintLead(rec)}
 $('takePlay').onclick=()=>el.dataset.playing?halt():auditionLead(rec,rec?.mode||'band')
 $('takeClean').onchange=()=>{const t=rec;if(!t?.edit)return;if(!t.banding)stopLeadPreview(t);t.steps=[];setClean(t,$('takeClean').checked);takeSettings(t);paintLead(t);auditionLead(t,t.banding?'band':t.mode||'solo')}
 $('takeBacking').onchange=()=>auditionLead(rec,'band')
 $('takeRetry').onclick=()=>retryLead()
 $('takeFile').onclick=()=>$('takeInput').click()
 $('takeInput').onchange=e=>{if(e.target.files[0])retryLead(e.target.files[0])}
 $('takeKeep').onclick=()=>keepLead(rec)
 for(const [id,mode] of [['Solo','solo'],['Band','band'],['Raw','raw']])$('take'+id).onclick=()=>auditionLead(rec,mode)
 for(const id of ['takeGrid','takeOct','takeKey','takeBar'])$(id).onchange=()=>auditionLead(rec,rec?.banding?'band':'solo')
 $('takeMidi').onclick=()=>{const {n,v}=takeSettings(rec);save('Orbit-lead.mid',midi({...n,sounds:[v]}),'audio/midi')}
 $('takeWav').onclick=()=>{
 const {data,rate,length}=rec
 const x=Float32Array.from({length:Math.floor(length*SR/rate)},(_,i)=>data[Math.floor(i*rate/SR)])
 save('Orbit-take.wav',wav(x),'audio/wav')
 }
 const settle=t=>{takeSettings(t);paintLead(t);if(t.banding)auditionLead(t,'band')}
 function edit(delta){
 const t=rec;if(!t?.edit)return
 if(!t.banding)stopLeadPreview(t)
 const note=t.tracker.notes[t.selected]
 if(!delta&&t.tracker.notes.length<2)return
 remember(t)
 if(delta){note.midi=clamp((note.shown??note.midi)+delta,24,112);note.fixed=true;tapNote(t)}
 else{t.tracker.notes.splice(t.selected,1);t.selected=Math.min(t.selected,t.tracker.notes.length-1)}
 settle(t)
 }
 function pick(i){const t=rec;if(!t?.edit)return;if(!t.banding)stopLeadPreview(t);t.selected=clamp(i,0,t.tracker.notes.length-1);tapNote(t);paintLead(t)}
 function undoTake(){const t=rec,last=t?.edit&&t.steps?.pop();if(!last)return;if(!t.banding)stopLeadPreview(t);t.tracker.notes=last.notes;t.selected=last.selected;settle(t)}
 $('takeUp').onclick=()=>edit(1);$('takeDown').onclick=()=>edit(-1);$('takeDrop').onclick=()=>edit(0);$('takeUndo').onclick=undoTake
 $('takeReset').onclick=()=>{const t=rec;if(!t.banding)stopLeadPreview(t);remember(t);t.tracker.notes=t.original.map(x=>({...x}));t.selected=0;settle(t)}
 canvas.onkeydown=e=>{
 const act={ArrowUp:()=>edit(1),ArrowDown:()=>edit(-1),Delete:()=>edit(0),Backspace:()=>edit(0),ArrowLeft:()=>pick(rec.selected-1),ArrowRight:()=>pick(rec.selected+1),' ':()=>$('takePlay').click()}[e.key]
 if(act&&rec?.edit){e.preventDefault();act()}
 }
 el.onkeydown=e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&rec?.edit&&!/^(text|search)$/.test(e.target.type)){e.preventDefault();undoTake()}}
 const under=e=>rec?.boxes?.findIndex(b=>e.offsetX>=b.l-2&&e.offsetX<=b.l+b.width+2&&Math.abs(e.offsetY-b.top-b.tall/2)<Math.max(12,b.tall/2+2))??-1
 canvas.onpointerdown=e=>{
 const t=rec;if(!t?.edit)return
 const i=under(e);if(i<0)return
 if(!t.banding)stopLeadPreview(t)
 const note=t.tracker.notes[i];t.selected=i
 t.drag={y:e.clientY,m:note.shown??note.midi,line:t.boxes[i].line,moved:false}
 canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';tapNote(t);paintLead(t)
 }
 canvas.onpointermove=e=>{
 const t=rec;if(!t?.edit)return
 if(!t.drag){const i=under(e);if(i!==t.hover){t.hover=i;canvas.style.cursor=i<0?'default':'grab';if(!$('singBox').dataset.playing)plotLead(t)}return}
 const note=t.tracker.notes[t.selected],to=clamp(t.drag.m+Math.round((t.drag.y-e.clientY)/t.drag.line),24,112)
 if(to===(note.shown??note.midi))return
 if(!t.drag.moved){t.drag.moved=true;remember(t)}
 // Every step sounds, so a wrong note can be fixed by ear.
 note.midi=to;note.fixed=true;tapNote(t);paintLead(t)
 }
 canvas.onpointerup=canvas.onpointercancel=()=>{const t=rec;canvas.style.cursor='grab';if(t?.drag){const moved=t.drag.moved;t.drag=null;if(moved&&t.banding)auditionLead(t,'band');else paintLead(t)}}
}
