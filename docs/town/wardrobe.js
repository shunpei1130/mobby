import { T, group, mesh, box, cylinder, wire, ball, ring, badge, PI, TAU, sin, cos } from './primitives.js'

// The rows follow the six 16-character sets in residents.js.
// Fur, cloth, trim, cut and signature prop were chosen using the original illustrations.
const wardrobe = [
  'fff6ed d93562 f7cc68 blazer mic',
  'ffebdc e34238 fff8e3 sports baton',
  'a3c4d5 243858 72dcec blazer music',
  'fff6ec 282638 f8cc69 uniform cone',
  '475684 1f2e52 84cfff uniform phone',
  'd9c19d 3a5274 eea553 jacket towel',
  'adaaa3 858487 514951 plain pen',
  'e3d5f1 f1e9fb 764cb1 hoodie plane',
  'acc2cf 408dc5 fffdfa band ticket',
  'bde4d9 87c8ae fcfdea uniform board',
  'efd9d2 2f3149 f38eb0 ribbon book',
  'e6d493 374467 e6b03f blazer medal',
  'f9f5ed 54697e d44239 plain pen',
  'cee1bf 87623c fff2c2 plain book',
  'a3e4dd e7f3f2 599fd8 coat flask',
  'b1bdda 23355c d55843 tie pen',
  'f8efe2 298751 f2f8e6 jacket paper',
  'f2eed9 9cbb5d fab35e plain lunch',
  'fab396 fa926a e65e3e plain letter',
  'cda4e6 865ac2 d34489 plain letter',
  'f493a4 31264a f55a7e ribbon phone',
  'eadecc 42add1 f68a4c plain snack',
  'ffd4df f87cab fff0c7 plain camera',
  '84b7cb 2d4159 69dcfc plain phone',
  'f9f3e9 d5a437 ffd65f plain medal',
  'cbe1ab 81b06d f6ddb3 plain book',
  '94b7d9 406dc3 ffcfaf plain phone',
  'f4ebd2 bc8968 9c7861 plain letter',
  'f9f7ee efad45 fff0c9 plain camera',
  'fec1cd f77696 fef6f0 plain bag',
  'f9ac8a f26857 ffd258 plain phone',
  '8190b5 243450 55649f plain call',
  'fff3d8 f5eacc bf9454 robe cup',
  'f7e8d0 f8f5e9 91c2eb jacket paper',
  'f9a9ba 857791 f8a1cb hoodie phone',
  '6d608d 342947 9669be scarf phone',
  'f6f7ef d7f2f5 5ad4db hoodie phone',
  '94a4bc 4d6075 b3bac9 hoodie phone',
  'fee7de f998ac fffff4 ribbon bow',
  'bdb6e1 55428a 211a57 hood phone',
  'ffdec2 f3a945 ffede8 hoodie letter',
  '646687 373660 866692 hood game',
  'f05e8a c43258 ffd8ec hoodie phone',
  'c4a0c7 a55a4d d74553 hoodie heart',
  'dbdce4 282d42 f35b52 blazer phone',
  'f9e2b9 d39771 fcdfb2 hoodie snack',
  'fff3e8 e4428c 56dae1 hoodie phone',
  '8dddc2 80dcc0 876cae hoodie flask',
  'f9a9c1 db5343 ffd044 jacket light',
  'ffa7be 6ad4e7 fff5df lanyard phone',
  'e78aa1 dd789a 535363 jacket mic',
  'fc93bd da84b6 8d48a0 hoodie camera',
  'dbb6ec d0a8e5 9574cc hoodie phone',
  'd7a9e6 7ccf9d f5d2a3 bag phone',
  'c8a4e9 bfdafa 722aaa cape ticket',
  'e2c5ef f0aeb7 fff8de bag book',
  'eadbc2 d3a842 fffcd1 band ticket',
  'efdec1 66c2df fff0d2 jacket board',
  'dbc4a5 514f5d ffc969 bag ticket',
  'f4e6cc 319163 d1f1bd scarf paper',
  '8dd0b0 e03f69 ffeac7 jacket phone',
  'a8e3ce 6ba4e4 4338ad lanyard book',
  '8bcab7 365f94 7c7fdc scarf flask',
  'abd1ae 317955 f6e3ac blazer letter',
  'ffddd0 f7e4cf e8868c blazer bouquet',
  '344778 1b2e56 ffe590 cape star',
  'f1bd84 fbd994 fff1c8 hoodie heart',
  '97bdd4 739ac0 c4eafc coat umbrella',
  'bcddc6 c5d7de fff2d5 jacket balloon',
  '8677a8 544777 dbc1ff cape moon',
  '95cae1 f5faf5 629bdc jacket bouquet',
  'de9962 ab6338 f7be5c cape lantern',
  'ef8d97 3e7991 ffd15a uniform flag',
  '963a52 632e4b f0c582 blazer letter',
  'feb65e f9e8ce ffbf4b blazer bouquet',
  '9bbba4 89a18b e2dfc2 robe blanket',
  '9dcacd b49752 f9db8d uniform map',
  '51679d 293a67 a7ceff cape bouquet',
  'ebbbd5 d5a9bd ffd783 blazer frame',
  '25335c 162043 e7bd78 blazer lantern',
  'd0aedb 645544 f1bd4c dress sparkle',
  'b3a0e8 ef582c 353953 dress sparkle',
  'e48ad9 e3396c ffdfec dress cup',
  'c2c5f4 5398cf bbfaff dress board',
  'f4e7cd c2b9af d1a64c suit ticket',
  'e6cfb9 b79f81 fcf2c3 robe cup',
  'f5d068 ffd467 40b6c8 bag camera',
  'f7da93 f6e6c0 d6a735 suit tray',
  'e9bcb0 6d3fad fac7dc dress ticket',
  'ffd7d2 f69db4 fcead0 dress cup',
  'e1ccc7 2b2934 e4b854 dress sparkle',
  'f5c6d3 9ce2eb f6c2de bag camera',
  '75b2ab ceaf88 3d445e robe cup',
  'aad5bb e7e2b6 7ea269 jacket flag',
  '90b4ae 3c6089 e5e6de band board',
  'a0d6bf d8ad80 eecfac scarf cup'
].map((row, i) => {
  const [fur, cloth, trim, cut, item] = row.split(' ')
  return {
    fur: parseInt(fur, 16),
    cloth: parseInt(cloth, 16),
    trim: parseInt(trim, 16),
    cut,
    item,
    sleepy: [6, 23, 31, 33, 35, 37, 39, 41, 44, 50, 62, 70, 80, 84, 88, 90, 92, 94].includes(i),
    glam: [38, 80, 81, 82, 89, 91].includes(i)
  }
})
export const design = i => wardrobe[i]
const ivory = 0xfffae9,
  ink = 0x433138,
  gold = 0xf4bc4a
// Each outfit follows the same superellipse as the plush body.
function fitted(g, shell, c, cut) {
  const n = 36,
    rows = 6,
    points = [],
    indices = []
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= n; i++) {
      const a = (TAU * i) / n
      const open = Math.abs(sin(a * 0.5)) * 2
      const top =
        cut === 'dress' ? -0.2 - 0.15 * Math.max(0, 1 - open * 3) : Math.min(0.164, -0.59 + open * 1.106)
      const bottom = cut === 'dress' ? -1.414 : -1.153
      const [x, y, z] = shell(a, bottom + ((top - bottom) * j) / rows)
      const extra = cut === 'dress' ? 1.448 - 0.4 * (j / rows) : 1.035
      points.push(x * extra, y - 0.046, z * (extra + 0.038))
      if (j !== rows && i !== n) {
        const k = j * (n + 1) + i
        indices.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(g, geo, c)
}
export function costume(g, d, shell) {
  const { cloth: c, trim: k, cut } = d
  if (['blazer', 'uniform', 'coat', 'tie', 'ribbon', 'jacket', 'suit', 'dress', 'robe'].includes(cut)) {
    fitted(g, shell, c, cut)
    for (let j of [-1, 1]) {
      if (cut !== 'dress')
        wire(
          g,
          k,
          [
            [j * 0.617, 0.052, 0.372],
            [j * 0.486, -0.116, 0.521],
            [j * 0.341, -0.209, 0.603],
            [0, -0.57, 0.604]
          ],
          0.022,
          10
        )
      else {
        ball(g, k, j * 0.109, -0.47, 0.634, 0.122, 0.079, 0.059).rotation.z = j * 0.349
        ball(g, ivory, j * 0.412, -0.605, 0.525, 0.035)
      }
    }
    if (cut === 'ribbon') {
      for (let j of [-1, 1]) ball(g, k, j * 0.122, -0.218, 0.668, 0.158, 0.084, 0.048).rotation.z = 0.32 * j
      ball(g, k, 0, -0.214, 0.686, 0.067)
    } else if (cut === 'tie' || cut === 'blazer') {
      box(g, k, 0, -0.342, 0.646, 0.112, 0.368, 0.072, 0.031)
      ball(g, k, 0, -0.197, 0.67, 0.084, 0.064, 0.051)
    } else if (cut === 'uniform')
      for (let j = 0; j < 3; j++) ball(g, gold, 0, -0.338 - j * 0.132, 0.644, 0.039)
    else if (cut === 'robe') box(g, k, 0, -0.631, 0.511, 0.911, 0.091, 0.095)
  } else if (['hoodie', 'scarf', 'cape', 'hood'].includes(cut)) {
    const collar = ring(g, c, 0, -0.57, 0, 0.808, 0.099, true)
    collar.scale.y = 0.751
    if (cut === 'hood') {
      const hood = ring(g, c, 0, 0.039, -0.038, 0.818, 0.159)
      hood.scale.y = 1.049
    }
    if (cut === 'hoodie' || cut === 'hood') {
      for (let j of [-1, 1]) {
        cylinder(g, k, j * 0.097, -0.689, 0.67, 0.021, 0.224)
        ball(g, ivory, j * 0.097, -0.805, 0.67, 0.029)
      }
    } else if (cut === 'cape') {
      box(g, c, 0, -0.296, -0.587, 1.548, 1.047, 0.272, 0.13)
      badge(g, k, 'star', 0, -0.55, 0.688, 0.104)
    } else box(g, c, 0.431, -0.618, 0.52, 0.228, 0.414, 0.14, 0.066).rotation.z = 0.27
  } else if (cut === 'sports') {
    const tie = ring(g, c, 0, 0.582, 0, 0.714, 0.065, true)
    tie.scale.y = 0.779
    box(g, c, 0, 0.61, 0.498, 1.311, 0.096, 0.089, 0.041)
    for (let j of [-1, 1])
      box(g, c, 0.342 * j, 0.488, 0.589, 0.303, 0.061, 0.069, 0.025).rotation.z = j * 0.223
  } else if (cut === 'lanyard' || cut === 'bag') {
    wire(
      g,
      c,
      [
        [-0.67, 0.013, 0.379],
        [-0.405, -0.235, 0.612],
        [0.075, -0.403, 0.679],
        [0.543, -0.542, 0.527]
      ],
      0.033
    )
    box(g, c, 0.494, -0.521, 0.548, 0.415, 0.323, 0.183, 0.058)
    badge(g, k, 'heart', 0.491, -0.483, 0.656, 0.088)
    if (cut === 'lanyard')
      wire(
        g,
        k,
        [
          [0.647, -0.01, 0.37],
          [0.413, -0.137, 0.543],
          [0, -0.412, 0.696]
        ],
        0.032
      )
  } else if (cut === 'band') box(g, c, 0.712, -0.17, 0.293, 0.301, 0.171, 0.261, 0.072)
}
export function accessory(arm, d) {
  const { trim: k, cloth: c, item } = d
  const a = group(arm, 0.159, -0.147, 0.335)
  a.rotation.z = -0.275
  if (['book', 'board', 'paper', 'letter', 'map', 'ticket', 'frame'].includes(item)) {
    const w = item === 'book' ? 0.624 : 0.43
    box(a, item === 'letter' ? 0xedca94 : item === 'book' ? c : ivory, 0, 0, 0, w, 0.401, 0.059, 0.03)
    if (item === 'letter') {
      wire(
        a,
        0xb38a5b,
        [
          [-0.19, 0.174, 0.031],
          [0, 0.013, 0.032],
          [0.19, 0.174, 0.031]
        ],
        0.013
      )
      badge(a, 0xe45768, 'heart', 0, 0.024, 0.04, 0.062)
    } else if (item === 'book') {
      for (let j of [-1, 1])
        box(a, ivory, j * 0.15, 0.024, 0.044, 0.287, 0.38, 0.042, 0.011).rotation.y = -j * 0.137
    } else if (item === 'frame') {
      for (let j of [-1, 1]) {
        box(a, gold, j * 0.213, 0, 0.04, 0.066, 0.49, 0.072)
        box(a, gold, 0, j * 0.2, 0.04, 0.468, 0.067, 0.067)
      }
      badge(a, c, 'heart', 0, 0, 0.057, 0.133)
    } else {
      for (let j = -1; j < 2; j++)
        box(a, j === 1 ? c : 0xb0b1b2, 0, j * 0.084, 0.041, j === 1 ? 0.267 : 0.32, 0.026, 0.015, 0.006)
    }
  } else if (['phone', 'call', 'game', 'camera', 'music'].includes(item)) {
    if (item === 'call') a.position.y = 0.113
    if (['game', 'camera'].includes(item)) a.rotation.z = PI * 0.5
    box(a, item === 'phone' ? c : ink, 0, 0.089, 0, 0.317, 0.531, 0.087, 0.04)
    if (item === 'camera') {
      cylinder(a, k, 0, 0.088, 0.044, 0.128, 0.089).rotation.x = PI / 2
      ball(a, ink, 0, 0.088, 0.09, 0.087, 0.087, 0.046)
    } else {
      box(a, 0xabdef3, 0, 0.113, 0.047, 0.271, 0.379, 0.024, 0.016)
      badge(a, k, 'heart', 0, 0.127, 0.066, 0.09)
      ball(a, ivory, 0, -0.122, 0.051, 0.022)
    }
  } else if (['star', 'heart', 'moon', 'balloon', 'lantern', 'medal', 'sparkle'].includes(item)) {
    const shape = item === 'heart' || item === 'balloon' ? 'heart' : item === 'moon' ? 'moon' : 'star'
    wire(
      a,
      0xbd905e,
      [
        [0, -0.111, 0],
        [0.036, 0.162, 0],
        [0, 0.417, 0]
      ],
      0.018,
      7
    )
    if (item === 'lantern') {
      box(a, 0xffdd76, 0, 0.386, 0.005, 0.281, 0.374, 0.262)
      cylinder(a, wood(), 0, 0.584, 0, 0.228, 0.151, 0.059)
    } else if (item === 'medal') {
      cylinder(a, gold, 0, 0.38, 0, 0.224, 0.103).rotation.x = PI / 2
      badge(a, ivory, 'star', 0, 0.376, 0.056, 0.119)
    } else {
      badge(
        a,
        item === 'heart' ? 0xfb7669 : item === 'balloon' ? 0x8ee1af : gold,
        shape,
        0,
        0.433,
        0,
        0.245
      )
      ball(a, ivory, -0.064, 0.487, 0.061, 0.041)
    }
  } else if (['mic', 'light', 'pen', 'baton', 'cone', 'flag', 'umbrella', 'plane'].includes(item)) {
    cylinder(a, item === 'mic' ? ink : c, 0, 0.131, 0, 0.04, 0.711)
    if (item === 'mic') ball(a, 0x73717e, 0, 0.513, 0, 0.132, 0.164, 0.131)
    if (item === 'light' || item === 'baton') box(a, k, 0, 0.421, 0, 0.133, 0.543, 0.139, 0.063)
    if (item === 'pen') cylinder(a, ink, 0, 0.539, 0, 0.039, 0.14, 0.003)
    if (item === 'cone') cylinder(a, ivory, 0, 0.434, 0, 0.076, 0.341, 0.229).rotation.z = -0.93
    if (item === 'flag') {
      box(a, k, 0.184, 0.411, 0, 0.381, 0.224, 0.056)
      badge(a, c, 'star', 0.183, 0.416, 0.035, 0.085)
    }
    if (item === 'umbrella') {
      cylinder(a, ink, 0, 0.749, 0, 0.029, 1.43)
      cylinder(a, 0x485a86, 0, 1.401, 0, 0.767, 0.286, 0.08, 9)
    }
    if (item === 'plane') cylinder(a, ivory, 0, 0.426, 0, 0.22, 0.498, 0.012, 3).rotation.z = -0.936
  } else if (item === 'bouquet') {
    for (let i = -1; i <= 1; i++) {
      cylinder(a, 0x6da557, i * 0.087, 0.211, 0, 0.028, 0.58).rotation.z = -i * 0.374
      for (let j = 0; j < 5; j++)
        ball(
          a,
          i ? c : k,
          i * 0.146 + 0.074 * sin((j * TAU) / 5),
          0.41 + cos(i) * 0.198 + 0.074 * cos((j * TAU) / 5),
          0,
          0.067
        )
      ball(a, gold, i * 0.146, 0.41 + cos(i) * 0.198, 0.044, 0.055)
    }
  } else if (item === 'flask') {
    ball(a, k, 0, 0.115, 0.027, 0.179)
    cylinder(a, 0xbbe4ee, 0, 0.326, 0.027, 0.077, 0.272)
    ring(a, ivory, 0, 0.464, 0.027, 0.088, 0.018, true)
  } else if (item === 'bow') {
    for (let j of [-1, 1]) ball(a, c, j * 0.107, 0.179, 0, 0.147, 0.114, 0.094)
    ball(a, k, 0, 0.18, 0.092, 0.078)
  } else if (['bag', 'towel', 'blanket', 'lunch'].includes(item)) {
    box(a, item === 'bag' ? c : k, 0, 0.076, 0, 0.423, 0.358, 0.223, 0.087)
    ring(a, c, 0, 0.238, 0, 0.123, 0.029)
    badge(a, ivory, 'heart', 0, 0.085, 0.127, 0.076)
  } else {
    cylinder(a, c, 0, 0.126, 0, 0.148, 0.317, 0.172)
    ring(a, k, 0.149, 0.135, 0, 0.083, 0.025)
    cylinder(a, ivory, 0, 0.283, 0, 0.154, 0.024)
    if (item === 'tray') cylinder(a, gold, 0, -0.063, 0, 0.287, 0.047)
  }
}
function wood() {
  return 0xb67945
}
