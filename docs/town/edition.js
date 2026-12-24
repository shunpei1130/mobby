// Web-specific destinations and copy. The shared map owns all coordinates.
export const plaza = {
  name: '診断の広場',
  house: '診断の家',
  type: 'diagnosis',
  label: o => o.name + '診断の家',
  command: o => 'diagnose:' + o.id,
  buildings: {
    school: { name: '学校', path: '16school' },
    love: { name: 'メンヘラ', path: '16love' },
    stan: { name: '推し', path: '16stan' },
    renai: { name: '恋愛', path: '16renai' },
    night: { name: '夜職', path: '16night' }
  }
}

export const community = {
  group: '診断の住民',
  count: (n, total) => '診断の住民　' + n + ' / ' + total,
  hint: '診断を新しく完了したら、その子がここで暮らし始めるよ。',
  keepsakes: '診断で出会った子や、親友になった子からの贈り物が並びます。',
  arrived: '診断のモビーが来たよ',
  help: [
    '診断で住民を増やす',
    '広場の家か、画面下の5つの診断からスタート。診断結果のモビーが記念品を持ってやってくるよ。同じ子なら親密度が3上がるよ。'
  ],
  showCostume: true,
  directory: ['library', 'モビー図鑑', 'book'],
  post: ['contact', 'お問い合わせ', 'book', 'モビー診断の運営に連絡する'],
  mailbox: ['contact', 'お問い合わせ', 'mail']
}

export const recruitment = {
  initial: () => ({ done: {} }),
  valid: s => !!s.done && typeof s.done === 'object' && !Array.isArray(s.done)
}

export const storageText = {
  where: 'このブラウザ',
  settings: () => 'この端末のこのブラウザに自動保存します。',
  warning: 'ブラウザのサイトデータを消すと街は元に戻せません。別の端末やブラウザへの引き継ぎには対応していません。',
  conflict: '別のタブで街が更新されました',
  detail: '先に保存したタブの街が残っています。この画面での変更は保存されません。'
}
