const clipped=(v,lo,hi)=>Math.min(hi,Math.max(lo,v))
const tenth=n=>Math.round(n*10)/10
// Only the first drawing uses these hints. The artist specifies every layer,
// its outline and its coordinates. Resolve overlaps before the player reviews
// it. Later requests only touch the layers explicitly selected for revision.
export const roles=new Set('base body head back ear inner eye glint nose cheek mouth paw foot held trim detail'.split(' '))

// A small ornament near the tip of a curved support needs material behind it.
// Move only a newly drawn trim inside the silhouette, leaving the accepted art alone.
export function seatTrim(p, parts) {
  const size=Math.max(p[3],p[4])
  if(size>7.5)return
  let best
  for(const q of parts) {
    if(!q||q===p||q.length!==6||Math.max(q[3],q[4])<size*1.9||Math.min(q[3],q[4])<size*1.3)continue
    const a=q[5]*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
    const x=p[1]-q[1],y=p[2]-q[2]
    const u=(x*c+y*s)/q[3],v=(y*c-x*s)/q[4],r=Math.hypot(u,v)
    if(r<.70)return
    const k=.7/r
    const dx=q[3]*u*k,dy=q[4]*v*k
    const distance=Math.hypot(x*(1-k),y*(1-k))
    if(distance>Math.min(10,Math.max(7,size*2.35))||best&&distance>=best.distance)continue
    best={distance,x:q[1]+dx*c-dy*s,y:q[2]+dx*s+dy*c}
  }
  if(best){
    p[1]=tenth(best.x)
    p[2]=tenth(best.y)
  }
}

// A drawing can miss a role tag. Use the artist's own silhouettes to recognise
// a pair of hands and a prop only in a requested hugging pose.
function huggingPose(layers,codeOf,theme) {
  if(!/抱|だっこ|ぎゅ|かかえ|ハグ|握|持って|持った|持つ|hold|hug/i.test(theme))return
  const kind= /三日月|お月|月を|クレセント|moon/i.test(theme)?'moon':
    /ハート|heart/i.test(theme)?'heart':/星を|お星|star/i.test(theme)?'star':''
  const known=layers.find(v=>v.role==='held')
  if(!known&&!kind)return
  const pieces=layers.filter(o=>codeOf(o.p)===kind&&o.p[3]>7&&o.p[4]>7)
  const target=known||pieces.sort((a,b)=>b.p[3]-a.p[3])[0]
  if(!target)return
  const ovals=layers.filter(({p})=>p.length===6&&p[3]>12&&p[4]>11&&p[3]>=p[4]*.79)
  const head=layers.find(o=>o.role==='head')||ovals.find(({p})=>p[2]>28&&p[2]<57&&Math.abs(p[1]-50)<13)
  if(!head)return
  const [,x,y,w,h]=head.p
  const body=layers.find(o=>o.role==='body')||ovals.find(o=>o!==head&&o.p[2]>y+h*.31)
  if(!body||target===head||target===body)return
  head.role='head'
  body.role='body'
  target.role='held'
  if(layers.filter(o=>o.role==='paw').length!==2){
    const few=layers.filter(o=>o!==target&&!['eye','mouth','cheek','foot'].includes(o.role)&&
      o.p.length===6&&o.p[3]>=w*.147&&o.p[3]<w*.445&&o.p[4]>=h*.129&&o.p[4]<h*.5&&
      o.p[2]>y+h*.4&&o.p[2]<body.p[2]+body.p[4]*.56)
    const pair=[-1,1].map(d=>few.find(o=>(o.p[1]-x)*d>0))
    if(pair.every(Boolean)){
      for(const o of layers)if(o.role==='paw')o.role='detail'
      for(const o of pair)o.role='paw'
    }
  }
  const eyeRow=layers.filter(o=>o.role==='eye')
  if(eyeRow.length===0){
    const pair=layers.filter(({p})=>codeOf(p)==='arc'&&Math.abs(p[2]-y)<h*.31&&Math.abs(p[1]-x)>w*.168)
    if(pair.length===2)for(const o of pair)o.role='eye'
  }
}

// Sample the same taper, bend and rotations used for an oval in charms.js.
// A thin ornament may be close to the edge of a leaning ear, where a rough
// flat depth estimate would put it inside the ear.
export function ovalFront(q,d,x,y) {
  const rad=Math.PI/180, a=q[5]*rad, bx=d[2]*rad, by=d[3]*rad
  const ca=Math.cos(a),sa=Math.sin(a),cx=Math.cos(bx),sx=Math.sin(bx),cy=Math.cos(by),sy=Math.sin(by)
  const tx=(x-q[1])*ca+(y-q[2])*sa,ty=(x-q[1])*sa-(y-q[2])*ca
  const inside=z=>{
    const zz=sy*tx+cy*z, fy=(cx*ty+sx*zz)/q[4]
    if(Math.abs(fy)>1)return false
    const fx=((cy*tx-sy*z)/q[3]-d[5]*fy*fy*.01)/(1+d[4]*fy*.01)
    const fz=(-sx*ty+cx*zz)/(d[1]*(1+d[4]*fy*.006))
    return fx*fx+fy*fy+fz*fz<=1
  }
  const radius=d[1]*1.11+Math.abs(sx)*q[4]+Math.abs(sy)*q[3]*1.35
  for(let step=1;step<=24;step++){
    let near=radius*(1-step/12)
    if(!inside(near))continue
    let far=near+radius/12
    for(let i=0;i<9;i++) {
      const mid=(near+far)*.5
      if(inside(mid))near=mid
      else far=mid
    }
    return d[0]+near
  }
  return -Infinity
}
export function decorationHeight(p,parts,result){
  let face=-Infinity
  for(let j=0;j<result.length;j++){
    const a=parts[j]
    if(a.length>6||Math.max(a[3],a[4])<Math.max(p[3],p[4])*1.3)continue
    for(const [u,v] of [[0,0],[0,.52],[0,-.52],[.52,0],[-.52,0]]){
      const z=ovalFront(a,result[j],p[1]+p[3]*u,p[2]+p[4]*v)
      face=Math.max(face,z)
    }
  }
  return face
}

export function compose(layers,codeOf,theme='') {
  huggingPose(layers,codeOf,theme)
  const tagged=role=>layers.filter(row=>row.role===role).map(row=>row.p)
  const faces=tagged('head'), eyes=tagged('eye')
  if(faces.length!==1||eyes.length!==2&&!tagged('held').length)return layers.map(row=>row.p)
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
  const eyeline=eyes.length===2?clipped((eyes[0][2]+eyes[1][2])/2,cy-h*.19,cy+h*.17):cy
  const halfSpace=eyes.length===2?clipped(Math.abs(eyes[1][1]-eyes[0][1])*.5,w*.283,w*.484):w*.36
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
    if(Math.abs(object[1]-cx)<w*1.55 && object[2]>eyeline-h*.16){
      const scale=Math.min(1,Math.max(.57,(floor-below)/(object[4]*2)))
      const drop=Math.max(0,below+object[4]*scale-object[2])
      const ox=object[1],mx=clipped(ox,cx-w*.285,cx+w*.285), my=object[2]
      for(const p of held){
        p[1]=mx+(p[1]-ox)*scale
        p[2]=my+drop+(p[2]-my)*scale
        p[3]*=scale;p[4]*=scale
      }
      pair(tagged('paw'),(p,d)=>{
        if(Math.abs(p[1]-mx)>w*1.14)return
        p[1]=mx+d*clipped(Math.abs(p[1]-mx),object[3]*.72,object[3]*.94)
        p[2]=object[2]+clipped(p[2]+drop-object[2],-object[4]*.16,object[4]*.31)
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

// Keep the face of a large foreground volume visible on a round body.
// Use the centre and the inner ring of its silhouette, not the outer rim,
// so the two volumes can still overlap naturally around the neck.
export function frontRelief(p,d,parts,profile) {
  let support=-Infinity
  for(let j=0;j<profile.length;j++){
    const a=parts[j]
    if(a.length!==6||Math.min(a[3],a[4])<12||Math.abs(a[1]-p[1])>Math.min(a[3],p[3])*.82)continue
    if(Math.abs(a[2]-p[2])>Math.max(a[4],p[4])*1.24)continue
    const a0=p[5]*Math.PI/180,cos=Math.cos(a0),sin=Math.sin(a0)
    for(const [u,v] of [[0,0],[.5,0],[-.5,0],[0,.55],[0,-.55],[-.42,.36],[.42,.36],[-.42,-.36],[.42,-.36]]){
      const x=p[1]+u*p[3]*cos-v*p[4]*sin
      const y=p[2]+v*p[4]*cos+u*p[3]*sin
      const h=ovalFront(a,profile[j],x,y)
      if(!Number.isFinite(h))continue
      const f=ovalFront(p,d,x,y)
      if(Number.isFinite(f))support=Math.max(support,d[0]+h-f+.68)
    }
  }
  return support
}
