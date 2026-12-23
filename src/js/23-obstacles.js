// ===== Obstacles and opportunities =====
// Complexity (Low / Standard / Set piece) scales how many features a scene gets. Party level scales cliffs and terraces
// (10 ft steps at levels 1-4, 20 ft at 5-10, 40 ft at 11-20) so climbing, jumping and flying keep mattering.
const tierN=()=>+$('#gtier').value||2,tierK=()=>[0,.45,1,1.6][tierN()],vsK=()=>[0,1,2,4][+$('#glvl').value||1],hgt=u=>Math.max(1,Math.round(u*vsK()*Math.max(.25,hK()))),
 keepMask=()=>{const m=new Uint8Array(W*H);if(GEN.keep)for(const i of GEN.keep)m[i]=1;return m};
// One feature centred on (x,y).
// Ground: mud, bramble, scree, grass (tall grass), under (undergrowth), ice, pond, mound (5 ft rise, boulder on top), sink (pit).
// Props: rocks, brush, logs, wall (broken stone wall), bones, dead (dead trees), barricade.
// o: r radius, road (may cover a road), km (keep-out mask), dir (direction of travel: walls, logs and barricades lie across it).
// Water within R squares of (x,y)? Mud only forms where there is water to make it.
const wetNear=(x,y,R)=>{for(let Y=Math.max(0,Math.floor(y-R));Y<=Math.min(H-1,y+R);Y++)for(let X=Math.max(0,Math.floor(x-R));X<=Math.min(W-1,x+R);X++)if(S.t[Y*W+X]===3)return true;return false};
// Trees within R squares of (x,y): fallen logs only lie where trees grow.
const treesNear=(x,y,R)=>{let n=0;for(const p of PR)if((p.t==='t'||p.t==='k')&&Math.abs(p.x-x)<R&&Math.abs(p.y-y)<R&&Math.hypot(p.x-x,p.y-y)<R)n++;return n};
function stamp(kind,x,y,sd,o){o=o||{};let q=0;const r=()=>hash(sd,q++,531),{e,t}=S,cells=[],DK=dK(),WK=wK();
 // mud needs water to make it: water close by, or a wet hollow or flat (see wetMap)
 if(kind==='mud'&&!wetNear(x,y,9)&&!(LAY&&LAY.wm&&LAY.wm[cl(y|0,0,H-1)*W+cl(x|0,0,W-1)]>.42))kind=hash(sd,1,533)<.5?'scree':'bramble';
 if(kind==='pond'&&hash(sd,2,533)>WK)kind='mud';
 if(kind==='logs'&&treesNear(x,y,5)<3)kind=hash(sd,3,533)<.5?'brush':'dead';
 // the Difficult terrain slider: fewer and smaller patches of bad ground below 100%, more and larger above
 const GK=['mud','bramble','scree','grass','under','ice','reeds','rubble','drift','sand'].indexOf(kind)>=0;if(GK&&hash(sd,4,533)>DK)return false;
 const R=(o.r||(1.5+1.1*r()))*(GK?Math.sqrt(cl(DK,.6,1.6)):1);
 for(let Y=Math.floor(y-R-1);Y<=y+R+1;Y++)for(let X=Math.floor(x-R-1);X<=x+R+1;X++){if(X<1||Y<1||X>=W-1||Y>=H-1||!inReg(X,Y))continue;const i=Y*W+X,d=Math.hypot(X+.5-x,Y+.5-y)/(R*(.8+.4*vn(X*.5,Y*.5,sd+532)));
  if(d>=1||S.l[i]||S.f[i]||t[i]>=3||((S.c[i]&32)&&!o.road)||(o.km&&o.km[i]))continue;cells.push([i,d])}
 if(cells.length<Math.min(4,R*R))return false;
 const put=p=>{p.sd=(r()*1e6)|0;p.g=1;p.o=1;PR.push(p);return p},clr=()=>{const cs=new Set(cells.map(c=>c[0]));PR=PR.filter(p=>!(p.g&&!p.o&&cs.has((p.y|0)*W+(p.x|0))))},
  spot=()=>{const c=cells[Math.floor(r()*cells.length)][0];return[c%W+.2+.6*r(),(c/W|0)+.2+.6*r()]},
  near=(px,py,R2)=>PR.some(p=>p.o&&Math.abs(p.x-px)<4&&Math.abs(p.y-py)<4&&Math.hypot(p.x-px,p.y-py)<R2+propR(p)*.8);
 const G={mud:3,bramble:5,scree:1,grass:2,under:4,ice:6,reeds:7,rubble:8,drift:9,sand:10}[kind];
 if(G){for(const [i,d] of cells)if(d<.7||hash(i,7,sd)<.55){if(G===3){if(S.r[i]!==3)setRough(i,3)}else{if(S.r[i]===3)setRough(i,0);S.r[i]=G}}
  if(G===5||G===4)clr();if(G===1)for(let k=0;k<2;k++){const [px,py]=spot();if(!near(px,py,.3))put({x:px,y:py,t:'r',s:.35+.25*r()})}
  return true}
 if(kind==='pond'||kind==='mound'||kind==='sink'){let sum=0,lo=99;for(const [i] of cells){sum+=e[i];lo=Math.min(lo,e[i])}const base=Math.round(sum/cells.length);
  if(kind==='pond'){const lv=lo-1;if(lv>wmax())return stamp('mud',x,y,sd,o);clr();for(const [i,d] of cells){if(S.r[i]===3)setRough(i,0);S.r[i]=0;if(d<.6){e[i]=cl(lv,-8,24);t[i]=3;S.c[i]&=~48}else{e[i]=Math.max(lv+1,Math.min(e[i],base));if(hash(i,8,sd)<.7)setRough(i,3)}}}
  else if(kind==='mound'){clr();for(const [i,d] of cells){if(S.r[i]===3)setRough(i,0);S.r[i]=0;e[i]=cl(base+(d<.5?2:1),-8,24)}if(!near(x,y,.5))put({x:x+(r()-.5)*.6,y:y+(r()-.5)*.6,t:r()<.6?'r':'b',s:.8+.4*r()})}
  else{clr();const dp=Math.min(hgt(3),12);for(const [i,d] of cells){if(S.r[i]===3)setRough(i,0);e[i]=cl(d<.62?base-dp:base-1,-8,24);S.r[i]=d<.62&&hash(i,9,sd)<.4?1:0}}
  return true}
 if(kind==='wall'){// a broken stone wall lying across the direction of travel
  const an=o.dir!==undefined?o.dir:r()*6.283,hz=Math.abs(Math.cos(an))>Math.abs(Math.sin(an)),len=3+Math.floor(r()*3),wx=Math.round(x),wy=Math.round(y);let k2=0;
  const ed=[];for(let j=0;j<len;j++){const rv=r();if(rv<.08)continue;const wv_=rv<.26?67:3;if(!hz){const X=wx-(len>>1)+j;if(X>=0&&X<W&&wy>0&&wy<H&&!S.l[wy*W+X]&&!S.l[(wy-1)*W+X]){S.hw[wy*W+X]=wv_;GEN.hw.push(wy*W+X);ed.push(['h',X,wy]);k2++}}else{const Y=wy-(len>>1)+j;if(Y>=0&&Y<H&&wx>0&&wx<W&&!S.l[Y*W+wx]&&!S.l[Y*W+wx-1]){S.vw[Y*(W+1)+wx]=wv_;GEN.vw.push(Y*(W+1)+wx);ed.push(['v',wx,Y]);k2++}}}
  wallFloor(ed,sd+719);
  if(r()<.6){const [px,py]=spot();if(!near(px,py,.4))put({x:px,y:py,t:'r',s:.45+.25*r()})}return k2>0}
 const n=kind==='logs'?1+(r()<.5?1:0):kind==='barricade'?2+Math.floor(r()*2):3+Math.floor(r()*3);
 for(let j=0,tr=0;j<n&&tr<n*4;tr++){const [px,py]=spot();
  if(kind==='rocks'){if(near(px,py,.4))continue;put({x:px,y:py,t:'r',s:.7+.6*r()})}
  else if(kind==='brush'){if(near(px,py,.4))continue;const tr2=r()<.2;put({x:px,y:py,t:tr2?'t':'b',s:tr2?.8+.3*r():.9+.4*r()})}
  else if(kind==='logs'){const an=(o.dir!==undefined?o.dir+1.571:r()*6.283)+(r()-.5)*.5,L=1+.7*r();put({x:px-Math.cos(an)*L,y:py-Math.sin(an)*L,x1:px+Math.cos(an)*L,y1:py+Math.sin(an)*L,t:'l',s:.8+.25*r()})}
  else if(kind==='bones'){if(near(px,py,.3))continue;const sk=j===0&&r()<.35;put({x:px,y:py,t:sk?'K':'O',s:sk?.5+.2*r():.8+.4*r(),a:r()*6.283})}
  else if(kind==='dead'){if(near(px,py,.4))continue;put({x:px,y:py,t:j<2?'k':'h',s:.8+.4*r()})}
  else if(kind==='barricade'){const an=o.dir!==undefined?o.dir:r()*6.283,u=(j-(n-1)/2)*3.2;put({x:x+Math.cos(an+1.571)*u,y:y+Math.sin(an+1.571)*u,t:'V',s:.9+.15*r(),a:an+1.571+(r()-.5)*.2})}
  j++}
 return true}
// Which features suit which country: ob = obstacles (cost movement), op = opportunities (cover, high ground, concealment).
const FSET={wood:{ob:['under','bramble','logs','mud'],op:['rocks','mound','grass','brush']},
 open:{ob:['mud','bramble','pond','scree'],op:['mound','rocks','wall','brush','grass']},
 dry:{ob:['scree','sink','bramble','sand'],op:['rocks','mound','bones','dead']},
 rock:{ob:['scree','sink','mud','rubble'],op:['rocks','mound','wall']},
 wet:{ob:['mud','pond','under','reeds'],op:['mound','grass','dead','logs','reeds']},
 snow:{ob:['ice','scree','sink','drift'],op:['rocks','mound','dead']},
 ruin:{ob:['bramble','rubble','mud'],op:['wall','rocks','mound','dead']}},
 GROUND=['mud','bramble','scree','grass','under','ice','pond','reeds','rubble','drift','sand'];
// Feature density follows area: about one feature per 120 squares at Standard (half that at Low, 1.6 times on a Set piece),
// at least 5 squares apart, out of the core (that is the scene's own feature) and the open lanes, and thinner in the outer
// band with Centre focus. About 60% are opportunities, 40% obstacles.
function feats(RG,sd,am,set){const F=FSET[set]||FSET.open,rw=RG[2]-RG[0]+1,rh=RG[3]-RG[1]+1,n=Math.round(rw*rh/120*tierK()),km=keepMask(),pts=[],lm=LAY&&LAY.lm;let q=0;const r=()=>hash(sd,q++,541);
 for(let k=0,tr=0;k<n&&tr<n*12;tr++){const x=RG[0]+1+r()*(rw-2),y=RG[1]+1+r()*(rh-2),i=(y|0)*W+(x|0);if(LAY&&cdist(x,y)<1.15)continue;if(LAY&&!LAY.ev&&zd(x,y)>.8&&r()<.5)continue;
  if((lm&&lm[i])||km[i]||pts.some(p=>Math.abs(p[0]-x)<5&&Math.abs(p[1]-y)<5&&Math.hypot(p[0]-x,p[1]-y)<5))continue;
  if(PR.some(p=>p.o&&Math.abs(p.x-x)<5&&Math.abs(p.y-y)<5&&Math.hypot(p.x-x,p.y-y)<propR(p)+2))continue;
  const L=r()<1-cl(.4*dK(),.1,.7)?F.op:F.ob;let kind=L[Math.floor(r()*L.length)];
  // Water above 100%: some obstacles become ponds instead (not on dry or frozen ground)
  if(wK()>1&&L===F.ob&&set!=='dry'&&set!=='snow'&&r()<(wK()-1)*.5)kind='pond';
  if(stamp(kind,x,y,sd+tr*7,{km})){pts.push([x,y]);k++}}}
// How readily water gathers on each square, 0 to about 1: near water (and not far above it), in hollows lower than the ground
// round them, on the lowest ground of the map, and more in open country than among cliffs, rock and trees.
function wetMap(RG){const {e,t}=S,N=W*H,dW=new Float32Array(N).fill(99),wl=new Float32Array(N),q=[];RG=RG||[0,0,W-1,H-1];
 for(let i=0;i<N;i++)if(t[i]===3){dW[i]=0;wl[i]=e[i];q.push(i)}
 for(let k=0;k<q.length;k++){const i=q[k];if(dW[i]>=10)continue;const x=i%W,y=i/W|0;for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X;if(t[j]>=4||Math.abs(e[j]-e[i])>=CLF)continue;if(dW[j]>dW[i]+1){dW[j]=dW[i]+1;wl[j]=wl[i];q.push(j)}}}
 const bl=blurE(5),occ=new Float32Array(N);let emin=99,emax=-99;
 const clf=i=>{const x=i%W,y=i/W|0;for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<W&&Y<H&&t[Y*W+X]!==3&&Math.abs(e[Y*W+X]-e[i])>=CLF)return 1}return 0};
 for(let i=0;i<N;i++){if(t[i]<3){if(e[i]<emin)emin=e[i];if(e[i]>emax)emax=e[i]}occ[i]=t[i]===2||t[i]>=4||S.f[i]||(t[i]<3&&clf(i))?1:0}
 for(const p of PR)if(p.t==='t'||p.t==='b'||p.t==='k'||isCamp(p)){const x=p.x|0,y=p.y|0;if(x>=0&&y>=0&&x<W&&y<H)occ[y*W+x]=1}
 // openness: share of free squares within 3
 const sat=new Float32Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=occ[y*W+x];sat[(y+1)*(W+1)+x+1]=sat[y*(W+1)+x+1]+row}}
 const box=(x0,y0,x1,y1)=>{x0=cl(x0,0,W);x1=cl(x1,0,W);y0=cl(y0,0,H);y1=cl(y1,0,H);return[sat[y1*(W+1)+x1]-sat[y0*(W+1)+x1]-sat[y1*(W+1)+x0]+sat[y0*(W+1)+x0],(x1-x0)*(y1-y0)]};
 const out=new Float32Array(N),span=Math.max(4,emax-emin);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(t[i]>=3)continue;const [o,n]=box(x-3,y-3,x+4,y+4),open=1-cl(o/Math.max(1,n)*2.2,0,1),
  near=dW[i]<99?Math.exp(-(dW[i]-1)/3.4)*(e[i]-wl[i]<=3?1:.25):0,low=cl((bl[i]-e[i])/2.5,0,1),glow=1-cl((e[i]-emin)/span,0,1);
  out[i]=cl((.7*near+.55*low+.25*glow)*(.45+.55*open)*1.3,0,1.2)}
 return out}
// Cause and effect: water gathers into mud by banks, in hollows and across open flats (and reeds grow at shallow edges in
// wet country); loose scree gathers at the foot of cliffs.
function ecology(RG,sd){const {e,t}=S,cand=[],km=keepMask(),WM=wetMap(RG),DK=dK(),wetSet=LAY&&LAY.nm==='swamp';if(LAY)LAY.wm=WM;
 // climate: dry country gathers drifted sand in its hollows instead of mud, winter gathers snowdrifts
 const L0=SLOOK[LAY&&LAY.nm]||[],look=$('#scl').checked&&L0[0],thm=look?L0[0]:$('#thm').value,win=look?L0[3]==='w':$('#ssn').value==='w',dryC=thm==='badlands'||thm==='desert',hol=win?9:dryC?10:3;
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||S.r[i]||S.f[i]||km[i]||t[i]>=3||(S.c[i]&32)||!inReg(x,y))continue;let bank=0,foot=0;
  for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X;if(t[j]===3&&e[i]-e[j]<=2)bank=1;if(e[j]-e[i]>=CLF&&t[j]<5)foot=1}
  // wetness times a slow patch noise: some shores stay firm, others spread into broad bog (pools, not rings)
  const w=WM[i]*(1.7*vn(x*.15,y*.15,sd+551)-.15)+(vn(x*.7,y*.7,sd+554)-.5)*.16;
  if(bank&&!win&&(wetSet||WM[i]>.45)&&vn(x*.5,y*.5,sd+555)>.66-.08*(DK-1))cand.push([i,7]);
  else if(w>(bank?.62:.72+(dryC?.12:0))-.09*(DK-1))cand.push([i,bank&&!win?3:hol]);
  else if(foot&&vn(x*.4,y*.4,sd+552)>.5&&hash(x,y,sd+553)<.7*DK)cand.push([i,1])}
 if(DK<.13)return;for(const [i,v] of cand){if(v===3)setRough(i,3);else S.r[i]=v}}
// Cheapest walk (4 directions, Dijkstra) from s0 to the first square isGoal accepts. Difficult ground costs 2, brambles 3,
// swimming 3; cliffs, rock and walls block (doors and stairs don't). onRoad: a road square counts this much instead. dead: squares to keep off. Returns {path (goal first), cost}.
const RCOST=[1,2,1,2,2,3,2,2,2,2,2,1];
function wallBetween(i,j){const x=i%W,y=i/W|0,X=j%W,Y=j/W|0,v=Y===y?S.vw[y*(W+1)+Math.max(x,X)]:S.hw[Math.max(y,Y)*W+x];return (v&3)&&!(v&4)&&!(v&64)}
function walkRoute(s0,isGoal,onRoad,dead){const N=W*H,Dd=new Float64Array(N).fill(1e9),from=new Int32Array(N).fill(-1),hp=[],stm=new Uint8Array(N),
  hpush=(i,d)=>{hp.push([d,i]);let k=hp.length-1;while(k>0){const p=(k-1)>>1;if(hp[p][0]<=hp[k][0])break;[hp[p],hp[k]]=[hp[k],hp[p]];k=p}},
  hpop=()=>{const top=hp[0],last=hp.pop();if(hp.length){hp[0]=last;let k=0;for(;;){const l=2*k+1,r=l+1;let m=k;if(l<hp.length&&hp[l][0]<hp[m][0])m=l;if(r<hp.length&&hp[r][0]<hp[m][0])m=r;if(m===k)break;[hp[m],hp[k]]=[hp[k],hp[m]];k=m}}return top};
 if(s0<0||s0>=N||S.t[s0]>=4)return null;for(const s of ST)if(s.x>=0&&s.y>=0&&s.x<W&&s.y<H)stm[s.y*W+s.x]=1;Dd[s0]=0;hpush(s0,0);let goal=-1;
 while(hp.length){const [d,i]=hpop();if(d>Dd[i])continue;if(isGoal(i)){goal=i;break}const x=i%W,y=i/W|0;
  for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H||!inReg(X,Y))continue;const j=Y*W+X;if((S.t[j]>=4&&!S.f[j])||(dead&&dead[j]))continue;
   if(Math.abs(S.e[j]-S.e[i])>=CLF&&!stm[i]&&!stm[j])continue;if(wallBetween(i,j))continue;const nd=d+(onRoad&&(S.c[j]&48)?onRoad:S.t[j]===3&&!S.f[j]?3:RCOST[S.r[j]]||1);if(nd<Dd[j]){Dd[j]=nd;from[j]=i;hpush(j,nd)}}}
 if(goal<0)return null;const path=[];for(let i=goal;i>=0;i=from[i])path.push(i);return{path,cost:Dd[goal]}}
// Obstacles on the easy path, opportunities on the hard ones. Approaches from six points round the rim are walked to the
// core. One that gets there almost unhindered gets an obstacle a third of the way out (mud, brambles, a pit, felled logs)
// with cover off to one side; one that is long and costly gets something on the way that rewards taking it.
function converge(RG,sd,am,set){if(!LAY||tierN()<2)return;const F=FSET[set]||FSET.open,km=keepMask();let q=0;const r=()=>hash(sd,q++,561),
  gl=i=>cdist(i%W+.5,(i/W|0)+.5)<.9&&S.t[i]<3,ob=F.ob,cv=F.op.filter(k=>k!=='grass');
 for(let k=0;k<6;k++){const an=LAY.a0+k*1.047+(r()-.5)*.5,R=walkRoute(rimCell(RG,an),gl);if(!R||R.path.length<10)continue;const P=R.path,len=P.length,extra=(R.cost-len)/len;
  if(extra<.15){const a=Math.floor(len*(.28+.1*r())),i=P[a],j=P[Math.min(len-1,a+3)],x=i%W+.5,y=(i/W|0)+.5,dir=Math.atan2((j/W|0)-(i/W|0),j%W-i%W);
   stamp(ob[Math.floor(r()*ob.length)],x,y,sd+k*31,{road:1,km,r:1.6+.8*r(),dir});
   const sdn=r()<.5?-1:1,off=4+2*r();stamp(cv[Math.floor(r()*cv.length)],x+Math.cos(dir+sdn*1.571)*off,y+Math.sin(dir+sdn*1.571)*off,sd+k*31+7,{km,r:1.4})}
  else if(extra>.5&&r()<.7){const i=P[Math.floor(len*(.4+.2*r()))];stamp(cv[Math.floor(r()*cv.length)],i%W+.5,(i/W|0)+.5,sd+k*31+13,{km,r:1.3})}}}
SCF.feats=(RG,sd,am,set)=>feats(RG,sd,am,set);SCF.ecology=(RG,sd)=>ecology(RG,sd);SCF.converge=(RG,sd,am,set)=>converge(RG,sd,am,set);
SCF.connect=(RG,sd)=>connect(RG,sd);SCF.lanes=(RG,sd,am,set)=>lanes(RG,sd,am,set);SCF.thin=(RG,sd)=>thin(RG,sd);SCF.outposts=(RG,sd,am,k)=>outposts(RG,sd,am,k);SCF.ridge=(RG,sd)=>ridge(RG,sd);SCF.hedges=(RG,sd,am)=>hedges(RG,sd,am);
const ZS=new Set(['lanes','thin','outposts','ridge']);// skipped when Layout is Even
