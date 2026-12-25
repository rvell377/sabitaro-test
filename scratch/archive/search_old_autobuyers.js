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

const targetDir = path.join(baseDir, 'past_files/~ver0.1.5.0');
fs.readdirSync(targetDir).forEach(file => {
    if (file.startsWith('ui_manager') && file.endsWith('.js')) {
        searchInFile(path.join(targetDir, file), 'addBuyer');
    }
});
