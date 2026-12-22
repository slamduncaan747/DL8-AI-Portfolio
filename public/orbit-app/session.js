// Autosave, share links and video. Songs stay on this device unless the person sends the link.
function songStore(op,value){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('orbit-songs',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('songs')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction('songs',op==='get'?'readonly':'readwrite'),store=tx.objectStore('songs')
 const r=op==='get'?store.get('last'):store.put(value,'last')
 tx.oncomplete=()=>{db.close();resolve(r.result)}
 tx.onabort=()=>{db.close();reject(tx.error)}
 }
 })
}
let saveTimer=0
function keepSong(){
 clearTimeout(saveTimer)
 // Starting over leaves the last real song in place, so it can still be reopened.
 if(!s.sounds.length)return
 saveTimer=setTimeout(()=>songStore('put',{song:s,at:Date.now()}).catch(()=>{}),700)
}
const SONG_KEYS=['name','mode','timbre','patternName','library'],SONG_NUMBERS=['program','gain','shift','seed','density','shine','decay','attack','bite','gate','feel','pedal','detune','release','echo','echoBeats','pan'],SONG_FLAGS=['live','rotary','phaser','house','sparkle','sung','muted','fitted']
// A link is untrusted input. Copy known fields only, then run the same validation as any edit.
function safeSong(x){
 const text=(v,max=60)=>typeof v==='string'?v.slice(0,max):undefined
 const n={...empty(),bpm:x.bpm,key:text(x.key,8),ch:x.ch,room:x.room,swing:x.swing,style:text(x.style)||'',title:text(x.title)}
 if(!Array.isArray(n.ch)||!Array.isArray(x.sounds))throw Error('Not a song')
 chord(n.key)
 n.sections=(Array.isArray(x.sections)?x.sections:[]).slice(0,32).map(q=>({name:text(q.name)||'part',size:whole(q.size,1,32)}))
 if(n.sections.reduce((a,b)=>a+b.size,0)!==n.ch.length)n.sections=[{name:'song',size:n.ch.length}]
 n.sounds=x.sounds.slice(0,32).filter(v=>v.mode!=='voice').map(v=>{
 const out={skip:(Array.isArray(v.skip)?v.skip:[]).slice(0,64).map(b=>whole(b,0,31))}
 for(const k of SONG_KEYS)if(v[k]!=null)out[k]=text(v[k])
 for(const k of SONG_NUMBERS)if(v[k]!=null)out[k]=numberIn(v[k],-100000,100000)
 for(const k of SONG_FLAGS)if(v[k])out[k]=true
 for(const k of ['timbre','patternName'])if(out[k]&&!Object.hasOwn(patches,out[k]))delete out[k]
 if(out.program!=null&&!(Number.isInteger(out.program)&&out.program>=-1&&out.program<128))delete out.program
 if(!Object.hasOwn(libraries,out.library))delete out.library
 if(v.notes)out.notes=v.notes.slice(0,512).map(r=>r.slice(0,4))
 if(v.dynamics)out.dynamics=v.dynamics.slice(0,128).map(r=>r.slice(0,2))
 if(v.harmonics)out.harmonics=v.harmonics.slice(0,24)
 return out
 })
 n.focus=n.sounds.at(-1)?.name||'';return check(n)
}
async function squeeze(bytes,kind,limit=Infinity){
 const stream=new Blob([bytes]).stream().pipeThrough(kind==='in'?new CompressionStream('deflate-raw'):new DecompressionStream('deflate-raw')),reader=stream.getReader(),parts=[]
 let size=0
 for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>limit){reader.cancel();throw Error('Too large')}parts.push(value)}
 return new Uint8Array(await new Blob(parts).arrayBuffer())
}
async function songLink(n){
 const {preferences,...song}=cleanJSON({...n,sounds:n.sounds.filter(v=>v.mode!=='voice')})
 const bytes=await squeeze(new TextEncoder().encode(JSON.stringify(song)),'in')
 let raw='';for(const b of bytes)raw+=String.fromCharCode(b)
 return location.origin+'/#song='+btoa(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
async function readSongLink(hash){
 const code=hash.replace(/^#song=/,'')
 if(code.length>200000)throw Error('Too large')
 const bytes=Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
 return safeSong(JSON.parse(new TextDecoder().decode(await squeeze(bytes,'out',2e6))))
}
async function copyLink(button){
 try{
 await navigator.clipboard.writeText(await songLink(s))
 button.textContent=s.sounds.some(v=>v.mode==='voice')?'Copied · vocals not included':'Link copied'
 }catch{button.textContent='Could not copy · retry'}
}
// Film one pass of the song: the visuals exactly as shown, with the live mix.
async function recordFilm(button){
 const type=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp9,opus','video/webm'].find(t=>window.MediaRecorder?.isTypeSupported(t))
 if(!type||!cv.captureStream){button.textContent='Video needs Chrome, Edge or Safari';return}
 const song=s,at=revision,length=loopSeconds()
 $('modal').close();unlock();live??=makeLive(audio);live.stop();held=0
 const sound=live.tapStream(),stream=new MediaStream([...cv.captureStream(30).getVideoTracks(),...sound.stream.getAudioTracks()])
 const recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:9e6}),chunks=[]
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 let timer=0
 recorder.onstop=()=>{
 clearInterval(timer);sound.close();for(const t of stream.getTracks())t.stop()
 document.body.classList.remove('filming')
 if(at!==revision||!playing)return say('Filming stopped because the song changed.')
 save((song.title||'Orbit').replace(/[^\w -]/g,'')+(type.includes('mp4')?'.mp4':'.webm'),new Blob(chunks,{type}),type);say('Video saved.')
 }
 document.body.classList.add('filming');recorder.start(1000);play(true,0)
 const began=audio.currentTime
 timer=setInterval(()=>{
 const t=audio.currentTime-began
 if(at!==revision||!playing||t>length+.35)return recorder.state!=='inactive'&&recorder.stop()
 say('Filming · '+Math.ceil(length-t)+' s left. Keep this tab in front.')
 },250)
}
;(async()=>{
 if(location.hash.startsWith('#song=')){
 const code=location.hash;history.replaceState(null,'',location.pathname)
 try{const n=await readSongLink(code);commit(n,n.title||'Shared song',true,false);return say('Shared song loaded. Press play.')}
 catch{say('That song link is damaged or from another version.')}
 }
 try{
 const last=await songStore('get')
 if(!last?.song?.sounds?.length||s.sounds.length)return
 const b=$('resume');check(last.song)
 b.textContent='Continue · '+(last.song.title||desc(last.song)).slice(0,36);b.hidden=false
 b.onclick=()=>{try{mem.clear();commit(clone(last.song),last.song.title||'Last session')}catch{say('The last session could not be opened.')}}
 }catch{}
})()
for(const b of document.querySelectorAll('[data-idea]'))b.onclick=()=>dispatch(b.textContent)
onSong()
