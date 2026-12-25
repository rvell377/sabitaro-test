const fs = require('fs');
const path = require('path');

const baseDir = 'C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011';

function searchInFile(filePath, query) {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split('\n');
    lines.forEach((line, idx) => {
        if (line.includes(query)) {
            console.log(`${path.basename(filePath)}:${idx+1}: ${line.trim()}`);
        }
    });
}

searchInFile(path.join(baseDir, 'index.html'), 'autobuyer');
searchInFile(path.join(baseDir, 'index.html'), 'd1');
searchInFile(path.join(baseDir, 'index.html'), 'd2');
