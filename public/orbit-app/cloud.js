let cloud=''
// id: provider, name, when to pick it, then dollars per million tokens (input, output, cache read).
const MODELS={
 opus:['anthropic','Claude Opus','richest writing',4,20,.2],sonnet:['anthropic','Claude Sonnet','balanced',2,10,.1],haiku:['anthropic','Claude Haiku','fastest',.1,.5,.01],
 astra:['openai','GPT Astra','richest writing',8,40,.4],sol:['openai','GPT Sol','balanced',2,10,.1],luna:['openai','GPT Luna','fastest',.1,.5,.01],
 carbon:['google','Gemini Carbon','richest writing',4,20,.2],neon:['google','Gemini Neon','balanced',3,15,.15],helium:['google','Gemini Helium','fastest',1.5,7.5,.075]
}
const PROVIDERS={anthropic:['Anthropic','sonnet','https://platform.claude.com/settings/keys'],openai:['OpenAI','sol','https://platform.openai.com/api-keys'],google:['Google Gemini','neon','https://aistudio.google.com/api-keys']}
// Tell whose key was pasted. Google publishes no key format, so anything unlike the others is treated as Google's.
const keyOwner=k=>/^sk-ant-[A-Za-z0-9_-]{15,500}$/.test(k)?'anthropic':/^sk-(?!ant-)[A-Za-z0-9_-]{15,500}$/.test(k)?'openai':/^(?!sk-)[A-Za-z0-9._-]{20,500}$/.test(k)?'google':''
const ledger={calls:0,input:0,output:0,cost:0}
// An estimate from list prices, so people using their own key can see what a session costs.
function countUsage(id,u){
 if(!u)return
 const [,,,i,o,r]=MODELS[id]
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

const planCall=async(path,body={})=>{
 const r=await fetch('/api/orbit/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Orbit':'plan'},cache:'no-store',body:JSON.stringify(body)}),data=await r.json().catch(()=>({}))
 if(!r.ok||data.error)throw Error(data.error||'Orbit did not respond. Try again.')
 return data
}
;(()=>{
 let key='',plan=null,onPlan=false,warned=false,saved=false,storageError=false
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
 const restored=(async()=>{
 if(!window.indexedDB)return
 try{
 const entry=await vault('read')
 if(!entry)return
 saved=true
 const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:entry.iv},entry.cryptoKey,entry.data)
 const value=new TextDecoder().decode(bytes)
 if(!MODELS[entry.id]||keyOwner(value)!==MODELS[entry.id][0])throw Error()
 if(!model&&!thinking){key=value;select(entry.id,{quiet:true})}
 }catch{storageError=true}
 })()
 async function loadPlan(){
 try{const r=await fetch('/api/orbit/plan',{cache:'no-store'});plan=r.ok?await r.json():null}catch{plan=null}
 return plan
 }
 async function cloudModel(prompt,{onText,effort}={}){
 // The server adds the composer guide itself, which also lets the provider cache it.
 if(typeof composerGuide==='string'&&prompt.startsWith(composerGuide))prompt=prompt.slice(composerGuide.length)
 const id=cloud,body={id,prompt,effort,stream:true},mine=!!key
 if(key)body.key=key
 const result=await fetch('/api/orbit/compose',{method:'POST',headers:{'Content-Type':'application/json','X-Orbit':'compose'},cache:'no-store',redirect:'error',body:JSON.stringify(body)})
 const data=result.ok&&/ndjson/.test(result.headers.get('content-type'))?await readStream(result,onText):await result.json().catch(()=>({error:'Orbit did not return a response. HTTP '+result.status}))
 if(mine)countUsage(id,data.usage)
 if(onPlan&&!mine){
 // Refresh what is left after the server has counted this request.
 setTimeout(async()=>{await loadPlan();badge();if(plan?.active&&plan.used>=80&&plan.used<100&&!warned){warned=true;say(100-plan.used+'% of this month’s allowance is left. Haiku makes it last longer.')}},result.ok?2500:0)
 if(['spent','card','ended'].includes(data.code))planStop(data.code)
 }else if(mine&&[401,403].includes(result.status))open('That key was refused. '+(data.error||'Check it with your provider.'))
 if(!result.ok||data.error)throw Error(data.error||'Model unavailable.')
 return data.text
 }
 // The header button says what is composing, and on the plan how much is left.
 function badge(){
 const b=$('ai');b.textContent=model?modelName:'Connect AI'
 b.classList?.toggle('on',!!model);if(!b.dataset)return
 if(onPlan&&plan?.active){b.dataset.left=100-(+plan.used||0)+'% left';b.classList?.toggle('low',plan.used>=80)}else delete b.dataset.left
 }
 function reset(){key='';cloud='';onPlan=false;conversation=[];model=null;modelName='';badge()}
 function select(id,{quiet=false,member=false}={}){
 if(member)key=''
 onPlan=member;cloud=id;conversation=[];model=cloudModel;modelName=MODELS[id][1];badge()
 if(typeof showNext==='function')showNext()
 if(quiet)return
 $('modal').close();say(modelName+' is ready. Describe anything you want to hear.')
 if(typeof resumeWish==='function')resumeWish()
 }
 async function subscribe(button,note){
 button.disabled=true;button.textContent='Opening secure checkout…'
 try{location.href=(await planCall('checkout')).url}
 catch(e){button.disabled=false;button.textContent='Try again';note.textContent=e.message}
 }
 async function portal(button,note){
 button.disabled=true
 try{location.href=(await planCall('portal')).url}catch(e){button.disabled=false;note.textContent=e.message}
 }
 // The access code is the only way back in, so it gets a copy button wherever it appears.
 async function showCode(box){
 box.innerHTML='<div class=codeLine><input readonly aria-label="Access code"><button class=main>Copy</button></div><p class=fine role=status>Paste this under “I have an access code” on another device. Anyone who has it can use your plan.</p>'
 const [field,button,note]=[box.querySelector('input'),box.querySelector('button'),box.querySelector('p')]
 try{field.value=(await planCall('code')).code}catch(e){box.querySelector('div').remove();note.textContent=e.message;return}
 button.onclick=async()=>{try{await navigator.clipboard.writeText(field.value);button.textContent='Copied'}catch{field.select();note.textContent='Press ⌘C or Ctrl+C to copy.'}}
 }
 const crest='<canvas class=crest aria-hidden=true></canvas>'
 const press=(where,look)=>{const c=typeof paintDisc==='function'&&document.querySelector?.(where);if(c)paintDisc(c,look)}
 // Moments when the plan needs the person: allowance used, card declined, subscription over.
 function planStop(code){
 const [title,text,action]={
 spent:['That’s this month’s allowance','AI composing on your plan is back on '+(plan?.until||'your next billing date')+'. Your song is safe, and playing, whistling, mixing and exporting all still work. To keep composing now, use your own key.','Use my own key'],
 card:['Your last payment didn’t go through','Update your card and composing carries on where you left it. Your song is safe.','Update card'],
 ended:['Your Orbit Plan has ended','Restart it to keep composing with AI, or switch to your own key. Your songs stay in this browser either way.','See options']
 }[code]
 wish=code==='card'?'':asked
 show(title,crest+'<p class=big id=stopTitle></p><p id=stopText></p><div class=row><button id=stopGo class=main></button><button id=stopLater>Not now</button></div><p id=stopNote role=status></p>','stop')
 press('#modal .crest');$('stopTitle').textContent=title;$('stopText').textContent=text;$('stopGo').textContent=action
 $('stopGo').onclick=()=>code==='card'?portal($('stopGo'),$('stopNote')):open()
 $('stopLater').onclick=()=>{wish='';$('modal').close()}
 }
 function planPanel(){
 const box=$('planPanel'),p=plan
 if(!box)return
 box.hidden=!p;if(!p)return box.innerHTML=''
 box.className=p.member&&p.active?'member':''
 if(p.member&&p.active){
 const used=Math.min(100,+p.used||0)
 box.innerHTML='<h3>Orbit Plan <span class="pill'+(p.ending?' warn':'')+'">'+(p.ending?'Ending':'Active')+'</span></h3><p class=cost>'+(100-used)+'%<small>of this month left</small></p><div class=gauge role=img aria-label="'+(100-used)+'% of this month’s allowance left"><i style="width:'+(100-used)+'%"></i></div><p id=planUntil></p><div class=row><button id=usePlan class=main>'+(onPlan&&cloud==='sonnet'?'Using Claude Sonnet':'Compose with Sonnet')+'</button><button id=usePlanFast title="Uses far less of your allowance">'+(onPlan&&cloud==='haiku'?'Using Haiku':'Haiku, lasts longer')+'</button></div><div class="row small"><button id=managePlan>Billing and invoices</button><button id=planCode>Use on another device</button><button id=leavePlan>Sign out</button></div><div id=planMore></div><p id=planNote role=status></p>'
 $('planUntil').textContent=p.ending?'Cancelled. The plan works until '+p.until+'.':'Renews '+p.until+' at $'+(+p.price||20)+'.'
 $('usePlan').onclick=()=>select('sonnet',{member:true});$('usePlanFast').onclick=()=>select('haiku',{member:true})
 $('planCode').onclick=()=>showCode($('planMore'))
 $('managePlan').onclick=()=>portal($('managePlan'),$('planNote'))
 $('leavePlan').onclick=async()=>{
 $('planMore').innerHTML='<p>Save this code before you sign out. It is the only way back into your plan.</p><div id=lastCode></div><div class=row><button id=reallyLeave>Sign out of this browser</button></div>'
 showCode($('lastCode'))
 $('reallyLeave').onclick=async()=>{try{await planCall('signout');if(onPlan)reset();await loadPlan();planPanel()}catch(e){$('planNote').textContent=e.message}}
 }
 return
 }
 const card=p.member&&['past_due','unpaid'].includes(p.status)
 box.innerHTML='<canvas aria-hidden=true></canvas><h3>Orbit Plan</h3><p class=cost>$'+(+p.price||20)+'<small>a month</small></p><p id=planPitch></p><div class=buy><button id=buyPlan class=main></button><details id=haveCode><summary>I have an access code</summary><div class=row><input id=planCodeInput type=password autocomplete=off spellcheck=false placeholder="orbit-…" aria-label="Access code"><button id=enterCode>Sign in</button></div></details><p id=planNote role=status></p></div>'
 press('#planPanel canvas')
 $('planPitch').textContent=card?'Your last payment didn’t go through. Update your card to carry on.':'Claude composes for you, no key to set up. A monthly allowance on Sonnet and Haiku. Cancel any time.'
 $('buyPlan').textContent=card?'Update card':p.open?p.member?'Restart the plan':'Subscribe':'Opening soon'
 $('buyPlan').disabled=!p.open;$('haveCode').hidden=!p.open
 $('buyPlan').onclick=()=>(card?portal:subscribe)($('buyPlan'),$('planNote'))
 $('enterCode').onclick=async()=>{
 try{await planCall('signin',{code:$('planCodeInput').value});await loadPlan();select('sonnet',{member:true})}
 catch(e){$('planNote').textContent=e.message}
 }
 }
 if($('billing'))$('billing').onclick=()=>$('ai').onclick()
 $('ai').onclick=async()=>{
 await restored
 if(thinking||pending)return say('Wait for the current edit to finish.')
 return open()
 }
 async function open(problem=''){
 const waiting=typeof wish==='string'&&wish
 show(waiting?'One thing before Orbit can write that':model?'Composing with '+modelName:'Choose who composes','<p id=connectLead></p><div class=ways><section id=planPanel hidden></section><section class=way><h3>Your own key</h3><p>Free in Orbit. You pay the provider for what you use. Get a key from '+Object.values(PROVIDERS).map(([name,,url])=>'<a href="'+url+'" target=_blank rel=noopener>'+name+'</a>').join(', ').replace(/, (?=[^,]*$)/,' or ')+'.</p><input id=apiKey type=password autocomplete=off spellcheck=false autocapitalize=off placeholder="Paste an API key" aria-label="API key"><label id=variantRow>Model <select id=variant></select></label><label class=check><input id=rememberKey type=checkbox> Remember on this device</label><div class=row><button id=connect class=main>Connect</button><button id=testConnection>Test key</button></div><p id=notice role=status></p><div class="row small"><button id=disconnect>Disconnect</button><button id=forgetKey>Forget saved key</button></div><details id=localModels><summary>Models on this computer</summary><div id=providers class=row></div></details></section></div><p class=fine>Orbit passes your key to the provider with each request and never stores it on our servers. A remembered key is encrypted in this browser. <a href=/orbit/write-up target=_blank>How your key is used</a>.</p>','connect')
 $('connectLead').textContent=waiting?'“'+waiting.slice(0,90)+'” needs an AI model. Connect one and it plays right away.':'An AI model turns moods and references into music. Suggestions, whistling, mixing and commands like “add a piano” are free without one.'
 const input=$('apiKey'),notice=$('notice'),box=$('providers'),remember=$('rememberKey'),forget=$('forgetKey')
 const fill=owner=>{
 const own=owner||'anthropic',list=Object.entries(MODELS).filter(([,m])=>m[0]===own)
 $('variant').innerHTML=list.map(([id,m])=>'<option value='+id+'>'+m[1]+' · '+m[2]+'</option>').join('')
 $('variant').value=cloud&&MODELS[cloud][0]===own?cloud:PROVIDERS[own][1]
 $('variant').dataset&&($('variant').dataset.owner=own)
 }
 let owner=key?keyOwner(key):'anthropic';fill(owner);planPanel()
 input.oninput=()=>{
 const found=keyOwner(input.value.trim());if(!found)return
 if(found!==owner){owner=found;fill(owner)}
 notice.textContent=PROVIDERS[found][0]+' key recognised.'
 }
 $('disconnect').hidden=!key;remember.checked=saved;forget.hidden=!saved
 if(problem)notice.textContent=problem
 if(storageError)notice.textContent='The saved key could not be read. Forget it, or paste a key again.'
 forget.onclick=async()=>{
 try{await vault('erase');saved=false;storageError=false;input.value='';if(key)reset();$('modal').close();say('Saved key removed.')}
 catch{notice.textContent='Could not remove the key. Clear site data in your browser.'}
 }
 // The model list can lag behind a paste that never fired an input event, so match them here.
 const chosen=()=>{
 const candidate=input.value.trim()||key,found=keyOwner(candidate)
 if(!found){notice.textContent='Paste an API key from Anthropic, OpenAI or Google first.';return null}
 if(MODELS[$('variant').value]?.[0]!==found){owner=found;fill(found)}
 return {candidate,id:$('variant').value}
 }
 const test=$('testConnection')
 test.onclick=async()=>{
 const pick=chosen();if(!pick)return
 test.disabled=true;notice.textContent='Checking '+MODELS[pick.id][1]+'…'
 try{
 const response=await fetch('/api/orbit/compose',{method:'POST',headers:{'Content-Type':'application/json','X-Orbit':'compose'},cache:'no-store',redirect:'error',body:JSON.stringify({id:pick.id,check:true,key:pick.candidate})})
 const info=await response.json()
 notice.textContent=info.ok?MODELS[pick.id][1]+' works with this key.':info.error||'Unable to check model.'
 }catch{notice.textContent='Unable to contact Orbit. Reload the page and try again.'}
 finally{test.disabled=false}
 }
 if(key&&!problem){input.placeholder='Key in use · paste to replace';notice.textContent='Using '+MODELS[cloud][1]+'. '+spent()}
 $('modal').addEventListener('close',()=>{input.value=''},{once:true})
 $('connect').onclick=async()=>{
 const pick=chosen();if(!pick)return
 try{
 if(remember.checked)await persist(pick.candidate,pick.id)
 else if(saved){await vault('erase');saved=false}
 }catch{notice.textContent='Unable to update the saved key. Check browser storage permissions.';return}
 key=pick.candidate;input.value='';select(pick.id)
 }
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('connect').click()}}
 $('disconnect').onclick=()=>{reset();$('modal').close();say('Key cleared. Direct commands still work.')}
 loadPlan().then(()=>{planPanel();badge()})
 if(typeof location==='undefined'||location.hostname!=='127.0.0.1')return
 // Running on your own computer: offer keys from its environment and local Ollama models.
 try{
 const cfg=await (await fetch('/api/orbit/models',{cache:'no-store'})).json()
 for(const [id,m] of Object.entries(MODELS)){
 if(!cfg[m[0]])continue
 const b=document.createElement('button');b.textContent=m[1]+' · from this computer';b.onclick=()=>{key='';select(id)};box.append(b)
 }
 const list=await (await fetch('/api/orbit/ollama')).json()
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
 badge();$('modal').close();say(name+' ready for local composition.')
 }
 box.append(btn)
 }
 }catch{}
 }
 if(typeof window.addEventListener!=='function')return
 window.addEventListener('pagehide',()=>{if(key)reset();const input=$('apiKey');if(input)input.value=''})
 ;(async()=>{
 const arrival=location.hash
 if(/^#(welcome|plan-problem|connect|plan|pricing)$/.test(arrival))history.replaceState(null,'','/')
 await Promise.all([restored,loadPlan()])
 if(plan?.active&&!model&&!thinking)select('sonnet',{quiet:true,member:true})
 if(/^#(connect|plan|pricing)$/.test(arrival))return open()
 if(arrival==='#welcome'&&plan?.active){
 show('Welcome to Orbit',crest+'<p class=big>You’re in. Claude is ready to compose.</p><p>Save your access code. There is no password, so this is how you open the plan on another device or get back in.</p><div id=welcomeCode></div><div class=row><button id=welcomeGo class=main>Start composing</button></div>','welcome')
 press('#modal .crest')
 showCode($('welcomeCode'));$('welcomeGo').onclick=()=>{$('modal').close();$('text').focus()}
 }else if(arrival==='#plan-problem'||arrival==='#welcome'){
 show('Payment not confirmed','<p id=planTrouble></p><div class=row><button id=troubleOk class=main>Reload</button></div>')
 $('troubleOk').onclick=()=>location.reload()
 $('planTrouble').textContent='Orbit could not confirm that checkout. If you were charged, do not pay again.'+(plan?.support?' Email '+plan.support+' and we will sort it out.':' Reload the page in a minute.')
 }
 })()
})()
