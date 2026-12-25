// Drawn for the town's stitched controls, all in a 32-unit frame.
const glyphs = {
  snow: '<path stroke="#528db3" stroke-width="2.8" d="M16 2v28M3 9l26 14M3 23 29 9M11 5l5 4 5-4M11 27l5-4 5 4M4 14l5-2-1-6M24 26l-1-6 5-2M4 18l5 2-1 6M24 6l-1 6 5 2"/>',
  school:
    '<path fill="#fff5cb" d="M4 14h24v14H4z"/><path fill="#ff835a" d="M2 16l14-9 14 9z"/><path d="M15 8V2l8 2-8 2" fill="#ffe073"/><path fill="#ffd681" d="M10 14l6-6 6 6v14H10z"/><circle fill="white" cx="16" cy="16" r="3.7"/><path d="M16 14v2h1.5M7 20v3m18-3v3M14 28v-5h4v5"/>',
  love: '<path fill="#fff6ff" d="M9 20a6.5 6.5 0 1 1 .9-13 7.6 7.6 0 0 1 14 2.3c8-.1 8 10.7 1 10.7Z"/><path stroke="#326f9b" fill="#97dfff" d="M7 22q-4 6 0 6t0-6m9 1q-4 7 0 7t0-7m9-1q-4 6 0 6t0-6"/>',
  stan: '<path fill="#ffdb59" d="M16 2q1 0 5 9l8 1q3 1 0 4l-6 5 1 7q0 3-3 1l-5-3-6 3q-3 1-2-2l1-7-6-5q-2-3 1-3l8-1q3-9 4-9Z"/><path d="m11 15 3-.5 1-2" stroke="#fff8ab" stroke-width="2.5"/>',
  renai:
    '<path fill="#ff7890" d="M16 28S2 20 2 12a7.6 7.6 0 0 1 14-4 7.6 7.6 0 0 1 14 4c0 8-14 16-14 16Z"/><path d="M6 12q0-4 4-4" stroke="#fff5eb" stroke-width="3"/>',
  night:
    '<path d="M24 24A13 13 0 1 1 13 3q-6 18 14 18Z" fill="#ffe37c"/><path fill="#fff8c1" d="m22 3 2 4 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z"/>',
  menu: '<path d="M6 8h20M6 16h20M6 24h20" stroke-width="3.4"/>',
  bag: '<path d="M11 7q0-9 10 0"/><path fill="#efae6f" d="M5 12Q5 6 16 6t11 6l2 13q0 4-4 4H7q-4 0-4-4Z"/><path fill="#ffe29f" d="M9 21q0-2 2-2h10q2 0 2 2v6H9z"/><path fill="#ffdfab" d="M5 10q-1 7 11 7t11-7Z"/><rect fill="#9a6041" x="14" y="14" width="4" height="5" rx="1"/>',
  map: '<path fill="#98d6a3" d="m3 7 9-4 9 4 8-4v22l-8 4-9-4-9 4Z"/><path fill="#ffe7a8" d="M12 3v22l9 4V7Z"/><path stroke="white" d="M4 23q5-15 16-6t8-4" stroke-width="3"/><path fill="#fe8380" d="M21 19Q9 6 21 4q12 2 0 15"/><circle cx="21" cy="10" r="2" fill="#fff"/>',
  photo:
    '<path d="M3 11q0-3 4-3h3l2-4h8l2 4h4q3 0 3 3v14q0 3-3 3H6q-3 0-3-3Z" fill="#97d8d3"/><circle cx="16" cy="18" r="7" fill="#fff5d8"/><circle cx="16" cy="18" r="4.5" fill="#627597"/><circle cx="14.8" cy="17" r="1.6" fill="#fff" stroke="none"/><path d="M24 12h1"/>',
  coin: '<circle fill="#ffc44a" cx="16" cy="16" r="13" stroke="#db8724"/><circle fill="none" cx="16" cy="16" r="9" stroke="#fff2aa"/><path fill="#ffa12f" stroke="#e49532" d="M16 9 21 16 16 23 11 16Z"/>',
  home: '<path fill="#ffdfa1" d="M6 13h20v15H6Z"/><path fill="#ff9271" d="M2 15 16 3l14 12-3 3-11-9L5 18Z"/><path fill="#b97d53" d="M13 28v-6a3 3 0 0 1 6 0v6"/>',
  book: '<path fill="#94c9ee" d="M2 6q8-4 14 1 7-5 14-1v21q-8-3-14 1-6-4-14-1Z"/><path d="M16 8v18M6 11q3-1 6 0m8 0q3-1 6 0M6 16q3-1 6 0m8 0q3-1 6 0"/>',
  play: '<path fill="#fff1c2" d="M4 15c2-10 6-9 12-7 7-2 11-3 13 8l1 7q0 8-10-2h-8Q1 31 2 23Z"/><path d="M7 14h6m-3-3v6"/><circle fill="#ff8b75" cx="23" cy="13" r="1.6"/><circle fill="#71d5b6" cx="20" cy="16" r="1.6"/>',
  mail: '<rect x="2" y="6" width="28" height="21" rx="4" fill="#fff4d8"/><path d="m4 9 12 9L28 9"/><path d="m4 25 8-9m16 9-8-9"/><circle cx="16" cy="17" r="4" fill="#f28583"/>',
  walk: '<path fill="#8d6542" d="M11 16Q4 20 4 10T10 2q5 2 1 14Zm-4 4 5-1q0 6-5 3Z"/><path fill="#8d6542" d="M21 24q-5-13 2-14t6 9q-1 7-8 5Zm0 3 5 1q-4 5-5-1Z"/>',
  keyring:
    '<circle cx="10" cy="8.5" r="6.4" fill="#ffcd65"/><circle cx="10" cy="8.5" r="3.6" fill="#fff9ea" stroke-width="1.1"/><path d="m13 12 3 4" stroke-width="2.8"/><path fill="#ff938d" d="M15 16c-2-5 5-8 7-3 5-2 8 4 4 7 5 3 1 10-4 7-1 5-9 4-9-1-6 1-7-7-2-8q1-2 4-2Z"/><circle cx="18.5" cy="21" r="3.5" fill="#ffe588"/><path d="m16 19 1-.6" stroke="#fffbe0"/>',
  craft:
    '<path fill="#d49956" d="M19 12 7 29Q2 30 3 25l13-16Z"/><path fill="#b1c4d4" d="m11 7 5-5 13 10-5 7-4-3 1-2Z"/>',
  seed: '<path d="M16 29V14"/><path fill="#88cc79" d="M16 18Q1 21 3 7q13 0 13 11ZM16 13Q15 3 29 3q0 13-13 10Z"/><path fill="#e7ad70" d="M6 30q9-11 20 0Z"/>',
  fish: '<path fill="#89ccee" d="m3 9 6 4Q19 1 30 16 21 30 9 19L3 24Z"/><path d="M21 9q-4 7 0 14m4-9v1" stroke-width="2.6"/>',
  bug: '<path fill="#f5a4ca" d="M15 16C2-12-3 16 8 17c-9 8 6 14 7 3m2-4c13-28 18 0 7 1 9 8-6 14-7 3"/><path d="m11 5 5 7 5-7m-5 7v13"/>',
  shop: '<path fill="#ffedb8" d="M5 12h22v16H5Z"/><path fill="#90d1b4" d="M6 4h20l4 9q-3 5-7 0-4 5-7 0-4 5-7 0-4 5-7 0Z"/><path fill="#eea064" d="M13 28v-9h7v9Z"/>',
  dress:
    '<path fill="#f6acbf" d="M12 4q4 8 8 0l10 6-4 8-3-2v12H9V16l-3 2-4-8Z"/><path d="M15 15h3m-3 5h3"/>',
  cloud: '<path fill="#fcfdff" d="M9 25a7 7 0 0 1 0-14 8 8 0 0 1 16 1 6.5 6.5 0 0 1 0 13Z"/>',
  sun: '<circle fill="#ffcf4b" cx="16" cy="16" r="8"/><path d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2" stroke="#ef9e35" stroke-width="2.7"/>',
  friend:
    '<rect x="4" y="6" width="24" height="21" rx="8" fill="#ffd168"/><circle cx="11" cy="14" r="4" fill="white"/><circle cx="21" cy="14" r="4.6" fill="#64473a"/><path d="M8 22h5m-2.5-2.5v5m9-2h1m3-2h1M11 13v1"/><circle cx="20" cy="13" r="1.4" fill="white" stroke="none"/>',
  settings:
    '<path d="M4 8h24M4 16h24M4 24h24" stroke-width="2.3"/><circle cx="9" cy="8" r="3" fill="#ffcc75"/><circle cx="23" cy="16" r="3" fill="#9ee2cf"/><circle cx="14" cy="24" r="3" fill="#ffabab"/>',
  close: '<path d="m8 8 16 16M8 24 24 8" stroke-width="3"/>',
  back: '<path d="M21 6 10 16l11 10" stroke-width="3.5"/>',
  next: '<path d="m11 6 11 10-11 10" stroke-width="3"/>',
  plus: '<path d="M5 16h22M16 5v22" stroke-width="3"/>',
  minus: '<path d="M5 16h22" stroke-width="3"/>',
  check: '<path d="m4 16 8 8L28 7" stroke-width="3.6"/>',
  sound: '<path d="M4 12v8h6l8 7V5l-8 7ZM22 10q6 6 0 12m4-16q8 10 0 20" fill="#ffcc81"/>',
  wave: '<path d="m3 14 4 5-2-12q1-4 4-1l3 9-1-12q3-3 4 1l2 10 2-9q3-3 4 1l-1 11 4-5q4-2 3 3l-6 11q-10 9-17-2Z" fill="#ffdb94"/>'
}
export function icon(id) {
  const alias = {
    material: 'seed',
    furniture: 'home',
    plant: 'seed',
    clothes: 'dress',
    season: 'stan',
    renai: 'renai',
    school_m: 'school',
    school_f: 'school',
    romance: 'renai',
    guide: 'friend'
  }
  return (
    '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    (glyphs[alias[id] || id] || glyphs.stan) +
    '</svg>'
  )
}
