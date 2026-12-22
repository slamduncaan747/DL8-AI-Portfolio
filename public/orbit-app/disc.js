// The song pressed into a disc. One turn is one loop, and each instrument is a band of grooves.
// Light splits into colour across the grooves the way it does on a real disc, so the playhead is simply a light.
const DISC_IN=.25,DISC_OUT=.965,DISC_VIEW=.32
const discShader=`precision highp float;
uniform vec2 res,at,mouse;uniform float R,tilt,roll,spin,head,play,near,night,pulse,wave,turn,t,lines,gain,focus,flash;uniform vec2 band;uniform sampler2D song;
const float TAU=6.2831853;
float g1(float x,float c,float w){x=(x-c)/w;return exp(-x*x);}
vec3 rainbow(float x){return vec3(g1(x,.74,.17)+.30*g1(x,.04,.09),g1(x,.48,.15),g1(x,.20,.13)+.12*g1(x,.02,.1));}
// Several orders of the spectrum overlap, wider and paler each time.
vec3 split(float u){return rainbow(fract(u))+.55*rainbow(fract(u*.62+.31))+.28*rainbow(fract(u*.41+.67));}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec2 lay(vec2 p,out float s){float c=cos(tilt),q=${DISC_VIEW}*sin(tilt);float y=p.y/(c+q*p.y);s=1./(1.-q*y);return vec2(p.x/s,y);}
vec3 streak(vec2 q,float r,float a,float tight,float shift,out float beam){
 vec2 n=q/max(r,.001),d=vec2(cos(a),sin(a));float along=dot(d,n),across=d.x*n.y-d.y*n.x;
 beam=exp(-across*across*tight)*smoothstep(0.,.35,along);
 return split(r*1.75+shift+across*across*2.6+across*.25);
}
void main(){
 vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y),p=(px-at)/R;
 float cr=cos(roll),sr=sin(roll);p=mat2(cr,sr,-sr,cr)*p;
 float s,e;vec2 q=lay(p,s);float r=length(q),soft=1.6/(R*max(.35,cos(tilt)));
 // The page: warm paper by day, near black in full screen.
 vec2 uv=px/res;
 vec3 c=mix(vec3(.932,.934,.926)-.030*uv.y,vec3(.030,.031,.035)-.010*uv.y,night);
 vec2 drop=lay(p-vec2(-sr*.10,.05+.12*sin(tilt)),e);float dr=length(drop);
 c*=1.-(.34-.1*night)*smoothstep(1.16,.80,dr)*smoothstep(.0,.2,dr);c*=1.-.16*exp(-max(0.,dr-1.)*5.);
 // In the dark the disc is lit from behind, so its edge reads against the page.
 float halo=exp(-max(0.,length(lay(p-vec2(.10,-.10),e))-.80)*2.1);c+=night*gain*vec3(.052,.055,.066)*halo;
 float beam,b2,b3,b4,sweep=head*TAU-TAU*.25;
 vec2 eye=mouse*.55;float drift=t*.045,ripple=wave*.22*exp(-pow((r-1.1+wave)*9.,2.));
 float bend=dot(q,eye)*.55+ripple;
 vec3 c1=streak(q,r,sweep,mix(16.,46.,near),bend+t*.02,beam);
 vec3 c2=streak(q,r,-.72+eye.x*1.7+eye.y*.6+drift*.5,7.,bend+.35,b2);
 vec3 c3=streak(q,r,2.05-eye.x*1.2+drift*.3,13.,bend*1.3+.8,b3);
 vec3 c4=streak(q,r,3.7+eye.y*1.6-drift*.4,24.,bend+.15,b4);
 float show=mix(1.,.30,near),lead=mix(.55,1.05+.5*pulse,near)*mix(1.,.55,near*(1.-play));
 vec3 light=c1*beam*lead+(c2*b2*.95+c3*b3*.42+c4*b4*.30)*show;
 light*=gain;float grey=dot(light,vec3(.3,.5,.2));light=mix(light,vec3(grey)*vec3(1.02,1.,1.04),.34);
 float white=pow(beam,7.)*lead*.42+(pow(b2,8.)*.38+pow(b3,8.)*.2)*show;
 // Colour spills off the edge onto the paper.
 white*=gain;
 if(r>1.){float away=r-1.;vec3 thrown=light*(exp(-away*8.)*.30+exp(-away*2.1)*mix(.09,.20,near));vec3 spill=light*exp(-away*7.);c=mix(c*(1.-.11*spill.gbr-.09*spill.brg),c+thrown,night);}
 // Thickness, seen when the disc leans.
 vec2 low=lay(p-vec2(0.,.030*sin(tilt)),e);float rl=length(low);
 vec3 side=vec3(.10)+light*.32+.35*pow(abs(low.x),6.);
 c=mix(c,side,smoothstep(1.+soft,1.-soft,rl)*smoothstep(.985,1.,r));
 float body=smoothstep(1.+soft,1.-soft,r)*smoothstep(.128-soft,.128+soft,r);
 if(body>0.){
 float wide=R*s*cos(tilt)/lines,ridge=smoothstep(2.2,4.5,wide),groove=.5+.5*cos(r*lines*TAU);
 float plain=1.-smoothstep(${DISC_IN-.045},${DISC_IN-.03},r)*smoothstep(${DISC_OUT+.012},${DISC_OUT},r);
 vec3 d=vec3(.020,.021,.024)+.030*smoothstep(1.,-.6,q.y+q.x*.5);
 d+=light*mix(1.,.38+1.05*groove,ridge*(1.-plain))*(.72-.42*plain);d+=white;
 d*=1.-.35*(1.-groove)*ridge*(1.-plain);
 // Notes: matte silver at rest, their own colour while they sound.
 if(plain<1.){
 float turnAt=fract((atan(q.y,q.x)-spin)/TAU+.25);
 vec4 n=texture2D(song,vec2(turnAt,(r-${DISC_IN})/${DISC_OUT-DISC_IN}));
 float on=max(n.r,max(n.g,n.b)),gone=fract(head-turnAt)*turn,hot=play*exp(-gone*.42);
 vec3 ink=n.rgb/max(on,.02);
 d=mix(d,mix(vec3(.70,.71,.73),ink,.18+.44*near)*(.5+.5*on)*(.80+.20*groove)+light*.55,smoothstep(.04,.3,on)*mix(.42,.80,near)*(1.-plain));
 float here=step(band.x,(r-${DISC_IN})/${DISC_OUT-DISC_IN})*step((r-${DISC_IN})/${DISC_OUT-DISC_IN},band.y);
 d*=1.-focus*(1.-here)*.62;d+=here*(focus*.9+flash*1.3)*(on*ink+.05*(1.-plain)*groove);
 d+=on*(ink*1.25+.30)*hot*(1.-focus*(1.-here)*.7);
 }
 float lip=smoothstep(mix(.022,.013,night),.0,abs(r-mix(.988,.992,night)))+smoothstep(.014,.0,abs(r-.139));
 d+=lip*(.16+.10*night+.5*light+.25*pow(max(0.,-q.y),2.));
 c=mix(c,d,body);
 }
 // Depth inside the hole.
 c*=1.-.30*smoothstep(.128,.085,r)*0.-.42*smoothstep(.10,.130,r)*step(r,.130)*(1.-night);
 c+=(hash(gl_FragCoord.xy+fract(t))-.5)/200.;
 gl_FragColor=vec4(c,1.);
}`
function makeDisc(){
 const c=document.createElement('canvas'),gl=c.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 if(!gl)throw Error('No WebGL')
 const program=gl.createProgram()
 for(const [type,text] of [[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,discShader]]){
 const x=gl.createShader(type);gl.shaderSource(x,text);gl.compileShader(x)
 if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x)||'Shader')
 gl.attachShader(program,x)
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Link')
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
 const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
 const spots={},u=k=>spots[k]??=gl.getUniformLocation(program,k)
 // Start at full sharpness, then settle on the finest size this machine draws smoothly.
 let scale=Math.min(2,window.devicePixelRatio||1),slow=0
 return {
 press(sheet){gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,sheet)},
 draw(ctx,w,h,o,late=0){
 if(late>58){if(++slow>14&&scale>.5){scale*=.78;slow=0}}else if(slow>0)slow-=.1
 const k=Math.min(scale,Math.sqrt(3.6e6/(w*h))),W=Math.max(2,Math.round(w*k)),H=Math.max(2,Math.round(h*k))
 if(c.width!==W||c.height!==H){c.width=W;c.height=H}
 gl.viewport(0,0,W,H)
 gl.uniform2f(u('res'),W,H);gl.uniform2f(u('at'),o.x*k,o.y*k);gl.uniform1f(u('R'),o.R*k);gl.uniform2f(u('mouse'),o.mx||0,o.my||0)
 for(const [key,v] of Object.entries({tilt:0,roll:0,spin:0,head:0,play:0,near:0,night:0,pulse:0,wave:0,turn:64,t:0,lines:84,gain:1,focus:0,flash:0}))gl.uniform1f(u(key),o[key]??v)
 gl.uniform2f(u('band'),...(o.band||[0,0]));gl.drawArrays(gl.TRIANGLES,0,3);ctx.drawImage(c,0,0,w,h)
 }
 }
}
