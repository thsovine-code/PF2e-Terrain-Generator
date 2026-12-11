// ===== Shapes: flights of stairs, roads and terraces kept as editable objects =====
// Each object keeps the few points it was drawn from, and the squares are worked out from them, so it can be picked up
// later (Shapes tool) and reshaped, re-sized or deleted. OB holds them in the order they were laid; each remembers what
// stood on its squares before (u), so editing one takes the later ones off in reverse, rebuilds it, and lays the later
// ones again on top, the same way buildings keep what was under them.
//   flight  {k:'flight', nodes:[[x,y]...] squares at the ends and corners, n width, turn 'l'|'w'|'c', every (stair squares
//            between landings), set (climb to e1 rather than the ground past the end), e1, f flight id}
//   road    {k:'road', pts:[[x,y]...] map points along its middle, w width in squares, m 'd' dirt | 's' stone}
//   terrace {k:'terrace', pts:[[x,y]...] map points round its edge (closed), h height (2.5 ft units), edge 1 = stone retaining wall}
// Laid objects also carry cells (their squares, for picking) and u (what was under them).
let OB=[],OSEL=null,ODR=null,OBP=null;
const obById=id=>OB.find(o=>o.id===id)||null,obCopy=o=>JSON.parse(JSON.stringify(o));
// A smooth curve through the points (Catmull-Rom), n samples a segment.
function obCurve(P,closed,n){n=n||8;const L=P.length;if(L<2)return P.map(p=>[...p]);const at=i=>closed?P[(i+L)%L]:P[cl(i,0,L-1)],out=[];
 for(let i=0;i<(closed?L:L-1);i++){const p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2);for(let k=0;k<n;k++){const t=k/n,t2=t*t,t3=t2*t;
  out.push([0,1].map(c=>.5*(2*p1[c]+(-p0[c]+p2[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t2+(-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t3)))}}
 if(!closed)out.push([...P[L-1]]);return out}
// Fewer points for a hand-drawn line (Douglas-Peucker), so it has a handful of handles to edit
function obSimplify(P,tol){if(P.length<3)return P.map(p=>[...p]);const keep=new Uint8Array(P.length);keep[0]=keep[P.length-1]=1;
 const rec=(a,b)=>{let md=0,mi=-1;const [ax,ay]=P[a],[bx,by]=P[b],dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1e-9;
  for(let i=a+1;i<b;i++){const t=cl(((P[i][0]-ax)*dx+(P[i][1]-ay)*dy)/l2,0,1),ex=ax+dx*t-P[i][0],ey=ay+dy*t-P[i][1],d=ex*ex+ey*ey;if(d>md){md=d;mi=i}}
  if(md>tol*tol){keep[mi]=1;rec(a,mi);rec(mi,b)}};rec(0,P.length-1);return P.filter((_,i)=>keep[i]).map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)])}
const segD=(px,py,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1e-9,t=cl(((px-a[0])*dx+(py-a[1])*dy)/l2,0,1);return Math.hypot(a[0]+dx*t-px,a[1]+dy*t-py)};
const polyD=(px,py,C)=>{let d=1e9;for(let i=0;i+1<C.length;i++)d=Math.min(d,segD(px,py,C[i],C[i+1]));return d};
const inPoly=(px,py,C)=>{let c=false;for(let i=0,j=C.length-1;i<C.length;j=i++){const [xi,yi]=C[i],[xj,yj]=C[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)c=!c}return c};
// A flight's squares from its nodes: straight runs between nodes, going across then along where two nodes don't line up
function obFlightPath(N){const P=[],add=(x,y)=>{const k=P.findIndex(q=>q[0]===x&&q[1]===y);if(k>=0)P.length=k+1;else P.push([x,y])};
 N.forEach(([x,y],i)=>{if(!i)return add(x,y);let [cx,cy]=P[P.length-1];const pv=P[P.length-2],hz=pv?pv[1]===cy:Math.abs(x-cx)>=Math.abs(y-cy);
  while(cx!==x||cy!==y){if((hz&&cx!==x)||cy===y)cx+=Math.sign(x-cx);else cy+=Math.sign(y-cy);add(cx,cy)}});return P}
// What stood on these squares, so it can go back
function obCapture(cells){const K2=new Set(cells),u={c:[...K2],e:[],t:[],cc:[],l:[],r:[],f:[],b:[]};
 for(const i of u.c){u.e.push(S.e[i]);u.t.push(S.t[i]);u.cc.push(S.c[i]);u.l.push(S.l[i]);u.r.push(S.r[i]);u.f.push(S.f[i]);u.b.push(S.b[i])}
 u.pr=PR.filter(p=>!p.bid&&K2.has((p.y|0)*W+(p.x|0))).map(p=>({...p}));u.st=ST.filter(s=>K2.has(s.y*W+s.x)).map(s=>({...s}));return u}
function obRestore(o){const u=o.u;if(!u)return;const K2=new Set(u.c);ST=ST.filter(s=>!K2.has(s.y*W+s.x));PR=PR.filter(p=>p.bid||!K2.has((p.y|0)*W+(p.x|0)));
 u.c.forEach((i,k)=>{S.e[i]=u.e[k];S.t[i]=u.t[k];S.c[i]=u.cc[k];S.l[i]=u.l[k];S.r[i]=u.r[k];S.f[i]=u.f[k];S.b[i]=u.b[k]});
 PR.push(...u.pr.map(p=>({...p})));ST.push(...u.st.map(s=>({...s})));o.u=null;o.cells=[]}
const nbrs=cells=>{const s=new Set(cells);for(const i of cells){const x=i%W,y=i/W|0;for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<W&&Y<H)s.add(Y*W+X)}}return [...s]};
// Squares within half the width of a road's middle line (a little wobble keeps the edge from ruling straight)
function obRoadCells(o){const C=obCurve(o.pts,false,8),r=Math.max(.6,o.w/2),out=[];let x0=W,y0=H,x1=0,y1=0;for(const [x,y] of C){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
 for(let y=Math.max(0,Math.floor(y0-r-1));y<=Math.min(H-1,y1+r+1);y++)for(let x=Math.max(0,Math.floor(x0-r-1));x<=Math.min(W-1,x1+r+1);x++)if(polyD(x+.5,y+.5,C)<=r*(.85+.3*vn(x*.7,y*.7,41)))out.push(y*W+x);return out}
function obTerraceCells(o){const C=obCurve(o.pts,true,8),out=[];let x0=W,y0=H,x1=0,y1=0;for(const [x,y] of C){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
 for(let y=Math.max(0,Math.floor(y0));y<=Math.min(H-1,y1);y++)for(let x=Math.max(0,Math.floor(x0));x<=Math.min(W-1,x1);x++)if(inPoly(x+.5,y+.5,C))out.push(y*W+x);return out}
function obFlightOpts(o,P){const L=P.length,ev=(x,y)=>S.e[cl(y,0,H-1)*W+cl(x,0,W-1)],[fx,fy]=P[L-1];let dir;
 if(L>1)dir=sdir(fx-P[L-2][0],fy-P[L-2][1]);else{const e0=ev(fx,fy);let bv=-99;dir=0;for(let k=0;k<4;k++){const X=fx+SDX[k],Y=fy+SDY[k];if(X<0||Y<0||X>=W||Y>=H)continue;const v=Math.abs(ev(X,Y)-e0);if(v>bv){bv=v;dir=k}}}
 const bx=fx+SDX[dir],by=fy+SDY[dir],past=bx<0||by<0||bx>=W||by>=H?ev(fx,fy):ev(bx,by),e1=o.set?o.e1:past;
 return {n:o.n,turn:o.turn,every:o.every,e0:ev(P[0][0],P[0][1]),e1,land:o.set&&Math.abs(e1-past)>=1?Math.min(2,o.n):0,dir,f:o.f}}
// Lay one object on the map (it must not be laid already)
function obApply(o){
 if(o.k==='flight'){const P=obFlightPath(o.nodes),plan=stPlan(P,obFlightOpts(o,P));o.u=obCapture(nbrs(plan.map(q=>q.y*W+q.x)));stApply(plan);o.cells=plan.map(q=>q.y*W+q.x);return}
 if(o.k==='road'){const cells=obRoadCells(o),K2=new Set(cells);o.u=obCapture(cells);const e0=S.e.slice(),ev=(x,y)=>x<0||y<0||x>=W||y>=H?null:e0[y*W+x];
  for(const i of cells){const x=i%W,y=i/W|0;S.c[i]|=32;S.t[i]=o.m==='s'?2:1;let s=0,c=0;const v=e0[i];
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const u=ev(x+dx,y+dy);if(u!==null&&Math.abs(u-v)<=3){const w=dx||dy?1:2;s+=u*w;c+=w}}
   S.e[i]=Math.round(s/c);S.f[i]=0;setRough(i,0);S.l[i]=1}
  PR=PR.filter(q=>q.bid||!K2.has((q.y|0)*W+(q.x|0)));o.cells=cells;return}
 if(o.k==='terrace'){const cells=obTerraceCells(o),K2=new Set(cells);o.u=obCapture(cells);
  for(const i of cells){S.e[i]=cl(o.h,-8,24);if(S.t[i]===3&&S.e[i]>wmax())S.t[i]=0;S.l[i]=1;if(o.edge){const x=i%W,y=i/W|0;if(D.some(([dx,dy])=>{const X=x+dx,Y=y+dy;return X>=0&&Y>=0&&X<W&&Y<H&&!K2.has(Y*W+X)}))S.c[i]|=64}}
  PR=PR.filter(q=>q.bid||!K2.has((q.y|0)*W+(q.x|0))||S.t[(q.y|0)*W+(q.x|0)]>=3);o.cells=cells}}
// Rebuild object o after a change: lift it and everything laid after it, then lay them all again
function obRebuild(o){const i=OB.indexOf(o);if(i<0)return;for(let j=OB.length-1;j>=i;j--)obRestore(OB[j]);for(let j=i;j<OB.length;j++)obApply(OB[j])}
function obAdd(o){o.id=OB.reduce((m,q)=>Math.max(m,q.id),0)+1;OB.push(o);obApply(o);return o}
function obDel(o){const i=OB.indexOf(o);if(i<0)return;for(let j=OB.length-1;j>=i;j--)obRestore(OB[j]);OB.splice(i,1);for(let j=i;j<OB.length;j++)obApply(OB[j])}
// ---- drawing a road or a terrace: the drag's points become the object on release
function obPt(p){if(p===start)OBP=[];if(!OBP)return;const l=OBP[OBP.length-1];if(!l||Math.hypot(p.x-l[0],p.y-l[1])>.25)OBP.push([p.x,p.y])}
function obEnd(){const P=OBP;OBP=null;if(!P||P.length<2)return;
 if(tool==='road'){const pts=obSimplify(P,.35);if(pts.length<2)return;OSEL=obAdd({k:'road',pts,w:+$('#bsz').value,m:$('#rds').value}).id}
 else{let pts=obSimplify(P,.45);if(pts.length>2&&Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])<1)pts.pop();
  if(pts.length<3){flash('Draw round the area the terrace should cover.');return}OSEL=obAdd({k:'terrace',pts,h:elv(),edge:$('#twl').checked?1:0}).id}}
// ---- the Shapes tool: pick an object, drag its handles, change it in the panel
const obNodes=o=>o.k==='flight'?o.nodes.map(([x,y])=>[x+.5,y+.5]):o.pts;
function obHit(p){for(let k=OB.length-1;k>=0;k--){const o=OB[k];
  if(o.k==='flight'){if(o.cells.includes(Math.floor(p.y)*W+Math.floor(p.x)))return o}
  else if(o.k==='road'){if(polyD(p.x,p.y,obCurve(o.pts,false,8))<=Math.max(.6,o.w/2)+.2)return o}
  else{const C=obCurve(o.pts,true,8);if(inPoly(p.x,p.y,C)||polyD(p.x,p.y,[...C,C[0]])<.4)return o}}return null}
let OEL={t:0,x:0,y:0};
function oeDown(e,p){const o=obById(OSEL),z=view.z,now=performance.now(),dbl=now-OEL.t<400&&Math.hypot((p.x-OEL.x)*z,(p.y-OEL.y)*z)<8;OEL={t:dbl?0:now,x:p.x,y:p.y};
 if(o){const N=obNodes(o);for(let k=N.length-1;k>=0;k--)if(Math.hypot((N[k][0]-p.x)*z,(N[k][1]-p.y)*z)<11){
   if(dbl&&N.length>(o.k==='terrace'?3:2)){push();(o.k==='flight'?o.nodes:o.pts).splice(k,1);obRebuild(o);render();autosave();oeUI();return}// double-click a handle: remove it
   ODR={o,k,pushed:false,p0:[p.x,p.y]};return}
  if(dbl&&o.k!=='flight'){const C=o.pts,cl_=o.k==='terrace';let bi=-1,bd=.6;for(let k=0;k<C.length-(cl_?0:1);k++){const d=segD(p.x,p.y,C[k],C[(k+1)%C.length]);if(d<bd){bd=d;bi=k}}
   if(bi>=0){push();C.splice(bi+1,0,[+p.x.toFixed(2),+p.y.toFixed(2)]);obRebuild(o);render();autosave();oeUI();return}}}// double-click the line: add a handle
 const h=obHit(p);OSEL=h?h.id:null;oeUI();renderOv()}
function oeMove(e,p){if(!ODR){const o=obById(OSEL);let cu='';if(o){const N=obNodes(o),z=view.z;if(N.some(n=>Math.hypot((n[0]-p.x)*z,(n[1]-p.y)*z)<11))cu='grab'}if(!cu&&obHit(p))cu='pointer';cv.style.cursor=cu;renderOv();return}
 const D_=ODR,o=D_.o;if(!D_.pushed){if(Math.hypot(p.x-D_.p0[0],p.y-D_.p0[1])<.15)return;D_.pushed=true}
 if(o.k==='flight')D_.at=[cl(Math.floor(p.x),0,W-1),cl(Math.floor(p.y),0,H-1)];else D_.at=[+cl(p.x,0,W).toFixed(2),+cl(p.y,0,H).toFixed(2)];renderOv()}
function oeUp(){const D_=ODR;ODR=null;if(!D_||!D_.pushed||!D_.at)return renderOv();const o=D_.o;push();(o.k==='flight'?o.nodes:o.pts)[D_.k]=D_.at;obRebuild(o);render();autosave();oeUI()}
function oeDelSel(){const o=obById(OSEL);if(!o)return;push();obDel(o);OSEL=null;render();autosave();oeUI()}
// the outline of every object while the Shapes tool is on; the chosen one with its handles (and the handle being dragged)
function obPrev(c){const z=view.z,X=x=>view.x+x*z,Y=y=>view.y+y*z;c.save();c.lineJoin=c.lineCap='round';
 const line=(C,closed,col,w)=>{c.beginPath();C.forEach(([x,y],i)=>i?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y)));if(closed)c.closePath();c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=w+2;c.stroke();c.strokeStyle=col;c.lineWidth=w;c.stroke()};
 if(OBP&&OBP.length>1)line(tool==='road'?OBP:[...OBP],tool==='terrace','#ffd479',2);
 if(tool!=='oedit'){c.restore();return}
 for(const o of OB){const sel=o.id===OSEL;let N=(o.k==='flight'?o.nodes:o.pts).map(q=>[...q]);if(sel&&ODR&&ODR.at)N[ODR.k]=ODR.at;
  const C=o.k==='flight'?obFlightPath(N).map(([x,y])=>[x+.5,y+.5]):obCurve(N,o.k==='terrace',8);c.setLineDash(sel?[]:[6,4]);line(C,o.k==='terrace',sel?'#ffd479':'rgba(255,255,255,.75)',sel?2.5:1.5);c.setLineDash([]);
  if(!sel)continue;for(const [x,y] of (o.k==='flight'?N.map(([a,b])=>[a+.5,b+.5]):N)){c.beginPath();c.arc(X(x),Y(y),6,0,7);c.fillStyle='#ffd479';c.fill();c.lineWidth=1.5;c.strokeStyle='#000';c.stroke()}}
 c.restore()}
// the Shapes panel
function oeUI(){if(tool!=='oedit')return;const o=obById(OSEL),nm={flight:'Flight of stairs',road:'Road',terrace:'Terrace'};$('#obo').hidden=!o;
 $('#obsel').textContent=o?nm[o.k]+' — drag a handle to reshape it; double-click a handle to remove it'+(o.k==='flight'?'.':', or the line to add one.'):OB.length?'Click a flight, road or terrace to select it.':'Nothing to edit yet: flights (Stairs ▸ Flight), roads (Water & paths ▸ Road) and terraces (Height ▸ Terrace) can be edited here.';
 if(!o)return;document.querySelectorAll('#obo [data-k]').forEach(el=>el.hidden=!el.dataset.k.split(' ').includes(o.k));
 if(o.k==='flight'){$('#obw').value=o.n;$('#obt').value=o.turn;$('#obl').value=o.every;$('#obtop').value=o.set?'s':'g';$('#obe').value=(o.e1??0)*2.5;$('#obe').closest('label').hidden=!o.set}
 if(o.k==='road'){$('#obw').value=o.w;$('#obm').value=o.m}
 if(o.k==='terrace'){$('#obe').value=o.h*2.5;$('#obe').closest('label').hidden=false;$('#obed').checked=!!o.edge}}
function obSet(f){const o=obById(OSEL);if(!o)return;push();f(o);obRebuild(o);render();autosave();oeUI()}
function obPanel(){$('#obw').onchange=()=>obSet(o=>{if(o.k==='flight')o.n=+$('#obw').value;else o.w=+$('#obw').value});
 $('#obt').onchange=()=>obSet(o=>o.turn=$('#obt').value);$('#obl').onchange=()=>obSet(o=>o.every=+$('#obl').value);
 $('#obtop').onchange=()=>obSet(o=>{o.set=$('#obtop').value==='s';if(o.set&&o.e1==null)o.e1=elv()});
 $('#obe').onchange=()=>obSet(o=>{const v=cl(Math.round(+$('#obe').value/2.5),-8,24);if(o.k==='terrace')o.h=v;else o.e1=v});
 $('#obm').onchange=()=>obSet(o=>o.m=$('#obm').value);$('#obed').onchange=()=>obSet(o=>o.edge=$('#obed').checked?1:0);$('#obx').onclick=oeDelSel}
obPanel();
