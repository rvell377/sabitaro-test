const fs = require('fs');

const file1 = 'C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/ui/ui_manager.js';
const file2 = 'C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/back_ups/ui_manager_pre_dimension_dom_fix.js';
const file3 = 'C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/back_ups/ui_manager_v0160_pre_bug_fixes.js';

function getDiffLines(f1, f2) {
    const lines1 = fs.readFileSync(f1, 'utf8').split('\n');
    const lines2 = fs.readFileSync(f2, 'utf8').split('\n');
    console.log(`Comparing ${f1} vs ${f2}`);
    console.log(`Lines: ${lines1.length} vs ${lines2.length}`);
    for (let i = 1200; i < 1280; i++) {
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
