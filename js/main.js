const $=id=>document.getElementById(id)
const [play,stopBtn,volume,mute,dialog,content]=['play','stop','volume','mute','dialog','content'].map($)
const paths={
  play:'M6 4L20 12 6 20Z',pause:'M6 4H10V20H6ZM14 4H18V20H14Z',stop:'M5 5H19V19H5Z',
  speaker:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q26 12 19 19',
  off:'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M16 15L22 9',
  reset:'M4 10A8.3 8.3 0 1 1 5 17M4 4V10H10',close:'M4 4L20 20M4 20L20 4',
  dice:'M3 3H21V21H3ZM7 7H8V8H7ZM16 7H17V8H16ZM11.5 11.5H12.5V12.5H11.5ZM7 16H8V17H7ZM16 16H17V17H16Z',
  undo:'M9 5L3 11 9 17M4 11H15Q21 11 21 17V19',clear:'M3 6H21M6 6L7 21H17L18 6M9 6V3H15V6M10 10V17M14 10V17',
  prev:'M16 4L8 12L16 20',next:'M8 4L16 12L8 20'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path stroke="currentColor" stroke-width="1.6" fill="'+(['play','pause','stop'].includes(k)?'currentColor':'none')+'" d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon))
const names=['Walk','Trot','Canter','Gallop','Pace'],codes=['FL','FR','HL','HR']
const legs=['Левая передняя','Правая передняя','Левая задняя','Правая задняя']
const tempos=[101,124,136,157,116]
// Contact times in sixteenths for left/right forelegs and left/right hind legs.
const offsets=[[2,6,0,4],[0,4,4,0],[4,2,2,0],[4,3,1,0],[0,4,0,4]]
const defaults={Speed:124,Heartbeat:14,Breath:37,Strength:85,Stride:59,Weight:56,Freedom:15}
const params={...defaults}
const tracks=instruments.slice(0,4).map((type,i)=>({type,Pitch:0,Level:[74,62,54,51][i],FX:[6,19,24,27][i],mute:false}))
let gait=1,tune=0,surface='Stone',running=false,auto=false
let cursor=0,shown=0,animTime=null,epoch=0,previousVolume=74,starting=false,melodyOn=true
const nav=document.querySelector('nav')
const marks=[[7,12,7,12],[17,5,17,5],[6,14,9,3],[8,11,15,19],[15,15,6,6]]
names.forEach((name,i)=>{
  const btn=document.createElement('button')
  btn.innerHTML='<svg viewBox="0 0 32 20">'+marks[i].map((h,j)=>'<rect x="'+(j*8)+'" y="'+(10-h/2)+'" width="4.3" height="'+h+'" fill="currentColor"/>').join('')+'</svg>'+name
  btn.onclick=()=>choose(i)
  nav.append(btn)
})
function setAuto(on){auto=on;$('auto').setAttribute('aria-pressed',String(on))}
function choose(g,free=false){
  if(!free)setAuto(false)
  gait=g;params.Speed=tempos[g];syncBeat();refreshControls()
}
function wander(){
  choose((gait+1+Math.floor(Math.random()*4))%5,true)
  params.Freedom=20+Math.floor(Math.random()*45)
  params.Breath=20+Math.floor(Math.random()*70)
  refreshControls()
}
$('auto').onclick=()=>{setAuto(!auto);if(auto&&!running)start()}
function shiftTune(delta){
  tune=(tune+delta+scores.length)%scores.length
  $('tune').textContent=scores[tune].name
  releaseMelody()
  updateMix()
}
function releaseMelody(){
  if(ready)[...leads,pad,bass,pluck].forEach(v=>v.releaseAll())
}
$('solo').onclick=()=>{
  melodyOn=!melodyOn
  $('solo').setAttribute('aria-pressed',String(!melodyOn))
  $('solo').innerHTML=icon(melodyOn?'speaker':'off')
  $('solo').title=melodyOn?'Оставить только бит':'Вернуть мелодию'
  if(!melodyOn)releaseMelody()
}
$('prev').onclick=()=>shiftTune(-1)
$('next').onclick=()=>shiftTune(1)
function syncSlider(input){
  input.style.setProperty('--fill',100*(input.value-input.min)/((+input.max||100)-input.min)+'%')
}
function slider(parent,obj,key,min,max,callback){
  const label=document.createElement('label')
  label.className='control'
  label.innerHTML=key+'<output></output><input aria-label="'+key+'" type="range" min="'+min+'" max="'+max+'">'
  const input=label.querySelector('input')
  const sync=()=>{
    input.value=obj[key];syncSlider(input)
    label.querySelector('output').textContent=obj[key]+(key==='Speed'?' BPM':key==='Pitch'?' st':'%')
  }
  input.oninput=()=>{obj[key]=+input.value;sync();callback()}
  parent.append(label);sync();return sync
}
function refreshControls(){
  controls.forEach(f=>f());$('bpm').firstChild.textContent=params.Speed
  for(const btn of [...nav.children,...$('materials').children]){
    const active=btn.textContent===names[gait]||btn.textContent===surface
    btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',active)
  }
  updateMix()
}
function setMotion(key,value){
  params[key]=Math.max(0,Math.min(100,Math.round(value)))
  refreshControls()
}
function dial(key){
  const node=document.createElement('div')
  node.className='knob'
  const ticks=Array.from({length:29},(_,i)=>
    '<path transform="rotate('+(-138+i*276/28)+' 44 44)" d="M44 3V'+(i%7===0?10:7)+'"/>').join('')
  node.innerHTML='<div class="face" tabindex="0" role="slider" aria-label="'+key+'" aria-valuemin="0" aria-valuemax="100"><svg viewBox="0 0 88 88" aria-hidden="true"><g class="ticks" stroke-width="1.25">'+ticks+'</g><g fill="none" stroke-width="2.7" transform="rotate(132 44 44)"><circle cx="44" cy="44" r="31" pathLength="360" stroke="#484848" stroke-dasharray="276 360"/><circle class="progress" cx="44" cy="44" r="31" pathLength="360" stroke="white"/></g><path class="pointer" d="M44 0V19" stroke="white" stroke-width="3"/></svg><output></output></div><span>'+key+'</span>'
  $('ranges').append(node)
  const face=node.firstChild,bar=node.querySelector('.progress'),hand=node.querySelector('.pointer')
  const value=node.querySelector('output'),marks=node.querySelectorAll('.ticks path')
  let gesture=null
  face.onpointerdown=e=>{
    if(e.button!==0)return
    face.focus({preventScroll:true})
    face.setPointerCapture(e.pointerId)
    gesture={x:e.clientX,y:e.clientY,start:params[key]}
  }
  face.onpointermove=e=>{
    if(!gesture)return
    setMotion(key,gesture.start+((gesture.y-e.clientY)+(e.clientX-gesture.x)*.46)*(e.shiftKey?.16:.86))
  }
  face.onlostpointercapture=()=>gesture=null
  face.ondblclick=()=>setMotion(key,defaults[key])
  face.onwheel=e=>{e.preventDefault();setMotion(key,params[key]-Math.sign(e.deltaY)*(e.shiftKey?1:3))}
  face.onkeydown=e=>{
    const jump=e.shiftKey?10:1
    const values={ArrowUp:params[key]+jump,ArrowDown:params[key]-jump,ArrowRight:params[key]+jump,ArrowLeft:params[key]-jump,Home:0,End:100}
    if(Object.hasOwn(values,e.key)){e.preventDefault();setMotion(key,values[e.key])}
  }
  let last=-1
  return ()=>{
    const v=params[key];if(last===v)return
    last=v;value.textContent=v+'%'
    face.setAttribute('aria-valuenow',v)
    bar.setAttribute('stroke-dasharray',(2.76*v)+' 360')
    hand.setAttribute('transform','rotate('+(-138+v*2.76)+' 44 44)')
    marks.forEach((m,i)=>m.setAttribute('stroke',i<=v*.28?'#fff':'#555'))
  }
}
const controls=Object.keys(params).map(key=>key==='Speed'?
  slider($('ranges'),params,key,55,200,refreshControls):dial(key))

$('restore').onclick=()=>{Object.assign(params,defaults,{Speed:tempos[gait]});refreshControls()}
// Material symbols use line and dot patterns.
const materialMarks=[
  'M1 18L9 7L15 10L21 3L33 18ZM9 7L14 18M15 10L21 18M21 3L24 18',
  'M1 19L10 3M7 19L16 3M13 19L22 3M19 19L28 3M25 19L34 3',
  Array.from({length:4},(_,j)=>Array.from({length:6},(_,i)=>'M'+(1+5.6*i+2.7*(j%2))+' '+(3+5*j)+'h1.7').join('')).join(''),
  [6,12,18].map(y=>'M1 '+y+'q4 -5 8 0t8 0t8 0t8 0').join(''),
  'M2 19L5 9M6 19L4 6M10 19L15 3M14 19L13 9M17 19L23 5M21 19L20 2M25 19L27 8M29 19L33 3'
]
Object.keys(surfaces).forEach((key,i)=>{
  const b=document.createElement('button')
  b.innerHTML='<svg viewBox="0 0 35 22"><path d="'+materialMarks[i]+'" stroke="currentColor" stroke-width="1.55" fill="none"/></svg>'+key
  b.onclick=()=>{surface=key;refreshControls()};$('materials').append(b)
})
document.getElementById('closeDialog').onclick=()=>dialog.close()
function message(html){content.innerHTML=html;dialog.showModal()}
function editor(i){
  const tr=tracks[i]
  message('<h2><small>'+codes[i]+'</small>'+legs[i]+'</h2><select aria-label="Instrument">'+instruments.map(k=>'<option>'+k+'</option>').join('')+'</select>')
  const select=content.querySelector('select')
  select.value=tr.type;select.onchange=()=>{tr.type=select.value;updateMix();renderPattern()}
  for(const key of ['Pitch','Level','FX'])slider(content,tr,key,key==='Pitch'?-12:0,key==='Pitch'?12:100,updateMix)
  const actions=document.createElement('div')
  actions.className='actions';actions.innerHTML='<button class="inverse">Preview</button><button>Mute</button>'
  const [preview,silence]=actions.children
  const toggle=()=>{silence.textContent=tr.mute?'Unmute':'Mute';updateMix();renderPattern()}
  silence.onclick=()=>{tr.mute=!tr.mute;toggle()}
  preview.onclick=async()=>{
    await Tone.start();initAudio()
    if(tr.mute){tr.mute=false;toggle()}
    if(!running)gate.gain.rampTo(1,.012)
    hit(i,Tone.now()+.02,0,true)
  }
  content.append(actions);toggle()
}
$('help').onclick=()=>{
  message('<h2>GAIT</h2><p>Нажми Play. Выбери шаг (Walk), рысь (Trot), галоп (Canter), карьер (Gallop) или иноходь (Pace). Стрелки Melody переключают три мелодии. В режиме Free run аллюр меняется каждые четыре такта.</p><p>Потяни по полю с лошадью. По горизонтали меняется размах шага Stride, по вертикали — сила звука Strength. Круглые регуляторы можно тянуть вверх и вниз, крутить колёсиком или менять стрелками. Двойной щелчок возвращает исходное значение.</p><p>В Sequencer режим Gait повторяет аллюр. Reel, March и Skip играют собственный бит. Щёлкай или веди по клеткам, чтобы создать Custom. Shift и щелчок ставят акцент. Динамик рядом с Melody оставляет только бит.</p><p>Нажми на квадрат у копыта или название дорожки, чтобы поменять звук. FL и FR — передние ноги, HL и HR — задние. L — левая, R — правая.</p><p>Speed меняет темп, Heartbeat добавляет низкий пульс, Breath управляет фильтром. Strength задаёт силу звучания, Stride — длительность нот и размах ног, Weight — глубину баса, Freedom — вариативность мелодии.</p><p>Surface меняет тембр и пространственные эффекты. Пробел запускает и приостанавливает музыку. Квадрат возвращает к началу.</p><div class="actions">'+codes.map(c=>'<button>'+c+'</button>').join('')+'</div>')
  content.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{dialog.close();editor(i)})
}
dialog.onclick=e=>{
  const r=dialog.getBoundingClientRect()
  if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
}
function transport(){
  const label=running?'Pause':'Play'
  play.innerHTML=icon(label.toLowerCase())+label
  play.setAttribute('aria-label',label)
  $('status').textContent=running?'RUNNING':cursor?'PAUSED':'STANDBY'
  document.body.classList.toggle('playing',running)
}
async function start(){
  if(starting||running)return
  starting=true
  try{
    await Tone.start();initAudio()
    running=true;epoch++;transport()
    gate.gain.rampTo(1,.025)
    Tone.Transport.start(Tone.now()+.04)
  }catch(err){
    console.error(err);running=false;transport()
    message('Не удалось запустить звук. Скачай сайт и открой в Chrome или Edge.')
  }finally{starting=false}
}
function halt(reset){
  running=false;epoch++
  if(ready){
    Tone.Transport.stop()
    gate.gain.rampTo(0,.045)
    ;[...leads,pad,bass,pluck].forEach(v=>v.releaseAll())
  }
  cursor=reset||!cursor?0:shown+1;animTime=null
  if(reset){shown=0;lightStep(-1)}
  transport()
}
play.onclick=()=>running?halt(false):start()
stopBtn.onclick=()=>halt(true)
volume.oninput=()=>{syncSlider(volume);mute.innerHTML=icon(+volume.value?'speaker':'off');updateMix()}
mute.onclick=()=>{if(+volume.value){previousVolume=volume.value;volume.value=0}else volume.value=previousVolume;volume.oninput()}
document.addEventListener('keydown',e=>{
  if(dialog.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.code==='Space'){
    if(e.target.closest('.cell')&&e.target.matches(':focus-visible'))return
    e.preventDefault();play.click()
  }
  if(/^[1-5]$/.test(e.key))choose(+e.key-1)
})
refreshControls();volume.oninput();transport();shiftTune(0)
