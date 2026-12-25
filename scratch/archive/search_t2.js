const fs = require('fs');
const path = require('path');

const baseDir = 'C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011';

function searchInFile(filePath, query) {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    lines.forEach((line, idx) => {
        if (line.includes(query)) {
            console.log(`${path.relative(baseDir, filePath)}:${idx+1}: ${line.trim()}`);
        }
    });
}

console.log("=== Searching for 'd2' ===");
searchInFile(path.join(baseDir, 'ui/ui_manager.js'), 'd2');
searchInFile(path.join(baseDir, 'logic/game_logic.js'), 'd2');

console.log("=== Searching for 'T2' ===");
searchInFile(path.join(baseDir, 'ui/ui_manager.js'), 'T2');
searchInFile(path.join(baseDir, 'logic/game_logic.js'), 'T2');
