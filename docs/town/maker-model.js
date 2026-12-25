// A drawing is data, never SVG markup, a URL, or executable model output.
// Each layer is [hex, x, y, halfWidth, halfHeight, degrees, ...optional local outline pairs].
// Positions are on a 100 × 100 sketchpad. Depth profiles are generated only after approval.
export const studios = ['atelier', 'press']
export const studioArea = key => studios.includes(key)
export const DISPLAY_SLOTS = 4
export const RECORD_LIMIT = 420
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(id)
const short = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max
const finite = (n, a, b) => Number.isFinite(n) && n >= a && n <= b
const flag = (v, ids) => Array.isArray(v) && new Set(v).size === v.length && v.every(id => ids.has(id))
export function validDrawing(parts) {
  if (!Array.isArray(parts) || parts.length < 1 || parts.length > 48) return false
  return parts.every(p => Array.isArray(p) && (p.length === 6 || (p.length >= 12 && p.length <= 70 && !(p.length % 2))) &&
    typeof p[0] === 'string' && /^#[a-f0-9]{6}$/i.test(p[0]) &&
    finite(p[1], -10, 110) && finite(p[2], -10, 110) &&
    finite(p[3], 0.1, 64) && finite(p[4], 0.1, 64) && finite(p[5], -360, 360) &&
    p.slice(6).every(v => finite(v, -150, 150)))
}
export function validVolume(parts, depth) {
  return validDrawing(parts) && Array.isArray(depth) && parts.length === depth.length &&
    depth.every(d => Array.isArray(d) && d.length === 6 && finite(d[0], -55, 65) &&
      finite(d[1], .1, 56) && d.slice(2, 4).every(v => finite(v, -90, 90)) &&
      d.slice(4).every(v => finite(v, -70, 70)))
}
const record = v => !!v && typeof v === 'object' && !Array.isArray(v)
const signed = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v)
const draftPicture = v => record(v) && short(v.title, 38) && signed(v.proof) && validDrawing(v.parts)
const pitch = v => record(v) && short(v.title, 42) && short(v.kicker, 36) &&
  Number.isInteger(v.cover) && finite(v.cover, 0, 5)
export function validDraft(key, d) {
  if (!studioArea(key) || !record(d) || !Array.isArray(d.history) || d.history.length > 12 ||
      !d.history.every(t => record(t) && ['me', 'host'].includes(t.role) && short(t.text, 180)) ||
      !Array.isArray(d.chips) || d.chips.length > 4 || !d.chips.every(t => short(t, 32))) return false
  if (key === 'press') return !d.drawing && (!d.proposal || (pitch(d.proposal) && signed(d.proposal.proof)))
  return !d.proposal && (!d.drawing || draftPicture(d.drawing))
}
export function validIssue(v) {
  return pitch(v) && Array.isArray(v.pages) && v.pages.length === 3 &&
    v.pages.every(p => record(p) && short(p.heading, 32) && short(p.text, 185))
}
export function validCharm(c) {
  return c && short(c.title, 38) && validVolume(c.parts, c.depth)
}
export function blankStudio() {
  return {
    first: '', works: [], boxed: [], display: [], carried: '', drafts: {}, pending: null,
    hidden: [], blocked: [], published: {}, hint: false
  }
}
export function validStudio(c) {
  if (!c || (c.first !== '' && !studioArea(c.first)) || !Array.isArray(c.works) ||
      c.works.length > RECORD_LIMIT || !record(c.drafts) || !record(c.published) ||
      !Object.entries(c.drafts).every(([key, d]) => validDraft(key, d)) ||
      (c.owner != null && !(typeof c.owner === 'string' && /^[0-9a-f-]{32,36}$/i.test(c.owner))) ||
      !Array.isArray(c.blocked) || !Array.isArray(c.hidden) ||
      !c.blocked.every(validId) || !c.hidden.every(validId)) return false
  const ids = new Set(), charms = new Set(), own = new Set()
  for (const work of c.works) {
    if (!work || !validId(work.id) || ids.has(work.id)) return false
    if (work.kind === 'book') {
      if (!validIssue(work)) return false
    } else if (work.kind === 'charm' && validCharm(work)) charms.add(work.id)
    else return false
    if (work.source !== 'market') own.add(work.id)
    ids.add(work.id)
  }
  if (c.pending && (!validId(c.pending.id) || ids.has(c.pending.id) || !draftPicture(c.pending))) return false
  if (!Object.entries(c.published).every(([id, listing]) =>
    c.owner && charms.has(id) && own.has(id) && typeof listing === 'string' && /^[a-f0-9]{28}$/.test(listing))) return false
  return flag(c.boxed, own) && flag(c.display, charms) && c.display.length <= DISPLAY_SLOTS &&
    (!c.carried || (charms.has(c.carried) && !c.display.includes(c.carried)))
}
export const workById = (s, id) => s.studio.works.find(work => work.id === id)
export const opens = (s, key) => studioArea(key) &&
  (s.journey !== 1 || s.points >= 13 || (s.points >= 7 && s.studio?.first === key))
export function chooseStudio(s, key) {
  if (!studioArea(key) || s.journey !== 1 || s.points < 7 || s.points >= 13 || s.studio.first) return false
  s.studio.first = key
  return true
}
export function addWork(s, work) {
  const c = s.studio
  if (c.works.length >= RECORD_LIMIT || workById(s, work.id) || !validId(work.id)) return false
  if (!(work.kind === 'book' ? validIssue(work) : work.kind === 'charm' && validCharm(work))) return false
  c.works.unshift(work)
  return true
}
export function buyDesign(s, item) {
  if (!opens(s, 'atelier') || !item || !validCharm(item) || !validId(item.id) ||
    !Number.isInteger(item.price) || item.price < 1 || item.price > s.coins ||
    s.studio.blocked.includes(item.author) || s.studio.hidden.includes(item.id)) return false
  const { id, title, parts, depth } = item
  if (!addWork(s, { id: 'shop_' + id, kind: 'charm', source: 'market', title, parts, depth, day: s.day })) return false
  s.coins -= item.price
  return true
}
export function arrangeWork(s, id, mode) {
  const work = workById(s, id)
  if (!work) return false
  const home = s.journey !== 1 || s.points >= 13
  const c = s.studio
  if (mode === 'box') {
    if (!home || work.source === 'market') return false
    c.boxed = c.boxed.includes(id) ? c.boxed.filter(k => k !== id) : [id, ...c.boxed]
    return true
  }
  if (work.kind !== 'charm') return false
  if (mode === 'carry') {
    c.display = c.display.filter(k => k !== id)
    c.carried = c.carried === id ? '' : id
    return true
  }
  if (mode !== 'stand' || !home) return false
  if (c.display.includes(id)) c.display = c.display.filter(k => k !== id)
  else {
    if (c.display.length >= DISPLAY_SLOTS) return false
    c.display.push(id)
    if (c.carried === id) c.carried = ''
  }
  return true
}
