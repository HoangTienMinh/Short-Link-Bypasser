// ==UserScript==
// @name         Site2S Bypass Pro 3D
// @namespace    https://site2s.com/
// @version      2.3.0
// @description  Auto bypass Site2S shortlinks (Direct Token, 98sub Captcha & Promo Code modes) with 3D Floating UI
// @author       KhanhDev
// @match        *://site2s.com/*
// @match        *://*.site2s.com/*
// @match        *://traffic2s.com/*
// @match        *://*.traffic2s.com/*
// @match        *://98sub.net/*
// @match        *://*.98sub.net/*
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        unsafeWindow
// @connect      *
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    const PAGE_WIN = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const SITE2S_API_TOKEN = '82ff42862b0f873c5943b15ae821952c';
    const SUB_HOST = '98sub.net';

    const UI_STYLES = `
        #bv-floating-root {
            position: fixed;
            bottom: 24px;
            right: 24px;
            width: 395px;
            z-index: 2147483647;
            perspective: 1200px;
            font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            user-select: none;
        }
        #bv-stage-3d {
            position: relative;
            width: 100%;
            background: linear-gradient(145deg, rgba(16, 20, 36, 0.96), rgba(9, 12, 22, 0.98));
            border: 1px solid rgba(99, 102, 241, 0.42);
            border-radius: 18px;
            color: #f1f5f9;
            box-shadow:
                0 24px 50px rgba(0, 0, 0, 0.78),
                0 6px 0 rgba(30, 27, 75, 0.95),
                inset 0 1px 1px rgba(255, 255, 255, 0.16);
            transform-style: preserve-3d;
            transform: rotateX(4deg) rotateY(-6deg) translateZ(0);
            transition: transform 0.14s ease-out, box-shadow 0.2s ease-out;
            backdrop-filter: blur(16px);
            will-change: transform;
        }
        #bv-glare {
            position: absolute;
            inset: 0;
            border-radius: 18px;
            pointer-events: none;
            background: radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.14), transparent 65%);
            z-index: 1;
        }
        #bv-floating-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 13px 16px;
            background: linear-gradient(90deg, rgba(79, 70, 229, 0.3), rgba(6, 182, 212, 0.15));
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
            border-radius: 18px 18px 0 0;
            cursor: move;
            transform: translateZ(18px);
            transform-style: preserve-3d;
        }
        #bv-header-left {
            display: flex;
            align-items: center;
            gap: 12px;
            transform-style: preserve-3d;
        }
        .bv-cube-scene {
            width: 24px;
            height: 24px;
            perspective: 240px;
            transform: translateZ(20px);
        }
        .bv-cube {
            width: 100%;
            height: 100%;
            position: relative;
            transform-style: preserve-3d;
            animation: bvSpinCube 7s infinite linear;
        }
        .bv-cube-face {
            position: absolute;
            width: 24px;
            height: 24px;
            border: 1.5px solid #38bdf8;
            background: rgba(56, 189, 248, 0.18);
            box-shadow: 0 0 10px rgba(56, 189, 248, 0.35);
        }
        .bv-face-front  { transform: rotateY(  0deg) translateZ(12px); }
        .bv-face-back   { transform: rotateY(180deg) translateZ(12px); }
        .bv-face-right  { transform: rotateY( 90deg) translateZ(12px); }
        .bv-face-left   { transform: rotateY(-90deg) translateZ(12px); }
        .bv-face-top    { transform: rotateX( 90deg) translateZ(12px); }
        .bv-face-bottom { transform: rotateX(-90deg) translateZ(12px); }
        @keyframes bvSpinCube {
            0%   { transform: rotateX(0deg) rotateY(0deg) rotateZ(0deg); }
            100% { transform: rotateX(360deg) rotateY(360deg) rotateZ(360deg); }
        }
        #bv-floating-title {
            font-weight: 800;
            font-size: 14px;
            letter-spacing: 0.7px;
            background: linear-gradient(90deg, #fff, #38bdf8);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            transform: translateZ(14px);
        }
        #bv-floating-toggle {
            background: rgba(255, 255, 255, 0.08);
            border: 1px solid rgba(255, 255, 255, 0.14);
            color: #cbd5e1;
            border-radius: 8px;
            width: 28px;
            height: 28px;
            cursor: pointer;
            font-weight: 800;
            display: flex;
            align-items: center;
            justify-content: center;
            transform: translateZ(16px);
            box-shadow: 0 3px 0 rgba(15, 23, 42, 0.9);
            transition: transform 0.12s, background 0.15s;
        }
        #bv-floating-toggle:hover {
            background: rgba(56, 189, 248, 0.25);
            color: #fff;
        }
        #bv-floating-toggle:active {
            transform: translateZ(12px) translateY(2px);
        }
        #bv-floating-body {
            padding: 15px 16px 17px;
            display: flex;
            flex-direction: column;
            gap: 11px;
            font-size: 13px;
            transform-style: preserve-3d;
        }
        .bv-status-box {
            background: rgba(15, 23, 42, 0.84);
            border: 1px solid rgba(56, 189, 248, 0.24);
            border-radius: 11px;
            padding: 10px 12px;
            line-height: 1.45;
            color: #e2e8f0;
            word-break: break-word;
            box-shadow:
                0 8px 18px rgba(0, 0, 0, 0.42),
                inset 0 1px 0 rgba(255, 255, 255, 0.06);
            transform: translateZ(24px);
        }
        .bv-status-main {
            font-weight: 700;
        }
        .bv-status-sub {
            margin-top: 3px;
            font-size: 12px;
            color: #cbd5e1;
        }
        .bv-meta-box {
            background: rgba(15, 23, 42, 0.65);
            border: 1px solid rgba(148, 163, 184, 0.18);
            border-radius: 10px;
            padding: 8px 10px;
            font-size: 12px;
            color: #cbd5e1;
            display: none;
            transform: translateZ(16px);
        }
        .bv-meta-row {
            display: flex;
            justify-content: space-between;
            gap: 8px;
            margin-bottom: 4px;
        }
        .bv-meta-row:last-child {
            margin-bottom: 0;
        }
        .bv-meta-label {
            color: #94a3b8;
            flex-shrink: 0;
        }
        .bv-meta-val {
            color: #38bdf8;
            font-weight: 700;
            text-align: right;
            word-break: break-all;
        }
        .bv-img-preview {
            width: 100%;
            max-height: 85px;
            object-fit: contain;
            border-radius: 10px;
            border: 1px solid rgba(255, 255, 255, 0.14);
            background: #020617;
            display: none;
            box-shadow: 0 10px 20px rgba(0, 0, 0, 0.5);
            transform: translateZ(20px);
        }
        .bv-iframe-wrap {
            width: 100%;
            height: 140px;
            border-radius: 10px;
            overflow: hidden;
            border: 1px solid rgba(56, 189, 248, 0.35);
            background: #0f172a;
            display: none;
            box-shadow: 0 10px 22px rgba(0, 0, 0, 0.55);
            transform: translateZ(26px);
        }
        .bv-iframe-wrap iframe {
            width: 100%;
            height: 100%;
            border: none;
            background: #0f172a;
        }
        .bv-field-group {
            display: flex;
            flex-direction: column;
            gap: 5px;
            transform: translateZ(20px);
        }
        .bv-label {
            font-size: 11px;
            color: #94a3b8;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .bv-input-row {
            display: flex;
            gap: 6px;
        }
        .bv-input {
            flex: 1;
            background: rgba(2, 6, 23, 0.88);
            border: 1px solid rgba(148, 163, 184, 0.32);
            border-radius: 9px;
            padding: 8px 10px;
            color: #f8fafc;
            font-size: 12px;
            outline: none;
            box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.65);
            transition: border-color 0.15s, box-shadow 0.15s;
        }
        .bv-input:focus {
            border-color: #38bdf8;
            box-shadow: inset 0 2px 5px rgba(0, 0, 0, 0.65), 0 0 10px rgba(56, 189, 248, 0.3);
        }
        .bv-btn-row {
            display: flex;
            gap: 8px;
            transform: translateZ(26px);
        }
        .bv-btn {
            flex: 1;
            background: linear-gradient(135deg, #4f46e5, #0284c7);
            color: #ffffff;
            border: none;
            border-radius: 9px;
            padding: 9px 12px;
            font-size: 12px;
            font-weight: 700;
            cursor: pointer;
            letter-spacing: 0.3px;
            box-shadow:
                0 5px 0 #1e1b4b,
                0 8px 16px rgba(2, 132, 199, 0.35);
            transition: transform 0.1s ease, box-shadow 0.1s ease, filter 0.15s;
        }
        .bv-btn-alt {
            background: linear-gradient(135deg, #d97706, #ea580c);
            box-shadow:
                0 5px 0 #451a03,
                0 8px 16px rgba(234, 88, 12, 0.3);
        }
        .bv-btn:hover {
            filter: brightness(1.1);
        }
        .bv-btn:active {
            transform: translateY(3px);
            box-shadow:
                0 2px 0 #1e1b4b,
                0 4px 10px rgba(2, 132, 199, 0.25);
        }
        .bv-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        .bv-progress-wrap {
            width: 100%;
            height: 9px;
            background: rgba(2, 6, 23, 0.9);
            border-radius: 999px;
            overflow: hidden;
            border: 1px solid rgba(255, 255, 255, 0.08);
            box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.7);
            display: none;
            transform: translateZ(18px);
        }
        .bv-progress-bar {
            height: 100%;
            width: 0%;
            background: linear-gradient(90deg, #4f46e5, #06b6d4, #22c55e);
            box-shadow: 0 0 12px rgba(6, 182, 212, 0.7);
            transition: width 0.25s linear;
        }
        .bv-code-badge {
            display: none;
            background: linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 182, 212, 0.18));
            border: 1px solid rgba(16, 185, 129, 0.55);
            color: #6ee7b7;
            padding: 10px;
            border-radius: 11px;
            text-align: center;
            font-weight: 800;
            font-size: 13px;
            word-break: break-all;
            cursor: pointer;
            box-shadow: 0 10px 22px rgba(0, 0, 0, 0.45);
            transform: translateZ(30px);
        }
        .bv-code-badge a {
            color: #6ee7b7;
            text-decoration: underline;
        }
        .bv-captcha-highlight {
            outline: 3px solid #38bdf8 !important;
            outline-offset: 6px !important;
            border-radius: 8px !important;
            box-shadow: 0 0 24px rgba(56, 189, 248, 0.5) !important;
        }
    `;

    const state = {
        ui: null,
        isRunning: false,
        isFinishingToken: false,
        emptyTokenRetryCount: 0,
        currentTask: null,
        lastIpInfo: null,
        resolvedClientIp: '',
        resolvedIpVariants: [],
        activePollTimer: null,
        runGeneration: 0
    };

    if (window.location.hostname.includes(SUB_HOST)) {
        handle98SubIframe();
        return;
    }

    // ==================== SHARED HELPERS ====================

    function sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    function parseJsonSafe(rawText) {
        if (!rawText) return null;
        try {
            return JSON.parse(rawText);
        } catch {
            return null;
        }
    }

    function isValidIp(ip) {
        if (!ip || typeof ip !== 'string') return false;
        const clean = ip.trim();
        return Boolean(clean) && clean.toLowerCase() !== 'unknown';
    }

    function copyToClipboard(text) {
        if (!text) return;
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(text).catch(() => {});
        }
    }

    function gmFetchText(url, headers) {
        return new Promise((resolve) => {
            if (typeof GM_xmlhttpRequest === 'function') {
                GM_xmlhttpRequest({
                    method: 'GET',
                    url,
                    headers: headers || {},
                    timeout: 12000,
                    onload: (res) => resolve(res.responseText || ''),
                    onerror: () => resolve(''),
                    ontimeout: () => resolve('')
                });
                return;
            }
            fetch(url, { headers: headers || {} })
                .then((r) => r.text())
                .then(resolve)
                .catch(() => resolve(''));
        });
    }

    function collectIpCandidates(sources, includeMappedIpv6 = false) {
        const list = [];
        const add = (ip) => {
            if (!isValidIp(ip)) return;
            const clean = ip.trim();
            if (!includeMappedIpv6 && clean.startsWith('::ffff:')) return;
            if (!list.includes(clean)) list.push(clean);
        };

        for (const src of sources) {
            if (!src) continue;
            if (Array.isArray(src)) {
                src.forEach(add);
            } else if (typeof src === 'object') {
                add(src.clientIp);
                add(src.traceIp);
                add(src.ipv6);
                add(src.ipv4);
            } else {
                add(src);
            }
        }
        return list;
    }

    async function fetchBothIpVersions(fallbackIp) {
        const variants = [];
        const addVariant = (ip) => {
            if (!isValidIp(ip)) return;
            const clean = ip.trim();
            if (!variants.includes(clean)) variants.push(clean);
            if (!clean.includes(':') && !variants.includes(`::ffff:${clean}`)) {
                variants.push(`::ffff:${clean}`);
            }
        };

        const cleanFallback = isValidIp(fallbackIp) ? fallbackIp.trim() : '';
        if (cleanFallback) addVariant(cleanFallback);

        const [traceTxt, ipifyTxt, ipify64Txt] = await Promise.all([
            gmFetchText('https://one.one.one.one/cdn-cgi/trace'),
            gmFetchText('https://api.ipify.org?format=json'),
            gmFetchText('https://api64.ipify.org?format=json')
        ]);

        let traceIp = '';
        let ipv4 = '';
        let ipv6 = '';

        if (traceTxt) {
            const line = traceTxt.split('\n').find((l) => l.startsWith('ip='));
            if (line) {
                traceIp = line.slice(3).trim();
                if (traceIp) {
                    if (traceIp.includes(':')) ipv6 = traceIp;
                    else ipv4 = traceIp;
                    addVariant(traceIp);
                }
            }
        }

        const ipifyData = parseJsonSafe(ipifyTxt);
        if (isValidIp(ipifyData?.ip)) {
            const v4 = ipifyData.ip.trim();
            if (!v4.includes(':')) ipv4 = v4;
            addVariant(v4);
        }

        const ipify64Data = parseJsonSafe(ipify64Txt);
        if (isValidIp(ipify64Data?.ip)) {
            const v64 = ipify64Data.ip.trim();
            if (v64.includes(':') && !ipv6) ipv6 = v64;
            else if (!v64.includes(':') && !ipv4) ipv4 = v64;
            addVariant(v64);
        }

        if (cleanFallback) {
            if (cleanFallback.includes(':') && !ipv6) ipv6 = cleanFallback;
            else if (!cleanFallback.includes(':') && !ipv4) ipv4 = cleanFallback;
        }

        const primary = cleanFallback || traceIp || ipv6 || ipv4 || variants[0] || '127.0.0.1';
        addVariant(primary);
        if (ipv6) addVariant(ipv6);
        if (ipv4) addVariant(ipv4);

        return { clientIp: primary, traceIp, ipv4, ipv6, variants };
    }

    // ==================== 98SUB IFRAME HANDLER ====================

    function bindTokenButtonHook(tokenVal, targetRef, mergedVariants, eventType) {
        const timer = setInterval(() => {
            const btn = document.getElementById('btn_getlink');
            if (btn && !btn.dataset.bvHooked) {
                btn.dataset.bvHooked = '1';
                btn.addEventListener('click', (ev) => {
                    ev.preventDefault();
                    ev.stopImmediatePropagation();
                    window.parent.postMessage({
                        type: eventType,
                        token: tokenVal,
                        targetOrigin: targetRef,
                        ipVariants: mergedVariants
                    }, '*');
                }, true);
            }
        }, 300);
        setTimeout(() => clearInterval(timer), 120000);
    }

    function handle98SubIframe() {
        try {
            Object.defineProperty(document, 'visibilityState', {
                get: () => 'visible',
                configurable: true
            });
            Object.defineProperty(document, 'hidden', {
                get: () => false,
                configurable: true
            });
            document.addEventListener('visibilitychange', (e) => e.stopImmediatePropagation(), true);
        } catch {}

        const style = document.createElement('style');
        style.textContent = `
            html, body {
                margin: 0 !important;
                padding: 4px !important;
                background: #0f172a !important;
                color: #e2e8f0 !important;
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                min-height: 110px !important;
                overflow-x: hidden !important;
                font-family: 'Segoe UI', Roboto, sans-serif !important;
            }
            .logo-container, #getLinkButton, .error {
                display: none !important;
            }
            .captcha-container {
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                margin: 0 !important;
                padding: 0 !important;
                background: transparent !important;
                box-shadow: none !important;
            }
            form {
                margin: 0 !important;
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);

        const params = new URLSearchParams(window.location.search);
        const targetRef = params.get('original_referer') || params.get('w') || '';
        const parentIp = params.get('bv_ip') || '';
        const parentVariants = parseJsonSafe(params.get('bv_variants') || '') || [];

        const html = document.documentElement ? document.documentElement.innerHTML : '';
        const statusVal = html.match(/const\s+status\s*=\s*"([^"]*)"/)?.[1] || '';
        const tokenVal = (html.match(/const\s+token\s*=\s*"([^"]*)"/)?.[1] || '').trim();
        const pageIpVariants = parseJsonSafe(html.match(/const\s+ipVariants\s*=\s*(\[[^\]]*\])/)?.[1] || '') || [];
        const mergedVariants = [...new Set([...(Array.isArray(parentVariants) ? parentVariants : []), ...pageIpVariants])];

        if (statusVal === 'success' && tokenVal) {
            window.parent.postMessage({
                type: 'BV_SITE2S_TOKEN',
                token: tokenVal,
                targetOrigin: targetRef,
                ipVariants: mergedVariants
            }, '*');
            bindTokenButtonHook(tokenVal, targetRef, mergedVariants, 'BV_SITE2S_TOKEN');
            return;
        }

        if (statusVal === 'success' && !tokenVal) {
            window.parent.postMessage({
                type: 'BV_98SUB_EMPTY_TOKEN',
                targetOrigin: targetRef,
                ipVariants: mergedVariants
            }, '*');
            bindTokenButtonHook('', targetRef, mergedVariants, 'BV_98SUB_EMPTY_TOKEN');
            return;
        }

        let ipReady = false;
        let syncedClientIp = parentIp;
        let syncedVariants = Array.isArray(parentVariants) && parentVariants.length ? [...parentVariants] : [];

        fetchBothIpVersions(parentIp).then((ipInfo) => {
            syncedClientIp = parentIp || ipInfo.traceIp || ipInfo.ipv6 || ipInfo.clientIp || '';
            syncedVariants = [...new Set([...syncedVariants, ...ipInfo.variants])];
            ipReady = true;
            applyFormInputs();
        });

        function applyFormInputs() {
            const clientIpEl = document.getElementById('client_ip') || document.querySelector('input[name="client_ip"]');
            const ipVarEl = document.getElementById('ip_variants') || document.querySelector('input[name="ip_variants"]');

            if (clientIpEl) {
                const existingIp = (clientIpEl.value || '').trim();
                if (existingIp && existingIp !== 'UNKNOWN' && !syncedVariants.includes(existingIp)) {
                    syncedVariants.unshift(existingIp);
                }
                if (parentIp) {
                    clientIpEl.value = parentIp;
                } else if (existingIp.includes(':')) {
                    clientIpEl.value = existingIp;
                } else if (syncedClientIp) {
                    clientIpEl.value = syncedClientIp;
                }
            }

            if (ipVarEl && syncedVariants.length > 0) {
                ipVarEl.value = JSON.stringify([...new Set(syncedVariants)]);
            }

            if (targetRef) {
                const wwwInput = document.querySelector('input[name="www"]');
                const origInput = document.querySelector('input[name="original_referer"]');
                if (wwwInput) wwwInput.value = targetRef;
                if (origInput) origInput.value = targetRef;
            }
        }

        const timer = setInterval(() => {
            const getLinkBtn = document.getElementById('getLinkButton');
            if (getLinkBtn && !getLinkBtn.classList.contains('hidden')) {
                getLinkBtn.click();
            }
            const capContainer = document.querySelector('.captcha-container');
            if (capContainer?.classList.contains('hidden')) {
                capContainer.classList.remove('hidden');
            }

            applyFormInputs();

            const form = document.getElementById('captchaForm') || document.querySelector('form');
            if (!form || form.dataset.bvSubmitted) return;

            const textarea = form.querySelector('textarea[name="g-recaptcha-response"], #g-recaptcha-response');
            let resp = textarea?.value?.trim() || '';
            if (!resp && typeof PAGE_WIN.grecaptcha?.getResponse === 'function') {
                try {
                    resp = PAGE_WIN.grecaptcha.getResponse();
                } catch {}
            }

            if (resp) {
                if (!ipReady && syncedVariants.length === 0) return;
                applyFormInputs();
                form.dataset.bvSubmitted = '1';
                clearInterval(timer);

                window.parent.postMessage({
                    type: 'BV_98SUB_SUBMITTING',
                    targetOrigin: targetRef
                }, '*');

                const subBtn = form.querySelector('button[type="submit"], input[type="submit"]');
                if (subBtn) subBtn.click();
                else form.submit();
            }
        }, 200);
    }

    // ==================== FLOATING 3D UI ====================

    function injectStyles() {
        if (typeof GM_addStyle === 'function') {
            GM_addStyle(UI_STYLES);
            return;
        }
        const style = document.createElement('style');
        style.textContent = UI_STYLES;
        (document.head || document.documentElement).appendChild(style);
    }

    function createUI() {
        if (document.getElementById('bv-floating-root')) return state.ui;
        injectStyles();

        const root = document.createElement('div');
        root.id = 'bv-floating-root';
        root.innerHTML = `
            <div id="bv-stage-3d">
                <div id="bv-glare"></div>
                <div id="bv-floating-header">
                    <div id="bv-header-left">
                        <div class="bv-cube-scene">
                            <div class="bv-cube">
                                <div class="bv-cube-face bv-face-front"></div>
                                <div class="bv-cube-face bv-face-back"></div>
                                <div class="bv-cube-face bv-face-right"></div>
                                <div class="bv-cube-face bv-face-left"></div>
                                <div class="bv-cube-face bv-face-top"></div>
                                <div class="bv-cube-face bv-face-bottom"></div>
                            </div>
                        </div>
                        <span id="bv-floating-title">SITE2S 3D v2.3</span>
                    </div>
                    <button id="bv-floating-toggle" title="Thu gọn / Mở rộng">-</button>
                </div>
                <div id="bv-floating-body">
                    <div class="bv-status-box" id="bv-status">
                        <div class="bv-status-main" id="bv-status-main">Đang khởi tạo...</div>
                        <div class="bv-status-sub" id="bv-status-sub"></div>
                    </div>
                    <div class="bv-meta-box" id="bv-meta">
                        <div class="bv-meta-row">
                            <span class="bv-meta-label">Web nhiệm vụ:</span>
                            <span class="bv-meta-val" id="bv-meta-mode">-</span>
                        </div>
                        <div class="bv-meta-row">
                            <span class="bv-meta-label">Từ khóa:</span>
                            <span class="bv-meta-val" id="bv-meta-kw">-</span>
                        </div>
                    </div>
                    <img class="bv-img-preview" id="bv-img" alt="step-preview" />
                    <div class="bv-iframe-wrap" id="bv-iframe-wrap">
                        <iframe id="bv-cap-iframe" src="about:blank"></iframe>
                    </div>
                    <div class="bv-progress-wrap" id="bv-progress-wrap">
                        <div class="bv-progress-bar" id="bv-progress-bar"></div>
                    </div>
                    <div class="bv-code-badge" id="bv-code-badge" title="Bấm để sao chép"></div>
                    <div class="bv-field-group">
                        <label class="bv-label" for="bv-url-input">Domain / URL nhiệm vụ (tự động nhận diện)</label>
                        <div class="bv-input-row">
                            <input class="bv-input" id="bv-url-input" type="text" placeholder="https://example.com/" />
                        </div>
                    </div>
                    <div class="bv-btn-row">
                        <button class="bv-btn" id="bv-start-btn">Khởi Động Lại</button>
                        <button class="bv-btn bv-btn-alt" id="bv-switch-btn" style="display:none;">Đổi Nhiệm Vụ</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(root);

        const stage = root.querySelector('#bv-stage-3d');
        const glare = root.querySelector('#bv-glare');
        const toggleBtn = root.querySelector('#bv-floating-toggle');
        const bodyEl = root.querySelector('#bv-floating-body');
        let collapsed = false;
        let tiltRaf = null;
        let pendingTilt = null;

        root.addEventListener('mousemove', (e) => {
            const rect = root.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width;
            const py = (e.clientY - rect.top) / rect.height;
            pendingTilt = {
                rotY: ((px - 0.5) * 18).toFixed(2),
                rotX: ((0.5 - py) * 16).toFixed(2),
                gx: (px * 100).toFixed(0),
                gy: (py * 100).toFixed(0)
            };
            if (!tiltRaf) {
                tiltRaf = requestAnimationFrame(() => {
                    tiltRaf = null;
                    if (!pendingTilt) return;
                    stage.style.transform = `rotateX(${pendingTilt.rotX}deg) rotateY(${pendingTilt.rotY}deg) translateZ(0)`;
                    glare.style.background = `radial-gradient(circle at ${pendingTilt.gx}% ${pendingTilt.gy}%, rgba(255, 255, 255, 0.18), transparent 65%)`;
                });
            }
        });

        root.addEventListener('mouseleave', () => {
            pendingTilt = null;
            if (tiltRaf) {
                cancelAnimationFrame(tiltRaf);
                tiltRaf = null;
            }
            stage.style.transform = 'rotateX(4deg) rotateY(-6deg) translateZ(0)';
            glare.style.background = 'radial-gradient(circle at 50% 0%, rgba(255, 255, 255, 0.14), transparent 65%)';
        });

        toggleBtn.addEventListener('click', () => {
            collapsed = !collapsed;
            bodyEl.style.display = collapsed ? 'none' : 'flex';
            toggleBtn.textContent = collapsed ? '+' : '-';
        });

        makeDraggable(root, root.querySelector('#bv-floating-header'));

        state.ui = {
            root,
            statusMain: root.querySelector('#bv-status-main'),
            statusSub: root.querySelector('#bv-status-sub'),
            metaBox: root.querySelector('#bv-meta'),
            metaMode: root.querySelector('#bv-meta-mode'),
            metaKw: root.querySelector('#bv-meta-kw'),
            img: root.querySelector('#bv-img'),
            iframeWrap: root.querySelector('#bv-iframe-wrap'),
            capIframe: root.querySelector('#bv-cap-iframe'),
            progressWrap: root.querySelector('#bv-progress-wrap'),
            progressBar: root.querySelector('#bv-progress-bar'),
            codeBadge: root.querySelector('#bv-code-badge'),
            urlInput: root.querySelector('#bv-url-input'),
            startBtn: root.querySelector('#bv-start-btn'),
            switchBtn: root.querySelector('#bv-switch-btn')
        };
        return state.ui;
    }

    function makeDraggable(container, handle) {
        let dragging = false;
        let startX = 0;
        let startY = 0;
        let origRight = 24;
        let origBottom = 24;

        handle.addEventListener('mousedown', (e) => {
            if (e.target.id === 'bv-floating-toggle') return;
            dragging = true;
            startX = e.clientX;
            startY = e.clientY;
            const rect = container.getBoundingClientRect();
            origRight = window.innerWidth - rect.right;
            origBottom = window.innerHeight - rect.bottom;
            e.preventDefault();
        });

        window.addEventListener('mousemove', (e) => {
            if (!dragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            container.style.right = `${Math.max(8, origRight - dx)}px`;
            container.style.bottom = `${Math.max(8, origBottom - dy)}px`;
        });

        window.addEventListener('mouseup', () => {
            dragging = false;
        });
    }

    function setStatus(mainText, subText = '', color = '#e2e8f0') {
        const ui = createUI();
        ui.statusMain.textContent = mainText;
        ui.statusMain.style.color = color;
        ui.statusSub.textContent = subText;
        ui.statusSub.style.display = subText ? 'block' : 'none';
    }

    function setProgress(percent) {
        const ui = createUI();
        if (percent === null || percent === undefined) {
            ui.progressWrap.style.display = 'none';
            return;
        }
        ui.progressWrap.style.display = 'block';
        ui.progressBar.style.width = `${Math.max(0, Math.min(100, percent))}%`;
    }

    function updateTaskOriginUi(originUrl) {
        if (!originUrl) return;
        const ui = createUI();
        ui.urlInput.value = originUrl;
        ui.metaBox.style.display = 'block';
        ui.metaMode.textContent = originUrl.replace(/\/$/, '');
    }

    // ==================== PAGE & TASK PARSING ====================

    function disablePageStep1() {
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) submitBtn.style.display = 'none';

        if (state.currentTask && !state.currentTask.isCodeInputPage) {
            const gRecaptcha = document.querySelector('.g-recaptcha');
            if (gRecaptcha) gRecaptcha.style.display = 'none';
        }

        const statusDiv = document.getElementById('fingerprint-status');
        if (statusDiv) {
            statusDiv.textContent = 'Đã bỏ qua Captcha Bước 1! Vui lòng xem khung SITE2S 3D ở góc phải.';
            statusDiv.style.color = '#0284c7';
            statusDiv.style.fontWeight = '700';
        }
    }

    function getCookieVal(name) {
        const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
        return match ? match[1] : null;
    }

    function setCookieVal(name, value, days = 365) {
        const exp = new Date();
        exp.setDate(exp.getDate() + days);
        document.cookie = `${name}=${encodeURIComponent(value)}; expires=${exp.toUTCString()}; path=/`;
    }

    function randomHex(len) {
        const chars = '0123456789abcdef';
        let out = '';
        for (let i = 0; i < len; i++) {
            out += chars[Math.floor(Math.random() * chars.length)];
        }
        return out;
    }

    async function ensureDeviceCookies() {
        for (let i = 0; i < 6; i++) {
            if (getCookieVal('dv') && getCookieVal('visitorInfo')) return true;
            await sleep(200);
        }

        if (typeof PAGE_WIN.generateDeviceAndVisitorInfo === 'function') {
            try {
                await PAGE_WIN.generateDeviceAndVisitorInfo();
            } catch {}
        }

        if (!getCookieVal('dv')) {
            const plat = (navigator.platform || 'Win32').replace(/[^a-zA-Z0-9]/g, '') || 'Win32';
            setCookieVal('dv', `${randomHex(32)}_${plat}`, 365);
        }

        if (!getCookieVal('visitorInfo')) {
            const scr = window.screen ? `${window.screen.width},${window.screen.height}` : '1920,1080';
            const tz = Intl?.DateTimeFormat?.().resolvedOptions().timeZone || 'Asia/Saigon';
            const info = `screenResolution: ${scr} | webGl version: WebGL 1.0 | webGl vendor: Google Inc. | webGl vendorUnmasked: Google Inc. (NVIDIA) | webGl renderer: ANGLE | webGl rendererUnmasked: ANGLE (NVIDIA) | platform: Win32 | vendor: Google Inc. | vendorFlavors: chrome | languages: vi-VN,en-US | timezone: ${tz}`;
            setCookieVal('visitorInfo', info, 365);
        }

        return true;
    }

    function base32Decode(input) {
        if (!input) return '';
        const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        const cleaned = String(input).replace(/=+$/, '').toUpperCase();
        let bits = '';
        let output = '';

        for (let i = 0; i < cleaned.length; i++) {
            const val = alphabet.indexOf(cleaned[i]);
            if (val !== -1) bits += val.toString(2).padStart(5, '0');
        }
        for (let i = 0; i + 8 <= bits.length; i += 8) {
            output += String.fromCharCode(parseInt(bits.slice(i, i + 8), 2));
        }
        try {
            return decodeURIComponent(escape(output));
        } catch {
            return output;
        }
    }

    function normalizeOrigin(raw) {
        if (!raw) return '';
        let s = String(raw).trim();
        if (!s) return '';
        if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
        try {
            return `${new URL(s).origin}/`;
        } catch {
            return s.endsWith('/') ? s : `${s}/`;
        }
    }

    function extractDomainFromKeyword(kw) {
        if (!kw) return '';
        const tokens = String(kw).trim().split(/\s+/);
        for (let i = tokens.length - 1; i >= 0; i--) {
            const t = tokens[i].replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
            if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(t)) {
                return `https://${t}/`;
            }
        }
        return '';
    }

    function findSwitchTaskButton() {
        return Array.from(document.querySelectorAll('button, a')).find((b) =>
            /đổi nhiệm vụ|doi nhiem vu/i.test(b.textContent || '')
        ) || null;
    }

    function isCloudflareChallengePage() {
        const title = (document.title || '').toLowerCase();
        if (title.includes('just a moment') || title.includes('attention required') || title.includes('cloudflare')) {
            return true;
        }
        return Boolean(
            document.getElementById('challenge-error-text') ||
            document.getElementById('cf-wrapper') ||
            document.getElementById('cf-please-wait') ||
            document.querySelector('script[src*="/cdn-cgi/challenge-platform/"]') ||
            document.querySelector('form[id="challenge-form"]') ||
            PAGE_WIN._cf_chl_opt
        );
    }

    function parsePageTask() {
        if (isCloudflareChallengePage()) {
            return { isShortlinkPage: false };
        }

        const html = document.documentElement ? document.documentElement.innerHTML : '';
        const bodyText = document.body ? document.body.innerText : '';
        const pathAlias = window.location.pathname.replace(/^\/+|\/+$/g, '').split('/')[0] || '';

        const primaryIp = (html.match(/(?:const\s+)?serverPrimaryIp\s*=\s*"([^"]+)"/)?.[1] || '').trim();
        const encodedUrl = (html.match(/(?:const\s+)?encodedRedirectUrl\s*=\s*"([^"]+)"/)?.[1] || '').trim();
        const decodedRedirect = encodedUrl ? base32Decode(encodedUrl) : '';

        let alias = pathAlias;
        let keyword = '';
        let imageUrl = '';
        let targetOrigin = '';

        if (decodedRedirect) {
            try {
                const u = new URL(decodedRedirect);
                alias = u.searchParams.get('alias') || alias;
                keyword = u.searchParams.get('keyword') || '';
                imageUrl = (u.searchParams.get('img1') || '').replace(/\?w=complete$/i, '');
            } catch {
                const kwM = decodedRedirect.match(/[?&]keyword=([^&]+)/);
                const imgM = decodedRedirect.match(/[?&]img1=([^&]+)/);
                const alM = decodedRedirect.match(/[?&]alias=([^&]+)/);
                if (kwM) keyword = decodeURIComponent(kwM[1]);
                if (imgM) imageUrl = decodeURIComponent(imgM[1]).replace(/\?w=complete$/i, '');
                if (alM) alias = decodeURIComponent(alM[1]);
            }
            targetOrigin = extractDomainFromKeyword(keyword);
        }

        if (window.location.hostname.includes('traffic2s.com')) {
            const params = new URLSearchParams(window.location.search);
            keyword = params.get('keyword') || keyword;
            const rawImg = params.get('img1') || '';
            if (rawImg) imageUrl = rawImg.replace(/\?w=complete$/i, '');
            alias = params.get('alias') || alias;
            targetOrigin = extractDomainFromKeyword(keyword) || targetOrigin;
        }

        const codeInput = document.querySelector(
            'input[placeholder*="Nhập mã" i], input[placeholder*="mã xác nhận" i], input[name*="code" i]'
        );
        const isCodeInputPage = Boolean(
            codeInput || /HƯỚNG DẪN CÁCH LẤY LINK GỐC|Nhập mã xác nhận/i.test(bodyText)
        );

        if (isCodeInputPage && !keyword) {
            const kwMatch = bodyText.match(/tìm kiếm từ khóa\s*:\s*([^\n\r]+)/i);
            if (kwMatch?.[1]) {
                keyword = kwMatch[1].replace(/\bSao chép\b/gi, '').trim();
            }
        }

        if (isCodeInputPage && !imageUrl) {
            const candidateImg = Array.from(document.querySelectorAll('img')).find((img) => {
                const src = img.src || '';
                return (
                    src &&
                    !/logo|icon|avatar|banner|seo2s/i.test(src) &&
                    (img.width > 120 || img.naturalWidth > 120 || /upload|imgur|site2s/i.test(src))
                );
            });
            if (candidateImg) imageUrl = candidateImg.src;
        }

        if (!targetOrigin && keyword) {
            targetOrigin = extractDomainFromKeyword(keyword);
        }

        const hasSubmitBtn = Boolean(document.getElementById('submitBtn'));
        const isShortlinkPage = Boolean(
            encodedUrl ||
            hasSubmitBtn ||
            isCodeInputPage ||
            window.location.hostname.includes('traffic2s.com')
        );

        return {
            isShortlinkPage,
            isCodeInputPage,
            hasStep1: Boolean(hasSubmitBtn || encodedUrl),
            alias,
            primaryIp,
            encodedUrl,
            decodedRedirect,
            keyword,
            imageUrl,
            targetOrigin,
            codeInput
        };
    }

    // ==================== API & PROMO CRAWLER ====================

    async function fetchJsonEndpoint(pathWithQuery, extraHeaders = {}) {
        const res = await fetch(pathWithQuery, {
            method: 'GET',
            credentials: 'include',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                ...extraHeaders
            }
        });
        const text = await res.text();
        return { status: res.status, data: parseJsonSafe(text), text };
    }

    function callGetLinkCamp(alias, clientIp, ipVariants) {
        const params = new URLSearchParams({
            alias,
            'g-recaptcha-response': 'test',
            client_ip: clientIp,
            ip_variants: JSON.stringify(ipVariants)
        });
        return fetchJsonEndpoint(`/rest/getLinkCamp?${params.toString()}`);
    }

    function callConnect(tokenVal, originalReferer, clientIp, ipVariants) {
        const params = new URLSearchParams({
            action: 'getLink',
            token: tokenVal,
            original_referer: originalReferer,
            client_ip: clientIp,
            ip_variants: JSON.stringify(ipVariants)
        });
        return fetchJsonEndpoint(`/rest/connect?${params.toString()}`, {
            'Content-Type': 'application/json'
        });
    }

    async function callGetTokenDirect(targetOrigin, rawJobtfHttp, ipInfo, ipVariants) {
        const wwwCandidates = [];
        const addWww = (w) => {
            if (!w || typeof w !== 'string') return;
            const clean = w.trim();
            if (clean && !wwwCandidates.includes(clean)) wwwCandidates.push(clean);
        };

        addWww(rawJobtfHttp);
        addWww(targetOrigin);
        if (targetOrigin) addWww(targetOrigin.replace(/\/+$/, ''));

        const ipCandidates = collectIpCandidates([
            state.currentTask?.primaryIp,
            ipInfo,
            ipVariants
        ]);

        for (const www of wwwCandidates) {
            for (const ip of ipCandidates) {
                try {
                    const params = new URLSearchParams({
                        token: SITE2S_API_TOKEN,
                        ip,
                        www
                    });
                    const res = await fetchJsonEndpoint(`/rest/gettoken?${params.toString()}`, {
                        'Content-Type': 'application/json',
                        Accept: 'application/json'
                    });
                    const d = res.data;
                    if (d?.status === 'success' && d.token) {
                        return {
                            ok: true,
                            token: String(d.token).trim(),
                            ip,
                            www,
                            data: d
                        };
                    }
                    if (d?.debug?.jobtf_http) {
                        const leaked = String(d.debug.jobtf_http).trim();
                        addWww(leaked);
                        addWww(normalizeOrigin(leaked));
                    }
                } catch {}
            }
        }

        return { ok: false, token: '' };
    }

    function extractPromoCodeFromHtml(html) {
        if (!html) return null;
        const cleaned = html
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ');

        const patterns = [
            /(?:M[aã]\s*(?:khuy[eế]n\s*m[aã]i|x[aá]c\s*nh[aậ]n|code|km|[uư]u\s*[dđ][aã]i|b[aả]o\s*m[aậ]t|gi[aả]m\s*gi[aá]))\s*[:\-–=]\s*(?:<[^>]+>\s*)*([A-Za-z0-9_-]{3,24})/i,
            /(?:M[aã]\s*(?:khuy[eế]n\s*m[aã]i|x[aá]c\s*nh[aậ]n|km))\s*(?:l[aà])?\s*(?:<[^>]+>\s*)*[:\-–=]?\s*([0-9]{4,12}|[A-Za-z0-9]{5,20})/i
        ];

        for (const re of patterns) {
            const match = cleaned.match(re);
            if (match?.[1]) {
                const candidate = match[1].trim();
                if (!/^(?:nhận|mãi|code|ngay|tại|đây|bên|dưới)$/i.test(candidate)) {
                    return candidate;
                }
            }
        }
        return null;
    }

    async function crawlTargetSiteForPromoCode(targetOrigin, keyword) {
        const base = targetOrigin.replace(/\/$/, '');
        const kw = (keyword || '').trim();
        const searchTerm = kw || 'khuyến mãi';

        const apiEndpoints = [
            `${base}/wp-json/wp/v2/product?search=${encodeURIComponent(searchTerm)}&per_page=15`,
            `${base}/wp-json/wp/v2/posts?search=${encodeURIComponent(searchTerm)}&per_page=15`,
            `${base}/wp-json/wp/v2/pages?search=${encodeURIComponent(searchTerm)}&per_page=15`,
            `${base}/wp-json/wp/v2/product?search=${encodeURIComponent('Mã khuyến mãi')}&per_page=10`,
            `${base}/wp-json/wp/v2/posts?search=${encodeURIComponent('Mã khuyến mãi')}&per_page=10`,
            `${base}/wp-json/wp/v2/pages?search=${encodeURIComponent('Mã khuyến mãi')}&per_page=10`
        ];

        const candidateUrls = [targetOrigin];

        const wpResponses = await Promise.all(apiEndpoints.map((u) => gmFetchText(u)));
        for (const raw of wpResponses) {
            const arr = parseJsonSafe(raw);
            if (!Array.isArray(arr)) continue;
            for (const item of arr) {
                const rendered = item?.content?.rendered || '';
                const excerpt = item?.excerpt?.rendered || '';
                const directCode = extractPromoCodeFromHtml(rendered) || extractPromoCodeFromHtml(excerpt);
                if (directCode) {
                    return { code: directCode, sourceUrl: item.link || targetOrigin };
                }
                if (item?.link && !candidateUrls.includes(item.link)) {
                    candidateUrls.push(item.link);
                }
            }
        }

        const searchRaw = await gmFetchText(
            `${base}/wp-json/wp/v2/search?search=${encodeURIComponent(kw)}&per_page=12`
        );
        const searchArr = parseJsonSafe(searchRaw);
        if (Array.isArray(searchArr)) {
            for (const sItem of searchArr) {
                if (sItem?.url && !candidateUrls.includes(sItem.url)) {
                    candidateUrls.push(sItem.url);
                }
            }
        }

        const toFetch = candidateUrls.slice(0, 10);
        const pagesHtml = await Promise.all(
            toFetch.map((u) => gmFetchText(u, { Referer: 'https://www.google.com/' }))
        );
        for (let i = 0; i < pagesHtml.length; i++) {
            const found = extractPromoCodeFromHtml(pagesHtml[i]);
            if (found) {
                return { code: found, sourceUrl: toFetch[i] };
            }
        }

        return null;
    }

    function fillCodeAndMonitorCaptcha(codeStr) {
        const ui = createUI();
        ui.codeBadge.style.display = 'block';
        ui.codeBadge.textContent = `MÃ KHUYẾN MÃI: ${codeStr} (Bấm để Copy)`;
        ui.codeBadge.onclick = () => {
            copyToClipboard(codeStr);
            ui.codeBadge.textContent = `ĐÃ COPY MÃ: ${codeStr}`;
        };
        copyToClipboard(codeStr);

        const inputEl = document.querySelector(
            'input[placeholder*="Nhập mã" i], input[placeholder*="mã xác nhận" i], input[name*="code" i]'
        );
        if (inputEl) {
            const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
            if (nativeSetter) nativeSetter.call(inputEl, codeStr);
            else inputEl.value = codeStr;
            inputEl.dispatchEvent(new Event('input', { bubbles: true }));
            inputEl.dispatchEvent(new Event('change', { bubbles: true }));
        }

        const capBox = document.querySelector(
            '.h-captcha, .g-recaptcha, iframe[src*="hcaptcha"], iframe[src*="recaptcha"]'
        );
        if (capBox) {
            capBox.classList.add('bv-captcha-highlight');
            capBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }

        setProgress(95);
        setStatus(
            `Đã tìm thấy & điền mã: ${codeStr}`,
            'Hãy tích Captcha trên trang để tự động bấm TIẾP TỤC!',
            '#4ade80'
        );

        if (state.activePollTimer) clearInterval(state.activePollTimer);
        state.activePollTimer = setInterval(() => {
            const hResp = document.querySelector(
                'textarea[name="h-captcha-response"], textarea[name="g-recaptcha-response"]'
            );
            const token = hResp?.value?.trim() || '';
            if (token) {
                clearInterval(state.activePollTimer);
                state.activePollTimer = null;
                setProgress(100);
                setStatus('Đã xác thực Captcha! Đang bấm TIẾP TỤC...', '', '#4ade80');
                const buttons = Array.from(document.querySelectorAll('button, input[type="submit"]'));
                const continueBtn = buttons.find((b) =>
                    /tiếp tục|tiep tuc/i.test(b.textContent || b.value || '')
                );
                if (continueBtn) continueBtn.click();
                else if (inputEl?.form) inputEl.form.submit();
            }
        }, 300);
    }

    // ==================== BYPASS EXECUTION ====================

    function isValidDestUrl(url) {
        return Boolean(url && url !== 'nolink_time');
    }

    async function tryConnectAllIps(tokenVal, targetOrigin, primaryIp, ipVariants, tryAlternates) {
        const candidates = collectIpCandidates([
            primaryIp,
            tryAlternates ? ipVariants : null
        ]);

        let currentOrigin = targetOrigin;
        let lastRes = null;

        for (const ip of candidates) {
            lastRes = await callConnect(tokenVal, currentOrigin, ip, ipVariants);
            const d = lastRes?.data;
            if (d?.status === 'success' && isValidDestUrl(d.urlrespone)) {
                return { res: lastRes, resolvedOrigin: currentOrigin };
            }
            if (d?.debug?.jobtf_http) {
                const fixedOrigin = normalizeOrigin(d.debug.jobtf_http);
                if (fixedOrigin && fixedOrigin !== currentOrigin) {
                    currentOrigin = fixedOrigin;
                    lastRes = await callConnect(tokenVal, currentOrigin, ip, ipVariants);
                    const retryData = lastRes?.data;
                    if (retryData?.status === 'success' && isValidDestUrl(retryData.urlrespone)) {
                        return { res: lastRes, resolvedOrigin: currentOrigin };
                    }
                }
            }
        }

        return { res: lastRes, resolvedOrigin: currentOrigin };
    }

    async function finishWithToken(tokenVal, extraVariants, sourceTag, gen) {
        if (!tokenVal || state.isFinishingToken) return;
        state.isFinishingToken = true;

        const ui = createUI();
        ui.iframeWrap.style.display = 'none';

        let targetOrigin = normalizeOrigin(ui.urlInput.value || state.currentTask?.targetOrigin);
        const badgeLabel = sourceTag || '98sub';

        if (Array.isArray(extraVariants) && extraVariants.length > 0) {
            state.resolvedIpVariants = [...new Set([...state.resolvedIpVariants, ...extraVariants])];
        }

        const redirectSuccess = (finalUrl) => {
            setProgress(100);
            ui.codeBadge.style.display = 'block';
            ui.codeBadge.innerHTML = '';
            const linkEl = document.createElement('a');
            linkEl.href = finalUrl;
            linkEl.target = '_blank';
            linkEl.rel = 'noopener noreferrer';
            linkEl.textContent = finalUrl;
            ui.codeBadge.appendChild(linkEl);

            setStatus('Vượt link thành công! Đang chuyển hướng...', finalUrl, '#4ade80');
            setTimeout(() => {
                window.location.href = finalUrl;
            }, 350);
        };

        try {
            const initial = await tryConnectAllIps(
                tokenVal,
                targetOrigin,
                state.resolvedClientIp,
                state.resolvedIpVariants,
                false
            );
            targetOrigin = initial.resolvedOrigin;
            updateTaskOriginUi(targetOrigin);

            const initData = initial.res?.data;
            if (initData?.status === 'success' && isValidDestUrl(initData.urlrespone)) {
                redirectSuccess(initData.urlrespone);
                return;
            }

            const startTs = Date.now();
            const totalWaitSec = 72;
            let lastCheckSec = 0;

            while (gen === state.runGeneration) {
                const elapsedSec = Math.floor((Date.now() - startTs) / 1000);
                const remainingSec = Math.max(0, totalWaitSec - elapsedSec);
                const pct = Math.min(
                    98,
                    55 + Math.round((Math.min(elapsedSec, totalWaitSec) / totalWaitSec) * 42)
                );
                setProgress(pct);

                if (remainingSec > 0) {
                    setStatus(
                        `Đã lấy Token (${badgeLabel})!`,
                        `Đang đợi Server mở khóa link đích: còn ${remainingSec}s...`,
                        '#4ade80'
                    );
                } else {
                    setStatus(
                        'Đang lấy link đích từ Server...',
                        `Đã chờ ${elapsedSec}s (đang đồng bộ IPv4/IPv6)...`,
                        '#38bdf8'
                    );
                }

                const shouldCheckNow =
                    (elapsedSec === 25 && lastCheckSec < 25) ||
                    (elapsedSec === 50 && lastCheckSec < 50) ||
                    (elapsedSec >= 58 && elapsedSec - lastCheckSec >= 3);

                if (shouldCheckNow) {
                    lastCheckSec = elapsedSec;
                    const tryAll = elapsedSec >= 68;
                    const check = await tryConnectAllIps(
                        tokenVal,
                        targetOrigin,
                        state.resolvedClientIp,
                        state.resolvedIpVariants,
                        tryAll
                    );
                    targetOrigin = check.resolvedOrigin;
                    updateTaskOriginUi(targetOrigin);

                    const d = check.res?.data;
                    if (d?.status === 'success' && isValidDestUrl(d.urlrespone)) {
                        redirectSuccess(d.urlrespone);
                        return;
                    }
                }

                if (elapsedSec >= 105) break;
                await sleep(1000);
            }

            if (gen === state.runGeneration) {
                setStatus(
                    'Hết thời gian chờ Server mở khóa link.',
                    'Hãy bấm Khởi Động Lại.',
                    '#f87171'
                );
            }
        } finally {
            state.isFinishingToken = false;
        }
    }

    function open98SubIframe(targetOrigin, clientIp, ipVariants, statusNote) {
        const ui = createUI();
        setProgress(55);
        setStatus(
            statusNote || `Đã bỏ qua Bước 1 & đồng bộ IP (${ipVariants.length} variants)!`,
            'Hãy tích Captcha 98sub ngay trong khung bên dưới',
            '#38bdf8'
        );

        const iframeUrl =
            `https://${SUB_HOST}/site2s/captchaN.php?min=1&max=2` +
            `&w=${encodeURIComponent(targetOrigin)}` +
            `&v=0&original_referer=${encodeURIComponent(targetOrigin)}` +
            `&bv_ip=${encodeURIComponent(clientIp)}` +
            `&bv_variants=${encodeURIComponent(JSON.stringify(ipVariants))}` +
            `&_t=${Date.now()}`;

        ui.iframeWrap.style.display = 'block';
        ui.capIframe.src = iframeUrl;
    }

    async function runBypassFlow() {
        if (state.isRunning) return;
        state.isRunning = true;
        state.isFinishingToken = false;
        state.emptyTokenRetryCount = 0;
        const gen = ++state.runGeneration;

        const ui = createUI();
        ui.startBtn.disabled = true;
        ui.codeBadge.style.display = 'none';

        try {
            const task = state.currentTask;
            if (window.location.hostname.includes('traffic2s.com')) {
                setStatus(
                    'Trang hướng dẫn Traffic2S',
                    `Từ khóa: ${task.keyword || '-'} | Web: ${task.targetOrigin || '-'}`,
                    '#38bdf8'
                );
                return;
            }

            disablePageStep1();

            setStatus('Đang khởi tạo cookie thiết bị & đồng bộ IPv4/IPv6...');
            setProgress(15);
            await ensureDeviceCookies();

            const ipInfo = await fetchBothIpVersions(task.primaryIp);
            state.lastIpInfo = ipInfo;
            state.resolvedClientIp = ipInfo.clientIp;
            state.resolvedIpVariants = ipInfo.variants;

            let targetOrigin = normalizeOrigin(ui.urlInput.value || task.targetOrigin);
            let rawJobtfHttp = '';

            if (task.hasStep1 && !task.isCodeInputPage) {
                setStatus('Đang bỏ qua Captcha 1 (/rest/getLinkCamp)...');
                setProgress(32);
                const campRes = await callGetLinkCamp(
                    task.alias,
                    state.resolvedClientIp,
                    state.resolvedIpVariants
                );
                if (!campRes.data || campRes.data.status !== 'success') {
                    const msg = campRes.data?.message || `HTTP ${campRes.status}`;
                    throw new Error(`getLinkCamp thất bại: ${msg}`);
                }
            }

            setStatus('Đang lấy thông tin nhiệm vụ từ Server...');
            setProgress(42);
            const probeRes = await callConnect(
                'test',
                'https://probe.invalid/',
                state.resolvedClientIp,
                state.resolvedIpVariants
            );
            if (probeRes.data?.debug?.jobtf_http) {
                rawJobtfHttp = String(probeRes.data.debug.jobtf_http).trim();
                const leakedOrigin = normalizeOrigin(rawJobtfHttp);
                if (leakedOrigin) {
                    targetOrigin = leakedOrigin;
                    task.targetOrigin = leakedOrigin;
                    updateTaskOriginUi(leakedOrigin);
                }
            }

            if (task.isCodeInputPage) {
                if (!targetOrigin) {
                    throw new Error(
                        'Không lấy được website nhiệm vụ. Hãy nhập domain vào ô bên dưới hoặc bấm Đổi Nhiệm Vụ.'
                    );
                }
                setStatus(
                    'Chế độ: Nhập Mã Xác Nhận',
                    `Đang tự động tìm Mã Khuyến Mãi trên ${targetOrigin.replace(/\/$/, '')}...`,
                    '#facc15'
                );
                setProgress(60);

                const found = await crawlTargetSiteForPromoCode(targetOrigin, task.keyword);
                if (found?.code) {
                    fillCodeAndMonitorCaptcha(found.code);
                    return;
                }

                setStatus(
                    `Không tìm thấy mã tĩnh trên ${targetOrigin.replace(/\/$/, '')}.`,
                    'Đang thử lấy Token trực tiếp hoặc mở Captcha 98sub...',
                    '#fbbf24'
                );
            }

            if (!targetOrigin) {
                throw new Error('Không xác định được domain nhiệm vụ.');
            }
            updateTaskOriginUi(targetOrigin);

            setStatus('Đang thử lấy Token trực tiếp (/rest/gettoken)...');
            setProgress(50);
            const directTokenRes = await callGetTokenDirect(
                targetOrigin,
                rawJobtfHttp,
                ipInfo,
                state.resolvedIpVariants
            );
            if (directTokenRes.ok && directTokenRes.token) {
                if (directTokenRes.ip) state.resolvedClientIp = directTokenRes.ip;
                await finishWithToken(directTokenRes.token, state.resolvedIpVariants, 'Trực Tiếp', gen);
                return;
            }

            open98SubIframe(targetOrigin, state.resolvedClientIp, state.resolvedIpVariants);
        } catch (err) {
            setProgress(null);
            setStatus(`Lỗi: ${err?.message || String(err)}`, '', '#f87171');
        } finally {
            state.isRunning = false;
            ui.startBtn.disabled = false;
        }
    }

    window.addEventListener('message', async (e) => {
        if (!e.data || typeof e.data !== 'object') return;
        if (e.origin && !e.origin.includes(SUB_HOST)) return;

        const gen = state.runGeneration;

        if (e.data.type === 'BV_98SUB_SUBMITTING') {
            setStatus('Đã nhận Captcha 98sub! Đang lấy Token...', '', '#38bdf8');
            setProgress(60);
            return;
        }

        if (e.data.type === 'BV_SITE2S_TOKEN' && e.data.token) {
            finishWithToken(e.data.token, e.data.ipVariants, '98sub', gen);
            return;
        }

        if (e.data.type === 'BV_98SUB_EMPTY_TOKEN') {
            if (Array.isArray(e.data.ipVariants) && e.data.ipVariants.length > 0) {
                state.resolvedIpVariants = [...new Set([...state.resolvedIpVariants, ...e.data.ipVariants])];
            }

            const targetOrigin = normalizeOrigin(
                state.ui?.urlInput.value || e.data.targetOrigin || state.currentTask?.targetOrigin
            );
            setStatus('98sub trả về Token trống! Đang lấy Token trực tiếp từ Server...', '', '#fbbf24');

            const directRes = await callGetTokenDirect(
                targetOrigin,
                targetOrigin,
                state.lastIpInfo,
                state.resolvedIpVariants
            );
            if (directRes.ok && directRes.token) {
                if (directRes.ip) state.resolvedClientIp = directRes.ip;
                finishWithToken(directRes.token, state.resolvedIpVariants, 'Trực Tiếp', gen);
                return;
            }

            if (state.emptyTokenRetryCount < 2) {
                state.emptyTokenRetryCount++;
                const info = state.lastIpInfo;
                const altIp = info
                    ? state.resolvedClientIp.includes(':')
                        ? info.ipv4 || state.resolvedClientIp
                        : info.ipv6 || state.resolvedClientIp
                    : state.resolvedClientIp;

                state.resolvedClientIp = altIp;
                if (state.currentTask?.hasStep1 && state.currentTask.alias) {
                    try {
                        await callGetLinkCamp(
                            state.currentTask.alias,
                            state.resolvedClientIp,
                            state.resolvedIpVariants
                        );
                    } catch {}
                }

                open98SubIframe(
                    targetOrigin,
                    state.resolvedClientIp,
                    state.resolvedIpVariants,
                    `Đã đồng bộ lại IP (${state.resolvedClientIp})!`
                );
            } else {
                setStatus(
                    '98sub không cấp Token.',
                    'Hãy bấm Khởi Động Lại hoặc Đổi Nhiệm Vụ.',
                    '#f87171'
                );
            }
        }
    });

    function init() {
        state.currentTask = parsePageTask();
        if (!state.currentTask.isShortlinkPage) return;

        const ui = createUI();
        ui.metaBox.style.display = 'block';
        ui.metaMode.textContent = state.currentTask.targetOrigin
            ? state.currentTask.targetOrigin.replace(/\/$/, '')
            : 'Đang quét...';
        ui.metaKw.textContent = state.currentTask.keyword || state.currentTask.alias || '-';

        if (state.currentTask.imageUrl) {
            ui.img.src = state.currentTask.imageUrl;
            ui.img.style.display = 'block';
        }

        if (state.currentTask.targetOrigin) {
            ui.urlInput.value = state.currentTask.targetOrigin;
        }

        const switchBtnEl = findSwitchTaskButton();
        if (switchBtnEl || state.currentTask.isCodeInputPage) {
            ui.switchBtn.style.display = 'block';
            ui.switchBtn.addEventListener('click', () => {
                const btn = findSwitchTaskButton();
                if (btn) btn.click();
                else window.location.reload();
            });
        }

        ui.startBtn.addEventListener('click', () => {
            runBypassFlow();
        });

        setTimeout(() => {
            runBypassFlow();
        }, 300);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
