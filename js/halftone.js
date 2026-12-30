const halftoneFX={gridSize:5,brightness:38,contrast:0,gamma:0.6,smoothing:0,pattern:'Patterned Ordered'}
let screenMask
function buildScreen(dpr){
  const fx=halftoneFX,step=fx.gridSize
  const order=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
  screenMask=document.createElement('canvas')
  screenMask.width=canvas.width;screenMask.height=canvas.height
  const pen=screenMask.getContext('2d')
  pen.setTransform(dpr,0,0,dpr,0,0)
  pen.imageSmoothingEnabled=fx.smoothing>0
  pen.fillStyle=white
  pen.beginPath()
  // Supply tonal variation for the original flat white silhouette.
  for(let j=0;j*step<H;j++)for(let i=0;i*step<W;i++){
    const x=(i+.5)*step,y=(j+.5)*step
    const u=(x-ox)/k,v=(y-oy)/k
    const light=.18+.51*Math.exp(-((v-150)**2/34000+(u-300)**2/155000))+.07*Math.cos(u*.028+v*.016)
    const value=Math.min(1,Math.max(0,(light-.5)*(1+fx.contrast/100)+.5+fx.brightness/255))**(1/fx.gamma)
    const threshold=(order[(j%4)*4+i%4]+.5)/16
    const level=Math.floor(value*6+1-threshold)/6
    const r=step*(.14+.35*Math.sqrt(level))
    pen.moveTo(x+r,y);pen.arc(x,y,r,0,Math.PI*2)
  }
  pen.fill()
}
function applyScreen(){
  ctx.save()
  ctx.resetTransform()
  ctx.imageSmoothingEnabled=false
  ctx.globalCompositeOperation='source-in'
  ctx.drawImage(screenMask,0,0)
  ctx.restore()
}
