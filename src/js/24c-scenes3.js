// ===== More scenes: desert oasis, frozen lake, chasm bridge, stone circle =====
// Each is built round LAY's centre (cx, cy, rc) or, for the chasm, across the strip frame of sFrame (24b).
const sDisk=(cx,cy,R,f)=>{for(let y=Math.floor(cy-R);y<=cy+R;y++)for(let x=Math.floor(cx-R);x<=cx+R;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;f(i,x,y,Math.hypot(x+.5-cx,y+.5-cy))}};
// the ground height under (x,y), clamped onto the map
const sE=(x,y)=>S.e[cl(y|0,0,H-1)*W+cl(x|0,0,W-1)];

// Desert oasis: a spring-fed pool ringed with reeds and green ground, palms round it, a caravan camped on one side
// (tents round a fire pit, carts, crates and barrels), a well, the ruin of a small shrine on the far side, wind-blown
// sand drifts (difficult) out in the dunes, and a trail in from the edge to the camp.
SCF.oasis=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,741),put=o=>sPut(r,o);GEN.keep=GEN.keep||[];
 const cx=L.cx,cy=L.cy,Rp=cl(L.rc*.5,3.6,7),base=cl(sE(cx,cy),0,3),rp=(x,y)=>Rp*(1+(vn(x*.18,y*.18,sd+742)-.5)*.5),Rg=Rp+6;
 sDisk(cx,cy,Rg+6,(i,x,y,d)=>{const R=rp(x,y);S.r[i]=0;
  if(d<R){t[i]=3;e[i]=d<R-2.4?-2:-1;GEN.keep.push(i);return}
  e[i]=Math.round(base+(e[i]-base)*sm(Rg-1,Rg+6,d));if(t[i]>=3)t[i]=0;
  if(d<Rg+(vn(x*.3,y*.3,sd+743)-.5)*3){S.b[i]=4;S.g[i]|=1024;if(d<R+1.3&&hash(x,y,sd+744)<.55)S.r[i]=7}});
 // the dunes: drifts of loose sand away from the green
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y)||t[i]>=3||S.b[i]===4)continue;if(Math.hypot(x+.5-cx,y+.5-cy)>Rg+2&&vn(x*.12,y*.12,sd+745)>.66)S.r[i]=10}
 // the caravan's camp: tents facing a fire pit, a cart or two, cargo
 const ac=r()*6.283,dc=Rp+5.5,fx=cx+Math.cos(ac)*dc,fy=cy+Math.sin(ac)*dc;put({x:fx,y:fy,t:'F',s:1,a:0});
 const nt=2+(am>3?2:1);for(let k=0;k<nt;k++){const a=ac+Math.PI+(k-(nt-1)/2)*.9,x=fx+Math.cos(a)*3.4,y=fy+Math.sin(a)*3.4,o={x,y,t:'T',s:.9,a:a+Math.PI/2};if(sFree(x,y,propR(o)*.8))put(o)}
 for(let k=0;k<2;k++){const a=ac+(k?.9:-.9),x=fx+Math.cos(a)*4.2,y=fy+Math.sin(a)*4.2,o={x,y,t:'C',s:.85,a:a};if(sFree(x,y,propR(o)*.8))put(o)}
 for(let k=0;k<4+am;k++){const a=r()*6.283,d=1.6+r()*1.4,x=fx+Math.cos(a)*d,y=fy+Math.sin(a)*d,o={x,y,t:r()<.55?'X':'B',s:.8,a:r()*6.283};if(sFree(x,y,propR(o)))put(o)}
 // the well, a quarter turn round the pool
 {const a=ac+Math.PI/2*(r()<.5?1:-1),d=rp(cx,cy)+2.4,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;if(sFree(x,y,1))put({x,y,t:'E',s:1,a:r()*6.283})}
 // the ruined shrine across the pool: a small stone ruin on level ground
 {const a=ac+Math.PI+(r()-.5)*.6,d=Rg+2.5,bx=Math.round(cx+Math.cos(a)*d),by=Math.round(cy+Math.sin(a)*d),x0=bx-3,y0=by-2,x1=bx+2,y1=by+2;let ok=x0>=0&&y0>=0&&x1<W&&y1<H;
  for(let y=y0;ok&&y<=y1;y++)for(let x=x0;x<=x1;x++)if(!inReg(x,y)||S.l[y*W+x]||t[y*W+x]>=3||PR.some(p=>p.o&&Math.abs(p.x-x-.5)<2&&Math.abs(p.y-y-.5)<2))ok=false;
  if(ok){const h=sE(bx,by);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;e[i]=h;S.r[i]=0;GEN.keep.push(i)}
   const dx=cx-bx,dy=cy-by,door=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);bAddG({k:'ruin',x0,y0,x1,y1,door,sd:sd+746})}}
 // palms round the pool, clear of the camp
 for(let k=0,tr=0;k<10+am*2&&tr<200;tr++){const a=r()*6.283,x=cx+Math.cos(a)*(rp(cx,cy)+1+r()*3.2),y=cy+Math.sin(a)*(rp(cx,cy)+1+r()*3.2),i=(y|0)*W+(x|0);
  if(x<0||y<0||x>=W||y>=H||t[i]>=3||!inReg(x|0,y|0)||!sFree(x,y,1.3)||BL.some(b=>x>=b.x0-1&&x<=b.x1+2&&y>=b.y0-1&&y<=b.y1+2))continue;PR.push({x,y,t:'t',s:.8+.35*r(),sd:(r()*1e6)|0,g:1,sp:'p'});k++}
 markRoute(route(rimCell(RG,ac),i=>Math.hypot(i%W+.5-fx,(i/W|0)+.5-fy)<2.5,sd+747),16)};

// Frozen lake: a lake frozen over (ice: difficult terrain) a step below its snowy shore, with holes broken through to
// black water, fishing camp on the ice (a hut, tents, a sled-cart, a fire pit, barrels), snowdrifts and pines along the
// shore, and a beaten track across the ice from shore to shore (easy going).
SCF.frozen=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,751),put=o=>sPut(r,o);GEN.keep=GEN.keep||[];
 const cx=L.cx,cy=L.cy,hz=(RG[2]-RG[0])>=(RG[3]-RG[1]),Rx=cl(L.rc*(hz?1.7:1.15),8,22),Ry=cl(L.rc*(hz?1.15:1.7),8,22),base=cl(sE(cx,cy),0,3),
  dl=(x,y)=>Math.hypot((x+.5-cx)/Rx,(y+.5-cy)/Ry)*(1+(vn(x*.13,y*.13,sd+752)-.5)*.35),ice=new Uint8Array(W*H);
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;const d=dl(x,y);
  if(d<1){t[i]=0;e[i]=base-1;S.r[i]=6;S.b[i]=0;ice[i]=1;GEN.keep.push(i)}
  else{e[i]=Math.max(base,d<1.45?Math.round(base+(e[i]-base)*sm(1,1.45,d)):e[i]);// no ground lower than the shore, so the ice lies in a hollow
   if(d<1.45){if(t[i]>=3)t[i]=0;S.r[i]=vn(x*.25,y*.25,sd+753)>.58?9:0}}}
 // holes in the ice: open black water, a ragged ring of cracked ice round each
 // the fishing camp on the ice: a hut, tents, a fire pit, barrels and a sled-cart, round a point off the middle
 const ac=r()*6.283,mx=cx+Math.cos(ac)*Rx*.35,my=cy+Math.sin(ac)*Ry*.35;
 const nh=2+(am>3?2:1);for(let k=0,tr=0;k<nh&&tr<30;tr++){const a=r()*6.283,f=.25+.5*r(),hx=cx+Math.cos(a)*Rx*f,hy=cy+Math.sin(a)*Ry*f,R=.9+r()*.9;if(Math.hypot(hx-mx,hy-my)<8.5)continue;k++;
  sDisk(hx,hy,R+.6,(i,x,y,d)=>{if(!ice[i])return;if(d<R){t[i]=3;e[i]=-2;S.r[i]=0;S.g[i]|=32;ice[i]=0}})}
 {const x0=Math.round(mx-2.5),y0=Math.round(my-2),x1=x0+4,y1=y0+3;let ok=x0>=0&&y0>=0&&x1<W&&y1<H;for(let y=y0;ok&&y<=y1;y++)for(let x=x0;x<=x1;x++)if(!ice[y*W+x]||!inReg(x,y))ok=false;
  if(ok){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)S.r[y*W+x]=0;bAddG({k:'cottage',x0,y0,x1,y1,door:Math.abs(Math.cos(ac))>Math.abs(Math.sin(ac))?(Math.cos(ac)>0?3:1):(Math.sin(ac)>0?0:2),mat:2,fl:1,sd:sd+754})}}
 const onIce=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&ice[(y|0)*W+(x|0)]&&!BL.some(b=>x>=b.x0-.8&&x<=b.x1+1.8&&y>=b.y0-.8&&y<=b.y1+1.8);
 {const a=ac+Math.PI,fx=mx+Math.cos(a)*4.5,fy=my+Math.sin(a)*4.5;if(onIce(fx,fy))put({x:fx,y:fy,t:'F',s:.9,a:0});
  for(let k=0;k<1+(am>3?1:0)+(tierN()>=2?1:0);k++){const b=a+(k-1)*1.1,x=fx+Math.cos(b)*3,y=fy+Math.sin(b)*3,o={x,y,t:'T',s:.8,a:b+Math.PI/2};if(onIce(x,y)&&sFree(x,y,propR(o)*.8))put(o)}
  {const x=fx+Math.cos(a+1.6)*3.2,y=fy+Math.sin(a+1.6)*3.2,o={x,y,t:'C',s:.8,a:a};if(onIce(x,y)&&sFree(x,y,propR(o)*.8))put(o)}
  for(let k=0;k<3+am;k++){const x=fx+(r()-.5)*5,y=fy+(r()-.5)*5,o={x,y,t:'B',s:.75,a:r()*6.283};if(onIce(x,y)&&sFree(x,y,.5))put(o)}}
 // pines and dead trees along the shore, boulders frozen in at its edge
 for(let k=0,tr=0;k<14+am*3&&tr<400;tr++){const a=r()*6.283,f=1.06+r()*.3,x=cx+Math.cos(a)*Rx*f,y=cy+Math.sin(a)*Ry*f,i=(y|0)*W+(x|0);
  if(x<0||y<0||x>=W||y>=H||!inReg(x|0,y|0)||t[i]>=3||ice[i]||!sFree(x,y,1.2))continue;{const k2=r()<.2;PR.push({x,y,t:k2?'k':'t',s:.8+.4*r(),sd:(r()*1e6)|0,g:1,...(k2?{}:{sp:'c'})})}k++}
 for(let k=0;k<4+am;k++){const a=r()*6.283,x=cx+Math.cos(a)*Rx*.98,y=cy+Math.sin(a)*Ry*.98;if(x>=0&&y>=0&&x<W&&y<H&&sFree(x,y,.7))put({x,y,t:'r',s:.6+.6*r()})}
 // the track: shore to shore across the ice, past the camp (trails clear the ice they cross)
 const a0=ac+Math.PI/2,s0=rimCell(RG,a0),s1=rimCell(RG,a0+Math.PI),near=(i,X,Y,R)=>Math.hypot(i%W+.5-X,(i/W|0)+.5-Y)<R;
 const mid=route(s0,i=>near(i,mx,my,4.5),sd+755);if(mid){markRoute(mid,16);markRoute(route(mid[0],i=>i===s1,sd+756),16)}};

// Chasm bridge: a chasm (lava by the scene's look) splits the map along its long side. A railed timber bridge crosses
// it in the middle, held by a barricade, crates and a tent at one end; further along a stone bridge has fallen, its two
// stubs reaching out over the drop; at a narrow point a tree trunk lies across (Acrobatics). Roads lead to the bridge.
SCF.chasm=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,761),F=sFrame(RG,hash(sd,96,761)<.5?1:-1),{U0,U1,V0,V1,Vn,ix,inR,xy,wOf,vOf,P}=F;GEN.keep=GEN.keep||[];
 const put=o=>sPut(r,o),mid=u=>Vn*.5+(vn(u*.05,2,sd+762)-.5)*Vn*.22,hw=u=>1.8+1.6*vn(u*.09,3,sd+763),base=cl(sE(L.cx,L.cy),0,3),ub=Math.round((U0+U1)/2+(r()-.5)*(U1-U0)*.15);L.a0=F.ang;
 const inCh=(u,w)=>Math.abs(w+.5-mid(u+.5))<Math.max(hw(u+.5),u===ub||u===ub+1?2.4:0);
 for(let u=U0;u<=U1;u++)for(let v=V0;v<=V1;v++){const i=ix(u,v);if(S.l[i]||!inR(u,v))continue;const w=wOf(v),dd=Math.abs(w+.5-mid(u+.5))-hw(u+.5);
  if(inCh(u,w)){t[i]=5;e[i]=-6;S.r[i]=0;continue}
  e[i]=Math.round(base+(e[i]-base)*sm(1,8,dd));if(t[i]>=3)t[i]=0;if(dd<1.6){S.r[i]=hash(u,v,sd+764)<.3?8:0;t[i]=hash(u,v,sd+765)<.5?2:t[i]}}
 // a crossing straight over the drop at u (two squares wide from u), floored with fl (1 wood, 2 stone); keep(w) says
 // which squares of the span are built. Rails (wood) or low walls (stone) along both sides.
 const span=(u0,fl,keep)=>{const cells=[];for(let w=0;w<Vn;w++){let any=false;for(const u of [u0,u0+1])if(u>=U0&&u<=U1&&inCh(u,w))any=true;if(!any)continue;
   if(!keep(w))continue;for(const u of [u0,u0+1]){if(u<U0||u>U1)continue;const v=vOf(w),i=ix(u,v);if(S.l[i]||!inR(u,v))continue;e[i]=base;t[i]=fl===1?1:2;S.f[i]=fl;S.r[i]=0;GEN.keep.push(i);cells.push([u,v])}}
  // only along the sides: a span's ends stay open (the fallen bridge's broken ends face the gap)
  for(const [u,v] of cells){const [x,y]=xy(u,v);for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if((F.hz?dy:dx)||X<0||Y<0||X>=W||Y>=H||t[Y*W+X]!==5)continue;sEdge(x,y,dx,dy,(fl===1?2:3)|128)}}return cells};
 // the chasm's squares at u, nearest first from w=0
 const chW=u=>{const o=[];for(let w=0;w<Vn;w++)if(inCh(u,w))o.push(w);return o};
 const main=span(ub,1,()=>true);
 // the banks at the bridge's two ends, and roads from each out to the map edge
 const cw=chW(ub),wa=cw.length?cw[0]-1:0,wb=cw.length?cw[cw.length-1]+1:Vn-1;
 for(const [w,goal] of [[wa,i=>wOf(F.hz?i/W|0:i%W)<=0],[wb,i=>wOf(F.hz?i/W|0:i%W)>=Vn-1]]){if(w<0||w>=Vn)continue;const [x,y]=xy(ub,vOf(w));if(x>=0&&y>=0&&x<W&&y<H)markRoute(route(y*W+x,goal,sd+766+w),32)}
 // the near end is held: a barricade across the road beside the bridge, crates and barrels, a tent behind
 {const s=r()<.5?1:-1,w0=s>0?wa:wb,dw=s>0?-1:1,pB=P(ub+(r()<.5?-1.6:3.6),w0+dw*1.8+.5),pT=P(ub+1+(r()-.5)*4,w0+dw*5.5);put({...pB,t:'V',s:.9,a:F.ang+Math.PI/2});
  for(let k=0;k<3+am;k++){const p=P(ub+1+(r()-.5)*7,w0+dw*(1.5+r()*2.5)+.5);if(sFree(p.x,p.y,.5))put({...p,t:r()<.5?'X':'B',s:.8,a:r()*6.283})}
  const oT={...pT,t:'T',s:.9,a:F.ang};if(sFree(pT.x,pT.y,propR(oT)*.8))put(oT)}
 // the fallen stone bridge, a third of the way along: stubs from both sides, rubble at their ends
 const uf=Math.round(U0+(U1-U0)*(ub-U0>(U1-U0)/2?.2:.8)),fw=chW(uf);
 if(fw.length>=3){const a=fw[0],b=fw[fw.length-1],cut1=a+Math.max(1,Math.floor(fw.length*.45)),cut2=b-Math.max(0,Math.floor(fw.length*.2));span(uf,2,w=>w<cut1||w>cut2);
  for(const w of [cut1-1,cut2+1]){const p=P(uf+1,w+.5);if(sFree(p.x,p.y,.5))put({...p,t:'r',s:.55+.3*r()})}}
 // a tree trunk across the narrowest place well away from both bridges
 {let best=null;for(let u=U0+3;u<=U1-3;u++){if(Math.abs(u-ub)<8||Math.abs(u-uf)<6)continue;const n=chW(u).length;if(n&&(!best||n<best[1]))best=[u,n]}
  if(best&&best[1]<=5){const u=best[0],c=chW(u),p0=P(u+.5,c[0]-.8),p1=P(u+.5,c[c.length-1]+1.8);put({x:p0.x,y:p0.y,x1:p1.x,y1:p1.y,t:'l',s:.5})}}
 // boulders and scree along the rim
 for(let k=0;k<8+am*2;k++){const u=U0+r()*(U1-U0),side=r()<.5?-1:1,w=mid(u)+side*(hw(u)+1+r()*2),p=P(u,w);if(Math.abs(u-ub)<4||!sFree(p.x,p.y,.6))continue;const i=(p.y|0)*W+(p.x|0);if(p.x<0||p.y<0||p.x>=W||p.y>=H||t[i]>=3)continue;put({...p,t:'r',s:.5+.6*r()})}};

// Stone circle: a ring of standing stones on a low rise (some fallen, one gone), a flat altar stone on bare earth in the middle,
// barrows (burial mounds, each with a stone at its head) round about, tall
// grass, a few dead trees, and a trail in from the edge.
SCF.circle=(RG,sd,am)=>{const L=LAY,{e,t}=S;let q=0;const r=()=>hash(sd,q++,771),put=o=>sPut(r,o);GEN.keep=GEN.keep||[];
 const cx=L.cx+(r()-.5)*2,cy=L.cy+(r()-.5)*2,Rc=cl(L.rc*.55,4.5,7),rise=hgt(2),base=cl(sE(cx,cy),-1,3),Rr=Rc+4;
 sDisk(cx,cy,Rr+5,(i,x,y,d)=>{const top=base+rise;e[i]=d<Rr?top:Math.round(top+(e[i]-top)*sm(Rr,Rr+5,d));if(t[i]>=3)t[i]=0;S.r[i]=0;
  if(d<Rr)GEN.keep.push(i);t[i]=d<1.3?1:0});
 // the stones: evenly round the ring with a little jitter, turned along it; a gap where one has gone
 const n=9+Math.floor(r()*4),gap=Math.floor(r()*n),a0=r()*6.283;
 for(let k=0;k<n;k++){if(k===gap)continue;const a=a0+k*6.283/n+(r()-.5)*.12,x=cx+Math.cos(a)*Rc,y=cy+Math.sin(a)*Rc,fall=r()<(tierN()>=2?.2:.1);
  put({x:fall?x+Math.cos(a)*.9:x,y:fall?y+Math.sin(a)*.9:y,t:'Q',s:1.35+.3*r(),a:fall?a+(r()-.5)*.5:a+Math.PI/2,v:fall?1:0})}
 put({x:cx,y:cy,t:'Q',s:1.3,a:a0,v:2});
 // barrows round about: long low mounds, a stone at the head of each
 const nb=2+(am>3?1:0);for(let k=0;k<nb;k++){const a=a0+.7+k*6.283/nb+(r()-.5)*.6,d=Rr+5+r()*3,bx=cx+Math.cos(a)*d,by=cy+Math.sin(a)*d,ln=2.6+r()*1.4,ca=Math.cos(a+Math.PI/2),sa=Math.sin(a+Math.PI/2),hb=sE(bx,by)+Math.max(1,Math.round(rise/2));
  let ok=true;sDisk(bx,by,ln+1.5,(i)=>{if(t[i]>=3||S.c[i]&48)ok=false});if(!ok)continue;
  sDisk(bx,by,ln+1.5,(i,x,y)=>{const u=(x+.5-bx)*ca+(y+.5-by)*sa,v=-(x+.5-bx)*sa+(y+.5-by)*ca;if((u/ln)**2+(v/1.6)**2<1){e[i]=hb;S.r[i]=0;GEN.keep.push(i)}});
  const hx=bx+ca*(ln+.9),hy=by+sa*(ln+.9);if(sFree(hx,hy,.6))put({x:hx,y:hy,t:'Q',s:1,a:a+Math.PI/2,v:0})}
 // tall grass round the rise, dead trees and bushes beyond it
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y)||t[i]>=3)continue;const d=Math.hypot(x+.5-cx,y+.5-cy);if(d>Rr&&d<Rr+12&&!S.r[i]&&vn(x*.22,y*.22,sd+772)>.55)S.r[i]=2}
 for(let k=0,tr=0;k<3+am&&tr<100;tr++){const a=r()*6.283,d=Rr+3+r()*8,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d,i=(y|0)*W+(x|0);if(x<0||y<0||x>=W||y>=H||!inReg(x|0,y|0)||t[i]>=3||!sFree(x,y,1))continue;PR.push({x,y,t:'k',s:.8+.4*r(),sd:(r()*1e6)|0,g:1});k++}
 // the trail comes in through the gap, round the stones
 const av=new Uint8Array(W*H);for(const p of PR)if(p.t==='Q'){const R=propR(p)+.3;for(let y=Math.floor(p.y-R);y<=p.y+R;y++)for(let x=Math.floor(p.x-R);x<=p.x+R;x++)if(x>=0&&y>=0&&x<W&&y<H)av[y*W+x]=1}
 markRoute(route(rimCell(RG,a0+6.283*(gap+.5)/n),i=>!av[i]&&Math.hypot(i%W+.5-cx,(i/W|0)+.5-cy)<Rc-1,sd+773,av),16)};
