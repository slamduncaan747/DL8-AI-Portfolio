// Written by scripts/sync-orbit.mjs from Orbit's worker.mjs. Edit it there.
/* eslint-disable */
const guide="You are the musician and producer in a live writing session. Respond with one JSON object. Infer the musical intention from even a poetic or vague brief, commit to a specific interpretation and compose the actual music. Make audible, coherent changes. A broad creative request gives you discretion over harmony, pulse, feel, orchestration, silence, texture, register, dynamics and structure. A precise request limits your scope. Preserve the identity of an existing idea unless asked for a fresh one. Consider why it works, leave room for a foreground, develop motifs with variation and write a contrasting answer. A more exciting part need not be louder. Avoid piling on tracks. Do not simply name a genre, list edits, or explain a plan.\nPreferred output is {\"reply\":\"short summary of what changed\",\"score\":{\"bpm\":108,\"chords\":[\"Em7\",\"Am7\",\"D7\",\"Gmaj7\"],\"swing\":0.09,\"room\":0.23,\"motifs\":{\"call\":[[0,67,0.5,0.8],[0.75,71,0.25,0.55],[1,74,1.4,0.71]]},\"parts\":[{\"name\":\"Beacon\",\"instrument\":\"rhodes\",\"gain\":0.61,\"clips\":[{\"motif\":\"call\",\"at\":0},{\"motif\":\"call\",\"at\":8,\"transpose\":-2,\"scale\":1.5,\"velocity\":0.8}]}]}}. This illustrates syntax only. Choose your own music.\nAll fields optional. Omit unchanged material. score.fresh true only to start anew. bpm 60..180. chords one symbol per 4/4 bar, 1..32 bars, root plus optional suffix m,m7,maj7,maj9,m9,7,9,sus4,dim. Repeat chords for sustained harmony. Optional sections:[{\"name\":\"verse\",\"size\":4}] must cover the song. room and swing 0..1. score.remove is a list of existing part names. Use exact existing names to update, new names to add. \"instrument\" names a sound; keep part name stable on replacement. \"mode\" for automatic patterns: chords,pluck,melody,arp,bass,kick,snare,hat,texture. For freedom write notes directly instead. Explicit notes or clips replace that part's performance; omit both to preserve. To rewrite only a passage, include fromBar and toBar (1-based, inclusive) in a part with clips or notes; beat zero then means the start of that passage. Leave other parts out. Use automatic:true to restore generated notes.\nNotes are [beat starting at 0,MIDI pitch 12..120,duration in beats up to 16,velocity 0..1]. Simultaneous notes form chords. Fractional beats and rests welcome. 4 beats per bar. Drum parts each use their own instrument. Each clip uses motif (a named note array in this response) or notes, and at in beats. Optional transpose in semitones, velocity multiplier, scale for time, repeat count with every in beats, reverse boolean. Stay in bounds. Max 512 notes per part. Use a few compact motifs and varied placements instead of verbose repetition. Optional per-part gain 0..1, pan -1..1, attack 0..1 seconds, shine 0..1, gate 0.1..2, feel 0..1, pedal 0..1, live boolean, rotary/phaser boolean, mutedBars array of 1-based bars, dynamics array of [beat,amplitude 0..1.5] points interpolated across notes. For acoustic brass use trumpet, muted trumpet, trombone, tuba, french horn or brass section. Use idiomatic registers, space to breathe, varied articulations and dynamic arcs. Use bite 0..1 for brass attack and brightness (natural .48, brilliant .92). Do not add synthetic harmonics to acoustic instruments. Preserve the written performance when asked for a change in tone. For an invented synth tone use instrument synth and harmonics:[1,0.35,0.07,0.18] (design 1..24 harmonic amplitudes 0..1 from fundamental up, overrides samples; use [] to reset), optional detune 0..30 cents, decay 0..20 per second, release .02..2 seconds. Add an echo with echo 0..0.6 and echoBeats .125..2 (default .75). Weigh the bass against kick, keep headroom. For a new song write a distinctive lead or hook, bass and accompaniment in complementary rhythms, build an arc over 4-16 bars unless otherwise requested. Use the whole song. Follow the user's style and mood above all. Never include code, markdown or audio.\nBegin with \"title\": two to four evocative words, inside score, for a new song. Write score keys in this order: title, fresh, bpm, chords, sections, swing, room, motifs, parts. The listener hears each part the moment you finish writing it, so order parts as entrances: harmony or pulse first, then bass, then foreground, then colour. Define motifs before parts so every part is complete by itself.\nFor a new song from a mood or an image, compose 16 bars or more with named sections that differ in density and register, unless a loop is requested. Let parts rest with mutedBars. Give the second half a reason to exist. Translate images into concrete musical choices: what is near, what is far, what moves, what repeats, what is missing.\nParts marked muted are silenced by the listener in the mixer. Leave them alone unless asked.\n",sourceFiles={},page=''
const models=new Map([['helium','gemini-helium'],['opus','claude-opus-5-6'],['sonnet','claude-sonnet-5-6'],['haiku','claude-haiku-5-5']])
// Thinking shares max_tokens with the answer on these models, so leave room for both.
const OUTPUT_LIMIT=32000,TIME_LIMIT=280000
const providerError=(status)=>({401:'API key rejected. Open Models and replace the key.',403:'This key cannot access the selected model.',404:'Model unavailable. Choose another model in Models.',429:'Provider quota or rate limit reached.',400:'Provider rejected the request. Check billing and model access.',529:'Provider overloaded. Try later.'})[status]||'Provider unavailable. Try later.'
const stopError=r=>r==='max_tokens'?'Model returned an incomplete score. Try fewer bars.':r==='refusal'?'The model declined this request. Try different wording.':''
const usageOf=u=>u?{input:u.input_tokens||0,output:u.output_tokens||0,cacheRead:u.cache_read_input_tokens||0,cacheWrite:u.cache_creation_input_tokens||0}:null
// Reduce Anthropic server-sent events to newline-delimited {text}, {done,usage} or {error}.
function relay(body,controller,finish){
 const enc=new TextEncoder(),dec=new TextDecoder(),reader=body.getReader()
 let buffer='',usage={},stop='',ended=false
 return new ReadableStream({
 async pull(out){
 const send=x=>out.enqueue(enc.encode(JSON.stringify(x)+'\n'))
 const close=async last=>{ended=true;send(last);await finish(usageOf(usage));out.close()}
 try{
 while(!ended){
 const {value,done}=await reader.read()
 if(done)return close({error:'The connection to the model ended early.'})
 buffer+=dec.decode(value,{stream:true})
 const lines=buffer.split('\n');buffer=lines.pop()
 let text=''
 for(const line of lines){
 if(!line.startsWith('data:'))continue
 const e=JSON.parse(line.slice(5))
 if(e.type==='message_start')usage={...e.message?.usage}
 else if(e.type==='content_block_delta'&&e.delta?.type==='text_delta')text+=e.delta.text
 else if(e.type==='message_delta'){stop=e.delta?.stop_reason||stop;usage={...usage,...e.usage}}
 else if(e.type==='error'){if(text)send({text});return close({error:'Provider interrupted the response. Try again.'})}
 else if(e.type==='message_stop'){
 if(text)send({text})
 const problem=stopError(stop)
 return close(problem?{error:problem,usage:usageOf(usage)}:{done:true,usage:usageOf(usage)})
 }
 }
 if(text)return send({text})
 }
 }catch{
 if(!ended)await close({error:controller.signal.aborted?'Provider timed out. No automatic retry.':'The connection to the model was lost.'})
 }
 },
 async cancel(){controller.abort();await finish(usageOf(usage))}
 })
}
const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}})
const fail=(error,status)=>json({error},status)
export default {async fetch(req,env){
 const url=new URL(req.url)
 if(url.pathname==='/'||url.pathname==='/index.html')return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8','cache-control':'no-store','X-Content-Type-Options':'nosniff'}})
 if(!req.headers.get('oai-authenticated-user-id'))return fail('Sign in to Orbit.',401)
 if(url.pathname==="/api/source"&&req.method==="GET")return json(sourceFiles)
 if(url.pathname==='/api/models'&&req.method==='GET')return json({gemini:!!env.GEMINI_API_KEY,claude:!!env.ANTHROPIC_API_KEY})
 if(url.pathname!=='/api/compose'||req.method!=='POST')return fail('Unknown route.',404)
 if(req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json'||req.headers.get('x-orbit')!=='compose')return fail('Open Orbit directly to send edits.',403)
 let data
 try{if(Number(req.headers.get('content-length'))>50000)return fail('Edit too long.',413);data=await req.json()}catch{return fail('Invalid request.',400)}
 const probe=data?.check===true&&data?.id!=='helium',model=models.get(data?.id),input=probe?'check':data?.prompt
 if(!model||typeof input!=='string'||!input.trim()||input.length>28000)return fail('Invalid model or edit length.',400)
 const google=data.id==='helium'
 if(data.anthropicKey!==undefined&&(google||typeof data.anthropicKey!=='string'||!/^sk-ant-[A-Za-z0-9_-]{15,500}$/.test(data.anthropicKey)))return fail('Invalid provider or key format.',400)
 const own=!!data.anthropicKey
 const key=google?env.GEMINI_API_KEY:(data.anthropicKey||env.ANTHROPIC_API_KEY)
 if(!key)return fail('Add the provider secret and redeploy Orbit.',503)
 // Requests on the site's key belong to an account. METER is an optional binding that owns plans and quotas.
 const account=req.headers.get('oai-authenticated-user-id'),meter=own||probe?null:env.METER
 if(meter){
 const plan=await meter.allow(account,model).catch(()=>({ok:false,reason:'Could not check your plan. Try again.'}))
 if(!plan?.ok)return fail(plan?.reason||'Your plan has no compositions left.',402)
 }
 const record=async usage=>{if(meter&&usage)try{await meter.record(account,{model,...usage})}catch{console.error('Orbit metering failure')}}
 const headers={'content-type':'application/json',...(google?{'x-goog-api-key':key,'Api-Revision':'2026-05-20'}:{'x-api-key':key,'anthropic-version':'2023-06-01'})}
 const body=google?{model,input:guide+'\n'+input,store:false,generation_config:{max_output_tokens:OUTPUT_LIMIT}}:{model,max_tokens:OUTPUT_LIMIT,output_config:{effort:data.effort==='low'?'low':'medium'},system:[{type:'text',text:guide,cache_control:{type:'ephemeral'}}],messages:[{role:'user',content:input}],...(data.stream===true?{stream:true}:{})}
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),probe?12000:TIME_LIMIT)
 let streaming=false
 try{
 const url=google?'https://generativelanguage.googleapis.com/v1beta/interactions':probe?'https://api.anthropic.com/v1/models/'+model:'https://api.anthropic.com/v1/messages'
 // Manual avoids the Workers fetch_redirect_error compatibility requirement. Never follow a redirect with credentials.
 let resp=await fetch(url,{method:probe?'GET':'POST',headers,body:probe?undefined:JSON.stringify(body),redirect:'manual',signal:controller.signal})
 // Only retry a definitive missing-model error, never an ambiguous paid request.
 if(!google&&resp.status===404){
 const catalog=await fetch('https://api.anthropic.com/v1/models',{headers,redirect:'manual',signal:controller.signal})
 if(catalog.ok){
 const match=(await catalog.json()).data?.find(item=>/^claude-[a-z0-9.-]+$/.test(item.id)&&item.id.includes(data.id)&&item.id!==model)
 if(match){
 if(probe)return json({ok:true,model:match.id})
 body.model=match.id
 resp=await fetch(url,{method:'POST',headers,body:JSON.stringify(body),redirect:'manual',signal:controller.signal})
 }
 }
 }
 if(resp.status>=300&&resp.status<400)return fail('Provider redirected the request. Orbit stopped without forwarding credentials.',502)
 if(!resp.ok){
 const reason=providerError(resp.status)
 return fail(reason+' (HTTP '+resp.status+')',resp.status>=500?502:resp.status)
 }
 if(!google&&!probe&&data.stream===true&&resp.body){
 streaming=true
 return new Response(relay(resp.body,controller,async usage=>{clearTimeout(timer);await record(usage)}),{headers:{'content-type':'application/x-ndjson','cache-control':'no-store','x-accel-buffering':'no'}})
 }
 let result
 try{result=await resp.json()}catch{return fail('Provider returned an unreadable response.',502)}
 if(probe)return result?.id?json({ok:true}):fail('No model details returned.',502)
 await record(usageOf(result.usage))
 const problem=stopError(result.status==='incomplete'?'max_tokens':result.stop_reason)
 if(problem)return fail(problem,502)
 const content=google?result.steps?.filter(x=>x.type==='model_output').at(-1)?.content:result.content
 const text=Array.isArray(content)&&content.filter(x=>x?.type==='text').map(x=>x.text).join('').trim()
 if(!text||text.length>48000)return fail('Model did not return an edit.',502)
 return json({text,usage:google?null:usageOf(result.usage)})
 }catch{
 const timeout=controller.signal.aborted
 console.error('Orbit provider failure',google?'gemini':'claude',timeout?'timeout':'transport')
 return fail(timeout?'Provider timed out. No automatic retry.':'Orbit could not connect to the provider. Check the connection under Models.',timeout?504:502)
 }finally{if(!streaming)clearTimeout(timer)}
}}
