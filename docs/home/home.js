const site = document.getElementById('site');
const tests = [...document.querySelectorAll('.test')];
let lastPick;
let activePopup;
let returnTo;

function recommend() {
  const choices = tests.filter(test => test !== lastPick);
  lastPick = choices[Math.floor(Math.random() * choices.length)];
  const box = document.getElementById('shufflePopup');
  box.style.setProperty('--tile', lastPick.style.getPropertyValue('--tile'));
  box.querySelector('img').src = lastPick.querySelector('img').src;
  box.querySelector('h3').textContent = lastPick.querySelector('.tile-label').textContent;
  box.querySelector('p').textContent = lastPick.dataset.question;
  box.querySelector('a').href = lastPick.href;
}

function lockPageScroll() {
  document.documentElement.classList.add('locked');
}

function unlockPageScroll() {
  document.documentElement.classList.remove('locked');
}

function openPopup(id, opener = document.activeElement) {
  const popup = document.getElementById(id);
  if (!popup) return;
  if (!activePopup) returnTo = opener;
  else closePopup(activePopup.id, false);
  activePopup = popup;
  site.inert = true;
  lockPageScroll();
  popup.classList.add('is-open');
  popup.setAttribute('aria-hidden', 'false');
  if (id === 'shufflePopup') recommend();
  if (id === 'encyclopediaPopup') initEncyclopedia();
  popup.querySelector('.popup-content').scrollTop = 0;
  popup.querySelector('.popup-close').focus({preventScroll:true});
}

function closePopup(id, restore = true) {
  if (activePopup?.id !== id) return;
  const popup = activePopup;
  activePopup = null;
  site.inert = false;
  unlockPageScroll();
  if (restore) returnTo?.focus({preventScroll:true});
  else document.activeElement.blur();
  popup.classList.remove('is-open');
  popup.setAttribute('aria-hidden', 'true');
}

document.querySelectorAll('[data-open]').forEach(button => {
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', button.dataset.open);
  button.addEventListener('click', () => openPopup(button.dataset.open, button));
});
document.querySelectorAll('.popup-overlay').forEach(popup => {
  if (!popup.querySelector('[role="dialog"]') && !popup.hasAttribute('role')) {
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'true');
    popup.setAttribute('aria-label', popup.querySelector('h2,h3').textContent);
  }
  popup.addEventListener('click', event => {
    if (event.target === popup || event.target.closest('.popup-close,a[href^="#"]')) closePopup(popup.id);
  });
});
document.addEventListener('keydown', event => {
  if (!activePopup || event.isComposing || event.defaultPrevented) return;
  if (event.key === 'Escape') closePopup(activePopup.id);
  if (event.key !== 'Tab' || !activePopup) return;
  const stops = [...activePopup.querySelectorAll('button,a[href],input,textarea,select,[tabindex]')]
    .filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length);
  if (!stops.length) return;
  const first = stops[0], last = stops[stops.length - 1];
  if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
});
document.getElementById('reroll').addEventListener('click', recommend);

/* POST helper */
async function postJSON(url, data) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const j = await r.json().catch(() => ({}));

  if (!r.ok || !j.ok) {
    const msg = j?.error || "Request failed";
    throw new Error(msg);
  }
  return j;
}

function showMsg(div, { ok, text }) {
  div.style.display = "block";
  div.style.background = ok ? "rgba(0,255,0,0.1)" : "rgba(255,0,0,0.1)";
  div.style.border = ok ? "1px solid rgba(0,255,0,0.3)" : "1px solid rgba(255,0,0,0.3)";
  div.style.color = "var(--color-earth)";
  div.textContent = text;
}

document.getElementById("collabRequestForm")?.addEventListener("submit", (e) => {
  e.preventDefault();

  const form = e.target;
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const name = String(document.getElementById("collabRequestName")?.value ?? "").trim();
  const email = String(document.getElementById("collabRequestEmail")?.value ?? "").trim();
  const message = String(document.getElementById("collabRequestMessage")?.value ?? "").trim();
  const subject = "コラボ診断依頼";
  const body = [
    "コラボ診断依頼",
    "",
    `名前: ${name}`,
    `メールアドレス: ${email}`,
    "",
    "文章:",
    message
  ].join("\n");

  window.location.href = `mailto:info@mobby.online?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

/* faqContactForm */
document.getElementById("faqContactForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const form = e.target;
  const email = document.getElementById("faqEmail")?.value ?? "";
  const message = document.getElementById("faqMessage")?.value ?? "";
  const messageDiv = document.getElementById("faqFormMessage");
  const submitBtn = form.querySelector('button[type="submit"]');

  if (!messageDiv || !submitBtn) return;

  if (!email.trim() || !message.trim()) {
    showMsg(messageDiv, { ok: false, text: "メールアドレスとお問い合わせ内容を入力してください。" });
    return;
  }

  submitBtn.disabled = true;
  const originalText = submitBtn.textContent;
  submitBtn.textContent = "送信中...";
  messageDiv.style.display = "none";

  try {
    await postJSON("/api/contact", {
      email: email.trim(),
      message: message.trim(),
      hp: ""
    });

    showMsg(messageDiv, { ok: true, text: "送信しました。返信まで少し待ってね。" });

    setTimeout(() => {
      form.reset();
      submitBtn.disabled = false;
      submitBtn.textContent = originalText || "送信";
    }, 1200);
  } catch (error) {
    showMsg(messageDiv, { ok: false, text: "送信に失敗しました。時間をおいて再度お試しください。" });
    submitBtn.disabled = false;
    submitBtn.textContent = originalText || "送信";
  }
});

// Only campaign links need the original storefront. Open after its initial
// pageshow reset so a slow first visit can't close the reservation panel.
function openReservationEntry() {
  const dialog = document.createElement('dialog');
  dialog.id = 'storefront';
  dialog.setAttribute('aria-label', '購入・予約');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = '予約画面を読み込んでいます…';
  const cancel = document.createElement('button');
  cancel.textContent = 'トップに戻る';
  cancel.onclick = () => dialog.close();
  const frame = document.createElement('iframe');
  frame.title = '購入・予約';
  frame.hidden = true;
  dialog.append(status, cancel, frame);
  document.body.append(dialog);
  dialog.showModal();
  lockPageScroll();
  let observer;
  dialog.addEventListener('close', () => {
    observer?.disconnect();
    dialog.remove();
    unlockPageScroll();
  }, { once: true });

  frame.addEventListener('load', () => {
    requestAnimationFrame(() => {
      if (!dialog.open) return;
      const store = frame.contentWindow;
      const panel = frame.contentDocument?.getElementById('pricePopup');
      if (!panel || typeof store.openPopup !== 'function') {
        status.textContent = '予約画面を読み込めませんでした。時間をおいて再度お試しください。';
        return;
      }
      const checkout = frame.contentDocument.getElementById('checkoutOverlay');
      frame.hidden = false;
      store.openPopup('pricePopup');
      panel.querySelector('.popup-close').focus({preventScroll:true});
      observer = new MutationObserver(() => {
        if (!panel.classList.contains('is-open') && !checkout?.classList.contains('show')) dialog.close();
      });
      observer.observe(panel, { attributes: true, attributeFilter: ['class'] });
      if (checkout) observer.observe(checkout, { attributes: true, attributeFilter: ['class'] });
      const url = new URL(location.href);
      url.searchParams.delete('openPricePopup');
      history.replaceState(history.state, '', url);
    });
  }, { once: true });
  frame.src = 'reservation.html?skipSplash=1';
}

if (new URLSearchParams(location.search).get('openPricePopup') === 'true') openReservationEntry();
