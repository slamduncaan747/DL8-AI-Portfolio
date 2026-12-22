function chord(c){
 const m=/^([A-G])([#b]?)(maj7|maj9|m7|m9|m|7|9|sus4|dim)?$/.exec(c)
 if(!m)throw Error('Try Dm7, Fmaj7, G or Am. Use one chord per bar.')
 let r=({C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(m[2]=='#'?1:m[2]=='b'?-1:0)+12)%12,q=m[3]||''
 let iv=[0,q=='sus4'?5:q=='dim'||/^m(?!aj)/.test(q)?3:4,q=='dim'?6:7]
 if(/[79]/.test(q))iv.push(q.includes('maj')?11:10)
 if(q.endsWith('9'))iv.push(14)
 return {root:36+r,notes:iv.map(x=>56+(r+x+4)%12).sort((a,b)=>a-b),steps:iv}
}
function normalize(a){return a.toLowerCase().replace(/[–—]/g,' ').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|sixteen|thirty two)\b/g,x=>({one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,twelve:12,sixteen:16,'thirty two':32})[x]).replace(/\b([a-g])\s*(sharp|flat)\b/g,(_,a,b)=>a+(b==='sharp'?'#':'b')).replace(/\b([a-g][#b]?)\s*(minor|major|maj|min)(?:\s*([79]))?\b/g,(_,r,q,x)=>r+(q.startsWith('mi')?'m':x?'maj':'')+(x||'')).replace(/([a-g])\s+7\b/g,'$17').replace(/\b(\d+)[ -]bar(s?)\b/g,'$1 bar$2').trim()}
function readProgression(str){
 let list=normalize(str).replace(/\b(into|then|to|and|followed by)\b|[|,→-]/g,' ').split(/\s+/).filter(Boolean),out=[]
 for(let j=0;j<list.length;j++){let token=list[j];if(token==='for')continue
 if(/^\d+$/.test(token)&&/^bars?$/.test(list[j+1])&&out.length){if(+token>32||+token<1)throw Error('Choose 1–32 bars');out.push(...Array(+token-1).fill(out.at(-1)));j++;continue}
 let c=token[0].toUpperCase()+token.slice(1);chord(c);out.push(c)}
 if(out.length<1||out.length>32)throw Error('Enter 1–32 chords.')
 return out
}
function harmony(key,style,rich=false){
 let r=chord(key).root%12,min=/m(?!aj)/.test(key),jazz=rich||['Jazz','Lo-fi','Soul','Disco'].includes(style)
 let path=min?(style==='Disco'?[0,0,3,5]:jazz?[0,5,10,3]:[0,8,3,10]):jazz?[0,9,2,7]:[0,7,9,5]
 if(style==='Disco'&&min)return [roots[r]+'m7',roots[r]+'m7',roots[(r+3)%12]+'maj7',roots[(r+5)%12]];return path.map(x=>roots[(r+x)%12]+((min?[0,5,7]:[2,4,9]).includes(x)?jazz?'m7':'m':jazz?((!min&&x===7)||(min&&x===10)?'7':'maj7'):''))
}
function noteNum(token){let m=/^([a-g][#b]?)([1-7])$/i.exec(token);if(!m)throw Error('Use notes like C4 E4 G4.');return chord(m[1][0].toUpperCase()+m[1].slice(1)).root-36+12*(+m[2]+1)}
const SR=48000,TAU=Math.PI*2,roots='C C# D Eb E F F# G Ab A Bb B'.split(' '),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),span=x=>x.ch.length*16
const empty=()=>({bpm:108,key:'C',ch:[],sounds:[],focus:'',room:.18,swing:0,style:'',sections:[]})
const modes=['chords','pluck','bass','arp','melody','kick','snare','hat','texture','voice']
const patches={
 piano:['chords',.005,3,.52],rhodes:['chords',.01,2,.78],organ:['chords',.04,.1,.8],pad:['chords',.4,.14,.25],strings:['chords',.24,.16,.68],choir:['chords',.33,.22,.4],synth:['chords',.12,.6,.55],
 bass:['bass',.004,2,.44],sub:['bass',.005,1,.12],cello:['bass',.09,.4,.66],
 harp:['arp',.004,5,.56],guitar:['pluck',.003,4,.89],marimba:['pluck',.003,9,.52],bells:['arp',.003,2,.84],arp:['arp',.004,7,.63],
 flute:['melody',.05,.8,.18],lead:['melody',.024,1,.44],brass:['melody',.045,.6,.93],violin:['melody',.09,.28,.74],sax:['melody',.033,.5,.88],
 kick:['kick',0,12,1],snare:['snare',0,16,1],clap:['snare',0,22,.6],hats:['hat',0,50,1],tambourine:['hat',0,18,.9],shaker:['hat',0,30,.45],
 rain:['texture',0,0,.8],ocean:['texture',0,0,.2],wind:['texture',0,0,.35],vinyl:['texture',0,0,.52],thunder:['texture',0,0,.08]}
function make(name,params={}){
 let [mode,attack,decay,shine]=Object.hasOwn(patches,name)?patches[name]:patches.lead
 return {name,mode,attack,decay,shine,gain:mode==='texture'?.32:.7,shift:0,seed:Math.floor(Math.random()*100000),density:1,skip:[],...params}
}
function score(n,v){
 const events=rawScore(n,v)
 const brass=isBrass(v)&&!v.harmonics
 const feel=v.feel??(v.live?.75:brass?.65:v.notes?0:.24)
 const points=v.dynamics||[]
 const kicks=v.mode==='bass'?n.sounds.filter(x=>x.mode==='kick'&&x.gain&&!x.muted).flatMap(x=>rawScore(n,x)):null
 const lead=['arp','chords','pluck'].includes(v.mode)?n.sounds.filter(x=>x.sung&&x.gain&&!x.muted).flatMap(x=>rawScore(n,x)):null
 const keys=v.patternName==='piano'||v.name==='piano'
 for(let e of events){
 let beat=e.t/4,weight=1
 if(points.length){
 let j=points.findIndex(p=>p[0]>=beat)
 if(j<=0)weight=points[j<0?points.length-1:0][1]
 else{let [a,x]=points[j-1],[b,y]=points[j];weight=x+(y-x)*(beat-a)/(b-a)}
 }
 let r=Math.sin(v.seed*17+e.m*1.75+e.t*19.2),accent=Math.abs(e.t%4)<.2?.065:-.035
 if(kicks?.some(k=>Math.abs(k.t-e.t)<.16)){weight*=n.balanced?.76:.87;e.t+=.014*n.bpm/15}
 if(lead?.some(k=>k.t<=e.t+.18&&k.t+k.d>e.t-.12))weight*=v.mode==='arp'?.59:.78
 let phrasing=.1*Math.sin(beat*.39-.8)+accent+.11*r
 e.g=clamp(e.g*weight*(1+feel*phrasing),0,1)
 let slack=v.mode==='kick'?0:(v.mode==='snare'?.009:0)+r*.011
 e.t=clamp(e.t+feel*slack*n.bpm/15,0,span(n)-.001)
 let pedal=v.pedal??(keys&&!v.notes ? .16 : 0)
 let gap=Math.max(0,16-e.t%16-e.d)
 e.d=clamp(e.d*(v.gate??1)*(1+.065*r*feel)+Math.min(gap,6)*pedal,.01,Math.min(64,span(n)-e.t))
 }
 if(brass&&events.length>1&&v.mode!=='chords'){
 // Let short phrases breathe without breaking stacked notes or changing the score.
 const seq=events.slice().sort((a,b)=>a.t-b.t)
 for(let j=0;j<seq.length-1;j++){
 const note=seq[j],gap=seq[j+1].t-note.t
 if(gap<.24)continue
 const breath=Math.floor(note.t/32)!==Math.floor(seq[j+1].t/32)
 const spacing=Math.min(gap*.2,(breath?.082:.012)*n.bpm/15)
 note.d=Math.min(note.d,gap-spacing*feel)
 }
 }
 return events.filter(e=>e.g>0)
}
function rawScore(n,v){
 let a=[],add=(t,m,d,g=1)=>a.push({t,m:clamp(m+v.shift,18,108),d:Math.min(d,span(n)-t),g}),r=i=>Math.abs(Math.sin(v.seed*17+i*215.31)*6571)%1
 if(v.notes){for(let [t,m,d,g=1] of v.notes)if(t<span(n)&&!v.skip.includes(t>>4))add(v.fitted&&t%4===2?t+n.swing:t,m,d,g);return a}
 n.ch.forEach((c,k)=>{
 if(v.skip.includes(k))return
 let {root,notes,steps}=chord(c),b=k*16,groove=/House|Disco|Techno/.test(n.style),slow=/Ambient|Cinema/.test(n.style),live=v.live
 function hit(j,m,d,g){add(b+j+(j%4===2?n.swing:0),m,d,g)}
 if(isBrass(v)&&(!v.patternName||v.patternName===v.timbre)&&v.mode==='melody'){
 const program=programFor(v),section=program===61
 const base=root+(program===60?12:24)
 const call=k%2===0
 const motif=section?(call?[[0,0,2,.84],[3,1,1.4,.66],[6,2,4,.92],[12,1,2,.63]]:[[2,2,2.5,.78],[6,1,1.6,.63],[9,0,5,.85]]):
 (call?[[0,0,4.4,.76],[5,1,1.65,.61],[7,2,5,.91],[13,1,1.8,.58]]:[[0,2,3,.72],[4,1,2.35,.65],[8,0,6,.85]])
 for(const [t,i,d,vel] of motif){
 let pitch=base+steps[i]
 if(pitch>(program===60?69:78))pitch-=12
 hit(t,pitch,d,vel)
 }
 return
 }
 if(v.mode==='chords'){
 if(v.house){
 const rhythm=k%4===3?[2,5,8,10,13,15]:k%2?[2,6,9,14]:[2,5,10,14]
 rhythm.forEach((j,i)=>notes.forEach((m,h)=>hit(j+h*.043,m+(h===0&&i%2?12:0),i%2?.92:1.49,.48+(i%2?-.08:.12))))
 return
 }
 let rhythm=(v.patternName||v.name)==='piano'&&groove?(k%2?[2,6,10,15]:[2,5,10,14]):v.density>1?[0,6,10]:[0]
 rhythm.forEach(j=>notes.forEach((m,i)=>hit(j+i*.04,m,rhythm.length===1?15.8:1.63,j%4===2?.54:.43)))
 }else if(v.mode==='bass'){
 if(live){
 // Push pickups slightly ahead of the beat and vary note releases.
 let pattern=k%2?[0,3,6,8,11,14,15]:[0,3,6,8,10,13,15]
 let next=chord(n.ch[(k+1)%n.ch.length]).root
 pattern.forEach((j,i)=>{
 let key=[root,root+12,root+7,root,root+steps[1],root+7,next-1][i]
 let timing=j===0?0:(r(b+j)-.62)*.14
 hit(j+timing,key,Math.min(pattern[i+1]??16,16)-j-(i%2?.53:.25),[.99,.64,.82,.9,.65,.77,.48][i])
 })
 return
 }
 let ticks=(n.style==='Disco')?(k%2?[0,3,6,8,11,14]:[0,3,6,8,10,13,15]):slow?[0]:groove?[0,4,8,12]:[0,6,10]
 ticks.forEach((j,i)=>hit(j,root+(live||n.style==='Disco'?[0,12,7,0,12,steps[1],7][i]:0),slow?15:live||n.style==='Disco'?Math.min((ticks[i+1]??16)-j-.12,i%2?1.14:2.42):3.6,i%2?.74:1))
 }else if(v.mode==='kick'||v.mode==='snare'||v.mode==='hat'){
 let ticks=v.mode==='kick'?(groove?[0,4,8,12]:/Trap|Hip/.test(n.style)?[0,7,11]:[0,6,8]):v.mode==='snare'?[4,12]:[0,2,4,6,8,10,12,14]
 if(live&&v.mode==='snare')ticks.push(7,...(k%4===3?[13,14,15]:[]))
 if(v.mode==='hat'&&n.style==='Trap')ticks.push(11,13,15)
 ticks.forEach(j=>{
 if(v.density<1&&j%8!==0&&r(j)<=.55)return
 let note={clap:39,tambourine:54,shaker:70}[v.name]||(v.mode==='kick'?36:v.mode==='snare'?38:42)
 let vel=j%4===0?1:.68
 if(live&&v.mode==='snare'&&j%4)vel=j===7?.26:.45+(j-13)*.17
 if(live&&v.mode==='hat')vel=j%4===2?.73:.45
 hit(j+(live&&j?(r(b+j)-.42)*.09:0),note,1.8,vel)
 })
 }else if(v.mode!=='texture'&&v.mode!=='voice'){
 if(v.mode==='arp'&&v.sparkle){
 for(let j=0;j<16;j++){
 let p=[0,1,2,3,2,1,2,1][j%8]
 hit(j,root+24+steps[p%steps.length]+(p>=steps.length||j>=8?12:0),.7,j%4===0?.72:.47)
 }
 return
 }
 let stride=v.density<1?4:v.mode==='arp'&&v.density>1?1:2
 for(let j=0;j<16;j+=stride){
 if(v.mode==='melody'&&j&&r(j+k%2)<.4/v.density)continue
 let i=v.mode==='melody'?Math.floor(r(j+(k%4===3?7:0))*steps.length):(j/stride+Math.floor(r(1)*4))%steps.length
 hit(j,root+steps[i]+(v.mode==='pluck'?12:24),v.mode==='melody'?stride*1.4:stride*.96,.68+r(j)*.27)
 }
 }
 })
 return a
}
function render(n,v){
 if(v.timbre)v={...v,name:v.timbre}
 let real=!v.harmonics&&(realPart(n,v)||sampled(n,v));if(real)return real
 let u=15/n.bpm,N=Math.round(span(n)*u*SR),x=new Float32Array(N),seed=v.seed,rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)/2147483648),sin=Math.sin
 if(v.mode==='voice'){
 let y=v.air||v.formant?brightTake(v.audio,v.air?.17:clamp(+v.formant||0,-.25,.25)):v.audio,ratio=2**(v.shift/12)
 for(let j=0;j<N;j++){if(v.skip.includes(Math.floor(j/N*n.ch.length)))continue
 if(!v.shift)x[j]=(y[j%y.length]+(v.double?.46*y[((j-Math.round(930+120*Math.sin(j/SR*3)))%y.length+y.length)%y.length]:0))*v.gain
 else for(let k of [0,800]){let z=(j+k)%1600-800;x[j]+=(.5+.5*Math.cos(z*TAU/1600))*y[(Math.round(j+z*(ratio-1))+y.length*4)%y.length]*v.gain}}
 return x
 }
 if(v.mode==='texture'){
 let z=0;for(let j=0;j<N;j++){let t=j/SR;z+=(rand()-z)*v.shine**3
 let a=v.name==='rain'?.09:v.name==='vinyl'?.025+(rand()>.999?1:0):v.name==='thunder'?4*Math.exp(-2*(t%4)):1+sin(t*1.8)*.65
 if(!v.skip.includes(Math.floor(j/N*n.ch.length)))x[j]=z*v.gain*a}
 return x
 }
 const vibrato=/violin|flute|cello|sax/.test(v.name),wide=/strings|pad|choir|synth/.test(v.name),fm=/piano|rhodes|bells|marimba|guitar/.test(v.name)
 for(let e of score(n,v)){
 let start=Math.round(e.t*u*SR),f=440*2**((e.m-69)/12),length=Math.round(SR*(e.d*u+.095)),prev=0
 for(let j=0;j<length;j++){
 let t=j/SR,p=t*f*TAU,a=0,b=v.shine
 if(v.mode==='kick')a=.56*sin(TAU*(49*t+1.5*(1-Math.exp(-74*t))))
 else if(v.mode==='snare')a=.28*rand()+.13*sin(1180*t)
 else if(v.mode==='hat'){let y=rand();a=(y-prev)*.09*b;prev=y}
 else{
 if(vibrato)p+=.12*sin(t*32)
 let m=fm?0:sin(p)+b*(.51*sin(2*p)+.28*sin(3*p)+.14*sin(5*p))
 if(v.harmonics){
 m=0
 for(let h=0;h<v.harmonics.length;h++)m+=v.harmonics[h]*sin(p*(h+1))
 }else if(v.name==='organ')m*=1+.28*sin(t*31)+.14*sin(t*37)
 if(wide&&!v.harmonics)m=.65*m+.4*sin(p*1.005)+.25*sin(p*.997)
 if(fm&&!v.harmonics)m=sin(p+b*2.2*sin(p*(v.name==='bells'?3.52:2.002))*Math.exp(-7*t))+.17*sin(p*3)
 a=m*(v.mode==='bass'?.28:.16)
 }
 x[(start+j)%N]+=a*Math.min(1,t/Math.max(.001,v.attack),(length-j)/2400)*Math.exp(-v.decay*t)*v.gain*e.g
 }
 }
 if(n.room&&v.mode!=='bass'&&v.mode!=='kick')for(let d of [2167,4101,7703])for(let j=d;j<N;j++)x[j]+=x[j-d]*n.room*.22
 return x
}

// Lift vocal resonances by shortening the waveform around each pitch epoch.
// Keep the epoch spacing so the singer's notes stay in the same key.
function brightTake(x,lift=.17){
 const y=new Float32Array(x.length),weight=new Float32Array(x.length)
 let period=220
 for(let center=0;center<x.length;){
  let best=0,lag=period
  for(let p=60;p<600;p+=4){
   let a=0,b=0,c=0
   for(let j=center;j<Math.min(center+960,x.length-p);j+=8){
    let u=x[j],v=x[j+p];a+=u*u;b+=v*v;c+=u*v
   }
   let corr=2*c/(a+b+.00001)
   if(corr>best+.012){lag=p;best=corr}
   if(best>.87&&corr<best-.12)break
  }
  period=best>.62?lag:240
  let factor=1+lift*clamp((best-.62)/.31,0,1)
  for(let j=-period;j<=period;j++){
   let i=center+j,pos=center+j*factor,k=Math.floor(pos)
   if(i<0||i>=x.length||k<0||k+1>=x.length)continue
   let w=.5+.5*Math.cos(Math.PI*j/period)
   y[i]+=w*(x[k]+(x[k+1]-x[k])*(pos-k));weight[i]+=w
  }
  center+=period
 }
 let low=0
 for(let i=0;i<x.length;i++){
  let v=.8*y[i]/Math.max(.25,weight[i])+.2*x[i]
  low+=.24*(v-low);y[i]=v+lift*1.35*(v-low)
 }
 return y
}
