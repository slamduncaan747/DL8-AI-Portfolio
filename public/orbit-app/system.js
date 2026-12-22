// Lays the song out on the disc and moves the camera between the first screen and the music.
const sys={hue:0,near:null,dock:null,dockAt:0,mx:0,my:0,tx:0,ty:0,wave:0,sheet:null,mark:''}
const trackColor=i=>palette[i%palette.length]
const PERC=['kick','snare','hat']
const laneCache=new WeakMap()
let disc

function noteRows(n,v){
 return v.notes?v.notes.map(([t,m,d,g=1])=>[t,m,d,g]):rawScore(n,{...v,skip:[]}).map(e=>[e.t,e.m-v.shift,e.d,e.g])
}
function laneOf(n,v){
 if(laneCache.has(v))return laneCache.get(v)
 const free=['voice','texture'].includes(v.mode),rows=free?[]:noteRows(n,v)
 let lo=Math.min(...rows.map(r=>r[1])),hi=Math.max(...rows.map(r=>r[1]))
 if(!rows.length)lo=hi=60
 const mid=(lo+hi)/2,half=Math.max(7,(hi-lo)/2+1)
 let wave=null
 if(v.audio){
 wave=Array.from({length:360},(_,i)=>{let p=0;const a=Math.floor(i*v.audio.length/360),b=Math.floor((i+1)*v.audio.length/360);for(let k=a;k<b;k+=24)p=Math.max(p,Math.abs(v.audio[k]));return p})
 }
 const lane={rows,lo:mid-half,hi:mid+half,drum:PERC.includes(v.mode),free,wave}
 laneCache.set(v,lane);return lane
}
// Songs longer than eight bars show the eight around the playhead.
function lapOf(n,step){
 const bars=n.ch.length||4,size=bars<=8?bars:8,page=Math.floor(step/16/size)
 return {bars:size,L:size*16,from:page*size*16,page}
}
if(typeof addEventListener==='function')addEventListener('pointermove',e=>{sys.tx=e.clientX/innerWidth*2-1;sys.ty=e.clientY/innerHeight*2-1},{passive:true})
// Press the notes into a flat strip: across is time, down is from the hub to the rim.
function pressing(n,lap,widths){
 const W=2048,H=512,c=sys.sheet??=Object.assign(document.createElement('canvas'),{width:W,height:H}),x=c.getContext('2d')
 x.globalAlpha=1;x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,W,H)
 const total=widths.reduce((a,b)=>a+b,0)||1;let top=0
 n.sounds.forEach((v,i)=>{
 const tall=H*widths[i]/total,mid=top+tall/2,room=tall*.80,lane=laneOf(n,v),quiet=v.muted||solos.size&&!solos.has(v.name)
 x.fillStyle=trackColor(i);const {L,from}=lap,X=t=>(t-from)/L*W;top+=tall
 if(lane.free){
 for(let j=0;j<256;j++){
 const t=from+L*j/256,on=!v.skip.includes(Math.floor(t/16)%Math.max(1,n.ch.length))
 const size=on?(lane.wave?Math.min(1,lane.wave[Math.floor(t/Math.max(16,span(n))*360)%360]*1.6):.30+.28*Math.sin(j*1.7)*Math.sin(j*.23)):0
 x.globalAlpha=quiet?.12:.6;x.fillRect(j*8+2,mid-size*room/2,4,Math.max(1,size*room))
 }
 return
 }
 const line=Math.min(room*.24,Math.max(5,room/(lane.hi-lane.lo)*1.1))
 for(const [t,m,d,vel] of lane.rows){
 if(t<from||t>=from+L)continue
 x.globalAlpha=(quiet||v.skip.includes(t>>4)?.10:1)*(.38+.62*vel)
 if(lane.drum){const wide={kick:12,snare:9,hat:5}[v.mode],high=room*{kick:.86,snare:.62,hat:.40}[v.mode]*(.55+.45*vel);x.beginPath();x.roundRect(X(t),mid-high/2,wide,high,wide/2);x.fill();continue}
 const y=mid+(.5-clamp((m-lane.lo)/(lane.hi-lane.lo),0,1))*-(room-line),wide=Math.max(7,Math.min(d,from+L-t)/L*W-5)
 x.beginPath();x.roundRect(X(t),y-line/2,wide,line,Math.min(line/2,wide/2));x.fill()
 }
 })
 return c
}
function stageOf(w,h,now){
 const live=document.body.classList,full=live.contains('projecting')||live.contains('filming'),small=w<=900
 if(now-sys.dockAt>300||sys.dock==null){
 const b=$('dock').getBoundingClientRect(),hero=document.querySelector('.hero').getBoundingClientRect()
 sys.dock=b.top;sys.side=b.right;sys.under=hero.bottom;sys.over=hero.top;sys.dockAt=now
 }
 const song=full?{x:w/2,y:h/2,R:Math.min(w/2,h/2)-54}:small?{x:w/2,y:(sys.under+sys.dock)/2,R:Math.max(70,Math.min(w/2-34,(sys.dock-sys.under)/2-26))}:
 {x:sys.side+(w-sys.side)/2+4,y:h/2+12,R:Math.min((w-sys.side)/2-52,h/2-64)}
 const first=small?{x:w*1.0,y:sys.over-10-Math.min(w*.62,400)*.94,R:Math.min(w*.62,400)}:{x:Math.max(w*.77,sys.side+Math.min(w*.40,h*.72)*1.08+18),y:h*.49,R:Math.min(w*.40,h*.72)}
 return {song,first}
}
function drawSystem(w,h,n,step,pulse,now){
 const k=n.sounds.length,calm=reduced.matches,late=now-(sys.now||now),dt=Math.min(late,60);sys.now=now
 const {song,first}=stageOf(w,h,now),lap=lapOf(n,step),{L,from}=lap,full=['projecting','filming'].some(x=>document.body.classList.contains(x))
 const glide=(a,b,ms)=>calm?b:a+(b-a)*(1-Math.exp(-dt/ms))
 sys.near=sys.near==null?(k?1:0):glide(sys.near,k?1:0,380);if(Math.abs((k?1:0)-sys.near)<.001)sys.near=k?1:0
 const dark=full||!document.documentElement?.classList?.contains('light');sys.night=sys.night==null?+dark:glide(sys.night,dark?1:0,260);sys.mx=glide(sys.mx,sys.tx,320);sys.my=glide(sys.my,sys.ty,320)
 const u=sys.near*sys.near*(3-2*sys.near),mix2=(a,b)=>a+(b-a)*u
 // New bands open up between the old ones instead of jumping.
 sys.widths=(sys.widths||[]).slice(0,k);for(let i=0;i<k;i++)sys.widths[i]=glide(sys.widths[i]??(k===1||calm?1:.02),1,220)
 const settled=sys.widths.every(x=>x>.995)
 if(disc===undefined)try{disc=typeof makeDisc==='function'?makeDisc():null}catch(e){disc=null;console.warn('Drawing the flat disc: '+e.message)}
 // With no song yet the disc carries a finished one, so its surface is never blank.
 sys.sample??=typeof blueHour==='object'?compileMusic(empty(),blueHour):n
 const mark=[revision,k,lap.page,[...solos].join(),settled||sys.widths.map(x=>x.toFixed(2)).join()].join('|')
 if(disc&&mark!==sys.mark){sys.mark=mark;disc.press(k?pressing(n,lap,sys.widths):pressing(sys.sample,lapOf(sys.sample,0),sys.sample.sounds.map(()=>1)))}
 // A part that has just been pressed in glows, and so does one that is pointed at.
 if(k>(sys.count||0)&&k>1&&sys.count)sys.lit={i:k-1,t:1};sys.count=k
 if(sys.lit&&(sys.lit.t*=Math.exp(-dt/650))<.02)sys.lit=null
 const point=sys.point>=0&&sys.point<k?sys.point:-1;sys.hold=glide(sys.hold||0,point>=0?1:0,130);if(point>=0)sys.held=point
 const chosen=sys.hold>.02&&sys.held<k?sys.held:sys.lit?.i??-1,all=sys.widths.reduce((a,b)=>a+b,0)||1,start=sys.widths.slice(0,Math.max(0,chosen)).reduce((a,b)=>a+b,0)/all
 const band=chosen<0?[0,0]:[start,start+sys.widths[chosen]/all]
 sys.born??=now;const rise=calm?1:1-Math.pow(1-clamp((now-sys.born)/1700,0,1),4)
 const beat=Math.floor(step/4);if(playing&&!calm&&beat!==sys.beat&&n.sounds.some(v=>v.mode==='kick'&&!v.muted&&rawScore(n,v).some(e=>Math.floor(e.t/4)===beat%Math.max(1,span(n)/4))))sys.wave=1
 sys.beat=beat;sys.wave=(sys.wave||0)*Math.exp(-dt/300)
 const busy=document.body.classList.contains('composing');sys.t=(sys.t||8)+(calm?0:dt*.001*(busy?7:1))
 const head=k?(step-from)/L:(.12+sys.t*.012+sys.mx*.05)%1
 const o={x:mix2(first.x,song.x),y:mix2(first.y,song.y),R:Math.exp(mix2(Math.log(first.R),Math.log(song.R))),tilt:mix2(.86+.34*(1-rise),0),roll:mix2(-.34-.5*(1-rise),0),gain:.12+.88*rise,band,focus:chosen<0?0:sys.hold>.02?sys.hold:0,flash:sys.lit&&sys.hold<=.02?sys.lit.t:0,spin:mix2(sys.t*.03,0),head,play:k&&playing?1:0,near:u,night:sys.night,pulse:k?pulse:0,wave:sys.wave<.02?0:sys.wave,turn:L,t:sys.t,mx:sys.mx,my:sys.my,lines:w<=900?46:84}
 g.globalAlpha=1;g.globalCompositeOperation='source-over'
 if(disc)try{disc.draw(g,w,h,o,late)}catch{disc=null}
 const ink=sys.night>.5?'#f2f2ef':'#0c0d0f',{x:cx,y:cy,R}=o
 if(!disc){
 g.fillStyle=sys.night>.5?'#08090a':'#eeeeec';g.fillRect(0,0,w,h);g.fillStyle='#0c0d0f';circle(cx,cy,R);g.fill()
 if(k)n.sounds.forEach((v,i)=>{const lane=laneOf(n,v),size=(DISC_OUT-DISC_IN)/k;g.strokeStyle=trackColor(i);g.lineWidth=2;for(const [t,m,d] of lane.rows){if(t<from||t>=from+L)continue;const r=R*(DISC_IN+size*(i+.15+.7*clamp((m-lane.lo)/(lane.hi-lane.lo),0,1))),a=-Math.PI/2+TAU*(t-from)/L;g.beginPath();g.arc(cx,cy,r,a,a+Math.max(.012,TAU*d/L*.93));g.stroke()}})
 g.fillStyle=sys.night>.5?'#08090a':'#eeeeec';circle(cx,cy,R*.128);g.fill()
 }
 const seen=clamp((sys.near-.8)/.2,0,1)
 if(!k||!seen)return
 // Bars and chords around the rim, and the chord of the moment in the centre.
 g.textAlign='center';g.textBaseline='middle';g.lineCap='round'
 const at=(t,r)=>{const a=-Math.PI/2+TAU*(t-from)/L;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r]},now2=Math.floor(step/16)%Math.max(1,n.ch.length)
 for(let b=0;b<lap.bars;b++){
 const bar=from/16+b,[x,y]=at(from+b*16,R+7),[p,q]=at(from+b*16,R+15),on=bar===now2
 g.globalAlpha=seen*.35;g.strokeStyle=ink;g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.lineTo(p,q);g.stroke()
 if(!n.ch[bar])continue
 const [X,Y]=at(from+b*16+8,R+24);g.globalAlpha=seen*(on?1:.55);g.font=(on?'600 ':'450 ')+(R<180?11.5:13.5)+'px Geist,system-ui';g.fillStyle=ink;g.fillText(n.ch[bar].replace('b','♭').replace('#','♯'),X,Y)
 }
 const symbol=n.ch[now2]
 if(symbol){g.globalAlpha=seen;g.fillStyle=ink;g.font='600 '+Math.max(11,Math.min(26,R*.128*(symbol.length>4?.50:.62)))+'px Geist,system-ui';g.fillText(symbol.replace('b','♭').replace('#','♯'),cx,cy)}
 g.globalAlpha=1
}
// A still of the disc for the plan and welcome windows.
function paintDisc(canvas,o={}){
 try{
 const w=canvas.clientWidth||400,h=canvas.clientHeight||200,d=Math.min(2,window.devicePixelRatio||1);if(!disc||!w)return
 canvas.width=w*d;canvas.height=h*d;const x=canvas.getContext('2d');x.scale(d,d)
 disc.draw(x,w,h,{x:w*.62,y:h*1.15,R:Math.max(w*.62,h*.8),tilt:.8,roll:-.3,spin:1,head:.93,night:1,t:21,lines:60,...o})
 }catch{}
}
