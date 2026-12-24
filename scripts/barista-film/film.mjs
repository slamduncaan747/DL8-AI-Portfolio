/*
 * Films BaristaBench's recorded latte for the home page. Run from a folder holding both files here and
 * the packages in coffee-bench/promo/package.json, with COFFEE_BENCH pointing at that repo:
 *
 *   node film.mjs square 1440 1440 square      the wall's loop
 *   node film.mjs wide 1600 800 wide           the eleven steps (their lengths are repeated in components/lab/LatteSteps.tsx)
 *   node film.mjs wide 1600 800 test 0.5       one still from the middle of each shot
 */
import{chromium}from'playwright-core';import http from'http';import fs from'fs';import{spawn}from'child_process';
const[,,cut,w,h,out,...only]=process.argv,ty={html:'text/html',js:'text/javascript',json:'application/json',css:'text/css',woff2:'font/woff2'};
const root=u=>u.startsWith('/site/')?(process.env.COFFEE_BENCH??'../coffee-bench')+u:'.'+u;
const sv=http.createServer((q,r)=>{const f=root(q.url.split('?')[0]);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':ty[f.split('.').pop()]||'text/plain'});r.end(fs.readFileSync(f))}).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('pageerror',e=>console.log(e.message));await p.goto(`http://localhost:${sv.address().port}/film.html?w=${w}&h=${h}&cut=${cut}`);await p.waitForFunction('window.ready',null,{timeout:120000});
const S=await p.evaluate('SHOTS'),N=await p.evaluate('FRAMES');const jpg=async n=>Buffer.from((await p.evaluate(n=>frame(n),n)).split(',')[1],'base64');const t=Date.now();
if(only.length){for(const s of S)fs.writeFileSync(`${out}_${s.name.replace(/ /g,'')}.jpg`,await jpg(Math.round(s.from+(s.to-s.from)*+only[0])));console.log((Date.now()-t)/S.length,'ms/frame',N,'frames')}
else{fs.writeFileSync(out+'.json',JSON.stringify(S));const f=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-c:v','libx264','-crf','12','-preset','veryfast','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709:out_range=tv','-force_key_frames',S.map(s=>s.from/30).join(','),out+'.mp4'],{stdio:['pipe','inherit','inherit']});
for(let n=0;n<N;n++){if(!f.stdin.write(await jpg(n)))await new Promise(r=>f.stdin.once('drain',r))}f.stdin.end();await new Promise(r=>f.on('exit',r));console.log('done',(Date.now()-t)/N)}
await b.close();process.exit()
