const clipped=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const tenth=n=>Math.round(n*10)/10
// Only the first drawing uses these hints. The artist specifies every layer,
// its outline and its coordinates. Resolve overlaps before the player reviews
// it. Later requests only touch the layers explicitly selected for revision.
export const roles=new Set('base body head back ear inner eye glint nose cheek mouth paw foot held trim detail'.split(' '))
export function compose(layers,codeOf) {
  const tagged=role=>layers.filter(row=>row.role===role).map(row=>row.p)
  const faces=tagged('head'), eyes=tagged('eye')
  if(faces.length!==1||eyes.length!==2)return layers.map(row=>row.p)
  const head=faces[0], [,cx,cy,w,h]=head
  if(w<10||h<9)return layers.map(row=>row.p)
  const pair=(parts,fn)=>{
    if(parts.length!==2)return
    parts.sort((a,b)=>a[1]-b[1])
    parts.forEach((p,i)=>fn(p,i?1:-1))
  }
  // Ensure the ear inlay cannot cover a closed eyelid or a brow.
  const ears=tagged('ear'), inside=tagged('inner')
  pair(ears,(p,d)=>{
    const x=p[1],y=p[2]
    if(y>cy+h*.22)return
    p[1]=cx+d*clipped(Math.abs(x-cx),w*.39,w*.82)
    p[2]=clipped(y,cy-h*.81-p[4]*.7,cy-h*.66)
    p[3]=Math.min(p[3],w*.45)
    const lining=inside.filter(q=>(q[1]-cx)*d>0)
    for(const q of lining) {
      q[1]=p[1]+clipped(q[1]-x,-p[3]*.18,p[3]*.18)
      q[2]=p[2]+clipped(q[2]-y,-p[4]*.12,p[4]*.12)
      q[3]=Math.min(q[3],p[3]*.71)
      q[4]=Math.min(q[4],p[4]*.8)
      q[5]=p[5]
    }
  })
  const eyeline=clipped((eyes[0][2]+eyes[1][2])/2,cy-h*.19,cy+h*.17)
  const halfSpace=clipped(Math.abs(eyes[1][1]-eyes[0][1])*.5,w*.283,w*.484)
  pair(eyes,(p,d)=>{
    const x=p[1],y=p[2]
    const arc=codeOf(p)==='arc'
    p[1]=cx+d*halfSpace
    p[2]=eyeline+clipped(y-eyeline,-h*.039,h*.039)
    p[3]=clipped(p[3],w*.071,w*(arc?.168:.127))
    p[4]=clipped(p[4],h*.04,h*(arc?.078:.158))
    for(const q of tagged('glint').filter(q=>(q[1]-cx)*d>0)) {
      q[1]=p[1]+clipped(q[1]-x,-p[3]*.49,p[3]*.49)
      q[2]=p[2]+clipped(q[2]-y,-p[4]*.46,p[4]*.46)
      q[3]=Math.min(q[3],p[3]*.37)
      q[4]=Math.min(q[4],p[4]*.37)
    }
  })
  pair(tagged('cheek'),(p,d)=>{
    p[1]=cx+d*clipped(Math.abs(p[1]-cx),halfSpace+w*.18,w*.695)
    p[2]=clipped(p[2],eyeline+h*.135,eyeline+h*.319)
    p[3]=Math.min(p[3],w*.16)
    p[4]=Math.min(p[4],h*.097)
  })
  const mouths=tagged('mouth'), noses=tagged('nose')
  for(const p of mouths.concat(noses)){
    const nose=noses.includes(p)
    p[3]=Math.min(p[3],w*(nose?.094:.146))
    p[4]=Math.min(p[4],h*(nose?.077:.085))
    p[1]=cx+clipped(p[1]-cx,-w*.099,w*.099)
    p[2]=clipped(p[2],eyeline+h*(nose?.08:noses.length?.24:.14),eyeline+h*(nose?.16:.297))
  }
  const held=tagged('held')
  if(held.length){
    const object=held.reduce((a,b)=>a[3]*a[4]>=b[3]*b[4]?a:b)
    const below=eyeline+h*.52
    const body=tagged('body')[0]
    const floor=body?Math.max(body[2]+body[4]+3,cy+h*1.68):cy+h*1.77
    if(Math.abs(object[1]-cx)<w*.89 && object[2]>eyeline-h*.16){
      const scale=Math.min(1,Math.max(.57,(floor-below)/(object[4]*2)))
      const drop=Math.max(0,below+object[4]*scale-object[2])
      const mx=object[1], my=object[2]
      for(const p of held){
        p[1]=mx+(p[1]-mx)*scale
        p[2]=my+drop+(p[2]-my)*scale
        p[3]*=scale;p[4]*=scale
      }
      pair(tagged('paw'),(p,d)=>{
        if(Math.abs(p[1]-mx)>w*1.14)return
        p[1]=mx+d*clipped(Math.abs(p[1]-mx),object[3]*.63,object[3]*.95)
        p[2]=object[2]+clipped(p[2]+drop-object[2],-object[4]*.05,object[4]*.57)
        p[3]=Math.min(p[3],object[3]*.381)
        p[4]=Math.min(p[4],object[4]*.369)
      })
    }
  }
  // Respect the painter's order for details. Move only parts intended behind
  // the face to the back, and hands in front of a held object.
  const order={back:-4,ear:-3,inner:-2,body:-1,held:1,paw:2,trim:3}
  const parts=layers.sort((a,b)=>(order[a.role]||0)-(order[b.role]||0)).map(row=>row.p)
  const x0=Math.min(...parts.map(p=>p[1]-p[3])), x1=Math.max(...parts.map(p=>p[1]+p[3]))
  const y0=Math.min(...parts.map(p=>p[2]-p[4])), y1=Math.max(...parts.map(p=>p[2]+p[4]))
  const fit=Math.min(94/(x1-x0),94/(y1-y0),1.24)
  for(const p of parts){
    p[1]=tenth(50+(p[1]-(x0+x1)/2)*fit)
    p[2]=tenth(50+(p[2]-(y0+y1)/2)*fit)
    p[3]=Math.max(.1,tenth(p[3]*fit))
    p[4]=Math.max(.1,tenth(p[4]*fit))
  }
  return parts
}
