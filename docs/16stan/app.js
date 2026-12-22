// === 推し活モビー診断（/16stan）アプリフロー・LINEゲート・結果画面・シェア V2 ===
// 反映元: 03a_gate_and_line.js / 03b_ui_render_and_share.js / 06.md / 07.md / 08.md
// 依存グローバル（先行スクリプトで定義）:
//   AXES, QUESTIONS, CH, ANS_LABEL, SNS_IMAGE_PATHS, PAGE_SIZE, STORAGE_KEY,
//   state, loadState, saveState, resetState, getQuestionOrder, computeResult, submitDiagnosis
//   (未定義項目がある環境でもフォールバック動作する安全設計)

(() => {
    "use strict";

    // =========================================================================
    // 1. 定数・パス正規化・ユーティリティ
    // =========================================================================
    const ASSET_BASE = "/16stan/img";
    const CANONICAL_URL = location.origin + "/16stan/";
    const FRIEND_API = "/api/matsuru-friend";
    const MATSURU_LIFF_ID = "2013158623-aJnEEXHN";
    const MATSURU_LIFF_ENDPOINT = "https://www.mobby.online/16stan/";
    const LINE_ADD_URL = "https://lin.ee/ODOKdtO";
    const STRIPE_ACRYLIC_BASE_URL = "https://buy.stripe.com/bJe14n8lf7Y11yecNNao80a";
    const LINE_SESSION_TTL_MS = 15 * 60 * 1000; // 15分

    // 7区分の年代チップ（旧15ボタン羅列・29歳以上一括りを解消）
    const AGE_CHIPS = [
        "15歳以下",
        "16〜18歳",
        "19〜22歳",
        "23〜25歳",
        "26〜29歳",
        "30代",
        "40代以上"
    ];

    const FALLBACK_ANS_LABEL = {
        1: "そう思う",
        2: "ややそう思う",
        3: "少しそう思う",
        4: "どちらでもない",
        5: "少しそう思わない",
        6: "ややそう思わない",
        7: "そう思わない"
    };

    const isLive = location.hostname === "www.mobby.online";
    function play(action,...args) {
        try { window.StanPlay?.[action]?.(...args); }
        catch (err) { console.warn("3D " + action,err); }
    }
    const externalResetState = typeof window.resetState === "function" ? window.resetState : null;
    let generation = 0;
    let liffReady = null;
    let resumeLine = () => {};
    let activeModalCleanup = null;

    function getAnsLabel(v) {
        if (typeof ANS_LABEL === "object" && ANS_LABEL && ANS_LABEL[v]) {
            return ANS_LABEL[v];
        }
        return FALLBACK_ANS_LABEL[v] || "";
    }

    function escapeHtml(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    // 全アセットパスを /16stan/img/... の絶対パスへ正規化（末尾スラッシュなし /16stan での404全滅防止）
    function normalizeAssetPath(rawPath) {
        const path = String(rawPath || "").trim();
        if (!path) return "";
        if (/^https?:\/\//i.test(path) || path.startsWith("/")) return path;
        if (path.startsWith("img/")) return `/16stan/${path}`;
        return `${ASSET_BASE}/${path.replace(/^\.?\//, "")}`;
    }

    function getCharImagePath(ch) {
        return `${ASSET_BASE}/${encodeURIComponent(ch.artwork)}.webp`;
    }

    function getKeyFrontImagePath(ch) {
        return `${ASSET_BASE}/key/${encodeURIComponent(ch.artwork)}.webp`;
    }

    function getKeyBackImagePath() {
        return `${ASSET_BASE}/key/ura.webp`;
    }

    // 旧iOS Safari 15.x / 一部WebView向け AbortSignal.timeout フォールバック
    function createTimeoutSignal(ms) {
        if (typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function") {
            return { signal: AbortSignal.timeout(ms), cleanup: () => {} };
        }
        if (typeof AbortController !== "undefined") {
            const controller = new AbortController();
            const timerId = setTimeout(() => controller.abort(), ms);
            return { signal: controller.signal, cleanup: () => clearTimeout(timerId) };
        }
        return { signal: undefined, cleanup: () => {} };
    }

    // 7区分年代チップへの正規化（旧1歳刻みデータ・legacy値の後方互換対応）
    function normalizeAgeChip(age) {
        const raw = String(age || "").trim();
        if (!raw) return "";
        if (AGE_CHIPS.includes(raw)) return raw;
        const legacyMap = {
            "~14": "15歳以下",
            "16歳未満": "15歳以下",
            "15-17": "16〜18歳",
            "18-19": "19〜22歳",
            "20-24": "23〜25歳",
            "25-29": "26〜29歳",
            "30-39": "30代",
            "40+": "40代以上",
            "29歳以上": "30代"
        };
        if (legacyMap[raw]) return legacyMap[raw];
        const m = raw.match(/^(\d{1,2})/);
        if (m) {
            const n = Number(m[1]);
            if (n <= 15) return "15歳以下";
            if (n <= 18) return "16〜18歳";
            if (n <= 22) return "19〜22歳";
            if (n <= 25) return "23〜25歳";
            if (n <= 29) return "26〜29歳";
            if (n <= 39) return "30代";
            return "40代以上";
        }
        return "";
    }

    // sessionStorage + localStorage（TTL付き）両対応の安全永続化
    function persistState() {
        saveState();
    }

    function hydrateState() {
        loadState();
        state.profile = {
            name: String(state.profile?.name || "").trim(),
            age: normalizeAgeChip(state.profile?.age || "")
        };
        if (typeof state.answers !== "object" || !state.answers) state.answers = {};
        if (typeof state.lineVerified !== "boolean") state.lineVerified = false;
        if (!state.prevStep) state.prevStep = "intro";
    }

    function resetAllState() {
        delete state.townRun;
        generation++;
        if (externalResetState && externalResetState !== resetAllState) {
            try { externalResetState(); } catch (_) { }
        }
        const key = typeof STORAGE_KEY === "string" && STORAGE_KEY ? STORAGE_KEY : "stan_char_diag_v1";
        try { sessionStorage.removeItem(key); } catch (_) { }
        try { localStorage.removeItem(key); } catch (_) { }
        state.step = "intro";
        state.prevStep = "intro";
        state.page = 0;
        state.answers = {};
        state.questionOrder = null;
        state.profile = { name: "", age: "" };
        state.sentToSheet = false;
        state.consent = false;
        state.lineLoginPending = false;
        state.useWebLogin = false;
        state.lineSession = "";
        state.lineApp = "";
        state.lineDeadline = 0;
        state.awaitingLine = false;
        state.lineVerified = false;
        persistState();
    }

    function getAnsweredCount() {
        return QUESTIONS.reduce((acc, q) => acc + (state.answers[q.id] != null ? 1 : 0), 0);
    }

    function hasAllAnswers() {
        return QUESTIONS.every(q => /^[1-7]$/.test(String(state.answers[q.id] ?? "")));
    }

    function isInAppSocialWebView() {
        const ua = navigator.userAgent || "";
        return /TikTok|BytedanceWebview|musical_ly|Instagram|FBAN|FBAV|Twitter|X-App/i.test(ua);
    }

    function isIOSLikeDevice() {
        return /iPhone|iPad|iPod/i.test(navigator.userAgent || "")
            || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    }

    function isLineAppShareTarget() {
        return /Android/i.test(navigator.userAgent || "") || isIOSLikeDevice();
    }

    function shouldOpenInLineApp() {
        const ua = navigator.userAgent || "";
        return /iPhone|iPad|iPod|Android/i.test(ua)
            && !/\bLine\//i.test(ua)
            && !isInAppSocialWebView()
            && !state.useWebLogin
            && !state.lineLoginPending;
    }

    // =========================================================================
    // 2. スコア計算ラッパー（V2/旧ロジック両対応・100%保証・次点サブタイプ算出）
    // =========================================================================
    function computeResultEnhanced() {
        const base = computeResult() || {};
        const code = base.code || "";
        const pcts = base.pcts || { A: 50, B: 50, C: 50, D: 50 };

        // バランス型（45%〜55%の接戦軸）判定
        const balancedAxes = Array.isArray(base.balancedAxes)
            ? base.balancedAxes
            : ["A", "B", "C", "D"].filter(k => {
                const p = Number(pcts[k]);
                return p >= 45 && p <= 55;
            });

        // 次点サブタイプ（50%に最も近い軸を反転したタイプ）
        let subCode = base.subCode || "";
        if (!("subCode" in base) && code.length === 4) {
            let closestIdx = -1;
            let minDist = Infinity;
            ["A", "B", "C", "D"].forEach((k, idx) => {
                const dist = Math.abs(Number(pcts[k]) - 50);
                if (dist < minDist) {
                    minDist = dist;
                    closestIdx = idx;
                }
            });
            if (closestIdx >= 0 && minDist <= 18) {
                const axisKey = ["A", "B", "C", "D"][closestIdx];
                const ax = AXES[axisKey];
                const flippedChar = code[closestIdx] === ax.leftCode ? ax.rightCode : ax.leftCode;
                const candidate = code.slice(0, closestIdx) + flippedChar + code.slice(closestIdx + 1);
                if (CH[candidate] && candidate !== code) {
                    subCode = candidate;
                }
            }
        }

        // 数学的に合計100%を保証する左右パーセント
        const axisDisplay = {};
        ["A", "B", "C", "D"].forEach(k => {
            const rawRight = Math.max(0, Math.min(100, Number(pcts[k] ?? 50)));
            const rightPct = Math.round(rawRight);
            const leftPct = 100 - rightPct;
            const isBalanced = balancedAxes.includes(k);
            const dominant = rightPct > leftPct ? "right" : (leftPct > rightPct ? "left" : "even");
            axisDisplay[k] = { rawRight, leftPct, rightPct, isBalanced, dominant };
        });

        return { code, pcts, subCode, balancedAxes, axisDisplay };
    }

    // =========================================================================
    // 3. LINE / LIFF 連携
    // =========================================================================
    async function friendRequest(action, s) {
        const { signal, cleanup } = createTimeoutSignal(15000);
        try {
            const r = await fetch(FRIEND_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action, s }),
                signal
            });
            if (r.status === 410) return { expired: true };
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return await r.json();
        } finally {
            cleanup();
        }
    }

    function loadLiff() {
        if (!liffReady) {
            liffReady = new Promise((resolve, reject) => {
                if (window.liff) { resolve(); return; }
                const script = document.createElement("script");
                script.src = "https://static.line-scdn.net/liff/edge/2/sdk.js";
                script.onload = resolve;
                script.onerror = () => { script.remove(); reject(new Error("LIFF SDK load failed")); };
                document.head.appendChild(script);
            })
                .then(() => window.liff.init({ liffId: MATSURU_LIFF_ID }))
                .catch(e => { liffReady = null; throw e; });
        }
        return liffReady;
    }

    async function checkMatsuruFriend() {
        await loadLiff();
        if (!window.liff.isLoggedIn()) {
            state.lineLoginPending = true;
            persistState();
            window.liff.login({ redirectUri: MATSURU_LIFF_ENDPOINT });
            return "redirect";
        }
        try {
            const friendship = await window.liff.getFriendship();
            return friendship.friendFlag ? "friend" : "notFriend";
        } catch (e) {
            try { window.liff.logout(); } catch (_) { }
            throw e;
        }
    }

    function renderOpenInLine() {
        const answers = QUESTIONS.map(q => state.answers[q.id]).join("");
        const app = document.getElementById("app");
        if (!app) return;
        app.innerHTML = `
            <div class="panel fade-in" style="text-align:center;">
                ${gateTeaser()}
                <p class="text-body" style="margin-bottom:24px;">
                    LINEアプリが開きます。<br>
                    全${QUESTIONS.length}問の回答は自動で引き継がれます。
                </p>
                <a id="btnOpenInLine"
                   href="https://liff.line.me/${MATSURU_LIFF_ID}?a=${encodeURIComponent(answers)}"
                   target="_blank"
                   rel="noopener"
                   style="display:block;max-width:360px;margin:0 auto;padding:14px;border-radius:999px;background:#06c755;color:#fff;font-size:15px;font-weight:700;text-decoration:none;">
                    LINEアプリで結果を見る
                </a>
                <button type="button" id="btnWebLogin" style="margin-top:18px;font-size:13px;">
                    LINEアプリが開かない場合はこちら
                </button>
            </div>
        `;
        const btnWebLogin = document.getElementById("btnWebLogin");
        if (btnWebLogin) {
            btnWebLogin.addEventListener("click", () => {
                state.useWebLogin = true;
                persistState();
                render();
            });
        }
    }

    async function restoreLineAnswers() {
        const params = new URLSearchParams(location.search);
        if (!isLive || (!params.has("a") && !params.has("liff.state"))) return;
        const config = await friendRequest("config");
        if (config.mode !== "line") return;
        await loadLiff();
        const answers = new URLSearchParams(location.search).get("a") || "";
        if (answers.length !== QUESTIONS.length || !/^[1-7]+$/.test(answers)) return;
        // Only retain the run made by this browser if these are its own answers.
        if (QUESTIONS.some((q, i) => state.answers[q.id] !== Number(answers[i]))) delete state.townRun;
        state.answers = {};
        state.lineVerified = false;
        // 既に入力済みのプロフィール・同意は可能な限り保持（無条件破棄を防止）
        state.profile = {
            name: String(state.profile?.name || "").trim(),
            age: normalizeAgeChip(state.profile?.age || "")
        };
        state.sentToSheet = false;
        state.lineLoginPending = false;
        state.awaitingLine = false;
        state.lineSession = "";
        QUESTIONS.forEach((q, i) => { state.answers[q.id] = Number(answers[i]); });
        state.step = "gate";
        state.useWebLogin = true;
        persistState();
        history.replaceState(null, "", location.pathname);
    }

    async function finishDiagnosis(current, preview) {
        const { code, pcts } = computeResultEnhanced();
        const ch = CH[code];
        const { name, age } = state.profile;
        if (preview) delete state.townRun;
        else if (hasAllAnswers()) window.MobbyTownPass?.complete(state, "stan", code, QUESTIONS);
        state.step = "result";
        state.prevStep = "result";
        state.awaitingLine = false;
        state.lineVerified = true;
        state.lineSession = "";
        persistState();
        render();

        if (!preview && isLive && !state.sentToSheet && typeof submitDiagnosis === "function") {
            const axes = Object.fromEntries(Object.entries(pcts).map(([k, v]) => [k, Math.round(v)]));
            try {
                await submitDiagnosis({
                    name: name || "",
                    age,
                    type: code,
                    axes,
                    answers: state.answers,
                    source: "16stan",
                    createdAt: new Date().toISOString(),
                    diagnosis_type: ch?.displayName || ch?.name || code
                });
                if (current === generation && state.step === "result") {
                    state.sentToSheet = true;
                    persistState();
                }
            } catch (_) {
                // 結果表示自体は完了済みのためユーザー体験を止めない
            }
        }
    }

    function useLineResult(validateInputs, current, link, retry, statusEl, errorEl, active) {
        if (!isLive) throw new Error("Not live environment");
        resumeLine = () => {};
        if (shouldOpenInLineApp()) {
            renderOpenInLine();
            return;
        }
        const instructions = document.getElementById("lineInstructions");
        if (instructions) {
            instructions.textContent = "マツルモビーをLINEで友だち追加してから、「結果を見る」を押してください。";
        }
        link.removeAttribute("aria-disabled");
        link.href = LINE_ADD_URL;
        link.target = "_blank";
        link.rel = "noopener";
        link.textContent = "マツルモビーを友だち追加";
        link.onclick = null;
        retry.textContent = "結果を見る";
        retry.style.display = "inline-flex";
        retry.onclick = async () => {
            statusEl.style.display = "block";
            errorEl.style.display = "block";
            if (retry.disabled || !active()) return;
            const err = validateInputs();
            if (err) return;
            if (state.lineVerified) {
                await finishDiagnosis(current, false);
                return;
            }
            retry.disabled = true;
            errorEl.textContent = "";
            statusEl.textContent = "LINEの友だち追加を確認しています…";
            try {
                const status = await checkMatsuruFriend();
                if (!active() || status === "redirect") return;
                if (status !== "friend") {
                    statusEl.textContent = "";
                    errorEl.textContent = "友だち追加が確認できません。追加後にもう一度お試しください。";
                    return;
                }
                state.lineVerified = true;
                persistState();
                statusEl.textContent = "";
                if (!validateInputs()) {
                    await finishDiagnosis(current, false);
                }
            } catch (_) {
                statusEl.textContent = "";
                errorEl.textContent = "LINEで確認できませんでした。時間をおいて、もう一度お試しください。";
            } finally {
                retry.disabled = false;
            }
        };

        if (state.lineLoginPending) {
            state.lineLoginPending = false;
            persistState();
            loadLiff()
                .then(() => { if (active() && window.liff.isLoggedIn()) retry.click(); })
                .catch(() => {
                    statusEl.textContent = "";
                    errorEl.textContent = "LINEのログインをもう一度お試しください。";
                });
        }
    }

    function bindLine(validateInputs) {
        const current = ++generation;
        const link = document.getElementById("btnLineCheck");
        const retry = document.getElementById("btnResult");
        const statusEl = document.getElementById("gateStatus");
        const errorEl = document.getElementById("gateError");
        if (!link || !retry || !statusEl || !errorEl) return;

        const active = () => current === generation && state.step === "gate" && link.isConnected;
        let checking = false;
        let preparing = false;

        function setStatus(text) {
            statusEl.textContent = text || "";
            statusEl.style.display = text ? "block" : "none";
        }

        function setError(text) {
            errorEl.textContent = text || "";
            errorEl.style.display = text ? "block" : "none";
        }

        function updateRetryVisibility() {
            if (state.lineVerified) {
                retry.textContent = "診断結果を見る ✨";
                retry.classList.add("primary");
                retry.style.display = "inline-flex";
            } else if (state.awaitingLine) {
                retry.textContent = "LINEから戻ったら結果を確認する";
                retry.classList.add("primary");
                retry.style.display = "inline-flex";
            } else {
                retry.textContent = "すでに友だち追加済みの方はこちら";
                retry.classList.remove("primary");
                retry.style.display = "inline-flex";
            }
        }

        function enableLink() {
            link.href = `https://liff.line.me/${state.lineApp}?s=${state.lineSession}`;
            link.target = "_blank";
            link.rel = "noopener";
            link.removeAttribute("aria-disabled");
            link.textContent = state.lineVerified
                ? "LINE確認済み（下のボタンから結果を見る）"
                : "LINEで友だち追加してキャラを見る";
            updateRetryVisibility();
        }

        async function prepare() {
            if (preparing) return;
            preparing = true;
            link.removeAttribute("href");
            link.setAttribute("aria-disabled", "true");
            link.textContent = "確認用リンクを準備しています…";
            state.awaitingLine = false;
            state.lineSession = "";
            persistState();
            try {
                const data = await friendRequest("start");
                if (!active()) return;
                if (data.mode === "line") {
                    return useLineResult(validateInputs, current, link, retry, statusEl, errorEl, active);
                }
                state.lineSession = data.s;
                state.lineApp = data.liffId;
                state.lineDeadline = Date.now() + LINE_SESSION_TTL_MS;
                persistState();
                enableLink();
            } catch (_) {
                link.textContent = "確認用リンクを再取得する";
                setStatus("");
                setError("確認の準備に失敗しました。通信環境をご確認のうえ、もう一度お試しください。");
            } finally {
                preparing = false;
            }
        }

        async function check() {
            if (!active() || checking || document.hidden) return;
            // 既に友だち確認済みならセッションを再確認せずそのまま結果へ（確認済みセッション誤破棄の完全防止）
            if (state.lineVerified) {
                const err = validateInputs();
                if (!err) await finishDiagnosis(current, false);
                return;
            }
            if (!state.awaitingLine) return;

            checking = true;
            setError("");
            try {
                for (const delay of [0, 1000, 1000, 2000, 3000, 3000]) {
                    if (delay) await new Promise(resolve => setTimeout(resolve, delay));
                    if (!active() || document.hidden) return;

                    setStatus("LINEの確認結果を待っています…");
                    const data = await friendRequest("redeem", state.lineSession);
                    if (!active()) return;

                    if (data.expired) {
                        setStatus("");
                        setError("確認リンクの有効期限（15分）が切れました。リンクを更新しますので、もう一度LINEを開いてください。");
                        return prepare();
                    }
                    if (!data.friend) continue;

                    // 友だち確認成功！フラグを永続化してから入力チェック（入力不備があってもセッションを破棄しない）
                    state.lineVerified = true;
                    state.awaitingLine = false;
                    persistState();
                    updateRetryVisibility();
                    setStatus("LINEの確認が完了しました！");

                    const changed = validateInputs();
                    if (changed) {
                        setStatus("LINEの確認は完了しています。未入力項目を修正して「診断結果を見る」を押してください。");
                        return;
                    }
                    await finishDiagnosis(current, data.preview);
                    return;
                }
                setStatus("");
                setError("LINEで確認完了が表示されたら、下の「LINEから戻ったら結果を確認する」を押してください。");
            } catch (_) {
                if (active()) {
                    setStatus("");
                    setError("通信できませんでした。少し待ってからもう一度確認してください。");
                }
            } finally {
                checking = false;
            }
        }

        link.onclick = e => {
            if (state.lineVerified) {
                e.preventDefault();
                const err = validateInputs();
                if (!err) finishDiagnosis(current, false);
                return;
            }
            const err = validateInputs();
            if (state.lineSession && !state.awaitingLine && Date.now() >= state.lineDeadline) {
                e.preventDefault();
                setStatus("確認用リンクを更新しています。準備できたらもう一度押してください。");
                setError("");
                prepare();
                return;
            }
            if (err || !state.lineSession) {
                e.preventDefault();
                if (!state.lineSession) prepare();
                return;
            }
            setError("");
            setStatus("LINEアプリで友だち追加が完了したら、この画面に戻ってきてください。");
            state.awaitingLine = true;
            persistState();
            updateRetryVisibility();
        };

        retry.onclick = () => {
            if (state.lineVerified) {
                const err = validateInputs();
                if (!err) finishDiagnosis(current, false);
                return;
            }
            const err = validateInputs();
            if (err) return;
            if (!state.lineSession) return prepare();
            if (!state.awaitingLine) {
                link.click();
                return;
            }
            state.awaitingLine = true;
            persistState();
            updateRetryVisibility();
            check();
        };

        resumeLine = check;
        updateRetryVisibility();

        if (state.lineVerified) {
            link.href = "#result";
            link.textContent = "診断結果を見る";
            retry.style.display = "none";
            setStatus("LINEの確認は完了しています。下のボタンから結果を見られます。");
        } else if (/^[a-f0-9]{32}$/.test(state.lineSession || "") && state.lineApp) {
            enableLink();
            check();
        } else {
            prepare();
        }
    }

    document.addEventListener("visibilitychange", () => resumeLine());
    window.addEventListener("pageshow", () => resumeLine());
    window.addEventListener("focus", () => resumeLine());

    // =========================================================================
    // 4. シェア・画像保存（PNG変換＋全環境プレビュー長押し保存）＆計測最小化
    // =========================================================================
    function sanitizeDownloadName(name) {
        return String(name || "mobby-result").replace(/[\\/:*?"<>|]/g, "_");
    }

    function meterMarkup(meter, locked = false) {
        if (!meter) return "";
        const { score, comparison, line } = meter;
        const mystery = `
            <svg class="oshi-mystery" viewBox="0 0 130 116" role="img" aria-label="あなたのモビーはまだ秘密">
                <ellipse cx="65" cy="108" rx="42" ry="5" fill="#dfc7e4"/>
                <path fill="#52395f" d="M34 17Q45 11 64 13T94 17Q108 20 107 39L106 61Q122 54 122 65Q121 75 105 78Q104 89 97 91L96 100Q95 109 82 106Q75 105 76 95H54Q55 109 42 107Q31 107 32 98L31 90Q23 85 23 78Q8 74 8 64Q10 54 23 61L22 40Q22 21 34 17Z"/>
                <path fill="none" stroke="white" stroke-width="8" stroke-linecap="round" d="M51 44C51 26 82 26 79 44C77 54 65 52 65 63"/>
                <circle cx="65" cy="76" r="5" fill="white"/>
                <path fill="#e8972a" d="M15 19L18 28L26 31L18 34L15 43L12 34L4 31L12 28Z"/>
                <path fill="#e55393" d="M108 3L112 13L122 17L112 20L108 31L104 20L94 17L104 13Z"/>
            </svg>`;
        return `
            <section class="oshi-meter" aria-label="推し活依存度">
                <div class="oshi-reading">
                    <div>
                        <p>推し活依存度</p>
                        <strong>${score}<small>%</small></strong>
                    </div>
                    ${locked ? mystery : ""}
                </div>
                <div class="oshi-track" role="meter" aria-label="推し活依存度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${score}" aria-valuetext="${score}%">
                    <div style="width:${score}%"></div>
                </div>
                <p class="oshi-stat">${escapeHtml(comparison)}</p>
                <p class="oshi-quote">「${escapeHtml(line)}」</p>
                <details>
                    <summary>この数字の見方</summary>
                    <p>24問のうち、通知への反応や日々の習慣、推しの楽しみ方に関する11問を使ったお楽しみスコアです。医学的な診断には使えません。</p>
                    <p>7つの選択肢を同じ確率で選ぶと仮定した計算です。同点を含めて上位5%以内ならその割合を切り上げて表示し、それ以外では同点の割合を表示します。実際の回答者の順位ではありません。</p>
                </details>
            </section>`;
    }

    function gateTeaser() {
        if (!hasAllAnswers()) return "";
        const meter = StanMeter.measure(computeResult().code, state.answers);
        return `
            <h2 class="oshi-teaser-title">あなたの推し活、どこまで沼？</h2>
            ${meterMarkup(meter, true)}
            <p class="oshi-unlock">あなたは16タイプのどのモビー？</p>
            <p class="oshi-reveal">LINEで友だち追加して、キャラと相性をチェック。</p>`;
    }

    function buildResultShareUrl(code, meter) {
        if (!code) return CANONICAL_URL;
        return `${CANONICAL_URL}?result=${encodeURIComponent(code)}${meter ? "&score=" + meter.score : ""}`;
    }

    function shareMessage(ch, meter) {
        const title = ch.displayName || ch.name;
        if (!meter) return `私の推し活タイプは【${title}】でした！`;
        return [
            `私の推し活依存度、${meter.score}%${meter.score >= 80 ? 'もあった…！' : 'でした🫶'}`,
            `「${meter.line}」`,
            `【${title}】`,
            meter.comparison,
            "みんなは何%？"
        ].join("\n");
    }

    function buildLineAppShareUrl(shareText, shareUrl = "") {
        const safeText = typeof shareText === "string" ? shareText : "";
        const safeUrl = typeof shareUrl === "string" ? shareUrl : "";
        const separator = safeText && safeUrl && !/\s$/.test(safeText) ? "\n" : "";
        return `https://line.me/R/share?text=${encodeURIComponent(`${safeText}${separator}${safeUrl}`)}`;
    }

    function buildLineWebShareUrl(shareText, shareUrl = "") {
        const safeText = typeof shareText === "string" ? shareText : "";
        const safeUrl = typeof shareUrl === "string" && shareUrl ? shareUrl : CANONICAL_URL;
        return `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(safeUrl)}&text=${encodeURIComponent(safeText)}`;
    }

    function getPreferredLineShareUrl(shareText, shareUrl = "") {
        return isLineAppShareTarget()
            ? buildLineAppShareUrl(shareText, shareUrl)
            : buildLineWebShareUrl(shareText, shareUrl);
    }

    function getPreferredLineShareTarget() {
        return isLineAppShareTarget() ? "_self" : "_blank";
    }

    // WebPをCanvas経由でPNG Blobへ変換（Instagram/TikTok/ギャラリー互換性向上）
    async function fetchAsPngOrOriginalBlob(imagePath, title, code, meter) {
        const response = await fetch(imagePath);
        if (!response.ok) throw new Error(`Image fetch failed: ${response.status}`);
        const originalBlob = await response.blob();
        try {
            const objectUrl = URL.createObjectURL(originalBlob);
            const img = await new Promise((resolve, reject) => {
                const el = new Image();
                el.onload = () => resolve(el);
                el.onerror = reject;
                el.src = objectUrl;
            });
            const canvas = document.createElement("canvas");
            canvas.width = 1080;
            canvas.height = 1920;
            const ctx = canvas.getContext("2d");
            if (!ctx || !canvas.width || !canvas.height) {
                URL.revokeObjectURL(objectUrl);
                return { blob: originalBlob, ext: "webp", mime: originalBlob.type || "image/webp" };
            }
            const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            gradient.addColorStop(0, "#ffe6f2");
            gradient.addColorStop(1, "#e8e4ff");
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            const scale = Math.min(810 / img.width, 810 / img.height);
            const w = img.width * scale, h = img.height * scale;
            ctx.save();
            if (ctx.roundRect) {
                ctx.beginPath();
                ctx.roundRect(540 - w / 2, 625 - h / 2, w, h, 48);
                ctx.clip();
            }
            ctx.drawImage(img, 540 - w / 2, 625 - h / 2, w, h);
            ctx.restore();
            ctx.textAlign = "center";
            ctx.fillStyle = "#543658";
            ctx.font = "bold 48px sans-serif";
            ctx.fillText("推し活モビー診断  /  " + code, 540, 155);
            ctx.font = "bold 66px sans-serif";
            ctx.fillText(title, 540, 1140, 960);
            if (meter) {
                ctx.fillStyle = "#a52968";
                ctx.font = "bold 56px sans-serif";
                ctx.fillText("推し活依存度", 540, 1260);
                ctx.font = "900 148px sans-serif";
                ctx.fillText(meter.score + "%", 540, 1410);
                ctx.fillStyle = "#ffffff";
                ctx.fillRect(135, 1460, 810, 36);
                const ink = ctx.createLinearGradient(135, 0, 945, 0);
                ink.addColorStop(0, "#8a51ce");
                ink.addColorStop(1, "#f23f88");
                ctx.fillStyle = ink;
                ctx.fillRect(135, 1460, 810 * meter.score / 100, 36);
                ctx.fillStyle = "#543658";
                ctx.font = "bold 40px sans-serif";
                ctx.fillText(meter.comparison, 540, 1576, 930);
                ctx.font = "bold 50px sans-serif";
                ctx.fillText("「" + meter.line + "」", 540, 1700, 970);
            }
            ctx.font = "36px sans-serif";
            ctx.fillText("mobby.online/16stan", 540, 1810);
            URL.revokeObjectURL(objectUrl);
            const pngBlob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
            if (pngBlob) {
                return { blob: pngBlob, ext: "png", mime: "image/png" };
            }
        } catch (_) {
            // Canvas変換不可環境では元Blobへフォールバック
        }
        return { blob: originalBlob, ext: "webp", mime: originalBlob.type || "image/webp" };
    }

    async function shareImageFileOnMobile({ blob, ext, mime }, fileBaseName) {
        if (typeof navigator.share !== "function" || typeof File !== "function") return false;
        try {
            const file = new File([blob], `${sanitizeDownloadName(fileBaseName)}-sns.${ext}`, { type: mime });
            const shareData = { files: [file], title: `${fileBaseName} SNS投稿用画像` };
            if (typeof navigator.canShare === "function" && !navigator.canShare(shareData)) return false;
            await navigator.share(shareData);
            return true;
        } catch (error) {
            if (error && error.name === "AbortError") return true;
            return false;
        }
    }

    async function copyToClipboard(text) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (_) { }
        }
        try {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            const ok = document.execCommand("copy");
            document.body.removeChild(ta);
            return ok;
        } catch (_) {
            return false;
        }
    }

    // GAS_WEBAPP_URL 送信ペイロードの最小化（storageRaw / stateSnapshot / lineSession / email 等を除外）
    function buildStripeSheetPayload(res, extraPayload = {}) {
        return {
            event: "stripe_click",
            source: "16stan",
            createdAt: new Date().toISOString(),
            type: res?.code || "",
            diagnosisName: res?.char ? (res.char.displayName || res.char.name || "") : "",
            age: state.profile?.age || "",
            clickedProductType: extraPayload.clickedProductType || "",
            clickedProductLabel: extraPayload.clickedProductLabel || "",
            clickedButtonId: extraPayload.clickedButtonId || ""
        };
    }

    function sendToGoogleSheet(payload) {
        if (!isLive) return;
        const endpoint = typeof GAS_WEBAPP_URL === "string" && GAS_WEBAPP_URL ? GAS_WEBAPP_URL : "";
        if (!endpoint) return;
        try {
            const body = JSON.stringify(payload);
            if (navigator.sendBeacon) {
                const blob = new Blob([body], { type: "text/plain" });
                navigator.sendBeacon(endpoint, blob);
                return;
            }
            fetch(endpoint, {
                method: "POST",
                mode: "no-cors",
                headers: { "Content-Type": "text/plain" },
                body,
                keepalive: true
            }).catch(() => {});
        } catch (_) { }
    }

    // =========================================================================
    // 5. ナビゲーション＆画面ルーター
    // =========================================================================
    function updateNavActive() {
        const navDiag = document.getElementById("navDiagnosis");
        const navChar = document.getElementById("navCharacters");
        for (const tab of [navDiag, navChar]) {
            if ((tab === navChar) === (state.step === "characters")) tab.setAttribute("aria-current", "page");
            else tab.removeAttribute("aria-current");
        }
        if (navDiag) navDiag.classList.toggle("active", state.step !== "characters");
        if (navChar) navChar.classList.toggle("active", state.step === "characters");
    }

    function render() {
        play("leave");
        closeActiveModal();
        window.scrollTo(0, 0);
        updateNavActive();
        if (state.step === "intro") renderIntro();
        else if (state.step === "quiz") renderQuiz();
        else if (state.step === "gate") renderGate();
        else if (state.step === "characters") renderCharacters();
        else if (state.step === "result") renderResult();
        else if (state.step === "shared" && state.sharedCode && CH[state.sharedCode]) {
            renderSharedResultPreview(state.sharedCode);
        } else {
            renderIntro();
        }
    }

    // =========================================================================
    // 6. Intro 画面（結果イメージプレビュー＋途中保存の安心文言＋再開導線）
    // =========================================================================
    function renderIntro() {
        const app = document.getElementById("app");
        if (!app) return;

        const answered = getAnsweredCount();
        const total = QUESTIONS.length;
        const hasProgress = answered > 0 && answered < total;
        const hasCompleted = hasAllAnswers();
        let actionHtml = `
            <button type="button" class="primary" id="btnStart" style="font-size:16px;padding:14px 44px;">
                診断スタート ✨
            </button>
        `;
        if (hasProgress) {
            actionHtml = `
                <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
                    <button type="button" class="primary" id="btnResume" style="font-size:16px;padding:14px 36px;">
                        前回の続きから再開する（${answered}/${total}問完了）
                    </button>
                    <button type="button" id="btnStartFresh" style="font-size:13px;">
                        最初からやり直す
                    </button>
                </div>
            `;
        } else if (hasCompleted) {
            actionHtml = `
                <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
                    <button type="button" class="primary" id="btnResumeGate" style="font-size:16px;padding:14px 36px;">
                        ${state.lineVerified ? "診断結果を見る ✨" : "結果を受け取る画面へ進む ✨"}
                    </button>
                    <button type="button" id="btnStartFresh" style="font-size:13px;">
                        最初からやり直す
                    </button>
                </div>
            `;
        }

        app.innerHTML = `
            <section class="panel fade-in m-intro">
                <p class="kicker">推し活モビー診断</p>
                <h2>あなたの推し活、<br>どんなモビーになる？</h2>
                <div class="m-intro-live">
                    <button type="button" class="toy-stage-touch" aria-label="モビーをタップして遊ぶ"></button>
                    <span aria-hidden="true">✦</span><span aria-hidden="true">✧</span>
                </div>
                <p class="m-invite">答えるたびにグッズが増えて、<br>あなたのトレカと推し活部屋が完成！</p>
                <p class="m-timing">全${total}問　・　約3〜5分　・　16タイプ</p>
                ${actionHtml}
                <p class="m-intro-note">回答は自動保存されます。途中で閉じても再開できます。<br>結果の表示にはLINEでの友だち確認が必要です。</p>
            </section>
        `;

        play("intro",app.querySelector(".m-intro-live"));
        const startNew = () => {
            resetAllState();
            state.step = "quiz";
            state.prevStep = "quiz";
            state.page = 0;
            state.answers = {};
            state.questionOrder = getQuestionOrder();
            persistState();
            render();
        };

        const btnStart = document.getElementById("btnStart");
        if (btnStart) btnStart.addEventListener("click", startNew);

        const btnStartFresh = document.getElementById("btnStartFresh");
        if (btnStartFresh) {
            btnStartFresh.addEventListener("click", () => {
                if (confirm("これまでの回答をリセットして最初からやり直しますか？")) {
                    startNew();
                }
            });
        }

        const btnResume = document.getElementById("btnResume");
        if (btnResume) {
            btnResume.addEventListener("click", () => {
                state.step = "quiz";
                state.prevStep = "quiz";
                if (!Array.isArray(state.questionOrder) || state.questionOrder.length !== total) {
                    state.questionOrder = getQuestionOrder();
                }
                const firstUnansweredIdx = state.questionOrder.findIndex(idx => state.answers[QUESTIONS[idx].id] == null);
                if (firstUnansweredIdx >= 0) {
                    state.page = Math.floor(firstUnansweredIdx / PAGE_SIZE);
                }
                persistState();
                render();
            });
        }

        const btnResumeGate = document.getElementById("btnResumeGate");
        if (btnResumeGate) {
            btnResumeGate.addEventListener("click", () => {
                state.step = state.lineVerified ? "result" : "gate";
                state.prevStep = state.step;
                persistState();
                render();
            });
        }
    }

    // 友達から ?result=<code> で共有された場合のプレビュー画面
    function renderSharedResultPreview(code) {
        const app = document.getElementById("app");
        const ch = CH[code];
        if (!app || !ch) {
            renderIntro();
            return;
        }
        const displayName = escapeHtml(ch.displayName || ch.name);
        const summaryText = escapeHtml(ch.summary || ch.hook || "");
        const rawScore = new URLSearchParams(location.search).get("score");
        const meter = /^(?:100|[1-9]?[0-9])$/.test(rawScore) ? StanMeter.describe(code, Number(rawScore)) : null;
        app.innerHTML = `
            <div class="panel result-hero fade-in" style="text-align:center;">
                <p class="kicker">友達の診断結果がシェアされました ✨</p>
                <h2 class="big">${displayName}</h2>
                <p style="font-family:monospace;color:var(--text-sub);font-size:13px;margin-bottom:14px;">${escapeHtml(code)}</p>
                <div class="char-image-placeholder">
                    <img src="${getCharImagePath(ch)}" alt="${displayName}" width="240" height="240" decoding="async">
                </div>
                ${meterMarkup(meter)}
                <p style="font-size:17px;font-weight:700;color:var(--accent);margin:14px 0 8px;">${escapeHtml(ch.catch)}</p>
                <p class="text-body" style="max-width:520px;margin:0 auto 22px;">${summaryText}</p>
                <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
                    <button type="button" class="primary" id="btnStartFromShared" style="font-size:16px;padding:14px 36px;">
                        あなたも診断して相性を見る ✨
                    </button>
                    <button type="button" id="btnViewSharedDetail" style="font-size:13px;">
                        「${displayName}」の詳しい解説を見る
                    </button>
                </div>
            </div>
        `;
        document.getElementById("btnStartFromShared")?.addEventListener("click", () => {
            history.replaceState(null, "", location.pathname);
            state.sharedCode = "";
            resetAllState();
            state.step = "quiz";
            state.prevStep = "quiz";
            state.questionOrder = getQuestionOrder();
            persistState();
            render();
        });
        document.getElementById("btnViewSharedDetail")?.addEventListener("click", () => {
            showCharDetail(code);
        });
    }

    // =========================================================================
    // 7. Quiz 画面（リアルタイム進捗・ANS_LABEL・A11y・未回答強調＆自動スクロール）
    // =========================================================================
    function getEncouragementMessage(answered, total) {
        const remaining = total - answered;
        if (remaining === 0) return "全問回答完了！お疲れさま✨";
        if (answered === 0) return `全${total}問・直感で選んでOK！`;
        const half = Math.floor(total / 2);
        if (answered === half) return "折り返し地点！あと半分✨";
        if (remaining <= 5) return `ラストスパート！あと${remaining}問🔥`;
        return `あと${remaining}問`;
    }

    function renderQuiz() {
        const order = (Array.isArray(state.questionOrder) && state.questionOrder.length === QUESTIONS.length)
            ? state.questionOrder
            : (state.questionOrder = getQuestionOrder());
        const total = order.length;
        const start = state.page * PAGE_SIZE;
        const end = Math.min(start + PAGE_SIZE, total);
        const answered = getAnsweredCount();
        const pct = Math.round((answered / total) * 100);
        const isLast = end >= total;
        const app = document.getElementById("app");
        if (!app) return;

        let html = `
            <div class="panel quiz-panel fade-in">
                <h2 class="kicker">質問に答えてください（Page ${state.page + 1} / ${Math.ceil(total / PAGE_SIZE)}）</h2>
                <details style="margin-bottom:12px;font-size:13px">
                    <summary>「現場」「周辺派」の意味</summary>
                    <p>${escapeHtml(DIAGNOSIS_INTRO_NOTE)}</p>
                </details>
                <div class="progress-wrap">
                    <div class="progress-meta">
                        <span id="quizProgressCount">回答済み ${answered} / ${total} 問</span>
                        <span id="quizProgressPct">${pct}%</span>
                    </div>
                    <div class="progress-track" id="quizProgressTrack" role="progressbar" aria-label="診断の進捗" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
                        <div class="progress-fill" id="quizProgressFill" style="width:${pct}%"></div>
                    </div>
                    <p id="quizEncourage" style="margin:6px 0 0;font-size:12px;color:var(--text-sub);text-align:right;">
                        ${escapeHtml(getEncouragementMessage(answered, total))}
                    </p>
                </div>
        `;

        for (let i = start; i < end; i++) {
            const q = QUESTIONS[order[i]];
            const sel = state.answers[q.id];
            const selectedLabel = sel ? getAnsLabel(sel) : "7段階から選んでください";
            html += `
                <div class="qCard${sel != null ? " is-answered" : ""}" data-qid="${escapeHtml(q.id)}" data-qnum="${i + 1}">
                    <p class="qCount">Q${i + 1}</p>
                    <p class="qText" id="q-title-${escapeHtml(q.id)}">${escapeHtml(q.text)}</p>
                    <div class="likert7">
                        <div class="likert-labels" aria-hidden="true">
                            <span class="left">そう思う</span>
                            <span class="right">そう思わない</span>
                        </div>
                        <div class="likert-buttons" role="radiogroup" aria-labelledby="q-title-${escapeHtml(q.id)}">
            `;
            for (let v = 1; v <= 7; v++) {
                const cls = v < 4 ? "left" : v === 4 ? "mid" : "right";
                const isSelected = sel === v;
                const label = getAnsLabel(v);
                html += `
                    <button type="button"
                            class="likert-btn ${cls}${isSelected ? " selected" : ""}"
                            role="radio"
                            aria-checked="${isSelected ? "true" : "false"}"
                            aria-label="${escapeHtml(label)}"
                            title="${escapeHtml(label)}"
                            data-q="${escapeHtml(q.id)}"
                            data-v="${v}"
                            data-i="${v}"></button>
                `;
            }
            html += `
                        </div>
                        <p class="likert-selected-label" data-label-for="${escapeHtml(q.id)}" style="margin:8px 0 0;font-size:12px;text-align:center;min-height:18px;color:${sel ? "var(--accent)" : "var(--text-sub)"};font-weight:${sel ? "700" : "400"};">
                            ${escapeHtml(selectedLabel)}
                        </p>
                    </div>
                </div>
            `;
        }

        html += `
                <p id="quizError" role="alert" aria-live="polite" style="display:none;color:var(--danger);font-size:13px;font-weight:700;text-align:center;margin:12px 0 0;"></p>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:20px;">
                    ${state.page > 0 ? `<button type="button" id="btnPrev">← 前へ</button>` : `<div></div>`}
                    ${isLast
                        ? `<button type="button" class="primary" id="btnFinish">推し活依存度を見る →</button>`
                        : `<button type="button" class="primary" id="btnNext">次へ →</button>`}
                </div>
            </div>
        `;

        app.innerHTML = html;

        play("quiz",app.querySelector(".quiz-panel"),state.page,state.answers,computeResult());
        const progressCountEl = document.getElementById("quizProgressCount");
        const progressPctEl = document.getElementById("quizProgressPct");
        const progressTrackEl = document.getElementById("quizProgressTrack");
        const progressFillEl = document.getElementById("quizProgressFill");
        const encourageEl = document.getElementById("quizEncourage");
        const quizErrorEl = document.getElementById("quizError");

        function updateProgressUI() {
            const nowAnswered = getAnsweredCount();
            const nowPct = Math.round((nowAnswered / total) * 100);
            if (progressCountEl) progressCountEl.textContent = `回答済み ${nowAnswered} / ${total} 問`;
            if (progressPctEl) progressPctEl.textContent = `${nowPct}%`;
            if (progressTrackEl) progressTrackEl.setAttribute("aria-valuenow", String(nowPct));
            if (progressFillEl) progressFillEl.style.width = `${nowPct}%`;
            if (encourageEl) encourageEl.textContent = getEncouragementMessage(nowAnswered, total);
        }

        app.querySelectorAll(".likert-btn").forEach(btn => {
            btn.addEventListener("mouseenter", () => {
                const qid = btn.dataset.q;
                const val = Number(btn.dataset.v);
                const lbl = app.querySelector(`.likert-selected-label[data-label-for="${qid}"]`);
                if (lbl && state.answers[qid] == null) {
                    lbl.textContent = getAnsLabel(val);
                }
            });
            btn.addEventListener("mouseleave", () => {
                const qid = btn.dataset.q;
                const lbl = app.querySelector(`.likert-selected-label[data-label-for="${qid}"]`);
                if (lbl && state.answers[qid] == null) {
                    lbl.textContent = "7段階から選んでください";
                }
            });
            btn.addEventListener("click", () => {
                const qid = btn.dataset.q;
                const val = Number(btn.dataset.v);
                window.MobbyTownPass?.answer(state);
                state.answers[qid] = val;
                persistState();

                const group = btn.closest(".likert-buttons");
                if (group) {
                    group.querySelectorAll(".likert-btn").forEach(b => {
                        const selected = b === btn;
                        b.classList.toggle("selected", selected);
                        b.setAttribute("aria-checked", selected ? "true" : "false");
                    });
                }

                const card = btn.closest(".qCard");
                if (card) {
                    card.classList.add("is-answered");
                    card.classList.remove("is-unanswered");
                    card.style.outline = "";
                }

                const lbl = app.querySelector(`.likert-selected-label[data-label-for="${qid}"]`);
                if (lbl) {
                    lbl.textContent = `選択中：${getAnsLabel(val)}`;
                    lbl.style.color = "var(--accent)";
                    lbl.style.fontWeight = "700";
                }

                if (quizErrorEl) {
                    quizErrorEl.textContent = "";
                    quizErrorEl.style.display = "none";
                }

                updateProgressUI();
                play("answer",state.answers,computeResult(),btn,val);

                // 同ページ内の次の未回答質問へ緩やかに自動スクロール
                const cards = Array.from(app.querySelectorAll(".qCard"));
                const currentIdx = cards.indexOf(card);
                const nextUnanswered = cards.slice(currentIdx + 1).find(c => !c.classList.contains("is-answered"));
                if (nextUnanswered) {
                    const rect=nextUnanswered.getBoundingClientRect();
                    const stage=app.querySelector(".m-stage");
                    const top=(stage?.offsetHeight || 0)+18;
                    if(rect.bottom>innerHeight-24 || rect.top<top) {
                        const gap=Math.max(0,(innerHeight-top-rect.height)*.32);
                        window.scrollBy({top:rect.top-top-gap,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
                    }
                }
            });
        });

        function validateCurrentPage() {
            const unansweredCards = [];
            app.querySelectorAll(".qCard").forEach(card => {
                const qid = card.dataset.qid;
                const isMissing = state.answers[qid] == null;
                card.classList.toggle("is-unanswered", isMissing);
                if (isMissing) {
                    card.style.outline = "2px solid var(--danger)";
                    unansweredCards.push(card);
                } else {
                    card.style.outline = "";
                }
            });
            if (unansweredCards.length > 0) {
                const nums = unansweredCards.map(c => `Q${c.dataset.qnum}`).join("・");
                if (quizErrorEl) {
                    quizErrorEl.textContent = `未回答の質問があります（${nums}）`;
                    quizErrorEl.style.display = "block";
                }
                unansweredCards[0].scrollIntoView({ behavior: "smooth", block: "center" });
                const firstBtn = unansweredCards[0].querySelector(".likert-btn");
                if (firstBtn) firstBtn.focus({ preventScroll: true });
                return false;
            }
            return true;
        }

        document.getElementById("btnPrev")?.addEventListener("click", () => {
            state.page = Math.max(0, state.page - 1);
            persistState();
            render();
        });

        document.getElementById("btnNext")?.addEventListener("click", () => {
            if (!validateCurrentPage()) return;
            state.page++;
            persistState();
            render();
        });

        document.getElementById("btnFinish")?.addEventListener("click", () => {
            if (!validateCurrentPage()) return;
            state.step = state.lineVerified ? "result" : "gate";
            state.prevStep = state.step;
            persistState();
            render();
        });
    }

    // =========================================================================
    // 8. Gate 画面（7区分年代チップ・ニックネーム任意反映・A11y・LINE整理）
    // =========================================================================
    function renderGate() {
        const app = document.getElementById("app");
        if (!app) return;

        const currentAge = normalizeAgeChip(state.profile.age);
        state.profile.age = currentAge;

        const ageChipHtml = AGE_CHIPS.map(age => {
            const selected = currentAge === age;
            return `
                <button type="button"
                        class="age-option${selected ? " is-selected" : ""}"
                        data-age="${escapeHtml(age)}"
                        aria-pressed="${selected ? "true" : "false"}"
                        style="border-radius:12px;border:2px solid ${selected ? "var(--accent)" : "var(--line)"};background:${selected ? "rgba(232,106,175,0.18)" : "var(--surface2)"};color:${selected ? "var(--accent)" : "var(--text-main)"};font-size:13px;font-weight:${selected ? "700" : "500"};cursor:pointer;transition:all 0.2s;font-family:var(--font-main);">
                    ${escapeHtml(age)}
                </button>
            `;
        }).join("");

        const webViewBanner = isInAppSocialWebView() ? `
            <div style="margin:0 auto 18px;max-width:380px;padding:12px 14px;border-radius:12px;background:#fff7e6;border:1px solid #f5c26b;color:#66460d;font-size:12px;line-height:1.6;text-align:left;">
                <strong>📱 アプリ内ブラウザで開いています</strong><br>
                LINEの認証がうまく進まない場合は、右上のメニューから「Safari / Chromeで開く」を選ぶとスムーズに結果を見られます（回答は保存されています）。
            </div>
        ` : "";

        app.innerHTML = `
            <div class="panel fade-in" style="text-align:center;">
                ${gateTeaser()}
                ${webViewBanner}
                <div class="oshi-form">
                    <div id="inAgeLabel" style="font-size:12px;font-weight:700;color:var(--text-sub);margin-bottom:8px;">
                        年代（必須）
                    </div>
                    <input type="hidden" id="inAge" value="${escapeHtml(currentAge)}">
                    <div id="inAgeOptions" role="radiogroup" aria-labelledby="inAgeLabel">
                        ${ageChipHtml}
                    </div>

                    <details ${state.profile.name ? "open" : ""}>
                        <summary>ニックネームを入れる（任意）</summary>
                        <input id="inName" type="text" aria-label="ニックネーム" autocomplete="nickname"
                               maxlength="24" placeholder="例）はるか" value="${escapeHtml(state.profile.name)}"
                               style="width:100%;padding:12px;border-radius:12px;border:1px solid var(--line);font-size:16px;">
                    </details>

                    <label id="consentWrap">
                        <input id="inConsent" type="checkbox" ${state.consent ? "checked" : ""}>
                        <span>診断精度の改善のため、回答・年代・入力したニックネームと診断結果の保存に同意します。</span>
                    </label>

                    <p id="lineInstructions">マツルモビーを追加後、この画面に戻ってね。</p>
                    <a id="btnLineCheck" target="_blank" rel="noopener">
                        LINEで友だち追加してキャラを見る
                    </a>

                    <p id="gateStatus" role="status" aria-live="polite" style="display:none;color:var(--text-sub);font-size:13px;margin:12px 0 0;text-align:center;line-height:1.6;"></p>
                    <p id="gateError" role="alert" aria-live="assertive" style="display:none;color:var(--danger);font-size:13px;font-weight:700;margin:12px 0 0;text-align:center;line-height:1.6;"></p>

                    <div style="text-align:center;margin-top:14px;">
                        <button type="button" id="btnResult" style="font-size:13px;">
                            すでに友だち追加済みの方はこちら
                        </button>
                    </div>
                </div>
            </div>
        `;

        const nameEl = document.getElementById("inName");
        const ageEl = document.getElementById("inAge");
        const ageGroupEl = document.getElementById("inAgeOptions");
        const consentEl = document.getElementById("inConsent");
        const consentWrapEl = document.getElementById("consentWrap");
        const errorEl = document.getElementById("gateError");
        const ageOptionEls = Array.from(document.querySelectorAll(".age-option[data-age]"));

        function clearGateError() {
            if (errorEl) {
                errorEl.textContent = "";
                errorEl.style.display = "none";
            }
            if (ageGroupEl) ageGroupEl.style.outline = "";
            if (consentWrapEl) consentWrapEl.style.outline = "";
        }

        function saveGateInput() {
            state.profile.name = nameEl ? nameEl.value.trim() : "";
            state.profile.age = ageEl ? ageEl.value : "";
            state.consent = consentEl ? consentEl.checked : false;
            persistState();
            clearGateError();
        }

        function refreshAgeView() {
            const selectedAge = (ageEl?.value || "").trim();
            ageOptionEls.forEach(optionEl => {
                const selected = optionEl.dataset.age === selectedAge;
                optionEl.classList.toggle("is-selected", selected);
                optionEl.setAttribute("aria-pressed", selected ? "true" : "false");
                optionEl.style.background = selected ? "rgba(232,106,175,0.18)" : "var(--surface2)";
                optionEl.style.color = selected ? "var(--accent)" : "var(--text-main)";
                optionEl.style.borderColor = selected ? "var(--accent)" : "var(--line)";
                optionEl.style.fontWeight = selected ? "700" : "500";
                optionEl.style.transform = selected ? "translateY(-1px)" : "none";
            });
        }

        nameEl?.addEventListener("input", saveGateInput);
        consentEl?.addEventListener("change", saveGateInput);
        ageOptionEls.forEach(optionEl => {
            optionEl.addEventListener("click", () => {
                if (ageEl) ageEl.value = optionEl.dataset.age || "";
                refreshAgeView();
                saveGateInput();
            });
        });
        refreshAgeView();

        function validateInputs() {
            state.profile.name = nameEl ? nameEl.value.trim() : "";
            state.profile.age = ageEl ? ageEl.value : "";
            state.consent = consentEl ? consentEl.checked : false;
            persistState();

            clearGateError();
            let errMsg = "";
            let focusTarget = null;

            if (!AGE_CHIPS.includes(state.profile.age)) {
                errMsg = "年代を選択してください";
                focusTarget = ageGroupEl;
                if (ageGroupEl) ageGroupEl.style.outline = "2px solid var(--danger)";
            } else if (!hasAllAnswers()) {
                errMsg = `全${QUESTIONS.length}問の回答が揃っていません。質問画面へ戻って確認してください`;
            } else if (!state.consent) {
                errMsg = "データ保存への同意にチェックしてください";
                focusTarget = consentWrapEl;
                if (consentWrapEl) consentWrapEl.style.outline = "2px solid var(--danger)";
            }

            if (errMsg && errorEl) {
                errorEl.textContent = errMsg;
                errorEl.style.display = "block";
                if (focusTarget) {
                    focusTarget.scrollIntoView({ behavior: "smooth", block: "center" });
                }
            }
            return errMsg;
        }

        bindLine(validateInputs);
    }

    // =========================================================================
    // 9. 新結果データ用ヘルパー（aruaru / yarakashi / moneyTime / compatibility 等）
    // =========================================================================
    function renderListOrText(value) {
        if (!value) return "";
        if (Array.isArray(value)) {
            const items = value.filter(Boolean).map(v => `<li>${escapeHtml(v)}</li>`).join("");
            return items ? `<ul style="margin:0;padding-left:18px;line-height:1.8;font-size:13px;">${items}</ul>` : "";
        }
        if (typeof value === "object") {
            const rows = Object.entries(value)
                .filter(([, v]) => Boolean(v))
                .map(([k, v]) => `<p style="margin:0 0 8px;font-size:13px;line-height:1.75;"><strong>${escapeHtml(k)}：</strong>${escapeHtml(v)}</p>`)
                .join("");
            return rows;
        }
        return `<p style="margin:0;font-size:13px;line-height:1.8;">${escapeHtml(value)}</p>`;
    }

    function normalizeCompatibility(ch, code) {
        const result = [];
        const comp = ch?.compatibility;

        const pushItem = (label, badgeStyle, item) => {
            if (!item) return;
            if (typeof item === "string" && CH[item]) {
                result.push({ label, badgeStyle, code: item, reason: "" });
                return;
            }
            if (typeof item === "object" && item.code && CH[item.code]) {
                result.push({ label, badgeStyle, code: item.code, reason: item.reason || item.note || item.desc || "" });
            }
        };

        if (Array.isArray(comp)) {
            comp.forEach((item, idx) => {
                const label = item.label || (idx === 0 ? "相性◎ 推し活パートナー" : "すれ違い注意タイプ");
                const style = idx === 0 ? "best" : "clash";
                pushItem(label, style, item);
            });
        } else if (comp && typeof comp === "object") {
            const best = comp.best || comp.good || comp.partner;
            const clash = comp.clash || comp.caution || comp.diff || comp.opposite || comp.bad;
            if (Array.isArray(best)) best.forEach(item => pushItem("相性◎ 推し活パートナー", "best", item));
            else pushItem("相性◎ 推し活パートナー", "best", best);

            if (Array.isArray(clash)) clash.forEach(item => pushItem("すれ違いやすいタイプ", "clash", item));
            else pushItem("すれ違いやすいタイプ", "clash", clash);
        }

        // 旧データ用フォールバック（相性フィールド未定義時でもコードから自動生成）
        if (result.length === 0 && code && code.length === 4) {
            const flipAt = (src, indices) => {
                const keys = ["A", "B", "C", "D"];
                return keys.map((k, idx) => {
                    if (!indices.includes(idx)) return src[idx];
                    return src[idx] === AXES[k].leftCode ? AXES[k].rightCode : AXES[k].leftCode;
                }).join("");
            };
            const bestCode = flipAt(code, [2]); // 関わり方だけ補完し合う相性
            const clashCode = flipAt(code, [0, 1, 2, 3]); // 全軸対照タイプ
            if (CH[bestCode]) {
                result.push({
                    label: "相性◎ 推し活パートナー",
                    badgeStyle: "best",
                    code: bestCode,
                    reason: "ペースや楽しみ方の土台が近く、発信と受け止めのバランスが心地よく噛み合います。"
                });
            }
            if (CH[clashCode]) {
                result.push({
                    label: "真逆の刺激タイプ",
                    badgeStyle: "clash",
                    code: clashCode,
                    reason: "推し方アプローチが正反対。違いを知っておくと、お互いの推し活を新鮮に楽しめます。"
                });
            }
        }
        return result;
    }

    function renderCompatibilityCards(ch, code) {
        const items = normalizeCompatibility(ch, code);
        if (items.length === 0) return "";
        const cardsHtml = items.map(item => {
            const target = CH[item.code];
            if (!target) return "";
            const tName = escapeHtml(target.displayName || target.name);
            const isBest = item.badgeStyle === "best";
            return `
                <button type="button"
                        class="compat-card-btn"
                        data-open-char="${escapeHtml(item.code)}"
                        style="display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;border-radius:14px;border:1px solid var(--line);background:var(--surface2);cursor:pointer;font-family:var(--font-main);color:var(--text-main);">
                    <img src="${getCharImagePath(target)}" alt="${tName}" width="56" height="56" loading="lazy" decoding="async" style="flex:none;width:56px;height:56px;object-fit:contain;border-radius:10px;background:#fff;">
                    <div style="flex:1;min-width:0;">
                        <span style="display:inline-block;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;margin-bottom:4px;background:${isBest ? "rgba(232,106,175,0.16)" : "rgba(100,116,139,0.14)"};color:${isBest ? "var(--accent)" : "var(--text-sub)"};">
                            ${escapeHtml(item.label)}
                        </span>
                        <div style="font-size:14px;font-weight:700;line-height:1.35;">${tName} <span style="font-size:11px;font-weight:500;color:var(--text-sub);">(${escapeHtml(item.code)})</span></div>
                        ${item.reason ? `<p style="margin:4px 0 0;font-size:12px;color:var(--text-sub);line-height:1.55;">${escapeHtml(item.reason)}</p>` : ""}
                    </div>
                    <span aria-hidden="true" style="flex:none;font-size:12px;color:var(--accent);font-weight:700;">詳細 →</span>
                </button>
            `;
        }).join("");

        return `
            <div class="panel" style="margin-top:20px;">
                <h2 style="margin:0 0 12px;font-size:18px;">🤝 相性の良い推し活仲間＆対照タイプ</h2>
                <p style="margin:0 0 14px;font-size:12px;color:var(--text-sub);">タップすると相手のタイプ詳細が見られます</p>
                <div style="display:flex;flex-direction:column;gap:10px;">
                    ${cardsHtml}
                </div>
            </div>
        `;
    }

    function renderDetailCardsHtml(ch) {
        const cards = [];
        if (ch.aruaru) {
            cards.push(`<div class="info-card"><h3>🎯 推し活あるある</h3>${renderListOrText(ch.aruaru)}</div>`);
        }
        if (ch.yarakashi) {
            cards.push(`<div class="info-card"><h3>💦 やりがちな沼落ち・やらかし</h3>${renderListOrText(ch.yarakashi)}</div>`);
        }
        if (ch.moneyTime) {
            cards.push(`<div class="info-card"><h3>💰 お金と時間の使い方</h3>${renderListOrText(ch.moneyTime)}</div>`);
        }
        if (Array.isArray(ch.strengths) && ch.strengths.length > 0) {
            cards.push(`<div class="info-card"><h3>💪 あなたの強み</h3>${renderListOrText(ch.strengths)}</div>`);
        }
        if (ch.arena) {
            cards.push(`<div class="info-card"><h3>🏟️ 推し活の主戦場</h3><p style="font-size:13px;line-height:1.8;margin:0;">${escapeHtml(ch.arena)}</p></div>`);
        }
        if (ch.proof) {
            cards.push(`<div class="info-card"><h3>💌 愛の証明方法</h3><p style="font-size:13px;line-height:1.8;margin:0;">${escapeHtml(ch.proof)}</p></div>`);
        }
        if (ch.nextAction) {
            cards.push(`<div class="info-card"><h3>✨ おすすめの推し活アクション</h3>${renderListOrText(ch.nextAction)}</div>`);
        }
        // 新データに未移行の旧フィールドのみ存在する場合の補完
        if (!ch.aruaru && !ch.yarakashi) {
            if (ch.title) cards.push(`<div class="info-card"><h3>🏷️ 肩書き</h3><p style="font-size:13px;line-height:1.8;margin:0;">${escapeHtml(ch.title)}</p></div>`);
            if (ch.confidence) cards.push(`<div class="info-card"><h3>💬 自信のひとこと</h3><p style="font-size:13px;line-height:1.8;margin:0;">${escapeHtml(ch.confidence)}</p></div>`);
            if (ch.priority) cards.push(`<div class="info-card"><h3>❤️ 一番大切にしていること</h3><p style="font-size:13px;line-height:1.8;margin:0;">${escapeHtml(ch.priority)}</p></div>`);
            if (ch.core) cards.push(`<div class="info-card"><h3>🧭 コア価値観</h3><p style="font-size:13px;line-height:1.8;margin:0;">${escapeHtml(ch.core)}</p></div>`);
        }
        return cards.join("");
    }

    // =========================================================================
    // 10. 結果画面（5ゾーン再設計・最上部シェア・4軸中央起点バー・6重CTA解消）
    // =========================================================================
    function renderResult() {
        const { code, pcts, subCode, axisDisplay } = computeResultEnhanced();
        const ch = CH[code];
        const app = document.getElementById("app");
        if (!app || !ch) {
            renderIntro();
            return;
        }

        const displayName = ch.displayName || ch.name;
        const userName = String(state.profile?.name || "").trim();
        const heroKicker = userName ? `${userName}さんの推し活タイプは…` : "あなたの推し活タイプは…";
        const heroSummary = ch.summary || ch.hook || "";

        const imgPath = getCharImagePath(ch);
        const keyFrontPath = getKeyFrontImagePath(ch);
        const keyBackPath = getKeyBackImagePath();
        const snsImagePaths = { webp: imgPath };

        const meter = hasAllAnswers() ? StanMeter.measure(code, state.answers) : null;
        const shareUrl = buildResultShareUrl(code, meter);
        const shareLineText = shareMessage(ch, meter);
        const shareXText = shareLineText + "\n#推し活モビー診断 #推し活依存度";
        const xIntentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareXText)}&url=${encodeURIComponent(shareUrl)}`;
        const lineShareHref = getPreferredLineShareUrl(shareLineText, shareUrl);
        const lineShareTarget = getPreferredLineShareTarget();
        const stripeHref = STRIPE_ACRYLIC_BASE_URL;

        const lineAiDiagnosisPayload = {
            source: "16stan",
            sourceLabel: "推し活モビー診断",
            resultId: code,
            resultName: displayName,
            resultSummary: heroSummary || ch.catch || "",
            traits: [ch.title, ch.confidence, ch.priority, ch.core, ch.arena].filter(Boolean).slice(0, 8),
            detailSections: [
                { title: "キャッチ", body: ch.catch || "" },
                { title: "推し活あるある", body: Array.isArray(ch.aruaru) ? ch.aruaru.join(" / ") : (ch.aruaru || "") },
                { title: "強み", body: Array.isArray(ch.strengths) ? ch.strengths.join(" / ") : "" },
                { title: "推し活の主戦場", body: ch.arena || "" },
                { title: "愛の証明方法", body: ch.proof || "" }
            ].filter(s => s.body),
            pagePath: "/16stan/",
            createdAt: new Date().toISOString()
        };

        // 4軸バランス（中央起点塗りつぶしバー＋バランス型バッジ＋合計100%保証）
        const axesHtml = ["A", "B", "C", "D"].map(k => {
            const ax = AXES[k];
            const info = axisDisplay[k];
            const fillLeftStyle = info.rawRight < 50
                ? `left:${info.rawRight}%;width:${50 - info.rawRight}%;`
                : `left:50%;width:0%;`;
            const fillRightStyle = info.rawRight > 50
                ? `left:50%;width:${info.rawRight - 50}%;`
                : `left:50%;width:0%;`;
            const leftBold = info.dominant === "left" ? "font-weight:700;color:var(--accent);" : "";
            const rightBold = info.dominant === "right" ? "font-weight:700;color:var(--accent);" : "";
            const balanceBadge = info.isBalanced
                ? `<span style="margin-left:8px;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(232,106,175,0.15);color:var(--accent);">⚖️ バランス型</span>`
                : "";

            return `
                <div class="axis-row">
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
                        <span class="axis-name">${escapeHtml(ax.name)}${balanceBadge}</span>
                    </div>
                    <div class="axis-labels">
                        <span style="${leftBold}">${escapeHtml(ax.left)}（${escapeHtml(ax.leftCode)}）</span>
                        <span style="${rightBold}">${escapeHtml(ax.right)}（${escapeHtml(ax.rightCode)}）</span>
                    </div>
                    <div class="axis-track" style="position:relative;overflow:hidden;">
                        <div class="axis-fill-left" style="position:absolute;top:0;bottom:0;background:rgba(232,106,175,0.45);${fillLeftStyle}"></div>
                        <div class="axis-fill-right" style="position:absolute;top:0;bottom:0;background:rgba(99,102,241,0.45);${fillRightStyle}"></div>
                        <div class="axis-center"></div>
                        <div class="axis-dot" style="left:${info.rawRight}%"></div>
                    </div>
                    <div class="axis-meta">
                        <span style="${leftBold}">${info.leftPct}%</span>
                        <span style="${rightBold}">${info.rightPct}%</span>
                    </div>
                </div>
            `;
        }).join("");

        // 次点サブタイプ表示
        const subTypeHtml = (subCode && CH[subCode]) ? (() => {
            const subCh = CH[subCode];
            const subName = escapeHtml(subCh.displayName || subCh.name);
            return `
                <div style="margin-top:16px;padding:12px 14px;border-radius:14px;background:var(--surface2);border:1px dashed var(--line);display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                    <div style="font-size:13px;line-height:1.6;">
                        <span style="font-size:11px;font-weight:700;color:var(--accent);display:block;">✨ 次点サブタイプ（接戦のもう一面）</span>
                        あなたは<strong>「${subName}（${escapeHtml(subCode)}）」</strong>の要素もあわせ持っています。
                    </div>
                    <button type="button" data-open-char="${escapeHtml(subCode)}" style="font-size:12px;padding:8px 14px;">
                        サブタイプを見る →
                    </button>
                </div>
            `;
        })() : "";

        const shareBarMarkup = (prefix) => `
            <div class="sns-save-wrap" style="margin-top:14px;">
                <button type="button" id="${prefix}BtnSaveSnsImage" class="sns-save-btn">📸 結果画像を保存（SNS用）</button>
                <div id="${prefix}SnsSaveBox" class="sns-save-box" style="display:none;margin-top:12px;">
                    <p id="${prefix}SnsSaveHint" class="sns-save-hint">画像を読み込み中です...</p>
                    <div class="sns-save-preview-wrap">
                        <img id="${prefix}SnsSavePreview" class="sns-save-preview" alt="${escapeHtml(displayName)} SNS投稿用画像" width="540" height="960" loading="eager" decoding="async" style="display:none;max-width:100%;height:auto;border-radius:12px;" />
                    </div>
                    <p id="${prefix}SnsSaveFallback" class="sns-save-fallback" style="display:none;">
                        このタイプのSNS画像は準備中です。結果画面をスクショしてシェアしてください。
                    </p>
                </div>
            </div>
            <div class="share-buttons" style="margin-top:12px;">
                <a class="share-btn share-x" href="${xIntentUrl}" target="_blank" rel="noopener">𝕏 でシェア</a>
                <a class="share-btn share-line" href="${lineShareHref}" target="${lineShareTarget}" rel="noopener">LINE でシェア</a>
                <button type="button" class="share-btn share-copy" data-copy-result-url="${escapeHtml(shareUrl)}">🔗 URLをコピー</button>
            </div>
        `;

        app.innerHTML = `
            <div class="fade-in">
                <!-- Zone 1: ファーストビュー＆最上部即シェア -->
                <section class="panel result-hero" aria-label="診断結果">
                    <p class="kicker">${escapeHtml(heroKicker)}</p>
                    <h2 class="big">${escapeHtml(displayName)}</h2>
                    <div style="display:inline-flex;align-items:center;gap:8px;margin-bottom:16px;">
                        <span style="font-family:monospace;color:var(--text-sub);font-size:13px;font-weight:700;">${escapeHtml(code)}</span>
                        <button type="button" id="btnResultTypeGuide" style="font-size:11px;padding:4px 10px;border-radius:999px;">
                            コードの見方 ?
                        </button>
                    </div>
                    <div class="char-image-placeholder">
                        <img src="${imgPath}" alt="${escapeHtml(displayName)}" width="280" height="280" decoding="async" onerror="this.parentElement.textContent='画像を準備中です'">
                    </div>
                    ${meterMarkup(meter)}
                    <p style="font-size:18px;font-weight:700;color:var(--accent);margin:16px 0 8px;">${escapeHtml(ch.catch)}</p>
                    <p class="text-body" style="max-width:560px;margin:0 auto 18px;line-height:1.8;">${escapeHtml(heroSummary)}</p>

                    <div style="padding-top:14px;border-top:1px solid var(--line);">
                        <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:var(--text-main);">🎉 結果をすぐシェア＆画像保存</p>
                        ${shareBarMarkup("top")}
                    </div>
                </section>

                <!-- Zone 2: 自己理解＆共感（広告割り込みゼロ） -->
                <div id="toyRoom"></div>
                <section class="panel result-axes-panel" aria-label="4軸バランス">
                    <h2 style="margin:0 0 18px;font-size:18px;">📊 あなたの4軸バランス</h2>
                    ${axesHtml}
                    ${subTypeHtml}
                </section>

                <section class="card-grid" aria-label="タイプ詳細">
                    ${renderDetailCardsHtml(ch)}
                </section>

                ${renderCompatibilityCards(ch, code)}

                <town-signup></town-signup>
                <!-- Zone 3: 共感ピーク後のセカンドシェア＆回遊 -->
                <section class="panel" style="text-align:center;margin-top:24px;" aria-label="結果シェアと回遊">
                    <h2 style="margin:0 0 8px;font-size:18px;">当たってた？友達とタイプを比べよう！</h2>
                    <p style="margin:0 0 12px;font-size:13px;color:var(--text-sub);">
                        結果URLを送ると、友達もあなたのタイプを見て診断できます
                    </p>
                    ${shareBarMarkup("bottom")}
                    <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:18px;">
                        <button type="button" id="btnResultToCharacters" style="font-size:14px;padding:10px 20px;">
                            👀 全16タイプ一覧を見る
                        </button>
                        <button type="button" id="btnResultRetry" style="font-size:14px;padding:10px 20px;">
                            🔄 もう一度診断する
                        </button>
                    </div>
                </section>

                <section id="keyStudio" aria-label="限定アクリルキーホルダー">
                    <p>${escapeHtml(displayName)}の限定アクリルキーホルダー　1,900円</p>
                    <a href="${keyFrontPath}" target="_blank" rel="noopener">商品写真を見る</a>
                </section>

                <section class="panel" style="margin-top:20px;" aria-label="AIモビーに推し活相談">
                    <p class="kicker" style="margin-bottom:8px;">💬 結果を踏まえてもっと楽しむ</p>
                    <h2 style="font-size:18px;margin:0 0 8px;">AIモビーに推し活相談する</h2>
                    <p class="text-body" style="font-size:13px;line-height:1.7;margin:0 0 14px;">
                        「${escapeHtml(displayName)}」タイプの推し活の楽しみ方や、現場・SNSでの悩みもLINEのAIモビーに気軽に話しかけてみてね！
                    </p>
                    <div id="line-ai-mobby-cta" data-line-ai-mobby-cta data-diagnosis="${encodeURIComponent(JSON.stringify(lineAiDiagnosisPayload))}"></div>
                </section>

                <!-- Zone 5: その他コンテンツ集約（フッター帯） -->
                <section class="panel" style="margin-top:20px;text-align:center;" aria-label="もっとモビーを楽しむ">
                    <p class="kicker" style="margin-bottom:8px;">✨ もっとモビーを楽しむ</p>
                    <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
                        <a href="https://www.mobby.online/" style="padding:10px 16px;border-radius:999px;border:1px solid var(--line);background:var(--surface2);color:var(--text-main);font-size:13px;font-weight:600;text-decoration:none;">
                            🏠 他の診断・モビー一覧を見る
                        </a>
                    </div>
                </section>
            </div>
        `;

        play("result", { app, code, pcts, axisDisplay, ch, displayName, meter, imgPath, xIntentUrl, shareUrl, keyFrontPath, keyBackPath, stripeHref });
        // イベントバインド：タイプ解説・相性/サブタイプモーダル・キャラ一覧・再診断
        document.getElementById("btnResultTypeGuide")?.addEventListener("click", e => {
            showTypeGuide(e.currentTarget);
        });
        document.getElementById("btnResultToCharacters")?.addEventListener("click", () => {
            state.prevStep = "result";
            state.step = "characters";
            persistState();
            render();
        });
        document.getElementById("btnResultRetry")?.addEventListener("click", () => {
            if (confirm("診断結果をリセットして最初からやり直しますか？")) {
                resetAllState();
                render();
            }
        });
        app.querySelectorAll("[data-open-char]").forEach(btn => {
            btn.addEventListener("click", () => {
                const targetCode = btn.dataset.openChar;
                if (targetCode) showCharDetail(targetCode, btn);
            });
        });

        // URLコピーボタン（上下共通）
        app.querySelectorAll("[data-copy-result-url]").forEach(btn => {
            btn.addEventListener("click", async () => {
                const url = btn.dataset.copyResultUrl || shareUrl;
                const ok = await copyToClipboard(url);
                const orig = btn.textContent;
                btn.textContent = ok ? "✅ URLをコピーしました！" : "コピーできませんでした";
                setTimeout(() => { btn.textContent = orig; }, 2200);
            });
        });

        // Stripeクリック最小化計測
        const stripeRes = { code, pcts, char: ch };
        app.querySelectorAll("[data-stripe-product-type]").forEach(stripeBtn => {
            stripeBtn.addEventListener("click", () => {
                const payload = buildStripeSheetPayload(stripeRes, {
                    clickedProductType: stripeBtn.dataset.stripeProductType || "",
                    clickedProductLabel: stripeBtn.dataset.stripeProductLabel || "",
                    clickedButtonId: stripeBtn.id || ""
                });
                sendToGoogleSheet(payload);
            });
        });

        // SNS画像保存ハンドラ（上部・下部両方に対応、全環境でプレビュー＋長押し保存対応）
        ["top", "bottom"].forEach(prefix => {
            const btn = document.getElementById(`${prefix}BtnSaveSnsImage`);
            const box = document.getElementById(`${prefix}SnsSaveBox`);
            const hint = document.getElementById(`${prefix}SnsSaveHint`);
            const preview = document.getElementById(`${prefix}SnsSavePreview`);
            const fallback = document.getElementById(`${prefix}SnsSaveFallback`);
            if (!btn || !box || !hint || !preview || !fallback) return;

            btn.addEventListener("click", async () => {
                box.style.display = "block";
                preview.style.display = "none";
                fallback.style.display = "none";

                if (!snsImagePaths || !snsImagePaths.webp) {
                    hint.textContent = "画像が見つからないため、結果画面をスクショして保存してください。";
                    fallback.style.display = "block";
                    return;
                }

                hint.textContent = "SNS用画像を準備しています…";
                // 全環境（iOS / Android / SNS WebView / PC）で必ずプレビューを表示して長押し保存を保証
                preview.onload = () => {
                    preview.style.display = "block";
                    fallback.style.display = "none";
                };
                preview.onerror = () => {
                    preview.style.display = "none";
                    fallback.style.display = "block";
                    hint.textContent = "このタイプのSNS画像は準備中です。結果画面をスクショしてシェアしてください。";
                };

                try {
                    const fileData = await fetchAsPngOrOriginalBlob(imgPath, displayName, code, meter);
                    const { blob, ext } = fileData;
                    const blobUrl = URL.createObjectURL(blob);
                    preview.src = blobUrl;

                    if (isIOSLikeDevice()) {
                        hint.textContent = "共有シートを開きます。「画像を保存」または下の画像を長押しして保存してください。";
                        const shared = await shareImageFileOnMobile(fileData, displayName);
                        if (shared) {
                            hint.textContent = "共有シートで「画像を保存」を選ぶと写真アプリに保存されます（うまくいかない場合は下の画像を長押し保存）。";
                        } else {
                            hint.textContent = "下の画像を長押しして「写真に保存」を選んでください。";
                        }
                    } else {
                        const dl = document.createElement("a");
                        dl.href = blobUrl;
                        dl.download = `${sanitizeDownloadName(ch.name)}-sns.${ext}`;
                        dl.rel = "noopener";
                        document.body.appendChild(dl);
                        dl.click();
                        document.body.removeChild(dl);
                        hint.textContent = "保存を開始しました！アプリ内ブラウザ等で保存できない場合は、下の画像を長押しして保存してください。";
                    }
                } catch (_) {
                    preview.src = snsImagePaths.webp;
                    hint.textContent = "下の画像を長押しして保存してください。";
                }
                box.scrollIntoView({ behavior: "smooth", block: "nearest" });
            });
        });

        // 外部ウィジェット連携用イベント発火（常時MutationObserverの代替）
        window.dispatchEvent(new CustomEvent("mobby:result-rendered", {
            detail: { code, displayName, payload: lineAiDiagnosisPayload }
        }));
    }

    // =========================================================================
    // 11. キャラ一覧画面（<button>化・自タイプハイライト・復帰バー）
    // =========================================================================
    function renderCharacters() {
        const app = document.getElementById("app");
        if (!app) return;

        const codes = Object.keys(CH);
        const myCode = hasAllAnswers() ? computeResultEnhanced().code : "";
        const myChar = myCode ? CH[myCode] : null;

        let returnBarHtml = "";
        if (state.prevStep === "result" && myChar) {
            returnBarHtml = `
                <div style="margin-top:12px;">
                    <button type="button" class="primary" id="btnBackToPrev" style="font-size:13px;padding:10px 20px;">
                        ← 自分の診断結果（${escapeHtml(myChar.displayName || myChar.name)}）に戻る
                    </button>
                </div>
            `;
        } else if (state.prevStep === "quiz" || state.prevStep === "gate") {
            returnBarHtml = `
                <div style="margin-top:12px;">
                    <button type="button" class="primary" id="btnBackToPrev" style="font-size:13px;padding:10px 20px;">
                        ← 診断の続きに戻る
                    </button>
                </div>
            `;
        }

        const cardsHtml = codes.map(code => {
            const c = CH[code];
            const displayName = escapeHtml(c.displayName || c.name);
            const isMine = state.prevStep === "result" && code === myCode;
            return `
                <button type="button"
                        class="char-card${isMine ? " is-my-type" : ""}"
                        data-char-code="${escapeHtml(code)}"
                        style="${isMine ? "border:2px solid var(--accent);box-shadow:0 6px 18px rgba(232,106,175,0.2);" : ""}">
                    ${isMine ? `<span style="display:inline-block;font-size:11px;font-weight:700;color:#fff;background:var(--accent);padding:2px 8px;border-radius:999px;margin-bottom:6px;">★ あなたのタイプ</span>` : ""}
                    <div class="char-card-image">
                        <img src="${getCharImagePath(c)}" alt="${displayName}" width="120" height="120" loading="lazy" decoding="async" onerror="this.style.display='none'">
                    </div>
                    <div class="char-card-name">${displayName}</div>
                    <span class="char-card-type">${escapeHtml(code)}</span>
                    <p class="char-card-desc">${escapeHtml(c.catch)}</p>
                </button>
            `;
        }).join("");

        app.innerHTML = `
            <div class="fade-in">
                <div class="panel">
                    <p class="kicker">全16タイプ</p>
                    <h2 class="big">推し活モビーキャラ一覧</h2>
                    <p class="text-body">気になるキャラをタップすると詳細が見られます</p>
                    ${returnBarHtml}
                </div>
                <div class="char-grid">${cardsHtml}</div>
            </div>
        `;

        document.getElementById("btnBackToPrev")?.addEventListener("click", () => {
            state.step = state.prevStep || "intro";
            persistState();
            render();
        });

        app.querySelectorAll(".char-card[data-char-code]").forEach(cardBtn => {
            cardBtn.addEventListener("click", () => {
                const code = cardBtn.dataset.charCode;
                if (code) showCharDetail(code, cardBtn);
            });
        });
    }

    // =========================================================================
    // 12. アクセシブル・モーダル基盤（role="dialog" / ESC閉じ / フォーカス復帰）
    // =========================================================================
    function closeActiveModal() {
        if (typeof activeModalCleanup === "function") {
            const fn = activeModalCleanup;
            activeModalCleanup = null;
            fn();
        }
    }

    function openAccessibleModal({ titleId, contentHtml, triggerEl = null }) {
        closeActiveModal();
        const prevFocus = triggerEl || document.activeElement;
        const prevOverflow = document.body.style.overflow;

        const overlay = document.createElement("div");
        overlay.className = "char-modal-overlay";
        overlay.innerHTML = `
            <div class="char-modal" role="dialog" aria-modal="true" aria-labelledby="${escapeHtml(titleId)}" tabindex="-1">
                <button type="button" class="char-modal-close" aria-label="閉じる">×</button>
                ${contentHtml}
            </div>
        `;

        const dialog = overlay.querySelector(".char-modal");
        const closeBtn = overlay.querySelector(".char-modal-close");

        const cleanup = () => {
            document.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = prevOverflow;
            overlay.remove();
            if (prevFocus && typeof prevFocus.focus === "function" && prevFocus.isConnected) {
                prevFocus.focus();
            }
        };

        const onKeyDown = e => {
            if (e.key === "Escape") {
                e.preventDefault();
                closeActiveModal();
            }
        };

        activeModalCleanup = cleanup;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", onKeyDown);

        closeBtn?.addEventListener("click", closeActiveModal);
        overlay.addEventListener("click", e => {
            if (e.target === overlay) closeActiveModal();
        });

        document.body.appendChild(overlay);
        if (closeBtn) closeBtn.focus();
        else if (dialog) dialog.focus();

        return overlay;
    }

    function showCharDetail(code, triggerEl = null) {
        const c = CH[code];
        if (!c) return;
        const displayName = escapeHtml(c.displayName || c.name);
        const summaryText = escapeHtml(c.summary || c.hook || "");

        const overlay = openAccessibleModal({
            titleId: "charModalTitle",
            triggerEl,
            contentHtml: `
                <div style="text-align:center;margin-bottom:18px;">
                    <div class="char-image-placeholder" style="max-width:220px;margin:0 auto;">
                        <img src="${getCharImagePath(c)}" alt="${displayName}" width="220" height="220" decoding="async" onerror="this.parentElement.textContent='画像準備中'">
                    </div>
                    <h2 id="charModalTitle" style="margin:12px 0 4px;font-size:22px;">${displayName}</h2>
                    <p style="font-family:monospace;color:var(--text-sub);font-size:12px;margin:0;">${escapeHtml(code)}</p>
                </div>
                <p style="color:var(--accent);font-weight:700;margin:0 0 8px;">${escapeHtml(c.catch)}</p>
                <p style="font-size:14px;line-height:1.75;margin:0 0 18px;">${summaryText}</p>
                <div style="display:flex;flex-direction:column;gap:12px;">
                    ${renderDetailCardsHtml(c)}
                </div>
                <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:18px;">
                    <button type="button" class="primary" data-modal-copy="${escapeHtml(buildResultShareUrl(code))}" style="font-size:13px;padding:10px 18px;">
                        🔗 このタイプのURLをコピー
                    </button>
                    <button type="button" data-modal-close style="font-size:13px;padding:10px 18px;">
                        閉じる
                    </button>
                </div>
            `
        });

        overlay.querySelector("[data-modal-close]")?.addEventListener("click", closeActiveModal);
        overlay.querySelector("[data-modal-copy]")?.addEventListener("click", async e => {
            const btn = e.currentTarget;
            const ok = await copyToClipboard(btn.dataset.modalCopy || buildResultShareUrl(code));
            const orig = btn.textContent;
            btn.textContent = ok ? "✅ コピーしました！" : "コピーできませんでした";
            setTimeout(() => { btn.textContent = orig; }, 2000);
        });
    }

    // 誤字全滅＆AXES単一真実源（SSOT）統一版 showTypeGuide()
    function showTypeGuide(triggerEl = null) {
        const guideRows = ["A", "B", "C", "D"].map((k, idx) => {
            const ax = AXES[k];
            return `
                <div class="type-guide-card">
                    <h3 class="type-guide-axis">${idx + 1}. ${escapeHtml(ax.name)}</h3>
                    <div class="type-guide-pair">
                        <div class="type-guide-item">
                            <span class="type-guide-chip">${escapeHtml(ax.leftCode)}</span>
                            <span>${escapeHtml(ax.left)}</span>
                        </div>
                        <span class="type-guide-sep" aria-hidden="true">↔</span>
                        <div class="type-guide-item">
                            <span class="type-guide-chip type-guide-chip-alt">${escapeHtml(ax.rightCode)}</span>
                            <span>${escapeHtml(ax.right)}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join("");

        openAccessibleModal({
            titleId: "typeGuideModalTitle",
            triggerEl,
            contentHtml: `
                <p class="type-guide-kicker">16タイプ診断ガイド</p>
                <h2 id="typeGuideModalTitle" style="margin:0 0 14px;font-size:22px;line-height:1.35;">あなたの「code」の読み方</h2>
                <p class="type-guide-rule">
                    code（ひらがな4文字）＝【${escapeHtml(AXES.A.name)}】【${escapeHtml(AXES.B.name)}】【${escapeHtml(AXES.C.name)}】【${escapeHtml(AXES.D.name)}】の組み合わせです。
                </p>
                <div class="type-guide-cards">${guideRows}</div>
                <p class="type-guide-note">
                    → 各軸で左側が優勢な場合は左の文字、右側が優勢な場合は右の文字が使われます。
                </p>
            `
        });
    }

    // =========================================================================
    // 13. ヘッダーナビゲーション＆初期化
    // =========================================================================
    document.getElementById("navDiagnosis")?.addEventListener("click", e => {
        e.preventDefault();
        if (state.step === "characters") {
            state.step = state.prevStep && state.prevStep !== "characters" ? state.prevStep : "intro";
            persistState();
        }
        render();
    });

    document.getElementById("navCharacters")?.addEventListener("click", e => {
        e.preventDefault();
        if (state.step !== "characters") {
            state.prevStep = state.step;
        }
        state.step = "characters";
        persistState();
        render();
    });

    document.getElementById("btnReset")?.addEventListener("click", () => {
        if (confirm("診断をリセットして最初からやり直しますか？")) {
            resetAllState();
            render();
        }
    });

    document.getElementById("btnTypeGuide")?.addEventListener("click", e => {
        showTypeGuide(e.currentTarget);
    });

    // 外部・インライン呼び出し互換用エクスポート
    window.render = render;
    window.showCharDetail = showCharDetail;
    window.showTypeGuide = showTypeGuide;
    window.resetState = resetAllState;

    const switcher = document.getElementById("titleHome");
    const menu = document.getElementById("titleMenu");
    function toggleMenu(open) {
        menu.classList.toggle("hidden", !open);
        switcher.setAttribute("aria-expanded", String(open));
    }
    document.addEventListener("click", e => toggleMenu(switcher.contains(e.target) && menu.classList.contains("hidden")));
    document.addEventListener("keydown", e => {
        if (e.key === "Escape" && !menu.classList.contains("hidden")) {
            toggleMenu(false);
            switcher.focus();
        }
    });
    // 起動シーケンス
    hydrateState();

    // 友達からの ?result=<code> シェアURL遷移を検知
    const initialParams = new URLSearchParams(location.search);
    const sharedResultCode = initialParams.get("result");
    if (sharedResultCode && Object.hasOwn(CH, sharedResultCode) && state.step === "intro" && getAnsweredCount() === 0) {
        state.step = "shared";
        state.sharedCode = sharedResultCode;
    }

    restoreLineAnswers().then(render, () => {
        const app = document.getElementById("app");
        if (!app) return;
        app.innerHTML = `
            <div class="panel fade-in" style="text-align:center;">
                <p class="kicker">通信エラー</p>
                <h2 class="big" style="font-size:22px;">LINEの確認に失敗しました</h2>
                <p class="text-body" style="margin-bottom:20px;">
                    一時的な通信エラーが発生しました。回答データは保存されています。<br>
                    ページを再読み込みするか、診断画面へ戻ってお試しください。
                </p>
                <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
                    <button type="button" class="primary" id="btnReloadPage">ページを再読み込み</button>
                    <button type="button" id="btnBackToDiag">診断画面に戻る</button>
                </div>
            </div>
        `;
        document.getElementById("btnReloadPage")?.addEventListener("click", () => location.reload());
        document.getElementById("btnBackToDiag")?.addEventListener("click", () => {
            history.replaceState(null, "", location.pathname);
            render();
        });
    });
})();
