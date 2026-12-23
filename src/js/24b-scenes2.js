// ===== More scenes: cliff road (castles by the sea and on a mesa are in 24e, harbours in 24f) =====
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

// Sea fort and Plateau fortress: see 24e-forts

// Harbour: a stone quay along the sea (a retaining wall down to the water), timber piers running out with boats tied
// alongside, cargo stacked on the quay, a road behind it, a row of warehouses (with a tavern or a shop among them) facing
// the water, alleys between them, and a road inland.
