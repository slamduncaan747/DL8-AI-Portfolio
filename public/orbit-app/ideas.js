// Suggestions, all playable without a model. First, six written beginnings. Each opens with one instrument, then offers the parts that belong with it, one at a time.
// They play at once and need no model. Rows are [beat, voice, length, loudness]; a voice picks a note from that bar's chord.
const roll=(chords,...bars)=>chords.flatMap((c,b)=>bars[b%bars.length].map(([t,i,d,g])=>[b*4+t,c[i],d,g]))
const worlds=[
 {name:'Slow felt piano',feel:'E minor, 72 bpm',
 song:{title:'Platform',bpm:72,room:.46,swing:.06,style:'Ambient',chords:['Em9','Cmaj7','G','D','Em9','Cmaj7','Am7','B7']},
 parts:[
 {say:'a felt piano',name:'Felt piano',instrument:'piano',gain:.62,pedal:.7,feel:.6,shine:.3,notes:roll([[40,59,62,66,71],[36,59,64,67,74],[43,59,62,67,71],[38,57,62,66,69],[40,59,62,66,71],[36,59,64,67,76],[45,60,64,67,72],[47,57,63,66,71]],
 [[0,0,4,.5],[.5,1,3,.3],[1,2,3,.36],[1.5,3,2.5,.42],[2.5,4,1.5,.56],[3.5,3,.5,.3]],[[0,0,4,.48],[.5,1,3.5,.3],[1,3,3,.38],[2,4,2,.58],[3,2,1,.3]])},
 {say:'a low cello line',name:'Cello',instrument:'cello',mode:'melody',gain:.5,feel:.5,attack:.12,notes:[[0,52,3.5,.55],[4,55,2,.5],[6,52,2,.46],[8,59,3.5,.6],[12,57,2,.55],[14,54,2,.5],[16,55,3.5,.58],[20,52,2,.5],[22,48,2,.46],[24,57,3,.62],[27,55,1,.46],[28,54,2,.56],[30,51,2,.5]]},
 {say:'a sparse vibraphone',name:'Vibraphone',instrument:'vibraphone',mode:'melody',gain:.4,pan:.28,echo:.24,echoBeats:.75,notes:[[2.5,78,.5,.5],[3,83,1,.62],[7,79,1,.5],[10.5,74,.5,.46],[11,79,1,.6],[15,78,1,.48],[18.5,78,.5,.5],[19,83,1,.62],[22.5,79,.5,.46],[23,76,1,.54],[26,79,.5,.46],[26.5,76,1.5,.56],[30,75,2,.52]]},
 {say:'soft brushes',name:'Brushes',instrument:'snare',gain:.2,feel:.6,clips:[{at:0,repeat:8,every:4,notes:[[1,38,.3,.42],[2.5,38,.2,.2],[3,38,.3,.5]]}]},
 {say:'a distant muted trumpet',name:'Muted trumpet',instrument:'muted trumpet',gain:.4,pan:-.22,notes:[[1,71,1,.5],[2,74,1.75,.6],[8.5,74,.5,.45],[9,71,2.5,.56],[17,71,.5,.5],[17.5,74,.5,.55],[18,78,2,.64],[24.5,76,.5,.5],[25,72,2,.6],[28,71,1,.5],[29,69,.5,.44],[30,66,1.75,.5]]}]},
 {name:'Pulsing analog synth',feel:'F♯ minor, 104 bpm',
 song:{title:'Wet Asphalt',bpm:104,room:.3,swing:0,style:'Techno',chords:['F#m9','Dmaj7','A','E','F#m9','Dmaj7','Bm7','C#m7']},
 parts:[
 {say:'a pulsing synth',name:'Pulse synth',instrument:'synth',mode:'arp',gain:.5,shine:.4,echo:.22,echoBeats:.75,notes:roll([[54,61,64,68,69],[50,57,61,66,69],[57,61,64,69,73],[52,59,64,68,71],[54,61,64,68,69],[50,57,61,66,69],[47,57,62,66,69],[49,56,59,64,68]],
 [[0,0,.45,.72],[.5,1,.4,.42],[.75,2,.25,.34],[1,3,.4,.5],[1.5,0,.45,.58],[2,2,.4,.48],[2.25,3,.25,.34],[2.5,4,.45,.64],[3,0,.45,.6],[3.5,3,.4,.46],[3.75,2,.25,.36]])},
 {say:'a deep synth bass',name:'Synth bass',instrument:'synth bass',mode:'bass',gain:.7,notes:roll([[42,54,49],[38,50,45],[45,57,52],[40,52,47],[42,54,49],[38,50,45],[47,59,54],[37,49,44]],
 [[0,0,.45,.9],[.5,0,.4,.62],[1.5,0,.4,.7],[2,0,.45,.84],[2.5,1,.3,.56],[3,0,.4,.72],[3.5,2,.4,.62]])},
 {say:'a steady kick',name:'Kick',instrument:'kick',gain:.66,clips:[{at:0,repeat:7,every:4,notes:[[0,36,.4,.95],[1,36,.4,.8],[2,36,.4,.92],[3,36,.4,.8]]},{at:28,notes:[[0,36,.4,.95],[1,36,.4,.8],[2,36,.4,.92],[2.75,36,.3,.6],[3.5,36,.3,.76]]}]},
 {say:'offbeat hats',name:'Hats',instrument:'hats',gain:.28,pan:.24,live:true,clips:[{at:0,repeat:8,every:4,notes:[[.5,42,.2,.7],[.75,42,.1,.26],[1.5,42,.2,.66],[2.25,42,.1,.24],[2.5,42,.2,.72],[3.5,42,.2,.68],[3.75,42,.1,.3]]}]},
 {say:'a wide lead melody',name:'Lead',instrument:'lead',gain:.44,echo:.3,echoBeats:.75,notes:[[2,73,.5,.6],[2.5,76,1.5,.72],[4,73,2.5,.66],[10,73,.5,.56],[10.5,76,.5,.62],[11,81,1,.74],[12,80,2.5,.7],[18,80,.5,.62],[18.5,81,1.5,.74],[20,78,2.5,.68],[24,78,1,.64],[25,74,1.5,.58],[28,76,1.5,.66],[29.5,71,.5,.5],[30,68,1.5,.56]]}]},
 {name:'Disco electric piano',feel:'D minor, 116 bpm',
 song:{title:'Late Floor',bpm:116,room:.18,swing:.12,style:'Disco',chords:['Dm9','G9','Cmaj7','Am7','Dm9','G9','E7','Am7']},
 parts:[
 {say:'an electric piano',name:'Electric piano',instrument:'rhodes',mode:'chords',gain:.62,feel:.6,notes:[[53,57,60,64],[53,57,59,65],[52,55,59,64],[52,55,60,67],[53,57,60,64],[53,57,59,65],[52,56,59,62],[52,55,60,67]].flatMap((c,b)=>[[0,.75,.78],[1.5,.25,.5],[2.5,.45,.7],[3.25,.25,.44],...(b%2?[[3.75,.25,.56]]:[])].flatMap(([t,d,g])=>c.map(m=>[b*4+t,m,d,g])))},
 {say:'a busy funk bass',name:'Bass',instrument:'bass',gain:.74,feel:.6,notes:roll([[38,45,50,48],[43,38,47,50],[36,43,48,47],[45,40,43,48],[38,45,50,48],[43,38,47,50],[40,44,47,50],[45,40,43,48]],
 [[0,0,.7,.95],[.75,0,.2,.5],[1.5,1,.4,.72],[2,2,.4,.82],[2.75,3,.2,.56],[3,1,.4,.74],[3.5,0,.4,.66]])},
 {say:'a four-on-the-floor kick',name:'Kick',instrument:'kick',gain:.68,clips:[{at:0,repeat:8,every:4,notes:[[0,36,.4,.95],[1,36,.4,.84],[2,36,.4,.94],[3,36,.4,.84]]}]},
 {say:'open hats on the offbeat',name:'Hats',instrument:'hats',gain:.3,pan:.26,live:true,clips:[{at:0,repeat:8,every:4,notes:[[.5,42,.4,.8],[1,42,.1,.3],[1.5,42,.4,.76],[2.5,42,.4,.82],[2.75,42,.1,.3],[3.5,42,.4,.78]]}]},
 {say:'rising disco strings',name:'Strings',instrument:'strings',mode:'melody',gain:.4,attack:.08,pan:-.2,notes:[[4,74,1.5,.5],[5.5,71,.5,.44],[6,67,2,.5],[12,72,.5,.55],[12.5,76,.5,.6],[13,79,2.75,.68],[20,74,.5,.56],[20.5,77,.5,.6],[21,79,2.5,.7],[24,80,2,.74],[26,83,2,.8],[28,84,3,.82]]}]},
 {name:'Open, airy harp',feel:'G major, 84 bpm',
 song:{title:'First Snow',bpm:84,room:.56,swing:0,style:'Ambient',chords:['Cmaj7','D','Bm7','Em7','Cmaj7','D','G','G']},
 parts:[
 {say:'a harp',name:'Harp',instrument:'harp',gain:.6,feel:.5,notes:roll([[48,64,67,71,76],[50,62,66,69,74],[47,62,66,69,74],[52,62,64,67,71],[48,64,67,71,79],[50,62,66,69,78],[43,62,67,71,74],[43,59,62,67,74]],
 [[0,0,3,.56],[0,4,1.5,.6],[1,3,1.5,.4],[1.5,2,1.5,.34],[2.5,1,1.5,.32],[3,2,1,.3]],[[0,0,3,.52],[.5,3,1.5,.4],[1,4,2,.56],[2,2,1.5,.36],[3,3,1,.32]])},
 {say:'warm held strings',name:'Strings',instrument:'strings',mode:'chords',gain:.38,attack:.5,release:1.2,notes:[[55,64,71],[57,62,66],[57,62,66],[55,64,67],[55,64,71],[57,62,66],[55,62,67],[55,62,71]].flatMap((c,b)=>c.map(m=>[b*4,m,4,.5]))},
 {say:'a quiet celesta',name:'Celesta',instrument:'celesta',mode:'melody',gain:.42,pan:.3,echo:.2,echoBeats:1.5,notes:[[1.5,83,.5,.5],[2,88,1.5,.6],[6,86,1.5,.5],[9.5,81,.5,.44],[10,86,1.5,.56],[14,83,1.5,.5],[17.5,83,.5,.5],[18,88,1,.6],[19,91,1,.62],[22,90,1.5,.56],[26,86,1.5,.5],[29.5,83,.5,.42],[30,79,1.5,.46]]},
 {say:'a slow flute melody',name:'Flute',instrument:'flute',gain:.48,notes:[[0,76,1.5,.5],[2,79,1.75,.58],[4,78,2.5,.56],[8,74,1.5,.5],[10,78,1.5,.56],[12,79,1,.56],[13,76,2,.5],[16,79,1.5,.58],[18,83,1.75,.66],[20,81,2.5,.62],[23,78,1,.5],[24,79,3.5,.56]]}]},
 {name:'Swung upright bass',feel:'C minor, 126 bpm',
 song:{title:'Side Door',bpm:126,room:.2,swing:.34,style:'Jazz',chords:['Cm9','Cm9','Fm7','Cm9','Ab7','G7','Cm9','G7']},
 parts:[
 {say:'an upright bass',name:'Upright bass',instrument:'upright bass',mode:'bass',gain:.82,feel:.7,notes:[[0,36,.8,.9],[1.5,43,.4,.6],[2,39,.7,.76],[3,38,.7,.62],[4,36,.8,.88],[5.5,43,.4,.6],[6,46,.7,.78],[7,43,.4,.62],[7.5,42,.4,.56],[8,41,.8,.9],[9.5,48,.4,.62],[10,44,.7,.78],[11,43,.7,.62],[12,36,.8,.9],[13.5,39,.4,.6],[14,43,.7,.76],[15,46,.7,.66],[16,44,.8,.92],[17,48,.7,.66],[18,51,.7,.78],[19,42,.7,.6],[20,43,.8,.92],[21,47,.7,.66],[22,50,.7,.78],[23,47,.4,.6],[24,36,.8,.94],[25.5,43,.4,.6],[26,39,.7,.76],[27,41,.7,.62],[28,43,.7,.88],[29,41,.7,.7],[30,38,.7,.74],[31,47,.7,.66]]},
 {say:'snaps on two and four',name:'Snaps',instrument:'snare',gain:.3,feel:.6,clips:[{at:0,repeat:8,every:4,notes:[[1,38,.2,.7],[1.66,38,.1,.2],[3,38,.2,.76],[3.66,38,.1,.26]]}]},
 {say:'offbeat vibraphone chords',name:'Vibraphone',instrument:'vibraphone',mode:'chords',gain:.42,pan:.26,notes:[[58,62,67],[58,62,67],[56,60,63],[58,63,67],[54,60,63],[53,59,65],[58,62,67],[53,59,65]].flatMap((c,b)=>[[1.66,.3,.52],[2.66,1,.62]].flatMap(([t,d,g])=>c.map(m=>[b*4+t,m,d,g])))},
 {say:'a muted trumpet hook',name:'Muted trumpet',instrument:'muted trumpet',gain:.5,pan:-.2,notes:[[4,72,.4,.7],[4.66,75,.3,.62],[5,79,1.4,.82],[7,74,.66,.6],[8,72,1.5,.72],[13,75,.4,.6],[13.66,74,.3,.54],[14,72,1.4,.7],[16,78,.4,.76],[16.66,75,.3,.64],[17,72,1.4,.72],[20,77,.4,.78],[20.66,74,.3,.64],[21,71,1.8,.76],[24,72,.4,.76],[24.66,75,.3,.66],[25,79,.5,.8],[26,84,1.6,.92],[30,83,.4,.8],[30.66,79,.8,.7]]}]},
 {name:'Swelling strings',feel:'E♭ major, 66 bpm',
 song:{title:'Long Tide',bpm:66,room:.5,swing:0,style:'Cinema',chords:['Ebmaj7','Cm7','Abmaj7','Bb','Gm7','Cm7','Abmaj7','Bb']},
 parts:[
 {say:'swelling strings',name:'Strings',instrument:'strings',mode:'chords',gain:.58,attack:.4,release:1,dynamics:[[0,.55],[6,1],[12,1.1],[16,.6],[22,1.05],[28,1.2],[32,.6]],notes:[[51,58,62,67],[48,58,63,67],[44,55,60,63],[46,53,58,62],[43,53,58,62],[48,55,58,63],[44,55,60,67],[46,53,62,65]].flatMap((c,b)=>c.map((m,i)=>[b*4,m,4,i?.52:.6]))},
 {say:'a rolling harp',name:'Harp',instrument:'harp',gain:.46,pan:.22,notes:roll([[63,67,70,74],[63,67,70,72],[60,63,67,72],[62,65,70,74],[62,65,70,74],[63,67,70,75],[60,63,67,72],[62,65,70,74]],
 [[0,0,1,.42],[.5,1,1,.36],[1,2,1,.42],[1.5,3,2,.54],[2.5,2,1,.36],[3,1,1,.34]])},
 {say:'a French horn melody',name:'French horn',instrument:'french horn',gain:.52,pan:-.16,notes:[[0,58,1,.5],[1,63,2.75,.64],[4,62,1,.52],[5,60,2.5,.58],[8,60,1,.54],[9,63,1,.6],[10,67,2,.7],[12,65,3.5,.66],[16,62,1,.54],[17,65,1,.6],[18,70,2,.72],[20,67,2.5,.66],[23,63,1,.54],[24,63,2,.6],[26,60,1.75,.54],[28,62,3.5,.58]]},
 {say:'ocean noise',name:'Ocean',instrument:'ocean',gain:.26}]}
]
// Then an endless supply, built from chords so that every one fits.
const any=list=>list[Math.floor(Math.random()*list.length)]
const PROGRESSIONS=[
 ['Am9','Fmaj7','Cmaj7','G'],['Dm9','G9','Cmaj7','Am7'],['Em9','Cmaj7','G','D'],['Fmaj7','Em7','Dm7','Cmaj7'],['Cm9','Abmaj7','Ebmaj7','Bb'],['Gm9','Ebmaj7','Bb','F'],
 ['Am7','D9','Gmaj7','Cmaj7'],['Bm7','Gmaj7','D','A'],['Fm9','Dbmaj7','Abmaj7','Eb'],['Cmaj7','Am7','Dm7','G9'],['Em7','Am7','Cmaj7','Bm7'],['Dm7','Bbmaj7','Gm7','A7']]
// Spread each chord closely, moving as little as possible from the last one.
function voicings(ch,low=54,size=4){
 let last=null
 return ch.map(c=>{
 const {root,steps}=chord(c),pcs=[...new Set((steps.length>4?steps.slice(1):steps).slice(-size).map(x=>(root+x)%12))]
 let best=null
 for(let from=low;from<low+12;from++){
 const notes=pcs.map(p=>from+((p-from)%12+12)%12).sort((a,b)=>a-b),cost=last?notes.reduce((a,m,i)=>a+Math.abs(m-(last[i]??last.at(-1))),0):Math.abs(notes[0]-low-3)
 if(!best||cost<best.cost)best={notes,cost}
 }
 return last=best.notes
 })
}
const under=(c,low=33)=>{const p=chord(c).root%12;return low+((p-low)%12+12)%12}
const sustain=(ch,low,size,hits=[[0,4,.55]])=>voicings(ch,low,size).flatMap((v,b)=>hits.flatMap(([t,d,g])=>v.map(m=>[b*4+t,m,d,g])))
const rolled=(ch,low,...bars)=>roll(voicings(ch,low,4).map(v=>[...v,v[0]+12,v[1]+12].slice(0,5)),...bars)
const footing=(ch,bar)=>ch.flatMap((c,b)=>{const r=under(c),f=r+chord(c).steps[2];return bar.map(([t,i,d,g])=>[b*4+t,[r,f,r+12][i],d,g])})
const drumming=(ch,m,bar,fill)=>ch.flatMap((_,b)=>(fill&&b%4===3?fill:bar).map(([t,g])=>[b*4+t,m,.25,g]))
// A tune in the shape A A' A B: one rhythm, one contour, refitted to each chord, then an answer.
function tune(ch,low){
 const shape=any([[[.5,2,.5],[1,3,1.5],[3,1,.75]],[[0,3,1.5],[2,2,.5],[2.5,1,1.25]],[[1,1,.5],[1.5,2,.5],[2,3,1.75]],[[0,2,.75],[1,3,.75],[2,1,1.75]]]),answer=any([[[0,3,1],[1.5,2,.5],[2,0,1.75]],[[.5,1,.5],[1,2,2.5]]])
 return voicings(ch,low,4).flatMap((v,b)=>(b%4===3?answer:shape).map(([t,i,d])=>[b*4+t,v[Math.min(i,v.length-1)],d,.5+.06*i]))
}
// role, words, instrument, tempo range it suits, and how to play it
const PARTS=[
 ['bass','a round electric bass','bass',[60,130],{gain:.72,feel:.5},ch=>footing(ch,[[0,0,1.5,.85],[2.5,0,.5,.6],[3,1,.9,.68]])],
 ['bass','a slow upright bass','upright bass',[60,110],{gain:.78,feel:.6},ch=>footing(ch,[[0,0,2.75,.8],[3,1,.9,.58]])],
 ['bass','a sub bass that barely moves','sub',[60,150],{gain:.62},ch=>footing(ch,[[0,0,3.9,.8]])],
 ['bass','a driving synth bass','synth bass',[96,180],{gain:.66},ch=>footing(ch,[[0,0,.4,.9],[.5,0,.4,.6],[1,0,.4,.72],[1.5,0,.4,.6],[2,0,.4,.85],[2.5,0,.4,.6],[3,1,.4,.72],[3.5,0,.4,.62]])],
 ['bass','a bass that jumps octaves','bass',[98,140],{gain:.7,feel:.4},ch=>footing(ch,[[0,0,.4,.9],[.75,2,.25,.6],[1.5,0,.4,.72],[2,0,.4,.84],[2.75,2,.25,.6],[3.5,1,.4,.66]])],
 ['bass','a fretless bass with space','fretless bass',[60,104],{gain:.7,feel:.6},ch=>footing(ch,[[0,0,1.75,.8],[2.5,1,1.25,.62]])],
 ['harmony','a warm held pad','pad',[60,150],{mode:'chords',gain:.4,attack:.5},ch=>sustain(ch,53,4)],
 ['harmony','soft strings','strings',[60,130],{mode:'chords',gain:.38,attack:.3},ch=>sustain(ch,55,3)],
 ['harmony','an electric piano on the offbeats','rhodes',[84,150],{mode:'chords',gain:.52,feel:.5},ch=>sustain(ch,54,4,[[.5,.4,.6],[1.5,.4,.5],[2.5,.75,.64]])],
 ['harmony','slow electric piano chords','rhodes',[60,100],{mode:'chords',gain:.58,feel:.5},ch=>sustain(ch,53,4,[[0,2.4,.62],[2.5,1.4,.46]])],
 ['harmony','a low organ','organ',[60,130],{mode:'chords',gain:.3},ch=>sustain(ch,50,3)],
 ['harmony','muted guitar chops','muted guitar',[88,140],{mode:'chords',gain:.42,feel:.6},ch=>sustain(ch,55,3,[[1,.2,.7],[1.75,.15,.4],[3,.2,.74]])],
 ['harmony','a quiet choir','choir',[60,110],{mode:'chords',gain:.32,attack:.4},ch=>sustain(ch,57,3)],
 ['pattern','glassy bells in eighths','bells',[60,140],{mode:'arp',gain:.34,pan:.25},ch=>rolled(ch,67,[[0,0,.5,.6],[.5,2,.5,.42],[1,3,.5,.5],[1.5,2,.5,.4],[2.5,1,.5,.5],[3,3,.5,.44]])],
 ['pattern','a marimba in sixteenths','marimba',[84,140],{mode:'pluck',gain:.42,pan:-.22},ch=>rolled(ch,60,[[0,0,.25,.7],[.75,2,.25,.5],[1.5,3,.25,.6],[2,1,.25,.55],[2.75,2,.25,.5],[3.25,4,.25,.58]])],
 ['pattern','a rolling harp','harp',[60,112],{mode:'arp',gain:.44,pan:.2},ch=>rolled(ch,60,[[0,0,2,.5],[.5,1,1.5,.4],[1,2,1.5,.44],[1.5,3,2,.54],[2.5,4,1.5,.44]])],
 ['pattern','a picked nylon guitar','nylon guitar',[66,126],{mode:'pluck',gain:.5,pan:-.18,feel:.5},ch=>rolled(ch,55,[[0,0,1,.62],[.5,2,.5,.4],[1,3,1,.5],[1.5,1,.5,.38],[2,4,1,.56],[2.5,2,.5,.4],[3,3,.5,.46],[3.5,1,.5,.36]])],
 ['pattern','a plucked kalimba','kalimba',[72,126],{mode:'pluck',gain:.46,pan:.24},ch=>rolled(ch,64,[[0,3,.5,.6],[.75,1,.5,.44],[1.5,2,.5,.54],[2.25,4,.5,.5],[3,1,.5,.46]])],
 ['pattern','a soft synth arpeggio','arp',[92,150],{mode:'arp',gain:.34,echo:.2,echoBeats:.75},ch=>rolled(ch,60,[[0,0,.25,.6],[.5,1,.25,.42],[1,2,.25,.52],[1.5,3,.25,.42],[2,4,.25,.56],[2.5,3,.25,.4],[3,2,.25,.5],[3.5,1,.25,.4]])],
 ['drums','a soft kick on one and three','kick',[60,112],{gain:.56},ch=>drumming(ch,36,[[0,.8],[2,.66]],[[0,.8],[2,.66],[3.5,.4]])],
 ['drums','a four-on-the-floor kick','kick',[108,140],{gain:.64},ch=>drumming(ch,36,[[0,.92],[1,.8],[2,.9],[3,.8]])],
 ['drums','a syncopated kick','kick',[78,124],{gain:.62},ch=>drumming(ch,36,[[0,.92],[1.75,.6],[2.5,.8]],[[0,.92],[1.75,.6],[2.5,.8],[3.75,.5]])],
 ['drums','a dry snare on two and four','snare',[76,150],{gain:.38},ch=>drumming(ch,38,[[1,.8],[3,.86]],[[1,.8],[3,.86],[3.75,.34]])],
 ['drums','a clap on the backbeat','clap',[96,140],{gain:.34},ch=>drumming(ch,38,[[1,.8],[3,.84]])],
 ['drums','light hats in eighths','hats',[72,136],{gain:.24,pan:.2,feel:.5},ch=>drumming(ch,42,[0,.5,1,1.5,2,2.5,3,3.5].map((t,i)=>[t,i%2?.42:.7]))],
 ['drums','a shaker in sixteenths','shaker',[76,124],{gain:.22,pan:-.25,feel:.6},ch=>drumming(ch,42,Array.from({length:16},(_,i)=>[i/4,i%4===2?.7:i%2?.28:.44]))],
 ['lead','a flute melody','flute',[60,130],{mode:'melody',gain:.46},ch=>tune(ch,69)],
 ['lead','a muted trumpet melody','muted trumpet',[60,132],{mode:'melody',gain:.42,pan:-.12},ch=>tune(ch,65)],
 ['lead','a clarinet line','clarinet',[60,126],{mode:'melody',gain:.44,pan:.12},ch=>tune(ch,62)],
 ['lead','a singing violin','violin',[60,118],{mode:'melody',gain:.42},ch=>tune(ch,69)],
 ['lead','a simple synth lead','lead',[84,150],{mode:'melody',gain:.38,echo:.24,echoBeats:.75},ch=>tune(ch,67)],
 ['lead','a vibraphone melody','vibraphone',[60,132],{mode:'melody',gain:.42,pan:.2},ch=>tune(ch,69)]]
const partFrom=([,say,instrument,,more,play],ch)=>({say,name:say.replace(/^an? /,'').split(',')[0].split(' ').slice(0,3).join(' ').replace(/ (?:in|on|that|with)\b.*$/,'').replace(/^./,x=>x.toUpperCase()),instrument,...more,notes:play(ch)})
// New beginnings: an instrument that can carry the harmony alone, over a progression moved to a random key.
const KEYS=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']
const SHARPS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
const shifted=(ch,by)=>{const names=/m(?!aj)/.test(ch[0])&&[1,6,8].includes((chord(ch[0]).root+by)%12)?SHARPS:KEYS;return ch.map(c=>c.replace(/^[A-G][b#]?/,r=>names[(chord(r).root+by)%12]))}
function freshStart(){
 const row=any(PARTS.filter(p=>['harmony','pattern'].includes(p[0]))),[lo,hi]=row[3],bpm=Math.round((lo+Math.random()*(hi-lo))/2)*2,four=shifted(any(PROGRESSIONS),any([0,2,3,5,7,8,10])),ch=[...four,...four],first=ch[0]
 const key=first.replace(/^([A-G])([b#]?).*/,(_,a,b)=>a+(b?b==='b'?'♭':'♯':''))+(/m(?!aj)/.test(first)?' minor':' major'),part=partFrom(row,ch)
 return {name:part.name,feel:key+', '+bpm+' bpm',song:{title:'Sketch in '+key,bpm,room:bpm<90?.44:.26,swing:any([0,0,.12]),style:bpm<84?'Ambient':bpm>112?'House':'Soul',chords:ch},parts:[part]}
}
// For people composing with a model: written the way a musician would ask.
const ASKS_FIRST=[
 'Sparse grand piano in D minor, 68 bpm, wide intervals, lots of sustain','Two warm analog chords drifting for eight bars, 76 bpm','Tight funk guitar in E minor, 108 bpm, mostly muted notes','Minimal marimba pattern in 5-note phrases over 4/4, A major',
 'Slow gospel organ, B♭ major, big chord changes','Melancholy music box in E minor, 90 bpm','Bossa nova nylon guitar, F major, 124 bpm','Detuned synth chords, C minor, 84 bpm, a little unstable','Baroque harpsichord in G minor, 112 bpm, constant motion','Dub chords with long echoes, A minor, 74 bpm']
const ASKS_NEXT=[
 ['Thin out the first half',3],['Make the last two bars pull back to the start',2],['Give the melody more room',3],['Add a countermelody that moves when the lead rests',2],['Make the second half more hopeful',2],['Add tension in bar 7',2],['Loosen up the rhythm',2],['Make the harmony richer without adding notes to the melody',2],['Add one unexpected chord',1],['Strip it back to something simpler',4]]
let world=null,starts=null,nexts=null
const worldScore=(w,p)=>{const {say,...part}=p;return {...w.song,fresh:true,parts:[part]}}
const worldLeft=()=>!world||s.title!==world.song.title||JSON.stringify(s.ch)!==JSON.stringify(readProgression(world.song.chords.join(' ')))?[]:world.parts.filter(p=>!s.sounds.some(v=>v.name===p.name))
const article=x=>(/^[aeiou]/i.test(x)?'an ':'a ')+x[0].toLowerCase()+x.slice(1)
function openWorld(w){
 if(thinking)return say('Finishing your last request…')
 if(rec)return say('Finish the take first.')
 unlock();conversation=[];world=w;nexts=null
 commit(compileMusic(empty(),worldScore(w,w.parts[0])),w.name)
 emitEvent({event:'idea.open',intent:{action:'compose.score',score:worldScore(w,w.parts[0])}})
 say('Add another instrument, or say what to change.')
}
function addWritten(p){
 if(thinking||rec)return
 const {say:words,...part}=p
 for(let i=2;s.sounds.some(v=>v.name===part.name);i++)part.name=p.name+' '+i
 unlock();commit(compileMusic(s,{parts:[part]}),'Added '+words);conversation.push({request:'add '+words,result:'Added '+part.name})
 emitEvent({event:'idea.part',intent:{action:'track.add',inst:instId(p.instrument)}});say('Added '+words+'.')
}
const shuffled=list=>list.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])
function startIdeas(again){
 if(starts&&!again)return starts
 const seen=new Set(starts?.map(x=>x.text)),written=shuffled(worlds).filter(w=>!seen.has(w.name)),out=[]
 const put=w=>{if(!out.some(x=>x.text===w.name)&&!seen.has(w.name))out.push({text:w.name,note:w.feel,run:()=>openWorld(w)})}
 // The first set is all written songs. Later ones mix in new material, and requests once a model can answer them.
 written.slice(0,starts?1:4).forEach(put)
 if(starts&&model)for(const text of shuffled(ASKS_FIRST).filter(x=>!seen.has(x)).slice(0,1))out.push({text,ask:true,run:()=>dispatch(text)})
 for(let i=0;i<40&&out.length<4;i++)put(freshStart())
 return starts=starts?shuffled(out):out
}
const roleOf=v=>v.mode==='bass'?'bass':PERC2.includes(v.mode)?'drums':v.mode==='chords'?'harmony':['arp','pluck'].includes(v.mode)?'pattern':'lead'
const PERC2=['kick','snare','hat']
function nextIdeas(again){
 const stamp=JSON.stringify([s.sounds.map(v=>v.name),s.ch,s.bpm,!!model])
 if(nexts&&!again&&nexts.stamp===stamp)return nexts.list
 const seen=new Set(again?nexts?.list.map(x=>x.text):[]),out=[],put=x=>{if(out.length<4&&!seen.has(x.text)&&!out.some(y=>y.text===x.text))out.push(x)}
 if(!again)worldLeft().slice(0,3).forEach(p=>put({text:'Add '+p.say,run:()=>addWritten(p)}))
 const taken=s.sounds.map(roleOf),used=new Set(s.sounds.map(v=>v.timbre||v.name)),want=out.length>=3?out.length:model&&s.sounds.length>1?2:3
 // Missing roles come first, one idea for each, at a tempo the part suits.
 const fits=shuffled(PARTS.filter(p=>s.bpm>=p[3][0]&&s.bpm<=p[3][1]&&!used.has(p[2]))),drums=s.sounds.map(v=>v.mode)
 const weight=p=>taken.filter(x=>x===p[0]).length*(p[0]==='drums'?.6:1)+(p[0]==='lead'&&s.sounds.length<2?.5:0)
 const roles=new Set()
 if(s.sounds.length<8)for(const p of fits.sort((a,b)=>weight(a)-weight(b))){
 if(out.length>=want)break
 if(roles.has(p[0])||p[0]==='drums'&&drums.includes(patches[p[2]]?.[0])||p[0]==='bass'&&taken.includes('bass'))continue
 if(seen.has('Add '+p[1]))continue
 roles.add(p[0]);put({text:'Add '+p[1],run:()=>addWritten(partFrom(p,s.ch))})
 }
 if(model)for(const [text] of shuffled(ASKS_NEXT.filter(x=>s.sounds.length>=x[1])))if(out.length<3)put({text,ask:true,run:()=>dispatch(text)})
 if(s.sounds.length>2&&s.ch.length<=8){if(out.length>3)out.pop();out.push({text:'Turn this into a full song',run:()=>dispatch('turn this into a full song')})}
 nexts={stamp,list:out};return out
}
const suggestions=again=>s.sounds.length?nextIdeas(again):startIdeas(again)
