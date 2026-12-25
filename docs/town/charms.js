import { T, PI, TAU, group, ball, ring, wire, mesh, bake, dispose, clamp } from './primitives.js'
import { validVolume } from './maker-model.js'

const rad = PI/180
// Closed contours and ellipsoids share the same sketch coordinate system. No code,
// texture references or executable graphics from the network enter the renderer.
function layerMesh(p, d, fine) {
  const [z, t, rx, ry, taper, bend] = d
  let geo
  if (p.length === 6) {
    const n = fine ? 28 : Math.max(p[3],p[4]) > 9 ? 14 : 8
    geo = new T.SphereGeometry(1, n, Math.ceil(n*.68)).scale(p[3],p[4],t)
  } else {
    const shape = new T.Shape()
    const pts = []
    for (let i=6; i<p.length; i+=2) pts.push([p[i]*p[3]/100,-p[i+1]*p[4]/100])
    // Round each corner of the silhouette without inventing control points outside it.
    const mid = (a,b) => [(a[0]+b[0])/2,(a[1]+b[1])/2]
    shape.moveTo(...mid(pts.at(-1),pts[0]))
    pts.forEach((v,i) => shape.quadraticCurveTo(...v,...mid(v,pts[(i+1)%pts.length])))
    shape.closePath()
    const rim = Math.min(t*.67,p[3]*.17,p[4]*.17,4)
    geo = new T.ExtrudeGeometry(shape, {
      depth: (t-rim)*2, bevelSize: rim*.57, bevelThickness: rim,
      bevelSegments: fine ? 5 : 2, curveSegments: fine ? 5 : 2
    }).translate(0,0,-(t-rim))
  }
  if (taper || bend) {
    const v = geo.attributes.position
    for (let i=0; i<v.count; i++) {
      const f = clamp(v.getY(i)/p[4],-1,1)
      v.setX(i,v.getX(i)*(1+taper*f*.01)+bend*p[3]*f*f*.01)
      v.setZ(i,v.getZ(i)*(1+taper*f*.006))
    }
    geo.computeVertexNormals()
  }
  geo.rotateX(rx*rad).rotateY(ry*rad).rotateZ(-p[5]*rad)
  geo.translate(p[1]-50,50-p[2],z)
  geo.computeBoundingBox()
  return geo
}
// The last millimetres of a mark should follow the cheek. Bend thin pieces
// around the nearest supporting ellipsoid, so a side view never shows flat
// stickers balanced on their centres. Large sculpted parts keep the AI profile.
function conform(geo,work,i,profile) {
  const p=work.parts[i], [z,t]=profile[i]
  if(t>3.2 || Math.max(p[3],p[4])>12) return
  let best, error=Infinity
  for(let j=0;j<i;j++) {
    const base=work.parts[j], [cz,r]=profile[j]
    if(base.length!==6||r<t*1.21||base[3]<p[3]*1.19||base[4]<p[4]*1.19) continue
    const a=base[5]*rad, c=Math.cos(a), s=Math.sin(a)
    const height=(x,y)=>{
      const u=((x-base[1])*c+(y-base[2])*s)/base[3]
      const v=((y-base[2])*c-(x-base[1])*s)/base[4]
      return cz+r*Math.sqrt(Math.max(.014,1-u*u-v*v))
    }
    const h=height(p[1],p[2])
    if(h<cz+r*.3||Math.abs(h-z)>Math.max(3,t*1.7)||Math.abs(h-z)>=error)continue
    error=Math.abs(h-z)
    best=height
  }
  if(!best)return
  const v=geo.attributes.position
  const center=best(p[1],p[2])
  for(let j=0;j<v.count;j++){
    const goal=best(v.getX(j)+50,50-v.getY(j))
    const delta=clamp(goal-center,-t*3.6,t*3.6)+clamp(center-z,-t*.56,t*.54)+t*.12
    v.setZ(j,v.getZ(j)+delta)
  }
  geo.computeVertexNormals()
  geo.computeBoundingBox()
}

// Two matching paws or feet straddling a concave shape land at the same depth.
// Keep pronounced asymmetry when the drawing has deliberately different shapes.
function pairedDepth(work) {
  const out=work.depth.map(d=>d.slice())
  for(let i=1;i<out.length;i++) {
    const p=work.parts[i], q=work.parts[i-1]
    if(p.length!==6||q.length!==6||p[0]!==q[0]||Math.abs(p[1]-q[1])<4||
        Math.abs(p[1]+q[1]-100)>2||Math.abs(p[2]-q[2])>.6||Math.abs(p[3]-q[3])>.6||
        Math.abs(p[4]-q[4])>.6||Math.abs(out[i][1]-out[i-1][1])>1.4)continue
    out[i-1][0]=out[i][0]=Math.max(out[i][0],out[i-1][0])
  }
  return out
}
const porcelain = new T.MeshLambertMaterial({vertexColors:true})
porcelain.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 N = normalize(normal);
    vec3 H = normalize(vec3(-.28,.45,1.0));
    float spec = max(0.,dot(N,H));
    float edge = pow(1.0-abs(N.z),3.0);
    outgoingLight *= .975-.084*edge;
    outgoingLight += vec3(.09,.079,.064)*pow(spec,13.0)+vec3(.22,.19,.17)*pow(spec,85.0);
    #include <opaque_fragment>
  `)
}
const brassFinish = new T.MeshLambertMaterial({vertexColors:true})
brassFinish.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 N = normalize(normal);
    float bounce = .25+.75*pow(.5+.5*sin(N.y*8.0+N.x*2.0+N.z),1.7);
    outgoingLight *= bounce+.24;
    outgoingLight += vec3(1.,.88,.56)*pow(bounce,11.)*.66;
    #include <opaque_fragment>
  `)
}
// Top of the split ring at y=0. Width or height of the pendant (without ring) is one unit.
export function charm(parent, work, fine = false) {
  const anchor = group(parent)
  if (!validVolume(work?.parts, work?.depth)) return anchor
  const pendant=group(anchor), body=group(pendant)
  const profile=pairedDepth(work)
  let x0=Infinity, y0=Infinity, z0=Infinity, x1=-Infinity, y1=-Infinity, z1=-Infinity
  let top
  work.parts.forEach((p,i) => {
    const g = layerMesh(p,profile[i],fine)
    conform(g,work,i,profile)
    const { min, max } = g.boundingBox
    if (!Number.isFinite(min.x + min.y + min.z + max.x + max.y + max.z)) { g.dispose(); return }
    if(max.y > y1) top = g
    x0=Math.min(x0,min.x); x1=Math.max(x1,max.x)
    y0=Math.min(y0,min.y); y1=Math.max(y1,max.y)
    z0=Math.min(z0,min.z); z1=Math.max(z1,max.z)
    mesh(body,g,p[0])
  })
  if (!top) return anchor
  const size = Math.max(x1-x0, y1-y0, z1-z0, 1)
  const cx=(x0+x1)/2, cz=(z0+z1)/2
  body.scale.setScalar(1/size)
  body.position.set(-cx/size,-.46-y1/size,-cz/size)
  const pin=group(anchor)
  const brass=0xffad34
  ring(pin,brass,0,-.148,0,.123,.025,false,fine?48:20)
  ring(pin,0xffdc75,0,-.149,.015,.119,.011,false,fine?36:18)
  ring(pin,brass,0,-.308,0,.061,.019,false,16).rotation.y=1.14
  const peaks=[]
  // Pick a strong attachment, skipping tiny decorations unless they are the only tip.
  for(const child of body.children) {
    const g=child.geometry, v=g.attributes.position
    const b=g.boundingBox
    if(b.max.y<y1-size*.19||b.max.y-b.min.y<size*.083)continue
    let cost=Infinity,tip
    for(let i=0;i<v.count;i++) {
      const x=(v.getX(i)-cx)/size, y=(v.getY(i)-y1)/size, z=(v.getZ(i)-cz)/size
      const score=Math.abs(x)*.53-y+Math.abs(z)*.14
      if(score<cost){cost=score;tip={x,y:y-.475,z,cost}}
    }
    if(tip)peaks.push(tip)
  }
  peaks.sort((a,b)=>a.cost-b.cost)
  const first=peaks[0]||{x:0,y:-.47,z:0}
  const opposite=peaks.find(p=>first.x*p.x<0&&Math.abs(first.x+p.x)<.104&&Math.abs(first.y-p.y)<.086)
  const pair=opposite&&Math.abs(first.x)>.059
  const joins=pair?[first,opposite]:[first]
  for(const end of joins){
    const {x,y,z}=end
    const dist=Math.hypot(x,y+.355,z)
    const n=fine?Math.max(2,Math.ceil(dist/.056)):0
    if(n) {
      const axis=new T.Vector3(x,y+.355,z).normalize()
      const q=pin.quaternion.clone().setFromUnitVectors(new T.Vector3(0,-1,0),axis)
      for(let i=0;i<n;i++){
        const f=(i+.5)/n
        const link=ring(pin,brass,x*f,-.355+(y+.355)*f,z*f,.022,.009,false,12)
        link.scale.y=dist/n/.044*1.39
        link.quaternion.copy(q)
        link.rotateY(i%2?1.08:-.12)
      }
    } else {
      wire(pin,brass,[[0,-.352,0],[x*.5,(y-.352)*.5,z*.5],[x,y,z]],.016,5)
    }
    ball(pin,brass,x,y+.011,z,.034,.037,.034)
  }
  if(fine){bake(pendant,porcelain);bake(pin,brassFinish);return anchor}
  return bake(anchor)
}

function paint(c, p) {
  const [color,x,y,a,b,angle] = p
  c.save()
  c.translate(x,y)
  c.rotate(angle*rad)
  c.beginPath()
  if (p.length===6) c.ellipse(0,0,a,b,0,0,TAU)
  else {
    let prev=p.length-2
    for(let i=6;i<p.length;i+=2) {
      const xx=(p[prev]+p[i])*a/200, yy=(p[prev+1]+p[i+1])*b/200
      if(i===6) c.moveTo(xx,yy)
      else c.quadraticCurveTo(p[prev]*a/100,p[prev+1]*b/100,xx,yy)
      prev=i
    }
    c.quadraticCurveTo(p[prev]*a/100,p[prev+1]*b/100,(p[prev]+p[6])*a/200,(p[prev+1]+p[7])*b/200)
    c.closePath()
  }
  c.fillStyle=color
  c.shadowBlur=1.5
  c.shadowOffsetY=1.1
  c.shadowColor='rgba(81,44,18,.16)'
  c.fill()
  c.shadowColor='transparent'
  c.strokeStyle='rgba(116,58,32,.18)'
  c.lineWidth=.7
  c.stroke()
  c.clip()
  const shine=c.createRadialGradient(-a*.29,-b*.54,0,0,0,Math.max(a,b)*1.23)
  shine.addColorStop(0,'rgba(255,255,243,.33)')
  shine.addColorStop(.62,'rgba(255,251,242,0)')
  shine.addColorStop(1,'rgba(141,62,42,.21)')
  c.fillStyle=shine
  c.fillRect(-a*2,-b*2,4*a,4*b)
  c.restore()
}
export function drawSketch(canvas, work) {
  const c=canvas.getContext('2d'), s=canvas.width
  c.clearRect(0,0,s,s)
  c.save()
  c.scale(s/112,s/112)
  c.translate(6,6)
  for(const p of work.parts) paint(c,p)
  c.restore()
}

// A single reusable preview context for every shelf and collection entry.
let renderer
export function showTurntable(canvas, work) {
  try {
    if (!renderer || renderer.getContext().isContextLost()) {
      renderer?.dispose()
      renderer = new T.WebGLRenderer({ alpha:true, antialias:true, powerPreference:'low-power' })
      renderer.setSize(522,522,false)
    }
  } catch {
    drawSketch(canvas,work)
    canvas.setAttribute('aria-label','下絵を表示中。3D表示を再開するには、もう一度開いてね。')
    return () => {}
  }
  const camera = new T.OrthographicCamera(-.865,.865,.865,-.865,.01,20)
  camera.position.set(0,.08,6)
  camera.lookAt(0,0,0)
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xfffbff,0xffded4,1.64))
  const key = new T.DirectionalLight(0xfff7ee,1.81)
  key.position.set(-3,5,4)
  scene.add(key)
  const rim = new T.DirectionalLight(0xffebcf,1.22)
  rim.position.set(2,3,-4)
  scene.add(rim)
  const axis = group(scene)
  const object=charm(axis,work,true)
  object.position.y=.72
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let id, drag, spin=-.17, tilt=0, last=0, pause=0
  const ctx=canvas.getContext('2d')
  function draw(t) {
    if (!canvas.isConnected) return
    id=requestAnimationFrame(draw)
    if (t-last<32 && !drag) return
    if(!drag && !reduced && t>pause) spin+=Math.min(t-last,50)*.00041
    last=t
    axis.rotation.set(tilt,spin,0,'YXZ')
    renderer.render(scene,camera)
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(renderer.domElement,0,0,canvas.width,canvas.height)
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    drag=[e.clientX,e.clientY,spin,tilt]
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    spin=drag[2]+(e.clientX-drag[0])*.021
    tilt=clamp(drag[3]+(e.clientY-drag[1])*.014,-1.23,1.23)
  }
  canvas.onlostpointercapture=()=>{ drag=null; pause=performance.now()+2400 }
  canvas.onkeydown=e=>{
    if(e.key==='ArrowLeft' || e.key==='ArrowRight') { spin+=e.key==='ArrowLeft'?-.27:.27; pause=performance.now()+2400; e.preventDefault() }
  }
  id=requestAnimationFrame(draw)
  return () => { cancelAnimationFrame(id); dispose(axis) }
}
