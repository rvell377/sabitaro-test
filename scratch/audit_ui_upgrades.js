const fs = require('fs');
const path = require('path');
const vm = require('vm');

// --- 1. Mock Browser Environment ---
const windowMock = {
    location: { reload: () => {} },
    localStorage: {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
    },
    confirm: () => true,
    alert: () => {},
};

global.window = global;

const domElements = {};
global.document = {
    getElementById: (id) => {
        if (!domElements[id]) {
            domElements[id] = {
                textContent: '',
                style: { display: '' },
                classList: {
                    add: () => {},
                    remove: () => {},
                    toggle: () => {}
                },
                setAttribute: () => {},
                removeAttribute: () => {},
                appendChild: function(child) {
                    this.children.push(child);
                },
                children: [],
                innerHTML: ''
            };
        }
        return domElements[id];
    },
    createElement: (tag) => {
        const el = {
            textContent: '',
            style: { display: '' },
            classList: {
                add: () => {},
                remove: () => {},
                toggle: () => {}
            },
            setAttribute: () => {},
            removeAttribute: () => {},
            appendChild: function(child) {
                this.children.push(child);
            },
            children: [],
            innerHTML: ''
        };
        return el;
    },
    querySelectorAll: () => [],
    body: {
        classList: {
            add: () => {},
            remove: () => {},
            toggle: () => {},
            contains: () => false
        },
        setAttribute: () => {},
        removeAttribute: () => {}
    }
};

global.domElements = domElements;

const Decimal = require('../break_eternity.js');
global.Decimal = Decimal;

const loadScript = (relativePath) => {
    const fullPath = path.join(__dirname, relativePath);
    let code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code);
};

loadScript('../core/math_utils.js');
loadScript('../data/database.js');
loadScript('../logic/calc_logic.js');
loadScript('../logic/game_logic.js');
loadScript('../ui/ui_formatter.js');
loadScript('../ui/ui_templates.js');
loadScript('../ui/ui_manager.js');

// Stub out some setup methods
uiManager.setupTabNavigation = () => {};
uiManager.setupFocusNavigation = () => {};
uiManager.setupEventListeners = () => {};

// Define initial state mock
global.state = {
    pointsLog: new Decimal(0),
    isInfinityBroken: false,
    upgrades: [],
    infinityUpgrades: [],
    eternalUpgrades: [],
    dimensions: Array.from({ length: 8 }, () => ({ countLog: new Decimal(-Infinity), bought: 0 })),
    helpItemsViewed: [],
    historyLog: { prestige: [], infinity: [], eternity: [] }
};

console.log("=== RUNNING UI UPGRADE AUDIT ===");

// Initialize UI
uiManager.init();

// 1. Verify that cards have correct ID
const biUpg1Card = domElements['upg-card-bi_rust_upg_1'];
if (biUpg1Card) {
    console.log("✅ SUCCESS: Card for bi_rust_upg_1 was created with correct ID!");
} else {
    console.error("❌ FAILURE: Card for bi_rust_upg_1 was not found!");
}

// 2. Verify sorting order
// We want to ensure that upgrades are sorted by costLog. Let's see the order of children in upgradeList.
const children = domElements['upgrade-list'].children;
const orderedIds = children.map(c => c.id.replace('upg-card-', ''));
console.log("Generated upgrades in order:", orderedIds);

const getCostLog = (u) => (u.costLog !== undefined ? u.costLog : Math.log10(u.cost || 1));
let lastCostLog = -Infinity;
let isSorted = true;
orderedIds.forEach(id => {
    const u = GAME_DATA.upgrades.find(x => x.id === id);
    const costLog = getCostLog(u);
    if (costLog < lastCostLog) {
        isSorted = false;
    }
    lastCostLog = costLog;
});

if (isSorted) {
    console.log("✅ SUCCESS: Upgrades are correctly sorted by costLog!");
} else {
    console.error("❌ FAILURE: Upgrades are NOT sorted correctly by costLog!");
}

// 3. Test conditional visibility
global.currentTab = 'upgrades';

// Case A: isInfinityBroken = false, pointsLog = 0
state.isInfinityBroken = false;
state.pointsLog = new Decimal(0);
uiManager.update(true);
const visibleCaseA = orderedIds.filter(id => domElements[`upg-card-${id}`].style.display !== 'none');
console.log("Visible upgrades (Broken=false, Points=0):", visibleCaseA.length);
if (visibleCaseA.includes('bi_rust_upg_1')) {
    console.error("❌ FAILURE: bi_rust_upg_1 is visible when it should be hidden!");
} else {
    console.log("✅ SUCCESS: bi_rust_upg_1 is hidden when infinity is not broken!");
}

// Case B: isInfinityBroken = true, pointsLog = 300
state.isInfinityBroken = true;
state.pointsLog = new Decimal(300);
uiManager.update(true);
const visibleCaseB = orderedIds.filter(id => domElements[`upg-card-${id}`].style.display !== 'none');
console.log("Visible upgrades (Broken=true, Points=300):", visibleCaseB.length);
if (visibleCaseB.includes('bi_rust_upg_1')) {
    console.error("❌ FAILURE: bi_rust_upg_1 is visible when pointsLog < 308.25!");
} else {
    console.log("✅ SUCCESS: bi_rust_upg_1 is hidden when pointsLog < 308.25!");
}

// Case C: isInfinityBroken = true, pointsLog = 310
state.isInfinityBroken = true;
state.pointsLog = new Decimal(310);
uiManager.update(true);
const visibleCaseC = orderedIds.filter(id => domElements[`upg-card-${id}`].style.display !== 'none');
console.log("Visible upgrades (Broken=true, Points=310):", visibleCaseC.length);
if (visibleCaseC.includes('bi_rust_upg_1')) {
    console.log("✅ SUCCESS: bi_rust_upg_1 is visible when pointsLog >= 308.25 and infinity broken!");
} else {
    console.error("❌ FAILURE: bi_rust_upg_1 is hidden when it should be visible!");
}
