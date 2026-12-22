// Keeps written music coherent: one new instrument per request, and every note fitted to the song's harmony and pulse.
const DRUMS=['kick','snare','hat'],KIT=['kick','snare','hats']
const WHOLE_BAND=/\b(?:full|whole|entire|complete|finished)\b[^.]{0,20}\b(?:song|band|track|arrangement|beat|orchestra|production)\b|\ball at once\b/i
const REVISION=/\b(?:chang|replac|swap|instead|rewrit|remix|reharmon|tempo|bpm|faster|slower|chord|progression|transpos|key|longer|shorter|bars?\b|section|verse|chorus|bridge|switch|turn|make|remove|without|new song|start (?:over|fresh)|from scratch)/i
const ANEW=/\b(?:new (?:song|idea)|start (?:over|fresh|again)|from scratch|something (?:else|completely different))\b/i
const OUTSIDE=/\b(?:atonal|dissonan\w*|chromatic\w*|clashing|out of key|outside the key|microtonal|noise)\b/i
const NEXT=/^(?:(?:ok(?:ay)? |and )?(?:next|keep going|go on|continue|build it|build on (?:it|this))|(?:add|give me|bring in) (?:something|anything|more|another|one more|a layer|another (?:one|layer|part|instrument|sound)|(?:the )?next (?:one|part|instrument|layer)))$/

// Instruments the person asked for by name that the song does not have yet. A drum kit counts as one request.
function namedParts(raw,base){
 const out=new Set()
 for(const [word] of normalize(raw).matchAll(pattern)){
 const name=aliases[word]||word
 if(name==='voice'||/^(?:chords?|harmony|melody|hook|lead)$/.test(word))continue
 for(const x of name==='drums'?KIT:[name])out.add(x)
 }
 for(const v of base.sounds){out.delete(v.name);out.delete(v.timbre)}
 return out
}
const allowance=(raw,base)=>WHOLE_BAND.test(raw)?8:Math.max(1,namedParts(raw,base).size)

// The scale that explains the chords best. The first chord is a hint, not proof of the key.
function scaleOf(ch){
 const chords=ch.map(chord),first=chords[0]
 let best=null
 for(let root=0;root<12;root++)for(const minor of [false,true]){
 const set=(minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]).map(x=>(x+root)%12)
 let fit=0
 for(const c of chords)c.steps.forEach((x,i)=>{fit+=(set.includes((c.root+x)%12)?1:-1)*(i?1:2)})
 const tonic=c=>c.root%12===root&&(c.steps[1]===3)===minor
 fit+=(tonic(first)?1.5:0)+(tonic(chords.at(-1))?.5:0)
 if(!best||fit>best.fit)best={fit,root,minor,set}
 }
 return best
}
const noteNames=set=>[...set].map(x=>roots[x%12]).join(' ')
function harmonyAt(n,scale,bar){
 const c=chord(n.ch[Math.min(n.ch.length-1,bar)]),tones=c.steps.map(x=>(c.root+x)%12),ninth=(c.root+2)%12
 const altered=tones.filter(x=>!scale.set.includes(x))
 return {root:c.root%12,tones,rich:scale.set.includes(ninth)&&c.steps[2]===7?[...tones,ninth]:tones,
 // Around a borrowed chord tone, leave out the scale notes that would rub against it.
 passing:[...new Set([...scale.set.filter(x=>tones.includes(x)||!altered.some(y=>[1,11].includes((x-y+12)%12))),...tones])]}
}
function nearestTone(m,pool,up=false){
 for(let d=0;d<7;d++)for(const x of up?[m+d,m-d]:[m-d,m+d])if(pool.includes((x%12+12)%12))return x
 return m
}
// Sixteenths, thirty-seconds and eighth triplets survive. Anything else was a slip, so it moves to the grid.
function snapTime(t){
 const whole=Math.round(t),triplet=Math.round(t*.75)/.75,half=Math.round(t*2)/2
 if(Math.abs(t-whole)<=.12)return whole
 if(Math.abs(t-triplet)<=.08)return triplet
 return Math.abs(t-half)<=.12?half:whole
}
const RANGES={bass:[28,50],sub:[26,46],tuba:[28,52],cello:[38,64],trombone:[40,66],'french horn':[46,72]}
const rangeOf=v=>RANGES[v.timbre]||RANGES[v.name]||(v.mode==='bass'?[28,52]:v.mode==='chords'?[48,77]:[57,88])
const middle=rows=>rows.map(r=>r[1]).sort((a,b)=>a-b)[rows.length>>1]
function fitPart(n,v,{pitch=true}={}){
 const N=span(n),drum=DRUMS.includes(v.mode)
 let rows=v.notes.filter(([t])=>t<N).map(([t,m,d,g=.8])=>{t=snapTime(t);return [t>=N?t-1:t,m+v.shift,d,g]}).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 if(pitch&&!drum&&rows.length){
 const scale=scaleOf(n.ch),bars=n.ch.map((_,i)=>harmonyAt(n,scale,i)),[lo,hi]=rangeOf(v),low=hi<=52
 const mid=middle(rows),move=mid<lo?Math.ceil((lo-mid)/12)*12:mid>hi?-Math.ceil((mid-hi)/12)*12:0
 const stack=new Map();for(const [t] of rows)stack.set(t,(stack.get(t)||0)+1)
 let before=null,after=null
 rows=rows.map(([t,m,d,g])=>{
 m+=move
 while(m<lo-10)m+=12
 while(m>hi+10)m-=12
 const bar=t>>4,h=bars[bar],chordal=stack.get(t)>2,at=t%16
 const pool=low&&at<.1?[h.root]:chordal||low&&at%8<.1?h.tones:at%8<.1||d>=4?h.rich:h.passing
 let x=nearestTone(m,pool,before!=null&&m>before)
 // Keep the written contour: two different notes should not collapse into one.
 if(!chordal&&before!=null&&m!==before&&x===after){
 const step=m>before?1:-1
 for(let k=1;k<=5;k++)if(pool.includes(((x+k*step)%12+12)%12)){x+=k*step;break}
 }
 if(!chordal){before=m;after=x}
 // A held note may cross into the next chord only if it belongs there.
 for(let b=bar+1;b*16<t+d&&b<bars.length;b++)if(!bars[b].rich.includes((x%12+12)%12)){d=Math.max(.5,b*16-t);break}
 return [t,x,d,g]
 })
 }
 // Small accidental gaps before the next note become legato. Written rests stay.
 if(!drum){
 const starts=[...new Set(rows.map(r=>r[0]))]
 for(const r of rows){const end=r[0]+r[2],next=Math.min(starts.find(t=>t>r[0]+.01)??N,Math.ceil((end-.01)/16)*16),gap=next-r[0]-r[2];if(gap>0&&gap<=1&&r[2]>=1)r[2]=next-r[0]}
 }
 const seen=new Map()
 for(const r of rows){const id=r[0]+'/'+r[1],old=seen.get(id);if(!old||old[3]<r[3])seen.set(id,r)}
 v.notes=[...seen.values()].map(([t,m,d,g])=>[+t.toFixed(3),clamp(Math.round(m-v.shift),12,120),+Math.max(.01,Math.min(d,N-t)).toFixed(3),g])
 v.fitted=true;v.feel??=.25
}
// A short phrase repeats to fill the song instead of stopping halfway.
function fillSong(v,from,to){
 const rows=v.notes,out=[]
 for(let at=0;at<to;at+=from)for(const [t,m,d,g] of rows)if(t<from&&at+t<to&&out.length<512)out.push([at+t,m,d,g])
 v.notes=out
}
const phraseLength=(v,N)=>{
 const last=Math.max(...v.notes.map(r=>r[0]))
 return [16,32,64,128,256].find(x=>last<x&&N%x===0&&x<=N/2)
}
// Turn a proposal into the next version of the song.
function settle(base,n,raw,{written=true}={}){
 const had=new Map(base.sounds.map(v=>[v.name,v])),named=namedParts(raw,base)
 let added=n.sounds.filter(v=>!had.has(v.name))
 if(added.length&&!WHOLE_BAND.test(raw)){
 const wanted=added.filter(v=>named.has(v.name)||named.has(v.timbre)),limit=written?allowance(raw,base):1
 let keep=written?[...wanted,...added.filter(v=>!wanted.includes(v))].slice(0,limit):wanted
 if(!keep.length)keep=[!base.sounds.length&&!/\b(?:beat|groove|drum)/i.test(raw)&&added.find(v=>v.mode==='chords')||added[0]]
 n={...n,sounds:n.sounds.filter(v=>had.has(v.name)||keep.includes(v))};added=keep
 }
 // Adding an instrument never rewrites what is already playing.
 if(written&&added.length&&base.sounds.length&&!REVISION.test(raw)&&!ANEW.test(raw))n={...clone(base),sounds:[...clone(base).sounds,...added]}
 else n=clone(n)
 const N=span(n),from=span(base),moved=base.sounds.length>0&&JSON.stringify(n.ch)!==JSON.stringify(base.ch),pitch=!OUTSIDE.test(raw)
 n.sounds=n.sounds.map(v=>{
 if(!v.notes?.length||v.sung||['voice','texture'].includes(v.mode))return v
 v={...v,notes:v.notes.map(r=>r.slice())}
 const old=had.get(v.name),same=old&&JSON.stringify(old.notes)===JSON.stringify(v.notes)
 if(same){
 if(!moved)return v
 if(N>from)fillSong(v,from,N)
 fitPart(n,v,{pitch})
 }else if(written){
 const short=!old&&!v.skip.length&&!v.dynamics&&phraseLength(v,N)
 fitPart(n,v,{pitch})
 if(short){fillSong(v,short,N);fitPart(n,v,{pitch})}
 }
 return v
 })
 if(!n.sounds.some(v=>v.name===n.focus)||added.length)n.focus=(added.at(-1)||n.sounds.at(-1))?.name||''
 return check(n)
}
// "Next" without a model: fill the most useful empty role with a part generated from the chords.
function nextPart(n){
 const has=mode=>n.sounds.some(v=>v.mode===mode),slow=/Ambient|Cinema/.test(n.style)
 const order=slow?[['chords','pad'],['arp','bells'],['bass','cello'],['melody','flute']]:[['chords','rhodes'],['bass','bass'],['kick','kick'],['hat','hats'],['snare','snare'],['arp','arp'],['melody','flute']]
 const role=order.find(([mode])=>!has(mode))
 if(!role)throw Error('Every role is covered. Name an instrument to add, or change one you hear.')
 const out=clone(n);if(!out.ch.length)fit(out,4)
 out.sounds.push(make(role[1],{gain:{chords:.6,bass:.7,kick:.66,hat:.32,snare:.46,arp:.36,melody:.5}[role[0]]}));out.focus=role[1]
 return check(out)
}
// What the composer needs to know about this turn. The same limits are enforced in settle().
function turnBrief(base,raw){
 const limit=allowance(raw,base),roles={chords:'harmony',bass:'bass',kick:'drums',snare:'drums',hat:'drums',arp:'pattern',pluck:'pattern',melody:'lead',texture:'texture',voice:'voice'}
 if(!base.sounds.length)return WHOLE_BAND.test(raw)?'The song is empty and a full arrangement was requested. Write up to 8 parts, foundations first.':
 'The song is empty. Set title, bpm and chords for a loop of 4 or 8 bars, then write '+(limit>1?'only the '+limit+' parts requested by name.':'EXACTLY ONE part: the single instrument that best establishes this mood and makes the harmony clear on its own. More instruments will be requested later, one at a time.')
 const scale=scaleOf(base.ch),taken=[...new Set(base.sounds.map(v=>roles[v.mode]))],free=['harmony','bass','drums','pattern','lead'].filter(x=>!taken.includes(x))
 return 'Scale: '+noteNames(scale.set)+'. Chord tones by bar: '+base.ch.map((c,i)=>(i+1)+' '+c+' = '+noteNames(harmonyAt(base,scale,i).tones)).join('; ')+
 '. Roles filled: '+taken.join(', ')+'. Roles open: '+(free.join(', ')||'none, so support or answer an existing part')+
 '. If the request adds something, or is only a mood or image, add '+(limit>1?'at most '+limit+' new parts':'EXACTLY ONE new part')+' and return only that: no bpm, chords, sections or existing parts. If it asks to change what exists, return only the parts it concerns and add nothing.'
}
