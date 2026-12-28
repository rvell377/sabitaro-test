/**
 * 超次元・錆び落とし職人・錆太郎 - netlify_migration_bridge.js
 * 旧公開先 (mmm2025.netlify.app) へアクセスされた際、
 * 1) ?legacy=1 指定時は旧版をそのまま起動
 * 2) セーブデータが無ければ即座に本番 GitHub Pages へリダイレクト
 * 3) セーブデータがあれば URL フラグメント (#import=...) による 1クリック自動引継ぎ画面を表示
 * ※ GitHub Pages / localhost / file: 等では完全に無動作。
 */
(function(window) {
    const LEGACY_HOST = 'mmm2025.netlify.app';
    const TARGET_URL = 'https://rvell377.github.io/rvell377-sabitaro/';
    const SAVE_KEY = 'sabitaro-save-v010';
    const SALT = 'sabitaro_secure_salt_2026_x9z';

    function buildTransferPayload(raw) {
        if (!raw || typeof raw !== 'string') return '';
        const trimmed = raw.trim();
        if (trimmed.startsWith('sbt3_')) return trimmed;
        // 生JSONの場合は sbt3_ へ圧縮署名して URL フラグメント長を最小化 (約2〜3KB)
        if (trimmed.startsWith('{') && typeof LZString !== 'undefined' && typeof securityUtils !== 'undefined' && typeof securityUtils.sha256 === 'function') {
            try {
                const utf8Str = unescape(encodeURIComponent(trimmed));
                const signature = securityUtils.sha256(utf8Str + SALT);
                const compressed = LZString.compressToBase64(utf8Str + '|' + signature);
                return 'sbt3_' + compressed;
            } catch (e) {
                console.warn('Bridge compression fallback:', e);
            }
        }
        return trimmed;
    }

    function showMigrationOverlay(payload) {
        const render = () => {
            if (!document.body || document.getElementById('netlify-migration-overlay')) return;
            const targetWithHash = TARGET_URL + '#import=' + encodeURIComponent(payload);
            const legacyUrl = (window.location.pathname || '') + '?legacy=1';

            const overlay = document.createElement('div');
            overlay.id = 'netlify-migration-overlay';
            overlay.style.cssText = 'position:fixed;inset:0;z-index:999999;background:rgba(10,12,18,0.96);color:#f5f5f5;display:flex;align-items:center;justify-content:center;padding:20px;font-family:sans-serif;';
            overlay.innerHTML = `
                <div style="max-width:480px;width:100%;background:#181c26;border:2px solid #a26bfd;border-radius:14px;padding:24px;box-shadow:0 12px 40px rgba(0,0,0,0.65);text-align:center;">
                    <h2 style="margin:0 0 10px 0;color:#a26bfd;font-size:1.3rem;">🚀 錆太郎は新URLへ移行しました</h2>
                    <p style="font-size:0.9rem;line-height:1.6;color:#d0d4dc;margin:0 0 18px 0;">
                        このブラウザに旧サイトのセーブデータが見つかりました。<br>
                        下のボタンから <b>1クリックでデータを引き継いで新版へ移動</b> できます。
                    </p>
                    <a id="bridge-migrate-btn" href="${targetWithHash}" style="display:block;width:100%;box-sizing:border-box;padding:14px 16px;margin-bottom:10px;background:linear-gradient(135deg,#8e44ad,#a26bfd);color:#fff;font-weight:bold;font-size:1rem;text-decoration:none;border-radius:8px;">
                        ✨ データを引き継いで新版へ移動
                    </a>
                    <button id="bridge-copy-btn" type="button" style="width:100%;padding:10px 14px;margin-bottom:14px;background:#2a3040;color:#e0e6f0;border:1px solid #445;border-radius:8px;cursor:pointer;font-size:0.88rem;">
                        📋 セーブ文字列をコピー（手動バックアップ用）
                    </button>
                    <div style="font-size:0.82rem;color:#9aa3b2;">
                        <a href="${legacyUrl}" style="color:#7fb3ff;text-decoration:underline;">🕰️ 旧版をこのまま開く (?legacy=1)</a>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);

            const copyBtn = document.getElementById('bridge-copy-btn');
            if (copyBtn) {
                copyBtn.addEventListener('click', () => {
                    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                        navigator.clipboard.writeText(payload).then(() => {
                            copyBtn.textContent = '✅ コピーしました！';
                        }).catch(() => {});
                    }
                });
            }
        };
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', render);
        } else {
            render();
        }
    }

    function runBridge(locOverride) {
        const loc = locOverride || (typeof window !== 'undefined' ? window.location : null);
        if (!loc || loc.hostname !== LEGACY_HOST) return 'noop_host';

        const search = loc.search || '';
        if (/[?&]legacy=1(&|$)/.test(search)) return 'legacy_mode';

        const raw = (typeof localStorage !== 'undefined') ? localStorage.getItem(SAVE_KEY) : null;
        if (!raw) {
            if (typeof loc.replace === 'function') loc.replace(TARGET_URL);
            return 'redirect_empty';
        }

        const payload = buildTransferPayload(raw);
        showMigrationOverlay(payload);
        return 'show_bridge';
    }

    window.netlifyMigrationBridge = {
        LEGACY_HOST,
        TARGET_URL,
        buildTransferPayload,
        runBridge
    };

    // 自動起動 (mmm2025.netlify.app 上でのみ作動)
    runBridge();
})(window);
