// The café, rebuilt around motion recorded from the simulator. Units are metres, z is up.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const C={red:0xc8803f,deep:0x8a5228,cream:0xe9d3b4,milk:0xf6eadb,bean:0x24130c,blue:0xf6eadb,pink:0xc8803f,gold:0x9a6236,black:0x160b07,wall:0x4a2c1d};
const ramp=(()=>{const t=new T.DataTexture(new Uint8Array([0,120,255]),3,1,T.RedFormat);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t})();
// Flat look: three tones per colour, no gloss.
const phys=(color,{transparent,opacity,side,map,depthWrite}={})=>{const o={gradientMap:ramp,color:color?.isColor?color:color};for(const[k,v]of Object.entries({transparent,opacity,side,map,depthWrite}))if(v!==undefined)o[k]=v;return new T.MeshToonMaterial(o)};

export async function load(url){
  const [meta,buf]=await Promise.all([fetch(url+'.json').then(r=>r.json()),fetch(url+'.bin').then(r=>r.arrayBuffer())]);
  return {...meta,data:new Int16Array(buf)};
}

// One file with everything: numbers as JSON, the recorded motion as base64 16-bit integers.
export async function loadOne(url,progress=()=>{}){
  const r=await fetch(url),rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;progress(n)}
  const m=JSON.parse(await new Blob(parts).text()),b=atob(m.b64),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);delete m.b64;return{...m,data:new Int16Array(u.buffer)};
}

export function build(R){
  const g=R.geo,X=g.x,K=g.const,Z=K.TOP,S=new T.Group(),B={},upd=[];
  const add=(geo,mat,p=[0,0,0],r=[0,0,0],to=S)=>{const m=new T.Mesh(geo,mat);m.position.set(...p);m.rotation.set(...r);m.castShadow=m.receiveShadow=true;to.add(m);return m};
  const rb=(x,y,z,r=.01,s=4)=>new RoundedBoxGeometry(x,y,z,s,Math.min(r,x/2.01,y/2.01,z/2.01));
  const cyl=(a,b,h,s=48)=>{const c=new T.CylinderGeometry(a,b,h,s);c.rotateX(Math.PI/2);return c};           // along z
  const lathe=(pts,s=64)=>{const c=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),s);c.rotateX(Math.PI/2);return c};
  const M={red:phys(C.red,{roughness:.55}),wall:phys(C.red,{roughness:.9}),stone:phys(0xecd8ba,{roughness:.22,clearcoat:.6,clearcoatRoughness:.15}),bean:phys(0x2b170e,{roughness:.45,clearcoat:.3}),
    chrome:phys(0xd8c4a8,{metalness:1,roughness:.09}),steel:phys(0xb49b7e,{metalness:1,roughness:.24}),black:phys(C.black,{roughness:.32,clearcoat:.6}),rubber:phys(0x1d100a,{roughness:.75}),
    white:phys(0xf6eadb,{roughness:.2,clearcoat:1,clearcoatRoughness:.06}),china:phys(0xfbf3e8,{roughness:.12,clearcoat:1,clearcoatRoughness:.03}),cream:phys(0xc8803f,{roughness:.25,clearcoat:.9}),
    blue:phys(C.blue,{roughness:.25,clearcoat:1}),pink:phys(C.pink,{roughness:.8}),glow:new T.MeshBasicMaterial({color:new T.Color(0xf0b878)}),warm:new T.MeshBasicMaterial({color:new T.Color(0xf6eadb)}),
    glass:phys(0xffffff,{roughness:.04,transparent:true,opacity:.12,clearcoat:1,depthWrite:false,side:2})};

  // ---- room: one seamless sweep of colour with a big pale sun on it
  const sw=new T.Shape(),W=30;const prof=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI/2;prof.push([1.35-1.2+1.2*Math.sin(a)+.35,1.2-1.2*Math.cos(a)])}
  const pts=[[-8,9],[-8,.9],[-7.7,.3],[-7.1,0],...prof,[1.7,9]],pos=[],ind=[];pts.forEach(([y,z],i)=>{pos.push(-W,y,z,W,y,z);if(i){const a=i*2;ind.push(a-2,a-1,a,a-1,a+1,a)}});
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(pos,3));rg.setIndex(ind);rg.computeVertexNormals();
  const room=add(rg,new T.MeshBasicMaterial({color:C.wall,side:2}));room.castShadow=false;const rs=add(rg,new T.ShadowMaterial({color:0x000000,opacity:.34,side:2}));rs.castShadow=false;rs.renderOrder=1;
  const sun=add(new T.CircleGeometry(1.0,128),new T.MeshBasicMaterial({color:C.red}),[(X.group+X.wand)/2,1.62,1.95],[Math.PI/2,0,0]);sun.castShadow=false;

  // ---- counter
  const H=g.half;add(rb(2*H+.06,.70,.045,.018),M.stone,[0,.31,Z-.0225]);add(rb(2*H,.60,Z-.11,.02),M.bean,[0,.33,(Z-.11)/2+.06]);
  const fl=new T.InstancedMesh(new T.CylinderGeometry(.03,.03,Z-.13,16).rotateX(Math.PI/2),M.bean,Math.floor(2*H/.066));fl.castShadow=fl.receiveShadow=true;const m4=new T.Matrix4();
  for(let i=0;i<fl.count;i++)fl.setMatrixAt(i,m4.makeTranslation(-H+.035+i*.066,.03,(Z-.13)/2+.06));S.add(fl);

  // ---- grinder
  const G=X.grinder;add(rb(.20,.24,.38,.035),M.black,[G,.45,Z+.19]);add(rb(.05,.17,.06,.018),M.chrome,[G,.265,K.CHUTE_Z+.03]);
  add(lathe([[.035,0],[.05,.02],[.095,.13],[.098,.2],[.094,.2]]),M.glass,[G,.45,Z+.38]);add(cyl(.10,.10,.018),M.black,[G,.45,Z+.588]);
  const bg=new T.SphereGeometry(.0085,12,8);bg.scale(1.35,1,.75);const bn=new T.InstancedMesh(bg,phys(0x4a2110,{roughness:.35,clearcoat:.5}),420);let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  for(let i=0;i<bn.count;i++){const h=rnd()*.13,r=(.045+h*.33)*Math.sqrt(rnd()),a=rnd()*6.28;bn.setMatrixAt(i,m4.makeRotationFromEuler(new T.Euler(rnd()*6,rnd()*6,rnd()*6)).setPosition(G+r*Math.cos(a),.45+r*Math.sin(a),Z+.395+h))}bn.castShadow=true;S.add(bn);
  add(cyl(.045,.045,.004),M.chrome,[G,.329,Z+.075],[Math.PI/2,0,0]);
  // ---- tamping post, knock box
  const P=X.tamper;add(rb(.07,.07,.30,.02),M.black,[P,.50,Z+.15]);add(rb(.055,.37,.03,.014),M.black,[P,.35,Z+.275]);add(cyl(.0245,.0245,.09),M.chrome,[P,K.WORK_Y,K.TAMP_Z+.045]);add(cyl(.031,.031,.010),M.blue,[P,K.WORK_Y,K.TAMP_Z+.083]);
  const N=X.knock;for(const[dx,dy,a,b]of[[-.085,0,.01,.17],[.085,0,.01,.17],[0,-.085,.18,.01],[0,.085,.18,.01]])add(rb(a,b,.08,.004),M.steel,[N+dx,.27+dy,Z+.04]);add(rb(.17,.17,.006,.002),M.rubber,[N,.27,Z+.004]);

  // ---- espresso machine
  const mid=(X.group+X.wand)/2,Y=K.WORK_Y;add(rb(.86,.28,.44,.035,6),M.chrome,[mid,.47,Z+.22]);add(rb(.88,.16,.13,.04,6),M.cream,[mid,.275,Z+.42]);add(rb(.80,.012,.30,.005),phys(0x7a4a2c),[mid,.327,Z+.20]);
  add(rb(.89,.30,.022,.01),M.chrome,[mid,.45,Z+.452]);add(rb(.52,.19,.018,.008),M.black,[(X.group+X.tap)/2,Y,Z+.008]);
  for(let i=0;i<15;i++)add(rb(.018,.165,.003,.001,2),M.chrome,[(X.group+X.tap)/2-.238+i*.034,Y,Z+.0165]);
  for(const s of[-1,1])add(rb(.022,.30,.45,.01),M.blue,[mid+s*.435,.44,Z+.23]);
  const cg=lathe([[.026,0],[.030,.002],[.038,.055],[.036,.055],[.029,.006],[0,.006]],40);for(let i=0;i<8;i++)for(let j=0;j<2;j++)add(cg,M.china,[mid-.33+i*.094,.41+j*.09,Z+.463]);
  const dial=(x,a)=>{add(cyl(.036,.036,.012),M.chrome,[x,.197,Z+.425],[Math.PI/2,0,0]);add(cyl(.030,.030,.013),M.china,[x,.1965,Z+.425],[Math.PI/2,0,0]);add(rb(.003,.002,.024,.001,1),M.red,[x+Math.sin(a)*.01,.1895,Z+.425+Math.cos(a)*.01],[0,a,0])};dial(X.group+.115,-.7);dial(X.group+.195,.6);
  add(cyl(.036,.040,.05),M.black,[X.group,Y,K.GROUP_Z+.026]);add(cyl(.05,.05,.03),M.chrome,[X.group,Y,K.GROUP_Z+.060]);
  for(const s of[0,Math.PI])for(const a of[-.25,0,.25]){const q=s+a;add(rb(.0164,.0132,.006,.002,2),M.chrome,[X.group+.046*Math.cos(q),Y+.046*Math.sin(q),K.GROUP_Z-.013],[0,0,q]);add(rb(.0044,.016,.05,.002,2),M.chrome,[X.group+.056*Math.cos(q),Y+.056*Math.sin(q),K.GROUP_Z+.01],[0,0,q])}
  add(cyl(.008,.008,.116),M.chrome,[X.tap,Y,K.SPOUT_Z+.06]);add(cyl(.013,.011,.02),M.chrome,[X.tap,Y,K.SPOUT_Z+.012]);add(cyl(.005,.005,.21),M.chrome,[X.wand,Y,K.WAND_Z+.108]);add(cyl(.007,.0045,.014),M.black,[X.wand,Y,K.WAND_Z+.01]);add(new T.SphereGeometry(.015,24,16),M.chrome,[X.wand,Y,Z+.378]);

  // ---- syrups
  const SY={vanilla:0xe8c48a,caramel:0xc27430,hazelnut:0x6b3d20};
  for(const f in SY){const x=X['pump:'+f];add(lathe([[0,0],[.032,0],[.034,.006],[.034,.12],[.016,.15],[.015,.17]]),M.glass,[x,.40,Z]);add(lathe([[0,.004],[.0305,.004],[.0315,.105],[0,.105]]),phys(SY[f],{roughness:.1,clearcoat:1}),[x,.40,Z]);add(cyl(.017,.017,.018),M.black,[x,.40,Z+.172]);
    add(cyl(.0345,.0345,.05),M.china,[x,.40,Z+.055]);}

  // ---- places to serve
  const mc=[C.milk,C.red,0x7a4a2c];Object.values(g.mats).forEach(([x,y],i)=>add(cyl(.07,.07,.002),phys(mc[i],{roughness:.6}),[x,y,Z+.0012]));
  const doll=(x,y,z0,h,c,c2,face)=>{const o=new T.Group();o.position.set(x,y,z0);o.rotation.z=face;(z0<0?S:(face?S:seats)).add(o);add(lathe([[0,0],[.15,0],[.17,.04],[.165,h*.45],[.11,h*.80],[.07,h*.86],[0,h*.86]]),phys(c,{roughness:.28,clearcoat:.8}),[0,0,0],[0,0,0],o);
    add(new T.SphereGeometry(.125,48,32),phys(c2,{roughness:.4,clearcoat:.4}),[0,0,h*.97],[0,0,0],o);for(const s of[-1,1])add(new T.SphereGeometry(.012,16,12),M.black,[s*.042,.117,h*.985],[0,0,0],o);
    const hair=add(new T.SphereGeometry(.132,48,24,0,6.284,0,1.25),phys(C.bean,{roughness:.5}),[0,-.008,h*.985],[Math.PI/2+.25,0,0],o);return o};
  const seats=new T.Group();S.add(seats);
  const pc=[[C.milk,0xe2b48c],[C.red,0x7d4d30],[0x7a4a2c,0xd39a6d],[0x7a4a2c,0xc08555],[C.milk,0xe2b48c],[C.red,0x6e4229]];
  Object.values(g.mats).forEach(([x],i)=>doll(x,.98,0,1.5,...pc[i],Math.PI));
  Object.values(g.tables).forEach(([x,y],i)=>{doll(x,y-.54,.0,1.18,...pc[i+3],0);add(cyl(K.TABLE_R,K.TABLE_R,.03,96),M.stone,[x,y,K.TABLE_H-.015],[0,0,0],seats);add(cyl(.03,.03,K.TABLE_H-.04),M.black,[x,y,K.TABLE_H/2],[0,0,0],seats);add(lathe([[.2,0],[.2,.01],[.05,.028],[0,.03]]),M.black,[x,y,0],[0,0,0],seats);
    for(let n=0;n<=i;n++)add(cyl(.022,.022,.002),M.red,[x+(n-i/2)*.07,y-.17,K.TABLE_H+.0008],[0,0,0],seats)});

  // ---- things that move
  R.bodies.forEach(n=>{const o=new T.Group();S.add(o);B[n]=o});
  const at=(n,geo,mat,p,r)=>add(geo,mat,p,r,B[n]);
  // robot
  at('base',lathe([[0,.05],[.25,.05],[.27,.09],[.268,.25],[.235,.31],[.12,.36],[0,.36]],96),M.white,[0,0,0]);at('base',cyl(.235,.235,.05),M.rubber,[0,0,.03]);at('base',new T.TorusGeometry(.268,.006,12,128),M.glow,[0,0,.17]);
  at('base',lathe([[.12,.34],[.085,.42],[.072,.55],[.068,1.1],[.10,1.2],[.10,1.27],[.06,1.31],[0,1.31]],64),M.white,[0,-.02,0]);at('base',cyl(.0735,.0735,.02),M.blue,[0,-.02,.62]);
  const bar=new T.CapsuleGeometry(.058,.34,12,40);bar.rotateZ(Math.PI/2);at('base',bar,M.white,[0,.01,1.24]);at('base',cyl(.03,.03,.22),M.black,[0,0,1.42]);
  const hd=new T.SphereGeometry(.105,64,48);hd.scale(1.25,.95,.86);at('base',hd,M.white,[0,.02,1.62]);const vs=new T.SphereGeometry(.105,64,48);vs.scale(1.06,.72,.62);at('base',vs,phys(0x0a0908,{roughness:.06,clearcoat:1}),[0,.052,1.62]);
  for(const s of[-1,1]){const ey=new T.CapsuleGeometry(.008,.012,8,16);ey.rotateX(Math.PI/2);at('base',ey,M.glow,[s*.043,.1175,1.625],[0,0,0]);at('base',cyl(.03,.03,.02),M.blue,[s*.13,.015,1.62],[0,Math.PI/2,0])}
  const tube=(L,a,b,y0)=>{const c=new T.LatheGeometry([[0,0],[a*.8,0],[a,.012],[b*1.02,L*.45],[b,L-.012],[b*.8,L],[0,L]].map(p=>new T.Vector2(...p)),48);c.translate(0,y0,0);return c};
  for(const a of['left','right']){const acc=a=='left'?M.black:M.red;
    at(a+'_shoulder',new T.SphereGeometry(.060,48,32),M.black);at(a+'_upper',tube(.30,.046,.040,.055),M.white);at(a+'_upper',new T.CylinderGeometry(.0475,.0475,.014,48),acc,[0,.10,0]);
    const j=new T.CylinderGeometry(.045,.045,.092,48);j.rotateZ(Math.PI/2);at(a+'_fore',j,M.black);const j2=new T.CylinderGeometry(.030,.030,.098,40);j2.rotateZ(Math.PI/2);at(a+'_fore',j2,M.chrome);
    at(a+'_fore',tube(.285,.038,.031,.045),M.white);at(a+'_fore',new T.CylinderGeometry(.0335,.0335,.010,48),acc,[0,.305,0]);const w=new T.CylinderGeometry(.031,.031,.062,40);w.rotateZ(Math.PI/2);at(a+'_wrist',w,M.black);const w2=new T.CylinderGeometry(.022,.022,.067,40);w2.rotateZ(Math.PI/2);at(a+'_wrist',w2,M.chrome);
    at(a+'_hand',new T.CylinderGeometry(.024,.027,.05,40),M.white,[0,-.108,0]);at(a+'_hand',rb(.126,.028,.038,.012),M.black,[0,-.072,0]);at(a+'_hand',rb(.05,.03,.041,.01),acc,[0,-.074,0]);
    for(const[f,s]of[['f1',1],['f2',-1]]){at(a+'_'+f,rb(.010,.098,.021,.004),M.black,[s*.007,-.007,0]);at(a+'_'+f,rb(.003,.055,.019,.001),M.rubber,[s*.0016,.012,0])}}
  // crockery
  const vessel=n=>{const[r,h,w,b]=g.vessels[n],H=h+b,z=-H/2;return{r,h,w,b,H,z}};
  const surf={};
  const label=(t,bg,fg)=>{const c=document.createElement('canvas');c.width=256;c.height=512;const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,256,512);x.fillStyle=fg;x.beginPath();x.arc(128,330,86,0,7);x.fill();x.font='700 60px "Gabarito Variable","Gabarito",sans-serif';x.textAlign='center';x.fillText(t,128,150,220);const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;q.anisotropy=8;return q};
  const col=s=>s&&s.split(' ').map(Number);const kinds={'0.90 0.93':['Whole','#f6eadb','#24130c'],'0.88 0.74':['Oat','#d9a878','#24130c'],'0.72 0.50':['Almond','#8a5228','#f6eadb'],'0.55 0.75':['Soy','#5c3622','#f6eadb']};
  for(const n in g.vessels){if(n=='portafilter')continue;const v=vessel(n),o=v.r+v.w;
    if(n.startsWith('carton')){const k=kinds[(g.colors[n]||'').slice(0,9)]||['Milk','#fffaf2','#e8431f'];const mt=new T.MeshToonMaterial({map:label(...k),gradientMap:ramp}),pl=phys(k[1],{roughness:.42,clearcoat:.4});
      const m=new T.Mesh(new T.BoxGeometry(2*o,2*o,v.H),[pl,pl,pl,pl,pl,pl]);m.castShadow=m.receiveShadow=true;B[n].add(m);
      for(const[ry,x,y]of[[0,0,-o-.0004],[Math.PI,0,o+.0004],[Math.PI/2,o+.0004,0],[-Math.PI/2,-o-.0004,0]]){const f=new T.Mesh(new T.PlaneGeometry(2*o-.004,v.H-.004),mt);f.position.set(x,y,0);f.rotation.set(Math.PI/2,ry,0,'ZXY');f.rotation.set(0,0,0);f.quaternion.setFromEuler(new T.Euler(Math.PI/2,0,0)).premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),ry));B[n].add(f)}
      at(n,cyl(.018,.018,.012),M.china,[0,0,v.H/2+.005]);continue}
    if(n=='pitcher'){at(n,lathe([[0,v.z],[o*.98,v.z],[o,v.z+.006],[o,v.z+v.H*.62],[o*.97,v.H/2-.004],[o,v.H/2],[o-.002,v.H/2],[v.r*.97,v.H/2-.006],[v.r,v.z+v.H*.6],[v.r,v.z+v.b],[0,v.z+v.b]]),M.steel)}
    else{const mt=n=='old'?phys(0x9b5a35,{roughness:.3,clearcoat:.8}):M.china;at(n,lathe([[0,v.z+.001],[o*.80,v.z+.001],[o*.86,v.z],[o*.985,v.z+.012],[o,v.z+v.H*.5],[o,v.H/2-.002],[o-v.w*.5,v.H/2+.0004],[v.r,v.H/2-.002],[v.r,v.z+v.b+.004],[v.r-.004,v.z+v.b],[0,v.z+v.b]]),mt);
      if(n!='old')at(n,new T.CylinderGeometry(o+.0003,o+.0003,.012,64,1,true).rotateX(Math.PI/2),M.red,[0,0,v.H/2-.022])}
    const q=at(n,new T.CircleGeometry(v.r-.0004,64),phys(0xffffff,{roughness:.12,clearcoat:1,side:2}));q.castShadow=false;q.visible=false;surf[n]={m:q,...v}}
  // portafilter
  {const v=vessel('portafilter'),o=v.r+v.w,n='portafilter';at(n,lathe([[0,v.z],[o*.72,v.z],[o,v.z+.009],[o,v.H/2-.003],[o-.002,v.H/2],[v.r,v.H/2],[v.r-.002,v.z+v.b],[0,v.z+v.b]]),M.chrome);for(const s of[-1,1])at(n,rb(.015,.012,.006,.002),M.chrome,[s*.0405,0,v.H/2-.004]);
    const nk=new T.CylinderGeometry(.007,.009,.03,32);at(n,nk,M.chrome,[0,-.045,0]);const hn=new T.LatheGeometry([[0,0],[.0085,0],[.011,.012],[.0108,.06],[.0118,.10],[.009,.116],[0,.118]].map(p=>new T.Vector2(...p)),40);hn.rotateX(Math.PI);at(n,hn,M.bean,[0,-.054,0]);
    at(n,cyl(.007,.005,.014),M.chrome,[0,0,v.z-.004]);const q=at(n,lathe([[v.r-.002,0],[v.r*.6,.0035],[0,.005]]),phys(0x3b1c0e,{roughness:.95}));q.visible=false;surf[n]={m:q,...v}}
  g.lids.forEach(l=>{at(l,lathe([[0,-.003],[.0425,-.003],[.0425,.001],[.036,.003],[0,.003]]),M.black);at(l,rb(.012,.032,.038,.004),M.black,[0,0,.022])});
  at('dial',cyl(.016,.019,.03),M.chrome,[0,.006,0],[Math.PI/2,0,0]);at('dial',rb(.024,.034,.044,.008),M.steel,[0,-.002,0]);at('dial',rb(.004,.002,.016,.001),M.red,[0,-.0195,.012]);
  at('paddle',rb(.022,.088,.010,.005),M.red,[0,-.045,0]);
  for(const f in SY){const n='pump:'+f;at(n,cyl(.022,.022,.014),M.black);const s=new T.CapsuleGeometry(.0055,.155,8,16);at(n,s,M.black,[0,-.085,0]);at(n,cyl(.004,.004,.02),M.black,[0,-.168,-.008]);at(n,cyl(.005,.005,.07),M.chrome,[0,0,-.035])}
  for(const b in g.btn){at(b,new T.CylinderGeometry(.017,.017,.012,40),M.china);at(b,new T.TorusGeometry(.0135,.0016,10,48).rotateX(Math.PI/2),M.warm,[0,-.0062,0])}

  // ---- liquids in the air, grounds, steam
  const stream=(color,o)=>{const m=add(new T.CylinderGeometry(1,1,1,20).rotateX(Math.PI/2),phys(color,o));m.visible=false;return m};
  const ST={brew:stream(0x5a2a10),pour:stream(0xfff6e6),water:stream(0xdfeeff,{transparent:true,opacity:.6}),pump:stream(0xc9640a),pour2:stream(0xf1dcc0)};
  const gr=new T.InstancedMesh(new T.IcosahedronGeometry(.0013,0),phys(0x3b1c0e,{roughness:1}),260);gr.visible=false;gr.frustumCulled=false;S.add(gr);
  const pf=document.createElement('canvas');pf.width=pf.height=128;{const x=pf.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(246,234,219,.5)');q.addColorStop(.93,'rgba(246,234,219,.5)');q.addColorStop(1,'rgba(246,234,219,0)');x.fillStyle=q;x.fillRect(0,0,128,128)}
  const tx=new T.CanvasTexture(pf),puffs=[...Array(14)].map(()=>{const p=new T.Sprite(new T.SpriteMaterial({map:tx,transparent:true,depthWrite:false,opacity:0}));S.add(p);return p});

  // ---- thin outlines: a slightly larger copy of each shape, drawn inside out
  const ink=new T.MeshBasicMaterial({color:0x160b07,side:T.BackSide});ink.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat dz=-(modelViewMatrix*vec4(position,1.)).z;transformed+=normalize(normal)*clamp(dz*.0011,.0003,.0045);')};
  const list=[];S.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.material.isMeshToonMaterial&&!o.material.transparent&&!/Circle|Plane/.test(o.geometry.type)&&!Object.values(ST).includes(o))list.push(o)});
  for(const o of list){const l=new T.Mesh(o.geometry,ink);l.castShadow=l.receiveShadow=false;o.add(l)}

  // ---- playback
  const nb=R.bodies.length,D=R.data,lo=R.lo,hi=R.hi,qa=new T.Quaternion(),qb=new T.Quaternion();
  const find=(arr,j)=>{let a=0,b=arr.length;while(a<b){const m=(a+b)>>1;arr[m][0]<=j?a=m+1:b=m}return a-1};
  function atTime(t){let a=0,b=R.t.length-1;while(b-a>1){const m=(a+b)>>1;R.t[m]<=t?a=m:b=m}return a+Math.min(1,Math.max(0,(t-R.t[a])/((R.t[b]-R.t[a])||1)))}
  const hot={};
  function set(f,clock=0){
    f=Math.max(0,Math.min(R.n-1.001,f));const i=f|0,u=f-i;
    for(let b=0;b<nb;b++){const p=(i*nb+b)*7,q=p+nb*7,o=B[R.bodies[b]],v=k=>{const c=D[p+k]+(D[q+k]-D[p+k])*u;return lo[b][k]+(c+32768)/65535*(hi[b][k]-lo[b][k])};
      if(Math.abs(D[p]-D[q])>9000&&(hi[b][0]-lo[b][0])>6){o.position.set(lo[b][0]+(D[p]+32768)/65535*(hi[b][0]-lo[b][0]),lo[b][1]+(D[p+1]+32768)/65535*(hi[b][1]-lo[b][1]),lo[b][2]+(D[p+2]+32768)/65535*(hi[b][2]-lo[b][2]))}else o.position.set(v(0),v(1),v(2));
      qa.set(D[p+4],D[p+5],D[p+6],D[p+3]).normalize();qb.set(D[q+4],D[q+5],D[q+6],D[q+3]).normalize();o.quaternion.slerpQuaternions(qa,qb,u)}
    const li=find(R.liq,i),L=li>=0?R.liq[li][1]:{},L2=R.liq[li+1]&&R.liq[li+1][0]<=i+1?R.liq[li+1][1]:L;
    const level={};
    for(const n in surf){const s=surf[n],a=L[n]||[0,0,0],b=L2[n]||a,m=a[0]+(b[0]-a[0])*u,milk=a[1]+(b[1]-a[1])*u,esp=a[2];const h=m/(Math.PI*s.r*s.r*1e6);s.m.visible=m>.8;level[n]=s.z+s.b+Math.min(h,s.h);
      if(n=='portafilter'){s.m.position.z=s.z+s.b+Math.min(.022,m*.0011);continue}
      s.m.position.z=level[n];const o=B[n],up=new T.Vector3(0,0,1).applyQuaternion(o.quaternion);                                   // the surface stays level when the vessel tips
      s.m.quaternion.copy(o.quaternion).invert();if(up.z<.985)s.m.visible=s.m.visible&&up.z>.25;s.m.scale.setScalar(1/Math.max(.4,up.z)>1.25?1.0:1/Math.max(.4,up.z));if(up.z>.985)s.m.scale.setScalar(1);
      s.m.material.color.set(milk>.02?new T.Color(0x3a1608).lerp(new T.Color(n=='pitcher'?0xfff8ec:0xe0b27c),Math.min(1,n=='pitcher'?1:Math.pow(milk,.35))):0x2a0f05);hot[n]=m>20&&(esp>.02||milk<.9)}
    // streams
    for(const k in ST)ST[k].visible=false;gr.visible=false;
    const fi=find(R.fx,i),X2=fi>=0&&i-R.fx[fi][0]<=1?R.fx[fi]:null,fx=X2?X2[1]:{};
    const run=(m,at,dst,r0,r1)=>{const o=B[dst];const z1=o?o.position.z+(level[dst]??0):Z;const h=at[2]-z1;if(h<.002||h>.6)return;m.visible=true;m.position.set(at[0],at[1],z1+h/2);m.scale.set(r0,r0,h)};
    if(fx.brew)run(ST.brew,fx.brew,fx.brew[3],.0019);if(fx.water)run(ST.water,fx.water,fx.water[3],.0045);if(fx.pump)run(ST.pump,fx.pump,fx.pump[3],.0024);if(fx.pour)run(ST.pour,fx.pour,fx.pour[3],.0042);
    if(fx.grind){gr.visible=true;const a=fx.grind,o=B.portafilter;for(let j=0;j<gr.count;j++){const h=(j*.618+clock*3.2)%1,q=j*2.4,r=.004+.012*h*((j*7%10)/10);gr.setMatrixAt(j,m4.makeTranslation(a[0]+Math.cos(q)*r,a[1]+Math.sin(q)*r,a[2]-h*h*(a[2]-o.position.z)))}gr.instanceMatrix.needsUpdate=true}
    // steam: over the jug while it is being heated, and faintly over a hot cup
    const src=X2&&X2[2]?B.pitcher.position:hot[g.cup]?B[g.cup].position:null,strong=X2&&X2[2]?1:.3;
    puffs.forEach((p,j)=>{if(!src||src.x>9||src.x<-9){p.material.opacity=0;return}const h=(j/puffs.length+clock*.32)%1,a=j*2.39+clock*.5;p.position.set(src.x+Math.cos(a)*(.008+.035*h),src.y+Math.sin(a)*(.012+.04*h),src.z+.05+h*.26);p.scale.setScalar(.02+.05*h);p.material.rotation=a;p.material.opacity=.6*strong*Math.sin(Math.PI*Math.min(1,h*1.15))});
    return{t:R.t[i],tamp:X2?X2[3]:0,temp:X2?X2[4]:null,fx,liq:L}
  }
  return{group:S,bodies:B,set,atTime,X,Z,geo:g,sun,seats};
}

export function lights(scene,q=2048){
  const k=new T.DirectionalLight(new T.Color(.93,1,1),Math.PI*.60);k.position.set(-2.2,-4.2,5.6);k.castShadow=true;k.shadow.mapSize.set(q,q);k.shadow.bias=-.0004;k.shadow.normalBias=.006;k.shadow.radius=1;
  Object.assign(k.shadow.camera,{left:-3.4,right:3.4,top:3,bottom:-3,near:.5,far:14});scene.add(k,k.target,new T.AmbientLight(new T.Color(1,.80,.60),Math.PI*.46));return{key:k};
}
// Keep the shadow tight around what the camera looks at.
export function follow(L,x,y,z,size){L.key.position.set(x-1.9,y-3.6,z+4.6);L.key.target.position.set(x,y,z);const c=L.key.shadow.camera;if(Math.abs(c.right-size)>.02){c.left=c.bottom=-size;c.right=c.top=size;c.updateProjectionMatrix()}}
