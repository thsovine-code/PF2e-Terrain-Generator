// ===== Combined scenes =====
// Scenes > Combine with: two scenes on one map.
//  Side by side: the map is cut across its long side along a winding line; each scene is built in its own part (the first
//   takes the side the seed picks) and kept to it, then the seam is blended: the sides are levelled to meet, heights are
//   eased across the line, paths near it are joined across, and every patch of ground is made reachable.
//  Blended: one recipe. The first scene gives the land (hills, water, ledges, mesas, peaks, and a landform it is built
//   round: a cove's sea, a pass's valley, a ford's river), its vegetation, cover, features and look; the second gives the
//   centrepiece (a town, a castle, ruins, a camp). The result keeps the second scene's need for open lanes or not.
const STEP_LAND=new Set(['hills','lake','rivr','mud','ledge','plat','rav','mount','mterr']),
 STEP_DRESS=new Set(['outposts','woods','prp','scat','ridge']),STEP_TAIL=new Set(['ecology','lanes','thin','feats','converge','connect']),
 // centrepieces that are themselves the lie of the land, kept from the first scene in a blend
 STEP_FORM=new Set(['cove','pass','ambush','ford','causeway','bridge']);
function blendRecipe(a,b){const A=SC2[a],B=SC2[b],pick=(L,f)=>L.filter(s=>f(s[0])),core=n=>!STEP_LAND.has(n)&&!STEP_DRESS.has(n)&&!STEP_TAIL.has(n),
  fa=A.find(s=>s[0]==='feats'),ln=B.find(s=>s[0]==='lanes'),set=fa?fa[3]:'open',
  // the second scene's own landform is dropped when the first brings one (two rivers or two seas would fight over the middle)
  formA=pick(A,n=>STEP_FORM.has(n)),landA=formA.some(f=>f[0]!=='causeway'&&f[0]!=='bridge'),coreB=pick(B,n=>core(n)&&!(landA&&STEP_FORM.has(n)&&n!=='causeway'&&n!=='bridge'));
 return [...pick(A,n=>STEP_LAND.has(n)),...formA,...coreB.filter(s=>!formA.some(f=>f[0]===s[0])),...pick(A,n=>STEP_DRESS.has(n)),...TAIL(set,ln?ln[2]:0)]}
// The map (or the outlined region) cut in two across its long side along a winding line. s(u) is where the line crosses
// row (or column) u: it swings about a fifth of the width either way in long bends, with smaller meanders and a ragged
// edge, never closer than a quarter of the width to either side. side[i]: 0 for the first scene's ground, 1 for the
// second's, -1 outside. Each scene's centre is put deep in its own ground, away from the bends of the line.
function comboSplit(RG,sd,base){const hz=(RG[2]-RG[0])>=(RG[3]-RG[1]),lo=hz?RG[0]:RG[1],hi=hz?RG[2]:RG[3],span=hi-lo+1,mid=(lo+hi+1)/2,
  U0=hz?RG[1]:RG[0],U1=hz?RG[3]:RG[2],L=U1-U0+1,flip=hash(sd,5,2207)<.5,n=(u,f,k)=>cl((vn(u*f,sd*.001,k)-.5)*2.6,-1,1),
  sv=new Float32Array(L);for(let u=U0;u<=U1;u++)sv[u-U0]=cl(mid+span*(.2*n(u,2.4/L,2211)+.07*n(u,7.5/L,2212))+.7*n(u,.5,2213),lo+span*.25,hi+1-span*.25);
 const s=u=>sv[cl(u,U0,U1)-U0],side=new Int8Array(W*H).fill(-1),M=[new Uint8Array(W*H),new Uint8Array(W*H)],box=[[W,H,-1,-1],[W,H,-1,-1]],cs=[[0,0,0,0,0,0],[0,0,0,0,0,0]];
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x;if(base&&!base[i])continue;const u=hz?y:x,v=hz?x:y,d=v+.5-s(u);let k=d<0?0:1;if(flip)k=1-k;
  side[i]=k;M[k][i]=1;const B=box[k];if(x<B[0])B[0]=x;if(y<B[1])B[1]=y;if(x>B[2])B[2]=x;if(y>B[3])B[3]=y;
  const c=cs[k];c[0]+=x+.5;c[1]+=y+.5;c[2]++;if(Math.abs(d)>span*.2){c[3]+=x+.5;c[4]+=y+.5;c[5]++}}
 const cen=cs.map(c=>c[5]>20?[c[3]/c[5],c[4]/c[5]]:[c[0]/Math.max(1,c[2]),c[1]/Math.max(1,c[2])]);
 return {hz,RG,s,side,M,box,cen,U0,U1,mid,span}}
// A scene built in one part keeps to it: whatever it changed outside its mask M is put back afterwards (ground, walls,
// props, stairs), and a building it put up that reaches outside comes down again with its furniture.
function comboGuard(M,fn){const K=['e','t','r','l','g','k','b','f','c'],s0={};for(const k of K)s0[k]=S[k].slice();
 const hw0=S.hw.slice(),vw0=S.vw.slice(),P0=new Set(PR),ST0=new Set(ST),BL0=new Set(BL),out=i=>!M[i],cellOf=p=>cl(p.y|0,0,H-1)*W+cl(p.x|0,0,W-1);
 fn();
 const gone=new Set();for(const b of BL){if(BL0.has(b))continue;let o=false;for(let y=b.y0;y<=b.y1&&!o;y++)for(let x=b.x0;x<=b.x1;x++)if(x<0||y<0||x>=W||y>=H||out(y*W+x)){o=true;break}if(o){bRestore(b);gone.add(b)}}
 if(gone.size){const ids=new Set([...gone].map(b=>b.id));BL=BL.filter(b=>!gone.has(b));PR=PR.filter(p=>!(p.bid&&ids.has(p.bid)))}
 for(const k of K){const a=S[k],o=s0[k];for(let i=0;i<W*H;i++)if(out(i))a[i]=o[i]}
 for(let y=0;y<=H;y++)for(let x=0;x<W;x++){const A=y>0?(y-1)*W+x:-1,B=y<H?y*W+x:-1;if((A<0||out(A))&&(B<0||out(B)))S.hw[y*W+x]=hw0[y*W+x]}
 for(let y=0;y<H;y++)for(let x=0;x<=W;x++){const A=x>0?y*W+x-1:-1,B=x<W?y*W+x:-1;if((A<0||out(A))&&(B<0||out(B)))S.vw[y*(W+1)+x]=vw0[y*(W+1)+x]}
 const PN=new Set(PR);PR=PR.filter(p=>P0.has(p)||!out(cellOf(p)));for(const p of P0)if(out(cellOf(p))&&!PN.has(p))PR.push(p);
 const SN=new Set(ST);ST=ST.filter(q=>ST0.has(q)||!out(q.y*W+q.x));for(const q of ST0)if(out(q.y*W+q.x)&&!SN.has(q))ST.push(q)}
// Level the two sides before blending: the difference between their ground along the line (medians of the dry squares
// within 4 of it) is taken out by raising the low side when it has no water, else by lowering the high side (lowering
// never leaves water above the water level). Buildings come down and go up again on the moved ground; stairs keep
// meeting it; shapes remember it moved, as with Invert heights.
function comboLevel(sp){const {hz,s,side}=sp,{e,t}=S,box=[[],[]],near=[[],[]];
 for(let i=0;i<W*H;i++){const k=side[i];if(k<0)continue;box[k].push(i);const x=i%W,y=i/W|0;if(t[i]<3&&Math.abs((hz?x:y)+.5-s(hz?y:x))<4)near[k].push(e[i])}
 if(!near[0].length||!near[1].length)return 0;const med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1]},m=[med(near[0]),med(near[1])],hiK=m[0]>m[1]?0:1,d=Math.abs(m[0]-m[1]);
 if(d<CLF)return 0;const wet=k=>box[k].some(i=>t[i]===3),k=wet(1-hiK)?hiK:1-hiK,dd=k===hiK?-d:d,K=new Set(box[k].filter(i=>!S.l[i]));
 const BB=BL.filter(b=>K.has(b.y0*W+b.x0));BB.forEach(bRestore);
 for(const i of K)e[i]=cl(e[i]+dd,-8,24);
 for(const o of OB){for(const A of [o.u,o.fz])if(A)A.c.forEach((i,j)=>{if(K.has(i))A.e[j]=cl(A.e[j]+dd,-8,24)});
  if((o.cells||[]).some(i=>K.has(i))){if(o.k==='terrace'&&o.h!=null)o.h=cl(o.h+dd,-8,24);if(o.k==='flight'&&o.e1!=null)o.e1=cl(o.e1+dd,-8,24)}}
 BB.forEach(b=>bBuild(b));const wm=wmax();for(const i of K)if(t[i]===3&&e[i]>wm)t[i]=0;return dd}
// Blend the seam: level the sides, ease heights across the line, join paths across it, make every patch reachable.
function comboSeam(sp,sd){const {hz,s,side,RG}=sp,{e,t}=S,B=5,stm=new Set(ST.map(q=>q.y*W+q.x)),fixed=i=>S.f[i]||S.l[i]||stm.has(i)||t[i]>=4||(S.c[i]&(32|64)),
  dist=i=>{const x=i%W,y=i/W|0;return Math.abs((hz?x:y)+.5-s(hz?y:x))};
 comboLevel(sp);
 // ease heights across the line (big drops stay as cliffs, which connect then ramps or the climbers use)
 const f=Float32Array.from(e),band=[];for(let i=0;i<W*H;i++)if(side[i]>=0&&!fixed(i)&&dist(i)<B)band.push(i);
 for(let it=0;it<6;it++){const n=f.slice();for(const i of band){const w=1-dist(i)/B,x=i%W,y=i/W|0;let sm=0,c=0;
  for(const [dx,dy] of D){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=W||Y>=H)continue;const j=Y*W+X;if(side[j]<0||Math.abs(f[j]-f[i])>=2*CLF)continue;sm+=f[j];c++}
  if(c)n[i]=f[i]+(sm/c-f[i])*.7*w}f.set(n)}
 const wm=wmax();for(const i of band){const v=Math.round(f[i]);if(v!==e[i]){e[i]=cl(v,-8,24);if(t[i]===3&&e[i]>wm)t[i]=0}}
 // join paths across: from up to two path or road squares near the line on one side to the nearest path on the other
 const near=[[],[]];for(let i=0;i<W*H;i++){if(side[i]<0||!(S.c[i]&48))continue;const d=dist(i);if(d<7)near[side[i]].push([hz?i/W|0:i%W,d,i])}
 const from=near[0].length>=near[1].length?0:1,to=1-from,seeds=[];
 for(const q of near[from].sort((a,b)=>a[1]-b[1])){if(seeds.every(p=>Math.abs(p[0]-q[0])>=10))seeds.push(q);if(seeds.length>=2)break}
 let joined=0;for(const q of seeds){const p=route(q[2],i=>side[i]===to&&(S.c[i]&48)>0,sd+2220+q[0]);if(p&&p.length<4*B+sp.span){markRoute(p,16);joined++}}
 connect(RG,sd+2230);return joined}
function runCombo(a,b,mode){const sd=(+$('#gsd').value)|0,reg0=reg,rm0=rmask,RG=reg||[0,0,W-1,H-1];
 if(mode==='b'){runScene(a,{list:blendRecipe(a,b)});return}
 // the old map's generated walls and stairs go first, so the guards cannot put them back outside a scene's part
 push();clearStruct();const sp=comboSplit(RG,sd,rm0);
 try{reg=sp.box[0];rmask=sp.M[0];comboGuard(sp.M[0],()=>runScene(a,{noPush:1,noLook:1,sd,cen:sp.cen[0]}));
  reg=sp.box[1];rmask=sp.M[1];comboGuard(sp.M[1],()=>runScene(b,{noPush:1,noLook:1,keepStruct:1,sd:seedOf(sd,'combo:'+b),cen:sp.cen[1]}));
  reg=RG;rmask=rm0;comboSeam(sp,sd)}finally{reg=reg0;rmask=rm0}
 applyLook(a);render();autosave()}
// The second list repeats the scenes (less the cave, which has no outdoor seam to share) with "Nothing" first.
{const s2=$('#gsn2');if(s2){s2.innerHTML='<option value="">Nothing</option>'+$('#gsn').innerHTML;const cv=s2.querySelector('option[value="cave"]');if(cv){const g=cv.parentNode;cv.remove();if(g.tagName==='OPTGROUP'&&!g.children.length)g.remove()}s2.value=''}}
const comboOn=()=>{const s2=$('#gsn2');return s2&&s2.value&&$('#gsn').value!=='cave'?s2.value:''};
const comboUI=()=>{const b=comboOn(),m=$('#gcmL');if(m)m.style.display=b?'':'none';const n=$('#snote');if(!n)return;const a=$('#gsn').value;
 n.textContent=b?($('#gcm').value==='b'?'Blended: the land, water and look of '+sname(a)+' round the centrepiece of '+sname(b)+'. ':'Side by side: '+sname(a)+' and '+sname(b)+' share the map, each in its own half, joined along a blended seam. ')+'First: '+(SNOTE[a]||'')+' Second: '+(SNOTE[b]||''):(SNOTE[a]||'')};
const sname=v=>{const o=$('#gsn').querySelector('option[value="'+v+'"]');return o?o.textContent:v};
$('#gsn').onchange=$('#gsn2')?($('#gsn2').onchange=$('#gcm').onchange=comboUI):snoteUI;
$('#gs').onclick=()=>{comboUI();const a=$('#gsn').value,b=comboOn(),m=$('#gcm')?$('#gcm').value:'s';lastGen=b?()=>runCombo(a,b,m):()=>runScene(a);pvRun(lastGen)};
comboUI();
