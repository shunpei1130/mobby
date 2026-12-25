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
    sheet.width=n*4;sheet.height=n*4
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
    // Page two is an investigation. Page three is a small experiment, a
    // field trip or a letter home. Give the editor a different pose in each.
    function editorial(g,i) {
      const hero=mobby(g,{scarf:[0x68beb7,0xf28d7e,0xa298f6,0x87b955][i-12],
        hatStyle:['detective','beret','leaf','flower'][i-12]})
      hero.root.rotation.y=i===12?-.196:.176
      hero.animate(1.88,.01,false,i%2?'wave':'listen')
      if(i===12){
        const glass=group(g,-.66,1.288,1.056)
        glass.rotation.z=-.545
        ring(glass,0x975636,0,0,0,.481,.071,false,34)
        ring(glass,gold,0,0,.056,.477,.043,false,40)
        cylinder(glass,0x8b5735,0,-.887,0,.104,.74,.092,14)
        cylinder(glass,gold,0,-.609,0,.118,.205,.121,14)
        for(let j=0;j<5;j++)ball(glass,ivory,-.304+j*.041,.174+j*.038,.094,.044)
        for(const x of [1.062,1.44])badge(g,gold,'star',x,x+.476,.122,x<1.1?.203:.128)
      }else if(i===13){
        const p=group(g,0,.28,.947)
        p.rotation.x=-.581
        box(p,0x51b3a8,0,0,0,1.586,1.051,.149,.07)
        box(p,ivory,0,.014,.065,1.461,.946,.071,.033)
        for(let x=-3;x<=3;x++)ring(p,0xad7341,x*.181,.469,.08,.089,.023,true)
        for(let j=0;j<3;j++)box(p,0xcb9898,-.123,.166-.153*j,.112,.779,.049,.019)
        const pen=group(g,.854,.649,1.06)
        pen.rotation.z=-.502
        cylinder(pen,gold,0,0,0,.103,1.367,.1)
        cylinder(pen,0xeb947f,0,.73,0,.104,.171,.103)
        cylinder(pen,ivory,0,-.803,0,.015,.26,.105)
        badge(g,0xf48484,'heart',-1.133,1.75,.067,.245)
      }else if(i===14){
        const letter=charm(g,foundingShelf[20],true)
        letter.position.set(.226,1.546,.976)
        letter.scale.setScalar(1.18)
        letter.rotation.z=-.18
        for(const d of [-1,1])for(let j=0;j<3;j++)
          badge(g,j===0?0xf59290:gold,j===0?'heart':'star',d*(1.25-.12*j),.65+j*.77,0,.19-j*.014)
      }else {
        const cup=group(g,-.568,.42,.936)
        cylinder(cup,0xe37e7e,0,0,0,.319,.711,.551,24)
        cylinder(cup,0x936349,0,.358,0,.473,.015,.49,24)
        ring(cup,ivory,0,.364,0,.501,.041,true,26)
        ring(cup,0xed8e84,-.486,.022,0,.226,.073)
        badge(cup,ivory,'heart',0,.044,.483,.147)
        for(const d of [-1,1])flower(g,1.161*d,.358,.817,0xff9e89,.356)
      }
      bake(g)
    }
    for(let i=0;i<16;i++){
      const g=group(scene)
      if(i<6) cover(g,i)
      if(i===6||i===7) makerHouse(g,i===6?'atelier':'press')
      if(i===8) roomStand(g,'realbox',{studio:{works:[],boxed:[]}})
      if(i===9) makerCounter(g,'shelf')
      if(i>=12) editorial(g,i)
      else if(i>=10) {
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
      cam.position.copy(center).add(new T.Vector3(i<6||i>=12?0:2.23,i<6||i>=12?2.9:5.758,13))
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
