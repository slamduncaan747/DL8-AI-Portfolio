// Instruments offered for a sung, hummed or whistled part.
const VOICES={
 glow:['Silk synth',{harmonics:[1,.43,.17,.075,.036],attack:.017,decay:.41,detune:6,shine:.8}],
 'soft sine':['Soft sine',{harmonics:[1,.06],attack:.03,decay:.2,detune:2,shine:.5}],
 hollow:['Hollow square',{harmonics:[1,0,.33,0,.2,0,.14,0,.11],attack:.012,decay:.3,detune:4,shine:.7}],
 'bright saw':['Bright saw',{harmonics:[1,.5,.33,.25,.2,.17,.14,.12,.11,.1],attack:.01,decay:.25,detune:14,shine:.9}],
 pluck:['Synth pluck',{harmonics:[1,.6,.35,.2,.12,.07],attack:.003,decay:5,detune:7,shine:.85}]
}
const FAMILIES=[['Piano & keys',0,8],['Bells & mallets',8,16],['Organ & accordion',16,24],['Guitar',24,32],['Bass',32,40],['Strings',40,52],['Choir',52,55],['Brass',56,64],['Sax & reeds',64,72],['Flutes & whistles',72,80],['Synth lead',80,88],['Synth pad',88,96],['Atmosphere',96,104],['World',104,113]]
const COMMON={flute:'Flute',rhodes:'Electric piano',piano:'Piano',violin:'Violin',cello:'Cello',sax:'Sax',trumpet:'Trumpet','french horn':'French horn',brass:'Brass section',guitar:'Guitar',bass:'Bass',bells:'Bells',harp:'Harp',choir:'Choir'}
const TONE={shine:['Brightness',0,1,.01],attack:['Fade in',0,.6,.005],release:['Ring out',.05,1.6,.01],echo:['Echo',0,.6,.01],gain:['Volume',.1,1.2,.01]}
const leadChoice={sound:'glow',tone:{}}
const title=x=>x[0].toUpperCase()+x.slice(1)
function leadCatalogue(){
 return [['Favorites',Object.entries(COMMON)],['Built-in synths',Object.entries(VOICES).map(([k,v])=>[k,v[0]])],
 ['Orchestra',concertNames.filter(x=>!x.startsWith('concert ')&&!COMMON[x]).map(x=>[x,title(x)])],
 ...FAMILIES.map(([label,a,b])=>[label,names.slice(a,b).filter(x=>!COMMON[x]&&!concertNames.includes(x)).map(x=>[x,title(x.replace(/^(?:lead|pad|fx) \d /,''))])])]
}
function listLeadSounds(query=''){
 const words=query.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
 const groups=leadCatalogue().map(([label,rows])=>[label,rows.filter(([id,name])=>words.every(w=>(label+' '+id+' '+name).toLowerCase().includes(w)))]).filter(g=>g[1].length)
 // A family match is useful, but the instrument's own name comes first.
 const named=groups.flatMap(g=>g[1]).find(([id,name])=>words.every(w=>(id+' '+name).toLowerCase().includes(w)))
 $('takeSound').innerHTML=groups.map(([label,rows])=>'<optgroup label="'+label.replace('&','&amp;')+'">'+rows.map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join('')+'</optgroup>').join('')
 return words.length?(named||groups[0]?.[1][0])?.[0]||'':leadChoice.sound
}
// "whistle a cello part" picks the instrument before the first note.
function findLeadSound(text){
 const a=text.toLowerCase().trim()
 if(/^(?:lead|solo|part|line|melody|tune|hook|song|it|something|voice)$/.test(a))return ''
 const all=leadCatalogue().flatMap(g=>g[1])
 return (all.find(([id,name])=>id===a||name.toLowerCase()===a)||all.find(([id,name])=>(' '+id+' '+name.toLowerCase()+' ').includes(' '+a+' ')))?.[0]||''
}
function leadVoice(sound,tone={}){
 const v=make(VOICES[sound]?'lead':sound)
 v.program=VOICES[sound]?80:Object.hasOwn(concert,sound)?concert[sound][0]:programFor(v)
 Object.assign(v,{timbre:VOICES[sound]?'lead':sound,gain:.76,feel:0,echo:.13})
 if(isBrass(v)){v.attack=.012;v.feel=.42;v.shine=.76}
 if(VOICES[sound])Object.assign(v,structuredClone(VOICES[sound][1]),{release:.2})
 v.mode='melody'
 for(const k of Object.keys(TONE))if(tone[k]!=null)v[k]=tone[k]
 return v
}
const leadRange=v=>RANGES[v.timbre]||(v.program>=32&&v.program<40||v.program===43||v.program===58?[28,50]:v.program===42||v.program===57||v.program===70||v.program===67?[38,64]:[53,80])
// Whistles sit octaves above most instruments. Move the whole line, never single notes.
function leadOctave(notes,v){
 const pitches=notes.map(n=>n.midi).sort((a,b)=>a-b),mid=pitches[pitches.length>>1],[lo,hi]=leadRange(v)
 return mid>hi?-Math.ceil((mid-hi)/12):mid<lo?Math.ceil((lo-mid)/12):0
}
function chooseLeadSound(sound){leadChoice.sound=sound;leadChoice.tone={};$('takeSound').value=$('quickSound').value=sound;showTone()}
function showTone(){
 const v=leadVoice(leadChoice.sound,leadChoice.tone)
 for(const [k,[label]] of Object.entries(TONE)){
 $('tone_'+k).value=v[k]??.28
 $('tone_'+k).title=label+' · '+(+$('tone_'+k).value).toFixed(2)
 }
}
function initTone(changed){
 $('takeTone').innerHTML=Object.entries(TONE).map(([k,[label,a,b,step]])=>'<label>'+label+'<input type=range id=tone_'+k+' min='+a+' max='+b+' step='+step+'></label>').join('')+'<button id=toneReset>Reset tone</button>'
 listLeadSounds();$('quickSound').innerHTML=$('takeSound').innerHTML;chooseLeadSound('glow')
 $('quickSound').onchange=()=>{$('takeFind').value='';listLeadSounds();chooseLeadSound($('quickSound').value||'glow');changed()}
 let wait
 $('takeSound').onchange=()=>{chooseLeadSound($('takeSound').value||'glow');changed()}
 $('takeFind').oninput=()=>{
 const found=listLeadSounds($('takeFind').value);clearTimeout(wait)
 if(!found){$('takeSound').innerHTML='<option>No match</option>';return}
 const fresh=found!==leadChoice.sound
 if(fresh)chooseLeadSound(found);else $('takeSound').value=found
 if(fresh)wait=setTimeout(changed,450)
 }
 for(const k of Object.keys(TONE))$('tone_'+k).onchange=()=>{leadChoice.tone[k]=+$('tone_'+k).value;showTone();changed()}
 $('toneReset').onclick=()=>{leadChoice.tone={};showTone();changed()}
}
