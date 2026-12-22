export function random(seed = 1) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) | 0) >>> 0) / 4294967296
}
export function seeded(str) {
  let h = 27
  for (const s of str) h = (Math.imul(h, 31) + s.codePointAt(0)) >>> 0
  return h
}
