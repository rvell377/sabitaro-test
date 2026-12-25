const fs = require('fs');
const path = require('path');

// Mock browser environment
global.window = global;
global.document = {
    addEventListener: () => {},
    getElementById: (id) => {
        if (id === 'autobuyer-list') {
            return {
                innerHTML: '',
                appendChild: (el) => {
                    console.log(`[DOM] Appended autobuyer: ${el.innerHTML.replace(/\s+/g, ' ')}`);
                }
            };
        }
        return { textContent: '', style: {} };
    },
    createElement: (tag) => {
        return {
            style: {},
            innerHTML: ''
        };
    }
};
global.navigator = {};
global.location = { reload: () => {} };

// Load real break_eternity.js
const Decimal = require("C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/break_eternity.js");
global.Decimal = Decimal;

// Helper global math functions
global.decLt = (a, b) => new Decimal(a).lt(b);
global.decGte = (a, b) => new Decimal(a).gte(b);
global.decGt = (a, b) => new Decimal(a).gt(b);
global.decLte = (a, b) => new Decimal(a).lte(b);
global.addLog = (a, b) => new Decimal(a).add(b); // simplifed
global.formatLog = (a) => new Decimal(a).toString();

// Load database
const dbCode = fs.readFileSync("C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/data/database.js", 'utf8');
eval(dbCode); // Defines GAME_DATA

// Load state_manager
const smCode = fs.readFileSync("C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/core/state_manager.js", 'utf8');
eval(smCode); // Defines stateManager, state

// Load game_logic
const glCode = fs.readFileSync("C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/logic/game_logic.js", 'utf8');
eval(glCode); // Defines gameLogic

// Load ui_manager
const uiCode = fs.readFileSync("C:/Users/rechu/Downloads/wanwan/mmm-website/sabitaro_v011/ui/ui_manager.js", 'utf8');
eval(uiCode); // Defines uiManager

console.log("=== Initial State Autobuyers UI Audit ===");
state.infinityCount = 1; // Simulate post-BC
console.log("isPostBC:", gameLogic.isPostBC());
console.log("challengeLevels:", state.challengeLevels);
console.log("eternalUpgrades:", state.eternalUpgrades);

uiManager.elements = {
    autobuyerList: document.getElementById('autobuyer-list')
};

uiManager.updateAutobuyerUI();
