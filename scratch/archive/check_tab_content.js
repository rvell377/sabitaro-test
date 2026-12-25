const fs = require('fs');
const css = fs.readFileSync('style.css', 'utf8');

css.split('\n').forEach((line, i) => {
    if (line.includes('tab-content') || line.includes('clicker-section') || line.includes('clicker-container')) {
        console.log(`${i+1}: ${line}`);
    }
});
