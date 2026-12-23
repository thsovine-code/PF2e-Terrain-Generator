// ===== More scenes: desert oasis, frozen lake, stone circle =====
// Each is built round LAY's centre (cx, cy, rc).
const sDisk=(cx,cy,R,f)=>{for(let y=Math.floor(cy-R);y<=cy+R;y++)for(let x=Math.floor(cx-R);x<=cx+R;x++){if(x<0||y<0||x>=W||y>=H||!inReg(x,y))continue;const i=y*W+x;if(S.l[i])continue;f(i,x,y,Math.hypot(x+.5-cx,y+.5-cy))}};
// the ground height under (x,y), clamped onto the map
const sE=(x,y)=>S.e[cl(y|0,0,H-1)*W+cl(x|0,0,W-1)];

