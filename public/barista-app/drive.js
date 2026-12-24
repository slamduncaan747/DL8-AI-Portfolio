// Drives the robot from sliders with the real simulator: MuJoCo in the browser, plus the
// environment's own arm controller. Robot frame: x right, y forward, z up. Metres and radians.
const {sin,cos,min,max,abs,hypot}=Math;
const HOME={left:[.35,.75,-.7,-1.95,1.1,-.1,.55],right:[-.35,.75,.7,-1.95,1.1,.1,-.55]},JN=['syaw','spitch','uroll','elbow','wpitch','wyaw','hroll'];
const LO=[-2.4,-1.6,-2.4,-2.6,-2,-1.7,-3],HI=[2.4,1.9,2.4,.05,2,1.7,3],TQ=[90,90,60,60,25,20,15],KP=[5000,5000,3000,4000,1500,900,500],QM=[2,2,2.5,2.5,3,3,4];
const TICK=.01,SUB=5,START=-.8,FORCE=40;
const mul=(A,B)=>{const C=Array(9);for(let i=0;i<3;i++)for(let j=0;j<3;j++)C[i*3+j]=A[i*3]*B[j]+A[i*3+1]*B[3+j]+A[i*3+2]*B[6+j];return C},tr=A=>[A[0],A[3],A[6],A[1],A[4],A[7],A[2],A[5],A[8]],col=(A,j)=>[A[j],A[3+j],A[6+j]];
const rx=a=>[1,0,0,0,cos(a),-sin(a),0,sin(a),cos(a)],ry=a=>[cos(a),0,sin(a),0,1,0,-sin(a),0,cos(a)],rz=a=>[cos(a),-sin(a),0,sin(a),cos(a),0,0,0,1];
const sub=(a,b)=>a.map((v,i)=>v-b[i]),ad=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>hypot(...a),clip=(v,a,b)=>max(a,min(b,v));
const rv=R=>{const v=[R[7]-R[5],R[2]-R[6],R[3]-R[1]],s=len(v)/2,a=Math.atan2(s,(R[0]+R[4]+R[8]-1)/2);return s<1e-9?[0,0,0]:v.map(x=>x/2/s*a)};
const rod=v=>{const a=len(v);if(a<1e-12)return[1,0,0,0,1,0,0,0,1];const[x,y,z]=v.map(t=>t/a),c=cos(a),s=sin(a),t=1-c;return[t*x*x+c,t*x*y-s*z,t*x*z+s*y,t*x*y+s*z,t*y*y+c,t*y*z-s*x,t*x*z-s*y,t*y*z+s*x,t*z*z+c]};
const turn=(R,G,step)=>{const v=rv(mul(G,tr(R))),a=len(v);return a<1e-9||step>=a?G:mul(rod(v.map(x=>x*step/a)),R)};
export const rot=(yaw,pitch,roll)=>mul(mul(rz(yaw),rx(pitch)),ry(roll));

function fk(arm,q){
  let p=[arm=='left'?-.21:.21,.04,1.24],R=rz(q[0]);const J=[];const ax=(a,o)=>J.push([a,o]);
  ax([0,0,1],p);ax(col(R,0),p);R=mul(R,rx(q[1]));ax(col(R,1),p);R=mul(R,ry(q[2]));p=ad(p,col(R,1),.40);ax(col(R,0),p);R=mul(R,rx(q[3]));
  p=ad(p,col(R,1),.38);ax(col(R,0),p);R=mul(R,rx(q[4]));ax(col(R,2),p);R=mul(R,rz(q[5]));p=ad(p,col(R,1),.15);ax(col(R,1),p);R=mul(R,ry(q[6]));
  return{p,R,J:J.map(([a,o])=>[...cross(a,sub(p,o)),...a])};                                    // J[joint] = [linear, angular]
}
function solve6(A,b){const n=6,M=A.map((r,i)=>[...r,...b[i]]);for(let i=0;i<n;i++){let k=i;for(let r=i+1;r<n;r++)if(abs(M[r][i])>abs(M[k][i]))k=r;[M[i],M[k]]=[M[k],M[i]];for(let r=0;r<n;r++)if(r!=i){const f=M[r][i]/M[i][i];for(let c=i;c<M[r].length;c++)M[r][c]-=f*M[i][c]}}return M.map((r,i)=>r.slice(n).map(v=>v/r[i]))}
function ik(arm,q,p,R,limit){                                                                     // one damped least-squares step
  const f=fk(arm,q),W=[1,1,1,.35,.35,.35],e=[...sub(p,f.p),...rv(mul(R,tr(f.R)))].map((v,i)=>v*W[i]),A=f.J.map(c=>c.map((v,i)=>v*W[i]));
  const G=W.map((_,i)=>W.map((_,j)=>A.reduce((s,c)=>s+c[i]*c[j],0)+(i==j?.0009:0))),rest=HOME[arm].map((h,i)=>i==6?0:.02*(h-q[i])),Ar=W.map((_,i)=>A.reduce((s,c,j)=>s+c[i]*rest[j],0));
  const y=solve6(G,e.map((v,i)=>[v,Ar[i]]));let dq=A.map((c,j)=>.6*c.reduce((s,v,i)=>s+v*y[i][0],0)+rest[j]-c.reduce((s,v,i)=>s+v*y[i][1],0));
  const k=min(1,...dq.map((d,i)=>limit[i]/max(abs(d),1e-9)));return{q:dq.map((d,i)=>clip(q[i]+d*k,LO[i]+.01,HI[i]-.01)),J:f.J};
}

export async function open(names,progress=()=>{}){
  const r=await fetch('mujoco.wasm'),rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;progress(n)}
  const [mod,xml]=await Promise.all([import('./mujoco.js'),fetch('bar.xml').then(r=>r.text())]);
  const mj=await mod.default({wasmBinary:new Uint8Array(await new Blob(parts).arrayBuffer())}),m=mj.MjModel.from_xml_string(xml),d=new mj.MjData(m);
  const id=(t,n)=>mj.mj_name2id(m,t,n),body=names.map(n=>id(1,n)),act=n=>id(19,n),jq=n=>m.jnt_qposadr[id(3,n)],A=['left','right'],cup=id(1,'cup0');
  const qa={},ca={},ga={},gf={};for(const a of A){qa[a]=JN.map(j=>jq(a+'_'+j));ca[a]=JN.map(j=>act(a+'_'+j));ga[a]=['f1','f2'].map(f=>act(a+'_'+f));gf[a]=['f1','f2'].map(f=>jq(a+'_'+f))}
  const bx=jq('base_x'),bc=['x','y','yaw'].map(k=>act('base_'+k));let S,left=0;
  const ctrl=()=>{const c=d.ctrl;c[bc[0]]=S.base;c[bc[1]]=c[bc[2]]=0;for(const a of A){ca[a].forEach((i,j)=>c[i]=S[a].q[j]);for(const i of ga[a])c[i]=S[a].gs/2}};
  function reset(){
    mj.mj_resetData(m,d);S={base:START,goal:START,v:0};left=0;d.qpos[bx]=START;
    for(const a of A){const f=fk(a,HOME[a]);S[a]={q:[...HOME[a]],p:f.p,R:f.R,G:f.p,GR:f.R,g:.115,gs:.10};qa[a].forEach((i,j)=>d.qpos[i]=HOME[a][j]);for(const i of gf[a])d.qpos[i]=.05}
    for(const i of [...ga.left,...ga.right]){m.actuator_forcerange[i*2]=-25;m.actuator_forcerange[i*2+1]=25}
    ctrl();mj.mj_forward(m,d);
  }
  function reach(a){
    const s=S[a],q=qa[a].map(i=>d.qpos[i]),real=fk(a,q),dd=sub(s.G,s.p),n=len(dd),t=len(rv(mul(s.GR,tr(s.R)))),sp=.3,time=max(n/sp,t/min(2,6*sp)),f=time<=TICK?1:TICK/time;
    let p=ad(s.p,dd,f);const R=turn(s.R,s.GR,t*f+(f==1?1e-9:0)),off=sub(p,real.p),k=len(off);if(k>.04)p=ad(real.p,off,.04/k);
    s.p=p;s.R=turn(real.R,R,.35);const r=ik(a,s.q,s.p,s.R,QM.map(v=>v*TICK));s.q=r.q.map((v,i)=>clip(v,q[i]-TQ[i]/KP[i]-.05,q[i]+TQ[i]/KP[i]+.05));
    ca[a].forEach((c,i)=>{const j=r.J[i],w=min(TQ[i],FORCE*hypot(j[0],j[1],j[2])+.05*FORCE*hypot(j[3],j[4],j[5])+1);m.actuator_forcerange[c*2]=-w;m.actuator_forcerange[c*2+1]=w});
  }
  function tick(){
    const g=S.goal-S.base;if(abs(g)>1e-6){S.v=min(.55,.06+1.2*abs(g),S.v+.6*TICK);S.base=clip(S.base+Math.sign(g)*min(abs(g),S.v*TICK),d.qpos[bx]-.08,d.qpos[bx]+.08)}else S.v=0;
    for(const a of A){const s=S[a],w=d.qpos[gf[a][0]]+d.qpos[gf[a][1]];s.gs=clip(s.gs+clip(s.g-s.gs,-.001,.001),w-.02,w+.02);reach(a)}
    const was=Float64Array.from(d.ctrl);ctrl();const st=Array.from(d.ctrl,(v,i)=>(v-was[i])/SUB);d.ctrl.set(was);
    for(let k=0;k<SUB;k++){const c=d.ctrl;for(let i=0;i<st.length;i++)c[i]+=st[i];mj.mj_step(m,d)}
    if(!Number.isFinite(d.qpos[0]))reset();
  }
  reset();
  return{reset,
    hand(a,p,R){S[a].G=p;S[a].GR=R},grip(a,w){S[a].g=w},drive(x){S.goal=x},START,
    run(dt){left=min(left+dt,.05);while(left>=TICK){tick();left-=TICK}},
    pose(B){const x=d.xpos,q=d.xquat;body.forEach((b,i)=>{const o=B[names[i]];o.position.set(x[b*3],x[b*3+1],x[b*3+2]);o.quaternion.set(q[b*4+1],q[b*4+2],q[b*4+3],q[b*4])})},
    get base(){return d.qpos[bx]},cup(){const p=[...d.xpos.slice(cup*3,cup*3+3)];return{p,up:d.xmat[cup*9+8],hand:min(...A.map(a=>{const h=id(1,a+'_hand');return hypot(p[0]-d.xpos[h*3],p[1]-d.xpos[h*3+1],p[2]-d.xpos[h*3+2])}))}},
    state(a){const f=fk(a,qa[a].map(i=>d.qpos[i]));return{p:f.p,w:d.qpos[gf[a][0]]+d.qpos[gf[a][1]]}}};
}
