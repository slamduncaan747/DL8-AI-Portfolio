let allowed=false
async function enable(auto=false){
 if(pending)return
 if(model){if(!auto){model=null;$('ai').textContent='Enable AI';say('Using direct music commands.')}return}
 pending=true;$('ai').disabled=true
 try{
 if(window.LanguageModel){
 let state=await LanguageModel.availability()
 if(state==='available'||(!auto&&state!=='unavailable'&&await ask('Download a model?','Your browser can run a small AI model on this device. The download may be several GB.','Download'))){
 let session=await LanguageModel.create({monitor(m){m.addEventListener('downloadprogress',e=>say('Loading local model • '+Math.round(e.loaded*100)+'%'))}})
 model=async prompt=>{let temp=await session.clone();try{return await temp.prompt(prompt)}finally{temp.destroy()}};modelName='Browser AI'
 }}
 if(!model&&!auto){
 if(!navigator.gpu)throw Error('Try desktop Chrome with WebGPU enabled. Direct commands are still available.')
 if(!await ask('Download a model?','Orbit can load a small AI model from WebLLM and Hugging Face. The first download is about 2–3 GB. Your prompts then stay on this device.','Download'))return
 say('Preparing WebGPU music director…')
 const lib=await import('https://esm.run/@mlc-ai/web-llm@0.2.89')
 let entry=lib.prebuiltAppConfig.model_list.find(v=>v.model_id.startsWith('Qwen2.5-3B-Instruct-q4f16_1'))||lib.prebuiltAppConfig.model_list.find(v=>v.model_id.startsWith('Qwen2.5-1.5B-Instruct-q4f16_1'))
 if(!entry)throw Error('The model is unavailable.')
 const engine=await lib.CreateMLCEngine(entry.model_id,{initProgressCallback:v=>say(v.text)})
 model=async prompt=>(await engine.chat.completions.create({messages:[{role:'user',content:prompt}],temperature:.62,max_tokens:3072,response_format:{type:'json_object'}})).choices[0].message.content;modelName='Local AI'
 }
 if(model){$('ai').textContent=modelName+' ✓';say('Local AI active. Describe your music or ask for a revision.')}
 }catch(e){if(!auto)say('AI could not start. '+e.message.slice(0,110)+' Direct commands still work.')}
 finally{pending=false;$('ai').disabled=false}
}
function endListening(){
 $('stageMic').textContent='Speak';handsFree=false;listen?.abort();listen=null;$('speak').classList.remove('hot');$('speak').querySelector('span').textContent='Speak'
}
function startListening(){
 let R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!R)return say('Speech recognition unavailable. Type a command or try desktop Chrome.')
 if(!handsFree||rec)return
 let r=listen=new R();r.lang='en-US';r.continuous=true;r.interimResults=true
 r.onresult=e=>{
 if(!handsFree||listen!==r)return
 for(let i=e.resultIndex;i<e.results.length&&handsFree&&listen===r;i++){
 const result=e.results[i],words=result[0].transcript.trim()
 retries=0
 if(result.isFinal)dispatch(words,'voice')
 else say('Hearing • '+words)
 }
 }
 r.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted'){endListening();say('Speech • '+e.error+'. Check microphone permissions or type your edit.')}}
 r.onend=()=>{if(!handsFree||listen!==r)return;listen=null;if(++retries>4){endListening();return say('Listening paused after inactivity.')}setTimeout(()=>{if(handsFree&&!listen)startListening()},90)}
 try{r.start();$('stageMic').textContent='Stop listening';$('speak').classList.add('hot');$('speak').querySelector('span').textContent='Listening • Stop'}catch{endListening();say('Microphone unavailable.')}
}
$('stageMic').onclick=()=>$('speak').click()
$('speak').onclick=async()=>{
 if(handsFree){endListening();say('Microphone off.');return}
 if(rec)return say('Finish the take first.')
 if(!(window.SpeechRecognition||window.webkitSpeechRecognition))return say('Speech recognition is unavailable. Try Chrome or type an edit.')
 if(!allowed&&!await ask('Talk to Orbit','Orbit listens for commands until you stop it or go quiet. Your browser may send your speech to its own recognition service. Headphones keep the song out of the microphone.','Start listening'))return
 allowed=true
 unlock();handsFree=true;retries=0;say('Listening • pause between commands. Click again to stop.');startListening()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&handsFree)endListening()})
