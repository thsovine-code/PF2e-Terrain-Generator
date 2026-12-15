// ===== More scenes: cliff road, sea fort, plateau fortress, harbour =====
// Scenes laid across a strip of the map: u runs along the long side, w across it from one long edge (sg picks which).
// P(u,w) is a point, rect(ua,ub,wa,wb) a box of squares, dw the house side that faces +w and ang its angle.
function sFrame(RG,sg){const hz=(RG[2]-RG[0])>=(RG[3]-RG[1]),U0=hz?RG[0]:RG[1],U1=hz?RG[2]:RG[3],V0=hz?RG[1]:RG[0],V1=hz?RG[3]:RG[2],Vn=V1-V0+1,
  xy=(u,v)=>hz?[u,v]:[v,u],vOf=w=>sg>0?V0+w:V1-w,dw=hz?(sg>0?2:0):(sg>0?1:3);
 return {hz,U0,U1,V0,V1,Vn,sg,xy,vOf,dw,ang:[-Math.PI/2,0,Math.PI/2,Math.PI][dw],
  ix:(u,v)=>hz?v*W+u:u*W+v,inR:(u,v)=>hz?inReg(u,v):inReg(v,u),wOf:v=>sg>0?v-V0:V1-v,
  P:(u,w)=>{const v=sg>0?V0+w:V1+1-w,[x,y]=xy(u,v);return{x,y}},
  rect:(ua,ub,wa,wb)=>{const [ax,ay]=xy(ua,vOf(wa)),[bx,by]=xy(ub,vOf(wb));return[Math.min(ax,bx),Math.min(ay,by),Math.max(ax,bx),Math.max(ay,by)]}}}
// A path of squares along u at w=wf(u), stepping across where it shifts, so it stays joined (for markRoute).
function sLine(F,wf){const out=[];let pw=null;for(let u=F.U0;u<=F.U1;u++){const w=wf(u);if(pw!==null)for(let k=pw;k!==w;k+=w>pw?1:-1)out.push(F.ix(u,F.vOf(k)));out.push(F.ix(u,F.vOf(w)));pw=w}return out.filter(i=>i>=0&&i<W*H)}
// the edge between square (x,y) and its neighbour (dx,dy)
const sEdge=(x,y,dx,dy,v)=>dy<0?genHW(x,y,v):dy>0?genHW(x,y+1,v):dx<0?genVW(x,y,v):genVW(x+1,y,v);
const sPut=(r,o)=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},
 sFree=(x,y,R)=>x>=0&&y>=0&&x<W&&y<H&&!PR.some(p=>p.o&&Math.hypot(p.x-x,p.y-y)<R+propR(p));

// Cliff road: a dirt road along a ledge between a sheer drop and cliffs stepping up the other way (one or two tiers),
// a rope-and-post railing along the drop (broken in places from Standard up), a wooden shrine cut back into the cliff
// with stone lanterns at its door, stairs up beside it, and boulders fallen onto the road. The drop is a chasm: Look ▸
// Chasms fills it (the scene's look picks a sea of cloud).
SCF.cliff=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,701),F=sFrame(RG,hash(sd,99,701)<.5?1:-1),{U0,U1,V0,V1,Vn,ix,inR,xy,wOf,vOf,P}=F;GEN.keep=GEN.keep||[];
 const put=o=>sPut(r,o),fs=cl(hgt(4),3,8),base=2,two=base+2*fs<=22,
  ch=u=>Vn*.24+(vn(u*.06,3,sd+702)-.5)*Vn*.16+(vn(u*.35,4,sd+703)-.5)*1.2,lw=u=>6+2.5*vn(u*.08,5,sd+704),c1=u=>ch(u)+lw(u),c2=u=>c1(u)+4+5*vn(u*.05,6,sd+705);
 L.a0=F.ang;
 for(let u=U0;u<=U1;u++)for(let v=V0;v<=V1;v++){const i=ix(u,v);if(S.l[i]||!inR(u,v))continue;const w=wOf(v)+.5,uu=u+.5;S.r[i]=0;
  if(w<ch(uu)){t[i]=5;e[i]=-6}
  else if(w<c1(uu)){e[i]=base;t[i]=0;GEN.keep.push(i)}
  else{const lv=two&&w>=c2(uu)?2:1;e[i]=cl(base+lv*fs+Math.round(fbm(u/12,v/12,sd+707)*1.4-.3),-8,24);t[i]=vn(u*.25,v*.25,sd+708)>.5?2:0;S.b[i]=3;S.g[i]|=1024}}
 // the shrine: a box cut back into the cliff, its front row on the ledge
 const us=Math.round(U0+(U1-U0)*(.3+.4*r()));let wa=99;for(let u=us-2;u<=us+2;u++)wa=Math.min(wa,Math.floor(c1(u+.5)));wa-=1;
 const [sx0,sy0,sx1,sy1]=F.rect(us-2,us+2,wa,wa+3);
 for(let y=sy0;y<=sy1;y++)for(let x=sx0;x<=sx1;x++){if(x<0||y<0||x>=W||y>=H)continue;const i=y*W+x;if(S.l[i])continue;e[i]=base;t[i]=1;GEN.keep.push(i)}
 if(sx0>=0&&sy0>=0&&sx1<W&&sy1<H)bAddG({k:'chapel',x0:sx0,y0:sy0,x1:sx1,y1:sy1,door:(F.dw+2)%4,mat:2,fl:1,rooms:1,sd:sd+709});
 for(const du of [-2.1,2.1]){const p=P(us+.5+du,wa-.9);put({...p,t:'N',s:.9,a:0})}
 // the road along the ledge, kept two squares off the drop and the cliff foot
 const rw=u=>{const a=Math.ceil(ch(u+.5))+2,b=Math.floor(c1(u+.5))-3;return cl(Math.floor(ch(u+.5)+lw(u+.5)*.45+(vn(u*.1,8,sd+710)-.5)*1.6),a,Math.max(a,b))};
 markRoute(sLine(F,rw),32);
 // stairs up the first tier a little along from the shrine, a lantern at their foot
 {const u=us+(r()<.5?-5:5),w=Math.floor(c1(u+.5))-1,[x,y]=xy(u,vOf(w));if(x>=0&&y>=0&&x<W&&y<H&&e[y*W+x]===base){const X=x+[0,1,0,-1][F.dw],Y=y+[-1,0,1,0][F.dw];
  if(X>=0&&Y>=0&&X<W&&Y<H&&e[Y*W+X]-base>=CLF){const sto={x,y,d:F.dw};ST.push(sto);GEN.st.push(sto);const p=P(u+(u>us?1.6:-.6),w+.5);put({...p,t:'N',s:.8,a:0})}}}
 // the railing: a fence on every edge between the ledge and the drop, with gaps where it has given way
 const gap=new Set();for(let k=0;k<tierN()-1;k++){const g=Math.round(U0+3+r()*(U1-U0-6));for(let d=0;d<2+Math.floor(r()*2);d++)gap.add(g+d)}
 for(let u=U0;u<=U1;u++)for(let v=V0;v<=V1;v++){const i=ix(u,v);if(t[i]===5||S.l[i]||!inR(u,v)||e[i]!==base)continue;const [x,y]=xy(u,v);
  for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H||t[Y*W+X]!==5)continue;if(gap.has(u)||hash(x*3+dx,y*3+dy,sd+711)<.04)continue;sEdge(x,y,dx,dy,2|128)}}
 // a broken post leaning out where the rail is gone, boulders come down onto the road, rocks along the cliff foot
 for(const g of gap){const w=Math.ceil(ch(g+.5))+.3,p=P(g+.5,w);put({x:p.x,y:p.y,x1:p.x+(r()-.5)*.8,y1:p.y+(r()-.5)*.8,t:'l',s:.35});break}
 for(let k=0;k<1+(tierN()>=2?1:0)+(am>3?1:0);k++){const u=U0+4+r()*(U1-U0-8),p=P(u,rw(Math.floor(u))+.5+(r()-.5));if(sFree(p.x,p.y,.8))put({...p,t:'r',s:1+.5*r()})}
 for(let k=0;k<8+am*2;k++){const u=U0+r()*(U1-U0),p=P(u,c1(u)-.6-r()*.8);if(Math.abs(u-us-.5)<4||!sFree(p.x,p.y,.4))continue;put({...p,t:'r',s:.5+.5*r()})}};

// Sea fort: a castle on a rocky islet, its walls rising from a narrow shore with the sea all round (the moat), a long
// timber bridge from the gatehouse across to a palm-fringed shore, a jetty off the back of the islet with boats tied up,
// and boats drawn up on the beach. Built by SCF.castle in sea mode (L.sea).
SCF.seafort=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,711),F=sFrame(RG,hash(sd,98,711)<.5?1:-1),{U0,U1,V0,V1,Vn,ix,inR,xy,wOf,vOf,P}=F;GEN.keep=GEN.keep||[];
 const put=o=>sPut(r,o),ml=u=>Vn-(5+2.5*vn(u*.07,2,sd+712))+(vn(u*.3,3,sd+713)-.5)*1.2,bw=u=>2+1.5*vn(u*.1,4,sd+714),
  cu=(F.hz?L.cx:L.cy)+(r()-.5)*(U1-U0)*.12,gs=F.dw,hx=Math.round(cl(L.rc*1.05,8,14)),hy=Math.round(cl(L.rc*.85,7,11)),B=gs%2?hx:hy,wc=Math.max(B+6,ml(cu)-(6+3*r())-(B+4.4));
 // sea (shallow along the shore), the beach, the land behind it
 for(let u=U0;u<=U1;u++)for(let v=V0;v<=V1;v++){const i=ix(u,v);if(S.l[i]||!inR(u,v))continue;const w=wOf(v)+.5,m=ml(u+.5);S.r[i]=0;
  if(w<m){t[i]=3;e[i]=w>m-3?-1:w<m-12?-3:-2}
  else if(w<m+bw(u+.5)){t[i]=0;e[i]=1;S.b[i]=6;S.g[i]|=1024;GEN.keep.push(i)}
  else{t[i]=0;e[i]=cl(2+Math.round(fbm(u/14,v/14,sd+715)*2*sm(0,6,w-m)),-8,24)}}
 // the islet the castle stands on, then the castle. When it does not fit (a small part of a combined map), the islet goes
 // back under the sea and a smaller castle is tried in the middle of the sea, away from the shore.
 const c00=[L.cx,L.cy],rc0=L.rc,at={u:cu,w:wc,ex:hx,ey:hy,B},isle=(u,w,ex,ey)=>{Object.assign(at,{u,w,ex,ey,B:gs%2?ex:ey});const c0=P(u,w);L.cx=c0.x;L.cy=c0.y;const cx=Math.round(L.cx),cy=Math.round(L.cy),back=[];
   for(let y=cy-ey-3;y<=cy+ey+2;y++)for(let x=cx-ex-3;x<=cx+ex+2;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;back.push([i,e[i],t[i]]);e[i]=1;t[i]=0}
   delete L.cgate;SCF.castle(RG,sd,am);if(!L.cgate)for(const [i,e0,t0] of back){e[i]=e0;t[i]=t0}return !!L.cgate};
 L.a0=F.ang;L.sea=1;
 try{if(!isle(cu,wc,hx,hy)){L.rc=5;const sx=Math.round(cl(L.rc*1.05,8,14)),sy=Math.round(cl(L.rc*.85,7,11));const u0=F.hz?c00[0]:c00[1],v0=F.hz?c00[1]:c00[0];isle(u0,F.sg>0?v0-V0:V1+1-v0,sx,sy)}}finally{delete L.sea;L.rc=rc0}
 const G=L.cgate;if(!G)return;
 // the bridge carries on over the sea to the shore, a plain rail along each side
 let land=null;for(let k=1;k<40&&!land;k++){let wet=0;for(const [px,py] of G.p){const x=px+G.dx*k,y=py+G.dy*k;if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(t[i]!==3||S.l[i])continue;wet++;e[i]=G.base;t[i]=1;S.f[i]=1;S.r[i]=0;GEN.keep.push(i)}
  if(!wet){const [px,py]=G.p[0],x=px+G.dx*k,y=py+G.dy*k;land=x>=0&&y>=0&&x<W&&y<H?[x,y]:null;if(!land)break}}
 for(let k=1;k<40;k++)for(const [px,py] of G.p){const x=px+G.dx*k,y=py+G.dy*k;if(x<0||y<0||x>=W||y>=H||!S.f[y*W+x])continue;for(const [dx,dy] of [[G.dy,G.dx],[-G.dy,-G.dx]]){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<W&&Y<H&&t[Y*W+X]===3&&!S.f[Y*W+X])sEdge(x,y,dx,dy,2)}}
 if(land){markRoute(route(land[1]*W+land[0],rimGoal(RG),sd+716),32);const p={x:land[0]+.5+G.dx*1.5+G.dy*2,y:land[1]+.5+G.dy*1.5+G.dx*2};for(let k=0;k<3;k++){const o={x:p.x+(r()-.5)*1.6,y:p.y+(r()-.5)*1.6,t:r()<.5?'X':'B',s:.85,a:r()*6.283};if(sFree(o.x,o.y,.4))put(o)}}
 // a jetty off the back of the islet, boats tied along it
 {const ju=Math.round(at.u+(r()-.5)*4),wb=Math.round(at.w-at.B-2.4);let n=0;for(let w=wb;w>wb-8;w--)for(const uu of [ju,ju+1]){const v=vOf(w);if(v<V0||v>V1)continue;const i=ix(uu,v);if(S.l[i]||t[i]!==3)continue;e[i]=L.cgate.base;t[i]=1;S.f[i]=1;GEN.keep.push(i);n++}
  if(n>4)for(let k=0;k<2+(am>3?1:0);k++){const p=P(ju+(k%2?2.8:-.8),wb-2-k*2.2-r());if(sFree(p.x,p.y,.9))put({...p,t:'A',s:.9,a:F.ang+(r()-.5)*.25})}}
 // rocks breaking the water round the islet
 for(let k=0;k<6+am;k++){const a=r()*6.283,d=1+r()*2.2,x=L.cx+Math.cos(a)*(at.ex+3.4+d),y=L.cy+Math.sin(a)*(at.ey+3.4+d),i=(y|0)*W+(x|0);if(x<0||y<0||x>=W||y>=H||t[i]!==3||S.f[i]||!sFree(x,y,.6))continue;put({x,y,t:'r',s:.6+.6*r()})}
 // boats drawn up on the beach, and palms along it
 for(let k=0;k<2+Math.floor(r()*2);k++){const u=U0+3+r()*(U1-U0-6),p=P(u,ml(u)+.4+r()*.8);if(sFree(p.x,p.y,1))put({...p,t:'A',s:.9,a:F.ang+Math.PI+(r()-.5)*.8})}
 for(let k=0;k<10+am*2;k++){const u=U0+r()*(U1-U0),w=ml(u)+.5+(bw(u)-.6)*r(),p=P(u,w),i=(p.y|0)*W+(p.x|0);if(p.x<0||p.y<0||p.x>=W||p.y>=H||t[i]>=3||(S.c[i]&48)||!sFree(p.x,p.y,1.2))continue;PR.push({...p,t:'t',s:.8+.35*r(),sd:(r()*1e6)|0,g:1})}};

// Plateau fortress: a castle on a mesa ringed by cliffs, a terrace part way down, and a switchback road: a ramp along
// the terrace from the gate's side, then a second ramp back the other way down to the plain. The castle is built by
// SCF.castle in plateau mode (L.pf: a dry ditch, the mesa's height kept, its cleared ground not eased into the land).
SCF.pfort=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,731);GEN.keep=GEN.keep||[];
 const rc0=L.rc;L.rc*=.85;const gs=Math.abs(Math.cos(L.a0))>Math.abs(Math.sin(L.a0))?(Math.cos(L.a0)>0?1:3):(Math.sin(L.a0)>0?2:0),cx=Math.round(L.cx),cy=Math.round(L.cy),
  hx=Math.round(cl(L.rc*1.05,8,14)),hy=Math.round(cl(L.rc*.85,7,11)),A=gs%2?hy:hx,B=gs%2?hx:hy,
  W2=(lx,ly)=>gs===0?[cx+lx,cy+ly]:gs===2?[cx-1-lx,cy-1-ly]:gs===1?[cx-1-ly,cy+lx]:[cx+ly,cy-1-lx],inB=(x,y)=>x>=0&&y>=0&&x<W&&y<H,
  // room from the middle to the edge of the region along each local axis (the smaller side): the mesa shrinks to fit
  room=(ax,ay)=>{let k=0;for(;k<60;k++){const [x,y]=W2(ax*k,ay*k),[x2,y2]=W2(-ax*k,-ay*k);if(!inB(x,y)||!inB(x2,y2)||!inReg(x,y)||!inReg(x2,y2))break}return k},
  m1=4.4,Tw=4,RX=Math.max(A+3,Math.min(A+m1+5,room(1,0)-Tw-2)),RY=Math.max(B+3,Math.min(B+m1+6,room(0,1)-Tw-2)),rr=5,st=cl(hgt(6),4,6),b0=cl(e[cl(cy,0,H-1)*W+cl(cx,0,W-1)],-2,2),PT=b0+2*st,TT=b0+st,ext=Math.ceil(Math.max(RX,RY))+Tw+9;
 for(let ly=-ext;ly<=ext;ly++)for(let lx=-ext;lx<=ext;lx++){const [x,y]=W2(lx,ly);if(!inB(x,y)||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;
  const fx=lx+.5,fy=ly+.5,qx=Math.abs(fx)-(RX-rr),qy=Math.abs(fy)-(RY-rr),calm=fy<0&&Math.abs(fx)<12,
   de=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-rr+(calm?0:(vn(x*.2,y*.2,sd+732)-.5)*2.6),n=vn(x*.35,y*.35,sd+733);
  if(de<0){e[i]=PT;t[i]=de>-1?2:n>.72?1:0;S.r[i]=0}
  else if(de<Tw){e[i]=TT;t[i]=n>.45?2:0;S.r[i]=n<.25?8:0;S.b[i]=3;S.g[i]|=1024}
  else{e[i]=Math.round(b0+(e[i]-b0)*sm(Tw,Tw+7,de));if(de<Tw+2.5&&n>.5)S.r[i]=8}}
 // the switchback, laid along the gate side (top edge found by walking out from the middle)
 const tsg=r()<.5?1:-1,L1=Math.ceil(st/2),at=(lx,ly)=>{const [x,y]=W2(lx,ly);return inB(x,y)?y*W+x:-1};let yT=0;for(let ly=0;ly>-ext;ly--){const i=at(-1,ly);if(i<0||e[i]!==PT)break;yT=ly}
 const keep=new Set(),lay=(lx,ly,h)=>{const i=at(lx,ly);if(i<0||S.l[i]||!inReg(i%W,i/W|0))return;e[i]=h;t[i]=0;S.r[i]=0;GEN.keep.push(i);keep.add(i)};
 for(let k=0;k<=L1;k++)for(const ly of [yT-1,yT-2])lay(-1+tsg*k,ly,PT-Math.round(st*k/L1));
 for(let j=0;j<=L1;j++)for(const ly of [yT-Tw-1,yT-Tw-2])lay(-1+tsg*(L1+2-j),ly,TT-Math.round((TT-b0)*j/L1));
 for(let k=L1+1;k<=L1+3;k++)for(let ly=yT-1;ly>=yT-Tw;ly--)lay(-1+tsg*k,ly,TT);
 // the castle leaves the switchback alone (a cramped mesa puts its moat ring over the top of the first ramp), and the
 // smaller layout radius is only for the castle: later steps get the scene's own back
 L.pf=1;L.pfKeep=keep;try{SCF.castle(RG,sd,am)}finally{delete L.pf;delete L.pfKeep;L.rc=rc0}};

// Harbour: a stone quay along the sea (a retaining wall down to the water), timber piers running out with boats tied
// alongside, cargo stacked on the quay, a road behind it, a row of warehouses (with a tavern or a shop among them) facing
// the water, alleys between them, and a road inland.
SCF.harbour=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,721),F=sFrame(RG,hash(sd,97,721)<.5?1:-1),{U0,U1,V0,V1,Vn,ix,inR,xy,wOf,vOf,P}=F;GEN.keep=GEN.keep||[];
 const put=o=>sPut(r,o),sh=Math.max(6,Math.round(Vn*.3)),qd=3,rd=3,bd=7,wa=sh+qd+rd,qe=2;L.a0=F.ang;
 for(let u=U0;u<=U1;u++)for(let v=V0;v<=V1;v++){const i=ix(u,v);if(S.l[i]||!inR(u,v))continue;const w=wOf(v);S.r[i]=0;
  if(w<sh){t[i]=3;e[i]=w<sh-8?-3:w<sh-3?-2:-1}
  else if(w<sh+qd){t[i]=2;e[i]=qe;if(w===sh)S.c[i]|=64;GEN.keep.push(i)}
  else if(w<wa+bd+2){t[i]=vn(u*.3,v*.3,sd+722)>.6?1:0;e[i]=qe;GEN.keep.push(i)}
  else{t[i]=0;e[i]=cl(qe+Math.round(fbm(u/14,v/14,sd+723)*3*sm(0,8,w-wa-bd-2)),-8,24)}}
 // piers: two squares wide, out over the water, boats along them, a few crates at the end
 const np=2+(am>3?1:0),piers=[];
 for(let k=0;k<np;k++){const pu=Math.round(U0+(U1-U0)*(k+1)/(np+1)+(r()-.5)*4),pl=6+Math.floor(r()*5);piers.push(pu);
  for(let w=sh-1;w>=sh-pl;w--)for(const uu of [pu,pu+1]){if(w<0||uu<U0||uu>U1)continue;const i=ix(uu,vOf(w));if(S.l[i]||t[i]!==3)continue;t[i]=1;e[i]=qe;S.f[i]=1;GEN.keep.push(i)}
  for(let j=0;j<2;j++){const p=P(pu+(j?2.75:-.75),sh-1.6-r()*(pl-2));if(sFree(p.x,p.y,.9))put({...p,t:'A',s:.9,a:F.ang+(r()-.5)*.2})}
  if(r()<.7){const p=P(pu+.5+r(),sh-pl+.6);put({...p,t:r()<.5?'X':'B',s:.8,a:r()*6.283})}}
 // the quay road (a shape), then the warehouses behind it, alleys between
 markRoute(sLine(F,()=>sh+qd+1),32);
 const alleys=[];let u=U0+1+Math.floor(r()*3);
 while(u+7<=U1-1){const len=Math.min(U1-1-u+1,8+Math.floor(r()*4)),k=r()<.22?(r()<.5?'tavern':'shop'):'store',[x0,y0,x1,y1]=F.rect(u,u+len-1,wa,wa+bd-1);
  if(x0>=0&&y0>=0&&x1<W&&y1<H)bAddG({k,x0,y0,x1,y1,door:(F.dw+2)%4,sd:(r()*1e6)|0});u+=len;const ag=2+Math.floor(r()*2);alleys.push(u+(ag>>1));u+=ag}
 // cargo on the quay: crates, barrels and a cart, kept off the pier heads
 for(let k=0,tr=0;k<3+am&&tr<80;tr++){const uu=U0+2+r()*(U1-U0-4);if(piers.some(pu=>Math.abs(uu-pu-1)<3))continue;
  if(r()<.25){const p=P(uu,sh+qd-.9),o={...p,t:'C',s:.85,a:F.ang+Math.PI/2+(r()-.5)*.3};if(sFree(o.x,o.y,propR(o)+.2)){put(o);k++}continue}
  // a pile: crates and barrels in a huddle, a few squares across
  let n=0;for(let j=0;j<3+Math.floor(r()*4);j++){const p=P(uu+(r()-.5)*2.6,sh+.7+r()*(qd-1.4)),ty=r()<.6?'X':'B',o={...p,t:ty,s:.8+.15*r(),a:r()*6.283};if(sFree(o.x,o.y,propR(o)*.9)){put(o);n++}}if(n)k++}
 // a road inland from an alley, round the buildings
 if(alleys.length){const au=alleys[Math.floor(r()*alleys.length)],[x,y]=xy(au,vOf(wa+1)),avoid=new Uint8Array(W*H);for(const b of BL)for(let yy=b.y0;yy<=b.y1;yy++)for(let xx=b.x0;xx<=b.x1;xx++)avoid[yy*W+xx]=1;
  if(x>=0&&y>=0&&x<W&&y<H)markRoute(route(y*W+x,i=>wOf(F.hz?i/W|0:i%W)>=Vn-2,sd+724,avoid),32)}};
