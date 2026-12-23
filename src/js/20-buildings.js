// ===== Buildings =====
// Each building is an object in BL, so it can be re-rolled, refurnished, moved, resized, roofed or removed on its own.
// b: {id, k kind, x0,y0,x1,y1 its rectangle, sd plan seed, fs furniture seed, door front-door side (-1 auto; dr is the side
// used), roof, rt roof type override, fu furnishing (0 none, 1 normal, 2 cluttered), rooms/mat/fl overrides (null: the kind's),
// ruin, g (made by a scene), u what was under it (put back when it is pulled down or moved), mk footprint as a 0/1 string,
// ch chimney point, out the square outside the front door, nr room count}
const BDX=[0,1,0,-1],BDY=[-1,0,1,0],bById=id=>BL.find(b=>b.id===id)||null;
// n name, w/h size ranges in squares, mat walls (1 plain, 2 wood, 3 stone), fl floor (0 earth, 1 wood, 2 stone, 3 flagstones),
// rooms how deep the floor plan splits, cut chance of an L or T footprint, win window chance, back back-door chance, rf roof
// (t thatch, s shingles, l slate, c clay tiles), hip hipped roof, long door on a short end, dbl double front doors,
// prog what the rooms are for; the first is the room behind the front door
const BKD={
 cottage:{n:'Cottage',w:[5,7],h:[4,6],mat:2,fl:1,rooms:1,cut:.3,win:.35,back:.2,rf:'t',prog:['hall','bed']},
 house:{n:'House',w:[6,9],h:[5,8],mat:2,fl:1,rooms:2,cut:.5,win:.4,back:.35,rf:'s',prog:['hall','kitchen','bed','bed','store']},
 town:{n:'Town house',w:[6,8],h:[7,10],mat:3,fl:1,rooms:3,cut:.25,win:.45,back:.5,rf:'l',hip:1,prog:['hall','kitchen','bed','study','bed','store']},
 farm:{n:'Farmhouse',w:[7,10],h:[5,8],mat:2,fl:1,rooms:2,cut:.5,win:.4,back:.5,rf:'t',prog:['kitchen','bed','store','bed']},
 tavern:{n:'Tavern',w:[10,14],h:[8,11],mat:2,fl:1,rooms:2,cut:.4,win:.45,back:.9,rf:'s',prog:['tap','kitchen','store','bed','bed']},
 shop:{n:'Shop',w:[6,9],h:[5,8],mat:2,fl:1,rooms:2,cut:.3,win:.5,back:.6,rf:'s',prog:['shop','store','bed']},
 smithy:{n:'Smithy',w:[6,9],h:[5,7],mat:3,fl:3,rooms:1,cut:.3,win:.2,back:.4,rf:'l',prog:['forge','store']},
 chapel:{n:'Chapel',w:[6,8],h:[9,13],mat:3,fl:2,rooms:1,cut:0,win:.6,back:0,rf:'l',long:1,prog:['nave','vestry']},
 manor:{n:'Manor',w:[12,16],h:[9,13],mat:3,fl:2,rooms:4,cut:.6,win:.45,back:.6,rf:'l',hip:1,prog:['hall','dining','kitchen','study','bed','bed','bed','store']},
 store:{n:'Warehouse',w:[8,12],h:[6,9],mat:2,fl:1,rooms:1,cut:0,win:.15,back:.5,rf:'s',dbl:1,prog:['store','store']},
 barn:{n:'Barn',w:[8,11],h:[6,8],mat:2,fl:0,rooms:0,cut:0,win:.2,back:.3,rf:'t',dbl:1,prog:['barn']},
 guard:{n:'Guardhouse',w:[7,9],h:[6,8],mat:3,fl:2,rooms:2,cut:.2,win:.3,back:.3,rf:'l',hip:1,prog:['barracks','armory','store']},
 ruin:{n:'Ruin',w:[5,10],h:[4,8],mat:3,fl:3,rooms:1,cut:.5,win:.3,back:0,rf:'l',brk:.25,prog:['ruin','ruin']}};
const BKO=Object.keys(BKD),BMIX={village:['cottage','cottage','cottage','house','house','house','farm','shop','smithy','tavern','chapel'],town:['town','town','town','town','shop','shop','house','tavern','smithy','store','guard','chapel','manor']},
 BONCE=['tavern','chapel','smithy','manor','guard'];// a settlement gets one of each of these at most
const bNew=o=>({id:'b'+(Math.random()*2e9|0).toString(36)+BL.length.toString(36),k:'house',sd:Math.random()*1e6|0,fs:Math.random()*1e6|0,door:-1,roof:0,fu:1,rooms:null,mat:null,fl:null,ruin:0,...o});
function bAutoKind(w,h,r){const a=w*h,lo=Math.min(w,h),hi=Math.max(w,h);if(a<=30)return r<.65?'cottage':'shop';if(hi>=lo*1.5&&hi>=9&&r<.3)return 'chapel';
 if(a>=120)return r<.5?'manor':'tavern';if(a>=72)return['tavern','store','farm','guard'][Math.floor(r*4)];return['house','house','shop','town','smithy','farm'][Math.floor(r*6)]}
const bEach=(b,f)=>{const w=b.x1-b.x0+1;for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++)f(x,y,y*W+x,(y-b.y0)*w+x-b.x0)},
 bldAt=q=>BL.find(b=>q.x>=b.x0&&q.x<b.x1+1&&q.y>=b.y0&&q.y<b.y1+1)||null,
 bldAtXY=(x,y,ex)=>BL.some(b=>b.id!==ex&&x>=b.x0&&x<=b.x1&&y>=b.y0&&y<=b.y1),
 bHits=(x0,y0,x1,y1,ex,gap)=>{gap=gap||0;return BL.some(b=>b.id!==ex&&x0-gap<=b.x1&&x1+gap>=b.x0&&y0-gap<=b.y1&&y1+gap>=b.y0)},
 eRef=(x,y,s)=>s===0?['h',x,y]:s===2?['h',x,y+1]:s===3?['v',x,y]:['v',x+1,y],
 eGet=([k,x,y])=>k==='h'?(y>=0&&y<=H&&x>=0&&x<W?S.hw[y*W+x]:0):(x>=0&&x<=W&&y>=0&&y<H?S.vw[y*(W+1)+x]:0),
 eSet=([k,x,y],v)=>{if(k==='h'){if(y>=0&&y<=H&&x>=0&&x<W)S.hw[y*W+x]=v}else if(x>=0&&x<=W&&y>=0&&y<H)S.vw[y*(W+1)+x]=v};
// Remember what is under the rectangle (squares, walls on its edges, props, stairs) and clear the walls, props and stairs.
function bCapture(b){const u={e:[],t:[],r:[],f:[],c:[],hw:[],vw:[]},inB=p=>p.x>=b.x0&&p.x<b.x1+1&&p.y>=b.y0&&p.y<b.y1+1,inS=s=>s.x>=b.x0&&s.x<=b.x1&&s.y>=b.y0&&s.y<=b.y1;
 bEach(b,(x,y,i)=>{u.e.push(S.e[i]);u.t.push(S.t[i]);u.r.push(S.r[i]);u.f.push(S.f[i]);u.c.push(S.c[i])});
 u.pr=PR.filter(p=>!p.bid&&inB(p)).map(p=>({...p}));PR=PR.filter(p=>p.bid||!inB(p));u.st=ST.filter(inS).map(s=>({...s}));ST=ST.filter(s=>!inS(s));
 for(let y=b.y0;y<=b.y1+1;y++)for(let x=b.x0;x<=b.x1;x++){const k=y*W+x;if(S.hw[k]){u.hw.push([x,y,S.hw[k]]);S.hw[k]=0}}
 for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1+1;x++){const k=y*(W+1)+x;if(S.vw[k]){u.vw.push([x,y,S.vw[k]]);S.vw[k]=0}}
 b.u=u}
// Pull the building down: its walls, floors and furniture go, and what was there before comes back.
function bRestore(b){const u=b.u;if(!u)return;
 for(let y=b.y0;y<=b.y1+1;y++)for(let x=b.x0;x<=b.x1;x++)if(y<=H&&x<W)S.hw[y*W+x]=0;
 for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1+1;x++)if(y<H&&x<=W)S.vw[y*(W+1)+x]=0;
 bEach(b,(x,y,i,k)=>{if(x<W&&y<H&&k<u.e.length){S.e[i]=u.e[k];S.t[i]=u.t[k];S.r[i]=u.r[k];S.f[i]=u.f[k];S.c[i]=u.c[k]}});
 u.hw.forEach(([x,y,v])=>{if(x<W&&y<=H)S.hw[y*W+x]=v});u.vw.forEach(([x,y,v])=>{if(x<=W&&y<H)S.vw[y*(W+1)+x]=v});
 PR=PR.filter(p=>p.bid!==b.id);PR.push(...u.pr.map(p=>({...p})));ST=ST.filter(s=>s.bid!==b.id);ST.push(...(u.st||[]).map(s=>({...s})));b.u=null;bParty(b)}
// The front door faces a road if one is near, otherwise the middle of the map. A long building's door is on a short end.
function bDoorSide(b,Dk){if(b.door>=0)return b.door;const w=b.x1-b.x0+1,h=b.y1-b.y0+1,cx=(b.x0+b.x1+1)/2,cy=(b.y0+b.y1+1)/2,mx=W/2-cx,my=H/2-cy,ml=Math.hypot(mx,my)||1;let best=2,bs=-1e9;
 for(let s=0;s<4;s++){if(Dk.long&&w!==h&&((s%2===0)!==(h>w)))continue;const span=s%2?h:w;let sc=(BDX[s]*mx+BDY[s]*my)/ml*.6+(s===2?.15:0)+hash(b.sd,s,4403)*.1;
  for(let d=1;d<=8;d++)for(let a=0;a<span;a++){const x=s===1?b.x1+d:s===3?b.x0-d:b.x0+a,y=s===0?b.y0-d:s===2?b.y1+d:b.y0+a;if(x<0||y<0||x>=W||y>=H){sc-=.4/d/span;continue}
   const i=y*W+x;if(S.c[i]&32)sc+=4/d/span;else if(S.c[i]&16)sc+=1.5/d/span;if(S.t[i]>=3)sc-=1.5/d/span;if(bldAtXY(x,y,b.id))sc-=1/d/span}
  if(sc>bs){bs=sc;best=s}}return best}
// (Re)build: level the rectangle, lay the floor, raise walls with the house() planner, then furnish the rooms.
function bBuild(b){const Dk=BKD[b.k]||BKD.house;bRestore(b);
 b.x0=cl(b.x0,0,W-1);b.y0=cl(b.y0,0,H-1);b.x1=cl(b.x1,b.x0,W-1);b.y1=cl(b.y1,b.y0,H-1);
 bCapture(b);const u=b.u,w=b.x1-b.x0+1,mat=+b.mat||Dk.mat,fl=b.fl!=null&&b.fl!==''?+b.fl:Dk.fl;let s0=0,n=0;
 bEach(b,(x,y,i)=>{s0+=S.e[i];n++});const e0=Math.round(s0/n);
 bEach(b,(x,y,i)=>{S.e[i]=e0;S.r[i]=0;S.c[i]&=~51;S.t[i]=1;S.f[i]=fl});// no roads, trails or litter indoors
 b.dr=bDoorSide(b,Dk);const gh=GEN.hw.length,gv=GEN.vw.length,im=mat===3&&hash(b.sd,9,4402)<.5?2:mat;
 const hs=house(b.x0,b.y0,b.x1,b.y1,{door:b.dr,sd:b.sd,mat,imat:im,rooms:b.rooms!=null&&b.rooms!==''?+b.rooms:Dk.rooms,cut:Dk.cut,cs:b.cs,win:Dk.win,back:Dk.back,brk:b.ruin?.28:(Dk.brk||0),
  out:i=>{const x=i%W,y=i/W|0,k=(y-b.y0)*w+x-b.x0;S.t[i]=u.t[k]<3?u.t[k]:1;S.r[i]=0;S.f[i]=0;S.c[i]=u.c[k]&~48}});
 if(!b.g){GEN.hw.length=gh;GEN.vw.length=gv}
 let mk='';bEach(b,(x,y)=>mk+=hs.M(x,y)?'1':'0');b.mk=mk;b.out=hs.out;b.nr=hs.rooms.length;b.ch=null;
 bParty(b);if(Dk.dbl&&hs.out)bDouble(hs);
 bDoorDrops(b,hs,e0);
 if(+b.fu>0)bFurnish(b,Dk,hs);else if(b.ruin)bFurnish(b,Dk,hs,true);
 // a scene keeps its buildings (and a square round them) clear of the trees and features it adds afterwards
 if(b.g&&LAY){GEN.keep=GEN.keep||[];for(let y=b.y0-1;y<=b.y1+1;y++)for(let x=b.x0-1;x<=b.x1+1;x++)if(x>=0&&y>=0&&x<W&&y<H)GEN.keep.push(y*W+x)}
 return hs}
// A door that opens onto a terrace edge gets steps outside; if there is no room for them, it is walled up.
function bDoorDrops(b,hs,e0){const M=hs.M,inR=(X,Y)=>X>=b.x0&&X<=b.x1&&Y>=b.y0&&Y<=b.y1;
 for(let y=b.y0;y<=b.y1;y++)for(let x=b.x0;x<=b.x1;x++){if(!M(x,y))continue;
  for(let s=0;s<4;s++){const X=x+BDX[s],Y=y+BDY[s];if(inR(X,Y)&&M(X,Y))continue;const E=eRef(x,y,s),v=eGet(E);if(!(v&4))continue;
   const io=X>=0&&Y>=0&&X<W&&Y<H,j=io?Y*W+X:-1,dh=io?S.e[j]-e0:99;if(io&&Math.abs(dh)<CLF)continue;
   // the square beyond the steps must carry on from them: about level with them when they lead down to it, and no more
   // than 22.5 ft up when they climb onto it (steps climbing out of a door are cut into the higher ground at door level)
   const X2=X+BDX[s],Y2=Y+BDY[s],k2=X2>=0&&Y2>=0&&X2<W&&Y2<H?Y2*W+X2:-1,d2=k2<0||!io?0:S.e[k2]-(dh<0?S.e[j]:e0),
    ok=k2<0||(!bldAtXY(X2,Y2)&&(dh<0?d2>=-2&&d2<=1:d2>=-1&&d2<=9));
   if(io&&ok&&Math.abs(dh)<=9&&S.t[j]<3&&!S.f[j]&&!bldAtXY(X,Y,b.id)&&!ST.some(q=>q.x===X&&q.y===Y)){const st={x:X,y:Y,d:dh<0?(s+2)%4:s,bid:b.id};
    if(dh>0){S.e[j]=e0;for(let k=0;k<4;k++){const X3=X+BDX[k],Y3=Y+BDY[k];if(X3<0||Y3<0||X3>=W||Y3>=H)continue;const n=Y3*W+X3;if(S.e[n]-e0>=CLF&&S.t[n]<3&&!ST.some(q=>q.x===X3&&q.y===Y3))S.c[n]|=64}}
    ST.push(st);if(b.g&&LAY&&GEN.st)GEN.st.push(st)}
   else eSet(E,v&~(4|8|16))}}
 if(hs.out){const [ox,oy,os]=hs.out;if(!(eGet(eRef(ox-BDX[os],oy-BDY[os],os))&4))b.out=null}}
// Stairs wherever a road climbs a terrace edge, one flight per square of road width. A big drop gets a longer flight (at most
// 10 ft of climb per square) with a landing halfway once it needs three or more squares; where a lone flight has no room
// to run straight back from the lip, it runs along the foot of the terrace and turns up onto it (landing, winders or a curve).
function bStairs(cells,gen){const R=new Set(cells),e=S.e,has=new Set(ST.map(q=>q.y*W+q.x)),X0=[];let n=0;
 for(const a of cells){const x=a%W,y=a/W|0;for(let s=0;s<4;s++){const X=x+BDX[s],Y=y+BDY[s],bx=x-BDX[s],by=y-BDY[s];if(X<0||Y<0||X>=W||Y>=H||bx<0||by<0||bx>=W||by>=H)continue;
  const b2=Y*W+X;if(R.has(b2)&&R.has(by*W+bx)&&e[b2]-e[a]>=CLF)X0.push([a,s,b2,e[b2]-e[a],X0.length+1])}}// found on the heights as they were
 // a stairway is at least three squares wide: widen it sideways where the ground on both levels allows
 const fit=i=>S.t[i]<3&&!S.f[i]&&(!S.l[i]||(S.c[i]&32))&&!bldAtXY(i%W,i/W|0);
 // (a column beside it that is road on both levels is not yet a stair when its foot is not road, so it is widened onto too;
 // a column added may widen again, until its stairway is three wide)
 // (the width counts only columns beside it that climb onto the same level, not a neighbouring stairway to another terrace)
 const SC=new Map(X0.map(q=>[q[0]*4+q[1],q[2]])),run=(a,s,b2)=>{let n=1;for(const sg of [1,-1]){let x=a%W,y=a/W|0;for(;;){x-=BDY[s]*sg;y+=BDX[s]*sg;if(x<0||y<0||x>=W||y>=H)break;const t2=SC.get((y*W+x)*4+s);if(t2===undefined||Math.abs(e[t2]-e[b2])>=CLF)break;n++}}return n};
 for(let pass=0;pass<2;pass++)for(const [a,s,b2,D,id] of X0.slice()){const px=-BDY[s],py=BDX[s];for(const sg of [1,-1]){if(run(a,s,b2)>=3)break;const x=a%W+px*sg,y=(a/W|0)+py*sg;if(x<1||y<1||x>=W-1||y>=H-1)continue;
  const a2=y*W+x,b3=(y+BDY[s])*W+x+BDX[s],c3=(y-BDY[s])*W+x-BDX[s];if(SC.has(a2*4+s)||has.has(a2))continue;
  if(![a2,b3,c3].every(fit)||Math.abs(e[a2]-e[a])>=CLF||Math.abs(e[c3]-e[a])>=CLF||Math.abs(e[b3]-e[b2])>=CLF)continue;
  for(const j of [a2,b3,c3]){if(!(S.c[j]&32)){S.c[j]=(S.c[j]|32)&~16;S.t[j]=S.t[a];S.r[j]=0}R.add(j)}X0.push([a2,s,b3,e[b3]-e[a2],id]);SC.set(a2*4+s,b3)}}
 // columns side by side that climb the same way onto the same terrace are one stairway (one flight id)
 const U=new Map(),fd=k=>{while(U.has(k)&&U.get(k)!==k)k=U.get(k);return k},XA=new Map(X0.map(q=>[q[0]*4+q[1],q]));
 for(const q of X0){const px=-BDY[q[1]],py=BDX[q[1]],x=q[0]%W+px,y=(q[0]/W|0)+py;if(x<0||y<0||x>=W||y>=H)continue;const o=XA.get((y*W+x)*4+q[1]);if(o&&Math.abs(e[o[2]]-e[q[2]])<CLF){const r1=fd(q[4]),r2=fd(o[4]);if(r1!==r2)U.set(r1,r2)}}
 for(const q of X0)q[4]=fd(q[4]);
 const base=1+(hash(cells.length,cells[0]|0,4918)*5e8|0),grp=new Map(),lev=(c,h)=>R.has(c)&&!has.has(c)&&Math.abs(e[c]-h)<CLF;
 for(const q of X0){if(!grp.has(q[4]))grp.set(q[4],[]);grp.get(q[4]).push(q)}
 // per stairway, the gentlest flight every column has room for: 7.5 ft a square with a landing halfway, then 11 ft a
 // square, then one steep square; a lone flight that cannot run straight back may run along the foot and turn up instead
 for(const [id,G] of grp){const Q=G.filter(q=>!has.has(q[0])&&q[3]>=2);if(!Q.length)continue;const D=Math.max(...Q.map(q=>q[3])),tr=hash(Q[0][0],Q[0][1],4919),turn=tr<.4?'l':tr<.75?'w':'c',
   m1=D>4?Math.ceil(D/3):1,m2=D>4.5?Math.ceil(D/4.5):1,cands=[[m1,m1>=3]];if(m2!==m1)cands.push([m2,false]);if(m2>1)cands.push([1,false]);
  let paths=null,mm=1,lnd=false;
  for(const [m,L] of cands){const tot=L?m+1:m,ps=Q.map(([a,s])=>{const x=a%W,y=a/W|0,col=[];for(let k=0;k<tot;k++){const cx=x-BDX[s]*k,cy=y-BDY[s]*k;if(cx<0||cy<0||cx>=W||cy>=H||!lev(cy*W+cx,e[a]))return null;col.push([cx,cy])}return col.reverse()});
   if(ps.every(Boolean)){paths=ps;mm=m;lnd=L;break}
   if(Q.length===1&&tot>1){const [a,s]=Q[0],x=a%W,y=a/W|0;for(const sg of [1,-1]){const px=-BDY[s]*sg,py=BDX[s]*sg,L2=[[x,y]];
     for(let k=1;k<tot;k++){const cx=x+px*k,cy=y+py*k;if(cx<1||cy<1||cx>=W-1||cy>=H-1||!lev(cy*W+cx,e[a]))break;L2.push([cx,cy])}
     if(L2.length===tot){paths=[L2.reverse()];break}}if(paths){mm=m;lnd=L;break}}}
  if(!paths)paths=Q.map(([a])=>[[a%W,a/W|0]]);
  Q.forEach(([a,s,b2],k)=>{const plan=stPlan(paths[k],{n:1,turn,every:lnd?Math.ceil(mm/2):0,e0:e[a],e1:e[b2],dir:s,end:s,f:base+id});stApply(plan,gen,1);for(const q of plan)has.add(q.y*W+q.x);n++;
  // stone cheeks: the lip either side of a stairway is faced with masonry
  const px=-BDY[s],py=BDX[s],ux=b2%W,uy=b2/W|0;for(let o=-2;o<=2;o++){const X=ux+px*o,Y=uy+py*o,L2=X-BDX[s],M2=Y-BDY[s];if(X<0||Y<0||X>=W||Y>=H||L2<0||M2<0||L2>=W||M2>=H)continue;const u=Y*W+X;if(e[u]-e[M2*W+L2]>=CLF)S.c[u]|=64}})}
 return n}
// Retaining walls: every terrace lip in the settlement is faced with masonry (drawn by drawBuilt instead of as rock).
function bMasonry(RG,lim){const {e}=S;for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(!inReg(x,y)||S.t[i]>=3||zd(x+.5,y+.5)>lim)continue;
 for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;if(e[i]-e[Y*W+X]>=CLF){S.c[i]|=64;break}}}}
// barns and warehouses: the front door becomes a pair
function bDouble(hs){const [ox,oy,s]=hs.out,ix=ox-BDX[s],iy=oy-BDY[s],E=eRef(ix,iy,s),v=eGet(E),px=-BDY[s],py=BDX[s];if(!(v&4))return;
 for(const sg of [1,-1]){const nx=ix+px*sg,ny=iy+py*sg,E2=eRef(nx,ny,s),v2=eGet(E2);if(!hs.M(nx,ny)||hs.M(nx+BDX[s],ny+BDY[s])||!v2||(v2&4))continue;
  eSet(E,(v&~8)|(sg>0?0:8));eSet(E2,(v&~8)|(sg>0?8:0));return}}
// Furniture to suit each room, against walls where it would stand, with doorways and a way through left clear.
function bFurnish(b,Dk,hs,ruinOnly){let q=0;const r=()=>hash(b.fs,q++,4501),M=hs.M,dens=Math.max(1,+b.fu),id=b.id,
  ev=(x,y,s)=>eGet(eRef(x,y,s)),
  full=(x,y,s)=>{const v=ev(x,y,s);return !!v&&!(v&228)},// a solid wall: not a door (4), window (32), broken (64) or fence (128)
  low=(x,y,s)=>{const v=ev(x,y,s);return !!v&&!(v&196)},// a wall or a window: fine for a bed or a chest, not a shelf
  ext=(x,y,s)=>!M(x+BDX[s],y+BDY[s]),occ=new Set(),KK=(x,y)=>x+','+y,
  put=o=>{o.sd=(r()*1e6)|0;o.bid=id;o.o=1;if(b.g)o.g=1;if(!o.s)o.s=1;PR.push(o);return o},
  sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 bEach(b,(x,y)=>{if(!M(x,y))return;for(let s=0;s<4;s++)if(ev(x,y,s)&4)occ.add(KK(x,y))});// doorways stay clear
 const rooms=hs.rooms.map(c=>{const set=new Set(c.map(([x,y])=>KK(x,y)));let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of c){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}return{c,set,bb:[x0,y0,x1,y1],w:x1-x0+1,h:y1-y0+1}});
 const fi=hs.out?KK(hs.out[0]-BDX[hs.out[2]],hs.out[1]-BDY[hs.out[2]]):'';let mi=rooms.findIndex(R=>R.set.has(fi));if(mi<0)mi=0;
 const order=[rooms[mi],...rooms.filter((_,i)=>i!==mi).sort((a,c)=>c.c.length-a.c.length)];
 order.forEach((R,i)=>R.p=i<Dk.prog.length?Dk.prog[i]:(r()<.6?'bed':'store'));if(order.length===1&&Dk.prog.length>1)order[0].x2=Dk.prog[1];if(b.ruin)order.forEach(R=>R.p='ruin');
 const inR=(R,x,y)=>R.set.has(KK(x,y)),fr=(R,x,y)=>inR(R,x,y)&&!occ.has(KK(x,y)),mark=cs=>cs.forEach(([x,y])=>occ.add(KK(x,y))),
  ctr=cs=>[cs.reduce((a,c)=>a+c[0],0)/cs.length+.5,cs.reduce((a,c)=>a+c[1],0)/cs.length+.5],
  wallSq=(R,ok)=>sh(R.c.flatMap(([x,y])=>fr(R,x,y)?[0,1,2,3].filter(s=>ok(x,y,s)).map(s=>[x,y,s]):[])),// free squares against a wall on side s
  run=(R,x,y,s,L,ok)=>{const px=-BDY[s],py=BDX[s],o=[];for(let k=0;k<L;k++){const X=x+px*k,Y=y+py*k;if(!fr(R,X,Y)||!ok(X,Y,s))return null;o.push([X,Y])}return o},
  // an item L squares long against a wall, pushed toward it by off; its back (local -y) faces the wall
  wallItem=(R,t,L,ok,off,extra)=>{for(const [x,y,s] of wallSq(R,ok)){const cs=run(R,x,y,s,L,ok);if(!cs)continue;mark(cs);const [cx,cy]=ctr(cs);return{p:put({t,x:cx+BDX[s]*off,y:cy+BDY[s]*off,a:s*Math.PI/2,L,...(extra||{})}),cs,s}}return null},
  hearth=(R,L)=>{const ok=(x,y,s)=>full(x,y,s)&&ext(x,y,s);let o=wallItem(R,'Fh',L,ok,.24);if(!o&&L>1)o=wallItem(R,'Fh',1,ok,.24);if(o&&!b.ch)b.ch=[o.p.x+BDX[o.s]*.26,o.p.y+BDY[o.s]*.26,o.s];return o},
  shelf=(R,L,v)=>{for(let l=L||1;l>=1;l--){const o=wallItem(R,'Fs',l,full,.3,{v:v!=null?v:Math.floor(r()*3)});if(o)return o}return null},
  chest=R=>wallItem(R,'Fx',1,low,.26),wardrobe=R=>wallItem(R,'Fw',1,full,.25),rack=R=>wallItem(R,'Fm',1,full,.32),
  chair=(x,y,s)=>{occ.add(KK(x,y));put({t:'Fc',x:x+.5-BDX[s]*.14,y:y+.5-BDY[s]*.14,a:s*Math.PI/2})},// at side s of a table, facing it
  desk=R=>{const o=wallItem(R,'Fd',1,low,.2);if(o){const [x,y]=o.cs[0],X=x-BDX[o.s],Y=y-BDY[o.s];if(fr(R,X,Y))chair(X,Y,(o.s+2)%4)}return o},
  bed=(R,v)=>{for(const [x,y,s] of wallSq(R,low)){const X=x-BDX[s],Y=y-BDY[s];if(!fr(R,X,Y)||!inR(R,X-BDX[s],Y-BDY[s]))continue;
    mark([[x,y],[X,Y]]);return put({t:'Fb',x:(x+X)/2+.5+BDX[s]*.04,y:(y+Y)/2+.5+BDY[s]*.04,a:s*Math.PI/2,v:v||0})}return null},
  // a table of L squares in the open, its neighbours free, with chairs (or benches) round it
  table=(R,L,ch,t)=>{for(const hz of r()<.5?[1,0]:[0,1])for(const [x,y] of sh(R.c.slice())){const cs=[];for(let k=0;k<L;k++)cs.push(hz?[x+k,y]:[x,y+k]);const ks=new Set(cs.map(([X,Y])=>KK(X,Y)));
    if(!cs.every(([X,Y])=>fr(R,X,Y)&&[0,1,2,3].every(s=>ks.has(KK(X+BDX[s],Y+BDY[s]))||fr(R,X+BDX[s],Y+BDY[s]))))continue;
    mark(cs);const [cx,cy]=ctr(cs);put({t:t||'Ft',x:cx,y:cy,a:hz?0:Math.PI/2,L,v:L===1&&r()<.4?1:0});
    for(const [X,Y] of cs)for(let s=0;s<4;s++){const nx=X+BDX[s],ny=Y+BDY[s];if(!ks.has(KK(nx,ny))&&fr(R,nx,ny)&&r()<ch)chair(nx,ny,s)}return true}return false},
  rug=R=>{const [x0,y0,x1,y1]=R.bb,cx=(x0+x1+1)/2,cy=(y0+y1+1)/2;if(!inR(R,Math.floor(cx),Math.floor(cy))||R.w<4||R.h<4)return;const hz=R.w>=R.h,L=Math.min((hz?R.w:R.h)-2,3+Math.floor(r()*2)),D2=Math.min((hz?R.h:R.w)-2,2);put({t:'Fr',x:cx,y:cy,a:hz?0:Math.PI/2,L,D:D2})},
  // barrels, crates and sacks, into corners first
  stuff=(R,n,types,sc)=>{types=types||['X','B'];let k=0;const cs=wallSq(R,low),cn=([x,y,s])=>low(x,y,(s+1)%4)?1:0;cs.sort((A,B)=>cn(B)-cn(A));
   for(const [x,y,s] of cs){if(k>=n)break;if(occ.has(KK(x,y)))continue;const t=types[Math.floor(r()*types.length)],s2=(s+1)%4,c2=low(x,y,s2),big=t==='Y';occ.add(KK(x,y));k++;
    put({t,x:x+.5+BDX[s]*(big?.05:.2)+(c2?BDX[s2]*(big?.05:.2):(r()-.5)*.3),y:y+.5+BDY[s]*(big?.05:.2)+(c2?BDY[s2]*(big?.05:.2):(r()-.5)*.3),a:r()*6.283,s:(sc||.72)*(.9+.2*r())})}},
  counter=(R,L)=>{const fw=(b.dr+2)%4,cs=wallSq(R,full).sort((A,B)=>(B[2]===fw)-(A[2]===fw));for(const [x,y,s] of cs){const bk=run(R,x,y,s,L,full);if(!bk)continue;const fr2=bk.map(([X,Y])=>[X-BDX[s],Y-BDY[s]]);
    if(!fr2.every(([X,Y])=>fr(R,X,Y)&&fr(R,X-BDX[s],Y-BDY[s])))continue;mark(bk);mark(fr2);const [bx,by]=ctr(bk),[fx,fy]=ctr(fr2);
    put({t:'Fs',x:bx+BDX[s]*.3,y:by+BDY[s]*.3,a:s*Math.PI/2,L,v:2});put({t:'Fk',x:fx+BDX[s]*.08,y:fy+BDY[s]*.08,a:s*Math.PI/2,L});return true}return false},
  forge=R=>{const ok=(x,y,s)=>full(x,y,s)&&ext(x,y,s);const o=wallItem(R,'Fg',2,ok,.14)||wallItem(R,'Fg',1,ok,.14);if(o){if(!b.ch)b.ch=[o.p.x+BDX[o.s]*.36,o.p.y+BDY[o.s]*.36,o.s];
    const [x,y]=o.cs[0],X=x-BDX[o.s]*2,Y=y-BDY[o.s]*2;if(fr(R,X,Y)){occ.add(KK(X,Y));put({t:'Fo',x:X+.5,y:Y+.5,a:(o.s%2?0:Math.PI/2)+(r()-.5)*.4})}}},
  rubble=R=>{for(const [x,y] of R.c){const i=y*W+x;if(r()<.28)S.r[i]=8;else if(r()<.25)S.f[i]=3}},
  // the nave: an altar against the far wall, pews in rows facing it either side of an aisle from the door
  nave=R=>{const f=(b.dr+2)%4,ax=f%2===0,U=(x,y)=>ax?x:y,V=(x,y)=>f===0?y:f===2?-y:f===3?x:-x,XY=(u,v)=>ax?[u,f===0?v:-v]:[f===3?v:-v,u];
   let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const [x,y] of R.c){const uu=U(x,y),vv=V(x,y);u0=Math.min(u0,uu);u1=Math.max(u1,uu);v0=Math.min(v0,vv);v1=Math.max(v1,vv)}
   const mid=(u0+u1)/2,au=(u1-u0+1)%2?[Math.round(mid)]:[Math.floor(mid),Math.ceil(mid)],ac=au.map(uu=>XY(uu,v0)).filter(([x,y])=>fr(R,x,y));
   if(ac.length){mark(ac);const [cx,cy]=ctr(ac);put({t:'Fa',x:cx+BDX[f]*.12,y:cy+BDY[f]*.12,a:f*Math.PI/2,L:ac.length,v:r()<.4?1:0})}
   for(const sg of [-1,1]){const us=[];for(let uu=u0;uu<=u1;uu++)if(sg<0?uu<au[0]:uu>au[au.length-1])us.push(uu);if(!us.length)continue;
    for(let vv=v0+2;vv<=v1-2;vv+=2){const cs=us.map(uu=>XY(uu,vv));if(!cs.every(([x,y])=>fr(R,x,y)))continue;mark(cs);const [cx,cy]=ctr(cs);put({t:'Fn',x:cx,y:cy,a:b.dr*Math.PI/2,L:cs.length,v:1})}}
   shelf(R,1,1)};
 const FU={
  hall:R=>{hearth(R,R.c.length>20?2:1);if(R.c.length>=20&&r()<.7)rug(R);table(R,R.c.length>24?2:1,.75);shelf(R,2);if(dens>1){chest(R);stuff(R,1)}if(R.x2==='bed')bed(R)},
  kitchen:R=>{hearth(R,R.c.length>16?2:1);table(R,R.c.length>16?2:1,.4);shelf(R,2);stuff(R,1+dens,['B','B','Fq','X'])},
  bed:R=>{bed(R,R.c.length>=16&&r()<.5?1:0);if(R.c.length>=20&&r()<.6)bed(R,0);chest(R);if(r()<.6)wardrobe(R);if(dens>1&&r()<.6)desk(R)},
  store:R=>{stuff(R,Math.max(2,Math.round(R.c.length/4*dens)),['X','X','B','B','Fq']);if(r()<.6)shelf(R,1)},
  study:R=>{desk(R);shelf(R,2,1);shelf(R,1,1);if(r()<.6)rug(R);if(dens>1)chest(R)},
  dining:R=>{if(!table(R,3,.9))table(R,2,.9);shelf(R,2);hearth(R,1)},
  tap:R=>{hearth(R,2);if(!counter(R,Math.min(4,Math.max(2,Math.floor(Math.max(R.w,R.h)/3)))))counter(R,2);const n=Math.max(2,Math.round(R.c.length/14));for(let k=0;k<n;k++)table(R,r()<.4?2:1,.8);stuff(R,dens,['B','B'])},
  shop:R=>{if(!counter(R,3))counter(R,2);shelf(R,2,0);shelf(R,1,0);stuff(R,dens,['X','B','Fq'])},
  forge:R=>{forge(R);stuff(R,1,['B']);wallItem(R,'Ft',2,low,.2);rack(R);if(dens>1)stuff(R,1,['X'])},
  nave,vestry:R=>{shelf(R,1,1);chest(R);desk(R)},
  barracks:R=>{const n=Math.max(2,Math.floor(R.c.length/7));for(let k=0;k<n;k++)if(!bed(R,2))break;table(R,2,.7);chest(R)},
  armory:R=>{rack(R);rack(R);chest(R);stuff(R,1+dens,['X','B'])},
  barn:R=>{stuff(R,2+dens*2,['Y','Y','X','B','Fq'],.9)},
  ruin:R=>{rubble(R);if(!ruinOnly){stuff(R,dens,['X','B']);if(r()<.4)table(R,1,0)}}};
 for(const R of order)(FU[R.p]||FU.store)(R)}
// Lots along a road: squares beside it are tried (in order of o.cw, then at random) as the middle of a building's front,
// standing back up to o.setback squares, o.gap squares from other buildings. Returns the buildings made.
function bFree(x0,y0,x1,y1,gap,RG){RG=RG||[0,0,W-1,H-1];if(x0<Math.max(0,RG[0])||y0<Math.max(0,RG[1])||x1>Math.min(W-1,RG[2])||y1>Math.min(H-1,RG[3]))return false;
 if(bHits(x0,y0,x1,y1,null,gap))return false;let lo=99,hi=-99;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;if((S.c[i]&32)||S.t[i]>=3||S.f[i]||!inReg(x,y))return false;lo=Math.min(lo,S.e[i]);hi=Math.max(hi,S.e[i])}
 return hi-lo<=2}
function bLots(road,o){let q=0;const r=()=>hash(o.sd,q++,4601),RG=o.RG||[0,0,W-1,H-1],isR=i=>S.c[i]&32,made=[],kinds=o.kinds.slice(),once=new Set(o.once||[]),cand=[];
 for(const i of road){const x=i%W,y=i/W|0;for(let s=0;s<4;s++){const X=x+BDX[s],Y=y+BDY[s];if(X<RG[0]||Y<RG[1]||X>RG[2]||Y>RG[3])continue;if(!isR(Y*W+X))cand.push([X,Y,s,(o.cw?o.cw(X,Y):0)+r()])}}
 cand.sort((a,c)=>a[3]-c[3]);
 for(const [X,Y,s] of cand){if(made.length>=o.n||!kinds.length)break;
  for(let tr=0;tr<3;tr++){const k=kinds[Math.floor(r()*kinds.length)],Dk=BKD[k];let fw=Dk.w[0]+Math.floor(r()*(Dk.w[1]-Dk.w[0]+1)),dp=Dk.h[0]+Math.floor(r()*(Dk.h[1]-Dk.h[0]+1));
   if(Dk.long){const a_=Math.min(fw,dp),b_=Math.max(fw,dp);fw=a_;dp=b_}
   const off=Math.floor(r()*fw);let sb=o.setback?Math.floor(r()*(o.setback+1)):0,x0,y0,x1,y1,ok=0;
   // a bend in the road can clip the front corners, so the lot may step back a square or two
   for(let nd=0;nd<3&&!ok;nd++,sb++){
    if(s===0){y1=Y-sb;y0=y1-dp+1;x0=X-off;x1=x0+fw-1}else if(s===2){y0=Y+sb;y1=y0+dp-1;x0=X-off;x1=x0+fw-1}else if(s===1){x0=X+sb;x1=x0+dp-1;y0=Y-off;y1=y0+fw-1}else{x1=X-sb;x0=x1-dp+1;y0=Y-off;y1=y0+fw-1}
    ok=bFree(x0,y0,x1,y1,o.gap,RG)}
   if(!ok)continue;sb--;
   // most of its front must look onto the road
   let hit=0;for(let a=0;a<fw;a++){const fx=s%2?(s===1?x0:x1):x0+a,fy=s%2?y0+a:(s===2?y0:y1);for(let d=1;d<=sb+1;d++){const X2=fx-BDX[s]*d,Y2=fy-BDY[s]*d;if(X2>=0&&Y2>=0&&X2<W&&Y2<H&&isR(Y2*W+X2)){if(Math.abs(S.e[Y2*W+X2]-S.e[fy*W+fx])<CLF)hit++;break}}}// not across a terrace edge
   if(hit<Math.ceil(fw*.5))continue;
   const b=bNew({k,x0,y0,x1,y1,sd:(r()*1e6)|0,fs:(r()*1e6)|0,fu:o.fu==null?1:o.fu,g:o.g?1:0});BL.push(b);bBuild(b);made.push(b);
   if(once.has(k))for(let i=kinds.length-1;i>=0;i--)if(kinds[i]===k)kinds.splice(i,1);
   // a worn path from a door that stands back from the road
   if(b.out){let [px,py,ps]=b.out;for(let d=0;d<4;d++){if(px<0||py<0||px>=W||py>=H)break;const j=py*W+px;if(isR(j))break;S.c[j]|=16;px+=BDX[ps];py+=BDY[ps]}}
   if(o.garden&&(k==='cottage'||k==='house'||k==='farm')&&r()<.55)bGarden(b,r);
   break}}
 return made}
// A fenced plot behind a house: crops, or a dug bed with bushes, with a gap in the fence.
function bGarden(b,r){const s=(b.dr+2)%4,gd=3+Math.floor(r()*2);let x0=b.x0,x1=b.x1,y0=b.y0,y1=b.y1;
 if(s===0){y1=b.y0-1;y0=y1-gd+1}else if(s===2){y0=b.y1+1;y1=y0+gd-1}else if(s===3){x1=b.x0-1;x0=x1-gd+1}else{x0=b.x1+1;x1=x0+gd-1}
 if(x0<1||y0<1||x1>W-2||y1>H-2||bHits(x0,y0,x1,y1,b.id,1))return;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;if((S.c[i]&48)||S.f[i]||S.t[i]>=3||!inReg(x,y))return}
 const crop=r()<.55,fv=r()<.6?129:130,gen=!!b.g,keep=gen&&LAY?(GEN.keep=GEN.keep||[]):null,
  sH=(x,y)=>{if(gen)genHW(x,y,fv);else S.hw[y*W+x]=fv},sV=(x,y)=>{if(gen)genVW(x,y,fv);else S.vw[y*(W+1)+x]=fv};
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;S.r[i]=0;if(crop)S.r[i]=11;else{S.t[i]=1;if(hash(x,y,b.sd+12)<.35)PR.push({x:x+.3+.4*hash(x,y,b.sd+13),y:y+.3+.4*hash(x,y,b.sd+14),t:'b',s:.45+.2*hash(x,y,b.sd+15),sd:(hash(x,y,b.sd+16)*1e6)|0,g:gen?1:0,o:1})}if(keep)keep.push(i)}
 const sides=[0,1,2,3].filter(q=>q!==(s+2)%4),gs=sides[Math.floor(r()*3)],gk=Math.floor(r()*1e3);
 for(const q of sides){const n=q%2?y1-y0+1:x1-x0+1,g=q===gs?gk%n:-1;for(let k=0;k<n;k++){if(k===g)continue;if(q===0)sH(x0+k,y0);else if(q===2)sH(x0+k,y1+1);else if(q===3)sV(x0,y0+k);else sV(x1+1,y0+k)}}}
// The Street tool: a road along the drag, gently bowed, lined with buildings facing it.
function bStreet(A,B){const wd=+$('#swd').value,stone=$('#srd').value==='s',sd=Math.random()*1e6|0,L=Math.hypot(B.x-A.x,B.y-A.y),n=Math.max(2,Math.ceil(L*3)),nx=-(B.y-A.y)/L,ny=(B.x-A.x)/L,bow=(hash(sd,1,4901)-.5)*Math.min(4,L*.08),cells=new Set(),pp=[];
 for(let k=0;k<=n;k++){const t=k/n,ss=Math.sin(t*Math.PI),off=ss*bow+(vn(t*L*.18,3.7,sd)-.5)*.9*ss,px=A.x+(B.x-A.x)*t+nx*off,py=A.y+(B.y-A.y)*t+ny*off,R=wd/2;pp.push([px,py]);
  for(let y=Math.floor(py-R-1);y<=py+R+1;y++)for(let x=Math.floor(px-R-1);x<=px+R+1;x++){if(x<0||y<0||x>=W||y>=H)continue;if(Math.hypot(x+.5-px,y+.5-py)<=R+.08)cells.add(y*W+x)}}
 // the street (with its stairs) is kept as a road the Shapes tool can edit
 const road=[],so=obTrack({k:'road',pts:obSimplify(pp,.35),w:wd,m:stone?'s':'d'},()=>{for(const i of cells){const x=i%W,y=i/W|0;if(S.t[i]>=3||bldAtXY(x,y))continue;S.c[i]=(S.c[i]|32)&~16;S.t[i]=stone?2:1;S.f[i]=0;S.r[i]=0;S.l[i]=1;road.push(i)}
 const ne=S.e.slice();for(const i of road){const x=i%W,y=i/W|0,v=S.e[i];let s=0,c2=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const u=S.e[Y*W+X];if(Math.abs(u-v)<=3){const w=dx||dy?1:2;s+=u*w;c2+=w}}ne[i]=Math.round(s/c2)}
 for(const i of road)S.e[i]=ne[i];const rs=new Set(road);PR=PR.filter(p=>p.bid||!rs.has((p.y|0)*W+(p.x|0)));bStairs(road,0)});if(so)obFreeze(so);
 if(!$('#slot').checked||!road.length)return 0;const k=$('#bkind').value;
 return bLots(road,{n:999,kinds:k==='auto'?(stone?BMIX.town:BMIX.village):[k],once:k==='auto'?BONCE:[],gap:stone?1:2,setback:stone?0:1,sd,fu:+$('#bfur').value,garden:!stone}).length}
const bAddG=o=>{const b=bNew({g:1,fs:(hash(o.sd,77,4602)*1e6)|0,...o});BL.push(b);return bBuild(b)};
// Village and town scenes: roads out from a green (or a cobbled market square), lots along them, gardens behind cottages.
function bSettle(RG,sd,am,town,hill){const L=LAY,r=rngOf(sd,'roads'),rp=rngOf(sd,'square props'),{e,t}=S;GEN.keep=GEN.keep||[];
 hill=hill&&hK()>=.13;if(hill)bTerrace(RG,seedOf(sd,'terraces'),town);
 const cx=Math.round(L.cx),cy=Math.round(L.cy),base=e[cl(cy,0,H-1)*W+cl(cx,0,W-1)];
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;const z=zd(x+.5,y+.5);if(z>1.05)continue;if(!hill)e[i]=Math.round(base+(e[i]-base)*(.2+.8*sm(town?.7:.55,1.05,z)));if(t[i]===3&&z<(town?.95:.75))t[i]=0}
 // roads: dirt in a village, cobbles in a town, never spilling sideways over a terrace edge
 // (each road is recorded as one the Shapes tool can edit)
 const paint=path=>{if(!path)return;if(!OBTR&&path.length>1){obTrack({k:'road',pts:obPathPts(path,town?.5:1),w:town?3:2,m:town?'s':'d',g:1},()=>paint(path));return}const offs=town?[[0,0],[1,0],[0,1],[1,1],[-1,0],[0,-1]]:[[0,0],[1,0],[0,1]];
  for(const i of path){const x=i%W,y=i/W|0;for(const [dx,dy] of offs){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H||!inReg(X,Y))continue;const j=Y*W+X;
   if(S.f[j]||t[j]>=3||(S.l[j]&&!(S.c[j]&32))||((dx||dy)&&Math.abs(e[j]-e[i])>=CLF))continue;S.c[j]=(S.c[j]|32)&~16;t[j]=town?2:1;S.r[j]=0}}
  PR=PR.filter(p=>p.o||!(S.c[(p.y|0)*W+(p.x|0)]&32))};
 const gr=town?Math.round(cl(L.rc*.45,4,6)):Math.round(cl(L.rc*.35,3,5));
 for(let y=cy-gr-1;y<=cy+gr+1;y++)for(let x=cx-gr-1;x<=cx+gr+1;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x,d=town?Math.max(Math.abs(x+.5-cx),Math.abs(y+.5-cy)):Math.hypot(x+.5-cx,y+.5-cy);if(d>gr+.3)continue;e[i]=base;S.r[i]=0;if(town){t[i]=2;S.c[i]|=32}else t[i]=0;GEN.keep.push(i)}
 const nR=town?4:2+(r()<.55?1:0)+(am>3?1:0),a0=L.a0;
 for(let k=0;k<nR;k++){const ang=a0+k*6.283/nR+(r()-.5)*(town?.25:.7),tg=rimCell(RG,ang),tx=tg%W,ty=tg/W|0,sx=Math.round(cx+Math.cos(ang)*(gr-1)),sy=Math.round(cy+Math.sin(ang)*(gr-1));
  const path=route(cl(sy,0,H-1)*W+cl(sx,0,W-1),i=>Math.abs(i%W-tx)+Math.abs((i/W|0)-ty)<=2,seedOf(sd,'road '+k),null,hill?(town?14:7):0);paint(path);
  // side lanes off the main road, so the blocks behind the frontage fill in too
  if(town&&path&&path.length>12)for(let p=6+Math.floor(r()*4);p<path.length-4;p+=8+Math.floor(r()*5)){const i=path[p],x=i%W,y=i/W|0;if(zd(x+.5,y+.5)>.8||Math.max(Math.abs(x-cx),Math.abs(y-cy))<=gr+2)continue;
   const a=path[p-3],c2=path[Math.min(path.length-1,p+3)],dx=c2%W-a%W,dy=(c2/W|0)-(a/W|0),hz=Math.abs(dx)>=Math.abs(dy);
   for(const sg of r()<.5?[1,-1]:[r()<.5?1:-1]){const len=6+Math.floor(r()*7);let dl=1;
    const at=d=>[hz?x+1:x+sg*d+.5,hz?y+sg*d+.5:y+1];obTrack({k:'road',w:2,m:'s',g:1,pts:()=>dl<3?null:[at(2),at(dl)]},()=>{for(let d=2;d<=len;d++){const X=hz?x:x+sg*d,Y=hz?y+sg*d:y;if(X<1||Y<1||X>=W-1||Y>=H-1||!inReg(X,Y))break;const j=Y*W+X;if(S.l[j]&&!(S.c[j]&32)||t[j]>=3||S.f[j]||zd(X+.5,Y+.5)>.95)break;
     if(Math.abs(e[j]-e[(hz?Y-sg:Y)*W+(hz?X:X-sg)])>12)break;dl=d;
     for(const w of [0,1]){const X2=hz?X+w:X,Y2=hz?Y:Y+w,j2=Y2*W+X2;if(t[j2]>=3||S.f[j2]||(w&&Math.abs(e[j2]-e[j])>=CLF))continue;S.c[j2]=(S.c[j2]|32)&~16;t[j2]=2;S.r[j2]=0}}})}}}
 // the town's built-up core: trodden earth between the houses, kept clear of trees and brush
 if(town)for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y)||t[i]>=3)continue;const z=zd(x+.5,y+.5);if(z>.85)continue;S.r[i]=0;if(!(S.c[i]&32)&&vn(x*.35,y*.35,seedOf(sd,'core earth'))<.35+.5*(1-z))t[i]=1;GEN.keep.push(i)}
 const allR=[];for(let i=0;i<W*H;i++)if(S.c[i]&32&&inReg(i%W,i/W|0))allR.push(i);obAttr(()=>bStairs(allR,1));if(hill&&town)bMasonry(RG,1);
 const road=allR.filter(i=>zd(i%W+.5,(i/W|0)+.5)<(town?.95:.82));
 const area=(RG[2]-RG[0]+1)*(RG[3]-RG[1]+1),n=Math.round((town?30:10)*cl(Math.sqrt(area/4800),.6,2.2)*[0,.7,1,1.3][tierN()]);
 bLots(road,{n,kinds:town?BMIX.town:BMIX.village,once:BONCE,gap:town?1:2,setback:town?0:1,sd:seedOf(sd,'lots'),g:1,fu:1,garden:!town,RG:[RG[0]+1,RG[1]+1,RG[2]-1,RG[3]-1],cw:(x,y)=>zd(x+.5,y+.5)*(town?2.5:3.5)});
 const put=o=>{o.sd=(rp()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o};put({x:cx+.5,y:cy+.5,t:'E',s:1,a:0});
 // market stalls round the square (each from its own stream, so one skipped for a stair doesn't move the rest)
 if(town){const ns=3+Math.floor(rp()*3);for(let k=0;k<ns;k++){const rs=rngOf(sd,'stall '+k),ang=k/ns*6.283+rs()*.4,R_=gr-1.4,x=cx+.5+Math.cos(ang)*R_,y=cy+.5+Math.sin(ang)*R_;if(ST.some(s=>Math.abs(s.x+.5-x)<1.6&&Math.abs(s.y+.5-y)<1.6))continue;put({x,y,t:'T',s:.55,a:Math.round((ang+Math.PI/2)/(Math.PI/2))*Math.PI/2});put({x:x+(rs()-.5)*1.4,y:y+(rs()-.5)*1.4,t:rs()<.5?'X':'B',s:.7,a:rs()*6.283})}}
 else if(rp()<.7){const a0=rp()*6.283;for(let k=0;k<8;k++){const ang=a0+k*.785,x=cx+.5+Math.cos(ang)*(gr+1.5),y=cy+.5+Math.sin(ang)*(gr+1.5);// a cart parked by the green, clear of the houses
   if(x<2||y<2||x>W-2||y>H-2||bHits(Math.floor(x-1.5),Math.floor(y-1.5),Math.floor(x+1.5),Math.floor(y+1.5),null))continue;put({x,y,t:'C',s:.9,a:ang});break}}
 bTrees(RG,seedOf(sd,'trees'),town,hill,{cx,cy,gr},road)}
// Hillside ground for a settlement: the land climbs across the map, or up to a crown, in terraces. A town's are 10 ft
// (20 ft for a higher-level party) behind sheer edges; a village's are 5 ft banks with one taller scarp somewhere.
function bTerrace(RG,sd,town){let q=0;const r=()=>hash(sd,q++,4851),{e,t}=S,L=LAY,crown=town&&r()<.45,an=r()*6.283,dx=Math.cos(an),dy=Math.sin(an),
  span=Math.max(RG[2]-RG[0],RG[3]-RG[1])*.5+1,K=town?3+(r()<.4?1:0):4+(r()<.4?1:0),T=town?cl(hgt(4),3,8):2,st=[];
 for(let k=0;k<K-1;k++)st.push(T);if(!town)st[Math.floor(r()*(K-1))]=cl(hgt(4),3,8);
 const lv=[0];for(const s of st)lv.push(lv[lv.length-1]+s);const s1=Math.max(6,span*.45);
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;
  const wx=x+(vn(x/s1,y/s1,sd+11)-.5)*s1*.7,wy=y+(vn(x/s1+9,y/s1,sd+12)-.5)*s1*.7;
  let u=crown?1-Math.hypot(wx-L.cx,wy-L.cy)/(span*1.05):((wx-L.cx)*dx+(wy-L.cy)*dy)/span*.5+.5;u+=(vn(x/5,y/5,sd+13)-.5)*.08;
  e[i]=lv[Math.floor(cl(u,0,.999)*K)];if(t[i]===3)t[i]=0}
 despeckle(2)}
// Trees that belong to the place: a great tree on the green, fruit trees and the odd oak in back yards, a small orchard
// by a farm, trees along village lanes and a few in a town, and trees and bushes along terrace edges.
function bTrees(RG,sd,town,hill,sq,road,av){let q=0;const r=()=>hash(sd,q++,4901),{e,t}=S,inZ=(x,y)=>zd(x,y)<(town?1:1.1),SS=new Set(ST.map(s=>s.y*W+s.x)),
  fr=(x,y,R,onRoad)=>{const X=Math.floor(x),Y=Math.floor(y);if(X<1||Y<1||X>=W-1||Y>=H-1||!inReg(X,Y))return false;const i=Y*W+X;
   if(t[i]>=3||S.f[i]||(onRoad!==1&&(S.c[i]&48))||(av&&!onRoad&&av[i]===1))return false;
   for(const [a,b] of D)if(Math.abs(e[i+a+b*W]-e[i])>=CLF)return false;
   for(let yy=Y-1;yy<=Y+1;yy++)for(let xx=X-1;xx<=X+1;xx++){const j=yy*W+xx;if(SS.has(j))return false;if(!onRoad&&(S.c[j]&32)&&Math.hypot(Math.max(xx-x,0,x-xx-1),Math.max(yy-y,0,y-yy-1))<.45)return false}
   for(const b of BL){const ddx=Math.max(b.x0-x,0,x-b.x1-1),ddy=Math.max(b.y0-y,0,y-b.y1-1);if(Math.hypot(ddx,ddy)<R*.6+.35)return false}
   for(const p of PR){if(p.bid)continue;if(Math.abs(p.x-x)>6||Math.abs(p.y-y)>6)continue;if(Math.hypot(p.x-x,p.y-y)<(R+propR(p))*(p.t==='t'?.8:.9)+.1)return false}
   return true},
  put=(x,y,s,ty,onRoad)=>{ty=ty||'t';if(!fr(x,y,propR({t:ty,s}),onRoad))return false;PR.push({x,y,t:ty,s,sd:(r()*1e6)|0,g:1,o:1});if(onRoad===1)S.c[(y|0)*W+(x|0)]&=~32;return true};
 // the green's great tree, or plane trees at the corners of the market square
 if(sq&&!town&&r()<.8)for(let k=0;k<14;k++){const a=r()*6.283,d=sq.gr*(.45+.3*r());if(put(sq.cx+.5+Math.cos(a)*d,sq.cy+.5+Math.sin(a)*d,1.7+.5*r(),'t',2))break}
 if(sq&&town)for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]])if(r()<.4)put(sq.cx+.5+sx*(sq.gr-.6),sq.cy+.5+sy*(sq.gr-.6),1.05+.3*r(),'t',1);
 // yards: behind and beside the houses
 for(const b of BL){if(!b.g||!inReg(b.x0,b.y0))continue;const w=b.x1-b.x0+1,h=b.y1-b.y0+1;let n=town?(r()<.45?1:0):(r()<.8?1+(r()<.4?1:0):0);
  if(b.k==='farm'&&r()<.6){const s=(b.dr+2)%4,px=-BDY[s],py=BDX[s],ox=(b.x0+b.x1+1)/2+BDX[s]*(s%2?w:h)/2,oy=(b.y0+b.y1+1)/2+BDY[s]*(s%2?w:h)/2;
   for(let a=0;a<3;a++)for(let c=-1;c<=1;c+=2){const d=2.2+a*2.1,x=ox+BDX[s]*d+px*c*1.1,y=oy+BDY[s]*d+py*c*1.1;put(x,y,.62+.13*r())}}
  for(let tr=0;n>0&&tr<14;tr++){const s=r()<.7?(b.dr+2)%4:[0,1,2,3].filter(v=>v!==b.dr)[Math.floor(r()*3)],sz=town?.85+.3*r():.9+.6*r(),R=propR({t:'t',s:sz}),d=1+R*.6+r()*2;let x,y;
   if(s===0){y=b.y0-d;x=b.x0-1+r()*(w+2)}else if(s===2){y=b.y1+1+d;x=b.x0-1+r()*(w+2)}else if(s===1){x=b.x1+1+d;y=b.y0-1+r()*(h+2)}else{x=b.x0-d;y=b.y0-1+r()*(h+2)}
   if(inZ(x,y)&&put(x,y,sz))n--}}
 // along the roads: often in a village, an occasional one in a town (not in the square)
 const nS=Math.round(road.length/(town?30:13));for(let k=0,tr=0;k<nS&&tr<nS*10;tr++){const i=road[Math.floor(r()*road.length)],x=i%W,y=i/W|0,s=Math.floor(r()*4),X=x+BDX[s],Y=y+BDY[s];
  if(X<0||Y<0||X>=W||Y>=H||(S.c[Y*W+X]&32)||(town&&Math.max(Math.abs(x-sq.cx),Math.abs(y-sq.cy))<=sq.gr+1))continue;
  if(put(X+.5+BDX[s]*(.2+.4*r())+(r()-.5)*.4,Y+.5+BDY[s]*(.2+.4*r())+(r()-.5)*.4,town?.75+.25*r():.9+.45*r()))k++}
 // terrace edges: trees and bushes hold the banks
 if(hill){const ed=[];for(let y=RG[1]+1;y<RG[3];y++)for(let x=RG[0]+1;x<RG[2];x++){const i=y*W+x;if(!inZ(x+.5,y+.5)||(S.c[i]&48)||S.f[i]||t[i]>=3)continue;for(const [dx,dy] of D)if(Math.abs(e[(y+dy)*W+x+dx]-e[i])>=2){ed.push(i);break}}
  const nE=Math.round(ed.length/(town?16:24));for(let k=0,tr=0;k<nE&&tr<nE*6;tr++){const i=ed[Math.floor(r()*ed.length)],x=i%W+.3+.4*r(),y=(i/W|0)+.3+.4*r(),bu=r()<.4;if(put(x,y,bu?.8+.4*r():.8+.45*r(),bu?'b':'t'))k++}}}

// ----- Furniture props: inked and lit like the camp props; a two-letter type starting with F -----
const isFurn=p=>p.t.length===2&&p.t[0]==='F',
 furnR=p=>{const L=p.L||1;return p.s*({Fb:.9,Fr:Math.max(L,p.D||1.6)*.5,Fc:.25,Fx:.33,Fo:.3,Fq:.35,Fw:.45,Fd:.4,Fm:.42,Fl:.3,Fj:.75,Fi:.9}[p.t]||Math.max(.35,L*.5))},
 furnE=p=>{const L=p.L||1;return p.t==='Fj'?L+.9:Math.hypot(L/2+.4,p.t==='Fb'?1:p.t==='Fr'?(p.D||1.6)/2+.1:.65)+.1};