import { T, PI, TAU, cos, sin, group, ball, box, wire, ring, shade, badge, mesh, bloom, bake } from './primitives.js'
import { flower } from './architecture.js'
import { charm } from './charms.js'
import { foundingShelf } from './maker-shelf.js'

const wood=0xb76940, dark=0x89422f, toast=0xe8a063, cream=0xffe8b2, milk=0xfff6dd,
  gold=0xffbd36, mint=0x6cd1b0, rose=0xf87470, blue=0x9d9eee
const covers=[0x79c6e7,0xff9e92,0x625eb5,0xfad567,0x5abaa5,0xb986bd]

// A little open shopfront. The warm room behind the hinged door is modelled as
// a shallow diorama so it still has parallax when the player walks past it.
function door(p) {
  const d=group(p,.49,.035,1.025)
  box(d,cream,0,.081,.14,.94,.156,.68,.064)
  box(d,dark,0,.62,0,.827,1.09,.128)
  ball(d,dark,0,1.121,0,.413,.411,.085,20)
  box(d,0xffbd51,0,.65,.046,.684,1.032,.089)
  ball(d,0xffcc66,0,1.122,.045,.339,.342,.068,18)
  box(d,wood,0,.601,.119,.677,.071,.142)
  for(let i=0;i<4;i++) box(d,covers[(i+1)%6],-.23+i*.142,.79,.136,.117,i%2?.309:.273,.115,.021)
  wire(d,wood,[[-.38,.106,.1],[-.38,1,.1],[-.31,1.355,.1],[0,1.49,.1],[.31,1.355,.1],[.38,1,.1],[.38,.106,.1]],.056,24)
  const leaf=group(d,.38,0,.128)
  leaf.rotation.y=1.06
  box(leaf,toast,-.328,.65,0,.667,1.016,.105,.04)
  ball(leaf,toast,-.328,1.121,0,.334,.333,.061,16)
  for (const x of [-.5,-.317,-.146]) box(leaf,wood,x,.735,.051,.016,1.06,.019,.005)
  ball(leaf,gold,-.537,.698,.108,.075)
  badge(leaf,cream,'heart',-.33,1.13,.066,.101)
}
export function bookCover(parent,index,x,y,z,size=1) {
  const g=group(parent,x,y,z)
  g.scale.setScalar(size)
  box(g,covers[index%6],0,0,0,.393,.514,.09,.025)
  box(g,milk,0,.247,0,.333,.021,.048,.008)
  box(g,cream,-.154,0,.046,.013,.471,.019,.006)
  if (index%3===0) {
    ball(g,mint,0,-.143,.05,.166,.095,.018)
    for (let i=-1;i<=1;i++) ball(g,milk,i*.068,.085,.063,.073,i?.048:.076,.039)
  } else if (index%3===1) {
    box(g,mint,0,-.081,.063,.017,.196,.021,.008)
    flower(g,0,.051,.07,index===1?rose:milk,.115)
  } else {
    badge(g,gold,'moon',-.021,.037,.062,.112)
    badge(g,cream,'star',.092,.099,.07,.037)
    ball(g,0xb4aeee,0,-.184,.055,.131,.039,.016)
  }
  return g
}
function bookRoof(p) {
  // Each leaf has a curved upper and lower surface and a round outer edge.
  for(const side of [-1,1]) {
    const half=group(p)
    half.rotation.y=side===-1?PI:0
    for(let i=0;i<5;i++) {
      const skin=i===0||i===4
      const y=1.737+i*.143
      const shape=new T.Shape()
      const w=skin?1.49:1.439, h=skin?.12:.112
      shape.moveTo(.012,0)
      shape.quadraticCurveTo(.77,.65,w,-.029)
      shape.lineTo(w,.02+h)
      shape.quadraticCurveTo(.797,.73+h,.012,.026+h)
      shape.closePath()
      const l=skin?1.32:1.27
      const geo=new T.ExtrudeGeometry(shape,{depth:l*2,curveSegments:12,bevelSize:.039,bevelThickness:.047,bevelSegments:2})
      mesh(half,geo,i===4?blue:i===0?mint:i===2?cream:milk,0,y,-l)
    }
    for(let i=0;i<10;i++) {
      const x=.16+.132*i
      const dash=ball(half,cream,x,2.493+(.407-(x-.76)**2*.719),side*1.21,.047,.022,.023)
      dash.rotation.z=(.75-x)*1.28
    }
  }
  box(p,0x5dc9a3,0,2.433,0,.259,.321,2.779,.123,2)
  for(let j=-1;j<=1;j++) box(p,cream,0,2.451,j*.989,.28,.31,.054,.024)
  for(const d of [-1,1]){
    const cover=group(p,d*.746,2.908,-.14)
    cover.rotation.x=-PI/2
    badge(cover,0xffd45e,d<0?'moon':'star',0,0,0,d<0?.344:.266)
    for(const [x,y,r] of [[.245,.384,.082],[-.232,-.38,.097],[-.182,.594,.057]])
      badge(cover,milk,'star',x*d,y,-.014,r)
  }
  const tab=group(p,.82,2.866,1.283)
  box(tab,rose,0,0,-.29,.306,.098,.799,.036)
  box(tab,rose,0,-.332,.119,.306,.759,.106,.047).rotation.x=-.105
  ball(tab,rose,0,-.668,.149,.153,.15,.069)
  ring(tab,gold,0,-.826,.174,.061,.017)
  badge(tab,gold,'star',0,-.965,.167,.167)
  badge(tab,cream,'star',0,-.963,.22,.11)
}
function bookWindow(p) {
  const g=group(p,-.503,1.127,1.045)
  ball(g,0xffc05c,0,0,.021,.403,.42,.077,20)
  ring(g,wood,0,0,.1,.378,.045)
  for(let j=-1;j<=1;j++) box(g,covers[4+j],j*.134,-.14,.112,.117,.214,.081,.018)
  box(g,toast,0,0,.136,.736,.051,.059)
  box(g,toast,0,0,.136,.057,.745,.062)
  const rack=group(p,-.594,.384,1.216)
  for(const d of [-1,1]) box(rack,wood,d*.501,-.061,0,.086,.599,.117,.031)
  box(rack,toast,0,-.081,.051,1.106,.131,.377,.048)
  box(rack,wood,0,.155,-.076,1.082,.54,.078,.027).rotation.x=-.29
  for (let j=-1;j<=1;j++) bookCover(rack,j+1,.312*j,.168,.087,.773).rotation.x=-.26
}
function petalRoof(p) {
  ball(p,0xff9988,0,1.889,0,1.486,1.143,1.49,30)
  for(let i=0;i<14;i++) {
    const a=i*TAU/14
    const scallop=group(p)
    scallop.rotation.y=a
    ball(scallop,i%2?0xffc18d:0xffebbd,0,1.857,1.197,.399,.293,.363,12)
    ball(scallop,0xff9988,0,2.062,1.163,.357,.355,.376,14)
    for(let j=-2;j<=2;j++) {
      const theta=j*.55
      ball(scallop,cream,sin(theta)*.293,2.114-cos(theta)*.161,1.53-.171*Math.abs(sin(theta))**2,.038,.017,.026).rotation.z=theta*.7
    }
    if(i%2) continue
    for(let j=0;j<7;j++) {
      const a=.24+j*.125
      ball(scallop,cream,0,1.892+cos(a)*1.145,sin(a)*1.498,.022,.024,.058).rotation.x=a*.88
    }
  }
  ring(p,0xe28d20,0,3.429,.209,.464,.098,false,32)
  ring(p,gold,0,3.449,.24,.464,.083,false,32)
  wire(p,gold,[[0,3.129,.21],[0,3.016,.67],[0,2.809,1.107],[0,2.546,1.446]],.037,12)
  for(let i=0;i<3;i++) {
    ring(p,gold,0,2.623-i*.121,1.451+i*.046,.082,.028,false,12).rotation.y=i%2?1.05:0
  }
}
function charmWindow(p) {
  const g=group(p,-.524,.91,1.03)
  box(g,wood,0,.066,.022,1.071,.911,.22,.108,2)
  box(g,0xffbc60,0,.064,.122,.943,.78,.116,.054)
  box(g,cream,0,-.347,.167,1.106,.097,.315,.048)
  for(let j=0;j<3;j++) {
    const sample=charm(g,foundingShelf[[24,14,19][j]])
    sample.position.set((j-1)*.3,.273,.231)
    sample.scale.setScalar(.26)
  }
  box(g,toast,0,-.601,.085,1.09,.243,.309,.096)
  for(let j=-2;j<=2;j++) {
    ball(g,0x79ad55,j*.189,-.481,.149,.157,.113,.122)
    flower(g,j*.189,-.415+(j%2)*.046,.256,j%2?milk:rose,.098)
  }
}
export function makerHouse(parent,id) {
  const g=group(parent), p=group(g), books=id==='press'
  shade(g,4.29,3.96)
  box(p,cream,0,1.016,0,2.459,1.977,2.09,.38,3)
  box(p,0xe6aa6d,0,.184,0,2.446,.251,2.123,.121,2)
  for (const d of [-1,1]) {
    const side=group(p,d*1.205,1.04,-.137)
    side.rotation.y=d*PI/2
    ball(side,0xffc560,0,0,.016,.427,.437,.084,15)
    ring(side,wood,0,0,.072,.42,.047)
    box(side,toast,0,0,.109,.811,.066,.06)
    box(side,toast,0,0,.109,.068,.813,.06)
    ball(p,0x92bc61,1.104*d,.194,.902,.273,.237,.276)
    flower(p,1.104*d,.31,1.097,d===1?milk:rose,.109)
  }
  door(p)
  let hanging
  if (books) {
    bookWindow(p)
    bookRoof(p)
  } else {
    charmWindow(p)
    petalRoof(p)
    hanging=charm(g,foundingShelf[0])
    hanging.scale.setScalar(.984)
    hanging.position.set(-.086,2.937,1.643)
    hanging.rotation.x=-.31
  }
  bake(p)
  const light=bloom(g,0xffce73,.41,.91,1.38,1.761,.29)
  g.userData.tick=(time,dt,night,reduced)=>{
    light.visible=night
    if(hanging && !reduced) hanging.rotation.z=.103*sin(time*1.43)
  }
  return g
}
