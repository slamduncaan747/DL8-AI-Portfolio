// Turn a loop into a song, and play a score while it is still being written.

// Close a half-streamed score after its last finished part. Returns null until one part is complete.
function partialScore(text){
 const start=text.indexOf('{')
 if(start<0)return null
 const stack=[]
 let inString=false,escaped=false,from=0,key='',token='',cut=-1,count=0
 for(let i=start;i<text.length;i++){
 const c=text[i]
 if(inString){
 if(escaped)escaped=false
 else if(c==='\\')escaped=true
 else if(c==='"'){inString=false;token=text.slice(from,i)}
 continue
 }
 if(c==='"'){inString=true;from=i+1}
 else if(c===':')key=token
 else if(c==='{'||c==='['){stack.push([c,key]);key=''}
 else if(c==='}'||c===']'){
 stack.pop()
 if(c==='}'&&stack.length===3&&stack[1][1]==='score'&&stack[2][0]==='['&&stack[2][1]==='parts'){cut=i+1;count++}
 }
 }
 return cut<0?null:{count,text:text.slice(start,cut)+']}}'}
}
// Each finished part joins the music on the next beat. Nothing is committed until the whole score validates.
function streamedPreview(base,valid,onPart,raw=''){
 let heard=0
 return text=>{
 const draft=partialScore(text)
 if(!draft||draft.count<=heard||!valid())return
 heard=draft.count
 try{const {state}=propose(draft.text,base,raw);onPart(state,heard)}catch{/* a later part may complete it */}
 }
}

const FULL=[['intro',4],['verse',8],['build',4],['drop',8],['break',4],['finale',4]]
const CAST={
 intro:['chords','texture','arp'],
 verse:['chords','texture','bass','hat','melody','voice'],
 build:['chords','texture','arp','pluck','snare'],
 drop:null,
 break:['chords','texture','melody','voice'],
 finale:null
}
function arrangeSong(base){
 const loop=base.ch.length
 if(!base.sounds.length)throw Error('Make a loop first, then launch it into a full song.')
 if(loop>16)throw Error('This is already a full-length song.')
 const n=clone(base),bars=32,N=bars*16
 const sectionAt=[];for(const [name,size] of FULL)for(let i=0;i<size;i++)sectionAt.push(name)
 n.ch=Array.from({length:bars},(_,i)=>base.ch[i%loop])
 n.sections=FULL.map(([name,size])=>({name,size}))
 const rise=[[0,.6],[15.9,.85],[48,.6],[63.9,1.2],[64,1],[95.9,1.05],[96,.62],[111.9,.9],[112,1],[127,.5]]
 n.sounds=n.sounds.map(v=>{
 const skip=[]
 for(let bar=0;bar<bars;bar++){
 const cast=CAST[sectionAt[bar]]
 if(base.sounds.length>1&&cast&&!cast.includes(v.mode)||v.skip.includes(bar%loop))skip.push(bar)
 }
 const out={...v,skip}
 if(v.notes){
 let rows=[]
 for(let copy=0;copy*loop<bars;copy++)for(const [t,m,d,g=1] of v.notes){
 const at=t+copy*loop*16
 if(at<N&&!skip.includes(at>>4))rows.push([at,m,Math.min(d,N-at),g])
 }
 // Notes in resting bars are gone already. Past the limit, let the quietest go first.
 if(rows.length>512)rows=rows.sort((a,b)=>b[3]-a[3]).slice(0,512)
 out.notes=rows.sort((a,b)=>a[0]-b[0])
 }
 if(['chords','arp','pluck'].includes(v.mode)&&!v.dynamics)out.dynamics=rise.map(p=>p.slice())
 else if(v.dynamics){
 const beats=loop*4,rows=[]
 for(let copy=0;copy*loop<bars;copy++)for(const [b,l] of v.dynamics){
 const at=b+copy*beats
 if(b<beats&&at<=128&&rows.length<128&&at>(rows.at(-1)?.[0]??-1))rows.push([at,l])
 }
 out.dynamics=rows
 }
 return out
 })
 // Never leave a section silent because the loop lacks that kind of part.
 let bar=0
 for(const [,size] of FULL){
 const range=Array.from({length:size},(_,i)=>bar+i)
 if(n.sounds.every(v=>range.every(b=>v.skip.includes(b)))){
 const v=n.sounds.find(v=>!['kick','snare','hat'].includes(v.mode))||n.sounds[0],from=base.sounds[n.sounds.indexOf(v)]
 v.skip=v.skip.filter(b=>!range.includes(b)||from.skip.includes(b%loop))
 if(from.notes)v.notes=v.notes.concat(range.flatMap(b=>from.notes.filter(([t])=>t>>4===b%loop).map(([t,m,d,g=1])=>[b*16+t%16,m,Math.min(d,N-b*16-t%16),g]))).sort((a,b)=>a[0]-b[0]).slice(0,512)
 }
 bar+=size
 }
 return check(n)
}
function launchSong(){
 if(rec||thinking)return say('Finish the current edit first.')
 try{
 const n=arrangeSong(s)
 held=0;commit(n,(n.title||'Your loop')+' · full song')
 emitEvent({event:'arrange.launch',intent:{action:'arrange.launch',sections:n.sections},status:'applied'})
 say('Intro, verse, build, drop, break and finale. Say “go to the drop” to jump.')
 }catch(e){say(e.message)}
}

// Hear a draft without touching history.
function listen2(n){
 if(!n.sounds.length)return
 unlock();live??=makeLive(audio);live.queue(n,held);playing=true;$('play').textContent='Pause'
}
function goTo(name){
 const n=s;let bar=0
 for(const x of n.sections){if(x.name.toLowerCase()===name)return seekTo(bar);bar+=x.size}
 const m=name.match(/^bar (\d+)$/)
 if(m&&+m[1]>=1&&+m[1]<=n.ch.length)return seekTo(m[1]-1)
 say('Sections here: '+(n.sections.map(x=>x.name).join(', ')||'none yet')+'.')
}
function seekTo(bar){
 if(rec||!s.sounds.length)return
 unlock();if(playing)live?.stop()
 held=bar*16;play(true,held);say('From bar '+(bar+1)+'.')
}
