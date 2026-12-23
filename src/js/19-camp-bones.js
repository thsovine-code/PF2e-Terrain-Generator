// ===== Camp and bone props =====
// Tents, carts, crates, barrels and fire pits for camps; giant ribcages, monster skulls and scattered bones for boneyards.
// Inked vectors in the map's style, shaded from the sun direction, rotated by p.a (radians), casting shadows like other props.
const CAMP='TCXBFRKOGYWVEANQ',isCamp=p=>p.t.length===1&&CAMP.indexOf(p.t)>=0,
 campR=p=>p.s*(p.t==='Q'?[.42,1,.65,.4,1,.5][p.v|0]||.42:p.t==='O'&&p.v?[0,.5,1.1][p.v]:{T:1.5,C:1.3,X:.38,B:.3,F:.55,R:2.4,K:1.3,O:.45,G:.35,Y:.5,W:3.2,V:1.1,E:.55,A:1.15,N:.32}[p.t]||.4),
 BONE=['#ebe2cb','#c2b190'],
 litC=(col,f,lk)=>f>0?mixH(col,'#fff8e6',Math.min(.5,f*(.12+.3*lk))):mixH(col,'#000000',Math.min(.5,-f*(.1+.28*lk)));
// Ribs of a giant ribcage in the prop's own frame (spine along y, head toward -y): [x0,y0,cx,cy,x1,y1,w0,w1] each.
function ribGeo(p){const o=[],rg=k=>hash(p.sd,k,93);
 for(let k=0;k<7;k++){const y=-1.9+k*.55,f=1-Math.pow(Math.abs(k-2.6)/4.4,2),L=(1.15+.6*f)*(rg(k)<.15?.45+.3*rg(k+20):1);
  for(const sd of [-1,1]){const j=k*2+(sd>0?1:0);if(p.br&&rg(j+40)<.4)continue;const l=L*(.9+.2*rg(j+60))*(p.br&&rg(j+70)<.4?.5:1);o.push([sd*.16,y,sd*l*1.0,y-.28,sd*l*1.08,y+l*.32,.13,.045])}}
 return o}
// A tapering curved bone (quadratic through a control point) with a rounded tip, added to path P.
function boneCurve(P,x0,y0,cx,cy,x1,y1,w0,w1){const L=[],R=[],m=10;
 for(let j=0;j<=m;j++){const t=j/m,a=(1-t)*(1-t),b=2*(1-t)*t,c2=t*t,X=a*x0+b*cx+c2*x1,Y=a*y0+b*cy+c2*y1,tx=2*(1-t)*(cx-x0)+2*t*(x1-cx),ty=2*(1-t)*(cy-y0)+2*t*(y1-cy),tl=Math.hypot(tx,ty)||1,w=w0+(w1-w0)*t;L.push([X-ty/tl*w,Y+tx/tl*w]);R.push([X+ty/tl*w,Y-tx/tl*w])}
 const ex=x1-cx,ey=y1-cy,el=Math.hypot(ex,ey)||1;P.moveTo(L[0][0],L[0][1]);for(let j=1;j<=m;j++)P.lineTo(L[j][0],L[j][1]);P.quadraticCurveTo(x1+ex/el*w1*2,y1+ey/el*w1*2,R[m][0],R[m][1]);for(let j=m-1;j>=0;j--)P.lineTo(R[j][0],R[j][1]);P.closePath()}
function campArt(c,p,z,ox,oy,lx,ly,lk){const a=p.a||0,ca=Math.cos(a),sa=Math.sin(a),s=p.s,T=TB(bAt(p.x,p.y)),win=seasonOf(T)==='w',ink=th.ink,
  Lx=lx*ca+ly*sa,Ly=-lx*sa+ly*ca,rg=k=>hash(p.sd,k,91),ow=LWm(z)*.8*POW()/(z*s),wd=woodCol(T,win),t=p.t,
  ln=(x0,y0,x1,y1)=>{c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()},poly=pts=>{c.beginPath();pts.forEach(([x,y],k)=>k?c.lineTo(x,y):c.moveTo(x,y));c.closePath()},
  // fill a shape, then a copy nudged toward the sun clipped to it: a lit face with a shaded rim on the far side
  shapeLit=(P,c0,c1,o)=>{c.fillStyle=c0;c.fill(P);c.save();c.clip(P);c.translate(Lx*o,Ly*o);c.fillStyle=c1;c.fill(P);c.restore()};
 c.save();c.translate(ox+p.x*z,oy+p.y*z);c.rotate(a);c.scale(z*s,z*s);c.lineJoin='round';c.lineCap='round';
 if(t==='T'){// canvas tent: ridge along y, door at +y
  const w=1,l=1.45,cv=win?'#e8e6de':'#e6d9bb',dk=mixX(cv,'#6b5a40',.4),pegs=[[-1,-1],[1,-1],[-1,1],[1,1],[-1,0],[1,0]];
  c.strokeStyle=mixH(ink,'#8a7a62',.45);c.lineWidth=ow*.6;for(const [sx,sy] of pegs)ln(sx*w*.95,sy*l*.9,sx*(w+.3),sy*(l*.9+.16));
  c.fillStyle=ink;for(const [sx,sy] of pegs){c.beginPath();c.arc(sx*(w+.3),sy*(l*.9+.16),.035,0,7);c.fill()}
  const body=new Path2D();body.moveTo(-w,-l);body.quadraticCurveTo(0,-l+.08,w,-l);body.quadraticCurveTo(w-.07,0,w,l);body.quadraticCurveTo(0,l-.08,-w,l);body.quadraticCurveTo(-w+.07,0,-w,-l);body.closePath();
  c.lineWidth=ow*2.2;c.strokeStyle=ink;c.stroke(body);
  c.save();c.clip(body);c.fillStyle=litC(cv,-Lx,lk);c.fillRect(-w-.2,-l-.2,w+.2,2*l+.4);c.fillStyle=litC(cv,Lx,lk);c.fillRect(0,-l-.2,w+.2,2*l+.4);
  // canvas sags between the pegs: each slope darkens a little toward its eave, the shaded slope darkest just under the ridge,
  // soft drape folds run from the pegs up to the ridge, and a hem band runs along each eave
  for(const sx of [-1,1]){const g=c.createLinearGradient(0,0,sx*w,0),f=sx*Lx;g.addColorStop(0,f<0?'rgba(40,30,20,.18)':'rgba(255,250,235,.12)');g.addColorStop(.55,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(40,30,20,.16)');c.fillStyle=g;c.fillRect(sx<0?-w-.2:0,-l-.2,w+.2,2*l+.4)}
  c.strokeStyle=dk;c.lineCap='round';for(const [sx,sy] of pegs){const x0=sx*w*.95,y0=sy*l*.9;for(let j=0;j<2;j++){const ty=y0*.35+(rg(30+j+sx*3+sy*7)-.5)*.5;c.globalAlpha=.16;c.lineWidth=.09;c.beginPath();c.moveTo(x0,y0);c.quadraticCurveTo(sx*w*.45,(y0+ty)/2+.12,0,ty);c.stroke()}}
  c.globalAlpha=.3;c.lineWidth=.07;for(const sx of [-1,1]){c.beginPath();c.moveTo(sx*w*.93,-l);c.quadraticCurveTo(sx*(w*.93-.07),0,sx*w*.93,l);c.stroke()}c.globalAlpha=1;
  c.strokeStyle=dk;c.globalAlpha=.4;c.lineWidth=ow*.7;for(let k=0;k<4;k++){const y=-l+.3+k*(2*l-.6)/3+(rg(k)-.5)*.2;ln(0,y,-w*.92,y+(rg(k+5)-.5)*.35);ln(0,y,w*.92,y+(rg(k+9)-.5)*.35)}
  c.globalAlpha=.22;c.fillStyle=dk;for(let k=0;k<3;k++){const sx=rg(k+20)<.5?-1:1,x=sx*(.25+.45*rg(k+21)),y=(rg(k+22)-.5)*l*1.5,ww=.2+.15*rg(k+23),hh=.22+.2*rg(k+24);c.fillRect(x-ww/2,y-hh/2,ww,hh)}
  if(win){c.globalAlpha=.5;c.fillStyle='#ffffff';c.fillRect(-w*.85,-l*.9,w*1.7,l*1.8)}c.globalAlpha=1;c.restore();
  c.strokeStyle=ink;c.lineWidth=ow*1.5;ln(0,-l-.07,0,l+.07);
  poly([[-.42,l],[0,l-.72],[.42,l]]);c.fillStyle='#2e2519';c.fill();c.lineWidth=ow;c.stroke();
  poly([[.42,l],[0,l-.72],[.2,l+.1]]);c.fillStyle=litC(cv,Lx,lk);c.fill();c.stroke();
  c.fillStyle=ink;for(const y of [-l-.07,l+.07]){c.beginPath();c.arc(0,y,.055,0,7);c.fill()}}
 else if(t==='C'){// cart: bed along y, shafts toward -y, canvas cover on about half of them
  const dk=mixX(wd,'#000000',.4),cv='#e3d6b8',cov=rg(1)<.55;
  for(const [x0,y0,x1,y1] of [[-.22,-1.05,-.12,-2.05],[.22,-1.05,.12,-2.05],[-.16,-1.78,.16,-1.78]]){c.strokeStyle=ink;c.lineWidth=.08+ow*2;ln(x0,y0,x1,y1);c.strokeStyle=wd;c.lineWidth=.08;ln(x0,y0,x1,y1)}
  for(const sx of [-1,1])for(const wy of [-.62,.72]){c.beginPath();c.rect(sx*.76-.08,wy-.34,.16,.68);c.fillStyle='#3a2e24';c.fill();c.lineWidth=ow;c.strokeStyle=ink;c.stroke();c.strokeStyle='rgba(255,240,220,.22)';ln(sx*.76,wy-.28,sx*.76,wy+.28)}
  c.strokeStyle=ink;c.lineWidth=ow*1.2;ln(-.76,-.62,.76,-.62);ln(-.76,.72,.76,.72);
  const bed=new Path2D();bed.rect(-.66,-1.08,1.32,2.24);c.fillStyle=wd;c.fill(bed);
  c.save();c.clip(bed);c.strokeStyle=dk;c.globalAlpha=.5;c.lineWidth=ow*.7;for(const x of [-.33,0,.33])ln(x,-1.1,x,1.2);
  c.globalAlpha=1;c.fillStyle=litC(mixX(wd,'#000000',.1),-Lx,lk);c.fillRect(-.66,-1.08,.12,2.24);c.fillStyle=litC(mixX(wd,'#000000',.1),Lx,lk);c.fillRect(.54,-1.08,.12,2.24);
  c.fillStyle=litC(mixX(wd,'#000000',.1),-Ly,lk);c.fillRect(-.66,-1.08,1.32,.12);c.fillStyle=litC(mixX(wd,'#000000',.1),Ly,lk);c.fillRect(-.66,1.04,1.32,.12);c.restore();
  c.lineWidth=ow*1.8;c.strokeStyle=ink;c.stroke(bed);
  if(cov){const P=new Path2D();P.moveTo(-.72,-.72);P.lineTo(.72,-.72);P.lineTo(.72,1.08);P.quadraticCurveTo(0,1.2,-.72,1.08);P.closePath();
   const g=c.createLinearGradient(-.72,0,.72,0);g.addColorStop(0,litC(cv,-Lx,lk));g.addColorStop(.5,litC(cv,.25,lk));g.addColorStop(1,litC(cv,Lx,lk));c.fillStyle=g;c.fill(P);
   if(win){c.globalAlpha=.45;c.fillStyle='#ffffff';c.fill(P);c.globalAlpha=1}
   c.strokeStyle=mixH(ink,cv,.35);c.lineWidth=ow*.8;for(const y of [-.35,.1,.55])ln(-.72,y,.72,y+.03);c.lineWidth=ow*1.8;c.strokeStyle=ink;c.stroke(P)}
  else{for(let k=0;k<2+Math.floor(rg(3)*2);k++){const x=(rg(k+30)-.5)*.6,y=-.7+k*.55+(rg(k+40)-.5)*.15,h=.17+.06*rg(k+50),sack=rg(k+60)<.4;c.beginPath();if(sack)c.ellipse(x,y,h*1.1,h*.85,rg(k+70),0,7);else c.rect(x-h,y-h,2*h,2*h);
    c.fillStyle=sack?litC('#b8a07a',Lx*.5,lk):litC(mixX(wd,'#f0dcc0',.3),.3,lk);c.fill();c.lineWidth=ow;c.strokeStyle=ink;c.stroke()}}}
 else if(t==='X'){// crate, sometimes with a smaller one stacked on top
  const lt=mixX(wd,'#f2e2c4',.32),box=(x,y,h,up)=>{c.beginPath();c.rect(x-h,y-h,2*h,2*h);c.fillStyle=litC(lt,up?.5:.15,lk);c.fill();
   // boards weathered unevenly, nails at the board ends
   for(let k=0;k<3;k++){c.fillStyle=rg(k+40+(up?9:0))<.5?'rgba(60,40,20,.12)':'rgba(255,245,225,.1)';c.fillRect(x-h,y-h+k*h*2/3,2*h,h*2/3)}
   c.fillStyle='#3b3633';for(const sx of [-1,1])for(let k=0;k<3;k++){c.beginPath();c.arc(x+sx*h*.8,y-h+(k+.5)*h*2/3,h*.045,0,7);c.fill()}
   c.beginPath();c.rect(x-h,y-h,2*h,2*h);c.lineWidth=ow*1.5;c.strokeStyle=ink;c.stroke();
   c.lineWidth=ow*.7;c.globalAlpha=.6;ln(x-h,y-h*.36,x+h,y-h*.36);ln(x-h,y+h*.36,x+h,y+h*.36);ln(x-h*.8,y+h*.8,x+h*.8,y-h*.8);c.globalAlpha=1;
   c.strokeStyle='rgba(255,250,235,.4)';c.lineWidth=h*.12;ln(x-h*.9+(Lx>0?h*1.8:0),y-h*.9,x-h*.9+(Lx>0?h*1.8:0),y+h*.9)};
  box(0,0,.34,false);if(rg(2)<.3){c.fillStyle=`rgba(${th.sh},.25)`;c.fillRect(.08-.25-Lx*.08,-.08-.25-Ly*.08,.5,.5);box(.08,-.08,.25,true)}}
 else if(t==='B'){// barrel from above: lid planks, iron rim, a highlight toward the sun
  const r=.3,lt=mixX(wd,'#e8d2b0',.22);c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=lt;c.fill();c.lineWidth=ow*1.5;c.strokeStyle=ink;c.stroke();
  c.save();c.beginPath();c.arc(0,0,r*.78,0,7);c.clip();c.strokeStyle=mixH(wd,'#000000',.4);c.lineWidth=ow*.6;for(const x of [-.14,0,.14])ln(x,-r,x,r);c.restore();
  c.save();c.beginPath();c.arc(0,0,r,0,7);c.arc(0,0,r*.84,0,7,true);c.clip('evenodd');c.fillStyle=litC(mixX(wd,'#000000',.15),0,lk);c.fillRect(-r,-r,2*r,2*r);c.strokeStyle=mixH(wd,'#000000',.45);c.lineWidth=ow*.5;
  for(let k=0;k<16;k++){const a=k/16*6.283;ln(Math.cos(a)*r*.84,Math.sin(a)*r*.84,Math.cos(a)*r,Math.sin(a)*r)}c.restore();
  c.strokeStyle='#4d4b48';c.lineWidth=.045;c.beginPath();c.arc(0,0,r*.84,0,7);c.stroke();c.lineWidth=.03;c.beginPath();c.arc(0,0,r*.97,0,7);c.stroke();c.lineWidth=ow*1.5;c.strokeStyle=ink;c.beginPath();c.arc(0,0,r,0,7);c.stroke();
  c.fillStyle='rgba(255,248,230,.35)';c.beginPath();c.arc(Lx*r*.35,Ly*r*.35,r*.32,0,7);c.fill();
  if(win){c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.ellipse(Lx*r*.15,Ly*r*.15,r*.55,r*.45,0,0,7);c.fill()}}
 else if(t==='F'){// fire pit: ring of stones, ash, charred logs, embers (they glow at dusk and night, see drawGlow)
  const cs=(PC[T.kind]||PC.m).rk;c.fillStyle='#3d3631';c.beginPath();c.arc(0,0,.38,0,7);c.fill();c.fillStyle='#5f554b';c.globalAlpha=.6;c.beginPath();c.arc(0,0,.25,0,7);c.fill();c.globalAlpha=1;
  for(let k=0;k<3;k++){const an=rg(k)*.6+k*1.05,X=Math.cos(an)*.24,Y=Math.sin(an)*.24;c.strokeStyle=ink;c.lineWidth=.1+ow;ln(-X,-Y,X,Y);c.strokeStyle='#2c2119';c.lineWidth=.08;ln(-X,-Y,X,Y)}
  for(let k=0;k<7;k++){const an=rg(k+10)*6.283,d=rg(k+20)*.18;c.fillStyle=k%2?'#ffb347':'#ff6a2a';c.beginPath();c.arc(Math.cos(an)*d,Math.sin(an)*d,.03+.025*rg(k+30),0,7);c.fill()}
  for(let k=0;k<9;k++){const an=k/9*6.283+rg(40)*.5,X=Math.cos(an)*.45,Y=Math.sin(an)*.45,r=.09+.03*rg(k+50);c.beginPath();for(let v=0;v<6;v++){const b=v/6*6.283+rg(k*7+v)*.5,rr=r*(.75+.4*rg(k*7+v+3));v?c.lineTo(X+Math.cos(b)*rr,Y+Math.sin(b)*rr):c.moveTo(X+Math.cos(b)*rr,Y+Math.sin(b)*rr)}c.closePath();
   c.fillStyle=cs[0];c.fill();c.lineWidth=ow;c.strokeStyle=ink;c.stroke();c.fillStyle=win?'#f4f7fa':cs[1];c.beginPath();c.arc(X+Lx*r*.25,Y+Ly*r*.25,r*.45,0,7);c.fill()}}
 else if(t==='R'){// giant ribcage: vertebrae down the middle, ribs arching out to both sides; p.br = broken
  const ribs=new Path2D(),sp=new Path2D();for(const q of ribGeo(p))boneCurve(ribs,...q);
  for(let k=0;k<11;k++){const y=-2.25+k*.45;if(p.br&&rg(k+80)<.25)continue;const rr=.2-.03*Math.abs(k-5)/5;sp.moveTo(rr,y);sp.ellipse(0,y,rr,.15,0,0,7)}
  c.lineWidth=ow*2;c.strokeStyle=ink;c.stroke(ribs);c.stroke(sp);shapeLit(ribs,BONE[1],BONE[0],.045);shapeLit(sp,BONE[1],BONE[0],.06);
  if(win){c.save();c.clip(ribs);c.translate(Lx*.08,Ly*.08);c.globalAlpha=.6;c.fillStyle='#ffffff';c.fill(ribs);c.restore()}
  c.strokeStyle=mixH(BONE[1],'#000000',.4);c.lineWidth=ow*.5;c.globalAlpha=.6;for(const q of ribGeo(p))if(rg(Math.round(q[1]*10+q[0]*7)+90)<.35){const tt=.55,A=(1-tt)*(1-tt),B=2*(1-tt)*tt,C2=tt*tt,x=A*q[0]+B*q[2]+C2*q[4],y=A*q[1]+B*q[3]+C2*q[5];ln(x-.05,y-.04,x+.05,y+.05)}c.globalAlpha=1}
 else if(t==='K'){// monster skull from above, snout toward -y: a domed braincase, cheekbones arching out round deep eye sockets, a long
  // tapering snout with nostril slits and teeth showing past its edges, horns sweeping back on most; sutures, cracks and ground stains
  const sk=new Path2D(),arch=new Path2D(),horn=new Path2D(),teeth=new Path2D(),bn=mixX(BONE[1],'#000000',.45);
  sk.ellipse(0,.42,.6,.62,0,0,7);sk.moveTo(-.38,-.05);sk.quadraticCurveTo(-.37,-.7,-.24,-1.15);sk.quadraticCurveTo(0,-1.44,.24,-1.15);sk.quadraticCurveTo(.37,-.7,.38,-.05);sk.closePath();
  for(const sd of [-1,1])boneCurve(arch,sd*.4,.22,sd*.86,-.12,sd*.36,-.56,.065,.05);
  for(const sd of [-1,1]){for(let k=0;k<5;k++){const y=-.5-k*.15,hw=.37-.1*Math.pow((k+.5)/5,1.5),L=.07+.02*(k%2);teeth.moveTo(sd*(hw-.02),y-.04);teeth.lineTo(sd*(hw+L),y);teeth.lineTo(sd*(hw-.02),y+.04);teeth.closePath()}
   teeth.moveTo(sd*.21,-1.12);teeth.quadraticCurveTo(sd*.36,-1.06,sd*.33,-.92);teeth.lineTo(sd*.24,-.96);teeth.closePath()}
  if(rg(1)<.65)for(const sd of [-1,1])boneCurve(horn,sd*.42,.72,sd*1.25,.85,sd*1.05,1.8,.17,.03);
  c.lineWidth=ow*2;c.strokeStyle=ink;c.stroke(horn);c.stroke(teeth);c.stroke(arch);c.stroke(sk);
  shapeLit(horn,mixX(BONE[1],'#8a7a5a',.3),mixX(BONE[0],'#d8caa6',.25),.04);shapeLit(teeth,BONE[1],'#f6f0dc',.02);
  // horn ridges
  if(rg(1)<.65){c.save();c.clip(horn);c.strokeStyle=bn;c.globalAlpha=.4;c.lineWidth=ow*.6;for(const sd of [-1,1])for(let k=1;k<8;k++){const tt=k/8,A=(1-tt)*(1-tt),B=2*(1-tt)*tt,C2=tt*tt,x=A*sd*.42+B*sd*1.25+C2*sd*1.05,y=A*.72+B*.85+C2*1.8;ln(x-.16,y-.06*sd,x+.16,y+.06*sd)}c.restore()}
  // eye sockets sit in the gap between braincase and cheekbone; the socket's far wall catches a little light
  c.fillStyle='#2a221a';for(const sd of [-1,1]){c.beginPath();c.ellipse(sd*.53,-.2,.24,.19,sd*.55,0,7);c.fill();c.fillStyle='rgba(120,100,70,.5)';c.beginPath();c.ellipse(sd*.53+Lx*.08,-.2+Ly*.08,.11,.08,sd*.55,0,7);c.fill();c.fillStyle='#2a221a'}
  shapeLit(sk,BONE[1],BONE[0],.08);shapeLit(arch,BONE[1],BONE[0],.04);c.lineWidth=ow*1.2;c.strokeStyle=ink;c.stroke(arch);
  c.fillStyle='#2a221a';for(const sd of [-1,1]){c.beginPath();c.ellipse(sd*.075,-1.13,.04,.1,sd*-.25,0,7);c.fill()}
  c.save();c.clip(sk);
  c.fillStyle='rgba(110,85,50,.16)';for(let k=0;k<5;k++){const a=Math.atan2(-Ly,-Lx)+(rg(k+60)-.5)*1.6,d=.3+.25*rg(k+65);c.beginPath();c.ellipse(Math.cos(a)*d*.9,.35+Math.sin(a)*d,.16+.1*rg(k+70),.1+.06*rg(k+75),a,0,7);c.fill()}
  c.strokeStyle=bn;c.lineWidth=ow*.6;c.globalAlpha=.55;c.beginPath();for(let k=0;k<=10;k++){const y=-.15+k*.11,x=(k%2?.025:-.025);k?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
  c.beginPath();for(let k=0;k<=10;k++){const x=-.5+k*.1,y=.36+(k%2?.022:-.022);k?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();
  c.globalAlpha=.6;c.beginPath();c.moveTo(.18,.62);c.lineTo(.3,.78);c.lineTo(.26,.93);c.lineTo(.38,1.0);c.moveTo(-.2,-.62);c.lineTo(-.14,-.8);c.lineTo(-.19,-.92);c.stroke();
  if(win){c.globalAlpha=.55;c.fillStyle='#ffffff';c.beginPath();c.ellipse(Lx*.2,.45+Ly*.2,.42,.36,0,0,7);c.fill()}c.globalAlpha=1;c.restore()}
 else if(t==='O'&&p.v===1){// one bone of a great spine from above, the spine running along y: its body, two wings, the crest down the middle
  const P=new Path2D();P.ellipse(0,0,.27,.33,0,0,7);for(const s of [-1,1]){P.moveTo(s*.2,-.16);P.quadraticCurveTo(s*.6,-.14,s*.86,.12);P.quadraticCurveTo(s*.8,.24,s*.6,.14);P.quadraticCurveTo(s*.4,.12,s*.2,.18);P.closePath()}c.lineWidth=ow*1.8;c.strokeStyle=ink;c.lineJoin='round';c.stroke(P);shapeLit(P,BONE[1],BONE[0],.05);c.lineCap='round';c.lineWidth=.12;c.strokeStyle=BONE[1];ln(0,-.2,0,.38);c.lineWidth=.05;c.strokeStyle='rgba(255,250,235,.6)';ln(Lx*.03,-.18+Ly*.03,Lx*.03,.34)}
 else if(t==='O'&&p.v===2){// one great leg bone, along y
  const P=new Path2D();boneCurve(P,0,-.95,.07*(rg(1)<.5?-1:1),0,0,.95,.13,.15);for(const s of [-1,1])for(const d of [-1,1]){P.moveTo(d*.12+.17,s*.96);P.arc(d*.12,s*.96,.17,0,6.2832,true)}c.lineWidth=ow*1.8;c.strokeStyle=ink;c.stroke(P);shapeLit(P,BONE[1],BONE[0],.05)}
 else if(t==='O'){// a few scattered long bones
  const P=new Path2D(),n=3+Math.floor(rg(1)*3);for(let k=0;k<n;k++){const an=rg(k+10)*6.283,d=rg(k+20)*.34,X=Math.cos(an)*d,Y=Math.sin(an)*d,o=rg(k+30)*6.283,L=.13+.12*rg(k+40),ux=Math.cos(o)*L,uy=Math.sin(o)*L,nx=-uy/L*.035,ny=ux/L*.035;
   boneCurve(P,X-ux,Y-uy,X,Y,X+ux,Y+uy,.032,.032);for(const sg of [-1,1])for(const sd of [-1,1]){const ex=X+sg*ux*1.02+sd*nx,ey=Y+sg*uy*1.02+sd*ny;P.moveTo(ex+.042,ey);P.arc(ex,ey,.042,0,7)}}
  c.lineWidth=ow*1.6;c.strokeStyle=ink;c.stroke(P);shapeLit(P,BONE[1],BONE[0],.02)}
 else if(t==='G'){// grave marker, p.v: 0 slab, 1 cross, 2 rounded headstone, 3 obelisk. Most have a grave mound toward +y.
  const v=p.v!==undefined?p.v:Math.floor(rg(1)*3),st=mixX((PC[T.kind]||PC.m).rk[0],'#bdb8ad',.5);
  if(v===3){// obelisk from above: a stepped plinth and four faces meeting at the tip, each lit by its own angle to the sun
   const pl=.62,b=.4;c.beginPath();c.rect(-pl,-pl,2*pl,2*pl);c.fillStyle=litC(st,-.15,lk);c.fill();c.lineWidth=ow*1.6;c.strokeStyle=ink;c.stroke();
   c.beginPath();c.rect(-b-.07,-b-.07,2*b+.14,2*b+.14);c.fillStyle=litC(st,.1,lk);c.fill();c.lineWidth=ow;c.stroke();
   for(const [a1,a2,nx,ny] of [[[-b,-b],[b,-b],0,-1],[[b,-b],[b,b],1,0],[[b,b],[-b,b],0,1],[[-b,b],[-b,-b],-1,0]]){poly([a1,a2,[0,0]]);c.fillStyle=litC(win?'#eef1f4':mixX(st,'#8d887c',.3),cl((nx*Lx+ny*Ly)*2.2,-1.6,1.4),lk);c.fill();c.lineWidth=ow;c.strokeStyle=ink;c.stroke()}}
  else{if(!p.nm&&(p.fr||rg(2)<.7)){const M=new Path2D();M.ellipse(0,.32,.3,.5,0,0,7);if(p.fr){shapeLit(M,'#4f3d2b',litC('#7a6248',.3,lk),.05);c.lineWidth=ow*.8;c.strokeStyle=ink;c.stroke(M)}
    else{c.globalAlpha=.5;shapeLit(M,'rgba(60,52,36,.5)','rgba(170,160,120,.45)',.06);c.globalAlpha=.35;c.lineWidth=ow*.7;c.strokeStyle=ink;c.stroke(M);c.globalAlpha=1}}
   // the stone is drawn standing, its face toward +y, leaning a little
   const fy=-.24,hh=v===1?.66:.5,ww=v===1?.07:.3,F=new Path2D();
   if(v===0)F.rect(-ww,fy-hh,2*ww,hh);else if(v===2){F.moveTo(-ww,fy);F.lineTo(-ww,fy-hh+ww);F.arc(0,fy-hh+ww,ww,Math.PI,0);F.lineTo(ww,fy);F.closePath()}
   else{const cb=fy-hh*.72,aw=.22;F.moveTo(-ww,fy);F.lineTo(-ww,cb+.06);F.lineTo(-aw,cb+.06);F.lineTo(-aw,cb-.06);F.lineTo(-ww,cb-.06);F.lineTo(-ww,fy-hh);F.lineTo(ww,fy-hh);F.lineTo(ww,cb-.06);F.lineTo(aw,cb-.06);F.lineTo(aw,cb+.06);F.lineTo(ww,cb+.06);F.lineTo(ww,fy);F.closePath()}
   c.fillStyle=`rgba(${th.sh},.35)`;c.beginPath();c.ellipse(0,fy,ww+.08,.07,0,0,7);c.fill();
   c.save();c.translate(0,fy);c.rotate(p.tl!==undefined?p.tl:(rg(5)-.5)*.3);c.translate(0,-fy);
   c.lineWidth=ow*1.8;c.strokeStyle=ink;c.stroke(F);c.fillStyle=litC(st,Ly*.6+.1,lk);c.fill(F);
   c.save();c.clip(F);c.fillStyle=litC(st,-.6,lk);c.fillRect(Lx>0?-ww-.1:ww-.06,fy-hh-.1,.16,hh+.2);c.fillStyle=litC(st,.7,lk);c.fillRect(-ww-.1,fy-hh-.1,2*ww+.2,.09);
   if(rg(3)<.4){c.fillStyle='rgba(90,120,60,.5)';for(let k=0;k<4;k++){c.beginPath();c.arc((rg(k+10)-.5)*ww*1.6,fy-rg(k+14)*hh*.5,.03+.03*rg(k+18),0,7);c.fill()}}
   if(win){c.fillStyle='rgba(255,255,255,.9)';c.fillRect(-ww-.1,fy-hh-.1,2*ww+.2,.13)}
   if(v!==1){c.strokeStyle=mixH(st,'#000000',.45);c.globalAlpha=.5;c.lineWidth=ow*.6;for(let k=0;k<2;k++)ln(-ww*.55,fy-hh*.55+k*.1,ww*.55,fy-hh*.55+k*.1)}
   c.restore();c.restore()}}
 else if(t==='Y'){// haystack: a round stack of straw, brighter on the sunny side, loose straw round its foot
  const r0=.5,hy=win?'#e9e6da':'#d4b765',dk=mixX(hy,'#6b5420',.45),P=new Path2D();for(let k=0;k<=18;k++){const an=k/18*6.283,rr=r0*(.92+.1*rg(k%18));k?P.lineTo(Math.cos(an)*rr,Math.sin(an)*rr):P.moveTo(rr,0)}P.closePath();
  c.strokeStyle=mixX(hy,'#8a7a40',.3);c.lineWidth=ow*.7;for(let k=0;k<12;k++){const an=rg(k+20)*6.283,d=r0*(.95+.35*rg(k+30)),o2=rg(k+40)*6.283;ln(Math.cos(an)*d,Math.sin(an)*d,Math.cos(an)*d+Math.cos(o2)*.13,Math.sin(an)*d+Math.sin(o2)*.13)}
  const g=c.createRadialGradient(Lx*r0*.35,Ly*r0*.35,r0*.05,0,0,r0*1.05);g.addColorStop(0,litC(hy,.8,lk));g.addColorStop(.6,hy);g.addColorStop(1,litC(dk,-.4,lk));c.fillStyle=g;c.fill(P);
  c.save();c.clip(P);c.strokeStyle=dk;c.globalAlpha=.45;c.lineWidth=ow*.6;for(let k=0;k<28;k++){const an=rg(k+50)*6.283,d1=r0*rg(k+60)*.9,L2=.12+.1*rg(k+70),o2=an+(rg(k+80)-.5)*.8;ln(Math.cos(an)*d1,Math.sin(an)*d1,Math.cos(an)*d1+Math.cos(o2)*L2,Math.sin(an)*d1+Math.sin(o2)*L2)}c.restore();
  c.lineWidth=ow*1.8;c.strokeStyle=ink;c.stroke(P)}
 else if(t==='V'){// cheval de frise: a log along x bristling with crossed, sharpened stakes
  const st=mixX(wd,'#000000',.15),tip=mixX(wd,'#f3e6cc',.45);
  for(let k=0;k<5;k++){const x=-.8+k*.4;for(const sg of [-1,1]){const x0=x-sg*.2,y0=-.58,x1=x+sg*.2,y1=.58;c.strokeStyle=ink;c.lineWidth=.07+ow*2;ln(x0,y0,x1,y1);c.strokeStyle=litC(st,sg*Lx*.3,lk);c.lineWidth=.07;ln(x0,y0,x1,y1);
   c.strokeStyle=tip;c.lineWidth=.05;ln(x0,y0,x0+(x1-x0)*.12,y0+(y1-y0)*.12);ln(x1,y1,x1-(x1-x0)*.12,y1-(y1-y0)*.12)}}
  const P=new Path2D();P.rect(-1.05,-.1,2.1,.2);c.lineWidth=ow*2;c.strokeStyle=ink;c.stroke(P);shapeLit(P,mixX(wd,'#000000',.25),litC(wd,.4,lk),.04);
  c.strokeStyle=mixX(wd,'#000000',.45);c.lineWidth=ow*.6;for(const x of [-1.05,1.05]){c.beginPath();c.ellipse(x,0,.04,.1,0,0,7);c.stroke()}
  if(win){c.fillStyle='rgba(255,255,255,.75)';c.fillRect(-1,-.08,2,.07)}}
 else if(t==='E'){// stone well with a windlass beam and a bucket
  const cs=(PC[T.kind]||PC.m).rk;c.beginPath();c.arc(0,0,.5,0,7);c.fillStyle=cs[0];c.fill();c.lineWidth=ow*1.8;c.strokeStyle=ink;c.stroke();
  for(let k=0;k<10;k++){const a0=k/10*6.283+rg(1)*.3,a1=a0+.58,mid=(a0+a1)/2;c.beginPath();c.arc(0,0,.5,a0,a1);c.arc(0,0,.32,a1,a0,true);c.closePath();c.fillStyle=litC(win?'#eef1f4':cs[1],(Math.cos(mid)*Lx+Math.sin(mid)*Ly)*.7,lk);c.fill();c.lineWidth=ow*.8;c.strokeStyle=ink;c.stroke()}
  c.beginPath();c.arc(0,0,.32,0,7);c.fillStyle='#1d2730';c.fill();c.fillStyle='rgba(150,190,220,.35)';c.beginPath();c.ellipse(-Lx*.1,-Ly*.1,.12,.07,.5,0,7);c.fill();
  for(const sx of [-1,1]){c.beginPath();c.rect(sx*.6-.07,-.07,.14,.14);c.fillStyle=wd;c.fill();c.lineWidth=ow;c.strokeStyle=ink;c.stroke()}
  c.strokeStyle=ink;c.lineWidth=.08+ow*2;ln(-.6,0,.6,0);c.strokeStyle=litC(wd,.3,lk);c.lineWidth=.08;ln(-.6,0,.6,0);
  c.beginPath();c.arc(.1,.13,.08,0,7);c.fillStyle=mixX(wd,'#000000',.2);c.fill();c.lineWidth=ow;c.strokeStyle=ink;c.stroke()}
 else if(t==='W'){// shipwreck: hull along y, bow toward -y, the stern broken open on the hold and its ribs, the mast fallen to one side
  const hl=new Path2D(),dk=mixX(wd,'#000000',.35),jg=k=>(rg(k)-.5)*.25,
   jag=[[1.1,2.85],[.75,2.55],[.4,3.25],[0,2.75],[-.4,3.35],[-.8,2.6],[-1.15,2.95],[-1.38,2.35]].map(([x,y],k)=>[x+jg(k+50),y+jg(k+60)]);
  hl.moveTo(0,-3.75);hl.quadraticCurveTo(1.55,-2.7,1.5,-.4);hl.lineTo(1.38,2.3);for(const [x,y] of jag)hl.lineTo(x,y);hl.lineTo(-1.5,-.4);hl.quadraticCurveTo(-1.55,-2.7,0,-3.75);hl.closePath();
  c.lineWidth=ow*2.4;c.strokeStyle=ink;c.stroke(hl);shapeLit(hl,litC(dk,-.3,lk),litC(wd,.25,lk),.12);
  const dkp=new Path2D();dkp.moveTo(0,-3.35);dkp.quadraticCurveTo(1.25,-2.5,1.22,-.4);dkp.lineTo(1.14,.6);dkp.lineTo(-1.14,.6);dkp.lineTo(-1.22,-.4);dkp.quadraticCurveTo(-1.25,-2.5,0,-3.35);dkp.closePath();
  c.fillStyle=litC(mixX(wd,'#f0dcc0',.2),.15,lk);c.fill(dkp);c.save();c.clip(dkp);c.strokeStyle=dk;c.globalAlpha=.5;c.lineWidth=ow*.6;for(let x=-1.2;x<1.3;x+=.27)ln(x,-3.6,x,.7);
  c.globalAlpha=.35;for(let k=0;k<8;k++){const x=-1.2+Math.floor(rg(k+100)*9)*.27,y=-3.2+rg(k+110)*3.6;ln(x,y,x+.27,y)}c.restore();c.lineWidth=ow*1.2;c.strokeStyle=ink;c.stroke(dkp);
  const hold=new Path2D();hold.moveTo(-1.14,.6);hold.lineTo(1.14,.6);hold.lineTo(1.2,2.2);for(const [x,y] of jag.slice(1,-1))hold.lineTo(x*.85,y-.35);hold.lineTo(-1.2,2.2);hold.closePath();
  c.fillStyle='#2b2a26';c.fill(hold);c.save();c.clip(hold);c.fillStyle='rgba(120,150,160,.25)';c.fillRect(-1.3,1.7,2.6,2);
  for(let k=0;k<5;k++){const y=.9+k*.42;c.strokeStyle=ink;c.lineWidth=.09+ow*2;ln(-1.3,y,1.3,y+.05);c.strokeStyle=litC(wd,.2,lk);c.lineWidth=.09;ln(-1.3,y,1.3,y+.05)}c.restore();
  c.lineWidth=ow*1.2;c.strokeStyle=ink;c.stroke(hold);
  c.beginPath();c.rect(-.32,-2.4,.64,.5);c.fillStyle='#2e2519';c.fill();c.stroke();c.strokeStyle=dk;c.lineWidth=ow*.6;ln(-.32,-2.15,.32,-2.15);
  const ms=rg(5)<.5?-1:1,mx0=0,my0=-.8,mx1=ms*4.4,my1=.7+rg(6)*.9,pt=f=>[mx0+(mx1-mx0)*f,my0+(my1-my0)*f],[a1,b1]=pt(.45),[a2,b2]=pt(.88),sl=new Path2D(),cv=win?'#ecebe6':'#ddd2b6';
  sl.moveTo(a1,b1-.15);sl.quadraticCurveTo((a1+a2)/2,(b1+b2)/2-1,a2,b2-.2);sl.lineTo(a2+ms*.15,b2+.75);sl.quadraticCurveTo((a1+a2)/2,(b1+b2)/2+1.1,a1,b1+.6);sl.closePath();
  c.lineWidth=ow*1.6;c.strokeStyle=ink;c.stroke(sl);c.fillStyle=litC(cv,.2,lk);c.fill(sl);c.save();c.clip(sl);c.strokeStyle=mixX(cv,'#5a4a30',.4);c.globalAlpha=.5;c.lineWidth=ow*.7;for(let k=0;k<5;k++){const [x,y]=pt(.48+k*.09);ln(x,y-1,x+ms*.18,y+1)}c.restore();
  c.strokeStyle=ink;c.lineWidth=.16+ow*2;ln(mx0,my0,mx1,my1);c.strokeStyle=litC(wd,.25,lk);c.lineWidth=.16;ln(mx0,my0,mx1,my1);c.fillStyle=ink;c.beginPath();c.arc(mx0,my0,.14,0,7);c.fill();
  if(win){c.save();c.clip(dkp);c.globalAlpha=.55;c.fillStyle='#ffffff';c.fill(dkp);c.restore()}}
 else if(t==='A'){// rowboat: hull along y, bow toward -y, planked inside, thwarts across, a pair of oars shipped along it
  const L=1.25,Wd=.46,dk=mixX(wd,'#000000',.45),lt=mixX(wd,'#f0dcc0',.2),hp=(P,k)=>{P.moveTo(0,-L*k);P.bezierCurveTo(Wd*k*.95,-L*k*.55,Wd*k,L*k*.3,Wd*k*.8,L*k*.92);P.quadraticCurveTo(0,L*k*1.03,-Wd*k*.8,L*k*.92);P.bezierCurveTo(-Wd*k,L*k*.3,-Wd*k*.95,-L*k*.55,0,-L*k);P.closePath()},
   hull=new Path2D(),inn=new Path2D();hp(hull,1);hp(inn,.8);
  shapeLit(hull,litC(mixX(wd,'#000000',.12),-.3,lk),litC(lt,.45,lk),-.07);c.lineWidth=ow*1.8;c.strokeStyle=ink;c.stroke(hull);
  c.fillStyle=mixX(wd,'#000000',.28);c.fill(inn);c.save();c.clip(inn);c.strokeStyle=dk;c.globalAlpha=.55;c.lineWidth=ow*.6;for(const x of [-.2,-.07,.07,.2])ln(x,-L,x*1.1,L);
  c.globalAlpha=.3;c.fillStyle='#000000';c.translate(-Lx*.08,-Ly*.08);c.fill(inn);c.restore();c.lineWidth=ow;c.strokeStyle=ink;c.stroke(inn);
  for(const [y,hw] of [[-.42,.27],[.18,.35],[.7,.3]]){c.beginPath();c.rect(-hw,y-.07,2*hw,.14);c.fillStyle=litC(lt,.3,lk);c.fill();c.lineWidth=ow*.8;c.strokeStyle=ink;c.stroke()}
  if(rg(1)<.75)for(const sx of [-1,1]){const a0=-.8,a1=.78;c.strokeStyle=ink;c.lineWidth=.055+ow*2;ln(sx*.12,a0,sx*.17,a1);c.strokeStyle=lt;c.lineWidth=.055;ln(sx*.12,a0,sx*.17,a1);
   c.beginPath();c.ellipse(sx*.175,a1+.13,.06,.17,sx*-.04,0,7);c.fillStyle=litC(lt,.2,lk);c.fill();c.lineWidth=ow;c.strokeStyle=ink;c.stroke()}
  c.fillStyle='#3b3633';c.beginPath();c.arc(0,-L*.86,.04,0,7);c.fill();
  if(win){c.save();c.clip(inn);c.globalAlpha=.6;c.fillStyle='#ffffff';c.fill(inn);c.restore();c.globalAlpha=1}}
 else if(t==='N'){// stone lantern from above: a base slab, the square roof sloping up to a knob (each face lit by the sun), the light box glimpsed under the eaves
  const st=win?'#cfd3d6':'#a9a59b',s0=.3,s1=.22,P=(x,y)=>[x,y];
  c.beginPath();c.rect(-s1,-s1,2*s1,2*s1);c.fillStyle=litC(mixX(st,'#000000',.25),-.2,lk);c.fill();c.lineWidth=ow*1.2;c.strokeStyle=ink;c.stroke();
  const cr=[[-s0,-s0],[s0,-s0],[s0,s0],[-s0,s0]],nm=[[0,-1],[1,0],[0,1],[-1,0]];
  for(let k=0;k<4;k++){const a=cr[k],b=cr[(k+1)%4],f=nm[k][0]*Lx+nm[k][1]*Ly;poly([a,b,[0,0]]);c.fillStyle=litC(st,f*1.2,lk);c.fill()}
  c.lineWidth=ow*.7;c.strokeStyle=mixH(ink,st,.3);for(const a of cr)ln(a[0],a[1],0,0);
  c.beginPath();c.rect(-s0,-s0,2*s0,2*s0);c.lineWidth=ow*1.5;c.strokeStyle=ink;c.stroke();
  c.beginPath();c.arc(0,0,.07,0,7);c.fillStyle=litC(st,.5,lk);c.fill();c.lineWidth=ow;c.stroke();
  if(win){c.globalAlpha=.7;c.fillStyle='#ffffff';poly([[-s0*.8,-s0*.8],[s0*.8,-s0*.8],[s0*.8,s0*.8],[-s0*.8,s0*.8]]);c.fill();c.globalAlpha=1}}
 else if(t==='Q'&&p.v===5){// a squared block of quarried stone, one face lit, drill marks along an edge
  const w=.46,h=.34,cs=(PC[T.kind]||PC.m).rk;c.beginPath();c.rect(-w,-h,2*w,2*h);c.fillStyle=cs[1];c.fill();c.lineWidth=ow*1.7;c.strokeStyle=ink;c.lineJoin='round';c.stroke();c.fillStyle=cs[0];c.beginPath();c.moveTo(-w,h);c.lineTo(w,h);c.lineTo(w,-h);c.lineTo(w-.09,-h+.09);c.lineTo(w-.09,h-.09);c.lineTo(-w+.09,h-.09);c.closePath();c.fill();c.strokeStyle='rgba(255,252,240,.5)';c.lineWidth=ow;ln(-w+.05,-h+.05,w-.12,-h+.05);ln(-w+.05,-h+.05,-w+.05,h-.12);c.strokeStyle=`rgba(${th.sh},.45)`;c.lineWidth=ow*.9;for(let k=0;k<4;k++){const x=-w+.18+k*.2;ln(x,-h+.02,x,-h+.14)}ln(-w*.3,-h*.1+.1*rg(3),w*.35,h*.25)}
 else if(t==='Q'&&p.v>2){// a column: 3 what stands of it, from above; 4 fallen along y, its drums a little apart
  const st=mixX('#cfc7b4',(PC[T.kind]||PC.m).rk[0],.35),lit=litC(win?'#eef1f4':st,.4,lk),dk=litC(st,-.35,lk);
  if(p.v===3){c.beginPath();c.rect(-.36,-.36,.72,.72);c.fillStyle=dk;c.fill();c.lineWidth=ow*1.4;c.strokeStyle=ink;c.stroke();const F=new Path2D();F.arc(0,0,.29,0,6.3);shapeLit(F,dk,lit,-.05);c.lineWidth=ow*1.6;c.stroke(F);
   c.lineWidth=ow*.6;c.strokeStyle=mixH(ink,st,.4);for(let j=0;j<10;j++){const a=j*.628;ln(Math.cos(a)*.22,Math.sin(a)*.22,Math.cos(a)*.28,Math.sin(a)*.28)}ln(-.12,-.05,.06,.1)}
  else{let y=-1.05;for(let j=0;j<4&&y<1;j++){const h=.36+.16*rg(j),x=(rg(j+9)-.5)*.14*(j+1),a=(rg(j+19)-.5)*.16*j;c.save();c.translate(x,y+h/2);c.rotate(a);const F=new Path2D();F.rect(-.26,-h/2,.52,h);shapeLit(F,dk,lit,-.06);c.lineWidth=ow*1.6;c.strokeStyle=ink;c.stroke(F);c.lineWidth=ow*.55;c.strokeStyle=mixH(ink,st,.4);for(const q of [-.13,0,.13])ln(q,-h/2+.03,q,h/2-.03);c.restore();y+=h+.05+.1*rg(j+29)*j}}}
 else if(t==='Q'){// standing stone from above, p.v: 0 standing (a rough slab, its broad faces toward ±y), 1 fallen (lying along y), 2 a flat altar slab
  const v=p.v||0,st=mixX((PC[T.kind]||PC.m).rk[0],'#9c9d98',.72),k=v===1?[.34,1.05]:v===2?[.62,.42]:[.46,.3],n=10,F=new Path2D();
  for(let j=0;j<n;j++){const a=j/n*6.283,f=.84+.28*rg(10+j),x=Math.cos(a)*k[0]*f,y=Math.sin(a)*k[1]*f;j?F.lineTo(x,y):F.moveTo(x,y)}F.closePath();
  shapeLit(F,litC(st,-.3,lk),litC(win?'#eef1f4':st,.45,lk),v===0?-.1:-.05);c.lineWidth=ow*1.7;c.strokeStyle=ink;c.stroke(F);
  c.lineWidth=ow*.65;c.strokeStyle=mixH(ink,st,.35);
  if(v===0)ln(-k[0]*.72,(rg(30)-.5)*.05,k[0]*.72,(rg(31)-.5)*.05);
  else if(v===1){ln(-k[0]*.3,-k[1]*.75,k[0]*.2,-k[1]*.2);ln(k[0]*.25,k[1]*.1,-k[0]*.1,k[1]*.7)}
  else{ln(-k[0]*.55,-k[1]*.25,k[0]*.45,-k[1]*.3);ln(-k[0]*.35,k[1]*.3,k[0]*.55,k[1]*.22)}
  // lichen in patches (snow in winter)
  c.save();c.clip(F);c.globalAlpha=win?.8:.5;for(let j=0;j<5;j++){c.fillStyle=win?'#f4f6f8':j%2?'#8f9a5a':'#b9b27c';c.beginPath();c.arc((rg(40+j)-.5)*k[0]*1.5,(rg(50+j)-.5)*k[1]*1.5,.04+.06*rg(60+j),0,7);c.fill()}c.restore()}
 c.restore()}
// Each camp prop is painted once into its own sprite (turned and lit as placed) and given the watercolour finish like the other props.
const CEXT={T:2,C:2.25,X:.62,B:.45,F:.68,R:3.1,K:2.05,O:.62,G:.95,Y:.8,W:5,V:1.35,E:.82,A:1.5,N:.45,Q:1.2};
function campProps(c,z,ox,oy,list,lx,ly,lk,zq){if(!list.length)return;const ord='WAFEORKGYQNXBVCT';list.sort((a,b)=>ord.indexOf(a.t)-ord.indexOf(b.t)||a.y-b.y);
 for(const p of list){const E=(p.t==='O'&&p.v?1.3:CEXT[p.t]||1)*p.s*z+3,n=Math.ceil(2*E*zq/z);if(!zq||n>1024){campArt(c,p,z,ox,oy,lx,ly,lk);continue}
  const bi=bAt(p.x,p.y)||0,T=TB(bi),key=[p.t,p.sd,Math.round(p.s*100),(p.a||0).toFixed(3),bi,seasonOf(T),$('#pol').value,p.v,p.br,p.fr,p.nm,p.tl].join('|');
  const o=propSprite(p,key,()=>{const cv2=document.createElement('canvas');cv2.width=cv2.height=Math.max(1,n);const g=SCTX(cv2);g.scale(n/(2*E),n/(2*E));campArt(g,p,z,E-p.x*z,E-p.y*z,lx,ly,lk);wcSprite(g,n,lx,ly,T,'ink');return{cs:cv2,Em:E/z}});
  drawSpr(c,o.cs,ox+p.x*z,oy+p.y*z,o.Em*z,0)}}
// Shadow casters for camp and bone props (heights in elevation steps of 2.5 ft).
function campOcc(p,solid){const a=p.a||0,ca=Math.cos(a),sa=Math.sin(a),s=p.s,t=p.t,W2=(u,v)=>[p.x+(u*ca-v*sa)*s,p.y+(u*sa+v*ca)*s],
  box=(u0,u1,v0,v1,h)=>{for(let v=v0;v<=v1+1e-6;v+=.25)for(let u=u0;u<=u1+1e-6;u+=.25){const [x,y]=W2(u,v);solid(x,y,.2*s,typeof h==='function'?h(u,v):h)}};
 if(t==='T')box(-.9,.9,-1.35,1.35,u=>.5+1.5*(1-Math.abs(u)));
 else if(t==='C')box(-.6,.6,-1,1.05,hash(p.sd,1,91)<.55?1.6:1);
 else if(t==='X')box(-.25,.25,-.25,.25,hash(p.sd,2,91)<.3?1.5:.9);
 else if(t==='B'){const [x,y]=W2(0,0);solid(x,y,.28*s,1.1)}
 else if(t==='K')box(-.5,.5,-1.1,.9,1.1);
 else if(t==='O'&&p.v===2)box(-.12,.12,-.95,.95,.35);else if(t==='O'&&p.v===1)solid(...W2(0,0),.25*s,.5);
 else if(t==='R'){for(const q of ribGeo(p))for(let k=0;k<=8;k++){const tt=k/8,A=(1-tt)*(1-tt),B=2*(1-tt)*tt,C2=tt*tt,[x,y]=W2(A*q[0]+B*q[2]+C2*q[4],A*q[1]+B*q[3]+C2*q[5]);solid(x,y,.12*s,2.4-1.2*tt)}
  for(let v=-2.2;v<=2.2;v+=.3){const [x,y]=W2(0,v);solid(x,y,.18*s,.6)}}
 else if(t==='G'){if(p.v===3)box(-.4,.4,-.4,.4,(u,v)=>.6+5.5*(1-Math.max(Math.abs(u),Math.abs(v))/.45));else{const [x,y]=W2(0,-.3);solid(x,y,.2*s,1.3)}}
 else if(t==='Y')box(-.35,.35,-.35,.35,2.2);
 else if(t==='V')box(-1,1,0,0,1);
 else if(t==='E'){for(let k=0;k<8;k++){const [x,y]=W2(Math.cos(k*.785)*.42,Math.sin(k*.785)*.42);solid(x,y,.12*s,1.1)}for(const sx of [-1,1]){const [x,y]=W2(sx*.6,0);solid(x,y,.08*s,2.4)}}
 else if(t==='W')box(-1.3,1.3,-3,2.3,(u,v)=>v<-2.2?1.6:2.2);
 else if(t==='A')box(-.35,.35,-1,1,.5);
 else if(t==='N'){const [x,y]=W2(0,0);solid(x,y,.26*s,2.2)}
 else if(t==='Q'){const v=p.v||0;if(v===0){for(const u of [-.22,0,.22]){const [x,y]=W2(u,0);solid(x,y,.2*s,4)}}else if(v===1)box(-.25,.25,-.9,.9,.7);else if(v===3)solid(...W2(0,0),.3*s,3.2);else if(v===5)box(-.44,.44,-.32,.32,.9);else if(v===4)box(-.2,.2,-.9,.9,.6);else box(-.5,.5,-.3,.3,.6)}}
// Fire light at dusk and night: a warm pool round each fire pit, drawn after the colour grade so it stays bright.
function drawGlow(c,z,ox,oy,x0,y0,x1,y1){const t=$('#tod').value;if(t==='d')return;const L=PR.filter(p=>(p.t==='F'||p.t==='N'||p.t==='Fh'||p.t==='Fg')&&p.x>x0-6&&p.x<x1+6&&p.y>y0-6&&p.y<y1+6&&!(p.bid&&bRoofed(p.bid)));if(!L.length)return;const k=t==='n'?1:.6;c.save();c.globalCompositeOperation='screen';
 for(const p of L){const X=ox+p.x*z,Y=oy+p.y*z,R=z*(p.t==='F'?4.5:p.t==='N'?2.2:2.6)*p.s,g=c.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,`rgba(255,196,120,${.6*k})`);g.addColorStop(.2,`rgba(255,160,80,${.32*k})`);g.addColorStop(.55,`rgba(255,130,60,${.1*k})`);g.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=g;c.fillRect(X-R,Y-R,2*R,2*R)}
 c.globalCompositeOperation='lighter';for(const p of L){const X=ox+p.x*z,Y=oy+p.y*z,R=z*.45*p.s,g=c.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,`rgba(255,170,70,${.7*k})`);g.addColorStop(1,'rgba(255,90,20,0)');c.fillStyle=g;c.fillRect(X-R,Y-R,2*R,2*R)}
 c.restore()}
const campAngle=t=>t==='G'?(Math.random()-.5)*.12:'TCRKWVEA'.indexOf(t)>=0?Math.floor(Math.random()*4)*Math.PI/2+(Math.random()-.5)*.3:Math.random()*6.283;
