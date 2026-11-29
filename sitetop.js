// ==UserScript==
// @name         SiteTop Bypass
// @namespace    https://bypassvien.local/
// @version      1.1.1
// @description  SiteTop.net auto bypass with 3D floating UI (cross-site worker tab)
// @author       Tris
// @match        *://sitetop.net/*
// @match        *://*.sitetop.net/*
// @match        *://*/*
// @grant        GM_xmlhttpRequest
// @grant        GM_openInTab
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addValueChangeListener
// @grant        GM_removeValueChangeListener
// @grant        GM_setClipboard
// @grant        GM_addStyle
// @grant        unsafeWindow
// @connect      *
// @run-at       document-start
// ==/UserScript==

(function () {
    "use strict";

    const pageWin = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
    const STORAGE_UI_KEY = "st_ui_prefs_v1";
    const STORAGE_CACHE_KEY = "st_campaign_domain_cache_v1";
    const STORAGE_JOB_KEY = "st_worker_job_v1";
    const STORAGE_STATUS_KEY = "st_worker_status_v1";
    const JOB_TTL_MS = 180000;
    const PING_INTERVAL_MS = 9000;

    const isSiteTopHost = (host = window.location.hostname) =>
        /(^|\.)sitetop\.net$/i.test(host || "");

    const bareHost = (h) => String(h || "").replace(/^www\./i, "").toLowerCase();

    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    function loadJsonStorage(key, fallbackObj) {
        try {
            const raw = typeof GM_getValue === "function"
                ? GM_getValue(key, "")
                : (localStorage.getItem(key) || "");
            if (!raw) return fallbackObj ? { ...fallbackObj } : null;
            const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
            if (!parsed || typeof parsed !== "object") return fallbackObj ? { ...fallbackObj } : null;
            return fallbackObj ? { ...fallbackObj, ...parsed } : parsed;
        } catch (_) {
            return fallbackObj ? { ...fallbackObj } : null;
        }
    }

    function saveJsonStorage(key, val) {
        try {
            const serialized = JSON.stringify(val);
            if (typeof GM_setValue === "function") {
                GM_setValue(key, serialized);
            } else {
                localStorage.setItem(key, serialized);
            }
        } catch (_) {}
    }

    function copyText(text) {
        if (!text) return;
        if (typeof GM_setClipboard === "function") {
            try {
                GM_setClipboard(text);
                return;
            } catch (_) {}
        }
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            navigator.clipboard.writeText(text).catch(() => {});
        }
    }

    function normalizeFullUrl(inputStr) {
        if (!inputStr) return "";
        let s = String(inputStr).trim().replace(/\s+/g, "");
        if (!/^https?:\/\//i.test(s)) s = "https://" + s;
        try {
            const u = new URL(s);
            if (!u.hostname || !u.hostname.includes(".")) return "";
            return u.origin + u.pathname + u.search;
        } catch (_) {
            return "";
        }
    }

    function getMatchedWorkerJob() {
        const job = loadJsonStorage(STORAGE_JOB_KEY, null);
        if (!job || !job.sessionId || !job.createdAt) return null;
        if ((Date.now() - Number(job.createdAt)) > JOB_TTL_MS) return null;

        const hashMatch = (window.location.hash || "").match(/bv_st=([a-f0-9]+)/i);
        if (hashMatch && hashMatch[1] === job.sessionId) return job;
        if (job.targetHost && bareHost(window.location.hostname) === bareHost(job.targetHost)) return job;
        return null;
    }

    function installWorkerNetworkGuards() {
        try {
            const xhrProto = pageWin.XMLHttpRequest && pageWin.XMLHttpRequest.prototype;
            if (xhrProto && xhrProto.open && xhrProto.send && !xhrProto.send.__stWorkerBlocked) {
                const origOpen = xhrProto.open;
                const origSend = xhrProto.send;
                xhrProto.open = function (method, url) {
                    this.__stTargetUrl = String(url || "");
                    return origOpen.apply(this, arguments);
                };
                xhrProto.send = function (body) {
                    const bodyStr = typeof body === "string" ? body : "";
                    if (this.__stTargetUrl.includes("sitetop.net") && bodyStr.includes("action=sitetop_")) {
                        return;
                    }
                    return origSend.apply(this, arguments);
                };
                xhrProto.send.__stWorkerBlocked = true;
            }
        } catch (_) {}

        try {
            const nav = pageWin.navigator;
            if (nav && typeof nav.sendBeacon === "function" && !nav.sendBeacon.__stWorkerBlocked) {
                const origBeacon = nav.sendBeacon.bind(nav);
                const wrappedBeacon = (url, data) =>
                    String(url || "").includes("sitetop.net") ? true : origBeacon(url, data);
                wrappedBeacon.__stWorkerBlocked = true;
                nav.sendBeacon = wrappedBeacon;
            }
        } catch (_) {}
    }

    function runWorkerTab(job) {
        installWorkerNetworkGuards();

        const apiAjaxUrl = `${job.apiOrigin || "https://sitetop.net"}/wp-admin/admin-ajax.php`;
        let lastPingAt = Date.now();

        const publishStatus = (patch) => {
            saveJsonStorage(STORAGE_STATUS_KEY, {
                sessionId: job.sessionId,
                ts: Date.now(),
                ...patch
            });
        };

        async function siteFetchAjax(action, paramsObj) {
            const body = new URLSearchParams();
            body.set("action", action);
            if (paramsObj) {
                for (const [k, v] of Object.entries(paramsObj)) {
                    if (v !== undefined && v !== null) body.set(k, String(v));
                }
            }

            const res = await fetch(apiAjaxUrl, {
                method: "POST",
                credentials: "include",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: body.toString()
            });

            const txt = await res.text();
            try {
                return JSON.parse(txt);
            } catch (_) {
                throw new Error(`Phản hồi không phải JSON từ ${action} (HTTP ${res.status})`);
            }
        }

        const sendPing = (wSid) => {
            lastPingAt = Date.now();
            return siteFetchAjax("sitetop_widget_ping", {
                session_id: wSid,
                nonce: job.nonce || ""
            }).catch(() => {});
        };

        async function runCountdown({ durationSec, startPct, endPct, wSid, withPing, onTick }) {
            if (durationSec <= 0) return;
            const totalMs = durationSec * 1000;
            const endAt = Date.now() + totalMs;

            while (Date.now() < endAt) {
                if (withPing && (Date.now() - lastPingAt) >= PING_INTERVAL_MS) {
                    sendPing(wSid);
                }
                const remMs = Math.max(0, endAt - Date.now());
                const leftSec = Math.max(0, Math.ceil(remMs / 1000));
                const elapsedRatio = Math.min(1, Math.max(0, (totalMs - remMs) / totalMs));
                const pct = typeof endPct === "number"
                    ? startPct + Math.round(elapsedRatio * (endPct - startPct))
                    : startPct;
                onTick(leftSec, pct);
                await sleep(Math.min(1000, Math.max(200, remMs)));
            }
        }

        function findInternalLinksInDom() {
            const curHost = bareHost(window.location.hostname);
            const curPath = window.location.pathname;
            const links = [];

            for (const anchor of document.querySelectorAll("a[href]")) {
                const href = anchor.href;
                if (!href || href.includes("#") || /^(javascript|tel|mailto):/i.test(href)) continue;
                try {
                    const u = new URL(href, window.location.origin);
                    if (bareHost(u.hostname) !== curHost) continue;
                    if (u.pathname === curPath || u.pathname === "/") continue;
                    if (/\.(css|js|png|jpg|jpeg|gif|svg|webp|ico|xml|json|pdf|zip)$/i.test(u.pathname)) continue;
                    if (u.pathname.includes("/wp-content/") || u.pathname.includes("/wp-includes/")) continue;
                    links.push(u.href);
                    if (links.length >= 5) break;
                } catch (_) {}
            }
            return links;
        }

        async function executeWorkerFlow() {
            const cleanPageUrl = window.location.origin + window.location.pathname + window.location.search;
            publishStatus({
                status: "progress",
                main: "Đang kết nối SiteTop từ tab đích...",
                sub: window.location.hostname,
                pct: 10
            });

            const callVerifyAccess = (urlOverride) => siteFetchAjax("sitetop_widget_verify_access", {
                referer: "https://www.google.com/",
                current_url: urlOverride || cleanPageUrl,
                unlock_session: job.sessionId,
                unlock_time: String(Date.now()),
                unlock_active: "1",
                campaign_type: job.campaignType || "keyword_search",
                nav_type: "navigate",
                kf: "1",
                vis: "visible"
            });

            let currentVerifyUrl = cleanPageUrl;
            let verifyRes = await callVerifyAccess(currentVerifyUrl);
            let vdata = verifyRes?.data || {};

            const matchTargetUrlIfNeeded = async () => {
                if (vdata && (!vdata.url_path_matched || !vdata.url_valid) && vdata.target_url) {
                    try {
                        const targetParsed = new URL(vdata.target_url);
                        if (bareHost(targetParsed.hostname) === bareHost(window.location.hostname)) {
                            currentVerifyUrl = vdata.target_url;
                            verifyRes = await callVerifyAccess(currentVerifyUrl);
                            vdata = verifyRes?.data || {};
                        }
                    } catch (_) {}
                }
            };

            await matchTargetUrlIfNeeded();

            let googleWaitAttempt = 0;
            while (
                googleWaitAttempt < 6 &&
                verifyRes?.success &&
                vdata.session_valid &&
                vdata.url_valid &&
                (vdata.qua_nhanh || vdata.google_verified === false)
            ) {
                googleWaitAttempt++;
                const attemptNum = googleWaitAttempt;
                await runCountdown({
                    durationSec: 3.5,
                    startPct: Math.min(18, 11 + attemptNum),
                    endPct: Math.min(18, 11 + attemptNum),
                    withPing: false,
                    onTick: (gvLeft, pct) => publishStatus({
                        status: "progress",
                        main: `Đang xác thực nhịp Google (${attemptNum}/6)...`,
                        sub: `Chờ server mở khoá phiên tự nhiên (${gvLeft}s)`,
                        pct,
                        waitSec: gvLeft
                    })
                });
                verifyRes = await callVerifyAccess(currentVerifyUrl);
                vdata = verifyRes?.data || {};
                await matchTargetUrlIfNeeded();
            }

            if (!verifyRes?.success || !vdata.session_valid || !vdata.url_valid) {
                if (vdata.want_url) {
                    publishStatus({
                        status: "wrong_url",
                        wantUrl: vdata.want_url,
                        message: `Trang đích đúng là: ${vdata.want_url}`
                    });
                    return;
                }
                const reason = vdata.reason || vdata.message || "";
                throw new Error(reason ? `Từ chối phiên: ${reason}` : `Không khớp được phiên trên ${window.location.hostname}`);
            }

            const wSid = vdata.session_id || job.sessionId;
            const trafficType = vdata.traffic_type || "1step";
            const step2ImageUrl = vdata.step2_image?.target_url || "";
            const remainingSec = parseInt(vdata.remaining, 10);
            const hasServerRemaining = !Number.isNaN(remainingSec) && remainingSec >= 0;
            const waitSec = hasServerRemaining ? remainingSec : (parseInt(vdata.onsite_time, 10) || 70);

            const pingTimer = setInterval(() => sendPing(wSid), PING_INTERVAL_MS);

            try {
                if (!vdata.code_ready) {
                    await siteFetchAjax("sitetop_track_direct_click", {
                        session_id: wSid,
                        url_matched: "1",
                        nonce: job.nonce || ""
                    }).catch(() => {});

                    await siteFetchAjax("sitetop_widget_start_timer", {
                        session_id: wSid,
                        mark: "1",
                        nonce: job.nonce || ""
                    }).catch(() => {});

                    if (!hasServerRemaining) {
                        await siteFetchAjax("sitetop_widget_start_timer", {
                            session_id: wSid,
                            nonce: job.nonce || ""
                        }).catch(() => {});
                    }

                    if (waitSec > 0) {
                        const step1EndPct = trafficType === "2step" ? 75 : 94;
                        const stepLabel = `Bước 1${trafficType === "2step" ? "/2" : ""}`;
                        await runCountdown({
                            durationSec: waitSec + 1,
                            startPct: 18,
                            endPct: step1EndPct,
                            wSid,
                            withPing: true,
                            onTick: (left, pct) => publishStatus({
                                status: "progress",
                                main: `${stepLabel}: Đang đợi đếm giờ (${left}s)`,
                                sub: `Đang giữ nhịp ping từ ${window.location.hostname}`,
                                pct,
                                waitSec: left
                            })
                        });
                    }

                    await siteFetchAjax("sitetop_report_behavior", {
                        session_id: wSid,
                        mouse_movements: String(16 + Math.floor(Math.random() * 20)),
                        scroll_depth: "95",
                        time_on_page: String(Math.max(10, waitSec)),
                        tab_switches: "0",
                        clicks: "3",
                        tua_gio: "0",
                        nonce: job.nonce || ""
                    }).catch(() => {});
                }

                if (trafficType === "2step") {
                    const links = findInternalLinksInDom();
                    let secondUrl = "";
                    if (step2ImageUrl) {
                        try {
                            const s2u = new URL(step2ImageUrl, window.location.origin);
                            if (bareHost(s2u.hostname) === bareHost(window.location.hostname)) secondUrl = s2u.href;
                        } catch (_) {}
                    }
                    if (!secondUrl && links.length > 0) secondUrl = links[0];
                    if (!secondUrl) secondUrl = `${window.location.origin}/`;

                    publishStatus({
                        status: "progress",
                        main: "Bước 2/2: Đang xử lý trang nội bộ...",
                        sub: secondUrl,
                        pct: 78,
                        waitSec: 16
                    });

                    await siteFetchAjax("sitetop_widget_buoc2_vao", {
                        session_id: wSid,
                        nguon: "co",
                        nonce: job.nonce || ""
                    }).catch(() => {});

                    await siteFetchAjax("sitetop_widget_start_timer", {
                        session_id: wSid,
                        step2: "1",
                        nonce: job.nonce || ""
                    }).catch(() => {});

                    await runCountdown({
                        durationSec: 16,
                        startPct: 78,
                        endPct: 95,
                        wSid,
                        withPing: true,
                        onTick: (left2, pct2) => publishStatus({
                            status: "progress",
                            main: `Bước 2/2: Đang hoàn tất (${left2}s)`,
                            sub: secondUrl,
                            pct: pct2,
                            waitSec: left2
                        })
                    });
                }

                await siteFetchAjax("sitetop_unlock_heartbeat", {
                    session_id: wSid,
                    nonce: job.nonce || ""
                }).catch(() => {});

                for (let attempt = 0; attempt < 6; attempt++) {
                    const codeRes = await siteFetchAjax("sitetop_get_code", {
                        session_id: wSid,
                        kf: "1",
                        vis: "visible",
                        nonce: job.nonce || ""
                    });

                    if (codeRes?.success && codeRes.data) {
                        const extractedCode = typeof codeRes.data === "string"
                            ? codeRes.data
                            : (codeRes.data.code || "");
                        if (extractedCode) {
                            saveJsonStorage(STORAGE_JOB_KEY, {});
                            publishStatus({
                                status: "code",
                                code: String(extractedCode).trim(),
                                targetUrl: currentVerifyUrl,
                                verifiedSessionId: wSid
                            });
                            try { window.close(); } catch (_) {}
                            return;
                        }
                    }

                    const errObj = codeRes?.data && typeof codeRes.data === "object" ? codeRes.data : null;
                    const errInner = errObj?.data && typeof errObj.data === "object" ? errObj.data : errObj;
                    const serverMsg = errObj?.message || (typeof codeRes?.data === "string" ? codeRes.data : "");
                    const serverRemRaw = errInner?.remaining !== undefined ? parseInt(errInner.remaining, 10) : NaN;
                    const hasPositiveRem = !Number.isNaN(serverRemRaw) && serverRemRaw > 0;

                    if (errInner?.chan_tuagio) {
                        throw new Error(serverMsg || "Server từ chối cấp mã");
                    }

                    if (!hasPositiveRem) {
                        if (attempt === 0) {
                            await callVerifyAccess(currentVerifyUrl).catch(() => {});
                            await sendPing(wSid);
                            await sleep(2000);
                            continue;
                        }
                        if (serverMsg) throw new Error(serverMsg);
                    }

                    const extraWait = hasPositiveRem ? Math.max(2, Math.min(20, serverRemRaw)) : 3;
                    await runCountdown({
                        durationSec: extraWait,
                        startPct: 96,
                        endPct: 96,
                        wSid,
                        withPing: true,
                        onTick: (eLeft, pct) => publishStatus({
                            status: "progress",
                            main: `Chờ đồng bộ server (${eLeft}s)...`,
                            sub: serverMsg || `Lần thử ${attempt + 1}/6`,
                            pct,
                            waitSec: eLeft
                        })
                    });
                }

                throw new Error("Hết giờ nhưng server chưa trả mã, thử bấm Lấy Mã lại.");
            } finally {
                clearInterval(pingTimer);
            }
        }

        const startWorker = () => {
            executeWorkerFlow().catch((err) => {
                saveJsonStorage(STORAGE_JOB_KEY, {});
                publishStatus({
                    status: "error",
                    message: err?.message || String(err)
                });
            });
        };

        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", startWorker, { once: true });
        } else {
            startWorker();
        }
    }

    if (!isSiteTopHost()) {
        const matchedJob = getMatchedWorkerJob();
        if (matchedJob) runWorkerTab(matchedJob);
        return;
    }

    const loadUiPrefs = () => {
        const parsed = loadJsonStorage(STORAGE_UI_KEY, {});
        return {
            autoRedirect: parsed.autoRedirect !== false,
            minimized: Boolean(parsed.minimized)
        };
    };

    const saveUiPrefs = (prefs) => saveJsonStorage(STORAGE_UI_KEY, prefs);

    function saveDomainCache(campaignId, targetUrl) {
        if (!campaignId || !targetUrl) return;
        const cache = loadJsonStorage(STORAGE_CACHE_KEY, {}) || {};
        cache[String(campaignId)] = { targetUrl, updatedAt: Date.now() };
        saveJsonStorage(STORAGE_CACHE_KEY, cache);
    }

    function gmRequest(options) {
        return new Promise((resolve, reject) => {
            if (typeof GM_xmlhttpRequest !== "function") {
                reject(new Error("Thiếu quyền GM_xmlhttpRequest"));
                return;
            }
            GM_xmlhttpRequest({
                method: options.method || "GET",
                url: options.url,
                headers: options.headers || {},
                data: options.data || null,
                responseType: options.responseType,
                timeout: options.timeout || 25000,
                anonymous: Boolean(options.anonymous),
                onload: (res) => resolve({
                    status: res.status,
                    text: res.responseText || "",
                    response: res.response,
                    headers: res.responseHeaders || "",
                    finalUrl: res.finalUrl || options.url
                }),
                onerror: () => reject(new Error(`Lỗi kết nối: ${options.url}`)),
                ontimeout: () => reject(new Error(`Timeout: ${options.url}`))
            });
        });
    }

    function setNativeInputValue(inputEl, val) {
        if (!inputEl) return;
        try {
            const proto = Object.getPrototypeOf(inputEl);
            const desc = proto ? Object.getOwnPropertyDescriptor(proto, "value") : null;
            if (desc && typeof desc.set === "function") {
                desc.set.call(inputEl, val);
            } else {
                inputEl.value = val;
            }
            inputEl.dispatchEvent(new Event("input", { bubbles: true }));
            inputEl.dispatchEvent(new Event("change", { bubbles: true }));
        } catch (_) {
            inputEl.value = val;
        }
    }

    function extractDomainFromText(text) {
        if (!text) return "";
        const fullMatch = text.match(/https?:\/\/([a-zA-Z0-9-]{2,}(?:\.[a-zA-Z0-9-]{2,})+)(?:\/[^\s"'<>]*)?/i);
        if (fullMatch && !fullMatch[0].includes("*")) {
            const h = fullMatch[1].toLowerCase();
            if (!h.includes("google.") && !h.includes("sitetop.") && !h.includes("youtube.")) {
                return fullMatch[0].replace(/[),.;]+$/, "");
            }
        }
        const domainRe = /\b([a-zA-Z0-9-]{2,}\.(?:com\.vn|net\.vn|org\.vn|edu\.vn|gov\.vn|io|com|net|vn|org|me|top|vip|club|info|xyz|site|online|pro|app|dev|tv|co|cc|us|uk|ca|de|jp|kr|asia|biz|mobi|pw|live|fun|store|tech|shop|space|website|press|host|ink|wiki|design|blog|art|one|link|click|help|news|lol|lat|cfd|sbs|cyou|icu|gay|bet|win|gg|ai))\b/gi;
        let m;
        while ((m = domainRe.exec(text)) !== null) {
            const candidate = m[1].toLowerCase();
            if (!candidate.includes("google.") && !candidate.includes("sitetop.") && !candidate.includes("youtube.")) {
                return `https://${candidate}/`;
            }
        }
        return "";
    }

    const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result || "");
        reader.onerror = () => reject(new Error("Đọc ảnh thất bại"));
        reader.readAsDataURL(blob);
    });

    async function extractDomainViaOCR(imageUrl) {
        if (!imageUrl) return "";
        try {
            let imagePayload = imageUrl;
            if (!imageUrl.startsWith("data:image/")) {
                try {
                    const imgRes = await gmRequest({
                        method: "GET",
                        url: imageUrl,
                        responseType: "blob",
                        timeout: 12000
                    });
                    if (imgRes.status === 200 && imgRes.response) {
                        const dataUrl = await blobToDataUrl(imgRes.response);
                        if (typeof dataUrl === "string" && dataUrl.startsWith("data:image/")) {
                            imagePayload = dataUrl;
                        }
                    }
                } catch (_) {}
            }

            const boundary = `----STFormBoundary${Math.random().toString(36).slice(2)}`;
            const parts = [
                `--${boundary}`,
                'Content-Disposition: form-data; name="apikey"',
                "",
                "helloworld",
                `--${boundary}`,
                'Content-Disposition: form-data; name="language"',
                "",
                "eng",
                `--${boundary}`,
                'Content-Disposition: form-data; name="OCREngine"',
                "",
                "2"
            ];

            if (imagePayload.startsWith("data:image/")) {
                parts.push(`--${boundary}`, 'Content-Disposition: form-data; name="base64Image"', "", imagePayload);
            } else {
                parts.push(`--${boundary}`, 'Content-Disposition: form-data; name="url"', "", imagePayload);
            }
            parts.push(`--${boundary}--`, "");

            const res = await gmRequest({
                method: "POST",
                url: "https://api.ocr.space/parse/image",
                headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
                data: parts.join("\r\n"),
                timeout: 15000
            });

            const data = JSON.parse(res.text);
            if (!data?.ParsedResults?.length) return "";
            const text = data.ParsedResults.map((r) => r.ParsedText || "").join("\n");
            return extractDomainFromText(text);
        } catch (_) {
            return "";
        }
    }

    function createFloating3DUI(providerName) {
        const prefs = loadUiPrefs();

        const css = [
            "@keyframes bvCubeSpin { 0% { transform: rotateX(-22deg) rotateY(0deg); } 100% { transform: rotateX(-22deg) rotateY(360deg); } }",
            "@keyframes bvBarSheen { 0% { background-position: 0 0; } 100% { background-position: 28px 0; } }",
            "#bv-stage-3d { position: fixed; bottom: 22px; right: 22px; width: 355px; z-index: 2147483646; perspective: 950px; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; font-size: 13px; line-height: 1.45; text-align: left; }",
            "#bv-stage-3d * { box-sizing: border-box; }",
            "#bv-stage-3d.bv-minimized { width: auto; }",
            ".bv-card-3d { position: relative; transform-style: preserve-3d; transition: transform 0.16s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.2s ease; color: #f1f5f9; background: linear-gradient(155deg, rgba(15, 23, 42, 0.97) 0%, rgba(10, 15, 30, 0.98) 100%); border: 1px solid rgba(56, 189, 248, 0.42); border-radius: 14px; box-shadow: 0 22px 45px -10px rgba(0, 0, 0, 0.78), 0 5px 0 rgba(2, 132, 199, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.2); backdrop-filter: blur(12px); overflow: hidden; }",
            "#bv-stage-3d.bv-minimized .bv-card-3d { border-radius: 999px; box-shadow: 0 12px 26px rgba(0, 0, 0, 0.65), 0 4px 0 rgba(2, 132, 199, 0.55), inset 0 1px 1px rgba(255, 255, 255, 0.2); }",
            "#bv-stage-3d.bv-minimized .bv-body { display: none; }",
            ".bv-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: linear-gradient(90deg, rgba(14, 165, 233, 0.22), rgba(59, 130, 246, 0.12)); border-bottom: 1px solid rgba(148, 163, 184, 0.18); cursor: move; user-select: none; transform: translateZ(8px); }",
            "#bv-stage-3d.bv-minimized .bv-header { border-bottom: none; padding: 8px 14px; gap: 12px; }",
            ".bv-title-wrap { display: flex; align-items: center; gap: 10px; }",
            ".bv-cube-scene { width: 14px; height: 14px; perspective: 60px; display: inline-block; }",
            ".bv-cube { width: 100%; height: 100%; position: relative; transform-style: preserve-3d; animation: bvCubeSpin 7s infinite linear; }",
            ".bv-cube-face { position: absolute; width: 14px; height: 14px; border: 1.5px solid #38bdf8; background: rgba(14, 165, 233, 0.22); box-shadow: 0 0 6px rgba(56, 189, 248, 0.45); }",
            ".bv-cube-f { transform: rotateY(0deg) translateZ(7px); }",
            ".bv-cube-b { transform: rotateY(180deg) translateZ(7px); }",
            ".bv-cube-r { transform: rotateY(90deg) translateZ(7px); }",
            ".bv-cube-l { transform: rotateY(-90deg) translateZ(7px); }",
            ".bv-cube-t { transform: rotateX(90deg) translateZ(7px); }",
            ".bv-cube-d { transform: rotateX(-90deg) translateZ(7px); }",
            ".bv-title { font-weight: 700; font-size: 13.5px; color: #38bdf8; display: flex; align-items: center; gap: 7px; text-shadow: 0 2px 6px rgba(14, 165, 233, 0.35); }",
            ".bv-badge { font-size: 10.5px; padding: 1px 8px; border-radius: 999px; background: rgba(14, 165, 233, 0.2); color: #7dd3fc; border: 1px solid rgba(56, 189, 248, 0.4); font-weight: 600; box-shadow: inset 0 1px 0 rgba(255,255,255,0.2); }",
            ".bv-icon-btn { background: linear-gradient(180deg, rgba(51, 65, 85, 0.9), rgba(30, 41, 59, 0.95)); border: 1px solid rgba(148, 163, 184, 0.3); color: #e2e8f0; width: 24px; height: 24px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; line-height: 1; padding: 0; box-shadow: 0 2px 0 rgba(15, 23, 42, 0.9); transition: transform 0.1s, box-shadow 0.1s; }",
            ".bv-icon-btn:hover { border-color: #38bdf8; color: #fff; }",
            ".bv-icon-btn:active { transform: translateY(2px); box-shadow: none; }",
            ".bv-body { padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; transform-style: preserve-3d; }",
            ".bv-status-box { background: linear-gradient(180deg, rgba(30, 41, 59, 0.9) 0%, rgba(15, 23, 42, 0.95) 100%); border: 1px solid rgba(56, 189, 248, 0.25); border-radius: 10px; padding: 9px 11px; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08); transform: translateZ(12px); }",
            ".bv-status-text { font-weight: 600; color: #f8fafc; margin-bottom: 4px; word-break: break-word; }",
            ".bv-status-sub { font-size: 11.5px; color: #94a3b8; word-break: break-word; }",
            ".bv-progress-wrap { width: 100%; height: 7px; background: rgba(2, 6, 23, 0.95); border-radius: 999px; overflow: hidden; margin-top: 8px; box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.8); border: 1px solid rgba(148, 163, 184, 0.15); }",
            ".bv-progress-bar { height: 100%; width: 0%; background-color: #0ea5e9; background-image: linear-gradient(45deg, rgba(255,255,255,0.22) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0.22) 75%, transparent 75%, transparent); background-size: 28px 28px; animation: bvBarSheen 1s linear infinite; transition: width 0.3s linear; box-shadow: 0 0 10px rgba(14, 165, 233, 0.65); }",
            ".bv-meta-box { display: none; font-size: 11.5px; color: #cbd5e1; background: rgba(15, 23, 42, 0.75); border: 1px solid rgba(148, 163, 184, 0.22); border-radius: 8px; padding: 7px 10px; transform: translateZ(8px); word-break: break-word; }",
            ".bv-preview-box { display: none; flex-direction: column; gap: 5px; background: rgba(15, 23, 42, 0.75); border: 1px dashed rgba(148, 163, 184, 0.3); border-radius: 8px; padding: 7px; transform: translateZ(6px); }",
            ".bv-preview-label { font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }",
            ".bv-preview-img { width: 100%; max-height: 84px; object-fit: contain; border-radius: 5px; background: #fff; cursor: zoom-in; }",
            ".bv-preview-img.bv-zoomed { max-height: 230px; }",
            ".bv-input-group { display: flex; flex-direction: column; gap: 5px; transform: translateZ(10px); }",
            ".bv-label { font-size: 11.5px; color: #cbd5e1; }",
            ".bv-row { display: flex; gap: 7px; }",
            ".bv-input { flex: 1; background: rgba(2, 6, 23, 0.85); border: 1px solid rgba(148, 163, 184, 0.32); border-radius: 7px; padding: 7px 9px; color: #f8fafc; font-size: 12.5px; outline: none; box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.5); }",
            ".bv-input:focus { border-color: #38bdf8; box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.5), 0 0 0 2px rgba(56, 189, 248, 0.2); }",
            ".bv-btn { background: linear-gradient(180deg, #0ea5e9 0%, #0284c7 100%); color: #fff; border: 1px solid rgba(125, 211, 252, 0.35); border-radius: 7px; padding: 6px 12px; font-weight: 600; font-size: 12px; cursor: pointer; white-space: nowrap; box-shadow: 0 3px 0 #0369a1, 0 5px 10px rgba(0, 0, 0, 0.35); transition: transform 0.1s, box-shadow 0.1s; }",
            ".bv-btn:hover { filter: brightness(1.06); }",
            ".bv-btn:active { transform: translateY(2px); box-shadow: 0 1px 0 #0369a1; }",
            ".bv-btn:disabled { opacity: 0.55; cursor: not-allowed; transform: none; }",
            ".bv-btn-success { background: linear-gradient(180deg, #10b981 0%, #059669 100%); border-color: rgba(110, 231, 183, 0.35); box-shadow: 0 3px 0 #065f46, 0 5px 10px rgba(0, 0, 0, 0.35); }",
            ".bv-btn-success:active { box-shadow: 0 1px 0 #065f46; }",
            ".bv-code-box { display: none; align-items: center; justify-content: space-between; background: linear-gradient(180deg, rgba(16, 185, 129, 0.18), rgba(6, 95, 70, 0.25)); border: 1px solid rgba(16, 185, 129, 0.45); border-radius: 9px; padding: 8px 11px; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.12); transform: translateZ(14px); }",
            ".bv-code-val { font-family: Consolas, monospace; font-size: 15px; font-weight: 700; color: #34d399; letter-spacing: 1px; text-shadow: 0 0 8px rgba(52, 211, 153, 0.4); }",
            ".bv-final-box { display: none; flex-direction: column; gap: 6px; background: linear-gradient(180deg, rgba(14, 165, 233, 0.18), rgba(30, 58, 138, 0.25)); border: 1px solid rgba(56, 189, 248, 0.45); border-radius: 9px; padding: 9px 11px; box-shadow: 0 6px 14px rgba(0, 0, 0, 0.3); transform: translateZ(14px); }",
            ".bv-final-link { color: #38bdf8; font-weight: 600; word-break: break-all; text-decoration: underline; font-size: 12px; }",
            ".bv-footer { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: #94a3b8; padding-top: 5px; border-top: 1px solid rgba(148, 163, 184, 0.14); transform: translateZ(6px); }",
            ".bv-checkbox-label { display: flex; align-items: center; gap: 5px; cursor: pointer; user-select: none; }",
            ".bv-timer-pill { background: rgba(2, 6, 23, 0.85); border: 1px solid rgba(56, 189, 248, 0.3); color: #38bdf8; font-family: Consolas, monospace; font-weight: 700; padding: 1px 7px; border-radius: 6px; }"
        ].join("\n");

        if (typeof GM_addStyle === "function") {
            GM_addStyle(css);
        } else {
            const styleEl = document.createElement("style");
            styleEl.textContent = css;
            (document.head || document.documentElement).appendChild(styleEl);
        }

        const stage = document.createElement("div");
        stage.id = "bv-stage-3d";
        if (prefs.minimized) stage.className = "bv-minimized";

        stage.innerHTML = [
            '<div class="bv-card-3d" id="bv-card-3d">',
            '  <div class="bv-header" id="bv-drag-handle">',
            '    <div class="bv-title-wrap">',
            '      <div class="bv-cube-scene"><div class="bv-cube">',
            '        <div class="bv-cube-face bv-cube-f"></div><div class="bv-cube-face bv-cube-b"></div>',
            '        <div class="bv-cube-face bv-cube-r"></div><div class="bv-cube-face bv-cube-l"></div>',
            '        <div class="bv-cube-face bv-cube-t"></div><div class="bv-cube-face bv-cube-d"></div>',
            '      </div></div>',
            '      <div class="bv-title">BypassVIEN <span class="bv-badge" id="bv-provider-badge"></span></div>',
            '    </div>',
            '    <div>',
            '      <button type="button" class="bv-icon-btn" id="bv-btn-min">' + (prefs.minimized ? "+" : "-") + '</button>',
            '    </div>',
            '  </div>',
            '  <div class="bv-body">',
            '    <div class="bv-status-box">',
            '      <div class="bv-status-text" id="bv-status-main">Đang khởi tạo...</div>',
            '      <div class="bv-status-sub" id="bv-status-sub">Đang đọc dữ liệu nhiệm vụ...</div>',
            '      <div class="bv-progress-wrap"><div class="bv-progress-bar" id="bv-progress-bar"></div></div>',
            '    </div>',
            '    <div class="bv-meta-box" id="bv-meta-box"></div>',
            '    <div class="bv-preview-box" id="bv-preview-box">',
            '      <div class="bv-preview-label"><span>Ảnh nhiệm vụ:</span><span>(Bấm để phóng to)</span></div>',
            '      <img class="bv-preview-img" id="bv-preview-img-site" alt="Preview" style="display:none;" />',
            '    </div>',
            '    <div class="bv-input-group">',
            '      <label class="bv-label" for="bv-url-input">URL / Domain trang nhiệm vụ:</label>',
            '      <div class="bv-row">',
            '        <input type="text" class="bv-input" id="bv-url-input" placeholder="Tự động quét hoặc nhập domain..." autocomplete="off" />',
            '        <button type="button" class="bv-btn" id="bv-btn-start">Lấy Mã</button>',
            '      </div>',
            '    </div>',
            '    <div class="bv-code-box" id="bv-code-box">',
            '      <div><div style="font-size:11px;color:#a7f3d0;">Mã đã lấy:</div><div class="bv-code-val" id="bv-code-val">------</div></div>',
            '      <button type="button" class="bv-btn bv-btn-success" id="bv-btn-copy-code">Copy Mã</button>',
            '    </div>',
            '    <div class="bv-final-box" id="bv-final-box">',
            '      <div style="font-size:11.5px;color:#bae6fd;font-weight:600;">Kết quả đích:</div>',
            '      <a class="bv-final-link" id="bv-final-link" href="#" target="_blank" rel="noopener noreferrer"></a>',
            '      <div class="bv-row" style="margin-top:3px;">',
            '        <a class="bv-btn bv-btn-success" id="bv-btn-open-final" href="#" target="_self" style="text-align:center;text-decoration:none;flex:1;">Mở Link</a>',
            '        <button type="button" class="bv-btn" id="bv-btn-copy-final">Copy</button>',
            '      </div>',
            '    </div>',
            '    <div class="bv-footer">',
            '      <label class="bv-checkbox-label"><input type="checkbox" id="bv-chk-autoredirect" ' + (prefs.autoRedirect ? "checked" : "") + ' /> Tự chuyển tiếp</label>',
            '      <span class="bv-timer-pill" id="bv-timer-badge">00s</span>',
            '    </div>',
            '  </div>',
            '</div>'
        ].join("\n");

        (document.body || document.documentElement).appendChild(stage);

        const badgeEl = stage.querySelector("#bv-provider-badge");
        badgeEl.textContent = providerName || "SiteTop";

        const card = stage.querySelector("#bv-card-3d");
        const btnMin = stage.querySelector("#bv-btn-min");
        let isDragging = false;

        stage.addEventListener("mousemove", (e) => {
            if (isDragging || prefs.minimized) return;
            const rect = stage.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const dx = (e.clientX - cx) / (rect.width / 2);
            const dy = (e.clientY - cy) / (rect.height / 2);
            const rotX = (-dy * 6).toFixed(2);
            const rotY = (dx * 6).toFixed(2);
            card.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
        });

        stage.addEventListener("mouseleave", () => {
            card.style.transform = "rotateX(0deg) rotateY(0deg)";
        });

        btnMin.addEventListener("click", () => {
            prefs.minimized = !prefs.minimized;
            stage.classList.toggle("bv-minimized", prefs.minimized);
            btnMin.textContent = prefs.minimized ? "+" : "-";
            card.style.transform = "rotateX(0deg) rotateY(0deg)";
            saveUiPrefs(prefs);
        });

        const chkAuto = stage.querySelector("#bv-chk-autoredirect");
        chkAuto.addEventListener("change", () => {
            prefs.autoRedirect = Boolean(chkAuto.checked);
            saveUiPrefs(prefs);
        });

        const imgSite = stage.querySelector("#bv-preview-img-site");
        imgSite.addEventListener("click", () => {
            imgSite.classList.toggle("bv-zoomed");
        });

        const dragHandle = stage.querySelector("#bv-drag-handle");
        let startX = 0;
        let startY = 0;
        let startRight = 22;
        let startBottom = 22;

        dragHandle.addEventListener("mousedown", (e) => {
            if (e.target === btnMin) return;
            isDragging = true;
            card.style.transform = "rotateX(0deg) rotateY(0deg)";
            startX = e.clientX;
            startY = e.clientY;
            const rect = stage.getBoundingClientRect();
            startRight = window.innerWidth - rect.right;
            startBottom = window.innerHeight - rect.bottom;
            e.preventDefault();
        });

        window.addEventListener("mousemove", (e) => {
            if (!isDragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            stage.style.right = `${Math.max(6, startRight - dx)}px`;
            stage.style.bottom = `${Math.max(6, startBottom - dy)}px`;
        });

        window.addEventListener("mouseup", () => {
            isDragging = false;
        });

        const statusMainEl = stage.querySelector("#bv-status-main");
        const statusSubEl = stage.querySelector("#bv-status-sub");
        const progressBarEl = stage.querySelector("#bv-progress-bar");
        const timerBadgeEl = stage.querySelector("#bv-timer-badge");
        const metaBoxEl = stage.querySelector("#bv-meta-box");
        const urlInputEl = stage.querySelector("#bv-url-input");
        const btnStartEl = stage.querySelector("#bv-btn-start");
        const previewBoxEl = stage.querySelector("#bv-preview-box");
        const codeBoxEl = stage.querySelector("#bv-code-box");
        const codeValEl = stage.querySelector("#bv-code-val");
        const btnCopyCode = stage.querySelector("#bv-btn-copy-code");
        const finalBoxEl = stage.querySelector("#bv-final-box");
        const finalLinkEl = stage.querySelector("#bv-final-link");
        const btnOpenFinal = stage.querySelector("#bv-btn-open-final");
        const btnCopyFinal = stage.querySelector("#bv-btn-copy-final");

        btnCopyCode.addEventListener("click", () => {
            copyText(codeValEl.textContent.trim());
            btnCopyCode.textContent = "Đã Copy";
            setTimeout(() => { btnCopyCode.textContent = "Copy Mã"; }, 1500);
        });

        btnCopyFinal.addEventListener("click", () => {
            copyText(finalLinkEl.textContent.trim());
            btnCopyFinal.textContent = "Đã Copy";
            setTimeout(() => { btnCopyFinal.textContent = "Copy"; }, 1500);
        });

        return {
            setStatus(mainText, subText, progressPercent) {
                if (mainText !== undefined && mainText !== null) statusMainEl.textContent = mainText;
                if (subText !== undefined && subText !== null) statusSubEl.textContent = subText;
                if (typeof progressPercent === "number") {
                    progressBarEl.style.width = `${Math.max(0, Math.min(100, progressPercent))}%`;
                }
            },
            setMeta(keyword, campaignId) {
                const items = [];
                if (keyword) items.push(`Từ khoá: ${keyword}`);
                if (campaignId) items.push(`Camp #${campaignId}`);
                if (items.length) {
                    metaBoxEl.textContent = items.join("  |  ");
                    metaBoxEl.style.display = "block";
                }
            },
            setTimer(sec) {
                const cleanSec = Math.max(0, Number(sec) || 0);
                timerBadgeEl.textContent = `${String(cleanSec).padStart(2, "0")}s`;
            },
            setPreviewImage(siteImgSrc) {
                if (siteImgSrc) {
                    imgSite.src = siteImgSrc;
                    imgSite.style.display = "block";
                    previewBoxEl.style.display = "flex";
                } else {
                    imgSite.style.display = "none";
                    previewBoxEl.style.display = "none";
                }
            },
            getUrlInput() {
                return urlInputEl.value.trim();
            },
            setUrlInput(val) {
                urlInputEl.value = val || "";
            },
            focusUrlInput() {
                urlInputEl.focus();
                urlInputEl.style.borderColor = "#f59e0b";
            },
            setLoading(isLoading) {
                btnStartEl.disabled = Boolean(isLoading);
                btnStartEl.textContent = isLoading ? "Đang chạy..." : "Lấy Mã";
            },
            onStartClick(handler) {
                btnStartEl.addEventListener("click", () => handler(urlInputEl.value.trim()));
                urlInputEl.addEventListener("keydown", (e) => {
                    if (e.key === "Enter") {
                        e.preventDefault();
                        if (!btnStartEl.disabled) handler(urlInputEl.value.trim());
                    }
                });
            },
            showCode(code) {
                codeValEl.textContent = code;
                codeBoxEl.style.display = "flex";
            },
            showFinalResult(finalUrl, delayMs) {
                finalLinkEl.textContent = finalUrl;
                finalLinkEl.href = finalUrl;
                btnOpenFinal.href = finalUrl;
                finalBoxEl.style.display = "flex";
                if (prefs.autoRedirect) {
                    setTimeout(() => {
                        try {
                            if (typeof pageWin.markVisitCompleted === "function") {
                                pageWin.markVisitCompleted();
                            }
                        } catch (_) {}
                        window.location.href = finalUrl;
                    }, typeof delayMs === "number" ? delayMs : 600);
                }
            }
        };
    }

    function readPageTaskInfo() {
        const html = document.documentElement.innerHTML;
        let sessionId = typeof pageWin.sessionId === "string" ? pageWin.sessionId.trim() : "";
        if (!sessionId) {
            const sidMatch = html.match(/var\s+sessionId\s*=\s*['"]([a-f0-9]+)['"]/i);
            if (sidMatch) sessionId = sidMatch[1];
        }

        const ajaxUrl = typeof pageWin.ajaxUrl === "string" && pageWin.ajaxUrl
            ? pageWin.ajaxUrl
            : `${window.location.origin}/wp-admin/admin-ajax.php`;

        let campId = pageWin.currentCampaignId ? String(pageWin.currentCampaignId) : "";
        if (!campId) {
            const campMatch = html.match(/var\s+currentCampaignId\s*=\s*(\d+)/);
            if (campMatch) campId = campMatch[1];
        }

        const kwEl = document.querySelector(".g-mock-typed");
        const keyword = kwEl ? (kwEl.textContent || "").trim() : "";

        const desktopImg = document.getElementById("screenshot-desktop");
        const mobileImg = document.getElementById("screenshot-mobile");
        const nocodeImg = document.getElementById("screenshot-desktop-nocode") || document.getElementById("screenshot-mobile-nocode");
        const screenshotUrl = desktopImg?.src || mobileImg?.src || nocodeImg?.src || "";

        let campaignType = "keyword_search";
        try {
            campaignType = localStorage.getItem("tn_campaign_type") || "keyword_search";
        } catch (_) {}

        return {
            sessionId,
            ajaxUrl,
            campaignId: campId,
            keyword,
            screenshotUrl,
            campaignType
        };
    }

    async function fetchTopJsNonce() {
        try {
            const res = await gmRequest({
                method: "GET",
                url: "https://sitetop.net/top.js",
                timeout: 12000
            });
            const wjs = res.text || "";
            const nonceMatch = wjs.match(/['"]&nonce=['"]\s*\+\s*encodeURIComponent\(\s*['"]([^'"]+)['"]\s*\)/)
                || wjs.match(/nonce\s*[:=]\s*['"]([a-f0-9]+)['"]/i);
            const apiMatch = wjs.match(/var\s+_canonical\s*=\s*['"](https?:\/\/[^'"]+)['"]/);
            return {
                apiOrigin: apiMatch ? apiMatch[1] : "https://sitetop.net",
                nonce: nonceMatch ? nonceMatch[1] : ""
            };
        } catch (_) {
            return { apiOrigin: "https://sitetop.net", nonce: "" };
        }
    }

    function sendSameOriginAjax(ajaxUrl, action, paramsObj) {
        const fd = new FormData();
        fd.append("action", action);
        if (paramsObj) {
            for (const [k, v] of Object.entries(paramsObj)) {
                if (v !== undefined && v !== null) fd.append(k, String(v));
            }
        }
        return fetch(ajaxUrl, {
            method: "POST",
            credentials: "same-origin",
            body: fd
        }).catch(() => {});
    }

    function initSiteTop() {
        const codeInputEl = document.getElementById("code-input");
        const btnUnlockEl = document.getElementById("btn-unlock");
        if (!codeInputEl || !btnUnlockEl) return;

        const taskInfo = readPageTaskInfo();
        if (!taskInfo.sessionId) return;

        const ui = createFloating3DUI("SiteTop");
        ui.setMeta(taskInfo.keyword, taskInfo.campaignId);
        if (taskInfo.screenshotUrl) {
            ui.setPreviewImage(taskInfo.screenshotUrl);
        }

        let isRunning = false;
        let verifiedSid = taskInfo.sessionId;
        let finalUrlResolved = false;
        let activeWorkerTab = null;
        let statusListenerId = null;
        let statusPollTimer = null;
        let wrongUrlRetries = 0;

        const origFetch = pageWin.fetch;
        if (typeof origFetch === "function" && !origFetch.__stHooked) {
            const wrappedFetch = function () {
                try {
                    const reqInit = arguments[1];
                    if (reqInit?.body && typeof reqInit.body.get === "function" && typeof reqInit.body.set === "function") {
                        const act = reqInit.body.get("action");
                        if (verifiedSid && (act === "sitetop_verify_shortlink_code" || act === "sitetop_check_code_ready" || act === "sitetop_unlock_heartbeat")) {
                            reqInit.body.set("session_id", verifiedSid);
                        }
                    }
                } catch (_) {}

                return origFetch.apply(this, arguments).then((response) => {
                    try {
                        if (response && response.ok && typeof response.clone === "function") {
                            response.clone().text().then((txt) => {
                                if (!txt || txt.charAt(0) !== "{") return;
                                const json = JSON.parse(txt);
                                const dest = json?.success && json?.data ? (json.data.target_url || json.data.redirect_url) : "";
                                if (dest && /^https?:\/\//i.test(dest) && !finalUrlResolved) {
                                    finalUrlResolved = true;
                                    ui.setStatus("Vượt link SiteTop thành công!", dest, 100);
                                    ui.showFinalResult(dest, 350);
                                }
                            }).catch(() => {});
                        }
                    } catch (_) {}
                    return response;
                });
            };
            wrappedFetch.__stHooked = true;
            pageWin.fetch = wrappedFetch;
        }

        function closeWorkerTab() {
            if (activeWorkerTab) {
                try {
                    if (typeof activeWorkerTab.close === "function") activeWorkerTab.close();
                } catch (_) {}
                activeWorkerTab = null;
            }
            if (statusListenerId !== null && typeof GM_removeValueChangeListener === "function") {
                try { GM_removeValueChangeListener(statusListenerId); } catch (_) {}
                statusListenerId = null;
            }
            if (statusPollTimer) {
                clearInterval(statusPollTimer);
                statusPollTimer = null;
            }
        }

        window.addEventListener("beforeunload", closeWorkerTab, { once: true });

        function applyCodeAndSubmit(codeStr, codeSessionId) {
            if (codeSessionId) {
                verifiedSid = codeSessionId;
                try { pageWin.sessionId = codeSessionId; } catch (_) {}
            }
            ui.showCode(codeStr);
            ui.setTimer(0);
            codeInputEl.disabled = false;
            btnUnlockEl.disabled = false;
            setNativeInputValue(codeInputEl, codeStr);
            sendSameOriginAjax(taskInfo.ajaxUrl, "sitetop_check_code_ready", {
                session_id: verifiedSid
            });

            try {
                localStorage.setItem(`code_input_${verifiedSid || taskInfo.sessionId}`, JSON.stringify({
                    code: codeStr,
                    ts: Date.now()
                }));
            } catch (_) {}

            const captchaNeeded = Boolean(pageWin.unlockCaptchaOn) && !pageWin.unlockCaptchaTok;
            if (captchaNeeded) {
                ui.setStatus(`Đã lấy & điền mã: ${codeStr}`, "Tick vào ô xác minh Turnstile đang mở để tự gửi!", 99);
                try {
                    if (typeof pageWin.openUnlockCaptcha === "function") {
                        pageWin.openUnlockCaptcha();
                        return;
                    }
                } catch (_) {}
                ui.setStatus(`Đã điền mã: ${codeStr}`, "Bấm nút Nhập mã xác nhận và giải Turnstile trên trang.", 99);
                return;
            }

            ui.setStatus(`Đã lấy mã: ${codeStr}`, "Đang tự động xác nhận lấy link đích...", 99);
            try {
                if (typeof pageWin.doUnlockSubmit === "function") {
                    pageWin.doUnlockSubmit(codeStr);
                }
            } catch (_) {}
        }

        async function runBypass(manualInput) {
            if (isRunning) return;
            const cleanUrl = normalizeFullUrl(manualInput || ui.getUrlInput());
            if (!cleanUrl) {
                ui.setStatus("Chưa có domain trang đích", "Nhập tên miền từ ảnh/từ khoá vào ô rồi bấm Lấy Mã", null);
                ui.focusUrlInput();
                return;
            }
            if (typeof GM_openInTab !== "function") {
                ui.setStatus("Thiếu quyền GM_openInTab", "Cập nhật Tampermonkey để script mở tab nền.", null);
                return;
            }

            closeWorkerTab();
            isRunning = true;
            ui.setLoading(true);
            ui.setUrlInput(cleanUrl);
            ui.setStatus("Đang mở tab nền xử lý SiteTop...", cleanUrl, 6);

            try {
                await sendSameOriginAjax(taskInfo.ajaxUrl, "sitetop_task_handoff", {
                    session_id: taskInfo.sessionId
                });
                const topCfg = await fetchTopJsNonce();
                const parsedTarget = new URL(cleanUrl);

                saveJsonStorage(STORAGE_STATUS_KEY, {
                    sessionId: taskInfo.sessionId,
                    status: "init",
                    ts: Date.now()
                });

                saveJsonStorage(STORAGE_JOB_KEY, {
                    sessionId: taskInfo.sessionId,
                    apiOrigin: topCfg.apiOrigin,
                    nonce: topCfg.nonce,
                    targetUrl: cleanUrl,
                    targetHost: parsedTarget.hostname,
                    campaignType: taskInfo.campaignType,
                    createdAt: Date.now()
                });

                let lastHandledTs = 0;
                const handleWorkerStatus = (st) => {
                    if (!st || st.sessionId !== taskInfo.sessionId) return;
                    if (st.ts && st.ts <= lastHandledTs) return;
                    if (st.ts) lastHandledTs = st.ts;

                    if (st.status === "progress") {
                        ui.setStatus(st.main, st.sub, st.pct);
                        if (typeof st.waitSec === "number") ui.setTimer(st.waitSec);
                    } else if (st.status === "code" && st.code) {
                        closeWorkerTab();
                        isRunning = false;
                        ui.setLoading(false);
                        if (taskInfo.campaignId) {
                            saveDomainCache(taskInfo.campaignId, st.targetUrl || cleanUrl);
                        }
                        applyCodeAndSubmit(st.code, st.verifiedSessionId || taskInfo.sessionId);
                    } else if (st.status === "wrong_url" && st.wantUrl && wrongUrlRetries < 1) {
                        wrongUrlRetries++;
                        closeWorkerTab();
                        isRunning = false;
                        ui.setLoading(false);
                        ui.setUrlInput(st.wantUrl);
                        ui.setStatus("Phát hiện đúng trang đích", st.wantUrl, 10);
                        setTimeout(() => runBypass(st.wantUrl), 250);
                    } else if (st.status === "error" || st.status === "wrong_url") {
                        closeWorkerTab();
                        isRunning = false;
                        ui.setLoading(false);
                        ui.setStatus("Lỗi SiteTop", st.message || "Không lấy được mã", null);
                        ui.focusUrlInput();
                    }
                };

                if (typeof GM_addValueChangeListener === "function") {
                    statusListenerId = GM_addValueChangeListener(STORAGE_STATUS_KEY, (_name, _oldVal, newVal) => {
                        try {
                            const parsed = typeof newVal === "string" ? JSON.parse(newVal) : newVal;
                            handleWorkerStatus(parsed);
                        } catch (_) {}
                    });
                }

                statusPollTimer = setInterval(() => {
                    handleWorkerStatus(loadJsonStorage(STORAGE_STATUS_KEY, null));
                }, 600);

                const workerUrl = `${cleanUrl.split("#")[0]}#bv_st=${taskInfo.sessionId}`;
                activeWorkerTab = GM_openInTab(workerUrl, {
                    active: false,
                    insert: true,
                    setParent: true
                });
            } catch (err) {
                closeWorkerTab();
                isRunning = false;
                ui.setLoading(false);
                ui.setStatus("Lỗi SiteTop", err?.message || String(err), null);
                ui.focusUrlInput();
            }
        }

        ui.onStartClick((val) => {
            wrongUrlRetries = 0;
            runBypass(val);
        });

        (async function autoDetectAndStart() {
            const fromKeyword = extractDomainFromText(taskInfo.keyword);
            if (fromKeyword) {
                ui.setUrlInput(fromKeyword);
                ui.setStatus(`Nhận diện từ khoá: ${fromKeyword}`, "Đang khởi chạy tab nền vượt link...", 5);
                runBypass(fromKeyword);
                return;
            }

            const cache = loadJsonStorage(STORAGE_CACHE_KEY, {}) || {};
            if (taskInfo.campaignId && cache[taskInfo.campaignId]?.targetUrl) {
                const cachedUrl = cache[taskInfo.campaignId].targetUrl;
                ui.setUrlInput(cachedUrl);
                ui.setStatus("Nhận diện từ bộ nhớ đệm", cachedUrl, 5);
                runBypass(cachedUrl);
                return;
            }

            if (taskInfo.screenshotUrl) {
                ui.setStatus("Đang quét tên miền từ ảnh...", "Phân tích ảnh kết quả Google qua OCR...", 3);
                const ocrUrl = await extractDomainViaOCR(taskInfo.screenshotUrl);
                if (isRunning) return;
                if (ocrUrl) {
                    ui.setUrlInput(ocrUrl);
                    ui.setStatus(`OCR thành công: ${ocrUrl}`, "Đang khởi chạy tab nền vượt link...", 5);
                    runBypass(ocrUrl);
                    return;
                }
            }

            ui.setStatus("Cần nhập domain nhiệm vụ", "Không tự quét được từ ảnh, anh gõ domain vào ô bên dưới nha", null);
            ui.focusUrlInput();
        })();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initSiteTop, { once: true });
    } else {
        initSiteTop();
    }
})();
