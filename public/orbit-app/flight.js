// Instanced, bevelled prisms. Each instance corresponds to one scheduled note.
// z measures distance in sixteenth notes from the playhead.
const flightVertex=`#version 300 es
precision highp float;
layout(location=0) in vec4 pose;
layout(location=1) in vec4 shape;
layout(location=2) in vec4 tint;
uniform vec4 view;
uniform vec2 motion;
out vec3 albedo;
out vec3 world;
out float progress;
out float edge;
out float light;
void main(){
 int cell=gl_VertexID/6;
 int side=cell%12;
 int band=cell/12;
 int slot=gl_VertexID%6;
 int ring=band+((slot==2||slot==4||slot==5)?1:0);
 float j=float(side)+((slot==1||slot==2||slot==4)?1.:0.);
 float theta=6.2831853*min(j,shape.w)/shape.w+pose.w;
 float depth=ring<=1?0.:ring==2?.055:ring==3?.94:1.;
 float bevel=ring==0||ring==5?0.:ring==1||ring==4?.82:1.;
 float z=pose.x+shape.z*depth;
 float a=pose.y+sin(motion.x)*.012*depth;
 vec2 radial=vec2(cos(a),sin(a));
 vec2 local=vec2(cos(theta),sin(theta))*shape.xy*bevel;
 // Secondary shape attributes encode instrument silhouettes.
 float kind=floor(tint.w/2.);
 if(kind==1.)local*=vec2(1.1,.68);
 if(kind==2.)local*=ring==1||ring==4?.25:1.;
 if(kind==3.)local*=ring==2||ring==3?1.:.67;
 if(kind==4.)local*=1.-.68*depth;
 vec2 xy=radial*(pose.z+local.y)+vec2(-radial.y,radial.x)*local.x;
 xy+=vec2(.003*z*sin(z*.10+motion.x),.004*z*cos(z*.115+motion.x));
 float w=1.+z*.215;
 gl_Position=vec4(xy*view.xy+view.zw*w,w-1.18,w);
 world=vec3(xy,z*.21);
 albedo=tint.rgb;
 progress=depth;
 edge=band==1||band==3?1.:0.;
 light=mod(tint.w,2.);
}`
const flightFragment=`#version 300 es
precision highp float;
in vec3 world;
in vec3 albedo;
in float progress;
in float edge;
in float light;
out vec4 frag;
void main(){
 vec3 n=normalize(cross(dFdx(world),dFdy(world)));
 vec3 eye=normalize(vec3(0.,0.,-1.)-world);
 vec3 key=normalize(vec3(-.42,-.82,-.38));
 float diffuse=.36+.6*abs(dot(n,key));
 float spec=pow(abs(dot(n,normalize(key+eye))),23.);
 float rim=pow(1.-abs(dot(eye,n)),3.);
 float trace=.15*pow(max(0.,cos(progress*50.)),20.);
 vec3 c=albedo*(diffuse+.33*(1.-progress)+trace+light*.42);
 c+=vec3(.8,.91,1.)*(spec*.83+edge*.56+rim*.32+light*.15);
 float fog=smoothstep(2.,14.,world.z);
 frag=vec4(mix(c,vec3(.99,.63,.91),fog*.7),1.);
}`
function flightRenderer(){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true})
 if(!gl)return null
 const program=gl.createProgram()
 for(let [type,code] of [[gl.VERTEX_SHADER,flightVertex],[gl.FRAGMENT_SHADER,flightFragment]]){
 const shader=gl.createShader(type);gl.shaderSource(shader,code);gl.compileShader(shader)
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
 gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST)
 const view=gl.getUniformLocation(program,'view'),motion=gl.getUniformLocation(program,'motion')
 const data=new Float32Array(3200*12)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
 for(let i=0;i<3;i++){
 gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16);gl.vertexAttribDivisor(i,1)
 }
 return (blocks,w,h,D,phase,pulse)=>{
 if(gl.isContextLost())return false
 if(canvas.width!==cv.width||canvas.height!==cv.height){canvas.width=cv.width;canvas.height=cv.height}
 gl.viewport(0,0,canvas.width,canvas.height)
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform4f(view,D*2/w,-D*2/h,.06*Math.sin(phase),.14-.05*Math.cos(phase*1.6))
 gl.uniform2f(motion,phase,pulse)
 let i=0
 for(const b of blocks){
 const color=parseInt(b.color.slice(1),16)
 data.set([b.z,b.a,b.r,b.twist,b.width,b.height,b.length,b.sides,(color>>16)/255,(color>>8&255)/255,(color&255)/255,2*({piano:1,arp:2,kick:3,hat:3,snare:3,lead:4}[b.kind]||0)+Math.max(0,1-Math.abs(b.z)*.64)],i)
 i+=12
 }
 if(i){
 gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,i)
 gl.drawArraysInstanced(gl.TRIANGLES,0,360,i/12)
 g.save();g.setTransform(cv.width/w,0,0,cv.height/h,0,0)
 g.drawImage(canvas,0,0,w,h);g.restore()
 }
 return true
 }
}
let flight
