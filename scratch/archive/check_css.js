const fs = require('fs');
const css = fs.readFileSync('style.css', 'utf8');

const patterns = ['clicker', 'tab-content', 'cryst-', 'fixed-header', 'transform', 'filter', 'contain', 'perspective'];
patterns.forEach(p => {
    const lines = css.split('\n');
    lines.forEach((line, idx) => {
        if (line.includes(p)) {
            console.log(`[${p}] L${idx+1}: ${line.trim()}`);
        }
    });
});
