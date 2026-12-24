import { roster } from './roster.js'
import { keepsakes } from './keepsakes.js'

export const guides = [
  {
    key: 'g0',
    name: 'わたぐもさん',
    gift: '木漏れ日チェア',
    voice: '君が初めて歩いた日の、小さな足跡を覚えてるよ。',
    cat: 'guide',
    job: '案内係',
    index: 96
  },
  {
    key: 'g1',
    name: 'つぼみさん',
    gift: 'たんぽぽの棚',
    voice: 'まだ芽が出なくても、土の中では根っこががんばってるよ。',
    cat: 'guide',
    job: '園芸係',
    index: 97
  },
  {
    key: 'g2',
    name: 'いとまるさん',
    gift: '糸巻きのランプ',
    voice: '君のために、空の色の糸をとっておいたんだ。',
    cat: 'guide',
    job: '仕立て係',
    index: 98
  }
]

export const residents = roster.map((person, index) => {
  const [gift, voice] = keepsakes[index]
  return { ...person, gift, voice, index }
})

export const characters = Object.fromEntries([...guides, ...residents].map(c => [c.key, c]))
export const profile = id => characters[id]
export const dayArea = (id, period, day) => {
  const i = profile(id).index
  if (i >= 96) return ['plaza', 'garden', 'market'][i - 96]
  return ['plaza', 'garden', 'woods', 'market', 'beach'][(i * 7 + period + day) % 5]
}
export const rank = pts => [3, 8, 16, 30].filter(t => pts >= t).length
export const titles = ['知り合い', '友だち', '仲良し', '親友', '大親友']
export const favorite = id =>
  ['cotton', 'wood', 'pearl', 'thread', 'petal', 'crystal', 'shell', 'honey'][(profile(id).index * 3) % 8]
