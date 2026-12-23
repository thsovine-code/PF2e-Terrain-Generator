// ===== Wild land, part 1: ford, forest, swamp, oasis, frozen lake =====
// Each has four layouts (LAYOUTS), built with bKit (24i) and the few things wKit adds for open country: a rise with its own
// ways up, ways out to the edge of the map, gravel bars in a river, stepping stones, ice.
function wKit(RG,sd,sc){const Z=bKit(RG,sd,sc),{e,t,K,U,V}=Z,b=Z.b=Z.R_('gear');
 // a point just outside the map from (u,v) toward angle a, and a road or path that wanders out to it
 Z.rim=(u,v,a)=>{const c=Math.cos(a),s=Math.sin(a),q=Math.min(c?((c>0?U:-U)-u)/c:1e9,s?((s>0?V:-V)-v)/s:1e9)+4;return[u+c*q,v+s*q]};
 Z.way=(r,p,a,w,m,o)=>{const e1=Z.rim(p[0],p[1],a),dx=e1[0]-p[0],dy=e1[1]-p[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,am=((o&&o.wig)??.16)*L,pts=[p];if(o&&o.by)pts.push(...o.by);const n=Math.max(2,Math.round(L/11)),z=pts.length-1,p0=pts[z],j0=r()<.5?-1:1;for(let j=1;j<n;j++){const f=j/n,g=j0*(j&1?1:-1)*am*(.35+.65*r())*Math.sin(f*Math.PI);pts.push([p0[0]+(e1[0]-p0[0])*f+nx*g,p0[1]+(e1[1]-p0[1])*f+ny*g])}pts.push(e1);return Z.road(pts,w,m,o)};
 // a rise h high with steep sides and a way up at each angle in ways
 Z.rise=(u,v,ru,rv,an,h,ways,o)=>{o=o||{};const c=[],i0=Z.iu(u,v),z=i0<0?0:Math.max(0,e[i0]);Z.blob(u,v,ru,rv,an,603,(i,d)=>{if(t[i]<3&&!S.f[i]){e[i]=cl(z+h+(d<.42&&h>4?1:0),-8,24);c.push(i);if(o.rock&&vn((i%W)*.3,(i/W|0)*.3,sd+641)>.5)t[i]=2}},o.amp??.4);const l=Math.max(3.5,h*.62);for(const a of ways){const x=Math.cos(a),y=Math.sin(a),ca=Math.cos(an),sa=Math.sin(an),p=x*ca+y*sa,s=-x*sa+y*ca,R=1/Math.hypot(p/ru,s/rv);Z.cut([[u+x*(R+l),v+y*(R+l)],[u+x*R*.92-y,v+y*R*.92+x],[u+x*R*.3,v+y*R*.3]],2,{rough:o.rough??.2})}if(o.n!==0)Z.rocks(b,u,v,o.n||4,Math.min(ru,rv)*.45,1.25);return c};
 // a river's course across the map through (u0,v0): one of four ways of bending
 Z.course=(r,u0,v0,amp,form)=>{const f=form||['bow','ess','slant','kink'][Math.floor(r()*4)],s=r()<.5?-1:1,a=amp*(.6+.4*r()),c=amp*(.6+.4*r()),x=U+7,j=()=>(r()-.5)*amp*.3,q=f==='bow'?[s*a,s*a*.35,s*c*.35,s*c]:f==='ess'?[s*a,s*a*.75,-s*c*.75,-s*c]:f==='slant'?[s*a,s*a*.5,-s*c*.5,-s*c]:[s*a*.2,s*a*.15,s*c*.7,s*c];return[[-x,v0+q[0]],[(u0-x)*.52,v0+q[1]+j()],[u0,v0],[(u0+x)*.52,v0+q[2]+j()],[x,v0+q[3]]]};
 // gravel bars that the river l runs between, from s-a to s+a along it; a line across them (at an angle) can always be walked
 Z.bars=(l,s,a,p)=>{const F=l.F,sk=(b()-.5)*1.2;Z.each((i,u,v,x,y)=>{if(t[i]!==3||S.f[i])return;const o=F.s[i]-s,d=F.d[i];if(Math.abs(o)>a)return;const n=vn(F.s[i]*.28,d*.95,sd+643),z=Math.abs(o-d*sk)<1.15;if(z||n>1-(p||.5)-.12*(1-Math.abs(o)/a)){t[i]=1;S.r[i]=1;e[i]=Math.min(0,e[i]+1);K.push(i)}})};
 // a bridge over the river l near s, where and whichever way it is shortest. f: the way it runs, from a (before) to b
 Z.span=(l,s,w,fl,o)=>{const wet=(u,v)=>{const i=Z.iu(u,v);return i>=0&&t[i]>=3&&!S.f[i]},run=(u,v,du,dv)=>{if(!wet(u,v))return 99;let n=1;for(const g of [-1,1])for(let k=1;k<30&&wet(u+du*k*g,v+dv*k*g);k++)n++;return n};let m=null;for(const d of [0,1,-1,2,-2,3,-3,4,-4,5,-5]){const p=l.pt(s+d,0);for(const [ax,du,dv] of [['u',1,0],['v',0,1]]){const c=run(p[0],p[1],du,dv)+run(p[0]+dv,p[1]+du,du,dv)+Math.abs(d)*.7;if(!m||c<m[0])m=[c,p,ax,du,dv]}}const B=m&&m[0]<60?Z.bridge(...m[1],m[2],w,fl,o):null;if(B)B.f=[m[3],m[4]];return B};
 // flat stones across the river, each a step from the next, the river running between them
 Z.stones=(l,s)=>{const w=l.w(s)+1.2,f=l.tan(s),v=Math.abs(f[2])>=Math.abs(f[3]);let on=1;const[cu,cv]=[f[0],f[1]];for(let d=-Math.ceil(w)-3;d<=w+3;d++){const p=v?[cu+(vn(d*.7,s,sd+644)>.62?1:0),cv+d]:[cu+d,cv+(vn(d*.7,s,sd+644)>.62?1:0)],i=Z.iu(...p);if(i<0||t[i]!==3||S.f[i])continue;if(on){t[i]=2;S.r[i]=0;e[i]=0;K.push(i)}on=!on}};
 // where a river has undercut the ground: a strip along side g of it from s0 to s1 stands h high, straight up from the water
 Z.bluff=(l,g,s0,s1,dp,h)=>{const F=l.F;Z.each((i,u,v,x,y)=>{if(t[i]>=3||S.f[i]||(F.d[i]<0?-1:1)!==g)return;const d=Math.abs(F.d[i]),s=F.s[i];if(s<s0||s>s1)return;const m=(s-s0)/(s1-s0),w=dp*Math.pow(Math.sin(Math.PI*m),.55)*(1+.3*(vn(x*.16,y*.16,sd+645)-.5));if(d<w){e[i]=cl(h+Math.round(fbm(x/14,y/14,sd+6)*1.4),-8,24);S.r[i]=0}})};
 Z.icy=(i,h)=>{e[i]=h;t[i]=0;S.r[i]=6;S.b[i]=0;S.g[i]&=~1024;K.push(i)};
 // a stack of felled trunks along angle a
 Z.stack=(u,v,a,n,s)=>{const c=Math.cos(a),q=Math.sin(a),h=1.5*(s||1);if(!Z.free(u,v,1.2))return;for(let j=0;j<n;j++){const o=(j-(n-1)/2)*.52,f=(b()-.5)*.5;Z.put(b,u-q*o-c*(h+f),v+c*o-q*(h+f),{t:'l',du:c*h*2,dv:q*h*2,s:.85})}};
 Z.stones2=(u,v,n,R,s)=>Z.rocks(b,u,v,n,R,s);
 return Z}
const HP=Math.PI/2;
// River ford
//   bridge  a road over a timber bridge, a gravel ford on one side of it, stepping stones on the other, a bluff above the far end
//   braid   a wide stony bed with the river split into threads, an island standing in the middle
//   bend    the river turns hard against a high bank; a low beach lies inside the turn, the ford between them
//   meet    two streams run together; the point between them can be reached over either, or from below where they meet
LAYOUTS.ford=['bridge','braid','bend','meet'];
SCF.ford=(RG,sd,am)=>{const Z=wKit(RG,sd,'ford'),kind=layOf('ford'),r=Z.R_('plan'),{U,V,k,e,t,K,b}=Z,q=cl(k,.6,1.15),wd=Z.R_('wood'),fs=cl(hgt(4),3,10),T=tierN(),u0=(r()-.5)*U*.34,v0=(r()-.5)*V*.22,g=r()<.5?-1:1,o=r()<.5?-1:1;
 // willows and alders along the banks in stretches, woods further off
 const green=(l,far)=>{const F=l.F;Z.wood(wd,(u,v,i)=>{const p=l.q(u,v),d=Math.abs(p[1])-l.w(p[0]);return d<1?0:d<4?(vn(p[0]*.1,p[1]>0?3:8,sd+646)>.56?.55:0):d>(far||9)?.8*sm(.44,.6,vn(u*.075,v*.075,sd+647)):0},{st:1.5});Z.each((i,u,v,x,y)=>{if(t[i]>1||S.f[i]||S.r[i]||S.c[i]&48)return;const d=Math.abs(F.d[i])-l.w(F.s[i]);if(d<2.2&&e[i]<3&&vn(F.s[i]*.13,F.d[i]>0?5:11,sd+648)>.58)S.r[i]=7})};
 // a cart, a barrier and goods where the crossing is held
 const post=(p,du,dv)=>{const at=(a,c)=>[p[0]+du*a-dv*c,p[1]+dv*a+du*c];let z=at(2.4,-1.9);if(Z.free(...z,.8))Z.put(b,...z,{t:'V',s:.95,a:Z.ang(-dv,du)});z=at(3,2.1);if(Z.free(...z,.8))Z.put(b,...z,{t:'V',s:.9,a:Z.ang(-dv,du)+.3});Z.gear(b,...at(5,3.6),[['C',0,0,.95],['X',2.2,.6,.8],['B',1.8,-1,.75]])};
 Z.ground(2.4);
 if(kind==='bridge'){const l=Z.stream(Z.course(r,u0,v0,V*.5),2*q+.5),s0=l.q(u0,v0)[0],B=Z.bridge(u0,v0,'v',2,1),A=B?(g*(B.b[1]-B.a[1])>0?[B.a,B.b]:[B.b,B.a]):[[u0,v0-g*4],[u0,v0+g*4]],h=B?B.h:1,sf=s0+o*(13+3*r())*q,ss=s0-o*(12+3*r())*q,side=l.q(...A[1])[1]>0?1:-1,at=(s,d)=>l.pt(s,d*side);
  Z.way(r,A[1],g*(HP+(r()-.5)*.9),2,'d',{h0:h,by:[[A[1][0],A[1][1]+g*3]]});Z.way(r,A[0],-g*(HP+(r()-.5)*.9),2,'d',{h0:h,by:[[A[0][0],A[0][1]-g*3]]});
  // the bluff stands over the far bank between the bridge and the ford; the way up from the road is the short one
  const kn=at(s0+o*7.2*q,(l.w(s0)+5.6*q)),ax=Math.atan2(...(z=>[z[3],z[2]])(l.tan(s0+o*7*q)));Z.rise(...kn,(4.8+r())*q,(3.8+.7*r())*q,ax,fs,[Math.atan2(A[1][1]+g*4-kn[1],A[1][0]-kn[0]),ax+(o*Math.cos(ax)>0?.35:Math.PI-.35)],{rock:1});
  Z.bars(l,sf,3.1*q,.36);Z.road([[A[0][0]+(r()-.5)*2,A[0][1]-g*9*q],at(sf-o*2,-(l.w(sf)+5)),at(sf,-(l.w(sf)+1)),at(sf,0),at(sf,l.w(sf)+1),at(sf+o*2,l.w(sf)+7*q),[A[1][0],A[1][1]+g*13*q]],2,'t',{ford:1,cut:1});
  Z.stones(l,ss);Z.road([[A[0][0],A[0][1]-g*6*q],at(ss+o*2,-(l.w(ss)+4)),at(ss,-(l.w(ss)+1.6))],1,'t',{cut:1});Z.road([at(ss,l.w(ss)+1.6),at(ss,l.w(ss)+6*q),[A[1][0]-0,A[1][1]+g*10*q]],1,'t',{cut:1});
  const hp=at(s0-o*6*q,l.w(s0)+6.5*q),z=Z.spot(...hp,3,3,4),hs=T>1||r()<.5?Z.house(Math.round(z[0])-2,Math.round(z[1])-1.5,Math.round(z[0])+2,Math.round(z[1])+1.5,0,-g,{k:'cottage',mat:2,rooms:1}):null;if(hs)Z.stack(z[0]+o*-4.6,z[1]+g*.5,0,4,.8);post(A[1],0,g);
  Z.rocks(b,...at(ss-o*3,-(l.w(ss)+2.6)),4,2,1.2);green(l,11);Z.smooth();Z.done('bridge',[A[1][0],A[1][1]+g*3,3.6*q+1.4],{hut:hs},(u,v)=>{const p=l.q(u,v);return Math.abs(p[0]-s0)<9*q&&p[1]*side>-4&&p[1]*side<12*q})}
 else if(kind==='braid'){const l=Z.line(Z.course(r,u0,v0,V*.34),7),F=l.field(),s0=l.q(u0,v0)[0],Wb=(8.6+1.8*r())*q,bw=s=>Wb*(.82+.36*vn(s*.06,3,sd+650)),ph=r()*6.28,f=(.105+.03*r())/q,th=[0,1,2].map(j=>s=>bw(s)*(.72*Math.sin(s*f+ph+j*2.09)+.16*(vn(s*.13,j,sd+651)-.5))),wt=[1.35,1.05,.95].map(v=>v*q+.25);l.F=F;l.w=bw;
  // the bed: stones, sand and willow scrub, a cut bank on one side and an easy slope on the other
  Z.each((i,u,v,x,y)=>{const s=F.s[i],d=F.d[i]+.5*Z.n(x,y,.3,652),w=bw(s),a=Math.abs(d)-w;if(a>0){const hi=d*o>0;e[i]=hi?Math.max(e[i],0)+(vn(s*.05,2,sd+653)>.36?3:2):Math.min(e[i],Math.round(a*.6)+1);return}let wet=0;for(let j=0;j<3;j++)if(Math.abs(d-th[j](s))<wt[j]*(.75+.5*vn(s*.16,j+5,sd+654)))wet=1;if(wet){t[i]=3;e[i]=-1;return}e[i]=0;t[i]=1;const n=vn(x*.22,y*.22,sd+655);S.r[i]=n>.56?1:0;if(n<.3){t[i]=0;S.r[i]=n<.2?4:0}});
  // the island: what the river has not carried off yet
  const kn=l.pt(s0,(r()-.5)*2),ax=Math.atan2(...(z=>[z[3],z[2]])(l.tan(s0)));Z.blob(...kn,(9+r())*q,(6.6+r())*q,ax,656,i=>{if(t[i]===3||t[i]<2){t[i]=0;S.r[i]=0;e[i]=1}},.3);Z.rise(...kn,(6.4+r())*q,(4+.7*r())*q,ax,fs,[ax+.25,ax+Math.PI+.4,ax+HP*(r()<.5?1:-1)],{n:3});
  // two ways over: the cart track across the shallowest place, a path by the drift logs jammed on the island's upstream end
  const cr=(s,w,m)=>{const a=l.pt(s,-Wb-6*q),c=l.pt(s,Wb+6*q);Z.road([Z.rim(...a,Math.atan2(a[1]-c[1],a[0]-c[0])+(r()-.5)*.7),a,l.pt(s,-Wb*.5),l.pt(s+g*1.5,0),l.pt(s,Wb*.5),c,Z.rim(...c,Math.atan2(c[1]-a[1],c[0]-a[0])+(r()-.5)*.7)],w,m,{ford:1,cut:1})};cr(s0+g*(12+2*r())*q,2,'d');cr(s0-g*(14+3*r())*q,1,'t');
  for(let j=0;j<9;j++){const p=l.pt(s0-g*(8.5+2.5*b())*q,(b()-.5)*8*q),a=ax+HP+(b()-.5)*1.2,h=1.1+.9*b();if(Z.iu(...p)>=0)Z.put(b,p[0]-Math.cos(a)*h,p[1]-Math.sin(a)*h,{t:'l',du:Math.cos(a)*h*2,dv:Math.sin(a)*h*2,s:.8})}
  for(let j=0;j<8;j++){const p=l.pt(s0+(b()*2-1)*U*.8,(b()*2-1)*Wb*.8),i=Z.iu(...p);if(i<0||t[i]>=3||S.c[i]&48)continue;b()<.5?Z.rocks(b,...p,3,1.7,1.3):Z.wood(wd,(u,v)=>Math.hypot(u-p[0],v-p[1])<2?.7:0,{t:'b',st:1})}
  // breaks in the cut bank
  for(const z of [-1,1]){const s=s0+z*(16+6*r())*q;Z.cut([l.pt(s,o*(bw(s)-2)),l.pt(s+z*2,o*(bw(s)+5))],2)}
  Z.wood(wd,(u,v)=>{const p=l.q(u,v),d=Math.abs(p[1])-bw(p[0]);return d<2.5?0:.8*sm(.42,.58,vn(u*.075,v*.075,sd+647))},{st:1.5});Z.put(b,...kn,{t:'F',s:.8});Z.gear(b,...kn,[['T',2.6*q,-.5,.9],['X',-2,1,.8],['B',-2.4,-.2,.75]]);
  Z.smooth();Z.done('braid',[...kn,4*q+1],{},(u,v)=>Math.hypot(u-kn[0],v-kn[1])<9*q)}
 else if(kind==='bend'){const m=[u0,v0+7*q],w1=(9+2*r())*q,tp=-V*(.35+.3*r()),l=Z.stream([[-U-7,tp],[-U*.55+u0*.4,tp*.8+m[1]*.12],[m[0]-w1*1.35,m[1]-9*q],[m[0]-w1*.75,m[1]-1.5*q],[m[0],m[1]],[m[0]+w1*.75,m[1]-1.5*q],[m[0]+w1*1.35,m[1]-9*q],[U*.55+u0*.4,tp*.5+m[1]*.12],[U+7,tp*(.6+.7*r())]],s=>(2.1+.5*vn(s*.08,3,sd+657))*q+.4),s0=l.q(...m)[0],side=l.q(m[0],m[1]+4)[1]>0?1:-1,at=(s,d)=>l.pt(s,d*side),L=(20+3*r())*q,sf=s0-o*(5+2*r())*q;
  Z.bluff(l,side,s0-L,s0+L,(12+2*r())*q,fs);
  // the beach inside the turn: gravel by the water, then flood grass; drift logs along the last high-water line
  Z.each((i,u,v,x,y)=>{const d=-l.F.d[i]*side-l.w(l.F.s[i]),s=l.F.s[i];if(d<=0||d>6.5*q||Math.abs(s-s0)>L*.8||t[i]>=3)return;e[i]=d<3?0:1;const n=vn(x*.25,y*.25,sd+658);if(d<4.2*q){t[i]=1;S.r[i]=n>.6?1:0}else if(n>.62)S.r[i]=2});
  for(let j=0;j<5;j++){const s=s0+(b()*2-1)*12*q,p=at(s,-(l.w(s)+4.2*q+b())),z=l.tan(s),a=Math.atan2(z[3],z[2])+(b()-.5)*.5,h=1+.8*b();if(Z.free(...p,.8))Z.put(b,p[0]-Math.cos(a)*h,p[1]-Math.sin(a)*h,{t:'l',du:Math.cos(a)*h*2,dv:Math.sin(a)*h*2,s:.8})}
  // the road comes down through the bank in a cutting, over the ford, and away across the flat; two gullies up the back of the
  // bank and a fisherman's path down its face to a wading place
  Z.bars(l,sf,2.9*q,.34);const top=at(sf-o*3,13*q),dn=at(sf,-(l.w(sf)+2));Z.road([Z.rim(...top,HP+(r()-.5)*.8),[top[0]-o*2,top[1]+5],top,at(sf-o*1.5,7*q),at(sf,l.w(sf)+.8),at(sf,0),dn,at(sf+o*2,-9*q),[u0+(r()-.5)*8,v0-9*q],Z.rim(u0,v0-9*q,-HP+(r()-.5)*.9)],2,'d',{ford:1,cut:1,g:1.2});
  const s2=s0+o*(9+2*r())*q;Z.bars(l,s2,1.4,.2);Z.cut([at(s2+o*4,11*q),at(s2+o*2,6.5*q),at(s2,l.w(s2)+.6)],1,{rough:.15});for(const z of [-1,1]){const s=s0+z*L*.62;Z.cut([at(s+z*3,(13+fs*.5)*q+2),at(s,8*q)],2)}
  const mp=at(sf+o*4.5*q,l.w(s0)+4.4*q);Z.gear(b,...mp,[['V',-o*1.2,-2,.9,0],['X',1.4,.8,.85],['X',2.2,.2,.75],['B',-1.2,1.4,.8],['F',.4,2.8,.8]]);Z.rocks(b,...at(s0,l.w(s0)+2),4,1.8,1.25);for(let j=0;j<4;j++)Z.rocks(b,...at(s0+(b()*2-1)*13*q,-(l.w(s0)+2+4*b())),3,1.4,1.2);
  Z.wood(wd,(u,v)=>{const p=l.q(u,v),d=p[1]*side,a=Math.abs(p[0]-s0);return d>0?(d>5*q&&(d<13*q&&a<L?vn(u*.12,v*.12,sd+659)>.6:vn(u*.075,v*.075,sd+647)>.5)?.7:0):d<-10*q?.75*sm(.46,.6,vn(u*.075,v*.075,sd+647)):0},{st:1.5});
  Z.smooth();Z.done('bend',[...mp,4*q+1],{},(u,v)=>{const p=l.q(u,v);return Math.abs(p[0]-s0)<15*q&&Math.abs(p[1])<13*q})}
 else{const c=[u0,v0+4*q],a1=-HP-(.44+.22*r()),a2=-HP+(.44+.22*r()),arm=(a,z)=>{const y=(r()-.5)*.5,h=(m,f)=>[c[0]+Math.cos(a+m)*f*q,c[1]+Math.sin(a+m)*f*q*.95];return[Z.rim(...c,a+z*.22-y*.5),h(z*.16+y,27),h(z*.1-y*.7,19),h(0,10)]},w=s=>1.45*q+.3+.4*vn(s*.1,3,sd+660),j=(r()-.5)*10,l=Z.stream([...arm(a1,-1),c,[c[0]+j*.5,c[1]+9*q],[c[0]+j,V*.75],[c[0]+j*1.5,V+7]],w),l2=Z.stream([...arm(a2,1),c],w),sc=l.q(...c)[0],lb=l;
  // below the point the river is the two together
  Z.each((i,u,v)=>{if(l.F.s[i]>sc-1&&Math.abs(l.F.d[i])<w(l.F.s[i])*1.55+.4&&!S.f[i]){t[i]=3;e[i]=-1;S.r[i]=0}});
  // the point between them, undercut on both sides
  const kn=[c[0]+(r()-.5)*2,c[1]-9.4*q];Z.blob(...kn,6.6*q,5.6*q,0,661,i=>{if(t[i]<3)e[i]=1+fs},.4);
  const f1=l.q(c[0]+Math.cos(a1)*17*q,c[1]+Math.sin(a1)*16*q)[0],f2=l2.q(c[0]+Math.cos(a2)*17*q,c[1]+Math.sin(a2)*16*q)[0],p1=l.pt(f1,0),p2=l2.pt(f2,0),in1=[p1[0]+4.5*q,p1[1]-1],in2=[p2[0]-4.5*q,p2[1]-1],bk=[kn[0]+(r()-.5)*3,Math.min(p1[1],p2[1],kn[1]-9*q)-1];
  Z.bars(l,f1,2.8*q,.34);const B=Z.span(l2,f2,2,1),bo=B?B.f:[1,0];Z.road([Z.rim(...p1,Math.PI-.4+.6*(r()-.5)),[p1[0]-6*q,p1[1]+2],p1,in1,bk,B?[B.a[0]-bo[0]*2.5,B.a[1]-bo[1]*2.5]:in2,B?B.a:p2],2,'d',{ford:1,cut:1,h1:B?B.h:null});if(B)Z.way(r,B.b,.4+(r()-.5)*.6,2,'d',{h0:B.h,by:[[B.b[0]+bo[0]*3,B.b[1]+bo[1]*3]]});
  // from the back up onto the point, and the way up from below where the streams have piled their stones
  const sg=r()<.5?-1:1;Z.cut([[kn[0]-sg*4.5*q,kn[1]-5.6*q-fs*.7-1],[kn[0]-sg*2.6*q,kn[1]-4*q],[kn[0]-sg,kn[1]-1]],2);Z.cut([[kn[0]+sg*(6.2*q+fs*.5+1),kn[1]-6.4*q],[kn[0]+sg*4.4*q,kn[1]-2.6*q],[kn[0]+sg*1.5,kn[1]]],2);Z.bars(l,sc+3.5*q,3*q,.36);Z.cut([[c[0]+.5,c[1]+1],[c[0],c[1]-3.4*q],[kn[0],kn[1]+1.4*q]],2,{no:0});
  for(const z of [-1,1])Z.way(r,[c[0]+z*(w(sc)*1.5+3)+j*.2,c[1]+4*q],z>0?.45:Math.PI-.45,1,'t',{cut:1});
  Z.put(b,kn[0],kn[1]-.5,{t:'F',s:.85});Z.gear(b,...kn,[['T',-2.6*q,-1.6*q,.9],['X',2.3,-1,.85],['B',2.6,.4,.75],['V',.2,2.8*q,.95,0]]);if(B)Z.gear(b,B.a[0]-3.6,B.a[1]-2.4,[['C',0,0,.95]]);for(let i=0;i<5;i++)Z.rocks(b,c[0]+(b()-.5)*6*q,c[1]+(2+4*b())*q,3,1.3,1.2);
  Z.wood(wd,(u,v)=>{const d=Math.min(Math.abs(l.q(u,v)[1]),Math.abs(l2.q(u,v)[1])),n=vn(u*.075,v*.075,sd+647);return d<2.6||Math.hypot(u-kn[0],v-kn[1])<6*q?0:d<5?(n>.55?.5:0):.8*sm(.44,.6,n)},{st:1.5});
  Z.each(i=>{if(t[i]<2&&!S.f[i]&&!S.r[i]&&!(S.c[i]&48)&&e[i]<3){const d=Math.min(Math.abs(l.F.d[i]),Math.abs(l2.F.d[i]));if(d<w(0)*1.3+2&&vn((i%W)*.16,(i/W|0)*.16,sd+648)>.6)S.r[i]=7}});
  Z.smooth();Z.done('meet',[...kn,3.8*q+1],{bridge:B},(u,v)=>Math.hypot(u-kn[0],v-kn[1])<10*q)}};
// Forest
//   glade   a clearing with a reason: a giant tree has come down, charcoal burners work there, or something dens under a rock
//   hollow  a stream in a deep hollow, crossed on trunks, with the forest floor a step above it on both sides
//   rise    a long outcrop of rock among the trees, a gully up each side
//   rides   woodcutters' rides, straight cuts through the trees that meet at their camp; stacks of logs, a field of stumps
LAYOUTS.forest=['glade','hollow','rise','rides'];
SCF.forest=(RG,sd,am)=>{const Z=wKit(RG,sd,'forest'),kind=layOf('forest'),r=Z.R_('plan'),{U,V,k,e,t,K,b}=Z,q=cl(k,.6,1.15),wd=Z.R_('wood'),fs=cl(hgt(4),3,10),T=tierN(),u0=(r()-.5)*U*.36,v0=(r()-.5)*V*.3,a0=r()*6.283,
  // how thick the trees stand: a close forest with thin places in it, and here and there a gap where one has fallen
  thick=(u,v)=>.46+.42*sm(.32,.56,vn(u*.085,v*.085,sd+671))-.6*sm(.72,.8,vn(u*.16+9,v*.16,sd+672)),grow=f=>Z.wood(wd,f,{st:1.62,br:.74}),
  fern=f=>Z.each((i,u,v,x,y)=>{if(t[i]<2&&!S.f[i]&&!S.r[i]&&!(S.c[i]&48)&&f(u,v)>.2&&vn(x*.13,y*.13,sd+673)*dK()>.66)S.r[i]=4}),
  fallen=(u,v,a,h,s)=>{const c=Math.cos(a),z=Math.sin(a);if(Z.iu(u,v)<0||!Z.free(u,v,1.4))return;Z.put(b,u-c*h,v-z*h,{t:'l',du:c*h*2,dv:z*h*2,s:s||1});const p=[u-c*(h+1),v-z*(h+1)],i=Z.iu(...p);if(i>=0&&t[i]<2&&!(S.c[i]&48)){t[i]=1;Z.put(b,...p,{t:'b',s:.8})}};
 Z.ground(3);
 if(kind==='glade'){const why=['tree','coal','den'][Math.floor(r()*3)],R=(9+2*r())*q,Rv=R*(.78+.15*r()),gl=(u,v)=>Math.hypot((u-u0)/R,(v-v0)/Rv)*(1+.45*(vn(u*.13,v*.13,sd+674)-.5));
  Z.level(u0,v0,R*.7,1,{valueOf:()=>5});const kn=[u0+Math.cos(a0)*(R+2.5*q),v0+Math.sin(a0)*(Rv+2.5*q)];Z.rise(...kn,(5+r())*q,(3.8+r())*q,a0+HP,fs,[a0+Math.PI-.4,a0+.5],{rock:1});
  const dirs=[a0+1.5+.4*r(),a0+3.1+.5*r(),a0-1.5-.5*r()];dirs.forEach((a,j)=>Z.way(r,[u0+Math.cos(a)*R*.55,v0+Math.sin(a)*Rv*.55],a,j===1?2:1,j===1&&why==='coal'?'d':'t',{wig:.2,cut:1}));
  if(why==='tree'){// it came down across the clearing and tore its roots out of the ground
   const a=a0+HP+(r()-.5)*.7,c=Math.cos(a),z=Math.sin(a),h=R*.72,ro=[u0-c*(h+1.6),v0-z*(h+1.6)];Z.put(b,u0-c*h,v0-z*h,{t:'l',du:c*h*2,dv:z*h*2,s:2.7});for(let j=0;j<7;j++){const f=.25+.75*b(),g=(b()<.5?-1:1)*(1.1+1.7*b()),p=[u0+c*h*f*1.15-z*g,v0+z*h*f*1.15+c*g];Z.put(b,p[0],p[1],{t:'l',du:(c*.7-z*g*.5)*1.7,dv:(z*.7+c*g*.5)*1.7,s:.7})}
   for(let j=0;j<9;j++){const f=.45+.7*b(),g=(b()*2-1)*3.2,p=[u0+c*h*f*1.15-z*g,v0+z*h*f*1.15+c*g];if(Z.free(...p,.5))Z.put(b,...p,{t:'b',s:.8+.4*b()})}Z.blob(ro[0]-c*1.4,ro[1]-z*1.4,2.4,1.7,a+HP,675,(i,d)=>{if(t[i]<3){e[i]=d<.6?0:1;t[i]=1;S.r[i]=0}},.3);Z.rocks(b,...ro,6,1.6,1.15)}
  else if(why==='coal'){for(const [f,g] of [[-.42,.2],[.1,-.5]].slice(0,1+(T>1||r()<.5?1:0))){const p=[u0+f*R,v0+g*Rv];Z.blob(...p,2.5,2.4,0,676,(i,d)=>{if(t[i]<3){t[i]=1;S.r[i]=0;S.c[i]&=~48;e[i]=d<.45?4:d<.8?2:1;K.push(i)}},.12);Z.blob(...p,4,3.8,0,676,i=>{if(t[i]===0)t[i]=1},.3)}Z.stack(u0+R*.45,v0+Rv*.3,a0,5,.9);Z.stack(u0+R*.5,v0+Rv*.62,a0+.1,4,.9);Z.stack(u0-R*.1,v0+Rv*.62,a0+1.5,4,.8);
   const h=Z.house(Math.round(u0+R*.38)-1,Math.round(v0-Rv*.55)-1,Math.round(u0+R*.38)+2,Math.round(v0-Rv*.55)+1,-1,0,{k:'cottage',mat:2,rooms:1});Z.gear(b,u0+1.5,v0+1.5,[['C',.5,1.2,.95],['F',-1.8,-.6,.8],['X',1.8,-1.4,.75]])}
  else{const p=[u0+Math.cos(a0+2.4)*R*.45,v0+Math.sin(a0+2.4)*Rv*.45];Z.rise(...p,3.4*q,2.7*q,a0,Math.max(3,Math.round(fs*.8)),[a0+.3,a0+Math.PI],{rock:1,n:2});const m=[p[0]+Math.cos(a0-HP)*2.4*q,p[1]+Math.sin(a0-HP)*2.4*q];for(let j=0;j<8;j++){const z=[m[0]+(b()-.5)*7,m[1]+(b()-.5)*6];if(Z.free(...z,.4))Z.put(b,...z,b()<.75?{t:'O',s:.7+.4*b(),a:b()*6}:{t:'K',s:.8})}Z.put(b,m[0]+2.6,m[1]+1.4,{t:'R',s:1.1,a:b()*6})}
  for(let j=0;j<4;j++){const a=b()*6.283,d=1.15+.5*b();fallen(u0+Math.cos(a)*R*d,v0+Math.sin(a)*Rv*d,b()*3.14,1.4+b(),1.1)}Z.stumps(b,u0,v0,R*.75,R*1.15,why==='coal'?16:5);
  const f=(u,v)=>{const d=gl(u,v);return d<.98?0:d<1.5?.75:thick(u,v)};grow(f);fern(f);Z.each((i,u,v,x,y)=>{if(gl(u,v)<1.1&&t[i]===0&&!S.r[i]&&!(S.c[i]&48)&&vn(x*.2,y*.2,sd+677)>.64)S.r[i]=2});
  Z.smooth();Z.done('glade',[u0,v0,Math.min(R,Rv)*.42],{tree:why==='tree',coal:why==='coal',den:why==='den'},(u,v)=>gl(u,v)<.8)}
 else if(kind==='hollow'){const P=Z.course(r,u0,v0,V*.52),l0=Z.line(P,7),s0=l0.q(u0,v0)[0],F0=l0.field(),bot=(s,g)=>(4.6+4.4*vn(s*.07,g+3,sd+678)+(Math.abs(s-s0)<9?1.6:0))*q,st=[];
  Z.each((i,u,v,x,y)=>{const s=F0.s[i],d=F0.d[i]+.6*Z.n(x,y,.28,679),g=d<0?-1:1,w=bot(s,g);e[i]=Math.abs(d)<w?Math.min(e[i],1):cl(fs+Math.max(0,Math.min(2,e[i])),-8,24)});
  for(let s=0;s<=l0.len;s+=5)st.push(l0.pt(s,(vn(s*.09,4,sd+680)-.5)*5*q));const l=Z.stream(st,s=>(1+.5*vn(s*.12,3,sd+681))*q+.25,{sl:1.2}),g=r()<.5?-1:1,o=r()<.5?-1:1,sm_=l.q(...l0.pt(s0,0))[0],at=(s,d)=>l0.pt(s,d*g);
  // the trail comes down one side in a cutting, over the trunks, and up the other side further along
  const B=Z.span(l,sm_,1,1,{bare:1}),A=B?((B.a[0]-at(s0,9)[0])**2+(B.a[1]-at(s0,9)[1])**2<(B.b[0]-at(s0,9)[0])**2+(B.b[1]-at(s0,9)[1])**2?[B.a,B.b]:[B.b,B.a]):[at(s0,2),at(s0,-2)],up=(p,s1,gg,dd)=>{const w=bot(s1,g*gg>0?1:-1),z=l0.pt(s1,gg*g*(w+fs*.9+2));Z.road([p,l0.pt((s0+s1)/2,gg*g*w*.55),l0.pt(s1,gg*g*(w-1)),z,...(()=>{const a=Math.atan2(z[1]-l0.pt(s1,0)[1],z[0]-l0.pt(s1,0)[0])+dd,m=Z.rim(...z,a);return[[(z[0]*2+m[0])/3+(r()-.5)*6,(z[1]*2+m[1])/3+(r()-.5)*5],m]})()],1,'t',{cut:1,g:1.5,no:1})};
  up(A[0],s0+o*(7+2*r())*q,1,(r()-.5)*.6);up(A[1],s0-o*(8+3*r())*q,-1,(r()-.5)*.6);
  if(B){const d=B.f;Z.put(b,B.a[0]+d[1]*.9,B.a[1]+d[0]*.9,{t:'l',du:(B.b[0]-B.a[0]),dv:(B.b[1]-B.a[1]),s:1})}
  // a second trunk further down, a place to wade, and gullies in the sides away from the trail
  const s2=s0-o*(17+4*r())*q,B2=Z.span(l,l.q(...l0.pt(s2,0))[0],1,1,{bare:1});Z.bars(l,l.q(...l0.pt(s0+o*(15+3*r())*q,0))[0],2*q,.4);
  for(const [s,gg] of [[s2-2,1],[s2+3,-1],[s0+o*17*q,-1],[s0+o*20*q,1]]){const w=bot(s,g*gg>0?1:-1),c=(r()-.5)*4;Z.cut([l0.pt(s,gg*g*(w-2)),l0.pt(s+c*.5,gg*g*(w+1)),l0.pt(s+c,gg*g*(w+fs*.6+2))],2,{no:0})}
  // what the slope has let go: boulders and trees in the bottom
  for(let j=0;j<8;j++){const s=s0+(b()*2-1)*26*q,gg=b()<.5?-1:1,w=bot(s,gg),p=l0.pt(s,gg*(w-1.2-1.4*b()));b()<.6?Z.rocks(b,...p,4,1.8,1.3):fallen(...p,b()*3.14,1.3+b(),1.05)}
  Z.gear(b,A[1][0],A[1][1],[]);{const p=at(s0+o*2,-(bot(s0,-g)-2.4));Z.put(b,...p,{t:'F',s:.8});Z.gear(b,...p,[['X',1.6,.4,.8],['B',-1.4,.8,.75]]);const p2=at(s0-o*3.4*q,-(bot(s0,-g)-2));const z=at(s0,0);Z.tent(b,...p2,z[0]-p2[0],z[1]-p2[1],.9)}
  const f=(u,v)=>{const z=l0.q(u,v),w=bot(z[0],z[1]<0?-1:1),d=Math.abs(z[1])-w;return d<-1?(Math.abs(z[0]-s0)<9*q?0:.18):d<.8?0:d<4?.6:thick(u,v)};grow(f);fern(f);Z.each((i,u,v,x,y)=>{if(e[i]<fs&&t[i]<2&&!S.r[i]&&!(S.c[i]&48)&&vn(x*.2,y*.2,sd+682)>.66)S.r[i]=7});
  Z.smooth();Z.done('hollow',[...at(s0,-(2.4*q)),3.6*q+1.2],{log:B},(u,v)=>{const z=l0.q(u,v);return Math.abs(z[0]-s0)<12*q&&Math.abs(z[1])<bot(z[0],1)+1})}
 else if(kind==='rise'){const an=(r()-.5)*1.1,ca=Math.cos(an),sa=Math.sin(an),L=(17+4*r())*q,bw=(r()-.5)*.018,l=Z.line([-1.6,-.8,0,.8,1.6].map(f=>{const s=f*L,c=bw*s*s;return[u0+ca*s-sa*c,v0+sa*s+ca*c]}),7),F=l.field(),s0=l.q(u0,v0)[0],wd_=s=>{const f=Math.abs(s-s0)/L;return f>1?0:(3.6+1.8*vn(s*.11,3,sd+683))*q*Math.sqrt(1-f*f)+1},two=fs*2+2<=22&&T>1,h2=(s,d)=>two&&Math.abs(s-s0-ox*4*q)<6.4*q&&Math.abs(d)<wd_(s)-1.7*q-.6,ox=r()<.5?-1:1;
  Z.each((i,u,v,x,y)=>{const s=F.s[i],d=F.d[i]+.5*Z.n(x,y,.35,684);if(Math.abs(s-s0)>=L)return;const w=wd_(s);if(Math.abs(d)<w){e[i]=1+(h2(s,d)?fs*2:fs);t[i]=vn(x*.24,y*.24,sd+685)>.48?2:0;S.r[i]=0}else if(Math.abs(d)<w+3)e[i]=Math.min(e[i],2)});
  // a gully up each side, one of them wide; the low end can be walked up; a path runs along the foot and one over the top
  const up=(s,g,w,x)=>Z.cut([l.pt(s-x*2,g*(wd_(s)+fs*.7+3)),l.pt(s,g*(wd_(s)-.4)),l.pt(s+x*2,0)],w,{rough:.45});up(s0-ox*(3+2*r())*q,1,2,ox);up(s0-ox*(6+3*r())*q,-1,2,ox);Z.cut([l.pt(s0+ox*(L+fs+2),0),l.pt(s0+ox*(L-1),0),l.pt(s0+ox*(L-5*q-2),0)],2,{rough:.2});
  if(two){Z.cut([l.pt(s0-ox*5.6*q-ox*fs*.5,0),l.pt(s0-ox*1.8*q,.5),l.pt(s0+ox*1.5*q,0)],2,{rough:.2});Z.cut([l.pt(s0+ox*(11.5*q+fs*.5),0),l.pt(s0+ox*9.6*q,0),l.pt(s0+ox*7*q,0)],2,{rough:.2})}
  const g=r()<.5?-1:1,m=l.pt(s0+ox*3.5*q,0);Z.road([Z.rim(...l.pt(s0-L,g*9),an+Math.PI+(r()-.5)*.6),l.pt(s0-L*.8,g*(8+3*r())*q),l.pt(s0,g*(wd_(s0)+4.5*q)),l.pt(s0+L*.8,g*(8+4*r())*q),Z.rim(...l.pt(s0+L,g*9),an+(r()-.5)*.6)],2,'t',{cut:1});Z.way(r,l.pt(s0-ox*4*q,-g*(wd_(s0)+fs*.7+3)),an-g*HP+(r()-.5)*.8,1,'t',{cut:1,wig:.2});Z.way(r,l.pt(s0+ox*(L+fs+2),0),ox>0?an+(r()-.5)*1.4:an+Math.PI+(r()-.5)*1.4,1,'t',{cut:1,wig:.2});
  Z.gear(b,...m,[['F',0,.4,.85],['X',1.9,-.6,.8],['B',-1.7,-.7,.75]]);for(let j=0;j<4;j++)Z.rocks(b,...l.pt(s0+(b()*2-1)*L*.8,(b()-.5)*2),3,1.6,1.25);
  for(let j=0;j<11;j++){const s=s0+(b()*2-1)*L*.95,gg=b()<.5?-1:1,p=l.pt(s,gg*(wd_(s)+1.3+2*b()*b()*2));Z.rocks(b,...p,3+(b()*3|0),1.9,1.35);const i=Z.iu(...p);if(i>=0&&!S.r[i]&&!(S.c[i]&48))S.r[i]=1}
  for(let j=0;j<5;j++){const a=b()*6.283;fallen(u0+Math.cos(a)*(14+8*b())*q,v0+Math.sin(a)*(11+6*b())*q,b()*3.14,1.4+b(),1.1)}
  const f=(u,v)=>{const z=l.q(u,v),s=Math.abs(z[0]-s0),d=Math.abs(z[1])-wd_(z[0]);return s<L&&d<0?(vn(u*.2,v*.2,sd+686)>.62&&Math.hypot(u-m[0],v-m[1])>4*q?.4:0):s<L&&d<2.6?.12:thick(u,v)};grow(f);fern(f);Z.smooth();Z.done('rise',[...m,3.6*q+1],{two},(u,v)=>{const z=l.q(u,v);return Math.abs(z[0]-s0)<L&&Math.abs(z[1])<wd_(z[0])})}
 else{const n=3+(r()<.4?1:0),rd=[],a1=r()*3.14;for(let j=0;j<n;j++){const a=a1+j*Math.PI/n+(r()-.5)*.35,h=(j?(r()-.5)*7:0)*q,c=[u0-Math.sin(a)*h,v0+Math.cos(a)*h];rd.push({a,c,w:(1.9+.7*r()-j*.15)*Math.max(.8,q)})}
  const off=(R,u,v)=>Math.abs(-(u-R.c[0])*Math.sin(R.a)+(v-R.c[1])*Math.cos(R.a))+.5*Z.n(u,v,.3,687),al=(R,u,v)=>(u-R.c[0])*Math.cos(R.a)+(v-R.c[1])*Math.sin(R.a),dr=(u,v)=>Math.min(...rd.map(R=>off(R,u,v)-R.w)),hub=(u,v)=>Math.hypot(u-u0,v-v0)-6.6*q,fa=a1+Math.PI/n*.5+(r()<.5?Math.PI:0),fc=[u0+Math.cos(fa)*15*q,v0+Math.sin(fa)*13*q],fell=(u,v)=>Math.hypot((u-fc[0])/(10*q),(v-fc[1])/(8.4*q))*(1+.5*(vn(u*.14,v*.14,sd+688)-.5));
  // a cart way along the first ride, a path along the others
  rd.forEach((R,j)=>{const A=Z.rim(...R.c,R.a),B=Z.rim(...R.c,R.a+Math.PI);Z.road([B,[R.c[0]+(r()-.5)*2,R.c[1]+(r()-.5)*2],A],j?1:2,j?'t':'d',{cut:1})});
  const ka=fa+Math.PI+(r()-.5)*.5,kn=[u0+Math.cos(ka)*(11.5)*q,v0+Math.sin(ka)*10.5*q];Z.rise(...kn,(5+r())*q,(4+r())*q,ka,fs,[ka+Math.PI+.5,ka+.4],{n:3});
  // the camp where they meet: hut, saw pit, stacks waiting for the cart
  const ha=fa+1.25*(r()<.5?1:-1),hp=Z.spot(u0+Math.cos(ha)*7.6*q,v0+Math.sin(ha)*7*q,3,3,4),hs=Z.house(Math.round(hp[0])-2,Math.round(hp[1])-1.5,Math.round(hp[0])+2,Math.round(hp[1])+1.5,Math.abs(hp[0]-u0)>Math.abs(hp[1]-v0)?Math.sign(u0-hp[0]):0,Math.abs(hp[0]-u0)>Math.abs(hp[1]-v0)?0:Math.sign(v0-hp[1]),{k:'cottage',mat:2,rooms:1});
  Z.hearth(b,u0+1.4,v0-2.6,.9);Z.gear(b,u0,v0,[['C',-2.6,2.8,.95],['X',3.2,2,.8],['B',3.9,1.2,.75]]);
  for(const R of rd)for(const g of [-1,1])for(let s=8*q+3*b();s<Math.max(U,V)*.95;s+=(8.5+4*b())*q){const z=b()<.5?-1:1,p=[R.c[0]+Math.cos(R.a)*s*g-Math.sin(R.a)*z*(R.w+.4),R.c[1]+Math.sin(R.a)*s*g+Math.cos(R.a)*z*(R.w+.4)];if(Z.iu(...p)<0)continue;b()<.62?Z.stack(...p,R.a+(b()-.5)*.2,3+(b()*3|0),.85):Z.put(b,...p,{t:'s',s:.8})}
  for(let j=0;j<34;j++){const a=b()*6.283,d=Math.sqrt(b()),p=[fc[0]+Math.cos(a)*d*9.4*q,fc[1]+Math.sin(a)*d*7.8*q];if(Z.free(...p,.6))Z.put(b,...p,{t:'s',s:.65+.35*b()})}for(let j=0;j<4;j++)Z.stack(fc[0]+(b()*2-1)*6*q,fc[1]+(b()*2-1)*5*q,b()*3.14,3,.8);
  const f=(u,v)=>{const d=Math.min(dr(u,v),hub(u,v));return d<.3||fell(u,v)<1?0:d<2.5?.8:thick(u,v)+.1};grow(f);fern(f);Z.each((i,u,v,x,y)=>{if(t[i]===0&&!S.r[i]&&!(S.c[i]&48)&&(fell(u,v)<1&&vn(x*.2,y*.2,sd+689)>.7||dr(u,v)<.3&&vn(x*.22,y*.22,sd+690)>.72))S.r[i]=fell(u,v)<1?4:2});
  Z.smooth();Z.done('rides',[u0,v0,4*q+1],{hut:hs},(u,v)=>hub(u,v)<0||dr(u,v)<.5||fell(u,v)<.9)}};
// Swamp
//   causeway  an old stone road raised over the bog, sunk in one stretch, with a ruined toll house where it goes under
//   isles     open water with islands in it, joined by boardwalks; stilt huts on the middle one
//   mound     a drowned wood, dead trees standing in the wet, and a burial mound among them
//   levee     a river winding through, its raised banks the only dry way, broken through in places
LAYOUTS.swamp=['causeway','isles','mound','levee'];
SCF.swamp=(RG,sd,am)=>{const Z=wKit(RG,sd,'swamp'),kind=layOf('swamp'),r=Z.R_('plan'),{U,V,k,e,t,K,b}=Z,q=cl(k,.6,1.15),wd=Z.R_('wood'),fs=cl(hgt(4),3,8),T=tierN(),u0=(r()-.5)*U*.36,v0=(r()-.5)*V*.3,
  // water, mud and dry ground from one field: how high the land stands (0 to 1), pushed up or down where the scene wants it
  soak=(f,lo,hi)=>Z.each((i,u,v,x,y)=>{const h=Z.pn(x,y,.075,701)*.62+vn(x*.19,y*.19,sd+702)*.38+f(u,v,x,y);S.r[i]=0;if(h<lo){t[i]=3;e[i]=-1;S.g[i]|=32}else if(h<hi){t[i]=1;S.r[i]=3;e[i]=0}else{t[i]=h<hi+.03?1:0;e[i]=1+(h>hi+.2?1:0)}}),
  wet=i=>t[i]===3||S.r[i]===3,dry=(i)=>!wet(i),
  // what grows: alders and willows on dry ground, dead trunks in the mud, reeds along the water in beds
  grow=(o)=>{o=o||{};Z.wood(wd,(u,v,i)=>{const j=Z.iu(u,v);if(j<0||t[j]>=3)return 0;const c=o.off?o.off(u,v):1;if(c<=0)return 0;return S.r[j]===3?0:(o.d||.62)*sm(.36,.58,vn(u*.09,v*.09,sd+703))*c},{st:1.6,br:.72});
   for(let j=0,n=(o.dead||26)*Math.max(.4,k*k);j<n;j++){const u=(b()*2-1)*U,v=(b()*2-1)*V,i=Z.iu(u,v);if(i<0||!wet(i)||t[i]===3&&b()<.6||o.off&&o.off(u,v)<=0||vn(u*.08,v*.08,sd+704)<.42||!sFree(...Z.P(u,v),.7)||S.f[i]||S.c[i]&48)continue;Z.put(b,u,v,{t:'k',s:.75+.5*b()})}
   Z.each((i,u,v,x,y)=>{if(S.f[i]||S.c[i]&48||S.r[i]===3&&hash(i,3,sd+705)<.35||t[i]===3)return;let n=0;for(const [dx,dy] of D){const j=Z.at(x+dx,y+dy);if(j>=0&&t[j]===3)n=1}if(n&&vn(x*.15,y*.15,sd+706)>.46&&(!o.off||o.off(u,v)>0))S.r[i]=7})},
  raft=(u,v,a)=>{const i=Z.iu(u,v);if(i>=0&&t[i]===3&&sFree(...Z.P(u,v),.8))Z.put(b,u,v,{t:'A',s:.9,a})},
  // a ridge of dry ground along points, w squares wide, that keeps its feet out of the water
  dyke=(P,w,h)=>{const l=Z.line(P,6),F=l.field();Z.each((i,u,v,x,y)=>{if(S.f[i]||S.c[i]&48)return;const d=Math.abs(F.d[i])+.8*Z.n(x,y,.3,707),a=w*(.75+.5*vn(F.s[i]*.14,5,sd+708));if(d<a){t[i]=0;S.r[i]=0;e[i]=Math.max(e[i],h||1)}else if(d<a+1.2&&t[i]===3){t[i]=1;S.r[i]=3;e[i]=0}});return l};
 if(kind==='causeway'){const l=Z.across(r,u0,v0,V*.3,{form:['slant','bow','kink'][Math.floor(r()*3)]}),s0=l.q(u0,v0)[0],g=r()<.5?-1:1,o=r()<.5?-1:1,sk=(8+2*r())*q;soak((u,v)=>{const z=l.q(u,v),d=Math.abs(z[1]);return-.12*Math.exp(-(((d-8*q)/(7*q))**2))-(Math.abs(z[0]-s0)<sk*.7?.16:0)*sm(16*q,5*q,d)},.36,.5);
  // the road: a bank of stone, gone under for a stretch where the bog has pulled it down
  const c=Z.road(Array.from({length:Math.floor(l.len/4)+1},(_,j)=>l.pt(j*4,0)),2,'s',{h0:2,h1:2,bank:1}),F=l.field();for(const i of c){const s=F.s[i]-s0;S.f[i]=0;S.hw[i]=0;e[i]=2;t[i]=2;S.r[i]=0;S.c[i]|=32;if(Math.abs(s)<sk*.5+1.2*Z.n(i%W,i/W|0,.6,709)){S.c[i]&=~48;const n=vn(s*.5,F.d[i],sd+710);if(n>.57){e[i]=0;t[i]=2;S.r[i]=1}else{e[i]=0;t[i]=1;S.r[i]=3}}}
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;for(const [j,a] of [[i,S.hw],[i+W,S.hw]])if(S.c[i]&32&&a[j]===130)a[j]=0;for(const j of [y*(W+1)+x,y*(W+1)+x+1])if(S.c[i]&32&&S.vw[j]===130)S.vw[j]=0}
  // the toll house on its own hard ground at one end of the gap; at the other what is left of a marker
  const hp=l.pt(s0-o*(sk*.5+3.4),g*4.9),z=[Math.round(hp[0]),Math.round(hp[1])];Z.blob(...hp,5.8,4.8,0,711,(i,d)=>{if(S.c[i]&48)return;t[i]=0;S.r[i]=0;e[i]=d>.74?1:2},.25);const du=l.pt(s0-o*(sk*.5+3.4),0),dv=Math.abs(du[1]-hp[1])>=Math.abs(du[0]-hp[0]),R=Z.ruin(Z.R_('toll'),z[0]-2,z[1]-2,5,4,{h:2,brk:.45,doors:[dv?[0,Math.sign(du[1]-hp[1]),2,1]:[Math.sign(du[0]-hp[0]),0,1,1],dv?[-o,0,1,1]:[0,1,2,1]]});
  {const m=l.pt(s0+o*(sk*.5+2.2),-g*2);Z.put(b,...m,{t:'Q',v:0,s:1.1});Z.put(b,...l.pt(s0+o*(sk*.5+1.5),g*2.2),{t:'Q',v:1,s:1.1,a:b()*6})}{const m=l.pt(s0-o*(sk*.5+1.6),0);Z.put(b,...m,{t:'V',s:.95,a:Z.ang(...l.tan(s0).slice(2))});Z.gear(b,...l.pt(s0-o*(sk*.5+4),-1.9),[['X',0,0,.8],['B',1,.2,.75]])}
  // the ways round: a string of hummocks on one side, a drier spit on the other
  const w1=[];for(let j=-3;j<=3;j++)w1.push(l.pt(s0+j*7.5*q,-g*((Math.abs(j)>2?3:9.5)+(j&1?2.2:-1))*q));const F1=Z.line(w1,6);for(let s=2;s<F1.len;s+=4.6*q){const p=F1.pt(s,(b()-.5)*1.6);Z.blob(...p,(1.7+.9*b())*q,(1.5+.7*b())*q,b()*3,712,i=>{if(S.c[i]&48||S.f[i])return;t[i]=0;S.r[i]=0;e[i]=1},.4)}Z.each((i,u,v)=>{const z=F1.q(u,v);if(Math.abs(z[1])<1.2&&t[i]===3){t[i]=1;S.r[i]=3;e[i]=0}});dyke([l.pt(s0-o*22*q,g*3),l.pt(s0-o*12*q,g*11*q),l.pt(s0+o*2*q,g*(14+2*r())*q),l.pt(s0+o*14*q,g*9*q),l.pt(s0+o*22*q,g*2.4)],1.5*q);
  grow({off:(u,v)=>{const z=l.q(u,v);return Math.abs(z[1])<2.6?0:Math.abs(z[0]-s0)<8*q&&Math.abs(z[1])<5*q?.3:1}});raft(...l.pt(s0,-g*5*q),b()*6);Z.smooth();Z.done('causeway',[...l.pt(s0-o*(sk*.5+1),0),3.6*q+1],{},(u,v)=>{const z=l.q(u,v);return Math.abs(z[1])<2.4||Math.hypot(u-hp[0],v-hp[1])<6})}
 else if(kind==='isles'){const n=5+Math.floor(r()*2),a0=r()*6.283,I=[{p:[u0,v0],R:(7+r())*q,rv:(5.4+r())*q,a:r()*3}];for(let j=0;j<n;j++){const a=a0+(j+(r()-.5)*.4)/n*6.283,d=1+.18*r();I.push({p:[u0+Math.cos(a)*18*q*d,v0+Math.sin(a)*14.5*q*d],R:(3.8+1.8*r())*q,rv:(3+1.2*r())*q,a:r()*3,an:a})}
  const Lx=26*q,Lv=21*q,lake=(u,v)=>Math.hypot((u-u0)/Lx,(v-v0)/Lv)*(1+.4*(vn(u*.09,v*.09,sd+713)-.5));soak((u,v)=>-.6*sm(1.12,.9,lake(u,v)),.33,.45);
  for(const o of I)Z.blob(...o.p,o.R+1,o.rv+1,o.a,714,(i,d)=>{const f=d*(o.R+1)/o.R;if(f<.94){t[i]=0;S.r[i]=0;e[i]=1+(f<.5&&o===I[0]?1:0);K.push(i)}else if(t[i]===3){t[i]=1;S.r[i]=3;e[i]=0}},.45);
  // boardwalks: from the shore to an outer island, on to the middle; one of them has lost its planks half way
  const walk=(a,c,w)=>{const dx=c[0]-a[0],dy=c[1]-a[1],L=Math.hypot(dx,dy)||1,j=(b()-.5)*4;return Z.road([a,[a[0]+dx*.5-dy/L*j,a[1]+dy*.5+dx/L*j],c],w,'',{h0:1,h1:1,bank:1,free:1})},out=[];for(let j=1;j<=n;j++)out.push(j);const st=Math.floor(r()*n);[0,Math.floor(n/2),n-1].slice(0,2+(T>1?1:0)).forEach((q0,j)=>{const o=I[1+(st+q0)%n];walk(o.p,I[0].p,j===0?2:1);if(j<2||T>1){const e1=[u0+Math.cos(o.an)*Lx*1.12,v0+Math.sin(o.an)*Lv*1.12];walk(e1,o.p,j===0?2:1);Z.way(r,e1,o.an,1,'t',{wig:.18})}});
  // ways without boards: mud bars from island to island
  for(let j=1;j<=n;j++){const o=I[j],p=I[1+j%n];if(r()<.45)Z.each((i,u,v,x,y)=>{if(t[i]!==3||S.f[i])return;const dx=p.p[0]-o.p[0],dy=p.p[1]-o.p[1],l2=dx*dx+dy*dy,f=cl(((u-o.p[0])*dx+(v-o.p[1])*dy)/l2,0,1),d=Math.hypot(u-o.p[0]-dx*f,v-o.p[1]-dy*f)+1.2*Z.n(x,y,.25,715);if(d<1.7){t[i]=1;S.r[i]=3;e[i]=0}})}
  {const j=1+(st+1)%n,o=I[j];Z.each((i,u,v,x,y)=>{if(t[i]!==3||S.f[i])return;const dx=u0-o.p[0],dy=v0-o.p[1],f=cl(((u-o.p[0])*dx+(v-o.p[1])*dy)/(dx*dx+dy*dy),0,1),d=Math.hypot(u-o.p[0]-dx*f,v-o.p[1]-dy*f)+1.2*Z.n(x,y,.25,716);if(d<1.9){t[i]=1;S.r[i]=3;e[i]=0}})}
  const M=I[0].p,h1=Z.house(Math.round(M[0]-3.4*q)-1,Math.round(M[1]-1.6)-1,Math.round(M[0]-3.4*q)+2,Math.round(M[1]-1.6)+1,1,0,{k:'cottage',mat:2,rooms:1,h:2}),h2=T>1?Z.house(Math.round(M[0]+3*q)-1,Math.round(M[1]+1)-1,Math.round(M[0]+3*q)+1,Math.round(M[1]+1)+1,-1,0,{k:'cottage',mat:2,rooms:1,h:2}):0;Z.put(b,M[0],M[1]+.6,{t:'F',s:.85});Z.gear(b,...M,[['X',.6,-2.4,.8],['B',1.5,-2,.75],['B',-.6,2.6,.75]]);
  for(let j=0;j<3;j++){const a=b()*6.283;raft(u0+Math.cos(a)*(8.6)*q,v0+Math.sin(a)*7*q,b()*6)}for(let j=1;j<=n;j++)if(b()<.5)Z.gear(b,...I[j].p,[[b()<.5?'X':'B',.8,.6,.8]]);
  grow({off:(u,v)=>Math.hypot((u-u0)/I[0].R,(v-v0)/I[0].rv)<1?.12:1,d:.75,dead:30});Z.smooth();Z.done('isles',[...M,3.8*q+1],{two:h2,hut:h1},(u,v)=>Math.hypot((u-u0)/(I[0].R+2),(v-v0)/(I[0].rv+2))<1)}
 else if(kind==='mound'){const Ru=(7.4+1.2*r())*q,Rv=(6+r())*q,an=r()*3,Dw=(u,v)=>Math.hypot((u-u0)/(24*q),(v-v0)/(19*q))*(1+.45*(vn(u*.1,v*.1,sd+717)-.5));soak((u,v)=>-.27*sm(1.1,.6,Dw(u,v)),.3,.62);
  const a1=r()*6.283,spit=a=>dyke([[u0+Math.cos(a)*Ru,v0+Math.sin(a)*Rv],[u0+Math.cos(a+.18)*15*q,v0+Math.sin(a+.18)*12*q],[u0+Math.cos(a-.1)*25*q,v0+Math.sin(a-.1)*20*q],Z.rim(u0,v0,a)],1.4*q);spit(a1);if(r()<.6||T>1)spit(a1+2.2+r());
  Z.blob(u0,v0,Ru+2,Rv+2,an,718,(i,d)=>{t[i]=0;S.r[i]=0;e[i]=1},.3);Z.rise(u0,v0,Ru,Rv,an,fs,[a1,a1+2.1,a1-1.9],{n:0,amp:.28});for(const a of [a1,a1+2.1,a1-1.9])Z.way(r,[u0+Math.cos(a)*(Ru+fs*.6+2.5),v0+Math.sin(a)*(Rv+fs*.6+2.5)],a,1,'t',{wig:.14,no:1,free:1});
  // the grave: kerb stones round the top, the passage and its capstone, some of it robbed
  for(let j=0;j<9;j++){const a=j*.698+.2,p=[u0+Math.cos(a)*Ru*.74,v0+Math.sin(a)*Rv*.74];if(b()<.8&&Z.free(...p,.5))Z.put(b,...p,{t:'Q',v:b()<.72?0:1,s:.85+.3*b(),a:b()*6})}Z.put(b,u0,v0,{t:'Q',v:2,s:1.3,a:Z.ang(Math.cos(a1),Math.sin(a1))});for(let j=0;j<6;j++){const p=[u0+(b()*2-1)*(Ru+5),v0+(b()*2-1)*(Rv+5)];if(Z.free(...p,.4)&&Math.hypot(p[0]-u0,p[1]-v0)>3)Z.put(b,...p,{t:b()<.7?'O':'K',s:.7+.3*b(),a:b()*6})}
  // dead trees standing in the wet all round, trunks down between them
  for(let j=0;j<150*k*k;j++){const a=b()*6.283,d=.36+.8*Math.sqrt(b()),u=u0+Math.cos(a)*d*24*q,v=v0+Math.sin(a)*d*19*q,i=Z.iu(u,v);if(i<0||!wet(i)||S.f[i]||S.c[i]&48||!sFree(...Z.P(u,v),.75))continue;Z.put(b,u,v,{t:'k',s:.8+.55*b()})}
  for(let j=0;j<9;j++){const a=b()*6.283,d=.5+.5*b(),u=u0+Math.cos(a)*d*22*q,v=v0+Math.sin(a)*d*17*q,z=b()*3.14,h=1.2+b();if(Z.iu(u,v)>=0&&Z.iu(u+Math.cos(z)*h,v+Math.sin(z)*h)>=0)Z.put(b,u-Math.cos(z)*h,v-Math.sin(z)*h,{t:'l',du:Math.cos(z)*h*2,dv:Math.sin(z)*h*2,s:.95})}
  grow({off:(u,v)=>Math.hypot((u-u0)/Ru,(v-v0)/Rv)<1.05?0:1,dead:14});Z.smooth();Z.done('mound',[u0,v0,3.8*q+1],{},(u,v)=>Math.hypot((u-u0)/Ru,(v-v0)/Rv)<1.05)}
 else{const P=Z.course(r,u0,v0,V*.42,'ess').map((p,j)=>j===1||j===3?[p[0],p[1]+(r()-.5)*8]:p),wig=[];P.forEach((p,j)=>{wig.push(p);if(j<4){const n=P[j+1];wig.push([(p[0]+n[0])/2,(p[1]+n[1])/2+(j&1?1:-1)*(6+3*r())*q])}});const l0=Z.line(wig,7),F0=l0.field(),lw=(s,g)=>(3.4+2.4*vn(s*.08,g+3,sd+719))*q;soak((u,v)=>{const z=l0.q(u,v),d=Math.abs(z[1]);return-.17*Math.exp(-(((d-13*q)/(6*q))**2))},.35,.53);
  const l=Z.stream(wig,s=>(2+.6*vn(s*.09,3,sd+720))*q+.3,{sl:9}),F=l.F,s0=l.q(u0,v0)[0],gap=[[s0+(13+4*r())*q,1],[s0-(12+4*r())*q,-1],[s0+(28+5*r())*q,-1],[s0-(27+5*r())*q,1]];
  Z.each((i,u,v,x,y)=>{if(t[i]===3&&Math.abs(F.d[i])<l.w(F.s[i])+.4)return;const s=F.s[i],g=F.d[i]<0?-1:1,d=Math.abs(F.d[i])-l.w(s)+.5*Z.n(x,y,.3,721),w=lw(s,g),br=gap.some(([a,h])=>h===g&&Math.abs(s-a)<2.6*q);if(d<w){if(br){t[i]=1;S.r[i]=3;e[i]=0}else{t[i]=0;S.r[i]=0;e[i]=d<1.3||d>w-1.3?1:2}}});
  // the crossing: a plank bridge on piles beside the fishers' weir; a raft on a rope further along
  const B=Z.span(l,s0,2,1),g=r()<.5?1:-1,side=(s,h,d)=>l.pt(s,h*(l.w(s)+d));
  for(const h of [-1,1]){const pt=[];for(let s=Math.max(2,s0-U*1.4);s<Math.min(l.len-2,s0+U*1.4);s+=6)pt.push(side(s,h,lw(s,h)*.5));if(pt.length>2)Z.road(pt,1,'t',{no:1,ford:0,cut:1,free:1})}if(B)for(const [p,d] of [[B.a,-1],[B.b,1]])Z.road([p,[p[0]+B.f[0]*d*1.6,p[1]+B.f[1]*d*1.6]],2,'d',{h0:B.h,no:1});
  for(let j=0;j<11;j++){const p=l.pt(s0+4.5*q,-l.w(s0)+j*l.w(s0)*.2),i=Z.iu(...p);if(i>=0&&t[i]===3)Z.put(b,...p,{t:'s',s:.5})}{const p=side(s0+15*q,1,-1.2);raft(...p,b()*6);raft(...side(s0-3.6*q,g,-1),Z.ang(...l.tan(s0).slice(2)))}
  const hp=side(s0-6*q,g,lw(s0,g)*.5+3.3),z=[Math.round(hp[0]),Math.round(hp[1])];Z.blob(...hp,4.8,4.4,0,722,i=>{if(Math.abs(F.d[i])<l.w(F.s[i])+.7||S.f[i])return;t[i]=0;S.r[i]=0;e[i]=2},.2);const hs=Z.house(z[0]-1,z[1]-1,z[0]+2,z[1]+1,0,0*g||1,{k:'cottage',mat:2,rooms:1,h:2});const m=B?(g*(l.q(...B.b)[1])>0?B.b:B.a):side(s0,g,2);Z.gear(b,...m,[['X',B?B.f[1]*2.2:2.2,B?B.f[0]*2.2:0,.8],['B',B?-B.f[1]*2:-2,B?-B.f[0]*2:0,.75]]);
  // an old loop the river has left behind
  {const s=s0-g*18*q,c=side(s,-g,13*q);for(let j=0;j<=14;j++){const a=j/14*3.6+.4,p=[c[0]+Math.cos(a)*7*q,c[1]+Math.sin(a)*4.6*q];Z.blob(...p,1.7,1.5,0,723,i=>{if(S.f[i]||S.c[i]&48||e[i]>1)return;t[i]=3;S.r[i]=0;e[i]=-1},.3)}}
  grow({off:(u,v)=>{const z=l.q(u,v);return Math.abs(z[0]-s0)<9*q&&Math.abs(z[1])<8*q?.12:1},d:.7});Z.smooth();Z.done('levee',[...m,3.7*q+1],{bridge:B,hut:hs},(u,v)=>{const z=l.q(u,v);return Math.abs(z[0]-s0)<9*q&&Math.abs(z[1])<9*q})}};
