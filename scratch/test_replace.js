const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const filePath = path.join(__dirname, '../data/database.js');
let content = fs.readFileSync(filePath, 'utf8');

const newHelpText = `help: [
        { 
            title: "1. 基本：錆落とし職人の第一歩", 
            color: "var(--color-secondary)", 
            content: "<b>クリックして磨く:</b> 画面中央の錆を磨き、錆（Points）を獲得しましょう！<br><b>次元（T1〜T8）:</b> T1は錆を直接作り、T2はT1を、T3はT2を増やします。このように上の次元が下の次元を自動で増やす「連鎖構造」になっています。<br><b>10個まとめ買い:</b> 同じ次元を10個買うごとに、その次元のスピードが「2倍」（強化でさらに増加）になります！<br><b>処理速度（Tick）:</b> 全ての次元の動作スピードを底上げします。序盤は特に強力なパワーアップ手段です。" 
        },
        { 
            title: "2. 転生：職人の記憶と継承", 
            color: "var(--color-prestige)", 
            content: "<b>実行条件:</b> 錆が 1.00e12 に到達。<br><b>恩恵:</b> 「錆の記憶」（Prestige Points）を獲得！所持しているだけで全次元の生産力が爆発的にアップします。<br><b>リセット対象:</b> 錆、次元の所持数、Tick削減数。<br><b>進め方のコツ:</b> 獲得できる記憶の量が「今持っている量の2倍以上」になるタイミングでこまめに転生を繰り返すのが効率的です。" 
        },
        { 
            title: "3. 無限：限界を超えるビッグクランチ", 
            color: "var(--color-infinity)", 
            content: "<b>実行条件:</b> 錆が 1.79e308（通常の数値限界）に到達。<br><b>恩恵:</b> 世界を崩壊させる「ビッグクランチ」を行い、「∞錆」（Infinity Points）を獲得！これを使用して強力な「無限強化」を取得できます。<br><b>IM4（無限マイルストーン4）の仕様:</b> ビッグクランチを4回達成すると、無限強化の必要コストが **20%割引** になります。もちろん、**強化される効果自体は一切下がりません（引き下げなし）**ので非常にお得です！" 
        },
        { 
            title: "4. 限界突破：数の概念の破壊", 
            color: "#e74c3c", 
            content: "<b>実行条件:</b> 1.00e6 ∞錆を消費して「限界突破」を実行。<br><b>効果:</b> 1.79e308 の壁を突き破り、数値が e1.00e18（10の10の18乗）のような超天文学的領域へ突入します！<br><b>追加要素:</b> 限界突破中のみ有効な実績や、数値の桁数に応じた強力なボーナスが解放されます。" 
        },
        { 
            title: "5. 挑戦と自動化：頼れる自動購入機", 
            color: "var(--color-secondary)", 
            content: "<b>試練（チャレンジ）:</b> 「特定の次元のみ使用可能」などの厳しい制約下で目標数値を目指します。<br><b>報酬:</b> クリアすると、自動で次元やTickを購入してくれる「オートバイヤー」が解放されます！<br><b>完全放置へ:</b> 自動化タブでONにすれば、放置中も最適なタイミングで自動購入・自動転生・自動クランチを行ってくれます。" 
        },
        { 
            title: "6. 次元供犠：下位次元を捧げる覚悟", 
            color: "#c0392b", 
            content: "<b>解放条件:</b> 第8次元（T8）を1個以上所持。<br><b>効果:</b> T1〜T7の所持数をすべて失う代わりに、一番強い **T8の生産力を何百・何千倍にも大強化**します。<br><b>使い所:</b> 生産が停滞してきたら、次元供犠を行ってT8の力を爆発させて一気に壁を突破しましょう！" 
        },
        { 
            title: "7. 永久：永遠に錆びない究極の理", 
            color: "var(--color-eternal)", 
            content: "<b>実行条件:</b> ∞錆（IP）が 1.00e100 に到達。<br><b>恩恵:</b> 「永錆」（Eternity Points）を獲得！<br><b>ルールの書き換え:</b> 永久強化を行えば、ゲーム速度を直接スピードアップさせたり、挑戦を自動で一瞬でクリアできるようになります！<br><b>リセット対象:</b> ∞錆、無限強化、挑戦のクリア状況（強化により一部維持可能）。" 
        },
        { 
            title: "8. 便利機能：時の砂時計と安全なセーブ", 
            color: "#3498db", 
            content: "<b>時の砂時計（オフライン進行）:</b> ゲームを閉じている間、時間は「時の砂時計」に蓄積されます！次にゲームを開いたとき、オフライン中の自動購入や自動クランチ、放置IP獲得がシミュレーションされ、時間を無駄にせず急成長できます。<br><b>セーブデータの保護:</b> セーブデータは \\\`sbt2_\\\` から始まる強力な暗号化（改ざん対策）で守られています。古い形式のデータをロードした場合は「改ざん未検証」の警告が出ますが、そのまま遊べば自動で最新の安全な形式にアップデートされます。" 
        },
        { 
            title: "9. 永久限界突破：真の終焉へ", 
            color: "#ff00ff", 
            content: "<b>実行条件:</b> 10 永錆（EP）を消費して「永久限界突破」を実行。<br><b>真の力:</b> これまで「1回につき1ポイント」だった永錆の獲得量が、現在の∞錆の量に応じて増大（スケーリング）するようになります。<br><b>超次元的成長:</b> 数百、数千のEPを積み重ねることで、錆太郎の野望はもはや誰にも止められない領域へと加速します。" 
        }
    ]`;

const startIndex = content.lastIndexOf('help: [');
console.log('Original content length:', content.length);
console.log('startIndex:', startIndex);

if (startIndex !== -1) {
    const newContent = content.slice(0, startIndex) + newHelpText + '\n};';
    const testPath = path.join(__dirname, 'database_test.js');
    fs.writeFileSync(testPath, newContent, 'utf8');
    
    try {
        execSync(`node -c "${testPath}"`);
        console.log('Syntax check PASSED for database_test.js!');
    } catch (err) {
        console.error('Syntax check FAILED!');
        console.error(err.message);
        
        // エラー箇所の周辺を表示する
        const lines = newContent.split('\n');
        console.log('Error context around line 304 in generated file:');
        for (let i = 295; i <= 315; i++) {
            if (lines[i]) {
                console.log(`${i + 1}: ${lines[i]}`);
            }
        }
    }
} else {
    console.error('help: [ not found');
}
