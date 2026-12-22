// Small synchronous hand-off. This page does not need to load Three.js or the town.
;(() => {
  const prefix = 'mobby.town.arrival.'
  function answer(state) {
    if (!state.townRun) {
      const bytes = crypto.getRandomValues(new Uint8Array(16))
      state.townRun = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
    }
  }

  function receipt(saved, retry) {
    const id = 'mobby-town-return'
    document.getElementById(id)?.remove()
    const bar = document.createElement('div')
    bar.id = id
    bar.style.cssText =
      'position:fixed;bottom:calc(12px + env(safe-area-inset-bottom));left:12px;display:flex;align-items:center;gap:6px;font:700 13px/1.4 sans-serif;color:#523726;z-index:9900;max-width:calc(100% - 24px);background:#fff8e8;border:2px solid #fff;box-shadow:0 3px 15px #5c381c36;border-radius:24px;padding:4px 8px 4px 13px'
    const a = document.createElement('a')
    a.href = '/'
    a.textContent = saved ? '街に戻る' : '街に保存できません'
    a.style.cssText = 'color:inherit;text-decoration:none;padding:6px 0;font:inherit'
    bar.append(a)
    function button(label, title, action) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = label
      btn.ariaLabel = title
      btn.style.cssText =
        'margin:0;padding:4px;width:auto;min-width:28px;height:28px;border:0;color:inherit;background:#f3e7d3;border-radius:20px;cursor:pointer;font:inherit'
      btn.onclick = action
      bar.append(btn)
    }
    if (!saved) button('再試行', '街への保存をやり直す', retry)
    button('×', '閉じる', () => bar.remove())
    document.body.append(bar)
  }

  function complete(state, category, code, questions) {
    const id = state.townRun
    if (!/^[a-f0-9]{32}$/.test(id) || !questions?.length) return
    const all = questions.every(q => /^[1-7]$/.test(String(state.answers?.[q.id ?? q])))
    if (!all || !code) return
    const entry = { id, key: category + ':' + code, at: Date.now() }
    function write() {
      let saved = false
      try {
        if (!localStorage.getItem(prefix + id)) localStorage.setItem(prefix + id, JSON.stringify(entry))
        saved = true
      } catch {
        /* A full browser store must not block the existing results page. */
      }
      requestAnimationFrame(() => receipt(saved, write))
    }
    write()
  }
  window.MobbyTownPass = { answer, complete }
})()
