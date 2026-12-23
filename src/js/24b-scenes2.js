// ===== The strip frame (castles by the sea and on a mesa are in 24e, harbours in 24f, landscapes in 24g on) =====
// Scenes laid across a strip of the map: u runs along the long side, w across it from one long edge (sg picks which).
// P(u,w) is a point, rect(ua,ub,wa,wb) a box of squares, dw the house side that faces +w and ang its angle.
function sFrame(RG,sg){const hz=(RG[2]-RG[0])>=(RG[3]-RG[1]),U0=hz?RG[0]:RG[1],U1=hz?RG[2]:RG[3],V0=hz?RG[1]:RG[0],V1=hz?RG[3]:RG[2],Vn=V1-V0+1,
  xy=(u,v)=>hz?[u,v]:[v,u],vOf=w=>sg>0?V0+w:V1-w,dw=hz?(sg>0?2:0):(sg>0?1:3);
 return {hz,U0,U1,V0,V1,Vn,sg,xy,vOf,dw,ang:[-Math.PI/2,0,Math.PI/2,Math.PI][dw],
  ix:(u,v)=>hz?v*W+u:u*W+v,inR:(u,v)=>hz?inReg(u,v):inReg(v,u),wOf:v=>sg>0?v-V0:V1-v,
  P:(u,w)=>{const v=sg>0?V0+w:V1+1-w,[x,y]=xy(u,v);return{x,y}},
  rect:(ua,ub,wa,wb)=>{const [ax,ay]=xy(ua,vOf(wa)),[bx,by]=xy(ub,vOf(wb));return[Math.min(ax,bx),Math.min(ay,by),Math.max(ax,bx),Math.max(ay,by)]}}}
// A path of squares along u at w=wf(u), stepping across where it shifts, so it stays joined (for markRoute).
function sLine(F,wf){const out=[];let pw=null;for(let u=F.U0;u<=F.U1;u++){const w=wf(u);if(pw!==null)for(let k=pw;k!==w;k+=w>pw?1:-1)out.push(F.ix(u,F.vOf(k)));out.push(F.ix(u,F.vOf(w)));pw=w}return out.filter(i=>i>=0&&i<W*H)}
// the edge between square (x,y) and its neighbour (dx,dy)
const sEdge=(x,y,dx,dy,v)=>dy<0?genHW(x,y,v):dy>0?genHW(x,y+1,v):dx<0?genVW(x,y,v):genVW(x+1,y,v);
const sPut=(r,o)=>{o.sd=(r()*1e6)|0;o.g=1;o.o=1;PR.push(o);return o},
 sFree=(x,y,R)=>x>=0&&y>=0&&x<W&&y<H&&!PR.some(p=>p.o&&Math.hypot(p.x-x,p.y-y)<R+propR(p));

