// The beat can follow the four hoof contacts or play an independent groove.
// Cells: 0 = rest, 1 = hit, 2 = accent. A gesture counts as a single undo.
const grooves={
  Gait:null,
  Reel:['2000001010000010','0000100000002000','0010010000100100','1010101010101011'],
  March:['2000100010001000','0000200000002011','0010001000100010','1010101010101010'],
  Skip:['2001000010010010','0000100000102000','0010001101000010','1101101011011010'],
  Custom:null
}
const gaitPattern=()=>offsets[gait].map(contact=>Array.from({length:16},(_,s)=>Number(s%8===contact)))
const clonePattern=rows=>rows.map(row=>[...row])
let beatName='Gait',pattern=gaitPattern(),customPattern=null,paint=null
const historyStack=[],lanes=[],storageKey='gait-reel-custom-1'
try{
  const saved=JSON.parse(localStorage.getItem(storageKey))
  if(Array.isArray(saved)&&saved.length===4&&saved.every(row=>Array.isArray(row)&&row.length===16&&row.every(x=>[0,1,2].includes(x))))customPattern=saved
}catch{}
function rememberCustom(){
  customPattern=clonePattern(pattern)
  try{localStorage.setItem(storageKey,JSON.stringify(customPattern))}catch{}
}
function syncBeat(){
  if(beatName==='Gait')pattern=gaitPattern()
  renderPattern()
}
function selectBeat(name){
  beatName=name
  if(name==='Custom')pattern=clonePattern(customPattern||pattern)
  else if(name!=='Gait')pattern=grooves[name].map(row=>Array.from(row,Number))
  if(name==='Custom')rememberCustom()
  syncBeat()
}
for(const name of Object.keys(grooves)){
  const b=document.createElement('button')
  b.textContent=name
  b.title=name==='Gait'?'Ритм копыт':name==='Custom'?'Мой бит':'Независимый ритм '+name
  b.onclick=()=>selectBeat(name)
  $('beats').append(b)
}
function checkpoint(){
  historyStack.push({beatName,pattern:clonePattern(pattern),custom:customPattern&&clonePattern(customPattern)})
  if(historyStack.length>60)historyStack.shift()
  beatName='Custom'
}
function commit(){
  rememberCustom();renderPattern()
}
$('undo').onclick=()=>{
  const past=historyStack.pop();if(!past)return
  beatName=past.beatName;pattern=past.pattern;customPattern=past.custom
  try{
    if(customPattern)localStorage.setItem(storageKey,JSON.stringify(customPattern))
    else localStorage.removeItem(storageKey)
  }catch{}
  syncBeat()
}
$('clear').onclick=()=>{checkpoint();pattern.forEach(row=>row.fill(0));commit()}
$('dice').onclick=()=>{
  checkpoint()
  pattern=pattern.map((row,i)=>row.map((_,s)=>{
    const anchor=i===0?s%8===0:i===1?s%8===4:i===2?s%8===2:s%4===2
    return anchor?(s<2?2:1):Number(Math.random()<(i===3?.38:.12))
  }))
  commit()
}
function setCell(cell,value){
  const {i,s}=cell.dataset
  pattern[i][s]=value
  cell.dataset.value=value
  cell.setAttribute('aria-pressed',value!==0)
}
for(let i=-1;i<4;i++){
  const lane=document.createElement('div')
  lane.className=i<0?'lane count':'lane'
  const tag=document.createElement('div')
  tag.className='tag'
  lane.append(tag)
  if(i>=0){
    tag.innerHTML='<button></button><button></button>'
    tag.firstChild.onclick=()=>editor(i)
    tag.lastChild.onclick=()=>{tracks[i].mute=!tracks[i].mute;renderPattern();updateMix()}
  }
  const cells=Array.from({length:16},(_,s)=>{
    const el=document.createElement(i<0?'span':'button')
    el.className='cell'
    if(i<0)el.textContent=String(s+1).padStart(2,'0')
    else{
      el.dataset.i=i;el.dataset.s=s
      el.setAttribute('aria-label',codes[i]+' step '+(s+1))
      el.onpointerdown=e=>{
        if(e.button!==0||paint)return
        const v=pattern[i][s]
        checkpoint()
        paint={id:e.pointerId,value:e.shiftKey?(v===2?1:2):v?0:1}
        setCell(el,paint.value);renderPattern()
      }
      el.onclick=e=>{
        if(e.detail!==0)return
        checkpoint()
        setCell(el,e.shiftKey?2:pattern[i][s]?0:1)
        commit()
      }
    }
    lane.append(el);return el
  })
  $('grid').append(lane);lanes.push({lane,tag,cells})
}
window.addEventListener('pointermove',e=>{
  if(!paint||paint.id!==e.pointerId)return
  const over=document.elementFromPoint(e.clientX,e.clientY)
  if(over?.matches('button.cell'))setCell(over,paint.value)
})
for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,e=>{
  if(paint&&(event==='blur'||paint.id===e.pointerId)){paint=null;commit()}
})
function lightStep(s){
  lanes.forEach(row=>row.cells.forEach((cell,j)=>cell.classList.toggle('lit',j===s)))
}
function renderPattern(){
  Array.from($('beats').children).forEach(b=>{
    b.classList.toggle('active',b.textContent===beatName)
    b.setAttribute('aria-pressed',b.textContent===beatName)
  })
  $('undo').disabled=!historyStack.length
  tracks.forEach((tr,i)=>{
    const {lane,tag,cells}=lanes[i+1]
    lane.classList.toggle('muted',tr.mute)
    tag.firstChild.innerHTML='<span>'+codes[i]+'</span>'+tr.type+icon('next')
    tag.firstChild.title=legs[i]+' — настройки'
    tag.lastChild.innerHTML=icon(tr.mute?'off':'speaker')
    tag.lastChild.title=tr.mute?'Включить':'Заглушить'
    cells.forEach((b,j)=>setCell(b,pattern[i][j]))
  })
}
renderPattern()
