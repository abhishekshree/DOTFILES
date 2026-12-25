// EXAMPLE, for one particular paper. Study how it works; draw something else for yours.
// The three stages of its caption: a whole curve of parameters computes one function;
// a skip connection is added; one parameter is left. Scrolling drives the change (p, 0 to 1).
//
// The prelude: a map of all networks with two scalar layers and sigma(z)=z^3.
// A point (w,v) is a network. With a skip of strength k in both layers it computes
//   u = k x + a x^3,   f = k u + b u^3,   a = w^3, b = v^3,
// and the contour lines show how far its coefficients are from those of the network (1,1).
// k=0 is the plain network: f = a^3 b x^9, so the match is the curve v w^3 = 1.
// For every k>0 the coefficients k a + k^3 b, 3k^2 ab and 3k a^2 b determine a and b,
// so the match is the single point (1,1). Scrolling raises k from 0 to 1.
figuresByKey.cover=(section,reduce)=>{
 const pane=section.querySelector('.engraving'),side=section.querySelector('.output')
 pane.innerHTML='<canvas class="relief"></canvas><canvas class="ink" role="img" aria-label="A map of networks with two weights. Without skips, a whole curve of weights computes the same function. With skips, only one point does." style="cursor:crosshair;touch-action:pan-y"></canvas>'
 pane.querySelector('.relief').style.opacity=.6
 side.innerHTML='<canvas></canvas><span></span>'
 const find=q=>section.querySelector(q)
 const relief=find('.relief'),top=find('.ink'),plot=find('.output canvas'),ctx=top.getContext('2d'),pc=plot.getContext('2d')
 const note=find('.output span')
 const red='#b32b16',paper='#faf7f0',{exp,sin,abs,max,min,PI}=Math
 const smooth=(a,b,x)=>{const v=max(0,min(1,(x-a)/(b-a)));return v*v*(3-2*v)}
 let W=1,H=1,PW=1,PH=1,scale=100,ox=0,oy=0,last=0,held=null,stray=[0,0],at=[1,1],shown=''
 const X=w=>ox+w*scale,Y=v=>oy-v*scale
 const relieve=contours(relief)
 const size=(c,g)=>{const d=min(2,devicePixelRatio),w=c.clientWidth,h=c.clientHeight;c.width=max(1,w*d);c.height=max(1,h*d);g?.setTransform(d,0,0,d,0,0);return [w,h]}
 function resize(){
  [W,H]=size(top,ctx);[PW,PH]=size(plot,pc);size(relief)
  scale=min(W/4.3,H/4.3);ox=W*.5;oy=H*.54
 }
 const f=(x,w,v,k)=>{const u=k*x+(w*x)**3;return k*u+(v*u)**3}
 function paint(now,p){
  const dt=min(.05,(now-last)/1000);last=now
  const k=smooth(.12,.5,p),settle=smooth(.62,.85,p)
  // The red network rests at one place on the curve, away from (1,1), and moves to (1,1) with the
  // last stage of the scroll. Nothing moves by itself. `stray` is what is left of the way back
  // after the cursor has left the map.
  const t=-.2*(1-settle),path=[exp(t),exp(-3*t)],ease=reduce?1:1-exp(-dt/(held?.05:.12))
  if(held){const goal=snapped(held,k);at=at.map((c,i)=>c+(goal[i]-c)*ease);stray=at.map((c,i)=>c-path[i])}
  else{stray=stray.map(c=>abs(c)<1e-3?0:c*(1-ease));at=path.map((c,i)=>c+stray[i])}
  relieve(k,ox,oy,scale)
  ctx.clearRect(0,0,W,H)
  drawAxes();drawCurve(k,settle);drawDot()
  const same=drawOutput(k)
  const words=same?'Same function as (1,\u00a01)':'Differs from (1,\u00a01)'
  if(words!==shown){shown=words;note.textContent=words;note.classList.toggle('same',same)}
 }
 // A match has no width, so the pointer is drawn onto one that is a few pixels away.
 function snapped([w,v],k){
  if(k<.002){
   let best=9/scale,hit=null
   for(const sign of [1,-1])for(let i=0;i<=400;i++){const x=sign*.5*9**(i/400),y=x**-3,d=Math.hypot(w-x,v-y);if(d<best){best=d;hit=[x,y]}}
   if(hit)return hit
  }
  else if(Math.hypot(w-1,v-1)*scale<12)return [1,1]
  return [w,v]
 }
 function matches([w,v],k){const a=w**3,b=v**3;return max(abs(k*(a-1)+k**3*(b-1)),abs(3*k*k*(a*b-1)),abs(3*k*(a*a*b-1)),abs(a**3*b-1))<.02}
 function drawAxes(){
  ctx.strokeStyle='#17160f30';ctx.lineWidth=1
  ctx.beginPath();ctx.moveTo(0,Y(0));ctx.lineTo(W,Y(0));ctx.moveTo(X(0),0);ctx.lineTo(X(0),H);ctx.stroke()
  ctx.fillStyle='#6d665a';ctx.font='italic 17px KaTeX_Main,serif';ctx.strokeStyle=paper;ctx.lineWidth=6;ctx.lineJoin='round'
  for(const [t,x,y] of [['w',W-26,Y(0)+20],['v',X(0)+10,26]]){ctx.strokeText(t,x,y);ctx.fillText(t,x,y)}
 }
 // The fiber of the plain network. With the skip it is only a memory of itself.
 function drawCurve(k,settle){
  ctx.save();ctx.lineCap='round';ctx.strokeStyle=red;ctx.lineWidth=2.6-1.2*k;ctx.globalAlpha=(1-.45*k)*(1-.75*settle)
  if(k>.02)ctx.setLineDash([2+18*(1-k),7*k])
  for(const s of [1,-1]){ctx.beginPath();for(let i=0;i<=240;i++){const w=.5*(9**(i/240)),x=X(s*w),y=Y(s*w**-3);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()}
  ctx.restore()
 }
 function disc(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=c;ctx.fill()}
 function drawDot(){
  const x=X(at[0]),y=Y(at[1])
  // The network (1,1), whose function is the one to match.
  disc(X(1),Y(1),6,paper);ctx.beginPath();ctx.arc(X(1),Y(1),5,0,2*PI);ctx.strokeStyle='#17160f';ctx.lineWidth=1.4;ctx.stroke()
  ctx.font='16px KaTeX_Main,serif';ctx.textAlign='right';ctx.strokeStyle=paper;ctx.lineWidth=6;ctx.strokeText('(1, 1)',X(1)-13,Y(1)+16);ctx.fillStyle='#17160f';ctx.fillText('(1, 1)',X(1)-13,Y(1)+16);ctx.textAlign='left'
  disc(x,y,9,paper);disc(x,y,6,red)
 }
 // The function of the moving network in red, over the one to match in grey.
 function drawOutput(k){
  pc.clearRect(0,0,PW,PH)
  const r=1.04,unit=f(r,1,1,k),px=x=>PW/2+x/r*(PW/2-6),py=y=>PH/2-y/unit*(PH/2-12)
  pc.strokeStyle='#17160f22';pc.lineWidth=1;pc.beginPath();pc.moveTo(0,PH/2);pc.lineTo(PW,PH/2);pc.moveTo(PW/2,0);pc.lineTo(PW/2,PH);pc.stroke()
  const line=(w,v)=>{pc.beginPath();for(let i=0;i<=160;i++){const x=-r+2*r*i/160,y=max(-9,min(PH+9,py(f(x,w,v,k))));i?pc.lineTo(px(x),y):pc.moveTo(px(x),y)}pc.stroke()}
  pc.lineJoin='round';pc.strokeStyle='#cbbfa9';pc.lineWidth=8;line(1,1)
  pc.strokeStyle=red;pc.lineWidth=1.8;line(...at)
  return matches(at,k)
 }
 const hold=e=>{const b=top.getBoundingClientRect();held=[(e.clientX-b.left-ox)/scale,(oy-e.clientY+b.top)/scale]}
 // The red network follows the cursor, or a finger while it is down, and goes back when it leaves.
 top.onpointerdown=top.onpointermove=hold
 top.onpointerleave=top.onpointercancel=()=>{held=null}
 return {paint,resize}
}
// Contour lines of the distance between functions, drawn per pixel.
function contours(canvas){
 const gl=canvas.getContext('webgl2',{premultipliedAlpha:true,antialias:false});if(!gl)return ()=>{}
 const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s}
 const prog=gl.createProgram()
 gl.attachShader(prog,shader(gl.VERTEX_SHADER,`void main(){gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1);}`))
 gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`precision highp float;
uniform vec3 view;uniform float k,dpr;out vec4 color;
void main(){
 vec2 c=(gl_FragCoord.xy-view.xy)/view.z;
 float a=c.x*c.x*c.x,b=c.y*c.y*c.y;
 vec4 g=vec4(k*(a-1.)+k*k*k*(b-1.),3.*k*k*(a*b-1.),3.*k*(a*a*b-1.),a*a*a*b-1.);
 float t=.5*log(dot(g,g)+2e-3),L=t*2.3;
 float d=fwidth(L),line=abs(fract(L)-.5)/max(d,1e-5);
 float w=.55*dpr,ink=1.-smoothstep(w*.5,w*.5+1.,line);
 ink=mix(ink,.34,smoothstep(.28,.6,d));
 float near=exp(-max(t+2.6,0.)*.8);
 vec3 tone=mix(vec3(.43,.38,.31),vec3(.70,.17,.09),clamp(near*1.25,0.,1.));
 float alpha=ink*mix(.36,.85,near)*(1.-.45*smoothstep(1.5,9.,t))+near*near*.16;
 color=vec4(tone*alpha,alpha);}`))
 gl.linkProgram(prog);gl.useProgram(prog);gl.bindVertexArray(gl.createVertexArray())
 const at=n=>gl.getUniformLocation(prog,n),view=at('view'),k=at('k'),dpr=at('dpr')
 let key=''
 return (skip,ox,oy,scale)=>{
  const now=[skip.toFixed(4),ox,oy,scale,canvas.width,canvas.height].join();if(now===key)return;key=now
  const d=canvas.width/canvas.clientWidth
  gl.viewport(0,0,canvas.width,canvas.height);gl.uniform3f(view,ox*d,canvas.height-oy*d,scale*d);gl.uniform1f(k,skip);gl.uniform1f(dpr,d);gl.drawArrays(gl.TRIANGLES,0,3)
 }
}
