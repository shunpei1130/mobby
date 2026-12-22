import { group, box, ball, ring, wire, bake, sin, cos, cylinder, badge, bloom } from './primitives.js'
import { flower } from './architecture.js'
import { dyes } from './props.js'
import { kind, index } from './goods.js'

const cream = 0xfff8e6,
  moss = 0x73b45a,
  wood = 0xa56b48,
  ink = 0x634449
export const blossoms = [
  cream,
  0xff8bb1,
  0xffdd45,
  0xb797ef,
  0x85d8f6,
  0xff8ea9,
  0xf65c5a,
  0xffa527,
  0xffa4a3
]
export function specimen(g, id, living = true) {
  const i = index(id),
    type = kind(id),
    c = dyes[i % 8],
    alt = dyes[(i + 3) % 8]
  if (type === 'fish') {
    const dark = living ? 0x3998a9 : c
    const body = group(g)
    if (i === 11 && !living) {
      ball(body, c, 0, 0.58, 0, 0.48, 0.39, 0.476)
      for (let j = -2; j <= 2; j++)
        wire(
          body,
          alt,
          [
            [j * 0.132, 0.444, 0],
            [j * 0.133 + 0.1, 0.152, 0.06],
            [j * 0.122, 0, 0.116]
          ],
          0.048
        )
    } else {
      const h = i === 9 ? 0.407 : i === 5 ? 0.131 : 0.269
      ball(body, dark, 0.061, 0.002, 0, 0.483, h, 0.279)
      for (let d of [-1, 1]) {
        ball(body, dark, -0.407, 0.015, d * 0.102, 0.214, 0.067, 0.151).rotation.y = 0.414 * d
        if (!living) {
          ball(body, alt, -0.094, 0.012, d * 0.24, 0.153, 0.106, 0.072).rotation.z = -0.462
          ball(body, ink, 0.313, 0.076, d * 0.222, 0.044)
        }
      }
      if (!living)
        for (let j = 0; j < i % 4; j++)
          ball(body, cream, 0.115 - j * 0.126, h * 0.821, 0.082, 0.041, 0.052, 0.091)
    }
    bake(body)
    if (living) {
      for (let j = 0; j < 2; j++) {
        const circle = group(g)
        ring(circle, j ? 0xd8fbfc : 0x99eeff, 0, 0.097, 0, 0.581 + j * 0.18, 0.025, true)
        bake(circle)
      }
      g.userData.tick = t => {
        body.position.x = 0.23 * sin(t * 0.873)
        body.rotation.y = 0.56 * cos(t * 2.45)
      }
    }
    return
  }
  if (type === 'bug') {
    const body = group(g),
      flaps = []
    ball(body, ink, 0, 0.008, 0, 0.072, 0.218, 0.087)
    ball(body, ink, 0, 0.181, 0.024, 0.091)
    for (let d of [-1, 1]) {
      wire(
        body,
        ink,
        [
          [d * 0.041, 0.23, 0.036],
          [d * 0.095, 0.316, 0.038],
          [d * 0.162, 0.334, 0.041]
        ],
        0.014,
        5
      )
      const joint = group(body)
      if ([1, 6, 8, 9].includes(i)) {
        ball(joint, i === 1 ? 0xea5856 : c, d * 0.11, 0, 0, 0.132, 0.213, 0.151)
        for (let k = 0; k < 3; k++)
          ball(joint, ink, d * (0.109 + sin(k * 4) * 0.039), 0.05 - k * 0.083, 0.148, 0.033)
      } else {
        for (let j of [-1, 1]) {
          const w = ([3, 7, 10].includes(i) ? 0.076 : 0.203) * (j < 0 ? 0.75 : 1)
          ball(joint, j > 0 ? c : alt, d * 0.214, j * 0.112, 0, 0.219, w, 0.075).rotation.z = d * j * 0.41
          ball(joint, cream, d * 0.268, j * 0.147, 0.067, 0.071, w * 0.34, 0.024)
        }
      }
      flaps.push(bake(joint))
    }
    bake(body)
    if (i === 11) bloom(g, 0xffed8b, 0, -0.136, 0, 0.99)
    body.rotation.x = -0.41
    if (living)
      g.userData.tick = t => {
        body.position.set(0.24 * sin(t * 1.18), 0.17 * sin(t * 2.41), 0.17 * cos(t * 1.553))
        body.rotation.z = 0.461 * sin(t * 1.18)
        for (let j = 0; j < flaps.length; j++)
          flaps[j].rotation.y = (j ? -1 : 1) * (0.526 + 0.411 * sin(t * 14.7))
      }
    return
  }
  if (type === 'plant' || type === 'seed') {
    if (type === 'seed') {
      box(g, 0xeeb975, 0, 0, 0, 0.764, 0.836, 0.23, 0.088)
      box(g, 0xffecbf, 0, 0.37, 0, 0.805, 0.173, 0.251, 0.05)
      flower(g, 0, -0.029, 0.129, blossoms[i], 0.28)
    } else plantModel(g, i, 2)
  } else if (id === 'cotton') {
    for (let d of [-1, 0, 1])
      ball(g, d ? cream : 0xffffff, d * 0.247, d ? -0.077 : 0.08, 0, 0.252, 0.258, 0.256)
    for (let d of [-1, 1]) ball(g, moss, d * 0.118, -0.296, 0, 0.204, 0.073, 0.087).rotation.z = d * 0.35
  } else if (id === 'thread') {
    cylinder(g, 0x8bd6e6, 0, 0, 0, 0.281, 0.628)
    for (let d of [-1, 1]) cylinder(g, wood, 0, d * 0.32, 0, 0.351, 0.087)
    for (let j = 0; j < 5; j++) ring(g, dyes[j], 0, -0.19 + 0.09 * j, 0, 0.261, 0.044, true)
  } else if (id === 'wood') {
    for (let d of [-1, 1]) {
      const log = group(g, 0, 0.067 * d, 0)
      log.rotation.z = 1.535 + d * 0.57
      cylinder(log, wood, 0, 0, 0, 0.077, 1.044, 0.107, 8)
      cylinder(log, cream, 0, 0.526, 0, 0.08, 0.022, 0.079, 8)
      ball(log, moss, 0.093, -0.29, 0, 0.066, 0.177, 0.05).rotation.z = -0.457
    }
  } else if (id === 'petal') {
    flower(g, 0, 0, 0, 0xff839a, 0.398)
    ball(g, moss, 0.327, -0.253, 0, 0.193, 0.081, 0.063).rotation.z = 0.499
  } else if (id === 'shell') {
    for (let j = -3; j <= 3; j++)
      ball(
        g,
        j % 2 ? 0xffbec4 : 0xff999e,
        0.211 * sin(j * 0.496),
        0.069 + 0.151 * cos(j * 0.496),
        0,
        0.15,
        0.316,
        0.166
      ).rotation.z = -j * 0.418
    ball(g, cream, 0, -0.232, 0, 0.205, 0.114, 0.179)
  } else if (id === 'pearl') {
    badge(g, 0x64c7ee, 'drop', 0, 0, 0, 0.483)
    ball(g, cream, 0.056, -0.055, 0.102, 0.046, 0.098, 0.038)
  } else if (id === 'crystal') {
    badge(g, 0xffd645, 'star', 0, 0, 0, 0.452)
    badge(g, cream, 'star', 0.331, 0.331, 0, 0.178)
  } else if (id === 'honey') {
    cylinder(g, 0xffb044, 0, 0, 0, 0.282, 0.551, 0.3)
    cylinder(g, 0xdd8050, 0, 0.303, 0, 0.315, 0.158)
    badge(g, cream, 'heart', 0, -0.029, 0.303, 0.135)
  }
  bake(g)
}
export function plantModel(g, i, stage) {
  const base = group(g)
  if (!stage) {
    for (let j = -1; j <= 1; j++) ball(base, 0xd3a06a, j * 0.241, 0.089, 0.045, 0.156, 0.121, 0.176)
  } else {
    const fruit = i >= 6,
      big = stage >= 2
    if (fruit && big) {
      cylinder(base, wood, 0, 0.566, 0, 0.102, 1.077, 0.077)
      for (let k = -1; k <= 1; k++)
        ball(base, moss, k * 0.351, 1.144 - 0.176 * Math.abs(k), 0, 0.49, 0.525, 0.523)
      for (let k = -1; k <= 1; k++)
        ball(base, blossoms[i], k * 0.401, 1.229 - 0.335 * Math.abs(k), 0.434, 0.152)
    } else {
      for (let j = -1; j < 2; j++) {
        const h = (big ? 0.704 : 0.28) + cos(j * 3.223) * 0.085,
          x = j * 0.364,
          z = (j % 2) * 0.163
        cylinder(base, moss, x, h * 0.5, z, 0.029, h)
        for (let d of [-1, 1])
          ball(base, moss, x + d * 0.086, h * 0.74, z, 0.162, 0.061, 0.071).rotation.z = d * 0.511
        if (big) {
          flower(base, x, h, z, i === 5 ? dyes[j + 2] : blossoms[i], i === 2 ? 0.342 : 0.251)
          if (i === 2) ball(base, 0xa46547, x, h, z + 0.042, 0.155, 0.158, 0.06)
        }
      }
    }
  }
  bake(base)
  return base
}
export function crop(root, row, day) {
  if (!row) return
  const g = group(root, 0, 0.244, 0)
  plantModel(g, row.n, day - row.day)
  if (row.water === day) {
    badge(g, 0x79dcff, 'drop', 0.519, 0.316, 0.495, 0.156)
    bake(g)
  }
}
