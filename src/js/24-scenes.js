// ===== Scenes built on the toolkit =====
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
