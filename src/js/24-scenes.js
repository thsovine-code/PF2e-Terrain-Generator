// ===== Scenes built on the toolkit =====
// Bandit camp: a clearing ringed by forest, tents facing a central fire pit, carts with crates and barrels, log seats,
// a woodpile and a trail out to the map edge.
SCF.camp=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,481),fx=L.cx+(r()-.5)*2,fy=L.cy+(r()-.5)*2,rc=cl(L.rc*.62,6.5,8.5),base=e[cl(fy|0,0,H-1)*W+cl(fx|0,0,W-1)];GEN.keep=GEN.keep||[];
 for(let y=Math.floor(fy-rc-2);y<=fy+rc+2;y++)for(let x=Math.floor(fx-rc-2);x<=fx+rc+2;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;const d=Math.hypot(x+.5-fx,y+.5-fy)/(rc*(.85+.3*vn(x*.3,y*.3,sd+482)));if(d>=1)continue;
  e[i]=d<.8?base:Math.round(base+(e[i]-base)*(d-.8)/.2);t[i]=d<.24+.14*vn(x*.4,y*.4,sd+483)?1:0;S.r[i]=0;S.c[i]=(S.c[i]&~3)|(d<.75&&hash(x,y,sd+484)<.5?1:0);GEN.keep.push(i)}
 const put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},free=(x,y,R)=>!PR.some(p=>p.o&&Math.hypot(p.x-x,p.y-y)<(R+propR(p))*.8);
 put({x:fx,y:fy,t:'F',s:1});
 for(let k=0;k<3;k++){const an=k*2.1+r()*.6,x=fx+Math.cos(an)*1.9,y=fy+Math.sin(an)*1.9,ta=an+Math.PI/2,h=.7;put({x:x-Math.cos(ta)*h,y:y-Math.sin(ta)*h,x1:x+Math.cos(ta)*h,y1:y+Math.sin(ta)*h,t:'l',s:.8})}
 const nT=3+Math.min(3,Math.round(am/2)),a0=r()*6.283;
 for(let k=0;k<nT;k++){const an=a0+k*6.283/nT+(r()-.5)*.35;let d=rc*(.5+.1*r()),x,y;for(let j=0;j<4;j++){x=fx+Math.cos(an)*d;y=fy+Math.sin(an)*d;if(free(x,y,1.5))break;d+=1.2}
  const s=.9+.25*r(),tent=put({x,y,t:'T',s,a:Math.atan2(-(fx-x),fy-y)+(r()-.5)*.3});
  if(r()<.6){const u=(r()<.5?-1:1)*(1.45*s+.3),v=(r()-.5)*1.6,X=x+Math.cos(tent.a)*u-Math.sin(tent.a)*v,Y=y+Math.sin(tent.a)*u+Math.cos(tent.a)*v;if(free(X,Y,.4))put({x:X,y:Y,t:r()<.5?'X':'B',s:.9+.2*r(),a:r()*6.283})}}
 const nC=am>2?2:1;for(let k=0;k<nC;k++){const an=a0+(k?Math.floor(nT/2)+.5:.5)*6.283/nT;let d=rc*(.62+.1*r()),x,y;for(let j=0;j<4;j++){x=fx+Math.cos(an)*d;y=fy+Math.sin(an)*d;if(free(x,y,1.3))break;d+=1.2}
  const cart=put({x,y,t:'C',s:1,a:an+(r()<.5?0:Math.PI)});
  for(let j=0,n=2+Math.round(r()*2);j<n;j++){const u=(r()<.5?-1:1)*(1.15+.35*r()),v=(r()-.5)*2,X=x+Math.cos(cart.a)*u-Math.sin(cart.a)*v,Y=y+Math.sin(cart.a)*u+Math.cos(cart.a)*v;if(free(X,Y,.35))put({x:X,y:Y,t:r()<.55?'X':'B',s:.85+.3*r(),a:r()*6.283})}}
 // woodpile at the clearing's edge: a stump and a couple of logs
 {const an=a0+r()*6.283,x=fx+Math.cos(an)*rc*.82,y=fy+Math.sin(an)*rc*.82;if(free(x,y,1)){put({x,y,t:'s',s:.9});const b=an+Math.PI/2;for(let j=0;j<2;j++){const ox2=x+Math.cos(an)*(.9+j*.45),oy2=y+Math.sin(an)*(.9+j*.45);put({x:ox2-Math.cos(b)*.8,y:oy2-Math.sin(b)*.8,x1:ox2+Math.cos(b)*.8,y1:oy2+Math.sin(b)*.8,t:'l',s:.75})}}}
 // trail from the map edge in to the fire, round the tents
 const av=propMask('TCXB'),s0=rimCell(RG,L.a0),tp=route(s0,i=>Math.hypot(i%W+.5-fx,(i/W|0)+.5-fy)<2.6,sd+485,av);markRoute(tp,16);
 // Standard and up: barricades across the trail where it leaves the clearing, a gap left to squeeze through
 if(tp&&tierN()>=2){const c2=tp.find(i=>Math.hypot(i%W+.5-fx,(i/W|0)+.5-fy)>rc+1.5);if(c2!==undefined){const x=c2%W+.5,y=(c2/W|0)+.5;stamp('barricade',x,y,sd+486,{dir:Math.atan2(y-fy,x-fx),road:1})}}
 // a close ring of forest round the clearing (the trail and the open lanes cut through it)
 for(let k=0,n=Math.round(rc*rc*3.5);k<n;k++){const an=r()*6.283,d=rc*(1.0+.8*Math.sqrt(r())),x=fx+Math.cos(an)*d,y=fy+Math.sin(an)*d,i=(y|0)*W+(x|0),bush=r()<.25,s=bush?.8+.5*r():.8+.6*r();
  if(x<0||y<0||x>=W||y>=H||!inReg(x|0,y|0)||t[i]>=3||S.f[i]||(S.c[i]&16))continue;const np={x,y,t:bush?'b':'t',s,sd:(r()*1e6)|0,g:1,w:1},R=propR(np);if(PR.some(p=>Math.hypot(p.x-x,p.y-y)<(R+propR(p))*(p.t==='t'&&!bush?.72:.95)))continue;PR.push(np)}};
// Monster boneyard: a giant skeleton half sunk in a shallow two-step basin, bones strewn round it, broken ribcages and a lone
// skull further out as cover.
SCF.bones=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,491),bx=L.cx+(r()-.5)*3,by=L.cy+(r()-.5)*3,rb=cl(L.rc*.95,7,13),base=e[cl(by|0,0,H-1)*W+cl(bx|0,0,W-1)];
 for(let y=Math.floor(by-rb-2);y<=by+rb+2;y++)for(let x=Math.floor(bx-rb-2);x<=bx+rb+2;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;const d=Math.hypot(x+.5-bx,y+.5-by)/(rb*(.85+.3*vn(x*.25,y*.25,sd+492)));if(d>=1)continue;
  e[i]=d<.48?base-4:Math.round(Math.min(e[i],base)-2*sm(1,.72,d)-2*sm(.62,.48,d));if(t[i]>=3)t[i]=1;if(d<.55)t[i]=vn(x*.3,y*.3,sd+493)>.66?2:1;S.r[i]=hash(x,y,sd+494)<.05?1:0;S.c[i]=(S.c[i]&~3)|(vn(x*.4,y*.4,sd+495)>.55?2:1)}
 // the main skeleton is gargantuan: about 10 squares from skull to tail at size 2
 const A=r()*6.283,s=1.9+.5*r(),put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},at=(u,v,a)=>[bx+Math.cos(a)*u-Math.sin(a)*v,by+Math.sin(a)*u+Math.cos(a)*v];
 put({x:bx,y:by,t:'R',s,a:A});{const ks=s*.85,[x,y]=at(0,-2.3*s-1.05*ks,A);put({x,y,t:'K',s:ks,a:A+(r()-.5)*.4})}
 for(let k=0;k<4;k++){const [x,y]=at((r()-.5)*.8+k*.4,2.5*s+.7+k*1.1,A);put({x,y,t:'O',s:1})}
 for(let k=0,n=4+am*2;k<n;k++){const an=r()*6.283,d=(.45+.5*r())*rb,x=bx+Math.cos(an)*d,y=by+Math.sin(an)*d;if(Math.hypot(x-bx,y-by)>2.8*s)put({x,y,t:'O',s:.8+.4*r()})}
 for(let k=0,n=1+(am>3?1:0);k<n+1;k++){const an=L.a0+.8+k*2.4+r(),d=.62+.2*r(),x=L.cx+Math.cos(an)*L.rx*d,y=L.cy+Math.sin(an)*L.ry*d,i=cl(y|0,0,H-1)*W+cl(x|0,0,W-1);if(!inReg(x|0,y|0)||t[i]>=3)continue;
  if(k<n)put({x,y,t:'R',s:.7+.2*r(),a:r()*6.283,br:1});else put({x,y,t:'K',s:.6+.2*r(),a:r()*6.283})}};
// Hilltop ruin: a terraced hill in the middle, 10 ft per terrace, a ramp up each terrace on a different side, a broken stone
// watchtower on top and a trail from the map edge up to its door.
SCF.hill=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,501),hx=L.cx+(r()-.5)*2,hy=L.cy+(r()-.5)*2,stp=hgt(4),N=Math.max(1,Math.min(am>3?3:2,Math.floor(20/stp))),rt=N>=2?4.2:6.5,Rh=cl(L.rc*1.15,rt+2.5*N,16),wt=(Rh-rt)/N,base=e[cl(hy|0,0,H-1)*W+cl(hx|0,0,W-1)],lvl=new Int8Array(W*H);
 for(let y=Math.floor(hy-Rh-2);y<=hy+Rh+2;y++)for(let x=Math.floor(hx-Rh-2);x<=hx+Rh+2;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;const d=Math.hypot(x+.5-hx,y+.5-hy)*(1+(vn(x*.2,y*.2,sd+502)-.5)*.3);
  const lv2=d<=rt?N:Math.max(0,N-1-Math.floor((d-rt)/wt));if(lv2<1)continue;lvl[i]=lv2;e[i]=cl(base+lv2*stp,-8,24);if(t[i]>=3)t[i]=0;S.r[i]=0;if(lv2===N&&d<rt)t[i]=hash(x,y,sd+503)<.25?2:0}
 const ph=r()*6.283,dirOf=a=>Math.abs(Math.cos(a))>Math.abs(Math.sin(a))?[Math.sign(Math.cos(a)),0]:[0,Math.sign(Math.sin(a))];let lastA=ph;
 for(let l=N;l>=1;l--){const a=ph+(N-l)*2.3,[dx,dy]=dirOf(a);let x=hx|0,y=hy|0;for(let k=0;k<40;k++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H||lvl[Y*W+X]<l)break;x=X;y=Y}rampAt(x,y,dx,dy,2);if(l===N)lastA=a}
 // the tower: 5x5 broken stone walls, flagstone floor, door toward the top ramp
 const x0=Math.round(hx-2.5),y0=Math.round(hy-2.5),x1=x0+4,y1=y0+4,[ddx,ddy]=dirOf(lastA),door=ddx>0?1:ddx<0?3:ddy>0?2:0;GEN.keep=GEN.keep||[];
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;e[i]=cl(base+N*stp,-8,24);t[i]=2;S.f[i]=2;S.r[i]=0;GEN.keep.push(i)}
 const hs=house(x0,y0,x1,y1,{door,brk:.3,sd:sd+7,mat:3,win:.35});const put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o)};for(let k=0;k<3;k++){const an=r()*6.283;put({x:hx+Math.cos(an)*3.4,y:hy+Math.sin(an)*3.4,t:'r',s:.5+.3*r()})}
 const dc=hs.out||[[ (x0+x1)>>1,y0-1],[x1+1,(y0+y1)>>1],[(x0+x1)>>1,y1+1],[x0-1,(y0+y1)>>1]][door],gi=cl(dc[1],0,H-1)*W+cl(dc[0],0,W-1);
 markRoute(route(rimCell(RG,L.a0),i=>i===gi,sd+504),16)};
// River ford: a river across the whole map, crossed in the middle by a railed timber bridge, with a gravel ford and a line of
// stepping stones further along; dirt roads lead to the bridge from both sides.
SCF.ford=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,511),hz=(RG[2]-RG[0])>=(RG[3]-RG[1]),U0=hz?RG[0]:RG[1],U1=hz?RG[2]:RG[3],V0=hz?RG[1]:RG[0],V1=hz?RG[3]:RG[2],cu=hz?L.cx:L.cy,cv=hz?L.cy:L.cx,
  amp=Math.min(6,(V1-V0)*.12),ph=r()*6.283,raw=u=>Math.sin(u/((U1-U0)*.16+4)+ph)*amp+(vn(u*.05,1,sd+512)-.5)*amp*1.2,vc=u=>cv+raw(u)-raw(cu),hw=1.4+.35*am,
  ix=(u,v)=>hz?v*W+u:u*W+v,inR=(u,v)=>hz?inReg(u,v):inReg(v,u),rv=new Uint8Array(W*H);
 for(let u=U0;u<=U1;u++)for(let v=V0;v<=V1;v++){const i=ix(u,v);if(S.l[i]||!inR(u,v))continue;if(Math.abs(v+.5-vc(u+.5))<hw*(.85+.3*vn(u*.2,v*.2,sd+513)))rv[i]=1}
 carveRiver(rv);for(let i=0;i<W*H;i++)if(rv[i]&&t[i]<4&&e[i]<=wmax()){t[i]=3;S.g[i]|=16}
 const span=u=>{let a=-1,b=-1;for(let v=V0;v<=V1;v++)if(t[ix(u,v)]===3&&Math.abs(v+.5-vc(u+.5))<hw*1.5){if(a<0)a=v;b=v}return[a,b]},put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o)};
 // bridge, two squares wide, with timber railings over the water
 const ub=Math.round(cu)-1;let va=99,vb=-1;for(const u of [ub,ub+1]){const [a,b]=span(u);if(a>=0){va=Math.min(va,a);vb=Math.max(vb,b)}}
 if(vb>=0){const deck=Math.max(e[ix(ub,Math.max(V0,va-1))],e[ix(ub,Math.min(V1,vb+1))]);
  for(const u of [ub,ub+1])for(let v=va-1;v<=vb+1;v++){if(v<V0||v>V1)continue;const i=ix(u,v);if(S.l[i])continue;t[i]=1;S.f[i]=1;e[i]=deck;S.r[i]=0;S.g[i]&=~16}
  for(let v=va;v<=vb;v++)for(const u of [ub,ub+2]){if(hz){const k=v*(W+1)+u;S.vw[k]=2;GEN.vw.push(k)}else{const k=u*W+v;S.hw[k]=2;GEN.hw.push(k)}}
  for(const [v0,goalV] of [[va-2,V0],[vb+2,V1]]){if(v0<V0||v0>V1)continue;markRoute(route(ix(ub,v0),i=>(hz?(i/W|0):i%W)===goalV,sd+514+v0),32)}}
 // stepping stones on one side of the bridge, a gravel ford on the other
 const side=r()<.5?-1:1,us=Math.round(cu+side*(U1-U0)*.27),uf=Math.round(cu-side*(U1-U0)*.27);
 {const [a,b]=span(us);if(a>=0)for(let v=a;v<=b;v++)put(hz?{x:us+.5+(r()-.5)*.3,y:v+.5,t:'r',s:.55+.2*r()}:{x:v+.5,y:us+.5+(r()-.5)*.3,t:'r',s:.55+.2*r()})}
 for(let u=uf-1;u<=uf+1;u++){const [a,b]=span(u);if(a<0)continue;for(let v=a;v<=b;v++){const i=ix(u,v);if(S.l[i])continue;t[i]=2;S.r[i]=hash(u,v,sd+515)<.5?1:0;S.g[i]&=~16}}};
// Frozen pass: a valley between stepped mountain flanks, a frozen lake in the middle with a stone shelter on its shore,
// snowfields on the heights. Lanes run along the valley.
SCF.pass=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,521),hz=(RG[2]-RG[0])>=(RG[3]-RG[1]),U0=hz?RG[0]:RG[1],U1=hz?RG[2]:RG[3],V0=hz?RG[1]:RG[0],V1=hz?RG[3]:RG[2],cu=hz?L.cx:L.cy,cv=hz?L.cy:L.cx,
  ix=(u,v)=>hz?v*W+u:u*W+v,inR=(u,v)=>hz?inReg(u,v):inReg(v,u),hv=(V1-V0)*.2+2,amp=(V1-V0)*.07,raw=u=>(vn(u*.035,2,sd+522)-.5)*2*amp,vc=u=>cv+raw(u)-raw(cu),step=3+Math.round(r()*2),fst=hgt(4),lvMax=Math.max(1,Math.min(4,Math.floor(17/fst)));
 L.a0=hz?0:Math.PI/2;
 for(let u=U0;u<=U1;u++)for(let v=V0;v<=V1;v++){const i=ix(u,v);if(S.l[i]||!inR(u,v))continue;const dv=Math.abs(v+.5-vc(u+.5))-hv*(.85+.3*vn(u*.08,v*.08,sd+523)),b0=Math.round(fbm(u/14,v/14,sd+524)*2);
  const pn=vn(u*.18,v*.18,sd+526);
  if(dv<=0){e[i]=b0;t[i]=pn>.78?1:0}else{const lv=Math.min(lvMax,1+Math.floor(dv/step*(.8+.4*vn(u*.15,v*.15,sd+525))));e[i]=cl(b0+lv*fst,-8,24);t[i]=lv>=3?(pn>.35?2:1):pn>.68?1:0;if(lv>=2){S.b[i]=5;S.g[i]|=1024}}S.r[i]=0}
 // frozen lake in the core, with ice patches round its shore
 const lx0=L.cx+(r()-.5)*3,ly0=L.cy+(r()-.5)*2,ra=L.rc*(hz?.8:.5),rb=L.rc*(hz?.5:.8);
 for(let y=Math.floor(ly0-rb*1.5);y<=ly0+rb*1.5;y++)for(let x=Math.floor(lx0-ra*1.5);x<=lx0+ra*1.5;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;const d=Math.hypot((x+.5-lx0)/ra,(y+.5-ly0)/rb)*(.85+.3*vn(x*.3,y*.3,sd+528));
  // the lake is a sheet of ice (Ice ground cover, difficult terrain) with a small hole of open water near the middle
  if(d<1){e[i]=-1;t[i]=0;S.r[i]=6;(GEN.keep=GEN.keep||[]).push(i);if(Math.hypot(x+.5-lx0-ra*.25,y+.5-ly0)<1.3){t[i]=3;S.r[i]=0;S.g[i]|=32}}else if(d<1.4&&t[i]<3&&e[i]<=1){e[i]=0;if(vn(x*.5,y*.5,sd+529)>.62)S.r[i]=6}}
 // stone shelter on the shore, door toward the lake, a fire inside
 const sv=r()<.5?-1:1,sx=Math.round(hz?lx0-2+(r()-.5)*4:lx0+sv*(ra+2.5)),sy=Math.round(hz?ly0+sv*(rb+2.5):ly0-2+(r()-.5)*4),w=hz?4:3,h=hz?3:4,x0=sx-(w>>1),y0=sy-(h>>1),x1=x0+w-1,y1=y0+h-1;GEN.keep=GEN.keep||[];
 if(x0>RG[0]+1&&y0>RG[1]+1&&x1<RG[2]-1&&y1<RG[3]-1){const door=hz?(sv>0?0:2):(sv>0?3:1);for(let y=y0-1;y<=y1+1;y++)for(let x=x0-1;x<=x1+1;x++){const i=y*W+x;if(S.l[i])continue;e[i]=0;t[i]=x>=x0&&x<=x1&&y>=y0&&y<=y1?2:0;S.r[i]=0;if(t[i]===2){S.f[i]=2;GEN.keep.push(i)}}
  house(x0,y0,x1,y1,{door,brk:.12,sd:sd+9,mat:3,win:.25});PR.push({x:(x0+x1+1)/2,y:(y0+y1+1)/2,t:'F',s:.8,sd:(r()*1e6)|0,g:1,o:1})}};
// Swamp causeway: an old raised stone road straight across the swamp through the middle. Fast and dry but exposed, and
// broken in a couple of places where it has sunk into the mud.
SCF.causeway=(RG,sd)=>{if(!LAY)return;const an=LAY.a0+Math.PI/2+(hash(sd,1,621)-.5)*.5,ca=Math.cos(an),sa=Math.sin(an),br=[0,1].map(k=>(hash(sd,k+2,621)<.5?-1:1)*LAY.rc*(1.6+hash(sd,k+4,621)*1.4));
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y)||S.t[i]>=4)continue;const dx=x+.5-LAY.cx,dy=y+.5-LAY.cy,al=dx*ca+dy*sa,off=-dx*sa+dy*ca+(vn(al*.05,9,sd+622)-.5)*3;if(Math.abs(off)>=1.1)continue;
  if(br.some(b=>Math.abs(al-b)<1.2)){if(S.t[i]!==3&&S.r[i]!==3)setRough(i,3);continue}if(S.r[i]===3)setRough(i,0);S.t[i]=2;S.r[i]=0;S.c[i]|=32;S.e[i]=Math.max(S.e[i],2)}
 PR=PR.filter(p=>!(p.g&&!p.o&&(S.c[(p.y|0)*W+(p.x|0)]&32)))};
// Generated wall edges (tracked so the next scene can take them away). v: material 1-3, +4 door, +8 hinge on the other side.
const genHW=(x,y,v)=>{if(x>=0&&x<W&&y>=0&&y<=H&&!S.l[Math.min(y,H-1)*W+x]){S.hw[y*W+x]=v;GEN.hw.push(y*W+x)}},
 genVW=(x,y,v)=>{if(x>=0&&x<=W&&y>=0&&y<H&&!S.l[y*W+Math.min(x,W-1)]){S.vw[y*(W+1)+x]=v;GEN.vw.push(y*(W+1)+x)}},
 rimGoal=RG=>i=>{const x=i%W,y=i/W|0;return x<=RG[0]||y<=RG[1]||x>=RG[2]||y>=RG[3]};
// Palisade fort: a raised yard behind a timber palisade, a muddy ditch outside it and a cleared killing ground beyond. A double
// gate faces the road with barricades outside it, watchtowers stand in the corners with stairs up, a longhouse fills the back
// of the yard, and at Standard and up one wall has been breached: a second, riskier way in.
SCF.fort=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,571);GEN.keep=GEN.keep||[];
 const hx=Math.round(cl(L.rc*.8,5,9)),hy=Math.round(cl(L.rc*.62,4,7)),cx=Math.round(L.cx),cy=Math.round(L.cy),x0=cx-hx,x1=cx+hx-1,y0=cy-hy,y1=cy+hy-1;
 if(x0<RG[0]+5||y0<RG[1]+5||x1>RG[2]-5||y1>RG[3]-5)return;
 const base=e[cy*W+cx],yd=base+2,put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},
  gs=Math.abs(Math.cos(L.a0))>Math.abs(Math.sin(L.a0))?(Math.cos(L.a0)>0?1:3):(Math.sin(L.a0)>0?2:0),mx=(x0+x1+1)>>1,my=(y0+y1+1)>>1,
  gdx=[0,1,0,-1][gs],gdy=[-1,0,1,0][gs],gate=[[mx,y0-1],[x1+1,my],[mx,y1+1],[x0-1,my]][gs],lat=gs===0||gs===2?[[-1,0],[0,0]]:[[0,-1],[0,0]],gang=Math.atan2(gdy,gdx);
 // yard 5 ft up, a berm round it, the ditch (5 ft down, mud) and the killing ground, all flattened and kept clear of trees
 for(let y=y0-12;y<=y1+12;y++)for(let x=x0-12;x<=x1+12;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;const d=Math.max(x0-x,0,x-x1,y0-y,y-y1),kz=8+2.5*vn(x*.2,y*.2,sd+572);
  if(d>kz)continue;GEN.keep.push(i);S.r[i]=0;if(t[i]>=3&&d<=4)t[i]=0;
  if(d===0){e[i]=yd;t[i]=vn(x*.3,y*.3,sd+573)>.58?1:0}else if(d===1){e[i]=base+1;t[i]=0}else if(d<=3){e[i]=base-1;t[i]=1;if(vn(x*.5,y*.5,sd+574)>.35)S.r[i]=3}
  else e[i]=Math.round(base+(e[i]-base)*sm(4,kz,d))}
 // causeway over the ditch to the gate
 for(let k=0;k<=4;k++)for(const [ox,oy] of lat){const x=gate[0]+ox+gdx*k,y=gate[1]+oy+gdy*k;if(x<0||y<0||x>=W||y>=H)continue;const i=y*W+x;if(S.l[i])continue;e[i]=k<3?base+1:base;t[i]=1;S.r[i]=0;S.c[i]|=32}
 // palisade with a double gate
 for(let x=x0;x<=x1;x++){genHW(x,y0,2);genHW(x,y1+1,2)}for(let y=y0;y<=y1;y++){genVW(x0,y,2);genVW(x1+1,y,2)}
 if(gs===0){genHW(mx-1,y0,6);genHW(mx,y0,14)}else if(gs===2){genHW(mx-1,y1+1,6);genHW(mx,y1+1,14)}else if(gs===3){genVW(x0,my-1,6);genVW(x0,my,14)}else{genVW(x1+1,my-1,6);genVW(x1+1,my,14)}
 // a breach in another wall, stakes and rubble strewn round it
 if(tierN()>=2){const bs=(gs+1+Math.floor(r()*3))%4,br=[];
  if(bs===0||bs===2){const y=bs===0?y0:y1+1,bx=cl(mx+Math.round((r()-.5)*hx),x0+2,x1-3);for(const x of [bx,bx+1]){S.hw[y*W+x]=0;br.push([x+.5,y])}}
  else{const x=bs===3?x0:x1+1,by=cl(my+Math.round((r()-.5)*hy),y0+2,y1-3);for(const y of [by,by+1]){S.vw[y*(W+1)+x]=0;br.push([x,y+.5])}}
  for(const [x,y] of br){const an=r()*6.283;put({x:x-Math.cos(an)*.7,y:y-Math.sin(an)*.7,x1:x+Math.cos(an)*.7,y1:y+Math.sin(an)*.7,t:'l',s:.55});
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=Math.floor(x+dx*.9),Y=Math.floor(y+dy*.9);if(X>=0&&Y>=0&&X<W&&Y<H&&!S.l[Y*W+X]&&hash(X,Y,sd+575)<.6)S.r[Y*W+X]=1}}}
 // corner watchtowers (10 ft above the yard, 20 ft from level 5) with stairs up from the yard
 const tw=Math.min(hgt(4),8);
 for(const [tx,ty,sx,sy] of [[x0,y0,1,1],[x1-1,y0,-1,1],[x0,y1-1,1,-1],[x1-1,y1-1,-1,-1]]){for(let y=ty;y<=ty+1;y++)for(let x=tx;x<=tx+1;x++){const i=y*W+x;if(S.l[i])continue;e[i]=cl(yd+tw,-8,24);S.f[i]=1;t[i]=1;S.r[i]=0}
  const sto={x:sx>0?tx+2:tx-1,y:ty+(sy>0?1:0),d:sx>0?3:1};ST.push(sto);GEN.st.push(sto)}
 put({x:x0+1,y:y0+1,t:'B',s:.8});
 // longhouse across the back of the yard, door toward the gate, a hearth inside
 const lw=[[x0+3,y1-4,x1-3,y1-2,0],[x0+2,y0+3,x0+4,y1-3,1],[x0+3,y0+2,x1-3,y0+4,2],[x1-4,y0+3,x1-2,y1-3,3]][gs];
 if(lw[2]-lw[0]>=2&&lw[3]-lw[1]>=2){for(let y=lw[1];y<=lw[3];y++)for(let x=lw[0];x<=lw[2];x++){const i=y*W+x;if(S.l[i])continue;t[i]=1;S.f[i]=1;S.r[i]=0}house(lw[0],lw[1],lw[2],lw[3],{door:lw[4],sd:sd+5,mat:2,rooms:1,win:.3});put({x:(lw[0]+lw[2]+1)/2,y:(lw[1]+lw[3]+1)/2,t:'F',s:.7})}
 // stores in the yard, kept off the lane from the gate to the longhouse
 const inL=(x,y)=>x>=lw[0]-1&&x<=lw[2]+2&&y>=lw[1]-1&&y<=lw[3]+2,corner=(x,y)=>Math.min(Math.abs(x-x0),Math.abs(x-x1-1))<2.8&&Math.min(Math.abs(y-y0),Math.abs(y-y1-1))<2.8,
  lane=(x,y)=>gs===0||gs===2?Math.abs(x-mx)<1.8:Math.abs(y-my)<1.8,free=(x,y,R)=>!inL(x,y)&&!corner(x,y)&&!lane(x,y)&&!PR.some(p=>p.o&&Math.hypot(p.x-x,p.y-y)<(R+propR(p))*.85);
 for(let k=0,tr=0;k<4+am&&tr<120;tr++){const ty='XBXBCT'[Math.floor(r()*6)],o={x:x0+1.2+r()*(x1-x0-1.4),y:y0+1.2+r()*(y1-y0-1.4),t:ty,s:ty==='T'||ty==='C'?.85:.9+.2*r(),a:'TC'.indexOf(ty)>=0?Math.floor(r()*4)*1.571:r()*6.283},R=propR(o);
  if(o.x-R<x0+.3||o.x+R>x1+.7||o.y-R<y0+.3||o.y+R>y1+.7||!free(o.x,o.y,R))continue;put(o);k++}
 // barricades across the road outside the gate, with a gap to squeeze through
 stamp('barricade',gate[0]+(lat[0][0]?0:.5)+gdx*6.5,gate[1]+(lat[0][1]?0:.5)+gdy*6.5,sd+9,{dir:gang,road:1});
 // the road out, and stumps in the killing ground where the trees were felled
 const s0=(gate[1]+gdy*4)*W+gate[0]+gdx*4;markRoute(route(s0,rimGoal(RG),sd+576),32);
 for(let k=0;k<10+am*2;k++){const an=r()*6.283,x=cx+Math.cos(an)*(hx+4+4*r()),y=cy+Math.sin(an)*(hy+4+4*r()),i=(y|0)*W+(x|0);if(x<0||y<0||x>=W||y>=H||t[i]>=3||(S.c[i]&32))continue;put({x,y,t:'s',s:.7+.3*r()})}};
// Castle: a stone curtain wall round a bailey, its wall-walk 15 ft up behind a parapet, square towers on the corners (5 ft
// higher, arrow slits, doors onto the wall-walk) and a gatehouse of two towers round a passage with double doors at both
// ends. A moat (a muddy dry ditch when Water is off) is crossed by a timber bridge, with cleared ground beyond. Inside: a
// stone keep on a 5 ft plinth at the back (several rooms, windows, front and back doors), wooden barracks and stables
// along the side walls when there is room, stairs up to the wall-walk, a well and stores. At Standard and up a stretch of
// curtain has fallen into a rubble ramp, and the rubble fills the moat in front of it: a second, riskier way in.
// Built in a frame with the gate at the top (lx along the gate wall, ly toward the back), then turned to face the approach.
SCF.castle=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,631);GEN.keep=GEN.keep||[];
 const WK=wK(),wet=L.sea||(!L.pf&&WK>=.13),mw=L.sea?3:wet?cl(Math.round(2*WK),1,4):2,gs=Math.abs(Math.cos(L.a0))>Math.abs(Math.sin(L.a0))?(Math.cos(L.a0)>0?1:3):(Math.sin(L.a0)>0?2:0),
  cx=Math.round(L.cx),cy=Math.round(L.cy),fit=4+mw;
 let hx=Math.round(cl(L.rc*1.05,8,14)),hy=Math.round(cl(L.rc*.85,7,11));hx=Math.min(hx,cx-RG[0]-fit,RG[2]+1-cx-fit);hy=Math.min(hy,cy-RG[1]-fit,RG[3]+1-cy-fit);
 // in an outlined or combined region the walls and the strip of ground round them also keep inside its outline (the moat
 // may be cut by its edge): shrink until they do
 if(rmask){const okR=(a,b)=>{for(let y=cy-b-3;y<cy+b+3;y++)for(let x=cx-a-3;x<cx+a+3;x++)if(x<0||y<0||x>=W||y>=H||!inReg(x,y))return false;return true};
  while((hx>=7&&hy>=6)&&!okR(hx,hy)){if(hx-7>=hy-6)hx--;else hy--}}
 if(hx<7||hy<6)return;
 const A=gs%2?hy:hx,B=gs%2?hx:hy,W2=(lx,ly)=>gs===0?[cx+lx,cy+ly]:gs===2?[cx-1-lx,cy-1-ly]:gs===1?[cx-1-ly,cy+lx]:[cx+ly,cy-1-lx],WS=s=>(s+gs)%4,
  x0=cx-hx,x1=cx+hx-1,y0=cy-hy,y1=cy+hy-1,base=cl(e[cy*W+cx],-2,L.pf?16:wmax()),yd=base,ww=yd+6,tt=ww+2,inB=(x,y)=>x>=0&&y>=0&&x<W&&y<H,
  role=new Int8Array(W*H),moat=new Uint8Array(W*H),setL=(lx,ly,ro)=>{const [x,y]=W2(lx,ly);if(inB(x,y))role[y*W+x]=ro},
  put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},m0=2.4,m1=m0+mw;
 // ground: the bailey level, a berm round the wall, the moat, then cleared ground easing back into the land
 const ext=Math.ceil(m1)+10;for(let y=y0-ext;y<=y1+ext;y++)for(let x=x0-ext;x<=x1+ext;x++){if(!inB(x,y)||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;
  const dx=Math.max(x0-x-.5,0,x+.5-x1-1),dy=Math.max(y0-y-.5,0,y+.5-y1-1),inside=dx===0&&dy===0,d=Math.hypot(dx,dy)+(inside?0:(vn(x*.25,y*.25,sd+632)-.5)*.9),kz=m1+5+2*vn(x*.15,y*.15,sd+633);
  // plateau mode: ground off the mesa (lower than the moat's floor) and the switchback (L.pfKeep) are left to the plateau
  if(!inside&&(d>kz+3||(L.pf&&(e[i]<base-2||(L.pfKeep&&L.pfKeep.has(i))))))continue;GEN.keep.push(i);S.r[i]=0;S.c[i]&=~48;S.f[i]=0;
  if(inside){e[i]=yd;t[i]=vn(x*.3,y*.3,sd+635)>.62?0:1}
  else if(d<m0){e[i]=base;t[i]=L.sea&&vn(x*.4,y*.4,sd+636)>.5?2:0}
  else if(L.sea){if(d<m1){e[i]=Math.min(e[i],base-1);t[i]=3}if(t[i]===3)moat[i]=1}
  else if(d<m1){moat[i]=1;if(wet){e[i]=base-1;t[i]=3}else{e[i]=base-2;t[i]=1;if(vn(x*.5,y*.5,sd+634)>.45)S.r[i]=3}}
  else if(!L.pf){e[i]=Math.round(base+(e[i]-base)*sm(kz,kz+3,d));if(t[i]>=3)t[i]=0}}
 {const ks=new Set(GEN.keep);PR=PR.filter(p=>!(p.g&&ks.has((p.y|0)*W+(p.x|0))))}
 // roles: 1 bailey, 2 wall-walk, 3 tower, 4 gate passage, 6 breach, 7 bridge
 for(let lx=-A;lx<A;lx++)for(let ly=-B;ly<B;ly++)setL(lx,ly,lx===-A||lx===A-1||ly===-B||ly===B-1?2:1);
 for(const [tx,ty] of [[-A,-B],[A-1,-B],[-A,B-1],[A-1,B-1]])for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)setL(tx+a,ty+b,3);
 for(let ly=-B-2;ly<=-B;ly++){for(const lx of [-1,0])setL(lx,ly,4);for(const lx of [-3,-2,1,2])setL(lx,ly,3)}
 let breach=null;if(tierN()>=2){const side=[1,2,3][Math.floor(r()*3)],lo=side===2?-A+2:-B+5,hi=side===2?A-4:B-4;
  if(hi>=lo){const p=lo+Math.floor(r()*(hi-lo+1));breach=[];for(const k of [p,p+1]){const c=side===2?[k,B-1]:side===1?[A-1,k]:[-A,k];setL(c[0],c[1],6);breach.push([c[0],c[1],side])}}}
 for(let y=y0-3;y<=y1+3;y++)for(let x=x0-3;x<=x1+3;x++){if(!inB(x,y))continue;const i=y*W+x,ro=role[i];if(!ro||S.l[i])continue;
  if(ro===2){e[i]=ww;t[i]=2;S.f[i]=2}else if(ro===3){e[i]=tt;t[i]=2;S.f[i]=2}else if(ro===4){e[i]=yd;t[i]=2;S.f[i]=2}else if(ro===6){e[i]=yd+2;t[i]=1;S.r[i]=8}}
 // the bridge over the moat, then the road away from it
 for(let k=1;k<=mw+4;k++){if(L.pf&&[-1,0].some(lx=>{const [x,y]=W2(lx,-B-2-k);return inB(x,y)&&(e[y*W+x]<base-2||(L.pfKeep&&L.pfKeep.has(y*W+x)))}))break;for(const lx of [-1,0]){const [x,y]=W2(lx,-B-2-k);if(!inB(x,y))continue;const i=y*W+x;if(S.l[i])continue;e[i]=base;t[i]=1;S.r[i]=0;if(moat[i]){role[i]=7;S.f[i]=1}else S.c[i]|=32}}
 // where the bridge ends and which way it runs, for scenes that carry it on (Sea fort: across to the shore)
 {const k=mw+4,a=W2(-1,-B-2-k),b=W2(0,-B-2-k),c=W2(-1,-B-3-k);L.cgate={p:[a,b],dx:c[0]-a[0],dy:c[1]-a[1],base}}
 if(!L.sea){const [x,y]=W2(-1,-B-2-(mw+5));if(inB(x,y))markRoute(route(y*W+x,rimGoal(RG),sd+636),32)}
 // rubble from the breach fills the moat in front of it
 if(breach)for(const [lx,ly,side] of breach){const ddx=side===1?1:side===3?-1:0,ddy=side===2?1:0;for(let k=1;k<=mw+4;k++){const [x,y]=W2(lx+ddx*k,ly+ddy*k);if(!inB(x,y))continue;const i=y*W+x;if(S.l[i])continue;if(moat[i]){t[i]=1;e[i]=base-1;S.r[i]=8}else if(k<=3)S.r[i]=8}
  const [x,y]=W2(lx+ddx*2,ly+ddy*2);put({x:x+.5+(r()-.5),y:y+.5+(r()-.5),t:'r',s:.6+.3*r()})}
 // walls wherever two parts meet: parapet, tower walls with arrow slits, doors from the wall-walk into the towers, the gates
 const gate={o:[],i:[]},isT=i=>i>=0&&i<W*H&&role[i]===3,
  wv=(i,j,isH,x,y)=>{const ra=role[i],rb=role[j];if(ra===rb)return;const lo=Math.min(ra,rb),hi=Math.max(ra,rb),oi=ra===lo?i:j,hiI=ra===lo?j:i;let v=0;
   if(hi===2)v=lo===0?3:0;
   else if(hi===3){if(lo===2)v=4|3|(hash(x,y,sd+637)<.5?8:0);else if(lo===0){const n1=isH?hiI-1:hiI-W,n2=isH?hiI+1:hiI+W,o1=isH?oi-1:oi-W,o2=isH?oi+1:oi+W;v=isT(n1)&&isT(n2)&&!isT(o1)&&!isT(o2)&&hash(x,y,sd+638)<.75?3|32:3}else v=3}
   else if(hi===4){if(lo===0){gate.o.push([isH,x,y]);return}if(lo===1){gate.i.push([isH,x,y]);return}v=3}
   else if(hi===6)v=lo===0?3|64:0;
   else if(hi===7){if(lo===4){gate.o.push([isH,x,y]);return}v=lo===0&&moat[oi]?2:0}
   if(v)(isH?genHW:genVW)(x,y,v)};
 for(let y=y0-4;y<=y1+4;y++)for(let x=x0-4;x<=x1+4;x++){if(x<0||x>=W||y<0||y>=H)continue;const i=y*W+x;if(y>0)wv((y-1)*W+x,i,true,x,y);if(x>0)wv(i-1,i,false,x,y)}
 for(const g of [gate.o,gate.i]){g.sort((a,b)=>a[1]-b[1]||a[2]-b[2]);g.forEach(([isH,x,y],k)=>(isH?genHW:genVW)(x,y,k%2?14:6))}
 // stairs from the bailey up onto the wall-walk, either side of the gate
 for(const [lx,ly,ds] of [[-A+1,-B+3,3],[A-2,-B+3,1]]){const [x,y]=W2(lx,ly);if(!inB(x,y))continue;const sto={x,y,d:WS(ds)};ST.push(sto);GEN.st.push(sto)}
 // the keep: at the back, a row of bailey behind it, on a 5 ft plinth
 const rect=(a,b,c,d)=>{const p=W2(a,b),s2=W2(c,d);return[Math.min(p[0],s2[0]),Math.min(p[1],s2[1]),Math.max(p[0],s2[0]),Math.max(p[1],s2[1])]},
  kw=cl(Math.round(A*.95),5,12),kh=Math.min(cl(Math.round(B*.85),4,9),2*B-8),lxa=-(kw>>1),lxb=lxa+kw-1,lyb=B-3,lya=lyb-kh+1,kf=lya;
 if(kh>=4){const [a,b,c,d]=rect(lxa,lya,lxb,lyb);for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){const i=y*W+x;if(S.l[i])continue;e[i]=yd+2;t[i]=2;S.f[i]=2;S.r[i]=0}
  const hs=house(a,b,c,d,{door:WS(0),mat:3,imat:1,rooms:tierN()>=2?3:2,cut:.6,win:.35,back:.6,sd:sd+639,out:i=>{e[i]=yd;t[i]=1;S.f[i]=0}});
  if(hs.out&&inB(hs.out[0],hs.out[1])){const sto={x:hs.out[0],y:hs.out[1],d:[2,3,0,1][hs.out[2]]};ST.push(sto);GEN.st.push(sto)}
  const rm=hs.rooms.slice().sort((p,s)=>s.length-p.length);
  rm.forEach((cells,k)=>{const mx_=cells.reduce((s,c)=>s+c[0],0)/cells.length,my_=cells.reduce((s,c)=>s+c[1],0)/cells.length,c0=cells.reduce((b2,c)=>Math.hypot(c[0]-mx_,c[1]-my_)<Math.hypot(b2[0]-mx_,b2[1]-my_)?c:b2,cells[0]);
   if(k===0&&cells.length>=9)put({x:c0[0]+.5,y:c0[1]+.5,t:'F',s:.8});else if(r()<.65){const c=cells[Math.floor(r()*cells.length)];put({x:c[0]+.5+(r()-.5)*.3,y:c[1]+.5+(r()-.5)*.3,t:r()<.5?'X':'B',s:.8+.15*r(),a:r()*6.283})}})}
 // barracks and stables along the side walls, between the gate stairs and the keep, when there is room
 const ly0=-B+5,ly1=Math.min(kf-2,B-4);
 if(ly1-ly0+1>=4){const len=Math.min(9,ly1-ly0+1);
  for(const [la,lb,dr,kind] of [[-A+2,-A+4,1,'b'],[A-5,A-3,3,'s']]){if(r()<.15)continue;const [a,b,c,d]=rect(la,ly0,lb,ly0+len-1);for(let y=b;y<=d;y++)for(let x=a;x<=c;x++){const i=y*W+x;if(S.l[i])continue;t[i]=1;S.f[i]=1;S.r[i]=0}
   const hs=house(a,b,c,d,{door:WS(dr),mat:2,rooms:1,win:.35,sd:sd+640+dr});if(!hs.out)continue;const [ox,oy]=hs.out;
   for(let k=0;k<2;k++){const ux=ox+.5+(r()-.5)*2.2,uy=oy+.5+(r()-.5)*2.2;if(ux<x0+1||uy<y0+1||ux>x1||uy>y1||S.f[(uy|0)*W+(ux|0)])continue;put(kind==='s'?{x:ux,y:uy,t:'Y',s:.8}:{x:ux,y:uy,t:r()<.5?'X':'B',s:.85,a:r()*6.283})}}}
 // a flagstone lane from the gate to the keep, a well beside it, a cart and stores about the bailey
 for(let ly=-B+1;ly<kf;ly++)for(const lx of [-1,0]){const [x,y]=W2(lx,ly);if(inB(x,y)&&role[y*W+x]===1&&!S.f[y*W+x]){t[y*W+x]=2;S.c[y*W+x]|=32}}
 const freeY=(x,y,R)=>{const i=(y|0)*W+(x|0);return inB(x|0,y|0)&&role[i]===1&&!S.f[i]&&!(S.c[i]&32)&&!ST.some(s=>s.x===(x|0)&&s.y===(y|0))&&!PR.some(p=>p.o&&Math.hypot(p.x-x,p.y-y)<R+propR(p))};
 {const [x,y]=W2(Math.round(A*.4),Math.round((-B+kf)/2));if(freeY(x+.5,y+.5,1))put({x:x+.5,y:y+.5,t:'E',s:1,a:0})}
 for(let k=0,tr=0;k<3+am&&tr<80;tr++){const x=x0+1.5+r()*(x1-x0-2),y=y0+1.5+r()*(y1-y0-2),ty='XBXBC'[Math.floor(r()*5)],o={x,y,t:ty,s:ty==='C'?.9:.85+.15*r(),a:ty==='C'?Math.floor(r()*4)*1.571:r()*6.283};if(!freeY(x,y,propR(o)+.3))continue;put(o);k++}};
// Ambush road: a road runs along a narrow valley between two terraces (10 ft each at levels 1-4, more higher up). In the middle
// the valley pinches and the road is blocked: a cart slewed across it, logs dragged over, its cargo strewn about. Rocks and
// brush on the clifftops hide the ambushers; gullies further along let the party climb up to them, or get away.
SCF.ambush=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,581),hz=(RG[2]-RG[0])>=(RG[3]-RG[1]),U0=hz?RG[0]:RG[1],U1=hz?RG[2]:RG[3],V0=hz?RG[1]:RG[0],V1=hz?RG[3]:RG[2],cu=hz?L.cx:L.cy,cv=hz?L.cy:L.cx,
  ix=(u,v)=>hz?v*W+u:u*W+v,inR=(u,v)=>hz?inReg(u,v):inReg(v,u),xy=(u,v)=>hz?[u,v]:[v,u],amp=(V1-V0)*.08,raw=u=>(vn(u*.04,3,sd+582)-.5)*2*amp,vc=u=>cv+raw(u)-raw(cu),
  hv=u=>2.6+2.6*sm(0,(U1-U0)*.3,Math.abs(u-cu)),step=3+Math.round(r()*2),fs=hgt(4),lvM=Math.max(1,Math.min(2,Math.floor(20/fs))),put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o};
 GEN.keep=GEN.keep||[];L.a0=hz?0:Math.PI/2;
 for(let u=U0;u<=U1;u++)for(let v=V0;v<=V1;v++){const i=ix(u,v);if(S.l[i]||!inR(u,v))continue;const b0=Math.round(fbm(u/16,v/16,sd+583)*1.5),dc=Math.abs(v+.5-vc(u+.5)),dv=dc-hv(u+.5)*(.9+.2*vn(u*.12,v*.12,sd+584));
  if(dv<=0)e[i]=b0;else{const lv=Math.min(lvM,1+Math.floor(dv/step*(.8+.4*vn(u*.15,v*.15,sd+585))));e[i]=cl(b0+lv*fs+1,-8,24)}t[i]=0;S.r[i]=0;
  if(dc<1.05){t[i]=1;S.c[i]|=32}if(dv<=0&&Math.abs(u+.5-cu)<8)GEN.keep.push(i)}
 // gullies: 2-square trenches climbing 5 ft a square from the valley floor up through the terraces
 for(const sg of [-1,1])for(const f of [-1,1]){const ug=Math.round(cu+f*(U1-U0)*(.17+.12*r()));for(const uu of [ug,ug+1]){if(uu<U0||uu>U1)continue;const v0=cl(Math.round(vc(uu+.5)),V0,V1);let cur=e[ix(uu,v0)];
  for(let k=1;k<40;k++){const v=v0+sg*k;if(v<V0||v>V1)break;const i=ix(uu,v);if(S.l[i])break;if(e[i]-cur>=CLF){e[i]=cur+2;S.c[i]|=16;S.r[i]=hash(uu,v,sd+586)<.3?1:0}cur=e[i]}}}
 // the blockade
 const ra=hz?0:Math.PI/2,P=(u,v)=>{const [x,y]=xy(u,v);return{x,y}};
 {const u=cu+(r()-.5)*2;put({...P(u,vc(u)+(r()-.5)*.5),t:'C',s:1,a:ra+(r()<.5?0:Math.PI)+(r()-.5)*.6})}
 {const u=cu+(r()<.5?-1:1)*(3.5+r()*1.5),vv=vc(u);for(const o of [-.5,.6]){const a=P(u+o,vv-1.7+(r()-.5)*.4),b=P(u+o+(r()-.5)*.8,vv+1.7);put({x:a.x,y:a.y,x1:b.x,y1:b.y,t:'l',s:.9})}}
 for(let k=0;k<4+am;k++){const u=cu+(r()-.5)*7,p=P(u,vc(u)+(r()-.5)*3.2),ty=r()<.6?'X':'B';if(PR.some(o=>o.o&&Math.hypot(o.x-p.x,o.y-p.y)<propR(o)+.4))continue;put({...p,t:ty,s:.85+.2*r(),a:r()*6.283})}
 // ambushers' cover on the clifftops either side of the blockade
 for(const sg of [-1,1])for(let k=0;k<3;k++){const u=cu+(k-1)*4.5+(r()-.5)*2,p=P(u+.5,vc(u)+sg*(hv(u)+2+r()*2));stamp((k+(sg>0?1:0))%2?'brush':'rocks',p.x,p.y,sd+k*7+(sg>0?50:0),{r:1.3})}};
// Graveyard: a walled churchyard, two gates joined by a path, rows of headstones (some graves fresh, a few left open), a stone
// crypt and an obelisk in the middle, dead trees. Dusk and fog by default.
SCF.grave=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,591);GEN.keep=GEN.keep||[];
 const hx=Math.round(cl(L.rc*.85,6,11)),hy=Math.round(cl(L.rc*.7,5,9)),cx=Math.round(L.cx),cy=Math.round(L.cy),x0=cx-hx,x1=cx+hx-1,y0=cy-hy,y1=cy+hy-1;
 if(x0<RG[0]+3||y0<RG[1]+3||x1>RG[2]-3||y1>RG[3]-3)return;
 const base=e[cy*W+cx],put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},hzP=Math.abs(Math.cos(L.a0))>Math.abs(Math.sin(L.a0)),mx=(x0+x1+1)>>1,my=(y0+y1+1)>>1,
  onPath=(x,y)=>hzP?Math.abs(y+.5-my)<1.05:Math.abs(x+.5-mx)<1.05,onCross=(x,y)=>hzP?Math.abs(x+.5-mx)<1.05:Math.abs(y+.5-my)<1.05;
 for(let y=y0-2;y<=y1+2;y++)for(let x=x0-2;x<=x1+2;x++){if(!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;e[i]=base;if(t[i]>=3)t[i]=0;S.r[i]=0;if(x>=x0&&x<=x1&&y>=y0&&y<=y1){GEN.keep.push(i);if(onPath(x,y)||onCross(x,y)){S.c[i]|=16;t[i]=1}}}
 // the wall, stone with a few gaps, and iron gates where the main path meets it
 for(let x=x0;x<=x1;x++)for(const y of [y0,y1+1])if(hash(x,y,sd+592)>.06)genHW(x,y,3);
 for(let y=y0;y<=y1;y++)for(const x of [x0,x1+1])if(hash(x,y,sd+593)>.06)genVW(x,y,3);
 if(hzP){genVW(x0,my-1,7);genVW(x0,my,15);genVW(x1+1,my-1,7);genVW(x1+1,my,15)}else{genHW(mx-1,y0,7);genHW(mx,y0,15);genHW(mx-1,y1+1,7);genHW(mx,y1+1,15)}
 put({x:mx,y:my,t:'G',s:1.3,v:3,a:0});
 // crypt beside the main path, door onto it
 const qx=r()<.5?-1:1,qy=r()<.5?-1:1,cw=hzP?5:4,ch=hzP?4:5,ca=qx>0?mx+2:mx-2-cw,cb=qy>0?my+2:my-2-ch,cc=ca+cw-1,cd=cb+ch-1;let crypt=null;
 if(ca>x0&&cc<x1&&cb>y0&&cd<y1){crypt=[ca,cb,cc,cd];for(let y=cb;y<=cd;y++)for(let x=ca;x<=cc;x++){const i=y*W+x;if(S.l[i])continue;t[i]=2;S.f[i]=2;S.c[i]&=~16}bld(ca,cb,cc,cd,hzP?(qy>0?0:2):(qx>0?3:1),.04,sd+3,3);
  put({x:(ca+cc+1)/2,y:(cb+cd+1)/2,t:'G',s:1.1,v:0,a:hzP?0:1.571,nm:1,tl:0})}
 const nearC=(x,y)=>crypt&&x>=crypt[0]-1&&x<=crypt[2]+2&&y>=crypt[1]-1.2&&y<=crypt[3]+2;
 // rows of graves, headstone to the north, mound to the south
 for(let gy=y0+1.4;gy<y1;gy+=2.4)for(let gx=x0+1.1;gx<x1+.2;gx+=1.45){const x=gx+(r()-.5)*.25,y=gy+(r()-.5)*.2;
  if(onPath(x|0,y|0)||onPath(x|0,(y+.8)|0)||onCross(x|0,y|0)||onCross(x|0,(y+.8)|0)||nearC(x,y)||Math.hypot(x-mx,y-my)<2.4||y+1>y1+.9||r()<.18)continue;
  const fr=r()<.12,open=!fr&&r()<.06,v=r()<.15?1:r()<.5?2:0;
  if(open){for(const yy of [Math.floor(y+.2),Math.floor(y+1)]){const i=yy*W+(x|0);if(yy<=y1&&!S.l[i]){e[i]=base-2;t[i]=1}}}
  else if(fr){const i=Math.floor(y+.4)*W+(x|0);if(!S.l[i])t[i]=1}
  put({x,y,t:'G',s:.95+.15*r(),v,a:(r()-.5)*.08,fr:fr?1:0,nm:open?1:0})}
 // dead trees inside the walls, a few bushes along them outside
 for(let k=0,tr=0;k<2+Math.round(am/2)&&tr<40;tr++){const x=x0+1+r()*(x1-x0-1),y=y0+1+r()*(y1-y0-1);if(onPath(x|0,y|0)||onCross(x|0,y|0)||nearC(x,y)||PR.some(p=>p.o&&Math.hypot(p.x-x,p.y-y)<propR(p)+.9))continue;put({x,y,t:'k',s:.9+.4*r()});k++}
 for(let k=0;k<6+am;k++){const sd2=r(),side=Math.floor(sd2*4),f=r(),x=side<2?x0+f*(x1-x0+1):side===2?x0-.7:x1+1.7,y=side<2?(side===0?y0-.7:y1+1.7):y0+f*(y1-y0+1);put({x,y,t:r()<.3?'h':'b',s:.8+.4*r()})}
 // a lane out from each gate
 for(const sg of [-1,1]){const gx=hzP?(sg<0?x0-3:x1+3):mx,gy=hzP?my:(sg<0?y0-3:y1+3);if(gx<RG[0]||gy<RG[1]||gx>RG[2]||gy>RG[3])continue;markRoute(route(gy*W+gx,rimGoal(RG),sd+594+sg),16)}};
// Smugglers' cove: the sea along one long edge bites into the land in the middle, where a sandy beach lies under 10 ft cliffs
// (two tiers if they fit). On the beach: a wreck in the shallows, the smugglers' fire and tent, cargo stacked in a sea cave
// cut into the cliff foot. Boulders break the surf, and a ramped path climbs to the clifftop.
SCF.cove=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,601),hz=(RG[2]-RG[0])>=(RG[3]-RG[1]),U0=hz?RG[0]:RG[1],U1=hz?RG[2]:RG[3],V0=hz?RG[1]:RG[0],V1=hz?RG[3]:RG[2],cu=hz?L.cx:L.cy,cv=hz?L.cy:L.cx,
  ix=(u,v)=>hz?v*W+u:u*W+v,inR=(u,v)=>hz?inReg(u,v):inReg(v,u),xy=(u,v)=>hz?[u,v]:[v,u],sg=r()<.5?1:-1,Vn=V1-V0+1,wOf=v=>sg>0?v-V0:V1-v,vOf=w=>sg>0?V0+w:V1-w,
  wc=wOf(cv),cw=(U1-U0)*.15+4,sh0=Math.max(3,Vn*.16),sh=u=>sh0+Math.max(0,wc-5-sh0)*Math.exp(-(((u-cu)/cw)**2))+(vn(u*.1,1,sd+602)-.5)*3,bw=u=>2.5+5.5*Math.exp(-(((u-cu)/(cw*1.15))**2)),
  fs=hgt(4),two=fs*2+2<=22,put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},P=(u,w)=>{const [x,y]=xy(u,vOf(w));return{x,y}};
 GEN.keep=GEN.keep||[];L.a0=hz?(sg>0?Math.PI/2:-Math.PI/2):(sg>0?0:Math.PI);
 for(let u=U0;u<=U1;u++)for(let v=V0;v<=V1;v++){const i=ix(u,v);if(S.l[i]||!inR(u,v))continue;const w=wOf(v)+.5,s=sh(u+.5),b=s+bw(u+.5),c2=b+4+3*vn(u*.08,7,sd+603),n=vn(u*.3,v*.3,sd+604);S.r[i]=0;
  if(w<s){const dd=s-w;t[i]=3;e[i]=dd<2.5?-1:dd<6?-2:-3}
  else if(w<b){t[i]=0;e[i]=w-s<1.5?0:1;S.b[i]=6;S.g[i]|=1024;GEN.keep.push(i)}
  else{const lv=two&&w>=c2?2:1;e[i]=cl(lv*fs+1+Math.round(fbm(u/14,v/14,sd+605)),-8,24);t[i]=n>.86||(w<b+1.2&&n>.62)?2:0}}
 // sea cave in the cliff foot at the back of the beach, with the smugglers' cargo
 const uc=Math.round(cu+(r()<.5?-1:1)*(2+2*r()));{const b=Math.ceil(sh(uc+.5)+bw(uc+.5));for(let uu=uc-1;uu<=uc+1;uu++)for(let w=b-1;w<=b+2+(uu===uc?1:0);w++){const v=vOf(w);if(v<V0||v>V1||uu<U0||uu>U1)continue;const i=ix(uu,v);if(S.l[i])continue;e[i]=1;t[i]=2;S.r[i]=0;GEN.keep.push(i)}
  for(let k=0;k<3+Math.round(am/2);k++){const p=P(uc+(r()-.5)*2.2,b+.6+r()*2);put({...p,t:r()<.6?'X':'B',s:.8+.2*r(),a:r()*6.283})}}
 // the wreck, bow out to sea, stern grounded on the sand
 {const u=cu+(uc>cu?-1:1)*cw*(.35+.2*r()),p=P(u,sh(u)+.3),a=(hz?(sg>0?0:Math.PI):(sg>0?-Math.PI/2:Math.PI/2))+(r()-.5)*1.2;put({...p,t:'W',s:.9+.15*r(),a})}
 // the smugglers' camp: fire, tent, a barrel or two
 {const u=cu+(r()-.5)*3,w=sh(u)+bw(u)*.5,f=P(u,w);put({...f,t:'F',s:.9});const tu=u+(r()<.5?-1:1)*(3+r()),tp=P(tu,sh(tu)+bw(tu)-1.7);put({...tp,t:'T',s:.9,a:Math.atan2(-(f.x-tp.x),f.y-tp.y)});
  for(let k=0;k<2;k++){const p=P(u+(r()-.5)*4,w+(r()-.5)*1.5);if(!PR.some(o=>o.o&&Math.hypot(o.x-p.x,o.y-p.y)<propR(o)+.4))put({...p,t:'B',s:.85,a:r()*6.283})}}
 // boulders breaking the surf, tide pools among rocks on the sand
 for(let k=0;k<6+am;k++){const u=cu+(r()-.5)*cw*2.6,p=P(u,sh(u)-.5-3*r()),i=(p.y|0)*W+(p.x|0);if(p.x<0||p.y<0||p.x>=W||p.y>=H||t[i]!==3)continue;put({...p,t:'r',s:.8+.6*r()})}
 for(let k=0;k<2;k++){const u=Math.round(cu+(r()-.5)*cw*1.6),w=Math.round(sh(u)+1.5+r()*1.5),v=vOf(w);if(v<V0||v>V1)continue;const i=ix(u,v);if(t[i]===3||t[i]===2)continue;t[i]=3;e[i]=-1;const p=P(u+1.2,w+.5);put({...p,t:'r',s:.6+.3*r()})}
 // a ramped path up the cliffs at the edge of the cove, then a trail inland
 const ur=Math.round(cu+(uc>cu?1:-1)*cw*(.75+.2*r())),dn=hz?[0,-sg]:[-sg,0];
 for(let w=0;w<Vn-2;w++){const a=ix(ur,vOf(w)),b=ix(ur,vOf(w+1));if(e[b]-e[a]>=CLF){const [x,y]=xy(ur,vOf(w+1));rampAt(x,y,dn[0],dn[1],2)}}
 {const f=P(cu,sh(cu)+bw(cu)*.5),s0=(f.y|0)*W+(f.x|0);markRoute(route(s0,i=>{const x=i%W,y=i/W|0;return wOf(hz?y:x)>=Vn-2},sd+606),16)}};
// Farmstead: a farmyard in the middle (farmhouse, barn with double doors, a well, haystacks, a cart, a muddy paddock) among
// fields marked out by fences and hedgerows: crops (tall grass), ploughed earth, pasture and orchards. Open ground for
// archers, with linear cover to move along. A road leads off the map.
SCF.farm=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,611);GEN.keep=GEN.keep||[];
 const cx=Math.round(L.cx),cy=Math.round(L.cy),fx0=cx-8,fx1=cx+7,fy0=cy-6,fy1=cy+5;if(fx0<RG[0]+3||fy0<RG[1]+3||fx1>RG[2]-3||fy1>RG[3]-3)return;
 const base=e[cy*W+cx],put=o=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},inY=(x,y)=>x>=fx0-1&&x<=fx1+1&&y>=fy0-1&&y<=fy1+1;
 // farmland is gentle: flatten it toward the yard's height
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;const z=zd(x+.5,y+.5);if(z>1.05)continue;e[i]=Math.round(base+(e[i]-base)*(.3+.7*sm(.75,1.05,z)));if(t[i]===3&&z<.9)t[i]=0}
 for(let y=fy0;y<=fy1;y++)for(let x=fx0;x<=fx1;x++){const i=y*W+x;if(S.l[i])continue;e[i]=base;t[i]=vn(x*.35,y*.35,sd+612)>.55?1:0;S.r[i]=0;GEN.keep.push(i)}
 const floor=(a,b,c2,d2)=>{for(let y=b;y<=d2;y++)for(let x=a;x<=c2;x++){const i=y*W+x;if(S.l[i])continue;S.f[i]=1;t[i]=1;S.r[i]=0}},fl=r()<.5;
 // farmhouse and barn on opposite sides, the paddock beside the house
 const ha=fl?fx1-6:fx0+1,hb=fy0+1;bAddG({k:'farm',x0:ha,y0:hb,x1:ha+5,y1:hb+3,door:2,sd:sd+1,rooms:1});
 const ba=fl?fx0+1:fx1-8,bb=fy1-5,bdx=fl?ba+8:ba;bAddG({k:'barn',x0:ba,y0:bb,x1:ba+7,y1:bb+5,door:fl?1:3,sd:sd+2});
 const pa=fl?fx0+1:fx1-6,pb=fy0+1;for(let y=pb;y<=pb+3;y++)for(let x=pa;x<=pa+5;x++){const i=y*W+x;if(S.l[i])continue;t[i]=1;S.r[i]=hash(x,y,sd+613)<.75?3:0}
 for(let x=pa;x<=pa+5;x++){genHW(x,pb,130);genHW(x,pb+4,x===pa+2?6:130)}for(let y=pb;y<=pb+3;y++){genVW(pa,y,130);genVW(pa+6,y,130)}
 // well, haystacks by the barn, a cart at its doors, crates by the house
 put({x:cx+.5+(r()-.5)*2,y:cy-.5,t:'E',s:1,a:0});
 for(let k=0;k<2+(am>3?1:0);k++)put({x:(fl?ba-.7:ba+8.7)+(r()-.5)*.3,y:bb+.9+k*1.7+(r()-.5)*.3,t:'Y',s:.85+.2*r()});
 put({x:bdx+(fl?1.7:-1.7),y:bb+3+(r()-.5)*.6,t:'C',s:1,a:r()<.5?0:Math.PI});
 for(let k=0;k<2+Math.round(r()*2);k++)put({x:ha+.6+r()*4,y:hb+4.7+r()*.4,t:r()<.5?'X':'B',s:.85+.2*r(),a:r()*6.283});
 // the road out, and a path from the house door to it
 const ga=L.a0,s0x=Math.round(cx+Math.cos(ga)*9),s0y=Math.round(cy+Math.sin(ga)*7);markRoute(route(cl(s0y,0,H-1)*W+cl(s0x,0,W-1),rimGoal(RG),sd+614),32);
 for(let y=fy0;y<=fy1;y++)for(let x=fx0;x<=fx1;x++){const i=y*W+x;if(S.c[i]&32&&!S.f[i]){S.c[i]&=~32;S.c[i]|=16}}
 // fields: split the farmland into plots
 const FB=[Math.max(RG[0]+2,Math.floor(L.cx-L.rx*.92)),Math.max(RG[1]+2,Math.floor(L.cy-L.ry*.92)),Math.min(RG[2]-2,Math.ceil(L.cx+L.rx*.92)),Math.min(RG[3]-2,Math.ceil(L.cy+L.ry*.92))],leaves=[];
 const split=(a,b,c2,d2,dp)=>{const w=c2-a+1,h=d2-b+1;if((dp>1&&w*h<=70+r()*110)||(w<11&&h<11)||dp>8){leaves.push([a,b,c2,d2]);return}
  const vt=w>h*1.3?1:h>w*1.3?0:r()<.5;if(vt&&w>=11){const s=a+5+Math.floor(r()*(w-10));split(a,b,s-1,d2,dp+1);split(s,b,c2,d2,dp+1)}else if(!vt&&h>=11){const s=b+5+Math.floor(r()*(h-10));split(a,b,c2,s-1,dp+1);split(a,s,c2,d2,dp+1)}else leaves.push([a,b,c2,d2])};
 split(FB[0],FB[1],FB[2],FB[3],0);
 const okF=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&inReg(x,y)&&!inY(x,y)&&zd(x+.5,y+.5)<.9&&!S.l[y*W+x]&&t[y*W+x]<3;
 for(const [a,b,c2,d2] of leaves){if(a<=fx1+2&&c2>=fx0-2&&b<=fy1+2&&d2>=fy0-2&&(a>=fx0-2&&c2<=fx1+2&&b>=fy0-2&&d2<=fy1+2))continue;const ty=r(),kind=ty<.3?0:ty<.5?1:ty<.8?2:3;let any=0;
  for(let y=b;y<=d2;y++)for(let x=a;x<=c2;x++){if(!okF(x,y))continue;const i=y*W+x;if(S.c[i]&48)continue;any=1;GEN.keep.push(i);S.r[i]=0;
   if(kind===0)S.r[i]=11;else if(kind===1)t[i]=1;else if(kind===3&&(x-a)%3===1&&(y-b)%3===1)put({x:x+.5,y:y+.5,t:'t',s:.62+.12*r()})}
  if(!any)continue;if(kind===2&&r()<.5){const x=a+1+r()*(c2-a-1),y=b+1+r()*(d2-b-1);if(okF(x|0,y|0))put({x,y,t:'Y',s:.9})}
  // boundary along the plot's top and left edges (and bottom/right at the edge of the farmland): a wooden fence, a dry-stone
  // wall, a hedge or nothing
  const bt=r(),edges=[[a,b,c2,b,0],[a,b,a,d2,1]];if(d2>=FB[3]-1)edges.push([a,d2+1,c2,d2+1,0]);if(c2>=FB[2]-1)edges.push([c2+1,b,c2+1,d2,1]);
  if(bt<.2)continue;for(const [ex0,ey0,ex1,ey1,vt] of edges){let gap=0;
   for(let k=0;k<=(vt?ey1-ey0:ex1-ex0);k++){const x=vt?ex0:ex0+k,y=vt?ey0+k:ey0,inA=okF(x,y),inB=vt?okF(x-1,y):okF(x,y-1);if(!inA&&!inB)continue;
    const road=(S.c[y*W+x]&48)||(vt?(x>0&&S.c[y*W+x-1]&48):(y>0&&S.c[(y-1)*W+x]&48));if(road||hash(x,y,sd+615+vt)<.1){gap=1;continue}
    if(bt<.62){const fv=bt<.45?130:131;if(vt)genVW(x,y,fv);else genHW(x,y,fv)}else if(hash(x,y,sd+616)<.85)put({x:vt?x+(r()-.5)*.2:x+.5,y:vt?y+.5:y+(r()-.5)*.2,t:r()<.07?'t':'b',s:r()<.07?.8:1.1+.3*r()})}}}};