(function initMobbyLineAiCTA() {
  const LINE_ADD_ENDPOINT = "/api/line-ai/issue-link-token";
  const LINK_SESSION_ENDPOINT = "/api/line-ai/link-sessions";
  const LINKABLE_SOURCES = new Set(["16school", "16night", "16stan", "16love", "16renai", "meeco"]);
  const TIKTOK_BROWSER_PATTERN = /(TikTok|musical_ly|Bytedance|ByteLocale|ByteFullLocale|Aweme|Toutiao|TTWebView|trill)/i;
  const renderedNodes = new WeakSet();
  const openTargetCache = new WeakMap();

  function escapeHtml(value) {
    return String(value || "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function resolveMount(mount) {
    if (!mount) return null;
    if (typeof mount === "string") return document.querySelector(mount);
    return mount instanceof Element ? mount : null;
  }

  function parseDiagnosis(element) {
    const raw = element?.getAttribute?.("data-diagnosis");
    if (!raw) return null;

    try {
      const decoded = decodeURIComponent(raw);
      const data = JSON.parse(decoded);
      if (!LINKABLE_SOURCES.has(String(data?.source || ""))) return null;
      return data;
    } catch {
      try {
        const data = JSON.parse(raw);
        if (!LINKABLE_SOURCES.has(String(data?.source || ""))) return null;
        return data;
      } catch {
        return null;
      }
    }
  }

  // Only create a session for the account chosen by the visitor.
  async function prepareChoice(element, link, diagnosis) {
    const status = element.querySelector("[data-line-ai-mobby-status]");
    if (isTikTokInAppBrowser()) {
      status.textContent = "右上の「…」からSafariかChromeで開き、もう一度選んでね。";
      return;
    }
    if (element.getAttribute("aria-busy") === "true") return;
    const label = link.querySelector("b");
    element.setAttribute("aria-busy", "true");
    label.textContent = "準備中…";
    status.textContent = "診断結果の連携を準備しています。";
    try {
      let data;
      if (link.dataset.account === "matsuru") {
        const response = await fetch("/api/matsuru-friend", {
          method: "POST", headers: {"Content-Type":"application/json"},
          body: JSON.stringify({action:"start-result", diagnosis})
        });
        data = await response.json();
        if (!response.ok || !data.ok) throw new Error("Session unavailable");
      } else {
        data = await createLinkSession(diagnosis);
      }
      if (!element.isConnected) return;
      const url = new URL(data.liffUrl);
      if (url.origin !== "https://liff.line.me") throw new Error("Unexpected LIFF URL");
      link.href = url.href;
      label.textContent = "LINEを開く";
      status.textContent = "LINEが開かない場合は「LINEを開く」をタップしてね。";
      const reset = () => {
        window.removeEventListener("pagehide", reset);
        if (link.href !== url.href) return;
        link.href = "#";
        label.textContent = "友だち追加";
        status.textContent = "";
      };
      link.addEventListener("click", () => setTimeout(reset, 0), {once:true});
      window.addEventListener("pagehide", reset, {once:true});
      setTimeout(reset, 5 * 60 * 1000);
      if (!shouldWaitForTapToOpen()) window.location.assign(url.href);
    } catch {
      label.textContent = "再試行";
      status.textContent = "連携の準備ができませんでした。時間をおいてもう一度タップしてね。";
    } finally {
      element.removeAttribute("aria-busy");
    }
  }

  function renderAccountChoices(element, diagnosis) {
    const stan = diagnosis.source === "16stan";
    element.innerHTML = `
      <section class="mobby-accounts" aria-label="公式LINEの友だち追加">
        <div class="mobby-accounts-title">LINEで誰と話す？</div>
        <div class="mobby-account-note">結果連携は${stan ? "Mobbyのみ" : "Mobbyとマツルモビー"}に対応。<br>すでに友だちの人もここから連携してね。</div>
        <a class="mobby-account" href="#" data-account="mobby">
          <span class="mobby-portrait"><img src="/img/Mobby.webp" width="80" height="80" alt="" decoding="async"></span>
          <strong>Mobby</strong>
          <small>診断結果をもとに、あなたのことをもっと話そう！</small>
          <b>友だち追加</b>
        </a>
        <a class="mobby-account mobby-account-fan" href="${stan ? "https://lin.ee/ODOKdtO" : "#"}" data-account="matsuru" referrerpolicy="no-referrer">
          <span class="mobby-portrait"><img src="/16stan/img/matsuru-mobby.jpg" width="80" height="80" alt="" decoding="async"></span>
          <strong>マツルモビー</strong>
          <small>推し活が大好き！推しの話、聞かせてね♡</small>
          <b>友だち追加</b>
        </a>
        <a class="mobby-account mobby-account-awake" href="https://lin.ee/SpBpKCB" data-account="awake" referrerpolicy="no-referrer">
          <span class="mobby-portrait"><img src="/img/覚醒モビー.webp" width="80" height="80" alt="" decoding="async"></span>
          <strong>覚醒モビー</strong>
          <small>モビーが覚醒モードに！<wbr>あんなことやこんなことまで話してくれるよ。</small>
          <b>友だち追加</b>
        </a>
        <div role="status" data-line-ai-mobby-status></div>
      </section>`;
    for (const link of element.querySelectorAll('[data-account][href="#"]')) {
      link.addEventListener("click", event => {
        if (link.getAttribute("href") !== "#") return;
        event.preventDefault();
        prepareChoice(element, link, diagnosis);
      });
    }
  }

  function renderInitial(element) {
    const diagnosis = parseDiagnosis(element);
    const tiktok = isTikTokInAppBrowser();
    element.innerHTML = `
      <section class="line-ai-mobby-cta" aria-label="LINE AI Mobby">
        <h3 class="line-ai-mobby-cta__headline">モビーと話そう！</h3>
        <p class="line-ai-mobby-cta__copy">
          ${tiktok
            ? "Safari/Chromeで開いてからLINE連携をもう一度タップしてね。"
            : diagnosis
              ? "LINEで追加すると、診断結果をふまえてモビーと話せます。"
              : "LINEで追加したら、そのまま話せます。"}
        </p>
        <div class="line-ai-mobby-cta__actions">
          <a class="line-ai-mobby-cta__button" href="#" data-line-ai-mobby-issue data-line-ai-mobby-ready="false">
            ${tiktok ? "右上の「…」から開く手順を見る" : "LINEでモビーを追加する"}
          </a>
        </div>
        <p class="line-ai-mobby-cta__status" data-line-ai-mobby-status></p>
      </section>
    `;
  }

  function renderResult(element, data, options) {
    const openUrl = escapeHtml(data.openUrl || data.liffUrl || data.lineAddUrl || "#");
    const hasDiagnosisLink = Boolean(data.openUrl || data.liffUrl) && data.usedDiagnosis !== false;
    const instruction = escapeHtml(options?.instruction || (
      hasDiagnosisLink
        ? "LINEアプリを開いて、診断結果の連携を続けてね。"
        : "LINEを開いて友だち追加したら、そのまま話しかけてね。"
    ));
    const buttonLabel = escapeHtml(options?.buttonLabel || (
      hasDiagnosisLink ? "LINEアプリで連携を続ける" : "LINEを開く"
    ));
    const fallbackUrl = data.fallbackOpenUrl && data.fallbackOpenUrl !== data.openUrl
      ? escapeHtml(data.fallbackOpenUrl)
      : "";
    const fallbackLink = fallbackUrl
      ? `<a class="line-ai-mobby-cta__fallback-link" href="${fallbackUrl}">開かない場合はこちら</a>`
      : "";
    element.innerHTML = `
      <section class="line-ai-mobby-cta" aria-label="LINE AI Mobby">
        <h3 class="line-ai-mobby-cta__headline">モビーと話そう！</h3>
        <div class="line-ai-mobby-cta__result">
          <p class="line-ai-mobby-cta__instruction">${instruction}</p>
          <a class="line-ai-mobby-cta__line-button" href="${openUrl}" data-line-ai-mobby-issue data-line-ai-mobby-ready="true">
            ${buttonLabel}
          </a>
          ${fallbackLink}
        </div>
        <p class="line-ai-mobby-cta__status" data-line-ai-mobby-status></p>
      </section>
    `;
  }

  function setStatus(element, message, isError) {
    const status = element.querySelector("[data-line-ai-mobby-status]");
    if (!status) return;
    status.textContent = message || "";
    status.classList.toggle("is-error", Boolean(isError));
  }

  function userAgent() {
    return navigator.userAgent || "";
  }

  function isIosSafari() {
    const ua = userAgent();
    const isIos = /iP(hone|ad|od)/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/.test(ua) && !/(CriOS|FxiOS|EdgiOS|OPiOS|Line)\//.test(ua);
    return isIos && isSafari;
  }

  function isTikTokInAppBrowser() {
    return TIKTOK_BROWSER_PATTERN.test(userAgent());
  }

  function shouldUseLineAppHandoff() {
    return isIosSafari();
  }

  function shouldWaitForTapToOpen() {
    return shouldUseLineAppHandoff();
  }

  function setTriggerLoading(element, isLoading) {
    const trigger = element.querySelector("[data-line-ai-mobby-issue]");
    if (!trigger) return;
    if (isLoading) {
      trigger.setAttribute("aria-busy", "true");
      trigger.setAttribute("aria-disabled", "true");
      trigger.textContent = "準備中...";
    } else {
      trigger.removeAttribute("aria-busy");
      trigger.removeAttribute("aria-disabled");
      trigger.textContent = "LINEでモビーを追加する";
    }
  }

  function applyPreparedOpenTarget(element, data) {
    const trigger = element.querySelector("[data-line-ai-mobby-issue]");
    const openUrl = data?.openUrl || data?.liffUrl || data?.lineAddUrl;
    if (!trigger || !openUrl) return;
    trigger.href = openUrl;
    trigger.dataset.lineAiMobbyReady = "true";
    trigger.removeAttribute("aria-busy");
    trigger.removeAttribute("aria-disabled");
    trigger.textContent = data.usedDiagnosis === false ? "LINEでモビーを追加する" : "LINEで診断結果を連携する";
  }

  function buildLineAppUrl(liffUrl) {
    try {
      const url = new URL(liffUrl);
      if (url.protocol !== "https:" || url.hostname !== "liff.line.me") return "";
      const liffPath = url.pathname.replace(/^\/+|\/+$/g, "");
      if (!liffPath) return "";
      return `line://app/${liffPath}${url.search}${url.hash}`;
    } catch {
      return "";
    }
  }

  function enhanceOpenTarget(data) {
    const liffUrl = String(data?.liffUrl || "");
    const enhanced = { ...data };
    if (liffUrl) {
      enhanced.lineAppUrl = buildLineAppUrl(liffUrl);
    }
    if (isTikTokInAppBrowser() && liffUrl) {
      enhanced.openUrl = liffUrl;
      enhanced.fallbackOpenUrl = enhanced.lineAddUrl || "";
      return enhanced;
    }
    if (isIosSafari() && liffUrl) {
      enhanced.openUrl = liffUrl;
      enhanced.fallbackOpenUrl = enhanced.lineAppUrl || "";
      return enhanced;
    }
    enhanced.openUrl = enhanced.openUrl || liffUrl || enhanced.lineAddUrl;
    return enhanced;
  }

  async function fetchLineAddInfo() {
    const response = await fetch(LINE_ADD_ENDPOINT, { method: "GET" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok !== true) {
      throw new Error(data.error || data.message || "LINEを開けませんでした。");
    }
    return enhanceOpenTarget({
      ...data,
      openUrl: data.lineAddUrl,
      usedDiagnosis: false
    });
  }

  async function createLinkSession(diagnosis) {
    const response = await fetch(LINK_SESSION_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(diagnosis)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok !== true || !data.liffUrl) {
      throw new Error(data.error || data.message || "診断結果を連携できませんでした。");
    }
    return data;
  }

  async function createOpenTarget(element, options) {
    const diagnosis = parseDiagnosis(element);
    if (diagnosis) {
      try {
        const data = await createLinkSession(diagnosis);
        return enhanceOpenTarget({
          ...data,
          openUrl: data.liffUrl,
          usedDiagnosis: true
        });
      } catch (error) {
        if (!options?.allowDiagnosisFallback) throw error;
        const data = await fetchLineAddInfo();
        return enhanceOpenTarget({
          ...data,
          diagnosisFallback: true,
          sourceError: error
        });
      }
    }
    return fetchLineAddInfo();
  }

  function cacheOpenTarget(element, promise) {
    const entry = { promise };
    openTargetCache.set(element, entry);
    entry.promise = promise
      .then((data) => {
        entry.data = data;
        applyPreparedOpenTarget(element, data);
        return data;
      })
      .catch((error) => {
        if (openTargetCache.get(element) === entry) {
          openTargetCache.delete(element);
        }
        throw error;
      });
    return entry.promise;
  }

  function primeOpenTarget(element) {
    if (isTikTokInAppBrowser()) return;
    if (openTargetCache.has(element)) return;
    cacheOpenTarget(element, createOpenTarget(element, { allowDiagnosisFallback: false })).catch(() => {});
  }

  async function getOpenTarget(element, options) {
    const cached = openTargetCache.get(element);
    if (cached) {
      try {
        return await cached.promise;
      } catch (error) {
        if (!options?.allowDiagnosisFallback) throw error;
      }
    }
    return cacheOpenTarget(element, createOpenTarget(element, options));
  }

  function renderTapToOpenResult(element, data) {
    const safari = isIosSafari();
    renderResult(element, data, {
      instruction: data.diagnosisFallback
        ? "診断結果なしでもLINEでモビーと話せます。次のボタンをタップしてLINEアプリを開いてね。"
        : safari
          ? "Safariでは次のボタンをタップして、LINEアプリで診断結果の連携を続けてね。"
          : "次のボタンをタップすると、LINEアプリで診断結果の連携を続けられます。",
      buttonLabel: data.usedDiagnosis === false ? "LINEアプリを開く" : "LINEアプリで連携する"
    });
    setStatus(
      element,
      data.diagnosisFallback
        ? "今だけ診断結果を連携できませんでした。診断結果なしでもLINEで話せます。"
        : shouldUseLineAppHandoff()
          ? "開かない場合は補助リンクも試してください。"
          : "LINEアプリを開いています。",
      Boolean(data.diagnosisFallback)
    );
  }

  function renderTikTokExternalBrowserGuide(element) {
    element.innerHTML = `
      <section class="line-ai-mobby-cta" aria-label="LINE AI Mobby">
        <h3 class="line-ai-mobby-cta__headline line-ai-mobby-cta__browser-guide-title">右上の「…」からブラウザで開いてね</h3>
        <div class="line-ai-mobby-cta__result">
          <p class="line-ai-mobby-cta__instruction">
            Safari/Chromeで開いてから、LINE連携をもう一度タップしてください。
          </p>
        </div>
        <p class="line-ai-mobby-cta__status" data-line-ai-mobby-status></p>
      </section>
    `;
  }

  function shouldRenderPreparedResult(issueButton) {
    return shouldWaitForTapToOpen() && !issueButton.closest(".line-ai-mobby-cta__result");
  }

  async function prepareLineAdd(element) {
    if (isTikTokInAppBrowser()) {
      renderTikTokExternalBrowserGuide(element);
      setStatus(element, "TikTokの右上「…」メニューを使ってください。", false);
      return;
    }

    const diagnosis = parseDiagnosis(element);
    setTriggerLoading(element, true);
    setStatus(element, diagnosis ? "診断結果の連携を準備しています。" : "LINEを開きます。", false);

    try {
      const data = await getOpenTarget(element, { allowDiagnosisFallback: true });
      const openUrl = data.openUrl || data.liffUrl || data.lineAddUrl;
      if (!openUrl) {
        throw new Error("LINE URL is missing");
      }

      applyPreparedOpenTarget(element, data);
      if (shouldWaitForTapToOpen()) {
        renderTapToOpenResult(element, data);
        if (data.sourceError) {
          console.warn("[LINE AI Mobby CTA] Falling back to LINE add URL.", data.sourceError);
        }
        return;
      }

      renderResult(element, data);
      if (data.diagnosisFallback) {
        setStatus(element, "今だけ診断結果を連携できませんでした。診断結果なしでもLINEで話せます。", true);
        console.warn("[LINE AI Mobby CTA] Falling back to LINE add URL.", data.sourceError);
      }
      window.location.href = openUrl;
    } catch (error) {
      renderInitial(element);
      setStatus(element, "今だけLINEを開けませんでした。時間を置いてもう一度試してね。", true);
      console.warn("[LINE AI Mobby CTA] Failed to prepare LINE add URL.", error);
    }
  }

  function render(options) {
    const element = resolveMount(options?.mount);
    if (!element) return;

    renderedNodes.add(element);
    const diagnosis = parseDiagnosis(element);
    if (["16school", "16love", "16renai", "16night", "16stan"].includes(diagnosis?.source)) {
      renderAccountChoices(element, diagnosis);
      return;
    }
    renderInitial(element);
    primeOpenTarget(element);
    element.addEventListener("click", (event) => {
      const issueButton = event.target.closest("[data-line-ai-mobby-issue]");
      if (issueButton) {
        if (isTikTokInAppBrowser()) {
          event.preventDefault();
          renderTikTokExternalBrowserGuide(element);
          setStatus(element, "TikTokの右上「…」メニューを使ってください。", false);
          return;
        }
        if (issueButton.dataset.lineAiMobbyReady === "true" && issueButton.getAttribute("href") !== "#") {
          if (shouldRenderPreparedResult(issueButton)) {
            const cached = openTargetCache.get(element);
            if (cached?.data) {
              event.preventDefault();
              renderTapToOpenResult(element, cached.data);
              return;
            }
          }
          setStatus(
            element,
            shouldUseLineAppHandoff()
              ? "確認が出たらLINEで開いてください。"
              : "LINEアプリを開いています。",
            false
          );
          return;
        }
        event.preventDefault();
        prepareLineAdd(element);
      }
    });
  }

  function autoRender(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll("[data-line-ai-mobby-cta]").forEach((element) => {
      if (!renderedNodes.has(element)) {
        render({ mount: element });
      }
    });
  }

  window.MobbyLineAiCTA = { render, autoRender };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => autoRender(document));
  } else {
    autoRender(document);
  }

  new MutationObserver((records) => {
    records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.matches?.("[data-line-ai-mobby-cta]")) autoRender(node.parentElement || document);
        else autoRender(node);
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
