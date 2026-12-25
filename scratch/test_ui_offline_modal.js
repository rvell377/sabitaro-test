// test_ui_offline_modal.js
const fs = require('fs');
const vm = require('vm');
const Decimal = require('../break_eternity.js');

global.window = global;
global.Decimal = Decimal;
global.decGt = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.gt(db);
};
global.decGte = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.gte(db);
};

const mockElements = {
    offlineModal: { style: { display: 'none' }, classList: { add: () => {}, remove: () => {} } },
    offlineTimeText: { textContent: '' },
    offlineSummaryContainer: { style: { display: 'none' }, innerHTML: '' },
    offlinePointsText: { textContent: '' },
    speedupOfflineBtn: { addEventListener: () => {} },
    skipOfflineBtn: { addEventListener: () => {} },
    closeOfflineBtn: { addEventListener: () => {} }
};

global.document = {
    getElementById: (id) => mockElements[id] || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {}
};
global.localStorage = { getItem: () => null, setItem: () => {} };

const loadScript = (relativePath) => {
    const code = fs.readFileSync(relativePath, 'utf8');
    vm.runInThisContext(code);
};

loadScript('core/math_utils.js');
loadScript('ui/ui_formatter.js');
global.addLog = mathUtils.addLog;
global.formatLog = global.window.formatLog;
global.formatTime = global.window.formatTime;
loadScript('data/database.js');
loadScript('core/state_manager.js');
global.state = createInitialState();
loadScript('logic/calc_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('ui/ui_manager.js');

console.log("--- Testing showOfflineReport with lastOfflineSummary ---");

state.hasOfflineTime = true;
state.storedOfflineTime = 3600;
state.crystallizationCount = 1;
state.lastOfflineSummary = {
    rustGainedLog: new Decimal(25),
    ipGainedLog: new Decimal(10),
    massGained: 15.5,
    heGained: 42.0
};

uiManager.elements = mockElements;
uiManager.showOfflineReport();

console.log("offlineModal display:", mockElements.offlineModal.style.display);
console.log("summaryContainer display:", mockElements.offlineSummaryContainer.style.display);
console.log("summaryContainer HTML:\n", mockElements.offlineSummaryContainer.innerHTML);

if (mockElements.offlineModal.style.display === 'flex' &&
    mockElements.offlineSummaryContainer.style.display === 'block' &&
    mockElements.offlineSummaryContainer.innerHTML.includes('15.50g') &&
    mockElements.offlineSummaryContainer.innerHTML.includes('42.0')) {
    console.log("✅ UI Offline Modal Test PASSED!");
} else {
    console.error("❌ UI Offline Modal Test FAILED!");
    process.exit(1);
}
