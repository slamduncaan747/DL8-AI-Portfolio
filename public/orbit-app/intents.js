// Session events are plain data. Audio stays attached to local score objects.
const stream=[],epoch=Date.now()
const elapsed=()=>+((Date.now()-epoch)/1000).toFixed(3)
const cleanJSON=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='audio'||k==='bank'||ArrayBuffer.isView(v)?undefined:v))
function emitEvent(data){
 stream.push(cleanJSON({t:elapsed(),revision,...data}))
 if(stream.length>200)stream.shift()
 drawStream()
}
function sessionJSON(){return {session:s.key,bpm:s.bpm,window:[stream[0]?.t??0,stream.at(-1)?.t??0],stream}}
function drawStream(){
 if($('trace').hidden)return
 const box=$('events')
 $('traceHead').textContent='JSON_STREAM  /  '+s.key+' · '+s.bpm+' BPM'
 const code=stream.slice(-30).map(({t,event,transcript,intent,...rest})=>
  '{"t": '+t+', "event": '+JSON.stringify(event)+',\n '+(transcript?' "transcript": '+JSON.stringify(transcript)+',\n ':'')+(intent?' "intent": '+JSON.stringify(intent)+',\n ':'')+' '+JSON.stringify(rest).slice(1)).join('\n\n')
 box.innerHTML=code.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"(?:[^"\\]|\\.)*"|\b\d+(?:\.\d+)?\b/g,(m,i,str)=>{
 let color=str[i+m.length]===':'?'#f5ecff':m[0]!=='"'?'#61d9ff':/^"(voice|text|demo|transcribe_notes)/.test(m)?'#ff9766':m.includes('.')?'#ccaaff':'#ffdc91'
 return '<span style="color:'+color+'">'+m+'</span>'
 })||'Speak or type an edit to see how Orbit interprets it.'
 box.scrollTop=box.scrollHeight
}
function toggleTrace(open){
 $('trace').hidden=!open;$('jsonToggle').setAttribute?.('aria-expanded',String(open));drawStream()
}
function initTrace(){
 $('editCode').onclick=jsonStudio
 $('jsonToggle').onclick=()=>toggleTrace($('trace').hidden)
 $('hideTrace').onclick=()=>toggleTrace(false)
 $('saveTrace').onclick=()=>save('Orbit-events.json',JSON.stringify(sessionJSON(),null,2),'application/json')
 $('clearTrace').onclick=()=>{stream.length=0;drawStream()}
}
const instId=name=>name==='synth'?'poly_synth':name
// Explicit tone instructions are deterministic even when an AI composer is selected.
// Keep this grammar narrow so a broader composition request still reaches the model.
function toneIntent(state,phrase){
 const phraseBody=phrase.toLowerCase().replace(/[,.!?]+$/,'').replace(/^(?:please |can you |could you |just |and |make |give |let's |the |that |my )+/,'')
 const quality=phraseBody.match(/\b(more brassy|brassier|brassy|more brass|less brassy|less robotic|more human|more natural|more realistic|realistic|natural|punchier|more punch|more bite|more mellow|mellower|less harsh|more expressive|less synthetic)\b/)
 if(!quality||/\b(?:don't|not|never|add|remove|without|write|compose|change to)\b/.test(phraseBody))return
 const scope=phraseBody.replace(quality[0],' ').replace(/\b(?:make|all|of|a|little|bit|lot|much|even|way|slightly|really|very|the|that|this|sound|feel|it|them|its|part|parts|please|my|those|these|some|to|be|more)\b/g,' ').replace(/\s+/g,' ').trim()
 const tone=/less brassy|mellow|less harsh/.test(quality[0])?'warm':/brass|punch|bite/.test(quality[0])?'brassy':'natural'
 const group=/^(?:horns?|brass|brass section|horn section)$/.test(scope)
 const key=Object.hasOwn(aliases,scope)?aliases[scope]:scope
 const program=Object.hasOwn(patches,key)?programFor({name:key}):-1
 let ids=state.sounds.flatMap((v,i)=>{
 if(v.mode==='voice')return []
 const named=v.name.toLowerCase()===key||v.timbre===key||program>=0&&programFor(v)===program
 return (group?isBrass(v):scope&&scope!=='everything'&&scope!=='mix'?named:true)?[i]:[]
 })
 if(!scope&&!/\b(?:all|them)\b/.test(phraseBody)){
 if(tone==='brassy')ids=ids.filter(i=>isBrass(state.sounds[i]))
 if(/^(?:more brass|brassier|more brassy|brassy)$/.test(quality[0])&&!ids.length)return
 const focus=ids.findLast(i=>state.sounds[i].name===state.focus)??ids.at(-1)
 ids=focus==null?[]:[focus]
 }
 if(!ids.length)return
 return {action:'track.expression',targets:ids,tone}
}
function expressTracks(n,i){
 requireValue(['brassy','natural','warm'].includes(i.tone)&&Array.isArray(i.targets)&&i.targets.length>0&&i.targets.length<=32,'Choose a tone and one or more parts.')
 for(const index of new Set(i.targets)){
 const v=n.sounds[whole(index,0,n.sounds.length-1)]
 requireValue(v&&v.mode!=='voice','Choose an instrument.')
 if(i.tone==='natural'){
 v.feel=Math.min(1,Math.max(.86,(v.feel??0)+.14))
 if(!v.bite)v.shine=Math.min(v.shine,.73)
 if(isBrass(v)){v.bite??=.48;delete v.harmonics}
 }else if(i.tone==='brassy'){
 v.shine=Math.min(1,Math.max(.91,v.shine+.18))
 v.bite=Math.min(1,Math.max(.92,(v.bite??.54)+.23))
 v.feel=Math.max(.6,v.feel??0)
 if(isBrass(v)){delete v.harmonics;v.attack=.008}
 }else{
 v.shine=Math.max(.18,v.shine*.68)
 if(isBrass(v))v.bite=Math.max(.06,(v.bite??.54)-.34)
 }
 n.focus=v.name
 }
}
function parseScene(state,phrase,previous){
 const keyboard=keyboardPhrase(state,phrase.toLowerCase().replace(/[,!?.]/g," ").replace(/ +/g," ").trim())
 if(keyboard)return keyboard
 const expression=toneIntent(state,phrase)
 if(expression)return expression
 let a=normalize(phrase).replace(/[.!?]+$/,'').replace(/^(?:and |then |please )+/,'')
 if(/^(?:(?:we|i) (?:want|need) |(?:give me|generate|add|play) )?(?:some )?(?:synth )?chords$/.test(a))
 return {action:'compose.generate_harmony',inst:'poly_synth'}
 let style=a.match(/^(?:(?:we want them to be |make (?:it|them) |set (?:the )?style to )?(?:kind of |more )?)(disco|house|jazz|techno|rock|ambient|trap|soul|pop|lo-fi)(?:-?y)?$/)
 if(style&&state.sounds.length)return {action:'compose.set_style',style:style[1]}
 let line=a.replace(/^(?:set (?:the )?progression to |(?:the )?chords (?:are |go )?)/,'')
 if(/^[a-g][#b]?(?:maj[79]|m[79]?|7|9|sus4|dim)?\b/.test(line)&&/(?:\binto\b|\bbars?\b|[, ]+[a-g][#b]?(?:maj[79]|m[79]?|7|9|sus4|dim)?\b)/.test(line)){
 try{return {action:'compose.set_progression',chords:readProgression(line)}}catch{}
 }
 const target=w=>state.sounds.findLast(v=>v.name.toLowerCase()===w||v.timbre===(aliases[w]||w))?.name||aliases[w]||w||state.focus
 let m=a.match(/^(?:set (?:the )?tempo (?:to )?)?(\d{2,3})(?: bpm| beats per minute)?$/)
 if(m)return {action:'compose.set_tempo',bpm:+m[1]}
 m=a.match(/^pan (?:the )?([\w -]+?) (?:to (?:the )?)?(left|right|center)(?: (\d+)(?:%| percent)?)?$/)
 if(m)return {action:'track.pan',track:m[1]==='it'?state.focus:target(m[1]),pan:m[2]==='center'?0:(m[2]==='left'?-1:1)*Number(m[3]??50)/100}
 m=a.match(/^(mute|unmute) (?:the )?([\w -]+?)(?: (?:from |in )?bars? (\d+)(?: (?:to |through )?(\d+))?)?$/)
 if(m&&state.sounds.some(v=>v.name===target(m[2])))return {action:'track.'+m[1],track:target(m[2]),...(m[3]?{from:+m[3],to:+(m[4]||m[3])}:{})}
 m=a.match(/^(reverse|quantize|transpose) (?:the )?([\w -]+?)(?: (up|down) (\d+)(?: semitones?)?)?$/)
 if(m){
 const track=/^(it|that)$/.test(m[2])?state.focus:target(m[2])
 if(state.sounds.some(v=>v.name===track)&&(m[1]!=='transpose'||m[4]))return {action:'notes.'+m[1],track,...(m[1]==='quantize'?{grid:.25}:m[4]?{semitones:+m[4]*(m[3]==='down'?-1:1)}:{})}
 }
 m=a.match(/^(?:set |make )?(?:the )?(swing|room)(?: to)? (\d+)(?:%| percent)$/)
 if(m)return {action:'mix.set',[m[1]]:+m[2]/100}
 m=a.match(/^(?:add|bring in|remove|delete) (?:a |an |the )?([\w -]+)$/)
 if(m&&state.ch.length&&Object.hasOwn(patches,target(m[1]))){
 let inst=target(m[1]),present=state.sounds.some(v=>v.name===inst)
 if(/^(remove|delete)/.test(a)&&present)return {action:'track.remove',track:inst}
 if(!present&&/^(add|bring)/.test(a))return {action:'track.add',inst}
 }
 if(state.sounds.length&&/^(synth|synthesizer|organ|piano|rhodes)$/.test(a)&&state.sounds.some(v=>v.name===state.focus&&v.mode!=='voice')){
 const inst=instId(aliases[a]||a)
 return {action:previous?.inst===inst&&/\.(set|confirm)_instrument$/.test(previous.action)&&instId(state.focus)===inst?'compose.confirm_instrument':'compose.set_instrument',inst,track:state.focus}
 }
 if(/^(?:make (?:it|the bassline|the bass) |)(?:more )?live$/.test(a)&&state.sounds.length)
 return {action:'track.humanize',track:a.includes('bass')?'bass':state.focus}
}
function applyIntent(state,i){
 const n=clone(state),name=i.inst==='poly_synth'?'synth':i.inst
 if(i.action==="compose.score")return compileMusic(state,i.score)
 switch(i.action){
 case 'compose.generate_harmony':
 if(!Object.hasOwn(patches,name))throw Error('Unknown harmony instrument.')
 if(!n.ch.length){if(!n.sounds.length&&n.bpm===108&&!n.style){n.key='Dm';n.bpm=122}fit(n,4)}
 if(!n.sounds.some(v=>v.mode==='chords'))n.sounds.push(make(name,{mode:'chords'}))
 n.focus=n.sounds.findLast(v=>v.mode==='chords').name;break
 case 'compose.set_style':{
 let p=palettes.find(p=>p[0].toLowerCase()===i.style)
 if(!p)throw Error('Unknown style.')
 n.style=p[0];break}
 case 'compose.set_progression':
 if(!Array.isArray(i.chords)||!i.chords.length||i.chords.length>32)throw Error('Choose 1–32 bars.')
 n.ch=i.chords.slice();n.ch.forEach(chord);n.key=n.ch[0].replace(/maj[79]$|[79]$|sus4$|dim$/,'');fit(n,n.ch.length)
 if(!n.sounds.some(v=>v.mode==='chords')){n.sounds.push(make('synth'));n.focus='synth'}
 break
 case 'compose.confirm_instrument':
 case 'compose.set_instrument':{
 const at=n.sounds.findLastIndex(v=>v.name===(i.track||n.focus))
 if(at<0||n.sounds[at].mode==='voice'||!Object.hasOwn(patches,name))throw Error('Choose an existing instrument.')
 if(n.sounds[at].name!==name){
 if(i.action==='compose.confirm_instrument')throw Error('Instrument mismatch.')
 swapSound(n,at,make(name))
 }
 let v=n.sounds[at]
 for(let k of ['phaser','rotary','library'])if(i[k]!=null)v[k]=i[k]
 n.focus=v.name;break}
 case 'track.expression':expressTracks(n,i);break
 case 'track.humanize':{
 let v=n.sounds.findLast(v=>v.name===i.track)
 if(!v)throw Error('Add that part first.')
 v.live=true;break}
 case 'vocal.set_tone':{
 let v=n.sounds.findLast(v=>v.mode==='voice')
 if(!v)throw Error('Record a vocal first, then ask for an airy vocal.')
 v.air=i.air;v.double=false;v.formant=0;break}
 case 'score.patch':
 // Only compiled locally. Track references preserve any microphone buffers.
 Object.assign(n,i.set)
 if(i.tracks)n.sounds=i.tracks.map(({ref,part})=>part||state.sounds[ref])
 break
 default:extendedIntent(n,i)
 }
 return n.ch.length||n.sounds.length?check(n):n
}
function compilePatch(state,next){
 const set={},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 for(let k of ['ch','key','bpm','swing','room','style','sections','focus'])if(!eq(state[k],next[k]))set[k]=next[k]
 let tracks=next.sounds.map(part=>{
 let ref=state.sounds.findIndex(v=>v.audio===part.audio&&eq(cleanJSON(v),cleanJSON(part)))
 return ref<0?{part}:{ref}
 })
 if(tracks.length===state.sounds.length&&tracks.every((v,j)=>v.ref===j))tracks=undefined
 return {action:'score.patch',set,tracks}
}
function localIntent(state,raw,previous){
 const scene=parseScene(state,raw,previous)
 if(scene)return scene
 const swap=spokenSwap(state,raw)
 if(swap){
 let at=swap.sounds.findLastIndex(v=>v.name===swap.focus),{name,rotary,phaser,library}=swap.sounds[at]
 if(state.sounds[at].name!==name)return {action:'compose.set_instrument',inst:instId(name),track:state.sounds[at].name,rotary,phaser,library}
 }
 return compilePatch(state,swap||plan(state,raw))
}
function runPhrase(state,raw,source,previous){
 const events=[]
 for(let transcript of raw.split(/(?:\s+(?=we want them to be|[a-g] minor (?:seven|7)[, ]+ *(?:two|2) bars)|[.!?]\s+|\s+(?:and )?then\s+(?=add |make |change |bring |remove |set ))/i).filter(Boolean)){
 let intent=localIntent(state,transcript,previous)
 state=applyIntent(state,intent)
 events.push({event:source+'.prompt',transcript,intent});previous=intent
 }
 return {state,events}
}

// Public command protocol. No file, microphone, transport or network permissions.
const fields={
 'compose.score':'score',
 'compose.generate_harmony':'inst','compose.set_style':'style','compose.set_progression':'chords',
 'compose.set_instrument':'track inst rotary phaser library','compose.confirm_instrument':'track inst',
 'compose.set_tempo':'bpm','compose.set_bar':'bar chord','arrange.resize':'bars','arrange.append':'name bars',
 'mix.set':'room swing','track.pan':'track pan','track.add':'inst name mode seed','track.remove':'track','track.humanize':'track',
 'track.expression':'targets tone','track.set':'track gain shift attack decay density shine live rotary phaser bite feel gate release',
 'track.mute':'track from to','track.unmute':'track from to','track.duplicate':'track name',
 'notes.set':'track notes','notes.insert':'track notes','notes.clear':'track','notes.reverse':'track',
 'notes.quantize':'track grid','notes.transpose':'track semitones','vocal.set_tone':'air'
}
function requireValue(ok,reason){if(!ok)throw Error(reason)}
function numberIn(x,min,max){requireValue(Number.isFinite(x)&&x>=min&&x<=max,'Expected a number from '+min+' to '+max);return x}
function whole(x,min,max){requireValue(Number.isInteger(x),'Expected a whole number');return numberIn(x,min,max)}
function validateFields(i){
 requireValue(i&&typeof i.action==='string'&&Object.hasOwn(fields,i.action),'Unknown musical action')
 const keys=fields[i.action].split(' ')
 for(let [k,x] of Object.entries(i)){
 if(k==='action')continue
 requireValue(keys.includes(k),'Unexpected field '+k)
 if(['rotary','phaser','live','air'].includes(k))requireValue(typeof x==='boolean','Expected true or false')
 else if(['name','track','inst','style','chord','mode','library','tone'].includes(k))requireValue(typeof x==='string'&&x.trim()&&x.length<=60,'Invalid '+k)
 else if(!['notes','chords','score','targets'].includes(k))requireValue(Number.isFinite(x),'Invalid '+k)
 }
 if(i.library)requireValue(Object.hasOwn(libraries,i.library),'Unknown library')
 if(i.chords)requireValue(Array.isArray(i.chords)&&i.chords.every(x=>typeof x==='string'),'Invalid chord list')
 if(i.action==='vocal.set_tone')requireValue('air' in i,'Include air')
}
function extendedIntent(n,i){
 const label=()=>{requireValue(i.name&&!n.sounds.some(x=>x.name===i.name),'Choose a unique name');return i.name}
 if(i.action==='compose.set_tempo'){n.bpm=numberIn(i.bpm,60,180);return n}
 if(i.action==='compose.set_bar'){chord(i.chord);n.ch[whole(i.bar,1,n.ch.length)-1]=i.chord;return n}
 if(i.action==='arrange.resize'){fit(n,whole(i.bars,1,32));return n}
 if(i.action==='arrange.append'){
 requireValue(i.name&&!n.sections.some(x=>x.name===i.name),'Choose a unique section name')
 const size=whole(i.bars,1,32-n.ch.length)
 n.sections.push({name:i.name,size});fit(n,n.ch.length+size);return n
 }
 if(i.action==='mix.set'){
 requireValue('room' in i||'swing' in i,'Include room or swing')
 for(let k of ['room','swing'])if(k in i)n[k]=numberIn(i[k],0,1)
 return n
 }
 if(i.action==='track.add'){
 const inst=i.inst==='poly_synth'?'synth':i.inst
 requireValue(Object.hasOwn(patches,inst),'Choose an instrument in Sounds')
 if(!n.ch.length)fit(n,4)
 let v=make(inst)
 if(i.name&&i.name!==inst){v.program=programFor(v);v.patternName=inst;v.name=label()}
 if(i.mode){requireValue(modes.includes(i.mode)&&i.mode!=='voice','Unsupported mode');v.mode=i.mode}
 if(i.seed!=null)v.seed=whole(i.seed,0,99999)
 n.sounds.push(v);n.focus=v.name;return n
 }
 const index=n.sounds.findLastIndex(v=>v.name===(i.track||n.focus)),v=n.sounds[index]
 requireValue(v,'Choose an existing track')
 n.focus=v.name
 switch(i.action){
 case 'track.pan':v.pan=numberIn(i.pan,-1,1);break
 case 'track.remove':n.sounds.splice(index,1);n.focus=n.sounds.at(-1)?.name||'';break
 case 'track.duplicate':n.focus=label();n.sounds.push({...v,name:n.focus,patternName:v.patternName||v.name,program:programFor(v)});break
 case 'track.set':{
 let {action,track,...params}=i
 requireValue(Object.keys(params).length,'Include a track setting')
 Object.assign(v,params);break}
 case 'track.mute':case 'track.unmute':{
 let start=whole(i.from??1,1,n.ch.length),end=whole(i.to??n.ch.length,start,n.ch.length)
 let skip=new Set(v.skip)
 for(let b=start-1;b<end;b++)i.action==='track.mute'?skip.add(b):skip.delete(b)
 v.skip=[...skip];break}
 default:{
 requireValue(!['voice','texture'].includes(v.mode),'Choose a pitched or percussion track')
 let notes=v.notes?.map(x=>x.slice())||score(n,v).map(({t,m,d,g})=>[t,m-v.shift,d,Math.min(1,g)])
 if(i.action==='notes.clear'){delete v.notes;break}
 if(i.action==='notes.set'||i.action==='notes.insert'){
 requireValue(Array.isArray(i.notes)&&i.notes.length<=512,'Supply up to 512 notes')
 let seq=i.notes.map(row=>{
 requireValue(Array.isArray(row)&&[3,4].includes(row.length),'Use [beat, MIDI, beats, velocity]')
 let [beat,midi,length,gain=1]=row
 return [numberIn(beat,0,span(n)/4-.001)*4,whole(midi,12,120),numberIn(length,.01,16)*4,numberIn(gain,0,1)]
 })
 notes=i.action==='notes.set'?seq:notes.concat(seq)
 }else if(i.action==='notes.reverse')notes.forEach(x=>x[0]=Math.max(0,span(n)-x[0]-x[2]))
 else if(i.action==='notes.quantize'){let grid=numberIn(i.grid,.0625,4)*4;notes.forEach(x=>x[0]=Math.min(span(n)-1,Math.round(x[0]/grid)*grid))}
 else if(i.action==='notes.transpose'){let d=whole(i.semitones,-36,36);notes.forEach(x=>x[1]+=d)}
 else throw Error('Unsupported edit')
 v.notes=notes.sort((a,b)=>a[0]-b[0])
 }}
 return n
}
function compileCommands(input,state){
 const list=Array.isArray(input)?input:input.actions??[input.intent??(input.score&&!input.action?{action:'compose.score',score:input.score}:input)]
 requireValue(Array.isArray(list)&&list.length>=1&&list.length<=96,'Provide 1–96 actions')
 if(input.version!=null)requireValue(input.version===1,'Unsupported version')
 let n=state
 for(let [j,i] of list.entries()){
 try{validateFields(i);n=applyIntent(n,i)}
 catch(e){throw Error('Action '+(j+1)+' · '+e.message)}
 }
 requireValue(n.ch.length||!n.sounds.length,'Add a progression first')
 return {state:n,list}
}
const examples={
 'Midnight pulse':[
 {action:'compose.set_tempo',bpm:116},{action:'compose.set_progression',chords:['Am7','Fmaj7','C','G']},
 {action:'compose.set_style',style:'house'},{action:'compose.set_instrument',track:'synth',inst:'rhodes'},
 {action:'track.add',inst:'bass'},{action:'track.humanize',track:'bass'},{action:'track.add',inst:'kick'},
 {action:'track.add',inst:'bells'},{action:'notes.set',track:'bells',notes:[[0,76,.5,.65],[1.5,79,.5,.45],[3,81,1,.8],[6,79,1,.7],[8,76,1,.6],[11,72,1,.5],[14,71,1.5,.7]]},
 {action:'mix.set',room:.32,swing:.14}],
 'Echo duet':[{action:'track.add',inst:'piano',name:'Theme'},{action:'notes.set',track:'Theme',notes:[[0,60,1],[1.25,63,.75],[2,67,2],[4,70,2],[6,67,1.5]]},{action:'track.duplicate',track:'Theme',name:'Answer'},{action:'notes.reverse',track:'Answer'},{action:'notes.transpose',track:'Answer',semitones:12},{action:'track.set',track:'Answer',gain:.38}],
 'Drum break':[{action:'arrange.resize',bars:8},{action:'track.add',inst:'kick'},{action:'track.add',inst:'snare'},{action:'track.add',inst:'hats'},{action:'track.mute',track:'kick',from:5,to:6},{action:'track.mute',track:'snare',from:5,to:5},{action:'mix.set',swing:.26}]
}
function jsonStudio(){
 show('JSON studio','<div class="codeTools"><p>Run edits on the current song. Undo reverses the whole batch.</p><div><select id="recipe" aria-label="Example commands"></select><button id="openCode">Open JSON</button><input type=file hidden id="codeFile" accept=".json"></div><textarea id="code" spellcheck=false aria-label="JSON actions"></textarea><output id="report" role=status></output><div><button id="validate">Validate</button><button id="runCode">Run edits</button><button id="saveCode">Save commands</button></div><details><summary>Action reference</summary><p>Track names target the last match. Bars start at 1. Notes use [start beat from 0, MIDI pitch, length in beats, velocity 0–1]. Grid uses beats. Clear notes to restore the automatic pattern. Use room and swing from 0 to 1. Pan ranges from −1 (left) to 1 (right).</p><pre id="schema"></pre></details></div>')
 const box=$('code'),menu=$('recipe'),report=$('report')
 $('schema').textContent=Object.entries(fields).map(([k,v])=>k+'  '+v).join('\n')
 const options={...examples}
 const edits=stream.filter(e=>e.intent&&Object.hasOwn(fields,e.intent.action)&&e.status!=='rejected')
 if(edits.length){
 const last=edits.at(-1)
 options['Latest supported edit']=edits.filter(e=>e.revision===last.revision&&e.step===last.step).map(e=>e.intent)
 }
 for(let key of Object.keys(options))menu.add(new Option(key,key))
 menu.onchange=()=>{box.value='{"version":1,"actions":[\n  '+options[menu.value].map(x=>JSON.stringify(x)).join(',\n  ')+'\n]}';report.textContent=''}
 menu.onchange()
 $('openCode').onclick=()=>$('codeFile').click()
 $('codeFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;if(f.size>150000)return report.textContent='Choose a smaller command file.';box.value=await f.text();report.textContent=''}
 function run(mode){
 try{
 if(thinking||rec)throw Error('Finish the current recording or edit first.')
 if(/sk-ant-|AIza[\w-]{16,}/i.test(box.value))throw Error('Remove credentials from the editor.')
 const {state,list}=compileCommands(JSON.parse(box.value),s)
 report.textContent=list.length+' actions · '+state.bpm+' BPM · '+state.ch.length+' bars · '+desc(state)
 if(mode==='save')return save('Orbit-actions.json',JSON.stringify({version:1,actions:list},null,2),'application/json')
 if(mode==='run'){
 unlock();commit(state,'JSON · '+list.length+' edits')
 for(let intent of list)emitEvent({event:'json.edit',intent,status:'applied'})
 $('modal').close()
 }
 }catch(e){report.textContent=e.message.slice(0,200)}
 }
 $('validate').onclick=()=>run('check');$('runCode').onclick=()=>run('run');$('saveCode').onclick=()=>run('save')
}

// Write playable, replayable notes for small edits without a network round trip.
function keyboardPhrase(n,a){
 const request=/^(?:(?:create|write(?: me)?|give me|play|generate|i want|make(?: me)?) )?(?:a |some |new |another )*(?:(?:deep |progressive )?house(?: music)? |rave )?(?:piano |synth(?:esizer)? )?(?:chord )?progression(?: on (?:a )?synth(?:esizer)?)?(?: for (?:a )?rave)?$/.test(a)
 const edit=/^(?:rewrite|redo|switch|change|vary)(?: the| my)? (?:it|tit|that|melody|lead|chords|progression)(?: make it (?:more )?house(?: style)?)?$/.test(a)
 if(!request&&!edit)return
 const pool=n.sounds.filter(v=>!v.sung&&['chords','melody','pluck','arp'].includes(v.mode))
 const pick=mode=>pool.find(v=>v.mode===mode&&v.name===n.focus)||pool.findLast(v=>v.mode===mode)
 const desired=request&&(/synth/.test(a)?'synth':/piano/.test(a)?'piano':'')
 const keys=pool.findLast(v=>v.mode==='chords'&&(v.timbre||v.name)===desired)||pick('chords')
 const target=request||/chords|progression/.test(a)?keys:/melody|lead/.test(a)?pick('melody')||keys||pool.at(-1):pool.find(v=>v.name===n.focus)||keys||pool.at(-1)
 if(edit&&!target)return
 const house=/house|rave/.test(a)||n.style==='House'
 const inst=request?(desired||target?.timbre||target?.name||'synth'):null
 const part={name:target?.name||inst,notes:[]}
 if(request&&(!target||inst!==(target.timbre||target.name)))part.instrument=inst
 if(request&&inst==='synth')Object.assign(part,{attack:.014,release:.18,shine:.74,detune:6})
 const music={parts:[part]}
 if(house){music.style='House';music.swing=.075;if(/rave/.test(a))music.bpm=130
 else if(n.bpm<120||n.bpm>134)music.bpm=126}
 const cycles=[['Am7','Fmaj7','C','G'],['Dm7','Bbmaj7','F','C'],['Fm7','Dbmaj7','Ab','Eb']]
 // Retain the harmony under existing bass lines and other authored parts.
 if(!n.ch.length||request&&target&&n.sounds.length===1&&n.ch.length===4)
 music.chords=cycles[(1+cycles.findIndex(c=>String(c)===String(n.ch)))%cycles.length]
 const chords=music.chords||n.ch
 const rhythms=house?[[0,3,6,10],[2,6,9,14],[0,6,10,13]]:[[0,6,10],[0,7,12],[0,4,11]]
 const first=[...new Set(target?.notes?.slice(0,10).map(row=>row[0]))]
 const variation=(rhythms.findIndex(r=>r[0]===first[0]&&r[1]===first[1])+1)%3
 const mono=edit&&target.mode!=='chords'
 chords.forEach((symbol,bar)=>{
 const {root,steps}=chord(symbol)
 const tones=steps.map(d=>52+(root+d-52+24)%12).sort((x,y)=>x-y)
 const hits=rhythms[(variation+(bar%4===3?1:0))%3]
 hits.forEach((t,i)=>{
 const length=Math.min(house?2.4:6,(hits[i+1]??16)-t-.24)
 const top=tones[(bar+variation+[2,1,3,0][i])%tones.length]+12
 const pitches=mono?[top]:[...tones.slice(0,3),top]
 pitches.forEach((m,j)=>part.notes.push([bar*4+t/4,m,length/4,+((i%2?.69:.82)*(j===pitches.length-1?1:.81)).toFixed(3)]))
 })
 })
 return {action:'compose.score',score:music}
}
