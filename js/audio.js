// Decode the compact local PCM bank directly. This also works from file://.
function acousticVoice(name,volume,release){
  const urls={}
  for(const [key,base64] of Object.entries(samples[name])){
    const bytes=atob(base64)
    const buffer=Tone.getContext().rawContext.createBuffer(1,bytes.length/2,24000)
    const dest=buffer.getChannelData(0)
    for(let i=0;i<dest.length;i++){
      const n=bytes.charCodeAt(2*i)+256*bytes.charCodeAt(2*i+1)
      dest[i]=(n<32768?n:n-65536)/32768
    }
    urls[key]=new Tone.ToneAudioBuffer(buffer)
  }
  return new Tone.Sampler({urls,volume,attack:.004,release,curve:'linear'})
}
const surfaces={
  // cutoff, echo, reverb, chorus, feedback, note length, hoof pitch
  Stone:[8200,.17,.22,.07,.29,1,0],
  Metal:[12800,.31,.16,.35,.41,.83,7],
  Sand:[2100,.08,.08,.05,.16,.62,-5],
  Water:[4900,.39,.5,.15,.48,1.31,4],
  Grass:[3300,.13,.24,.31,.24,1.15,-3]
}
const instruments=['Kick','Rim','Wood','Tap','Hat','Bell','Harp','Sub']
let ready=false,master,gate,meter,filter,echo,chorus,room,returns,beat,bass,pluck,pad,leads
const hoofBuses=[]
const hz=n=>440*Math.pow(2,(n-69)/12)
const db=n=>n>0?20*Math.log10(n):-95
function initAudio(){
  if(ready)return
  const synth=(wave,vol,attack,decay,sustain,release)=>{
    const oscillator=Array.isArray(wave)?{type:'custom',partials:wave}:{type:wave}
    return new Tone.PolySynth(Tone.Synth,{
      oscillator,volume:vol,envelope:{attack,decay,sustain,release}
    })
  }
  master=new Tone.Volume(-6).toDestination()
  meter=new Tone.Waveform(512);master.connect(meter)
  gate=new Tone.Gain(1).connect(master)
  const comp=new Tone.Compressor({threshold:-14,knee:12,ratio:4,attack:.006,release:.26}).connect(gate)
  filter=new Tone.Filter(8000,'lowpass').connect(comp)
  const hall=new Tone.Gain(1)
  returns=[0,1,2].map(()=>new Tone.Volume(-16).connect(filter))
  echo=new Tone.PingPongDelay({delayTime:'8n.',feedback:.28,wet:1}).connect(returns[0])
  room=new Tone.Reverb({decay:1.28,preDelay:.025,wet:1}).connect(returns[1])
  chorus=new Tone.Chorus({frequency:.68,delayTime:4,depth:.45,wet:1}).connect(returns[2]).start()
  hall.fan(echo,room,chorus)
  function spatial(node,amount){
    node.connect(filter)
    node.connect(new Tone.Gain(amount).connect(hall))
    return node
  }
  leads=[spatial(acousticVoice('flute',-3.8,.025),.66),spatial(acousticVoice('fiddle',-4.5,.034),.67)]
  pluck=spatial(acousticVoice('harp',-5,.08),.53)
  pad=spatial(acousticVoice('fiddle',-11,.08),.66)
  bass=spatial(synth([1,.43,.22,.11,.08],-12,.008,.23,.12,.112),.09)
  beat=new Tone.MembraneSynth({pitchDecay:.025,octaves:2.7,envelope:{attack:.003,decay:.21,sustain:0,release:.09},volume:-8}).connect(filter)
  for(let i=0;i<4;i++){
    const dry=new Tone.Volume().connect(filter)
    const send=new Tone.Gain(.2).connect(hall);dry.connect(send)
    const kick=new Tone.MembraneSynth({pitchDecay:.036,octaves:4.7,envelope:{attack:.002,decay:.29,sustain:0,release:.13},volume:-5}).connect(dry)
    const wood=new Tone.MembraneSynth({pitchDecay:.008,octaves:.8,envelope:{attack:.001,decay:.08,sustain:0,release:.035},volume:-13}).connect(dry)
    const hp=new Tone.Filter(3300,'highpass').connect(dry)
    const noise=new Tone.NoiseSynth({noise:{type:'white'},envelope:{attack:.001,decay:.09,sustain:0,release:.025},volume:-16}).connect(hp)
    const bell=synth([1,.1,.4,.06,.12],-14,.003,.6,.035,.35).connect(dry)
    const sub=synth('triangle',-9,.012,.22,.08,.1).connect(dry)
    hoofBuses.push({dry,send,kick,wood,noise,bell,sub,hp})
  }
  Tone.Transport.scheduleRepeat(scheduleStep,'16n')
  ready=true
  updateMix()
}
function updateMix(){
  if(!ready)return
  if(Math.abs(Tone.Transport.bpm.value-params.Speed)>.001)Tone.Transport.bpm.value=params.Speed
  master.volume.rampTo(db(volume.value/100)-1,.03)
  const [cut,d,r,c,fb]=surfaces[surface]
  filter.frequency.rampTo(cut,.08)
  returns[0].volume.rampTo(db(d*scores[tune].delay/.23),.04)
  returns[1].volume.rampTo(db(r),.04)
  returns[2].volume.rampTo(db(c),.04)
  echo.feedback.rampTo(fb,.06)
  tracks.forEach((tr,i)=>{
    const bus=hoofBuses[i]
    bus.dry.volume.rampTo(tr.mute?-95:db(tr.Level/100),.025)
    bus.send.gain.rampTo(tr.FX/60,.035)
    bus.hp.frequency.rampTo(tr.type==='Hat'?7700:tr.type==='Tap'?4600:2100,.02)
  })
}
function hit(i,t,n,preview=false,accent=false){
  const tr=tracks[i],bus=hoofBuses[i],kind=tr.type
  const vel=preview ? .88 : params.Strength/100*(accent ? 1.18 : n%4 ? .8 : .94)
  if(!vel)return
  const p=tr.Pitch,shift=surfaces[surface][6]
  const ch=phrase(n).chord
  if(kind==='Kick'){
    bus.kick.triggerAttackRelease(hz(39-params.Weight*.095+p),.13,t,vel)
  }else if(kind==='Hat'||kind==='Tap'||kind==='Rim'){
    bus.noise.playbackRate=Math.pow(2,(p+shift)/12)
    bus.noise.triggerAttackRelease(kind==='Tap'?.024:.065,t,vel*(kind==='Tap'?.7:1))
    if(kind==='Rim')bus.wood.triggerAttackRelease(hz(58+p+shift),.064,t,vel*.76)
  }else if(kind==='Wood'){
    bus.wood.triggerAttackRelease(hz(70+p+shift),.046,t,vel)
  }else if(kind==='Sub'){
    bus.sub.triggerAttackRelease(hz(ch[0]+p),.17,t,vel)
  }else{
    bus.bell.triggerAttackRelease(hz(ch[1+(Math.floor(n/4)+i)%4]+p+(kind==='Bell'?19:12)),kind==='Bell'?.36:.13,t,vel)
  }
}
function scoreStep(t,n){
  if(!melodyOn)return
  const {s,song,bar,repeat,chord,line}=phrase(n)
  const step=15/params.Speed,amp=params.Strength/100,weight=params.Weight/100
  if(!amp)return
  const legato=Math.min(1.02,(.55+params.Stride*.0059)*Math.sqrt(surfaces[surface][5]))
  const air=params.Breath/100
  // Slight lift on the off-beat. Every phrase ends back on the grid.
  const at=t+(s%2?step*.065:0)
  const degree='lmn123456789abc'.indexOf(line[s])-3
  const first=(song.lead==='flute')!==((bar>=16)&&!repeat)
  const voice=first?leads[0]:leads[1],answer=first?leads[1]:leads[0]
  if(degree>=-3){
    let slots=1
    while(line[s+slots]==='-')slots++
    const hold=slots*step*legato
    const velocity=amp*[1,.74,.87,.77,.94,.78,.85,.77][s%8]
    const note=pitch(song,degree)
    // Grace notes and a second voice on selected beats in the repeated strain.
    const cut=(s%4===0&&slots>=2&&bar%2===0)||(s%2===0&&Math.random()<params.Freedom*.003)
    const grace=cut?Math.min(.032,step*.21):0
    if(cut)voice.triggerAttackRelease(hz(pitch(song,degree+1)),grace*.78,at,velocity*.58)
    voice.triggerAttackRelease(hz(note),Math.max(.038,hold-grace),at+grace,velocity)
    if(repeat&&(s%2===0||bar%8===7)){
      const second=(degree>=5&&s%4===0)?pitch(song,degree-2):note
      answer.triggerAttackRelease(hz(second),hold*.9,at+.006,velocity*.5)
    }
  }
  // Alternate a plucked root and fifth with short, lightly staggered strums.
  if(s%4===0){
    const root=chord[0]+(s%8===4&&chord[0]<42?7:0)
    bass.triggerAttackRelease(hz(root),step*2.7,t,amp*(.24+.56*weight))
    pluck.triggerAttackRelease(hz(root+12),step*2.4,t+.004,amp*.74)
  }else if(s%4===2){
    const pick=s%8===2?[1,2,3]:[4,3,2]
    pick.forEach((v,j)=>pluck.triggerAttackRelease(hz(chord[v]),step*(1.15+air*.45),at+.008*j,amp*(.54-.09*j)))
  }
  if(s%8===0)pad.triggerAttackRelease(hz(chord[2]),step*6.8,t,.33*amp)
  if(params.Heartbeat&&[0,3,8,11].includes(s)){
    beat.triggerAttackRelease(61,.088,t,params.Heartbeat/100*amp*(s%8?.56:1))
  }
}
function scheduleStep(t){
  if(!running)return
  const n=cursor++,id=epoch
  const breath=.5+.5*Math.cos(n*Math.PI/16)
  filter.frequency.setTargetAtTime(surfaces[surface][0]*(1-.93*breath*params.Breath/100),t,.045)
  scoreStep(t,n)
  pattern.forEach((row,i)=>{if(row[n%16]&&!tracks[i].mute)hit(i,t,n,false,row[n%16]===2)})
  Tone.Draw.schedule(()=>{
    if(id!==epoch||!running)return
    animTime=t;shown=n;lightStep(n%16)
    if(auto&&n%64===63)wander()
  },t)
}
