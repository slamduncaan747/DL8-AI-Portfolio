// Per-part controls. Fader, mute and solo act on the sounding tracks immediately; edits are one undo step each.
const solos=new Set()
function el(tag,props={},...kids){const x=Object.assign(document.createElement(tag),props);x.append(...kids);return x}
function tweak(i,change,label){
 if(rec||thinking)return say('Finish the current edit first.')
 const n=clone(s);Object.assign(n.sounds[i],change)
 commit(n,label+' · '+n.sounds[i].name,true,false)
}
function soloPart(name){
 const key=name.toLowerCase(),v=s.sounds.find(v=>v.name.toLowerCase()===key)||s.sounds.find(v=>v.timbre===(aliases[key]||key)||v.name===(aliases[key]||key))
 if(name&&!v)return say('No part called '+name+'.')
 if(!name)solos.clear()
 else solos.has(v.name)?solos.delete(v.name):solos.add(v.name)
 live?.retrim(s);onSong();say(solos.size?'Solo · '+[...solos].join(', '):'Solo off')
}
function rollPart(i){
 const v=s.sounds[i]
 // A written part deserves a rewrite. A generated one can simply be rolled again.
 if(v.notes&&model)return dispatch('Rewrite only the part named "'+v.name+'" with a fresh idea that still fits the others. Leave every other part exactly as it is.')
 if(v.notes)return needModel('Rewrite only the part named "'+v.name+'" with a fresh idea that still fits the others.')||say('Connect a model to rewrite this part.')
 tweak(i,{seed:Math.floor(Math.random()*1e5)},'New pattern')
}
function drawMixer(){
 const box=$('strips');box.replaceChildren()
 s.sounds.forEach((v,i)=>{
 const strip=el('div',{className:'strip'+(i===sys.sel?' on':'')+(v.muted||solos.size&&!solos.has(v.name)?' off':'')})
 strip.style.setProperty('--c',trackColor(i))
 const name=el('button',{className:'name',title:'Focus this ring'},el('i'),el('span',{textContent:v.name}))
 name.setAttribute('aria-pressed',String(i===sys.sel))
 name.onclick=()=>selectTrack(i)
 const act=(text,title,on,fn)=>{const b=el('button',{textContent:text,title,className:'tiny'+(on?' lit':'')});b.setAttribute('aria-label',title+' '+v.name);b.setAttribute('aria-pressed',String(!!on));b.onclick=fn;return b}
 const fader=el('input',{type:'range',min:0,max:1.3,step:.01,value:v.gain});fader.setAttribute('aria-label','Volume '+v.name)
 fader.oninput=()=>live?.retrim(s,{[i]:+fader.value})
 fader.onchange=()=>tweak(i,{gain:+fader.value},'Volume')
 const more=el('div',{className:'more'})
 if(!['voice','texture'].includes(v.mode))more.append(act('↻','New idea for',false,()=>rollPart(i)))
 more.append(act('×','Remove',false,()=>{
 if(rec||thinking)return say('Finish the current edit first.')
 const n=clone(s);n.sounds.splice(i,1);n.focus=n.sounds.at(-1)?.name||'';sys.sel=-1;solos.delete(v.name);commit(n,'Removed '+v.name,true,false)
 }))
 strip.append(name,act('M','Mute',v.muted,()=>{tweak(i,{muted:!v.muted},v.muted?'Unmuted':'Muted');live?.retrim(s)}),act('S','Solo',solos.has(v.name),()=>soloPart(v.name)),fader,more)
 box.append(strip)
 })
}
let shownSections=null
function drawSections(n){
 shownSections=n
 const box=$('sections');box.replaceChildren();box.hidden=n.ch.length<2
 const list=n.sections?.length>1?n.sections:Array.from({length:Math.ceil(n.ch.length/4)},(_,i)=>({name:'bars '+(i*4+1)+'–'+Math.min(n.ch.length,i*4+4),size:Math.min(4,n.ch.length-i*4)}))
 let bar=0
 for(const {name,size} of list){
 const start=bar,b=el('button',{title:'Jump to '+name},el('span',{textContent:name}),el('i'))
 b.style.flexGrow=size;b.dataset.from=start;b.dataset.to=start+size;b.onclick=()=>seekTo(start);box.append(b);bar+=size
 }
}
function seekTo(bar){
 if(rec)return
 unlock();const target=bar*16
 if(playing)live?.stop()
 held=target;play(true,target)
}
// Runs every animation frame, so touch the page only when something changed.
function tick(n,status){
 if(shownSections!==n)drawSections(n)
 const step=status?status.step%span(n):held
 for(const b of $('sections').children){
 const a=b.dataset.from*16,z=b.dataset.to*16,p=clamp((step-a)/(z-a),0,1),on=n.ch.length&&step>=a&&step<z
 b.lastChild.style.transform='scaleX('+(on?p:step>=z?1:0)+')'
 if(b.classList.contains('on')!==on)b.classList.toggle('on',on)
 }
}
function onSong(){
 for(const name of solos)if(!s.sounds.some(v=>v.name===name))solos.delete(name)
 sys.hover=null;$('tip').hidden=true;if(!s.sounds.length)sys.sel=-1
 drawMixer();keepSong()
 $('launch').disabled=!s.sounds.length||s.ch.length>16;$('takesBtn').disabled=!s.sounds.length
}
