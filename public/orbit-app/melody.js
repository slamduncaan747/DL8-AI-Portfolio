// One streaming detector for live input and imported audio. All timestamps are
// relative to the first input sample; neither display refresh nor JS timer time is used.
const midiLabel=m=>['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][((Math.round(m)%12)+12)%12]+(Math.floor(Math.round(m)/12)-1)
const midiHz=m=>440*2**((m-69)/12)
// A whistle is one clean tone, usually 500 to 4500 Hz: above any sung note and
// too high for the voice detector. Find it as a lone peak in the spectrum.
function whistleReader(hz){
 const N=hz>=32000?1024:hz>=16000?512:256,re=new Float64Array(N),im=new Float64Array(N),power=new Float64Array(N/2)
 const win=Float64Array.from({length:N},(_,i)=>.5-.5*Math.cos(TAU*i/N)),bin=hz/N
 const lo=Math.max(2,Math.ceil(170/bin)),from=Math.max(lo,Math.floor(480/bin)),to=Math.min(N/2-4,Math.ceil(4900/bin))
 let held=false,echoing=false
 // What the speakers are playing, as the microphone may hear it over the next moments.
 const raw=new Float64Array(N/2),echo=new Float64Array(N/2),leak=new Float64Array(N/2),guess=new Float64Array(N/2)
 const bands=[170,480,1000,2000,4000,hz/2].map(f=>Math.min(N/2-2,Math.ceil(f/bin))),gains=bands.map(()=>-1)
 let heard=0
 function follow(ref,start){
 transform(ref,start)
 let loud=0
 for(let i=1;i<N/2-1;i++){const p=re[i]*re[i]+im[i]*im[i];leak[i]=p;if(p>loud)loud=p}
 for(let i=1;i<N/2-1;i++)echo[i]=Math.max(echo[i]*.965,leak[i],leak[i-1],leak[i+1])
 echoing=loud>1e-3;if(echoing)heard++
 }
 // Learn how loudly the room returns the song, from the bins where the song is strongest,
 // then drop everything the song itself explains. The sound you hear is never processed.
 function unmix(){
 for(let b=0;b<bands.length-1;b++){
 const from=bands[b],to=bands[b+1];if(to-from<3)continue
 const order=[];for(let i=from;i<to;i++)order.push(i)
 order.sort((x,y)=>echo[y]-echo[x]);order.length=Math.max(3,Math.ceil(order.length/3))
 const ratios=order.map(i=>power[i]/(echo[i]+1e-9)).sort((x,y)=>x-y),now=ratios[ratios.length>>1]
 gains[b]=gains[b]<0?now:gains[b]+(now-gains[b])*(now<gains[b]?.05:held?0:heard<60?.12:.01)
 for(let i=from;i<to;i++){guess[i]=gains[b]*echo[i];if(power[i]<guess[i]*14)power[i]=0}
 }
 }
 function transform(buf,start){
 for(let i=0;i<N;i++){re[i]=buf[start+i]*win[i];im[i]=0}
 for(let i=1,j=0;i<N;i++){let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){const q=re[i];re[i]=re[j];re[j]=q}}
 for(let len=2;len<=N;len*=2){
 const a=-TAU/len,half=len/2
 for(let k=0;k<half;k++){
 const c=Math.cos(a*k),d=Math.sin(a*k)
 for(let i=k;i<N;i+=len){const j=i+half,x=re[j]*c-im[j]*d,y=re[j]*d+im[j]*c;re[j]=re[i]-x;im[j]=im[i]-y;re[i]+=x;im[i]+=y}
 }
 }
 }
 function read(buf,start,ref){
 if(ref)follow(ref,start)
 transform(buf,start)
 for(let i=lo;i<N/2;i++)raw[i]=power[i]=re[i]*re[i]+im[i]*im[i]
 if(ref&&heard)unmix()
 let total=0,best=from
 for(let i=lo;i<N/2;i++){total+=power[i];if(i>=from&&i<=to&&power[i]>power[best])best=i}
 let tone=0,band=0
 for(let i=Math.max(lo,best-2);i<=best+2;i++)tone+=power[i]
 // Hann window: a sine of amplitude A puts 3A²N²/32 across its main lobe.
 const level=Math.sqrt(tone*32/3)/N/Math.SQRT2
 // Below the whistle range there may be fans, traffic or a sung fundamental.
 let rival=0,under=0
 for(let i=lo;i<N/2;i++){
 if(Math.abs(i-best)<=4)continue
 if(Math.abs(i-best*2)<=5||Math.abs(i-best*3)<=6)continue
 if(i<from)under=Math.max(under,power[i]);else{rival=Math.max(rival,power[i]);band+=power[i]}
 }
 // Voices rarely put nearly everything above 1 kHz, so whistles there need less proof.
 const high=best*bin>1000,peak=power[best]
 const ok=best<to&&level>.0005&&peak>rival*(held?2.2:high?5:12)&&(held||peak>under*(high?2:6))&&tone>band*(held?.5:high?1:2)
 // Over a song, a performance is the loudest thing near the microphone, not a leftover.
 let spill=0
 if(ref&&heard)for(let i=from;i<=to;i++)if(!power[i])spill=Math.max(spill,raw[i])
 const clear=peak>spill*(held?.5:2.2)&&!(ref&&heard&&overtone(best*bin,peak))
 held=ok&&clear
 if(!held)return null
 const a=Math.log(power[best-1]+1e-20),b=Math.log(power[best]+1e-20),c=Math.log(power[best+1]+1e-20)
 const f=(best+clamp(.5*(a-c)/(a+c-2*b||1),-.5,.5))*bin
 return {pitch:69+12*Math.log2(f/440),level,confidence:Math.min(1,tone/total)}
 }
 // The song can hide the bottom of a sung note and leave an overtone that looks like a whistle.
 function overtone(f,peak){
 if(f>1500)return false
 const own=x=>{const k=Math.round(x/bin);let most=0;for(let i=Math.max(1,k-1);i<=k+1;i++)if(raw[i]>guess[i]*4)most=Math.max(most,raw[i]);return most}
 for(const k of [2,3,4]){
 const root=f/k;if(root<75)break
 const below=root>=170?own(root):0,next=own(root*(k+1)),before=k>2?own(root*(k-1)):below
 if((below>peak*.12||before>peak*.12)&&next>peak*.02)return true
 }
 return false
 }
 // Is this sung pitch really the singer, or a bass line coming out of the speakers?
 function explains(f,sure){
 if(!heard)return true
 let own=0,all=0
 for(let h=1;h<=8;h++){const k=Math.round(f*h/bin);if(k<lo||k>=N/2-1)continue;for(let i=k-1;i<=k+1;i++){own+=Math.max(0,raw[i]-guess[i]*2);all+=raw[i]}}
 return own>all*(sure?.15:.5)
 }
 return Object.assign(read,{explains})
}
function pitchReader(rate,onFrame){
 // The whistle detector reads a wider band from the same moment in time.
 const coarse=Math.max(1,Math.floor(rate/11000)),fine=Math.max(1,coarse>>2),ratio=Math.floor(coarse/fine),stride=fine*ratio,hz=rate/stride
 const hop=Math.round(hz*.01),lo=Math.floor(hz/1150),hi=Math.ceil(hz/68)
 const size=hi*3,buf=new Float32Array(size),diff=new Float64Array(hi+1)
 const wide=new Float32Array(size*ratio),song=new Float32Array(size*ratio),whistle=whistleReader(rate/fine),wideStart=Math.max(0,Math.round((size*ratio-(rate/fine>=32000?1024:rate/fine>=16000?512:256))/2))
 let songSum=0,following=false,streak=0,steady=0,sungAt={m:-99,time:-9}
 let wideFill=0,wideSum=0,wideSub=0,whistled=-1
 let filled=0,total=0,sum=0,sub=0,prev=0,hp=0,noise=.0015
 function scan(){
 let energy=0
 for(let j=hi;j<size;j++)energy+=buf[j]*buf[j]
 const rms=Math.sqrt(energy/(size-hi)),time=(total-size*.5)/hz
 let pitch=0,confidence=0
 const tone=whistle(wide,wideStart,following?song:null)
 const whistling=()=>{whistled=time;onFrame({time,rms:tone.level,pitch:tone.pitch,confidence:tone.confidence,whistle:true})}
 // Over a song, let the voice detector settle whether a low whistle is an overtone.
 streak=tone&&Math.abs(tone.pitch-steady)<1?streak+1:0;if(tone)steady=tone.pitch
 const unsure=tone&&following&&tone.pitch<78&&streak<5
 if(tone&&!unsure)return whistling()
 // The breath between whistled notes is not a low sung note.
 if(!unsure&&whistled>=0&&time-whistled<.07)return onFrame({time,rms,pitch:0,confidence:0})
 if(rms>Math.max(.0032,noise*2.25)){
 let running=0
 for(let lag=1;lag<=hi;lag++){
 let d=0
 for(let j=0;j<size-hi;j++){let delta=buf[j]-buf[j+lag];d+=delta*delta}
 running+=d;diff[lag]=running?d*lag/running:1
 }
 let best=lo
 for(let k=lo;k<hi-1;k++){
 if(diff[k]<diff[best])best=k
 if(diff[k]<.14&&diff[k+1]>=diff[k]){best=k;break}
 }
 confidence=1-diff[best]
 if(confidence>.78){
 const a=diff[best-1],b=diff[best],c=diff[best+1]
 const lag=best+clamp(.5*(a-c)/(a+c-2*b||1),-.5,.5)
 const m=69+12*Math.log2(hz/lag/440)
 if(m>=36&&m<=97&&(unsure?[12,19,24].some(k=>Math.abs(tone.pitch-m-k)<.6):whistle.explains(hz/lag,Math.abs(m-sungAt.m)<.8&&time-sungAt.time<.09)))pitch=m
 }
 }
 if(pitch)sungAt={m:pitch,time}
 if(unsure&&!pitch)return whistling()
 if(!pitch)noise+=.055*(Math.min(.012,rms)-noise)
 onFrame({time,rms,pitch,confidence})
 }
 return (input,ref)=>{
 if(ref)following=true
 for(let i=0;i<input.length;i++){
 wideSum+=input[i];if(ref)songSum+=ref[i];if(++wideSub===fine){song[wideFill]=songSum/fine;wide[wideFill++]=wideSum/fine;wideSum=wideSub=songSum=0}
 sum+=input[i];if(++sub<stride)continue
 let x=sum/sub;sum=sub=0;hp=x-prev+.975*hp;prev=x
 buf[filled++]=hp;total++
 if(filled===size){scan();buf.copyWithin(0,hop);filled-=hop;wide.copyWithin(0,hop*ratio);song.copyWithin(0,hop*ratio);wideFill-=hop*ratio}
 }
 }
}
function melodyTracker(){
 let active=null,candidate=[],lastSound=-1,frames=[],recent=[]
 const notes=[]
 let whistles=0
 function push(f){
 // Once someone is whistling, a humming fan is not part of the tune.
 if(whistles>1&&whistles*2>notes.length&&f.pitch&&!f.whistle)f={...f,pitch:0}
 frames.push(f)
 if(!f.pitch){
 if(active?.whistle)active.dip=(active.dip||0)+1
 if(active&&f.time-lastSound>.068){active=null;recent=[];candidate=[]}
 if(candidate.length&&f.time-candidate.at(-1).time>.035)candidate=[]
 return
 }
 recent.push(f.pitch);if(recent.length>5)recent.shift()
 let m=recent.slice().sort((a,b)=>a-b)[recent.length>>1]
 if(active?.whistle){
 // Tonguing the same note again shows up as a short dip in level.
 active.loud=Math.max(active.loud*.985,f.rms)
 if(f.rms<active.loud*.2)active.dip=(active.dip||0)+1
 else if(active.dip>1&&f.rms>active.loud*.55&&f.time-active.start>.09){active=null;candidate=[]}
 }
 const home=active?.whistle?active.sum/active.count:active?.midi
 if(active&&Math.abs(m-home)<.71){
 if(active.whistle)active.heard.push(f.pitch)
 active.end=f.time+.018;active.peak=Math.max(active.peak,f.rms)
 active.sum+=f.pitch;active.count++;candidate=[];lastSound=f.time
 }else{
 if(candidate.length&&Math.abs(m-candidate[0].m)>.75)candidate=[]
 candidate.push({...f,m})
 // Whistles slide between notes. Wait for the slide to settle.
 if(f.whistle&&candidate.length>3&&Math.abs(m-candidate.at(-4).m)>.3)candidate.shift()
 const needed=f.whistle?active?6:5:active&&Math.abs(m-active.midi)>10?9:active&&Math.abs(m-active.midi)<2?8:5
 if(candidate.length>=needed){
 let center=candidate.reduce((s,v)=>s+v.m,0)/candidate.length
 const start=Math.max(0,candidate[0].time-.021)
 if(active)active.end=Math.max(active.start+.025,start)
 active={start,end:f.time+.018,midi:Math.round(center),sum:center*candidate.length,count:candidate.length,peak:Math.max(...candidate.map(x=>x.rms))}
 if(f.whistle)whistles++,Object.assign(active,{whistle:true,loud:active.peak,heard:candidate.map(x=>x.pitch)})
 notes.push(active);lastSound=f.time;candidate=[]
 }
 }
 }
 return {push,notes,frames,settle:()=>tuneWhistle(notes),get last(){return lastSound}}
}
// Few people whistle at concert pitch. Measure how far the whole take leans and
// round to the notes that were meant, not to the nearest piano key.
function tuneWhistle(notes){
 const length=list=>list.reduce((q,n)=>q+n.end-n.start,0)
 // In a sung take, a short whistle an octave above its neighbour is that note's overtone.
 if(length(notes.filter(n=>!n.whistle))>length(notes.filter(n=>n.whistle)))for(let i=notes.length;i--;){
 const n=notes[i];if(!n.whistle)continue
 const near=[notes[i-1],notes[i+1]].find(q=>q&&!q.whistle&&[12,19,24].some(k=>Math.abs(n.midi-q.midi-k)<2))
 if(!near)continue
 near.start=Math.min(near.start,n.start);near.end=Math.max(near.end,n.end);notes.splice(i,1)
 }
 // One held note that flickered is still one note. A tongued repeat leaves a real gap.
 for(let i=notes.length-1;i>0;i--){
 const a=notes[i-1],b=notes[i]
 if(a.midi===b.midi&&!a.whistle===!b.whistle&&(a.whistle?b.start-a.end<.012&&(a.end-a.start<.12||b.end-b.start<.12):b.start-a.end<.045)){a.end=Math.max(a.end,b.end);a.peak=Math.max(a.peak,b.peak);if(a.heard)a.heard.push(...b.heard);notes.splice(i,1)}
 }
 const whistles=notes.filter(n=>n.whistle)
 for(const n of whistles){const h=n.heard.slice().sort((a,b)=>a-b);n.exact=h[h.length>>1]}
 if(whistles.length*2<notes.length||!whistles.length)return 0
 notes.splice(0,notes.length,...whistles)
 const usual=whistles.map(n=>n.peak).sort((a,b)=>b-a)[whistles.length>>2]
 for(let i=notes.length;i--;)if(notes[i].peak<usual*.3){whistles.splice(whistles.indexOf(notes[i]),1);notes.splice(i,1)}
 let x=0,y=0,w=0
 for(const n of whistles){const d=Math.min(1,n.end-n.start),a=TAU*n.exact;x+=d*Math.cos(a);y+=d*Math.sin(a);w+=d}
 const lean=whistles.length>2&&Math.hypot(x,y)>w*.6?Math.atan2(y,x)/TAU:0
 for(const n of whistles){n.midi=Math.round(n.exact-lean);delete n.heard;delete n.loud;delete n.dip}
 return lean
}
function readMelody(samples,rate){
 const tracker=melodyTracker()
 pitchReader(rate,tracker.push)(samples)
 return tracker
}
// Tidy a take the way a careful editor would: absorb slides, drop stray blips, rejoin notes that
// broke up, bring back octave jumps and even out the loudness. Works on a copy.
function cleanTake(notes,unit=.13){
 const out=notes.map(n=>({...n})),did={slides:0,strays:0,joined:0,octaves:0},size=n=>n.end-n.start
 if(out.length<2)return {notes:out,did}
 const usual=out.map(n=>n.peak).sort((a,b)=>a-b)[out.length>>1]||.01,brief=Math.min(.09,unit*.7)
 for(let i=out.length;i--&&out.length>1;){
 const n=out[i];if(size(n)>=brief)continue
 const near=[out[i+1],out[i-1]].filter(q=>q&&Math.max(q.start-n.end,n.start-q.end)<.04&&Math.abs(q.midi-n.midi)<=2&&size(q)>size(n))
 const to=near.sort((a,b)=>Math.abs(a.midi-n.midi)-Math.abs(b.midi-n.midi))[0]
 if(to){to.start=Math.min(to.start,n.start);to.end=Math.max(to.end,n.end);out.splice(i,1);did[to.midi===n.midi?'joined':'slides']++}
 else if(size(n)<.055||n.peak<usual*.5){out.splice(i,1);did.strays++}
 }
 for(let i=out.length-1;i>0;i--){
 const a=out[i-1],b=out[i],gap=b.start-a.end
 if(a.midi!==b.midi||!(gap<(a.whistle?.012:.02)||gap<.07&&Math.min(size(a),size(b))<.12))continue
 a.end=Math.max(a.end,b.end);a.peak=Math.max(a.peak,b.peak);out.splice(i,1);did.joined++
 }
 for(let i=1;i<out.length-1;i++){
 const [a,n,b]=[out[i-1].midi,out[i].midi,out[i+1].midi]
 if(Math.abs(a-b)>7||Math.min(Math.abs(n-a),Math.abs(n-b))<10||n>a!==n>b)continue
 const home=n+12*Math.round(((a+b)/2-n)/12)
 if(Math.abs(home-a)<=7&&Math.abs(home-b)<=7){out[i].midi=home;did.octaves++}
 }
 for(const n of out)n.peak=usual*Math.sqrt(n.peak/usual)
 return {notes:out,did}
}
// Which captured note each written row came from, so the editor can show what will be heard.
const rowNote=new WeakMap()
function keyPitch(m,key){
 const root=chord(key).root,steps=/m(?!aj)/.test(key)?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]
 return [m,m-1,m+1].find(x=>steps.includes((x-root+120)%12))??m
}
function shapeMelody(notes,n,phase=0,{timing=.32,octave=0,inKey=false}={}){
 if(!notes.length)return []
 const unit=15/n.bpm,N=span(n),peak=Math.max(.005,...notes.map(e=>e.peak)),out=[]
 for(let i=0;i<notes.length;i++){
 const e=notes[i],time=(e.start-notes[0].start)/unit+phase
 let pos=time+(Math.round(time)-time)*timing
 const next=notes[i+1]
 let gap=next?(next.start-e.start)/unit:Infinity
 const nextTime=time+gap
 if(next){
 const snapped=nextTime+(Math.round(nextTime)-nextTime)*timing
 if(snapped>pos)gap=snapped-pos
 }
 let duration=Math.min(gap*.989,Math.max(.14,(e.end-e.start)/unit))
 if(duration<=0)continue
 const velocity=clamp(.36+.58*Math.sqrt(e.peak/peak),.35,.98)
 const pitch=clamp((inKey===true&&!e.fixed?keyPitch(e.midi,n.key):e.midi)+octave*12,24,108)
 let t=((pos%N)+N)%N
 while(duration>.01){
 const d=Math.min(duration,N-t,64)
 if(d>.01){const row=[+t.toFixed(5),pitch,+d.toFixed(5),+velocity.toFixed(3)];rowNote.set(row,e);out.push(row)}
 t=(t+d)%N;duration-=d
 }
 }
 return out.sort((a,b)=>a[0]-b[0]).slice(0,512)
}
function transcribe(data){
 const n=s.ch.length?s:{...s,ch:['C','C','C','C']}
 const notes=readMelody(data,SR).notes
 return shapeMelody(notes,n,(notes[0]?.start||0)*n.bpm/15)
}
// Estimate key and choose smooth chord changes under a solo melody. Sustained
// tones count in each bar they cross; passing notes carry less weight.
function melodyHarmony(n,notes){
 if(!notes.length)return
 let best=-Infinity,selected
 const first=notes[0][1]%12,last=notes.at(-1)[1]%12
 for(let root=0;root<12;root++)for(let minor of [false,true]){
 const scale=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]
 let fit=(root===first?1.1:0)+(root===last?1.65:0)
 for(let [,m,d,g] of notes){
 const i=scale.indexOf((m-root+120)%12)
 fit+=Math.sqrt(d)*g*(i<0?-1.75:[0,2,4].includes(i)?1.25:.8)
 }
 if(fit>best){selected={root,minor,scale};best=fit}
 }
 const {root,minor,scale}=selected
 n.key=roots[root]+(minor?'m':'')
 const candidates=scale.map((degree,j)=>{
 const base=(degree+root)%12,third=(scale[(j+2)%7]-degree+12)%12,fifth=(scale[(j+4)%7]-degree+12)%12
 const suffix=fifth===6?'dim':third===3?'m7':j===(minor?6:4)?'7':'maj7'
 const name=roots[base]+suffix
 return {base,name,steps:chord(name).steps}
 })
 let paths=candidates.map(()=>({score:0,seq:[]}))
 for(let j=0;j<n.ch.length;j++){
 const bar=j*16
 paths=candidates.map(({base,name,steps},k)=>{
 let match=k===0?(j===0?1.6:.46):0
 for(let [t,m,d,g] of notes){
 const len=Math.min(t+d,bar+16)-Math.max(t,bar)
 if(len<=0)continue
 let index=steps.indexOf((m-base+120)%12)
 match+=Math.sqrt(len)*g*(index<0?-.75:index===0?1.15:.98)
 }
 const choices=paths.map(({score,seq},i)=>({
 score:score+match+(j===0?0:i===k?-1.4:(base-candidates[i].base+12)%12===5?.9:.25),
 seq:[...seq,name]
 }))
 return choices.sort((a,b)=>b.score-a.score)[0]
 })
 }
 n.ch=paths.sort((a,b)=>b.score-a.score)[0].seq
}
function backMelody(n){
 const out=clone(n)
 const v=out.sounds.findLast(x=>x.sung)||out.sounds.findLast(x=>x.mode==='melody')
 if(!v)throw Error('Sing a melody first.')
 if(out.sounds.every(x=>x.sung))melodyHarmony(out,v.notes)
 if(!out.sounds.some(x=>x.mode==='chords'))out.sounds.push(make('rhodes',{gain:.45,shine:.56,feel:.58,pan:-.23,seed:v.seed}))
 if(!out.sounds.some(x=>x.mode==='bass')){
 const notes=out.ch.flatMap((name,i)=>{
 const root=chord(name).root
 return [[16*i,root,6,.87],[16*i+7,root+7,1.4,.48],[16*i+10,root,4,.67]]
 })
 out.sounds.push(make('bass',{notes,gain:.36,feel:.6,seed:v.seed}))
 }
 return check(out)
}
