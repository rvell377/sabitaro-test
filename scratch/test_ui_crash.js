const fs = require('fs');
const path = require('path');

// 1. 環境のモック
global.window = global;
global.Decimal = require('../break_eternity.js');

// document の最小限のモック
const elementMock = {
    textContent: "",
    style: {},
    classList: {
        toggle: () => {},
        add: () => {},
        remove: () => {}
    },
    addEventListener: () => {},
    setAttribute: () => {},
    innerHTML: ""
};

global.document = {
    getElementById: (id) => {
        return { ...elementMock };
    },
    createElement: () => ({ ...elementMock }),
    body: {
        setAttribute: () => {},
        appendChild: () => {}
    }
};

// 2. コードの評価ロード
eval(fs.readFileSync(path.join(__dirname, '../data/database.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../core/math_utils.js'), 'utf8'));

// state のモック作成
global.state = {
    pointsLog: new Decimal(3000),
    tickCostLog: new Decimal(2500),
    tickReductionCount: 0,
    prestigePointsLog: new Decimal(-Infinity),
    infinityPointsLog: new Decimal(-Infinity),
    eternityPointsLog: new Decimal(-Infinity),
    prestigeCount: 0,
    totalPrestigeCount: 0,
    infinityCount: 0,
    eternalCount: 0,
    isInfinityBroken: true,
    isEternityBroken: false,
    notation: "Scientific",
    upgrades: [],
    infinityUpgrades: [],
    eternalUpgrades: [],
    autobuyers: {
        prestige: false,
        crunch: false
    },
    dimensions: Array.from({ length: 8 }, (_, i) => ({
        countLog: new Decimal(-Infinity),
        bought: 0,
        costLog: new Decimal(1)
    }))
};

eval(fs.readFileSync(path.join(__dirname, '../logic/game_logic.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../ui/ui_formatter.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../ui/ui_templates.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../ui/ui_mobile.js'), 'utf8'));
eval(fs.readFileSync(path.join(__dirname, '../ui/ui_manager.js'), 'utf8'));

// uiManager の要素をモックで埋める
const elements = {};
const elIds = [
    'point-display', 'tick-btn', 'prestige-btn', 'prestige-gain', 
    'prestige-area', 'prestige-points', 'prestige-multiplier',
    'infinity-btn', 'infinity-label', 'infinity-gain-area', 'infinity-gain',
    'infinity-area', 'infinity-points', 'tab-btn-infinity', 'tab-btn-eternal',
    'tab-btn-automation', 'tab-btn-challenges', 'tab-btn-milestones',
    'break-infinity-btn', 'break-eternity-btn', 'sacrifice-container',
    'sacrifice-multiplier', 'sacrifice-multiplier-prev', 'sacrifice-mult-area',
    'sacrifice-mult', 'eternity-gain', 'eternity-btn', 'eternity-area',
    'eternity-points', 'challenge-info', 'challenge-name', 'offline-modal',
    'history-container', 'stat-container', 'debug-speed-status'
];
elIds.forEach(id => {
    elements[id.replace(/-([a-z])/g, (g) => g[1].toUpperCase())] = document.getElementById(id);
});
uiManager.elements = elements;

console.log('--- Running uiManager.update with pointsLog = 3000 ---');
try {
    uiManager.update(true);
    console.log('SUCCESS: uiManager.update completed without errors!');
} catch (e) {
    console.error('CRASH in uiManager.update:', e);
}

// 別の状態（自動プレステージなど）のテスト
console.log('--- Testing gameLogic.getTickAffordable with various buyQuantities ---');
try {
    console.log('buyQuantity = 1:', gameLogic.getTickAffordable('1'));
    console.log('buyQuantity = 10:', gameLogic.getTickAffordable('10'));
    console.log('buyQuantity = max:', gameLogic.getTickAffordable('max'));
} catch (e) {
    console.error('CRASH in getTickAffordable:', e);
}
