const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const REPORT_FILE = path.join(__dirname, 'BUG_REPORTS.md');

// レート制限用変数
let consecutiveCount = 0;
let lastRequestTime = 0;
let lastProcessedTime = 0;

const server = http.createServer((req, res) => {
    // CORS設定
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
    }

    // 接続テスト用 (ブラウザで http://localhost:3000 を開くと表示される)
    if (req.method === 'GET' && req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end('<h1>✅ 報告受信サーバーは正常に動作しています</h1><p>ゲームからの報告を待機中です。</p>');
        return;
    }

    if (req.method === 'POST' && req.url === '/report') {
        const now = Date.now();
        
        // 連続リクエストの判定 (2秒以内の再送を連続とみなす)
        if (now - lastRequestTime < 2000) {
            consecutiveCount++;
        } else {
            consecutiveCount = 1;
        }
        lastRequestTime = now;

        // 10回以上連続した場合、10秒のクールダウンを強制
        if (consecutiveCount >= 10) {
            if (now - lastProcessedTime < 10000) {
                console.warn(`⚠️ 警告: 報告頻度が極端に高いため制限中 (${consecutiveCount}連続中)。次の受け入れまで残り ${Math.ceil((10000 - (now - lastProcessedTime))/1000)}s`);
                res.writeHead(429, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'error', message: 'Too many requests. Please wait.' }));
                return;
            }
        }

        let body = '';
        req.on('data', chunk => { body += chunk.toString(); });
        req.on('end', () => {
            console.log('📩 データの受信を開始しました...');
            try {
                const data = JSON.parse(body);
                const reportEntry = `\n---\n### 🤖 自動報告 (${data.timestamp})\n- **カテゴリ:** ${data.category}\n- **内容:** ${data.description}\n- **デバッグデータ:** \`${JSON.stringify(data.state)}\`\n`;
                
                fs.appendFileSync(REPORT_FILE, reportEntry);
                console.log(`✅ [${data.category}] 報告を ${REPORT_FILE} に記録しました。 (連続回数: ${consecutiveCount})`);
                
                lastProcessedTime = Date.now();
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'success' }));
            } catch (e) {
                console.error('❌ 受信データの解析に失敗しました:', e.message);
                res.writeHead(400);
                res.end('Invalid JSON');
            }
        });
    } else {
        res.writeHead(404);
        res.end();
    }
});

server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌ エラー: ポート ${PORT} は既に使用されています。他のサーバーが動いていないか確認してください。`);
    } else {
        console.error('❌ サーバーエラー:', err.message);
    }
});

server.listen(PORT, () => {
    console.log(`🚀 サーバー起動: http://localhost:${PORT}`);
    console.log(`ブラウザで上のURLを開き、「正常に動作しています」と表示されるか確認してください。`);
});
