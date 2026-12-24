import { ENCYCLOPEDIA_DATA } from './guide.js'

// Key the school result by both edition and code: the two editions swap the second axis.
const school = {
  ortp: 'がやみそ',
  orti: 'がやみう',
  orlp: 'がやこそ',
  orli: 'がやこう',
  ojtp: 'がおみそ',
  ojti: 'がおみう',
  ojlp: 'がおこそ',
  ojli: 'がおこう',
  qrtp: 'なやみそ',
  qrti: 'なやみう',
  qrlp: 'なやこそ',
  qrli: 'なやこう',
  qjtp: 'なおみそ',
  qjti: 'なおみう',
  qjlp: 'なおこそ',
  qjli: 'なおこう'
}
const stanNames = {
  こなはひ: '自担ロックオン現場モビー',
  こなはみ: '現場バイブス循環モビー',
  こなしひ: '孤高の単番現場モビー',
  こなしみ: '現場余韻反芻モビー',
  こうはひ: '即レス推し活サポーターモビー',
  こうはみ: '界隈カルチャー発信モビー',
  こうしひ: 'マイペース日課愛でモビー',
  こうしみ: '在宅アーカイブ司書モビー',
  まなはひ: '勝負所全力投下モビー',
  まなはみ: '現場レポまとめ役モビー',
  まなしひ: '最重要一点突破モビー',
  まなしみ: '成長見守りモビー',
  まうはひ: '一気見感情投下モビー',
  まうはみ: '週末ディグ解説モビー',
  まうしひ: 'マイペース深掘り鑑賞モビー',
  まうしみ: '箱ごと見守りモビー'
}
const axes = {
  love: 'あじすふ あじすひ あじもふ あじもひ あつすふ あつすひ あつもふ あつもひ ゆじすふ ゆじすひ ゆじもふ ゆじもひ ゆつすふ ゆつすひ ゆつもふ ゆつもひ'.split(
    ' '
  ),
  stan: Object.keys(stanNames),
  romance: 'HLTO HLTC HLAO HLAC HFTO HFTC HFAO HFAC SLTO SLTC SLAO SLAC SFTO SFTC SFAO SFAC'.split(' ')
}

export const roster = []
for (const cat of ['school_m', 'school_f', 'love', 'stan', 'romance', 'night']) {
  const list = ENCYCLOPEDIA_DATA.filter(p => p.cat === cat)
  list.forEach((item, i) => {
    const stem = item.img.split('/').pop().replace('.webp', '')
    let code = axes[cat]?.[i] || stem
    if (cat === 'school_m') code = school[stem]
    if (cat === 'school_f')
      code = school[stem.slice(0, 4)].replace(/[やお]/, a => (a === 'や' ? 'お' : 'や'))
    roster.push({
      ...item,
      key: cat + ':' + code,
      code,
      name: stanNames[code] || item.name
    })
  })
}
