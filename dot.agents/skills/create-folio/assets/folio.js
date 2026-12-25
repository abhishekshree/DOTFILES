const {cover,heights,margins,groups,definitions={},symbols:SYM={},links=[]}=edition
const [X0,X1]=margins,pages=heights.length-1
const reading=[{...cover,key:'cover',label:groups[0][1],takeaway:cover.answer},...edition.scenes]
const chapters=reading.map(s=>[s.key,s.page,s.from+','+s.to,s.location,s.title,s.intro,s.formula,s.answer])
const field=name=>Object.fromEntries(reading.map(s=>[s.key,s[name]]))
const layouts=field('layout'), statements=field('result'), SCENESYM=field('symbols')
const attr=s=>s.replaceAll('"','&quot;')
const labels=reading.map(s=>attr(s.label)),takeaways=reading.map(s=>attr(s.takeaway))
const results=new Map(edition.results.map(r=>[r.id,r]))
const bibliography=[null,...edition.references]
const idle={paint(){},resize(){},activate(){}}
const escapeRE=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const byLabel=new Map(edition.results.map(r=>[r.label,r.id]))
const resultPattern=byLabel.size?new RegExp('(?<![\\w.])(?:'+[...byLabel.keys()].sort((a,b)=>b.length-a.length).map(escapeRE).join('|')+')(?!\\w|\\.\\d)','g'):/(?!)/g
function citeResults(html){
 const box=document.createElement('div')
 box.innerHTML=html
 cite(box)
 return box.innerHTML
}
function linkPrintedCitations(){
 for(const [page,x,y,w,h,id] of links){
  const el=document.createElement('button')
  el.className='pbib';el.dataset.bib=id
  el.setAttribute('aria-label','Reference '+id)
  el.style.cssText='left:'+100*x/612+'%;top:'+100*y/heights[page]+'%;width:'+100*w/612+'%;height:'+100*h/heights[page]+'%'
  document.querySelector('.sheet[data-page="'+page+'"]').append(el)
 }
}
// Folio edition. The printed paper stays on the desk to the left; each scene
// on the right is tethered to its source passage by a vermilion thread.
const $=q=>document.querySelector(q),$$=(q,r=document)=>[...r.querySelectorAll(q)]
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches

// ───────────────────────────── Pace of the scrolling, in milliseconds (1000 = 1 second)
const HOLD=reduce?160:1000  // how long each passage holds the paper before you can scroll on
const DRAW=1000             // how long a new red line takes to reach its title
const FADE=1000             // how long the previous line, pointing up or down, takes to fade away; the new one is drawn after that

const math=(v,display=false)=>katex.renderToString(v,{throwOnError:false,displayMode:display})
const prose=s=>s.replace(/\$\$([^$]+)\$\$/g,(_,v)=>'<span class="calc">'+math(v,true)+'</span>').replace(/\$([^$]+)\$([,.?!]?)/g,(_,v,end)=>'<span class="nw">'+math(v)+end+'</span>')
const fmt=v=>String(+v.toFixed(3)).replace('-','−')
const figures=[],scenes=[]
let idx=0,seen=new Set([0])
const printPage=n=>'print/'+String(n).padStart(2,'0')+'.png'
const span=s=>s.split(',').map(Number)

// ───────────────────────────── Reading structure
const partColors=['#8e8a82','#c4472d','#d98a1f','#2f7d6d','#3d6fb5','#7a5ab8']
const groupAt=i=>groups.filter(g=>g[0]<=i).at(-1)[1]
const bibText=id=>{const b=bibliography[id];return b.a+'. <i>'+b.t+'</i>'+(/[?!]$/.test(b.t)?' ':'. ')+b.v+(b.arxiv?'. arXiv:'+b.arxiv:'')+'.'}
const bibLinks=id=>{
 const b=bibliography[id]
 return (b.arxiv?'<a href="https://arxiv.org/abs/'+b.arxiv+'" target="_blank" rel="noopener">arXiv ↗</a>':'')+
  '<a href="https://scholar.google.com/scholar?q='+encodeURIComponent(b.t)+'" target="_blank" rel="noopener">Scholar ↗</a>'
}
function reference(id,label){
 const b=bibliography[id]
 return '<button class="bib" data-bib="'+id+'" aria-label="Reference '+id+': '+b.a.replace(/"/g,'')+', '+b.t.replace(/"/g,'')+'">'+(label??id)+'</button>'
}
// Turn bracketed citations such as [5], [9, 14] or [25, Sec. 12.4] in prose into live references.
// Only text outside $…$ and $$…$$ is touched.
function citeRefs(s){
 return s.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/).map((part,i)=>i%2?part:part.replace(/\[(\d+(?:,\s*\d+)*)(,\s*[^\]\d][^\]]*)?\]/g,(_,ids,loc)=>
  '<span class="refs">['+ids.split(/,\s*/).map(n=>bibliography[+n]?reference(+n):n).join(', ')+(loc||'')+']</span>')).join('')
}
function bibCard(id){
 const b=bibliography[id]
 return '<div class="bcard"><div class="bnum mono">['+id+']</div><div><div class="btext">'+bibText(id)+'</div>'+(b.role?'<div class="brole">'+citeResults(prose(b.role))+'</div>':'')+'</div></div>'
}
function resultText(s){
 return s.split('\n').map(line=>line.startsWith('@')?'<div class="identity">'+math(line.slice(1))+'</div>':'<p>'+prose(line)+'</p>').join('')
}
function resultReference(id,display){
 let r=results.get(id)
 return '<button type="button" class="cite" data-result="'+id+'" aria-haspopup="dialog" aria-expanded="false">'+(display||r.label)+'</button>'
}
function symbolize(root,key){
 for(const leaf of $$('.katex-html span',root)){
  if(leaf.children.length||leaf.closest('.sym'))continue
  let ch=leaf.textContent.trim()
  if(ch.length!==1)continue
  let meaning=SCENESYM[key]?.[ch]||SYM[ch]
  if(!meaning)continue
  leaf.classList.add('sym');leaf.dataset.s=ch;leaf.dataset.m=meaning
 }
}

// ───────────────────────────── Definitions of words
const gloss=new Map()
for(const [terms,meaning] of Object.entries(definitions)){const names=terms.split('|');for(const n of names)gloss.set(n.toLowerCase(),{name:names[0],meaning})}
const words=!gloss.size?/(?!)/g:new RegExp('\\b('+[...gloss.keys()].map(escapeRE).sort((a,b)=>b.length-a.length).join('|')+')\\b','gi')
function textNodes(root){
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),out=[]
 while(w.nextNode())if(!w.currentNode.parentElement.closest('.katex,button,a,.term,.cite'))out.push(w.currentNode)
 return out
}
function defineTerms(region,used){
 let count=0
 for(const node of textNodes(region)){
  let s=node.data,last=0,frag=document.createDocumentFragment()
  for(const m of s.matchAll(words)){
   const e=gloss.get(m[0].toLowerCase());if(!e||used.has(e.name)||count>=1)continue
   used.add(e.name);count++
   const b=document.createElement('button');b.className='term';b.textContent=m[0];b.dataset.word=m[0].toLowerCase()
   frag.append(s.slice(last,m.index),b);last=m.index+m[0].length
  }
  if(last){frag.append(s.slice(last));node.replaceWith(frag)}
 }
}
// Results become live citations that can open the paper at the printed statement.
function cite(root){
 for(const node of textNodes(root)){
  let s=node.data,last=0,frag=document.createDocumentFragment()
  for(const m of s.matchAll(resultPattern)){
   const id=byLabel.get(m[0]);if(!id)continue
   const b=document.createElement('button');b.className='cite';b.dataset.result=id;b.textContent=m[0]
   frag.append(s.slice(last,m.index),b);last=m.index+m[0].length
  }
  if(last){frag.append(s.slice(last));node.replaceWith(frag)}
 }
}
function annotate(root){
 const key=chapters[+root.dataset.i]?.[0]
 cite(root)
 const used=new Set($$('.term',root).map(b=>gloss.get(b.dataset.word)?.name))
 for(const r of $$('.text,.answer,.fine',root))defineTerms(r,used)
 symbolize(root,key)
}

// ───────────────────────────── The paper on the desk
let pageScale=1,pageTop=[],lensH=0
// Everything that moves is a critically damped spring: it can be retargeted at
// any moment without losing its velocity, so no motion ever restarts or jumps.
const spring=(tau=.2)=>({x:0,v:0,to:0,tau})
function advance(s,dt){
 if(s.x===s.to&&!s.v)return false
 const w=2/s.tau,k=w*dt,e=1/(1+k+.48*k*k+.235*k*k*k),d=s.x-s.to,t=(s.v+w*d)*dt
 s.v=(s.v-w*t)*e;s.x=s.to+(d+t)*e
 if(reduce||Math.abs(s.x-s.to)<.05&&Math.abs(s.v)<2)snap(s)
 return true
}
function snap(s,to=s.to){s.x=s.to=to;s.v=0}
const cam=spring()                               // the paper under the lens
const band={a:spring(),b:spring(),glow:0}        // the passage being explained, top and bottom
function layoutPaper(){
 const lens=$('#lens'),W=lens.clientWidth,full=document.body.classList.contains('xray')
 if(W<60)return
 lensH=lens.clientHeight
 pageScale=full?Math.min((W-80)/612,1.9):W*.9/(X1-X0)
 const left=full?(W-612*pageScale)/2:W*.05-X0*pageScale,gap=full?36:22
 let y=0
 $$('.sheet').forEach((el,i)=>{
  el.style.width=612*pageScale+'px';el.style.height=heights[i+1]*pageScale+'px'
  el.style.left=left+'px';el.style.top=y+'px';pageTop[i+1]=y;y+=heights[i+1]*pageScale+gap
 })
 placeHighlights();planScenes();aim(true)
}
// Every scene has a home: the position of the paper at which the first line of its passage
// is level with its title, so that the thread between them runs straight. Scenes are kept in
// the order of the paper, with the positions at which the passage starts and stops being level.
let plan=[]
function planScenes(){
 const beside=innerWidth>900&&!document.body.classList.contains('xray'),lines=beside?titleLines():[]
 plan=chapters.map((c,i)=>{
  if(!i)return null
  const r=rectOn(+c[1],...span(c[2]),lastPage(i)),line=beside?lines[i]:lensH*.44,lead=beside?Math.min(r.h/2,9*pageScale):Math.min(r.h/2,lensH*.4)
  return {i,y:r.y,home:r.y+lead-line,end:r.y+r.h-lead-line}
 }).filter(Boolean).sort((a,b)=>a.y-b.y)
 // A title much lower than the one before must not let its scene overtake.
 plan.forEach((p,k)=>{if(k)p.home=Math.max(p.home,plan[k-1].home+40);p.end=Math.max(p.end,p.home)})
}
// Height of each title in its scene, measured at the width the stage has beside the paper.
function titleLines(){
 const full=innerWidth-$('#lens').offsetWidth,stage=$('#stage'),top=stage.scrollTop
 const was=scenes.map(s=>[s.hidden,s.style.cssText])
 scenes.forEach((s,i)=>{if(i){s.hidden=false;s.style.cssText='position:absolute;top:0;left:0;margin:0;visibility:hidden;width:'+Math.min(full,parseFloat(getComputedStyle(s).maxWidth)||full)+'px'}})
 const lines=scenes.map((s,i)=>{if(!i)return 0;const h=s.querySelector('h2');return h.offsetTop+parseFloat(getComputedStyle(h).lineHeight)/2})
 scenes.forEach((s,i)=>{s.hidden=was[i][0];s.style.cssText=was[i][1]})
 stage.scrollTop=top
 return lines
}
// A passage may run on to a later page, given by `toPage` in the edition; `to` is then measured there.
const lastPage=i=>reading[i].toPage??+chapters[i][1]
function rectOn(page,a,b,last=page){const y=pageTop[page]+a*pageScale;return {page,a,b,y,h:pageTop[last]+b*pageScale-y}}
function placeHighlights(){
 for(const m of $$('.mark,.hl2')){
  const [X0,X1]=m.bounds||margins
  const a=+m.dataset.a,b=+m.dataset.b
  m.style.top=a*pageScale+'px';m.style.height=Math.max(6,(b-a)*pageScale)+'px'
  m.style.left=(X0-4)*pageScale+'px';m.style.width=(X1-X0+8)*pageScale+'px'
 }
}
function buildPaper(){
 const sheets=$('#sheets')
 for(let n=1;n<=pages;n++){
  const el=document.createElement('div');el.className='sheet';el.dataset.page=n
  const img=new Image();img.src=printPage(n);img.alt='Printed page '+n;img.loading=n<4?'eager':'lazy';img.decoding='async'
  const no=document.createElement('span');no.className='pno mono';no.textContent=n
  el.append(img,no)
  chapters.forEach((c,i)=>{
   if(!i||+c[1]>n||lastPage(i)<n)return
   const [from,to]=span(c[2]),a=+c[1]===n?from:72,b=lastPage(i)===n?to:heights[n]-82,m=document.createElement('button')
   m.bounds=reading[i].bounds;m.className='mark';m.dataset.a=a;m.dataset.b=b;m.dataset.to=i;m.dataset.tipTitle=reading[i].label;m.dataset.tip=c[4]
   m.setAttribute('aria-label','Scene: '+c[4])
   el.append(m)
  })
  sheets.append(el)
 }
 linkPrintedCitations()
 for(const c of ['veil above','veil below','wash']){const el=document.createElement('div');el.className=c;sheets.append(el)}
 const hl2=document.createElement('div');hl2.className='hl2';hl2.hidden=true
 sheets.append(hl2)
 const lens=$('#lens')
 lens.addEventListener('wheel',onWheel,{passive:false})
 let drag=null
 lens.addEventListener('pointerdown',e=>{
  const button=e.target.closest('button')
  if(button&&!button.matches('.mark'))return
  drag={y:e.clientY,last:e.clientY,at:e.timeStamp,v:0,moved:false}
  if(free)snap(cam,cam.x) // Touching the paper stops it.
  const target=button||lens
  target.setPointerCapture(e.pointerId)
 })
 lens.addEventListener('pointermove',e=>{
  if(!drag)return
  if(!drag.moved&&Math.abs(e.clientY-drag.y)>3){
   drag.moved=true
   lens.setPointerCapture(e.pointerId) // Release over the lens so a drag won't click a passage.
  }
  const dy=drag.last-e.clientY,dt=Math.max(1,e.timeStamp-drag.at)
  if(drag.moved){drag.v+=(dy/dt-drag.v)*Math.min(1,dt/40);scrub(dy,0)}
  drag.last=e.clientY;drag.at=e.timeStamp
 })
 lens.addEventListener('pointerup',e=>{
  // Let go while moving and the paper glides on.
  if(drag?.moved&&free&&e.timeStamp-drag.at<60&&Math.abs(drag.v)>.1)scrub(drag.v*420,.34)
  drag=null
 })
 lens.addEventListener('pointercancel',()=>drag=null)
 $('#return').onclick=()=>{hideSecond();aim()}
 $('#expand').onclick=()=>toggleOriginal()
}
const clampCam=v=>Math.max(-48,Math.min(v,(pageTop[pages]||0)+heights[pages]*pageScale-lensH*.6))
function setCam(){$('#sheets').style.transform='translate3d(0,'+(-cam.x)+'px,0)';updateFolio()}
const glide=d=>.19+Math.min(.13,Math.abs(d)/30000)
function flyTo(y,instant=false){
 free=false;cam.to=clampCam(y);cam.tau=glide(cam.to-cam.x)
 if(instant||reduce){snap(cam);setCam()}
}
// Point the lens at the current passage.
function aim(instant=false,at,fresh=false){
 $('#return').hidden=true
 // The cover has no passage of its own; the paper opens at the top of page 1.
 if(!idx){$$('.mark.current').forEach(m=>m.classList.remove('current'));return flyTo(-36,instant)}
 const r=markPassage(instant,fresh);if(!r)return
 flyTo(at??plan.find(p=>p.i===idx).home,instant)
 band.a.tau=band.b.tau=tie.x.tau=tie.y.tau=cam.tau // Highlight, paper and thread travel as one.
 if(!band.glow)tie.landing=true // A distant passage is tied to its title once it has arrived.
}
// Highlight the current passage without moving the paper.
function markPassage(instant=false,fresh=false){
 const c=chapters[idx];if(!idx||!c||!pageTop.length)return null
 const r=rectOn(+c[1],...span(c[2]),lastPage(idx)),pad=2.5*pageScale
 // Use the whole pane for a full-width passage and just the marked column otherwise.
 const wash=$('.wash'),bounds=reading[idx].bounds
 if(bounds||document.body.classList.contains('xray')){
  const [left,right]=bounds||margins
  wash.style.left=($('.sheet').offsetLeft+(left-4)*pageScale)+'px'
  wash.style.width=(right-left+8)*pageScale+'px'
 }else{wash.style.left='0';wash.style.width='100%'}
 // A near passage is reached by sliding; a distant one by fading in there.
 const far=fresh||Math.abs(r.y-band.a.x)>lensH*1.5
 band.a.to=r.y-pad;band.b.to=r.y+r.h+pad;band.a.tau=band.b.tau=.15
 if(instant||far||reduce){snap(band.a);snap(band.b);band.glow=instant||reduce?1:0}
 $$('.mark').forEach(m=>m.classList.toggle('current',+m.dataset.to===idx))
 placeBand()
 return r
}
function placeBand(){
 const a=band.a.x,b=band.b.x,[above,below,wash]=$('#sheets').querySelectorAll('.veil,.wash')
 above.style.transform='translate3d(0,'+(a-4000)+'px,0)'
 below.style.transform='translate3d(0,'+b+'px,0)'
 wash.style.transform='translate3d(0,'+a+'px,0) scaleY('+(b-a)/100+')'
 above.style.opacity=below.style.opacity=wash.style.opacity=band.glow
}

// ───────────────────────────── Scrolling
// Scrolling moves through the paper, wherever the pointer is. Every passage is a
// stop: the paper is caught there, its scene arrives, and only then can it move on.
let secondOn=false,free=false,switched=0,overTop=0
// One uninterrupted run of wheel events, momentum included, has one owner: the
// paper, a scene too long for the stage, or nobody once it has done its work.
const gesture={owner:null,at:-1e9,size:0,since:0}
function swallowGesture(){gesture.owner='nobody';gesture.at=gesture.since=performance.now()}
// A stop holds for as long as its scene takes to arrive, and then until the reader
// scrolls anew: what is left of a flick's momentum, which only ever fades, is absorbed.
const stop={on:false,until:0,low:0,last:0,rises:[]}
// A line still being drawn to the title keeps the stop closed until it gets there.
const arriving=now=>now<stop.until||now<stop.until+DRAW&&tie.drawn>0&&tie.drawn<1
function stopped(now,size,gap){
 if(!stop.on)return false
 if(size>stop.last)stop.rises=[...stop.rises.slice(-1),now]
 stop.last=size;stop.low=Math.min(stop.low,size)
 if(arriving(now))return true
 const notch=size>=80&&gap>28,push=size>stop.low*1.5+6
 const finger=stop.rises.length>1&&now-stop.rises[0]<250 // Fingers waver; momentum does not.
 stop.on=!(gap>120||notch||push||finger||now>stop.until+DRAW+400)
 return stop.on
}
function stopAt(p,at){
 const v=cam.v
 go(p.i,{at})
 const now=performance.now(),until=Math.max(now+HOLD,tie.hold>now?tie.hold+DRAW:0) // Fade, then draw, then move on.
 Object.assign(stop,{on:true,until,low:1e9,last:1e9,rises:[]})
 if(reduce)return
 // Brake harder the faster the paper comes in, and never run past the stop.
 const d=cam.to-cam.x
 if(v*d>0)cam.tau=Math.max(.09,Math.min(cam.tau,2*d/v))
 const most=2*d/cam.tau
 cam.v=v*d>0?Math.sign(d)*Math.min(Math.abs(v),Math.abs(most)):0
}
// The stop that a move to this position would reach, if any.
function catchPaper(to,dy){
 const k=plan.findIndex(p=>p.i===idx),here=plan[k],after=plan[k+1],before=plan[k-1]
 if(dy>0&&after&&to>=after.home-Math.min(40,(after.home-here.home)/2))return [after,after.home]
 // On the way back up, the scene before returns once its last line is level.
 if(dy<0&&before&&to<=Math.min(here.home-24,before.end))return [before,Math.max(before.home,Math.min(before.end,here.home-90))]
}
function onWheel(e){
 if(e.ctrlKey)return
 const stage=$('#stage'),onStage=stage.contains(e.target),now=performance.now()
 const dy=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?lensH:1),size=Math.abs(dy)
 if(onStage&&Math.abs(e.deltaX)>size)return // Long equations scroll sideways.
 const gap=now-gesture.at,was=stop.on
 if(stopped(now,size,gap)){gesture.at=now;gesture.size=size;e.preventDefault();return}
 const fresh=was||gap>160||gesture.owner==='nobody'&&now-gesture.since>1200
 const pushed=size>gesture.size*1.6+10 // A second flick on top of the first one's momentum.
 gesture.at=now;gesture.size=size
 // A few pixels of overflow are not worth a gesture of their own; they move along with the paper.
 const over=stage.scrollHeight-stage.clientHeight,slight=over<60
 const room=!slight&&(dy>0?over-stage.scrollTop>1:stage.scrollTop>1)
 if(fresh)gesture.owner=idx&&onStage&&room?'scene':'paper'
 else if(gesture.owner==='scene'&&!room&&(pushed||gap>60))gesture.owner='paper'
 if(gesture.owner==='scene'&&onStage&&room)return
 e.preventDefault()
 if(gesture.owner!=='paper')return
 if(!idx&&!document.body.classList.contains('xray'))return scrollCover(dy)
 if(slight&&over>0)stage.scrollTop+=dy
 // A mouse wheel arrives in steps and needs rounding off; a trackpad is already smooth.
 scrub(dy,size>=80&&gap>28?.13:free&&cam.tau>.1&&gap<90?cam.tau*.9:.05)
}
let coverOver=0
function scrollCover(dy){
 if(coverGoal>=1&&coverP>.97&&dy>0){coverOver+=dy;if(coverOver>260){coverOver=0;swallowGesture();go(1)}return}
 coverOver=0;setCover(coverGoal+dy/900)
}
function scrub(dy,tau=.05){
 if(!idx&&!document.body.classList.contains('xray')||!pageTop.length)return
 if(secondOn){aim();swallowGesture();hideSecond();return}
 const xray=document.body.classList.contains('xray')
 if(!xray&&arriving(performance.now()))return
 if(!free){free=true;cam.to=cam.x}
 const to=cam.to+dy,caught=!xray&&catchPaper(to,dy)
 if(caught){overTop=0;return stopAt(...caught)}
 cam.to=clampCam(to);cam.tau=tau||.05
 if(!tau||reduce){snap(cam);setCam()}
 // Leaving for the cover takes a deliberate pull past the top of page 1.
 overTop=to<cam.to?overTop+cam.to-to:0
 if(idx&&overTop>240){overTop=0;swallowGesture();go(0);setCover(1)}
}
// The original has no stops: there the scene only keeps track of the page, though not
// while the paper is flying past.
function followPaper(now){
 if(!free||!idx||!document.body.classList.contains('xray')||Math.abs(cam.v)>1900||now-switched<170)return
 const j=sceneAt();if(j!==idx)go(j,{follow:false})
}
function sceneAt(){
 const now=plan.findIndex(p=>p.i===idx);let k=now
 while(plan[k+1]&&cam.x>=plan[k+1].home)k++
 // On the way back up, the scene before returns once its last line is level; the margin stops flicker.
 if(k===now)while(k>0&&cam.x<Math.min(plan[k].home-24,plan[k-1].end))k--
 return plan[k]?.i??idx
}
function updateFolio(){
 const mid=cam.x+lensH/2
 let n=1;for(let p=1;p<=pages;p++)if(pageTop[p]<=mid)n=p
 $('#folio').textContent='p. '+n+' / '+pages
}
// Show a cited statement on the paper without leaving the scene.
function showSecond(id){
 const r=results.get(id);if(!r)return
 const hl2=$('.hl2');hl2.bounds=r.bounds;hl2.dataset.a=r.from;hl2.dataset.b=r.to;hl2.hidden=false
 hl2.innerHTML='<span class="mono">'+r.label+'</span>'
 $(`.sheet[data-page="${r.page}"]`).append(hl2);placeHighlights()
 const y=pageTop[r.page]+(r.from+r.to)/2*pageScale
 flyTo(y-lensH*.44);secondOn=true;document.body.classList.add('citing')
 $('#return').hidden=false;$('#return').textContent='↩ Back to p. '+chapters[idx][1]
}
function hideSecond(){$('.hl2').hidden=true;secondOn=false;document.body.classList.remove('citing')}
function toggleOriginal(force,fade=true){
 // Closing the original fades back to the reading, where the browser can do it.
 if(fade&&!reduce&&!force&&document.body.classList.contains('xray')&&document.startViewTransition){
  document.startViewTransition(()=>{toggleOriginal(false,false);layoutPaper()});return
 }
 const on=document.body.classList.toggle('xray',force)
 $('#expand').innerHTML=on?'Back to the reading':'Read the original'
 if(on&&!idx)hideSecond()
 $('#leave').hidden=!on;if(on)$('#leave').focus({preventScroll:true})
 requestAnimationFrame(()=>{layoutPaper()})
}

// ───────────────────────────── The thread between source and explanation
// A rule along the edge of the passage, and a line from it to the title. The line
// leaves the rule at the height of the title whenever the passage reaches that far,
// so it is usually straight; otherwise it turns two round corners in the gutter.
// Once the passage has left the lens, the line stays and points up or down to it.
const tie={x:spring(.15),y:spring(.15),landing:false,drawn:0,away:0,hold:0}
const holdThread=ms=>{tie.hold=performance.now()+(reduce?0:ms);tie.drawn=0}
// Between neighbours the line glides along. A line that points away to its passage, or whose
// next passage is far off, stays behind and fades; only then is a new one drawn.
function passThread(move){
 const svg=$('#thread'),old=!reduce&&idx&&+svg.style.opacity>.05&&svg.cloneNode(true)
 move()
 if(!tie.landing)return
 tie.drawn=0;svg.style.opacity=0
 if(!old)return
 old.querySelector('#threadrule').remove() // The edge of the passage leaves with the paper.
 svg.after(old);tie.hold=performance.now()+FADE
 old.animate({opacity:[old.style.opacity,0]},{duration:FADE,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>old.remove()
}
function titleAt(){
 const h=scenes[idx].querySelector('h2'),s=scenes[idx]
 // Offsets ignore the transforms of a scene that is still arriving.
 return [s.offsetLeft+h.offsetLeft-18,s.offsetTop+h.offsetTop+parseFloat(getComputedStyle(h).lineHeight)/2]
}
function drawThread(now,dt){
 const svg=$('#thread'),body=document.body.classList
 if(free||Math.abs(cam.x-cam.to)<24)tie.landing=false
 if(!idx||body.contains('xray')||innerWidth<=900||!pageTop.length||now<tie.hold||tie.landing){svg.style.opacity=0;tie.drawn=0;return}
 const lens=$('#lens').getBoundingClientRect(),stage=$('#stage'),box=stage.getBoundingClientRect()
 const [tx,ty]=titleAt();tie.x.to=tx;tie.y.to=ty
 if(tie.drawn<.02){snap(tie.x);snap(tie.y)}else{advance(tie.x,dt);advance(tie.y,dt)}
 const top=Math.max(lens.top,lens.top+band.a.x-cam.x),bottom=Math.min(lens.bottom,lens.top+band.b.x-cam.x)
 const x1=lens.right,x2=box.left+tie.x.x,y2=box.top+tie.y.x-stage.scrollTop
 const shown=y2>box.top+6&&y2<box.bottom-6&&band.glow>.3
 const gone=bottom-top<10,up=band.b.x-cam.x<lensH/2
 tie.away=reduce||tie.drawn<.02?+gone:tie.away+(+gone-tie.away)*(1-Math.exp(-dt/.08))
 if(Math.abs(tie.away-gone)<.002)tie.away=+gone
 // A new line is drawn at the pace of a pen, easing in and out; an old one leaves quickly.
 const pen=Math.min(1,Math.acos(1-2*tie.drawn)/Math.PI+dt*1000/DRAW)
 tie.drawn=reduce?+shown:shown?(1-Math.cos(Math.PI*pen))/2:tie.drawn*Math.exp(-dt/.07)
 if(tie.drawn>.998)tie.drawn=1
 svg.style.opacity=Math.min(1,tie.drawn*2.5)
 if(tie.drawn<.004)return
 const t=Math.min(top,lens.bottom),b=Math.max(bottom,lens.top),inset=Math.min(9,Math.max(0,b-t)/2)
 // As the passage leaves, the foot of the line lets go of the paper and swings into the gutter.
 const edge=b>t?Math.max(t+inset,Math.min(y2,b-inset)):up?lens.top:lens.bottom
 const y1=edge+(up?16:-16)*tie.away,rail=x1+Math.min(26,(x2-x1)/2),x0=x1+(rail-x1)*tie.away
 const d=y2-y1,r=Math.min(13,Math.abs(d)/2,rail-x1),r0=Math.min(r,rail-x0),q=Math.sign(d)
 $('#threadpath').setAttribute('d',`M${x0},${y1}H${rail-r0}Q${rail},${y1} ${rail},${y1+q*r0}V${y2-q*r}Q${rail},${y2} ${rail+r},${y2}H${x2}`)
 $('#threadpath').style.strokeDashoffset=1-tie.drawn
 $('#threadrule').setAttribute('d',b>t?`M${x1},${t}V${b}`:'')
 const tip=$('#threadtip'),h=up?-1:1
 tip.setAttribute('d',`M${rail-4.5},${y1-5*h}L${rail},${y1+1*h}L${rail+4.5},${y1-5*h}`)
 tip.style.opacity=Math.max(0,tie.away*2-1)
 const end=$('#threadend');end.setAttribute('cx',x2);end.setAttribute('cy',y2);end.setAttribute('r',3*Math.max(0,tie.drawn*4-3))
}
// One clock moves the paper, then the highlight, then the thread, in that order,
// so that within a frame they always agree.
function moveDesk(now,dt){
 if(advance(cam,dt))setCam()
 followPaper(now)
 const moved=[advance(band.a,dt),advance(band.b,dt)].some(Boolean),glow=band.glow
 band.glow=Math.min(1,glow+dt/.35)
 if(moved||glow!==band.glow)placeBand()
 drawThread(now,dt)
}

// ───────────────────────────── Scenes
// With a story, the prelude sets the abstract beside Figure 1, whose caption has three
// stages that change as the reader scrolls. Without one, it keeps the older centred layout.
const cues=['Scroll to continue','Keep scrolling','Scroll to start reading']
function buildCover(){
 const el=document.createElement('section');el.className='scene cover';el.dataset.i=0
 const center=cover.display?math(cover.display,true):prose(cover.center||'')
 if(cover.story)el.innerHTML=`<div class="prelude"><div class="titlepage">
  <div class="kicker">${cover.source}</div><h1>${cover.title.replaceAll('\n',' ')}</h1><div class="authors">${cover.authors}</div>
  ${cover.abstract?'<div class="abstract"><h2>Abstract</h2><p>'+prose(citeRefs(cover.abstract))+'</p></div>':''}</div>
  <figure class="plate"><div class="engraving">${center}</div><figcaption>
   <div class="story">${cover.story.map((s,i)=>'<div><p><b>Figure 1'+'abc'[i]+'</b> <em>'+prose(s.title)+'</em> '+prose(citeRefs(s.text))+'</p></div>').join('')}</div>
   <div class="output"></div><div class="instruction"></div></figcaption></figure></div>`
 else el.innerHTML=`<div class="binding">

  <div class="masthead"><div class="kicker sc">${cover.source}</div><h1>${cover.title.replaceAll('\n','<br>')}</h1>
  <div class="authors sc">${cover.authors}</div></div>
  <div class="engraving" style="display:grid;place-items:center">${center}</div>
  <div class="verse">
   <div class="opening"><h2>${prose(cover.question)}</h2><div class="instruction mono">scroll to begin</div></div>
   <div class="changing">${prose(cover.context)}</div>
   <div class="resolution">${prose(cover.answer)}</div>
  </div></div>`
 $('#stage').append(el);scenes.push(el)
 // An abstract too long for the page scrolls by itself before the prelude moves on.
 const long=el.querySelector('.abstract p');let touched=0
 const own=(e,dy)=>{if(dy>0?long.scrollTop+long.clientHeight<long.scrollHeight-1:long.scrollTop>0)e.stopPropagation()}
 long?.addEventListener('wheel',e=>own(e,e.deltaY),{passive:true})
 long?.addEventListener('touchstart',e=>{touched=e.touches[0].clientY},{passive:true})
 long?.addEventListener('touchmove',e=>own(e,touched-e.touches[0].clientY),{passive:true})
 const art=figuresByKey.cover?.(el,reduce)||{}
 const states=$$(cover.story?'.story>div':'.verse>div',el),cue=$$('.instruction',el)[0]
 if(cover.story){const used=new Set();cite(el.querySelector('.story'));for(const p of $$('.story p',el))defineTerms(p,used)}
 figures.push({...idle,...art,paint(now){
  const current=coverP<.2?0:coverP<.62?1:2
  if(cover.story){
   states.forEach((s,i)=>s.classList.toggle('on',i===current))
   const say=cover.story[current].cue||cues[current];if(cue.textContent!==say)cue.textContent=say
  }else states.forEach((s,i)=>s.style.opacity=i===current?1:0)
  art.paint?.(now,coverP)
 }})
}
// A question or toy example that opens in place, offered right after the words in `after`.
function withAside(s,i,html=t=>prose(citeRefs(t))){
 const a=reading[i].aside,cut=a?s.indexOf(a.after):-1
 if(cut<0)return html(s)
 const end=cut+a.after.length
 return html(s.slice(0,end))+' <button type="button" class="ask" aria-expanded="false" aria-controls="aside-'+i+'">'+a.ask+'</button><span class="aside" id="aside-'+i+'" hidden><span>'+html(a.body)+'</span></span>'+html(s.slice(end))
}
function toggleAside(ask){
 const box=document.getElementById(ask.getAttribute('aria-controls')),open=ask.getAttribute('aria-expanded')!=='true',from=box.offsetHeight
 const reveal=()=>{if(open)box.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'})}
 ask.setAttribute('aria-expanded',open);box.getAnimations().forEach(a=>a.cancel())
 if(reduce){box.hidden=!open;reveal();return}
 box.hidden=false
 box.animate([{height:from+'px',opacity:+!open},{height:(open?box.offsetHeight:0)+'px',opacity:+open}],{duration:open?460:300,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'}).onfinish=e=>{box.hidden=!open;e.target.cancel();reveal()}
}
let coverP=0,coverGoal=0,coverTween=null
function setCover(goal){
 coverGoal=Math.max(0,Math.min(1,goal));cancelAnimationFrame(coverTween)
 const step=()=>{coverP+=(coverGoal-coverP)*(reduce?1:.085);if(Math.abs(coverGoal-coverP)>.0005)coverTween=requestAnimationFrame(step);else coverP=coverGoal}
 step()
}
function buildScene(i){
 const [k,page,,loc,title,intro,formula,answer]=chapters[i]
 const el=document.createElement('section');el.className='scene';el.dataset.i=i;el.hidden=true
 const parts=loc.split(' · '),sec=parts[0],what=parts.slice(1).join(' · ')
 el.classList.add('l-'+(layouts[k]||'stack'))
 if(!Object.hasOwn(figuresByKey,k))el.classList.add('textonly')
 const thm=statements[k]?results.get(statements[k]):null
 el.innerHTML=`<div class="kicker"><span class="sc">${sec}</span>${what?'<span class="what">'+what+'</span>':''}<button class="pg mono" hidden>p. ${page}</button></div>
 <h2>${title}</h2>
 ${thm?statement(thm):''}
 <div class="text"><p>${withAside(intro,i)}</p></div>
 <div class="equation">${formula?math(formula,true):''}</div>
 <div class="figure"><canvas></canvas><div class="symcard" hidden></div></div>
 <div class="controls"></div>
 <div class="answer">${withAside(answer,i)}</div>
 <div class="reference"><button class="replay" hidden></button></div>
 <div class="turn"></div>`
 $('#stage').append(el);scenes.push(el)

 annotate(el)
 figures.push({...idle,...figuresByKey[k]?.(el,reduce)})
 symbolize(el,k)
 el.querySelector('.pg').onclick=()=>{hideSecond();aim()}
}

// Scenes take different shapes so the eye does not settle into a template.
// A picture only where watching something move is the point. Elsewhere, text.
// A theorem set as a journal would set it: bold small-caps lead, italic body.
function statement(r){
 const lines=r.formal.split('\n')
 return '<div class="statement"><p><button class="cite lead" data-result="'+r.id+'">'+r.label+'.</button> '+lines.map(l=>l.startsWith('@')?'</p><div class="identity">'+math(l.slice(1),true)+'</div><p>':prose(l)+' ').join('')+'</p></div>'
}

// ───────────────────────────── Spine
function buildSpine(){
 const spine=$('#spine')
 let html='<div class="ticks">'
 groups.forEach(([start,name],g)=>{
  const end=groups[g+1]?.[0]??chapters.length
  html+='<div class="grp" style="flex:'+(end-start)+';--g:'+partColors[g%partColors.length]+'"><span class="gname">'+name+'</span><div class="row">'
  for(let i=start;i<end;i++)html+='<button class="tick" data-to="'+i+'" data-tip-title="'+labels[i]+' · p. '+chapters[i][1]+'" data-tip="'+takeaways[i]+'" aria-label="'+labels[i]+'"></button>'
  html+='</div></div>'
 })
 html+='</div><div class="count"><span id="count"></span></div>'
 spine.innerHTML=html
}
function refreshSpine(){
 $$('.tick').forEach(t=>{const i=+t.dataset.to;t.classList.toggle('current',i===idx);t.classList.toggle('read',seen.has(i)&&i!==idx)})
 $('#count').innerHTML=idx?'<b>'+idx+'</b> / '+(chapters.length-1):''
 $$('.grp').forEach(g=>g.classList.toggle('here',!!g.querySelector('.tick.current')))
}

// ───────────────────────────── Navigation
// Keep the clicked passage in view as the paper shrinks back into its pane.
function returnToSlide(mark){
 const paper=$('#paper'),lens=$('#lens')
 const full=paper.getBoundingClientRect(),start=mark.getBoundingClientRect()
 // Coming from the cover the pane would still be opening; measure it at its final width.
 document.body.style.transition='none'
 go(+mark.dataset.to,{fromPaper:true})
 layoutPaper()
 const pane=paper.getBoundingClientRect(),end=mark.getBoundingClientRect()
 document.body.style.transition=''
 if(reduce)return
 const timing={duration:420,easing:'cubic-bezier(.22,.75,.25,1)'}
 // Hold the lens at its final size so resizing the frame doesn't relayout the PDF.
 const fixed={alignSelf:'flex-start',width:lens.clientWidth+'px',height:lens.clientHeight+'px',flex:'none',overflow:'visible',transformOrigin:'0 0'}
 const scale=start.width/end.width
 const x=start.left-full.left-(end.left-pane.left)*scale
 const y=start.top-full.top-(end.top-pane.top)*scale
 lens.animate([
  {...fixed,transform:`translate(${x}px,${y}px) scale(${scale})`},
  {...fixed,transform:'none'}
 ],timing)
 paper.animate([full,pane].map(r=>({width:r.width+'px',height:r.height+'px',zIndex:40})),timing)
}
// The old scene lifts away as the new one settles in, both in the direction of travel.
function swap(old,next,forward,instant){
 const stage=$('#stage'),top=stage.scrollTop,H=stage.clientHeight,W=stage.clientWidth
 const box=old&&old!==next&&!old.hidden&&{w:old.offsetWidth,r:W-old.offsetLeft-old.offsetWidth,o:+getComputedStyle(old).opacity}
 for(const s of scenes){s.getAnimations().forEach(a=>a.cancel());s.style.cssText='';s.hidden=s!==next&&s!==old}
 next.hidden=false
 if(reduce||instant||!box){if(old&&old!==next)old.hidden=true;stage.scrollTop=0;return}
 // Lifted out of the flow exactly where it was, pinned to the right edge of the stage.
 old.style.cssText=`position:absolute;top:${-top}px;right:${box.r}px;width:${box.w}px;height:${top+H}px;min-height:0;margin:0;overflow:hidden;pointer-events:none`
 stage.scrollTop=0
 const s=forward?1:-1
 old.animate([{opacity:box.o,transform:'none'},{opacity:0,transform:`translateY(${-12*s}px)`}],{duration:150,easing:'ease-in',fill:'forwards'}).onfinish=()=>{old.hidden=true;old.style.cssText='';old.getAnimations().forEach(a=>a.cancel())}
 next.animate([{opacity:0,transform:`translateY(${22*s}px)`},{opacity:1,transform:'none'}],{duration:460,delay:90,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'})
}
// While the paper slides in or out, set the scene at its final width so the text does not reflow.
let settleTimer
function holdWidth(el,cover){
 if(reduce||innerWidth<=900)return
 const full=innerWidth-(cover?0:$('#lens').offsetWidth),w=cover?full:Math.min(full,parseFloat(getComputedStyle(el).maxWidth)||full)
 el.style.width=w+'px';el.style.marginLeft=`calc(100% - ${(full+w)/2}px)`;el.style.marginRight=0
 clearTimeout(settleTimer);settleTimer=setTimeout(()=>{el.style.width=el.style.marginLeft=el.style.marginRight='';figures[idx].resize()},880)
}
let hashTimer
function go(j,{push=true,follow=true,fromPaper=false,at}={}){
 j=Math.max(0,Math.min(chapters.length-1,j))
 const from=idx,forward=j>from
 closeOverlay();hidePeek();clearTip();hideSecond()
 if(follow&&document.body.classList.contains('xray'))toggleOriginal(false,false)
 if(j===idx&&scenes[j].hidden===false){if(follow&&j)aim();return}
 idx=j;seen.add(j);switched=performance.now()
 // Browsers ration history updates; write the address once the reader has settled.
 clearTimeout(hashTimer);if(push)hashTimer=setTimeout(()=>history.replaceState(null,'','#'+(idx+1)),220)
 const wasCover=document.body.classList.contains('cover'),turning=wasCover!==(j===0)
 swap(scenes[from],scenes[j],forward,fromPaper)
 document.body.classList.toggle('cover',j===0)
 clearTimeout(settleTimer)
 if(turning)holdWidth(scenes[j],!j)
 if(turning||fromPaper)holdThread(fromPaper?440:640)
 figures[j].resize()
 if(j&&!scenes[j].classList.contains('textonly'))figures[j].activate(forward)
 if(j){if(follow)passThread(()=>aim(wasCover,at,tie.away>.5));else{markPassage(false,true);holdThread(140)}}
 refreshSpine()
}
const next=()=>{if(idx===0&&coverGoal<1&&!document.body.classList.contains('xray')){setCover(coverGoal<.3?.45:1);return}go(idx+1)}
const prev=()=>{if(idx===0){setCover(coverGoal>.6?.45:0);return}if(idx===1){go(0);setCover(1);return}go(idx-1)}

// ───────────────────────────── Tips, peeks, overlays
function place(el,box,below=false){
 const r=el.getBoundingClientRect();box.hidden=false
 let x=r.left+r.width/2-box.offsetWidth/2,y=below?r.bottom+10:r.top-box.offsetHeight-10
 if(y<8)y=r.bottom+10
 if(y+box.offsetHeight>innerHeight-8)y=r.top-box.offsetHeight-10
 box.style.left=Math.min(innerWidth-box.offsetWidth-10,Math.max(10,x))+'px'
 box.style.top=Math.max(8,y)+'px'
}
function clearTip(){$('#tip').hidden=true}
function tip(el,title,body){$('#tip').innerHTML=(title?'<b>'+title+'</b>':'')+prose(body);place(el,$('#tip'))}
let peekFor=null,peekTimer
function crop(page,a,b,[X0,X1]=margins){
 const w=X1-X0
 return '<div class="crop" style="aspect-ratio:'+w+'/'+(b-a)+'"><img alt="Printed statement, page '+page+'" src="'+printPage(page)+'" style="width:'+(612/w*100)+'%;left:'+(-X0/w*100)+'%;top:'+(-a/(b-a)*100)+'%"></div>'
}
function showPeek(el){
 clearTimeout(peekTimer)
 const id=el.dataset.result,r=results.get(id);if(peekFor===el)return
 peekFor=el
 const box=$('#peek')
 box.innerHTML='<div class="phead"><b>'+r.label+'</b><span class="mono">p. '+r.page+'</span></div>'+crop(r.page,r.from,r.to,r.bounds)+'<div class="pplain">'+resultText(r.plain)+'</div><div class="pfoot mono">click to show it on the paper</div>'
 place(el,box,true)
}
function hidePeek(){peekFor=null;$('#peek').hidden=true}
// Panels fade in when they open (folio.css) and fade back to the reading when they close.
let panelFade=null
function overlay(html){panelFade?.cancel();panelFade=null;$('#sheet').innerHTML='<button class="x mono" type="button" onclick="closeOverlay()">Close</button>'+html;$('#overlay').hidden=false;$('#overlay').scrollTop=0;clearTip();hidePeek();$('#overlay').style.pointerEvents=''}
function closeOverlay(){
 const box=$('#overlay');if(box.hidden||panelFade)return
 if(reduce){box.hidden=true;return}
 box.style.pointerEvents='none'
 panelFade=box.animate({opacity:0},{duration:280,easing:'ease-out',fill:'forwards'})
 panelFade.onfinish=()=>{box.hidden=true;box.style.pointerEvents='';panelFade.cancel();panelFade=null}
}
function outline(){
 let html='<h1>Contents</h1><div class="toc">'
 groups.forEach(([start,name],g)=>{
  const end=groups[g+1]?.[0]??chapters.length
  html+='<section><h3 class="sc">'+name+'</h3>'
  for(let i=start;i<end;i++)html+='<a href="#'+(i+1)+'" data-to="'+i+'" class="'+(i===idx?'here':'')+'"><span class="n mono">'+String(i).padStart(2,'0')+'</span><span class="t"><b>'+(i?chapters[i][4]:prose(cover.question))+'</b><em>'+prose(reading[i].takeaway)+'</em></span><span class="p mono">p.&nbsp;'+chapters[i][1]+'</span></a>'
  html+='</section>'
 })
 overlay(html+'</div>')
}
function glossary(){
 overlay('<h1>Definitions</h1><dl class="terms">'+Object.keys(definitions).sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'})).map(k=>'<div><dt>'+k.split('|')[0]+'</dt><dd>'+citeResults(prose(definitions[k]))+'</dd></div>').join('')+'</dl>')
}

// ───────────────────────────── Dependencies between the results, as a graph
// Arrows come from the edition: `uses` lists the results a proof or argument cites,
// `terms` the definitions a statement is phrased in. Layout is computed here: results
// go in rows below everything they use, and long arrows get their own lane through
// each row they pass, so none runs behind an unrelated result.
const order=new Map(edition.results.map((r,i)=>[r.id,i]))
const bySource=(a,b)=>order.get(a)-order.get(b)
const listed=(r,key)=>[...new Set(r[key]||[])].filter(id=>results.has(id)&&id!==r.id).sort(bySource)
const uses=new Map(edition.results.map(r=>[r.id,listed(r,'uses')]))
const terms=new Map(edition.results.map(r=>[r.id,listed(r,'terms')]))
const citedBy=(id,map=uses)=>[...map.keys()].filter(k=>map.get(k).includes(id))
const hasGraph=[...uses.values()].some(u=>u.length)
const NODE_W=118,NODE_H=54,LANE=10
let planned=null
function planGraph(){
 if(planned)return planned
 const linked=[...results.keys()].filter(id=>uses.get(id).length||citedBy(id).length)
 // Definitions nobody's proof cites sit in a row of their own above the rest.
 const defs=[...results.keys()].filter(id=>!linked.includes(id)&&citedBy(id,terms).some(k=>linked.includes(k)))
 const rank=new Map(),open=new Set()
 const depth=id=>{
  if(rank.has(id))return rank.get(id)
  open.add(id)
  const d=Math.max(-1,...uses.get(id).filter(k=>!open.has(k)).map(depth))+1
  open.delete(id);rank.set(id,d);return d
 }
 linked.forEach(depth)
 // Starting points move down to just above the first result that needs them.
 for(const id of linked)if(!uses.get(id).length)rank.set(id,Math.max(0,Math.min(...citedBy(id).map(k=>rank.get(k)))-1))
 const rows=Array.from({length:Math.max(...rank.values())+1},()=>[]),joins=[],edges=[]
 const add=(id,row)=>{const n={id,row,w:id?NODE_W:LANE,up:[],down:[],x:0,at:0};rows[row].push(n);return n}
 const nodes=new Map(linked.map(id=>[id,add(id,rank.get(id))]))
 for(const to of linked)for(const from of uses.get(to)){
  const a=nodes.get(from),b=nodes.get(to);if(a.row>=b.row)continue
  const path=[a];for(let r=a.row+1;r<b.row;r++)path.push(add(null,r));path.push(b)
  for(let i=1;i<path.length;i++){
   const p=path[i-1],q=path[i],weight=(p.id?1:2)*(q.id?1:2)
   p.down.push([q,weight]);q.up.push([p,weight]);joins.push([p,q])
  }
  edges.push({from,to,path})
 }
 const number=()=>rows.forEach(r=>r.forEach((n,i)=>n.at=i))
 const between=rows.map((_,r)=>joins.filter(([p])=>p.row===r))
 const crossings=()=>{
  let c=0
  for(const js of between)for(let i=0;i<js.length;i++)for(let k=0;k<i;k++)if((js[i][0].at-js[k][0].at)*(js[i][1].at-js[k][1].at)<0)c++
  return c
 }
 // Sort each row by the average place of its neighbours, sweeping down and up from several starts.
 let best=null,least=Infinity,seed=1
 const random=()=>(seed=seed*16807%2147483647)/2147483647
 const keep=()=>{const c=crossings();if(c<least){least=c;best=rows.map(r=>[...r])}}
 for(let start=0;start<12&&least;start++){
  if(start)rows.forEach(r=>{for(const n of r)n.key=random();r.sort((a,b)=>a.key-b.key)})
  number();keep()
  for(let sweep=0;sweep<14;sweep++){
   for(const row of sweep%2?[...rows].reverse():rows){
    for(const n of row){const near=sweep%2?n.down:n.up;n.key=near.length?near.reduce((s,[m])=>s+(m.at+.5)/rows[m.row].length,0)/near.length:(n.at+.5)/row.length}
    row.sort((a,b)=>a.key-b.key||a.at-b.at);row.forEach((n,i)=>n.at=i)
   }
   keep()
  }
  // Then swap neighbours wherever that removes a crossing.
  for(let better=true;better;){
   better=false
   for(const row of rows)for(let i=1;i<row.length;i++){
    const before=crossings();[row[i-1],row[i]]=[row[i],row[i-1]];row[i-1].at=i-1;row[i].at=i
    if(crossings()<before)better=true
    else{[row[i-1],row[i]]=[row[i],row[i-1]];row[i-1].at=i-1;row[i].at=i}
   }
  }
  keep()
 }
 best.forEach((r,i)=>rows[i]=r);number()
 // Pull every item toward its neighbours while the row keeps its order and spacing.
 const settle=(row,want)=>{
  const offset=[0];for(let i=1;i<row.length;i++)offset[i]=offset[i-1]+(row[i-1].w+row[i].w)/2+12
  const blocks=[]
  row.forEach((n,i)=>{
   let block={sum:want(n)-offset[i],size:1}
   while(blocks.length&&blocks.at(-1).sum/blocks.at(-1).size>block.sum/block.size){const b=blocks.pop();block={sum:b.sum+block.sum,size:b.size+block.size}}
   blocks.push(block)
  })
  let i=0;for(const b of blocks)for(let k=0;k<b.size;k++,i++)row[i].x=b.sum/b.size+offset[i]
 }
 rows.forEach(r=>settle(r,()=>0))
 for(let pass=0;pass<80;pass++)for(const row of pass%2?[...rows].reverse():rows)settle(row,n=>{
  const near=[...n.up,...n.down],total=near.reduce((s,[,w])=>s+w,0)
  return total?near.reduce((s,[m,w])=>s+m.x*w,0)/total:n.x
 })
 if(defs.length){
  const top=defs.map(id=>({id,w:NODE_W,want:(k=>k.reduce((s,n)=>s+n.x,0)/k.length)(citedBy(id,terms).filter(k=>nodes.has(k)).map(k=>nodes.get(k)))})).sort((a,b)=>a.want-b.want)
  settle(top,n=>n.want);rows.unshift(top);for(const n of top)nodes.set(n.id,n)
  rows.forEach((r,i)=>r.forEach(n=>n.row=i))
 }
 const all=rows.flat(),left=Math.min(...all.map(n=>n.x-n.w/2)),right=Math.max(...all.map(n=>n.x+n.w/2))
 for(const n of all)n.x-=left
 return planned={rows,nodes,edges,width:right-left}
}
function graphView(){
 const {rows,width}=planGraph()
 return '<div class="graph"><div class="gscroll"><div class="gfield" style="min-width:'+Math.ceil(NODE_W+(width-NODE_W)*.95)+'px"><svg aria-hidden="true"></svg>'+
  rows.flat().filter(n=>n.id).map(({id})=>{
   const r=results.get(id),kind=/^theorem/i.test(r.label)?' k-theorem':/^(definition|assumption|notation)/i.test(r.label)?' k-definition':''
   return '<button type="button" class="gnode'+kind+'" data-node="'+id+'" aria-pressed="false"><b>'+r.label+'</b>'+(r.name?'<span>'+prose(r.name)+'</span>':'')+'</button>'
  }).join('')+'</div></div><aside class="gcard" aria-live="polite" hidden></aside></div>'
}
function wireGraph(root){
 const {rows,nodes,edges,width}=planGraph()
 const field=root.querySelector('.gfield'),svg=field.querySelector('svg'),card=root.querySelector('.gcard')
 const boxes=new Map($$('.gnode',field).map(el=>[el.dataset.node,el]))
 const phrases=[...nodes.keys()].flatMap(to=>terms.get(to).filter(from=>nodes.has(from)&&nodes.get(from).row<nodes.get(to).row).map(from=>({from,to,path:[nodes.get(from),nodes.get(to)]})))
 const links=[...edges.map(e=>({...e,kind:'proof'})),...phrases.map(e=>({...e,kind:'phrase'}))]
 for(const link of links){
  link.g=document.createElementNS('http://www.w3.org/2000/svg','g')
  link.g.setAttribute('class','glink '+link.kind);link.g.innerHTML='<path/><path class="head"/>'
  svg.append(link.g)
 }
 function draw(){
  if(!field.isConnected||!field.offsetWidth)return
  const pitch=Math.max(96,Math.min(124,(innerHeight*.68-NODE_H)/Math.max(1,rows.length-1)))
  // Spread into spare width, but never so far that arrows turn into long horizontals.
  // A slight squeeze is better than a scrollbar.
  const spread=Math.min(1.35,Math.max(.95,(field.offsetWidth-NODE_W)/Math.max(1,width-NODE_W)))
  const X=n=>NODE_W/2+(n.x-NODE_W/2)*spread,Y=n=>n.row*pitch
  field.style.height=(rows.length-1)*pitch+NODE_H+'px'
  for(const [id,el] of boxes){const n=nodes.get(id);el.style.left=X(n)-NODE_W/2+'px';el.style.top=Y(n)+'px'}
  for(const {path,g} of links){
   let x=X(path[0]),y=Y(path[0])+NODE_H,d=`M${x},${y}`
   path.slice(1).forEach((n,i)=>{
    const end=i===path.length-2,x2=X(n),y2=Y(n)-(end?2:0),k=(y2-y)/2
    d+=`C${x},${y+k} ${x2},${y2-k} ${x2},${y2}`;x=x2;y=y2
    if(!end){y+=NODE_H;d+=`V${y}`}
   })
   g.children[0].setAttribute('d',d);g.children[1].setAttribute('d',`M${x-3.5},${y-6}L${x},${y}L${x+3.5},${y-6}`)
  }
 }
 const reach=(id,step)=>{
  const found=new Set(),todo=[id]
  while(todo.length)for(const k of step(todo.pop()))if(!found.has(k)){found.add(k);todo.push(k)}
  return found
 }
 let chosen=null
 function light(id){
  field.classList.toggle('lit',!!id)
  const below=id?reach(id,k=>uses.get(k)):new Set(),above=id?reach(id,k=>citedBy(k)):new Set()
  const near=new Set(id?[...terms.get(id),...citedBy(id,terms)]:[])
  for(const [k,el] of boxes)for(const [name,on] of [['self',k===id],['below',below.has(k)],['above',above.has(k)],['near',near.has(k)]])el.classList.toggle(name,on)
  for(const {from,to,kind,g} of links){
   g.classList.toggle('below',kind==='proof'&&below.has(from)&&(to===id||below.has(to)))
   g.classList.toggle('above',kind==='proof'&&above.has(to)&&(from===id||above.has(from)))
   g.classList.toggle('on',kind==='phrase'&&(from===id||to===id))
  }
 }
 const row=(name,ids)=>ids.length?'<dt>'+name+'</dt><dd>'+ids.map(k=>boxes.has(k)?'<button type="button" class="gjump" data-node="'+k+'">'+results.get(k).label+'</button>':resultReference(k)).join('')+'</dd>':''
 function choose(id){
  chosen=id
  for(const [k,el] of boxes)el.setAttribute('aria-pressed',String(k===id))
  light(id);card.hidden=!id
  if(!id)return
  const r=results.get(id)
  card.innerHTML='<div class="rhead">'+resultReference(id)+'<span class="mono">p.&nbsp;'+r.page+'</span></div>'+resultText(r.plain)+
   '<dl>'+row('Rests on',uses.get(id))+row('Used for',citedBy(id))+row('Stated in terms of',terms.get(id))+row('Used in the statements of',citedBy(id,terms))+'</dl>'
 }
 for(const [id,el] of boxes){
  el.onpointerenter=e=>{if(e.pointerType!=='touch')light(id)}
  el.onpointerleave=el.onblur=()=>light(chosen)
  el.onfocus=()=>{if(el.matches(':focus-visible'))light(id)}
 }
 root.onclick=e=>{
  const b=e.target.closest('[data-node]')
  if(b){
   const id=b.dataset.node,jump=b.matches('.gjump')
   choose(!jump&&id===chosen?null:id)
   if(jump){boxes.get(id).focus({preventScroll:true});boxes.get(id).scrollIntoView({block:'nearest',inline:'center',behavior:reduce?'auto':'smooth'})}
  }else if(e.target.closest('.gscroll'))choose(null)
 }
 draw();new ResizeObserver(draw).observe(field.parentElement)
}

function dependenciesOverlay(){
 overlay('<h1>Dependencies</h1>'+graphView())
 wireGraph($('#sheet .graph'))
}

function bibliographyOverlay(id){
 if(bibliography.length===1)return overlay('<h1>References</h1><p>This paper has no bibliography.</p>')
 overlay('<h1>References</h1><p class="bintro">Each entry notes the role the work plays in the argument.</p><ol class="biblist">'+bibliography.slice(1).map((b,i)=>'<li id="bib-'+(i+1)+'" class="'+(i+1===+id?'here':'')+'">'+bibCard(i+1)+'<div class="blinks mono">'+bibLinks(i+1)+'</div></li>').join('')+'</ol>')
 if(id)requestAnimationFrame(()=>$('#bib-'+id)?.scrollIntoView({block:'center'}))
}
function tipBib(el){const id=+el.dataset.bib,b=bibliography[id];$('#tip').innerHTML='<b>['+id+']</b><div class="tbib">'+bibText(id)+'</div>'+(b.role?'<div class="trole">'+citeResults(prose(b.role))+'</div>':'')+'<div class="tfoot mono">click for all references</div>';place(el,$('#tip'))}

// ───────────────────────────── Boot
function boot(){
 history.scrollRestoration='manual'
 // The original fills the window; this is the way back.
 const leave=document.createElement('button');leave.id='leave';leave.type='button';leave.hidden=true;leave.textContent='Close';leave.onclick=()=>toggleOriginal(false);document.body.append(leave)
 buildPaper();buildCover()
 for(let i=1;i<chapters.length;i++)buildScene(i)
 buildSpine()
 const start=Math.min(chapters.length-1,Math.max(0,(parseInt(location.hash.slice(1))||1)-1))
 idx=-1;scenes.forEach(s=>s.hidden=true)
 idx=start;scenes[start].hidden=false;document.body.classList.toggle('cover',!start);seen.add(start)
 requestAnimationFrame(()=>{layoutPaper();figures[start].resize();if(start)figures[start].activate();aim(true);holdThread(250);refreshSpine()})
 document.addEventListener('click',e=>{
  const ask=e.target.closest('.ask');if(ask)return toggleAside(ask)
  const to=e.target.closest('[data-to]')
  if(to&&!e.metaKey&&!e.ctrlKey){
   e.preventDefault()
   if(to.matches('body.xray .mark'))returnToSlide(to)
   else go(+to.dataset.to)
   return
  }
  const bb=e.target.closest('[data-bib]')
  if(bb){e.preventDefault();clearTip();bibliographyOverlay(bb.dataset.bib);return}
  const c=e.target.closest('.cite')
  if(c){
   closeOverlay();hidePeek()
   const id=c.dataset.result
   if(!idx){const j=Math.max(1,reading.findIndex(s=>s.result===id));go(j);setTimeout(()=>{if(idx===j)showSecond(id)},950)}
   else showSecond(id)
   return
  }
  if(e.target.closest('#overlay')&&!e.target.closest('#sheet'))closeOverlay()
 })
 document.addEventListener('pointerover',e=>{
  if(e.pointerType==='touch')return
  const t=e.target
  if(t.closest('#peek')){clearTimeout(peekTimer);return}
  const sym=t.closest('.sym');if(sym)return lightSymbol(sym)
  const term=t.closest('.term');if(term){const g=gloss.get(term.dataset.word);return tip(term,g.name,g.meaning)}
  const bb=t.closest('[data-bib]');if(bb)return tipBib(bb)
  const c=t.closest('.cite');if(c)return showPeek(c)
  const tk=t.closest('[data-tip]');if(tk)return tip(tk,tk.dataset.tipTitle,tk.dataset.tip)
 })
 document.addEventListener('pointerout',e=>{
  const t=e.target
  if(t.closest('.sym')&&!e.relatedTarget?.closest?.('.sym'))unlight()
  if(t.closest('.term,[data-tip],[data-bib]'))clearTip()
  if(t.closest('.cite,#peek')&&!e.relatedTarget?.closest?.('.cite,#peek'))peekTimer=setTimeout(hidePeek,260)
 })
 document.addEventListener('focusin',e=>{const t=e.target;if(t.matches('.term')){const g=gloss.get(t.dataset.word);tip(t,g.name,g.meaning)}else if(t.matches('[data-bib]'))tipBib(t);else if(t.matches('.cite'))showPeek(t)})
 document.addEventListener('focusout',()=>{clearTip()})
 $('#stage').addEventListener('scroll',()=>{clearTip();hidePeek()})
 $('#stage').addEventListener('wheel',onWheel,{passive:false})
 let touchY=null
 $('#stage').addEventListener('touchstart',e=>{if(!idx)touchY=e.touches[0].clientY},{passive:true})
 $('#stage').addEventListener('touchmove',e=>{if(idx||touchY==null)return;const y=e.touches[0].clientY;setCover(coverGoal+(touchY-y)/500);touchY=y},{passive:true})
 $('#b-terms').onclick=glossary;$('#b-deps').hidden=!hasGraph;$('#b-deps').onclick=dependenciesOverlay;$('#b-refs').onclick=()=>bibliographyOverlay();$('#b-original').onclick=()=>toggleOriginal()
 addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,textarea'))return
  const k=e.key
  if(!$('#overlay').hidden&&!panelFade)return
  // A key held down also waits for each scene to arrive.
  if(e.repeat&&performance.now()<Math.max(switched+HOLD,tie.hold+DRAW)&&/^(Arrow|Page| $)/.test(k)){e.preventDefault();return}
  if(k==='Escape'){if(document.body.classList.contains('xray'))toggleOriginal(false);else{hidePeek();clearTip();hideSecond();aim()}return}
  if(['ArrowRight','ArrowDown','PageDown',' '].includes(k)){if(k===' '&&e.target.matches('button'))return;e.preventDefault();next()}
  else if(['ArrowLeft','ArrowUp','PageUp'].includes(k)){e.preventDefault();prev()}
  else if(k==='o'||k==='O')toggleOriginal()
  else if(k==='g'||k==='m')outline()
  else if(k==='d')glossary()
  else if(k==='t'&&hasGraph)dependenciesOverlay()
  else if(k==='b')bibliographyOverlay()
  else if(k==='r'&&idx)figures[idx].activate(true)
  else if(k==='Home')go(0)
  else if(k==='End')go(chapters.length-1)
 })
 // A slider keeps focus after a drag; give the arrow keys back to the reader.
 document.addEventListener('pointerup',e=>{if(e.target.matches?.('input[type=range]'))setTimeout(()=>e.target.blur(),0)})
 addEventListener('hashchange',()=>{const j=(parseInt(location.hash.slice(1))||1)-1;if(j!==idx)go(j,{push:false})})
 addEventListener('resize',()=>{layoutPaper();figures[idx].resize()})
 document.fonts.ready.then(()=>{layoutPaper();figures[idx].resize()})
 new ResizeObserver(()=>{layoutPaper();figures[idx]?.resize()}).observe($('#lens'))
 new ResizeObserver(()=>figures[idx]?.resize()).observe($('#stage'))
 let last=performance.now()
 const loop=now=>{
  const dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now
  if(($('#overlay').hidden||panelFade)&&!scenes[idx].classList.contains('textonly'))figures[idx].paint(now)
  moveDesk(now,dt)
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
}
// Light up every occurrence of a symbol and say what it is.
function lightSymbol(el){
 const scene=el.closest('.scene'),s=el.dataset.s
 $$('.sym.lit').forEach(x=>x.classList.remove('lit'))
 $$('.sym',scene).filter(x=>x.dataset.s===s).forEach(x=>x.classList.add('lit'))
 if(scene.classList.contains('textonly'))return tip(el,'',el.dataset.m)
 const card=scene.querySelector('.symcard')
 card.innerHTML='<span class="glyph">'+math(s==='˙'?'\\dot{\\ }':s)+'</span><span>'+prose(el.dataset.m)+'</span>'
 card.hidden=false
 const fig=scene.querySelector('.figure').getBoundingClientRect(),r=el.getBoundingClientRect()
 card.style.left=Math.max(0,Math.min(fig.width-card.offsetWidth,r.left+r.width/2-fig.left-card.offsetWidth/2))+'px'
}
function unlight(){clearTip();$$('.sym.lit').forEach(x=>x.classList.remove('lit'));$$('.symcard').forEach(c=>c.hidden=true)}

boot()
