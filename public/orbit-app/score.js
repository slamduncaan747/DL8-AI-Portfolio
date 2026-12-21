const palettes=[
 ['Disco',122,'organ bass piano kick snare hats',/disco|funk/],
 ['Jazz',92,'rhodes bass sax hats snare',/jazz|swing|bossa/],
 ['Lo-fi',82,'rhodes bass kick snare hats vinyl',/lo[ -]?fi|study|chill|coffee/],
 ['Trap',142,'bells sub kick snare hats',/trap|drill/],
 ['Hip hop',94,'piano sub kick snare hats',/hip[ -]?hop|rap|boom bap/],
 ['Techno',135,'kick hats sub arp synth',/techno|rave/],
 ['House',124,'kick hats clap bass piano',/house|dance|club/],
 ['Cinema',76,'strings cello brass thunder',/cinema|epic|battle|dramatic|film|orchestral/],
 ['Ambient',72,'pad bells wind',/ambient|dream|ethereal|float|space|meditat|calm|sleep/],
 ['Soul',96,'rhodes bass guitar snare kick',/soul|r&b/],
 ['Acoustic',98,'guitar cello flute',/acoustic|folk|forest/],
 ['Rock',128,'guitar bass kick snare hats',/rock|punk/],
 ['Pop',110,'piano bass kick snare lead',/pop/]]
const aliases={'trumpets':'trumpet','muted trumpets':'muted trumpet','trombones':'trombone','tubas':'tuba','french horns':'french horn','horn':'french horn','horns':'brass','horn section':'brass','brass instruments':'brass','brass ensemble':'brass','trumpet section':'brass','violins':'strings','cellos':'cello','violin section':'strings','cello section':'cello','spiccato strings':'spiccato violins','concert kick':'concert bass drum','orchestral snare':'concert snare','solo violin':'violin','bassline':'bass','bass line':'bass','chords':'synth','chord':'synth','harmony':'synth','arpeggiator':'arp','arpeggio':'arp','melody':'lead','hook':'lead','saxophone':'sax','keys':'piano','electric piano':'rhodes','salamander grand piano':'piano','hi hats':'hats','hi-hats':'hats','hi hat':'hats','hi-hat':'hats','kick drum':'kick','snare drum':'snare','pads':'pad','waves':'ocean','rainfall':'rain','synthesizer':'synth','vocals':'voice','vocal':'voice','808':'sub','drum':'drums','beat':'drums','percussion':'drums','piano chords':'piano','synth chords':'synth','organ chords':'organ','string section':'strings','guitar chords':'guitar','church organ':'organ','thunderstorm':'thunder'}
const pattern=new RegExp('\\b('+[...Object.keys(aliases),...Object.keys(patches),'drums','voice'].sort((a,b)=>b.length-a.length).join('|')+')\\b','g')
const clone=n=>({...n,ch:[...n.ch],sections:n.sections.map(v=>({...v})),sounds:n.sounds.map(v=>({...v,skip:[...v.skip]}))})
function fit(n,len){
 if(!Number.isInteger(len)||len<1||len>32)throw Error('Choose a length between 1 and 32 bars.')
 let c=n.ch.length?n.ch:harmony(n.key,n.style)
 n.ch=Array.from({length:len},(_,i)=>c[i%c.length])
 if(n.sections.reduce((a,b)=>a+b.size,0)!==len)n.sections=[{name:'verse',size:len}]
}
function plan(state,raw){
 let a=normalize(raw).replace(/[.!?]+$/,'').replace(/\b(a|an) (?=chord|synth|melody|bass|piano|groove|beat|chorus|bridge|new |verse|lead|live|track|song)/g,'')
 if(/^(start over|reset|clear everything|silence|new song|start from scratch)$/.test(a))return empty()
 let n=/start over|start fresh|from scratch|new song/.test(a)?empty():clone(state),fresh=!n.sounds.length
 if(/leslie|lesley|rotary|phaser|phasing/.test(a)&&!/change .*to .*organ|replace .*with .*organ/.test(a)){
 let organ=n.sounds.findLast(v=>programFor(v)===17)
 if(organ&&(!/organ/.test(a)||/remove .*from|turn .*off|without|disable/.test(a))){organFX(organ,a);return n}
 }
 let vibe=palettes.find(p=>p[3].test(a)),tempo=a.match(/(\d{2,3})\s*(?:bpm|beats per minute)|tempo (?:to )?(\d+)/),key=a.match(/\b(?:in|key of|transpose to) ([a-g][#b]?m?)\b/),bars=a.match(/(\d+) bars?\b/)
 let words=[...a.matchAll(pattern)],genre=vibe||palettes.at(-1),choose=names=>names.split(' ').forEach(name=>{if(!n.sounds.some(v=>v.name===name))n.sounds.push(make(name))})
 let progression=a.match(/(?:^|\s)([a-g][#b]?(?:maj[79]|m[79]?|7|9|sus4|dim)?(?:[,\s|-]+(?:(?:for )?\d+ bars?[, ]*)?(?:(?:into|to|then|and) )?[a-g][#b]?(?:maj[79]|m[79]?|7|9|sus4|dim)?\b)+)/)
 if(vibe&&!(a.includes('house piano')&&!fresh)||!n.style)n.style=genre[0]
 if(fresh&&!n.ch.length){n.bpm=genre[1];n.key=/minor|dark|sad|night|moody|disco|trap/.test(a)?'Dm':'C'}
 if(key&&key[1]==='a'&&/\bin a (?!major|minor|at |with |and )/.test(a))key=null
 if(key)n.key=key[1][0].toUpperCase()+key[1].slice(1)
 if(tempo)n.bpm=clamp(+(tempo[1]||tempo[2]),60,180)
 if(/slower|faster|speed up|slow .*down/.test(a))n.bpm=clamp(n.bpm+(/slower|slow .*down/.test(a)?-1:1)*+(a.match(/by (\d+)/)?.[1]||8),60,180)
 if(!n.ch.length||key||/reharmonize|new chords|jazzier/.test(a)){
 let len=n.ch.length||4;n.ch=harmony(n.key,n.style,/lush|jazzier/.test(a));fit(n,len)}
 if(progression){n.ch=readProgression(progression[1]);n.key=n.ch[0];fit(n,n.ch.length);if(!n.sounds.some(v=>v.mode==='chords'))choose('synth')}
 let section=a.match(/\b(intro|verse|chorus|bridge|outro|breakdown)\b/)?.[1]
 let range=null
 if(section&&!fresh){
 let sec=n.sections.find(x=>x.name===section)
 if(!sec&&/add|write|create|append|build/.test(a)){
 let start=n.ch.length,size=+(bars?.[1]||4);if(start+size>32)throw Error('That would exceed 32 bars.')
 n.sections.push({name:section,size});fit(n,start+size);range=[start,start+size]
 if(section==='chorus'){let v=make('lead',{skip:Array.from({length:start},(_,i)=>i)});n.sounds.push(v);n.focus=v.name}
 }else if(sec){let start=n.sections.slice(0,n.sections.indexOf(sec)).reduce((a,v)=>a+v.size,0);range=[start,start+sec.size]}
 else throw Error('Try “add a '+section+'” first.')
 }else if(bars&&!progression)fit(n,+bars[1])
 let single=a.match(/bar (\d+) (?:to )?([a-g][#b]?(?:maj[79]|m[79]?|7|9|sus4|dim)?)\b/)
 if(single){let j=+single[1]-1;if(!n.ch[j])throw Error('That bar is outside the song.');n.ch[j]=single[2][0].toUpperCase()+single[2].slice(1)}
 let build=/\b(song|beat|groove|soundtrack|track|jam|instrumental|music|backing|soundscape)\b/.test(a)
 if((fresh&&!progression&&(build||vibe&&!words.length||/surprise|anything|something|moody|beautiful|sad|happy|sunset|city|night|romantic|upbeat/.test(a)))||/turn .*into|switch .*style/.test(a)){
 if(!vibe&&/night|moody|sad|romantic/.test(a))genre=palettes[2]
 if(/surprise|anything/.test(a))genre=palettes[Math.floor(Math.random()*palettes.length)]
 n.style=genre[0];choose(genre[2])
 }
 if(fresh&&/full song|complete song/.test(a)){
 n.sections=['intro','verse','chorus','bridge','chorus','outro'].map(name=>({name,size:4}));fit(n,24);choose('lead')
 for(let v of n.sounds)for(let j=0;j<24;j++)if(v.mode==='melody'?![2,4].includes(j>>2):['kick','snare','hat'].includes(v.mode)&&(j<4||j>=20))v.skip.push(j)
 }
 if(/swing|shuffle/.test(a))n.swing=.43
 if(/dream|space|reverb|lush|distant|ambient|echo|cinema/.test(a))n.room=.95
 if(/dry|no reverb/.test(a))n.room=0
 if(/more energy|bigger|fuller|build it up/.test(a))choose('bass kick hats arp')
 if(/strip .*back|minimal|sparse/.test(a))n.sounds=n.sounds.slice(0,2)
 if(/only|just |nothing but/.test(a)&&words.length&&!range&&!/remove|mute\b/.test(a))n.sounds=n.sounds.filter(v=>words.some(m=>(aliases[m[0]]||m[0])===v.name))
 let seen=new Set()
 for(let m of words){
 let name=aliases[m[0]]||m[0],prefix=a.slice(0,m.index),off=/\b(remove|lose|mute|delete|without|drop|cut|take out|no)\b[^,]*(?<!add )$/.test(prefix.split(/\b(?:and add|bring|put|then)\b/).at(-1))
 if(name==='voice'&&!n.sounds.some(v=>v.mode==='voice'))throw Error('Say “record vocals” to sing a take first.')
 if(name==='drums'&&m[0]==='beat'&&vibe&&build)continue
 let names=name==='drums'?(off?['kick','snare','clap','hats']:['kick','snare','hats']):[name]
 for(let w of names){
 if(seen.has(w))continue;seen.add(w)
 let match=v=>v.name===w||w==='lead'&&v.mode==='melody'&&m[0]==='melody'||w==='synth'&&m[0]==='chords'&&v.mode==='chords'
 let found=n.sounds.filter(match)
 if(off){
 if(range)for(let v of found)for(let j=range[0];j<range[1];j++)v.skip.push(j)
 else n.sounds=n.sounds.filter(v=>!match(v))
 continue
 }
 if(!found.length&&/quieter|louder|remove|mute\b/.test(a)&&!off&&!/add|bring/.test(a))continue
 if(!found.length||/another|second|double up/.test(prefix)){
 let previous=n.sounds.findLast(v=>v.name===n.focus),v=make(w)
 let swap=/change|replace|instead|switch|turn .*into/.test(a)||/^(organ|synth|piano)$/.test(a)
 let old=swap&&n.sounds.findLast(x=>x.mode===v.mode) || (swap&&/it |that /.test(a)&&previous)
 if(old){v.notes=old.notes;v.skip=old.skip;v.gain=old.gain;n.sounds.splice(n.sounds.indexOf(old),1,v)}
 else n.sounds.push(v)
 if(range&&!old)v.skip=n.ch.map((_,j)=>j).filter(j=>j<range[0]||j>=range[1])
 found=[v]
 }
 for(let v of found){if(range)v.skip=v.skip.filter(j=>j<range[0]||j>=range[1]);if(/live|funky|groov/.test(a))v.live=true}
 n.focus=found.at(-1).name
 }
 }
 if(fresh&&key&&!n.sounds.length)choose('piano')
 if(/^(?:play |hold |give me )?(?:a )?(?:single )?(?:note )?[a-g][#b]?$/.test(a)){
 let token=a.split(' ').at(-1);n.ch.fill(token[0].toUpperCase()+token.slice(1));n.sounds.push(make('piano',{notes:[[0,noteNum(token+'4'),8,1]]}));n.focus='piano'
 }
 let chosen=n.sounds.filter(v=>seen.size?seen.has(v.name):/\bit\b|that|octave|more live/.test(a)?v.name===n.focus:true)
 if(!seen.size&&/\bit\b|that/.test(a))chosen=chosen.slice(-1)
 for(let v of chosen){
 organFX(v,a)
 if(/house[ -]?y? piano/.test(a)&&v.mode==='chords'){v.house=true;v.pedal=.1;v.feel=.52;v.shine=.82}
 if(v.mode==='arp'&&/spark|shimmer|twinkl/.test(a)){v.sparkle=true;v.program=10;v.shine=1;v.gain=.5}
 if(/warmer|darker|mellow|soften/.test(a))v.shine*=.5
 if(/brighter|shimmer/.test(a))v.shine=1
 if(/slower|faster/.test(a))continue
 if(/louder|quieter|softer|turn .*down|turn .*up/.test(a))v.gain=clamp(v.gain*(/quieter|softer|down/.test(a)?.68:1.3),.04,1.3)
 if(/lower|higher|octave|semitone|female/.test(a))v.shift=clamp(v.shift+(/lower|down/.test(a)?-1:1)*Number(a.match(/(\d+) semitone/)?.[1]||(/female/.test(a)?5:12)),-24,24)
 if(/live|funky/.test(a))v.live=true
 if(/busier|faster notes|denser/.test(a))v.density=2
 if(/simpler|sparse/.test(a))v.density=.5
 if(/rewrite|different|variation|new melody/.test(a)){v.seed=Math.floor(Math.random()*1e5);delete v.notes}
 }
 let notes=a.match(/\b[a-g][#b]?[1-7]\b/g)
 if(notes?.length&&!progression&&!/\b(?:chord|chords|progression)\b/.test(a)){if(!chosen.length){choose('lead');chosen=[n.sounds.at(-1)]}let base=(+(a.match(/bar (\d+)/)?.[1]||1)-1)*16;chosen.at(-1).notes=notes.map((v,i)=>[base+i*16/notes.length,noteNum(v),16/notes.length,.85])}
 if(/musyng kite|fluidr3|fluid r3|salamander/.test(a))for(let v of chosen)if(programFor(v)>=0)v.library=a.includes('kite')?'kite':a.includes('salamander')?'grand':'fluid'
 if(!n.sounds.some(v=>v.name===n.focus))n.focus=n.sounds.at(-1)?.name||''
 if(!n.sounds.length&&fresh&&!tempo&&!key&&!bars)throw Error('Give me a sound or mood to begin with. Try “soft rain with distant piano”.')
 return n
}
