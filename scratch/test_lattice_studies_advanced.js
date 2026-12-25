/**
 * 結晶格子拡張の統合テストスクリプト
 * 54個のノード定義、接続の整合性、および v0.1.7 用のロック動作を検証します。
 */

const fs = require('fs');
const path = require('path');

// 簡易モック環境
const window = {};
global.window = window;

// break_eternity.js のロード
const breakEternityPath = path.resolve(__dirname, '../break_eternity.js');
if (fs.existsSync(breakEternityPath)) {
    require(breakEternityPath);
} else {
    // 簡易 Decimal モック
    global.Decimal = class Decimal {
        constructor(v) { this.v = Number(v); }
        static fromValue_noAlloc(v) { return new Decimal(v); }
        toNumber() { return this.v; }
        div(x) { return new Decimal(this.v / (x.v || x)); }
        mul(x) { return new Decimal(this.v * (x.v || x)); }
        add(x) { return new Decimal(this.v + (x.v || x)); }
        sub(x) { return new Decimal(this.v - (x.v || x)); }
        max(x) { return new Decimal(Math.max(this.v, x.v || x)); }
        min(x) { return new Decimal(Math.min(this.v, x.v || x)); }
        log10() { return Math.log10(this.v); }
        gt(x) { return this.v > (x.v || x); }
        gte(x) { return this.v >= (x.v || x); }
        lt(x) { return this.v < (x.v || x); }
        lte(x) { return this.v <= (x.v || x); }
    };
}

// データベースのロード
const dbCode = fs.readFileSync(path.resolve(__dirname, '../data/database.js'), 'utf8');
// eval 用に window.GAME_DATA オブジェクトを初期化
window.GAME_DATA = {};
eval(dbCode.replace(/const /g, 'var ').replace(/let /g, 'var '));
const GAME_DATA = window.GAME_DATA;

// ロジックのロード
const logicCode = fs.readFileSync(path.resolve(__dirname, '../logic/crystallization_logic.js'), 'utf8');
window.Action = {};
window.Calc = {};
// 簡易 state モック
global.state = {
    crystalPoints: 0,
    unlockedStudies: [],
    trialLevels: {},
    rawCrystallon: 0
};
global.saveGame = () => {};

eval(logicCode.replace(/const /g, 'var ').replace(/let /g, 'var '));
const Action = window.Action;

console.log("=== 🕸️ Crystallization Lattice Advanced Integration Test ===");

// 1. ノード数検証
const totalNodes = GAME_DATA.crystalStudies.length;
console.log(`[TEST 1] Total Nodes Count: ${totalNodes} (Expected: 54)`);
if (totalNodes === 54) {
    console.log("-> PASS");
} else {
    console.error("-> FAIL");
    process.exit(1);
}

// 2. ID一意性と範囲検証
const ids = GAME_DATA.crystalStudies.map(s => s.id);
const uniqueIds = new Set(ids);
console.log(`[TEST 2] Unique IDs Check: ${uniqueIds.size} unique IDs`);
if (uniqueIds.size === totalNodes) {
    console.log("-> PASS");
} else {
    console.error("-> FAIL (Duplicate IDs found)");
    process.exit(1);
}

// 3. v0.1.7 ロックノード検証
const lockedNodes = GAME_DATA.crystalStudies.filter(s => s.isLockedForVer17);
console.log(`[TEST 3] Locked Nodes below row 25: ${lockedNodes.length} nodes (Expected: 24)`);
const expectedLockedCount = 24;
const allLockedCorrect = lockedNodes.every(s => s.id >= 201 && s.id <= 224);
if (lockedNodes.length === expectedLockedCount && allLockedCorrect) {
    console.log("-> PASS");
} else {
    console.error(`-> FAIL (Locked count: ${lockedNodes.length}, Correct scope check: ${allLockedCorrect})`);
    process.exit(1);
}

// 4. v0.1.7 ロックノードの購入不可検証
state.crystalPoints = 1000000; // 十分なCPを与える
state.unlockedStudies = [110, 111]; // 前提研究をアンロック
const testLockBuy = Action.buyStudy(201); // ロック研究 No.201 (左手首)
console.log(`[TEST 4] Try purchasing locked study 201: Result = ${testLockBuy} (Expected: false)`);
if (testLockBuy === false && !state.unlockedStudies.includes(201)) {
    console.log("-> PASS");
} else {
    console.error("-> FAIL (Safeguard bypassed!)");
    process.exit(1);
}

// 5. 新規解放ノードの購入可能検証
state.unlockedStudies = [99]; // 101の前提
const testNewBuy = Action.buyStudy(101); // 首部中枢 (Neck Center)
console.log(`[TEST 5] Try purchasing new unlocked study 101: Result = ${testNewBuy} (Expected: true)`);
if (testNewBuy === true && state.unlockedStudies.includes(101)) {
    console.log("-> PASS");
} else {
    console.error("-> FAIL (Unable to buy implementable new study 101)");
    process.exit(1);
}

console.log("=== 🎉 ALL TESTS PASSED! ===");
process.exit(0);
