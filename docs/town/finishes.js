// The name and finishes belong to the player, not a piece of furniture.
// Moving the house or putting it away never loses the contents or the palette.
export const finishes = {
  roof: [
    ['みかん', 0xffaf52, 0xdb7335, 0xffe9bd],
    ['いちごミルク', 0xf48ea2, 0xc25a73, 0xffecdd],
    ['ラムネ', 0x70c2eb, 0x4a8dc4, 0xfff5df],
    ['若葉', 0x9ec760, 0x649348, 0xffefbd],
    ['すみれ', 0xb896e7, 0x815fae, 0xffede2],
    ['ココア', 0xac7358, 0x804836, 0xffe5b4]
  ],
  wall: [
    ['ミント', 0x79bfaf, 0x91c3aa, 0xffebc9, 0xffdfad],
    ['さくら', 0xe992ac, 0xffadb8, 0xffedeb, 0xffd2d9],
    ['青空', 0x75b0dc, 0x94bfdf, 0xebf8ff, 0xc4e7f7],
    ['たんぽぽ', 0xf2ba4c, 0xe9ad6f, 0xfff0be, 0xffdf91],
    ['ライラック', 0xad95e9, 0xbd98cc, 0xffeffa, 0xe6daf3],
    ['ミルクティー', 0xc58e69, 0xdea976, 0xfff3da, 0xfadfbc]
  ],
  floor: [
    ['はちみつ', 0xe7af79, 0xedb880, 0xf8c796, 0x995631],
    ['さくらの木', 0xf4c0b4, 0xf3b7a6, 0xfad5bf, 0xa9655d],
    ['しらかば', 0xeee2c7, 0xf6edd9, 0xfff7e2, 0xbca98d],
    ['オリーブ', 0xc5c597, 0xd5d1a0, 0xd4deba, 0x917850],
    ['スモーキーグレー', 0xb6b3c3, 0xc6bed0, 0xd2ccd9, 0x7f758a],
    ['くるみ', 0x9c674d, 0xab7959, 0xbb8867, 0x653927]
  ]
}
export const hex = n => '#' + n.toString(16).padStart(6, '0')
export const houseName = value =>
  typeof value === 'string'
    ? [...value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim()]
        .slice(0, 10)
        .join('') || '自分の家'
    : '自分の家'
export function homeOptions(source) {
  const home = { name: houseName(source?.name) }
  for (const [key, choices] of Object.entries(finishes)) {
    const i = source?.[key]
    home[key] = Number.isInteger(i) && choices[i] ? i : 0
  }
  return home
}
