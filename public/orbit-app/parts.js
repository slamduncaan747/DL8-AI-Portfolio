// What is playing, shown but not touched. Every change comes from words or voice.
const solos=new Set()
function el(tag,props={},...kids){const x=Object.assign(document.createElement(tag),props);x.append(...kids);return x}
function soloPart(name){
 const key=name.toLowerCase(),v=s.sounds.find(v=>v.name.toLowerCase()===key)||s.sounds.find(v=>v.timbre===(aliases[key]||key)||v.name===(aliases[key]||key))
 if(name&&!v)return say('No part called '+name+'.')
 if(!name)solos.clear()
 else solos.has(v.name)?solos.delete(v.name):solos.add(v.name)
 live?.retrim(s);onSong();say(solos.size?'Solo · '+[...solos].join(', ')+' · say “solo off” to hear everything':'Solo off')
}
function onSong(){
 for(const name of solos)if(!s.sounds.some(v=>v.name===name))solos.delete(name)
 $('players').replaceChildren(...s.sounds.map((v,i)=>{
 const row=el('li',{className:v.muted||solos.size&&!solos.has(v.name)?'off':''},el('i'),el('span',{textContent:v.name+(v.sung&&v.timbre&&v.timbre!==v.name?' · '+v.timbre:'')}))
 row.style.setProperty('--c',trackColor(i));return row
 }))
 $('text').placeholder=s.sounds.length?'Add an instrument, or change what you hear…':'Describe what you want to hear…'
 keepSong()
}
function phrases(){
 const rows=[['Start','an empty railway station at sunrise'],['Add one part','next · add a warm bass · a flute that answers the piano'],['Change it','make the piano sparser · more hopeful in the second half'],['Mix','make the bass quieter · mute the flute · solo piano'],['Harmony and pace','Am7, Fmaj7, C, G · 92 bpm · bar 3 Dm7'],['Shape','turn this into a full song · go to the drop'],['Your voice','whistle a part · sing a cello line · open the recorder · record vocals · harmonize the lead'],['Session','undo · redo · start over · export']]
 show('Things to type or say','<dl class=keys>'+rows.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>')
}
$('help').onclick=phrases
document.addEventListener('keydown',e=>{
 if(/^(INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY)$/.test(e.target.tagName)&&e.target.type!=='checkbox'||document.querySelector('dialog[open]'))return
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();return e.shiftKey?jump(past.length+1):undo()}
 if(e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='Escape'&&rec?.quick)return abandonLead()
 if(e.key===' '){e.preventDefault();if(s.sounds.length)$('play').click()}
 else if(e.key==='/'){e.preventDefault();$('text').focus()}
})
$('more').addEventListener('click',e=>{if(e.target.tagName==='BUTTON')$('more').open=false})
document.addEventListener('pointerdown',e=>{if(!$('more').contains(e.target))$('more').open=false})
