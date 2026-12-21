// Turn a loop into a song, offer alternate takes, and play a score while it is still being written.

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
function streamedPreview(base,valid,onPart){
 let heard=0
 return text=>{
 const draft=partialScore(text)
 if(!draft||draft.count<=heard||!valid())return
 heard=draft.count
 try{const {state}=readComposition(draft.text,base);onPart(state,heard)}catch{/* a later part may complete it */}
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
 if(n.sounds.some(v=>['kick','snare'].includes(v.mode))&&n.sounds.length<32&&!n.sounds.some(v=>v.name==='Lift')){
 const roll=[]
 for(let bar=12;bar<16;bar++){
 const gap=[4,2,2,1][bar-12]
 for(let t=0;t<16;t+=gap)if(bar<15||t<14)roll.push([bar*16+t,38,.8,+(.2+.6*((bar-12)*16+t)/64).toFixed(3)])
 }
 n.sounds.push(make('snare',{name:'Lift',timbre:'snare',patternName:'snare',notes:roll,gain:.42,feel:.2,seed:7}))
 }
 return check(n)
}
function launchSong(){
 if(rec||thinking)return say('Finish the current edit first.')
 try{
 const n=arrangeSong(s)
 held=0;commit(n,(n.title||'Your loop')+' · full song')
 emitEvent({event:'arrange.launch',intent:{action:'arrange.launch',sections:n.sections},status:'applied'})
 say('Intro, verse, build, drop, break and finale. Click a section to jump to it.')
 }catch(e){say(e.message)}
}

const DIRECTIONS=[
 ['Closer','Strip this back. More intimate, more space and silence, fewer parts, softer dynamics. Keep the main idea recognizable.'],
 ['Bolder','Raise the stakes. A stronger groove, wider register and a bigger second half with a real payoff. Keep the main idea recognizable.'],
 ['Stranger','Take the unexpected turn a great producer would. Reharmonize, or change the feel or the lead instrument, so it surprises while staying musical.']
]
let takes=null
function listen2(n){
 // Audition without touching history. Commit or close decides what stays.
 if(!n.sounds.length)return
 unlock();live??=makeLive(audio);live.queue(n,held);playing=true;$('play').textContent='Pause'
}
function closeTakes(){
 const open=takes;takes=null;$('takes').hidden=true
 if(open){if(open.busy){generation++;thinking=false}if(open.heard>=0&&playing){if(s.sounds.length)live?.queue(s,0);else play(false)}}
}
function drawTakes(){
 const box=$('takeList');box.replaceChildren()
 const card=(name,detail,index,ready)=>{
 const row=document.createElement('div');row.className='take'+(takes.heard===index?' on':'')
 const text=document.createElement('div'),b=document.createElement('b'),p=document.createElement('span')
 b.textContent=name;p.textContent=detail;text.append(b,p);row.append(text)
 const hear=document.createElement('button');hear.textContent=takes.heard===index?'Playing':'Hear';hear.disabled=!ready
 hear.onclick=()=>{takes.heard=index;listen2(index?takes.list[index-1].state:s);drawTakes()}
 row.append(hear)
 if(index){
 const keep=document.createElement('button');keep.textContent='Keep';keep.className='go';keep.disabled=!ready
 keep.onclick=()=>{
 const {state,name,reply}=takes.list[index-1]
 if(takes.busy){generation++;thinking=false}
 takes=null;$('takes').hidden=true
 commit(state,name+' take');conversation.push({request:'Alternate take: '+name,result:reply||name})
 }
 row.append(keep)
 }
 box.append(row)
 }
 card('Original',s.title||'What you have now',0,true)
 takes.list.forEach((t,i)=>card(t.name,t.state?t.reply||'Ready':t.error||'Composing…',i+1,!!t.state))
}
async function openTakes(){
 if(rec||thinking)return say('Finish the current edit first.')
 if(!s.sounds.length)return say('Make something first, then ask for takes.')
 if(!model)return needModel('three takes on this song')
 const base=s,at=revision,job=++generation
 const mine=takes={busy:true,heard:0,list:DIRECTIONS.map(([name])=>({name}))}
 thinking=true;$('takes').hidden=false;drawTakes();say('Composing three takes in parallel. Hear each one as it lands.')
 const alive=()=>takes===mine&&job===generation&&at===revision
 await Promise.all(DIRECTIONS.map(async([,direction],i)=>{
 const slot=mine.list[i]
 try{
 const result=readComposition(await model(composePrompt(base,direction),{effort:'low'}),base)
 if(same(result.state,base))throw Error('No change')
 slot.state=result.state;slot.reply=result.reply
 }catch(e){slot.error=editReason(e)}
 if(alive())drawTakes()
 }))
 if(job===generation)thinking=false
 mine.busy=false
 if(!alive())return
 say(mine.list.some(t=>t.state)?'Takes ready. Hear them, then keep one or close.':'No takes came back. '+mine.list[0].error)
}
