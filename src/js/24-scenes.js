// ===== Scenes built on the toolkit =====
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
