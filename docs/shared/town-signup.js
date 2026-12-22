(() => {
  const endpoint = '/api/town-registration'
  class TownSignup extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return
      const root = this.attachShadow({ mode: 'open' })
      const $ = selector => root.querySelector(selector)
      const saved = decodeURIComponent(this.dataset.contact || '').trim()
      this.removeAttribute('data-contact')
      root.innerHTML = `
        <style>
          :host{display:block;max-width:640px;min-width:0;margin:26px auto;width:100%;color:#553923;text-align:center;font:15px/1.7 system-ui,sans-serif;letter-spacing:normal}
          *{box-sizing:border-box}
          section{overflow:hidden;border-radius:26px;border:1px solid #edd9b8;background:#fffaf0;box-shadow:0 6px 16px #54261112}
          img{width:100%;display:block;aspect-ratio:1.68;object-fit:cover;object-position:50% 59%}
          .body{padding:0 clamp(14px,5%,30px) 20px}
          strong{display:inline-block;position:relative;transform:translateY(-50%);border:3px solid #fffaf0;border-radius:22px;padding:4px 15px;background:#995027;color:white;font-size:12px}
          h2{margin:-10px 0 6px;font-size:26px;line-height:1.35;color:#663817}
          p{margin:6px 0 14px;text-wrap:pretty}
          small,label{ text-wrap:balance;font-size:13px;display:block}
          a{color:inherit}
          button,input,.line{font:inherit;font-weight:700;border-radius:14px;padding:11px 12px;width:100%;display:block;text-align:center;cursor:pointer;line-height:1.5;min-height:46px}
          button{background:#fff;border:1px solid #ab6d41;color:#773f1c}
          .line{color:#fff;background:#087849;text-decoration:none;margin:12px 0 6px}
          form{border-top:1px dashed #dcc4a7;padding-top:14px;margin:14px 0 10px}
          input{border:1px solid #b29b80;font-weight:400;cursor:text;font-size:16px;text-align:left;margin:5px 0 9px}
          .edit{font-size:13px;text-decoration:underline;display:inline;padding:0 6px;border:0;min-height:32px;width:auto;background:none}
          output{overflow-wrap:anywhere;font-size:14px}
          [role=status]:not(:empty){display:block;font-weight:bold;margin:10px 0}
          [role=alert]{color:#a43123}
          [hidden]{display:none!important}
          button:disabled{opacity:.6;cursor:wait}
          @media(min-width:650px){img{aspect-ratio:2.25}}
        </style>
        <section aria-labelledby="town-title">
          <img loading="lazy" src="/shared/town-plaza.png" alt="時計台と噴水を囲む、開発中のモビーの街の広場">
          <div class="body">
            <strong>iOSアプリ　事前登録受付中</strong>
            <h2 id="town-title">モビーの街</h2>
            <p>写真を撮ったり、畑に種をまいたり。<br>遊ぶとモビーから手紙が届くよ。<br>96人の仲間を迎えて、<br>きみだけの街をつくろう。</p>
            <b>アプリ公開のお知らせを受け取る</b>
            <a class="line" rel="noreferrer" target="_blank" hidden>LINEで事前登録</a>
            <button class="retry" type="button" hidden>LINEを再読み込み</button>
            <small class="note" role="status"></small>
            <form>
              <div class="recipient" hidden><output></output><button type="button" class="edit">変更</button></div>
              <label>メールアドレス<input type="email" required maxlength="254" autocomplete="email" placeholder="name@example.com"></label>
              <button type="submit">メールで事前登録</button>
            </form>
            <div role="status" class="success"></div>
            <small role="alert"></small>
            <small>登録先は公開のお知らせに使用します。<br><a href="/privacy" target="_blank" rel="noopener">プライバシーポリシー</a></small>
          </div>
        </section>`
      const line = $('.line'), retry = $('.retry'), note = $('.note')
      const loadLine = async () => {
        retry.hidden = true
        note.textContent = 'LINEの登録先を確認中…'
        try {
          const response = await fetch(endpoint, { signal: AbortSignal.timeout(9000) })
          if (!response.ok) throw Error()
          const { url } = await response.json()
          if (!url?.startsWith('https://line.me/R/oaMessage/')) throw Error()
          line.href = url
          line.hidden = false
          note.textContent = 'Mobby公式LINEで「モビーの街 事前登録」を送信すると登録完了です。' +
            (location.pathname.includes('/16stan/') ? 'マツルモビーとは別のアカウントです。' : '')
        } catch {
          note.textContent = 'LINEの登録先を取得できませんでした。'
          retry.hidden = false
        }
      }
      retry.onclick = loadLine
      loadLine()
      const input = $('input'), form = $('form'), submit = $('button[type=submit]')
      const error = $('[role=alert]')
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(saved)) {
        input.value = saved
        if (input.validity.valid && saved.length <= 254) {
          $('output').textContent = saved[0] + '***' + saved.slice(saved.indexOf('@'))
          $('.recipient').hidden = false
          $('label').hidden = true
        } else input.value = ''
      }
      $('.edit').onclick = () => {
        $('.recipient').hidden = true
        $('label').hidden = false
        input.focus()
      }
      form.onsubmit = async event => {
        event.preventDefault()
        if (submit.disabled) return
        error.textContent = ''
        submit.disabled = input.disabled = $('.edit').disabled = true
        try {
          const response = await fetch(endpoint, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: input.value, notify: true }), signal: AbortSignal.timeout(12000)
          })
          if (response.status === 400) {
            error.textContent = 'メールアドレスをご確認ください。'
            return
          }
          if (!response.ok || (await response.json()).ok !== true) throw Error()
          form.hidden = true
          $('.success').textContent = '事前登録が完了しました。公開時にメールでお知らせします。'
        } catch {
          error.textContent = '登録を確認できませんでした。少し待ってからもう一度お試しください。'
        } finally {
          submit.disabled = input.disabled = $('.edit').disabled = false
        }
      }
    }
  }
  customElements.define('town-signup', TownSignup)
})()
