// Preserve the public model API while keeping the Web inbox out of other builds.
export * from './state.js'
import { grow, moveIn } from './state.js'
import { characters, profile } from './residents.js'

export function importRuns(s, queue) {
  const messages = [],
    ids = []
  for (const item of queue) {
    if (
      !/^[a-f0-9]{32}$/.test(item?.id) ||
      !Object.hasOwn(characters, item.key) ||
      profile(item.key).cat === 'guide'
    )
      continue
    ids.push(item.id)
    if (s.done[item.id]) continue
    const id = item.key,
      p = profile(id)
    if (s.friends[id]) {
      s.arrivals.push({ id, welcome: false })
      messages.push(grow(s, id, 3))
    } else {
      messages.push(
        moveIn(
          s,
          id,
          'はじめまして！',
          p.voice + '　街のどこかに「' + p.gift + '」を飾ってくれたらうれしいな。'
        )
      )
    }
    s.done[item.id] = true
  }
  return { messages, ids }
}
