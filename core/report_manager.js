/**
 * 超次元・錆び落とし職人・錆太郎 - report_manager.js
 * バグ報告の送信、自動検知、およびデバッグデータの出力を管理します。
 */

(function(window) {
    const reportManager = {
        /**
         * 報告を送信・コピーします。
         * @param {string} category 
         * @param {string} desc 
         * @param {boolean} isAuto 
         */
        sendReport: (category, desc, isAuto = false) => {
            const state = window.state || {};
            const reportData = {
                timestamp: new Date().toLocaleString(),
                category: category,
                description: desc + (isAuto ? " (自動検知)" : ""),
                state: { 
                    pts: state.pointsLog ? state.pointsLog.toString() : "N/A", 
                    ip: state.infinityPointsLog ? state.infinityPointsLog.toString() : "N/A", 
                    ep: state.eternityPointsLog ? state.eternityPointsLog.toString() : "N/A", 
                    dims: state.dimensions ? state.dimensions.map(d => d.bought) : [], 
                    ach: state.achievements ? state.achievements.length : 0, 
                    ver: state.version || "Unknown"
                }
            };

            // 1. サーバーへ送信 (ローカル開発環境のみ: 本番HTTPS環境での不要エラー警告を防止)
            const host = (typeof window !== 'undefined' && window.location) ? window.location.hostname : '';
            const proto = (typeof window !== 'undefined' && window.location) ? window.location.protocol : '';
            const isLocalDev = (host === 'localhost' || host === '127.0.0.1' || proto === 'file:');
            if (isLocalDev) {
                fetch('http://localhost:3000/report', { 
                    method: 'POST', 
                    mode: 'cors', 
                    headers: { 'Content-Type': 'application/json' }, 
                    body: JSON.stringify(reportData) 
                })
                .then(res => { 
                    if(res.ok) reportManager.showStatus(isAuto ? "自動報告済み" : "報告を送信しました！");
                })
                .catch(err => console.warn("Report server is not reachable. (This is normal if not running report_server.js)"));
            }

            // 2. クリップボードへコピー (Markdown形式)
            const mdReport = `**【バグ報告】**\n- **カテゴリ:** ${category}\n- **内容:** ${reportData.description}\n- **デバッグデータ:** \`${JSON.stringify(reportData.state)}\`\n- **発生日時:** ${reportData.timestamp}`;
            if (navigator.clipboard && !isAuto) {
                navigator.clipboard.writeText(mdReport).then(() => {
                    console.log("Report copied to clipboard.");
                }).catch(() => {});
            }

            console.log("Bug Reported:", reportData);
        },

        showStatus: (msg) => {
            const el = document.getElementById('report-status');
            if (el) {
                el.textContent = msg;
                el.style.display = 'block';
                setTimeout(() => { el.style.display = 'none'; }, 3000);
            }
        },

        /**
         * 状態の整合性をチェックし、異常があれば報告
         */
        validateState: () => {
            const s = window.state;
            if (!s) return true;

            const checkNaN = (val, name) => {
                if (val instanceof Decimal) {
                    if (isNaN(val.mag) || isNaN(val.layer)) return name;
                } else if (typeof val === 'number' && isNaN(val)) {
                    return name;
                }
                return null;
            };

            const errors = [
                checkNaN(s.pointsLog, "pointsLog"),
                checkNaN(s.infinityPointsLog, "infinityPointsLog"),
                checkNaN(s.eternityPointsLog, "eternityPointsLog")
            ].filter(e => e !== null);

            if (errors.length > 0) {
                reportManager.sendReport("crash", `数値の異常を検知: ${errors.join(", ")}`, true);
                return false;
            }
            return true;
        }
    };

    window.sendReport = reportManager.sendReport;
    window.reportManager = reportManager;
})(window);
