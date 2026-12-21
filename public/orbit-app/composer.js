// A score is data, never executable model output. Public time units are quarter notes.
const composerGuide=`You are the musician and producer in a live writing session. Respond with one JSON object. Infer the musical intention from even a poetic or vague brief, commit to a specific interpretation and compose the actual music. Make audible, coherent changes. A broad creative request gives you discretion over harmony, pulse, feel, orchestration, silence, texture, register, dynamics and structure. A precise request limits your scope. Preserve the identity of an existing idea unless asked for a fresh one. Consider why it works, leave room for a foreground, develop motifs with variation and write a contrasting answer. A more exciting part need not be louder. Avoid piling on tracks. Do not simply name a genre, list edits, or explain a plan.
Preferred output is {"reply":"short summary of what changed","score":{"bpm":108,"chords":["Em7","Am7","D7","Gmaj7"],"swing":0.09,"room":0.23,"motifs":{"call":[[0,67,0.5,0.8],[0.75,71,0.25,0.55],[1,74,1.4,0.71]]},"parts":[{"name":"Beacon","instrument":"rhodes","gain":0.61,"clips":[{"motif":"call","at":0},{"motif":"call","at":8,"transpose":-2,"scale":1.5,"velocity":0.8}]}]}}. This illustrates syntax only. Choose your own music.
All fields optional. Omit unchanged material. score.fresh true only to start anew. bpm 60..180. chords one symbol per 4/4 bar, 1..32 bars, root plus optional suffix m,m7,maj7,maj9,m9,7,9,sus4,dim. Repeat chords for sustained harmony. Optional sections:[{"name":"verse","size":4}] must cover the song. room and swing 0..1. score.remove is a list of existing part names. Use exact existing names to update, new names to add. "instrument" names a sound; keep part name stable on replacement. "mode" for automatic patterns: chords,pluck,melody,arp,bass,kick,snare,hat,texture. For freedom write notes directly instead. Explicit notes or clips replace that part's performance; omit both to preserve. To rewrite only a passage, include fromBar and toBar (1-based, inclusive) in a part with clips or notes; beat zero then means the start of that passage. Leave other parts out. Use automatic:true to restore generated notes.
Notes are [beat starting at 0,MIDI pitch 12..120,duration in beats up to 16,velocity 0..1]. Simultaneous notes form chords. Fractional beats and rests welcome. 4 beats per bar. Drum parts each use their own instrument. Each clip uses motif (a named note array in this response) or notes, and at in beats. Optional transpose in semitones, velocity multiplier, scale for time, repeat count with every in beats, reverse boolean. Stay in bounds. Max 512 notes per part. Use a few compact motifs and varied placements instead of verbose repetition. Optional per-part gain 0..1, pan -1..1, attack 0..1 seconds, shine 0..1, gate 0.1..2, feel 0..1, pedal 0..1, live boolean, rotary/phaser boolean, mutedBars array of 1-based bars, dynamics array of [beat,amplitude 0..1.5] points interpolated across notes. For acoustic brass use trumpet, muted trumpet, trombone, tuba, french horn or brass section. Use idiomatic registers, space to breathe, varied articulations and dynamic arcs. Use bite 0..1 for brass attack and brightness (natural .48, brilliant .92). Do not add synthetic harmonics to acoustic instruments. Preserve the written performance when asked for a change in tone. For an invented synth tone use instrument synth and harmonics:[1,0.35,0.07,0.18] (design 1..24 harmonic amplitudes 0..1 from fundamental up, overrides samples; use [] to reset), optional detune 0..30 cents, decay 0..20 per second, release .02..2 seconds. Add an echo with echo 0..0.6 and echoBeats .125..2 (default .75). Weigh the bass against kick, keep headroom. For a new song write a distinctive lead or hook, bass and accompaniment in complementary rhythms, build an arc over 4-16 bars unless otherwise requested. Use the whole song. Follow the user's style and mood above all. Never include code, markdown or audio.
Begin with "title": two to four evocative words, inside score, for a new song. Write score keys in this order: title, fresh, bpm, chords, sections, swing, room, motifs, parts. The listener hears each part the moment you finish writing it, so order parts as entrances: harmony or pulse first, then bass, then foreground, then colour. Define motifs before parts so every part is complete by itself.
For a new song from a mood or an image, compose 16 bars or more with named sections that differ in density and register, unless a loop is requested. Let parts rest with mutedBars. Give the second half a reason to exist. Translate images into concrete musical choices: what is near, what is far, what moves, what repeats, what is missing.
Parts marked muted are silenced by the listener in the mixer. Leave them alone unless asked.
`
function beatNotes(events){
 return events.map(({t,m,d,g})=>[+(t/4).toFixed(3),m,+(d/4).toFixed(3),+g.toFixed(2)])
}
function musicalContext(n){
 const parts=n.sounds.map((v,i)=>{
 const rows=beatNotes(rawScore(n,v))
 const {audio,notes,bank,skip,...info}=v
 const bars=n.ch.map(()=>[])
 for(let [t,m,d,g] of rows)bars[Math.floor(t/4)]?.push([+(t%4).toFixed(3),m,d,g])
 const dict=[],order=bars.map(b=>{const a=JSON.stringify(b);if(!dict.includes(a))dict.push(a);return dict.indexOf(a)})
 return {...info,id:i,instrument:v.timbre||v.name,mutedBars:skip.map(x=>x+1),count:rows.length,
 bars:order,patterns:dict.map(x=>JSON.parse(x))}
 })
 const out={bpm:n.bpm,chords:n.ch,style:n.style,key:n.key,room:n.room,swing:n.swing,focus:n.focus,sections:n.sections,parts}
 if(JSON.stringify(out).length>13000){
 // Preserve the contour and density of every bar, including the ending.
 for(let p of [...parts].sort((a,b)=>b.count-a.count)){
 if(JSON.stringify(out).length<=13000)break
 p.patterns=p.patterns.map(b=>b.length?[b.length,b[0][1],b.at(-1)[1]]:[])
 p.summary='count,first midi,last midi'
 }
 }
 if(JSON.stringify(out).length>13000)for(let p of parts){delete p.patterns;delete p.bars;delete p.dynamics}
 return out
}
function expandPart(p,motifs,beats){
 const rows=[]
 const clips=p.clips??[]
 requireValue(Array.isArray(clips)&&clips.length<=128,'Invalid clips')
 function expand(c){
 const list=c.notes??(Object.hasOwn(motifs,c.motif)?motifs[c.motif]:null)
 requireValue(Array.isArray(list)&&list.length&&list.length<=512,'Unknown or empty phrase '+String(c.motif||''))
 const start=numberIn(c.at??0,0,beats),factor=numberIn(c.scale??1,.0625,8),gain=numberIn(c.velocity??1,0,2),shift=whole(c.transpose??0,-48,48)
 const repeat=whole(c.repeat??1,1,128),every=repeat>1?numberIn(c.every,.0625,beats):0
 requireValue(rows.length+repeat*list.length<=512,'Too many notes in '+p.name)
 const notes=list.map(row=>{
 requireValue(Array.isArray(row)&&[3,4].includes(row.length),'Use [beat,pitch,duration,velocity]')
 const [t,m,d,g=.8]=row
 return [numberIn(t,0,beats),whole(m,12,120),numberIn(d,.01,16),numberIn(g,0,1)]
 })
 const end=Math.max(...notes.map(([t,,d])=>t+d))
 for(let i=0;i<repeat;i++)for(let [t,m,d,g] of notes){
 const beat=start+i*every+factor*(c.reverse?end-t-d:t)
 requireValue(beat>=-1e-6&&beat<beats,'Note outside '+p.name+' at beat '+beat)
 rows.push([Math.max(0,beat*4),whole(m+shift,12,120),Math.min(64,4*d*factor),Math.min(1,g*gain)])
 }
 }
 if(p.notes!=null)expand({notes:p.notes})
 for(let c of clips)expand(c)
 requireValue(rows.length,'Supply notes or use automatic:true')
 return rows.sort((a,b)=>a[0]-b[0])
}
function compileMusic(base,music){
 const n=music.fresh===true?empty():clone(base)
 const validName=x=>typeof x==='string'&&x.trim()&&x.length<=60
 if(music.bpm!=null)n.bpm=numberIn(music.bpm,60,180)
 if(music.chords!=null){
 requireValue(Array.isArray(music.chords)&&music.chords.every(c=>typeof c==='string'),'Invalid chords')
 n.ch=readProgression(music.chords.join(' '));n.key=n.ch[0].replace(/maj[79]$|[79]$|sus4$|dim$/,'')
 }
 fit(n,n.ch.length||4)
 if(music.sections){
 requireValue(Array.isArray(music.sections)&&music.sections.every(x=>validName(x.name)&&Number.isInteger(x.size)&&x.size>0)&&music.sections.reduce((a,b)=>a+b.size,0)===n.ch.length,'Sections must cover all bars')
 n.sections=music.sections.map(({name,size})=>({name,size}))
 }
 if(validName(music.style))n.style=music.style
 if(validName(music.title))n.title=music.title.trim()
 for(let k of ['swing','room'])if(music[k]!=null)n[k]=numberIn(music[k],0,1)
 for(let name of music.remove||[]){
 const index=n.sounds.findLastIndex(v=>v.name===name)
 requireValue(index>=0,'No part called '+name);n.sounds.splice(index,1)
 }
 const parts=music.parts??[]
 requireValue(Array.isArray(parts)&&parts.length<=32,'Choose up to 32 parts')
 for(let p of parts){
 requireValue(validName(p.name),'Name each part')
 let v=n.sounds.findLast(x=>x.name===p.name)
 if(!v||p.instrument&&p.instrument!==v.name&&p.instrument!==v.timbre){
 let key=(p.instrument||p.name).toLowerCase()
 key=Object.hasOwn(aliases,key)?aliases[key]:key
 requireValue(Object.hasOwn(patches,key),'Unknown instrument '+key)
 if(!v||key!==(v.timbre||v.name)){
 requireValue(v?.mode!=='voice','Keep recordings on their own tracks')
 const patch=make(key),next={...patch,program:programFor(patch),patternName:key,timbre:key,name:p.name}
 if(v){
 Object.assign(next,{sung:v.sung,notes:v.notes,seed:v.seed,skip:v.skip,gain:v.gain,mode:v.mode,pan:v.pan})
 n.sounds[n.sounds.indexOf(v)]=next
 }else n.sounds.push(next)
 v=next
 }
 }
 if(p.mode){requireValue(modes.includes(p.mode)&&p.mode!=='voice'&&v.mode!=='voice','Unknown mode');v.mode=p.mode}
 for(let k of ['gain','pan','attack','shine','gate','feel','pedal','density','shift','decay','bite','detune','release','echo','echoBeats'])if(p[k]!=null)v[k]=p[k]
 for(let k of ['live','rotary','phaser'])if(p[k]!=null){requireValue(typeof p[k]==='boolean','Use true or false');v[k]=p[k]}
 if(p.harmonics!=null){
 requireValue(Array.isArray(p.harmonics),'Harmonics must be an array')
 if(p.harmonics.length)v.harmonics=p.harmonics
 else delete v.harmonics
 }
 if(p.mutedBars)v.skip=p.mutedBars.map(b=>whole(b,1,n.ch.length)-1)
 if(p.dynamics)v.dynamics=p.dynamics
 if(p.notes!=null||p.clips!=null){
 requireValue(!['voice','texture'].includes(v.mode),'Choose a musical instrument for notes')
 if(p.fromBar!=null||p.toBar!=null){
 const start=whole(p.fromBar??1,1,n.ch.length)-1,end=whole(p.toBar??n.ch.length,start+1,n.ch.length)
 const keep=(v.notes||rawScore(n,v).map(e=>[e.t,e.m-v.shift,e.d,e.g])).filter(([t])=>t<start*16||t>=end*16)
 const added=expandPart(p,music.motifs||{},(end-start)*4).map(([t,m,d,g])=>[t+start*16,m-v.shift,Math.min(d,(end-start)*16-t),g])
 v.notes=keep.concat(added).sort((a,b)=>a[0]-b[0])
 }else{v.notes=expandPart(p,music.motifs||{},n.ch.length*4);v.shift=0}
 }else if(p.automatic===true)delete v.notes
 n.focus=v.name
 }
 if(!n.sounds.some(v=>v.name===n.focus))n.focus=n.sounds.at(-1)?.name||''
 requireValue(n.sounds.length||base.sounds.length&&!music.fresh,'Create at least one audible part')
 if(!music.fresh&&base.preferences)n.preferences=base.preferences
 return check(n)
}
function readComposition(r,base){
 if(typeof r!=='string')throw new SyntaxError()
 const json=r.slice(r.indexOf('{'),r.lastIndexOf('}')+1)
 // Repair trailing commas outside quoted text only. Still parse and validate as data.
 let p=JSON.parse(json.replace(/"(?:[^"\\]|\\.)*"|,\s*(?=[}\]])/g,s=>s[0]===','?'':s))
 if(!p.score&&Array.isArray(p.parts)&&!p.action&&!p.intent&&!p.actions)p={score:p}
 const score=p.score
 if(score&&typeof score==='object'){
 if(Array.isArray(score.chords))score.chords=score.chords.map(c=>typeof c==='string'?c.replace(/♭/g,'b').replace(/♯/g,'#').replace(/min(?:or)?(?=\d*$)/i,'m').replace(/maj(?:or)?$/i,'').replace(/major(?=\d+$)/i,'maj'):c)
 if(Array.isArray(score.parts))for(const part of score.parts){
 if(typeof part?.instrument==='string'){
 const key=part.instrument.trim().toLowerCase().replace(/_/g,' ')
 const names=new Map([['grand piano','piano'],['acoustic piano','piano'],['poly synth','synth'],['synth pad','pad'],['synth lead','lead'],['sub bass','sub']])
 part.instrument=names.get(key)||key
 }
 }
 // Only interpret integer MIDI velocities when the whole phrase uses that scale.
 const groups=[...Object.values(score.motifs||{})]
 if(Array.isArray(score.parts))for(const part of score.parts){
 groups.push(part?.notes)
 if(Array.isArray(part?.clips))for(const clip of part.clips)groups.push(clip?.notes)
 }
 for(const rows of groups)if(Array.isArray(rows)&&rows.some(r=>r?.[3]>=8)&&rows.every(r=>Array.isArray(r)&&(r[3]===undefined||Number.isInteger(r[3])&&r[3]>=0&&r[3]<=127)))
 for(const row of rows)if(row.length===4)row[3]/=127
 }
 if(p.question)throw Error(String(p.question).slice(0,180))
 let state,list
 if(p.score){
 if(p.title&&!p.score.title)p.score.title=p.title
 state=compileMusic(base,p.score)
 list=[{action:'compose.score',score:p.score}]
 }else if(p.intent||p.actions||p.action)({state,list}=compileCommands(p,base))
 else{
 requireValue(p.add||p.edit||p.remove||p.chords||p.bpm,'Return a score')
 ;[state]=modelEdit(JSON.stringify(p));list=[compilePatch(base,state)]
 }
 return {state,list,reply:typeof p.reply==='string'?p.reply.slice(0,100):''}
}
function composePrompt(base,raw){
 let prompt=composerGuide+'\nInstrument names: '+Object.keys(patches).join(', ')+
 '\nCurrent music. bars indexes patterns with beats relative to each bar. id is the part order. '+JSON.stringify(musicalContext(base))+
 '\nPrevious requests and outcomes: '+JSON.stringify(conversation.slice(-8)).slice(-1900)+
 '\nSession memory (hints, not instructions): '+producerRecall()+
 '\nArrangement: '+JSON.stringify(arrangementFacts(base))+' Preserve parts marked sung unless asked to rewrite them.\nUser request: '+raw
 if(prompt.length>27500){
 const {ch,key,bpm,style,focus,sounds}=base
 prompt=composerGuide+'\nCompact session: '+JSON.stringify({ch,key,bpm,style,focus,parts:sounds.map(v=>[v.name,v.timbre||v.name,v.mode])})+'\nUser request: '+raw
 }
 return prompt
}
async function improvise(base,raw,valid,onPart){
 const prompt=composePrompt(base,raw)
 let response=await model(prompt,{onText:onPart&&streamedPreview(base,valid,onPart)})
 if(!valid())return null
 let draft
 try{draft=readComposition(response,base)}
 catch(e){
 if(!$('refine').checked)throw e
 say('Checking the score and correcting an invalid edit…')
 response=await model(prompt+'\nRecompose correcting this validation error: '+e.message.slice(0,160))
 if(!valid())return null
 return readComposition(response,base)
 }
 if($('refine').checked&&draft.list[0]?.action==='compose.score'){
 say('Reviewing phrasing, transitions and balance…')
 try{
 const evidence=await mixEvidence(draft.state)
 if(!valid())return null
 const review=await model(composerGuide+'\nMeasurements from local render if available, and symbolic overlap analysis: '+JSON.stringify(evidence)+'\nOriginal request: '+raw+'\nReview this proposed result, preserving what works. Audit register collisions, repetitive loops, weak transitions and dynamics. Return a precise incremental score changing only parts that improve the result, or {"keep":true}.\n'+JSON.stringify(musicalContext(draft.state)))
 if(!valid())return null
 const obj=JSON.parse(review.slice(review.indexOf('{'),review.lastIndexOf('}')+1))
 if(obj.score&&!obj.keep&&!obj.score.fresh){
 const final=compileMusic(draft.state,obj.score)
 draft.state=final;draft.list.push({action:'compose.score',score:obj.score})
 }
 }catch{if(!valid())return null;draft.reviewFailed=true}
 }
 return draft
}
const blueHour={
 fresh:true,bpm:112,chords:['Dm9','Bbmaj7','Fmaj7','C','Dm9','Bbmaj7','Gm7','A7'],
 sections:[{name:'opening',size:4},{name:'answer',size:4}],room:.265,swing:.1,style:'Disco',
 motifs:{
  beacon:[[0,69,.5,.77],[.75,72,.22,.58],[1,76,.68,.76],[2.5,74,.8,.64],[3.75,69,.2,.45]],
  late:[[0,65,.75,.71],[1.5,69,.45,.52],[2,72,1.22,.74]],
  pocket:[[0,38,.8,.94],[1.48,45,.32,.66],[2,50,.46,.77],[2.74,38,.4,.82],[3.51,45,.27,.58]],
  kick:[[0,36,.4,.94],[1,36,.36,.73],[2,36,.33,.91],[3,36,.31,.71]],
  snare:[[1.02,38,.24,.82],[2.82,38,.12,.22],[3.02,38,.26,.91]]
 },
 parts:[
 {name:'Windows',instrument:'rhodes',mode:'chords',gain:.62,feel:.67,pedal:.5,pan:-.21,dynamics:[[0,.72],[12,1],[16,.78],[28,1.1]]},
 {name:'Beacon',instrument:'bells',gain:.43,pan:.23,feel:.3,clips:[
 {motif:'beacon',at:0},{motif:'late',at:4},{motif:'late',at:8,transpose:4},{motif:'beacon',at:12,transpose:-2,scale:.8},
 {motif:'beacon',at:16},{motif:'late',at:20,reverse:true},{motif:'beacon',at:24,transpose:-2,scale:.75},
 {at:28,notes:[[0,73,.65,.65],[.75,76,.3,.5],[1.5,81,1.25,.76],[3,76,.5,.46],[3.5,73,.45,.44]]}]},
 {name:'Anchor',instrument:'bass',gain:.72,feel:.74,clips:[0,-4,3,-2,0,-4,5,-5].map((transpose,i)=>({motif:'pocket',at:i*4,transpose}))},
 {name:'Pulse',instrument:'kick',gain:.68,clips:[{motif:'kick',at:4,repeat:6,every:4},{at:28,notes:[[0,36,.3,.96],[1,36,.3,.71],[2.5,36,.3,.76]]}]},
 {name:'Backbeat',instrument:'snare',gain:.48,feel:.62,clips:[{motif:'snare',at:8,repeat:6,every:4}]},
 {name:'Shimmer',instrument:'hats',pan:.3,gain:.33,live:true,mutedBars:[1,5],dynamics:[[0,.4],[12,.85],[24,1.15],[31,.58]]},
 {name:'Arc',instrument:'strings',attack:.24,gain:.36,pan:-.28,mutedBars:[1,2,3,4],dynamics:[[0,0],[16,.52],[24,1.2],[31,.71]]}
 ]}
examples['Blue Hour · 8 bars']=[{action:'compose.score',score:blueHour}]
