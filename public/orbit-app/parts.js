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
 row.style.setProperty('--c',trackColor(i));row.onpointerenter=()=>sys.point=i;row.onpointerleave=()=>sys.point=-1;return row
 }))
 $('text').placeholder=s.sounds.length?'Add or change something…':'Describe what you want to hear…'
 $('share').hidden=!s.sounds.length;showNext()
 keepSong()
}
// What to try next. Click one to hear it, or ask for a different set.
function showNext(again){
 if(typeof suggestions!=='function')return
 $('next').replaceChildren(...suggestions(again).map((x,i)=>{
 const b=el('button',{type:'button',onclick:x.run},el('span',{textContent:x.text}),...(x.note?[el('small',{textContent:x.note})]:[]))
 if(again)b.style.animation='arrive .38s '+i*45+'ms cubic-bezier(.16,1,.3,1) backwards';return b
 }))
}
$('fresh').onclick=()=>showNext(true)
function phrases(){
 const rows=[['Add a part',['next','add a warm bass','a flute that answers the piano']],['Change it',['make the piano sparser','more hopeful in the second half']],['Mix',['make the bass quieter','mute the flute','solo piano','solo off']],['Harmony, pace',['Am7, Fmaj7, C, G','92 bpm','bar 3 Dm7']],['Shape',['turn this into a full song','go to the drop']],['Your voice',['whistle a part','sing a cello line','harmonize the lead']],['Session',['undo','redo','start over','export','light mode']]]
 show('Things to say','<p>Type or speak any of these in your own words. Choose one to put it in the box.</p><dl class=keys></dl>')
 $('content').querySelector('dl').append(...rows.map(([name,list])=>el('div',{},el('dt',{textContent:name}),el('dd',{},...list.map(text=>el('button',{type:'button',textContent:text,onclick(){$('modal').close();$('text').value=text;$('text').focus()}}))))))
}
$('modal').addEventListener('click',e=>{if(e.target===$('modal'))$('modal').close()})
$('help').onclick=phrases
$('fullscreen').onclick=()=>mode(true)
$('share').onclick=async()=>{
 const name=s.title||'my song'
 show('Share','<p>The link holds the whole song. Anyone can open it in Orbit, hear it and build on it.</p><div class=shareRow><button id=shareCopy class=main>Copy song link</button><button id=sharePost>Post on X</button><button id=shareFilm>Save a video</button></div><p id=shareNote role=status></p>')
 $('heading').textContent='Share “'+name.slice(0,40)+'”'
 if(s.sounds.some(v=>v.mode==='voice'))$('shareNote').textContent='Recorded vocals stay on this device and are not part of the link. Use a video to share them.'
 $('shareCopy').onclick=()=>copyLink($('shareCopy'))
 $('shareFilm').onclick=()=>recordFilm($('shareFilm'))
 // Build the link first: a new tab only opens straight from the click.
 const link=await songLink(s).catch(()=>'')
 $('sharePost').onclick=()=>window.open('https://x.com/intent/post?text='+encodeURIComponent('I made “'+name.slice(0,60)+'” in Orbit. Listen, then add to it:')+'&url='+encodeURIComponent(link||location.origin),'_blank','noopener')
}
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
