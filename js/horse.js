const pi=Math.PI, turn=2*pi
const sin=Math.sin,cos=Math.cos
function samplePose(table,phase){
  const n=table.length-1
  let j=0
  while(j<n-1&&phase>table[j+1][0])j++
  const p=table[j],q=table[j+1],a=table[(j+n-1)%n],b=table[(j+2)%n]
  const dt=q[0]-table[j][0],u=(phase-table[j][0])/dt
  const w=u*u*(3-2*u),v=u*(u-1)
  const spanA=q[0]-a[0]+(j===0?1:0),spanB=b[0]-table[j][0]+(j+2>=n?1:0)
  return p.slice(1).map((x,i)=>{
    const k=i+1
    const l=(q[k]-a[k])*dt/spanA,r=(b[k]-x)*dt/spanB
    return x+(q[k]-x)*w+v*((u-1)*l+u*r)
  })
}
const canvas=$('horse'),ctx=canvas.getContext('2d')
const scopeCanvas=$('scope'),scopePen=scopeCanvas.getContext('2d')
const white='#f5f5f5',floorY=520
let W,H,k,ox,oy,pointer=null,points=[],lastPaint=-120,framePhase=0
function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight
  const dpr=Math.min(3,window.devicePixelRatio||1)
  canvas.width=W*dpr;canvas.height=H*dpr
  ctx.setTransform(dpr,0,0,dpr,0,0)
  k=Math.min(W/980,H/710)
  ox=W*.5-294*k;oy=H*.49-266*k;buildScreen(dpr)
}
new ResizeObserver(resize).observe(canvas)
resize()
function fill(d){ctx.fill(new Path2D(d))}
function legShape(front,[x,y,u,v,a,b,angle],bodyY){
  // Continuous outline at the elbow/stifle and a tapered cannon below the joint.
  const [hipY,chestY]=bodyY
  if(front){
    // Wide forearm flowing into a pronounced carpus.
    const length=Math.hypot(u-x,v-y)
    ctx.save();ctx.translate(x,y)
    ctx.rotate(Math.atan2(x-u,v-y))
    fill(`M-29 -10 C-36 19 -17 ${length*.53} -16 ${length-6}
      Q-17 ${length+16} 1 ${length+17}
      Q20 ${length+12} 16 ${length-13}
      C17 ${length*.61} 40 14 31 -4 Q8 -41 -29 -10`)
    ctx.restore()
    fill(`M337 ${244+chestY}
       Q331 ${265+chestY} ${x-29} ${y-3}
       Q${x-9} ${y+36} ${x+29} ${y+8}
       Q${x+50} ${y-5} 444 ${243+chestY} Z`)
  }else{
    // Round the thigh, then taper through the gaskin to the hock.
    fill(`M101 ${204+hipY}
      C93 ${242+hipY} ${x-58} ${y-24} ${x-49} ${y+2}
      C${x-46} ${y+20} ${u+3} ${v-32} ${u-16} ${v-14}
      Q${u-25} ${v-4} ${u-13} ${v+15}
      L${u+15} ${v+8}
      C${u+22} ${v-17} ${x+26} ${y+31} ${x+37} ${y+3}
      C${x+45} ${y-20} 214 ${247+hipY} 229 ${220+hipY} Z`)
  }
  ctx.save()
  const distance=Math.hypot(a-u,b-v)
  ctx.translate(u,v)
  ctx.rotate(Math.atan2(u-a,b-v))
  const mid=distance*.55
  fill(`M-15 -8 Q-20 1 -16 17 C-12 32 -11 ${mid} -13 ${distance-12}
     Q-19 ${distance+5} -6 ${distance+11} L9 ${distance+11}
     Q17 ${distance+1} 12 ${distance-13}
     C11 ${mid} 12 28 16 15 Q20 -1 14 -9 Q0 -21 -15 -8`)
  ctx.restore()
  // Keep the sole flat during stance and broaden the pastern.
  ctx.save();ctx.translate(a,b);ctx.rotate(angle*pi/180)
  fill('M-14 -4 Q-16 6 -9 13 Q-6 17 -8 22 L-9 30 Q-7 34 3 33 L34 33 Q40 33 37 28 L25 15 Q22 13 19 11 L13 -5 Q6 -16 -4 -13 Q-13 -13 -14 -4')
  ctx.restore()
  return [a+14*cos(angle*pi/180)-25*sin(angle*pi/180),b+25*cos(angle*pi/180)+14*sin(angle*pi/180)]
}
function tail(hipY,wave,speed){
  ctx.save()
  ctx.translate(127,hipY+166)
  ctx.rotate(.04+speed*.76+.105*sin(wave))
  // Delayed sweep of the long strands, anchored at the dock.
  const flick=19*sin(wave-.8)
  fill(`M9 10 C-25 -5 -74 10 -90 63 C-109 111 -87 161 ${-119+flick} 218
     C${-109+flick} 210 ${-99+flick} 201 ${-91+flick} 181
     L${-99+flick} 213 C-65 182 -55 125 -55 86 C-56 49 -20 36 8 38 Z`)
  for(let i=0;i<17;i++){
    const dx=-118+i*3.1+sin(i*12)*10+flick
    const dy=204+sin(i*4.32)*21+18*sin(i*.27+wave)
    const wind=12*sin(.6*i+wave)
    fill(`M${-75+i*1.1} 45
       C${-106+i*3+wind} 80 ${dx+33-wind} 146 ${dx} ${dy}
       C${dx+22-wind} 158 ${-136+i*4+wind} 109 ${-75+i*1.1} 45`)
  }
  ctx.restore()
}
function torso(phase,g){
  const t=phase*turn,fast=g===2||g===3
  const stride=sin(2*t-.55)
  const amp=[4,12,17,20,10][g]
  const hipY=fast?amp*cos(t-.65):amp*stride
  const chestY=fast?amp*cos(t-2.95):amp*stride+3*cos(t*2)
  const dock=[.03,.41,.69,.97,.37][g]
  tail(hipY,t,dock)
  fill(`M98 ${232+hipY}
    C92 ${195+hipY} 113 ${160+hipY} 151 ${151+hipY}
    C198 ${139+hipY} 226 ${161+hipY} 264 ${164+(hipY+chestY)*.5}
    C311 ${170+chestY} 341 ${144+chestY} 388 ${146+chestY}
    C442 ${146+chestY} 477 ${227+chestY} 448 ${276+chestY}
    C435 ${301+chestY} 410 ${319+chestY} 369 ${322+chestY}
    C311 ${327+chestY} 267 ${303+hipY*.46+chestY*.54} 232 ${284+hipY}
    C206 ${270+hipY} 180 ${295+hipY} 154 ${289+hipY}
    Q99 ${279+hipY} 98 ${232+hipY}`)
  // Neck pitch varies with the gait. The head nods independently at the poll.
  ctx.save();ctx.translate(386,202+chestY)
  const neck=[.39,-.01,.04,.16,.07][g]+.048*cos(t+(fast?.8:0))
  ctx.rotate(neck)
  fill('M-63 -32 C-4 -46 15 -82 63 -110 C104 -137 147 -154 193 -128 L171 -60 C119 -44 101 4 61 66 C33 94 -20 55 -63 -32')
  // Mane follows the crest with shorter wisps at the poll.
  for(let i=0;i<29;i++){
    const f=i/29, x=13+158*f
    const y=-52-95*f-36*sin(pi*f)+15*f*f
    const length=(14+12*sin(i*8.15)+29*dock)*(1.08-f*.48)
    const dx=x-length*.9,dy=y-length*(.31+dock*.26)+5*sin(t+i*.9)
    fill(`M${x-6} ${y+12} Q${x-8} ${y-5} ${dx} ${dy}
       C${x-15} ${dy+10*sin(t+i)} ${x+8} ${y-11} ${x+22} ${y+12} L${x} ${y+27} Z`)
  }
  ctx.translate(162,-96)
  ctx.rotate([-.14,0,.03,-.12,-.04][g]+.058*sin(t+.7))
  fill('M-52 -7 Q-39 -37 -3 -37 L9 -37 Q11 -52 5 -67 Q23 -60 24 -41 Q38 -50 49 -67 Q50 -43 37 -30 C58 -26 58 -11 67 5 C77 25 86 43 100 59 Q112 69 102 81 L97 90 Q96 101 83 100 L72 98 Q62 95 59 82 L49 72 L20 55 Q5 62 -13 54 Q-34 47 -38 28 Z')
  fill('M29 -31 Q59 -36 66 -21 L52 -25 Q66 -16 70 -1 Q50 -14 40 -12 Z')
  const mat=ctx.getTransform(),px=mat.a*43+mat.c*1+mat.e,py=mat.b*43+mat.d*1+mat.f
  ctx.restore()
  return {hipY,chestY,eye:[px*W/canvas.width,py*H/canvas.height]}
}
function horseFrame(phase,g,contacts){
  ctx.save();ctx.translate(ox,oy);ctx.scale(k,k);ctx.fillStyle=white
  const {hipY,chestY,eye}=torso(phase,g)
  for(const i of [3,1,2,0]){
    const p=(phase-contacts[i]/8+1)%1,front=i<2
    const pose=samplePose(figures[g][front?0:1],p)
    const [x,y,u,v,a,b,r]=pose
    const span=.84+params.Stride*.0027
    const center=front?372:130
    const rest=g===0?.59:g===2||g===3?.27:.382
    const planted=p<rest
    const adjusted=[x,y+(front?chestY:hipY)*.69,center+(u-center)*span,v+(front?chestY:hipY)*.3,
      center+(a-center)*span,planted?487:Math.min(b,487),planted?0:r]
    const [fx,fy]=legShape(front,adjusted,[hipY,chestY])
    points[i]=[ox+fx*k,oy+fy*k,running&&p<.09]
  }
  ctx.restore()
  return eye
}
function line(x,y,a,b,color,width=1){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath()
  ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()
}
function focus(x,y,r,active){
  ctx.lineWidth=1;ctx.strokeStyle=active?'#fff':'#999'
  ctx.strokeRect(Math.round(x-r)+.5,Math.round(y-r)+.5,2*r,2*r)
  if(active){
    ctx.fillStyle='#fff'
    for(const i of [-1,1])for(const j of [-1,1])ctx.fillRect(x+r*i-1.5,y+r*j-1.5,3,3)
  }
}
function hover(){
  if(!pointer)return -1
  let nearest=24,hit=-1
  points.forEach(([x,y],i)=>{
    const d=Math.hypot(x-pointer[0],y-pointer[1])
    if(d<nearest){nearest=d;hit=i}
  })
  return hit
}
let dragging=false
function xyPlay(e){
  pointer=[e.offsetX,e.offsetY]
  params.Stride=Math.round(Math.max(0,Math.min(1,pointer[0]/W))*100)
  params.Strength=Math.round(Math.max(0,Math.min(1,1-pointer[1]/H))*100)
  $('gesture').textContent='Stride '+params.Stride+'%  /  Strength '+params.Strength+'%'
  refreshControls()
}
canvas.title='Веди по полю, чтобы менять Stride и Strength'
canvas.onpointermove=e=>{
  pointer=[e.offsetX,e.offsetY]
  if(dragging){xyPlay(e);return}
  canvas.style.cursor=hover()>=0?'pointer':'crosshair'
}
canvas.onpointerleave=()=>pointer=null
canvas.onpointerdown=e=>{
  if(e.button!==0||dragging)return
  pointer=[e.offsetX,e.offsetY]
  const i=hover()
  if(i>=0){editor(i);return}
  canvas.setPointerCapture(e.pointerId)
  dragging=true;$('gesture').hidden=false
  xyPlay(e)
}
canvas.onlostpointercapture=()=>{dragging=false;$('gesture').hidden=true}
function guides(phase){
  const floor=oy+floorY*k
  ctx.setLineDash([4,6])
  line(W*.5,0,W*.5,H,'#414141');line(0,H*.48,W,H*.48,'#414141')
  ctx.setLineDash([])
  for(const a of [-1,1])for(const b of [-1,1]){
    const x=Math.round(W*(.5+a*.425))+.5,y=Math.round(H*(.49+b*.32))+.5
    line(x-6,y,x+6,y,'#b0b0b0');line(x,y-6,x,y+6,'#b0b0b0')
  }
  line(0,floor,W,floor,'#666')
  for(let j=0;j<W+420;j+=10){
    const x=j-phase*400
    line(x,floor,x,floor+(j%100===0?10:4),'#626262')
  }
}
function paintScope(){
  scopePen.clearRect(0,0,440,90);scopePen.beginPath()
  const data=running&&ready?meter.getValue():null
  for(let j=0;j<440;j++){
    const v=data?Math.tanh(data[j]*4):sin(j*.335)*cos(j*.03)*sin(j*pi/440)*(.64+.25*sin(j*.1))
    scopePen.lineTo(j,45+v*42)
  }
  scopePen.lineWidth=2;scopePen.strokeStyle='#eee';scopePen.stroke()
}
function draw(now=0){
  requestAnimationFrame(draw)
  if(now-lastPaint<(running?12:65))return
  lastPaint=now
  if(running&&animTime!==null){
    const f=Math.min(1,Math.max(0,(Tone.immediate()-animTime)*params.Speed/15))
    framePhase=((shown%8)+f)/8
  }else if(!cursor)framePhase=[.1,.841,.72,.865,.96][gait]
  ctx.clearRect(0,0,W,H)
  const eye=horseFrame(framePhase,gait,offsets[gait])
  applyScreen()
  ctx.save();ctx.globalCompositeOperation="destination-over";guides(framePhase);ctx.restore()
  const idx=hover()
  ctx.save()
  ctx.globalCompositeOperation='difference'
  for(let i=0;i<4;i++){
    const [x,y,hit]=points[i],selected=hit||idx===i
    const radius=Math.round(Math.min(25,Math.max(10,k*26)))
    focus(x,y,radius,selected)
    if(W>495){
      ctx.font='11px Plex,monospace';ctx.fillStyle=selected?'white':'#bbb'
      const side=i%2?-1:1
      ctx.fillText(codes[i],x+side*(radius+6)-(side<0?14:0),y-6)
    }
  }
  const [ex,ey]=eye,rad=Math.round(Math.min(23,Math.max(11,k*22)))
  focus(ex,ey,rad,true)
  line(ex-5,ey,ex+5,ey,'white');line(ex,ey-5,ex,ey+5,'white')
  ctx.restore()
  if(dragging&&pointer){
    const [x,y]=pointer
    ctx.save();ctx.globalCompositeOperation='difference';ctx.setLineDash([4,3])
    line(0,y,W,y,'white');line(x,0,x,H,'white');ctx.setLineDash([])
    focus(x,y,11,true);ctx.restore()
  }
  const [x,y]=pointer||eye
  $('xy').textContent='X '+String(Math.round(x)).padStart(3,'0')+'  ·  Y '+String(Math.round(H-y)).padStart(3,'0')
  paintScope()
}
draw()
