// Play along on the home row. Every key is in the song's scale and the last pass is always remembered.
const JAM={low:['KeyA','KeyS','KeyD','KeyF','KeyG','KeyH','KeyJ','KeyK','KeyL','Semicolon'],high:['KeyQ','KeyW','KeyE','KeyR','KeyT','KeyY','KeyU','KeyI','KeyO','KeyP']}
const jam={on:false,notes:[],down:new Map(),start:0}
function jamPitch(i){
 const key=s.key||'C',steps=/m(?!aj)/.test(key)?[0,3,5,7,10]:[0,2,4,7,9]
 return 60+(chord(key).root%12+5)%12-5+steps[i%5]+12*Math.floor(i/5)
}
function jamStep(){
 const now=live?.read()
 return now?now.step:(audio.currentTime-jam.start)*s.bpm/15
}
function jamDown(id,i){
 if(jam.down.has(id))return
 unlock();live??=makeLive(audio)
 if(!playing&&!jam.notes.length)jam.start=audio.currentTime
 const v=make($('jamSound').value),m=jamPitch(i)
 live.tap(v,m,.82,.7);jam.down.set(id,{t:jamStep(),m})
 document.querySelector(`[data-pad="${i}"]`)?.classList.add('hot')
}
function jamUp(id,i){
 const note=jam.down.get(id);jam.down.delete(id)
 document.querySelector(`[data-pad="${i}"]`)?.classList.remove('hot')
 if(!note)return
 // A held key repeats nothing, so its length is how long it was down.
 let d=jamStep()-note.t;if(!(d>.4))d=1
 jam.notes.push([note.t,note.m,Math.min(8,d),.82])
 const N=s.ch.length?span(s):64,last=jam.notes.at(-1)[0]
 jam.notes=jam.notes.filter(r=>r[0]>last-N).slice(-256)
 $('jamKeep').disabled=false;$('jamCount').textContent=jam.notes.length+' notes caught'
}
function keepJam(){
 if(!jam.notes.length)return say('Play something first.')
 if(rec||thinking)return say('Finish the current edit first.')
 const n=clone(s);if(!n.ch.length)fit(n,4)
 const N=span(n),notes=jam.notes.map(([t,m,d,g])=>{
 const at=((t%N)+N)%N,near=Math.round(at),pos=(at+(near-at)*.75)%N
 return [+pos.toFixed(3),m,+Math.max(.2,Math.min(d,N-pos)).toFixed(3),g]
 }).sort((a,b)=>a[0]-b[0])
 let k=1,name='Jam';while(n.sounds.some(v=>v.name===name))name='Jam '+(++k)
 const inst=$('jamSound').value,v=make(inst)
 n.sounds.push({...v,name,timbre:inst,patternName:inst,program:programFor(v),mode:'melody',notes,sung:true,gain:.6});n.focus=name
 try{check(n)}catch(e){return say(e.message)}
 commit(n,'Kept '+name);emitEvent({event:'jam.keep',intent:{action:'track.add',inst,name},status:'applied'});clearJam()
 say('Kept as '+name+'. Try “give the lead a harmony” or “answer my melody”.')
}
function clearJam(){jam.notes=[];$('jamKeep').disabled=true;$('jamCount').textContent='Nothing caught yet'}
function toggleJam(on=!jam.on){
 jam.on=on;$('jam').hidden=!on;$('jamBtn').setAttribute('aria-pressed',String(on))
 if(on){document.activeElement?.blur?.();clearJam();drawPads()}
}
function drawPads(){
 const box=$('pads');box.replaceChildren()
 for(let i=0;i<10;i++){
 const b=el('button',{type:'button'},el('b',{textContent:'ASDFGHJKL;'[i]}),el('span',{textContent:midiLabel(jamPitch(i))}))
 b.dataset.pad=i;b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);jamDown('p'+i,i)};b.onpointerup=b.onpointercancel=()=>jamUp('p'+i,i);box.append(b)
 }
}
$('jamBtn').onclick=()=>toggleJam();$('jamKeep').onclick=keepJam;$('jamClear').onclick=clearJam;$('jamClose').onclick=()=>toggleJam(false)
$('launch').onclick=launchSong;$('takesBtn').onclick=openTakes;$('takesClose').onclick=closeTakes

const typing=e=>/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&!['range','checkbox'].includes(e.target.type)||document.querySelector('dialog[open]')
const padOf=code=>{const a=JAM.low.indexOf(code);if(a>=0)return a;const b=JAM.high.indexOf(code);return b<0?-1:b+5}
document.addEventListener('keydown',e=>{
 if(typing(e))return
 const mod=e.metaKey||e.ctrlKey,key=e.key.toLowerCase()
 if(mod&&key==='z'){e.preventDefault();return e.shiftKey?jump(past.length+1):undo()}
 if(mod||e.altKey)return
 if(jam.on){const i=padOf(e.code);if(i>=0){e.preventDefault();if(!e.repeat)jamDown(e.code,i);return}}
 if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(s.sounds.length)$('play').click()}
 else if(e.key==='/'){e.preventDefault();$('text').focus()}
 else if(e.key==='?')shortcuts()
 else if(e.key==='Backspace'||e.key==='Delete'){if(deletePicked())e.preventDefault()}
 else if(e.key==='Escape'){if(takes)closeTakes();else if(jam.on)toggleJam(false);else if(sys.sel>=0)selectTrack(sys.sel)}
 else if(e.repeat)return
 else if(key==='j')toggleJam()
 else if(key==='t')openTakes()
 else if(key==='l')launchSong()
 else if(/^[1-9]$/.test(e.key)&&s.sounds[e.key-1])selectTrack(e.key-1)
 else if(sys.sel>=0&&s.sounds[sys.sel]){
 const v=s.sounds[sys.sel]
 if(key==='m'){tweak(sys.sel,{muted:!v.muted},v.muted?'Unmuted':'Muted');live?.retrim(s)}
 else if(key==='s')soloPart(v.name)
 }
})
document.addEventListener('keyup',e=>{if(jam.down.has(e.code))jamUp(e.code,padOf(e.code))})
addEventListener('blur',()=>{for(const id of [...jam.down.keys()])jamUp(id,padOf(id))})
function shortcuts(){
 const rows=[['Space','Play or pause'],['/','Describe an idea'],['1–9','Focus a ring'],['M · S','Mute or solo the focused ring'],['J','Jam mode'],['T','Three takes'],['L','Launch into a full song'],['⌘Z · ⇧⌘Z','Undo or redo'],['Delete','Remove the selected note'],['Drag a note','Move it. Shift for any pitch, Option for free timing'],['Double-click a ring','Add a note'],['Drag the core','Sink or lift the whole mix']]
 show('Shortcuts','<dl class=keys>'+rows.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>')
}
$('help').onclick=shortcuts
