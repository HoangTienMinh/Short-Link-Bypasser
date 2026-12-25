(() => {
  'use strict';

  const CONFIG = {
    BRAND_NAME: 'HoangTienMinh V29.08.2011',
    SERVER_NAME: 'INFINITE HORIZONS',
    DISCORD_URL: 'https://discord.gg/UZp6tmR5Sp',
    AVATAR_URL: 'https://cdn.upanhlaylink.com/i/gxhLGBIa.png',
    STORAGE_KEY: 'htm_layma_panel_state_v1',
  };

  /* ==========================================================================
   * 1) GM API SHIM & GLOBAL BRIDGE (Giữ nguyên tương thích từ loader.txt)
   * ========================================================================== */
  const root = typeof globalThis !== 'undefined' ? globalThis : self;

  const GM_SHIM = {
    info: typeof GM_info !== 'undefined' ? GM_info : { script: { name: CONFIG.BRAND_NAME, version: '29.08.2011' } },
    unsafeWindow: typeof unsafeWindow !== 'undefined' ? unsafeWindow : window,
    getValue: (k, d) => (typeof GM_getValue === 'function' ? GM_getValue(k, d) : d),
    setValue: (k, v) => (typeof GM_setValue === 'function' ? GM_setValue(k, v) : undefined),
    deleteValue: (k) => (typeof GM_deleteValue === 'function' ? GM_deleteValue(k) : undefined),
    listValues: () => (typeof GM_listValues === 'function' ? GM_listValues() : []),
    xmlhttpRequest: typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest : null,
    download: typeof GM_download === 'function' ? GM_download : null,
    cookie: typeof GM_cookie !== 'undefined' ? GM_cookie : null,
    webRequest: typeof GM_webRequest === 'function' ? GM_webRequest : null,
    cloneInto: typeof cloneInto === 'function' ? cloneInto : (obj) => obj,
    exportFunction: typeof exportFunction === 'function' ? exportFunction : (fn) => fn,
  };

  try {
    if (!root.GM_SHIM) {
      Object.defineProperty(root, 'GM_SHIM', {
        value: GM_SHIM,
        configurable: false,
        enumerable: false,
        writable: false,
      });
    }
  } catch (_) {}

  /* ==========================================================================
   * 2) ORIGINAL LOADER / VM PAYLOAD HOOK
   *    Dán toàn bộ lõi code gốc từ file loader.txt vào bên trong hàm này
   *    nếu muốn giữ nguyên 100% logic VM/opcode gốc.
   * ========================================================================== */
  function runCorePayload() {
    try {
      // >>> [ORIGINAL_LOADER_PAYLOAD_START] <<<
      // (Đặt nguyên văn mã nguồn loader.txt gốc của bạn tại đây)
      // >>> [ORIGINAL_LOADER_PAYLOAD_END] <<<
      console.info(
        `%c[${CONFIG.BRAND_NAME}]%c Đã khởi tạo GM_SHIM & giao diện thành công.`,
        'color:#38bdf8;font-weight:bold;',
        'color:#e2e8f0;'
      );
    } catch (err) {
      console.error(`[${CONFIG.BRAND_NAME}] Lỗi khi chạy core payload:`, err);
    }
  }

  /* ==========================================================================
   * 3) PERSONALIZED UI — LIQUID GLASS & ANIMATED RAINBOW GLOW
   * ========================================================================== */
  const STYLES = `
    @keyframes htmRainbowFlow {
      0%   { background-position: 0% 50%; }
      50%  { background-position: 100% 50%; }
      100% { background-position: 0% 50%; }
    }

    #htm-fab-wrap {
      position: fixed;
      right: 18px;
      bottom: 18px;
      z-index: 2147483646;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      user-select: none;
    }

    #htm-fab {
      position: relative;
      width: 54px;
      height: 54px;
      border-radius: 50%;
      padding: 2px;
      cursor: pointer;
      background: linear-gradient(120deg, #ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff2d55);
      background-size: 300% 300%;
      animation: htmRainbowFlow 6s ease infinite;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35), 0 0 18px rgba(56, 189, 248, 0.35);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    #htm-fab:hover {
      transform: scale(1.08);
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45), 0 0 24px rgba(168, 85, 247, 0.55);
    }

    #htm-fab img {
      width: 100%;
      height: 100%;
      border-radius: 50%;
      object-fit: cover;
      display: block;
      background: #0f172a;
      border: 1px solid rgba(255, 255, 255, 0.25);
    }

    #htm-panel {
      position: fixed;
      right: 18px;
      bottom: 84px;
      width: 310px;
      max-width: calc(100vw - 36px);
      border-radius: 20px;
      padding: 2px;
      z-index: 2147483645;
      background: linear-gradient(135deg, rgba(56, 189, 248, 0.75), rgba(168, 85, 247, 0.75), rgba(244, 63, 94, 0.75));
      background-size: 250% 250%;
      animation: htmRainbowFlow 8s ease infinite;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      transition: opacity 0.22s ease, transform 0.22s ease;
    }

    #htm-panel.htm-hidden {
      opacity: 0;
      pointer-events: none;
      transform: translateY(12px) scale(0.96);
    }

    .htm-glass-inner {
      border-radius: 18px;
      padding: 16px;
      background: rgba(15, 23, 42, 0.72);
      backdrop-filter: blur(20px) saturate(160%);
      -webkit-backdrop-filter: blur(20px) saturate(160%);
      border: 1px solid rgba(255, 255, 255, 0.14);
      color: #f8fafc;
    }

    .htm-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }

    .htm-avatar {
      width: 46px;
      height: 46px;
      border-radius: 14px;
      object-fit: cover;
      border: 1px solid rgba(255, 255, 255, 0.28);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
      flex-shrink: 0;
    }

    .htm-title {
      font-size: 14px;
      font-weight: 700;
      line-height: 1.25;
      background: linear-gradient(90deg, #e0f2fe, #c4b5fd, #fbcfe8);
      -webkit-background-clip: text;
      background-clip: text;
      color: transparent;
    }

    .htm-subtitle {
      font-size: 11px;
      color: #94a3b8;
      margin-top: 2px;
      letter-spacing: 0.4px;
    }

    .htm-status-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 12px;
    }

    .htm-stat {
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.09);
      border-radius: 12px;
      padding: 8px 10px;
      font-size: 11px;
    }

    .htm-stat-label {
      color: #94a3b8;
      display: block;
      margin-bottom: 2px;
    }

    .htm-stat-value {
      font-weight: 600;
      color: #34d399;
    }

    .htm-stat-value.warn {
      color: #fbbf24;
    }

    .htm-actions {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .htm-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 9px 12px;
      border-radius: 12px;
      border: 1px solid rgba(255, 255, 255, 0.16);
      background: rgba(255, 255, 255, 0.09);
      color: #f8fafc;
      font-size: 12.5px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      transition: background 0.18s ease, transform 0.15s ease;
    }

    .htm-btn:hover {
      background: rgba(255, 255, 255, 0.18);
      transform: translateY(-1px);
    }

    .htm-btn-discord {
      background: linear-gradient(135deg, rgba(88, 101, 242, 0.85), rgba(114, 137, 218, 0.85));
      border-color: rgba(255, 255, 255, 0.25);
    }

    .htm-btn-discord:hover {
      background: linear-gradient(135deg, #5865f2, #7289da);
    }

    .htm-footer {
      margin-top: 10px;
      text-align: center;
      font-size: 10.5px;
      color: rgba(226, 232, 240, 0.65);
    }

    @media (max-width: 480px) {
      #htm-panel {
        right: 12px;
        bottom: 78px;
        width: calc(100vw - 24px);
      }
      #htm-fab-wrap {
        right: 12px;
        bottom: 12px;
      }
      #htm-fab {
        width: 48px;
        height: 48px;
      }
    }
  `;

  function injectStyles() {
    if (typeof GM_addStyle === 'function') {
      GM_addStyle(STYLES);
      return;
    }
    const style = document.createElement('style');
    style.textContent = STYLES;
    (document.head || document.documentElement).appendChild(style);
  }

  function mountUI() {
    if (document.getElementById('htm-fab-wrap')) return;
    injectStyles();

    const isOpen = GM_SHIM.getValue(CONFIG.STORAGE_KEY, false) === true;
    const xhrReady = Boolean(GM_SHIM.xmlhttpRequest);
    const cookieReady = Boolean(GM_SHIM.cookie);

    const wrap = document.createElement('div');
    wrap.id = 'htm-fab-wrap';
    wrap.innerHTML = `
      <div id="htm-fab" title="${CONFIG.BRAND_NAME}">
        <img src="${CONFIG.AVATAR_URL}" alt="${CONFIG.BRAND_NAME}" />
      </div>
    `;

    const panel = document.createElement('div');
    panel.id = 'htm-panel';
    if (!isOpen) panel.classList.add('htm-hidden');

    panel.innerHTML = `
      <div class="htm-glass-inner">
        <div class="htm-header">
          <img class="htm-avatar" src="${CONFIG.AVATAR_URL}" alt="${CONFIG.BRAND_NAME}" />
          <div>
            <div class="htm-title">${CONFIG.BRAND_NAME}</div>
            <div class="htm-subtitle">${CONFIG.SERVER_NAME} • Userscript</div>
          </div>
        </div>

        <div class="htm-status-grid">
          <div class="htm-stat">
            <span class="htm-stat-label">GM XHR</span>
            <span class="htm-stat-value ${xhrReady ? '' : 'warn'}">${xhrReady ? 'Sẵn sàng' : 'Không cấp'}</span>
          </div>
          <div class="htm-stat">
            <span class="htm-stat-label">GM Cookie</span>
            <span class="htm-stat-value ${cookieReady ? '' : 'warn'}">${cookieReady ? 'Sẵn sàng' : 'Không cấp'}</span>
          </div>
        </div>

        <div class="htm-actions">
          <a class="htm-btn htm-btn-discord" href="${CONFIG.DISCORD_URL}" target="_blank" rel="noopener noreferrer">
            Tham gia Discord
          </a>
          <button type="button" class="htm-btn" id="htm-reload-btn">
            Chạy lại Core Loader
          </button>
        </div>

        <div class="htm-footer">
          © ${CONFIG.BRAND_NAME} • ${CONFIG.SERVER_NAME}
        </div>
      </div>
    `;

    document.documentElement.appendChild(panel);
    document.documentElement.appendChild(wrap);

    const fab = document.getElementById('htm-fab');
    fab.addEventListener('click', () => {
      const hidden = panel.classList.toggle('htm-hidden');
      GM_SHIM.setValue(CONFIG.STORAGE_KEY, !hidden);
    });

    const reloadBtn = document.getElementById('htm-reload-btn');
    reloadBtn.addEventListener('click', () => {
      runCorePayload();
      reloadBtn.textContent = 'Đã kích hoạt lại!';
      setTimeout(() => {
        reloadBtn.textContent = 'Chạy lại Core Loader';
      }, 1500);
    });
  }

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand(`Mở / Ẩn ${CONFIG.BRAND_NAME}`, () => {
      const panel = document.getElementById('htm-panel');
      if (panel) panel.classList.toggle('htm-hidden');
    });
    GM_registerMenuCommand('Tham gia Discord', () => {
      if (typeof GM_openInTab === 'function') {
        GM_openInTab(CONFIG.DISCORD_URL, { active: true });
      } else {
        window.open(CONFIG.DISCORD_URL, '_blank', 'noopener,noreferrer');
      }
    });
  }

  // Khởi chạy lõi ngay lập tức (run-at document-start)
  runCorePayload();

  // Gắn giao diện khi DOM đã sẵn sàng
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountUI, { once: true });
  } else {
    mountUI();
  }
})();
