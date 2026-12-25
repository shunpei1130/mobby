import { T, TAU, PI, group, ball, box, cylinder, ring, wire, badge, bake, shade, sin, cos, bloom, texture, mesh, owned } from './primitives.js'
import { charm } from './charms.js'
import { flower } from './architecture.js'
import { bookCover } from './maker-houses.js'
import { foundingShelf } from './maker-shelf.js'
import { workById } from './maker-model.js'
import { mobby } from './mobby.js'

const pine=0xc57f4d, dark=0x8e5134, wood=0xe6a56c, toast=0xf7c586, ivory=0xfff2d6,
  cream=0xffe4a3, ink=0x544c75, gold=0xffbf33, teal=0x44ada2, mint=0x86d9bf,
  rose=0xf67c74, pink=0xffb7a4, blue=0x82bbdc, mauve=0xa6a0e4
const colors=[rose,blue,mint,gold,mauve,pink,teal]
function rowOfBooks(p,x,y,z,n,s=1) {
  const rack=group(p,x,y,z)
  rack.scale.setScalar(s)
  for(let i=0;i<n;i++) {
    const xx=(i-(n-1)/2)*.207
    const h=[.69,.631,.72,.54,.619][(i+n)%5]
    const k=(i*3+n)%7
    const b=group(rack,xx,h/2,0)
    box(b,colors[k],0,0,0,.201,h,.368,.022)
    box(b,ivory,0,h/2,0,.131,.012,.261,0)
    for(const d of [-1,1]) box(b,i%2 ? cream:ivory,0,d*(h/2-.101),.184,.144,.036,.012,0)
    if(i===n-1) { b.rotation.z=-.283; b.position.x+=.1 }
  }
}
function spools(p,x,y,z,count=6,s=1) {
  const rack=group(p,x,y,z)
  rack.scale.setScalar(s)
  for(let i=0;i<count;i++) {
    const b=group(rack,(i-(count-1)/2)*.41,0,0)
    cylinder(b,colors[(count+i)%7],0,.251,0,.165,.37)
    for(const side of [-1,1]) {
      cylinder(b,toast,0,.253+side*.211,0,.187,.066)
      ring(b,colors[(count+i)%7],0,.253+side*.074,0,.161,.017,true,14)
    }
    cylinder(b,dark,0,.482,0,.059,.062)
  }
}
function plant(p,x,y,z,s=1) {
  const pot=group(p,x,y,z)
  pot.scale.setScalar(s)
  cylinder(pot,0xe0875c,0,.213,0,.216,.446,.319)
  ring(pot,toast,0,.419,0,.316,.051,true)
  for(let i=0;i<7;i++) {
    const twig=group(pot)
    twig.rotation.y=i*TAU/7
    ball(twig,i%2?0x77ae58:0x9cc664,0,.62,.208,.131,.309,.107).rotation.x=.63
    if(i%2===1) flower(twig,0,.829,.292,i===3?rose:ivory,.159)
  }
}
function lamp(p,x,y,z,color) {
  const g=group(p,x,y,z)
  cylinder(g,pine,0,.05,0,.264,.1,.235)
  cylinder(g,gold,0,.505,0,.045,.967)
  cylinder(g,color,0,1.012,0,.405,.42,.199,20)
  ring(g,cream,0,.801,0,.406,.028,true)
  ball(g,0xffeba0,0,.785,0,.14)
  bloom(g,0xffd46e,0,.733,0,1.43,.39)
  ball(g,gold,0,1.239,0,.071)
}
function joinery(g,books) {
  box(g,pine,0,-.267,0,12.77,.52,11.46,.187)
  box(g,toast,0,-.062,0,12.82,.117,11.44,.049)
  box(g,books?0xffefd5:0xffebd9,0,2.205,-5.55,12.64,4.56,.28,.126)
  box(g,pine,0,4.425,-5.485,12.777,.252,.42,.108)
  for(let i=-16;i<=16;i++) {
    const p=group(g,i*.379,0,-5.351)
    box(p,books?mint:pink,0,.801,0,.375,1.602,.164,.039)
    if(i%2===0) for(let j=0;j<3;j++)
      badge(p,books?0xffd48b:0xffceb8,books?'star':'heart',0,1.996+j*.92,.002,.065)
  }
  for(const y of [.143,1.598]) box(g,wood,0,y,-5.205,12.464,.18,.241,.032)
  for(const d of [-1,1]) {
    box(g,pine,6.13*d,2.185,-5.334,.346,4.54,.411,.108)
    box(g,wood,6.168*d,.551,-.09,.235,1.148,10.83,.089)
    box(g,books?mint:pink,6.168*d,.607,-.09,.267,.911,10.667,.1)
    box(g,toast,6.168*d,1.162,-.09,.328,.133,10.819,.057)
    for(const j of [-1,0,1]) ball(g,cream,6.162*d,1.273,4.977*j,.149)
  }
  // Round attic window, padded curtains and scalloped garland.
  const w=group(g,0,2.573,-5.124)
  const sky=books?0x929ddd:0x94dbf9
  ball(w,sky,0,0,0,1.391,1.391,.164,32)
  ring(w,pine,0,0,.077,1.411,.123,false,38)
  ring(w,cream,0,0,.154,1.301,.035,false,38)
  badge(w,gold,books?'moon':'star',.596,.617,.176,.362)
  for(let i=0;i<8;i++) {
    const a=TAU*i/8
    badge(w,ivory,'star',cos(a)*1.072,sin(a)*1.072,.171,.053)
  }
  for(let i=-2;i<=2;i++) ball(w,ivory,i*.339,-.595,.141,.379,i%2?.275:.416,.113,12)
  box(w,wood,0,0,.233,2.633,.087,.132)
  box(w,wood,0,0,.233,.087,2.634,.132)
  for(const d of [-1,1]) {
    const c=group(w,1.502*d,0,.123)
    for(let i=-1;i<=1;i++) {
      const fabric=i?books?mauve:rose:books?0xc3b8fa:0xffa48e
      ball(c,fabric,.184*i,-.909,0,.222,.777,.223).rotation.z=-.246*d
      ball(c,fabric,.184*i,.665,0,.225,1.202,.219).rotation.z=.214*d
    }
    ring(c,gold,0,-.246,-.017,.336,.063,true).scale.y=.73
    flower(c,0,-.27,.296,ivory,.18)
  }
  wire(g,dark,[[-5.83,4.347,-4.921],[-3.45,3.781,-4.71],[0,4.365,-4.974],[3.45,3.781,-4.71],[5.83,4.347,-4.921]],.024,32)
  for(const d of [-1,1]) for(let i=0;i<7;i++) {
    const y=3.662+(i-3)**2*.046
    badge(g,colors[(i+3)%7],i%3?'star':'heart',d*(1.094+i*.731),y,-4.726,.143)
  }
}
function backShelves(g,books) {
  for(const d of [-1,1]) {
    const h=group(g,3.927*d,0,-4.851)
    box(h,dark,0,1.597,0,3.454,3.151,.283,.089)
    box(h,books?teal:rose,0,3.158,0,3.707,.316,.893,.147)
    for(let i=-4;i<=4;i++) ball(h,books?mint:pink,i*.386,3.021,.347,.227,.235,.149)
    for(const j of [-1,1]) {
      box(h,wood,j*1.65,1.55,.271,.171,3.08,.746,.06)
      box(h,pine,j*.79,.441,.239,1.541,.796,.709,.088)
      box(h,toast,j*.79,.45,.557,1.395,.616,.123,.057)
      ball(h,gold,j*.79,.473,.633,.093)
    }
    for(let j=0;j<3;j++) {
      const y=.861+.715*j
      box(h,wood,0,y,.215,3.43,.111,.887,.043)
      if(books || j===0) rowOfBooks(h,0,y+.057,.398,15,.936)
      else if(j===1) spools(h,0,y+.069,.327,7)
      else for(let k=-2;k<=2;k++) {
        box(h,colors[k+2],.584*k,y+.29,.343,.527,.467,.455,.043)
        box(h,cream,.584*k,y+.281,.576,.253,.119,.016,.008)
      }
    }
    const plantStand=group(g,d*5.58,.012,-2.82)
    plant(plantStand,0,0,0,1.55)
    shade(plantStand,1.77,1.438)
    const side=group(g,d*5.703,0,2.33)
    side.rotation.y=-d*PI/2
    box(side,wood,0,.464,0,2.298,.915,.742,.083)
    box(side,toast,0,.926,0,2.41,.14,.856,.048)
    if (books) rowOfBooks(side,-.296,1.01,0,6)
    else spools(side,-.301,1.01,0,3)
    lamp(side,.712,1,0,books?mauve:mint)
  }
}
// Each room is a little stage on its own cloud. Keep trim outside the playable
// floor and behind the counters so it never intercepts picking or path finding.
function cloudBase(g,books) {
  const color=books?0xe6e1ff:0xffe6d6
  const accent=books?mauve:pink
  const fluffy=group(g)
  for(let j=0;j<2;j++) {
    for(let i=-7;i<=7;i++) {
      const k=(i+7+3*j)%5
      const r= .533 + [.27,.054,.146,.327,.083][k]
      ball(fluffy,j?ivory:color,i*.898+(j?-.132:0),j?-.665:-1.046,5.452-j*.029,
        r+.095,r*(j?.65:1.04),r,14)
    }
    for(const d of [-1,1])for(let i=-5;i<=4;i++) {
      const r=.694+.129*cos(i*4+j)
      ball(fluffy,j?ivory:color,d*6.271,j?-.502:-.846,1.02*i,r,r*(j?.68:1),r,12)
    }
  }
  // A fan of stitched fabric and a medallion over the round window.
  const crest=group(g,0,4.588,-5.586)
  for(const d of [-1,1]){
    wire(crest,wood,[[0,.736,0],[1.267*d,.693,0],[2.348*d,.266,0],[3.867*d,-.108,0]],.133,23)
    for(let i=0;i<10;i++){
      const x=.489+i*.302
      const y=.667-(x*.16)**2*3.1
      if(y<-.15)continue
      ball(crest,i%2?accent:books?0xc7b4fd:0xffac7c,x*d,y-.32,-.091,.268,.361,.152)
      ball(crest,cream,x*d,y-.153,.075,.042)
    }
    for(const j of [0,1,2]){
      const x=d*(3.888+j*.887)
      ball(crest,ivory,x,.027,-.244,.721,j===1?.635:.437,.431,16)
    }
    for(const x of [2.126,2.748,4.371]){
      const h=x<2.5?1.333:x<3?1.976:1.416
      const drop=group(g,d*x,-.489,5.836)
      cylinder(drop,cream,0,-h/2,.003,.018,h,.018,6)
      ball(drop,accent,0,-h+.264,0,.081)
      badge(drop,gold,'star',0,-h,0,.157)
      bloom(drop,0xffde7b,0,-h,.153,.627,.466)
    }
  }
  ball(crest,toast,0,.456,.058,.922,.925,.274,24)
  ball(crest,books?ink:rose,0,.456,.206,.793,.793,.188,24)
  ring(crest,cream,0,.456,.291,.792,.051,false,38)
  const emblem=badge(crest,gold,books?'moon':'star',0,.457,.415,books?.541:.499)
  emblem.rotation.x=-.19
  badge(crest,ivory,'star',books?.3:.485,books?.72:.882,.434,.126)
  for(const d of [-1,1]){
    for(const j of [0,1,2]) {
      const x=d*(1.33+1.563*j), y=6.221+sin(j*2+d)*.721
      badge(g,books?0xffdf87:0xfff8e6,'star',x,y,-5.771,j===1?.198:.115)
      bloom(g,0xffed9f,x,y,-5.58,1.242,.328)
    }
  }
}
export function makerRoom(g,area) {
  const books=area==='press'
  cloudBase(g,books)
  joinery(g,books)
  backShelves(g,books)
  const rug=group(g,0,.022,.429)
  rug.scale.z=.867
  cylinder(rug,books?0x7268b4:0xe9816d,0,0,0,2.75,.042,2.75,52)
  cylinder(rug,books?mauve:pink,0,.024,0,2.616,.021,2.616,52)
  ring(rug,ivory,0,.032,0,2.437,.043,true,64)
  for(let i=0;i<30;i++) {
    const a=i*TAU/30
    const stitch=ball(rug,cream,cos(a)*2.278,.038,sin(a)*2.278,.042,.015,.093)
    stitch.rotation.y=-a
  }
  const patch=badge(rug,cream,books?'moon':'heart',0,.039,0,1.01)
  patch.rotation.x=-PI/2
  patch.scale.z=.013
  const host=mobby(g,{id:books?'quill':'button',hatStyle:books?'beret':'flower',fur:books?0x91cee3:0xffb38c,accent:books?ink:rose,scarf:books?gold:teal})
  host.root.position.set(-2.787,.505,-2.189)
  host.root.rotation.y=.33
  host.root.scale.setScalar(1.02)
  return t=>host.animate(t,.032,false,'listen')
}

function draftingTable(p,books) {
  for(const x of [-1.091,1.091]) for(const z of [-.508,.508]) cylinder(p,pine,x,.473,z,.116,.946,.161)
  box(p,pine,0,.734,0,2.504,.552,1.184,.113)
  for(const d of [-1,1]) {
    box(p,wood,d*.601,.759,.571,1.09,.414,.116,.044)
    ball(p,gold,d*.601,.763,.667,.082)
  }
  box(p,toast,0,1.044,0,2.793,.212,1.543,.088)
  box(p,books?mauve:mint,0,1.167,.135,1.784,.048,.984,.027)
  lamp(p,-1.037,1.145,-.317,books?blue:rose)
  cylinder(p,books?ink:rose,1.055,1.363,-.023,.163,.451,.188)
  for(let i=-2;i<=2;i++) {
    const b=group(p,1.045,1.468,0)
    b.rotation.z=i*.225
    cylinder(b,colors[3+i],0,.245,i*.029,.039,.541,.039,7)
    cylinder(b,cream,0,.562,i*.029,.04,.094,.002,7)
  }
  const page=group(p,-.021,1.227,.171)
  page.rotation.x=.231
  if(books) {
    for(let i=0;i<2;i++) {
      const d=i?1:-1
      box(page,ink,.354*d,-.017,0,.723,.093,.863,.029).rotation.z=.082*d
      box(page,ivory,.351*d,.048,0,.679,.068,.784,.017).rotation.z=.082*d
      for(let j=0;j<4;j++) box(page,mauve,.36*d,.096,-.212+j*.133,.482,.016,.047,0)
    }
    box(page,rose,0,.11,.297,.093,.022,.645,.008)
    rowOfBooks(p,.567,1.15,-.519,4,.67)
  } else {
    box(page,ivory,0,.025,0,1.169,.041,.831,.017)
    const pic=group(page,-.084,.061,.002)
    pic.rotation.x=-PI/2
    badge(pic,gold,'moon',0,0,0,.285)
    badge(pic,rose,'star',.206,.097,0,.119)
    spools(p,.433,1.15,-.51,3,.711)
  }
}
function merch(p) {
  box(p,pine,0,1.189,-.165,2.693,2.342,.698,.119)
  box(p,0xffd997,0,1.385,.106,2.427,1.708,.204,.077)
  for (const d of [-1,1]) {
    box(p,wood,d*1.222,1.214,.269,.154,2.434,.779,.057)
    box(p,toast,d*.57,.352,.206,1.067,.498,.249,.037)
    ball(p,gold,d*.57,.348,.33,.077)
  }
  for(let j=0;j<2;j++) {
    const y=2.181-j*.776
    box(p,toast,0,y-.749,.337,2.66,.081,.719,.048)
    cylinder(p,wood,0,y,.429,.043,2.441).rotation.z=PI/2
    for(let i=0;i<4;i++) {
      const h=charm(p,foundingShelf[[0,14,23,28,30,8,22,19][j*4+i]])
      h.position.set((i-1.5)*.552,y+.043,.44)
      h.scale.setScalar(.483)
    }
  }
  box(p,rose,0,2.438,0,2.851,.282,1.161,.139)
  for(let i=-3;i<=3;i++) ball(p,i%2?ivory:pink,i*.387,2.362,.485,.239,.213,.189,10)
  badge(p,gold,'star',0,2.672,.119,.289)
}
function lounge(p) {
  for(const d of [-1,1]) {
    cylinder(p,dark,d*.951,.215,.393,.117,.423)
    box(p,teal,d*1.081,.741,.077,.348,.845,1.405,.17)
  }
  box(p,teal,0,.44,0,2.284,.432,1.362,.171)
  box(p,mint,0,1.095,-.444,2.352,1.689,.565,.249,2).rotation.x=-.14
  box(p,0xace2c3,0,.745,.126,1.926,.357,1.116,.167)
  box(p,cream,-.544,1.285,-.024,.773,.697,.329,.157,2).rotation.z=.273
  badge(p,gold,'star',-.566,1.296,.168,.187)
  for(let j=0;j<2;j++) bookCover(p,2-j,.237+.344*j,1.226,.227,1.19).rotation.x=-.419
  lamp(p,1.18,1.086,-.326,mauve)
}
export function makerCounter(parent,id) {
  const g=group(parent)
  shade(g,3.956,2.574)
  if(id==='shelf') merch(g)
  else if(id==='read') lounge(g)
  else draftingTable(g,id==='editBook')
  return bake(g)
}
function parcel(p,s) {
  for(const d of [-1,1]) {
    for(const side of [-1,1]) cylinder(p,pine,.786*d,.172,side*.469,.13,.339,.16)
  }
  box(p,teal,0,.602,0,2.028,.824,1.333,.179,2)
  box(p,ivory,0,.967,0,2.019,.184,1.353,.089,2)
  box(p,wood,0,1.017,0,1.797,.113,1.141,.043)
  box(p,dark,0,1.077,0,1.586,.019,.937,.012)
  const lid=group(p,0,.995,-.543)
  lid.rotation.x=-.378
  box(lid,mint,0,.587,0,2.039,1.219,.53,.244,3)
  box(lid,ivory,0,.576,.188,1.962,1.126,.234,.115)
  box(lid,0xcd8058,0,.543,.259,1.752,.947,.151,.073)
  for(const d of [-1,1]) {
    box(p,rose,.696*d,.597,.008,.224,.857,1.375,.083)
    box(lid,rose,.696*d,.586,-.018,.214,1.269,.568,.099)
    for (const part of [p,lid]) {
      const body=part===p
      ball(part,gold,d*.879,body?.324:1.031,body?.575:.117,.143,.144,.123)
      ball(part,cream,d*.879,body?.324:1.031,body?.69:.231,.037)
    }
  }
  badge(lid,gold,'star',0,1.085,.352,.229)
  badge(lid,cream,'star',0,1.086,.426,.148)
  const cards=group(p,0,1.062,.098)
  const ids=s?.studio?.boxed||[]
  const count=Math.min(3,Math.max(1,ids.length))
  for(let i=0;i<count;i++) {
    const work=workById(s,ids[i])
    const slot=group(cards,(i-(count-1)/2)*.49,.286,i*.081)
    slot.rotation.set(-.294,0,(count-1-i*2)*.124)
    if(work?.kind==='book') bookCover(slot,work.cover,0,.009,0,1.411)
    else {
      box(slot,ivory,0,0,0,.592,.702,.047,.022)
      if(work){
        const piece=charm(slot,work)
        piece.position.set(0,.279,.161);piece.scale.setScalar(.397)
      } else {
        badge(slot,rose,'heart',0,.034,.055,.159)
        for(const d of [-1,1]) box(slot,gold,.198*d,.209,.033,.074,.036,.024,.009)
      }
    }
  }
  box(p,ivory,0,.655,.687,1.681,.51,.161,.074)
  const label=texture(512,(c,n)=>{
    c.clearRect(0,0,n,n)
    c.fillStyle='#155455'
    c.font='900 57px sans-serif'
    c.textAlign='center'
    c.textBaseline='middle'
    c.scale(1,3.62)
    c.fillText('現実世界へBOX',n/2,n/7.24,488)
  })
  mesh(p,new T.PlaneGeometry(1.581,.437),owned(new T.MeshBasicMaterial({map:label,transparent:true})),0,.659,.773)
  const sparkles=[]
  for(let i=0;i<4;i++) {
    const g=group(p,(i%2?1:-1)*(.67+.067*i),1.386,.276)
    badge(g,gold,'star',0,0,0,.086)
    sparkles.push(bake(g))
  }
  p.userData.tick=(t,dt,night,reduced)=>sparkles.forEach((g,i)=>{
    g.position.y=1.459+(i%2)*.346+(reduced?0:.139*sin(t*1.386+i*1.52))
    g.scale.setScalar(reduced?1:.702+.434*cos(t*2.4+i*2.93))
  })
}
function stand(p,s) {
  box(p,wood,0,.287,0,2.326,.554,.824,.092)
  box(p,pine,0,.577,0,2.458,.129,.953,.048)
  for(const d of [-1,1]) {
    box(p,toast,d*.58,.294,.399,.969,.337,.099,.042)
    ball(p,gold,d*.58,.284,.461,.066)
    cylinder(p,pine,d*1.051,1.174,-.132,.079,1.116)
    ball(p,toast,d*1.051,1.731,-.132,.124)
  }
  cylinder(p,gold,0,1.655,-.132,.059,2.34).rotation.z=PI/2
  for(let j=0;j<4;j++) {
    const work=workById(s,s.studio.display[j])
    ring(p,gold,(j-1.5)*.494,1.628,-.116,.081,.025)
    if(work) {
      const piece=charm(p,work)
      piece.position.set((j-1.5)*.494,1.602,-.099)
      piece.scale.setScalar(.495)
    }
  }
  if(!s.studio.display.length) {
    plant(p,-.613,.641,.113,.732)
    const card=group(p,.209,.815,.128)
    box(card,ivory,0,0,0,.74,.392,.08,.034)
    badge(card,pink,'heart',0,0,.057,.116)
  }
}
export function roomStand(parent,id,s) {
  const p=group(parent)
  shade(p,3.269,2.389)
  if (id==='realbox') parcel(p,s)
  else stand(p,s)
  return bake(p)
}
