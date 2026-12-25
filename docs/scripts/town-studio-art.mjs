// Render the magazine illustrations & shop signs from the actual game assets.
// This runs at design time, not on the player's phone.
import { chromium } from 'playwright'
import { townServer } from './town-serve.mjs'
import { townAsset } from './town-output.mjs'

const server=townServer()
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
let browser
try {
  browser=await chromium.launch({channel:process.env.TOWN_BROWSER||'chrome'})
  const page=await browser.newPage()
  await page.goto('http://127.0.0.1:'+server.address().port+'/town/town.css')
  const output=await page.evaluate(async()=>{
    const { T, group, ball, box, ring, badge, bake, dispose, cylinder, cos, sin }=await import('/town/primitives.js')
    const { makerHouse, bookCover }=await import('/town/maker-houses.js')
    const { makerCounter, roomStand }=await import('/town/maker-rooms.js')
    const { mobby }=await import('/town/mobby.js')
    const { flower }=await import('/town/architecture.js')
    const { foundingShelf }=await import('/town/maker-shelf.js')
    const { charm }=await import('/town/charms.js')
    const r = new T.WebGLRenderer({alpha:true,antialias:true})
    const n=416
    r.setSize(n*2,n*2)
    const sheet=document.createElement('canvas')
    sheet.width=n*4;sheet.height=n*3
    const ctx=sheet.getContext('2d')
    const scene=new T.Scene()
    const light=new T.DirectionalLight(0xfff2db,1.91)
    light.position.set(-5.344,7,4)
    scene.add(new T.HemisphereLight(0xfffaff,0xffd2af,1.88),light)
    const cam=new T.OrthographicCamera(-2,2,2,-2,.1,120)
    const colors=[0x63c5b9,0xee907d,0x8ea6e8,0xd1726b,0x83bc6e,0xbd95cf]
    const ivory=0xfffae6,gold=0xffc93b
    function cover(g,i) {
      const c=colors[i]
      const hero=mobby(g,{scarf:c,hatStyle:['detective','flower','detective','beret','leaf','moon'][i]})
      hero.root.rotation.y=i%2?-.24:.19
      hero.animate(2,.02,false,i%2?'wave':'listen')
      if(i===0) {
        for(const d of [-1,1]) {
          const p=bookCover(g,d+1,.406*d,.526,.727,2.15)
          p.rotation.set(-.415,.34*d,0)
        }
        box(g,gold,0,.514,.882,.092,1.073,.1,.031).rotation.x=-.415
      } else if(i===1) {
        for(let j=0;j<9;j++){
          const a=j*.697
          flower(g,1.32*sin(a),1.16+1.25*cos(a),j>2&&j<7?.655:-.335,[0xff907e,0xf9d34d,ivory][j%3],.302)
        }
      } else if(i===2) {
        for(let j=-3;j<=3;j++) ball(g,ivory,j*.38,0,.19,.46,j%2?.213:.345,.464,14)
        badge(g,gold,'moon',1.095,1.812,-.37,.688)
        for(let j=0;j<5;j++) badge(g,gold,'star',j%2?1.211:-1.17,2.412-.438*j,.091,.176)
      } else if(i===3) {
        const piece=charm(g,foundingShelf[8],true)
        piece.position.set(.031,1.461,1.021);piece.scale.setScalar(1.21);piece.rotation.x=-.343
        cylinder(g,ivory,.029,.045,1.195,.986,.08,1.098,38)
      } else if (i===4) {
        const camera=charm(g,foundingShelf[30],true)
        camera.position.set(-.19,1.438,.899);camera.scale.setScalar(1.229)
        for(const d of [-1,1]) for(let j=0;j<2;j++){
          cylinder(g,0x975a3f,d*(1.2+j*.44),.574-j*.231,-.407,.084,1.08,.084)
          ball(g,j?0xb3cf59:0x8abf62,d*(1.2+j*.44),1.276-j*.491,-.358,.468,.692,.486)
        }
      } else {
        const p=group(g,0,.234,.117)
        p.rotation.z=-.206
        ring(p,0x62c5b2,0,0,0,1.052,.214,true).scale.set(1.22,.85,.89)
        for(let j=0;j<12;j++) {
          const a=j*Math.PI/6
          ball(p,j%2?ivory:0x85dbdd,sin(a)*1.259,0,cos(a)*.931,.238,.212,.207)
        }
        for(let j=0;j<7;j++) ball(g,0xa1dcfc,(j%2===0?1:-1)*(1.071+.18*(j%3)),.725+j*.219,-.596,j%3===0?.191:.108)
      }
      bake(g)
    }
    for(let i=0;i<12;i++){
      const g=group(scene)
      if(i<6) cover(g,i)
      if(i===6||i===7) makerHouse(g,i===6?'atelier':'press')
      if(i===8) roomStand(g,'realbox',{studio:{works:[],boxed:[]}})
      if(i===9) makerCounter(g,'shelf')
      if(i>=10) {
        const books=i===11
        mobby(g,{id:books?'quill':'button',hatStyle:books?'beret':'flower',fur:books?0x91cee3:0xffb38c,accent:books?0x544c75:0xf67c74,scarf:books?gold:0x44ada2})
      }
      g.updateMatrixWorld()
      const empty=new T.BufferGeometry()
      empty.computeBoundingBox()
      const b=empty.boundingBox
      g.traverse(o=>{
        if(!o.isMesh || o.isSprite || o.material.transparent && !o.material.userData.own){ if(o.material?.transparent)o.visible=false;return }
        o.geometry.computeBoundingBox()
        b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))
      })
      const center=b.getCenter(new T.Vector3()), dims=b.getSize(new T.Vector3())
      cam.zoom=4/(Math.max(dims.x,dims.y,dims.z)*1.15)
      cam.position.copy(center).add(new T.Vector3(i<6?0:2.23,i<6?2.9:5.758,13))
      cam.lookAt(center)
      cam.updateProjectionMatrix()
      r.render(scene,cam)
      ctx.drawImage(r.domElement,(i%4)*n,Math.floor(i/4)*n,n,n)
      dispose(g)
    }
    r.dispose()
    return sheet.toDataURL('image/webp',.921).split(',')[1]
  })
  await townAsset('studio.webp',Buffer.from(output,'base64'))
} finally {
  await browser?.close()
  server.close()
}
