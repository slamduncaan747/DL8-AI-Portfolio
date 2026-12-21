// The producer sees measurements and musical notation only. Audio is analyzed locally.
function measurements(samples){
 const right=samples.right||samples
 let sum=0,peak=0,lo=0,hi=0,bass=0,treble=0
 const blocks=[]
 let block=0
 for(let j=0;j<samples.length;j++){
 const l=samples[j],r=right[j],x=(r+l)*.5
 lo+=.021*(x-lo);hi+=.39*(x-hi)
 bass+=lo*lo;treble+=(x-hi)**2
 sum+=(l*l+r*r)/2;block+=(l*l+r*r)/2;peak=Math.max(peak,Math.abs(l),Math.abs(r))
 if((j+1)%4800===0){blocks.push(Math.sqrt(block/4800));block=0}
 }
 const db=x=>+Math.max(-96,20*Math.log10(x||.000001)).toFixed(1)
 let rms=Math.sqrt(sum/Math.max(1,samples.length))
 const active=blocks.filter(x=>x>rms*.15).sort((a,b)=>a-b)
 return {peakDb:db(peak),rmsDb:db(rms),activeDb:db(active[Math.floor(active.length*.75)]||rms),bassPowerPct:Math.round(100*bass/(sum||1)),highPowerPct:Math.round(100*treble/(sum||1))}
}
function arrangementFacts(n){
 const lanes=n.sounds.map(v=>({v,events:rawScore(n,v)}))
 const conflicts=[]
 for(let i=0;i<lanes.length;i++){
 let a=lanes[i]
 if(['kick','hat','snare'].includes(a.v.mode))continue
 for(let b of lanes.slice(i+1)){
 if(!b.events.length||!a.events.length||['kick','hat','snare'].includes(b.v.mode))continue
 let count=0
 for(let x of a.events.slice(0,96))if(b.events.slice(0,96).some(y=>Math.abs(x.m-y.m)<3&&Math.min(y.t+y.d,x.t+x.d)-Math.max(x.t,y.t)>.4))count++
 if(count>=3)conflicts.push([a.v.name,b.v.name,count])
 }}
 return {overlappingRegisters:conflicts.slice(0,6),attacksByBar:n.ch.map((_,i)=>lanes.reduce((c,l)=>c+l.events.filter(e=>e.t>=i*16&&e.t<i*16+16).length,0))}
}
async function mixEvidence(n){
 const facts=arrangementFacts(n)
 if(typeof OfflineAudioContext==='undefined'||!n.sounds.length)return facts
 const part=clone(n)
 if(part.ch.length>12)fit(part,12)
 const samples=await liveBounce(part)
 return {...facts,barsMeasured:part.ch.length,...measurements(samples)}
}
async function balanceSong(n,valid){
 const out=clone(n),levels=[]
 for(let [i,v] of out.sounds.entries()){
 if(!valid())return
 say('Balancing '+(i+1)+' of '+n.sounds.length+' · '+v.name)
 if(!v.gain)continue
 const part={...out,sounds:[v]}
 const loud=measurements(typeof OfflineAudioContext==='function'?await liveBounce(part):render(part,v))
 if(loud.activeDb<-65)continue
 const aim=v.sung?-18:({kick:-18,bass:-20,chords:-24,arp:-27,snare:-22,hat:-30,texture:-33,melody:-20,voice:-19,pluck:-23}[v.mode]??-23)
 const factor=clamp(10**((aim-loud.activeDb)/20),.55,1.5)
 v.gain=+clamp(v.gain*factor,0,1.15).toFixed(3)
 if(v.pan==null)v.pan=({kick:0,bass:0,melody:0,hat:.3,chords:-.22,arp:.29,pluck:-.35}[v.mode]||0)
 levels.push({name:v.name,...loud,gain:v.gain})
 }
 if(!valid())return
 out.balanced=true
 const result=await mixEvidence(out)
 return {out,levels,result}
}
function producerRecall(){
 const snapshots=typeof past==='undefined'?[]:past.slice(-5).map(n=>({title:titles.get(n),chords:n.ch.slice(0,8),sounds:n.sounds.slice(0,8).map(v=>v.name)}))
 return JSON.stringify({earlier:snapshots,preferences:typeof s==='undefined'?[]:s.preferences||[]}).slice(-1500)
}
function harmonizeLead(n,response=false){
 const out=clone(n),v=out.sounds.findLast(x=>x.sung)||out.sounds.findLast(x=>x.mode==='melody')
 if(!v)throw Error('Sing a lead first.')
 const events=rawScore(out,v)
 const notes=events.map(({t,m,d,g})=>{
 const at=response?(t+8)%span(n):t
 const {root,steps}=chord(n.ch[Math.floor(at/16)])
 const candidates=[]
 for(let k=m-9;k<m-1;k++)if(steps.some(i=>(root+i-k+120)%12===0))candidates.push(k)
 const pitch=candidates.sort((a,b)=>Math.abs(a-m+4)-Math.abs(b-m+4))[0]??keyPitch(m-4,n.key)
 return [at,clamp(pitch,18,108),Math.min(64,d*(response?.69:.93)),g*.78]
 }).sort((a,b)=>a[0]-b[0])
 const name=response?'Lead answer':'Lead harmony'
 const part=make(response?'rhodes':'strings',{notes,mode:'melody',program:response?4:48,timbre:response?'rhodes':'strings',name,gain:.52,pan:response?.29:-.25,attack:.028})
 out.sounds=out.sounds.filter(x=>x.name!==name);out.sounds.push(part);out.focus=name
 return check(out)
}
function contextualEdit(n,a){
 if(/^(?:change|switch|turn|make) (?:my |the )?(?:sung )?(?:lead|melody|it) (?:sound like |into |to )?(?:a |an )?(flute|piano|violin|sax|guitar|strings|bells|rhodes|synth)$/.test(a)){
 const v=n.sounds.findLast(x=>x.sung)
 if(v)return compileMusic(n,{parts:[{name:v.name,instrument:a.split(' ').at(-1)}]})
 }
 if(/^(?:build around (?:my |the )?(?:melody|lead|hook)|back (?:my |the )?(?:lead|melody)|add (?:a )?backing(?: track)?|accompany (?:me|the lead))$/.test(a))return backMelody(n)
 if(/^(?:give (?:the |my )?lead (?:a |some )?harmony|harmonize (?:it|the lead|my melody)|add (?:a )?(?:vocal |lead )?harmony)$/.test(a))return harmonizeLead(n)
 if(/^(?:answer (?:the |my )?(?:lead|melody)|add (?:a )?call and response)$/.test(a))return harmonizeLead(n,true)
 let found=a.match(/^(?:bring back|restore|use) (?:the )?(?:earlier|previous|original|old) (.+)$/)
 if(found){
 const key=aliases[found[1]]||found[1],out=clone(n)
 const match=v=>v.name.toLowerCase()===key||v.timbre===key||v.mode===key
 const i=out.sounds.findLastIndex(match)
 for(let old of (a.includes('original')?past:past.slice().reverse())){
 let part=old.sounds.findLast(match)
 if(!part||JSON.stringify(cleanJSON(part))===JSON.stringify(cleanJSON(out.sounds[i]||{})))continue
 if(i<0)out.sounds.push(part);else out.sounds[i]=part
 if(!out.ch.length)fit(out,old.ch.length)
 out.focus=part.name;return check(out)
 }
 throw Error('No earlier version of that part in this history.')
 }
 if(/^(?:remember (?:that )?|always remember )/.test(a)){
 const out=clone(n)
 out.preferences=[...(out.preferences||[]),a.replace(/^(?:always )?remember (?:that )?/,'').slice(0,200)].slice(-8)
 return out
 }
 if(a==='forget preferences')return {...clone(n),preferences:[]}
 if(/^(?:deeper|warm|darker|double|doubled|natural|unprocessed) vocals?$/.test(a)){
 const out=clone(n),v=out.sounds.findLast(p=>p.mode==='voice')
 if(!v)throw Error('Record a vocal first.')
 v.air=false;v.formant=/deeper|warm|darker/.test(a)?-.15:0;v.double=a.startsWith('double')
 return out
 }
}
