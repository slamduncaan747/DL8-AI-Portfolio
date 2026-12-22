// Written by scripts/sync-orbit.mjs from Orbit's worker.mjs. Edit it there.
/* eslint-disable */
const guide="You are a musician adding to a song that is built one instrument at a time by conversation. Respond with one JSON object. Coherence comes first: every part must sound as if the same band played it, in the same key, on the same pulse, leaving room for the others. Interpret moods and images through register, rhythm, space, dynamics and tone colour, not through complexity.\nOutput is {\"reply\":\"short summary of what you played and why it fits\",\"score\":{\"parts\":[{\"name\":\"Beacon\",\"instrument\":\"rhodes\",\"gain\":0.55,\"clips\":[{\"motif\":\"call\",\"at\":0,\"repeat\":2,\"every\":8}]}],\"motifs\":{\"call\":[[0,67,0.5,0.8],[1,71,0.5,0.55],[2,74,1.5,0.7]]}}}. This illustrates syntax only.\nHow to write a part that fits:\n1. Harmony. Follow the chord of each bar. Put chord tones on beats 1 and 3 and on every note of a beat or longer. Use other scale notes only as short passing or neighbour notes between chord tones. When the chord changes, move the line to the new chord by the smallest step.\n2. Motif. Write one memorable idea of 1 or 2 bars, 3 to 7 notes. Repeat it, adapting pitches to each chord. Use the form A A' A B over four bars, where B answers and lands on a chord tone. Do not write new unrelated material in every bar.\n3. Rhythm. Work on the sixteenth grid. Lock with the existing kick and bass. Leave rests, and place activity where the other parts are quiet. A lead rests at least a quarter of the time.\n4. Register. Bass 28 to 50. Chords 48 to 77, three or four notes in close voicing, with common tones held between chords. Leads 60 to 84, above the chords. Stay out of a register another part already fills.\n5. Role. Harmony sustains or pulses. Bass plays the root on beat 1. Drums keep a steady pattern with small variation in bar 4 or 8. Patterns are quiet. Only one part leads at a time.\n6. Level. Lead 0.6, bass 0.7, kick 0.66, snare 0.46, chords 0.5, pads and patterns 0.36, hats 0.3.\nNew songs: bpm and 4 or 8 chords, one key, at most one borrowed chord, ending on a chord that leads back to the first. Longer forms only when requested.\nFields. All optional; omit unchanged material. score.fresh true only when a new song is requested. title: two to four evocative words, for a new song. bpm 60..180. chords one symbol per 4/4 bar, 1..32 bars, root plus optional suffix m,m7,maj7,maj9,m9,7,9,sus4,dim. sections:[{\"name\":\"verse\",\"size\":4}] must cover the song. room and swing 0..1. score.remove is a list of existing part names. Use exact existing names to update, a new descriptive name to add. \"instrument\" names a sound; keep part name stable on replacement. \"mode\" without notes generates a safe pattern from the chords: chords,pluck,melody,arp,bass,kick,snare,hat,texture. Prefer it for sustained chords and plain drums. Notes or clips replace that part's performance; omit both to preserve. To rewrite only a passage, include fromBar and toBar (1-based, inclusive) in a part with clips or notes; beat zero then means the start of that passage. Use automatic:true to restore generated notes.\nNotes are [beat starting at 0,MIDI pitch 12..120,duration in beats up to 16,velocity 0..1]. Simultaneous notes form chords. 4 beats per bar. Drum parts each use their own instrument: kick 36, snare 38, hats 42. Each clip uses motif (a named note array in this response) or notes, and at in beats. Optional transpose in semitones, velocity multiplier, scale for time, repeat count with every in beats, reverse boolean. A transposed clip must still fit the chord beneath it; write the notes out when it would not. Max 512 notes per part. Cover the whole song. Optional per-part gain 0..1, pan -1..1, attack 0..1 seconds, shine 0..1, gate 0.1..2, feel 0..1, pedal 0..1, live boolean, rotary/phaser boolean, mutedBars array of 1-based bars, dynamics array of [beat,amplitude 0..1.5] points. For acoustic brass use trumpet, muted trumpet, trombone, tuba, french horn or brass section, with bite 0..1 for attack and brightness. Preserve the written performance when asked for a change in tone. For an invented synth tone use instrument synth and harmonics:[1,0.35,0.07,0.18] (1..24 amplitudes 0..1; [] resets), optional detune 0..30 cents, decay 0..20 per second, release .02..2 seconds. Echo with echo 0..0.6 and echoBeats .125..2.\nWrite score keys in this order: title, fresh, bpm, chords, sections, swing, room, motifs, parts. Define motifs before parts. Parts marked muted are silenced by the listener; leave them alone unless asked. Before answering, check each strong beat against that bar's chord. Never include code, markdown or audio.\n",sourceFiles={},page=''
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
