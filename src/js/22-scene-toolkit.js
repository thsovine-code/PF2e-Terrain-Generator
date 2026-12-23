// ===== Scene toolkit =====
// Centre focus (Layout): the scene's main feature sits in a core about 10-13 squares across its radius. Beyond it the map
// opens up for ranged play, kiting and retreats: cover thins into separate islands, a few long open lanes run out to the
// edges, fallback positions (knolls, mesas, outcrops, broken walls) are spread round the outer band, and some features
// reward climbing, swimming or jumping. Every scene also makes sure raised ground can be walked onto.
let LAY=null;
// Layouts: a scene listed in LAYOUTS (name -> layout names) has several, picked by the map's seed. They are dealt like cards,
// so seeds in a row give each of them once before any comes up again; the dice (25-scene-runner) skips the ones it dealt
// last. LAYF, used by the tests, forces one. A scene writes the layout it used to LAY.lay, for its notes.
const LAYOUTS={};let LAYF=null;
function layDeal(k,s){const A=LAYOUTS[k],n=A.length,b=Math.floor(s/n);return A.map((v,i)=>[hash(b,i,9101),v]).sort((p,q)=>p[0]-q[0])[((s%n)+n)%n][1]}
// what scene k made: its layout and which of the things its note may mention are there (see 24n)
function layNote(k,lay,o){const L=LAY;L.lay=lay;(L.got=L.got||{})[k]=[lay,...Object.keys(o||{}).filter(f=>o[f])].join('.')}
// On another scene's land (a blend) a layout that brings its own river is passed over for the next one dealt.
const LAYRIV={fort:'bend',camp:'stream',circle:'stream',oasis:'wash',bones:'wash'};
const layOf=k=>{if(LAYF&&LAYOUTS[k].includes(LAYF))return LAYF;const l=layDeal(k,LAY.sd);return LAY.wet&&l===LAYRIV[k]?layDeal(k,LAY.sd+(LAY.sd%LAYOUTS[k].length?-1:1)):l};
const layOn=()=>$('#glay').value!=='e';
function layInit(RG,sd){const rx=(RG[2]-RG[0]+1)/2,ry=(RG[3]-RG[1]+1)/2;LAY={sd,cx:RG[0]+rx,cy:RG[1]+ry,rx,ry,rc:Math.max(5,Math.min(13,Math.min(rx,ry)*.42)),a0:hash(sd,1,404)*6.283,ev:!layOn()}}
const zd=(x,y)=>LAY?Math.hypot((x-LAY.cx)/LAY.rx,(y-LAY.cy)/LAY.ry):.5,cdist=(x,y)=>LAY?Math.hypot(x-LAY.cx,y-LAY.cy)/LAY.rc:1,
 coreBox=(RG,f)=>LAY&&!LAY.ev?[Math.max(RG[0],Math.floor(LAY.cx-LAY.rc*f)),Math.max(RG[1],Math.floor(LAY.cy-LAY.rc*f)),Math.min(RG[2],Math.ceil(LAY.cx+LAY.rc*f)),Math.min(RG[3],Math.ceil(LAY.cy+LAY.rc*f))]:RG;
// A ramp down from square (x,y) in direction (dx,dy), w squares wide, never steeper than 5 ft per square, so no cliff is left.
function rampAt(x,y,dx,dy,w){const {e}=S,nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)return false;const top=e[y*W+x],drop=top-e[ny*W+nx];if(drop<CLF)return false;const L=Math.max(2,Math.ceil(drop/2));let ok=false;
 for(let k=1;k<=L;k++)for(let o=0;o<w;o++){const px=x+dx*k+(dy?o:0),py=y+dy*k+(dx?o:0);if(px<0||py<0||px>=W||py>=H||!inReg(px,py))continue;const p=py*W+px;if(S.l[p]||S.t[p]>=4||S.f[p]||((LAY?LAY.steep:GEN.sw)&&S.t[p]===3))continue;
  const v=Math.round(top-drop*k/L);if(e[p]<v){e[p]=v;ok=true;if(S.t[p]===3&&v>wmax())S.t[p]=0}}
 return ok}
// Reachability: every patch of ground bigger than two squares can be walked onto. An isolated plateau or pit gets a ramp at
// its gentlest edge toward a bigger patch; one- and two-square pillars and pits are levelled. Water is left to swimmers.
// Castle walls (GEN.wo) are left out of it: they are climbed by their own stairs.
function connect(RG,sd){const {e,t}=S,N=W*H,sw=LAY?LAY.steep:GEN.sw,wl=new Uint8Array(N);for(const p of GEN.wo||[])for(const i of p.c)wl[i]=1;const pass=i=>(t[i]<3||S.f[i])&&!wl[i],stm=new Uint8Array(N);for(const s of ST)if(s.x>=0&&s.y>=0&&s.x<W&&s.y<H)stm[s.y*W+s.x]=1;
 for(let it=0;it<8;it++){const comp=new Int32Array(N).fill(-1),cells=[];let nc=0;
  for(let i=0;i<N;i++){if(comp[i]>=0||!pass(i)||!inReg(i%W,i/W|0))continue;const q=[i];comp[i]=nc;
   for(let k=0;k<q.length;k++){const j=q[k],x=j%W,y=j/W|0;for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const m=Y*W+X;if(comp[m]>=0||!pass(m)||!inReg(X,Y)||(Math.abs(e[m]-e[j])>=CLF&&!stm[m]&&!stm[j]))continue;comp[m]=nc;q.push(m)}}
   cells.push(q);nc++}
  if(nc<2)return;let big=0;for(let k=1;k<nc;k++)if(cells[k].length>cells[big].length)big=k;let changed=false;
  for(let c2=0;c2<nc;c2++){if(c2===big)continue;const q=cells[c2];if(q.some(i=>S.l[i]))continue;
   // (a strip of shore or a rock with water beside it is reached by swimming or wading: no ramp down the cliff to it)
   if(sw&&q.length<80&&q.some(i=>D.some(([dx,dy])=>{const x=i%W+dx,y=(i/W|0)+dy;return x>=0&&y>=0&&x<W&&y<H&&t[y*W+x]===3})))continue;
   if(q.length<=2){for(const i of q){const x=i%W,y=i/W|0,nb=[];for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<W&&Y<H&&comp[Y*W+X]!==c2&&pass(Y*W+X))nb.push(e[Y*W+X])}if(nb.length){nb.sort((a,b)=>a-b);e[i]=nb[nb.length>>1];changed=true}}continue}
   let best=null,bd=99;for(const i of q){const x=i%W,y=i/W|0;for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X<1||Y<1||X>=W-1||Y>=H-1)continue;const m=Y*W+X,cm=comp[m];if(cm<0||cm===c2||cells[cm].length<q.length)continue;let d=Math.abs(e[m]-e[i])+hash(i,m,sd+611)*.9;if(sw){const s=e[i]>e[m]?1:-1,h=s>0?i:m,n=d/2+1;for(let k=1;k<=n;k++){const x1=h%W+dx*s*k,y1=(h/W|0)+dy*s*k;if(x1<0||y1<0||x1>=W||y1>=H||t[y1*W+x1]>=3)d+=4}}if(d<bd){bd=d;best=[i,m,dx,dy]}}}
   if(!best)continue;const [i,m,dx,dy]=best;if(e[i]>e[m]){if(rampAt(i%W,i/W|0,dx,dy,2))changed=true}else if(rampAt(m%W,m/W|0,-dx,-dy,2))changed=true}
  if(!changed)return}}
// Cheapest walkable route (8 directions, no cliffs, water or rock) from square s0 to the first square isGoal accepts.
// cc: when set, a road may climb straight up a terrace edge (it gets stairs later) at that extra cost
function route(s0,isGoal,sd,avoid,cc){const N=W*H,Dd=new Float64Array(N).fill(1e9),from=new Int32Array(N).fill(-1),hp=[],
  hpush=(i,d)=>{hp.push([d,i]);let k=hp.length-1;while(k>0){const p=(k-1)>>1;if(hp[p][0]<=hp[k][0])break;[hp[p],hp[k]]=[hp[k],hp[p]];k=p}},
  hpop=()=>{const top=hp[0],last=hp.pop();if(hp.length){hp[0]=last;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<hp.length&&hp[l][0]<hp[m][0])m=l;if(r<hp.length&&hp[r][0]<hp[m][0])m=r;if(m===k)break;[hp[m],hp[k]]=[hp[k],hp[m]];k=m}}return top},
  ok=j=>(S.t[j]<3||S.f[j])&&!(avoid&&avoid[j]);
 if(s0<0||s0>=N)return null;Dd[s0]=0;hpush(s0,0);let goal=-1;
 while(hp.length){const [d,i]=hpop();if(d>Dd[i])continue;if(isGoal(i)){goal=i;break}const x=i%W,y=i/W|0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H||!inReg(X,Y))continue;const j=Y*W+X;if(!ok(j))continue;const dh=Math.abs(S.e[j]-S.e[i]),up=dh>=CLF;if(up&&(!cc||(dx&&dy)||dh>12))continue;
   if(dx&&dy&&(!ok(y*W+X)||!ok(Y*W+x)||Math.abs(S.e[y*W+X]-S.e[i])>=CLF||Math.abs(S.e[Y*W+x]-S.e[i])>=CLF))continue;
   const nd=d+(dx&&dy?1.41:1)*(1+.9*vn(X*.45,Y*.45,sd)+.5*(up?0:dh))+(up?cc:0);if(nd<Dd[j]){Dd[j]=nd;from[j]=i;hpush(j,nd)}}}
 if(goal<0)return null;const out=[];for(let i=goal;i>=0;i=from[i])out.push(i);return out}
// Mark a route as trail (16) or 2-square dirt road (32).
// In a scene the route is recorded as a road or trail the Shapes tool can edit.
function markRoute(path,bit){if(!path)return;if(SCN&&!OBTR&&path.length>1){obTrack({k:'road',pts:obPathPts(path,bit===32?1:.5),w:bit===32?2:1,m:bit===32?'d':'t',g:1},()=>markRoute(path,bit));return}
 for(const i of path){const x=i%W,y=i/W|0,cells=bit===32?[[0,0],[1,0],[0,1]]:[[0,0]];for(const [dx,dy] of cells){const X=x+dx,Y=y+dy;if(X>=W||Y>=H||!inReg(X,Y))continue;const j=Y*W+X;if(S.l[j]||S.f[j]||S.t[j]>=3)continue;S.c[j]|=bit;setRough(j,0);if(bit===32)S.t[j]=1}}
 PR=PR.filter(p=>p.o||!(S.c[(p.y|0)*W+(p.x|0)]&bit))}
// Square on the region's edge in direction ang from the centre.
function rimCell(RG,ang){let x=LAY.cx,y=LAY.cy,bx=x|0,by=y|0;for(let k=0;k<800;k++){x+=Math.cos(ang)*.5;y+=Math.sin(ang)*.5;if(x<RG[0]||y<RG[1]||x>=RG[2]+1||y>=RG[3]+1)break;bx=x|0;by=y|0}return by*W+bx}
// Squares covered by props of the given types (so routes go round tents and carts).
function propMask(types){const m=new Uint8Array(W*H);for(const p of PR){if(types.indexOf(p.t)<0)continue;const R=propR(p);for(let y=Math.floor(p.y-R);y<=p.y+R;y++)for(let x=Math.floor(p.x-R);x<=p.x+R;x++)if(x>=0&&y>=0&&x<W&&y<H&&Math.hypot(x+.5-p.x,y+.5-p.y)<R+.3)m[y*W+x]=1}return m}
// Long open lanes from the core to the edges: generated cover is cleared along them, giving ranged characters sightlines
// and the party clear lines to kite or fall back along.
function lanes(RG,sd,n,set){if(!LAY)return;n=n||3;const L=[],far=2*Math.max(LAY.rx,LAY.ry);
 for(let k=0;k<n;k++){const an=LAY.a0+k*6.283/n+(hash(sd,k,421)-.5)*.6,pts=[];for(let d=LAY.rc*1.2;d<far;d+=.6){const o=(vn(d*.07,k*3.7,sd+422)-.5)*7,x=LAY.cx+Math.cos(an)*d-Math.sin(an)*o,y=LAY.cy+Math.sin(an)*d+Math.cos(an)*o;if(x<RG[0]||y<RG[1]||x>RG[2]+1||y>RG[3]+1)break;pts.push([x,y])}L.push(pts)}
 const wd=1.3+.5*hash(sd,9,423);
 PR=PR.filter(p=>{if(!p.g||p.o||isCamp(p))return true;const R=propR(p)*.8;for(const pts of L)for(const [x,y] of pts)if(Math.abs(x-p.x)<wd+R&&Math.abs(y-p.y)<wd+R&&Math.hypot(x-p.x,y-p.y)<wd+R)return false;return true});
 for(const pts of L)for(const [x,y] of pts)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const X=(x|0)+dx,Y=(y|0)+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const i=Y*W+X;if(!S.l[i]&&S.r[i]===4&&Math.hypot(X+.5-x,Y+.5-y)<wd)setRough(i,0)}
 // remember the lanes so later features keep out of them
 const lm=LAY.lm||(LAY.lm=new Uint8Array(W*H));for(const pts of L)for(const [x,y] of pts)for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const X=(x|0)+dx,Y=(y|0)+dy;if(X>=0&&Y>=0&&X<W&&Y<H&&Math.hypot(X+.5-x,Y+.5-y)<wd+1.2)lm[Y*W+X]=1}
 // Standard and up: each lane is fast but not free. Halfway out it crosses a patch of bad ground, with cover a few
 // squares to one side, so a retreat down it costs something and a shooter can still find somewhere to stand.
 if(tierN()<2||!set)return;const F=FSET[set]||FSET.open,ob=F.ob.filter(k=>GROUND.indexOf(k)>=0),cv=F.op.filter(k=>k!=='grass'),km=keepMask();
 L.forEach((pts,k)=>{if(pts.length<20||!ob.length)return;const h=hash(sd,k,424),[x,y]=pts[Math.floor(pts.length*(.45+.25*h))],[x2,y2]=pts[Math.min(pts.length-1,Math.floor(pts.length*(.45+.25*h))+4)],dir=Math.atan2(y2-y,x2-x);
  stamp(ob[Math.floor(hash(sd,k,425)*ob.length)],x,y,sd+k*17+3,{km,r:1.4+.5*hash(sd,k,426)});
  const sdn=hash(sd,k,427)<.5?-1:1,off=4+2*hash(sd,k,428);stamp(cv[Math.floor(hash(sd,k,429)*cv.length)],x+Math.cos(dir+sdn*1.571)*off,y+Math.sin(dir+sdn*1.571)*off,sd+k*17+5,{km,r:1.3})})}
// Cover thins with distance from the core into separate islands, leaving open ground between them for movement and range.
function thin(RG,sd){if(!LAY)return;PR=PR.filter(p=>{if(!p.g||p.o||p.wd||p.bid||isCamp(p))return true;const f=sm(1.4,2.6,cdist(p.x,p.y));if(f<=0)return true;
 const n=vn(p.x/7,p.y/7,sd+431)*.75+vn(p.x/2.5,p.y/2.5,sd+432)*.25;return n>.25+.42*f})}
// Fallback positions spread round the outer band: somewhere to retreat to, hold, or shoot from.
// kind: knoll (10 ft rise, one ramp), mesa (15 ft, one narrow ramp), isle (dry 5 ft hummock), rocks (boulder outcrop), wall (broken stone wall on a low rise)
function outposts(RG,sd,n,kind){if(!LAY)return;kind=kind||'knoll';n=Math.round((n||3)*cl(Math.sqrt(LAY.rx*LAY.ry/1200),1,2.4)*[0,.7,1,1.35][tierN()]);/* more on bigger maps: 3 on 80x60, 6 on 160x120; fewer at Low, more on a Set piece */const {e,t}=S,done=[],put=(x,y,ty,s)=>PR.push({x,y,t:ty,s,sd:(hash(sd,PR.length,447)*1e6)|0,g:1,o:1});
 for(let k=0,tr=0;k<n&&tr<n*10;tr++){const an=LAY.a0+Math.PI/n+k*6.283/n+(hash(sd,tr,441)-.5)*1.1,d=.6+.25*hash(sd,tr,442),x=LAY.cx+Math.cos(an)*LAY.rx*d,y=LAY.cy+Math.sin(an)*LAY.ry*d,R=kind==='mesa'?2.6+1.6*hash(sd,tr,443):1.8+1.3*hash(sd,tr,443);
  if(x-R<RG[0]+2||y-R<RG[1]+2||x+R>RG[2]-2||y+R>RG[3]-2||cdist(x,y)<1.6||done.some(q=>Math.hypot(q[0]-x,q[1]-y)<R+q[2]+6))continue;
  const cells=[];let bad=0,sum=0;for(let Y=Math.floor(y-R-1);Y<=y+R+1;Y++)for(let X=Math.floor(x-R-1);X<=x+R+1;X++){if(X<0||Y<0||X>=W||Y>=H)continue;const i=Y*W+X;if(Math.hypot(X+.5-x,Y+.5-y)>=R*(.8+.4*vn(X*.5,Y*.5,sd+444+tr)))continue;if(!inReg(X,Y)||S.l[i]||S.f[i]||t[i]>=4){bad=99;break}cells.push(i);sum+=e[i];if(t[i]===3)bad++}
  if(bad>cells.length*.15||cells.length<4)continue;k++;done.push([x,y,R]);const base=Math.round(sum/cells.length),ux=LAY.cx-x,uy=LAY.cy-y,ul=Math.hypot(ux,uy)||1,cset=new Set(cells),
   rise={mesa:Math.min(hgt(6),18),knoll:hgt(4),isle:2,wall:2}[kind]||0;
  if(rise){for(const i of cells){e[i]=cl(base+rise,-8,24);if(t[i]===3)t[i]=kind==='isle'?0:1;S.r[i]=0}PR=PR.filter(p=>!(p.g&&!p.o&&cset.has((p.y|0)*W+(p.x|0))));
   if(rise>=CLF){const ra=Math.atan2(uy,ux)+(hash(sd,tr,445)<.5?0:Math.PI)+(hash(sd,tr,446)-.5)*1.2,rdx=Math.abs(Math.cos(ra))>Math.abs(Math.sin(ra))?Math.sign(Math.cos(ra)):0,rdy=rdx?0:Math.sign(Math.sin(ra));
    let cx2=x|0,cy2=y|0;while(cset.has((cy2+rdy)*W+cx2+rdx)){cx2+=rdx;cy2+=rdy}rampAt(cx2,cy2,rdx,rdy,kind==='mesa'?1:2)}}
  if(kind==='wall'){const hz=Math.abs(uy)>Math.abs(ux),len=4+Math.floor(hash(sd,tr,455)*3),wx=Math.round(x+ux/ul*R*.35),wy=Math.round(y+uy/ul*R*.35);
   const ed=[];for(let j=0;j<len;j++){const hv=hash(sd,tr*13+j,456);if(hv<.1)continue;const wv_=hv<.28?67:3;if(hz){const X=wx-(len>>1)+j;if(X>=0&&X<W&&wy>=0&&wy<=H){S.hw[wy*W+X]=wv_;GEN.hw.push(wy*W+X);ed.push(['h',X,wy])}}else{const Y=wy-(len>>1)+j;if(Y>=0&&Y<H&&wx>=0&&wx<=W){S.vw[Y*(W+1)+wx]=wv_;GEN.vw.push(Y*(W+1)+wx);ed.push(['v',wx,Y])}}}
   wallFloor(ed,sd+tr*17+457);
   put(x-ux/ul*R*.3+.3,y-uy/ul*R*.3,'r',.6);continue}
  const nb=kind==='rocks'?4+Math.floor(hash(sd,tr,448)*3):1+Math.floor(hash(sd,tr,448)*2);
  for(let j=0;j<nb;j++){const aa=Math.atan2(uy,ux)+(hash(sd,tr*9+j,449)-.5)*(kind==='rocks'?5:1.6),rr=R*(kind==='rocks'?.2+.6*hash(sd,tr*9+j,450):.55);put(x+Math.cos(aa)*rr,y+Math.sin(aa)*rr,'r',kind==='rocks'?.7+.8*hash(sd,j+tr,451):.9+.5*hash(sd,j+tr,451))}
  if(kind==='knoll'||kind==='isle'){const aa=Math.atan2(uy,ux)+Math.PI+(hash(sd,tr,452)-.5);put(x+Math.cos(aa)*R*.4,y+Math.sin(aa)*R*.4,kind==='isle'||hash(sd,tr,453)<.5?'t':'b',.9+.4*hash(sd,tr,454))}
  if(kind==='rocks')for(const i of cells)if(t[i]<3&&hash(i,3,sd)<.35)S.r[i]=1}}
// An escarpment arc in the outer band: the rim beyond it stands 10 ft higher. Climbers and jumpers take it head on;
// everyone else walks round its tapered ends.
function ridge(RG,sd){if(!LAY)return;const {e,t}=S,ac=LAY.a0+Math.PI*(.7+.6*hash(sd,1,461)),span=.8+.5*hash(sd,2,461),r0=.62+.1*hash(sd,3,461);
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y)||S.f[i])continue;const an=Math.atan2((y+.5-LAY.cy)/LAY.ry,(x+.5-LAY.cx)/LAY.rx),da=Math.abs(Math.atan2(Math.sin(an-ac),Math.cos(an-ac)));if(da>span)continue;
  if(zd(x+.5,y+.5)<r0+(vn(Math.cos(an)*3,Math.sin(an)*3,sd+462)-.5)*.14)continue;const rh=Math.round(hgt(4)*sm(span,span-.3,da));if(rh<1)continue;e[i]=cl(e[i]+rh,-8,24);if(t[i]===3&&e[i]>wmax())t[i]=0}}
// Hedgerows: lines of bushes with the odd tree across open country, linear cover to move along or duck behind.
function hedges(RG,sd,am){let q=0;const r=()=>hash(sd,q++,471),n=2+Math.round((am||3)*.8);
 for(let k=0,tr=0;k<n&&tr<n*20;tr++){let x=RG[0]+r()*(RG[2]-RG[0]),y=RG[1]+r()*(RG[3]-RG[1]),an=r()*6.283;if(cdist(x,y)<1.5)continue;k++;
  const len=12+r()*20;let gap=0;for(let d=0;d<len;d+=.6){an+=(vn(d*.12,k,sd+472)-.5)*.2;x+=Math.cos(an)*.6;y+=Math.sin(an)*.6;if(x<RG[0]+1||y<RG[1]+1||x>RG[2]||y>RG[3])break;const i=(y|0)*W+(x|0);
   if(gap>0){gap-=.6;continue}if(r()<.025){gap=1.5+r()*1.5;continue}// a gateway now and then
   if(S.t[i]>=3||S.f[i]||(S.c[i]&48)||cdist(x,y)<1.3)continue;const tr2=r()<.08;PR.push({x:x+(r()-.5)*.2,y:y+(r()-.5)*.2,t:tr2?'t':'b',s:tr2?.8+.4*r():1.25+.4*r(),sd:(r()*1e6)|0,g:1,o:1})}}}