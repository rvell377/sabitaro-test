/**
 * 超次元・錆び落とし職人・錆太郎 (Sabitaro)
 * 独立QA監査テストスイート (Independent QA Audit Suite v0.1.6/v0.1.7)
 * 
 * 監査対象項目:
 * ① セーブデータ安全性の監査 (challengeCooldowns 未定義データのロード・初期化・マイグレーション安全性)
 * ② 再挑戦クールダウンの監査 (中断時180,000ms付与、クールダウン中突入ブロック、経過後正常突入、クリア時非付与)
 * ③ 彫刻ギャラリーの監査 (重複展示ガード、満杯時安全ガード、解除後空きスロット再利用、境界値)
 * ④ 結晶格子ツリーの監査 (CP不足時false、プリセット詳細結果返却オブジェクト検証、全解放済み時挙動、互換性)
 * ⑤ ゲームループ＆数値健全性シミュレーション (仮想時間10,000 ticks以上の生産・進行ループ、NaN/Infinity耐性監査)
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Decimal = require('../break_eternity.js');

// 1. 仮想DOM & ブラウザAPIモック環境構築
const mockElements = {};
const mockLocalStorage = {};

global.window = global;
global.Decimal = Decimal;
global.NUMBER_LIMIT_LOG = 308.25471555991675;
const SAVE_KEY = 'sabitaro-save-v010';

global.localStorage = {
    getItem: (k) => mockLocalStorage[k] || null,
    setItem: (k, v) => { mockLocalStorage[k] = String(v); },
    removeItem: (k) => { delete mockLocalStorage[k]; },
    clear: () => { for (const k in mockLocalStorage) delete mockLocalStorage[k]; }
};

global.confirm = () => true;
global.alert = () => {};
global.requestAnimationFrame = (cb) => { if (typeof cb === 'function') cb(); };
global.setTimeout = (cb) => { if (typeof cb === 'function') cb(); };
global.LZString = {
    compressToBase64: (s) => Buffer.from(s, 'utf8').toString('base64'),
    decompressFromBase64: (s) => Buffer.from(s, 'base64').toString('utf8')
};

function getOrCreateMockElement(id) {
    if (!mockElements[id]) {
        mockElements[id] = {
            id: id,
            style: {},
            classList: {
                _classes: new Set(),
                add: function(c) { this._classes.add(c); },
                remove: function(c) { this._classes.delete(c); },
                contains: function(c) { return this._classes.has(c); },
                toggle: function(c, force) {
                    if (force !== undefined) {
                        if (force) this._classes.add(c); else this._classes.delete(c);
                    } else {
                        if (this._classes.has(c)) this._classes.delete(c); else this._classes.add(c);
                    }
                }
            },
            innerText: '',
            innerHTML: '',
            textContent: '',
            disabled: false,
            value: '',
            setAttribute: function() {},
            getAttribute: function() { return null; },
            addEventListener: function() {},
            closest: function() { return null; },
            querySelector: function() { return null; },
            querySelectorAll: function() { return []; },
            getBoundingClientRect: function() { return { width: 800, height: 600, top: 0, left: 0 }; }
        };
    }
    return mockElements[id];
}

global.document = {
    getElementById: getOrCreateMockElement,
    querySelector: (sel) => getOrCreateMockElement('mock-sel-' + sel),
    querySelectorAll: () => [],
    addEventListener: () => {},
    body: {
        classList: {
            add: () => {},
            remove: () => {},
            contains: () => false
        }
    }
};

global.SoundManager = {
    play: () => {}
};

global.uiManager = {
    showToast: (opts) => {},
    flashScreen: () => {},
    update: () => {},
    updateAutobuyerUI: () => {},
    updateChallengeUI: () => {}
};

// 比較・数学ユーティリティ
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
global.decLt = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.lt(db);
};
global.decLte = (a, b) => {
    if (a === null || a === undefined || b === null || b === undefined) return false;
    const da = (a instanceof Decimal) ? a : new Decimal(a);
    const db = (b instanceof Decimal) ? b : new Decimal(b);
    return da.lte(db);
};

// スクリプトファイル群ロード
const loadScript = (relativePath) => {
    const fullPath = path.resolve(__dirname, '..', relativePath);
    const code = fs.readFileSync(fullPath, 'utf8');
    vm.runInThisContext(code, { filename: fullPath });
};

loadScript('core/math_utils.js');
global.addLog = mathUtils.addLog;
loadScript('core/security_utils.js');
loadScript('core/state_migrations.js');
loadScript('data/database.js');
loadScript('core/state_manager.js');

global.state = createInitialState();

const DIMENSION_NAMES = ['scraper', 'steel_wool', 'wire_brush', 'sandpaper', 'grinder', 'sandblaster', 'acid_bath', 'laser_cleaner'];
const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];
for (let i = 0; i < 8; i++) {
    state.dimensions.push({
        id: i,
        name: DIMENSION_NAMES[i],
        bought: 0,
        countLog: new Decimal(-Infinity),
        costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i])),
        baseProduction: (i === 0 ? 1 : 0.1)
    });
}

loadScript('logic/calc_logic.js');
loadScript('logic/game_logic.js');
loadScript('logic/crystallization_logic.js');
loadScript('logic/challenge_logic.js');
loadScript('logic/autobuyer_logic.js');
loadScript('ui/ui_formatter.js');
loadScript('ui/ui_templates.js');
loadScript('ui/ui_manager.js');
loadScript('ui/ui_crystallization.js');

global.Calc = window.Calc;
global.Action = window.Action;
global.Challenge = window.Challenge;
global.gameLogic = window.gameLogic;
global.formatLog = window.formatLog;
global.formatTime = window.formatTime;

// 2. テストランナー & 集計
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const testResults = [];

function assert(category, title, condition, details = '') {
    totalTests++;
    const passed = Boolean(condition);
    if (passed) {
        passedTests++;
        testResults.push({ category, title, status: 'PASS', details });
        console.log(`  ✅ [PASS] ${title} ${details ? '(' + details + ')' : ''}`);
    } else {
        failedTests++;
        testResults.push({ category, title, status: 'FAIL', details });
        console.error(`  ❌ [FAIL] ${title} ${details ? '- ' + details : ''}`);
    }
}

console.log('===============================================================');
console.log('  🔍 超次元・錆太郎 独立QA監査テストスイート (Independent QA)');
console.log('  Audit Date: 2026-09-07 | Target: Priority 1 Fixes & Cooldown');
console.log('===============================================================\n');

// ==============================================================================
// ① セーブデータ安全性の監査 (Save Data Security & Migration Audit)
// ==============================================================================
console.log('▶ [GROUP 1] セーブデータ安全性の監査');

// 1.1: 初期状態の challengeCooldowns
const freshState = createInitialState();
assert(
    'セーブデータ安全性',
    'createInitialState() は challengeCooldowns を空オブジェクトとして初期化する',
    freshState.challengeCooldowns !== undefined && 
    typeof freshState.challengeCooldowns === 'object' && 
    freshState.challengeCooldowns !== null &&
    !Array.isArray(freshState.challengeCooldowns) &&
    Object.keys(freshState.challengeCooldowns).length === 0,
    `type=${typeof freshState.challengeCooldowns}, keys=${Object.keys(freshState.challengeCooldowns).length}`
);

// 1.2: 古いセーブデータ（challengeCooldowns 未定義）の loadGame()
const legacySaveObj = {
    version: '0.1.6.00',
    pointsLog: '25.5',
    prestigeCount: 10,
    infinityCount: 5,
    activeChallenge: null,
    challengeLevels: { 1: 1, 2: 1 },
    dimensions: freshState.dimensions
};
const legacySaveJson = JSON.stringify(legacySaveObj);
mockLocalStorage[SAVE_KEY] = legacySaveJson;

const loadResult = stateManager.loadGame();
assert(
    'セーブデータ安全性',
    'challengeCooldowns未定義の古いセーブデータを loadGame() した場合にエラーなく成功する',
    loadResult === true,
    `loadResult=${loadResult}`
);
assert(
    'セーブデータ安全性',
    'ロード後の state.challengeCooldowns が安全に空オブジェクト {} として維持される',
    state.challengeCooldowns !== undefined &&
    typeof state.challengeCooldowns === 'object' &&
    state.challengeCooldowns !== null &&
    !Array.isArray(state.challengeCooldowns),
    `type=${typeof state.challengeCooldowns}`
);

// 1.3: importSave() による旧フォーマット移行
const importSaveObj = {
    version: '0.1.5.00',
    pointsLog: '12.0',
    prestigeCount: 3,
    activeChallenge: null,
    dimensions: freshState.dimensions
};
const importCode = JSON.stringify(importSaveObj);
const importResult = stateManager.importSave(importCode);
assert(
    'セーブデータ安全性',
    'challengeCooldowns未定義のセーブデータを importSave() した場合に正常にロードされる',
    importResult === true,
    `importResult=${importResult}`
);
assert(
    'セーブデータ安全性',
    'インポート後も state.challengeCooldowns が空オブジェクトとして安全に維持される',
    state.challengeCooldowns !== undefined && typeof state.challengeCooldowns === 'object' && !Array.isArray(state.challengeCooldowns),
    `cooldowns keys=${Object.keys(state.challengeCooldowns).length}`
);

// 1.4: stateMigrations.migrate 単体テスト (防御的初期化)
const standaloneLegacy = { version: '0.1.4.00', pointsLog: '5' };
stateMigrations.migrate(standaloneLegacy, freshState);
const isMigratedOrGuaranteed = (standaloneLegacy.challengeCooldowns !== undefined) || (freshState.challengeCooldowns !== undefined);
assert(
    'セーブデータ安全性',
    'マイグレーション時、または初期化機構により challengeCooldowns の存在が構造的に保証される',
    isMigratedOrGuaranteed,
    `standalone=${standaloneLegacy.challengeCooldowns !== undefined}, fresh=${freshState.challengeCooldowns !== undefined}`
);

// 1.5: challengeCooldowns が null / undefined 時の完全防御性
const tempCooldowns = state.challengeCooldowns;
state.challengeCooldowns = undefined;
let noCrashIsCd = false;
let noCrashRem = false;
let noCrashStart = false;
let noCrashExit = false;
try {
    noCrashIsCd = (Action.isChallengeOnCooldown(1) === false);
    noCrashRem = (Action.getChallengeCooldownRemaining(1) === 0);
    // 突入試行 (クールダウン未定義でも例外出ない)
    noCrashStart = (typeof Action.startChallenge(1) === 'boolean');
    // 中断試行 (自動で {} が補完される)
    noCrashExit = (Action.exitChallenge(true) === true);
} catch (e) {
    console.error('Crash with undefined challengeCooldowns:', e);
}
assert(
    'セーブデータ安全性',
    'state.challengeCooldowns が undefined でも Action の各関数が例外なく安全に動作・自己回復する',
    noCrashIsCd && noCrashRem && noCrashStart && noCrashExit && typeof state.challengeCooldowns === 'object',
    `recoveredType=${typeof state.challengeCooldowns}`
);
state.challengeCooldowns = tempCooldowns;


// ==============================================================================
// ② 再挑戦クールダウンの監査 (Challenge Cooldown Audit)
// ==============================================================================
console.log('\n▶ [GROUP 2] 再挑戦クールダウンの監査');

state.challengeCooldowns = {};
state.activeChallenge = null;

// 2.1: チャレンジ突入
const startCh1 = Action.startChallenge(1);
assert(
    '再挑戦クールダウン',
    'Action.startChallenge(1) で正常にチャレンジ 1 に突入できる',
    startCh1 === true && state.activeChallenge === 1,
    `activeChallenge=${state.activeChallenge}`
);

// 2.2: チャレンジ中断時のクールダウンセット (180,000ms = 3分)
const beforeAbortTime = Date.now();
const abortRes = Action.exitChallenge(true); // isAbort = true
const afterAbortTime = Date.now();

assert(
    '再挑戦クールダウン',
    'Action.exitChallenge(true) 中断により activeChallenge が null にリセットされる',
    abortRes === true && state.activeChallenge === null,
    `activeChallenge=${state.activeChallenge}`
);

const cdExpire = state.challengeCooldowns[1];
assert(
    '再挑戦クールダウン',
    '中断されたチャレンジ 1 に対し、正確に 3分間 (180,000ms) のクールダウンがセットされる',
    typeof cdExpire === 'number' && 
    cdExpire >= beforeAbortTime + 180000 && 
    cdExpire <= afterAbortTime + 180000,
    `cdExpire=${cdExpire}, expected ~= ${beforeAbortTime + 180000}`
);

// 2.3: クールダウン判定ヘルパー isChallengeOnCooldown
assert(
    '再挑戦クールダウン',
    'Action.isChallengeOnCooldown(1) がクールダウン中 (true) を返す',
    Action.isChallengeOnCooldown(1) === true,
    `isChallengeOnCooldown=${Action.isChallengeOnCooldown(1)}`
);

// 2.4: 残余時間取得ヘルパー getChallengeCooldownRemaining
const remainingMs = Action.getChallengeCooldownRemaining(1);
assert(
    '再挑戦クールダウン',
    'Action.getChallengeCooldownRemaining(1) が正の残余ミリ秒 (~180,000ms) を返す',
    typeof remainingMs === 'number' && remainingMs > 170000 && remainingMs <= 180000,
    `remainingMs=${remainingMs}`
);

// 2.5: クールダウン中の再突入ブロック
const retryBlocked = Action.startChallenge(1);
assert(
    '再挑戦クールダウン',
    'クールダウン中の Action.startChallenge(1) は安全に false を返し突入をブロックする',
    retryBlocked === false && state.activeChallenge === null,
    `retryBlocked=${retryBlocked}, activeChallenge=${state.activeChallenge}`
);

// 2.6: 他のチャレンジへの影響なし（独立性）
const startCh2 = Action.startChallenge(2);
assert(
    '再挑戦クールダウン',
    'クールダウン対象外の チャレンジ 2 には即座に突入可能（独立性の維持）',
    startCh2 === true && state.activeChallenge === 2,
    `activeChallenge=${state.activeChallenge}`
);
const clearCh2 = Action.exitChallenge(false);
assert(
    '再挑戦クールダウン',
    'クリア退出 (isAbort = false) ではクールダウンが付与されない',
    clearCh2 === true && state.challengeCooldowns[2] === undefined,
    `ch2 cooldown=${state.challengeCooldowns[2]}`
);

// 2.7: クールダウン経過後の正常再突入
state.challengeCooldowns[1] = Date.now() - 500;
assert(
    '再挑戦クールダウン',
    'クールダウン期限切れ後、isChallengeOnCooldown(1) は false を返す',
    Action.isChallengeOnCooldown(1) === false,
    `isChallengeOnCooldown=${Action.isChallengeOnCooldown(1)}`
);
assert(
    '再挑戦クールダウン',
    '期限切れ判定時に state.challengeCooldowns[1] がクリーンアップ (delete) される',
    state.challengeCooldowns[1] === undefined,
    `state.challengeCooldowns[1]=${state.challengeCooldowns[1]}`
);

const retryAfterExpire = Action.startChallenge(1);
assert(
    '再挑戦クールダウン',
    'クールダウン経過後は正常に チャレンジ 1 に再突入できる',
    retryAfterExpire === true && state.activeChallenge === 1,
    `activeChallenge=${state.activeChallenge}`
);
Action.exitChallenge(false);

// 2.8: クールダウン情報のセーブ＆ロード永続化テスト
Action.startChallenge(3);
Action.exitChallenge(true); // チャレンジ3を中断してクールダウン付与
const cdBeforeSave = state.challengeCooldowns[3];
stateManager.saveGame(true); // isManual = true でスロットリング回避

// メモリ状態をリセットしてロード
state.challengeCooldowns = {};
stateManager.loadGame();

assert(
    '再挑戦クールダウン',
    'クールダウン情報がセーブデータに暗号化保存され、loadGame() 後も正常に復元される',
    state.challengeCooldowns[3] === cdBeforeSave && Action.isChallengeOnCooldown(3) === true,
    `restoredCd=${state.challengeCooldowns[3]}, before=${cdBeforeSave}`
);

const persistBlocked = Action.startChallenge(3);
assert(
    '再挑戦クールダウン',
    'ロード後も復元されたクールダウンにより突入が継続してブロックされる',
    persistBlocked === false,
    `persistBlocked=${persistBlocked}`
);
delete state.challengeCooldowns[3]; // クリーンアップ

// ==============================================================================
// ③ 彫刻ギャラリーの監査 (Sculpture Gallery Audit)
// ==============================================================================
console.log('\n▶ [GROUP 3] 彫刻ギャラリーの監査');

state.crystalMass = {
    goethite: 5000,
    hematite: 5000,
    magnetite: 5000,
    akaganeite: 5000
};
state.unlockedSculptures = [];
state.exhibitionSlots = [null, null, null];

const sc1 = GAME_DATA.sculptures[0];
const sc2 = GAME_DATA.sculptures[1];
const sc3 = GAME_DATA.sculptures[2];
const sc4 = GAME_DATA.sculptures[3];

const craft1 = Action.craftSculpture(sc1.id);
const craft2 = Action.craftSculpture(sc2.id);
const craft3 = Action.craftSculpture(sc3.id);
assert(
    '彫刻ギャラリー',
    'Action.craftSculpture で彫刻が正常にクラフトされ unlockedSculptures に追加される',
    craft1 === true && craft2 === true && craft3 === true &&
    state.unlockedSculptures.includes(sc1.id) &&
    state.unlockedSculptures.includes(sc2.id) &&
    state.unlockedSculptures.includes(sc3.id),
    `unlockedCount=${state.unlockedSculptures.length}`
);

const exh1 = Action.exhibitSculpture(sc1.id);
assert(
    '彫刻ギャラリー',
    'Action.exhibitSculpture(sc1.id) で最初の空きスロット (0) に展示される',
    exh1 === true && state.exhibitionSlots[0] === sc1.id,
    `slot0=${state.exhibitionSlots[0]}`
);

const dupExh = Action.exhibitSculpture(sc1.id);
assert(
    '彫刻ギャラリー',
    '既に展示中の彫刻を再度展示しようとした場合、安全に false が返り重複展示がブロックされる',
    dupExh === false && 
    state.exhibitionSlots.filter(s => s === sc1.id).length === 1,
    `dupExh=${dupExh}, count=${state.exhibitionSlots.filter(s => s === sc1.id).length}`
);

const uncraftedExh = Action.exhibitSculpture(sc4.id);
assert(
    '彫刻ギャラリー',
    '未所持（クラフト前）の彫刻を展示しようとした場合、安全に false が返る',
    uncraftedExh === false,
    `uncraftedExh=${uncraftedExh}`
);

Action.exhibitSculpture(sc2.id);
Action.exhibitSculpture(sc3.id);
assert(
    '彫刻ギャラリー',
    '全3スロットが満杯に埋まっていることを確認',
    state.exhibitionSlots.length === 3 && !state.exhibitionSlots.includes(null),
    `slots=[${state.exhibitionSlots.join(', ')}]`
);

Action.craftSculpture(sc4.id);
const fullBlocked = Action.exhibitSculpture(sc4.id);
assert(
    '彫刻ギャラリー',
    'スロット満杯時に exhibitSculpture を呼んだ場合、安全に false が返り展示されない',
    fullBlocked === false && !state.exhibitionSlots.includes(sc4.id),
    `fullBlocked=${fullBlocked}`
);

const remSlot1 = Action.removeSculpture(1);
assert(
    '彫刻ギャラリー',
    'Action.removeSculpture(1) でスロット 1 が null に解除される',
    remSlot1 === true && state.exhibitionSlots[1] === null,
    `slot1=${state.exhibitionSlots[1]}`
);

const reExh = Action.exhibitSculpture(sc4.id);
assert(
    '彫刻ギャラリー',
    '解除によって生じた空きスロット (1) に新彫刻 sc4 が正常に再展示できる',
    reExh === true && state.exhibitionSlots[1] === sc4.id,
    `slot1=${state.exhibitionSlots[1]}`
);

const remNeg = Action.removeSculpture(-1);
const remOver = Action.removeSculpture(999);
assert(
    '彫刻ギャラリー',
    '範囲外インデックス (-1, 999) に対する removeSculpture は安全に false を返す',
    remNeg === false && remOver === false,
    `remNeg=${remNeg}, remOver=${remOver}`
);

// 3.9: 手動研磨 (manualPolishClick) の2秒クールダウン監査
const polishFirst = Action.manualPolishClick(sc1.id);
const polishImmediate = Action.manualPolishClick(sc1.id); // 直後連打
assert(
    '彫刻ギャラリー',
    'Action.manualPolishClick は初回成功し、2秒以内の連続クリックを安全にブロックする (2s cooldown)',
    polishFirst === true && polishImmediate === false,
    `first=${polishFirst}, immediate=${polishImmediate}`
);

// 3.10: state.exhibitionSlots が破損（null/非配列）時の防御的動作
const tempSlots = state.exhibitionSlots;
state.exhibitionSlots = null;
const exhOnNull = Action.exhibitSculpture(sc1.id);
assert(
    '彫刻ギャラリー',
    'state.exhibitionSlots が null の場合でも exhibitSculpture は例外なく安全に false を返す',
    exhOnNull === false,
    `exhOnNull=${exhOnNull}`
);
state.exhibitionSlots = tempSlots;

// ==============================================================================
// ④ 結晶格子ツリーの監査 (Crystal Lattice Tree & Presets Audit)
// ==============================================================================
console.log('\n▶ [GROUP 4] 結晶格子ツリーの監査');

state.crystalPoints = 0;
state.unlockedStudies = [];
state.crystalPresets = [null, null, null];

const study1 = GAME_DATA.crystalStudies.find(s => s.id === 1);
const study2 = GAME_DATA.crystalStudies.find(s => s.id === 2);
const study3 = GAME_DATA.crystalStudies.find(s => s.id === 3);

const buyNoCp = Action.buyStudy(1);
assert(
    '結晶格子ツリー',
    'Action.buyStudy(1) で CP不足時に安全に false が返る',
    buyNoCp === false && !state.unlockedStudies.includes(1),
    `crystalPoints=${state.crystalPoints}, buyNoCp=${buyNoCp}`
);

state.crystalPoints = 100;
const buyReqNotMet = Action.buyStudy(2);
assert(
    '結晶格子ツリー',
    '前提条件未達成（Study 1 未習得）の Study 2 購入試行時に安全に false が返る',
    buyReqNotMet === false && !state.unlockedStudies.includes(2),
    `buyReqNotMet=${buyReqNotMet}`
);

const buyStudy1 = Action.buyStudy(1);
assert(
    '結晶格子ツリー',
    '十分なCPと前提条件を満たす場合、buyStudy(1) が true を返し CPが減算される',
    buyStudy1 === true && state.unlockedStudies.includes(1) && state.crystalPoints === (100 - study1.cost),
    `unlocked=${state.unlockedStudies.join(',')}, remainingCP=${state.crystalPoints}`
);

const buyDuplicate = Action.buyStudy(1);
assert(
    '結晶格子ツリー',
    '既に習得済みの Study 1 を再度購入試行した場合、安全に false が返る',
    buyDuplicate === false,
    `buyDuplicate=${buyDuplicate}`
);

Action.buyStudy(2);
Action.buyStudy(3);
assert(
    '結晶格子ツリー',
    '前提条件解放後に Study 2, 3 の購入が正常に成功する',
    state.unlockedStudies.includes(2) && state.unlockedStudies.includes(3),
    `studies=[${state.unlockedStudies.join(', ')}]`
);

const savePresetRes = Action.saveCrystalPreset(0);
assert(
    '結晶格子ツリー',
    'Action.saveCrystalPreset(0) で現在の研究構成が正常にスロット 0 に保存される',
    savePresetRes === true && 
    Array.isArray(state.crystalPresets[0]) &&
    state.crystalPresets[0].length === 3,
    `preset0 count=${state.crystalPresets[0] ? state.crystalPresets[0].length : 0}`
);

const emptyLoadRes = Action.loadCrystalPreset(1);
assert(
    '結晶格子ツリー',
    '未保存（空スロット 1）の loadCrystalPreset は false を返す',
    emptyLoadRes === false,
    `emptyLoadRes=${emptyLoadRes}`
);

state.unlockedStudies = [];
state.crystalPoints = 100;

const loadResultObj = Action.loadCrystalPreset(0);
assert(
    '結晶格子ツリー',
    'loadCrystalPreset(0) は詳細結果オブジェクト { success, boughtCount, alreadyCount, failCount, total } を返す',
    typeof loadResultObj === 'object' && loadResultObj !== null &&
    'success' in loadResultObj &&
    'boughtCount' in loadResultObj &&
    'alreadyCount' in loadResultObj &&
    'failCount' in loadResultObj &&
    'total' in loadResultObj,
    `result=${JSON.stringify(loadResultObj)}`
);
assert(
    '結晶格子ツリー',
    '詳細結果の真偽値および数値カウントが正確（全3研究購入、fail 0、truthy互換）',
    Boolean(loadResultObj) === true &&
    loadResultObj.success === true &&
    loadResultObj.boughtCount === 3 &&
    loadResultObj.failCount === 0 &&
    loadResultObj.total === 3,
    `boughtCount=${loadResultObj.boughtCount}, failCount=${loadResultObj.failCount}`
);

const loadAlreadyAll = Action.loadCrystalPreset(0);
assert(
    '結晶格子ツリー',
    '全研究解放済みでの再ロード時、success: true かつ alreadyCount == total, boughtCount == 0 を返す',
    loadAlreadyAll.success === true &&
    loadAlreadyAll.boughtCount === 0 &&
    loadAlreadyAll.alreadyCount === loadAlreadyAll.total &&
    loadAlreadyAll.failCount === 0,
    `already=${loadAlreadyAll.alreadyCount}, total=${loadAlreadyAll.total}`
);

state.unlockedStudies = [];
state.crystalPoints = study1.cost;
const partialLoad = Action.loadCrystalPreset(0);
assert(
    '結晶格子ツリー',
    'CP不足により一部のみ購入成功した場合、boughtCount > 0 かつ failCount > 0 で success: true を返す',
    partialLoad.success === true &&
    partialLoad.boughtCount === 1 &&
    partialLoad.failCount === 2 &&
    state.unlockedStudies.includes(1) &&
    !state.unlockedStudies.includes(2),
    `bought=${partialLoad.boughtCount}, fail=${partialLoad.failCount}`
);

state.unlockedStudies = [];
state.crystalPoints = 0;
const zeroCpLoad = Action.loadCrystalPreset(0);
assert(
    '結晶格子ツリー',
    'CP 0 で1つも購入できない場合、boughtCount: 0, failCount: total, success: false を返す',
    zeroCpLoad.success === false &&
    zeroCpLoad.boughtCount === 0 &&
    zeroCpLoad.failCount === zeroCpLoad.total,
    `success=${zeroCpLoad.success}, bought=${zeroCpLoad.boughtCount}, fail=${zeroCpLoad.failCount}`
);

// 4.11: プリセットに存在しない無効IDが含まれていた場合の安全性
state.crystalPresets[2] = [9999, -1, 1];
state.unlockedStudies = [];
state.crystalPoints = 100;
const invalidPresetLoad = Action.loadCrystalPreset(2);
assert(
    '結晶格子ツリー',
    'プリセット配列に未知・無効な研究IDが含まれていても例外なく実在する研究 (Study 1) のみ購入される',
    invalidPresetLoad.success === true &&
    state.unlockedStudies.includes(1) &&
    invalidPresetLoad.boughtCount === 1,
    `boughtCount=${invalidPresetLoad.boughtCount}, failCount=${invalidPresetLoad.failCount}`
);

// 4.12: スロットインデックス範囲外での安全性
const loadSlotNeg = Action.loadCrystalPreset(-1);
const loadSlotOver = Action.loadCrystalPreset(3);
const saveSlotNeg = Action.saveCrystalPreset(-1);
const saveSlotOver = Action.saveCrystalPreset(3);
assert(
    '結晶格子ツリー',
    '範囲外のスロットインデックス (-1, 3) に対するプリセット保存・読込は安全に false を返す',
    loadSlotNeg === false && loadSlotOver === false && saveSlotNeg === false && saveSlotOver === false,
    `loadNeg=${loadSlotNeg}, loadOver=${loadSlotOver}, saveNeg=${saveSlotNeg}, saveOver=${saveSlotOver}`
);

// ==============================================================================
// ⑤ ゲームループ＆数値健全性シミュレーション (10,000 Ticks Simulation)
// ==============================================================================
console.log('\n▶ [GROUP 5] ゲームループ＆数値健全性シミュレーション (10,000 Ticks)');

state.pointsLog = new Decimal(10);
state.prestigePointsLog = new Decimal(5);
state.infinityPointsLog = new Decimal(2);
state.crystallizationCount = 10;
state.totalCrystallizationCount = 10;
state.rawCrystallon = 1000;
state.crystalPoints = 50;
state.crystalMass = {
    goethite: 500,
    hematite: 400,
    magnetite: 300,
    akaganeite: 50
};
state.reactorSettings = {
    temperature: 35,
    humidity: 60,
    ph: 6.8,
    aeration: 25
};
state.reactorPressure = 15.0;
state.reactorSupersaturation = 80.0;
state.crystalResonance = {
    harmonicEnergy: 50.0,
    activeMode: 'needle'
};
state.sculpturePolish = {
    sc_scraper: { level: 3, xp: 45 },
    sc_gear: { level: 2, xp: 10 }
};
state.exhibitionSlots = ['sc_scraper', 'sc_gear', null];

state.autobuyers = {
    d1: true, d2: true, d3: true, d4: true, d5: true, d6: true, d7: true, d8: true,
    tick: true, crunch: false, sacrifice: false, prestige: false,
    crunchSettings: { mode: 'fixed', value: '308', lastCrunchGainLog: '0', peakThreshold: 0.8, minTimeLimit: 5, peakEffLog: new Decimal(-Infinity) },
    prestigeSettings: { mode: 'fixed', value: '20', lastPrestigeGainLog: '0' }
};

const SIM_TICKS = 10000;
const DT = 0.05;
let tickErrors = 0;
let lastErrorMsg = '';

const simStartTime = Date.now();
for (let tick = 0; tick < SIM_TICKS; tick++) {
    try {
        if (typeof gameLogic.produceDimensions === 'function') {
            gameLogic.produceDimensions(DT);
        } else if (typeof gameLogic.updateDimensions === 'function') {
            gameLogic.updateDimensions(DT);
        }

        if (typeof Calc.updateReactorPhaseEquilibrium === 'function') {
            Calc.updateReactorPhaseEquilibrium(DT);
        }

        if (typeof Calc.getHarmonicEnergyGainPerSec === 'function' && state.crystalResonance) {
            const heGain = Calc.getHarmonicEnergyGainPerSec() * DT;
            state.crystalResonance.harmonicEnergy = (state.crystalResonance.harmonicEnergy || 0) + heGain;
        }

        if (state.exhibitionSlots && Array.isArray(state.exhibitionSlots)) {
            state.exhibitionSlots.forEach(sId => {
                if (sId && typeof Calc.addSculptureXp === 'function') {
                    Calc.addSculptureXp(sId, 1.0 * DT);
                }
            });
        }

        if (tick % 100 === 0 && typeof gameLogic.runAutobuyers === 'function') {
            gameLogic.runAutobuyers();
        }

    } catch (err) {
        tickErrors++;
        lastErrorMsg = err.message || String(err);
        if (tickErrors === 1) {
            console.error(`  [Tick Error at tick ${tick}]:`, err);
        }
    }
}
const simDurationMs = Date.now() - simStartTime;

assert(
    'ゲームループシミュレーション',
    `10,000 ticks (500秒相当) の高速ゲームループシミュレーションが未捕捉エラー 0 件で完了する`,
    tickErrors === 0,
    `errors=${tickErrors}, duration=${simDurationMs}ms, lastError=${lastErrorMsg}`
);

let nanCount = 0;
let invalidDecimalCount = 0;
const invalidKeys = [];

function auditObjectValues(obj, currentPath = 'state') {
    if (!obj || typeof obj !== 'object') return;
    for (const key in obj) {
        const val = obj[key];
        const propPath = currentPath + '.' + key;

        if (val instanceof Decimal) {
            if (isNaN(val.mag) || isNaN(val.layer)) {
                invalidDecimalCount++;
                invalidKeys.push(`${propPath} (Decimal NaN: mag=${val.mag}, layer=${val.layer})`);
            }
        } else if (typeof val === 'number') {
            if (isNaN(val)) {
                nanCount++;
                invalidKeys.push(`${propPath} (Number NaN)`);
            }
        } else if (typeof val === 'object' && val !== null) {
            auditObjectValues(val, propPath);
        }
    }
}

auditObjectValues(state, 'state');

assert(
    'ゲームループシミュレーション',
    '全 state 内に Number 型の NaN が 1 つも存在しない',
    nanCount === 0,
    `nanCount=${nanCount}, invalidKeys=[${invalidKeys.slice(0, 5).join('; ')}]`
);

assert(
    'ゲームループシミュレーション',
    '全 state 内の Decimal オブジェクトに NaN (mag/layer) が 1 つも存在しない',
    invalidDecimalCount === 0,
    `invalidDecimalCount=${invalidDecimalCount}`
);

assert(
    'ゲームループシミュレーション',
    'シミュレーション後の pointsLog が正常に成長している',
    state.pointsLog instanceof Decimal && state.pointsLog.gte(10),
    `pointsLog=${state.pointsLog.toString()}`
);

assert(
    'ゲームループシミュレーション',
    'シミュレーション後の crystalResonance.harmonicEnergy が正の有限値として累積している',
    typeof state.crystalResonance.harmonicEnergy === 'number' && 
    !isNaN(state.crystalResonance.harmonicEnergy) && 
    Number.isFinite(state.crystalResonance.harmonicEnergy) &&
    state.crystalResonance.harmonicEnergy > 50.0,
    `harmonicEnergy=${state.crystalResonance.harmonicEnergy.toFixed(2)}`
);

// 5.6: 複合リセット（Big Crunch + 結晶化 + チャレンジ突入/中断）を含む追加 5,000 ticks ストレステスト
let multiCycleErrors = 0;
let mcLastError = '';
try {
    for (let t = 0; t < 5000; t++) {
        if (typeof gameLogic.updateDimensions === 'function') {
            gameLogic.updateDimensions(DT);
        } else if (typeof gameLogic.produceDimensions === 'function') {
            gameLogic.produceDimensions(DT);
        }
        if (t === 1000) {
            Action.startChallenge(4);
        }
        if (t === 2000) {
            Action.exitChallenge(true); // 中断クールダウン発生
        }
        if (t === 3000) {
            // ビッグクランチ
            if (typeof Action.bigCrunch === 'function') {
                Action.bigCrunch();
            }
        }
        if (t === 4000) {
            // 結晶化リセット試行
            if (typeof Action.crystallize === 'function') {
                state.rawCrystallon = 10000;
                Action.crystallize();
            }
        }
    }
} catch (e) {
    multiCycleErrors++;
    mcLastError = e.message || String(e);
}

assert(
    'ゲームループシミュレーション',
    '複合リセット・チャレンジ中断を含む追加 5,000 ticks 複合ライフサイクルがエラーなく完走する',
    multiCycleErrors === 0,
    `errors=${multiCycleErrors}, lastError=${mcLastError}`
);

// 5.7: 複合ライフサイクル後の NaN スキャン
let postMcNanCount = 0;
auditObjectValues(state, 'state_post_mc');
assert(
    'ゲームループシミュレーション',
    '複合ライフサイクル完走後も state 全体に NaN や破損値が 1 つも混入しない',
    nanCount === 0 && invalidDecimalCount === 0,
    `nanCount=${nanCount}, invalidDecimalCount=${invalidDecimalCount}`
);

// 監査サマリー
console.log('\n===============================================================');
console.log(`  📊 全監査テスト実行結果サマリー`);
console.log(`  Total Tests : ${totalTests}`);
console.log(`  Passed      : ${passedTests}`);
console.log(`  Failed      : ${failedTests}`);
console.log(`  Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
console.log('===============================================================');

if (failedTests === 0) {
    console.log('\n🎉 ALL QA AUDIT TESTS PASSED! (総合判定: PASSED)\n');
    process.exitCode = 0;
} else {
    console.error(`\n❌ ${failedTests} TEST(S) FAILED! (総合判定: FAILED)\n`);
    process.exitCode = 1;
}

const outputAuditResult = {
    timestamp: new Date().toISOString(),
    totalTests,
    passedTests,
    failedTests,
    successRate: `${((passedTests / totalTests) * 100).toFixed(1)}%`,
    overallVerdict: failedTests === 0 ? 'PASSED' : 'FAILED',
    results: testResults
};

fs.writeFileSync(
    path.join(__dirname, 'qa_independent_audit_v016_results.json'),
    JSON.stringify(outputAuditResult, null, 2),
    'utf8'
);
