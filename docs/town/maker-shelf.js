// Founding collection, kept local so even an offline town has a fully stocked shelf.
// These illustrations never enter the generator. It draws its own contours from the conversation.
const PI=Math.PI, TAU=2*PI
const cream = '#fff2cf', gold = '#ffc348', blush = '#ff9486', sky = '#8fd6ed',
  mint = '#63c9ab', plum = '#a992df', berry = '#f67782', brown = '#6e4041', white = '#fff9eb'
const tints = [gold, mint, berry, sky, plum, '#ffada5']
const star = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 54 : 100
  return [Math.round(Math.sin(i * .2 * Math.PI)*r), -Math.round(Math.cos(i * .2 * Math.PI)*r)]
}).flat()
const moon = [-9,-100,-36,-76,-40,-40,-23,-7,4,11,38,14,73,0,94,-26,93,9,76,50,44,80,5,93,-33,88,-66,68,-93,28,-97,-14,-84,-52,-59,-82]
const heart = [0,-57,26,-87,62,-92,88,-75,100,-43,93,-8,68,28,0,97,-68,28,-93,-8,-100,-43,-88,-75,-62,-92,-26,-87]
const point = [0,-100,61,-18,82,26,73,61,41,91,0,100,-41,91,-73,61,-82,26,-61,-18]
const soft = [-75,-100,75,-100,100,-75,100,75,75,100,-75,100,-100,75,-100,-75]
const titles = [
  '三日月うさぎ','お昼寝のこぐま','いちごみるく猫','空色のラッコ','すみれの子ぎつね','ももいろパンダ',
  '星くずプリン','ときめきクリームソーダ','苺のショートケーキ','あおぞらアイス','すみれマカロン','焼きたてドーナツ',
  '朝のひまわり','しあわせクローバー','鈴なりいちご','雨宿りあじさい','夜明けのチューリップ','こもも姫',
  'はちみつ星','ねぼすけ雲','虹のお手紙','ひとしずく','ゆめみる土星','夕やけの気球',
  'みかん色のひよこ','まんまるカエル','こぶたのリボン','氷のペンギン','お月見コアラ','桜もちうさぎ',
  '陽だまりカメラ','旅するティーポット','さくらんぼの便り','浜辺のくじら','魔法の小瓶','花咲く本'
]
function seed(title, i) {
  const parts = [], depth = []
  function layer(color, x, y, w, h, z, t, a = 0, contour = []) {
    parts.push([color,x,y,w,h,a,...contour])
    depth.push([z,t,0,0,0,0])
  }
  function pair(color, a, y, w, h, z, d, tilt = 0, contour = []) {
    for (const sign of [-1,1]) layer(color,50 + sign*a,y,w,h,z,d,sign*tilt,contour)
  }
  function face(x, y, z, k = 1, sleep = false) {
    for (const d of [-1,1]) {
      const eye = x+d*10*k
      layer(blush,x+d*15*k,y+4*k,4*k,2.4*k,z-1.5,2)
      layer('#51313a',eye,y,2.35*k,(sleep ? 1.1 : 3.05)*k,z,2.6,sleep ? -d*13 : 0)
      if (!sleep) layer(white,eye-.5*k,y-k,.7*k,.85*k,z+2.55,.45)
      layer(brown,x+1.5*k*d,y+4*k,2.2*k,.9*k,z+1,1.4,-d*27)
    }
  }
  function starlet(x,y,r,z=22) {
    layer(gold,x,y,r,r,z,2,14,star)
    layer(cream,x-r*.19,y-r*.28,r*.13,r*.15,z+2.4,1)
  }
  const c = tints[i%6]
  if (i===0) {
    layer(gold,45,57,42,42,0,13,-15,moon)
    layer(cream,57,24,6,19,-4,5,-10)
    layer(cream,72,25,6,18,-4,5,28)
    layer(blush,71,23,3,12,0,2,28)
    layer(white,67,56,22,16,1,16,6)
    layer(white,54,40,19,17,6,17,-12)
    layer(cream,60,61,10,6,15,6,-20)
    layer(cream,77,65,7,6,14,5)
    face(51,42,22,.73,true)
    starlet(24,41,7,14)
  } else if (i<6 || (i>=24 && i<30)) {
    const fur = [null,'#d19762',cream,'#8cd4df','#eba575',white][i] || (i===27 ? '#639ad6' : c)
    const ear = i===2 || i===4 ? point : []
    const bunny = i===29
    if(i===24) {
      pair(gold,5,24,6,13,-1,6,27)
      pair(gold,30,62,10,16,-2,7,-20)
    } else if (i!==27) {
      pair(i===5 ? brown : fur,bunny ? 14:22,30,bunny ? 9:13,bunny ? 26:15,-3,9,bunny ? 13:27,ear)
      pair(i===25 ? cream : blush,bunny ? 14:22,bunny ? 22:29,6,bunny ? 16:8,5,4,bunny ? 13:27,ear)
    }
    layer(fur,50,55,34,31,0,25)
    if (i===5) pair(brown,12,52,9,8,21,4,-19)
    if ([1,3,4,27,29].includes(i)) layer(cream,50,i===27?59:63,i===27 ? 27:17,i===27 ? 24:13,15,12)
    if(i===26) layer(berry,50,60,10,7,24,5)
    if(i!==25)face(50, i===26 ? 47 : 52, i===5 ? 26:27,1.16,i===1)
    if (i===28) layer(brown,50,56,5,8,28,3)
    if (i===27 || i===24) layer('#ff933d',50,58,7,4,29,3)
    if (i===25) starlet(70,70,5,20)
    else if (i%2) starlet(72,33,8,21)
    else {
      pair(berry,7,81,7,5,16,5,25)
      layer(gold,50,81,4,4,20,3)
    }
  } else if (i<12) {
    if (i===6) {
      layer(cream,50,78,44,11,0,22)
      layer(gold,50,55,35,27,0,23,0,[-70,-100,70,-100,99,66,75,94,0,100,-75,94,-99,66])
      layer('#c98149',50,30,26,9,0,22)
      layer(white,50,23,16,10,0,11)
      starlet(59,16,11,10)
    } else if(i===7 || i===9) {
      layer(i===7 ? mint : '#e9ac6f',50,60,27,33,0,18,0,[-100,-100,100,-100,66,92,0,100,-66,92])
      layer(cream,50,36,33,13,0,22)
      layer(i===7?cream:sky,50,28,23,20,1,22)
      layer(berry,66,16,9,9,10,9)
      pair(white,18,60,2,5,18,1,7)
    } else if(i===8) {
      for (let j=0;j<5;j++) layer([cream,blush,white][j%3],50,74-j*9,34,6,0,24,0,soft)
      layer(white,50,33,37,11,0,26)
      layer(berry,50,20,13,16,3,11,180,point)
      pair(mint,6,9,8,4,11,3,19)
    } else if(i===10) {
      layer(plum,50,61,37,23,0,26)
      layer(white,50,56,37,11,0,27)
      layer(plum,50,40,37,23,0,27)
      starlet(67,22,8)
    } else {
      for (let j=0;j<13;j++) {
        const a=j*Math.PI*2/13
        layer(j%2?blush:'#f3ac67',50+Math.round(25*Math.cos(a)),50+Math.round(25*Math.sin(a)),15,15,0,14)
        layer(tints[j%6],50+Math.round(25*Math.cos(a)),50+Math.round(25*Math.sin(a)),2,4,13,2,(j*64)%360)
      }
    }
    if(i!==11)face(50,i===10?38:55,i===7||i===9?18:27,.88)
  } else if (i<18) {
    if(i<14 || i===15) {
      const n = [10,4,0,7][i-12]
      for (let j=0;j<n;j++) {
        const a=j*2*Math.PI/n
        layer(c,50+Math.round(24*Math.sin(a)),50-Math.round(24*Math.cos(a)),i===13?17:12,17,0,11,360*j/n,i===13 ? heart : [])
      }
      layer(i===12?'#cb8754':cream,50,50,23,22,9,17)
    } else {
      layer(c,50,56,32,34,0,25,180,i===14?point:i===16?[-76,-65,0,-95,76,-65,100,82,43,43,0,100,-43,43,-100,82]:heart)
      pair(mint,11,i===16?82:22,8,17,8,6,i===16?58:69)
      if (i===14) pair(cream,20,57,1.62,2.45,25.3,1.36)
    }
    face(50,51,26,.84)
  } else if(i<24) {
    if(i===18) layer(gold,50,52,44,44,0,15,0,star)
    if(i===19) {
      pair('#c3eedf',22,56,21,21,0,18)
      layer(white,50,49,26,29,4,20)
      starlet(73,30,10,16)
    }
    if(i===20) {
      layer(cream,50,53,39,27,0,11,0,soft)
      layer(blush,50,44,38,19,9,4,0,[-100,-100,100,-100,0,100])
      layer(berry,50,56,9,9,14,3,0,heart)
      for(let j=0;j<6;j++) layer(tints[j],24+j*10,24,6,9,-1,5)
    }
    if(i===21 || i===23) {
      layer(c,50,48,36,39,0,26,i===23 ? 180:0,point)
      if(i===23) layer('#bb794c',50,86,12,8,0,10,0,soft)
      layer(white,40,32,3,8,17,3,33)
    }
    if(i===22) {
      layer(plum,50,50,31,31,0,27)
      for(const d of [-1,1]) layer(gold,50+d*28,50-d*10,19,6,-2,11,-19)
      starlet(75,21,9,10)
    }
    face(50,i===20?66:i===23?40:i===22?44:53,[16,24,12,26,26,26][i-18],i===20?.68:.95,i===19)
  } else {
    if(i===30) {
      layer(brown,50,32,20,10,-1,10,0,soft)
      layer(gold,50,54,38,27,1,15,0,soft)
      layer(brown,50,55,21,21,14,10)
      layer(sky,50,55,16,16,20,7)
      layer(white,43,47,4,4,26,2)
      starlet(78,39,6,17)
    } else if(i===31) {
      layer(mint,77,50,16,21,-5,7)
      layer(mint,24,48,10,20,0,10,-40,point)
      layer(mint,50,57,31,26,0,25)
      layer(cream,50,30,22,9,0,16)
      layer(berry,50,21,7,7,2,7)
    } else if(i===32) {
      pair(mint,10,37,3,25,0,3,22)
      pair(berry,18,61,21,21,0,18)
      layer(mint,65,20,15,7,0,5,18)
      face(32,61,18,.68)
    } else if(i===33) {
      layer(sky,73,49,22,11,-3,9,-36)
      layer(sky,79,35,8,13,-2,7,-35)
      layer(sky,88,41,11,6,-2,6,-15)
      layer(sky,42,53,35,27,0,23)
      layer(cream,43,69,29,13,10,13)
      starlet(60,27,9,15)
    } else if(i===34) {
      layer('#ae7952',50,19,12,12,0,11,0,soft)
      layer(sky,50,31,17,6,0,15)
      layer('#9f9bde',50,59,32,30,0,25)
      layer(cream,36,45,4,7,19,2,36)
      starlet(68,68,8,21)
    } else {
      pair(blush,20,52,21,28,0,7,7,soft)
      pair(white,18,51,18,25,7,6,6,soft)
      layer(blush,50,52,4,27,12,4)
      for(let j=0;j<5;j++) layer(berry,32+Math.round(8*Math.sin(j*1.26)),50+Math.round(8*Math.cos(j*1.26)),5,5,14,3)
      layer(gold,32,50,6,6,17,4)
    }
    if(i!==30) face(i===32?68:i===33?37:i===35?68:50,i===35?48:56,i===35?14:i===32?18:25,[.85,1,.68,.9,1,.67][i-30])
  }
  // Tiny details are last so the painted thumbnail and the pendant agree.
  const petal = (x,y,z,r,color=white) => {
    for(let k=0;k<5;k++){
      const a=k*TAU/5
      layer(color,x+Math.sin(a)*r*.56,y-Math.cos(a)*r*.56,r*.426,r*.473,z,r*.34,k*72)
    }
    layer(gold,x,y,r*.383,r*.377,z+1,r*.37)
  }
  if(i===0) {
    layer(blush,57,22,2.6,12,1.1,1.42,-10)
    starlet(23,63,4,14)
    for(const d of [-1,1])layer(cream,29+4*d,78-d*3,1.46,1.58,13.5,1.32)
  }
  if(i===1) {
    layer(brown,50,57,4,2.96,29,2.32)
    pair('#99634b',18,39,3.7,1.16,19.5,2,23)
  }
  if(i===2||i===4) {
    pair(i===2?'#e59a61':cream,6,31,2,5.2,15,2,15)
    for(const d of [-1,1])for(let j=0;j<2;j++)layer(brown,50+d*23,56+j*4,5.3,.71,20,1.33,d*(j?14:-6))
    layer(i===2?berry:brown,50,55,2.88,2.2,28,1.69)
  }
  if(i===3) {
    layer(brown,50,57,4.4,3.1,28.77,2.33)
    pair(white,18,74,7.2,5.5,18.2,4.65,-23)
    layer(blush,50,73,9,7,27,3,0,heart)
  }
  if(i===5) {
    layer(brown,50,58,3.22,2.46,28,2)
    pair(mint,6.3,81,6.67,4.1,15.8,2.77,26)
    layer(gold,50,81,3.56,3.56,19,2)
  }
  if(i===6) {
    layer('#d1843e',50,34,25,4.5,22,2.5)
    layer('#d1843e',63,39,3.32,6.8,23,2.01)
    layer(cream,30,43,1.67,3.1,24.1,1.3,33)
  }
  if(i===7) {
    layer(blush,30,23,2.07,21,14,2,-19)
    for(let j=0;j<3;j++)layer(white,25+2.36*j,8+7*j,2.13,1.7,16.1,1.54,-19)
    layer(white,63,12,2,2.34,18.6,1.4,31)
    for(let j=0;j<6;j++)layer(j%2?cream:'#bcf9e7',35+j*6,73+(j%2)*6,1.57,1.73,18.77,1.24)
  }
  if(i===8) {
    pair(cream,5,16,1.2,2.16,13.4,1.04)
    layer(cream,50,24,1.02,1.8,14.7,.73)
    for(let j=0;j<6;j++)layer(white,25+j*10,40,5.63,j%2?4.69:3,25.3,3.31)
  }
  if(i===9) {
    for(const d of [-1,1])for(let j=0;j<3;j++)layer('#ffdc92',50+d*(j-1)*8,73+j*4,12,.997,18.2,.75,d*32)
    layer(white,36,23,3.33,5.25,18.3,2.13,36)
    starlet(69,37,8,17)
  }
  if(i===10) {
    for(let j=0;j<7;j++)layer(white,24+j*8.61,55,4.7,3.32,21.4+5.21*Math.sin(j*PI/6),2.64)
    pair(blush,23,62,2.8,2.9,20.11,1.12)
  }
  if(i===11) {
    layer(cream,50,75,16,10,13.4,2.78)
    face(50,74,16.6,.713)
  }
  if(i===12||i===15) {
    for(let j=0;j<6;j++)layer(i===12?gold:blush,35+j*6,39+3*Math.cos(j*1.27),1.78,1.76,23.3,1.5)
    if(i===15)petal(68,63,17.4,6)
  }
  if(i===13)petal(70,32,12,6.3)
  if(i===14) {
    for(let j=0;j<5;j++)layer(cream,35+j*7.5,69+3*(j%2),1.56,2.83,25.81,1.1)
    pair(cream,16,41,1.6,2.66,25.6,1.24)
    petal(40,23,16,7.44)
  }
  if(i===16) {
    layer(blush,50,64,8,3,25.33,1.42,0,heart)
    starlet(32,33,6.67,25.1)
  }
  if(i===17)petal(63,27,17.2,7.4)
  if(i===18||i===21) {
    layer(white,i===18?41:42,i===18?35:36,2.38,5.1,i===18?15.4:26.6,1.3,27)
    starlet(65,62,4,i===18?15.6:25.9)
  }
  if(i===19) {
    pair(sky,14,80,3.5,6,6,4,12,point)
  }
  if(i===20) pair(gold,22,58,2.1,2.1,12,1.8)
  if(i===22) {
    layer(gold,50,61,34,3.1,23.6,3.6,-19)
    layer(cream,34,33,2.51,5.11,18.8,1.98,35)
  }
  if(i===23) {
    for(const d of [-1,1])layer(cream,50+d*12,52,2.12,27,26.38,1.12,d*17)
    layer(cream,50,83,9.91,2,10.44,1.45)
    starlet(50,62,6.55,26)
  }
  if(i===25) {
    pair(mint,20,31,11,10,13.63,7)
    pair(brown,20,30,4,4,20.59,2)
    pair(white,21,29,1.17,1.22,22.1,1.1)
    pair(blush,17,51,5,2.8,22,2)
    pair(brown,5,55,6.1,1.14,25,1.8,-18)
  }
  if(i===26)pair('#ab424f',4,60,1.68,2.84,28.43,1.69)
  if(i===28)pair(white,22,31,7.3,7.66,9.5,3.8)
  if(i===29)petal(29,35,20.5,8,blush)
  if(i===30) {
    layer(blush,24,39,7.62,3.32,16.8,1.7,0,soft)
    layer(cream,78,39,5.62,5.99,17.4,1.95,0,star)
  }
  if(i===31) {
    pair(white,19,57,1.98,4,20.7,1.6,31)
    petal(51,72,21.1,6.6,cream)
  }
  if(i===32) {
    layer(blush,50,23,7,6,5,4,15,heart)
    for(const x of [22,58])layer(white,x,50,2.21,3.86,14.39,1.31,35)
  }
  if(i===33) {
    for(const d of [-1,1])layer(sky,42+d*6,22,3.43,7.9,0,3.58,d*24,point)
    layer(white,48,63,7,2.2,24,1.98)
  }
  if(i===34) {
    layer(cream,65,45,2.8,5.6,20,2.33,-34)
    layer(white,39,61,1,2.67,24.7,1.1,26)
    starlet(35,72,5.14,21)
  }
  if(i===35) {
    layer(gold,73,32,2.26,7.11,13.51,1.83,4,soft)
    pair(plum,17,67,10,1.41,13.53,1.39,7)
  }
  return { id: 'original_' + i, title, parts, depth, price: [16,22,24,18,20,28][i%6], original: true }
}
export const foundingShelf = titles.map(seed)
