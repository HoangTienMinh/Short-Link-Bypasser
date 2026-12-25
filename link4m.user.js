// ==UserScript==
// @name         BypassVIEN
// @namespace    https://bypassvien.local/
// @version      1.1.0
// @description  Link4m bypass userscript
// @author       Tris
// @match        *://link4m.net/*
// @match        *://*.link4m.net/*
// @match        *://link4m.com/*
// @match        *://*.link4m.com/*
// @match        *://link4m.co/*
// @match        *://*.link4m.co/*
// @match        *://link4m.me/*
// @match        *://*.link4m.me/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_addStyle
// @grant        unsafeWindow
// @connect      *
// @run-at       document-end
// ==/UserScript==

(function () {
  'use strict';

  const PAGE_WIN = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

  const STORAGE_KEYS = {
    DOMAIN_CACHE: 'bv_campaign_domain_cache_v1',
    UI_PREFS: 'bv_ui_prefs_v1',
  };

  const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

  const STYLES = `
    #bv-floating-root {
      position: fixed;
      bottom: 18px;
      right: 18px;
      width: 344px;
      z-index: 2147483646;
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      color: #f1f5f9;
      background: rgba(15, 23, 42, 0.96);
      border: 1px solid rgba(56, 189, 248, 0.35);
      border-radius: 12px;
      box-shadow: 0 14px 34px rgba(0, 0, 0, 0.5);
      backdrop-filter: blur(8px);
      overflow: hidden;
      font-size: 13px;
      line-height: 1.45;
      text-align: left;
    }
    #bv-floating-root * {
      box-sizing: border-box;
    }
    #bv-floating-root.bv-minimized {
      width: auto;
      border-radius: 999px;
    }
    #bv-floating-root.bv-minimized .bv-body {
      display: none;
    }
    .bv-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 9px 13px;
      background: rgba(30, 41, 59, 0.95);
      border-bottom: 1px solid rgba(148, 163, 184, 0.16);
      cursor: move;
      user-select: none;
    }
    #bv-floating-root.bv-minimized .bv-header {
      border-bottom: none;
      padding: 7px 13px;
      gap: 10px;
    }
    .bv-title {
      font-weight: 700;
      font-size: 13px;
      color: #38bdf8;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .bv-badge {
      font-size: 10.5px;
      padding: 1px 7px;
      border-radius: 999px;
      background: rgba(56, 189, 248, 0.16);
      color: #7dd3fc;
      border: 1px solid rgba(56, 189, 248, 0.3);
      font-weight: 600;
    }
    .bv-icon-btn {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #cbd5e1;
      width: 22px;
      height: 22px;
      border-radius: 5px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      line-height: 1;
      padding: 0;
    }
    .bv-icon-btn:hover {
      background: rgba(56, 189, 248, 0.25);
      color: #fff;
    }
    .bv-body {
      padding: 11px 13px;
      display: flex;
      flex-direction: column;
      gap: 9px;
    }
    .bv-status-box {
      background: rgba(30, 41, 59, 0.8);
      border: 1px solid rgba(148, 163, 184, 0.18);
      border-radius: 8px;
      padding: 8px 10px;
    }
    .bv-status-text {
      font-weight: 600;
      color: #e2e8f0;
      margin-bottom: 4px;
      word-break: break-word;
    }
    .bv-status-sub {
      font-size: 11.5px;
      color: #94a3b8;
      word-break: break-word;
    }
    .bv-progress-wrap {
      width: 100%;
      height: 5px;
      background: rgba(15, 23, 42, 0.9);
      border-radius: 999px;
      overflow: hidden;
      margin-top: 6px;
    }
    .bv-progress-bar {
      height: 100%;
      width: 0%;
      background: #0ea5e9;
      transition: width 0.25s linear;
    }
    .bv-preview-box {
      display: none;
      flex-direction: column;
      gap: 5px;
      background: rgba(15, 23, 42, 0.7);
      border: 1px dashed rgba(148, 163, 184, 0.28);
      border-radius: 7px;
      padding: 6px;
    }
    .bv-preview-label {
      font-size: 11px;
      color: #94a3b8;
      display: flex;
      justify-content: space-between;
    }
    .bv-preview-img {
      width: 100%;
      max-height: 84px;
      object-fit: contain;
      border-radius: 4px;
      background: #fff;
      cursor: zoom-in;
    }
    .bv-preview-img.bv-zoomed {
      max-height: 230px;
    }
    .bv-input-group {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .bv-label {
      font-size: 11.5px;
      color: #cbd5e1;
    }
    .bv-row {
      display: flex;
      gap: 6px;
    }
    .bv-input {
      flex: 1;
      background: rgba(15, 23, 42, 0.9);
      border: 1px solid rgba(148, 163, 184, 0.32);
      border-radius: 6px;
      padding: 6px 8px;
      color: #f8fafc;
      font-size: 12.5px;
      outline: none;
      transition: border-color 0.15s ease;
    }
    .bv-input:focus {
      border-color: #38bdf8;
    }
    .bv-input.bv-input-warn {
      border-color: #f59e0b;
    }
    .bv-btn {
      background: #0284c7;
      color: #fff;
      border: none;
      border-radius: 6px;
      padding: 6px 11px;
      font-weight: 600;
      font-size: 12px;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.15s ease;
    }
    .bv-btn:hover {
      background: #0369a1;
    }
    .bv-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .bv-btn-success {
      background: #059669;
    }
    .bv-btn-success:hover {
      background: #047857;
    }
    .bv-code-box {
      display: none;
      align-items: center;
      justify-content: space-between;
      background: rgba(16, 185, 129, 0.14);
      border: 1px solid rgba(16, 185, 129, 0.4);
      border-radius: 7px;
      padding: 7px 10px;
    }
    .bv-code-caption {
      font-size: 11px;
      color: #a7f3d0;
    }
    .bv-code-val {
      font-family: Consolas, monospace;
      font-size: 15px;
      font-weight: 700;
      color: #34d399;
      letter-spacing: 1px;
    }
    .bv-final-box {
      display: none;
      flex-direction: column;
      gap: 6px;
      background: rgba(14, 165, 233, 0.14);
      border: 1px solid rgba(56, 189, 248, 0.4);
      border-radius: 7px;
      padding: 8px 10px;
    }
    .bv-final-caption {
      font-size: 11.5px;
      color: #bae6fd;
      font-weight: 600;
    }
    .bv-final-link {
      color: #38bdf8;
      font-weight: 600;
      word-break: break-all;
      text-decoration: underline;
      font-size: 12px;
    }
    .bv-open-btn {
      text-align: center;
      text-decoration: none;
      flex: 1;
    }
    .bv-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11.5px;
      color: #94a3b8;
      padding-top: 4px;
      border-top: 1px solid rgba(148, 163, 184, 0.12);
    }
    .bv-checkbox-label {
      display: flex;
      align-items: center;
      gap: 5px;
      cursor: pointer;
      user-select: none;
    }
    .bv-recaptcha-highlight {
      outline: 2px solid #10b981 !important;
      outline-offset: 5px !important;
      border-radius: 6px !important;
    }
  `;

  // ==================== STORAGE & UTILITIES ====================

  function readStorage(key) {
    try {
      const raw =
        typeof GM_getValue === 'function'
          ? GM_getValue(key, '{}')
          : localStorage.getItem(key) || '{}';
      return JSON.parse(raw) || {};
    } catch {
      return {};
    }
  }

  function writeStorage(key, value) {
    try {
      const serialized = JSON.stringify(value);
      if (typeof GM_setValue === 'function') {
        GM_setValue(key, serialized);
      } else {
        localStorage.setItem(key, serialized);
      }
    } catch {
      // Bỏ qua lỗi quota hoặc quyền lưu trữ
    }
  }

  function getCachedDomain(campaignId) {
    if (!campaignId) return '';
    const cache = readStorage(STORAGE_KEYS.DOMAIN_CACHE);
    const entry = cache[campaignId];
    if (!entry || !entry.domainUrl) return '';
    if (entry.updatedAt && Date.now() - entry.updatedAt > CACHE_TTL_MS) {
      return '';
    }
    return entry.domainUrl;
  }

  function saveCachedDomain(campaignId, domainUrl, widgetHost, widgetKey) {
    if (!campaignId || !domainUrl) return;
    const cache = readStorage(STORAGE_KEYS.DOMAIN_CACHE);
    cache[campaignId] = {
      domainUrl,
      widgetHost: widgetHost || '',
      widgetKey: widgetKey || '',
      updatedAt: Date.now(),
    };
    writeStorage(STORAGE_KEYS.DOMAIN_CACHE, cache);
  }

  function getUiPrefs() {
    const prefs = readStorage(STORAGE_KEYS.UI_PREFS);
    return {
      autoRedirect: prefs.autoRedirect !== false,
      minimized: Boolean(prefs.minimized),
    };
  }

  function saveUiPrefs(prefs) {
    writeStorage(STORAGE_KEYS.UI_PREFS, {
      autoRedirect: Boolean(prefs.autoRedirect),
      minimized: Boolean(prefs.minimized),
    });
  }

  function requestHttp(options) {
    return new Promise((resolve, reject) => {
      if (typeof GM_xmlhttpRequest !== 'function') {
        reject(new Error('Thiếu quyền GM_xmlhttpRequest'));
        return;
      }

      GM_xmlhttpRequest({
        method: options.method || 'GET',
        url: options.url,
        headers: options.headers || {},
        data: options.data || null,
        timeout: options.timeout || 25000,
        anonymous: false,
        onload(res) {
          resolve({
            status: res.status,
            text: res.responseText || '',
            headers: res.responseHeaders || '',
            finalUrl: res.finalUrl || options.url,
          });
        },
        onerror() {
          reject(new Error(`Lỗi kết nối: ${options.url}`));
        },
        ontimeout() {
          reject(new Error(`Timeout: ${options.url}`));
        },
      });
    });
  }

  function normalizeOrigin(rawUrl) {
    if (!rawUrl) return '';
    let cleaned = String(rawUrl).trim().replace(/\s+/g, '');
    if (!/^https?:\/\//i.test(cleaned)) {
      cleaned = `https://${cleaned}`;
    }
    try {
      return new URL(cleaned).origin;
    } catch {
      return '';
    }
  }

  function generateClientId() {
    let timestamp = Date.now();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
      const randomNibble = ((timestamp + Math.random() * 16) % 16) | 0;
      timestamp = Math.floor(timestamp / 16);
      const value = char === 'x' ? randomNibble : (randomNibble & 0x3) | 0x8;
      return value.toString(16);
    });
  }

  function decodeHexEscapes(str) {
    if (!str) return '';
    return str.replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    );
  }

  function copyText(text) {
    if (!text) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).catch(() => {});
      return;
    }
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.style.position = 'fixed';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.select();
    try {
      document.execCommand('copy');
    } finally {
      helper.remove();
    }
  }

  function injectStyles(css) {
    if (typeof GM_addStyle === 'function') {
      GM_addStyle(css);
      return;
    }
    const styleEl = document.createElement('style');
    styleEl.textContent = css;
    document.head.appendChild(styleEl);
  }

  // ==================== FLOATING UI ====================

  function createFloatingUI(badgeText) {
    const prefs = getUiPrefs();
    injectStyles(STYLES);

    const root = document.createElement('div');
    root.id = 'bv-floating-root';
    if (prefs.minimized) {
      root.classList.add('bv-minimized');
    }

    root.innerHTML = `
      <div class="bv-header" id="bv-drag-handle">
        <div class="bv-title">BypassVIEN <span class="bv-badge">${badgeText}</span></div>
        <div>
          <button type="button" class="bv-icon-btn" id="bv-btn-min">${prefs.minimized ? '+' : '-'}</button>
        </div>
      </div>
      <div class="bv-body">
        <div class="bv-status-box">
          <div class="bv-status-text" id="bv-status-main">Đang khởi tạo...</div>
          <div class="bv-status-sub" id="bv-status-sub">Đang chờ dữ liệu từ trang...</div>
          <div class="bv-progress-wrap">
            <div class="bv-progress-bar" id="bv-progress-bar"></div>
          </div>
        </div>

        <div class="bv-preview-box" id="bv-preview-box">
          <div class="bv-preview-label">
            <span>Ảnh tên miền nhiệm vụ:</span>
            <span>(Bấm để phóng to)</span>
          </div>
          <img class="bv-preview-img" id="bv-preview-img-step" alt="Step Domain" style="display:none;" />
          <img class="bv-preview-img" id="bv-preview-img-site" alt="Site Preview" style="display:none;" />
        </div>

        <div class="bv-input-group">
          <label class="bv-label" for="bv-url-input">URL trang nhiệm vụ:</label>
          <div class="bv-row">
            <input type="text" class="bv-input" id="bv-url-input" placeholder="VD: tylenhacai100.io" autocomplete="off" />
            <button type="button" class="bv-btn" id="bv-btn-start">Lấy Mã</button>
          </div>
        </div>

        <div class="bv-code-box" id="bv-code-box">
          <div>
            <div class="bv-code-caption">Mã nhiệm vụ:</div>
            <div class="bv-code-val" id="bv-code-val">------</div>
          </div>
          <button type="button" class="bv-btn bv-btn-success" id="bv-btn-copy-code">Copy Mã</button>
        </div>

        <div class="bv-final-box" id="bv-final-box">
          <div class="bv-final-caption">Link gốc:</div>
          <a class="bv-final-link" id="bv-final-link" href="#" target="_blank" rel="noopener noreferrer"></a>
          <div class="bv-row">
            <a class="bv-btn bv-btn-success bv-open-btn" id="bv-btn-open-final" href="#" target="_self">Mở Link</a>
            <button type="button" class="bv-btn" id="bv-btn-copy-final">Copy Link</button>
          </div>
        </div>

        <div class="bv-footer">
          <label class="bv-checkbox-label">
            <input type="checkbox" id="bv-chk-autoredirect" ${prefs.autoRedirect ? 'checked' : ''} />
            Tự chuyển hướng
          </label>
          <span id="bv-timer-badge">00s</span>
        </div>
      </div>
    `;

    document.body.appendChild(root);

    const minBtn = root.querySelector('#bv-btn-min');
    const autoRedirectChk = root.querySelector('#bv-chk-autoredirect');
    const stepImg = root.querySelector('#bv-preview-img-step');
    const siteImg = root.querySelector('#bv-preview-img-site');
    const dragHandle = root.querySelector('#bv-drag-handle');
    const statusMain = root.querySelector('#bv-status-main');
    const statusSub = root.querySelector('#bv-status-sub');
    const progressBar = root.querySelector('#bv-progress-bar');
    const timerBadge = root.querySelector('#bv-timer-badge');
    const urlInput = root.querySelector('#bv-url-input');
    const startBtn = root.querySelector('#bv-btn-start');
    const previewBox = root.querySelector('#bv-preview-box');
    const codeBox = root.querySelector('#bv-code-box');
    const codeVal = root.querySelector('#bv-code-val');
    const copyCodeBtn = root.querySelector('#bv-btn-copy-code');
    const finalBox = root.querySelector('#bv-final-box');
    const finalLink = root.querySelector('#bv-final-link');
    const openFinalBtn = root.querySelector('#bv-btn-open-final');
    const copyFinalBtn = root.querySelector('#bv-btn-copy-final');

    minBtn.addEventListener('click', () => {
      prefs.minimized = !prefs.minimized;
      root.classList.toggle('bv-minimized', prefs.minimized);
      minBtn.textContent = prefs.minimized ? '+' : '-';
      saveUiPrefs(prefs);
    });

    autoRedirectChk.addEventListener('change', () => {
      prefs.autoRedirect = Boolean(autoRedirectChk.checked);
      saveUiPrefs(prefs);
    });

    [stepImg, siteImg].forEach((img) => {
      img.addEventListener('click', () => img.classList.toggle('bv-zoomed'));
    });

    // Kéo thả panel theo góc dưới bên phải
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let initialRight = 18;
    let initialBottom = 18;

    dragHandle.addEventListener('mousedown', (e) => {
      if (e.target === minBtn) return;
      isDragging = true;
      startX = e.clientX;
      startY = e.clientY;
      const rect = root.getBoundingClientRect();
      initialRight = window.innerWidth - rect.right;
      initialBottom = window.innerHeight - rect.bottom;
      e.preventDefault();
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      root.style.right = `${Math.max(6, initialRight - dx)}px`;
      root.style.bottom = `${Math.max(6, initialBottom - dy)}px`;
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
    });

    copyCodeBtn.addEventListener('click', () => {
      copyText(codeVal.textContent.trim());
      copyCodeBtn.textContent = 'Đã Copy';
      setTimeout(() => {
        copyCodeBtn.textContent = 'Copy Mã';
      }, 1500);
    });

    copyFinalBtn.addEventListener('click', () => {
      copyText(finalLink.href);
      copyFinalBtn.textContent = 'Đã Copy';
      setTimeout(() => {
        copyFinalBtn.textContent = 'Copy Link';
      }, 1500);
    });

    urlInput.addEventListener('input', () => {
      urlInput.classList.remove('bv-input-warn');
    });

    return {
      setStatus(mainText, subText, progress) {
        if (mainText !== undefined && mainText !== null) statusMain.textContent = mainText;
        if (subText !== undefined && subText !== null) statusSub.textContent = subText;
        if (typeof progress === 'number') {
          const clamped = Math.max(0, Math.min(100, progress));
          progressBar.style.width = `${clamped}%`;
        }
      },
      setTimer(seconds) {
        timerBadge.textContent = `${seconds > 0 ? seconds : 0}s`;
      },
      setPreviewImages(stepSrc, siteSrc) {
        let hasAny = false;
        if (stepSrc) {
          stepImg.src = stepSrc;
          stepImg.style.display = 'block';
          hasAny = true;
        }
        if (siteSrc) {
          siteImg.src = siteSrc;
          siteImg.style.display = 'block';
          hasAny = true;
        }
        previewBox.style.display = hasAny ? 'flex' : 'none';
      },
      getUrlInput() {
        return urlInput.value.trim();
      },
      setUrlInput(val) {
        urlInput.value = val || '';
        urlInput.classList.remove('bv-input-warn');
      },
      focusUrlInput() {
        urlInput.focus();
        urlInput.classList.add('bv-input-warn');
      },
      setLoading(loading) {
        startBtn.disabled = Boolean(loading);
        startBtn.textContent = loading ? 'Đang chạy...' : 'Lấy Mã';
      },
      onStartClick(handler) {
        startBtn.addEventListener('click', () => handler(urlInput.value.trim()));
        urlInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            if (!startBtn.disabled) handler(urlInput.value.trim());
          }
        });
      },
      showCode(code) {
        codeVal.textContent = code;
        codeBox.style.display = 'flex';
      },
      showFinalUrl(url) {
        finalLink.href = url;
        finalLink.textContent = url;
        openFinalBtn.href = url;
        finalBox.style.display = 'flex';

        if (prefs.autoRedirect) {
          statusMain.textContent = 'Đang chuyển hướng tới link gốc...';
          setTimeout(() => {
            window.location.href = url;
          }, 600);
        }
      },
    };
  }

  // ==================== OCR & QUEST ENGINE ====================

  const IGNORED_OCR_DOMAINS = ['google.', 'link4m.', 'youtube.'];
  const COMMON_TLDS =
    'io|com|net|vn|org|me|top|vip|club|info|xyz|site|online|pro|app|dev|tv|co|cc|us|uk|ca|de|jp|kr|asia|biz|mobi|pw|live|fun|store|tech|shop|space|website|press|host|ink|wiki|design|blog|art|one|link|click|help|news|lol|lat|cfd|sbs|cyou|icu';

  async function extractDomainFromImage(imageSrc) {
    if (!imageSrc) return '';
    try {
      const boundary = `----BVFormBoundary${Math.random().toString(36).slice(2)}`;
      const parts = [
        `--${boundary}`,
        'Content-Disposition: form-data; name="apikey"',
        '',
        'helloworld',
        `--${boundary}`,
        'Content-Disposition: form-data; name="language"',
        '',
        'eng',
        `--${boundary}`,
        'Content-Disposition: form-data; name="OCREngine"',
        '',
        '2',
      ];

      if (imageSrc.startsWith('data:image/')) {
        parts.push(
          `--${boundary}`,
          'Content-Disposition: form-data; name="base64Image"',
          '',
          imageSrc
        );
      } else {
        parts.push(
          `--${boundary}`,
          'Content-Disposition: form-data; name="url"',
          '',
          imageSrc
        );
      }

      parts.push(`--${boundary}--`, '');

      const res = await requestHttp({
        method: 'POST',
        url: 'https://api.ocr.space/parse/image',
        headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
        data: parts.join('\r\n'),
        timeout: 12000,
      });

      const parsed = JSON.parse(res.text);
      const results = parsed?.ParsedResults;
      if (!Array.isArray(results) || results.length === 0) return '';

      const fullText = results.map((item) => item.ParsedText || '').join('\n');

      const urlMatch = fullText.match(
        /https?:\/\/([a-zA-Z0-9-]{2,}\.[a-zA-Z]{2,}(?:\.[a-zA-Z]{2,})?)/i
      );
      if (urlMatch && !urlMatch[1].includes('*')) {
        return `https://${urlMatch[1].toLowerCase()}`;
      }

      const domainRegex = new RegExp(
        `\\b([a-zA-Z0-9-]{3,}\\.(?:${COMMON_TLDS}))\\b`,
        'gi'
      );
      let match;
      while ((match = domainRegex.exec(fullText)) !== null) {
        const candidate = match[1].toLowerCase();
        const isIgnored = IGNORED_OCR_DOMAINS.some((d) => candidate.includes(d));
        if (!isIgnored) {
          return `https://${candidate}`;
        }
      }

      return '';
    } catch {
      return '';
    }
  }

  function executeClientChallenge(scriptCode, payloadObj) {
    const noop = () => 1;
    const silentConsole = {
      log: noop,
      warn: noop,
      error: noop,
      info: noop,
      exception: noop,
      table: noop,
      trace: noop,
    };
    const runner = new Function(
      'jscd',
      'setInterval',
      'setTimeout',
      'clearInterval',
      'clearTimeout',
      'console',
      scriptCode
    );
    runner(payloadObj, noop, noop, noop, noop, silentConsole);
  }

  function countdownProgress(seconds, ui, label, startPct, endPct) {
    const total = Math.max(1, seconds);
    return new Promise((resolve) => {
      let remaining = total;
      ui.setTimer(remaining);

      const timerId = setInterval(() => {
        remaining -= 1;
        ui.setTimer(remaining);
        const ratio = (total - remaining) / total;
        const pct = startPct + ratio * (endPct - startPct);
        ui.setStatus(`${label} (${Math.max(0, remaining)}s)`, 'Đang chạy ngầm...', pct);

        if (remaining <= 0) {
          clearInterval(timerId);
          resolve();
        }
      }, 1000);
    });
  }

  function findSecondaryPageUrl(html, origin, homeUrl) {
    const escapedOrigin = origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const hrefRegex = new RegExp(`href=["'](${escapedOrigin}/[^"'?#\\s]+)["']`, 'gi');
    const staticExtRegex = /\.(css|js|png|jpg|jpeg|gif|svg|webp|ico|xml|json)$/i;
    const excludedPaths = ['/wp-content/', '/wp-includes/', '/wp-json/', '/feed'];

    let match;
    while ((match = hrefRegex.exec(html)) !== null) {
      const candidateUrl = match[1];
      const isExcluded =
        candidateUrl === homeUrl ||
        staticExtRegex.test(candidateUrl) ||
        excludedPaths.some((p) => candidateUrl.includes(p));

      if (!isExcluded) {
        try {
          return {
            url: candidateUrl,
            pathname: new URL(candidateUrl).pathname,
          };
        } catch {
          return { url: candidateUrl, pathname: '/' };
        }
      }
    }

    return { url: homeUrl, pathname: '/' };
  }

  async function fetchQuestCode(rawUrl, ui) {
    const targetOrigin = normalizeOrigin(rawUrl);
    if (!targetOrigin) {
      throw new Error('URL trang nhiệm vụ không hợp lệ');
    }

    const hostname = new URL(targetOrigin).hostname;
    const homeUrl = `${targetOrigin}/`;

    ui.setStatus(
      'Đang kết nối trang nhiệm vụ...',
      `Đang tìm script trên ${hostname}`,
      10
    );

    const homeRes = await requestHttp({
      method: 'GET',
      url: homeUrl,
      headers: { Referer: 'https://www.google.com/' },
    });

    const widgetMatch = homeRes.text.match(
      /(?:https?:)?\/\/([a-zA-Z0-9.-]+)\/widget\/service(?:-v2)?\.js\?key=([a-zA-Z0-9_-]+)/i
    );
    if (!widgetMatch) {
      throw new Error(`Không tìm thấy script mã trên ${hostname}`);
    }

    const widgetHost = widgetMatch[1];
    const widgetKey = widgetMatch[2];
    const secondary = findSecondaryPageUrl(homeRes.text, targetOrigin, homeUrl);
    const clientId = generateClientId();

    async function runStep(refererUrl, pathname, stepId, isStep2) {
      const serviceRes = await requestHttp({
        method: 'GET',
        url: `https://${widgetHost}/widget/service-v2.js?key=${encodeURIComponent(widgetKey)}`,
        headers: { Referer: refererUrl },
      });

      const serviceCode = serviceRes.text;
      const hexVars = [];
      const hexVarRegex = /var\s+\w+\s*=\s*"((?:\\x[0-9a-fA-F]{2})+)"/g;
      let hexMatch;
      while ((hexMatch = hexVarRegex.exec(serviceCode)) !== null) {
        hexVars.push(decodeHexEscapes(hexMatch[1]));
      }

      let codeToken = hexVars.length > 1 ? hexVars[1] : '';
      if (!codeToken) {
        const zMatch = serviceCode.match(/var\s+z\w+\s*=\s*['"]([0-9a-f]{32})['"]/i);
        if (zMatch) codeToken = zMatch[1];
      }

      const sessionMatch = serviceCode.match(/var\s+\w+\s*=\s*'([0-9a-f]{24})'/i);
      const trafficSession = sessionMatch ? sessionMatch[1] : '';

      const wait1Match = serviceCode.match(/var\s+traffic_wait_time\s*=\s*(\d+)/);
      const wait2Match = serviceCode.match(/var\s+traffic_step_2_wait_time\s*=\s*(\d+)/);
      const waitSeconds = isStep2
        ? wait2Match
          ? parseInt(wait2Match[1], 10)
          : 15
        : wait1Match
          ? parseInt(wait1Match[1], 10)
          : 60;

      if (!codeToken || !trafficSession) {
        throw new Error(`Không lấy được phiên từ ${widgetHost}`);
      }

      const clientPayload = {
        client_id: clientId,
        pathname,
        href: refererUrl,
        hostname,
        screen: window.screen
          ? `${window.screen.width} x ${window.screen.height}`
          : '1920 x 1080',
        browser: 'Chrome',
        browserVersion: '130.0.0.0',
        browserMajorVersion: 130,
        mobile: false,
        os: 'Windows',
        osVersion: '10',
        cookies: true,
        flashVersion: 'no check',
        lang: navigator.language || 'vi-VN',
      };

      const postBody = `traffic_session=${encodeURIComponent(trafficSession)}&key=${encodeURIComponent(widgetKey)}&${new URLSearchParams(clientPayload).toString()}`;

      const clientJsRes = await requestHttp({
        method: 'POST',
        url: `https://${widgetHost}/widget/client.js`,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Origin: targetOrigin,
          Referer: refererUrl,
        },
        data: postBody,
      });

      executeClientChallenge(clientJsRes.text, clientPayload);
      if (!clientPayload.request) {
        throw new Error('Không tạo được request token');
      }

      if (!isStep2) {
        await countdownProgress(waitSeconds + 1, ui, 'Bước 1/2: Đang đợi lấy mã', 15, 75);
      } else {
        await countdownProgress(waitSeconds + 1, ui, 'Bước 2/2: Đang hoàn tất mã', 75, 95);
      }

      const queryParams = new URLSearchParams({
        ...(isStep2 && stepId ? { id: stepId } : {}),
        code: codeToken,
        traffic_session: trafficSession,
        key: widgetKey,
        ...clientPayload,
      });

      const questRes = await requestHttp({
        method: 'GET',
        url: `https://${widgetHost}/widget/get_quest_code.html?${queryParams.toString()}`,
        headers: {
          Origin: targetOrigin,
          Referer: refererUrl,
        },
      });

      let questData;
      try {
        questData = JSON.parse(questRes.text);
      } catch {
        throw new Error('Phản hồi server không hợp lệ');
      }

      if (!questData || !questData.success) {
        throw new Error(questData?.info || 'Server từ chối cấp mã');
      }

      return questData;
    }

    const step1 = await runStep(homeUrl, '/', null, false);
    if (!step1.id && step1.html) {
      return {
        code: String(step1.html).trim(),
        targetOrigin,
        widgetHost,
        widgetKey,
      };
    }

    const step2 = await runStep(secondary.url, secondary.pathname, step1.id, true);
    if (!step2.html) {
      throw new Error('Không nhận được mã ở bước 2');
    }

    return {
      code: String(step2.html).trim(),
      targetOrigin,
      widgetHost,
      widgetKey,
    };
  }

  // ==================== SITE HANDLERS ====================

  const SITE_HANDLERS = [
    {
      id: 'link4m',
      name: 'Link4M',
      match(loc) {
        return (
          /(^|\.)link4m\.(net|com|co|me)$/i.test(loc.hostname) &&
          document.getElementById('captcha-html-wrapper') !== null
        );
      },
      run() {
        const ui = createFloatingUI('Link4M');
        let campaignId = '';
        let isRunning = false;
        let finalResolved = false;

        // Chặn mở tab popup quảng cáo
        const blockPopupTimer = setInterval(() => {
          try {
            if (PAGE_WIN.new_window_url) {
              PAGE_WIN.new_window_url = false;
            }
          } catch {
            // Bỏ qua lỗi truy cập thuộc tính
          }
        }, 300);

        function markFinalUrl(url) {
          if (finalResolved || !url || !/^https?:\/\//i.test(url)) return;
          finalResolved = true;
          clearInterval(blockPopupTimer);
          ui.setStatus('Đã lấy được link gốc', url, 100);
          ui.showFinalUrl(url);
        }

        function hookAjaxIfNeeded() {
          const jq = PAGE_WIN.jQuery || PAGE_WIN.$;
          if (!jq || !jq.ajax || jq.ajax.__bvHooked) return;

          const originalAjax = jq.ajax;
          const hookedAjax = function (settings) {
            if (settings && typeof settings === 'object' && typeof settings.url === 'string') {
              const isTargetEndpoint =
                settings.url.includes('/links/get-link-info') ||
                settings.url.includes('/links/check-captcha');

              if (isTargetEndpoint) {
                const originalSuccess = settings.success;
                settings.success = function (data) {
                  try {
                    if (data && data.success && data.url) {
                      markFinalUrl(data.url);
                    }
                  } catch {
                    // Bỏ qua lỗi callback
                  }
                  if (typeof originalSuccess === 'function') {
                    return originalSuccess.apply(this, arguments);
                  }
                };
              }
            }
            return originalAjax.apply(this, arguments);
          };

          hookedAjax.__bvHooked = true;
          jq.ajax = hookedAjax;
        }

        function watchFinalLinkAndCaptcha(code) {
          ui.showCode(code);

          const jq = PAGE_WIN.jQuery || PAGE_WIN.$;
          const passwordInputs = document.querySelectorAll(
            'input.password, input[name="password"]'
          );
          passwordInputs.forEach((input) => {
            input.value = code;
          });

          const mainForm =
            document.getElementById('main-form') || document.getElementById('main-form-2');
          if (jq && mainForm) {
            PAGE_WIN.check_form = jq(mainForm);
          }

          const recaptchaEl =
            document.getElementById('recaptcha') || document.getElementById('recaptcha-2');
          if (recaptchaEl) {
            recaptchaEl.classList.add('bv-recaptcha-highlight');
            recaptchaEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }

          ui.setStatus(
            `Đã điền mã: ${code}`,
            'Vui lòng giải reCAPTCHA trên trang để lấy link gốc',
            98
          );

          const watchTimer = setInterval(() => {
            if (finalResolved) {
              clearInterval(watchTimer);
              return;
            }

            const getLinkAnchor = document.querySelector('a.get-link[href]');
            if (getLinkAnchor) {
              const href = getLinkAnchor.getAttribute('href');
              if (href && /^https?:\/\//i.test(href)) {
                clearInterval(watchTimer);
                markFinalUrl(href);
                return;
              }
            }

            try {
              const token = PAGE_WIN.grecaptcha?.getResponse?.();
              if (token && token.length > 0 && !PAGE_WIN.checking_form) {
                ui.setStatus('Đã nhận reCAPTCHA', 'Đang lấy link gốc...', 99);
                if (jq && mainForm) {
                  PAGE_WIN.check_form = jq(mainForm);
                }
                if (typeof PAGE_WIN.checkPassword === 'function') {
                  PAGE_WIN.checkPassword();
                }
              }
            } catch {
              // Bỏ qua lỗi khi reCAPTCHA chưa sẵn sàng
            }
          }, 350);
        }

        async function handleStart(rawInput) {
          if (isRunning) return;
          const normalizedOrigin = normalizeOrigin(rawInput);
          if (!normalizedOrigin) {
            ui.setStatus(
              'Chưa có URL hợp lệ',
              'Nhập tên miền trang nhiệm vụ vào ô bên dưới',
              0
            );
            ui.focusUrlInput();
            return;
          }

          ui.setUrlInput(normalizedOrigin);
          isRunning = true;
          ui.setLoading(true);

          try {
            const result = await fetchQuestCode(normalizedOrigin, ui);
            if (campaignId) {
              saveCachedDomain(
                campaignId,
                result.targetOrigin,
                result.widgetHost,
                result.widgetKey
              );
            }
            watchFinalLinkAndCaptcha(result.code);
          } catch (err) {
            ui.setStatus(
              'Không lấy được mã',
              err?.message || 'Lỗi không xác định',
              0
            );
            ui.focusUrlInput();
          } finally {
            isRunning = false;
            ui.setLoading(false);
          }
        }

        ui.onStartClick((val) => handleStart(val));

        function extractPreviewImages() {
          const wrapper = document.getElementById('advertise-html-wrapper');
          let sitePreviewUrl = '';
          let stepImageUrl = '';

          if (wrapper) {
            const dataImages = [];
            wrapper.querySelectorAll('img').forEach((img) => {
              const src = img.getAttribute('src') || '';
              if (src.startsWith('data:image/')) {
                dataImages.push(src);
              } else if (src.includes('/uploads/advertiser/')) {
                sitePreviewUrl = src.startsWith('http')
                  ? src
                  : `${window.location.origin}${src}`;
              }
            });

            if (dataImages.length >= 4) {
              stepImageUrl = dataImages[3];
            } else if (dataImages.length > 0) {
              stepImageUrl = dataImages[dataImages.length - 1];
            }
          }

          return { stepImageUrl, sitePreviewUrl };
        }

        const initPollTimer = setInterval(async () => {
          hookAjaxIfNeeded();

          const form = document.getElementById('main-form');
          if (!form) return;
          clearInterval(initPollTimer);

          const passwordInput = form.querySelector('input[name="password"]');
          if (!passwordInput) {
            ui.setStatus(
              'Link không yêu cầu mã nhiệm vụ',
              'Giải Captcha trên trang để lấy link gốc',
              90
            );
            const noCodeTimer = setInterval(() => {
              const anchor = document.querySelector('a.get-link[href]');
              const href = anchor?.getAttribute('href') || '';
              if (/^https?:\/\//i.test(href)) {
                clearInterval(noCodeTimer);
                markFinalUrl(href);
              }
            }, 350);
            return;
          }

          const campaignInput = form.querySelector('input[name="campaign_id"]');
          campaignId = campaignInput ? campaignInput.value.trim() : '';

          const { stepImageUrl, sitePreviewUrl } = extractPreviewImages();
          ui.setPreviewImages(stepImageUrl, sitePreviewUrl);

          const cachedUrl = getCachedDomain(campaignId);
          if (cachedUrl) {
            ui.setUrlInput(cachedUrl);
            ui.setStatus('Đã nhận diện từ bộ nhớ', `Trang nhiệm vụ: ${cachedUrl}`, 8);
            handleStart(cachedUrl);
            return;
          }

          if (sitePreviewUrl) {
            ui.setStatus(
              'Đang quét tên miền từ ảnh...',
              'Đang phân tích ảnh hướng dẫn...',
              5
            );
            const detectedDomain = await extractDomainFromImage(sitePreviewUrl);
            if (detectedDomain) {
              ui.setUrlInput(detectedDomain);
              ui.setStatus(
                `Quét thành công: ${detectedDomain}`,
                'Bắt đầu lấy mã ngầm...',
                8
              );
              handleStart(detectedDomain);
              return;
            }
          }

          ui.setStatus(
            'Cần nhập tên miền nhiệm vụ',
            'Không tự quét được, vui lòng nhập tên miền từ ảnh gợi ý',
            0
          );
          ui.focusUrlInput();
        }, 400);
      },
    },
  ];

  function bootstrap() {
    for (const handler of SITE_HANDLERS) {
      try {
        if (handler.match(window.location)) {
          handler.run();
          break;
        }
      } catch {
        // Bỏ qua lỗi khi kiểm tra trang
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
