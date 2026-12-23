// ===== Scenes built on the toolkit =====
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
