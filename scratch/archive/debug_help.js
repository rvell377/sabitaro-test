const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../data/database.js');
let content = fs.readFileSync(filePath, 'utf8');

const startIndex = content.lastIndexOf('help: [');
console.log('startIndex:', startIndex);
if (startIndex !== -1) {
    console.log('Context around startIndex:');
    console.log(content.slice(startIndex - 50, startIndex + 50));
} else {
    console.log('help: [ not found');
}
