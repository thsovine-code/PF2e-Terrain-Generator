// ---- Panel helpers: encounter notes for what is on the map, Look presets and section summaries, slider readouts,
// the File menu and the grid button. Functions here are declarations so loadSnap (01-core) can call notesUI early.

// The scenes on the map (ONMAP), as names and as an arrangement sentence.
function scnNames(q){return q&&q.s?q.s.map(sname):[]}
function scnHow(q){const n=scnNames(q);if(n.length<2)return'';
 if(q.m==='r')return'Generated into parts of the map with the Region tool: '+n.join(', ')+'.';
 if(q.m==='b')return'Blended: the land, water and look of '+n[0]+' round the centrepiece of '+n[1]+(n[2]?', with '+n[2]+' in its own part beside them.':'.');
 return n[2]?'Side by side: '+n[0]+' takes one side of the map; '+n[1]+' and '+n[2]+' share the other, meeting along winding, blended seams.':'Side by side: '+n[0]+' and '+n[1]+' share the map, each in its own part, meeting along a winding, blended seam.'}
// A scene generated into a Region joins what is on the map (at most four names, latest last); otherwise it replaces it.
// l holds the layout each one got (24n).
function scnAdd(nm,inRegion,lay){const q=ONMAP,o=[nm,lay||''];if(!inRegion||!q||!q.s||!q.s.length)return{s:[nm],l:[o[1]]};const a=q.s.map((x,i)=>[x,(q.l||[])[i]||'']).filter(x=>x[0]!==nm).concat([o]).slice(-4),r={s:a.map(x=>x[0]),l:a.map(x=>x[1])};if(a.length>1)r.m='r';return r}
// Greys a layer canvas pixel by pixel, keeping its transparency (Export layers with Grayscale on).
function grayLayer(c){const g=c.getContext('2d'),im=g.getImageData(0,0,c.width,c.height),d=im.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const v=Math.round(d[i]*.299+d[i+1]*.587+d[i+2]*.114);d[i]=d[i+1]=d[i+2]=v}g.putImageData(im,0,0)}
// Each note reads: what the place is, who holds it, then "Ways in:" and "Rule idea:", which get their own lines.
const noteParts=t=>(t||'').split(/ (?=Ways in:|Rule idea:)/);
function notesUI(){const q=ONMAP,n=scnNames(q),om=$('#onmap'),box=$('#snote'),sum=$('#encS');if(!box)return;
 const lbl=n.join(' + ')+(n.length>1?(q.m==='b'?' (blended)':q.m==='r'?' (in regions)':' (side by side)'):'');
 if(om)om.textContent=n.length?'On the map: '+lbl:'Nothing generated on this map yet.';
 if(sum)sum.textContent=n.length?n.join(' + '):'none yet';
 box.textContent='';
 if(!n.length){const p=document.createElement('p');p.className='note';p.textContent='Generate a scene and its notes appear here: who holds the ground, the ways in, and a rule idea.';box.append(p);return}
 const how=scnHow(q);if(how){const p=document.createElement('p');p.className='note';p.textContent=how;box.append(p)}
 q.s.forEach((k,i)=>{const h=document.createElement('h4'),N=noteOf(q,i);h.textContent=n[i]+(N.n?': '+N.n:'');box.append(h);
  noteParts(N.t).forEach(t=>{const p=document.createElement('p'),m=/^(Ways in:|Rule idea:)\s*/.exec(t);if(m){const b=document.createElement('b');b.textContent=m[1]+' ';p.append(b,t.slice(m[0].length))}else p.textContent=t;box.append(p)})})}
// The notes as plain lines of at most w characters, for the print PDF.
function notesLines(w){const q=ONMAP,n=scnNames(q);if(!n.length)return[];const out=['Encounter notes - '+n.join(' + '),''],wrap=t=>{let l='';for(const word of t.split(/\s+/)){if(l&&(l+' '+word).length>w){out.push(l);l=word}else l=l?l+' '+word:word}if(l)out.push(l)};
 const how=scnHow(q);if(how){wrap(how);out.push('')}
 q.s.forEach((k,i)=>{const N=noteOf(q,i);out.push((n[i]+(N.n?': '+N.n:'')).toUpperCase());noteParts(N.t).forEach(wrap);out.push('')});return out}
// PDF string text: plain ASCII, with the characters PDF strings treat specially escaped.
const pdfTxt=t=>t.replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-').replace(/…/g,'...').normalize('NFD').replace(/[^\x20-\x7e]/g,'').replace(/[\\()]/g,'\\$&');

// ---- Look: readouts on every slider, one-line summaries on each closed section, and presets.
const pct=v=>Math.round(+v*100)+'%',OUTF={la:v=>v+'°',gth:v=>v+' px'};
const optT=id=>{const s=$('#'+id);return s.options[s.selectedIndex]?s.options[s.selectedIndex].textContent:''};
const LSUM={lkT:()=>(+$('#sty').value<.35?'terraced':+$('#sty').value>.65?'smooth slopes':'between')+', '+optT('chs').toLowerCase()+' chasms'+($('#ncn').checked?', no canopies':''),
 lkL:()=>'sun '+$('#la').value+'°, '+(+$('#lk').value<.05?'overcast':+$('#lk').value<.4?'soft':+$('#lk').value<.75?'medium':'strong'),
 lkP:()=>'ink '+pct($('#ink').value)+', watercolour '+pct($('#pnt').value),
 lkA:()=>($('#wx').value==='none'?'clear':optT('wx').toLowerCase())+', vignette '+pct($('#vig').value)+($('#gry').checked?', grayscale':''),
 lkG:()=>$('#gon').checked?optT('gst').toLowerCase()+', '+pct($('#gop').value):'off',
 lkM:()=>$('#gmo').value==='off'?($('#dif').checked?'difficult terrain':'off'):optT('gmo').toLowerCase()+($('#dif').checked?', difficult terrain':'')};
// Presets set only the controls they list. Painterly, Clean print and Grayscale also bring a night map back to day.
const LPRE={paint:{ink:.7,pol:.5,pnt:.6,ptx:.4,vig:.35,csh:.7,aos:.6,gry:false,gon:true,gop:.35,gcol:'#000000'},
 print:{ink:.35,pol:.35,pnt:0,ptx:.15,vig:0,csh:.45,aos:.35,gry:false,gon:true,gop:.5,gcol:'#000000',wx:'none'},
 night:{tod:'n',ink:.6,pol:.5,pnt:.5,ptx:.3,vig:.6,csh:.6,aos:.6,gry:false},
 gray:{gry:true,gon:false,vig:0,ink:.7,pnt:.3,ptx:.3,wx:'none'}};
const lpSame=(k,v)=>{const el=$('#'+k);return el.type==='checkbox'?el.checked===v:typeof v==='number'?Math.abs(+el.value-v)<1e-6:el.value===v};
const lpOn=p=>Object.entries(LPRE[p]).every(([k,v])=>lpSame(k,v))&&(p==='night'||$('#tod').value!=='n');
function lookUI(){document.querySelectorAll('#p-look input[type=range]').forEach(r=>{const o=$('#'+r.id+'o');if(o)o.textContent=(OUTF[r.id]||pct)(r.value)});
 for(const id in LSUM){const s=document.querySelector('#'+id+'>summary>.sum');if(s)s.textContent=LSUM[id]()}
 const g=$('#gon').checked,b=$('#grdb');b.classList.toggle('on',g);b.setAttribute('aria-pressed',g);
 document.querySelectorAll('#lpre button').forEach(x=>x.classList.toggle('on',lpOn(x.dataset.l)));
 const os=$('#goptS');if(os)os.textContent=[optT('glay').replace(/ \(.*/,''),optT('gtier').replace(/ \(.*/,''),'level '+$('#glvl').value.replace(/^1$/,'1–4').replace(/^2$/,'5–10').replace(/^3$/,'11–20')].join(', ').toLowerCase()}
document.querySelectorAll('#lpre button').forEach(x=>x.onclick=()=>{const P=LPRE[x.dataset.l];if(x.dataset.l!=='night'&&$('#tod').value==='n')$('#tod').value='d';
 for(const [k,v] of Object.entries(P)){const el=$('#'+k);if(el.type==='checkbox')el.checked=v;else el.value=v}wxUI();lookUI();inval=2;render();autosave()});
document.querySelectorAll('#p-look input,#p-look select,#goptD select').forEach(el=>{el.addEventListener('input',lookUI);el.addEventListener('change',lookUI)});

// ---- Grid button on the map: the same switch as Look ▸ Grid ▸ Show grid.
$('#grdb').onclick=()=>{$('#gon').checked=!$('#gon').checked;lookUI();render();autosave()};

// ---- File menu.
const fmOpen=o=>{$('#fmenu').hidden=!o;$('#fmb').setAttribute('aria-expanded',o);$('#fmb').classList.toggle('on',o)};
$('#fmb').onclick=e=>{e.stopPropagation();fmOpen($('#fmenu').hidden)};
addEventListener('pointerdown',e=>{if(!$('#fmenu').hidden&&!$('#fmw').contains(e.target))fmOpen(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#fmenu').hidden){fmOpen(false);$('#fmb').focus()}});
['sv','ld','xp','xl','xpr'].forEach(i=>$('#'+i).addEventListener('click',()=>fmOpen(false)));
document.querySelectorAll('#fmenu select,#fmenu input[type=checkbox]').forEach(el=>el.addEventListener('change',()=>autosave()));
notesUI();lookUI();

// ---- Phone: the panel is a bottom sheet over the map (styles.css, max-width 820px). Three heights: tabs only (min),
// half the screen and nearly all of it. Drag the grip (or the tab row) to resize; it settles on the nearest height.
// Tapping the grip opens a closed sheet to half and closes an open one. Generating closes it so the preview shows.
let fitV=null;const phone=()=>matchMedia('(max-width:820px)').matches;
function sheetMode(){const a=$('#insp');return a.classList.contains('min')?'min':a.classList.contains('full')?'full':'half'}
function sheetOcc(){return phone()?$('#insp').getBoundingClientRect().height:0}
function sheetSet(m){const a=$('#insp'),fitted=fitV&&view.z===fitV.z&&view.x===fitV.x&&view.y===fitV.y;a.style.height='';a.classList.toggle('min',m==='min');a.classList.toggle('full',m==='full');
 $('#pcol').textContent=m==='min'?'▴':'▾';$('#pcol').title=m==='min'?'Show panel':'Hide panel';sheetVar();
 // half and full animate their height: re-fit once it has settled (closed is height:auto, which does not animate)
 if(fitted){let done=false;const go=()=>{if(done)return;done=true;a.removeEventListener('transitionend',go);fit()};a.addEventListener('transitionend',go);setTimeout(go,260)}}
// --shv: how much of the map the sheet covers, so the preview bar and messages sit above it; --tb: the tools strip
function sheetVar(){const r=document.documentElement.style;r.setProperty('--shv',sheetOcc()+'px');r.setProperty('--tb',(phone()?$('#tools').getBoundingClientRect().height:0)+'px')}
new ResizeObserver(sheetVar).observe($('#insp'));new ResizeObserver(sheetVar).observe($('#tools'));
{const g=$('#grab');let d=null;const vh=()=>innerHeight,hs=()=>({min:$('#ptabs').getBoundingClientRect().height+14,half:vh()*.45,full:vh()*.86});
 const down=e=>{if(!phone()||e.button>0)return;if(e.currentTarget!==g&&e.target.closest('button'))return;d={y:e.clientY,h:$('#insp').getBoundingClientRect().height,moved:false,id:e.pointerId,el:e.currentTarget};try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}};
 const move=e=>{if(!d||e.pointerId!==d.id)return;const dy=e.clientY-d.y;if(Math.abs(dy)>6)d.moved=true;if(!d.moved)return;const a=$('#insp');a.classList.add('drag');a.classList.remove('min');a.style.height=cl(d.h-dy,hs().min,vh()*.9)+'px';$('#pcol').textContent='▾'};
 const up=e=>{if(!d||e.pointerId!==d.id)return;const a=$('#insp');a.classList.remove('drag');
  if(d.moved){dragT=performance.now();const h=a.getBoundingClientRect().height,H=hs();sheetSet(Object.keys(H).reduce((b,k)=>Math.abs(H[k]-h)<Math.abs(H[b]-h)?k:b,'half'))}d=null};
 // a tap is a click (the one that ends a drag is ignored)
 let dragT=0;g.addEventListener('click',()=>{if(phone()&&performance.now()-dragT>300)sheetSet(sheetMode()==='min'?'half':'min')});
 for(const el of [g,$('#ptabs')]){el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}}
if(phone())sheetSet('min');sheetVar();addEventListener('resize',sheetVar);
