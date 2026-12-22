// A score is data, never executable model output. Public time units are quarter notes.
const composerGuide=`You are a musician adding to a song that is built one instrument at a time by conversation. Respond with one JSON object. Coherence comes first: every part must sound as if the same band played it, in the same key, on the same pulse, leaving room for the others. Interpret moods and images through register, rhythm, space, dynamics and tone colour, not through complexity.
Output is {"reply":"short summary of what you played and why it fits","score":{"parts":[{"name":"Beacon","instrument":"rhodes","gain":0.55,"clips":[{"motif":"call","at":0,"repeat":2,"every":8}]}],"motifs":{"call":[[0,67,0.5,0.8],[1,71,0.5,0.55],[2,74,1.5,0.7]]}}}. This illustrates syntax only.
How to write a part that fits:
1. Harmony. Follow the chord of each bar. Put chord tones on beats 1 and 3 and on every note of a beat or longer. Use other scale notes only as short passing or neighbour notes between chord tones. When the chord changes, move the line to the new chord by the smallest step.
2. Motif. Write one memorable idea of 1 or 2 bars, 3 to 7 notes. Repeat it, adapting pitches to each chord. Use the form A A' A B over four bars, where B answers and lands on a chord tone. Do not write new unrelated material in every bar.
3. Rhythm. Work on the sixteenth grid. Lock with the existing kick and bass. Leave rests, and place activity where the other parts are quiet. A lead rests at least a quarter of the time.
4. Register. Bass 28 to 50. Chords 48 to 77, three or four notes in close voicing, with common tones held between chords. Leads 60 to 84, above the chords. Stay out of a register another part already fills.
5. Role. Harmony sustains or pulses. Bass plays the root on beat 1. Drums keep a steady pattern with small variation in bar 4 or 8. Patterns are quiet. Only one part leads at a time.
6. Level. Lead 0.6, bass 0.7, kick 0.66, snare 0.46, chords 0.5, pads and patterns 0.36, hats 0.3.
New songs: bpm and 4 or 8 chords, one key, at most one borrowed chord, ending on a chord that leads back to the first. Longer forms only when requested.
Fields. All optional; omit unchanged material. score.fresh true only when a new song is requested. title: two to four evocative words, for a new song. bpm 60..180. chords one symbol per 4/4 bar, 1..32 bars, root plus optional suffix m,m7,maj7,maj9,m9,7,9,sus4,dim. sections:[{"name":"verse","size":4}] must cover the song. room and swing 0..1. score.remove is a list of existing part names. Use exact existing names to update, a new descriptive name to add. "instrument" names a sound; keep part name stable on replacement. "mode" without notes generates a safe pattern from the chords: chords,pluck,melody,arp,bass,kick,snare,hat,texture. Prefer it for sustained chords and plain drums. Notes or clips replace that part's performance; omit both to preserve. To rewrite only a passage, include fromBar and toBar (1-based, inclusive) in a part with clips or notes; beat zero then means the start of that passage. Use automatic:true to restore generated notes.
Notes are [beat starting at 0,MIDI pitch 12..120,duration in beats up to 16,velocity 0..1]. Simultaneous notes form chords. 4 beats per bar. Drum parts each use their own instrument: kick 36, snare 38, hats 42. Each clip uses motif (a named note array in this response) or notes, and at in beats. Optional transpose in semitones, velocity multiplier, scale for time, repeat count with every in beats, reverse boolean. A transposed clip must still fit the chord beneath it; write the notes out when it would not. Max 512 notes per part. Cover the whole song. Optional per-part gain 0..1, pan -1..1, attack 0..1 seconds, shine 0..1, gate 0.1..2, feel 0..1, pedal 0..1, live boolean, rotary/phaser boolean, mutedBars array of 1-based bars, dynamics array of [beat,amplitude 0..1.5] points. For acoustic brass use trumpet, muted trumpet, trombone, tuba, french horn or brass section, with bite 0..1 for attack and brightness. Preserve the written performance when asked for a change in tone. For an invented synth tone use instrument synth and harmonics:[1,0.35,0.07,0.18] (1..24 amplitudes 0..1; [] resets), optional detune 0..30 cents, decay 0..20 per second, release .02..2 seconds. Echo with echo 0..0.6 and echoBeats .125..2.
Write score keys in this order: title, fresh, bpm, chords, sections, swing, room, motifs, parts. Define motifs before parts. Parts marked muted are silenced by the listener; leave them alone unless asked. Before answering, check each strong beat against that bar's chord. Never include code, markdown or audio.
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
// Models describe sounds in their own words. Resolve what is clear, and let the caller ask again about the rest.
const NEARBY={'bass drum':'kick','kick drum 808':'kick','open hat':'hats','closed hat':'hats','hat':'hats',cymbal:'hats',cymbals:'hats',ride:'hats',crash:'hats',rim:'snare',rimshot:'snare',snap:'clap',snaps:'clap',claps:'clap',wurlitzer:'rhodes',wurli:'rhodes',ep:'rhodes',moog:'synth',juno:'synth',celeste:'celesta',mallets:'marimba',mallet:'marimba',drone:'pad',strings:'strings',woodwind:'flute',choral:'choir',voices:'choir',vocal:'choir',vocals:'choir',voice:'choir','music box':'music box',handpan:'steel drums',crackle:'vinyl'}
const tidy=x=>String(x).toLowerCase().replace(/[_-]+/g,' ').replace(/[^a-z0-9 ]/g,'').replace(/ +/g,' ').trim()
function closeInstrument(name){
 const key=tidy(name),known=k=>Object.hasOwn(patches,k)&&k!=='voice'?k:Object.hasOwn(NEARBY,k)?NEARBY[k]:Object.hasOwn(aliases,k)&&Object.hasOwn(patches,aliases[k])?aliases[k]:''
 const words=key.split(' ')
 // "warm analog pad" is a pad, "felt piano" a piano: the noun comes last.
 for(let size=words.length;size;size--)for(let end=words.length;end>=size;end--){
 const part=words.slice(end-size,end).join(' '),hit=known(part)||known(part.replace(/s$/,''))
 if(hit)return hit
 }
 return ''
}
// The last resort keeps the part and gives it a sound that suits what it plays.
function standIn(p){
 const rows=[...(Array.isArray(p.notes)?p.notes:[]),...(Array.isArray(p.clips)?p.clips.flatMap(c=>Array.isArray(c?.notes)?c.notes:[]):[])].filter(Array.isArray)
 const byMode={bass:'bass',kick:'kick',snare:'snare',hat:'hats',chords:'rhodes',arp:'bells',pluck:'guitar',texture:'pad'}[p.mode]
 if(byMode)return byMode
 const pitches=rows.map(r=>r[1]).sort((a,b)=>a-b),mid=pitches[pitches.length>>1]??64
 return mid<50?'bass':new Set(rows.map(r=>r[0])).size<rows.length*.6?'rhodes':'lead'
}
function compileMusic(base,music,swaps=null){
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
 if(!Object.hasOwn(patches,key)){
 const near=closeInstrument(key)||(!p.instrument&&closeInstrument(p.name))
 if(near)key=near
 else if(swaps){const sound=standIn(p);swaps.push([key,sound]);key=sound}
 else throw Object.assign(Error('Unknown instrument '+key),{instrument:key})
 }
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
function readComposition(r,base,swaps=null){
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
 if(p.question)throw Object.assign(Error(String(p.question).slice(0,180)),{question:true})
 let state,list
 if(p.score){
 if(p.title&&!p.score.title)p.score.title=p.title
 state=compileMusic(base,p.score,swaps)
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
 '\nArrangement: '+JSON.stringify(arrangementFacts(base))+' Preserve parts marked sung unless asked to rewrite them.\nThis turn: '+turnBrief(base,raw)+'\nUser request: '+raw
 if(prompt.length>27500){
 const {ch,key,bpm,style,focus,sounds}=base
 prompt=composerGuide+'\nCompact session: '+JSON.stringify({ch,key,bpm,style,focus,parts:sounds.map(v=>[v.name,v.timbre||v.name,v.mode])})+'\nInstrument names: '+Object.keys(patches).join(', ')+'\nThis turn: '+turnBrief(base,raw)+'\nUser request: '+raw
 }
 return prompt
}
function propose(text,base,raw,swaps=null){
 const draft=readComposition(text,base,swaps)
 draft.state=settle(base,draft.state,raw);return draft
}
// What went wrong, in words the model can act on.
function correction(e){
 if(e.instrument)return 'Orbit has no instrument called "'+e.instrument+'". Choose a different one from Instrument names that suits the request.'
 if(e.question)return 'Do not ask questions. Make a musical choice yourself.'
 if(e instanceof SyntaxError)return 'It was not one complete JSON object. Return valid JSON only, and write a shorter part if needed.'
 return 'Validation error: '+String(e.message).slice(0,160)+'.'
}
const ATTEMPTS=3
async function improvise(base,raw,valid,onPart){
 const prompt=composePrompt(base,raw)
 let draft,response='',problem=null
 for(let attempt=1;attempt<=ATTEMPTS&&!draft;attempt++){
 let ask=prompt
 if(problem){
 ask+='\nYour previous answer could not be used. '+correction(problem)+' Keep the musical idea and return the complete corrected answer.'
 const room=27000-ask.length
 if(room>400&&response)ask+='\nPrevious answer: '+response.slice(0,Math.min(room,8000))
 }
 let answer
 try{answer=await model(ask,{onText:onPart&&streamedPreview(base,valid,onPart,raw)})}
 catch(e){
 if(!valid())return null
 // The service failed, not the music. Use what we already have if we can.
 e.provider=true
 if(!problem)throw e
 problem=Object.assign(problem,{service:e});break
 }
 if(!valid())return null
 response=answer
 try{draft=propose(response,base,raw)}
 catch(e){
 problem=e
 if(attempt<ATTEMPTS)say(e.instrument?'No “'+e.instrument.slice(0,40)+'” here · trying another instrument…':'That take didn’t fit · trying again…')
 }
 }
 if(!draft){
 // Still stuck on a sound: keep the part and play it on the closest thing we have.
 const swaps=[]
 try{
 draft=propose(response,base,raw,swaps)
 if(swaps.length)draft.reply='Played on '+swaps.map(([from,to])=>to+' instead of '+from).join(', ').slice(0,90)
 }catch{throw problem.service||problem}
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
 let final=compileMusic(draft.state,obj.score)
 // A review may polish the draft, never grow it.
 final.sounds=final.sounds.filter(v=>draft.state.sounds.some(x=>x.name===v.name));final=settle(draft.state,final,'change '+raw)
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
