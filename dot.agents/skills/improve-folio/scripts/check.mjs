// Usage: node check.mjs FOLIO_DIR OUT_DIR [--baseline DIR] [--size 1440x900] [--scenes 1,2] [--frames 500,2000] [--reduced]
// Scene numbers are those of the address bar: #1 is the cover, so the bar shows one less.
import {createRequire} from 'module'
import {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'fs'
import {homedir} from 'os'
import path from 'path'
import {pathToFileURL} from 'url'

const args=process.argv.slice(2),opt={},pos=[]
for(let i=0;i<args.length;i++)if(args[i]==='--reduced')opt.reduced=true;else if(args[i].startsWith('--'))opt[args[i].slice(2)]=args[++i];else pos.push(args[i])
if(pos.length<2){console.error('Usage: node check.mjs FOLIO_DIR OUT_DIR [options]');process.exit(2)}
const [dir,out]=pos.map(p=>path.resolve(p)),[width,height]=(opt.size||'1440x900').split('x').map(Number)
let problems=0
const problem=s=>{problems++;console.log('PROBLEM  '+s)}

// ── What must not change
if(opt.baseline){
 const base=path.resolve(opt.baseline),read=(d,f)=>existsSync(path.join(d,f))?readFileSync(path.join(d,f),'utf8'):null
 for(const f of ['folio.html','folio.css','folio.js'])if(read(dir,f)!==read(base,f))problem(f+' differs from the baseline')
 const load=d=>{const t=read(d,'edition.js');return t&&new Function(t+';return edition')()}
 const a=load(base),b=load(dir)
 if(a&&b){
  const same=(name,f)=>{if(JSON.stringify(f(a))!==JSON.stringify(f(b)))problem(name+' changed')}
  same('scene keys or order',e=>e.scenes.map(s=>s.key));same('groups',e=>e.groups)
  same('page anchors',e=>e.scenes.map(s=>[s.page,s.from,s.to]));same('result ids',e=>e.results.map(r=>[r.id,r.page]))
  same('references',e=>e.references)
  const cites=e=>new Set(e.scenes.flatMap(s=>[...(s.intro+s.answer).replace(/\$[^$]*\$/g,'').matchAll(/\[(\d+(?:,\s*\d+)*)/g)].flatMap(m=>m[1].split(/,\s*/))))
  const now=cites(b),lost=[...cites(a)].filter(x=>!now.has(x));if(lost.length)problem('citations no longer used: '+lost.join(', '))
 }else console.log('No edition.js to compare. Check scene order and anchors by hand.')
}

// ── Browser
let chromium
try{({chromium}=createRequire(path.join(process.cwd(),'x.js'))('playwright-core'))}catch{console.error('Install playwright-core in the current directory first.');process.exit(2)}
function browserPath(){
 for(const root of [path.join(homedir(),'Library/Caches/ms-playwright'),path.join(homedir(),'.cache/ms-playwright')]){
  if(!existsSync(root))continue
  for(const d of readdirSync(root).filter(d=>d.startsWith('chromium_headless_shell')).sort().reverse())for(const s of readdirSync(path.join(root,d)))for(const n of ['chrome-headless-shell','headless_shell']){
   const p=path.join(root,d,s,n);if(existsSync(p))return p
  }
 }
 return ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync)
}
const executablePath=browserPath()
if(!executablePath){console.error('No Chromium found. Run: npx playwright-core install chromium-headless-shell');process.exit(2)}
const browser=await chromium.launch({executablePath})
const page=await browser.newPage({viewport:{width,height},reducedMotion:opt.reduced?'reduce':'no-preference'})
let current=0
page.on('pageerror',e=>problem(`scene ${current}: ${e.message}`))
const entry=pathToFileURL(path.join(dir,'folio.html')).href
const open=async n=>{current=n;await page.goto('about:blank');await page.goto(entry+'#'+n);await page.waitForSelector('#stage .scene',{state:'attached'})}
mkdirSync(out,{recursive:true})
await open(1)
const total=await page.evaluate(()=>document.querySelectorAll('#stage .scene').length)
const list=opt.scenes?opt.scenes.split(',').map(Number):[...Array(total)].map((_,i)=>i+1)
let asked=0
const times=(opt.frames||'1200').split(',').map(Number).sort((a,b)=>a-b),shots=[]
for(const n of list){
 await open(n);let before=0
 for(const t of times){
  await page.waitForTimeout(t-before);before=t
  const name=String(n).padStart(2,'0')+(times.length>1?'-'+t:'')+'.png'
  await page.screenshot({path:path.join(out,name)});shots.push(name)
 }
 const r=await page.evaluate(()=>{
  const scene=document.querySelector('.scene:not([hidden])'),stage=document.querySelector('#stage'),box=stage.getBoundingClientRect()
  const clipped=[...scene.querySelectorAll('.katex-display .base')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&(r.right>box.right+1||r.left<box.left-1)&&!b.closest('.equation')}).length
  return {scroll:stage.scrollHeight-stage.clientHeight,clipped,tex:scene.querySelectorAll('.katex-error').length,figure:!scene.classList.contains('textonly'),bad:/NaN|undefined/.test([...scene.querySelectorAll('svg')].map(s=>s.innerHTML).join(''))}
 })
 if(r.tex)problem(`scene ${n}: ${r.tex} TeX errors`)
 if(r.clipped)problem(`scene ${n}: a displayed formula runs past the edge`)
 if(r.bad)problem(`scene ${n}: NaN or undefined in a drawing`)
 // The stages of the prelude, with the text measured against what surrounds it.
 if(n===1&&await page.evaluate(()=>!!document.querySelector('.story')))for(let stage=1;stage<=3;stage++){
  if(stage>1){
   await page.keyboard.press('ArrowRight');await page.waitForTimeout(1600)
   const name=`01-stage${stage}.png`;await page.screenshot({path:path.join(out,name)});shots.push(name)
  }
  const gap=await page.evaluate(()=>{
   const box=q=>document.querySelector(q)?.getBoundingClientRect(),on=document.querySelector('.story .on'),range=document.createRange();range.selectNodeContents(on)
   const plate=box('.plate'),output=box('.output'),cue=box('.instruction')
   if(plate)return [99,(cue.height?cue.top:plate.bottom)-range.getBoundingClientRect().bottom]
   return [on.getBoundingClientRect().top-box('.authors').bottom,(output?.height?output.top:cue.top)-range.getBoundingClientRect().bottom]
  })
  if(gap[0]<14)problem(`prelude, stage ${stage}: the text touches the authors`)
  if(gap[1]<-1)problem(`prelude, stage ${stage}: the text runs ${Math.round(-gap[1])}px into what is below it`)
 }
 // A question that opens in place.
 for(const ask of await page.$$('.scene:not([hidden]) .ask')){
  await ask.click();await page.waitForTimeout(1100);asked++
  const a=await ask.evaluate(q=>{const b=document.getElementById(q.getAttribute('aria-controls')),r=b.getBoundingClientRect(),s=document.querySelector('#stage').getBoundingClientRect(),t=b.firstElementChild;return {shown:r.height>10&&r.top<s.bottom&&r.bottom>s.top,wide:t.scrollWidth>t.clientWidth+2}})
  if(!a.shown)problem(`scene ${n}: the question does not open`)
  if(a.wide)problem(`scene ${n}: the answer to the question runs past the edge`)
  const name=String(n).padStart(2,'0')+'-open.png';await page.screenshot({path:path.join(out,name)});if(!shots.includes(name))shots.push(name)
 }
 console.log(`scene ${String(n).padStart(2)}  ${r.figure?'figure':'text  '}${r.scroll>0?`  scrolls by ${r.scroll}px`:''}`)
}

// ── Questions and the original view
const planned=await page.evaluate(()=>typeof edition==='undefined'?0:edition.scenes.filter(s=>s.aside).length)
if(!opt.scenes&&asked<planned)problem(`${planned-asked} questions never appear; check their \`after\``)
if(!opt.scenes&&asked>Math.max(3,Math.ceil((total-1)*.6)))problem(`${asked} questions in ${total-1} scenes is too many; keep the best half`)
await open(Math.min(2,total));await page.waitForTimeout(700)
if(await page.evaluate(()=>!!document.querySelector('#leave')))for(const way of ['Close','Escape']){
 await page.click('#b-original');await page.waitForTimeout(800)
 if(await page.evaluate(()=>['#top','#spine'].some(q=>getComputedStyle(document.querySelector(q)).visibility!=='hidden')))problem('Original still shows the bars')
 if(way==='Close')await page.click('#leave');else await page.keyboard.press('Escape')
 await page.waitForTimeout(800)
 if(await page.evaluate(()=>document.body.classList.contains('xray')))problem(way+' does not leave the original')
}else console.log('Older reader: the Original view has no Close button. See “Update an older reader first”.')

// ── Contact sheets, six screenshots each
const sheetPage=await browser.newPage({viewport:{width:width>800?2000:1980,height:600}}),cols=width>800?2:6
for(let i=0,k=1;i<shots.length;i+=6,k++){
 const html=path.join(out,'sheet.html')
 writeFileSync(html,`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;background:#444">`+shots.slice(i,i+6).map(f=>`<img src="${f}" style="width:100%">`).join(''))
 await sheetPage.goto(pathToFileURL(html).href);await sheetPage.waitForTimeout(200)
 await sheetPage.screenshot({path:path.join(out,`sheet-${k}.png`),fullPage:true})
}
await browser.close()
console.log(`${list.length} scenes at ${width}x${height}, ${problems} problems. Contact sheets: ${out}/sheet-*.png`)
process.exit(problems?1:0)
