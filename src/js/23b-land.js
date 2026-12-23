// ===== Scenery with a cause =====
// The country round a scene, made of pieces that would really be there instead of cover dealt out at even spacing: rock
// breaking through in ridges that all lean the same way, woods away from where people live (with stumps where they have
// been felling), fields and a croft by the road, a stream that feeds the moat, siege works facing a breach. Scenes that
// have a 'land' step in their recipe use this in place of outposts, prp, scat, lanes, thin, feats and converge.
// The option names what grows and lies there (LSET). At the end the ways in from the rim are walked, and one that crosses
// too much bare ground gets something that fits the spot: gorse, a meadow left uncut, stones below a crag, a hedge or a
// cart by the road, saplings by a wood, reeds by water.
//   crag, wood, field: how many, at Standard on an 80x60 map; clear: how far trees keep from the main feature
const LSET={farm:{crag:.7,wood:2.4,field:3.4,croft:.3,clear:4,tree:'t',mead:.35},cross:{crag:1.8,wood:2.4,field:3.4,croft:.3,clear:4,tree:'t',mead:.35},open:{crag:2,wood:3,field:2,croft:.7,clear:7,tree:'t',mead:.3},rock:{crag:4,wood:2,field:0,croft:0,clear:6,tree:'t',mead:.2},shore:{crag:1,wood:2,field:1,croft:.6,clear:6,tree:'t',mead:.3},
 // places people built (24j, 24k): woods cut back to timber for a fort, forest close round a camp, little of anything by a ruin
 pit:{off:1,crag:2,wood:2.8,field:0,croft:0,clear:4,tree:'t',mead:.2,k:'rock'},bones:{off:1,crag:3.4,wood:2.6,field:0,croft:0,clear:4,tree:'k',mead:.1,k:'dry'},
 ruin:{off:1,crag:.9,wood:3.4,field:0,croft:0,clear:4,tree:'t',mead:.4},fields:{off:1,crag:.5,wood:2.6,field:1,croft:0,clear:5,tree:'t',mead:.35},fort:{off:1,crag:1.4,wood:3,field:0,croft:0,clear:9,tree:'t',mead:.35},camp:{off:1,crag:1,wood:5,field:0,croft:0,clear:3,tree:'t',mead:.25},
 // wild land (24l, 24m): the scene grows its own woods
 river:{off:1,wl:1,crag:.9,wood:1.4,field:.8,croft:.3,clear:4,tree:'t',mead:.35},wild:{off:1,wl:1,crag:.8,wood:0,field:0,croft:0,clear:4,tree:'t',mead:.2},marsh:{off:1,wl:1,crag:0,wood:0,field:0,croft:0,clear:3,tree:'t',mead:.2},
 peak:{off:1,wl:1,crag:.7,wood:0,field:0,croft:0,clear:3,tree:'t',mead:0,k:'rock'},mesa:{off:1,wl:1,crag:1.3,wood:.5,field:0,croft:0,clear:4,tree:'k',mead:0,k:'dry'},
 sand:{off:1,wl:1,crag:1.6,wood:.6,field:0,croft:0,clear:5,tree:'k',mead:0,k:'dry',nl:1},ice:{off:1,wl:1,crag:1.4,wood:3.4,field:0,croft:0,clear:4,tree:'t',mead:0,k:'snow'},
 snow:{crag:1.6,wood:3.6,field:0,croft:0,clear:4,tree:'t',mead:0,k:'snow'},
 road:{crag:1.2,wood:3,field:1.2,croft:.5,clear:4,tree:'t',mead:.35},
 cliff:{crag:1.2,wood:3,field:0,croft:0,clear:3,tree:'t',mead:.3,k:'rock'},lava:{crag:1.2,wood:2.2,field:0,croft:0,clear:5,tree:'t',mead:0,k:'dry'}};
// Which squares a figure could take cover on or beside: solid props, tall plants, walls and the foot of a drop.
function covMask(){const N=W*H,s=new Uint8Array(N),o=new Uint8Array(N),{e,t,r}=S;for(const p of PR){if(p.t==='O'||p.t==='h'||(p.t[0]==='F'&&p.t.length===2)||(p.t==='r'&&p.s<.5))continue;const x=p.x|0,y=p.y|0;if(x>=0&&y>=0&&x<W&&y<H)s[y*W+x]=1}
 for(let i=0;i<N;i++){const x=i%W,y=i/W|0,c=r[i];if(c===2||c===4||c===7||c===11||t[i]===4||S.hw[i]||S.vw[y*(W+1)+x])s[i]=1;else for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<W&&Y<H&&e[Y*W+X]-e[i]>=CLF){s[i]=1;break}}}
 for(let i=0;i<N;i++)if(s[i]){const x=i%W,y=i/W|0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<W&&Y<H)o[Y*W+X]=1}}return o}
// How far each square is from the nearest marked one, in squares (steps, diagonals counted as 1.4).
function distTo(M,cap){const N=W*H,d=new Float32Array(N).fill(cap||99);for(let i=0;i<N;i++)if(M[i])d[i]=0;const f=(i,x,y,dx,dy,c)=>{const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<W&&Y<H){const v=d[Y*W+X]+c;if(v<d[i])d[i]=v}};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;f(i,x,y,-1,0,1);f(i,x,y,0,-1,1);f(i,x,y,-1,-1,1.4);f(i,x,y,1,-1,1.4)}
 for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;f(i,x,y,1,0,1);f(i,x,y,0,1,1);f(i,x,y,1,1,1.4);f(i,x,y,-1,1,1.4)}return d}
// The Water slider away from 100%. Below it the loose pools go, the smallest first: what stays is the water a scene is built
// round and whatever runs in from the edge. Above it ponds gather in the lowest flat places away from roads and the main
// feature; high up, where water would not stand, a patch of bog. In the snow they are frozen over.
function moreWater(RG,sd,F,o){const w=wK();if(w===1||!LAY)return;const L=LAY,{e,t}=S,N=W*H,r=rngOf(sd,'land:water'),g=L.main||{x:L.cx,y:L.cy,r:L.rc*.5},road=new Uint8Array(N),wet=new Uint8Array(N),lip=new Uint8Array(N);
 for(let i=0;i<N;i++){const x=i%W;if(S.c[i]&48||S.f[i])road[i]=1;if(t[i]===3)wet[i]=1;if(t[i]>=4||S.hw[i]||S.vw[i+(i/W|0)]||x<W-1&&Math.abs(e[i+1]-e[i])>=CLF||i+W<N&&Math.abs(e[i+W]-e[i])>=CLF)lip[i]=1}
 if(w<1){const lim=(1-w)*90,seen=new Uint8Array(N);for(let i=0;i<N;i++){if(seen[i]||t[i]!==3)continue;const q=[i];seen[i]=1;let keep=false,lo=99;for(let k=0;k<q.length;k++){const j=q[k],x=j%W,y=j/W|0;if(x<=RG[0]||y<=RG[1]||x>=RG[2]||y>=RG[3]||S.l[j]||L.core&&L.core[j]||Math.hypot(x+.5-g.x,y+.5-g.y)<g.r+3)keep=true;for(const [dx,dy] of D){const X=x+dx,Y=y+dy,m=Y*W+X;if(X<0||Y<0||X>=W||Y>=H)continue;if(t[m]===3){if(!seen[m]){seen[m]=1;q.push(m)}}else if(t[m]<3)lo=Math.min(lo,e[m])}}
   if(keep||q.length>lim||lo>90)continue;for(const j of q){t[j]=1;e[j]=lo;S.r[j]=vn((j%W)*.3,(j/W|0)*.3,sd+797)>.45?3:0}PR=PR.filter(p=>!(p.t==='A'&&q.includes((p.y|0)*W+(p.x|0))))}return}
 const area=(RG[2]-RG[0]+1)*(RG[3]-RG[1]+1)/4800,n=Math.round((w-1)*6*cl(area,.25,3.5)*(.75+.5*r())),dR=distTo(road),dW=distTo(wet),dL=distTo(lip),km=keepMask(),made=[];
 for(let k=0;k<n;k++){const R=(o&&o.R||2.3)+2.1*r(),rv=R*(.62+.3*r()),an=r()*3.14,ca=Math.cos(an),sa=Math.sin(an);let b=null;for(let q=0;q<70;q++){const x=RG[0]+2+r()*(RG[2]-RG[0]-3),y=RG[1]+2+r()*(RG[3]-RG[1]-3),i=(y|0)*W+(x|0);if(!inReg(x|0,y|0)||t[i]>=3||km[i]||S.l[i]||L.no&&L.no[i]||dR[i]<R+1||dW[i]<R+2.5||dL[i]<R+.6||Math.hypot(x-g.x,y-g.y)<g.r+R+3||made.some(m=>Math.hypot(m[0]-x,m[1]-y)<m[2]+R+4))continue;const c=e[i]+2*r();if(!b||c<b[0])b=[c,x,y]}
  if(!b)continue;const [,cx,cy]=b,C=[];made.push([cx,cy,R]);let lo=99;for(let y=Math.floor(cy-R-2);y<=cy+R+2;y++)for(let x=Math.floor(cx-R-2);x<=cx+R+2;x++){if(x<1||y<1||x>=W-1||y>=H-1||!inReg(x,y))continue;const i=y*W+x,X=x+.5-cx,Y=y+.5-cy,d=Math.hypot((X*ca+Y*sa)/R,(-X*sa+Y*ca)/rv)+(vn(x*.3,y*.3,sd+798)-.5)*.6;if(d<1.55&&t[i]<3&&!S.f[i]&&!S.l[i]&&!km[i]){C.push([i,d]);if(d<1)lo=Math.min(lo,e[i])}}
  const lv=lo-1,dry=lv>wmax(),ice=F.k==='snow',own=new Set(C.filter(c=>c[1]<1).map(c=>c[0]));PR=PR.filter(p=>!p.g||p.bid||!own.has((p.y|0)*W+(p.x|0)));for(const [i,d] of C){if(d<1){S.c[i]&=~16;if(ice&&!dry){t[i]=0;e[i]=lv;S.r[i]=6}else if(dry){t[i]=1;e[i]=lo;S.r[i]=3}else{t[i]=3;e[i]=lv;S.r[i]=0}}else{e[i]=Math.min(e[i],lo+Math.round((d-1)*3.4));if(!ice&&S.r[i]!==4){const v=vn((i%W)*.25,(i/W|0)*.25,sd+799);S.r[i]=v>.58?7:v>.4?3:S.r[i]}}}}}
function land(RG,sd,set){const L=LAY,{e,t}=S,F=LSET[set]||LSET.open,N=W*H,tk=tierK(),rw=RG[2]-RG[0]+1,rh=RG[3]-RG[1]+1,big=Math.sqrt(rw*rh/4800),R_=k=>rngOf(sd,'land:'+k),
  cnt=(n,r)=>{const v=n*(.55+.45*tk)*cl(big*big,.2,3.5)*(.75+.5*r());return Math.floor(v+r())},
  // the ground round a castle was levelled for it, but only the part up to the moat's far bank is its own
  km=(()=>{const m=keepMask();if(L.cs)for(const i of L.cs.apron)m[i]=0;return m})(),road=new Uint8Array(N),wet=new Uint8Array(N),used=new Uint8Array(N),bad=i=>S.l[i]||S.f[i]||t[i]>=4||km[i]||!inReg(i%W,i/W|0),
  at=(x,y)=>x>=0&&y>=0&&x<W&&y<H?(y|0)*W+(x|0):-1,put=(r,o)=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},
  free=(x,y,R)=>!PR.some(p=>Math.abs(p.x-x)<4&&Math.abs(p.y-y)<4&&Math.hypot(p.x-x,p.y-y)<R+propR(p)*.8);
 for(let i=0;i<N;i++){if(S.c[i]&48)road[i]=1;if(t[i]===3||(F.k==='snow'&&S.r[i]===6))wet[i]=1}
 if(F.nl)L.logs=99;// (nothing grows here that would leave a log)
 // what the main feature covers; with nothing kept, its middle
 let any=0;for(let i=0;i<N;i++)any|=km[i];const core=L.core||(L.cs?(()=>{const m=new Uint8Array(N);for(const i of L.cs.own)m[i]=1;return m})():any?km:new Uint8Array(N));if(!any&&!L.core)core[at(L.cx,L.cy)]=1;
 const lips=L.steep?(()=>{const m=new Uint8Array(N);for(let i=0;i<N;i++){const x=i%W;if(x<W-1&&Math.abs(e[i+1]-e[i])>=CLF)m[i]=m[i+1]=1;if(i+W<N&&Math.abs(e[i+W]-e[i])>=CLF)m[i]=m[i+W]=1}return distTo(m)})():null,dH=distTo(core),dR=distTo(road),dB=L.no?distTo(L.no.map(v=>v>1)):null,spot=(r,ok,score)=>{let b=null;for(let k=0;k<60;k++){const x=RG[0]+1+r()*(rw-2),y=RG[1]+1+r()*(rh-2),i=at(x,y);if(i<0||bad(i)||!ok(x,y,i))continue;const s=score?score(x,y,i):r();if(!b||s>b[0])b=[s,x,y]}return b?[b[1],b[2]]:null};
 // ---- a stream feeds the moat and drains it, from high ground to low, with a gravel ford where a path would cross
 const cs=L.cs;if(cs&&cs.wet&&cs.gate){const r=R_('stream'),ga=Math.atan2(cs.gate.dy,cs.gate.dx),sg=r()<.5?-1:1;if(r()<.85)for(const [k,off] of [[0,1.1+.5*r()],[1,2.1+.7*r()]]){if(k&&r()<.35)break;const an=ga+(k?-1:1)*sg*off,goal=rimCell(RG,an),pts=[];
    // from the moat outward: down the gentlest line toward the rim, swinging as it goes
    let x=L.cx,y=L.cy;while(at(x,y)>=0&&(core[at(x,y)]||dH[at(x,y)]<.5)){x+=Math.cos(an)*.4;y+=Math.sin(an)*.4}for(let q=0;q<40&&at(x,y)>=0&&t[at(x,y)]!==3&&!cs.solid[at(x,y)];q++){x-=Math.cos(an)*.4;y-=Math.sin(an)*.4}if(t[at(x,y)]!==3)continue;
    for(let j=0;j<400;j++){const i=at(x,y);if(i<0||!inReg(x|0,y|0))break;pts.push([x,y]);const gx=goal%W+.5-x,gy=(goal/W|0)+.5-y,gl=Math.hypot(gx,gy);if(gl<1){for(let q=0;q<4;q++)pts.push([x+=gx/gl*.5,y+=gy/gl*.5]);break}const a=Math.atan2(gy,gx)+(vn(j*.045,k*7+3,sd+771)-.5)*2.3*cl(gl/10,0,1);x+=Math.cos(a)*.5;y+=Math.sin(a)*.5}
    if(pts.length<16)continue;let lv=Math.min(wmax(),0),fl=0;const fd=Math.floor(pts.length*(.35+.2*r()));pts.forEach(([px,py],j)=>{const w=.8+.35*vn(j*.08,k,sd+772);for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const X=(px|0)+dx,Y=(py|0)+dy,i=at(X,Y),d=Math.hypot(X+.5-px,Y+.5-py);if(i<0||S.l[i]||S.f[i]||!inReg(X,Y)||t[i]===3||cs.solid[i])continue;
      if(d<w){const rd=road[i];if(rd){S.f[i]=1;t[i]=1;S.r[i]=0;continue}if(Math.abs(j-fd)<3){t[i]=1;S.r[i]=1;e[i]=Math.min(e[i],lv+1);S.c[i]|=16;fl=1}else{t[i]=3;S.r[i]=0;e[i]=Math.min(lv,e[i]-1);wet[i]=1}used[i]=1}
      else if(d<w+1.6&&e[i]>lv+2)e[i]=lv+2}});
    PR=PR.filter(p=>!(p.g&&at(p.x,p.y)>=0&&wet[at(p.x,p.y)]&&!p.bid));
    // alders and reeds along the banks, in stretches
    for(let j=8;j<pts.length;j+=2){if(vn(j*.05,k*5+2,sd+773)<.42||Math.abs(j-fd)<6)continue;for(const s of [-1,1]){const a=r()*6.283,d=1.5+r()*1.1,[px,py]=pts[j],[qx,qy]=pts[Math.min(pts.length-1,j+1)],l=Math.hypot(qx-px,qy-py)||1,x=px-(qy-py)/l*s*d,y=py+(qx-px)/l*s*d,i=at(x,y);if(i<0||bad(i)||t[i]===3||road[i]||r()<.45)continue;if(r()<.4){if(!S.r[i])S.r[i]=7}else if(dH[i]>3.5&&free(x,y,.75))put(r,{x,y,t:r()<.4?'t':'b',s:.7+.4*r(),a})}}}}
 // nobody cuts the moat's far bank: reeds and a willow here and there, in stretches
 if(cs&&cs.wet){const r=R_('banks'),A=cs.apron;for(const i of A){const x=i%W,y=i/W|0;if(t[i]>=3||S.f[i]||S.l[i]||S.r[i]||road[i]||!D.some(([a,b])=>{const X=x+a,Y=y+b;return X>=0&&Y>=0&&X<W&&Y<H&&t[Y*W+X]===3}))continue;const v=vn(x*.17,y*.17,sd+774);if(v>.5)S.r[i]=7;else if(v<.4&&r()<.12&&free(x+.5,y+.5,.6))put(r,{x:x+.5,y:y+.5,t:r()<.35?'t':'b',s:.8+.3*r()})}}
 const dW=distTo(wet);
 // ---- ridges of rock: a steep face on one side and a long slope up the other, all leaning the same way
 // (off: keep them whole, clear of everything the scene laid)
 const crags=[],dk=F.off?distTo(km):null;{const r=R_('crags'),lean=r()*6.283,n=Math.max(F.crag?1:0,cnt(F.crag,r))+(F.wl&&tk>1?2:0)+(L.ev?2:0),h=cl(hgt(4),2,12);for(let k=0;k<n;k++){const hl=3.2+3.2*r(),fw=1.6+1.2*r(),sl=Math.max(4,h*.62),an=lean+(r()-.5)*.5,ux=Math.cos(an),uy=Math.sin(an);
   const p=spot(r,(x,y,i)=>dH[i]>fw+sl*.55+1.5&&dR[i]>3.4&&dW[i]>3.5&&!(lips&&lips[i]<hl*.7+2)&&!(dk&&dk[i]<hl+1.5)&&crags.every(c=>Math.hypot(c.x-x,c.y-y)>c.hl+hl+5)&&x-RG[0]>2&&y-RG[1]>2&&RG[2]-x>2&&RG[3]-y>2,(x,y,i)=>r()*6-(L.ev?0:Math.abs(dH[i]-(k%2?14:9))*.5));if(!p)continue;const [cx,cy]=p,c={x:cx,y:cy,hl,ux,uy,fw,sl,h,c:[]};crags.push(c);
   // u: out over the face, v: along the ridge
   const ext=Math.ceil(hl+sl+3),bs=[];for(let y=Math.floor(cy-ext);y<=cy+ext;y++)for(let x=Math.floor(cx-ext);x<=cx+ext;x++){const i=at(x,y);if(i<0||bad(i)||t[i]===3)continue;const X=x+.5-cx,Y=y+.5-cy,u=X*ux+Y*uy,v=-X*uy+Y*ux,wb=(vn(x*.35,y*.35,sd+775+k)-.5)*1.5,q=Math.abs(v+wb)/hl;if(q>=1.25||u>fw+wb||u<-sl-fw)continue;
     const end=sm(1.25,.72,q),up=u+wb<-fw?cl(1+(u+wb+fw)/sl,0,1):1,rise=Math.round(h*Math.min(up,end));if(rise>0&&dR[i]>1.5&&dH[i]>1)bs.push([i,rise,u-wb,q])}
   for(const [i,rise,u,q] of bs){e[i]=cl(e[i]+rise,-8,24);S.r[i]=0;used[i]=1;c.c.push(i);if(rise>=h-1&&hash(i,4,sd+776)<.35&&u>fw-1.4)t[i]=2;const b=S.b[i];if(!b&&rise>=h-1&&hash(i,5,sd+777)<.0)S.b[i]=3}
   // fallen stone at the foot of the face, thickest below its middle; a few blocks and a wind-bent tree on top
   for(let j=0;j<4+Math.floor(hl);j++){const v=(r()+r()-1)*hl*1.1,u=fw+.8+r()*r()*3,x=cx+ux*u-uy*v,y=cy+uy*u+ux*v,i=at(x,y);if(i<0||bad(i)||t[i]===3||road[i])continue;if(r()<.62){if(free(x,y,.35))put(r,{x,y,t:'r',s:.5+.75*r()})}for(const [dx,dy] of [[0,0],...D]){const j2=at(x+dx,y+dy);if(j2>=0&&!bad(j2)&&t[j2]<3&&!road[j2]&&r()<.55)S.r[j2]=1}}
   for(let j=0;j<2+Math.floor(r()*2);j++){const v=(r()-.5)*1.5*hl,u=fw-1.1-r()*1.2,x=cx+ux*u-uy*v,y=cy+uy*u+ux*v,i=at(x,y);if(i<0||bad(i)||!free(x,y,.4))continue;put(r,{x,y,t:j===0&&r()<.6?F.tree:'r',s:.7+.45*r()})}}}
 // ---- fields and a croft beside the road, within reach of the main feature
 const fields=[];{const r=R_('fields'),n=cnt(F.field,r);let cot=r()<F.croft*(tierN()>1?1:.5);
  const lay=(w,h,x,y,m)=>{for(let Y=y-m;Y<y+h+m;Y++)for(let X=x-m;X<x+w+m;X++){const i=at(X,Y);if(i<0||X<RG[0]+1||Y<RG[1]+1||X>=RG[2]||Y>=RG[3]||bad(i)||t[i]===3||road[i]||used[i])return false}return true},
   flat=(w,h,x,y)=>{let a=99,b=-99;for(let Y=y;Y<y+h;Y++)for(let X=x;X<x+w;X++){const v=e[Y*W+X];a=Math.min(a,v);b=Math.max(b,v)}return b-a<=2};
  for(let k=0;k<n+(cot?1:0);k++){const ct=cot&&k===0,w=ct?4:6+Math.floor(r()*6),h=ct?3:5+Math.floor(r()*4);let b=null;for(let q=0;q<160;q++){const x=RG[0]+2+Math.floor(r()*(rw-w-3)),y=RG[1]+2+Math.floor(r()*(rh-h-3)),i=at(x+w/2,y+h/2);if(i<0||dH[i]<(ct?8:6)||dR[i]>w*.5+7||!lay(w,h,x,y,1)||!flat(w,h,x,y))continue;const s=-dR[i]*1.2-Math.abs(dH[i]-13)*.35+(fields.length?-.3*Math.min(...fields.map(f=>Math.hypot(f.x-x,f.y-y))):0)+2*r();if(!b||s>b[0])b=[s,x,y]}
   if(!b)continue;const [,x,y]=b,ty=ct?'croft':['crop','crop','grass','fallow'][Math.floor(r()*4)];let sum=0;for(let Y=y;Y<y+h;Y++)for(let X=x;X<x+w;X++)sum+=e[Y*W+X];const lv=Math.round(sum/w/h);fields.push({x,y,w,h,ty});
   for(let Y=y;Y<y+h;Y++)for(let X=x;X<x+w;X++){const i=Y*W+X;used[i]=1;S.r[i]=0;if(ct){e[i]=lv;km[i]=1;GEN.keep=GEN.keep||[];GEN.keep.push(i)}else{if(ty==='crop')S.r[i]=11;else if(ty==='grass'){if(vn(X*.3,Y*.3,sd+778)>.3)S.r[i]=2}else{t[i]=1}}}
   PR=PR.filter(p=>!(p.g&&!p.bid&&p.x>=x-.5&&p.x<x+w+.5&&p.y>=y-.5&&p.y<y+h+.5));
   // the side nearest the road has the door or the gateway
   let sd_=0,bd=99;[[x+w/2,y-1],[x+w,y+h/2],[x+w/2,y+h],[x-1,y+h/2]].forEach(([a,c],s)=>{const i=at(a,c);if(i>=0&&dR[i]<bd){bd=dR[i];sd_=s}});
   if(ct){const hs=bAddG({k:'cottage',x0:x,y0:y,x1:x+w-1,y1:y+h-1,door:sd_,sd:(r()*1e6)|0});if(hs.out)footpath(hs.out[0],hs.out[1],RG,sd+779);
     // a hayrick, a woodpile against the gable, a cart in the lane
     for(const [ty2,s] of [['Y',.85],['Y',.7],['C',.85],['l',.8],['B',.8]])for(let q=0;q<14;q++){const a=r()*6.283,d=2.6+r()*2.6,px=x+w/2+Math.cos(a)*(d+w*.35),py=y+h/2+Math.sin(a)*(d+h*.35),i=at(px,py);if(i<0||bad(i)||road[i]||t[i]===3||(S.c[i]&16)||!free(px,py,.7))continue;used[i]=1;if(ty2==='l')put(r,{x:px-1,y:py,x1:px+1,y1:py,t:'l',s:.75});else put(r,{x:px,y:py,t:ty2,s,a:ty2==='C'?Math.floor(r()*4)*1.571+.2*r():r()*6.283});break}
     continue}
   const bd_=['hedge','fence','stone'][Math.floor(r()*3)],ed=[];for(let X=x;X<x+w;X++){ed.push(['h',X,y,0]);ed.push(['h',X,y+h,2])}for(let Y=y;Y<y+h;Y++){ed.push(['v',x,Y,3]);ed.push(['v',x+w,Y,1])}
   const gp=Math.floor((sd_%2?h:w)*(.3+.4*r()));for(const [d,X,Y,s] of ed){const u=d==='h'?X-x:Y-y;if(s===sd_&&Math.abs(u-gp)<1)continue;if(bd_==='hedge'){if(r()<.09)continue;put(r,{x:X+(d==='h'?.5:0)+(r()-.5)*.2,y:Y+(d==='h'?0:.5)+(r()-.5)*.2,t:r()<.07?'t':'b',s:1.1+.35*r()})}else if(bd_==='fence'){if(r()>.06)(d==='h'?genHW:genVW)(X,Y,130)}else if(r()>.08)(d==='h'?genHW:genVW)(X,Y,r()<.2?67:3)}
   if(ty==='fallow'||ty==='grass')for(let q=0;q<2;q++){const px=x+1+r()*(w-2),py=y+1+r()*(h-2);if(free(px,py,.8))put(r,{x:px,y:py,t:'Y',s:.7+.25*r()})}}}
 // ---- siege works facing the breach: a bank with hurdles along it, and the stones that did not hit the wall
 if(cs&&cs.breach){const r=R_('siege'),b=cs.breach;if(r()<.8){for(let j=0;j<5;j++){const d=1.5+r()*7,o=(r()-.5)*6,x=b.x+b.nx*d-b.ny*o,y=b.y+b.ny*d+b.nx*o,i=at(x,y);if(i>=0&&!S.l[i]&&!S.f[i]&&t[i]<3&&!road[i]&&!cs.solid[i]&&free(x,y,.5))put(r,{x,y,t:'r',s:.55+.35*r()})}
   let best=null;for(let d=17;d>=10&&!best;d--)for(const o of [0,3,-3,6,-6]){const x=b.x+b.nx*d-b.ny*o,y=b.y+b.ny*d+b.nx*o;let ok=1;for(let v=-5;v<=5&&ok;v++)for(let u=-1;u<3;u++){const i=at(x+b.nx*u-b.ny*v,y+b.ny*u+b.nx*v);if(i<0||bad(i)||t[i]===3||road[i]||used[i])ok=0}if(ok){best=[x,y];break}}
   if(best){const [x,y]=best;for(let v=-5;v<=5;v+=.5)for(let u=-.2;u<1.4;u+=.5){const bow=Math.abs(v)*.12*Math.abs(v)*.4,i=at(x+b.nx*(u-bow)-b.ny*v,y+b.ny*(u-bow)+b.nx*v);if(i>=0&&!used[i]&&Math.abs(v)>.8*(v<0?0:1)){e[i]=cl(e[i]+2,-8,24);t[i]=1;S.r[i]=0;used[i]=1}}
     const a=Math.atan2(b.ny,b.nx);for(const v of [-3.8,-.9,2.4,4.6]){if(r()<.2)continue;const bow=Math.abs(v)*.048*Math.abs(v),px=x-b.nx*(.75+bow)-b.ny*v,py=y-b.ny*(.75+bow)+b.nx*v;if(free(px,py,.6))put(r,{x:px,y:py,t:'V',s:.9,a:a+Math.PI/2+(r()-.5)*.25})}
     for(const [ty,u,v,s] of [['X',2.6,-3,.9],['X',3.3,-2.2,.75],['B',2.7,-1.8,.8],['C',4.4,2.4,.9],['F',4.2,-.4,.7]]){const px=x+b.nx*u-b.ny*v,py=y+b.ny*u+b.nx*v,i=at(px,py);if(i>=0&&!bad(i)&&t[i]<3&&!road[i]&&r()<.85&&free(px,py,.6))put(r,{x:px,y:py,t:ty,s,a:a+(r()-.5)})}
     sDiskU(x+b.nx*3,y+b.ny*3,3.5,i=>used[i]=1)}}}
 function sDiskU(x,y,R,f){for(let Y=Math.floor(y-R);Y<=y+R;Y++)for(let X=Math.floor(x-R);X<=x+R;X++){const i=at(X,Y);if(i>=0&&Math.hypot(X+.5-x,Y+.5-y)<R)f(i)}}
 // ---- woods: out beyond the ground kept clear round the main feature; stumps and felled trunks on the side toward it
 const woods=[],tree=(r,x,y,R,s)=>{const i=at(x,y);if(i<0||bad(i)||t[i]===3||road[i]||dR[i]<1.3||used[i]||!free(x,y,R))return false;put(r,{x,y,t:F.tree,s});return true};
 {const r=R_('woods'),n=Math.max(F.wood?2:0,cnt(F.wood,r));for(let k=0;k<n;k++){const Rx=5+5*r(),Ry=Rx*(.55+.35*r()),an=r()*3.14,ca=Math.cos(an),sa=Math.sin(an),p=spot(r,(x,y,i)=>dH[i]>F.clear+3&&woods.every(w=>Math.hypot(w.x-x,w.y-y)>w.R+Rx+2)&&!used[i],(x,y,i)=>(L.ev?0:Math.min(dH[i],22)*.25)+4*r()-(dR[i]<3?3:0));if(!p)continue;const [cx,cy]=p;woods.push({x:cx,y:cy,R:Rx});
   const q=(x,y)=>{const X=x-cx,Y=y-cy;return Math.hypot((X*ca+Y*sa)/Rx,(-X*sa+Y*ca)/Ry)+(vn(x*.22,y*.22,sd+781+k)-.5)*.75},tox=L.cx-cx,toy=L.cy-cy,tl=Math.hypot(tox,toy)||1;
   for(let j=0,m=Math.round(Rx*Ry*1.5);j<m*2;j++){const a=r()*6.283,d=Math.sqrt(r())*1.25,x=cx+Math.cos(a)*d*Rx*ca-Math.sin(a)*d*Ry*sa,y=cy+Math.cos(a)*d*Rx*sa+Math.sin(a)*d*Ry*ca,i=at(x,y),v=q(x,y);if(i<0||v>1||dH[i]<F.clear)continue;tree(r,x,y,v<.6?.62:.72,.85+.5*r()*(1.2-v*.5))}
   for(let y=Math.floor(cy-Rx-1);y<=cy+Rx+1;y++)for(let x=Math.floor(cx-Rx-1);x<=cx+Rx+1;x++){const i=at(x,y);if(i<0||bad(i)||t[i]===3||road[i]||used[i]||S.r[i]||dH[i]<F.clear-1)continue;const v=q(x+.5,y+.5);if(v<.95&&vn(x*.33,y*.33,sd+785)*dK()>.5)S.r[i]=4}
   // the edge: bushes, and on the side toward the main feature stumps and a trunk or two waiting to be hauled
   for(let j=0;j<Rx*2.4;j++){const a=r()*6.283,x=cx+Math.cos(a)*Rx*1.05*ca-Math.sin(a)*Ry*1.05*sa,y=cy+Math.cos(a)*Rx*1.05*sa+Math.sin(a)*Ry*1.05*ca,i=at(x,y);if(i<0||bad(i)||t[i]===3||road[i]||used[i]||dH[i]<3)continue;const f=((x-cx)*tox+(y-cy)*toy)/tl>Rx*.35&&k%2===0;if(!free(x,y,.6))continue;put(r,{x,y,t:f?'s':r()<.8?'b':'h',s:f?.6+.25*r():.8+.4*r()})}
   if(k%2===0)for(let j=0;j<2;j++){const v=(r()-.5)*Ry*1.4,u=Rx*1.05+1.5+r()*2,x=cx+tox/tl*u-toy/tl*v,y=cy+toy/tl*u+tox/tl*v,i=at(x,y),a=r()*3.14,l=1+.6*r();if(i<0||bad(i)||t[i]===3||road[i]||used[i]||dH[i]<3||!free(x,y,1.1))continue;put(r,{x:x-Math.cos(a)*l,y:y-Math.sin(a)*l,x1:x+Math.cos(a)*l,y1:y+Math.sin(a)*l,t:'l',s:.85})}}}
 // ---- along the road: something every so often that travellers left or use
 {const r=R_('road');for(let k=0,j=0;k<40&&j<1+Math.round(tk);k++){const p=spot(r,(x,y,i)=>dR[i]>1.3&&dR[i]<2.6&&dH[i]>5&&!used[i]&&t[i]<3);if(!p)break;const [x,y]=p;if(!free(x,y,1.1))continue;j++;let ty=['C','r','b','X'][Math.floor(r()*4)];if(L.steep&&ty==='C'){if(L.cart)ty='r';L.cart=1}if(F.k&&ty==='b')ty='r';put(r,{x,y,t:ty,s:ty==='C'?.9:ty==='X'?.8:1.1,a:r()*6.283});if(ty==='X'||ty==='C')put(r,{x:x+.9,y:y+.5,t:'B',s:.75,a:r()*6});else if(ty==='b')for(let q=1;q<4;q++)if(free(x+q*.8,y+(r()-.5)*.6,.3))put(r,{x:x+q*.8,y:y+(r()-.5)*.6,t:'b',s:.9+.3*r()})}}
 // ---- Low, in the wild: whole patches of the small stuff left out (the ways in are looked after below)
 if(F.wl&&tierN()===1){const hv=(x,y)=>vn(x*.085,y*.085,sd+795)>.52&&dH[at(x,y)]>5;PR=PR.filter(p=>!p.g||p.bid||p.x1==null&&!'rbshk'.includes(p.t)||at(p.x,p.y)<0||!hv(p.x,p.y));for(let i=0;i<N;i++)if([1,4,5,8,9,10].includes(S.r[i])&&!S.l[i]&&hv(i%W,i/W|0)&&S.b[i]!==6)S.r[i]=0}
 // ---- Set piece, in the wild: pickets where those who hold the place would fall back to, a barrier, their fire, a few goods
 if(F.wl&&tk>1){const r=R_('posts'),P=[];for(let k=0;k<Math.round(3*cl(big,.6,1.8));k++){const p=spot(r,(x,y,i)=>dR[i]>2&&dR[i]<6&&t[i]<3&&!used[i]&&!(lips&&lips[i]<2)&&zd(x,y)>.5&&zd(x,y)<.86&&P.every(q=>Math.hypot(q[0]-x,q[1]-y)>16)&&free(x,y,1.6));if(!p)break;P.push(p);const [x,y]=p,a=Math.atan2(y-L.cy,x-L.cx),c=Math.cos(a),z=Math.sin(a);for(const [ty,u,v,q] of [['V',1.5,-1.1,.9],['V',1.2,1.9,.9],['F',-.8,.3,.7],['X',-1.3,-1.5,.8],['B',-1.9,1.1,.75],['X',-.4,-2.2,.7]]){const X=x+c*u-z*v,Y=y+z*u+c*v,i=at(X,Y);if(i<0||bad(i)||t[i]===3||road[i]||!free(X,Y,.4))continue;put(r,{x:X,y:Y,t:ty,s:q,a:ty==='V'?a+Math.PI/2+(r()-.5)*.2:r()*6.283})}}}
 // ---- walk the ways in; where one crosses a long bare stretch, grow or leave there what suits the spot
 // (in a settlement that is everything but its houses, yards, streets and works)
 const no=L.no?i=>L.no[i]||S.l[i]||S.f[i]||t[i]>=4||!inReg(i%W,i/W|0):L.steep?i=>bad(i)&&(S.b[i]!==6||S.l[i]||S.f[i]||t[i]>=4||!inReg(i%W,i/W|0)):bad,fill=(r,x,y)=>{const i=at(x,y);if(i<0)return;const nc=Math.min(99,...crags.map(c=>Math.hypot(c.x-x,c.y-y)-c.hl)),nw=Math.min(99,...woods.map(w=>Math.hypot(w.x-x,w.y-y)-w.R)),pr=(o,R)=>{const j=at(o.x,o.y);if(j<0||no(j)||t[j]===3||road[j]||used[j]||!free(o.x,o.y,R)||o.x1!=null&&L.no&&no(at(o.x1,o.y1)))return;put(r,o)};
   const patch=(R,g,p)=>{for(let Y=Math.floor(y-R-1);Y<=y+R+1;Y++)for(let X=Math.floor(x-R*1.5-1);X<=x+R*1.5+1;X++){const j=at(X,Y);if(j<0||no(j)||t[j]===3||road[j]||used[j]||S.r[j])continue;if(Math.hypot((X+.5-x)/1.4,Y+.5-y)<R*(.65+.7*vn(X*.4,Y*.4,sd+787))&&r()<p)S.r[j]=g}};
   // on a beach: rock come down from the cliff, or what the sea has thrown up
   if(S.b[i]===6&&L.steep){const ty=r();if(ty<.62)for(let k=0;k<4;k++)pr({x:x+(r()+r()-1)*2,y:y+(r()+r()-1)*1.7,t:'r',s:.7+.7*r()},.35);else{const a=r()*3.14,l=1.1+.8*r();pr({x:x-Math.cos(a)*l,y:y-Math.sin(a)*l,x1:x+Math.cos(a)*l,y1:y+Math.sin(a)*l,t:'l',s:.8},.4);pr({x:x+Math.cos(a+1)*1.4,y:y+Math.sin(a+1)*1.4,t:'r',s:.9},.3);if(r()<.4)pr({x:x-Math.cos(a+1)*1.3,y:y-Math.sin(a+1)*1.3,t:r()<.5?'B':'X',s:.75,a:r()*6},.3)}return}
   if(dW[i]<3.2){patch(2,7,.75);pr({x:x+r()-.5,y:y+r()-.5,t:'b',s:1},.4);return}
   if(L.no&&dB[i]<3){const ty=r();if(ty<.3)pr({x,y,t:'C',s:.9,a:r()*6.283},.9);else if(ty<.6)for(let k=0;k<3;k++)pr({x,y:y+(k-1)*.5,x1:x+1.7,y1:y+(k-1)*.5,t:'l',s:.85},.1);else{pr({x,y,t:'X',s:.9,a:r()*6},.4);pr({x:x+.9,y:y+.3,t:'B',s:.8},.3);pr({x:x+.2,y:y+.9,t:'X',s:.7,a:r()*6},.3)}return}
   if(F.k&&dR[i]<2.5){const ty=r();if(ty<.16&&!L.cart&&!(F.off&&dH[i]<4)){L.cart=1;pr({x,y,t:'C',s:.9,a:r()*6.283},.9)}else if(ty<.4&&(L.logs=(L.logs||0)+1)<2){const a=r()*3.14,l=1.2+.7*r();pr({x:x-Math.cos(a)*l,y:y-Math.sin(a)*l,x1:x+Math.cos(a)*l,y1:y+Math.sin(a)*l,t:'l',s:.9},.4);pr({x:x+1.3,y:y+.9,t:'b',s:.9},.3)}else if(ty<.55)for(let k=0;k<4;k++)pr({x:x+(r()-.5)*2.4,y:y+(r()-.5)*1.8,t:'b',s:.75+.5*r()},.35);else for(let k=0;k<3;k++)pr({x:x+(r()-.5)*2,y:y+(r()-.5)*1.6,t:'r',s:.75+.6*r()},.35);return}
  if(dR[i]<2.5){const ty=r();if(ty<.45){for(let k=-2;k<3;k++){const a=r();pr({x:x+k*.85,y:y+(a-.5)*.5,t:'b',s:1+.3*r()},.3)}}else if(ty<.75&&!(L.steep&&L.cart)&&!(F.off&&dH[i]<4)){if(L.steep)L.cart=1;pr({x,y,t:'C',s:.9,a:r()*6.283},.9)}else{pr({x,y,t:'r',s:1.15},.5);pr({x:x+1,y:y+.5,t:'b',s:.9},.3)}return}
   if(nc<6){for(let k=0;k<4;k++)pr({x:x+(r()-.5)*3,y:y+(r()-.5)*3,t:'r',s:.55+.7*r()},.35);patch(1.5,1,.5);return}
   if(nw<6){for(let k=0;k<5;k++){const a=r();pr({x:x+(r()-.5)*4,y:y+(r()-.5)*4,t:a<.45?F.tree:a<.85?'b':'s',s:.7+.35*r()},.55)}return}
   // open ground in the snow: a fallen pine with the snow banked against it, stones a drift has formed behind, young firs
  if(F.k==='snow'){const ty=r(),a=r()*3.14;if(ty<.34&&(L.logs=(L.logs||0)+1)<4){const l=1.6+r();pr({x:x-Math.cos(a)*l,y:y-Math.sin(a)*l,x1:x+Math.cos(a)*l,y1:y+Math.sin(a)*l,t:'l',s:1},.4);patch(1.4,9,.6);pr({x:x+Math.cos(a)*(l+1.4),y:y+Math.sin(a)*(l+1.4),t:'s',s:.8},.3)}
    else if(ty<.72){for(let k=0;k<3+r()*2;k++)pr({x:x+(r()-.5)*2.6,y:y+(r()-.5)*2.2,t:'r',s:.8+.6*r()},.35);patch(1.7,9,.5)}else for(let k=0;k<4;k++)pr({x:x+(r()-.5)*3.4,y:y+(r()-.5)*2.8,t:r()<.7?F.tree:'b',s:.75+.4*r()},.6);return}
  // open ground in burnt or dry country: a dead tree fallen among thorns, a knot of boulders, scrub in a hollow
  if(F.k==='dry'){const ty=r(),a=r()*3.14;if(ty<.3&&(L.logs=(L.logs||0)+1)<4){const l=1.3+r();pr({x:x-Math.cos(a)*l,y:y-Math.sin(a)*l,x1:x+Math.cos(a)*l,y1:y+Math.sin(a)*l,t:'l',s:.95},.4);pr({x:x+Math.cos(a)*(l+1.2),y:y+Math.sin(a)*(l+1.2),t:'k',s:.9},.4);patch(1.3,5,.45)}
    else if(ty<.7)for(let k=0;k<4+r()*2;k++)pr({x:x+(r()+r()-1)*2.2,y:y+(r()+r()-1)*1.8,t:'r',s:.7+.8*r()},.35);else{for(let k=0;k<4;k++)pr({x:x+(r()-.5)*3.4,y:y+(r()-.5)*2.6,t:r()<.3?'k':'b',s:.8+.4*r()},.45);patch(1.3,5,.4)}return}
  // open ground: grass left standing in a long swathe, an old hedge bank, a lone tree with a stone under it, or gorse
   const ty=r();if(ty<F.mead){const a=r()*3.14,ca=Math.cos(a),sa=Math.sin(a),A=4+3.5*r(),B=1.5+1.1*r();for(let Y=Math.floor(y-A);Y<=y+A;Y++)for(let X=Math.floor(x-A);X<=x+A;X++){const j=at(X,Y);if(j<0||no(j)||t[j]===3||road[j]||used[j]||S.r[j])continue;const u=(X+.5-x)*ca+(Y+.5-y)*sa,v=-(X+.5-x)*sa+(Y+.5-y)*ca+(vn(u*.25,3,sd+788)-.5)*3;if(Math.hypot(u/A,v/B)<.75+.5*vn(X*.4,Y*.4,sd+787))S.r[j]=2}return}
   if(ty<F.mead+.25){const a=r()*3.14,n=5+Math.floor(r()*5),g=Math.floor(r()*n);let px=x-Math.cos(a)*n*.4,py=y-Math.sin(a)*n*.4;for(let k=0;k<n;k++){if(k!==g)pr({x:px,y:py,t:r()<.12?F.tree:'b',s:.9+.45*r()},.3);const b=a+(vn(k*.3,x,sd+790)-.5)*.9;px+=Math.cos(b)*.85;py+=Math.sin(b)*.85}return}
   if(ty<F.mead+.42){pr({x,y,t:F.tree,s:1.15+.3*r()},.7);pr({x:x+(r()-.5)*2.4,y:y+(r()-.5)*2.4,t:'r',s:.6+.5*r()},.45);if(r()<.5)pr({x:x+(r()-.5)*3,y:y+(r()-.5)*3,t:'b',s:.8},.4);return}
   for(let k=0;k<7;k++)pr({x:x+(r()+r()-1)*2.4,y:y+(r()+r()-1)*1.8,t:'b',s:.75+.5*r()},.42);patch(1.5,5,.6)};
 // ---- Even (Layout): not only along the ways, but wherever a stretch of the map lies bare
 if(L.ev){const r=R_('even'),C=distTo(covMask(),20),st=9.5-1.6*tk;for(let y=RG[1]+3;y<RG[3]-1;y+=st)for(let x=RG[0]+3;x<RG[2]-1;x+=st){const px=x+(r()-.5)*st*.7,py=y+(r()-.5)*st*.7,i=at(px,py);if(i>=0&&C[i]>2.2&&!no(i)&&t[i]!==3&&!road[i])fill(r,px,py)}}
 {const r=R_('ways'),g=L.main||{x:L.cx,y:L.cy,r:L.rc*.5},goal=i=>(!L.no&&!L.steep&&dH[i]<1.5)||Math.hypot(i%W+.5-g.x,(i/W|0)+.5-g.y)<g.r,C=covMask();
  // cover that has come up round square q since C was made
  const upd=q=>{const x0=q%W,y0=q/W|0,on=(x,y)=>{for(let Y=y-1;Y<=y+1;Y++)for(let X=x-1;X<=x+1;X++)if(X>=0&&Y>=0&&X<W&&Y<H)C[Y*W+X]=1};for(let y=Math.max(0,y0-5);y<=Math.min(H-1,y0+5);y++)for(let x=Math.max(0,x0-6);x<=Math.min(W-1,x0+6);x++)if(S.r[y*W+x]===2||S.r[y*W+x]===7)on(x,y);for(let k=n0;k<PR.length;k++)if(PR[k].t!=='s'||PR[k].s>.5)on(PR[k].x|0,PR[k].y|0);n0=PR.length};let n0=PR.length;
  // from where each road and trail comes in, then from ten points round the rim
  // (the path comes back from the goal outward; at a castle some squares inside its gate have gone by already)
  const st=[],rd=[];for(let i=0;i<N;i++){const x=i%W,y=i/W|0;if(road[i]&&(x===RG[0]||y===RG[1]||x===RG[2]||y===RG[3])&&!rd.some(j=>Math.abs(j%W-x)+Math.abs((j/W|0)-y)<4))rd.push(i)}st.push(...rd);for(let k=0;k<10;k++)st.push(rimCell(RG,L.a0+k*.6283+(r()-.5)*.2));
  // in a settlement, a landscape with cliffs or a bone field also the ways out from its middle, each keeping clear of the ones before
  if(L.no||L.steep||L.open){let c=-1,b=1e9;for(let y=-6;y<7;y++)for(let x=-6;x<7;x++){const i=at(g.x+x,g.y+y),d=Math.hypot(x,y);if(i>=0&&t[i]<3&&(L.no?L.no[i]<2:!S.f[i])&&d<b){b=d;c=i}}const dead=new Uint8Array(N),rim=i=>{const x=i%W,y=i/W|0;return x===RG[0]||y===RG[1]||x===RG[2]||y===RG[3]};
   if(c>=0)for(let k=0;k<(L.no&&!L.steep?5:6);k++){const p=walkRoute(c,rim,L.open?1:.85,dead);if(!p)break;st.push(p.path);let hit=0;for(const i of p.path){const x=i%W,y=i/W|0,d=Math.hypot(x+.5-g.x,y+.5-g.y)-g.r;if(d<3||d>18)continue;for(let Y=-4;Y<5;Y++)for(let X=-4;X<5;X++){const j=at(x+X,y+Y);if(j>=0&&X*X+Y*Y<=16&&Math.hypot(x+X+.5-g.x,y+Y+.5-g.y)>g.r){dead[j]=1;hit=1}}}if(!hit)break}}
  for(const s0 of st){const p=s0.length?{path:s0}:walkRoute(s0,goal,.85);if(!p)continue;const P=p.path;let run=L.cs?6:0;for(let j=0;j<P.length;j++){const c0=P[j],d0=j?c0-P[j-1]:0,sd0=Math.abs(d0)===1?W:1;
    // sheltered: cover beside this square and beside the ones to either side of it, so it is no use to step off the path
    if(C[c0]&&C[c0+sd0]!==0&&C[c0-sd0]!==0){run=0;continue}if(++run<11)continue;const j1=Math.max(0,j-4),q=P[j1],j2=P[Math.max(0,j-7)],dx=q%W-j2%W,dy=(q/W|0)-(j2/W|0),l=Math.hypot(dx,dy)||1;
    // beside the way, on whichever side has room; clear of the road itself
    for(const s of r()<.5?[-1,1]:[1,-1]){let o=.7;while(o<3.4&&road[at(q%W+.5-dy/l*s*o,(q/W|0)+.5+dx/l*s*o)])o+=.3;fill(r,q%W+.5-dy/l*s*(o+.2),(q/W|0)+.5+dx/l*s*(o+.2));upd(q);if((C[q]||C[P[j1+1]])&&r()<.6)break}run=2}}}
 // ---- a dusting of small stones and shrubs where the ground is rough
 {const r=R_('dust');for(let k=0;k<rw*rh/170;k++){const p=[RG[0]+r()*rw,RG[1]+r()*rh],i=at(...p);if(i<0||bad(i)||t[i]===3||road[i]||used[i]||vn(p[0]*.12,p[1]*.12,sd+789)<.52||!free(p[0],p[1],.4))continue;PR.push({x:p[0],y:p[1],t:r()<.55?'r':'h',s:.3+.25*r(),sd:(r()*1e6)|0,g:1})}}}
SCF.land=(RG,sd,am,set)=>{moreWater(RG,sd,LSET[set]||LSET.open);land(RG,sd,set)};
