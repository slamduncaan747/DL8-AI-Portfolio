// Rendered TimGM6mb notes, 24 kHz IMA ADPCM. See Session for credits.
const decoded=new Map()
function sample(bank,key){
 let id=bank+key
 if(decoded.has(id))return decoded.get(id)
 let data=atob(instruments[bank][key]),x=new Float32Array(data.length*2)
 const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767],idx=[-1,-1,-1,-1,2,4,6,8]
 let k=0,p=0
 for(let j=0;j<x.length;j++){
 let v=data.charCodeAt(j>>1)>>(j%2?0:4)&15,h=steps[k],d=(h>>3)+(v&4?h:0)+(v&2?h>>1:0)+(v&1?h>>2:0)
 p=clamp(p+(v&8?-d:d),-32768,32767);k=clamp(k+idx[v&7],0,88);x[j]=p/32768
 }
 decoded.set(id,x);return x
}
function sampled(n,v){
 const drum=['kick','snare','hat'].includes(v.mode),bank=drum?'kit':Object.hasOwn(instruments,v.name)&&v.name!=='kit'?v.name:null
 if(!bank)return null
 let u=15/n.bpm,x=new Float32Array(Math.round(span(n)*u*SR)),anchors=Object.keys(instruments[bank]).map(Number)
 const levels={kick:.72,snare:.61,clap:.36,hats:.225,tambourine:.2,shaker:.18,bass:.395,rhodes:.33,piano:.26,organ:.29,strings:.23,choir:.22,cello:.31,flute:.22,violin:.24,sax:.25,guitar:.36,brass:.21,harp:.33}
 for(let e of score(n,v)){
 let step=Math.round(e.t),off=step%4===2,roll=step%4===3
 let key=drum?({kick:v.live?35:36,snare:v.live&&roll?40:38,clap:39,shaker:70,tambourine:54,hats:off&&step%8===6?46:42}[v.name]||({kick:36,snare:38,hat:42})[v.mode]):anchors.reduce((a,b)=>Math.abs(b-e.m)<Math.abs(a-e.m)?b:a)
 let y=sample(bank,key),jitter=Math.sin(v.seed+step*39.2+e.m*8.1)
 let rate=24000/SR*2**((drum?v.shift+jitter*.14:e.m-key)/12),hold=e.d*u,release=drum?.02:v.mode==='bass'?.058:bank==='piano'?.21:.15
 let start=Math.max(0,Math.round(SR*(e.t*u+(v.mode==='kick'?0:jitter*.004+(v.mode==='snare'?.009:0)))))
 let len=Math.floor((drum?y.length/rate:(hold+release)*SR)),amp=(levels[v.name]||.25)*v.gain*e.g*(1+jitter*.08)*(drum&&roll?.58:v.mode==='hat'&&off?1.17:1)
 let tail=Math.floor(y.length*.88),loop=Math.floor(y.length*.39),overlap=Math.floor(y.length*.14),fade=release*SR,attack=SR*(drum?.001:Math.min(v.attack,.08)),lp=0,bright=clamp(.22+v.shine*.9,.15,1)
 for(let j=0,pos=0;j<len;j++,pos+=rate){
 if(!drum&&pos>=tail)pos-=loop
 let a=pos|0,z=y[a]+((y[a+1]??0)-y[a])*(pos-a)
 if(!drum&&pos>tail-overlap)z+=(y[a-loop]-z)*(pos-tail+overlap)/overlap
 let env=Math.min(1,j/Math.max(1,attack),(len-j)/fade)
 lp+=bright*(z-lp)
 x[(start+j)%x.length]+=lp*amp*env
 }
 }
 if(bank==='organ'){
 let ap=[0,0,0,0],w=TAU/x.length
 for(let j=0;j<x.length;j++){
 let a=.53+.34*Math.sin(j*w*3),z=x[j]
 for(let i=0;i<4;i++){let y=ap[i]-a*z;ap[i]=z+a*y;z=y}
 x[j]=(v.phaser?.78*x[j]+.52*z:x[j])*(1+(v.rotary?.19:0)*Math.sin(w*j*Math.round(x.length/SR*5.4)))
 }}
 return x
}
function master(n){
 const N=Math.round(span(n)*15/n.bpm*SR),L=new Float32Array(N),R=new Float32Array(N),send=new Float32Array(N),duck=new Float32Array(N),next=new Map()
 for(let v of n.sounds)if(v.mode==='kick')for(let e of score(n,v)){
 let a=Math.round(e.t*15/n.bpm*SR)
 for(let i=0;i<SR*.21;i++)duck[(a+i)%N]=.21*(1-i/(SR*.21))**2
 }
 for(let v of n.sounds){
 if(v.muted)continue
 let id=JSON.stringify([n.ch,n.bpm,n.swing,n.room,n.style,{...v,audio:null}])
 let part=mem.get(id)||render(n,v);next.set(id,part)
 let pan=v.pan??(({rhodes:-.22,piano:-.19,guitar:.29,harp:-.27,strings:.23,hats:.23,tambourine:-.38,shaker:-.23,arp:.34,flute:.15})[v.name]||0)
 let left=Math.sqrt(1-pan),right=Math.sqrt(1+pan),dry=v.mode==='bass'||v.mode==='kick',swirl=v.rotary&&programFor(v)===17,step=TAU*Math.round(N/SR*5.1)/N
 for(let j=0;j<N;j++){
 let a=part[j]*(dry?1:1-duck[j]),b=part.right?part.right[j]*(dry?1:1-duck[j]):a,motion=swirl?.3*Math.sin(j*step):0
 L[j]+=a*(left-motion);R[j]+=b*(right+motion)
 if(!dry)send[j]+=(a+b)*.5*(v.mode==='hat'?.32:1)
 }
 }
 mem=next
 for(let d of [953,1201,1451,1733,1999,2221]){
 let b=d%4===1?L:R,wet=new Float32Array(d),z=0
 for(let j=0;j<2*N;j++){let i=j%d;z+=.53*(wet[i]-z);wet[i]=send[j%N]+z*.72;if(j>=N)b[j-N]+=z*n.room*.24}
 }
 let env=0,peak=.001,sum=0
 for(let j=0;j<N;j++){
 let p=Math.max(Math.abs(L[j]),Math.abs(R[j]))
 env+=(p-env)*(p>env?.035:.00045)
 let level=1/Math.max(1,1+(env-.38)*1.3)
 L[j]*=level;R[j]*=level;peak=Math.max(peak,Math.abs(L[j]),Math.abs(R[j]));sum+=L[j]**2+R[j]**2
 }
 let gain=Math.min(2.2,1.28/peak,.163/Math.sqrt(sum/(2*N)))
 for(let j=0;j<N;j++){L[j]=.985*Math.tanh(L[j]*gain);R[j]=.985*Math.tanh(R[j]*gain)}
 L.right=R;return L
}
