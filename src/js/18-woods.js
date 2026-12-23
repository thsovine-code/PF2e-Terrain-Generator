// ===== Woods: forest with a sense of directed space =====
// Big connected stands of trees that work as a thick obstacle, round an open clearing at the core and a few glades, cut by a
// winding trail (opt 'trail') and later by the open lanes. Stands are dense (canopies overlap into one roof), undergrown in
// their depths, edged with bushes and saplings; a few big old trees stand at the edges and out in the meadows, and the open
// ground between is lush, with patches of tall grass. Fallen logs lie only inside stands.
function woods(RG,sd,am,opt){let q=0;const r=()=>hash(sd,q++,611),{e,t}=S,rw=RG[2]-RG[0]+1,rh=RG[3]-RG[1]+1,N=W*H,cn=cliffNear(),DK=dK(),
  ok=i=>!S.l[i]&&t[i]<3&&!S.f[i],core=LAY&&!LAY.ev;
 // 1. a trail from one side of the map to the other, through the core
 if(opt==='trail'&&LAY){const a1=LAY.a0+Math.PI*(.2+.25*r()),a2=a1+Math.PI*(.75+.5*r()),goal=i=>cdist(i%W+.5,(i/W|0)+.5)<.45;
  for(const an of [a1,a2]){const p=route(rimCell(RG,an),goal,sd+612+an*7|0);if(p)markRoute(p,16)}}
 // distance from the trail and from water (squares, up to 6)
 const dT=new Uint8Array(N).fill(9),dW=new Uint8Array(N).fill(9),bfs=(dd,seed)=>{const qq=[];for(let i=0;i<N;i++)if(seed(i)){dd[i]=0;qq.push(i)}for(let k=0;k<qq.length;k++){const i=qq[k];if(dd[i]>=6)continue;const x=i%W,y=i/W|0;for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X;if(dd[j]>dd[i]+1){dd[j]=dd[i]+1;qq.push(j)}}}};
 bfs(dT,i=>(S.c[i]&48)>0);bfs(dW,i=>t[i]===3);
 // 2. forest field: big warped blobs, opened at the core, in glades, along the trail and round fallback positions
 const s1=cl(Math.min(rw,rh)/4.2,8,22),GL=[],FF=new Float32Array(N).fill(-9),ng=1+Math.round(rw*rh/2400);
 for(let k=0,tr=0;k<ng&&tr<40;tr++){const x=RG[0]+rw*(.12+.76*r()),y=RG[1]+rh*(.12+.76*r());if(core&&cdist(x,y)<2)continue;GL.push([x,y,2.2+2.5*r()]);k++}
 const OP=PR.filter(p=>p.o);
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(!ok(i)||!inReg(x,y))continue;
  const wx=x+(vn(x/(s1*.9),y/(s1*.9),sd+601)-.5)*s1*.8,wy=y+(vn(x/(s1*.9)+7,y/(s1*.9),sd+602)-.5)*s1*.8;
  let f=vn(wx/s1,wy/s1,sd+603)*.62+vn(wx/(s1*.42),wy/(s1*.42),sd+604)*.28+vn(x/2.2,y/2.2,sd+605)*.1;
  if(core)f-=.5*(1-sm(.55,1.25,cdist(x+.5,y+.5)));
  for(const [gx,gy,gr] of GL)f-=.42*Math.exp(-((x+.5-gx)**2+(y+.5-gy)**2)/(gr*gr));
  for(const p of OP)if(Math.abs(p.x-x)<4&&Math.abs(p.y-y)<4)f-=.25*(1-sm(1.5,3.5,Math.hypot(p.x-x-.5,p.y-y-.5)));
  f-=.28*(1-sm(.5,3,dT[i]))+.08*(1-sm(.5,1.5,dW[i]));FF[i]=f}
 const vals=[];for(let i=0;i<N;i++)if(FF[i]>-9)vals.push(FF[i]);if(!vals.length)return;vals.sort((a,b)=>a-b);
 const cov=cl(.3+.035*am,.3,.62),thr=vals[Math.min(vals.length-1,Math.floor((1-cov)*vals.length))],Dp=(x,y)=>{const X=x|0,Y=y|0;if(X<0||Y<0||X>=W||Y>=H)return -1;const f=FF[Y*W+X];return f<=-9?-1:f-thr+(vn(x*1.3,y*1.3,sd+606)-.5)*.04};
 // 3. spacing: buckets of placed props, and room round generated homes, trails and roads (as in groves)
 const B=new Map(),bk=(x,y)=>((y/2)|0)*4096+((x/2)|0),add=p=>{const k=bk(p.x,p.y);let l=B.get(k);if(!l){l=[];B.set(k,l)}l.push(p)},
  clear=(x,y,R,ty,f)=>{for(let by=((y-R-3)/2|0)-1;by<=((y+R+3)/2|0);by++)for(let bx=((x-R-3)/2|0)-1;bx<=((x+R+3)/2|0);bx++){const l=B.get(by*4096+bx);if(l)for(const o of l){const k=ty==='t'&&o.t==='t'?f:.95;if(Math.hypot(o.x-x,o.y-y)<(R+o.R)*k)return false}}return true};
 for(const p of PR)add({x:p.x,y:p.y,R:propR(p),t:p.t});
 const KM=new Uint8Array(N);for(const i of (GEN.keep||[]))KM[i]=1;for(let i=0;i<N;i++)if(S.c[i]&48)KM[i]|=2;
 const gap=(x,y,m)=>{let d=9;for(let Y=Math.max(0,Math.floor(y-3));Y<=Math.min(H-1,Math.floor(y+3));Y++)for(let X=Math.max(0,Math.floor(x-3));X<=Math.min(W-1,Math.floor(x+3));X++){if(!(KM[Y*W+X]&m))continue;const dx=Math.max(X-x,0,x-X-1),dy=Math.max(Y-y,0,y-Y-1),qd=Math.hypot(dx,dy);if(qd<d)d=qd}return d},
  roomFor=(x,y,R,ty)=>gap(x,y,1)>=(ty==='t'||ty==='k'?R*.95+.15:R+.1)&&gap(x,y,2)>=(ty==='t'?R*.45:R*.8),
  put=p=>{p.R=propR(p);add(p);const o={...p};delete o.R;o.sd=(r()*1e6)|0;o.g=1;o.wd=1;PR.push(o)},
  spot=()=>{const x=RG[0]+r()*rw,y=RG[1]+r()*rh,i=(y|0)*W+(x|0);return ok(i)&&inReg(x|0,y|0)?[x,y,i]:null};
 // 4. big old trees at the edges of stands, round the clearing and out in the meadows
 for(let k=0,n=1+Math.round(rw*rh/700),tr=0;k<n&&tr<n*30;tr++){const s0=spot();if(!s0)continue;const [x,y,i]=s0,d=Dp(x,y);if(cn[i]||d<-.14||d>.05)continue;
  const s=1.65+.55*r(),R=propR({t:'t',s});if(!roomFor(x,y,R,'t')||!clear(x,y,R,'t',.95))continue;put({x,y,t:'t',s});k++}
 // islands of cover in the clearing (a tree with bushes round it, sometimes a boulder), so its middle is never a bare room
 if(core)for(let k=0,n=2+Math.round(r()*2),tr=0;k<n&&tr<30;tr++){const an=r()*6.283,dd=LAY.rc*(.3+.45*r()),cx=LAY.cx+Math.cos(an)*dd,cy=LAY.cy+Math.sin(an)*dd,i=(cy|0)*W+(cx|0);
  if(cx<RG[0]+2||cy<RG[1]+2||cx>RG[2]-2||cy>RG[3]-2||!ok(i)||cn[i]||Dp(cx,cy)>-.02)continue;const s=1+.4*r(),R=propR({t:'t',s});if(!roomFor(cx,cy,R,'t')||!clear(cx,cy,R+.8,'t',1))continue;put({x:cx,y:cy,t:'t',s});k++;
  for(let j=0,m=2+Math.floor(r()*3);j<m;j++){const a2=r()*6.283,rr=R*(.8+.5*r()),bx=cx+Math.cos(a2)*rr,by=cy+Math.sin(a2)*rr,bs=.7+.5*r(),bR=propR({t:'b',s:bs});if(ok((by|0)*W+(bx|0))&&roomFor(bx,by,bR,'b')&&clear(bx,by,bR,'b',1))put({x:bx,y:by,t:'b',s:bs})}
  if(r()<.45){const a2=r()*6.283,bx=cx+Math.cos(a2)*(R+.7),by=cy+Math.sin(a2)*(R+.7),bs=.7+.5*r();if(ok((by|0)*W+(bx|0))&&clear(bx,by,propR({t:'r',s:bs}),'r',1))put({x:bx,y:by,t:'r',s:bs})}}
 // 5. the stands: dense trees with overlapping canopies, bushes and saplings on the edges, scattered growth in the open
 for(let k=0,n=Math.round(rw*rh*2.4);k<n;k++){const s0=spot();if(!s0)continue;const [x,y,i]=s0,d=Dp(x,y),u=r();let ty=null,s=1,f=.6;
  if((t[i]===2||S.r[i]===1)&&u<.14){ty='r';s=.55+.8*r()}
  else if(d>.04&&!cn[i]){ty=u<.05?'b':'t';s=ty==='t'?(d>.12&&r()<.12?1.35+.4*r():.95+.55*r()):.9+.5*r();f=d>.1?.52:.6}
  else if(d>-.035&&!cn[i]){ty=u<.48?'b':u<.8?'t':null;s=ty==='t'?.55+.35*r():.7+.5*r()}
  else if(d>-.12){ty=u<.02&&!cn[i]?'t':u<.06?'b':u<.064?'s':u<.067?'h':null;s=ty==='t'?.8+.45*r():.7+.5*r()}
  else{ty=u<.003&&!cn[i]?'t':u<.01?'b':u<.012?'r':u<.0135?'k':null;s=ty==='t'?1+.45*r():.6+.5*r()}
  if(!ty)continue;const R=propR({t:ty,s});if(!roomFor(x,y,R,ty)||!clear(x,y,R,ty,f))continue;put({x,y,t:ty,s})}
 // 6. ground: undergrowth deep in the stands, tall grass in the meadows near their edges, leaf litter under the trees
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(!ok(i)||!inReg(x,y)||KM[i]||S.r[i])continue;const d=FF[i]-thr;
  if(DK>.1&&d>.08&&vn(x*.25,y*.25,sd+607)>.52-.1*(DK-1))S.r[i]=4;
  else if(DK>.1&&t[i]===0&&d<-.02&&d>-.3&&vn(x*.3,y*.3,sd+608)+(d>-.1?.1:0)>.6-.08*(DK-1))S.r[i]=2;
  if(d>0&&!(S.c[i]&3)&&hash(x,y,sd+609)<.55)S.c[i]|=d>.1?2:1}
 // 7. a few fallen logs inside the stands, near their edges
 for(let k=0,n=Math.round(rw*rh/2800*am),tr=0;k<n&&tr<n*20;tr++){const s0=spot();if(!s0)continue;const [x,y]=s0,a=r()*6.283,L=1.5+1.4*r(),x1=x+Math.cos(a)*L,y1=y+Math.sin(a)*L,d=Dp((x+x1)/2,(y+y1)/2);
  if(d<0||d>.16||Dp(x1,y1)<-.03||!ok((y1|0)*W+(x1|0))||!inReg(x1|0,y1|0)||cn[(y|0)*W+(x|0)]||treesNear((x+x1)/2,(y+y1)/2,4)<4)continue;const mx=(x+x1)/2,my=(y+y1)/2;
  if(!clear(mx,my,L*.35,'l',.6)||!roomFor(x,y,.75,'l')||!roomFor(mx,my,.75,'l')||!roomFor(x1,y1,.75,'l'))continue;put({x,y,x1,y1,t:'l',s:.85+.35*r()});k++}}
// Rivers sit in a channel: water two steps below the land, banks one step below, so the banks read as low ledges.
// The river runs at one level (two steps below the lowest ground it crosses, never above Water max height); through high ground
// it cuts a gorge with stepped walls: banks one step above the water, then ledges stepping back up to the land.
function carveRiver(rv){{const o=rv.slice();for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(o[i]||S.l[i]||!inReg(x,y))continue;let n=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)n+=o[i+dy*W+dx];if(n>=5)rv[i]=1}}// fill one-square holes
 const {e}=S,dist=new Uint8Array(W*H).fill(255),q=[];let mn=99;for(let i=0;i<W*H;i++)if(rv[i]){dist[i]=0;q.push(i);if(e[i]<mn)mn=e[i]}if(!q.length)return;
 for(let k=0;k<q.length;k++){const i=q[k];if(dist[i]>=3)continue;const x=i%W,y=i/W|0;for(const [dx,dy] of D){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=W||ny>=H)continue;const j=ny*W+nx;if(dist[j]>dist[i]+1){dist[j]=dist[i]+1;q.push(j)}}}
 const L=cl(Math.min(mn-2,wmax()),-8,24),cap=[L,L+1,L+3,L+6];
 for(let i=0;i<W*H;i++){const d=dist[i];if(d>3||S.l[i]||S.t[i]>=4||!inReg(i%W,i/W|0))continue;if(e[i]>cap[d])e[i]=cap[d];else if(d===0)e[i]=Math.min(e[i],L)}}
// Majority filter on generated heights: removes single-square bumps and pits so cliffs form continuous runs.
function despeckle(it){const {e}=S;for(let n=0;n<it;n++){const o=e.slice();for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;const v=o[i],nb=[];for(const [dx,dy] of D){const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<W&&ny<H)nb.push(o[ny*W+nx])}
  if(nb.filter(q=>q===v).length>=2)continue;const cnt=new Map();let best=v,bc=0;for(const q of nb){const c2=(cnt.get(q)||0)+1;cnt.set(q,c2);if(c2>bc||(c2===bc&&Math.abs(q-v)<Math.abs(best-v))){bc=c2;best=q}}if(bc>=2)e[i]=best}}}
function gen(ty,sc,am,sd,quiet){if(!quiet)push();
 const RG=reg||[0,0,W-1,H-1],rh=RG[3]-RG[1]+1,rc=(RG[1]+RG[3]+1)/2;
 if(ty==='prp')PR=PR.filter(p=>!(p.g&&!p.o&&!p.w&&inReg(p.x|0,p.y|0)));
 // scene sliders: height scales the base shapes, water the lakes and rivers, difficult terrain the mud and rough scatter
 const HK=hK(),WK=wK(),DK=dK();if(((ty==='lake'||ty==='rivr')&&WK<.13)||((ty==='scat'||ty==='mud')&&DK<.13)){if(!quiet){render();autosave()}return}
 const ev2=v=>Math.round(v*HK/2)*2,WM=ty==='mud'?wetMap(RG):null;
 const rw2=RG[2]-RG[0]+1,cv2=ty==='cave'?caveMap2(RG,sd,am,sc):null,rv=ty==='rivr'?riverMap(RG,sd,am*WK):null;if(rv)carveRiver(rv);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;const n=fbm(x/sc,y/sc,sd);
  if(ty==='hills'){S.e[i]=cl(Math.round((n-.35)*am*2.5*HK),0,Math.round(am*HK));S.g[i]=S.g[i]&~71|1}
  else if(ty==='ledge'){const w=fbm(x/sc+1.7*fbm(x/(sc*2),y/(sc*2),sd+41),y/sc+1.7*fbm(x/(sc*2)+5,y/(sc*2),sd+42),sd),K=Math.max(2,Math.min(4,1+Math.round(am/2)));S.e[i]=ev2(Math.floor(cl((w-.28)/.46,0,.999)*K)*4);S.g[i]=S.g[i]&~71|2}
  else if(ty==='plat'){const T=Math.min(6,am),h=cl((n-.3)/.45*(T+1),0,T),m=cl((fbm(x/(sc*1.6),y/(sc*1.6),sd+99)-1+(+$('#gr').value))*8,0,1);S.e[i]=ev2(Math.round(Math.floor(h)*2*(1-m)+h*2*m));S.g[i]=S.g[i]&~71|2}
  else if(ty==='rav'){const d=Math.abs(y-(rc+(fbm(x/sc,3,sd)-.5)*rh*.9)),w=am*.5+1;if(d<w){S.e[i]=d<w*.45?-4:-2;S.t[i]=2;S.g[i]=S.g[i]&~71|4}}
  else if(ty==='rivr'){if(rv[i]&&S.t[i]<4&&S.e[i]<=wmax()){S.t[i]=3;S.g[i]|=16}}
  else if(ty==='lake'){if(n<Math.max(.06,.16+.04*am+(WK-1)*.1)&&S.t[i]<4&&S.e[i]<=wmax()){S.t[i]=3;S.g[i]|=32}}
  else if(ty==='mount'){const r1=1-Math.abs(2*n-1),mk=cl((fbm(x/(sc*2),y/(sc*2),sd+3)-.4)/.2,0,1),hg=Math.pow(r1,4)*mk;S.e[i]=cl(Math.round(hg*am*3.4*HK),0,24);S.g[i]=S.g[i]&~71|64}
  else if(ty==='flat'){S.e[i]=0;S.g[i]&=~71}
  else if(ty==='mterr'){if(S.t[i]<3)S.t[i]=S.e[i]>=14*Math.max(.3,HK)?2:S.e[i]>=7*Math.max(.3,HK)?1:0}
  // boggy ground gathers where water would: by water, in hollows and across open flats; the wettest of it turns to mud
  else if(ty==='mud'){if(S.t[i]===0){const w=WM[i]*(1.6*vn(x/sc*.9,y/sc*.9,sd+21)-.1)+(vn(x*.45,y*.45,sd+22)-.5)*.2;if(w>.55-.08*(DK-1)){S.t[i]=1;if(w>.95-.1*(DK-1)&&!S.r[i])setRough(i,3)}}}
  else if(ty==='cave'){const w=cv2[(y-RG[1])*rw2+(x-RG[0])];S.t[i]=w?4:(hash(x,y,sd+3)>.72?1:2);S.e[i]=0;S.r[i]=0;S.g[i]=S.g[i]&~71|128}
  else if(ty==='chasm'){if(n<.2+.03*am){S.t[i]=5;S.e[i]=-6;S.g[i]=S.g[i]&~71|256}}
  else if(ty==='scat'&&vn(x/sc*2,y/sc*2,sd+5)>1-.07*am*DK&&S.t[i]<4&&!S.r[i]&&hash(x,y,sd)>.3){S.r[i]=1;S.g[i]|=8}}
 for(let i=0;i<W*H;i++)if(S.t[i]===3&&S.e[i]>wmax())S.t[i]=0;
 if(ty==='mount')mountRamps(sd);if(ty==='ledge'||ty==='plat')despeckle(2);if(ty==='prp')groves(RG,sd,am,sc);
 if(!quiet){render();autosave()}}
$('#gsd').value=Math.random()*9999|0;
// Scene recipes: [step, scale, amount, option]. Steps are base and add-on generators (gen) or SCF functions. Layout steps
// (lanes, thin, outposts, ridge) only run with Centre focus; connect always runs last. Every outdoor scene ends the same way:
// ecology (mud on banks, scree under cliffs), lanes, thin, feats (obstacles and opportunities by area and Complexity, from
// the feature set named in the option) and converge (obstacles on the easy ways in, rewards on the hard ones).
const TAIL=(set,nl)=>[['ecology',0,0],...(nl===0?[]:[['lanes',0,nl||3,set]]),['thin',0,0],['feats',0,0,set],['converge',0,0,set],['connect',0,0]],
 // the ending of scenes whose surroundings are laid by land (23b-land) instead
 LTAIL=set=>[['land',0,3,set],['ecology',0,0],['connect',0,0]];
const SC2={swamp:[['hills',18,1],['lake',6,5],['rivr',10,2],['mud',8,0],['outposts',0,3,'isle'],['causeway',0,0],['prp',8,6],['scat',8,2],...TAIL('wet')],
 forest:[['hills',14,3],['rivr',12,2],['outposts',0,3,'knoll'],['woods',0,6,'trail'],['scat',10,1],...TAIL('wood')],
 gorge:[['ledge',14,4],['rivr',12,3],['prp',10,5],['scat',8,2],...TAIL('open',2)],
 cave:[['cave',0,4],['lake',9,2],['prp',10,5]],
 mount:[['mount',16,5],['mterr',0,0],['outposts',0,3,'rocks'],['scat',8,5],['prp',10,3],...TAIL('rock')],
 canyon:[['plat',16,2],['rav',14,3],['bridge',0,0],['prp',10,4],['scat',8,3],...TAIL('dry',2)],
 ruins:[['hills',16,1],['ruins',0,3],['outposts',0,3,'wall'],['prp',10,5],['scat',8,2],...TAIL('ruin')],
 quarry:[['hills',14,2],['quarry',0,3],['outposts',0,3,'rocks'],['scat',8,4],['prp',10,3],...TAIL('rock')],
 cross:[['hills',20,1],['cross',0,2],['hedges',0,3],['prp',9,6],...TAIL('open',0)],
 camp:[['hills',18,1],['camp',0,4],['outposts',0,3,'knoll'],['woods',0,7],['scat',10,1],...TAIL('wood')],
 hill:[['hills',20,2],['hill',0,3],['hedges',0,4],['outposts',0,3,'wall'],['prp',12,3],['scat',10,1],...TAIL('open')],
 bones:[['hills',22,2],['bones',0,4],['ridge',0,0],['outposts',0,3,'mesa'],['scat',8,2],['prp',12,2],...TAIL('dry')],
 ford:[['hills',16,2],['ford',0,3],['outposts',0,3,'knoll'],['woods',0,4],['scat',10,1],...TAIL('wood',2)],
 pass:[['pass',0,3],['outposts',0,3,'rocks'],['prp',11,4],['scat',8,3],...TAIL('snow',2)],
 castle:[['hills',22,1],['castle',0,3],...LTAIL('open')],
 fort:[['hills',18,1],['fort',0,3],['outposts',0,3,'knoll'],['prp',10,6],['scat',10,1],...TAIL('wood')],
 ambush:[['ambush',0,3],['prp',10,5],['scat',10,1],...TAIL('wood',2)],
 grave:[['hills',18,1],['grave',0,3],['outposts',0,3,'wall'],['prp',11,4],['scat',10,1],...TAIL('ruin')],
 cove:[['cove',0,3],['prp',11,4],['scat',9,2],...TAIL('open',2)],
 farm:[['hills',22,1],['farm',0,3],['prp',10,5],['scat',10,1],...TAIL('open')],
 village:[['hills',22,1],['village',0,3],['hedges',0,2],['prp',10,5],['scat',10,1],...TAIL('open',0)],
 town:[['hills',28,1],['town',0,3],['prp',12,2],['scat',12,1],...TAIL('open',0)],
 hvillage:[['village',0,3,'hill'],['hedges',0,2],['prp',10,5],['scat',10,1],...TAIL('open',0)],
 htown:[['town',0,3,'hill'],['prp',12,2],['scat',12,1],...TAIL('open',0)],
 cliff:[['cliff',0,3],['prp',7,2],['scat',8,1],...TAIL('rock',0)],
 seafort:[['seafort',0,3],['prp',12,3],...TAIL('open',0)],
 pfort:[['hills',16,2],['pfort',0,3],['prp',12,3],['scat',10,1],...TAIL('rock',2)],
 harbour:[['harbour',0,3],['prp',8,2],...TAIL('open',0)],
 oasis:[['hills',20,1],['oasis',0,3],['scat',12,1],...TAIL('dry')],
 frozen:[['hills',18,1],['frozen',0,3],['scat',10,1],...TAIL('snow',2)],
 chasm:[['hills',18,1],['chasm',0,3],['prp',11,3],['scat',9,2],...TAIL('rock',2)],
 circle:[['hills',20,2],['circle',0,3],['prp',13,2],['scat',10,1],...TAIL('open')]};
// Look per scene: [theme, terrain style, time of day, season, weather, chasm style]
const SLOOK={forest:['meadow',.5],gorge:['meadow',.35],swamp:['swamp',.6],cave:['mountain',.3,'n'],mount:['mountain',.6],canyon:['badlands',.4],ruins:['meadow',.2],quarry:['mountain',.3],cross:['meadow',.3],
 camp:['meadow',.4],hill:['meadow',.3],bones:['badlands',.35],ford:['meadow',.4],pass:['mountain',.45,'d','w'],
 fort:['meadow',.4],castle:['meadow',.3],ambush:['meadow',.45],grave:['meadow',.3,'k',0,'fog'],cove:['meadow',.4],farm:['meadow',.3],village:['meadow',.3],town:['meadow',.25],hvillage:['meadow',.3],htown:['meadow',.25],
 cliff:['meadow',.45,'d',0,0,'1'],seafort:['meadow',.35],pfort:['meadow',.4],harbour:['meadow',.3],
 oasis:['desert',.4],frozen:['meadow',.45,'d','w','snow'],chasm:['badlands',.4,'k',0,0,'2'],circle:['meadow',.35,'k',0,'fog']};
// Notes per scene for prep: the fiction, where enemies hold ground, the ways in with their costs and rewards, and a scene rule.
const SNOTE={
 forest:'Woods cut by a stream, knolls in the outer band. Enemies hold the trees round the middle, skirmishers on a knoll. Ways in: through undergrowth (slow, hidden) or down an open lane (fast, exposed). Rule idea: a wildfire spreads a few squares each round.',
 ford:'A river with a bridge in the middle, a gravel ford and stepping stones either side. Enemies hold the bridge and the bank behind it. Ways in: the bridge (fast, a chokepoint), the ford (difficult, exposed), the stones (Acrobatics). Rule idea: the river rises and floods the ford.',
 gorge:'Ledges stepping down to a river. Enemies hold the upper ledges and shoot down. Ways in: climb straight up (Athletics, under fire) or walk round to the ramps (longer, safer). Rule idea: a critical failure on a climb starts a small rockslide.',
 swamp:'Bog, pools and dry hummocks, crossed by an old stone causeway. Enemies wait on hummocks and in the reeds. Ways in: the causeway (fast, dry, exposed, broken in places) or wading the mud (slow, hidden). Rule idea: something in the water grabs anyone ending a turn swimming.',
 mount:'Peaks and terraces with rocky outcrops. Enemies shoot down from the heights. Ways in: the long walk round to a ramp, or climb the faces (quick, risky). Rule idea: gusts each round give ranged attacks a penalty in one direction.',
 pass:'A valley between snowy flanks, a frozen lake in the middle, a stone shelter on its shore. Enemies in the shelter and on the flanks. Ways in: across the ice (fast, slippery), round the shore (long), along the flanks (climbs). Rule idea: the ice cracks under anything Large.',
 canyon:'Mesas cut by ravines, bridged in places. Enemies hold the mesa tops at the bridges. Ways in: the bridges (chokepoints), or down into the ravine and up the far side (climbs). Rule idea: a flash flood comes down the ravine after a few rounds.',
 ambush:'A road along a narrow valley, blocked in the middle by a cart and felled logs. Ambushers wait on the clifftops behind rocks and brush. Ways out: hold the blockade, rush a gully to climb up to them (cover on the way), or fall back down the road (long, open). Rule idea: more raiders close one end of the valley on round 3.',
 cove:'A beach under sea cliffs, a wreck in the shallows, cargo stashed in a sea cave. Smugglers hold the beach and the clifftop above. Ways in: down the ramp path (a chokepoint), climbing the cliffs (quick, exposed), or wading round through the surf (slow). Rule idea: the tide comes in every few rounds.',
 camp:'A clearing in the forest: tents round a fire, carts and stores, one trail in. Bandits sleep in the tents, lookouts on the knolls. Ways in: the trail (fast, watched, barricaded) or through the trees (slow, stealthy). Rule idea: each round of alarm wakes another tent until the horn is silenced.',
 fort:'A palisade fort: a raised yard behind timber walls, a muddy ditch, a cleared killing ground. Defenders on the corner towers and at the gate. Ways in: the gate (barricades, then a chokepoint), the breach (a scramble over rubble) or the wall itself (climb under fire). Rule idea: the gate can be barred, or burned with a few rounds of work.',
 castle:'A stone castle behind a moat: a curtain wall with a wall-walk 15 ft up, corner towers with arrow slits, a gatehouse over the only bridge, and a keep of several rooms at the back of the bailey. Defenders hold the wall-walk, the towers and the keep. Ways in: over the bridge and through the gatehouse (a long chokepoint under fire from both towers), across the rubble where the curtain has fallen (Standard and up: slow, exposed, then a scramble), or swimming the moat and climbing the wall. Rule idea: the gate doors can be barred, and boiling oil comes down from the gatehouse each round someone stands in the passage.',
 hill:'A terraced hill with a broken watchtower on top. Enemies hold the tower and the top terrace. Ways in: the ramps, one per terrace on different sides (a long way round under fire), or straight up the faces (Athletics, quicker). Rule idea: reinforcements come up a different ramp each round.',
 bones:'A giant skeleton half sunk in a basin, its bones strewn round it, broken ribcages further out. Scavengers shelter in the ribcage; something nests in the skull. Ways in: across the open basin (exposed) or bone to bone (cover, slower). Rule idea: the skeleton stirs on round 3.',
 ruins:'Broken stone buildings on raised floors among fallen walls. Enemies hold the buildings and shoot through doorways and gaps. Ways in: wall to wall (cover, slow) or across the open (fast). Rule idea: weakened walls come down when shoved (Athletics), opening new gaps.',
 quarry:'A stepped quarry pit with a ramp down to the floor. Workers or bandits on the terraces, archers on the rim. Ways in: the ramp (long, exposed) or down the steps (quick, risky). Rule idea: a loose block can be pushed off a ledge onto anyone below.',
 cross:'A crossroads hamlet, a house on each corner. Enemies use the houses as cover, firing from doors and windows. Ways in: the roads (fast, open) or round the backs of the houses (cover, longer). Rule idea: villagers are still inside: fighting in a house risks them.',
 grave:'A walled graveyard: rows of headstones, a crypt, an obelisk, open graves. The dead rise from the graves; something commands them from the crypt. Ways in: the gates (chokepoints) or over the wall where it has fallen. Headstones give cover, open graves are a hazard. Rule idea: more dead claw up from fresh graves each round.',
 farm:'A farmyard (house, barn, paddock) amid fenced fields, hedgerows and orchards. Raiders hold the yard and the barn; the fields are open ground for archers. Ways in: the road (fast, open), along a hedgerow (cover) or through an orchard (cover). Rule idea: the barn is set alight and burns more each round.',
 village:'Cottages, houses, a smithy and maybe a tavern or chapel along dirt roads that meet at a green with a well; gardens and fences behind. Every building is editable: Buildings ▸ Edit to re-roll one, lift its roof or move it. Enemies hold the tavern and fire from windows. Ways in: down the road (fast, open), through the gardens (fences, cover) or house to house (doors are chokepoints). Rule idea: villagers flee across the green and block lines of fire.',
 hvillage:'A village on a hillside: 5 ft banks between garden terraces and one taller scarp, with stone steps where the lanes climb it. Fruit trees in the yards, a great tree on the green. Enemies hold the upper terrace and shoot down the steps. Ways in: up the steps (a chokepoint, exposed), climb the scarp (Athletics, quick) or round by the gentle banks (long). Rule idea: a cart breaks loose and rolls down the main lane.',
 htown:'A town built up a hill in 10 ft terraces (20 ft for higher-level parties), sometimes crowned by the market square. Streets climb by stairways; houses stand on each terrace with trees along the edges. Every building is editable in Buildings ▸ Edit. Enemies hold the stair heads and the windows above them. Ways in: the stairways (chokepoints), climbing a terrace wall (Athletics, exposed) or by back doors with steps to the next level. Rule idea: anyone at the lip of a terrace has standard cover against attacks from below.',
 town:'Close-packed stone town houses, shops, a guardhouse and a manor round a cobbled market square with stalls. Alleys between buildings are tight chokepoints; streets are long open lanes. Every building is editable in Buildings ▸ Edit. Ways in: the main streets (fast, watched), the alleys (narrow, hidden) or through the buildings themselves. Rule idea: the watch arrives up one street after a few rounds.',
 cave:'Caverns round an underground lake. Enemies in side passages and on ledges by the water. Ways in: the main passage (fast, watched) or side tunnels (narrow, slow). Rule idea: light is scarce and the far shore stays dark.',
 cliff:'A road along a ledge between a sheer drop and cliffs, a railing on the edge (broken in places), a shrine cut into the rock with stairs up beside it. Enemies on the cliff tops and in the shrine. Ways in: along the road (fast, exposed, a fallen boulder to pass), up the stairs or the faces (Athletics). Rule idea: a creature shoved through a gap in the railing goes over the edge unless it succeeds at a Reflex save to grab the lip.',
 seafort:'A castle on a rocky islet, walls rising from a narrow shore, a long timber bridge to the mainland and a jetty at the back. Enemies on the walls and towers, archers covering the bridge. Ways in: over the bridge (a long, exposed chokepoint), by boat to the jetty or the shore (Athletics to swim, slow), or up the walls from the water. Rule idea: the tide comes in after a few rounds and the shore under the walls floods.',
 pfort:'A castle on a mesa ringed by cliffs, a terrace part way down and a switchback road up. Enemies on the walls, sentries on the terrace above the ramps. Ways in: up the switchback (long, under fire the whole way), or climb the cliffs to the terrace and the top (Athletics, two climbs). Rule idea: defenders roll rocks down the ramps; anyone on a ramp makes a Reflex save or is knocked prone and slides back.',
 harbour:'A quay along the sea with piers running out, boats tied up, cargo stacked by a row of warehouses. Enemies among the crates and in the warehouses, a lookout on a pier. Ways in: along the quay road (open), through the alleys (narrow, hidden), or by boat to a pier. Rule idea: a stack of crates can be toppled onto a square next to it (Athletics), making it difficult terrain and knocking those there prone.',
 oasis:'A spring-fed pool ringed with reeds and palms in open dunes, a caravan camped beside it, a well, and a ruined shrine across the water. Enemies are the caravan (or raiders on it) among the tents and carts, archers in the ruin. Ways in: over the dunes (drifts of loose sand: difficult, no cover), round the pool through the reeds and palms (cover, slow), or along the trail into the camp (fast, watched). Rule idea: the noon heat: anyone in heavy armour out in the sun is fatigued after a few rounds unless they reach shade or water.',
 frozen:'A lake frozen over, a step below a snowy shore, with holes broken through to black water and a fishing camp out on the ice: a hut, tents, a fire and a sled. Enemies hold the hut and the camp; more come out of the pines on the shore. Ways in: straight over the ice (difficult terrain; a critical failure on a Stride is a fall), along the beaten track (easy going, in the open), or round the shore through drifts and trees (slow, hidden). Rule idea: heavy blows and fire crack the ice; a square next to a hole can give way under a Large creature.',
 chasm:'A chasm of lava splits the map. A railed timber bridge crosses it in the middle, held at one end by a barricade, crates and a tent. Further along a stone bridge has fallen, its stubs reaching out over the drop; at a narrow point a tree trunk lies across. Enemies hold the bridgehead and shoot across. Ways in: over the bridge (a chokepoint under fire), over the trunk (Acrobatics, exposed), or jumping the gap between the fallen stubs (Athletics, a long leap). Rule idea: the bridge burns: fire spreads one square a round once it is lit, and burning squares give way.',
 circle:'A ring of standing stones on a low rise, some fallen and one gone, a flat altar stone in the middle, and barrows round about in long grass. Enemies (cultists, or the dead from the barrows) hold the circle; the stones give cover. Ways in: up the trail through the gap in the ring (open, fast), through the long grass (hidden, slow), or over the barrows (high ground, but what sleeps there may wake). Rule idea: at the ritual\'s height the altar pulses each round: creatures inside the ring take a little void damage, or gain temporary Hit Points if they serve the ritual.'};
const snoteUI=()=>notesUI();
// Scene sliders: height variation, water and difficult terrain, 0 to 2 (1 is the scene as designed). They only act while a
// scene is being generated (SCN), so the manual Build generators keep their own Scale and Amount.
let SCN=false;const scK=id=>SCN?+$('#'+id).value:1,hK=()=>scK('gsh'),wK=()=>scK('gsw'),dK=()=>scK('gsf');
const sliUI=()=>['gsh','gsw','gsf'].forEach(k=>$('#'+k+'o').textContent=Math.round(+$('#'+k).value*100)+'%');['gsh','gsw','gsf'].forEach(k=>$('#'+k).addEventListener('input',sliUI));sliUI();
const SCF={};let GEN={hw:[],vw:[],st:[]};
// Buildings. A footprint inside x0..x1, y0..y1: the whole rectangle, or (o.cut, a chance) with one corner cut away (an L) or
// two corners on one side (a T). Outer walls in o.mat; inner walls in o.imat split it (o.rooms levels deep) into rooms at
// least 3 squares across, each wall with a door, and every room is reachable. The front door is on side o.door (0 top,
// 1 right, 2 bottom, 3 left), with a back door on the far side by chance o.back. o.win: chance of a window per stretch of
// outer wall. o.brk: share of wall that is broken (a crumbled stub you can climb over) or gone. o.out(i) is called for
// each square cut away, so the caller can undo what it laid there. Wall value bits: 1-2 material, 4 door (8 hinge,
// 16 swing side), 32 window, 64 broken. Returns the footprint test, the square outside the front door and the rooms.
function house(x0,y0,x1,y1,o){const sd=o.sd|0,mat=o.mat||1,im=o.imat||mat,w=x1-x0+1,h=y1-y0+1;let q=0;const r=()=>hash(sd,q++,4401);
 const m=new Uint8Array(w*h).fill(1),M=(x,y)=>x>=x0&&x<=x1&&y>=y0&&y<=y1&&m[(y-y0)*w+x-x0]===1,
  hK_=(x,y)=>y*W+x,vK_=(x,y)=>y*(W+1)+x,okH=(x,y)=>x>=0&&x<W&&y>=0&&y<=H,okV=(x,y)=>x>=0&&x<=W&&y>=0&&y<H,
  setH=(x,y,v)=>{if(okH(x,y)){S.hw[hK_(x,y)]=v;GEN.hw.push(hK_(x,y))}},setV=(x,y,v)=>{if(okV(x,y)){S.vw[vK_(x,y)]=v;GEN.vw.push(vK_(x,y))}},
  // the edge between a square and its neighbour on side s
  edge=(x,y,s)=>s===0?['h',x,y]:s===2?['h',x,y+1]:s===3?['v',x,y]:['v',x+1,y],getE=([k,x,y])=>k==='h'?(okH(x,y)?S.hw[hK_(x,y)]:0):(okV(x,y)?S.vw[vK_(x,y)]:0),
  putE=([k,x,y],v)=>k==='h'?setH(x,y,v):setV(x,y,v),DX=[0,1,0,-1],DY=[-1,0,1,0],hinge=s=>(r()<.5?8:0)|((s===0||s===3)?16:0);
 // cut corners
 if(o.cut&&w>=6&&h>=5&&r()<o.cut){const s=Math.floor(r()*4),tb=s===0||s===2,along=tb?w:h,deep=tb?h:w;
  if(along>=6&&deep>=5){const two=along>=9&&r()<.4,dp=2+Math.floor(r()*(deep-4)),ln=two?2+Math.floor(r()*((along-3)/2-1.5)):2+Math.floor(r()*(along-4)),ends=two?[0,1]:[r()<.5?0:1];
   for(const en of ends)for(let a0=0;a0<ln;a0++)for(let d=0;d<dp;d++){const a=en?along-1-a0:a0,x=s===0||s===2?x0+a:s===3?x0+d:x1-d,y=s===3||s===1?y0+a:s===0?y0+d:y1-d;
    m[(y-y0)*w+x-x0]=0;if(o.out&&x>=0&&y>=0&&x<W&&y<H)o.out(y*W+x)}}}
 // outer walls
 const ext=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(!M(x,y))continue;for(let s=0;s<4;s++)if(!M(x+DX[s],y+DY[s])){const E=edge(x,y,s);putE(E,mat);ext.push([x,y,s,E])}}
 // inner walls: split the bounding box again and again; a wall line only runs where both sides are inside, with one door in each run
 const inner=[];
 const split=(a,b,c,d,dp)=>{const bw=c-a+1,bh=d-b+1;let n=0;for(let y=b;y<=d;y++)for(let x=a;x<=c;x++)n+=M(x,y);
  if(dp>=(o.rooms||0)||n<15||(dp>0&&r()<.2))return;const cV=bw>=6,cH=bh>=6;if(!cV&&!cH)return;const vt=cV&&(!cH||bw>bh||(bw===bh&&r()<.5));
  const s=vt?a+3+Math.floor(r()*(bw-5)):b+3+Math.floor(r()*(bh-5));let run=[];
  const flush=()=>{if(!run.length)return;const k=Math.floor(r()*run.length);run.forEach((E,j)=>{putE(E,j===k?4|im|hinge(vt?3:0):im);inner.push(E)});run=[]};
  if(vt){for(let y=b;y<=d;y++){if(M(s-1,y)&&M(s,y))run.push(['v',s,y]);else flush()}flush();split(a,b,s-1,d,dp+1);split(s,b,c,d,dp+1)}
  else{for(let x=a;x<=c;x++){if(M(x,s-1)&&M(x,s))run.push(['h',x,s]);else flush()}flush();split(a,b,c,s-1,dp+1);split(a,s,c,d,dp+1)}};
 split(x0,y0,x1,y1,0);
 // flood fill through doors; where part of the house can't be reached, turn a wall between it and the reached part into a door
 const blk=(x,y,s,doors)=>{const v=getE(edge(x,y,s));return v&&(doors||!(v&4))},reach=doors=>{const seen=new Map(),comps=[];
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){if(!M(x,y)||seen.has(x+','+y))continue;const c=[],st=[[x,y]];seen.set(x+','+y,comps.length);
    while(st.length){const [cx,cy]=st.pop();c.push([cx,cy]);for(let s=0;s<4;s++){const X=cx+DX[s],Y=cy+DY[s];if(!M(X,Y)||seen.has(X+','+Y)||blk(cx,cy,s,doors))continue;seen.set(X+','+Y,comps.length);st.push([X,Y])}}comps.push(c)}return{seen,comps}};
 for(let g=0;g<20;g++){const {seen,comps}=reach(false);if(comps.length<2)break;let done=false;
  for(const [x,y] of comps[0]){for(let s=0;s<4&&!done;s++){const X=x+DX[s],Y=y+DY[s];if(M(X,Y)&&seen.get(X+','+Y)!==0){putE(edge(x,y,s),4|im|hinge(s));done=true}}if(done)break}if(!done)break}
 // front door (and maybe a back door): on the wanted side, away from corners, as near the middle as it can be
 const face=(x,y,s)=>{const px=-DY[s],py=DX[s];return M(x+px,y+py)&&M(x-px,y-py)&&!M(x+px+DX[s],y+py+DY[s])&&!M(x-px+DX[s],y-py+DY[s])},doorOn=sd_=>{let best=null,bs=1e9;
   for(const c of ext){const [x,y,s]=c;if(s!==sd_)continue;const sc=(s===0||s===2?Math.abs(x+.5-(x0+x1+1)/2):Math.abs(y+.5-(y0+y1+1)/2))+3*(s===0?y-y0:s===2?y1-y:s===3?x-x0:x1-x)+(face(x,y,s)?0:5)+r()*.5;if(sc<bs){bs=sc;best=c}}
   if(best){putE(best[3],4|mat|hinge(sd_));best.door=1}return best};
 const fd=doorOn(o.door|0);if(o.back&&r()<o.back)doorOn(((o.door|0)+2)%4);
 // windows along straight stretches of outer wall, never next to a door, a corner or another window
 if(o.win){const isW=new Set(),key=E=>E.join(),dr=new Set(ext.filter(c=>c.door).map(c=>key(c[3])));
  for(const c of ext){const [x,y,s,E]=c;if(c.door||!face(x,y,s))continue;const px=-DY[s],py=DX[s],nb=[key(edge(x+px,y+py,s)),key(edge(x-px,y-py,s))];
   if(nb.some(k=>dr.has(k)||isW.has(k))||r()>=o.win)continue;putE(E,mat|32);isW.add(key(E))}}
 // broken and fallen sections
 if(o.brk)for(const E of [...ext.map(c=>c[3]),...inner]){const v=getE(E);if(!v||(v&4)||r()>=o.brk)continue;putE(E,r()<.4?0:((v&3)|64))}
 const rooms=reach(true).comps,out=fd?[fd[0]+DX[fd[2]],fd[1]+DY[fd[2]],fd[2]]:null;return{M,out,rooms}}
const bld=(x0,y0,x1,y1,door,brk,sd,mat)=>house(x0,y0,x1,y1,{door,brk,sd,mat});
// A lone stone wall stands on what is left of its building's floor: loose flagstones on both sides, broken away toward the edge of
// the patch. edges: [['h'|'v',x,y],...] as stored in S.hw / S.vw. Flagstones stay level with the wall's foot.
function wallFloor(edges,sd){const seen=new Set();
 for(const [k,x,y] of edges){const cs=k==='h'?[[x,y-1],[x,y]]:[[x-1,y],[x,y]],eRef=S.e[cl(cs[1][1],0,H-1)*W+cl(cs[1][0],0,W-1)];
  for(const [cx,cy] of cs)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=cx+dx,Y=cy+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const i=Y*W+X;if(seen.has(i))continue;seen.add(i);
   const p=dx===0&&dy===0?.97:Math.abs(dx)+Math.abs(dy)===1?.7:.4;if(S.l[i]||S.t[i]>=3||S.f[i]||Math.abs(S.e[i]-eRef)>1||hash(X,Y,sd)>p)continue;
   S.f[i]=3;S.r[i]=0;(GEN.keep=GEN.keep||[]).push(i)}}}
SCF.woods=woods;
SCF.bridge=(RG,sd)=>{const w=RG[2]-RG[0]+1;for(let n=0;n<2;n++){const xc=RG[0]+Math.floor(w*(.2+.6*hash(n,3,sd)));for(let x=Math.max(RG[0],xc-1);x<=Math.min(RG[2],xc+1);x++){let y=RG[1];while(y<=RG[3]){if(!(S.g[y*W+x]&4)){y++;continue}const ya=y;while(y<=RG[3]&&(S.g[y*W+x]&4))y++;const yb=y-1,e1=ya>0?S.e[(ya-1)*W+x]:0,e2=yb<H-1?S.e[(yb+1)*W+x]:0,len=yb-ya+1;
  for(let yy=ya;yy<=yb;yy++){const i=yy*W+x;if(S.l[i]||!inReg(x,yy))continue;S.e[i]=Math.round(e1+(e2-e1)*(yy-ya+1)/(len+1));S.t[i]=0;S.g[i]&=~4}}}}};
SCF.ruins=(RG0,sd,am)=>{const RG=coreBox(RG0,1.6),placed=[],n=am+1;for(let t=0,k=0;t<60&&k<n;t++){const big=hash(t,6,sd)<.35,w=(big?7:4)+Math.floor(hash(t,1,sd)*(big?4:5)),h=(big?5:3)+Math.floor(hash(t,2,sd)*(big?3:4)),x0=RG[0]+2+Math.floor(hash(t,3,sd)*Math.max(1,RG[2]-RG[0]-w-3)),y0=RG[1]+2+Math.floor(hash(t,4,sd)*Math.max(1,RG[3]-RG[1]-h-3)),x1=x0+w-1,y1=y0+h-1;
  if(x1+2>RG[2]||y1+2>RG[3]||placed.some(p=>x0-2<=p[2]&&x1+2>=p[0]&&y0-2<=p[3]&&y1+2>=p[1]))continue;placed.push([x0,y0,x1,y1]);k++;
  const door=Math.floor(hash(t,5,sd)*4),mx=(x0+x1)>>1,my=(y0+y1)>>1,e0=S.e[my*W+mx];
  for(let y=y0-1;y<=y1+1;y++)for(let x=x0-1;x<=x1+1;x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;const inside=x>=x0&&x<=x1&&y>=y0&&y<=y1;S.e[i]=inside?e0+2:e0;if(inside){S.t[i]=2;S.f[i]=2}else if(hash(x,y,sd+t*7+333)<.3){S.f[i]=3}else S.f[i]=0;S.r[i]=0}
  const hs=house(x0,y0,x1,y1,{door,brk:.22,sd:sd+t,mat:3,cut:.5,rooms:big?2:1,win:.3,out:i=>{S.e[i]=e0;S.t[i]=0;S.f[i]=hash(i,t,sd+334)<.45?3:0}});
  if(hs.out){const [ox,oy,os]=hs.out;if(ox>=0&&oy>=0&&ox<W&&oy<H){const sto={x:ox,y:oy,d:[2,3,0,1][os]};ST.push(sto);GEN.st.push(sto)}}
  for(let j=0;j<3;j++)if(hash(t,j+10,sd)<.6)PR.push({x:x0-1+hash(t,j+20,sd)*(w+2),y:y0-1+hash(t,j+30,sd)*(h+2),t:'r',s:.6+hash(t,j+40,sd)*.6,sd:(hash(t,j+50,sd)*1e6)|0,g:1})}};
SCF.quarry=(RG0,sd,am)=>{const RG=coreBox(RG0,1.7),cx=(RG[0]+RG[2]+1)/2+(hash(1,1,sd)-.5)*(RG[2]-RG[0])*.2,cy=(RG[1]+RG[3]+1)/2+(hash(2,2,sd)-.5)*(RG[3]-RG[1])*.2,rx=Math.max(5,(RG[2]-RG[0]+1)*.26),ry=Math.max(4,(RG[3]-RG[1]+1)*.26),K=Math.max(2,Math.min(4,am)),ang=hash(3,3,sd)*Math.PI*2,base=S.e[cl(cy|0,0,H-1)*W+cl(cx|0,0,W-1)];
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry,d=Math.hypot(dx,dy)*(1+.12*Math.sin(Math.atan2(dy,dx)*3+sd));if(d>=1)continue;
  let eh=base-2*Math.min(K,Math.floor((1-d)*(K+1)));const al=Math.atan2(dy,dx),da=Math.abs(Math.atan2(Math.sin(al-ang),Math.cos(al-ang)));if(da<.2)eh=base-Math.round((1-d)*K*2);
  S.e[i]=cl(eh,-8,24);S.t[i]=d<.45?2:1;S.r[i]=0;S.g[i]&=~71}};
SCF.cross=(RG,sd,am)=>{const cx=(RG[0]+RG[2]+1)>>1,cy=(RG[1]+RG[3]+1)>>1,road=(x,y)=>Math.abs(y+.5-(cy+Math.sin(x/5+sd)*1.2))<1.3||Math.abs(x+.5-(cx+Math.sin(y/5+sd+3)*1.2))<1.3;
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;const d=Math.hypot(x+.5-cx,y+.5-cy);if(d<3.2){S.t[i]=2;S.e[i]=0;S.c[i]|=32}else if(road(x,y)){S.t[i]=1;S.e[i]=0;S.c[i]|=32}}
 const q=[[-1,-1],[1,-1],[-1,1],[1,1]];for(let k=0;k<Math.min(4,am+2);k++){const [sx,sy]=q[k],big=hash(k,5,sd)<.4,bw=(big?6:3)+Math.floor(hash(k,1,sd)*(big?2:3)),bh=(big?5:3)+Math.floor(hash(k,2,sd)*2),x0=cx+(sx>0?4:-4-bw)+Math.round((hash(k,3,sd)-.5)*3),y0=cy+(sy>0?3:-3-bh)+Math.round((hash(k,4,sd)-.5)*2),x1=x0+bw-1,y1=y0+bh-1;
  if(x0<RG[0]+1||y0<RG[1]+1||x1+1>RG[2]||y1+1>RG[3])continue;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const i=y*W+x;if(S.l[i]||!inReg(x,y))continue;S.e[i]=0;S.t[i]=1;S.r[i]=0}
  const hs=bAddG({k:big?'house':'cottage',x0,y0,x1,y1,door:sx>0?3:1,sd:(hash(k,12,sd)*1e6)|0});GEN.keep=GEN.keep||[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)GEN.keep.push(y*W+x);
  if(hs.out)footpath(hs.out[0],hs.out[1],RG,sd+k*13);
  // most houses have a garden plot behind them (away from the crossroads): a crop or a dug vegetable bed inside a picket
  // fence, or a post-and-rail one, with a gap to get in
  if(hash(k,7,sd)<.75){const gw=3+Math.floor(hash(k,8,sd)*2),gx0=sx>0?x1+1:x0-gw,gx1=gx0+gw-1;let ok=gx0>=RG[0]+1&&gx1<=RG[2]-1;
   for(let y=y0;y<=y1&&ok;y++)for(let x=gx0;x<=gx1;x++){const i=y*W+x;if(S.l[i]||(S.c[i]&32)||S.f[i]||S.t[i]>=3||!inReg(x,y)){ok=false;break}}
   if(ok){const crop=hash(k,9,sd)<.6,fv=hash(k,10,sd)<.65?129:130,far=sx>0?gx1+1:gx0,gap=y0+Math.floor(hash(k,11,sd)*(y1-y0+1));
    for(let y=y0;y<=y1;y++)for(let x=gx0;x<=gx1;x++){const i=y*W+x;S.e[i]=0;S.r[i]=0;if(crop)S.r[i]=11;else{S.t[i]=1;if(hash(x,y,sd+12)<.35)PR.push({x:x+.3+.4*hash(x,y,sd+13),y:y+.3+.4*hash(x,y,sd+14),t:'b',s:.45+.2*hash(x,y,sd+15),sd:(hash(x,y,sd+16)*1e6)|0,g:1,o:1})}GEN.keep.push(i)}
    for(let x=gx0;x<=gx1;x++){genHW(x,y0,fv);genHW(x,y1+1,fv)}for(let y=y0;y<=y1;y++)if(y!==gap)genVW(far,y,fv)}}}};
// A worn footpath (trail squares) from a house door to the nearest road, wandering a little; it never crosses a floor.
function footpath(sx,sy,RG,sd){if(sx<RG[0]||sy<RG[1]||sx>RG[2]||sy>RG[3])return;const N=W*H,D_=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),done=new Uint8Array(N),s0=sy*W+sx;
 if(S.f[s0]||S.c[s0]&32)return;D_[s0]=0;const open=[s0];let goal=-1;
 while(open.length){let bi=0;for(let k=1;k<open.length;k++)if(D_[open[k]]<D_[open[bi]])bi=k;const i=open[bi];open[bi]=open[open.length-1];open.pop();if(done[i])continue;done[i]=1;
  if(S.c[i]&32){goal=i;break}const x=i%W,y=i/W|0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const X=x+dx,Y=y+dy;if(X<RG[0]||Y<RG[1]||X>RG[2]||Y>RG[3])continue;const j=Y*W+X;if(done[j]||S.f[j]||S.t[j]>=3||S.l[j])continue;
   if(dx&&dy&&(S.f[y*W+X]||S.f[Y*W+x]))continue;const c=(dx&&dy?1.41:1)*(1+.9*vn(X*.6,Y*.6,sd)),nd=D_[i]+c;if(nd<D_[j]){D_[j]=nd;from[j]=i;open.push(j)}}}
 if(goal<0||D_[goal]>24)return;for(let i=from[goal];i>=0;i=from[i])S.c[i]|=16}