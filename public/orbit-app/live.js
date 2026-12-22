// The AudioContext owns time. UI timers only replenish a rolling queue of dated notes.
let live=null
// Which General MIDI programs hold for as long as they are played, and which ring after they are struck.
const holds=p=>p>=16&&p<=23||p>=40&&p<=44||p>=48&&p<=54||p>=56&&p<=95
const rings=p=>p>=8&&p<=15||p===24||p===25||p===45||p===46
// These fade naturally, but their recordings stop after about three seconds.
const fades=p=>p===4||p===5||p>=32&&p<=39
const steadied=new WeakMap()
// Recordings end; bows and breath do not. Loop the steady middle of the take with a baked crossfade.
function steady(left,right,rate,level=false){
 if(steadied.has(left))return steadied.get(left)
 const size=Math.max(64,Math.round(rate*.05)),levels=[]
 for(let i=0;i+size<=left.length;i+=size){let e=0;for(let j=i;j<i+size;j+=4)e+=left[j]**2;levels.push(Math.sqrt(e/size*4))}
 const loud=levels.slice().sort((a,b)=>b-a)[Math.floor(levels.length*.2)]||0
 const first=levels.findIndex(x=>x>=loud*.6),last=levels.findLastIndex(x=>x>=loud*.45)
 let out=null
 if(last-first>=6){
 const from=Math.round((first+(last-first)*.3)*size),to=Math.round((first+(last-first)*.92)*size),fade=Math.min(from,Math.round((to-from)*.4),Math.round(rate*.3))
 // Level the loop of a fading sound, then let the envelope carry the fade at the same pace.
 const at=i=>levels[Math.min(levels.length-1,Math.floor(i/size))]||.0001,drop=level?clamp(at(from)/at(to-size),1,30):1
 const bake=x=>{
 const y=x.slice(0,to)
 if(drop>1){x=x.slice();for(let i=from;i<to;i++)y[i]=x[i]=x[i]*drop**((i-from)/(to-from))}
 for(let i=0;i<fade;i++){const q=(i+1)/fade*Math.PI/2;y[to-fade+i]=x[to-fade+i]*Math.cos(q)+x[from-fade+i]*Math.sin(q)}
 return y
 }
 out={fall:20*Math.log10(drop)*rate/(to-from),left:bake(left),right:right&&bake(right),loop:[from,to]}
 }
 steadied.set(left,out);return out
}
function makeLive(ctx,offline=false){
 const compressor=ctx.createDynamicsCompressor(),analyser=ctx.createAnalyser()
 compressor.threshold.value=-14;compressor.knee.value=12;compressor.ratio.value=4
 compressor.attack.value=.004;compressor.release.value=.16
 analyser.fftSize=1024
 const trimFor=v=>v.muted||!offline&&typeof solos!=='undefined'&&solos.size&&!solos.has(v.name)?0:1
 // The analyser hears the song at full level; only the way out to the speakers is lowered while recording.
 const out=ctx.createGain()
 compressor.connect(analyser).connect(out);out.connect(ctx.destination)
 const room=ctx.createConvolver(),impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*1.55),ctx.sampleRate)
 for(let c=0;c<2;c++){
 let data=impulse.getChannelData(c),seed=31+c
 for(let j=0;j<data.length;j++){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 data[j]=j<ctx.sampleRate*.019?0:(seed/2147483648-1)*(1-j/data.length)**3
 }}
 room.buffer=impulse;room.connect(compressor)
 const buffers=new WeakMap(),scope=new Float32Array(1024)
 function buffer(left,right,rate){
 if(buffers.has(left))return buffers.get(left)
 const b=ctx.createBuffer(right?2:1,left.length,rate)
 b.copyToChannel(left,0);if(right)b.copyToChannel(right,1)
 buffers.set(left,b);return b
 }
 function channel(v,n,level=1){
 const gain=ctx.createGain(),pan=ctx.createStereoPanner(),send=ctx.createGain()
 const key=v.timbre||v.name
 const trim=ctx.createGain()
 trim.gain.value=level;trim.connect(gain)
 gain.gain.value=v.gain
 pan.pan.value=v.pan??({piano:-.16,guitar:.22,strings:-.2,hats:.24,tambourine:-.36,arp:.3,rhodes:-.22}[key]||0)
 send.gain.value=['kick','bass'].includes(v.mode)?0:n.room*(v.mode==='hat'?.42:.87)
 gain.connect(pan);pan.connect(compressor);pan.connect(send).connect(room)
 if(n.balanced&&['chords','arp','pluck','melody'].includes(v.mode)){
 const highpass=ctx.createBiquadFilter()
 highpass.type='highpass';highpass.frequency.value=v.mode==='arp'?170:95
 gain.disconnect(pan);gain.connect(highpass).connect(pan)
 }
 const oscillators=[]
 if(v.echo){
 for(let i=1;i<=3;i++){
 const delay=ctx.createDelay(8),tap=ctx.createGain(),side=ctx.createStereoPanner()
 delay.delayTime.value=i*(v.echoBeats??.75)*60/n.bpm
 tap.gain.value=v.echo*.46**(i-1);side.pan.value=i%2?-.52:.52
 gain.connect(delay).connect(tap).connect(side).connect(compressor)
 }
 }
 const wave=v.harmonics?ctx.createPeriodicWave(new Float32Array(v.harmonics.length+1),Float32Array.from([0,...v.harmonics])):null
 function modulate(param,hz,amount){
 let osc=ctx.createOscillator(),depth=ctx.createGain()
 osc.frequency.value=hz;depth.gain.value=amount
 osc.connect(depth).connect(param);osc.start();oscillators.push(osc)
 }
 if(v.rotary){modulate(pan.pan,5.2,.31);modulate(gain.gain,5.2,v.gain*.12)}
 if(v.phaser){
 let last=gain
 for(let j=0;j<4;j++){
 const f=ctx.createBiquadFilter();f.type='allpass';f.frequency.value=520+j*210
 modulate(f.frequency,.39,380);last.connect(f);last=f
 }
 const wet=ctx.createGain();wet.gain.value=.52;last.connect(wet).connect(pan)
 }
 return {gain:trim,wave,close(at){
 gain.gain.cancelScheduledValues(at);gain.gain.setTargetAtTime(0,at,.045)
 for(let osc of oscillators)osc.stop(at+.26)
 }}
 }
 function sources(v,e){
 const lib=sourceFor(v),parts=instrumentParts(v,e)
 const keep=(left,right,rate,loop)=>{
 const p=programFor(v),held=(holds(p)||fades(p))&&!v.oneShot&&steady(left,right,rate,fades(p))
 return held?{buffer:buffer(held.left,held.right,rate),loop:held.loop,fall:held.fall}:{buffer:buffer(left,right,rate),loop}
 }
 if(parts?.[0])return parts.map(p=>({
 ...(p.loop?{buffer:buffer(p.left,p.right,p.rate),loop:p.loop}:keep(p.left,p.right,p.rate,null)),rate:v.oneShot?1:2**((e.m-p.root)/12),
 delay:p.delay||0,pan:p.pan||0,
 level:p.scale*(isBrass(v)?.32:v.mode==='chords'?.32:v.mode==='bass'?.43:.29)/Math.sqrt(parts.length),
 hit:v.oneShot||lib==='concert'&&/^(concert |spiccato)/.test(concertName(v))
 }))
 const drum=['kick','hat','snare'].includes(v.mode)
 const bank=drum?'kit':v.name
 if(Object.hasOwn(instruments,bank)){
 const anchors=Object.keys(instruments[bank]).map(Number)
 const percussion={kick:v.live?35:36,snare:v.live&&e.g<.6?40:38,clap:39,hats:e.t%8>=5.9?46:42,tambourine:54,shaker:70}
 const pitch=drum?percussion[v.name]||e.m:e.m
 const anchor=anchors.reduce((a,b)=>Math.abs(pitch-a)<=Math.abs(pitch-b)?a:b)
 const data=sample(bank,anchor)
 return [{...(drum?{buffer:buffer(data,null,24000),loop:null}:keep(data,null,24000,[data.length*.49,data.length*.88])),rate:2**((drum?v.shift+Math.sin(v.seed+e.t*7)*.095:e.m-anchor)/12),
 level:({kick:.86,snare:.62,hat:.21,bass:.48,chords:.31}[v.mode]||.32),
 hit:drum}]
 }
 return null
 }
 function sound(track,e,at,hold,age=0){
 const {v,bus}=track
 if(!v.gain||!e.g||hold<=0)return
 const variation=Math.sin(v.seed+e.t*7.8+e.m*.86)
 let parts=track.long?[{buffer:track.long,level:1,rate:1}]:bus.wave?null:sources(v,e)
 const bass=v.mode==='bass',percussion=['kick','snare','hat'].includes(v.mode)
 const synth=!parts
 if(synth)parts=[{detune:0,level:bass?.26:.135},{detune:v.detune??(bass?-1200:5.5),level:bass?.09:.069}]
 const program=percussion||track.long?-1:programFor(v),ringing=rings(program)&&v.release==null&&!v.gate
 // Struck and plucked strings keep vibrating after the finger moves on.
 if(ringing)hold=Math.max(hold,Math.min(.9,hold+.55))
 const shape=brassShape(v,e,hold),onset=at
 for(const part of parts){
 at=onset+(part.delay||0)
 const env=ctx.createGain(),filter=ctx.createBiquadFilter()
 let source,offset=0
 if(part.buffer){
 source=ctx.createBufferSource();source.buffer=part.buffer
 source.playbackRate.value=part.rate
 if(part.loop&&(shape||hold>part.buffer.duration*.87/part.rate)){
 source.loop=true;source.loopStart=part.loop[0]/part.buffer.sampleRate;source.loopEnd=part.loop[1]/part.buffer.sampleRate
 }
 if(part.hit)hold=part.buffer.duration/part.rate
 if(track.long)offset=age
 if(offset>=part.buffer.duration)continue
 }else{
 source=ctx.createOscillator()
 source.type=bass?'triangle':v.mode==='pluck'?'triangle':part.detune?'sine':'sawtooth'
 if(bus.wave)source.setPeriodicWave(bus.wave)
 source.frequency.value=440*2**((e.m-69)/12);source.detune.value=part.detune
 }
 if(shape){
 source.detune.setValueAtTime(shape.scoop,at)
 source.detune.linearRampToValueAtTime(0,at+Math.min(.08,hold*.42))
 if(hold>.28){
 const depth=ctx.createGain(),lfo=ctx.createOscillator()
 lfo.frequency.value=shape.hz;depth.gain.setValueAtTime(0,at+.14)
 depth.gain.linearRampToValueAtTime(shape.vibrato,at+Math.min(.56,hold))
 lfo.connect(depth).connect(source.detune);lfo.start(at);lfo.stop(at+hold+shape.release*2)
 }
 }else if(v.sung&&hold>.27){
 const depth=ctx.createGain(),lfo=ctx.createOscillator()
 lfo.frequency.value=4.85+variation*.32
 depth.gain.setValueAtTime(0,at);depth.gain.linearRampToValueAtTime(10,at+Math.min(.48,hold))
 lfo.connect(depth).connect(source.detune);lfo.start(at);lfo.stop(at+hold+.56)
 }
 const tail=shape?.release??v.release??(track.long?.005:percussion?.025:bass?.12:ringing?.6:program>=0&&program<8?.45:v.mode==='chords'?.4:.28)
 const attack=shape?.attack??Math.min(hold*.45,track.long?.003:percussion?.001:Math.max(.002,v.attack))
 const amp=part.level*e.g*(1+variation*.035)
 const end=at+hold
 env.gain.setValueAtTime(0,at);env.gain.linearRampToValueAtTime(amp*(shape?.accent??1),at+attack)
 if(shape&&hold>.18){env.gain.linearRampToValueAtTime(amp*shape.body,at+Math.min(hold*.4,.11));env.gain.linearRampToValueAtTime(amp*(shape.body+shape.swell),at+hold*.71)}
 const decay=shape?shape.body:synth?Math.max(.05,Math.exp(-hold*v.decay)):part.fall?10**(-Math.min(36,part.fall*.6*hold)/20):program>=0&&program<8||program>=24&&program<=28?10**(Math.min(9,hold*4.5)/20):1
 env.gain.exponentialRampToValueAtTime(Math.max(.00001,amp*decay),end)
 // An even fade the ear can follow, instead of a drop that is silent within a few milliseconds.
 env.gain.setTargetAtTime(0,end,tail/3)
 const over=end+tail*(percussion||track.long?1:2)
 filter.type='lowpass'
 let cutoff=track.long?20000:clamp((synth?7800:17500)*(.12+v.shine)*(.52+e.g*.66),320,20000)
 filter.frequency.setValueAtTime(shape?.cutoff??cutoff,at)
 filter.frequency.exponentialRampToValueAtTime(shape?.settle??Math.max(220,cutoff*(synth?.31:.84)),at+Math.min(.29,hold))
 source.connect(filter).connect(env)
 if(part.pan){let stereo=ctx.createStereoPanner();stereo.pan.value=part.pan;env.connect(stereo).connect(bus.gain)}
 else env.connect(bus.gain)
 if(part.buffer)source.start(at,offset);else source.start(at)
 source.stop(over+.01)
 const entry={source,end:over,at}
 track.active.add(entry);source.onended=()=>track.active.delete(entry)
 }
 }
 let current=null,next=null,timer=null
 function retire(track,at){
 track.bus.close(at)
 for(const job of track.active)if(job.end>at)job.source.stop(Math.min(job.end+.01,at+.26))
 }
 function promote(){
 if(next&&ctx.currentTime>=next.start){
 current=next;next=null
 if(!offline)origin=current.origin
 }
 }
 function pump(){
 promote()
 const now=ctx.currentTime
 for(const seg of [current,next]){
 if(!seg)continue
 const from=offline?seg.cursor:Math.max(seg.cursor,now+.002),to=offline?seg.start+seg.duration:Math.min(now+.24,seg===current&&next?next.start:Infinity)
 if(from>=to)continue
 for(const track of seg.tracks){
 for(const e of track.events){
 const first=seg.origin+e.t*seg.unit
 let time=first+Math.ceil((from-first-1e-7)/seg.duration)*seg.duration
 if(time<to-1e-7&&time>=from-1e-7)sound(track,e,time,e.d*seg.unit)
 }
 }
 seg.cursor=to
 }
 }
 function stop(){
 const now=ctx.currentTime
 for(let tr of new Set([...(current?.tracks||[]),...(next?.tracks||[])]))retire(tr,now)
 clearInterval(timer);timer=null;next=current=null
 }
 function queue(n,resume){
 promote()
 // Keep unchanged voices sounding across an edit. The new score takes effect
 // after the already scheduled window, at a precise musical boundary.
 const unit=15/n.bpm,duration=span(n)*unit
 const prepared=n.sounds.map(part=>{
 let v=part.timbre?{...part,name:part.timbre}:part
 const events=score(n,v)
 let long
 if(v.mode==='texture'||v.mode==='voice'){
 long=buffer(render(n,{...v,gain:1}),null,SR);events.push({t:0,d:span(n),m:60,g:1})
 }
 return {v,events,long,id:JSON.stringify([n.bpm,n.ch.length,n.room,{...v,audio:null,muted:undefined},events]),name:part.name,trim:trimFor(part)}
 })
 const now=ctx.currentTime
 let start=offline?0:now+.045,position=resume||0
 if(current){
 let grid=Number($('quantize').value??4)
 const safe=grid?Math.max(now+.035,current.cursor):now+.035
 position=(safe-current.origin)/current.unit
 if(grid>0)position=Math.ceil((position-1e-6)/grid)*grid
 start=current.origin+position*current.unit
 position%=span(n)
 }
 if(next){
 // Multiple requests before a boundary replace the pending edit at that boundary.
 start=Math.max(next.start,now+.025);position=((start-current.origin)/current.unit)%span(n)
 for(let tr of next.tracks)if(!current.tracks.includes(tr))retire(tr,now)
 }
 const available=next||(current&&start<current.cursor-1e-6)?[]:[...(current?.tracks||[])]
 const tracks=prepared.map(p=>{
 const index=available.findIndex(tr=>tr.id===p.id&&!p.long)
 if(index>=0){
 const kept=available.splice(index,1)[0]
 kept.name=p.name;kept.bus.gain.gain.setTargetAtTime(p.trim,now,.012);return kept
 }
 const tr={...p,bus:channel(p.v,n,p.trim),active:new Set()}
 for(const e of tr.events){
 const age=position-e.t
 if(age>.001&&age<e.d-.01&&!['kick','snare','hat'].includes(tr.v.mode))
 sound(tr,e,start,(e.d-age)*unit,age*unit)
 }
 return tr
 })
 const seg={tracks,n,origin:start-position*unit,start,cursor:start,duration,unit}
 if(current){
 for(const tr of current.tracks)if(!tracks.includes(tr))retire(tr,start)
 next=seg
 }else{current=seg;if(!offline)origin=seg.origin}
 if(!timer&&!offline)timer=setInterval(pump,25)
 pump()
 }
 function read(){
 promote()
 if(!current)return null
 const sec=Math.max(0,ctx.currentTime-current.origin)
 analyser.getFloatTimeDomainData(scope)
 let energy=0;for(let j=0;j<scope.length;j+=8)energy+=scope[j]**2
 return {n:current.n,sec,step:sec/current.unit,pulse:Math.min(1,Math.sqrt(energy/128)*4),pending:!!next}
 }
 // Mixer moves act on sounding tracks right away instead of waiting for the next beat.
 function retrim(n,gains={}){
 for(const seg of [current,next])for(const [i,tr] of (seg?.tracks||[]).entries()){
 const at=n.sounds[i]?.name===tr.name?i:n.sounds.findIndex(v=>v.name===tr.name)
 if(at<0)continue
 const ratio=gains[at]==null?1:tr.v.gain?gains[at]/tr.v.gain:0
 tr.bus.gain.gain.setTargetAtTime(trimFor(n.sounds[at])*ratio,ctx.currentTime,.012)
 }
 }
 function spectrum(bins){analyser.getByteFrequencyData(bins);return bins}
 function tapStream(){const out=ctx.createMediaStreamDestination();analyser.connect(out);return {stream:out.stream,close(){analyser.disconnect(out)}}}
 function duck(level){out.gain.setTargetAtTime?.(level,ctx.currentTime,.12)}
 // One note on its own, over whatever is playing. A new one replaces the last.
 let tapped=null
 function tap(part,n,midi,velocity=.8,seconds=.5){
 const now=ctx.currentTime+.004,v=part.timbre?{...part,name:part.timbre,echo:0}:part
 if(tapped)retire(tapped,now)
 tapped={v,bus:channel(v,n),active:new Set()}
 sound(tapped,{t:0,m:midi,g:velocity,d:seconds*n.bpm/15},now,seconds)
 }
 return {tap,queue,stop,read,pump,retrim,spectrum,tapStream,duck,output:analyser}
}

async function liveBounce(n){
 const duration=span(n)*15/n.bpm
 const context=new OfflineAudioContext(2,Math.round(duration*SR),SR)
 makeLive(context,true).queue(n,0)
 const result=await context.startRendering()
 const left=result.getChannelData(0),right=result.getChannelData(1)
 let peak=.001
 for(let j=0;j<left.length;j++)peak=Math.max(peak,Math.abs(left[j]),Math.abs(right[j]))
 const trim=Math.min(1,.98/peak)
 for(let j=0;j<left.length;j++){left[j]*=trim;right[j]*=trim}
 left.right=right;return left
}
