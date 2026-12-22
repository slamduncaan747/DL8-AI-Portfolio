let cloud=''
const RATES={opus:[4,20,.2],sonnet:[2,10,.1],haiku:[.1,.5,.01]}
const ledger={calls:0,input:0,output:0,cost:0}
// An estimate from list prices, so people using their own key can see what a session costs.
function countUsage(id,u){
 if(!u)return
 const [i,o,r]=RATES[id]||[0,0,0]
 ledger.calls++;ledger.input+=u.input+u.cacheRead+u.cacheWrite;ledger.output+=u.output
 ledger.cost+=(u.input*i+u.cacheWrite*i*1.25+u.cacheRead*r+u.output*o)/1e6
}
const spent=()=>ledger.calls?ledger.calls+' request'+(ledger.calls>1?'s':'')+' this session · about $'+ledger.cost.toFixed(ledger.cost<.1?3:2):''
async function readStream(result,onText){
 const reader=result.body.getReader(),dec=new TextDecoder()
 let buffer='',text='',end=null
 for(;;){
 const {value,done}=await reader.read()
 buffer+=value?dec.decode(value,{stream:true}):''
 const lines=buffer.split('\n');buffer=lines.pop()
 for(const line of lines){
 if(!line)continue
 const e=JSON.parse(line)
 if(e.text){text+=e.text;onText?.(text)}
 if(e.done||e.error)end=e
 }
 if(done)break
 }
 return {...(end||{error:'The connection to the model ended early.'}),text}
}
const choices={helium:'Gemini Helium',opus:'Claude Opus',sonnet:'Claude Sonnet',haiku:'Claude Haiku'}
;(()=>{
 let key=''
 // IndexedDB supports structured cloning of non-extractable CryptoKeys.
 function vault(op,value){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('orbit-device',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('settings')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction('settings',op==='read'?'readonly':'readwrite')
 const store=tx.objectStore('settings')
 const request=op==='read'?store.get('claude'):op==='erase'?store.delete('claude'):store.put(value,'claude')
 tx.oncomplete=()=>{db.close();resolve(request.result)}
 tx.onabort=()=>{db.close();reject(tx.error)}
 }
 })
 }
 async function persist(secret,id){
 const cryptoKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},cryptoKey,new TextEncoder().encode(secret))
 await vault('write',{cryptoKey,iv,data,id})
 saved=true
 }
 let saved=false,storageError=false
 const restored=(async()=>{
 if(!window.indexedDB)return
 try{
 const entry=await vault('read')
 if(!entry)return
 saved=true
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:entry.iv},entry.cryptoKey,entry.data)
 const value=new TextDecoder().decode(bytes)
 if(!/^sk-ant-[A-Za-z0-9_-]{15,500}$/.test(value)||!['opus','sonnet','haiku'].includes(entry.id))throw Error()
 if(!model&&!thinking){key=value;select(entry.id,true)}
 }catch{storageError=true}
 })()

 async function cloudModel(prompt,{onText,effort}={}){
 // The server adds the composer guide itself, which also lets the provider cache it.
 if(typeof composerGuide==='string'&&prompt.startsWith(composerGuide))prompt=prompt.slice(composerGuide.length)
 const id=cloud,body={id,prompt,effort,stream:id!=='helium'}
 if(key&&cloud!=='helium')body.anthropicKey=key
 const result=await fetch('/api/orbit/compose',{method:'POST',headers:{'Content-Type':'application/json','X-Orbit':'compose'},cache:'no-store',redirect:'error',body:JSON.stringify(body)})
 const data=result.ok&&/ndjson/.test(result.headers.get('content-type'))?await readStream(result,onText):await result.json().catch(()=>({error:'Orbit did not return a response. HTTP '+result.status}))

 countUsage(id,data.usage)
 if(!result.ok||data.error)throw Error(data.error||'Model unavailable.')
 return data.text
 }
 function reset(){key='';cloud='';conversation=[];model=null;modelName='';$('ai').textContent='Models'}
 function select(id,restore=false){
 if(id==='helium')key=''
 cloud=id;conversation=[];model=cloudModel;modelName=choices[id];$('ai').textContent=modelName;if(restore)return;$('modal').close();say(modelName+' selected. Free-form edits will use the API.')
 if(typeof resumeWish==='function')resumeWish()
 }
 $('ai').onclick=async()=>{
 await restored
 if(thinking||pending)return say('Wait for the current edit to finish.')
 show('Music director','<p>Choose a model to turn a mood or a reference into an original arrangement. Direct commands work without a model. If an answer has a mistake, Orbit asks up to two more times to correct it, which adds to API usage. AI review adds one more request for musical refinements.</p><label for="claudeKey">Anthropic API key</label><input id="claudeKey" type="password" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="sk-ant-…" style="display:block;width:100%;margin:10px 0;border:1px solid #ffffff50;border-radius:12px;padding:10px 12px;cursor:text;background:#130f1a"><label style="display:flex;align-items:center;gap:8px;margin:12px 0"><input id="rememberKey" type="checkbox" style="flex:none;width:18px;height:18px;accent-color:#e98ada">Remember on this device and reconnect on startup</label><button id="forgetKey" hidden>Forget key</button><select id="variant"  aria-label="Claude model" style="background:#392846"><option value="opus">Opus · richest writing</option><option value="sonnet">Sonnet · balanced</option><option value="haiku">Haiku · fastest</option></select><button id="connect" style="color:#241125;background:#ffd6be">Use Claude</button><button id="testConnection">Test connection</button><button id="disconnect">Disconnect</button><p id="notice" role="status"></p><p>Saving is optional. Use a private browser profile. This site can use the saved key. Disconnect ends this session. Forget key removes the saved copy. Orbit relays it to Anthropic with each Claude edit. Test connection checks access without generating music. Edits may incur API charges.</p><p>Cloud models receive prompts, recent edits and musical notes. Your recordings stay on this device.</p><div id="providers"></div><button id="localMode">On-device AI</button><button id="rules">Direct commands</button>')
 const input=$('claudeKey'),notice=$('notice'),box=$('providers')
 $('variant').value=['opus','haiku'].includes(cloud)?cloud:'sonnet'
 $('disconnect').hidden=!key
 const remember=$('rememberKey'),forget=$('forgetKey')
 remember.checked=saved;forget.hidden=!saved
 if(storageError)notice.textContent='Saved key unavailable. Forget it or use a temporary key.'
 forget.onclick=async()=>{
 try{await vault('erase');saved=false;storageError=false;input.value='';reset();$('modal').close();say('Saved key removed. Direct commands active.')}
 catch{notice.textContent='Could not remove key. Clear site data in your browser.'}
 }
 const test=$('testConnection')
 test.onclick=async()=>{
 const candidate=input.value.trim()||key
 if(!/^sk-ant-[A-Za-z0-9_-]{15,500}$/.test(candidate)){notice.textContent='Paste an Anthropic API key first.';return}
 const id=$('variant').value
 test.disabled=true;notice.textContent='Checking '+choices[id]+'…'
 try{
 const response=await fetch('/api/orbit/compose',{method:'POST',headers:{'Content-Type':'application/json','X-Orbit':'compose'},cache:'no-store',redirect:'error',body:JSON.stringify({id,check:true,anthropicKey:candidate})})
 const info=await response.json()
 notice.textContent=info.ok?choices[id]+' is accessible. Select Use Claude to compose.':info.error||'Unable to check model.'
 }catch{notice.textContent='Unable to contact Orbit. Reload the page and try again.'}
 finally{test.disabled=false}
 }
 if(key){input.placeholder='Key in use · paste to replace';notice.textContent='Using '+choices[cloud]+' in this tab. '+spent()}
 else if(typeof wish==='string'&&wish)notice.textContent='Connect a model to compose “'+wish.slice(0,80)+'”. Your request will run as soon as you do.'
 $('modal').addEventListener('close',()=>{input.value=''},{once:true})
 $('connect').onclick=async()=>{
 const candidate=input.value.trim()||key
 if(!/^sk-ant-[A-Za-z0-9_-]{15,500}$/.test(candidate)){notice.textContent='Paste an Anthropic API key starting with sk-ant-.';return}
 const id=$('variant').value
 try{
 if(remember.checked)await persist(candidate,id)
 else if(saved){await vault('erase');saved=false}
 }catch{notice.textContent='Unable to update saved key. Check browser storage permissions.';return}
 key=candidate;input.value='';select(id)
 }
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('connect').click()}}
 $('disconnect').onclick=()=>{reset();$('modal').close();say('Key cleared. Direct commands active.')}
 $('localMode').onclick=()=>{reset();$('modal').close();enable()}
 $('rules').onclick=()=>{reset();$('modal').close();say('Direct music commands enabled.')}
 try{
 let cfg=await (await fetch('/api/orbit/models',{cache:'no-store'})).json()
 for(let [id,title] of Object.entries(choices)){
 if(!(id==='helium'?cfg.gemini:cfg.claude))continue
 const b=document.createElement('button');b.textContent=title+' · Included';b.onclick=()=>{key='';select(id)};box.append(b)
 }
 if(location.hostname==='127.0.0.1'){
 const local=document.createElement('div')
 box.append(local)
 const list=await (await fetch('/api/orbit/ollama')).json()
 if(!list.models?.length)local.textContent='For local AI, run Ollama with an installed model and reopen Models.'
 for(const name of (list.models||[]).filter(x=>!/embed/i.test(x))){
 const btn=document.createElement('button')
 btn.textContent='Ollama · '+name
 btn.onclick=()=>{
 reset();modelName=name
 model=async prompt=>{
 const result=await fetch('/api/orbit/ollama',{method:'POST',headers:{'content-type':'application/json','X-Orbit':'compose'},body:JSON.stringify({model:name,prompt})})
 const data=await result.json();if(!result.ok)throw Error(data.error)
 return data.text
 }
 $('ai').textContent='Ollama';$('modal').close();say(name+' ready for local composition.')
 }
 local.append(btn)
 }
 }
 }catch{}
 }
 if(typeof window.addEventListener==='function')window.addEventListener('pagehide',()=>{if(key)reset();let input=$('claudeKey');if(input)input.value=''})
})()
