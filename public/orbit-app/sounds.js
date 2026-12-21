let preview=null,audition=0,quality=''
function stopPreview(){audition++;if(preview){preview.stop();preview=null}}
$('modal').addEventListener('close',stopPreview)
function refreshSamples(n){
 const serial=++loadSerial,valid=()=>loadSerial===serial&&s===n
 activeKeys=new Set(requests(n).map(q=>q.id))
 if(!window.AudioContext||!n.sounds.length){quality='';$('quality').textContent='';return}
 const localMissing=n.sounds.some(v=>v.library==='sf2'&&!localBanks.has(v.bank))
 let report=failed=>{
 if(!valid())return
 quality=localMissing?'Reimport your local sound file':failed?'Using bundled sounds where needed · click to retry':n.sounds.some(v=>sourceFor(v)==='concert')?'Versilian orchestra loaded':activeKeys.size?'Studio samples loaded':n.sounds.some(v=>v.library==='sf2')?'Local samples':'Built-in audio'
 $('quality').textContent=quality
 }
 if(![...activeKeys].some(id=>!samples.has(id))){report(0);return}
 preload(n,(done,total)=>{$('quality').textContent='Loading samples · '+done+' / '+total},valid).then(failed=>{
 if(!valid())return
 mem.clear()
 if(!live&&playing&&!rec)play(true,Math.max(0,audio.currentTime-origin)*s.bpm/15)
 report(failed)
 }).catch(()=>report(1))
}
function libraryDialog(){
 if(rec||thinking)return say('Finish the current edit or recording first.')
 show('Sounds','<div class="soundbox"><label>Collection<select id=collection><option value=concert>Versilian Chamber Orchestra · 18 presets</option><option value=grand>Salamander Grand · 16 dynamics</option><option value=fluid>FluidR3 GM · 128 programs</option><option value=kite>Musyng Kite · 128 programs</option></select></label><button id=loadFont>Import sound</button><details><summary>Use a local orchestra folder</summary><p>Optional for offline samples. Download and unzip the <a target="_blank" rel="noreferrer" href="https://github.com/sgossner/VSCO-2-CE/archive/refs/heads/master.zip">VSCO 2 CE WAV library</a> (about 3 GB). Select its top folder here each session. Files stay on your device.</p><input id=folder type=file webkitdirectory multiple></details><input hidden id=fontFile type=file accept=".sf2,.wav,.mp3,.m4a,.ogg"><input type=search id=findPatch placeholder="Search sounds…" aria-label="Search sounds"><select size=6 id=patches aria-label="Instrument"></select><label id=method hidden>Sample playback<select id=sampleMode><option value=pitched>Pitched · C4 root</option><option value=hit>One shot · original pitch</option></select></label><label>Use for<select id=dest></select></label><div><button id=hear>▶ Audition</button><button id=useSound>Use sound</button></div><p id=feedback role=status>Try “play spiccato violins and cello in D minor”. Select a sound and audition it before adding it. Import a SoundFont (.sf2) or an audio sample (WAV, MP3, M4A, OGG). Files stay on this device.</p><details><summary>Library sources and storage</summary><p>Studio downloads only the notes you play. <a href="https://versilian-studios.com/vsco-community/" target="_blank" rel="noreferrer">Versilian Chamber Orchestra 2 Community Edition</a> by Sam Gossner and Simon Dalzell, edited by Elan Hickler (CC0). WAV recordings via GitHub. Some notes are several MB each. Salamander Grand Piano V3 by Alexander Holm (CC BY 3.0), MP3s by darosh. FluidR3 GM (CC BY 3.0) and Musyng Kite (CC BY-SA 3.0) via Gleitz MIDI.js Soundfonts. Playback applies dynamics, resampling and mixing. Network downloads may use jsDelivr, unpkg, GitHub Pages and Tone.js. If unavailable, Orbit uses its built-in sounds.</p><p>Use uncompressed PCM .sf2 files. Single audio samples use middle C as the root. Choose One shot to keep the recorded pitch for drums. Reopen the same file after reloading a project. Project files store preset references, not the library. The sampler supports key and velocity zones, tuning, pan and loops. It does not emulate every SoundFont effect.</p><a href="https://github.com/gleitz/midi-js-soundfonts" target="_blank" rel="noreferrer">SoundFont credits</a> · <a href="https://github.com/darosh/samples-piano-mp3" target="_blank" rel="noreferrer">Piano credits</a></details></div>')
 let collection=$('collection'),list=$('patches'),dest=$('dest'),info=$('feedback'),search=$('findPatch')
 for(let id of localBanks.keys())collection.add(new Option(id,id))
 dest.add(new Option('New instrument','new'))
 s.sounds.forEach((v,i)=>{if(v.mode!=='voice')dest.add(new Option('Replace '+v.name+' · keep notes',i))})
 if(dest.options.length>1)dest.selectedIndex=1
 function fill(){
 let id=collection.value,local=localBanks.get(id),choices=local?local.presets:id==='concert'?concertNames.map((name,id)=>({name,id})):id==='grand'?[{id:0,name:'Salamander grand piano'}]:names.map((name,id)=>({name,id}))
 $('method').hidden=!local?.single;let q=search.value.toLowerCase().trim();list.replaceChildren()
 for(let entry of choices)if(entry.name.toLowerCase().includes(q))list.add(new Option(entry.name,entry.id))
 list.selectedIndex=0;$('useSound').disabled=$('hear').disabled=!list.options.length
 }
 collection.onchange=()=>{stopPreview();search.value='';fill()};search.oninput=()=>{if(['grand','concert'].includes(collection.value)&&search.value&&!concertNames.some(x=>x.includes(search.value.toLowerCase()))&&!/piano/i.test(search.value))collection.value='fluid';else if(collection.value==='concert'&&/piano/i.test(search.value))collection.value='grand';stopPreview();fill()};list.onchange=stopPreview;fill()
 $('folder').onchange=e=>{
 const found=new Map()
 for(let f of e.target.files){let path=f.webkitRelativePath.match(/(?:^|\/)((?:Strings|Woodwinds|Brass|Percussion)\/.*\.wav)$/i)?.[1];if(path)found.set(path,f)}
 let count=0
 for(let [,folder,zones] of Object.values(concert))for(let vel of Object.values(zones))for(let file of Object.values(vel).flat()){
 let path=folder+file+'.wav';if(found.has(path)){localConcert.set(path,found.get(path));missing.delete('vsco:'+path);count++}
 }
 info.textContent=count?count+' recordings matched. Missing notes will download on demand.':'No matching WAV files. Choose the extracted VSCO 2 CE folder.'
 if(count){unlock();refreshSamples(s)}
 }
 $('loadFont').onclick=()=>$('fontFile').click()
 $('fontFile').onchange=async e=>{
 let f=e.target.files[0];if(!f)return
 try{
 if(f.size>550*1024*1024)throw Error('Choose a SoundFont under 550 MB.')
 const id=f.name+' · '+f.size
 let bank
 if(/\.sf2$/i.test(f.name))bank=readFont(await f.arrayBuffer())
 else{
 if(f.size>24e6)throw Error('Use a short audio file under 24 MB.')
 unlock();const buf=await audio.decodeAudioData(await f.arrayBuffer())
 if(buf.duration>30)throw Error('Choose a one-shot or note up to 30 seconds long.')
 const left=buf.getChannelData(0),right=buf.numberOfChannels>1?buf.getChannelData(1):null
 bank={single:true,presets:[{name:'Imported sample',id:0,program:80}],locate:()=>[{left,right,rate:buf.sampleRate,root:60,scale:1,pan:0}]}
 }
 if(!bank.presets.length)throw Error('No presets found.')
 if(!localBanks.has(id))collection.add(new Option(f.name,id))
 localBanks.set(id,bank);collection.value=id;collection.onchange()
 info.textContent=bank.presets.length+' presets loaded locally.'
 if(s.sounds.some(v=>v.bank===id)){mem.clear();if(playing)play(true);refreshSamples(s)}
 }catch(err){info.textContent=err.message}
 }
 function selected(){
 const bank=collection.value,local=localBanks.get(bank),i=+list.value,p=local?.presets[i],id=p?.program??i
 let name=list.selectedOptions[0].text.toLowerCase()
 if(bank==='concert')return make(name,{library:bank})
 return make(name,{oneShot:!!local?.single&&$('sampleMode').value==='hit',mode:p?.bank===128?'kick':voiceType(id),library:local?'sf2':bank,program:id,...(local?{bank,preset:i}:{})})
 }
 $('hear').onclick=async()=>{
 stopPreview();let seq=audition;unlock()
 try{
 let v=selected(),n={...empty(),sounds:[v],ch:['Dm7','G7'],bpm:114}
 let root=v.mode==='bass'?40:60
 v.notes=[0,3,7,10,7,3].map((a,i)=>[i*2,root+a,2.4,.46+.09*i])
 if(v.library==='concert'&&['kick','snare'].includes(v.mode))v.notes=[[0,v.mode==='kick'?36:38,2,.45],[4,v.mode==='kick'?36:38,2,.75],[8,v.mode==='kick'?36:38,2,1]]
 if(v.library==='sf2'&&localBanks.get(v.bank).presets[v.preset].bank===128)v.notes=[[0,36,2],[2,42,2],[4,38,2],[6,46,2]]
 info.textContent='Preparing preview…'
 let fail=await preload(n,()=>{},()=>seq===audition)
 if(seq!==audition)return
 let x=realPart(n,v)
 if(!x)throw Error('This sound could not load. Try another preset or collection.')
 let b=audio.createBuffer(2,x.length,SR);b.copyToChannel(x,0);b.copyToChannel(x.right,1)
 preview=audio.createBufferSource();preview.buffer=b;preview.connect(audio.destination);preview.start()
 info.textContent='Previewing '+v.name+(fail?' with bundled samples':'')+'. Your song is unchanged.'
 }catch(e){info.textContent=e.message}
 }
 $('useSound').onclick=()=>{
 let n=clone(s),v=selected();if(!n.ch.length){n.ch=['Dm7','Dm7','Fmaj7','G'];n.key='Dm';fit(n,4)}
 if(dest.value==='new'){if(n.sounds.length>=32){info.textContent='Replace an existing instrument instead.';return}n.sounds.push(v)}
 else swapSound(n,+dest.value,v)
 if(v.library==='sf2'&&score(n,v).some(e=>!localBanks.get(v.bank).locate(v.preset,Math.round(e.m),clamp(Math.round(e.g*(v.mode==='chords'?168:107)),1,127)).length)){info.textContent='This preset does not cover the selected notes. Choose another preset.';return}
 n.focus=v.name;stopPreview();$('modal').close();unlock();missing.clear();commit(n,'Playing '+v.name)
 }
}
$('sounds').onclick=libraryDialog
$('quality').onclick=()=>{if(quality.includes('retry')){missing.clear();refreshSamples(s)}else libraryDialog()}
