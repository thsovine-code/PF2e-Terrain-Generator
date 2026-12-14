// ===== Combined scenes =====
// Scenes > Combine with: two scenes on one map.
//  Side by side: the map is cut across its long side; each scene is built in its own part (the first takes the side the seed
//   picks), then the seam is blended: along a wavering line the two sides trade ground, cover and biome for a few squares,
//   heights are eased across it, paths near the seam are joined across, and every patch of ground is made reachable.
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
// The map (or the outlined region) cut in two across its long side: [box of the first scene, box of the second, seam info].
function comboSplit(RG,sd){const hz=(RG[2]-RG[0])>=(RG[3]-RG[1]),lo=hz?RG[0]:RG[1],hi=hz?RG[2]:RG[3],mid=Math.round((lo+hi+1)/2),
  a=hz?[RG[0],RG[1],mid-1,RG[3]]:[RG[0],RG[1],RG[2],mid-1],b=hz?[mid,RG[1],RG[2],RG[3]]:[RG[0],mid,RG[2],RG[3]],flip=hash(sd,5,2207)<.5;
 return {A:flip?b:a,B:flip?a:b,hz,mid,RG}}
// Level the two sides before blending: the difference between their ground along the seam (medians of the dry squares
// within 4 of it) is taken out by raising the low side when it has no water, else by lowering the high side (lowering
// never leaves water above the water level). Buildings come down and go up again on the moved ground; stairs keep
// meeting it; shapes remember it moved, as with Invert heights.
function comboLevel(sp){const {hz,mid,RG}=sp,{e,t}=S,side=i=>(hz?i%W:(i/W|0))<mid?0:1,box=[[],[]],near=[[],[]];
 for(let y=RG[1];y<=RG[3];y++)for(let x=RG[0];x<=RG[2];x++){const i=y*W+x,k=side(i);box[k].push(i);if(t[i]<3&&Math.abs((hz?x:y)+.5-mid)<4)near[k].push(e[i])}
 if(!near[0].length||!near[1].length)return 0;const med=a=>{a.sort((p,q)=>p-q);return a[a.length>>1]},m=[med(near[0]),med(near[1])],hiK=m[0]>m[1]?0:1,d=Math.abs(m[0]-m[1]);
 if(d<CLF)return 0;const wet=k=>box[k].some(i=>t[i]===3),k=wet(1-hiK)?hiK:1-hiK,dd=k===hiK?-d:d,K=new Set(box[k].filter(i=>!S.l[i]));
 const BB=BL.filter(b=>K.has(b.y0*W+b.x0));BB.forEach(bRestore);
 for(const i of K)e[i]=cl(e[i]+dd,-8,24);
 for(const o of OB){for(const A of [o.u,o.fz])if(A)A.c.forEach((i,j)=>{if(K.has(i))A.e[j]=cl(A.e[j]+dd,-8,24)});
  if((o.cells||[]).some(i=>K.has(i))){if(o.k==='terrace'&&o.h!=null)o.h=cl(o.h+dd,-8,24);if(o.k==='flight'&&o.e1!=null)o.e1=cl(o.e1+dd,-8,24)}}
 BB.forEach(b=>bBuild(b));const wm=wmax();for(const i of K)if(t[i]===3&&e[i]>wm)t[i]=0;return dd}
// Blend the seam. u runs along it, v across; s(u) is the wavering line the two sides meet on.
function comboSeam(sp,sd){const {hz,mid,RG}=sp,{e,t}=S,B=5,U0=hz?RG[1]:RG[0],U1=hz?RG[3]:RG[2],V0=hz?RG[0]:RG[1],V1=hz?RG[2]:RG[3],
  ix=(u,v)=>hz?u*W+v:v*W+u,stm=new Set(ST.map(q=>q.y*W+q.x)),fixed=i=>S.f[i]||S.l[i]||stm.has(i)||t[i]>=4||(S.c[i]&(32|64)),
  s=u=>mid+(vn(u*.09,sd*.001,2211)-.5)*10+(vn(u*.37,sd*.001,2212)-.5)*1.5;
 comboLevel(sp);
 // trade ground across the line: a square on the first side of its box but past the line takes its mirror image's ground,
 // and the mirror image of its trees, bushes and rocks
 const tr=new Map(),e0=e.slice(),t0=t.slice(),r0=S.r.slice(),b0=S.b.slice(),g0=S.g.slice(),c0=S.c.slice();
 for(let u=U0;u<=U1;u++){const su=s(u);for(let v=Math.max(V0,mid-7);v<=Math.min(V1,mid+6);v++){const i=ix(u,v),m=2*mid-1-v;if(m<V0||m>V1)continue;const j=ix(u,m);
  if((v<mid)===(v+.5<su))continue;if(fixed(i)||fixed(j)||t0[i]>=4||t0[j]>=4)continue;
  e[i]=e0[j];t[i]=t0[j];S.r[i]=r0[j];S.b[i]=b0[j];S.g[i]=(g0[i]&~1024)|(g0[j]&1024);S.c[i]=(c0[i]&~3)|(c0[j]&3);tr.set(i,j)}}
 const nat=p=>p.g&&!p.bid&&!p.o&&!isCamp(p)&&!isFurn(p)&&p.t!=='l',cellOf=p=>(p.y|0)*W+(p.x|0),add=[];
 for(const p of PR)if(nat(p)){const q=Object.assign({},p);if(hz)q.x=2*mid-p.x;else q.y=2*mid-p.y;const i=cellOf(q);if(q.x>=0&&q.y>=0&&q.x<W&&q.y<H&&tr.get(i)===cellOf(p))add.push(q)}
 PR=PR.filter(p=>!(nat(p)&&tr.has(cellOf(p)))).concat(add);
 // ease heights across the seam (big drops stay as cliffs, which connect then ramps or the climbers use)
 const f=Float32Array.from(e);for(let it=0;it<6;it++){const n=f.slice();
  for(let u=U0;u<=U1;u++){const su=s(u);for(let v=Math.max(V0,mid-B);v<=Math.min(V1,mid+B-1);v++){const i=ix(u,v);if(fixed(i))continue;const w=1-Math.abs(v+.5-su)/B;if(w<=0)continue;
   let sm=0,c=0;for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1]]){const U=u+du,V=v+dv;if(U<U0||U>U1||V<V0||V>V1)continue;const j=ix(U,V);if(Math.abs(f[j]-f[i])>=2*CLF)continue;sm+=f[j];c++}
   if(c)n[i]=f[i]+(sm/c-f[i])*.7*w}}f.set(n)}
 const wm=wmax();for(let i=0;i<W*H;i++){if(fixed(i))continue;const v=Math.round(f[i]);if(v!==e[i]){e[i]=cl(v,-8,24);if(t[i]===3&&e[i]>wm)t[i]=0}}
 // join paths across: from up to two path or road squares near the seam on one side to the nearest path on the other
 const side=i=>{const v=hz?i%W:(i/W|0);return v<mid?0:1},near=[[],[]];
 for(let u=U0;u<=U1;u++)for(let v=Math.max(V0,mid-7);v<=Math.min(V1,mid+6);v++){const i=ix(u,v);if(S.c[i]&48)near[side(i)].push([u,Math.abs(v+.5-mid),i])}
 const from=near[0].length>=near[1].length?0:1,to=1-from,seeds=[];
 if(near[to].length||near[from].length)for(const q of near[from].sort((a,b)=>a[1]-b[1])){if(seeds.every(p=>Math.abs(p[0]-q[0])>=10))seeds.push(q);if(seeds.length>=2)break}
 let joined=0;for(const q of seeds){const p=route(q[2],i=>side(i)===to&&(S.c[i]&48)>0,sd+2220+q[0]);if(p&&p.length<4*B+(hz?H:W)/2){markRoute(p,16);joined++}}
 connect(RG,sd+2230);return joined}
function runCombo(a,b,mode){const sd=(+$('#gsd').value)|0,reg0=reg,rm0=rmask,RG=reg||[0,0,W-1,H-1];
 if(mode==='b'){runScene(a,{list:blendRecipe(a,b)});return}
 push();const sp=comboSplit(RG,sd);rmask=null;
 try{reg=sp.A;runScene(a,{noPush:1,noLook:1,sd});reg=sp.B;runScene(b,{noPush:1,noLook:1,keepStruct:1,sd:seedOf(sd,'combo:'+b)});
  reg=RG;comboSeam(sp,sd)}finally{reg=reg0;rmask=rm0}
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
