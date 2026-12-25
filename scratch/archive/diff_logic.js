const fs = require('fs');

const file1 = 'C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/logic/game_logic.js';
const file2 = 'C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/back_ups/game_logic_pre_prestige_autobuyer_tweak.js';
const file3 = 'C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/back_ups/game_logic_pre_prestige_loop_fix.js';

function getDiffLines(f1, f2) {
    const lines1 = fs.readFileSync(f1, 'utf8').split('\n');
    const lines2 = fs.readFileSync(f2, 'utf8').split('\n');
    console.log(`Comparing ${f1} vs ${f2}`);
    console.log(`Lines: ${lines1.length} vs ${lines2.length}`);
    // Compare line-by-line around 700-750
    for (let i = 700; i < 760; i++) {
        const l1 = lines1[i] ? lines1[i].trim() : '';
        const l2 = lines2[i] ? lines2[i].trim() : '';
        if (l1 !== l2) {
            console.log(`Line ${i+1}:`);
            console.log(`  File1: ${l1}`);
            console.log(`  File2: ${l2}`);
        }
    }
}

getDiffLines(file1, file2);
getDiffLines(file1, file3);
