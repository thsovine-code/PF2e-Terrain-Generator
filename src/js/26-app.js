let TABS=[{name:'Map 1'}],ct=0;
// a message that goes away by itself (say, in 25-scene-runner, shows one until the next)
const flash=(t,ms)=>{say(t);sayT=setTimeout(()=>say(''),ms||2500)};
function tabSave(t){t.snap=snap();t.und=und;t.red=red;t.ui=uiGet();t.th=$('#thm').value;t.wm=wmax();t.view={...view};t.reg=reg;t.rmask=rmask;t.ser=null}
function tabLoad(t){pvEnd(true);if(t.snap){loadSnap(t.snap);und=t.und||[];red=t.red||[];uiSet(t.ui);applyThemeName(t.th||'meadow');$('#wmx').value=t.wm;wmu();reg=t.reg||null;rmask=t.rmask||null;if(t.view)view={...t.view};else fit();scnToSel()}
 else{W=80;H=60;S=mk(W,H);PR=[];ST=[];BL=[];OB=[];GEN=genCopy(null);ONMAP=null;notesUI();und=[];red=[];reg=null;rmask=null;$('#gw').value=W;$('#gh').value=H;fit()}
 render()}
function newTab(name,copy){tabSave(TABS[ct]);const t={name:name||'Map '+(TABS.length+1)};
 if(copy){const o=TABS[ct];t.snap=o.snap;t.und=[];t.red=[];t.ui=o.ui;t.th=o.th;t.wm=o.wm;t.view={...o.view};t.reg=null;t.rmask=null}
 TABS.push(t);ct=TABS.length-1;tabLoad(t);tabsUI();autosave()}
function switchTab(i){if(i===ct)return;tabSave(TABS[ct]);ct=i;tabLoad(TABS[i]);tabsUI();autosave()}

function tabsUI(){const bar=$('#tabs');bar.textContent='';
 TABS.forEach((t,i)=>{const b=document.createElement('button');b.className='tab'+(i===ct?' on':'');b.textContent=t.name;b.title='Click to switch, double-click to rename';b.onclick=()=>switchTab(i);
  b.ondblclick=()=>{const inp=document.createElement('input');inp.value=t.name;inp.className='tabin';b.replaceWith(inp);inp.focus();inp.select();const done=()=>{t.name=inp.value.trim()||t.name;tabsUI();autosave()};inp.onblur=done;inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')inp.blur();if(e.key==='Escape'){inp.value=t.name;inp.blur()}}};
  bar.append(b)});
 const add=document.createElement('button');add.textContent='+';add.title='New map tab';add.onclick=()=>newTab();
 const dup=document.createElement('button');dup.textContent='⧉';dup.title='Duplicate this map';dup.onclick=()=>newTab(TABS[ct].name+' copy',true);
 const del=document.createElement('button');del.textContent='×';del.title='Close this map (tap twice)';let armed=0;
 del.onclick=()=>{if(TABS.length<2){flash('You need at least one map.');return}if(!armed){armed=1;del.textContent='Close?';setTimeout(()=>{armed=0;if(del.isConnected)del.textContent='×'},2500);return}
  TABS.splice(ct,1);ct=Math.min(ct,TABS.length-1);tabLoad(TABS[ct]);tabsUI();autosave()};
 bar.append(add,dup,del)}
const UIK=['strn','slnd','stop','gpu','vig','wx','wxa','ssn','tod','csh','csl','aos','ink','pol','pnt','ptx','gry','xnt','la','lk','gon','gop','gcol','gth','gst','gly','gmo','cti','dif','sty','ssk','ncn','chs','cwl','pal','scl','xg','xo','prs','ppg','rty','wmt','wkd','hst','glay','gtier','glvl','gsh','gsw','gsf','rfm','bkind','bfur','swd','srd','slot'];
const uiGet=()=>({...Object.fromEntries(UIK.map(k=>{const el=$('#'+k);return[k,el.type==='checkbox'?el.checked:el.value]})),lookChs,chsPrev});
// Older saves: Auto season, slope-mark styles and separate contour/number toggles map onto the new controls.
const uiSet=o=>{if(!o)return;o={...o};if(o.ssn==='a')o.ssn='s';if(typeof o.ssk==='string')o.ssk=o.ssk!=='none';if(o.gmo===undefined&&(o.ctr!==undefined||o.enm!==undefined))o.gmo=o.ctr?'c':o.enm?'h':'off';if(o.xo===undefined&&(o.xc||o.xn))o.xo=true;
 UIK.forEach(k=>{if(o[k]===undefined)return;const el=$('#'+k);if(el.type==='checkbox')el.checked=!!o[k];else{el.value=o[k];if(el.tagName==='SELECT'&&el.selectedIndex<0)el.selectedIndex=0}});if(o.lookChs!==undefined){lookChs=!!o.lookChs;chsPrev=o.chsPrev||'0'}hstApply();gmUI();wxUI();sliUI();lookUI()};
function showPane(p){if(p==='map')setTimeout(gpuNote,0);document.querySelectorAll('.ptab').forEach(b=>b.classList.toggle('on',b.dataset.p===p));document.querySelectorAll('.pane').forEach(x=>x.hidden=x.id!=='p-'+p);if(sheetMode()==='min')sheetSet('half')}
document.querySelectorAll('.ptab').forEach(b=>b.onclick=()=>showPane(b.dataset.p));
$('#pcol').onclick=()=>sheetSet(sheetMode()==='min'?'half':'min');
$('#panb').onclick=()=>setTool(tool==='pan'?prevTool:'pan');
function nudge(d){const id={elev:'elv',ramp:'elv',raise:'est',lower:'est',terr:'trr',biome:'bsel',prop:'pty',scatter:'sct',path:'pth',rough:'rty'}[tool]||'elv',el=$('#'+id);
 if(el.tagName==='SELECT')el.selectedIndex=cl(el.selectedIndex+d,0,el.options.length-1);else{el.value=cl(+el.value+d*(id==='elv'?eStep():1),+el.min,+el.max);el.oninput&&el.oninput()}render()}
// Generators always preview: Keep, Re-roll or Cancel. Re-rolling or generating again replaces the preview; Keep leaves one undo step.
// Undoing a preview puts the map's look back, but not the generator settings (Layout, Complexity, Party level and the
// height, water and difficult-terrain sliders): those are what the person just chose for the next roll.
const GSET=['glay','gtier','glvl','gsh','gsw','gsf'],pvUI=o=>{const k=GSET.map(n=>$('#'+n).value);uiSet(o);GSET.forEach((n,j)=>$('#'+n).value=k[j]);sliUI();lookUI()};
function pvEnd(keep){if(!pv)return;if(!keep){loadSnap(pv.s);pvUI(pv.l.ui);applyThemeName(pv.l.th);und.length=pv.u;red=[];render();autosave()}pv=null;$('#pvb').hidden=true}
function pvRun(fn){if(phone()&&sheetMode()!=='min')sheetSet('min');if(pv){loadSnap(pv.s);und.length=pv.u;red=[];pvUI(pv.l.ui);applyThemeName(pv.l.th)}else pv={s:snap(),u:und.length,l:{ui:uiGet(),th:$('#thm').value}};
 gnOn=true;try{fn()}finally{gnOn=false}und.length=Math.min(und.length,pv.u+1);$('#pvb').hidden=false;render()}
$('#sty').oninput=render;$('#sty').onchange=()=>autosave();
const FLD=['e','t','r','l','g','k','b','f','c'];
function doPick(p){const x=Math.floor(p.x),y=Math.floor(p.y);if(x<0||y<0||x>=W||y>=H)return;const i=y*W+x,tr=$('#trr');$('#elv').value=S.e[i];$('#elv').oninput();tr.selectedIndex=S.f[i]?5+S.f[i]:Math.min(S.t[i],tr.options.length-1);if(S.b[i])$('#bsel').value=S.b[i]===4?0:S.b[i]-1;hstApply();flash('Picked '+S.e[i]*2.5+' ft, '+tr.options[tr.selectedIndex].textContent);setTool(prevTool==='pick'?'elev':prevTool)}
function copyReg(cut){if(!reg){flash('Draw a region with the Region tool first.');return}const [x0,y0,x2,y2]=reg,w=x2-x0+1,h=y2-y0+1,C={w,h,m:new Uint8Array(w*h),hw:[],vw:[],pr:[],st:[]};FLD.forEach(k=>C[k]=new S[k].constructor(w*h));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(inReg(x0+x,y0+y)){const i=y*w+x,gi=(y0+y)*W+x0+x;C.m[i]=1;FLD.forEach(k=>C[k][i]=S[k][gi])}
 const mm=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&C.m[y*w+x];
 for(let y=0;y<=h;y++)for(let x=0;x<w;x++)if(S.hw[(y0+y)*W+x0+x]&&(mm(x,y)||mm(x,y-1)))C.hw.push([x,y,S.hw[(y0+y)*W+x0+x]]);
 for(let y=0;y<h;y++)for(let x=0;x<=w;x++)if(S.vw[(y0+y)*(W+1)+x0+x]&&(mm(x,y)||mm(x-1,y)))C.vw.push([x,y,S.vw[(y0+y)*(W+1)+x0+x]]);
 C.pr=PR.filter(p=>mm(Math.floor(p.x)-x0,Math.floor(p.y)-y0)).map(p=>({...p,x:p.x-x0,y:p.y-y0,...(p.x1!==undefined?{x1:p.x1-x0,y1:p.y1-y0}:{})}));C.st=ST.filter(q=>mm(q.x-x0,q.y-y0)).map(q=>({...q,x:q.x-x0,y:q.y-y0}));CLIP=C;
 if(cut){push();for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(C.m[y*w+x]){const gi=(y0+y)*W+x0+x;FLD.forEach(k=>S[k][gi]=0)}
  C.hw.forEach(([x,y])=>S.hw[(y0+y)*W+x0+x]=0);C.vw.forEach(([x,y])=>S.vw[(y0+y)*(W+1)+x0+x]=0);BL=BL.filter(b=>!(mm(b.x0-x0,b.y0-y0)||mm(b.x1-x0,b.y1-y0)));PR=PR.filter(p=>!mm(Math.floor(p.x)-x0,Math.floor(p.y)-y0));ST=ST.filter(q=>!mm(q.x-x0,q.y-y0));render();autosave()}
 flash((cut?'Cut ':'Copied ')+w+'×'+h+' squares. Click to paste; Esc when done.');setTool('paste')}
function clipXf(m){const C=CLIP;if(!C){flash('Nothing copied yet.');return}const {w,h}=C;let nw=w,nh=h,cm,pm,hf,vf,sd;
 if(m==='r'){nw=h;nh=w;cm=(x,y)=>[h-1-y,x];pm=(x,y)=>[h-y,x];hf=(x,y)=>['v',h-y,x];vf=(x,y)=>['h',h-1-y,x];sd=d=>(d+1)%4}
 else if(m==='h'){cm=(x,y)=>[w-1-x,y];pm=(x,y)=>[w-x,y];hf=(x,y)=>['h',w-1-x,y];vf=(x,y)=>['v',w-x,y];sd=d=>d===1?3:d===3?1:d}
 else{cm=(x,y)=>[x,h-1-y];pm=(x,y)=>[x,h-y];hf=(x,y)=>['h',x,h-y];vf=(x,y)=>['v',x,h-1-y];sd=d=>d===0?2:d===2?0:d}
 const N={w:nw,h:nh,m:new Uint8Array(nw*nh),hw:[],vw:[],pr:[],st:[]};FLD.forEach(k=>N[k]=new C[k].constructor(nw*nh));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const [a,b]=cm(x,y),j=b*nw+a,i=y*w+x;N.m[j]=C.m[i];FLD.forEach(k=>N[k][j]=C[k][i])}
 C.hw.forEach(([x,y,v])=>{const r=hf(x,y);(r[0]==='h'?N.hw:N.vw).push([r[1],r[2],xdoor(v,m,true)])});C.vw.forEach(([x,y,v])=>{const r=vf(x,y);(r[0]==='h'?N.hw:N.vw).push([r[1],r[2],xdoor(v,m,false)])});
 N.pr=C.pr.map(p=>{const [a,b]=pm(p.x,p.y),q={...p,x:a,y:b};if(p.x1!==undefined){const [a1,b1]=pm(p.x1,p.y1);q.x1=a1;q.y1=b1}if(p.a!==undefined)q.a=m==='r'?p.a+Math.PI/2:m==='h'?-p.a:Math.PI-p.a;return q});N.st=C.st.map(q=>{const [a,b]=cm(q.x,q.y);return{...q,x:a,y:b,d:sd(q.d)}});CLIP=N;render()}
function doPaste(p){const C=CLIP;if(!C){flash('Copy a region first (Region tool, then Copy region).');return}const x0=Math.floor(p.x)-(C.w>>1),y0=Math.floor(p.y)-(C.h>>1),ins=(x,y)=>x>=0&&y>=0&&x<W&&y<H,mm=(x,y)=>x>=0&&y>=0&&x<C.w&&y<C.h&&C.m[y*C.w+x];
 for(let y=0;y<C.h;y++)for(let x=0;x<C.w;x++){if(!C.m[y*C.w+x]||!ins(x0+x,y0+y))continue;const gi=(y0+y)*W+x0+x,i=y*C.w+x;FLD.forEach(k=>S[k][gi]=C[k][i])}
 for(let y=0;y<=C.h;y++)for(let x=0;x<C.w;x++)if((mm(x,y)||mm(x,y-1))&&x0+x>=0&&x0+x<W&&y0+y>=0&&y0+y<=H)S.hw[(y0+y)*W+x0+x]=0;
 for(let y=0;y<C.h;y++)for(let x=0;x<=C.w;x++)if((mm(x,y)||mm(x-1,y))&&x0+x>=0&&x0+x<=W&&y0+y>=0&&y0+y<H)S.vw[(y0+y)*(W+1)+x0+x]=0;
 C.hw.forEach(([x,y,v])=>{if(x0+x>=0&&x0+x<W&&y0+y>=0&&y0+y<=H)S.hw[(y0+y)*W+x0+x]=v||1});C.vw.forEach(([x,y,v])=>{if(x0+x>=0&&x0+x<=W&&y0+y>=0&&y0+y<H)S.vw[(y0+y)*(W+1)+x0+x]=v||1});
 PR=PR.filter(q=>!mm(Math.floor(q.x)-x0,Math.floor(q.y)-y0));ST=ST.filter(q=>!mm(q.x-x0,q.y-y0));
 C.pr.forEach(q=>{const nx=q.x+x0,ny=q.y+y0;if(ins(Math.floor(nx),Math.floor(ny)))PR.push({...q,x:nx,y:ny,...(q.x1!==undefined?{x1:q.x1+x0,y1:q.y1+y0}:{})})});C.st.forEach(q=>{const nx=q.x+x0,ny=q.y+y0;if(ins(nx,ny))ST.push({...q,x:nx,y:ny})});render()}
function pastePrev(c){const C=CLIP,z=view.z,x0=Math.floor(hv.x)-(C.w>>1),y0=Math.floor(hv.y)-(C.h>>1);c.save();c.fillStyle='rgba(255,210,74,.22)';for(let y=0;y<C.h;y++)for(let x=0;x<C.w;x++)if(C.m[y*C.w+x]){c.fillRect(view.x+(x0+x)*z,view.y+(y0+y)*z,z,z)}
 c.globalAlpha=1;c.setLineDash([5,3]);c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(view.x+x0*z,view.y+y0*z,C.w*z,C.h*z);c.restore()}
$('#cpy').onclick=()=>copyReg(false);$('#cut').onclick=()=>copyReg(true);$('#prt').onclick=()=>clipXf('r');$('#pfh').onclick=()=>clipXf('h');$('#pfv').onclick=()=>clipXf('v');$('#pdn').onclick=()=>setTool('sel');$('#pkb').onclick=()=>setTool(tool==='pick'?prevTool:'pick');
function buildKb(){const t=TG.map(([,n,h])=>'<dt>'+h+'</dt><dd>'+n+'</dd>').join(''),m=[['R / L / M / J','Height: raise, lower, smooth, ramp'],['N','Paint: biome'],['F','Fill (Height or Paint)'],['Y','Props: scatter'],['K','Props: edit (select, move, turn, resize)'],['Del / Ctrl+D','Props: edit — delete / duplicate the selection'],['[ ] in Props: edit','Resize the selection (Shift turns it)'],['O','Walls: door'],['I','Pick from the map'],['U','Paste'],['V','Pan (toggle)'],['W A S D / arrows','Pan the map (Shift = faster)'],['[ ]','Elevation, or brush size with Shift'],['+ / −  or Ctrl+wheel','Change the tool’s main value'],['Ctrl+Z / Ctrl+Shift+Z','Undo / redo'],['Ctrl+C / X / V','Copy / cut region, paste'],['Esc','Leave paste or pick'],['Alt + paint','Remove instead of add (flips the Remove setting)'],['?','Show or hide this list']].map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('');$('#kbl').innerHTML=t+m}
const toggleKb=()=>{const o=$('#kbo');if(o.hidden)buildKb();o.hidden=!o.hidden};$('#kbb').onclick=toggleKb;$('#kbo').onclick=e=>{if(e.target===$('#kbo'))$('#kbo').hidden=true};
// the preview's Re-roll redoes what is being previewed with a new seed (the dice beside Generate always uses the scene lists)
$('#pvk').onclick=()=>pvEnd(true);$('#pvc').onclick=()=>pvEnd(false);$('#pvr').onclick=()=>{rollSeed();if(lastGen)pvRun(lastGen)};
function regUI(){const c=$('#regc');c.hidden=!reg;if(reg)c.firstElementChild.textContent=rmask?'Painted region limits generators':'Region '+(reg[2]-reg[0]+1)+'×'+(reg[3]-reg[1]+1)+' limits generators'}
async function give(name,data){let d=null;try{d=window.claude&&await window.claude.use('downloads')}catch(_){}
 if(d){try{await d.save({filename:name,data});flash('Saved '+name)}catch(err){flash(err&&err.code==='declined'?'Save cancelled.':'Could not save: '+(err&&err.code||'error'),6000)}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data]));a.download=name;a.click();flash('Downloaded '+name)}
const fnameD=(x,ex)=>(TABS[ct].name.replace(/[^a-zA-Z0-9 _-]+/g,'').trim()||'map').replace(/ +/g,'_')+'_'+W+'x'+H+(ex||'')+'.'+x;
const exOpts=px=>({...gridOpts(),gp:px?gpFor(px):0,on:$('#xg').checked,...($('#xo').checked?{}:{gm:'off',dif:false})});
// VTT layers: cast shadows on their own (the ground layer is built without them) and the tree canopy tinted for time of day.
function shadowLayer(c,px){const csh=+$('#csh').value*sun().cf,aos=+$('#aos').value;if(csh<=0&&aos<=0)return;const LA=+$('#la').value*Math.PI/180,CS=castShadow(Math.cos(LA),Math.sin(LA),csh,+$('#csl').value),GW=W*SG,GH=H*SG,cv2=document.createElement('canvas');cv2.width=GW;cv2.height=GH;
 const x=cv2.getContext('2d'),im=x.createImageData(GW,GH),d=im.data;for(let k=0;k<GW*GH;k++){const AO=castShadow.ao,a=Math.min(1,Math.min(1,CS[k]*csh*1.25)*.5+(AO?AO[k]*aos*.45:0)),o=k*4;d[o]=0;d[o+1]=25;d[o+2]=70;d[o+3]=Math.round(a*255)}x.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(cv2,0,0,W*px,H*px)}
function layerGrade(c){const t=$('#tod').value;if(t==='d')return;c.save();c.globalCompositeOperation='source-atop';c.fillStyle=t==='n'?'rgba(20,32,80,.55)':'rgba(255,140,80,.22)';c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore()}
const encImg=async c=>{let b=await toBlob(c,'image/webp',.92);if(b&&b.type==='image/webp')return[b,'webp'];b=await toBlob(c,'image/png');return[b,'png']};
const tooBig=px=>W*px>16000||H*px>16000||W*H*px*px>2.5e8,toBlob=(c,t,q)=>new Promise(r=>c.toBlob(r,t,q));
$('#xp').onclick=async()=>{const px=+$('#xpx').value;if(tooBig(px)){flash('That size is too large for the browser. Lower the pixels per square or the map size.');return}const c=document.createElement('canvas');c.width=W*px;c.height=H*px;
 draw(c.getContext('2d'),px,0,0,0,0,W,H,exOpts(px));const [b,ext]=await encImg(c);
 if(!b){flash('This browser couldn’t create the image.',6000);return}give(fnameD(ext,'_'+px+'px'),b)};
$('#xl').onclick=async()=>{const px=+$('#xpx').value;if(tooBig(px)){flash('That size is too large for the browser. Lower the pixels per square or the map size.');return}const G=exOpts(px),
 jobs=[['ground',c=>draw(c,px,0,0,0,0,W,H,{...G,on:false,gm:'off',dif:false,nocs:true,notrees:true,nowx:true,noshadow:true})],['shadows',c=>shadowLayer(c,px)],['canopy',c=>{drawProps(c,px,0,0,0,0,W,H,'trees');layerGrade(c)}],
 ['grid',c=>drawGrid(c,px,0,0,0,0,W,H,G)]];
 if($('#wx').value!=='none')jobs.push(['weather',c=>drawWeather(c,px,0,0,0,0,W,H)]);if(G.gm!=='off'||G.dif)jobs.push(['overlay',c=>gmOverlay(c,px,0,0,0,0,W,H,G)]);
 for(const [nm,f] of jobs){const c=document.createElement('canvas');c.width=W*px;c.height=H*px;f(c.getContext('2d'));if(G.gray&&nm!=='ground'&&nm!=='overlay')grayLayer(c);const [b,ext]=await encImg(c);if(!b){flash('This browser couldn’t create the image.',6000);return}await give(fnameD(ext,'_'+nm),b)}};
$('#xpr').onclick=async()=>{const inch=+$('#prs').value,[pw,ph]=$('#ppg').value==='a'?[595.28,841.89]:[612,792],mar=24,sq=72*inch,cols=Math.max(1,Math.floor((pw-2*mar)/sq)),rows=Math.max(1,Math.floor((ph-2*mar-12)/sq)),pxs=Math.max(30,Math.round(110*inch)),
 RG=reg||[0,0,W-1,H-1],nx=Math.ceil((RG[2]-RG[0]+1)/cols),ny=Math.ceil((RG[3]-RG[1]+1)/rows),N=nx*ny,G=exOpts(pxs),NT=$('#xnt').checked?notesLines(Math.floor((pw-2*mar)/5.6)):[],NL=Math.floor((ph-2*mar)/13),NP=Math.ceil(NT.length/NL);
 if(N>150){flash('That would be '+N+' pages. Pick a larger square size or set a Region first.');return}
 const enc=new TextEncoder(),parts=[],xr=[];let off=0;const wr=b=>{const u=typeof b==='string'?enc.encode(b):b;parts.push(u);off+=u.length},ob=(n,t)=>{xr[n]=off;wr(n+' 0 obj\n'+t+'\nendobj\n')};
 wr('%PDF-1.4\n');ob(1,'<< /Type /Catalog /Pages 2 0 R >>');ob(2,'<< /Type /Pages /Count '+(N+NP)+' /Kids ['+[...Array(N)].map((_,i)=>(4+3*i)+' 0 R').concat([...Array(NP)].map((_,j)=>(4+3*N+2*j)+' 0 R')).join(' ')+'] >>');ob(3,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
 for(let i=0;i<N;i++){const cx=i%nx,cy=i/nx|0,a=RG[0]+cx*cols,b=RG[1]+cy*rows,x1=Math.min(RG[2]+1,a+cols),y1=Math.min(RG[3]+1,b+rows),c=document.createElement('canvas');c.width=(x1-a)*pxs;c.height=(y1-b)*pxs;
  draw(c.getContext('2d'),pxs,-a*pxs,-b*pxs,a,b,x1,y1,G);const blob=await toBlob(c,'image/jpeg',.88);if(!blob){flash('This browser can’t encode JPEG.',6000);return}
  const by=new Uint8Array(await blob.arrayBuffer()),w=(x1-a)*sq,h=(y1-b)*sq,txt='Page '+(i+1)+' of '+N+' - column '+(cx+1)+', row '+(cy+1)+' - squares '+(a+1)+'-'+x1+' x '+(b+1)+'-'+y1,
   cs='q '+w+' 0 0 '+h+' '+mar+' '+(ph-mar-h)+' cm /Im Do Q BT /F1 8 Tf '+mar+' '+(mar-12)+' Td ('+txt+') Tj ET';
  ob(4+3*i,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im '+(6+3*i)+' 0 R >> /Font << /F1 3 0 R >> >> /Contents '+(5+3*i)+' 0 R >>');
  ob(5+3*i,'<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');
  xr[6+3*i]=off;wr((6+3*i)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+c.width+' /Height '+c.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+by.length+' >>\nstream\n');wr(by);wr('\nendstream\nendobj\n');
  say('Rendering print page '+(i+1)+' of '+N+'…');await new Promise(r=>setTimeout(r))}
 // the encounter notes follow the map pages in plain text, Helvetica 10 pt, as many pages as they need
 for(let j=0;j<NP;j++){const P=4+3*N+2*j,lh=13,cs='BT /F1 10 Tf '+lh+' TL '+mar+' '+(ph-mar-10)+' Td '+NT.slice(j*NL,(j+1)*NL).map(l=>'('+pdfTxt(l)+') Tj T*').join(' ')+' ET';
  ob(P,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(P+1)+' 0 R >>');ob(P+1,'<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream')}
 const xo=off,M=3*N+4+2*NP;wr('xref\n0 '+M+'\n0000000000 65535 f \n');for(let n=1;n<M;n++)wr(String(xr[n]).padStart(10,'0')+' 00000 n \n');wr('trailer\n<< /Size '+M+' /Root 1 0 R >>\nstartxref\n'+xo+'\n%%EOF');
 say('');await give(fnameD('pdf','_print_'+inch+'in'),new Blob(parts,{type:'application/pdf'}))};
const b64=u=>{let t='';for(let i=0;i<u.length;i+=8192)t+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(t)},unb64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
async function zip(u){if(!window.CompressionStream)return'b:'+b64(u);try{return'z:'+b64(new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()))}catch(_){return'b:'+b64(u)}}
async function unzip(t){const r=unb64(t.slice(2));if(t[0]==='b')return r;return new Uint8Array(await new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}
function thumb(){try{const w=200,z=w/W,c=document.createElement('canvas');c.width=w;c.height=Math.max(1,Math.round(H*z));draw(c.getContext('2d'),z,0,0,0,0,W,H,{on:false,op:0,col:'#000',w:1,gm:'off'});return c.toDataURL('image/webp',.6)}catch(_){return''}}
async function dump(){const o={app:'tactical-map-painter',v:5,name:TABS[ct].name,saved:new Date().toISOString(),W,H,sc:ONMAP,wm:wmax(),pr:PR,st:ST,bl:BL,ob:OB,ui:uiGet(),th:$('#thm').value,gen:GEN,enc:'gzip-base64',thumb:thumb()};for(const k of K)o[k]=await zip(new Uint8Array(S[k].buffer,S[k].byteOffset,S[k].byteLength));if(gmArr())o.gm=await zip(S.gm);return JSON.stringify(o)}
async function undump(t){const o=JSON.parse(t);if(o.v>5)throw'newer';
 if(typeof o.e==='string')for(const k of K){if(typeof o[k]!=='string')continue;const u=await unzip(o[k]);o[k]=new S[k].constructor(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength))}
 if(!(o.W>0&&o.H>0&&o.e.length===o.W*o.H&&o.hw.length===o.W*(o.H+1)&&o.vw.length===(o.W+1)*o.H))throw'bad';
 const n=mk(o.W,o.H);K.forEach(k=>o[k]&&n[k].set(o[k]));if(typeof o.gm==='string'){const g=await unzip(o.gm);if(g.length===o.W*GMR*o.H*GMR)n.gm=g}W=o.W;H=o.H;S=n;GMV++;OB=o.ob||[];OSEL=null;PR=o.pr||[];ST=o.st||[];BL=o.bl||[];BSEL=null;GEN=genCopy(o.gen&&o.gen.hw?o.gen:null);reg=null;rmask=null;ONMAP=o.sc||null;notesUI();scnToSel();if(o.wm!==undefined){$('#wmx').value=o.wm;wmu()}uiSet(o.ui);$('#gw').value=W;$('#gh').value=H;applyThemeName(o.th||'meadow');fit()}
$('#sv').onclick=async()=>{try{say('Preparing file…');await give(fnameD('json'),new Blob([await dump()],{type:'application/json'}))}catch(_){flash('Could not prepare the file.')}};
$('#ld').onclick=()=>$('#lf').click();
$('#lf').onchange=async e=>{const f=e.target.files[0];if(!f)return;const txt=await f.text(),from=ct;newTab(f.name.replace(/[.]json$/i,'').replace(/_\d+x\d+$/,'')||undefined);try{await undump(txt);flash('Map loaded in a new tab.');autosave()}catch(err){TABS.splice(ct,1);ct=from;tabLoad(TABS[ct]);tabsUI();flash(err==='newer'?'That file was made by a newer version of the painter.':'That file isn’t a valid map.')}e.target.value=''};
const IDB={db:null,open(){return this.db||(this.db=new Promise((res,rej)=>{const q=indexedDB.open('tmp-maps',1);q.onupgradeneeded=()=>q.result.createObjectStore('kv');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}))},
 async set(k,v){const d=await this.open();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=res;t.onerror=t.onabort=()=>rej(t.error)})},
 async get(k){const d=await this.open();return new Promise((res,rej)=>{const r=d.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}};
const svi=m=>{const el=$('#svi');el.textContent=m==='saving'?'Saving…':m==='err'?'Not saved':'Saved';el.className='svi '+m};
let saveT=0,pend=null;
// An autosaved tab is its whole snap() (01-core) plus its name and settings, so whatever an undo step keeps, autosave keeps too:
// a field added to snap() is saved without being listed again here. (Shapes and hand-painted ground were once lost that way.)
const serTab=t=>({...t.snap,name:t.name,ui:t.ui,th:t.th,wm:t.wm});
// Hand-painted ground as [value, run length, ...] for the localStorage fallback, where 64 numbers a square would not fit.
const rle=u=>{const o=[];for(let i=0;i<u.length;){let j=i+1;while(j<u.length&&u[j]===u[i])j++;o.push(u[i],j-i);i=j}return o};
const unrle=(a,n)=>{const u=new Uint8Array(n);let i=0;for(let k=0;k<a.length;k+=2){u.fill(a[k],i,i+a[k+1]);i+=a[k+1]}return u};
function autosave(){try{tabSave(TABS[ct]);const payload={v:2,cur:ct,tabs:TABS.map((t,i)=>i===ct?serTab(t):(t.ser||(t.ser=serTab(t))))};svi('saving');
 pend=async()=>{pend=null;try{await IDB.set('maps',payload);svi('ok')}catch(_){try{localStorage.setItem('tmp2',JSON.stringify({cur:payload.cur,tabs:payload.tabs.map(x=>({...x,gm:x.gm?rle(x.gm):null,rm:null,...Object.fromEntries(K.map(k=>[k,[...x[k]]]))}))}));svi('ok')}catch(__){svi('err');flash('Autosave failed. Use Save map to keep your work.')}}};
 clearTimeout(saveT);saveT=setTimeout(()=>pend&&pend(),350)}catch(_){svi('err')}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&pend){clearTimeout(saveT);pend()}});
const fromSaved=({name,ui,th,wm,...x})=>{const m=mk(x.W,x.H);K.forEach(k=>x[k]&&m[k].set(x[k]));const gm=x.gm?(Array.isArray(x.gm)?unrle(x.gm,x.W*GMR*x.H*GMR):x.gm):null;
 return{name,snap:{...x,sc:x.sc||null,gen:x.gen||null,pr:x.pr||[],st:x.st||[],bl:x.bl||[],ob:x.ob||[],gm,rg:null,rm:null,...m},und:[],red:[],ui,th:th||'meadow',wm:wm===undefined?4:wm,view:null,reg:null,rmask:null}};
try{const s2=localStorage.getItem('tmp2');if(s2){const o=JSON.parse(s2);TABS=o.tabs.map(fromSaved);ct=Math.min(o.cur||0,TABS.length-1);tabLoad(TABS[ct])}else{const s1=localStorage.getItem('tmp1');if(s1)undump(s1).catch(()=>{})}}catch(_){}
try{IDB.get('maps').then(o=>{if(o&&o.tabs&&o.tabs.length){TABS=o.tabs.map(fromSaved);ct=Math.min(o.cur||0,TABS.length-1);tabLoad(TABS[ct]);tabsUI();fit();svi('ok')}}).catch(()=>{})}catch(_){}
setTheme();ctx();say('');tabsUI();size();fit();