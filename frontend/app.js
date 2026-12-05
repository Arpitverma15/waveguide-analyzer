(()=>{
const $=i=>document.getElementById(i),TAU=2*Math.PI,MU0=4e-7*Math.PI,EP0=8.8541878128e-12;
const FU={Hz:1,MHz:1e6,GHz:1e9},BU={mm:1e-3,cm:1e-2,m:1};
const P={f:1e10,b:.03,er:1,mr:1,n:1,E0:1,mode:'TE',ph:0,play:!matchMedia('(prefers-reduced-motion:reduce)').matches};
let D=null;
const fm=x=>x>=1e9?(x/1e9).toPrecision(4)+' GHz':x>=1e6?(x/1e6).toPrecision(4)+' MHz':x>=1e3?(x/1e3).toPrecision(4)+' kHz':x.toPrecision(4)+' Hz';
const lm=x=>x==0?'0':x>=1?x.toPrecision(3)+' m':x>=1e-2?(x*100).toPrecision(3)+' cm':x>=1e-3?(x*1e3).toPrecision(3)+' mm':(x*1e6).toPrecision(3)+' µm';
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const num=(el,x)=>{el.value=+x.toPrecision(5)};
function setup(c){const d=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(c.width!=Math.round(w*d)||c.height!=Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);g.font='12px system-ui,sans-serif';return[g,w,h]}
function sync(){$('fs').value=(Math.log10(P.f)-6)/5*1000;$('bs').value=(Math.log10(P.b)+3)/3*1000}
function update(){
 P.f=+$('fv').value*FU[$('fu').value];P.b=+$('bv').value*BU[$('bu').value];
 P.er=+$('er').value;P.mr=+$('mr').value;P.E0=+$('E0').value;P.mode=$('mode').value;
 const nmin=P.mode=='TE'?1:0;$('n').min=nmin;let n=Math.floor(+$('n').value);
 if(!(n>=nmin)){n=nmin;$('n').value=n}if(n>30){n=30;$('n').value=n}P.n=n;
 const m=$('msg');
 if(!(P.f>0&&P.b>0&&P.er>=1&&P.mr>0&&isFinite(P.E0))){m.className='msg bad';m.textContent='Please check the inputs: f > 0, b > 0, εr ≥ 1, μr > 0.';D=null;return}
 const mu=MU0*P.mr,ep=EP0*P.er,v=1/Math.sqrt(mu*ep),k=TAU*P.f/v,kc=n*Math.PI/P.b,fc1=v/(2*P.b),fcn=n*fc1;
 const prop=k>kc;D={mu,ep,v,k,kc,fc1,fcn,prop,beta:prop?Math.sqrt(k*k-kc*kc):0,alpha:prop?0:Math.sqrt(kc*kc-k*k),eta:Math.sqrt(mu/ep)};
 const te=P.mode=='TE',N=Math.floor(P.f/fc1+1e-9);
 // message
 if(prop){m.className='msg'}else{m.className='msg warn';m.textContent=P.mode+n+' is evanescent at this frequency (f < fc = '+fm(fcn)+'). The plot shows the field decaying as e^(−αz) with no wave travelling.'}
 // summary
 let s;
 if(te)s=N>=1?'At f = '+fm(P.f)+', modes TE1 to TE'+N+' propagate ('+N+' mode'+(N>1?'s':'')+'). Highest propagating mode: n = '+N+'.':'At f = '+fm(P.f)+', no TE mode propagates (f is below fc1 = '+fm(fc1)+').';
 else s='At f = '+fm(P.f)+', TM0 (TEM, no cutoff)'+(N>=1?' and TM1 to TM'+N+' propagate ('+(N+1)+' modes). Highest: n = '+N+'.':' is the only propagating mode.');
 s+=te?' Single-mode band for TE1: '+fm(fc1)+' to '+fm(2*fc1)+'.':' TM0 alone propagates from 0 up to '+fm(fc1)+'.';
 $('sum').textContent=s;
 // derived
 const K=[],add=(a,b)=>K.push('<div class="kv"><small>'+a+'</small><b>'+b+'</b></div>');
 add('Cutoff of '+P.mode+n,n==0?'0 (no cutoff)':fm(fcn));add('Medium speed v',(v/1e8).toPrecision(4)+'×10⁸ m/s');add('Medium impedance η',D.eta.toPrecision(4)+' Ω');
 if(prop){const r=fcn/P.f,q=Math.sqrt(1-r*r);
  add('β',D.beta.toPrecision(4)+' rad/m');add('Guided wavelength λg',lm(TAU/D.beta));add('Phase velocity vp',(v/q/1e8).toPrecision(4)+'×10⁸ m/s');add('Group velocity vg',(v*q/1e8).toPrecision(4)+'×10⁸ m/s');
  add('Wave impedance '+P.mode,(te?D.eta/q:D.eta*q).toPrecision(4)+' Ω');add('Bounce angle θ (cos θ = fc/f)',(Math.acos(r)*180/Math.PI).toPrecision(4)+'°')}
 else{add('Attenuation α',D.alpha.toPrecision(4)+' Np/m');add('Decay length 1/α',lm(1/D.alpha));add('Loss',(8.686*D.alpha).toPrecision(4)+' dB/m');add('β','imaginary (evanescent)')}
 $('der').innerHTML=K.join('');
 // table
 let h='';for(let i=te?1:0;i<=Math.max(10,n);i++){const f=i*fc1,ok=P.f>f||i==0;h+='<tr class="'+(ok?'p':'c')+(i==n?' on':'')+'"><td>'+P.mode+'<sub>'+i+'</sub></td><td>'+(i==0?'0 (TEM)':fm(f))+'</td><td>'+(ok?'Propagating':'Cut off (evanescent)')+'</td></tr>'}
 $('tb').innerHTML=h;
 {const bl=v/(2*P.f),bh=v/P.f,inr=te?(P.b>bl&&P.b<bh):P.b<bl,tg=+$('tg').value*1e9,kv=(a,b)=>`<div class="kv"><small>${a}</small><b>${b}</b></div>`;
  $('dg').innerHTML=kv('Single-mode range of b at this f '+(te?'(TE1 only)':'(TM0 only)'),te?lm(bl)+' to '+lm(bh):'below '+lm(bl))+kv('Your b is',`<span style="color:var(--${inr?'ok':'no'})">${inr?'inside':'outside'} that range</span>`)+kv('b needed for target cutoff of '+P.mode+P.n,(P.n>0&&tg>0)?lm(P.n*v/(2*tg)):'needs n ≥ 1 and target > 0')+kv('Modes propagating now',te?N:N+1)+kv('Highest propagating n',N>0||!te?N:'none')}
 $('ft').textContent=P.mode+n+' mode: electric and magnetic field in the y–z plane';
 $('leg').innerHTML='Same phase ωt in all three plots (use the slider or Play). '+(te
  ?'<b>E</b> = E<sub>x</sub> points along x, perpendicular to the page: red ⊗ = into the page (+x), blue ⊙ = out of the page (−x); colour and symbol size show strength. <b>H</b> lies in the y–z plane and is drawn as continuous field lines with arrows.'
  :'<b>E</b> lies in the y–z plane and is drawn as continuous field lines with arrows. <b>H</b> = H<sub>x</sub> points along x, perpendicular to the page: red ⊗ = into the page (+x), blue ⊙ = out of the page (−x); colour and symbol size show strength.')
  +' Plates are drawn at y = 0 and y = b. Energy flows along +z (E × H).';
 $('lgE').textContent=te?'E-field only: E has only an x-component, so it is shown with ⊗ / ⊙ symbols and a colour map. It is zero on both plates and has n half-waves across the gap.':'E-field only: E lies in the y–z plane. Lines meet the plates at right angles (E tangential = 0 on a perfect conductor).';
 $('lgH').textContent=te?'H-field only: H lies in the y–z plane and forms closed loops. At the plates only the tangential component H_z remains.':'H-field only: H has only an x-component, so it is shown with ⊗ / ⊙ symbols and a colour map. It is largest at the plates.';
 $('lgEH').textContent=te?'E and H together: colour map and symbols = E, lines with arrows = H. Where E is into the page, H circulates so that E × H points along +z.':'E and H together: lines with arrows = E, colour map and symbols = H. Where H is into the page, E points so that E × H points along +z.';
 sync();drawFreq();drawDisp();drawDesign();
}
function drawFreq(){if(!D)return;const[g,w,h]=setup($('fq')),{fc1}=D,te=P.mode=='TE',tx=css('--tx'),mu=css('--mu'),ac=css('--ac');
 const fmax=Math.max(P.f*1.12,fc1*4.4),X=f=>20+(w-40)*f/fmax,ly=78;
 g.fillStyle=css('--okb');g.fillRect(X(0),ly-7,X(P.f)-X(0),14);g.strokeStyle=tx;g.lineWidth=1.5;g.beginPath();g.moveTo(X(0),ly);g.lineTo(X(fmax),ly);g.stroke();
 g.textAlign='center';g.fillStyle=tx;
 for(let n=te?1:0;n<=40;n++){const f=n*fc1;if(f>fmax)break;g.beginPath();g.moveTo(X(f),ly-9);g.lineTo(X(f),ly+9);g.stroke();
  g.fillStyle=n==P.n?ac:tx;g.fillText(P.mode+n,Math.min(w-20,Math.max(20,X(f))),ly-24);g.fillStyle=mu;g.fillText(n==0?'0':fm(f).replace(' ',''),Math.min(w-24,Math.max(24,X(f))),ly-12)}
 const x=X(P.f);g.fillStyle=ac;g.beginPath();g.moveTo(x,ly+8);g.lineTo(x-6,ly+19);g.lineTo(x+6,ly+19);g.fill();g.fillText('f = '+fm(P.f),Math.min(w-45,Math.max(45,x)),ly+34);
 g.fillStyle=mu;g.textAlign='left';g.fillText('0',4,ly+34);g.textAlign='right';g.fillText('frequency →',w-4,ly+34)}
function drawDisp(){if(!D)return;const[g,w,h]=setup($('ds')),{fc1,v}=D,te=P.mode=='TE',tx=css('--tx'),mu=css('--mu'),ac=css('--ac');
 const fmax=Math.max(P.f*1.12,fc1*4.4),bm=TAU*fmax/v,x0=46,x1=w-14,y0=12,y1=h-32,X=b=>x0+(x1-x0)*b/bm,Y=f=>y1-(y1-y0)*f/fmax;
 g.strokeStyle=mu;g.lineWidth=1;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0,y1);g.lineTo(x1,y1);g.stroke();
 g.setLineDash([5,4]);g.beginPath();g.moveTo(X(0),Y(0));g.lineTo(X(bm),Y(fmax));g.stroke();g.setLineDash([]);
 for(let n=te?1:0;n<=40&&n*fc1<fmax;n++){const sel=n==P.n;g.strokeStyle=sel?ac:mu;g.lineWidth=sel?2.5:1;g.beginPath();const fc=n*fc1;
  for(let i=0;i<=80;i++){const f=fc+(fmax-fc)*i/80,b=TAU*Math.sqrt(Math.max(0,f*f-fc*fc))/v;i?g.lineTo(X(b),Y(f)):g.moveTo(X(b),Y(f))}g.stroke()}
 if(D.prop){g.fillStyle=ac;g.beginPath();g.arc(X(D.beta),Y(P.f),5,0,TAU);g.fill()}else{g.strokeStyle=ac;g.setLineDash([3,3]);g.beginPath();g.moveTo(x0,Y(P.f));g.lineTo(x1,Y(P.f));g.stroke();g.setLineDash([])}
 g.fillStyle=mu;g.textAlign='center';g.fillText('β (rad/m) →',(x0+x1)/2,h-8);g.textAlign='left';g.fillText('f',x0+6,y0+8);g.textAlign='right';g.fillText(fm(fmax),x0-4,y0+8);g.fillText('0',x0-4,y1)}
function arrow(g,cx,cy,dx,dy){const L=Math.hypot(dx,dy);if(L<1)return;g.beginPath();g.moveTo(cx-dx/2,cy-dy/2);g.lineTo(cx+dx/2,cy+dy/2);g.stroke();if(L>5){const a=Math.atan2(dy,dx),ex=cx+dx/2,ey=cy+dy/2,s=Math.min(5,L/3);g.beginPath();g.moveTo(ex,ey);g.lineTo(ex-s*Math.cos(a-.5),ey-s*Math.sin(a-.5));g.lineTo(ex-s*Math.cos(a+.5),ey-s*Math.sin(a+.5));g.closePath();g.fill()}}
const off=document.createElement('canvas');off.width=220;off.height=110;
function drawField(cvs,n,Lzc){if(!D)return;const[g,w,h]=setup(cvs),{k,mu,ep}=D,kc=n*Math.PI/P.b,prop=k>kc,beta=prop?Math.sqrt(k*k-kc*kc):0,alpha=prop?0:Math.sqrt(kc*kc-k*k);
 const tx=css('--tx'),mu_=css('--mu'),mid=css('--mid').split(',').map(Number),te=P.mode=='TE',b=P.b,E0=P.E0,ph=P.ph,wr=TAU*P.f;
 const x0=w<420?40:58,x1=w-12,y0=34,y1=h-44,pw=x1-x0,phh=y1-y0,p=Math.max(prop?beta:alpha,1e-3*k);
 const Lz=Lzc||(prop?2*TAU/Math.max(beta,.05*k):Math.min(4/alpha,40*TAU/k));
 const F=(y,z)=>{let Cx,Sx;if(prop){const f=ph-beta*z;Cx=Math.cos(f);Sx=Math.sin(f)}else{const A=Math.exp(-alpha*z);Cx=A*Math.cos(ph);Sx=A*Math.sin(ph)}
  const S=Math.sin(kc*y),C=Math.cos(kc*y);
  if(te)return[E0*S*Cx,(p/(wr*mu))*E0*S*(prop?Cx:Sx),(kc/(wr*mu))*E0*C*Sx];
  return[prop?-(wr*ep/p)*E0*C*Cx:(wr*ep/p)*E0*C*Sx,E0*C*Cx,-(kc/p)*E0*S*(prop?Sx:Cx)]};
 const sM=(te?E0:wr*ep*E0/p)||1,vM=(te?Math.hypot(p,kc)/(wr*mu)*E0:Math.hypot(1,kc/p)*E0)||1;
 if($('cm').checked){const o=off.getContext('2d'),im=o.createImageData(220,110);
  for(let j=0;j<110;j++){const y=b*(1-(j+.5)/110);for(let i=0;i<220;i++){let t=Math.max(-1,Math.min(1,F(y,Lz*(i+.5)/220)[0]/sM)),a=t>0?[220,38,38]:[37,99,235],u=Math.abs(t),q=(j*220+i)*4;
   for(let c=0;c<3;c++)im.data[q+c]=mid[c]+(a[c]-mid[c])*u;im.data[q+3]=255}}
  o.putImageData(im,0,0);g.imageSmoothingEnabled=true;g.drawImage(off,x0,y0,pw,phh)}
 g.strokeStyle=mu_;g.lineWidth=1;g.strokeRect(x0,y0,pw,phh);
 if($('ar').checked){g.strokeStyle=tx;g.fillStyle=tx;g.lineWidth=1.3;const ny=Math.min(14,Math.max(6,3*Math.max(n,1)+3)),nz=Math.max(10,Math.floor(pw/30)),cell=Math.min(pw/nz,phh/ny)*1.3;
  for(let j=0;j<ny;j++)for(let i=0;i<nz;i++){const f=F(b*(1-(j+.5)/ny),Lz*(i+.5)/nz);arrow(g,x0+pw*(i+.5)/nz,y0+phh*(j+.5)/ny,f[2]/vM*cell,-f[1]/vM*cell)}}
 g.fillStyle=tx;g.fillRect(x0,y0-5,pw,5);g.fillRect(x0,y1,pw,5);
 g.fillStyle=mu_;g.textAlign='right';g.fillText('y = b',x0-8,y0+4);g.fillText('y = 0',x0-8,y1+4);g.textAlign='center';g.fillText(Lzc?P.mode+n+(prop?' propagating':' cut off'):'perfect conductor',x0+pw/2,y0-10);
 for(let i=0,t=w<420?2:4;i<=t;i++)g.fillText(lm(Lz*i/t),x0+pw*i/t,y1+22);
 g.fillStyle=tx;g.textAlign='right';g.fillText('z, direction of propagation →',x1,h-6)}
function chart(id,xl,xa,xb,yl,yb,cv,vx,vy,fx,fy){const[g,w,h]=setup($(id)),mu=css('--mu'),ac=css('--ac'),L=50,R=w-12,T=10,B=h-30,X=x=>L+(R-L)*(x-xa)/(xb-xa),Y=y=>B-(B-T)*y/yb;
 g.strokeStyle=mu;g.lineWidth=1;g.beginPath();g.moveTo(L,T);g.lineTo(L,B);g.lineTo(R,B);g.stroke();
 g.save();g.beginPath();g.rect(L,T,R-L,B-T);g.clip();
 cv.forEach(c=>{g.strokeStyle=c.s?ac:mu;g.lineWidth=c.s?2.4:1;g.beginPath();for(let i=0;i<=240;i++){const x=xa+(xb-xa)*i/240,y=Y(c.f(x));i?g.lineTo(X(x),y):g.moveTo(X(x),y)}g.stroke()});
 g.setLineDash([4,4]);g.strokeStyle=ac;g.lineWidth=1;g.beginPath();g.moveTo(X(vx),T);g.lineTo(X(vx),B);g.moveTo(L,Y(vy));g.lineTo(R,Y(vy));g.stroke();g.setLineDash([]);
 g.fillStyle=ac;g.beginPath();g.arc(X(vx),Y(vy),4.5,0,TAU);g.fill();g.restore();
 g.fillStyle=mu;g.textAlign='center';g.fillText(xl,(L+R)/2,h-4);g.textAlign='left';g.fillText(yl,L+4,T+10);g.fillText(fx(xa),L,B+14);g.textAlign='right';g.fillText(fy(yb),L-4,T+8);g.fillText('0',L-4,B);g.fillText(fx(xb),R,B+14)}
function drawDesign(){if(!D)return;const{v,fc1}=D,te=P.mode=='TE',ns=[1,2,3,4,5],yb=1.6*P.f;
 chart('s1','plate separation b',P.b/5,P.b*3,'cutoff f_c',yb,ns.map(n=>({s:n==P.n,f:x=>n*v/(2*x)})),P.b,P.f,lm,fm);
 chart('s2','relative permittivity εr',1,Math.max(10,P.er*1.5),'cutoff f_c',yb,ns.map(n=>({s:n==P.n,f:x=>n*v*Math.sqrt(P.er/x)/(2*P.b)})),P.er,P.f,x=>x.toPrecision(3),fm);
 const fmax=Math.max(P.f*1.12,fc1*4.4),base=te?0:1,top=Math.floor(fmax/fc1)+base+1;
 chart('s3','frequency',0,fmax,'propagating modes',top,[{s:1,f:x=>Math.floor(x/fc1+1e-9)+base}],P.f,Math.floor(P.f/fc1+1e-9)+base,fm,x=>String(Math.round(x)))}
// ---- separate E, H and E+H field plots -------------------------------------
//STREAM-BEGIN
function streamlines(vec,pw,phh,dsep,shift,thr){
 // vec(x,y) -> [dx,dy,mag] in plot pixels (y down). Returns polylines [x0,y0,x1,y1,...] following the field direction.
 const cs=dsep*.5,gw=Math.ceil(pw/cs)+1,gh=Math.ceil(phh/cs)+1,grid=new Array(gw*gh),lines=[],ds=Math.max(1.5,dsep/8);
 const near=(x,y,id,d)=>{const cx=x/cs|0,cy=y/cs|0,r=Math.ceil(d/cs);
  for(let j=Math.max(0,cy-r);j<=Math.min(gh-1,cy+r);j++)for(let i=Math.max(0,cx-r);i<=Math.min(gw-1,cx+r);i++){const c=grid[j*gw+i];
   if(c)for(let k=0;k<c.length;k+=3)if(c[k+2]!==id&&(c[k]-x)*(c[k]-x)+(c[k+1]-y)*(c[k+1]-y)<d*d)return true}return false};
 const put=(x,y,id)=>{const i=x/cs|0,j=y/cs|0;if(i<0||j<0||i>=gw||j>=gh)return;(grid[j*gw+i]||(grid[j*gw+i]=[])).push(x,y,id)};
 const dir=(x,y)=>{const v=vec(x,y);return v[2]<thr?null:[v[0]/Math.hypot(v[0],v[1]),v[1]/Math.hypot(v[0],v[1])]};
 const trace=(sx,sy,sg,id)=>{const pts=[];let x=sx,y=sy,closed=false;
  for(let s=0;s<3000;s++){const d1=dir(x,y);if(!d1)break;const d2=dir(x+sg*d1[0]*ds/2,y+sg*d1[1]*ds/2);if(!d2)break;
   x+=sg*d2[0]*ds;y+=sg*d2[1]*ds;
   if(x<0||y<0||x>pw||y>phh){pts.push(Math.min(pw,Math.max(0,x)),Math.min(phh,Math.max(0,y)));break}
   if(near(x,y,id,dsep*.5))break;
   if(s>25&&(x-sx)*(x-sx)+(y-sy)*(y-sy)<ds*ds*2.25){closed=true;break}
   pts.push(x,y);put(x,y,id)}
  return{pts,closed}};
 let id=0;
 for(let x=((shift%dsep)+dsep)%dsep;x<pw;x+=dsep)for(let y=dsep/2;y<phh;y+=dsep){
  if(!dir(x,y)||near(x,y,-1,dsep*.9))continue;id++;put(x,y,id);
  const f=trace(x,y,1,id),bk=f.closed?{pts:[]}:trace(x,y,-1,id),L=[];
  for(let i=bk.pts.length-2;i>=0;i-=2)L.push(bk.pts[i],bk.pts[i+1]);
  L.push(x,y);for(const v of f.pts)L.push(v);if(f.closed)L.push(x,y);
  if(L.length>=8)lines.push(L)}
 return lines}
//STREAM-END
function fieldFn(n){const{k,mu,ep}=D,kc=n*Math.PI/P.b,prop=k>kc,beta=prop?Math.sqrt(k*k-kc*kc):0,alpha=prop?0:Math.sqrt(kc*kc-k*k),te=P.mode=='TE',E0=P.E0,ph=P.ph,wr=TAU*P.f,p=Math.max(prop?beta:alpha,1e-3*k);
 const Lz=prop?2*TAU/Math.max(beta,.05*k):Math.min(4/alpha,40*TAU/k);
 const F=(y,z)=>{let Cx,Sx;if(prop){const f=ph-beta*z;Cx=Math.cos(f);Sx=Math.sin(f)}else{const A=Math.exp(-alpha*z);Cx=A*Math.cos(ph);Sx=A*Math.sin(ph)}
  const S=Math.sin(kc*y),C=Math.cos(kc*y);
  if(te)return[E0*S*Cx,(p/(wr*mu))*E0*S*(prop?Cx:Sx),(kc/(wr*mu))*E0*C*Sx];
  return[prop?-(wr*ep/p)*E0*C*Cx:(wr*ep/p)*E0*C*Sx,E0*C*Cx,-(kc/p)*E0*S*(prop?Sx:Cx)]};
 const sM=Math.abs(te?E0:wr*ep*E0/p)||1,vM=Math.abs(te?Math.hypot(p,kc)/(wr*mu)*E0:Math.hypot(1,kc/p)*E0)||1;
 return{F,Lz,prop,beta,sM,vM}}
function drawView(cvs,view){if(!D)return;const[g,w,h]=setup(cvs),n=P.n,te=P.mode=='TE',b=P.b,B=fieldFn(n),{F,Lz,sM,vM}=B;
 const tx=css('--tx'),mu_=css('--mu'),mid=css('--mid').split(',').map(Number);
 const x0=w<420?40:58,x1=w-12,y0=34,y1=h-44,pw=x1-x0,phh=y1-y0;
 // TE: scalar = Ex (E), vector = H.   TM: scalar = Hx (H), vector = E.
 const showS=te?view!='H':view!='E',showV=te?view!='E':view!='H',sz=pw/Lz,sy=phh/b;
 const Y=py=>b*(1-py/phh),Z=px=>Lz*px/pw;
 if(showS&&$('cm').checked){const o=off.getContext('2d'),im=o.createImageData(220,110);
  for(let j=0;j<110;j++){const y=b*(1-(j+.5)/110);for(let i=0;i<220;i++){const t=Math.max(-1,Math.min(1,F(y,Lz*(i+.5)/220)[0]/sM)),a=t>0?[220,38,38]:[37,99,235],u=Math.abs(t),q=(j*220+i)*4;
   for(let c=0;c<3;c++)im.data[q+c]=mid[c]+(a[c]-mid[c])*u;im.data[q+3]=255}}
  o.putImageData(im,0,0);g.imageSmoothingEnabled=true;g.drawImage(off,x0,y0,pw,phh)}
 g.strokeStyle=mu_;g.lineWidth=1;g.strokeRect(x0,y0,pw,phh);
 if(showS){ // x-directed field: crosses (into page, +x) and dots (out of page, -x)
  const both=showV,ny=Math.min(10,4+2*Math.max(n,1)),nz=Math.max(4,Math.floor(pw/(both?78:52))),cw=pw/nz,ch=phh/ny,rm=Math.min(9,Math.min(cw,ch)*.36);
  g.save();g.translate(x0,y0);g.strokeStyle=tx;g.fillStyle=tx;g.lineWidth=1.2;g.globalAlpha=both?.8:1;
  for(let j=0;j<ny;j++)for(let i=0;i<nz;i++){const px=cw*(i+.5),py=ch*(j+.5),v=F(Y(py),Z(px))[0]/sM,a=Math.abs(v);if(a<.07)continue;
   const r=3+(rm-3)*Math.min(1,a);g.beginPath();g.arc(px,py,r,0,TAU);g.stroke();
   if(v>0){const d=r*.62;g.beginPath();g.moveTo(px-d,py-d);g.lineTo(px+d,py+d);g.moveTo(px+d,py-d);g.lineTo(px-d,py+d);g.stroke()}
   else{g.beginPath();g.arc(px,py,Math.max(1.4,r*.28),0,TAU);g.fill()}}
  g.restore()}
 if(showV&&$('ar').checked){const dsep=Math.max(12,Math.min(30,phh/(8+4*n))),shift=B.prop?(P.ph/B.beta)*sz:0;
  const L=streamlines((px,py)=>{const f=F(Y(py),Z(px));return[sz*f[2],-sy*f[1],Math.hypot(f[1],f[2])/vM]},pw,phh,dsep,shift,.04);
  g.save();g.translate(x0,y0);g.beginPath();g.rect(0,0,pw,phh);g.clip();g.strokeStyle=tx;g.fillStyle=tx;g.lineWidth=1.4;
  for(const l of L){g.beginPath();g.moveTo(l[0],l[1]);for(let i=2;i<l.length;i+=2)g.lineTo(l[i],l[i+1]);g.stroke();
   let acc=0,nxt=40;for(let i=2;i<l.length;i+=2){acc+=Math.hypot(l[i]-l[i-2],l[i+1]-l[i-1]);
    if(acc>=nxt){nxt+=95;const a=Math.atan2(l[i+1]-l[i-1],l[i]-l[i-2]),ex=l[i],ey=l[i+1];
     g.beginPath();g.moveTo(ex+5*Math.cos(a),ey+5*Math.sin(a));g.lineTo(ex-4*Math.cos(a-.55),ey-4*Math.sin(a-.55));g.lineTo(ex-4*Math.cos(a+.55),ey-4*Math.sin(a+.55));g.closePath();g.fill()}}}
  g.restore()}
 g.fillStyle=tx;g.fillRect(x0,y0-5,pw,5);g.fillRect(x0,y1,pw,5);
 g.fillStyle=mu_;g.textAlign='right';g.fillText('y = b',x0-8,y0+4);g.fillText('y = 0',x0-8,y1+4);
 g.textAlign='center';g.fillStyle=tx;g.fillText(view=='E'?'Electric field E':view=='H'?'Magnetic field H':'Electric and magnetic field, E and H together',x0+pw/2,y0-12);
 g.fillStyle=mu_;for(let i=0,t=w<420?2:4;i<=t;i++)g.fillText(lm(Lz*i/t),x0+pw*i/t,y1+22);
 g.fillStyle=tx;g.textAlign='right';g.fillText('z, direction of propagation →',x1,h-6)}
function loop(){if(P.play){P.ph=(P.ph+.05)%TAU;$('phs').value=P.ph}{const now=performance.now(),sig=[P.f,P.b,P.er,P.mr,P.n,P.E0,P.mode,P.ph,$('cm').checked,$('ar').checked,$('cvE').clientWidth,$('cvE').clientHeight,css('--tx')].join('|');
  if(sig!==loop.sig&&now-(loop.t||0)>45){loop.sig=sig;loop.t=now;drawView($('cvE'),'E');drawView($('cvH'),'H');drawView($('cvEH'),'EH')}}
 if(D){const n0=P.mode=='TE'?1:0,k0=n0*Math.PI/P.b,b0=Math.sqrt(Math.max(D.k*D.k-k0*k0,0)),Lz=2*TAU/Math.max(b0,.05*D.k);[0,1,2].forEach(i=>drawField($('c'+i),n0+i,Lz))}
 requestAnimationFrame(loop)}
// events
document.querySelectorAll('#fv,#bv,#er,#mr,#n,#E0,#mode,#tg').forEach(e=>e.addEventListener('input',update));
$('fu').onchange=()=>{num($('fv'),P.f/FU[$('fu').value]);update()};
$('bu').onchange=()=>{num($('bv'),P.b/BU[$('bu').value]);update()};
$('fs').oninput=e=>{num($('fv'),Math.pow(10,6+e.target.value/1000*5)/FU[$('fu').value]);update()};
$('bs').oninput=e=>{num($('bv'),Math.pow(10,-3+e.target.value/1000*3)/BU[$('bu').value]);update()};
$('phs').oninput=e=>{P.play=false;$('pl').textContent='Play';P.ph=+e.target.value};
$('pl').onclick=()=>{P.play=!P.play;$('pl').textContent=P.play?'Pause':'Play'};
$('cm').onchange=$('ar').onchange=()=>{};
const PR=[[10,'GHz',30,'mm',1,1,1],[12,'GHz',20,'mm',2.1,1,1],[10,'GHz',30,'mm',4,1,3],[3,'GHz',30,'mm',1,1,1]];
document.querySelectorAll('[data-p]').forEach(bt=>bt.onclick=()=>{const q=PR[bt.dataset.p];$('fv').value=q[0];$('fu').value=q[1];$('bv').value=q[2];$('bu').value=q[3];$('er').value=q[4];$('mr').value=q[5];$('n').value=q[6];update()});
$('pl').textContent=P.play?'Pause':'Play';
addEventListener('resize',()=>{drawFreq();drawDisp();drawDesign()});
$('vb').onclick=async()=>{const o=$('vr');if(!D){o.textContent='Fix the inputs first.';return}
 o.textContent='Asking backend…';
 try{const q=new URLSearchParams({f:P.f,b:P.b,er:P.er,mr:P.mr,n:P.n,mode:P.mode}),r=await fetch('/api/analyze?'+q),j=await r.json();
  if(!r.ok)throw new Error(j.error||r.status);
  const ok=Math.abs(j.selected.fc-D.fcn)<=1e-9*(D.fcn||1)&&Math.abs(j.selected.beta-D.beta)<=1e-9*(D.beta||1);
  o.textContent=(ok?'Match: ':'Mismatch: ')+'backend fc = '+fm(j.selected.fc)+', frontend fc = '+fm(D.fcn)+'; backend β = '+j.selected.beta.toPrecision(5)+', frontend β = '+D.beta.toPrecision(5)}
 catch(e){o.textContent='Backend not reachable ('+e.message+'). Run with "vercel dev" or deploy first.'}};
update();loop();
})();
