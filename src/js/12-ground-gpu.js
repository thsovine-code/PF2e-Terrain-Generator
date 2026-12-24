// ===== GPU ground: the same ground pass as groundFill + groundInk, as two WebGL2 shaders =====
// Pass 1 writes colour, plus terrain class and shown level per pixel. Pass 2 adds ink lines and watercolour pooling from that class map.
// Falls back to the CPU path if WebGL2 is missing, the image is larger than the GPU allows, or anything fails.
const GLG = {ok: null, gl: null, cv: null, p1: null, p2: null, tex: {}, err: ''};
const GLSL_COMMON = `#version 300 es
precision highp float;precision highp int;precision highp usampler2D;
float hsh(int x,int y,int s){uint h=uint(x)*374761393u+uint(y)*668265263u+uint(s)*1274126177u;h=(h^(h>>13u))*1274126177u;return float(h^(h>>16u))/4294967296.0;}
float vn(float x,float y,int s){float xf=floor(x),yf=floor(y);int xi=int(xf),yi=int(yf);float fx=x-xf,fy=y-yf,u=fx*fx*(3.-2.*fx),v=fy*fy*(3.-2.*fy),a=hsh(xi,yi,s),b=hsh(xi+1,yi,s),c=hsh(xi,yi+1,s),d=hsh(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
float sm(float a,float b,float x){float q=clamp((x-a)/(b-a),0.,1.);return q*q*(3.-2.*q);}
float vs(float x,float y,int s){return clamp((vn(x,y,s)-.5)*1.7,-.5,.5);}
`;
const GLSL_P1 =
  GLSL_COMMON +
  `
uniform usampler2D uCell,uGM;uniform sampler2D uG1,uG2,uG3,uDT,uDI;uniform vec3 uRT[64],uBK[8],uHI[8];uniform float uTK[8],uEM;uniform int uTKK[8];
uniform int uW,uH,uP,uHpx;uniform float uSty,uLX,uLY,uLK,uPN,uCS;
layout(location=0) out vec4 oCol;layout(location=1) out vec4 oCls;
const int CLF=3;
ivec4 cellAt(int x,int y){uvec4 c=texelFetch(uCell,ivec2(clamp(x,0,uW-1),clamp(y,0,uH-1)),0);return ivec4(c.r,c.g,int(c.b)-16,c.a);}
vec4 g1(int x,int y){return texelFetch(uG1,ivec2(x,y),0);}vec4 g2(int x,int y){return texelFetch(uG2,ivec2(x,y),0);}
vec4 dt(int x,int y){return texelFetch(uDT,ivec2(x&511,y&511),0);}
vec4 lsm(float wu,float wv,float q){float X=(wu*.8-wv*.6)*q+91.5,Y=(wu*.6+wv*.8)*q+47.5,X0=floor(X),Y0=floor(Y);int a=int(X0),b=int(Y0);return mix(mix(dt(a,b),dt(a+1,b),X-X0),mix(dt(a,b+1),dt(a+1,b+1),X-X0),Y-Y0);}
// The ground at (u,v) from the class map (see gcmPick in 09b-ground-art: same decoding, same B-spline vote, same tie-break).
ivec4 gmCell(ivec2 q){uint v=texelFetch(uGM,q,0).r;int hx=q.x/8,hy=q.y/8;
 if(v>=64u){ivec4 c=cellAt(hx,hy);int k=int(v)-64;return ivec4(k>>3,k&7,c.b,c.a);}
 return cellAt(hx+int(v)%7-3,hy+int(v)/7-3);}
vec4 bsp(float t){float t2=t*t,t3=t2*t,m=1.-t;return vec4(m*m*m,3.*t3-6.*t2+4.,-3.*t3+3.*t2+3.*t+1.,t3)/6.;}
ivec4 gcmPick(float u,float v){float gx=u*8.-.5,gy=v*8.-.5,fx=floor(gx),fy=floor(gy);vec4 BX=bsp(gx-fx),BY=bsp(gy-fy);ivec4 C[16];int K[16];float Wt[16];
 for(int k=0;k<16;k++){ivec2 q=ivec2(clamp(int(fx)+(k&3)-1,0,uW*8-1),clamp(int(fy)+(k>>2)-1,0,uH*8-1));C[k]=gmCell(q);K[k]=C[k].r*8+C[k].g;Wt[k]=BX[k&3]*BY[k>>2];}
 int best=5;float bs=-1.;for(int k=0;k<16;k++){float s=0.;for(int m=0;m<16;m++)if(K[m]==K[k])s+=Wt[m];if(s>bs+1e-6||(abs(s-bs)<=1e-6&&Wt[k]>Wt[best])){bs=s;best=k;}}
 return C[best];}
float waterF(float u,float v){int x=clamp(int(floor(u)),0,uW-1),y=clamp(int(floor(v)),0,uH-1);ivec4 ci=cellAt(x,y);int to=ci.r,ei=ci.b;float own=to==3?1.:0.;
 float gx=u+(vn(u*.55,v*.55,425)-.5)*.3+vs(u*.22,v*.22,427)*.42-.5,gy=v+(vn(u*.55,v*.55,426)-.5)*.3+vs(u*.22,v*.22,428)*.42-.5,cxf=floor(gx),cyf=floor(gy);int cx=int(cxf),cy=int(cyf);float rx=gx-cxf,ry=gy-cyf,tx=rx*rx*(3.-2.*rx),ty=ry*ry*(3.-2.*ry);float I[4];
 for(int k=0;k<4;k++){ivec4 cj=cellAt(cx+(k&1),cy+(k>>1));I[k]=(to>3||cj.r>3||abs(cj.b-ei)>=CLF)?own:(cj.r==3?1.:0.);}
 float f=(I[0]*(1.-tx)+I[1]*tx)*(1.-ty)+(I[2]*(1.-tx)+I[3]*tx)*ty;
 {int nx=rx<.5?cx:cx+1,ny=ry<.5?cy:cy+1;float qx=gx-float(nx),qy=gy-float(ny),s=0.;vec3 wx=vec3(.5*(.5-qx)*(.5-qx),.75-qx*qx,.5*(.5+qx)*(.5+qx)),wy=vec3(.5*(.5-qy)*(.5-qy),.75-qy*qy,.5*(.5+qy)*(.5+qy));
  for(int k=0;k<9;k++){ivec4 cj=cellAt(nx+k%3-1,ny+k/3-1);s+=wx[k%3]*wy[k/3]*((to>3||cj.r>3||abs(cj.b-ei)>=CLF)?own:(cj.r==3?1.:0.));}f=f*.35+.65*s;}
 if(I[0]==I[3]&&I[1]==I[2]&&I[0]!=I[1]){float q=(rx-.5)*(rx-.5)+(ry-.5)*(ry-.5);if(q<.2)f+=.45*(1.-q/.2);}
 return f+(vn(u*1.2,v*1.2,421)-.5)*.3+(vn(u*3.1,v*3.1,422)-.5)*.14;}
// cave wall mask: the same test as the CPU wallF (keep both in step)
float wallF0;// mask before noise (see the CPU wallF)
float wallF(float u,float v,int K){float gx=u-.5,gy=v-.5,cxf=floor(gx),cyf=floor(gy),tx=gx-cxf,ty=gy-cyf;int cx=int(cxf),cy=int(cyf),s=K==5?2411:2401;float f=0.;
 for(int k=0;k<4;k++){if(cellAt(cx+(k&1),cy+(k>>1)).r==K)f+=((k&1)!=0?tx:1.-tx)*((k>>1)!=0?ty:1.-ty);}
 wallF0=f;return f+(vn(u*1.1,v*1.1,s)-.5)*.5+(vn(u*2.9,v*2.9,s+1)-.5)*.22;}
float wallB(float u,float v,int K){float s=0.;for(int q=0;q<4;q++){float gx=u+((q&1)!=0?.35:-.35)-.5,gy=v+((q>>1)!=0?.35:-.35)-.5,cxf=floor(gx),cyf=floor(gy),tx=gx-cxf,ty=gy-cyf;int cx=int(cxf),cy=int(cyf);
  for(int k=0;k<4;k++){if(cellAt(cx+(k&1),cy+(k>>1)).r==K)s+=((k&1)!=0?tx:1.-tx)*((k>>1)!=0?ty:1.-ty);}}return s*.25;}
ivec4 wallPick(float u,float v,bool wall,int K){float gx=u-.5,gy=v-.5,cxf=floor(gx),cyf=floor(gy),tx=gx-cxf,ty=gy-cyf;int cx=int(cxf),cy=int(cyf);float bw=-1.;ivec4 bj=ivec4(-1);
 for(int k=0;k<4;k++){ivec4 cj=cellAt(cx+(k&1),cy+(k>>1));float wk=((k&1)!=0?tx:1.-tx)*((k>>1)!=0?ty:1.-ty);if((wall?cj.r==K:(cj.r<=3||(K==5&&cj.r==4)))&&wk>bw){bw=wk;bj=cj;}}return bj;}
float terr(float h,float wd){float fl=floor(h),fr=h-fl,q=clamp((fr-.5+wd)/(2.*wd),0.,1.);return fl+q*q*(3.-2.*q);}
float terrD(float h,float wd){float fr=h-floor(h),q=(fr-.5+wd)/(2.*wd);return (q<=0.||q>=1.)?0.:6.*q*(1.-q)/(2.*wd);}
float n9[9],r9[9];ivec2 j9[9];int gx0,gy0;float gFx,gFy;
float fieldAt(float uu,float vv){float rx=clamp(uu-float(gx0)-.5,-.999,.999),ry=clamp(vv-float(gy0)-.5,-.999,.999),cxf=floor(rx),cyf=floor(ry),ttx=rx-cxf,tty=ry-cyf;int p0=(int(cyf)+1)*3+int(cxf)+1,p1=p0+3;
 float hl=(n9[p0]*(1.-ttx)+n9[p0+1]*ttx)*(1.-tty)+(n9[p1]*(1.-ttx)+n9[p1+1]*ttx)*tty;
 float gu=clamp(uu,0.,float(uW)-1e-3),gv=clamp(vv,0.,float(uH)-1e-3),cif=floor(gu),cjf=floor(gv),fu=gu-cif,fv=gv-cjf;int ci=int(cif),cj=int(cjf);
 float a=g2(ci,cj).g,b=g2(ci+1,cj).g,c=g2(ci,cj+1).g,d=g2(ci+1,cj+1).g,fs=(a*(1.-fu)+b*fu)*(1.-fv)+(c*(1.-fu)+d*fu)*fv;
 if(abs(fs-hl)<.3){gFx=(b-a)*(1.-fv)+(d-c)*fv;gFy=(c-a)*(1.-fu)+(d-b)*fu;}else{gFx=(n9[p0+1]-n9[p0])*(1.-tty)+(n9[p1+1]-n9[p1])*tty;gFy=(n9[p1]-n9[p0])*(1.-ttx)+(n9[p1+1]-n9[p0+1])*ttx;}
 return hl+clamp(fs-hl,-.3,.3);}
vec2 mzAt(float u,float v){float gu=clamp(u,0.,float(uW)-1e-3),gv=clamp(v,0.,float(uH)-1e-3),cif=floor(gu),cjf=floor(gv),fu=gu-cif,fv=gv-cjf;int ci=int(cif),cj=int(cjf);
 float t=(g2(ci,cj).a*(1.-fu)+g2(ci+1,cj).a*fu)*(1.-fv)+(g2(ci,cj+1).a*(1.-fu)+g2(ci+1,cj+1).a*fu)*fv;
 return t>0.?vec2(vn(u*.42,v*.42,931)*.75+vn(u*1.25,v*1.25,937)*.25-.5,vn(u*.42,v*.42,941)*.75+vn(u*1.25,v*1.25,947)*.25-.5)*1.05*t:vec2(0.);}
void main(){int X=int(gl_FragCoord.x),Y=uHpx-1-int(gl_FragCoord.y),P=uP,x=X/P,y=Y/P;gx0=x;gy0=y;float Pf=float(P),inv=1./Pf,fx=(float(X-x*P)+.5)*inv,fy=(float(Y-y*P)+.5)*inv,u=float(x)+fx,v=float(y)+fy;
 ivec4 c0=cellAt(x,y);int oa=c0.r,ob=c0.g,ei=c0.b;bool NW=(c0.a&1)!=0,WW=(c0.a&2)!=0,CF=(c0.a&4)!=0;
 for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){int q=(dy+1)*3+dx+1;ivec2 jj=ivec2(clamp(x+dx,0,uW-1),clamp(y+dy,0,uH-1));int ev=cellAt(jj.x,jj.y).b;n9[q]=abs(ev-ei)<CLF?float(ev):float(ei);r9[q]=float(ev);j9[q]=jj;}
 bool FLAT=true;for(int q=0;q<9;q++)if(n9[q]!=float(ei))FLAT=false;
 float STYv=uSty;bool TR=STYv<.999;float fineA=sm(9.,22.,Pf),cw=max(.05,2.4/Pf),cwA=.05/cw,dcs=cos(.41)*32.,dsn=sin(.41)*32.,LKg=uLK,TW=pow(1.-STYv,.6),wd=.05+.25*pow(STYv,1.5);
 vec4 A00=g1(x,y),A10=g1(x+1,y),A01=g1(x,y+1),A11=g1(x+1,y+1),B00=g2(x,y),B10=g2(x+1,y),B01=g2(x,y+1),B11=g2(x+1,y+1);
 vec4 Ab=mix(mix(A00,A01,fy),mix(A10,A11,fy),fx),Bb=mix(mix(B00,B01,fy),mix(B10,B11,fy),fx);// SH AO L L2 | WD FB WS
 int a=oa,bb=ob,rf=c0.a&8;bool RE=false;int rdI=(rf!=0&&(oa==1||oa==2))?1:0;
 if(oa<=2)for(int q=0;q<9;q++){ivec4 cj=cellAt(j9[q].x,j9[q].y);int rj=((cj.a&8)!=0&&(cj.r==1||cj.r==2))?1:0;if(cj.r<=2&&abs(cj.b-ei)<CLF&&rj!=rdI){RE=true;break;}}
 if(NW){ivec4 cs=gcmPick(u,v);a=cs.r;bb=cs.g;rf=cs.a&8;}
 if(RE){float gx=u-.5,gy=v-.5,cxf=floor(gx),cyf=floor(gy),tx=gx-cxf,ty=gy-cyf;int cx=int(cxf),cy=int(cyf);float rv=0.,wR=-1.,wN=-1.;ivec4 bR=ivec4(-1),bN=ivec4(-1);
  for(int k=0;k<4;k++){ivec4 cj=cellAt(clamp(cx+(k&1),0,uW-1),clamp(cy+(k>>1),0,uH-1));float wk=((k&1)!=0?tx:1.-tx)*((k>>1)!=0?ty:1.-ty);bool ok=cj.r<=2&&abs(cj.b-ei)<CLF;int r=ok?(((cj.a&8)!=0&&(cj.r==1||cj.r==2))?1:0):rdI;rv+=float(r)*wk;
   if(ok){if(r==1){if(wk>wR){wR=wk;bR=cj;}}else if(wk>wN){wN=wk;bN=cj;}}}
  rv+=(vn(u*.9,v*.9,2301)-.5)*.75+(vn(u*2.6,v*2.6,2302)-.5)*.3;ivec4 pk=rv>.5?bR:bN;if(pk.r>=0){a=pk.r;bb=pk.g;rf=pk.a&8;}}
 int swe=-999;bool hasSw=false;float wvv=0.;
 if(CF&&oa<=2){float gx2=fx-.5,gy2=fy-.5;int cx2=gx2<0.?0:1,ry2=gy2<0.?0:1;float tx2=gx2<0.?gx2+1.:gx2,ty2=gy2<0.?gy2+1.:gy2;tx2=tx2*tx2*(3.-2.*tx2);ty2=ty2*ty2*(3.-2.*ty2);
  int q0=ry2*3+cx2,q1=q0+3;float Hh=(r9[q0]*(1.-tx2)+r9[q0+1]*tx2)*(1.-ty2)+(r9[q1]*(1.-tx2)+r9[q1+1]*tx2)*ty2;int best=4;float bd=abs(float(ei)-Hh);
  int qs[4]=int[4](q0,q0+1,q1,q1+1);for(int k=0;k<4;k++){float dd=abs(r9[qs[k]]-Hh);if(dd<bd-1e-6){bd=dd;best=qs[k];}}
  if(best!=4){ivec4 cj=cellAt(j9[best].x,j9[best].y);if(cj.r<=2&&abs(cj.b-ei)>=CLF){a=cj.r;bb=cj.g;swe=cj.b;hasSw=true;rf=cj.a&8;}}}
 if(WW){wvv=waterF(u,v);if(wvv>.5)a=3;else if(oa==3){float bd=9.;for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){if(dx==0&&dy==0)continue;int X2=x+dx,Y2=y+dy;if(X2<0||Y2<0||X2>=uW||Y2>=uH)continue;ivec4 cj=cellAt(X2,Y2);if(cj.r>2||abs(cj.b-ei)>=CLF)continue;
   float ddx=max(max(float(X2)-u,0.),u-float(X2)-1.),ddy=max(max(float(Y2)-v,0.),v-float(Y2)-1.),dd=ddx*ddx+ddy*ddy;if(dd<bd){bd=dd;swe=cj.b;hasSw=true;a=cj.r;bb=cj.g;rf=cj.a&8;}}}}
 float wsh=0.,crf=9.;bool WN=false,CN=false;for(int q=0;q<9;q++){int tq=cellAt(j9[q].x,j9[q].y).r;if(tq==4)WN=true;else if(tq==5)CN=true;}
 if(WN){float wf=wallF(u,v,4);
  if(oa==4){if(wf<.63){ivec4 pk=wallPick(u,v,false,4);if(pk.r>=0){a=pk.r;bb=pk.g;swe=pk.b;hasSw=true;rf=pk.a&8;}wsh=sm(.32,.63,wf);}}
  else if(wf>.86){ivec4 pk=wallPick(u,v,true,4);if(pk.r>=0){a=4;bb=pk.g;}}else wsh=sm(.32,.63,wf);}
 if(CN&&a==oa){float cf=wallF(u,v,5);
  if(oa==5){if(cf<.63){ivec4 pk=wallPick(u,v,false,5);if(pk.r>=0){a=pk.r;bb=pk.g;swe=pk.b;hasSw=true;rf=pk.a&8;}}else{float n=cf-wallF0,fs=wallB(u,v,5);crf=fs-.63+n*(1.-sm(.7,1.,fs));}}
  else if(oa!=4&&cf>.86){ivec4 pk=wallPick(u,v,true,5);if(pk.r>=0){a=5;bb=pk.g;crf=cf-.63;}}}
 vec3 col=uRT[bb*8+a];float ec=float(ei),tsh=0.;
 if(a<=2){float Lv=Ab.z;
  if(a==0){float dry=sm(.6,.85,Lv)*.38,lu=1.-.08*sm(.5,.15,Lv);col+=(uRT[bb*8+1]-col)*dry;col*=lu;}
  else if(a==1){float sv=sm(.62,.88,Lv)*.22;col+=(uRT[bb*8+2]-col)*sv;}
  col*=1.+(Ab.w-.5)*.18;
  float tu=u*dcs-v*dsn+137.5,tw=u*dsn+v*dcs+291.3,X0f=floor(tu),Y0f=floor(tw),ax=tu-X0f,ay=tw-Y0f;int X0=int(X0f),Y0=int(Y0f);
  vec4 d00=dt(X0,Y0),d10=dt(X0+1,Y0),d01=dt(X0,Y0+1),d11=dt(X0+1,Y0+1),dd4=mix(mix(d00,d10,ax),mix(d01,d11,ax),ay);float nA=dd4.x,nB=dd4.y;
  float dv=1.+(nA-.5)*.12+(nB-.5)*.1*fineA;int tkk=uTKK[bb];
  if(a==0){if(tkk==1)dv*=1.+.06*sin((u*.6-v*.8)*7.+nA*8.);else if(tkk==2)dv*=1.+.04*sin((u*.8+v*.3)*9.+nA*6.);else dv*=1.+.07*(.5-dd4.w);}
  else{float seam=1.-sm(0.,cw,dd4.z);if(a==1){dv*=1.-.22*cwA*seam*sm(.42,.55,nA);if(nB>.8)dv*=1.+.12*fineA*sm(.8,.9,nB);}
   else{ivec2 nij=ay<.5?(ax<.5?ivec2(X0,Y0):ivec2(X0+1,Y0)):(ax<.5?ivec2(X0,Y0+1):ivec2(X0+1,Y0+1));float di=texelFetch(uDI,ivec2(nij.x&511,nij.y&511),0).r;dv*=(1.+(di-.5)*.18)*(1.+(1.-dd4.w)*.05)*(1.-.3*cwA*seam);}}
  col*=dv;
  if(hasSw)ec=float(swe);else{float gxx=fx-.5,gyy=fy-.5;int cx=gxx<0.?0:1,ry=gyy<0.?0:1;float tx=gxx<0.?gxx+1.:gxx,ty=gyy<0.?gyy+1.:gyy;int q0=ry*3+cx,q1=q0+3;
   ec=(n9[q0]*(1.-tx)+n9[q0+1]*tx)*(1.-ty)+(n9[q1]*(1.-tx)+n9[q1+1]*tx)*ty;ec=clamp(ec,float(ei)-1.,float(ei)+1.);
   if(TR){if(FLAT)ec=ec*(1.-TW)+float(ei)*TW;else{float nz=(nA-.5)*.3+(nB-.5)*.05,md=0.,h=0.;vec2 mdv=mzAt(u,v);h=fieldAt(u+mdv.x,v+mdv.y)+nz;float hq=terr(h,wd),liq=0.,dq=terrD(h,wd);if(dq!=0.)liq=-dq*(gFx*uLX+gFy*uLY);
     float hq2=terr(fieldAt(u+mdv.x+uLX*.22,v+mdv.y+uLY*.22)+nz,wd);tsh=(clamp(liq*.035,-.3,.22)-clamp(hq2-hq,0.,1.)*.24)*LKg*TW;ec=ec*(1.-TW)+hq*TW;}}}}
 if(a==5)ec=0.;else if(a>=4){float gxx=fx-.5,gyy=fy-.5;int cx=gxx<0.?0:1,ry=gyy<0.?0:1;float tx=gxx<0.?gxx+1.:gxx,ty=gyy<0.?gyy+1.:gyy;int q0=ry*3+cx,q1=q0+3;ec=(n9[q0]*(1.-tx)+n9[q0+1]*tx)*(1.-ty)+(n9[q1]*(1.-tx)+n9[q1+1]*tx)*ty;}
 float ed=ec-uEM;float tk=ed>0.?.18*(1.-exp(-ed*uTK[bb]*.6/.18)):min(.3,-ed*.05);vec3 tg=ed>0.?uHI[bb]:vec3(0.);col+=(tg-col)*tk;
 if(a<=2){if(WW&&wvv>.2){float kb=sm(.22,.44,wvv)*.62;col+=(uBK[bb]-col)*kb;}float sh=clamp(Ab.x*(1.-.6*TW)+tsh,-.6,.45);if(sh>0.)col+=(vec3(255.)-col)*sh;else col*=1.+sh;
  uint ph=(uint(X)*73856093u)^(uint(Y)*19349663u);float gn=(1.-Ab.y)*(WW?1.-.1*sm(.42,.5,wvv):1.)*(1.+(float(ph%997u)/997.-.5)*.06);col*=gn;}
 else if(a==3){// the same colours as groundFill (11-shadows-ink); both passes must agree
  vec4 C3=mix(mix(texelFetch(uG3,ivec2(x,y),0),texelFetch(uG3,ivec2(x,y+1),0),fy),mix(texelFetch(uG3,ivec2(x+1,y),0),texelFetch(uG3,ivec2(x+1,y+1),0),fy),fx);
  float shv=WW?sm(.45,.75,wvv):1.,d=Bb.x*(.3+.7*shv);bool murk=(c0.a&16)!=0,big=(c0.a&32)!=0;
  float tu=u*dcs-v*dsn+137.5,tw=u*dsn+v*dcs+291.3,X0f=floor(tu),Y0f=floor(tw),ax=tu-X0f,ay=tw-Y0f;int X0=int(X0f),Y0=int(Y0f);
  vec4 dd4=mix(mix(dt(X0,Y0),dt(X0+1,Y0),ax),mix(dt(X0,Y0+1),dt(X0+1,Y0+1),ax),ay);float wA=dd4.x,wB=dd4.y;
  float t1=sm(.3,big?4.2:2.8,d),t2=sm(big?3.6:2.2,big?10.:7.,d);vec3 s3,m3,d3;
  if(uTKK[bb]==2){s3=mix(col,vec3(206.,232.,240.),.5);m3=col;d3=col*vec3(.55,.72,.86);}
  else if(murk){s3=mix(col,vec3(78.,112.,92.),.7);m3=mix(col,vec3(36.,80.,76.),.8);d3=mix(col,vec3(14.,46.,54.),.82);}
  else if(big){s3=mix(col,vec3(122.,214.,200.),.68);m3=col*vec3(.86,.98,1.02);d3=col*vec3(.34,.54,.74);}
  else{s3=mix(col,vec3(150.,205.,190.),.5);m3=col*vec3(.86,.94,.98);d3=col*vec3(.42,.6,.78);}
  col=mix(mix(s3,m3,t1),d3,t2);col*=1.+(wA-.5)*(murk?.2:.14);
  if(!murk){float k=(1.-sm(0.,.16,dd4.z))*(1.-t1)*sm(.3,1.,d)*(big?.3:.16)*fineA;col+=(vec3(255.)-col)*k;}
  if(big){float pa=C3.x-floor(C3.x),pb=C3.y-floor(C3.y),ka=(sm(.3,.52,pa)-sm(.52,.6,pa))*sm(.9,1.7,d)*(1.-sm(4.5,7.,d)),kb=(sm(.36,.5,pb)-sm(.5,.56,pb))*sm(4.5,7.5,d),k=max(ka,kb)*C3.z;
   col+=(vec3(232.,246.,248.)-col)*k*.22;col*=1.-.1*C3.z*max((sm(.52,.6,pa)-sm(.6,.86,pa))*sm(.9,1.7,d)*(1.-sm(4.5,7.,d)),(sm(.5,.56,pb)-sm(.56,.76,pb))*sm(4.5,7.5,d));}
  if(WW){float s2=(1.-sm(.5,.72,wvv))*(murk?.55:.42);col+=(uBK[bb]*(murk?.7:1.)-col)*s2;}}
 if(wsh>0.&&a<=3)col*=1.-.26*wsh;
 if(a==5&&crf<.45)col+=((uCS>1.5?vec3(150.,88.,62.):vec3(120.,105.,95.))-col)*(.55*(1.-sm(0.,.45,crf)));
 if(a==5&&uCS>.5){float n1=vn(u*.45,v*.45,4411),k=sm(.04,.45,crf);vec3 tc;
  if(uCS<1.5){float n2=vn(u*1.3+n1*1.5,v*1.3,4412),n3=vn(u*3.1,v*3.1,4413),bl=sm(.25,.85,n1*.65+n2*.35),f=158.+82.*bl+12.*n3,cool=1.-bl;tc=vec3(f+8.-14.*cool,f+4.-6.*cool,f-2.+8.*cool);}
  else{float n2=vn(u*1.1,v*1.1,4412),wu=u+(n2-.5)*.7,wv=v+(vn(u*1.1,v*1.1,4413)-.5)*.7,e1=lsm(wu,wv,10.5).z,e2=lsm(wu,wv,27.).z,nb=lsm(wu,wv,32.).x,heat=sm(.3,.72,n1),w1=.035+.1*heat,
    ck=max(1.-sm(w1*.5,w1*1.5,e1),(1.-sm(.03,.1,e2))*.6*heat*heat),pl=sm(.66,.74,n1+(nb-.5)*.1),g2_=max(ck,pl),em=exp(-e1*(9.-5.*heat))*(.35+.5*heat),
    hm=pl>ck?.35+.75*(vn(u*1.7+n2*1.5,v*1.7,4414)-.5)+.35*nb:ck*(.35+.65*heat),cs=(.72+.4*nb)*(.86+.28*min(1.,e1*2.2)),H1=clamp(hm*1.6,0.,1.),H2=clamp(hm*1.8-.9,0.,1.);
   vec3 cr=vec3(50.,39.,38.)*cs+vec3(130.,26.,4.)*em;tc=mix(cr,vec3(206.,52.,16.)+vec3(44.,78.,18.)*H1+vec3(5.,92.,86.)*H2,g2_);}
  col+=(tc-col)*k;}
 if(uPN>0.){float wv=(Bb.z-.5)*uPN;col*=vec3(1.+wv*.14,1.+wv*.04,1.-wv*.14);}
 oCol=vec4(clamp(col/255.,0.,1.),1.);float lvv=(TR&&TW>.7&&a<=2)?floor(ec+.5):0.;oCls=vec4(float(a*8+bb+(((a==1||a==2)&&rf!=0)?64:0))/255.,(lvv+128.)/255.,0.,1.);}`;
const GLSL_P2 =
  GLSL_COMMON +
  `
uniform sampler2D uCol,uCls;uniform float uInk,uPn,uWI,uPd;uniform vec3 uIC;uniform int uWpx,uHpx;out vec4 o;
ivec2 cl2(ivec2 p,int w,int h){return ivec2(clamp(p.x,0,w-1),clamp(p.y,0,h-1));}
void main(){ivec2 p=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(uCol,p,0);if(uInk<=0.&&uPn<=0.){o=c;return;}vec2 k0=texelFetch(uCls,p,0).rg;int c0=int(k0.r*255.+.5),l0=int(k0.g*255.+.5);
 // r4: distance to the edge of a cave wall (class 4x) or chasm (5x), inked heavier along its curved outline
 int R=int(ceil(uWI))+1,R4=min(6,int(ceil(uWI*1.7))+1);float r1=1e9,r2=1e9,r3=1e9,r4=1e9;int w0=(c0&56)==32?1:(c0&56)==40?2:0;
 for(int dy=-6;dy<=6;dy++){if(abs(dy)>R4)continue;for(int dx=-6;dx<=6;dx++){if(abs(dx)>R4||(dx==0&&dy==0))continue;ivec2 q=p+ivec2(dx,dy);if(q.x<0||q.y<0||q.x>=uWpx||q.y>=uHpx)continue;vec2 kq=texelFetch(uCls,q,0).rg;int cq=int(kq.r*255.+.5),lq=int(kq.g*255.+.5);float d=length(vec2(dx,dy));
  if(((cq&56)==32?1:(cq&56)==40?2:0)!=w0)r4=min(r4,d);if(abs(dx)>R||abs(dy)>R)continue;
  if(cq!=c0){if((cq&63)==(c0&63)){}else if(((cq|c0)&64)!=0)r3=min(r3,d);else r1=min(r1,d);}else if(lq!=l0)r2=min(r2,d);}}
 float d1=r1<1e8?max(0.,r1-1.):1e9,d2=r2<1e8?max(0.,r2-1.):1e9,d3=r3<1e8?max(0.,r3-1.):1e9,d4=r4<1e8?max(0.,r4-1.):1e9;
 if(d1>1e8&&uPn>0.){for(int k=1;k<=8;k++){float r=max(float(R)+1.,uPd*float(k)/8.);if(r>uPd+1.)break;bool hit=false;for(int j=0;j<12;j++){float an=float(j)*.5236+float(k)*.26;ivec2 q=p+ivec2(round(vec2(cos(an),sin(an))*r));if(q.x<0||q.y<0||q.x>=uWpx||q.y>=uHpx)continue;int cq=int(texelFetch(uCls,q,0).r*255.+.5);if((cq&63)!=(c0&63)&&((cq|c0)&64)==0){hit=true;break;}}if(hit){d1=max(0.,r-1.);break;}}}
 if(d1>uPd&&d2>uWI&&d3>uWI&&d4>uWI*1.7){o=c;return;}
 float i1=max(max(uInk*(1.-sm(uWI*.5,uWI,d1)),uInk*.2*(1.-sm(uWI*.3,uWI*.8,d3))),uInk*(1.-sm(uWI*.9,uWI*1.7,d4))),i2=uInk*.32*(1.-sm(uWI*.4,uWI*.8,d2)),po=uPn*.14*max(pow(max(0.,1.-d1/uPd),2.),.5*pow(max(0.,1.-d3/uWI*.5),2.)),k2=max(i1,i2)*.68;vec3 rgb=c.rgb*(1.-po);rgb+=(mix(uIC/255.,rgb,.2)-rgb)*k2;o=vec4(rgb,1.);}`;
const GLSL_VS = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
function glInit() {
  if (GLG.ok !== null) return GLG.ok;
  try {
    const cv = document.createElement('canvas'),
      gl = cv.getContext('webgl2', {premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false});
    if (!gl) throw new Error('no WebGL2');
    // A software WebGL (SwiftShader, llvmpipe) is slower than the CPU path, so only real GPUs are used.
    {
      const ri = gl.getExtension('WEBGL_debug_renderer_info'),
        rn = ri ? String(gl.getParameter(ri.UNMASKED_RENDERER_WEBGL)) : '';
      let force = false;
      try {
        force = localStorage.getItem('tmp-gl-force') === '1';
      } catch (_) {}
      if (!force && /swiftshader|llvmpipe|software|basic render/i.test(rn)) throw new Error('software graphics only');
    }
    const sh = (t, src) => {
        const s = gl.createShader(t);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      },
      prog = fs => {
        const p = gl.createProgram();
        gl.attachShader(p, sh(gl.VERTEX_SHADER, GLSL_VS));
        gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
        gl.bindAttribLocation(p, 0, 'p');
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        return p;
      };
    GLG.p1 = prog(GLSL_P1);
    GLG.p2 = prog(GLSL_P2);
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const mk = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
        [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    for (const k of ['cell', 'g1', 'g2', 'g3', 'dt', 'di', 'col', 'cls', 'gm']) GLG.tex[k] = mk();
    const DT = detailTile(),
      N = 512,
      dta = new Float32Array(N * N * 4);
    for (let i = 0; i < N * N; i++) {
      dta[i * 4] = DT.a[i];
      dta[i * 4 + 1] = DT.b[i];
      dta[i * 4 + 2] = DT.e[i];
      dta[i * 4 + 3] = DT.f[i];
    }
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.bindTexture(gl.TEXTURE_2D, GLG.tex.dt);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, N, 0, gl.RGBA, gl.FLOAT, dta);
    gl.bindTexture(gl.TEXTURE_2D, GLG.tex.di);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, N, N, 0, gl.RED, gl.FLOAT, DT.i);
    GLG.fb = gl.createFramebuffer();
    GLG.gl = gl;
    GLG.cv = cv;
    GLG.max = Math.min(
      gl.getParameter(gl.MAX_TEXTURE_SIZE),
      gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
      ...gl.getParameter(gl.MAX_VIEWPORT_DIMS)
    );
    cv.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      GLG.ok = false;
      GLG.err = 'context lost';
    });
    return (GLG.ok = true);
  } catch (err) {
    GLG.err = String((err && err.message) || err);
    console.warn('GPU ground off: ' + GLG.err);
    return (GLG.ok = false);
  }
}
// Renders o (as prepared by groundBuild) into o.c. Returns false to ask for the CPU path.
function glGround(o, P) {
  if (!$('#gpu').checked || !glInit()) return false;
  const w = W * P,
    h = H * P;
  if (w > GLG.max || h > GLG.max || W * GMR > GLG.max || H * GMR > GLG.max) return false;
  try {
    const gl = GLG.gl,
      T = GLG.tex,
      {e, t, b} = S,
      CW = W + 1,
      CH = H + 1;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    const cell = new Uint8Array(W * H * 4);
    for (let i = 0; i < W * H; i++) {
      cell[i * 4] = t[i];
      cell[i * 4 + 1] = b[i];
      cell[i * 4 + 2] = e[i] + 16;
      cell[i * 4 + 3] = o.nw[i] | (o.ww[i] << 1) | (o.cf[i] << 2) | (S.c[i] & C_ROAD ? 8 : 0) | (o.WK[i] << 4);
    }
    const G1 = new Float32Array(CW * CH * 4),
      G2 = new Float32Array(CW * CH * 4);
    for (let k = 0; k < CW * CH; k++) {
      G1[k * 4] = o.SH[k];
      G1[k * 4 + 1] = o.AO[k];
      G1[k * 4 + 2] = o.L[k];
      G1[k * 4 + 3] = o.L2[k];
      G2[k * 4] = o.WD[k];
      G2[k * 4 + 1] = o.FB[k];
      G2[k * 4 + 2] = o.WS[k];
      G2[k * 4 + 3] = o.MZ[k];
    }
    gl.bindTexture(gl.TEXTURE_2D, T.cell);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8UI, W, H, 0, gl.RGBA_INTEGER, gl.UNSIGNED_BYTE, cell);
    gl.bindTexture(gl.TEXTURE_2D, T.gm);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, W * GMR, H * GMR, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, o.gcm);
    gl.bindTexture(gl.TEXTURE_2D, T.g1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, CW, CH, 0, gl.RGBA, gl.FLOAT, G1);
    gl.bindTexture(gl.TEXTURE_2D, T.g2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, CW, CH, 0, gl.RGBA, gl.FLOAT, G2);
    gl.bindTexture(gl.TEXTURE_2D, T.g3);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, CW, CH, 0, gl.RGBA, gl.FLOAT, o.SW);
    for (const k of ['col', 'cls']) {
      gl.bindTexture(gl.TEXTURE_2D, T[k]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, GLG.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.col, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, T.cls, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new Error('framebuffer incomplete');
    const p1 = GLG.p1;
    gl.useProgram(p1);
    gl.viewport(0, 0, w, h);
    const U = n => gl.getUniformLocation(p1, n);
    [
      ['uCell', 'cell'],
      ['uG1', 'g1'],
      ['uG2', 'g2'],
      ['uDT', 'dt'],
      ['uDI', 'di'],
      ['uGM', 'gm'],
      ['uG3', 'g3']
    ].forEach(([n, k], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, T[k]);
      gl.uniform1i(U(n), i);
    });
    const RT = new Float32Array(192),
      BK = new Float32Array(24),
      HI = new Float32Array(24),
      TK = new Float32Array(8),
      TKK = new Int32Array(8);
    for (let q = 0; q < 8; q++) {
      const Tq = TB(q);
      TK[q] = Tq.tk || 0.05;
      HI.set(Tq.hi || WHT, q * 3);
      TKK[q] = Tq.snow ? 2 : Tq.kind === 'd' ? 1 : 0;
      BK.set(
        [1, 3, 5].map(j => parseInt(Tq.bank.slice(j, j + 2), 16)),
        q * 3
      );
      for (let a = 0; a < 8; a++) RT.set(rgbT(Tq, a), (q * 8 + a) * 3);
    }
    gl.uniform3fv(U('uRT'), RT);
    gl.uniform3fv(U('uBK'), BK);
    gl.uniform3fv(U('uHI'), HI);
    gl.uniform1fv(U('uTK'), TK);
    gl.uniform1f(U('uEM'), o.eMd || 0);
    gl.uniform1iv(U('uTKK'), TKK);
    gl.uniform1i(U('uW'), W);
    gl.uniform1i(U('uH'), H);
    gl.uniform1i(U('uP'), P);
    gl.uniform1i(U('uHpx'), h);
    gl.uniform1f(U('uSty'), o.sty);
    gl.uniform1f(U('uCS'), o.chs || 0);
    gl.uniform1f(U('uLX'), o.lx);
    gl.uniform1f(U('uLY'), o.ly);
    gl.uniform1f(U('uLK'), o.SC);
    gl.uniform1f(U('uPN'), o.pnt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    GLG.cv.width = w;
    GLG.cv.height = h;
    const p2 = GLG.p2;
    gl.useProgram(p2);
    gl.viewport(0, 0, w, h);
    const V = n => gl.getUniformLocation(p2, n);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, T.col);
    gl.uniform1i(V('uCol'), 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, T.cls);
    gl.uniform1i(V('uCls'), 1);
    gl.uniform1f(V('uInk'), o.ink);
    gl.uniform1f(V('uPn'), o.pnt);
    gl.uniform1f(V('uWI'), Math.max(0.8, P * 0.05));
    gl.uniform1f(V('uPd'), P * 0.3);
    gl.uniform3fv(V('uIC'), o.inkC);
    gl.uniform1i(V('uWpx'), w);
    gl.uniform1i(V('uHpx'), h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const er = gl.getError();
    if (er) throw new Error('GL error ' + er);
    o.ctx.clearRect(0, 0, w, h);
    o.ctx.drawImage(GLG.cv, 0, 0);
    o.cgp = null;
    return true;
  } catch (err) {
    GLG.err = String((err && err.message) || err);
    console.warn('GPU ground failed, using CPU: ' + GLG.err);
    GLG.ok = false;
    return false;
  }
}
// Get ground o ready for a new look: its settings, its fields (kept when only the look changed: fk names what they were made
// from) and its canvas. The GPU paints it here and now. On the CPU its pixels are left to do: o.todo is the box of squares
// ([x0,y0,x1,y1), in squares) still to be painted, for groundFinish (at once) or groundStep (bit by bit).
function groundBuild(o, P, LA, LK, fk) {
  const lx = Math.cos(LA),
    ly = Math.sin(LA);
  o.lx = lx;
  o.ly = ly;
  o.LK = LK;
  o.SC = sun().sc;
  o.sty = Math.round(+$('#sty').value * 20) / 20;
  o.chs = +$('#chs').value || 0;
  o.csh = 0;
  o.ink = Math.round(+$('#ink').value * 20) / 20;
  o.pnt = Math.round(+$('#pnt').value * 20) / 20;
  o.inkC = [1, 3, 5].map(i => parseInt(th.ink.slice(i, i + 2), 16));
  if (!o.fk || o.fk !== fk) {
    groundFields(o);
    o.fk = fk;
  }
  groundCanvas(o, P);
  o.todo = null;
  o.ok = false;
  if (glGround(o, P)) {
    o.gl = true;
    o.img = o.cls = o.lv = null;
    return;
  }
  groundPixels(o);
  o.todo = [0, 0, W, H];
}
function groundCanvas(o, P) {
  const w = W * P,
    h = H * P;
  if (!o.c) o.c = document.createElement('canvas');
  if (o.c.width !== w || o.c.height !== h) {
    o.c.width = w;
    o.c.height = h;
  }
  o.ctx = o.c.getContext('2d');
  o.P = P;
  o.w0 = W;
  o.h0 = H;
  o.gl = false;
  o.cgp = null;
}
function groundPixels(o) {
  const w = W * o.P,
    h = H * o.P;
  if (!o.img || o.img.width !== w || o.img.height !== h) {
    o.img = o.ctx.createImageData(w, h);
    o.cls = new Uint8Array(w * h);
    o.lv = new Int8Array(w * h);
  }
}
// paint the squares in box b on the CPU and show them
function groundBox(o, b) {
  const [x0, y0, x1, y1] = b,
    P = o.P;
  groundFill(o, x0, y0, x1, y1);
  groundInk(o, x0 * P, y0 * P, x1 * P, y1 * P);
  o.ctx.putImageData(o.img, 0, 0, x0 * P, y0 * P, (x1 - x0) * P, (y1 - y0) * P);
}
function groundFinish(o) {
  if (GJ.o === o) GJ.o = null;
  groundBox(o, o.todo);
  groundDone(o);
}
const groundDone = o => {
  o.todo = null;
  o.ok = true;
  o.cgp = null;
};
// Per-corner fields the ground pass reads (hill shading, occlusion, lighting variation, water depth, blurred height, wash, ledge meander) and per-square flags.
function groundFields(o) {
  const CW = W + 1,
    {t} = S,
    prev = o.e && o.rc && o.e.length === W * H ? {e: o.e, t: o.t, b: o.b, rc: o.rc} : null;
  o.e = S.e.slice();
  o.t = t.slice();
  o.b = S.b.slice();
  o.rc = Uint8Array.from(S.c, v => v & 32);
  const f = epBlur(3),
    A = epBlur(10),
    cc = (x, y) => cl(y, 0, H - 1) * W + cl(x, 0, W - 1);
  // the map's usual ground level (median height of dry squares): the elevation tint lightens ground above it and darkens ground below it,
  // so a town on a hill isn't washed out just for standing high, and each terrace still reads as a step up or down; the
  // lightening eases off toward at most 18% (it was a straight rise to 32%), so terraces several steps up keep their colour
  {
    const hv = [];
    for (let i = 0; i < W * H; i++) if (t[i] !== WATER) hv.push(S.e[i]);
    hv.sort((a, b) => a - b);
    o.eMd = hv.length ? hv[hv.length >> 1] : 0;
  }
  const N = CW * (H + 1),
    SH = new Float32Array(N),
    AO = new Float32Array(N),
    L = new Float32Array(N),
    L2 = new Float32Array(N),
    WD = new Float32Array(N),
    FB = new Float32Array(N),
    WS = new Float32Array(N),
    {SW} = waterDepth(o, WD);
  for (let j = 0; j <= H; j++)
    for (let i = 0; i <= W; i++) {
      const a = cc(i - 1, j - 1),
        bq = cc(i, j - 1),
        c3 = cc(i - 1, j),
        dd = cc(i, j),
        k = j * CW + i,
        gp_ = (p, q) => {
          const d_ = f[q] - f[p];
          return Math.abs(d_) >= CLF - 0.5 ? 0 : d_;
        },
        gx = cl((gp_(a, bq) + gp_(c3, dd)) / 2, -1.5, 1.5),
        gy = cl((gp_(a, c3) + gp_(bq, dd)) / 2, -1.5, 1.5),
        li = slopeLight(gx, gy);
      SH[k] = cl(li * 2.5, -0.3, 0.22);
      AO[k] = cl(((A[a] + A[bq] + A[c3] + A[dd] - (f[a] + f[bq] + f[c3] + f[dd])) / 4) * 0.05, 0, 0.16);
      FB[k] = (f[a] + f[bq] + f[c3] + f[dd]) / 4;
      WS[k] = vn(i * 0.07, j * 0.07, 977);
      L[k] = gL(i, j);
      L2[k] = gL2(i, j);
    }
  Object.assign(o, {SH, AO, L, L2, WD, FB, WS, SW, MZ: ledgeMZ()});
  o.ww = new Uint8Array(W * H);
  o.cf = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    o.ww[i] = wwAt(i);
    o.cf[i] = cfAt(i);
  }
  o.gcmBox = gcmUpdate(o, prev);
} // ground borders: the class map and o.nw (09b-ground-art)
// After an edit, refresh the fields and set o.todo to the squares whose inputs changed (the edited squares, their neighbours, and
// wherever a field moved), or to the whole map when most of it is affected; o.edit is the part whose ground itself is different
// (the rest only shifts in shading). Returns false if the ground has to be built from scratch.
function groundLocal(o) {
  if (o.gl || !o.img || o.P === undefined || o.w0 !== W || o.h0 !== H) return false;
  const oEM = o.eMd,
    left = o.todo,
    old = {
      e: o.e,
      t: o.t,
      b: o.b,
      rc: o.rc,
      SH: o.SH,
      AO: o.AO,
      L: o.L,
      L2: o.L2,
      WD: o.WD,
      FB: o.FB,
      MZ: o.MZ,
      WK: o.WK,
      nw: o.nw.slice(),
      ww: o.ww,
      cf: o.cf
    };
  groundFields(o);
  let x0 = W,
    y0 = H,
    x1 = -1,
    y1 = -1;
  const grow = (x, y, r) => {
      if (x - r < x0) x0 = x - r;
      if (x + r > x1) x1 = x + r;
      if (y - r < y0) y0 = y - r;
      if (y + r > y1) y1 = y + r;
    },
    all = [0, 0, W, H],
    clip = () => (x1 < 0 ? null : [Math.max(0, x0), Math.max(0, y0), Math.min(W - 1, x1) + 1, Math.min(H - 1, y1) + 1]);
  if (o.gcmBox) {
    const [a, b2, c2, d2] = o.gcmBox;
    x0 = a;
    y0 = b2;
    x1 = c2;
    y1 = d2;
  } // wherever the class map changed
  for (let i = 0; i < W * H; i++) {
    const x = i % W,
      y = (i / W) | 0;
    if (old.e[i] !== o.e[i] || old.t[i] !== o.t[i] || old.b[i] !== o.b[i] || old.rc[i] !== o.rc[i]) grow(x, y, 2);
    else if (old.nw[i] !== o.nw[i] || old.ww[i] !== o.ww[i] || old.cf[i] !== o.cf[i] || old.WK[i] !== o.WK[i])
      grow(x, y, 1);
  }
  o.edit = clip();
  if (o.eMd !== oEM) {
    o.todo = all;
    return true;
  } // the usual level moved: every square's tint changes
  const CW = W + 1;
  for (let k = 0; k < CW * (H + 1); k++) {
    if (
      Math.abs(old.SH[k] - o.SH[k]) > 2e-3 ||
      Math.abs(old.AO[k] - o.AO[k]) > 2e-3 ||
      Math.abs(old.WD[k] - o.WD[k]) > 1e-3 ||
      Math.abs(old.FB[k] - o.FB[k]) > 1e-3 ||
      Math.abs(old.MZ[k] - o.MZ[k]) > 1e-3 ||
      Math.abs(old.L[k] - o.L[k]) > 1e-3 ||
      Math.abs(old.L2[k] - o.L2[k]) > 1e-3
    ) {
      const x = k % CW,
        y = (k / CW) | 0;
      x0 = Math.min(x0, x - 1);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y - 1);
      y1 = Math.max(y1, y);
    }
  }
  let t = clip();
  if (left)
    t = t ? [Math.min(t[0], left[0]), Math.min(t[1], left[1]), Math.max(t[2], left[2]), Math.max(t[3], left[3])] : left;
  o.todo = t && (t[2] - t[0]) * (t[3] - t[1]) > W * H * 0.6 ? all : t;
  return true;
}
// During a stroke only the changed squares are looked at again and painted; shading fields wait for the end of the stroke.
// groundTouch takes in the changed squares and returns their box; groundPatch paints it (CPU).
function groundTouch(o) {
  const {e, t, b} = S,
    prev = {e: o.e.slice(), t: o.t.slice(), b: o.b.slice(), rc: o.rc.slice()};
  let x0 = W,
    y0 = H,
    x1 = -1,
    y1 = -1;
  for (let i = 0; i < W * H; i++)
    if (o.e[i] !== e[i] || o.t[i] !== t[i] || o.b[i] !== b[i] || o.rc[i] !== (S.c[i] & C_ROAD)) {
      const x = i % W,
        y = (i / W) | 0;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      o.e[i] = e[i];
      o.t[i] = t[i];
      o.b[i] = b[i];
      o.rc[i] = S.c[i] & C_ROAD;
    }
  if (x1 >= 0)
    for (let y = Math.max(0, y0 - 2); y <= Math.min(H - 1, y1 + 2); y++)
      for (let x = Math.max(0, x0 - 2); x <= Math.min(W - 1, x1 + 2); x++) {
        o.ww[y * W + x] = wwAt(y * W + x);
        o.cf[y * W + x] = cfAt(y * W + x);
      }
  const box = gcmUpdate(o, prev);
  if (x1 < 0 && !box) return null;
  o.fk = null;
  if (x1 >= 0) {
    x0 = Math.max(0, x0 - 1);
    y0 = Math.max(0, y0 - 1);
    x1 = Math.min(W - 1, x1 + 1);
    y1 = Math.min(H - 1, y1 + 1);
  }
  if (box) {
    x0 = Math.min(x0, box[0]);
    y0 = Math.min(y0, box[1]);
    x1 = Math.max(x1, box[2]);
    y1 = Math.max(y1, box[3]);
  }
  return [x0, y0, x1 + 1, y1 + 1];
}
// (a ground being painted in the background is no longer what is wanted once the map has changed)
const groundPatch = o => {
  const b = groundTouch(o);
  if (b) {
    GJ.o = null;
    groundBox(o, b);
  }
  return o;
};
// ===== Painting the ground without holding up the screen (CPU) =====
// Painting all of it takes a second or two on the CPU. For a frame on screen (LIVE, set by sched) that has to paint more than
// GBIG pixels, a stand-in is shown and the real thing is painted a few milliseconds at a time (groundStep), then swapped in:
//  - after an edit, the ground as it was with the edited squares painted in (o.ok: only its shading is a little behind);
//  - for a new scene or look, a draft at about a third of the resolution (GI.d).
// Whatever calls paint() or draw() itself (exports, the tests) always gets the finished ground, at once.
let LIVE = false;
const GBIG = 4e5,
  GJ = {o: null, y: 0, ink: false, ok: false, t: 0};
// Is there ground still to draw? Only the tests ask.
/* exported groundBusy */
const groundBusy = () => !!GJ.o;
const gArea = (b, P) => (b[2] - b[0]) * (b[3] - b[1]) * P * P;
function groundLater(o) {
  GJ.o = o;
  GJ.ok = o.ok;
  GJ.y = o.todo[1];
  GJ.ink = false;
  clearTimeout(GJ.t);
  GJ.t = setTimeout(groundStep, 120);
} // (a short wait, so a slider being dragged only draws drafts)
function groundStep() {
  const o = GJ.o;
  if (!o) return;
  const old = woSwap(),
    b = o.todo;
  let done = false;
  try {
    // an edit, a new scene or another look has overtaken it: the frame that shows that starts again
    if (!o.todo || o.w0 !== W || o.h0 !== H || !groundSame(o)) {
      GJ.o = null;
      return;
    }
    const [x0, y0, x1, y1] = o.todo,
      P = o.P,
      n = Math.ceil(32 / P),
      t0 = performance.now();
    // first the colours, a row of squares at a time; then the ink, which reads the colour classes a little way round
    while (!done && performance.now() - t0 < 12) {
      if (!GJ.ink) {
        groundFill(o, x0, GJ.y, x1, GJ.y + 1);
        if (++GJ.y >= y1) {
          GJ.ink = true;
          GJ.y = y0;
        }
      } else {
        const y = Math.min(y1, GJ.y + n);
        groundInk(o, x0 * P, GJ.y * P, x1 * P, y * P);
        GJ.y = y;
        done = y >= y1;
      }
    }
    if (done) {
      o.ctx.putImageData(o.img, 0, 0, x0 * P, y0 * P, (x1 - x0) * P, (y1 - y0) * P);
      groundDone(o);
      GJ.o = null;
    }
  } finally {
    if (old) woBack(old);
  }
  if (!done) GJ.t = setTimeout(groundStep, 0);
  else if (GJ.ok) renderRect(b[0], b[1], b[2] - 1, b[3] - 1);
  else render();
}
function groundSame(o) {
  const {e, t, b, c} = S;
  for (let i = 0; i < e.length; i++)
    if (o.e[i] !== e[i] || o.t[i] !== t[i] || o.b[i] !== b[i] || o.rc[i] !== (c[i] & C_ROAD)) return false;
  return true;
}
// The draft for ground o, with its own copy of the fields (a stroke patches them in place)
function groundDraft(o) {
  const GI = groundImg,
    d = GI.d || (GI.d = {});
  if (d.key === o.key) return d;
  const c = d.c,
    img = d.img,
    cls = d.cls,
    lv = d.lv;
  for (const k in o) if (k !== 'cls' && k !== 'lv') d[k] = ArrayBuffer.isView(o[k]) ? o[k].slice() : o[k];
  Object.assign(d, {c, img, cls, lv, todo: null});
  groundCanvas(d, Math.min(o.P, Math.max(4, Math.floor(Math.sqrt(5.5e5 / (W * H))))));
  groundPixels(d);
  groundBox(d, [0, 0, W, H]);
  return d;
}
// what to show while o has squares left to paint, making sure they are being painted
function groundShow(o) {
  if (GJ.o !== o) groundLater(o);
  return o.ok ? o : groundDraft(o);
}
function groundImg(P, nocs) {
  nocs = !!nocs;
  const GI = groundImg;
  if (!GI.m) GI.m = new Map();
  const {e, t, b} = S;
  let h = 0;
  for (let i = 0; i < e.length; i++) h = (h * 31 + e[i] * 7 + t[i] * 131 + b[i] * 977 + (S.c[i] & C_ROAD) + 9) | 0;
  const LA = (+$('#la').value * Math.PI) / 180,
    LK = +$('#lk').value,
    look = [
      th.k,
      sun().key,
      W,
      H,
      P,
      Math.round(+$('#sty').value * 20),
      $('#chs').value,
      ['ink', 'pnt'].map(k => Math.round(+$('#' + k).value * 20)).join('/'),
      nocs
    ].join(),
    key = look + '|' + h + '|' + GMV,
    fk = [h, GMV, W, H, sun().key].join(),
    MK = P + (nocs ? 'n' : '');
  let o = GI.m.get(MK);
  if (o && o.key === key && !o.todo) return o;
  if (o && o.key === key && LIVE && !PAINT) return groundShow(o);
  // While a stroke is in progress, repaint only the changed squares; the full rebuild (fresh hill shading, water depth) happens when the stroke ends.
  if (o && PAINT && o.look === look) {
    if (o.gl) {
      if (!groundTouch(o) || glGround(o, P)) return o;
    } else if (!o.todo || o.ok) return groundPatch(o);
    else if (LIVE && GI.d && GI.d.look === look) return groundPatch(GI.d);
  }
  if (GJ.o === o) GJ.o = null;
  if (!(o && o.look === look && groundLocal(o))) {
    if (!o && GI.m.size >= 2) GI.m.delete(GI.m.keys().next().value);
    o = o || {};
    GI.m.delete(MK);
    GI.m.set(MK, o);
    groundBuild(o, P, LA, LK, fk);
    o.edit = null;
  }
  o.look = look;
  o.key = key;
  o.fk = fk;
  if (!o.todo) {
    o.ok = true;
    return o;
  }
  if (LIVE && gArea(o.todo, P) > GBIG) {
    if (o.ok && o.edit) {
      if (gArea(o.edit, P) <= GBIG) groundBox(o, o.edit);
      else o.ok = false;
    }
    return groundShow(o);
  }
  groundFinish(o);
  return o;
}
const tdens = (x, y, tt) => {
  const d = 0.2 + 1.6 * Math.pow(vn(x * 0.3, y * 0.3, 77), 1.5);
  return tt === 0 ? d * (1 - 0.75 * sm(0.6, 0.85, gL(x + 0.5, y + 0.5))) : d;
};
