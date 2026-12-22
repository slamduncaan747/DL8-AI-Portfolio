const $=id=>document.getElementById(id),say=t=>{
 $('msg').textContent=t
 if(document.body.classList.contains?.('projecting')){
 $('cue').textContent=t;clearTimeout(say.timer);say.timer=setTimeout(()=>$('cue').textContent='',2600)
 }
}
let s=empty(),audio,src,origin=0,playing=false,rec=null,listen=null,thinking=false,pending=false,model=null,modelName='',conversation=[],handsFree=false,retries=0,past=[],future=[],revision=0,mem=new Map(),journal=[]
const loopSeconds=()=>span(s)*15/s.bpm
function show(title,html,kind=''){$('heading').textContent=title;$('content').innerHTML=html;if($('modal').dataset)$('modal').dataset.kind=kind;$('modal').showModal()}
// A question in Orbit's own window. Resolves true only when the person agrees.
const ask=(title,text,yes)=>new Promise(done=>{
 show(title,'<p id=askText></p><div class=row><button id=askYes class=main></button><button id=askNo>Not now</button></div>')
 $('askText').textContent=text;$('askYes').textContent=yes
 $('askYes').onclick=()=>{done(true);$('modal').close()};$('askNo').onclick=()=>$('modal').close()
 $('modal').addEventListener('close',()=>done(false),{once:true})
})
$('closeModal').onclick=()=>$('modal').close()
function unlock(){audio??=new AudioContext();audio.resume()}
function mix(n){return master(n)}
let held=0,wish='',asked=''
const same=(a,b)=>JSON.stringify(cleanJSON(a))===JSON.stringify(cleanJSON(b))
function play(on=true,resume=0){
 if(on&&s.sounds.length)unlock()
 if(audio?.createDynamicsCompressor){
 playing=!!(on&&s.sounds.length)
 if(playing){live??=makeLive(audio);live.queue(s,resume)}else{const at=live?.read();if(at)held=at.step%span(at.n);live?.stop()}
 $("play").textContent=playing?"Pause":"Play";if(!playing)$("clock").textContent="Paused";return
 }
 let began=audio?.currentTime||0,x=on&&s.sounds.length?mix(s):null
 if(playing&&on&&audio)resume+=(audio.currentTime-began)*s.bpm/15
 if(src){let old=src;old.g.gain.setTargetAtTime(0,audio.currentTime,.018);old.stop(audio.currentTime+.12);src=null}
 playing=!!x
 if(x){
 unlock();let b=audio.createBuffer(2,x.length,SR);b.copyToChannel(x,0);b.copyToChannel(x.right,1);src=audio.createBufferSource();src.buffer=b;src.loop=true;src.g=audio.createGain();src.g.gain.value=0;src.connect(src.g).connect(audio.destination)
 let when=audio.currentTime+.03,offset=(resume*15/s.bpm)%b.duration
 origin=when-offset;src.start(when,offset);src.g.gain.setTargetAtTime(1,when,.014)
 }
 $('play').textContent=playing?'Pause':'Play'
}
function desc(n){let counts=new Map();for(let v of n.sounds)counts.set(v.name,(counts.get(v.name)||0)+1);return [...counts].map(([k,v])=>k+(v>1?' ×'+v:'')).join(' · ')}
const titles=new WeakMap([[s,'Start']])
function timeline(i=past.length){
 let total=past.length+future.length,range=$('seek')
 let target=i===past.length?s:i<past.length?past[i]:future[total-i]
 let label=titles.get(target)||'Start'
 $('timeline').hidden=!total
 range.max=total;range.value=i;range.title=label
 range.setAttribute?.('aria-valuetext',i+' of '+total+' · '+label)
 $('position').textContent=i+' / '+total
 $('caption').textContent=label;$('caption').title=label
 $('undo').disabled=!past.length;$('redo').disabled=!future.length
}
function jump(i){
 if(rec||i===past.length||i<0||i>past.length+future.length)return timeline()
 const all=[...past,s,...future.slice().reverse()]
 if(s.sounds.some(v=>v.audio)||all[i].sounds.some(v=>v.audio))mem.clear()
 past=all.slice(0,i);future=all.slice(i+1).reverse()
 conversation=[]
 commit(all[i],titles.get(all[i])||'Start',false)
}
$('seek').oninput=e=>timeline(+e.target.value)
$('seek').onchange=e=>jump(+e.target.value)
$('redo').onclick=()=>jump(past.length+1)
function commit(n,raw,remember=true,start=remember){
 if(rec)return
 if(remember){titles.set(n,raw);past.push(s);past=past.slice(-32);future=[]}
 let pos=playing?Math.max(0,audio.currentTime-origin)*s.bpm/15:0
 s=n;revision++;if(held>=span(n))held=0
 play(start||playing,playing?pos:held);timeline();drawStream()
 let active=s.sounds.length>0;document.body.classList.toggle('music',active)
 refreshSamples(n);$('actions').hidden=!active&&!past.length;$('play').disabled=!active;$('undo').disabled=!past.length
 $('title').textContent=active?(n.title||raw).slice(0,54):'What do you hear?'
 $('status').textContent=active?desc(n):'Describe it, whistle it, or start from one of these.'
 let response=n.ch.length?n.key+' · '+n.bpm+' BPM · '+n.ch.length+' bars':'Ready for a new idea.'
 if(typeof onSong==='function')onSong()
 say(response);if(!remember)return;journal.unshift([raw,desc(n)+'   '+response]);journal=journal.slice(0,60)
}
function undo(){jump(past.length-1)}
$('play').onclick=()=>{if(rec)cancelTake();play(!playing,held)}
$('undo').onclick=undo
$('clear').onclick=()=>{if(rec)cancelTake();conversation=[];commit(empty(),'Start over')}
$('command').onsubmit=e=>{e.preventDefault();let a=$('text').value;$('text').value='';dispatch(a)}
function modelEdit(raw){
 let p=JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1)),n=p.reset?empty():clone(s)
 if(p.question)throw Error(String(p.question).slice(0,200))
 if(p.bpm)n.bpm=p.bpm
 if(p.chords){n.ch=readProgression(p.chords.join(' '));n.key=n.ch[0]}
 fit(n,n.ch.length||4)
 for(let k of ['room','swing'])if(p[k]!=null)n[k]=p[k]
 n.sounds=n.sounds.filter(v=>!p.remove?.includes(v.name))
 for(let v of p.edit||[]){let i=n.sounds.findLastIndex(x=>x.name===v.name);if(i<0)throw Error('Name the sound you want to change.');n.sounds[i]={...n.sounds[i],...v,audio:n.sounds[i].audio};n.focus=v.name}
 for(let v of p.add||[]){if(v.mode==='voice'||v.audio)throw Error('Record a vocal first.');n.sounds.push(make(v.name,v));n.focus=v.name}
 return [check(n),String(p.reply||desc(n)).slice(0,100)]
}
function check(n){
 function num(x,a,b){if(!Number.isFinite(x)||x<a||x>b)throw Error('Musical value outside the supported range.')}
 num(n.bpm,60,180);num(n.ch.length,1,32);n.ch.forEach(chord);num(n.room,0,1);num(n.swing,0,1);num(n.sounds.length,0,32)
 for(let v of n.sounds){
 if(!modes.includes(v.mode)||typeof v.name!=='string'||v.name.length>60||!Array.isArray(v.skip))throw Error('Unsupported sound.')
 for(let [k,min,max] of [['gain',0,1.3],['seed',0,100000],['shift',-24,24],['density',.1,3],['shine',0,1],['decay',0,80],['attack',0,2]])num(v[k],min,max)
 for(let [k,a,b] of [['bite',0,1],['gate',.1,2],['feel',0,1],['pedal',0,1]])if(v[k]!=null)num(v[k],a,b)
 for(let [k,a,b] of [['detune',0,30],['release',.02,2],['echo',0,.6],['echoBeats',.125,2]])if(v[k]!=null)num(v[k],a,b)
 if(v.formant!=null)num(v.formant,-.25,.25)
 if(v.muted!=null&&typeof v.muted!=='boolean')throw Error('Unsupported sound.')
 if(v.harmonics){
 if(!Array.isArray(v.harmonics)||v.harmonics.length>24||!v.harmonics.some(x=>x>0))throw Error('Choose 1–24 harmonics including an audible fundamental or overtone.')
 for(let x of v.harmonics)num(x,0,1)
 }
 if(v.dynamics){
 if(!Array.isArray(v.dynamics)||v.dynamics.length>128)throw Error('Invalid dynamics')
 let prev=-1
 for(let row of v.dynamics){
 if(!Array.isArray(row)||row.length!==2||row[0]<=prev)throw Error('Order dynamics by beat')
 num(row[0],0,128);num(row[1],0,1.5);prev=row[0]
 }}
 if(v.pan!=null)num(v.pan,-1,1)
 if(v.notes){num(v.notes.length,0,512);for(let [t,m,d,g=1] of v.notes){num(t,0,512);num(m,12,120);num(d,.01,64);num(g,0,1)}}
 if(v.mode==='voice'&&!(v.audio instanceof Float32Array))throw Error('Missing recording.')
 }return n
}
let generation=0
// Hold a free-form idea while the person connects a model, then run it.
function needModel(text){
 if(typeof $('ai').onclick!=='function')return false
 wish=text;$('ai').onclick();return true
}
function resumeWish(){
 const text=wish;wish=''
 if(text)dispatch(text)
}
const voiceQueue=[]
initTrace()
initMelody()
function editReason(e){
 const m=String(e?.message||'')
 if(e instanceof SyntaxError||/unreadable|incomplete|did not return an edit/i.test(m))return 'Incomplete or unreadable score. Try a shorter passage.'
 if(e?.question)return m
 if(/Orbit Plan|allowance|your plan|last payment|still running/i.test(m))return m
 if(e?.instrument)return 'No sound called “'+e.instrument.slice(0,40)+'”. Try another instrument.'
 const service=!!e?.provider
 if(service&&/length|too long/i.test(m))return 'This song is too large for one request. Try a shorter edit.'
 if(service&&/quota|rate limit|429/i.test(m))return 'Provider rate limit. Check your quota with the provider.'
 if(service&&/key|billing|access|401|403/i.test(m))return 'Model access failed. Check your key and billing in Connect AI.'
 if(service)return 'Composer unavailable. Check the connection in Connect AI.'
 if(/chord|Dm7/i.test(m))return 'Invalid harmony. Try one chord per bar.'
 if(/\b(?:action|instrument|mode|sound)s?\b/i.test(m))return 'That change didn’t fit this song. Name the part and how it should change.'
 if(/note|beat|number|range|section/i.test(m))return 'Score outside musical limits. Try fewer bars or notes.'
 return 'Could not apply that edit. Specify the instrument and change.'
}
function recoverPhrase(state,a,source,previous){
 // Limit automatic recovery to commands we can cover entirely, without deleting audio.
 const known=w=>Object.hasOwn(patches,w)||w==='drums'||Object.hasOwn(aliases,w)&&aliases[w]!=='voice'
 const add=a.match(/^(?:please )?(?:add|bring in|play|give me) (.+)$/)
 const instruments=add&&add[1].split(/, *(?:and )?| and /).every(w=>known(w.replace(/^(?:a |some |an |the )/,'')))
 const parameter=a.match(/^(?:make |turn )?(?:the )?([a-z -]+) (louder|quieter|softer|warmer|darker|brighter|busier|denser|simpler|higher|lower)$/)
 const named=parameter&&known(parameter[1])&&state.sounds.some(v=>v.name===(aliases[parameter[1]]||parameter[1]))
 const song=!state.sounds.length&&/^(?:(?:give me|write|make|create|play) )?(?:a |some )?(?:house|jazz|ambient|rock|techno|disco|trap|lo-fi|pop|soul) (?:beat|track|song|music|groove)$/.test(a)
 if(!instruments&&!named&&!song&&!/^(?:make it |a little )?(?:louder|quieter|faster|slower|more energy|fuller|bigger|jazzier|dreamier|dry|more reverb|brighter|warmer|darker)$/.test(a))return
 const local=runPhrase(state,a,source,previous)
 if(!song&&local.state.style!==state.style){
 local.state.style=state.style;local.events[0].intent=compilePatch(state,local.state)
 }
 if(local.state.sounds.length&&JSON.stringify(cleanJSON(local.state))!==JSON.stringify(cleanJSON(state)))return local
}
async function dispatch(raw,source='text'){
 raw=raw.trim()
 if(raw&&rec?.quick){
 // Typing while whistling finishes the part first, unless it was a change of heart.
 if(/^(?:cancel|stop|never ?mind|discard|forget it)\b/i.test(raw))return abandonLead()
 rec.listen=false;finishLead(rec);if(/^(?:done|finish|finished|that'?s it|keep it)$/i.test(raw))return
 }
 if(!raw||rec)return
 if(/\bsk-[\w-]{16,}|sk-ant-|AIza[\w-]{16,}/i.test(raw))return say('Use Connect AI to enter your key. This message was discarded.')
 unlock()
 const a=raw.toLowerCase().replace(/[.!?]+$/,''),prompt={t:elapsed(),event:source+'.prompt',transcript:raw}
 function control(action,fn,params={}){emitEvent({...prompt,intent:{action,...params}});return fn()}
 if(source==='voice'&&/^(?:oh |yeah |ok(?:ay)? |wow |that(?:'s| is) |so )*(?:nice|great|wow|beautiful|awesome|amazing|sick|perfect|cool|love it|sounds good|yeah|yes|thanks|ok(?:ay)?|uh+|um+|all right)[.!? ]*$/.test(a))return say('Listening…')
 if(/^(?:cancel|never mind|nevermind|forget that|cancel (?:that|the edit))$/.test(a)){
 generation++;thinking=false;revision++;voiceQueue.length=0;return say('Pending edits canceled.')
 }
 if(thinking&&/^(?:actually|no[, ]|wait[, ]|instead[ ,])/.test(a)){generation++;thinking=false;revision++;voiceQueue.length=0}
 if(/^(open )?(sounds|sound library)$/.test(a))return control('library.open',libraryDialog)
 if(/^(pause|stop|stop playing|play|resume|play it)$/.test(a)){revision++;let on=/^(play|resume)/.test(a);return control(on?'transport.play':'transport.stop',()=>play(on))}
 if(a==='stop listening')return control('voice.stop',endListening)
 if(/^undo/.test(a))return control('history.undo',undo)
 if(a==='redo')return control('history.redo',()=>jump(past.length+1))
 if(/^(?:switch to |use |go )?(?:dark|light) (?:mode|theme)$/.test(a)){const to=/light/.test(a)?'light':'dark';return control('theme.set',()=>setTheme(to),{to})}
 if(/^((?:switch|change|set) (?:the )?(?:visuals?|graphics|preset) to |visuals? |graphics )(system|warp|orbit|aurora|eclipse|ripple)$/.test(a)){
 let preset=a.split(' ').at(-1);return control('visual.set',()=>setLook(preset),{preset})}
 if(/^(start over|reset|clear everything|new song)$/.test(a))return control('session.reset',()=>$('clear').click())
 if(/^(?:play |start |try )?(?:the )?(?:warp demo|sci[- ]?fi demo|disco demo)$/.test(a))return warpDemo()
 if(/^(?:launch(?: it| this)?|(?:turn|make|build) (?:this|it) (?:into )?(?:a )?full (?:song|track|arrangement)|arrange (?:it|this)|full arrangement)$/.test(a))return control('arrange.launch',launchSong)
 const place=s.sounds.length&&a.match(/^(?:go|jump|skip) (?:back )?to (?:the )?(.+)$/)
 if(place)return control('transport.seek',()=>goTo(place[1]))
 if(/^(?:help|what can i say|commands)$/.test(a))return phrases()
 if(/^(?:unsolo|clear solos?|solo off)$/.test(a))return control('mix.solo',()=>soloPart(''))
 const alone=a.match(/^solo (?:the |my )?(.+)$/)
 if(alone)return control('mix.solo',()=>soloPart(alone[1]),{track:alone[1]})
 if(/^export/.test(a))return control('export.open',()=>$('exportBtn').click())
 if(thinking){
 if(source==='voice'&&voiceQueue.length<8){voiceQueue.push(raw);return say('Queued · '+raw)}
 return say('Finishing your last request…')
 }
 if(/^(?:sing it again|retake(?: the)? lead|redo my melody)$/.test(a))return singLead(s.sounds.findLast(v=>v.sung)?.name||'',null,null,true)
 if(/^(?:open |show )?(?:the )?(?:detailed )?(?:recorder|recording panel)$/.test(a))return singLead()
 if(/^(?:edit|fix|correct) (?:the |my )?(?:take|notes|whistle|recording)$/.test(a)&&lastTake)return editTake()
 const wanted=!/\b(?:don't|dont|not|never|vocals?)\b/.test(a)&&a.match(/^(?:(?:let me|can i|i want to|i'll|i will|i'm going to) )?(?:sing|hum|whistle) (?:me |in )?(?:a |an |the |my |some )?(.+?)(?: (?:part|line|melody|lead|solo))?$/)
 const picked=wanted&&findLeadSound(wanted[1])
 if(picked&&!rec){chooseLeadSound(picked);return control('transcribe.vocal_melody',()=>record(true),{inst:picked})}
 let cue=captureCue(a)
 if(cue)return cue==='lead'?control('transcribe.vocal_melody',()=>record(true),{inst:'lead_synth'}):control('record.vocal',()=>record(false))
 let stamp=revision,eventsCommitted=false,job=++generation,recovered,usingModel=false
 try{
 if(/^(?:remove|disable|add|turn (?:on|off)|switch (?:on|off)) (?:the |a )?(?:leslie|phaser|rotary)(?: effect)?$/.test(a)&&!s.sounds.some(v=>programFor(v)===17))throw Error('Add an organ first.')
 let n,answer=raw,events,reviewFailed=false,previous=stream.at(-1)?.revision===revision?stream.at(-1).intent:null
 const context=contextualEdit(s,a)
 if(context){
 n=context;events=[{...prompt,intent:{action:a.startsWith('remember')?'session.remember':'arrangement.revise',edit:raw}}]
 }else if(/^(?:auto ?mix|balance(?: the)? (?:mix|song)|mix it|balance everything|master it)$/.test(a)){
 if(!s.sounds.length)return say('Add music before balancing.')
 thinking=true
 const result=await balanceSong(s,()=>stamp===revision&&!rec)
 if(!result||stamp!==revision||rec)return
 n=check(result.out);answer='Balanced mix';events=[{...prompt,intent:{action:'mix.balance',parts:result.levels},measurements:result.result}]
 }else if(/^[{[]/.test(raw)){
 const result=compileCommands(JSON.parse(raw),s)
 n=result.state;events=result.list.map(intent=>({event:'json.edit',intent}));answer='JSON · '+events.length+' edits'
 }else if(/(?:female|feminine|airy|original|natural|unprocessed) (?:singing )?(?:voice|vocals?)\b/.test(a)&&!/remove|mute|delete/.test(a)){
 let intent={action:'vocal.set_tone',air:!/original|natural|unprocessed/.test(a)}
 n=applyIntent(s,intent);events=[{...prompt,intent}]
 answer=intent.air?'Airy vocal · brighter tone, original melody':'Original vocal'
 }else if(!model&&NEXT.test(a)){
 n=nextPart(s);answer='Added '+n.focus;events=[{...prompt,intent:{action:'track.add',inst:instId(n.focus)}}]
 }else if(model&&!parseScene(s,raw,previous)){
 usingModel=true;thinking=true;asked=raw;say('Composing with '+modelName+'…');document.body.classList.add?.('composing')
 let previewed=false
 const valid=()=>stamp===revision&&job===generation&&!rec
 try{
 const result=await improvise(s,raw,valid,typeof AudioContext==='undefined'?null:draft=>{
 previewed=true;listen2(draft);say('Hearing '+draft.focus+' · finishing…')
 })
 if(!result||!valid())return emitEvent({...prompt,status:'superseded'})
 n=result.state;answer=result.reply||raw;reviewFailed=result.reviewFailed
 events=result.list.map(intent=>({...prompt,intent}))
 }catch(err){
 if(previewed){if(s.sounds.length&&revision===stamp)live?.queue(s,0);else if(revision===stamp)play(false)}
 if(!valid())return emitEvent({...prompt,status:'superseded'})
 const local=recoverPhrase(s,a,source,previous)
 if(!local)throw err
 recovered=editReason(err);n=settle(s,local.state,raw,{written:false})
 events=local.events.map(e=>({...e,transcript:raw,via:'local-fallback',reason:recovered}))
 }
 }else{
 ;({state:n,events}=runPhrase(s,raw,source,previous));n=settle(s,n,raw,{written:false})
 }
 let changed=JSON.stringify(cleanJSON(n))!==JSON.stringify(cleanJSON(s))
 if(events.length===1&&events[0].intent.action==='track.expression'){
 const intent=events[0].intent
 answer=({brassy:'Brighter attack',natural:'Natural phrasing',warm:'Warmer tone'}[intent.tone])+' · '+intent.targets.map(j=>n.sounds[j].name).join(', ')
 }
 if(changed){commit(n,answer);eventsCommitted=true;conversation.push({request:raw,result:answer});if(recovered)say('Applied locally · '+recovered);else if(!model&&!context&&!a.match(pattern)&&raw.split(/\s+/).length>3&&!past.at(-1)?.sounds.length&&events[0]?.intent.action==='score.patch')say('A simple start. Connect Claude in Connect AI to have ideas like this composed for real.')
 else if(usingModel&&answer!==raw&&!reviewFailed)say(answer+(s.sounds.length===1?' · Say “next” for another instrument.':''))
 else if(reviewFailed)say("First draft applied. The review was unavailable.")}
 for(let e of events)emitEvent({t:prompt.t,...e,status:changed?'applied':e.intent.action.endsWith('_instrument')?'confirmed':'unchanged'})
 if(!changed&&events.at(-1)?.intent.action==='track.expression')say('Already at that setting · '+answer)
 else if(!changed&&!model&&!/^[[{]/.test(raw)&&!events.at(-1).intent.action.endsWith('_instrument')){if(events.at(-1).intent.action!=='score.patch'||a.match(pattern))say('Already set that way.');else if(!needModel(raw))say('For free-form ideas, open Connect AI.')}
 else if(!changed)say(events.at(-1).intent.action.endsWith('_instrument')?'Confirmed · '+s.focus:'No musical change yet. Try another description or choose an AI model.')
 }catch(e){if(job!==generation)return;const reason=usingModel?editReason(e):e instanceof SyntaxError?'Invalid JSON. Check quotes and commas.':String(e.message).slice(0,160)
 emitEvent({...prompt,status:'rejected',reason});say(reason);if(!model&&/^Give me a sound/.test(reason))needModel(raw)}finally{
 document.body.classList.remove?.('composing')
 if(job!==generation)return
 thinking=false
 if(rec||stamp!==revision&&!eventsCommitted)voiceQueue.length=0
 if(voiceQueue.length)dispatch(voiceQueue.shift(),'voice')
 }
}
$('balance').onclick=()=>dispatch('balance the mix')
$('hum').onclick=()=>record(true);$('vocal').onclick=()=>record(false)
$('project').onclick=()=>{
 show('Open or save','<p>Orbit remembers your last song in this browser. Save a file to keep it, or to include recorded vocals.</p><button id=save>Save song</button><button id=importTune>Import sung melody</button><input type=file id=tuneFile hidden accept="audio/*">'+(typeof location!=='undefined'&&location.hostname==='127.0.0.1'?'':'')+'<button id=codeStudio>Score editor (JSON)</button><button id=open>Open song</button><button id=credits>Sound credits</button><input hidden id=file type=file accept=".json">')
 $('importTune').onclick=()=>$('tuneFile').click()
 $('tuneFile').onchange=e=>{const file=e.target.files[0];if(!file)return;$('modal').close();singLead('',file)}
 $('codeStudio').onclick=jsonStudio
 if($('sourceZip'))if($('sourceZip'))$('sourceZip').onclick=async()=>{
 try{
 const r=await fetch('/api/source')
 if(!r.ok)throw Error()
 const files=await r.json(),html=await (await fetch('/')).text()
 const scripts=[...html.matchAll(/<script>([\s\S]+?)<\/script>/g)]
 let j=0
 for(let [,f] of files['web/index.html'].matchAll(/<script src=(\w+.js)>/g))files['web/'+f]=scripts[j++][1]
 save('Orbit-source.zip',zip(Object.entries(files).map(([f,body])=>[f,new TextEncoder().encode(body)])),'application/zip')
 }catch{$('sourceZip').textContent='Download failed · retry'}
 }
 $('credits').onclick=()=>save('Sound-credits.txt',bankCredits+'\nVSCO 2 CE • Versilian Studios, Sam Gossner and Simon Dalzell, edited by Elan Hickler. CC0. https://versilian-studios.com/vsco-community/','text/plain');$('save').onclick=()=>save('Orbit.json',JSON.stringify({...s,sampleRate:SR},(_,x)=>x instanceof Float32Array?Array.from(x,v=>+v.toFixed(5)):x),'application/json')
 $('open').onclick=()=>$('file').click()
 $('file').onchange=async e=>{try{let n=JSON.parse(await e.target.files[0].text());for(let v of n.sounds)if(v.mode==='voice'){
 let src=Float32Array.from(v.audio),rate=n.sampleRate??32000
 if(rate!==32000&&rate!==48000)throw Error()
 v.audio=rate===SR?src:Float32Array.from({length:Math.round(src.length*SR/rate)},(_,i)=>{let p=i*rate/SR,j=Math.floor(p);return src[j]+((src[j+1]??src[j])-src[j])*(p-j)})
 };check(n);mem.clear();conversation=[];commit(n,'Restored session');$('modal').close()}catch{show('That file didn’t open','<p>Choose a song saved from Orbit. It ends in .json.</p>')}}
}
$('exportBtn').onclick=async()=>{
 let backup=false
 if(s.sounds.length&&requests(s).some(q=>!samples.has(q.id))){let at=revision;unlock();say('Loading samples for export…');let failed=await preload(s);if(at!==revision)return;mem.clear();backup=!!failed;say(failed?'Some downloads failed. Export uses backup sounds.':'Samples ready.')}
 if(!s.sounds.length)return say('Make a sound first.')
 let files=parts(s)
 show('Export',(backup?'<p role=alert>Some recordings could not load. WAV and stems will use backup sounds for affected parts.</p>':'')+'<p>WAV includes the full mix. Stems give you separate audio files. MIDI parts keep the timing and dynamics so you can choose your own sounds in a desktop editor.</p><button id=parts>MIDI parts ZIP</button><button id=wav>WAV · 48 kHz / 24-bit</button><button id=midi>MIDI</button><button id=stems>24-bit stems ZIP</button><button id=film>Video of the visuals</button><button id=link>Copy song link</button>')
 $('parts').disabled=$('midi').disabled=!files.length
 $('parts').onclick=()=>save('Orbit-parts.zip',zip(files),'application/zip')
 if($('film')){$('film').onclick=()=>recordFilm($('film'));$('link').onclick=()=>copyLink($('link'))}
 $('wav').onclick=async()=>{
 const song=s,button=$('wav')
 button.disabled=true;button.textContent='Rendering…'
 try{
 const pcm=typeof OfflineAudioContext==='function'?await liveBounce(song):mix(song)
 save('Orbit.wav',wav(pcm),'audio/wav')
 button.textContent='WAV · 48 kHz / 24-bit'
 }catch{button.textContent='Export failed · try again'}finally{button.disabled=false}
 }
 $('midi').onclick=()=>save('Orbit.mid',midi(s),'audio/midi')
 $('stems').onclick=async()=>{
 const song=s,button=$('stems'),out=[]
 button.disabled=true
 try{
 for(let [i,v] of song.sounds.entries()){
 if(v.muted)continue
 button.textContent='Rendering '+(i+1)+' / '+song.sounds.length
 const pcm=typeof OfflineAudioContext==='function'?await liveBounce({...song,sounds:[v]}):render(song,v)
 out.push([i+'-'+v.name.replace(/[^a-z0-9]/gi,'')+'.wav',wav(pcm)])
 }
 save('Orbit.zip',zip(out),'application/zip')
 button.textContent='24-bit stems ZIP'
 }catch{button.textContent='Export failed · retry'}finally{button.disabled=false}
 }
}
$('log').onclick=()=>{show('History','<div id=history></div><button id=back>Undo</button><button id=forward>Redo</button>');for(let [line,desc] of journal){let d=document.createElement('div'),p=document.createElement('p');d.textContent=line;p.textContent=desc;d.append(p);$('history').append(d)}$('back').onclick=()=>{undo();$('modal').close()};$('forward').onclick=()=>{if(future.length)dispatch('redo');$('modal').close()}}

function captureCue(a){
 if(/\b(?:do not|don't|dont|never|cancel|stop|no)\b/.test(a))return ''
 if(/^(?:sing|hum|whistle|record) (?:a |my |the )?(?:lead(?: line)?|melody|tune|hook|part|line|solo)$|^(?:i want to|let me|can i|i['’]ll|i will|i'm going to) (?:hum|sing|whistle)(?: (?:you )?(?:a |the |my )?(?:lead(?: line)?|melody|tune|hook|part|line|solo|something))?$/.test(a))return 'lead'
 if(/^(?:hum|whistle|hum lead|record melody|start here)$|\b(?:i(?:'ll| will|’ll)|let me|going to|gonna) (?:sing|hum|whistle) (?:it|a (?:melody|lead|part|line)|the (?:melody|lead|part|line))\b/.test(a))return 'lead'
 if(/\b(?:record|do|track|lay down|sing) (?:some |a |the |my )?(?:lead )?vocals?\b/.test(a))return 'voice'
 return ''
}
function warpDemo(){
 if(rec||thinking)return
 unlock();setLook('warp')
 let n=empty()
 const steps=[
 ['We want some chords. We want them to be kind of disco-y. D minor 7, 2 bars, into F major 7, into G. Synth. Synth.','Disco synth · Dm7 / Dm7 / Fmaj7 / G'],
 ['change it to an organ with Leslie and phaser','Rotary organ + phaser'],
 ['bring in a bassline','Bassline'],
 ['make the bassline more live','Live bass'],
 ['add a classic house piano','House piano'],
 ['add a sparkling arpeggiator','Sparkling arpeggio'],
 ['bring in a tambourine','Tambourine'],
 ['go live drums','Live drums']
 ]
 // Build editable stops but render only the last one.
 let stops=[s]
 for(let [cmd,label] of steps){
 const result=runPhrase(n,cmd,'demo')
 n=result.state
 for(let e of result.events)emitEvent({...e,step:stops.length})
 titles.set(n,label);stops.push(n)
 }
 past=[...past,...stops.slice(0,-2)].slice(-31);s=stops.at(-2)
 conversation=[]
 commit(n,'Warp · Disco in D minor');drawStream()
 say('Use ‹ to step back through the arrangement, or whistle a part.')
}
$('tryWarp').onclick=warpDemo
$('tryBlue').onclick=()=>{
 if(rec||thinking)return
 unlock();setLook('system')
 const n=compileMusic(empty(),blueHour)
 conversation=[]
 n.title='Blue Hour';commit(n,'Blue Hour · Opening and answer')
 emitEvent({event:'demo.prompt',intent:{action:'compose.score',score:blueHour}})
 say(model?'Try “Keep the hook, but make the second half more restless.”':'Playing Blue Hour. Try “make the bass quieter”, “add a flute”, or whistle along.')
}
