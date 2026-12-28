/**
 * 超次元・錆び落とし職人・錆太郎 - debug_manager.js
 * 開発および検証用の強力なデバッグコマンド＆全データ層リソース編集機能を提供します。
 */

(function(window) {
    // タイムワープ巻き戻し用内部スナップショット
    let _lastWarpSnapshot = null;

    const serializeStateSnapshot = (s) => {
        const replacer = (key, value) => {
            if (key === 'clickHistory') return [];
            if (typeof Decimal !== 'undefined' && value instanceof Decimal) return value.toString();
            if (value === -Infinity) return "-Infinity";
            if (value === Infinity) return "Infinity";
            return value;
        };
        return JSON.stringify(s, replacer);
    };

    const fallbackDeepRestore = (obj) => {
        if (!obj || typeof obj !== 'object') return obj;
        for (const k in obj) {
            const val = obj[k];
            const isDecimalKey = k.endsWith('Log') || ['countLog', 'tickCostLog', 'pointsLog', 'prestigePointsLog', 'infinityPointsLog', 'eternityPointsLog', 'sacrificeMultiplierLog'].includes(k);
            if (isDecimalKey && typeof Decimal !== 'undefined') {
                if (val === "-Infinity" || val === -Infinity || val === null || val === undefined) obj[k] = new Decimal(-Infinity);
                else if (val === "Infinity" || val === Infinity) obj[k] = new Decimal(Infinity);
                else {
                    try {
                        const d = new Decimal(val);
                        obj[k] = (isNaN(d.mag) || isNaN(d.layer)) ? new Decimal(-Infinity) : d;
                    } catch (e) {
                        obj[k] = new Decimal(-Infinity);
                    }
                }
            } else if (val === "Infinity") {
                obj[k] = Infinity;
            } else if (val === "-Infinity") {
                obj[k] = -Infinity;
            } else if (Array.isArray(val)) {
                val.forEach(item => { if (item && typeof item === 'object') fallbackDeepRestore(item); });
            } else if (val && typeof val === 'object') {
                fallbackDeepRestore(val);
            }
        }
        return obj;
    };

    // ==========================================
    // 1. パース & フォーマットユーティリティ
    // ==========================================

    const parseValueToLog10 = (val) => {
        if (val === undefined || val === null) return new Decimal(-Infinity);
        if (val instanceof Decimal) {
            if (val.isNan()) return new Decimal(-Infinity);
            return val;
        }
        let str = String(val).trim();
        const lowerStr = str.toLowerCase();
        if (lowerStr === '' || lowerStr === 'nan' || lowerStr === 'null' || lowerStr === 'undefined') {
            return new Decimal(-Infinity);
        }
        if (lowerStr === '-infinity' || lowerStr === '-inf') return new Decimal(-Infinity);
        if (lowerStr === 'infinity' || lowerStr === 'inf') return new Decimal(Infinity);

        // 10^X または 10**X 表記対応 (例: 10^50 -> Decimal(50))
        if (str.startsWith('10^') || str.startsWith('10**')) {
            const expStr = str.replace(/^(?:10\^|10\*\*)/, '').trim();
            const expNum = parseValueToNumber(expStr, true);
            return new Decimal(expNum);
        }

        if (str.startsWith('e') || str.startsWith('E')) {
            str = '1' + str;
        }

        // 小数点付き指数表現ガード (例: 1e2314.253 または e20.5)
        const decExponentRegex = /^([+-])?(?:1)?[eE]([+-]?\d+\.?\d*)$/;
        const match = str.match(decExponentRegex);
        if (match) {
            if (match[1] === '-') {
                return new Decimal(-Infinity);
            }
            try {
                const dec = new Decimal(match[2]);
                if (!dec.isNan()) return dec;
            } catch (e) {
                console.error("Error parsing decimal exponent:", e);
            }
        }

        const numRegex = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
        if (!numRegex.test(str)) {
            return new Decimal(-Infinity);
        }
        try {
            const dec = new Decimal(str);
            if (dec.isNan() || dec.lte(0)) return new Decimal(-Infinity);
            return dec.log10();
        } catch (e) {
            console.error("Error parsing value to log10:", e);
            return new Decimal(-Infinity);
        }
    };

    const parseValueToNumber = (val, allowNegative = false, isInteger = false) => {
        if (val === undefined || val === null) return 0;
        if (typeof val === 'number') {
            if (isNaN(val)) return 0;
            let num = val;
            if (!allowNegative && num < 0) num = 0;
            if (isInteger) num = Math.floor(num);
            return num;
        }
        if (typeof val === 'boolean') return val ? 1 : 0;
        let str = String(val).trim();
        const lowerStr = str.toLowerCase();
        if (lowerStr === '' || lowerStr === 'nan' || lowerStr === 'null' || lowerStr === 'undefined') return 0;
        if (lowerStr === '-infinity' || lowerStr === '-inf') return allowNegative ? -Infinity : 0;
        if (lowerStr === 'infinity' || lowerStr === 'inf') return Infinity;
        if (str.startsWith('e') || str.startsWith('E')) {
            str = '1' + str;
        }
        const numRegex = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
        if (!numRegex.test(str)) {
            return 0;
        }
        try {
            const dec = new Decimal(str);
            if (dec.isNan()) return 0;
            let res;
            if (dec.e > 308) {
                res = dec.s < 0 ? -Infinity : Infinity;
            } else {
                res = dec.toNumber();
            }
            if (!allowNegative && res < 0) res = 0;
            if (isInteger) res = Math.floor(res);
            return res;
        } catch (e) {
            console.error("Error parsing value to number:", e);
            return 0;
        }
    };

    const parseValueToBoolean = (val) => {
        if (typeof val === 'boolean') return val;
        if (typeof val === 'number') return val !== 0;
        if (typeof val === 'string') {
            const s = val.trim().toLowerCase();
            if (s === 'true' || s === '1' || s === 'yes' || s === 'on') return true;
            if (s === 'false' || s === '0' || s === 'no' || s === 'off') return false;
        }
        return Boolean(val);
    };

    const formatResourceVal = (logVal) => {
        if (logVal === undefined || logVal === null) return '0';
        if (typeof logVal === 'number') {
            if (!isFinite(logVal) || logVal <= -Infinity) return '0';
            if (logVal < 9) {
                if (logVal < 0) return '0';
                return Math.round(Math.pow(10, logVal)).toString();
            }
            return "1e" + (Number.isInteger(logVal) ? logVal.toString() : logVal.toFixed(2));
        }
        if (logVal.eq && (logVal.eq(-Infinity) || logVal.lte(-Infinity))) return '0';
        if (logVal.lt && logVal.lt(9)) {
            if (logVal.lt(0)) return '0';
            return Math.round(Decimal.pow(10, logVal).toNumber()).toString();
        }
        if (logVal.toString) {
            return "1e" + logVal.toString();
        }
        return String(logVal);
    };

    // ==========================================
    // 2. 内部ヘルパー (次元・結晶構造保証)
    // ==========================================

    const DIMENSION_NAMES = ['スクレイパー', '錆転換液', 'レーザー', 'ナノマシン', 'プラズマ切断機', '次元分解機', '特異点発生器', '錆太郎の残響'];
    const DIMENSION_BASE_COSTS = [10, 100, 10000, 1e6, 1e9, 1e13, 1e18, 1e24];

    function ensureDimension(s, index) {
        if (!s.dimensions) s.dimensions = [];
        while (s.dimensions.length <= index) {
            const i = s.dimensions.length;
            s.dimensions.push({
                id: i,
                name: DIMENSION_NAMES[i] || `次元 ${i + 1}`,
                bought: 0,
                countLog: new Decimal(-Infinity),
                costLog: new Decimal(Math.log10(DIMENSION_BASE_COSTS[i] || 10)),
                baseProduction: (i === 0 ? 1 : 0.01)
            });
        }
    }

    function ensureCrystalMass(s) {
        if (!s.crystalMass || typeof s.crystalMass !== 'object') {
            s.crystalMass = { goethite: 0, hematite: 0, magnetite: 0, akaganeite: 0 };
        }
        if (s.crystalMass.goethite === undefined) s.crystalMass.goethite = 0;
        if (s.crystalMass.hematite === undefined) s.crystalMass.hematite = 0;
        if (s.crystalMass.magnetite === undefined) s.crystalMass.magnetite = 0;
        if (s.crystalMass.akaganeite === undefined) s.crystalMass.akaganeite = 0;
    }

    function setTotalCrystalMass(s, val) {
        ensureCrystalMass(s);
        const target = Math.max(0, parseValueToNumber(val));
        const currentTotal = (s.crystalMass.goethite || 0) + (s.crystalMass.hematite || 0) + (s.crystalMass.magnetite || 0) + (s.crystalMass.akaganeite || 0);
        if (currentTotal > 0 && target > 0) {
            const ratio = target / currentTotal;
            s.crystalMass.goethite = Math.round((s.crystalMass.goethite * ratio) * 100) / 100;
            s.crystalMass.hematite = Math.round((s.crystalMass.hematite * ratio) * 100) / 100;
            s.crystalMass.magnetite = Math.round((s.crystalMass.magnetite * ratio) * 100) / 100;
            s.crystalMass.akaganeite = Math.round((s.crystalMass.akaganeite * ratio) * 100) / 100;
        } else {
            const each = Math.round((target / 3) * 100) / 100;
            s.crystalMass.goethite = each;
            s.crystalMass.hematite = each;
            s.crystalMass.magnetite = each;
            s.crystalMass.akaganeite = 0;
        }
    }

    // ==========================================
    // 3. 全データ層リソース設定カタログ (DEBUG_RESOURCES_CONFIG)
    // ==========================================

    const DEBUG_RESOURCES_CONFIG = [
        // --- Tier 1: 通常データ層 (Normal / Tier 1) ---
        {
            id: 'points',
            key: 'pointsLog',
            name: '錆',
            unit: 'Rust',
            tier: 1,
            tierName: '通常データ',
            badgeClass: 'tier-normal',
            badgeIcon: '🟡',
            resetDesc: '※転生・BC・結晶化リセットで消失',
            type: 'decimalLog',
            placeholder: '例: 1000, 1e10, 1e500',
            get: (s) => s.pointsLog,
            format: (v) => formatResourceVal(v),
            set: (s, val) => { s.pointsLog = parseValueToLog10(val); }
        }
    ];

    // D1〜D8 の購入数 & 所持数をカタログに追加
    for (let i = 0; i < 8; i++) {
        const dimName = DIMENSION_NAMES[i];
        DEBUG_RESOURCES_CONFIG.push({
            id: `d${i + 1}_bought`,
            key: `dimensions[${i}].bought`,
            dimId: i,
            name: `基準次元 D${i + 1} (${dimName}) 購入数`,
            tier: 1,
            tierName: '通常データ',
            badgeClass: 'tier-normal',
            badgeIcon: '🟡',
            resetDesc: '※転生リセットで消失',
            type: 'integer',
            placeholder: '購入数 (例: 10, 100)',
            get: (s) => { ensureDimension(s, i); return s.dimensions[i].bought || 0; },
            format: (v) => String(Math.floor(Number(v) || 0)),
            set: (s, val) => {
                ensureDimension(s, i);
                s.dimensions[i].bought = Math.max(0, Math.floor(parseValueToNumber(val, false, true)));
            }
        });
        DEBUG_RESOURCES_CONFIG.push({
            id: `d${i + 1}_count`,
            key: `dimensions[${i}].countLog`,
            dimId: i,
            name: `基準次元 D${i + 1} (${dimName}) 所持数`,
            tier: 1,
            tierName: '通常データ',
            badgeClass: 'tier-normal',
            badgeIcon: '🟡',
            resetDesc: '※転生リセットで消失',
            type: 'decimalLog',
            placeholder: '所持数 (例: 1000, 1e20)',
            get: (s) => { ensureDimension(s, i); return s.dimensions[i].countLog; },
            format: (v) => formatResourceVal(v),
            set: (s, val) => {
                ensureDimension(s, i);
                s.dimensions[i].countLog = parseValueToLog10(val);
            }
        });
    }

    // --- Tier 2: 無限データ層 (Infinity / Tier 2) ---
    DEBUG_RESOURCES_CONFIG.push(
        {
            id: 'prestigePoints',
            key: 'prestigePointsLog',
            name: '記憶点 (PP)',
            tier: 2,
            tierName: '無限保存',
            badgeClass: 'tier-infinity',
            badgeIcon: '🔵',
            resetDesc: '※転生で保持、BCでリセット',
            type: 'decimalLog',
            placeholder: '例: 1e20, 1e100',
            get: (s) => s.prestigePointsLog,
            format: (v) => formatResourceVal(v),
            set: (s, val) => { s.prestigePointsLog = parseValueToLog10(val); }
        },
        {
            id: 'prestigeCount',
            key: 'prestigeCount',
            name: '転生回数',
            tier: 2,
            tierName: '無限保存',
            badgeClass: 'tier-infinity',
            badgeIcon: '🔵',
            resetDesc: '※BCでリセット',
            type: 'integer',
            placeholder: '例: 50, 1000',
            get: (s) => s.prestigeCount || 0,
            format: (v) => String(Math.floor(Number(v) || 0)),
            set: (s, val) => {
                const next = Math.max(0, Math.floor(parseValueToNumber(val, false, true)));
                if (next > (s.prestigeCount || 0)) {
                    s.totalPrestigeCount = (s.totalPrestigeCount || 0) + (next - (s.prestigeCount || 0));
                }
                s.prestigeCount = next;
            }
        },
        {
            id: 'totalPrestigeCount',
            key: 'totalPrestigeCount',
            name: '累計転生回数',
            tier: 2,
            tierName: '無限保存',
            badgeClass: 'tier-infinity',
            badgeIcon: '🔵',
            resetDesc: '※あらゆるリセットでも完全保持 (永続)',
            type: 'integer',
            placeholder: '例: 100, 10000',
            get: (s) => s.totalPrestigeCount || 0,
            format: (v) => String(Math.floor(Number(v) || 0)),
            set: (s, val) => { s.totalPrestigeCount = Math.max(0, Math.floor(parseValueToNumber(val, false, true))); }
        },
        {
            id: 'infinityPoints',
            key: 'infinityPointsLog',
            name: '無限ポイント (IP)',
            tier: 2,
            tierName: '無限保存',
            badgeClass: 'tier-infinity',
            badgeIcon: '🔵',
            resetDesc: '※BC獲得・結晶化でリセット',
            type: 'decimalLog',
            placeholder: '例: 1e50, 1e300',
            get: (s) => s.infinityPointsLog,
            format: (v) => formatResourceVal(v),
            set: (s, val) => { s.infinityPointsLog = parseValueToLog10(val); }
        },
        {
            id: 'infinityCount',
            key: 'infinityCount',
            name: '無限回数 (BC回数)',
            tier: 2,
            tierName: '無限保存',
            badgeClass: 'tier-infinity',
            badgeIcon: '🔵',
            resetDesc: '※結晶化でリセット',
            type: 'integer',
            placeholder: '例: 10, 100',
            get: (s) => s.infinityCount || 0,
            format: (v) => String(Math.floor(Number(v) || 0)),
            set: (s, val) => {
                const next = Math.max(0, Math.floor(parseValueToNumber(val, false, true)));
                if (next > (s.infinityCount || 0)) {
                    s.totalInfinityCount = (s.totalInfinityCount || 0) + (next - (s.infinityCount || 0));
                }
                s.infinityCount = next;
            }
        },
        {
            id: 'totalInfinityCount',
            key: 'totalInfinityCount',
            name: '累計無限回数',
            tier: 2,
            tierName: '無限保存',
            badgeClass: 'tier-infinity',
            badgeIcon: '🔵',
            resetDesc: '※あらゆるリセットでも完全保持 (永続)',
            type: 'integer',
            placeholder: '例: 50, 500',
            get: (s) => s.totalInfinityCount || 0,
            format: (v) => String(Math.floor(Number(v) || 0)),
            set: (s, val) => { s.totalInfinityCount = Math.max(0, Math.floor(parseValueToNumber(val, false, true))); }
        },
        {
            id: 'eternityPoints',
            key: 'eternityPointsLog',
            name: '永錆点 (EP)',
            tier: 2,
            tierName: '無限保存',
            badgeClass: 'tier-infinity',
            badgeIcon: '🔵',
            resetDesc: '※永劫通貨 (結晶化リセット対象外)',
            type: 'decimalLog',
            placeholder: '例: 1e10, 1e100',
            get: (s) => s.eternityPointsLog,
            format: (v) => formatResourceVal(v),
            set: (s, val) => { s.eternityPointsLog = parseValueToLog10(val); }
        },
        {
            id: 'eternalCount',
            key: 'eternalCount',
            name: '永劫回数',
            tier: 2,
            tierName: '無限保存',
            badgeClass: 'tier-infinity',
            badgeIcon: '🔵',
            resetDesc: '※あらゆるリセットでも完全保持 (永続)',
            type: 'integer',
            placeholder: '例: 5, 20',
            get: (s) => s.eternalCount || 0,
            format: (v) => String(Math.floor(Number(v) || 0)),
            set: (s, val) => { s.eternalCount = Math.max(0, Math.floor(parseValueToNumber(val, false, true))); }
        }
    );

    // --- Tier 3: 結晶化データ層 (Crystallization / Tier 3) ---
    DEBUG_RESOURCES_CONFIG.push(
        {
            id: 'rawCrystallon',
            key: 'rawCrystallon',
            name: '粗結晶',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※結晶化獲得・消費',
            type: 'number',
            placeholder: '例: 100, 1000',
            get: (s) => s.rawCrystallon || 0,
            format: (v) => Number(v || 0).toFixed(2),
            set: (s, val) => { s.rawCrystallon = Math.max(0, parseValueToNumber(val)); }
        },
        {
            id: 'crystalPoints',
            key: 'crystalPoints',
            name: '結晶点 (CP)',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※格子研究通貨 (リセット対象外)',
            type: 'number',
            placeholder: '例: 50, 500',
            get: (s) => s.crystalPoints || 0,
            format: (v) => Number(v || 0).toFixed(1),
            set: (s, val) => { s.crystalPoints = Math.max(0, parseValueToNumber(val)); }
        },
        {
            id: 'crystalMass',
            key: 'crystalMass',
            name: '結晶総質量',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※彫刻クラフト素材 (全相の合計質量: g)',
            type: 'number',
            placeholder: '例: 50.0, 200.0',
            get: (s) => {
                ensureCrystalMass(s);
                return (s.crystalMass.goethite || 0) + (s.crystalMass.hematite || 0) + (s.crystalMass.magnetite || 0) + (s.crystalMass.akaganeite || 0);
            },
            format: (v) => Number(v || 0).toFixed(2) + ' g',
            set: (s, val) => { setTotalCrystalMass(s, val); }
        },
        {
            id: 'crystalPolishingPowder',
            key: 'crystalPolishingPowder',
            name: '研磨粉末',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※彫刻研磨素材 (結晶化保持)',
            type: 'number',
            placeholder: '例: 10.0, 50.0',
            get: (s) => (s.crystalPolishingPowder !== undefined ? s.crystalPolishingPowder : 0),
            format: (v) => Number(v || 0).toFixed(2),
            set: (s, val) => {
                const num = Math.max(0, parseValueToNumber(val));
                s.crystalPolishingPowder = num;
            }
        },
        {
            id: 'harmonicEnergy',
            key: 'crystalResonance.harmonicEnergy',
            name: '調和エネルギー (HE)',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※共鳴調和 (結晶化保持)',
            type: 'number',
            placeholder: '例: 25.0, 100.0',
            get: (s) => ((s.crystalResonance && s.crystalResonance.harmonicEnergy !== undefined) ? s.crystalResonance.harmonicEnergy : 0),
            format: (v) => Number(v || 0).toFixed(2),
            set: (s, val) => {
                const num = Math.max(0, parseValueToNumber(val));
                if (!s.crystalResonance) s.crystalResonance = { harmonicEnergy: 0, activeMode: 'needle' };
                s.crystalResonance.harmonicEnergy = num;
            }
        },
        {
            id: 'reactorDissolvedSolute',
            key: 'reactorDissolvedSolute',
            name: '溶解溶質',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※リアクター溶質 (結晶化でリセット: g)',
            type: 'number',
            placeholder: '例: 15.0, 100.0',
            get: (s) => s.reactorDissolvedSolute || 0,
            format: (v) => Number(v || 0).toFixed(2) + ' g',
            set: (s, val) => { s.reactorDissolvedSolute = Math.max(0, parseValueToNumber(val)); }
        },
        {
            id: 'akaganeite',
            key: 'crystalMass.akaganeite',
            name: 'アカガネイト',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※準安定相・不純物 (温浴熟成で浄化: g)',
            type: 'number',
            placeholder: '例: 5.0, 20.0',
            get: (s) => { ensureCrystalMass(s); return s.crystalMass.akaganeite || 0; },
            format: (v) => Number(v || 0).toFixed(2) + ' g',
            set: (s, val) => {
                ensureCrystalMass(s);
                const num = Math.max(0, parseValueToNumber(val));
                s.crystalMass.akaganeite = num;
            }
        },
        {
            id: 'goethiteMass',
            key: 'crystalMass.goethite',
            name: 'ゲーサイト質量',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※針鉄鉱 α相 (基礎生産・共鳴: g)',
            type: 'number',
            placeholder: '例: 10.0, 50.0',
            get: (s) => { ensureCrystalMass(s); return s.crystalMass.goethite || 0; },
            format: (v) => Number(v || 0).toFixed(2) + ' g',
            set: (s, val) => {
                ensureCrystalMass(s);
                const num = Math.max(0, parseValueToNumber(val));
                s.crystalMass.goethite = num;
            }
        },
        {
            id: 'hematiteMass',
            key: 'crystalMass.hematite',
            name: 'ヘマタイト質量',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※赤鉄鉱 α相 (高熱・加速: g)',
            type: 'number',
            placeholder: '例: 10.0, 50.0',
            get: (s) => { ensureCrystalMass(s); return s.crystalMass.hematite || 0; },
            format: (v) => Number(v || 0).toFixed(2) + ' g',
            set: (s, val) => {
                ensureCrystalMass(s);
                const num = Math.max(0, parseValueToNumber(val));
                s.crystalMass.hematite = num;
            }
        },
        {
            id: 'magnetiteMass',
            key: 'crystalMass.magnetite',
            name: 'マグネタイト質量',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※磁鉄鉱 八面相 (磁性・自動化: g)',
            type: 'number',
            placeholder: '例: 10.0, 50.0',
            get: (s) => { ensureCrystalMass(s); return s.crystalMass.magnetite || 0; },
            format: (v) => Number(v || 0).toFixed(2) + ' g',
            set: (s, val) => {
                ensureCrystalMass(s);
                const num = Math.max(0, parseValueToNumber(val));
                s.crystalMass.magnetite = num;
            }
        },
        {
            id: 'crystallizationCount',
            key: 'crystallizationCount',
            name: '結晶化回数',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※マイルストーン参照',
            type: 'integer',
            placeholder: '例: 5, 20',
            get: (s) => s.crystallizationCount || 0,
            format: (v) => String(Math.floor(Number(v) || 0)),
            set: (s, val) => {
                const next = Math.max(0, Math.floor(parseValueToNumber(val, false, true)));
                if (next > (s.crystallizationCount || 0)) {
                    s.totalCrystallizationCount = (s.totalCrystallizationCount || 0) + (next - (s.crystallizationCount || 0));
                }
                s.crystallizationCount = next;
            }
        },
        {
            id: 'totalCrystallizationCount',
            key: 'totalCrystallizationCount',
            name: '累計結晶化回数',
            tier: 3,
            tierName: '結晶化保存',
            badgeClass: 'tier-crystallization',
            badgeIcon: '🟣',
            resetDesc: '※あらゆるリセットでも完全保持 (永続)',
            type: 'integer',
            placeholder: '例: 10, 50',
            get: (s) => s.totalCrystallizationCount || 0,
            format: (v) => String(Math.floor(Number(v) || 0)),
            set: (s, val) => { s.totalCrystallizationCount = Math.max(0, Math.floor(parseValueToNumber(val, false, true))); }
        }
    );

    // --- Tier 4: 永続データ層 (Permanent / Tier 4) ---
    DEBUG_RESOURCES_CONFIG.push(
        {
            id: 'totalClicks',
            key: 'totalClicks',
            name: '累計総クリック回数',
            tier: 4,
            tierName: '永続保存',
            badgeClass: 'tier-permanent',
            badgeIcon: '🟢',
            resetDesc: '※全リセット完全保持',
            type: 'integer',
            placeholder: '例: 100, 10000',
            get: (s) => s.totalClicks || 0,
            format: (v) => String(Math.floor(Number(v) || 0)),
            set: (s, val) => { s.totalClicks = Math.max(0, Math.floor(parseValueToNumber(val, false, true))); }
        },
        {
            id: 'hasUnlockedAutomation',
            key: 'hasUnlockedAutomation',
            name: '自動化解禁フラグ',
            tier: 4,
            tierName: '永続保存',
            badgeClass: 'tier-permanent',
            badgeIcon: '🟢',
            resetDesc: '※全リセット完全保持 (一度解禁されたら不変)',
            type: 'boolean',
            placeholder: 'true または false',
            get: (s) => Boolean(s.hasUnlockedAutomation),
            format: (v) => (v ? 'true (解禁)' : 'false (未解禁)'),
            set: (s, val) => { s.hasUnlockedAutomation = parseValueToBoolean(val); }
        },
        {
            id: 'totalRealTime',
            key: 'totalRealTime',
            name: '累計実時間',
            tier: 4,
            tierName: '永続保存',
            badgeClass: 'tier-permanent',
            badgeIcon: '🟢',
            resetDesc: '※全リセット完全保持 (秒単位)',
            type: 'number',
            placeholder: '例: 3600 (秒)',
            get: (s) => s.totalRealTime || 0,
            format: (v) => Number(v || 0).toFixed(1) + ' s',
            set: (s, val) => { s.totalRealTime = Math.max(0, parseValueToNumber(val)); }
        }
    );

    // エイリアスマッピング
    const RESOURCE_ALIAS_MAP = {
        'points': 'points',
        'pointslog': 'points',
        'rust': 'points',
        'prestigepoints': 'prestigePoints',
        'prestigepointslog': 'prestigePoints',
        'pp': 'prestigePoints',
        'prestigecount': 'prestigeCount',
        'totalprestigecount': 'totalPrestigeCount',
        'infinitypoints': 'infinityPoints',
        'infinitypointslog': 'infinityPoints',
        'ip': 'infinityPoints',
        'infinitycount': 'infinityCount',
        'totalinfinitycount': 'totalInfinityCount',
        'eternitypoints': 'eternityPoints',
        'eternitypointslog': 'eternityPoints',
        'ep': 'eternityPoints',
        'eternalcount': 'eternalCount',
        'rawcrystallon': 'rawCrystallon',
        'crystallon': 'rawCrystallon',
        'crystalpoints': 'crystalPoints',
        'cp': 'crystalPoints',
        'crystalmass': 'crystalMass',
        'polishingpowder': 'crystalPolishingPowder',
        'crystalpolishingpowder': 'crystalPolishingPowder',
        'harmonicenergy': 'harmonicEnergy',
        'he': 'harmonicEnergy',
        'reactordissolvedsolute': 'reactorDissolvedSolute',
        'solute': 'reactorDissolvedSolute',
        'akaganeite': 'akaganeite',
        'goethitemass': 'goethiteMass',
        'goethite': 'goethiteMass',
        'hematitemass': 'hematiteMass',
        'hematite': 'hematiteMass',
        'magnetitemass': 'magnetiteMass',
        'magnetite': 'magnetiteMass',
        'crystallizationcount': 'crystallizationCount',
        'totalcrystallizationcount': 'totalCrystallizationCount',
        'totalclicks': 'totalClicks',
        'hasunlockedautomation': 'hasUnlockedAutomation',
        'automation': 'hasUnlockedAutomation',
        'totalrealtime': 'totalRealTime'
    };

    function getResourceConfig(key) {
        if (!key) return null;
        const normalized = String(key).trim().toLowerCase();
        const resolvedId = RESOURCE_ALIAS_MAP[normalized] || key;
        return DEBUG_RESOURCES_CONFIG.find(r => r.id === resolvedId || r.key === resolvedId || r.id.toLowerCase() === normalized);
    }

    // ==========================================
    // 4. 統計値編集定義 (EDITABLE_STATS)
    // ==========================================

    const EDITABLE_STATS = {
        totalClicks: { integer: true, min: 0 },
        prestigeCount: { integer: true, min: 0 },
        totalPrestigeCount: { integer: true, min: 0 },
        infinityCount: { integer: true, min: 0 },
        totalInfinityCount: { integer: true, min: 0 },
        eternalCount: { integer: true, min: 0 },
        crystallizationCount: { integer: true, min: 0 },
        totalCrystallizationCount: { integer: true, min: 0 },
        tickReductionCount: { integer: true, min: 0 },
        newsSeen: { integer: true, min: 0 },
        newsDisplayCount: { integer: true, min: 0 },
        newspaperReadCount: { integer: true, min: 0 },
        totalRealTime: { integer: false, min: 0 },
        totalGameTime: { integer: false, min: 0 },
        prestigeRealTime: { integer: false, min: 0 },
        prestigeGameTime: { integer: false, min: 0 },
        infinityRealTime: { integer: false, min: 0 },
        infinityGameTime: { integer: false, min: 0 },
        eternityRealTime: { integer: false, min: 0 },
        eternityGameTime: { integer: false, min: 0 },
        crystallizationRealTime: { integer: false, min: 0 },
        crystallizationGameTime: { integer: false, min: 0 },
        storedOfflineTime: { integer: false, min: 0 },
        crystalReactorBlowouts: { integer: true, min: 0 },
        reactorSupersaturation: { integer: false, min: 0, max: 200 }
    };

    // ==========================================
    // 5. debugManager オブジェクト
    // ==========================================

    const debugManager = {
        // 設定カタログの参照
        RESOURCES: DEBUG_RESOURCES_CONFIG,
        EDITABLE_STATS: EDITABLE_STATS,
        DIMENSION_NAMES: DIMENSION_NAMES,

        enable: () => {
            state.debugMode = true;
            state.debugWindowVisible = true;
            if (window.uiManager && typeof window.uiManager.updateDebugVisibility === 'function') {
                window.uiManager.updateDebugVisibility(true);
            }
            if (window.updateUI) updateUI(true);
            console.log("Developer mode enabled.");
        },

        disable: () => {
            state.debugMode = false;
            state.debugWindowVisible = false;
            if (window.uiManager && typeof window.uiManager.updateDebugVisibility === 'function') {
                window.uiManager.updateDebugVisibility(true);
            }
            if (window.updateUI) updateUI(true);
            console.log("Developer mode disabled.");
        },

        toggle: () => {
            if (state.debugMode && state.debugWindowVisible !== false) {
                debugManager.disable();
            } else {
                debugManager.enable();
            }
        },

        savePermanently: () => {
            if (window.saveGame) {
                window.saveGame(true);
                return true;
            }
            return false;
        },

        // --- 全データ層リソース操作 API (統一版) ---

        getResourcesConfig: () => DEBUG_RESOURCES_CONFIG,

        getResource: (key) => {
            const config = getResourceConfig(key);
            if (!config) return undefined;
            return config.get(state);
        },

        getFormattedResource: (key) => {
            const config = getResourceConfig(key);
            if (!config) return '';
            const raw = config.get(state);
            return config.format(raw);
        },

        setResource: (key, val, shouldSave = true) => {
            const config = getResourceConfig(key);
            if (!config) {
                console.warn(`Unknown debug resource key: ${key}`);
                return { success: false, error: `Unknown resource: ${key}` };
            }
            config.set(state, val);
            if (shouldSave) {
                if (window.saveGame) window.saveGame(true);
                if (window.updateUI) window.updateUI(true);
            }
            const currentVal = config.get(state);
            return {
                success: true,
                id: config.id,
                name: config.name,
                key: config.key,
                value: currentVal,
                formatted: config.format(currentVal)
            };
        },

        applyAllResources: (resMap, shouldSave = true) => {
            if (!resMap || typeof resMap !== 'object') {
                return { success: false, count: 0 };
            }
            let appliedCount = 0;
            for (const [key, val] of Object.entries(resMap)) {
                if (val !== undefined && val !== null && String(val).trim() !== '') {
                    const config = getResourceConfig(key);
                    if (config) {
                        config.set(state, val);
                        appliedCount++;
                    }
                }
            }
            if (shouldSave && appliedCount > 0) {
                if (window.saveGame) window.saveGame(true);
                if (window.updateUI) window.updateUI(true);
            }
            return { success: true, count: appliedCount };
        },

        // 次元一括 / 個別操作
        setDimension: (dimIndex, countVal, boughtVal, shouldSave = true) => {
            const idx = Number(dimIndex);
            if (isNaN(idx) || idx < 0 || idx >= 8) return false;
            ensureDimension(state, idx);
            if (boughtVal !== undefined && boughtVal !== null && String(boughtVal).trim() !== '') {
                state.dimensions[idx].bought = Math.max(0, Math.floor(parseValueToNumber(boughtVal, false, true)));
            }
            if (countVal !== undefined && countVal !== null && String(countVal).trim() !== '') {
                state.dimensions[idx].countLog = parseValueToLog10(countVal);
            }
            if (shouldSave) {
                if (window.saveGame) window.saveGame(true);
                if (window.updateUI) window.updateUI(true);
            }
            return true;
        },

        setDimensionCount: (dimIndex, val, shouldSave = true) => {
            return debugManager.setResource(`d${Number(dimIndex) + 1}_count`, val, shouldSave);
        },

        setDimensionBought: (dimIndex, val, shouldSave = true) => {
            return debugManager.setResource(`d${Number(dimIndex) + 1}_bought`, val, shouldSave);
        },

        // --- 従来のコンビニエンスメソッド (後方互換性＆永続保存対応) ---

        addPoints: (n) => {
            if (typeof n === "string") {
                state.pointsLog = new Decimal(n).log10();
            } else if (n < 100) {
                state.pointsLog = addLog(state.pointsLog, new Decimal(n));
            } else {
                state.pointsLog = new Decimal(n);
            }
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI();
            console.log(`Points updated. Current Log10: ${state.pointsLog.toString()}`);
        },

        addInfPoints: (n) => {
            if (typeof n === "string") {
                state.infinityPointsLog = new Decimal(n).log10();
            } else if (n < 100) {
                state.infinityPointsLog = addLog(state.infinityPointsLog, new Decimal(n));
            } else {
                state.infinityPointsLog = new Decimal(n);
            }
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI();
        },

        addEtPoints: (n) => {
            if (typeof n === "string") {
                state.eternityPointsLog = new Decimal(n).log10();
            } else if (n < 100) {
                state.eternityPointsLog = addLog(state.eternityPointsLog, new Decimal(n));
            } else {
                state.eternityPointsLog = new Decimal(n);
            }
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI();
        },

        setPoints: (val) => debugManager.setResource('points', val, true),
        setPrestigePoints: (val) => debugManager.setResource('prestigePoints', val, true),
        setInfinityPoints: (val) => debugManager.setResource('infinityPoints', val, true),
        setEternityPoints: (val) => debugManager.setResource('eternityPoints', val, true),
        setCrystallon: (val) => debugManager.setResource('rawCrystallon', val, true),
        setCP: (val) => debugManager.setResource('crystalPoints', val, true),

        // --- 進行・マイルストーンジャンプ ---
        jumpTo: (stage) => {
            const s = stage.toUpperCase();
            console.log(`Jumping to milestone: ${s}`);

            if (s === 'PRE_INFINITY') {
                state.pointsLog = new Decimal(300);
            } else if (s === 'POST_BC') {
                state.pointsLog = new Decimal(10);
                state.infinityPointsLog = new Decimal(0); // 1 IP
                state.infinityCount = Math.max(state.infinityCount, 1);
            } else if (s === 'BI' || s === 'BREAK_INFINITY') {
                state.infinityPointsLog = new Decimal(6); // 1e6 IP
                state.isInfinityBroken = true;
                state.pointsLog = new Decimal(309);
            } else if (s === 'IC_ALL') {
                if (!state.challengeLevels) state.challengeLevels = {};
                for (let i = 1; i <= 10; i++) state.challengeLevels[i] = 1;
                if (window.updateAutobuyerUI) updateAutobuyerUI();
            } else if (s === 'ETERNITY_READY') {
                state.infinityPointsLog = new Decimal(100);
            } else if (s === 'POST_BE' || s === 'BREAK_ETERNITY') {
                state.eternityPointsLog = new Decimal(1);
                state.isEternityBroken = true;
                state.eternalCount = Math.max(state.eternalCount, 1);
            } else if (s === 'EE_STABLE') {
                state.pointsLog = new Decimal(1e10);
            } else if (s === 'EE_MAX') {
                state.pointsLog = new Decimal(1e18);
            } else if (s === 'PRE_CRYSTALLIZATION' || s === 'PRE_CRYSTALIZATION' || s === 'CRYSTALLIZATION_READY' || s === 'CRYSTALIZATION_READY') {
                state.pointsLog = new Decimal(924.5);
            } else if (s.startsWith('IC')) {
                const id = parseInt(s.slice(2));
                if (id >= 1 && id <= 10) {
                    state.activeChallenge = id;
                    const goalLog = window.gameLogic ? gameLogic.getChallengeGoalLog(id) : 308;
                    state.pointsLog = new Decimal(goalLog * 0.9);
                    console.log(`Jumped to Challenge ${id} at 90% goal.`);
                }
            }
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI();
        },

        setChallengeLevel: (id, level) => {
            if (!state.challengeLevels) state.challengeLevels = {};
            state.challengeLevels[id] = parseInt(level);
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI(true);
            console.log(`Challenge ${id} level set to ${level}`);
        },

        unlockAllChallenges: (level = 5) => {
            if (!state.challengeLevels) state.challengeLevels = {};
            for (let i = 1; i <= 10; i++) {
                state.challengeLevels[i] = Math.max(state.challengeLevels[i] || 0, parseInt(level));
            }
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI(true);
            if (window.updateAutobuyerUI) updateAutobuyerUI(true);
            console.log(`All challenges unlocked at Lv.${level}`);
        },

        resetChallenges: () => {
            state.challengeLevels = {};
            state.activeChallenge = null;
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI(true);
            console.log("Challenge progress reset.");
        },

        allAuto: (active = true) => {
            Object.keys(state.autobuyers).forEach(k => state.autobuyers[k] = active);
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI();
            console.log(`All autobuyers set to: ${active}`);
        },

        buyAllUpgrades: (layer = 'all') => {
            if (layer === 'all' || layer === 'normal') {
                if (!Array.isArray(state.upgrades)) state.upgrades = [];
                GAME_DATA.upgrades.forEach(u => { if (!state.upgrades.includes(u.id)) state.upgrades.push(u.id); });
            }
            if (layer === 'all' || layer === 'inf') {
                if (!Array.isArray(state.infinityUpgrades)) state.infinityUpgrades = [];
                GAME_DATA.infinityUpgrades.forEach(u => { if (!state.infinityUpgrades.includes(u.id)) state.infinityUpgrades.push(u.id); });
            }
            if (layer === 'all' || layer === 'et') {
                if (!Array.isArray(state.eternalUpgrades)) state.eternalUpgrades = [];
                GAME_DATA.eternityUpgrades.forEach(u => { if (!state.eternalUpgrades.includes(u.id)) state.eternalUpgrades.push(u.id); });
            }
            if (layer === 'all' || layer === 'crystal' || layer === 'studies') {
                if (!Array.isArray(state.unlockedStudies)) state.unlockedStudies = [];
                if (Array.isArray(GAME_DATA.crystalStudies)) {
                    GAME_DATA.crystalStudies.forEach(st => {
                        const numId = Number(st.id);
                        if (!state.unlockedStudies.includes(numId)) state.unlockedStudies.push(numId);
                    });
                }
                if (window.Calc && typeof Calc.ensureExhibitionSlots === 'function') {
                    Calc.ensureExhibitionSlots();
                }
            }
            if (window.Action && typeof Action.checkAchievements === 'function') Action.checkAchievements();
            if (window.uiManager) {
                uiManager._lastLatticeHash = null;
                uiManager.update(true);
            } else if (window.updateUI) {
                updateUI(true);
            }
            if (window.saveGame) window.saveGame(true);
        },

        resetUpgrades: (layer = 'all') => {
            if (layer === 'all' || layer === 'normal') state.upgrades = [];
            if (layer === 'all' || layer === 'inf') state.infinityUpgrades = [];
            if (layer === 'all' || layer === 'et') state.eternalUpgrades = [];
            if (layer === 'all' || layer === 'crystal' || layer === 'studies') state.unlockedStudies = [];
            if (window.uiManager) {
                uiManager._lastLatticeHash = null;
                uiManager.update(true);
            } else if (window.updateUI) {
                updateUI(true);
            }
            if (window.saveGame) window.saveGame(true);
        },

        unlockAllAch: () => {
            GAME_DATA.achievements.forEach(a => { if(!state.achievements.includes(a.id)) state.achievements.push(a.id); });
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI();
        },

        setStat: (key, value, skipUpdate = false) => {
            const config = EDITABLE_STATS[key];
            if (!config) {
                console.warn(`Unknown editable stat: ${key}`);
                return false;
            }
            let nextValue = Number(value);
            if (!Number.isFinite(nextValue)) {
                console.warn(`Invalid stat value for ${key}: ${value}`);
                return false;
            }
            if (config.integer) nextValue = Math.floor(nextValue);
            nextValue = Math.max(config.min, nextValue);
            if (config.max !== undefined) nextValue = Math.min(config.max, nextValue);

            // 特殊連動: 各リセット回数の増加分を累計回数にも自動加算
            if (key === 'prestigeCount' && nextValue > (state.prestigeCount || 0)) {
                const diff = nextValue - (state.prestigeCount || 0);
                state.totalPrestigeCount = (state.totalPrestigeCount || 0) + diff;
            }
            if (key === 'infinityCount' && nextValue > (state.infinityCount || 0)) {
                const diff = nextValue - (state.infinityCount || 0);
                state.totalInfinityCount = (state.totalInfinityCount || 0) + diff;
            }
            if (key === 'crystallizationCount' && nextValue > (state.crystallizationCount || 0)) {
                const diff = nextValue - (state.crystallizationCount || 0);
                state.totalCrystallizationCount = (state.totalCrystallizationCount || 0) + diff;
            }

            state[key] = nextValue;
            if (window.gameLogic && typeof gameLogic.checkMilestones === 'function') {
                gameLogic.checkMilestones();
            }
            if (window.saveGame) window.saveGame(true);
            if (!skipUpdate && window.updateUI) updateUI(true);
            return true;
        },

        adjustStat: (key, delta = 1, skipUpdate = false) => {
            const currentValue = Number(state[key] || 0);
            return debugManager.setStat(key, currentValue + Number(delta || 0), skipUpdate);
        },

        validate: () => {
            if (window.reportManager) {
                const result = window.reportManager.validateState();
                console.log("Validation Result:", result ? "OK" : "FOUND ISSUES");
            }
        },

        simulate: (seconds) => {
            console.log(`Simulating ${seconds} seconds...`);
            gameLogic.produce(seconds);
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI();
        },

        simulateOffline: (hours = 1) => {
            const seconds = hours * 3600;
            console.log(`Debug: Simulating offline progress for ${hours} hours (${seconds}s)...`);
            if (window.gameLogic && window.gameLogic.simulateOffline) {
                window.gameLogic.simulateOffline(seconds);
                if (window.showOfflineReport) window.showOfflineReport();
                if (window.saveGame) window.saveGame(true);
                if (window.updateUI) updateUI();
            }
        },

        testOfflineGap: (seconds = 3600) => {
            console.log(`Debug: Setting lastUpdate back by ${seconds}s and re-triggering simulation...`);
            state.lastUpdate = Date.now() - (seconds * 1000);
            if (window.gameLogic && window.gameLogic.simulateOffline) {
                window.gameLogic.simulateOffline(seconds);
                if (window.showOfflineReport) window.showOfflineReport();
                if (window.saveGame) window.saveGame(true);
                if (window.updateUI) updateUI();
            }
        },

        setUIMode: (mode = 'classic') => {
            const normalized = String(mode || '').toLowerCase();
            const validModes = ['classic', 'horizontal', 'modern'];
            const nextMode = validModes.includes(normalized) ? normalized : 'classic';
            state.uiMode = nextMode;
            if (window.uiManager && typeof window.uiManager.switchUIMode === 'function') {
                window.uiManager.switchUIMode(nextMode);
            } else if (window.updateUI) {
                updateUI();
            }
            if (window.saveGame) window.saveGame(true);
            console.log(`UI mode set to: ${nextMode}`);
        },

        setSpeed: (val = 1) => { 
            window.debugSpeed = val;
            console.log(`Debug speed set to x${val}`); 
        },

        timeWarp: (hours, options = {}) => {
            const warpHours = Number(hours);
            if (!Number.isFinite(warpHours) || warpHours <= 0) {
                console.warn(`Invalid timeWarp hours: ${hours}`);
                return null;
            }
            const autoBuyUpgrades = !!(options && options.autoBuyUpgrades);

            // 1. ワープ前の完全スナップショットを保存 (ロールバック用)
            _lastWarpSnapshot = serializeStateSnapshot(window.state);

            const toLogStr = (v) => {
                if (v === undefined || v === null) return '-Infinity';
                if (typeof v.toString === 'function') return v.toString();
                return String(v);
            };

            const captureSummary = () => ({
                pointsLog: toLogStr(state.pointsLog),
                infinityPointsLog: toLogStr(state.infinityPointsLog),
                prestigeCount: state.prestigeCount || 0,
                infinityCount: state.infinityCount || 0,
                totalInfinityCount: state.totalInfinityCount || 0,
                crystallizationCount: state.crystallizationCount || 0,
                totalGameTime: state.totalGameTime || 0
            });

            const before = captureSummary();

            const totalSeconds = warpHours * 3600;
            const baseNow = Math.max(Date.now(), (state.startTime || Date.now()) + (state.totalGameTime || 0) * 1000);
            let virtualNow = baseNow;

            if (state.lastCrunchTime > virtualNow) state.lastCrunchTime = virtualNow;
            if (state.lastPrestigeTime > virtualNow) state.lastPrestigeTime = virtualNow;
            if (window.gameLogic && window.gameLogic.autobuyerLastRuns) {
                const runs = window.gameLogic.autobuyerLastRuns;
                for (const k in runs) {
                    if (runs[k] > virtualNow) runs[k] = virtualNow;
                }
            }

            const addTimers = (sec) => {
                state.totalRealTime = (state.totalRealTime || 0) + sec;
                state.totalGameTime = (state.totalGameTime || 0) + sec;
                state.prestigeRealTime = (state.prestigeRealTime || 0) + sec;
                state.prestigeGameTime = (state.prestigeGameTime || 0) + sec;
                state.infinityRealTime = (state.infinityRealTime || 0) + sec;
                state.infinityGameTime = (state.infinityGameTime || 0) + sec;
                state.eternityRealTime = (state.eternityRealTime || 0) + sec;
                state.eternityGameTime = (state.eternityGameTime || 0) + sec;
                state.crystallizationRealTime = (state.crystallizationRealTime || 0) + sec;
                state.crystallizationGameTime = (state.crystallizationGameTime || 0) + sec;
            };

            const buyAffordableUpgrades = () => {
                if (!window.GAME_DATA || !window.Shop || typeof Shop.buyUpgrade !== 'function') return;
                if (Array.isArray(GAME_DATA.upgrades)) {
                    for (let j = 0; j < GAME_DATA.upgrades.length; j++) {
                        const u = GAME_DATA.upgrades[j];
                        if (state.upgrades.includes(u.id)) continue;
                        if (u.id && u.id.startsWith('bi_rust_upg_') && !state.isInfinityBroken) continue;
                        const cost = (window.Calc && typeof Calc.getUpgradeCostLog === 'function')
                            ? Calc.getUpgradeCostLog(u, 'upg')
                            : new Decimal(u.costLog !== undefined ? u.costLog : Math.log10(u.cost || 10));
                        if (typeof decGte === 'function' ? decGte(state.pointsLog, Decimal.sub(cost, 1e-12)) : Decimal.gte(state.pointsLog, Decimal.sub(cost, 1e-12))) {
                            Shop.buyUpgrade(u, 'upg', 'pointsLog');
                        }
                    }
                }
                const hasIP = (state.infinityCount > 0) || (typeof decGte === 'function' ? decGte(state.infinityPointsLog, 0) : Decimal.gte(state.infinityPointsLog, 0));
                if (hasIP && Array.isArray(GAME_DATA.infinityUpgrades)) {
                    for (let j = 0; j < GAME_DATA.infinityUpgrades.length; j++) {
                        const u = GAME_DATA.infinityUpgrades[j];
                        if (state.infinityUpgrades.includes(u.id)) continue;
                        const cost = (window.Calc && typeof Calc.getUpgradeCostLog === 'function')
                            ? Calc.getUpgradeCostLog(u, 'inf')
                            : new Decimal(Math.log10(u.cost || 1));
                        // inf_unspent 所持時は所持IPを0にして生産が崩壊しないよう、コストの2倍以上のIPがあるときのみ自動購入
                        const safetyMargin = state.infinityUpgrades.includes('inf_unspent') ? Math.log10(2) : 0;
                        if (typeof decGte === 'function' ? decGte(state.infinityPointsLog, Decimal.add(cost, safetyMargin)) : Decimal.gte(state.infinityPointsLog, Decimal.add(cost, safetyMargin))) {
                            Shop.buyUpgrade(u, 'inf', 'infinityPointsLog');
                        }
                    }
                }
            };

            const stepOnce = (dt) => {
                if (dt <= 0) return;
                virtualNow += dt * 1000;
                addTimers(dt);
                if (window.gameLogic && typeof gameLogic.produce === 'function') {
                    gameLogic.produce(dt);
                } else if ((state.crystallizationCount || 0) > 0 && window.gameLogic && typeof gameLogic.tickCrystallization === 'function') {
                    gameLogic.tickCrystallization(dt);
                }
                if (window.gameLogic && typeof gameLogic.runAutobuyers === 'function') {
                    gameLogic.runAutobuyers('max', virtualNow);
                }
                if (autoBuyUpgrades) {
                    buyAffordableUpgrades();
                }
                if (window.gameLogic && typeof gameLogic.checkMilestones === 'function') {
                    gameLogic.checkMilestones();
                }
            };

            const getNextInfUpgCostLog = () => {
                if (!autoBuyUpgrades || !window.GAME_DATA || !Array.isArray(GAME_DATA.infinityUpgrades)) return Infinity;
                let minCost = Infinity;
                const curIp = (state.infinityPointsLog instanceof Decimal) ? state.infinityPointsLog.toNumber() : Number(state.infinityPointsLog);
                const safetyMargin = state.infinityUpgrades.includes('inf_unspent') ? Math.log10(2) : 0;
                for (let j = 0; j < GAME_DATA.infinityUpgrades.length; j++) {
                    const u = GAME_DATA.infinityUpgrades[j];
                    if (state.infinityUpgrades.includes(u.id)) continue;
                    const c = (window.Calc && typeof Calc.getUpgradeCostLog === 'function')
                        ? Calc.getUpgradeCostLog(u, 'inf').toNumber() + safetyMargin
                        : Math.log10(u.cost || 1) + safetyMargin;
                    if (Number.isFinite(c) && c > curIp + 1e-6 && c < minCost) minCost = c;
                }
                return minCost;
            };

            const prevOfflineFlag = !!state.isProcessingOfflineTime;
            const origDateNow = Date.now;
            if (window.Auto && Auto.autobuyerLastRuns) {
                Auto.autobuyerLastRuns = {};
            }
            try {
                Date.now = () => virtualNow;
                state.isProcessingOfflineTime = true;
                let remainingSec = totalSeconds;
                let macroGuard = 0;

                // 適応サイクル・タイムワープ:
                // 1) 細粒度プローブ (0.5s刻み) で実サイクル時間とIP/s効率を実測
                // 2) IPが+0.20 log10伸びるまで、または次の無限強化購入点までをバッチ外挿
                // 3) 最後の15秒は細粒度実走してクランチ直後(e15等)で途切れないよう平衡点へ着地
                while (remainingSec > 20 && macroGuard < 800) {
                    macroGuard++;

                    const probeBudget = Math.min(30, remainingSec - 20);
                    const probeDt = 1.0;
                    let probedSec = 0;
                    let maxInfGainInProbe = -Infinity;
                    let firstCrunchSec = null;
                    let lastCrunchSec = null;
                    let crunchesInProbe = 0;

                    const probeSteps = Math.max(1, Math.ceil(probeBudget / probeDt));
                    for (let p = 0; p < probeSteps && remainingSec > 20; p++) {
                        const dt = Math.min(probeDt, remainingSec - 20);
                        if (window.Calc && typeof Calc.getInfGainLog === 'function') {
                            const g = Calc.getInfGainLog().toNumber();
                            if (Number.isFinite(g) && g > maxInfGainInProbe) maxInfGainInProbe = g;
                        }
                        const cPrev = state.totalInfinityCount || 0;
                        stepOnce(dt);
                        probedSec += dt;
                        remainingSec -= dt;
                        const cNow = state.totalInfinityCount || 0;
                        if (cNow > cPrev) {
                            crunchesInProbe += (cNow - cPrev);
                            if (firstCrunchSec === null) firstCrunchSec = probedSec;
                            lastCrunchSec = probedSec;
                            if (crunchesInProbe >= 2) break;
                        }
                    }

                    if (remainingSec <= 20) break;

                    // 実測IP/s効率を算出 (オートクランチ効率 vs パッシブIP効率)
                    let crunchIpsLog = -Infinity;
                    let avgCycleSec = null;
                    if (crunchesInProbe > 0 && Number.isFinite(maxInfGainInProbe)) {
                        avgCycleSec = (crunchesInProbe >= 2 && lastCrunchSec > firstCrunchSec)
                            ? (lastCrunchSec - firstCrunchSec) / (crunchesInProbe - 1)
                            : Math.max(2.0, firstCrunchSec || probedSec);
                        crunchIpsLog = maxInfGainInProbe - Math.log10(Math.max(1.0, avgCycleSec));
                    }

                    let passiveIpsLog = -Infinity;
                    if (state.infinityUpgrades && state.infinityUpgrades.includes('passive_crunch') && Number.isFinite(maxInfGainInProbe)) {
                        const passiveMult = (state.achievements && state.achievements.includes('ach_84')) ? 0.3 : 0.1;
                        passiveIpsLog = maxInfGainInProbe + Math.log10(passiveMult);
                    }

                    const bestIpsLog = Math.max(crunchIpsLog, passiveIpsLog);
                    const curIpLog = (state.infinityPointsLog instanceof Decimal) ? state.infinityPointsLog.toNumber() : Number(state.infinityPointsLog);

                    if (Number.isFinite(bestIpsLog) && bestIpsLog > -50 && Number.isFinite(curIpLog)) {
                        // IPを +0.35 log10 または次の無限強化コストまでバッチ外挿
                        const nextUpgLog = getNextInfUpgCostLog();
                        const targetIpLog = Math.min(curIpLog + 0.35, nextUpgLog);
                        const deltaLog = Math.max(0.05, targetIpLog - curIpLog);
                        const neededIpLog = curIpLog + Math.log10(Math.max(1e-6, Math.pow(10, deltaLog) - 1));
                        const rawBatchSec = Math.pow(10, Math.min(12, neededIpLog - bestIpsLog));
                        const batchSec = Math.min(remainingSec - 20, Math.max(15, Math.min(rawBatchSec, 86400)));

                        if (batchSec > 0) {
                            if (crunchesInProbe === 0) {
                                // オートクランチなしの連続放置中:
                                // produce() を飛ばさずサブステップ実走することで、T8→T1次元連鎖・滑らかソフトキャップ・パッシブIP/PP・リアクターを実放置/倍速と完全一致させる
                                const pSteps = Math.min(24, Math.max(4, Math.ceil(batchSec / 180)));
                                const pDt = batchSec / pSteps;
                                for (let ps = 0; ps < pSteps; ps++) {
                                    stepOnce(pDt);
                                }
                            } else {
                                const gainedIpLog = new Decimal(bestIpsLog).add(Math.log10(batchSec));
                                state.infinityPointsLog = (typeof addLog === 'function')
                                    ? addLog(state.infinityPointsLog, gainedIpLog)
                                    : state.infinityPointsLog;

                                if (crunchIpsLog >= passiveIpsLog && avgCycleSec && avgCycleSec > 0) {
                                    const estCrunches = Math.max(1, Math.floor(batchSec / avgCycleSec));
                                    state.infinityCount = (state.infinityCount || 0) + estCrunches;
                                    state.totalInfinityCount = (state.totalInfinityCount || 0) + estCrunches;
                                }

                                virtualNow += batchSec * 1000;
                                addTimers(batchSec);

                                // 結晶化後の場合はリアクター/彫刻もバッチ時間ぶん進める
                                if ((state.crystallizationCount || 0) > 0 && window.gameLogic && typeof gameLogic.tickCrystallization === 'function') {
                                    const cSteps = Math.min(40, Math.max(1, Math.ceil(batchSec / 120)));
                                    const cDt = batchSec / cSteps;
                                    for (let cs = 0; cs < cSteps; cs++) {
                                        gameLogic.tickCrystallization(cDt);
                                    }
                                }

                                if (autoBuyUpgrades) buyAffordableUpgrades();
                            }
                            if (window.gameLogic && typeof gameLogic.checkMilestones === 'function') {
                                gameLogic.checkMilestones();
                            }
                            remainingSec -= batchSec;
                        }
                    } else {
                        // クランチ/パッシブIPが動いていない状態（Pre-BC や crunch=OFF 等）は中粒度ステップで進行
                        const idleStep = Math.min(remainingSec - 20, Math.max(5, (remainingSec - 20) / 60));
                        stepOnce(idleStep);
                        remainingSec -= idleStep;
                    }
                }

                // 仕上げ実走: 残り時間を細粒度 (0.5s) で進める
                while (remainingSec > 0.001) {
                    const dt = Math.min(0.5, remainingSec);
                    stepOnce(dt);
                    remainingSec -= dt;
                }

                // オートクランチ・自動転生直後の底値で終わらないよう、前半15秒は転生許可でPP回復、後半15秒は転生停止で平衡Rustへ着地
                if (state.autobuyers && state.isInfinityBroken) {
                    const prevCrunchAuto = state.autobuyers.crunch;
                    const prevPrestigeAuto = state.autobuyers.prestige;
                    state.autobuyers.crunch = false;
                    for (let s = 0; s < 60; s++) {
                        if (s === 30) state.autobuyers.prestige = false;
                        virtualNow += 500;
                        if (window.gameLogic && typeof gameLogic.produce === 'function') gameLogic.produce(0.5);
                        if (window.gameLogic && typeof gameLogic.runAutobuyers === 'function') gameLogic.runAutobuyers('max', virtualNow);
                        if (autoBuyUpgrades) buyAffordableUpgrades();
                    }
                    state.autobuyers.crunch = prevCrunchAuto;
                    state.autobuyers.prestige = prevPrestigeAuto;
                }
            } finally {
                Date.now = origDateNow;
                state.isProcessingOfflineTime = prevOfflineFlag;
            }

            // 通常再生 (x1 / Date.now) に戻した際にタイマーが未来時刻で詰まらないよう再アンカー
            const realNow = Date.now();
            const crunchElapsedMs = Math.max(0, virtualNow - (state.lastCrunchTime || virtualNow));
            const prestigeElapsedMs = Math.max(0, virtualNow - (state.lastPrestigeTime || virtualNow));
            state.lastCrunchTime = realNow - crunchElapsedMs;
            state.lastPrestigeTime = realNow - prestigeElapsedMs;
            state.lastUpdate = realNow;
            if (window.gameLogic && window.gameLogic.autobuyerLastRuns) {
                window.gameLogic.autobuyerLastRuns = {};
            }

            const after = captureSummary();
            const canCrystallize = (typeof decGte === 'function' && state.pointsLog)
                ? decGte(state.pointsLog, 924.75)
                : (state.pointsLog && typeof Decimal !== 'undefined' ? Decimal.gte(state.pointsLog, 924.75) : false);

            if (window.uiManager && typeof window.uiManager.update === 'function') {
                window.uiManager.update(true);
            } else if (window.updateUI) {
                window.updateUI(true);
            }
            if (window.saveGame) window.saveGame(true);

            return {
                hours: warpHours,
                before,
                after,
                canCrystallize
            };
        },

        undoLastWarp: () => {
            if (!_lastWarpSnapshot) {
                return false;
            }
            try {
                let restored = JSON.parse(_lastWarpSnapshot);
                if (window.stateManager && typeof window.stateManager.deepRestore === 'function') {
                    restored = window.stateManager.deepRestore(restored);
                } else {
                    restored = fallbackDeepRestore(restored);
                }
                if (window.stateMigrations && typeof window.stateMigrations.migrate === 'function' && typeof window.createInitialState === 'function') {
                    window.stateMigrations.migrate(restored, window.createInitialState());
                }
                for (const key of Object.keys(window.state)) {
                    if (!(key in restored)) {
                        delete window.state[key];
                    }
                }
                Object.assign(window.state, restored);
                window.state.isProcessingOfflineTime = false;
                window.state.lastUpdate = Date.now();
                if (window.Auto && Auto.autobuyerLastRuns) {
                    Auto.autobuyerLastRuns = {};
                }
                if (window.gameLogic && window.gameLogic.autobuyerLastRuns) {
                    window.gameLogic.autobuyerLastRuns = {};
                }
                _lastWarpSnapshot = null;

                if (window.uiManager && typeof window.uiManager.update === 'function') {
                    window.uiManager.update(true);
                } else if (window.updateUI) {
                    window.updateUI(true);
                }
                if (window.saveGame) window.saveGame(true);
                return true;
            } catch (e) {
                console.error("undoLastWarp failed:", e);
                return false;
            }
        },

        hasWarpSnapshot: () => !!_lastWarpSnapshot,

        applyScenarioPreset: () => {
            if (!state.autobuyers) state.autobuyers = {};
            for (let i = 1; i <= 8; i++) {
                state.autobuyers[`d${i}`] = true;
            }
            state.autobuyers.tick = true;
            state.autobuyers.sacrifice = true;
            state.autobuyers.sacrificeSettings = Object.assign(
                { multiplier: "2" },
                state.autobuyers.sacrificeSettings || {},
                { multiplier: "2" }
            );
            state.autobuyers.prestige = true;
            state.autobuyers.prestigeSettings = Object.assign(
                { mode: "relative", value: "1e5", lastPrestigeGainLog: "0" },
                state.autobuyers.prestigeSettings || {},
                { mode: "relative", value: "1e5" }
            );
            state.autobuyers.crunch = true;
            state.autobuyers.crunchSettings = Object.assign(
                { mode: "peak", value: "308", lastCrunchGainLog: "0", peakThreshold: 0.8, minTimeLimit: 5, peakEffLog: new Decimal(-Infinity) },
                state.autobuyers.crunchSettings || {},
                { mode: "peak", peakThreshold: 0.8, minTimeLimit: 5, peakEffLog: new Decimal(-Infinity) }
            );
            if (window.saveGame) window.saveGame(true);
            const ui = (typeof window !== 'undefined' && window.uiManager) || null;
            if (ui) {
                if (typeof ui.updateAutobuyerUI === 'function') ui.updateAutobuyerUI(true);
                if (typeof ui.update === 'function') ui.update(true);
                if (typeof ui.showToast === 'function') {
                    ui.showToast({
                        name: 'シナリオ推奨オート適用',
                        icon: '🎯',
                        desc: 'D1〜D8・Tick・自動供犠(x2)・自動転生(前回比x1e5)・自動クランチ(ピーク80%/5秒)を有効化しました。'
                    });
                }
            }
            return true;
        },

        addOfflineTime: (seconds) => {
            state.storedOfflineTime = (state.storedOfflineTime || 0) + Number(seconds);
            console.log(`Added ${seconds}s to stored offline time. Current: ${state.storedOfflineTime.toFixed(1)}s`);
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI();
        },

        processOfflineTime: (speed = 100) => {
            state.isProcessingOfflineTime = !state.isProcessingOfflineTime;
            window.offlineProcessingSpeed = speed;
            console.log(`Offline time processing: ${state.isProcessingOfflineTime ? 'ENABLED' : 'DISABLED'} (Speed: ${speed} ticks/frame)`);
        },

        clearOfflineTime: () => {
            state.storedOfflineTime = 0;
            state.isProcessingOfflineTime = false;
            console.log("Stored offline time cleared.");
            if (window.saveGame) window.saveGame(true);
            if (window.updateUI) updateUI();
        },

        getOfflineStats: () => {
            console.table({
                "Stored Time (s)": (state.storedOfflineTime || 0).toFixed(2),
                "Stored Time (h)": ((state.storedOfflineTime || 0) / 3600).toFixed(2),
                "Processing": !!state.isProcessingOfflineTime,
                "Speed (ticks/frame)": window.offlineProcessingSpeed || 0,
                "Current RPS": (window.uiManager && uiManager.elements.rpsDisplay ? uiManager.elements.rpsDisplay.textContent : "N/A")
            });
        },

        // 開発者モード制御 (F12 コンソール専用コマンド)
        enable: () => {
            state.debugMode = true;
            state.debugWindowVisible = true;
            const ui = (typeof window !== 'undefined' && window.uiManager) || (typeof uiManager !== 'undefined' ? uiManager : null);
            if (ui && typeof ui.updateDebugVisibility === 'function') {
                ui.updateDebugVisibility(true);
            }
            if (typeof window !== 'undefined' && typeof window.updateUI === 'function') {
                window.updateUI(true);
            } else if (typeof updateUI === 'function') {
                updateUI(true);
            }
            if (typeof window !== 'undefined' && typeof window.saveGame === 'function') {
                window.saveGame(true);
            } else if (typeof saveGame === 'function') {
                saveGame(true);
            }
            console.log(
                "%c🛠️ 開発者モード (Debug Mode) が有効化されました。\n" +
                "%cフローティングデバッグウィンドウを表示しました。\n" +
                "利用可能なコマンド:\n" +
                "  debug.help()                   - 主要コマンド一覧を表示\n" +
                "  debug.disable()                - 開発者モードを無効化して非表示\n" +
                "  debug.toggle()                 - 有効/無効の切り替え\n" +
                "  debug.setResource(key, val)    - 全層リソース直接書き換え\n" +
                "  debug.setSpeed(multiplier)     - ゲーム速度変更 (例: debug.setSpeed(10))\n" +
                "  Shift + D                      - 有効中のみウィンドウの表示/非表示を切り替え",
                "color: #00d5ff; font-weight: bold; font-size: 1.1em;",
                "color: #eee;"
            );
            return true;
        },

        disable: () => {
            state.debugMode = false;
            state.debugWindowVisible = false;
            const ui = (typeof window !== 'undefined' && window.uiManager) || (typeof uiManager !== 'undefined' ? uiManager : null);
            if (ui && typeof ui.updateDebugVisibility === 'function') {
                ui.updateDebugVisibility(true);
            }
            if (typeof window !== 'undefined' && typeof window.updateUI === 'function') {
                window.updateUI(true);
            } else if (typeof updateUI === 'function') {
                updateUI(true);
            }
            if (typeof window !== 'undefined' && typeof window.saveGame === 'function') {
                window.saveGame(true);
            } else if (typeof saveGame === 'function') {
                saveGame(true);
            }
            console.log(
                "%c🛠️ 開発者モード (Debug Mode) が無効化されました。デバッグウィンドウを非表示にしました。",
                "color: #f39c12; font-weight: bold;"
            );
            return false;
        },

        toggle: () => {
            if (state.debugMode) {
                return debugManager.disable();
            } else {
                return debugManager.enable();
            }
        },

        help: () => {
            console.log(
                "%c🛠️ 超次元・錆び落とし職人・錆太郎 デバッグコマンド一覧\n" +
                "====================================================\n" +
                "【基本操作】\n" +
                "  debug.enable()                  - 開発者モード有効化 & デバッグウィンドウ表示\n" +
                "  debug.disable()                 - 開発者モード無効化 & デバッグウィンドウ非表示\n" +
                "  debug.toggle()                  - 開発者モードのトグル切り替え\n" +
                "  Shift + D                       - 有効化中のみウィンドウの表示/非表示を切り替え\n\n" +
                "【リソース・パラメータ操作】\n" +
                "  debug.setResource(key, val)     - リソース値を直接設定 (例: debug.setResource('points', '1e50'))\n" +
                "  debug.applyAllResources(obj)    - 複数リソースを一括設定\n" +
                "  debug.getResource(key)          - リソースの現在値を取得\n" +
                "  debug.setSpeed(multiplier)      - ゲーム実行速度を変更 (例: debug.setSpeed(5))\n\n" +
                "【進行・アンロック】\n" +
                "  debug.jump(phase)               - 指定フェーズへジャンプ (BI, IC_ALL, ETERNITY_READY 等)\n" +
                "  debug.buyAllUpgrades(layer)     - 指定層の全アップグレードを購入\n" +
                "  debug.unlockAllAch()            - 全実績を解除\n" +
                "  debug.unlockAllChallenges(lv)   - 全チャレンジを特定レベルで解除\n\n" +
                "【告知・更新履歴テスト】\n" +
                "  debug.showUpdatePopup(force)    - 大型アプデ告知ポップアップを表示 (デフォルト: force=true)\n" +
                "  debug.resetUpdatePopup()        - アプデ告知の既読状態をリセット (再表示テスト用)\n" +
                "  debug.showChangelog()           - 更新履歴モーダル (Changelog) を表示\n" +
                "====================================================",
                "color: #00d5ff; font-family: monospace;"
            );
        },

        // --- Phase 1: Onboarding & Communication Debug Commands ---
        showUpdatePopup: (force = true) => {
            const ui = (typeof window !== 'undefined' && window.uiManager) || (typeof uiManager !== 'undefined' ? uiManager : null);
            if (ui && typeof ui.showMajorUpdatePopup === 'function') {
                const res = ui.showMajorUpdatePopup(force);
                console.log(`%c[Sabitaro Debug]%c 大型アップデート告知ポップアップを表示しました (force=${force})。`, "color: #00d5ff; font-weight: bold;", "color: #eee;");
                return res;
            }
            const modal = document.getElementById('major-update-popup-modal');
            if (modal) {
                modal.style.display = 'flex';
                console.log(`%c[Sabitaro Debug]%c 大型アップデート告知ポップアップを表示しました (DOM直接)。`, "color: #00d5ff; font-weight: bold;", "color: #eee;");
                return true;
            }
            console.warn("[Sabitaro Debug] major-update-popup-modal が見つかりませんでした。");
            return false;
        },

        resetUpdatePopup: () => {
            state.lastSeenMajorUpdateVersion = null;
            if (typeof window !== 'undefined' && typeof window.saveGame === 'function') {
                window.saveGame(true);
            } else if (typeof saveGame === 'function') {
                saveGame(true);
            }
            console.log(
                "%c[Sabitaro Debug]%c アプデ告知既読状態をリセットしました (lastSeenMajorUpdateVersion = null)。次回リロード時または showUpdatePopup(false) で再表示されます。",
                "color: #00d5ff; font-weight: bold;",
                "color: #eee;"
            );
            return true;
        },

        showChangelog: () => {
            const ui = (typeof window !== 'undefined' && window.uiManager) || (typeof uiManager !== 'undefined' ? uiManager : null);
            if (ui && typeof ui.showChangelogModal === 'function') {
                const res = ui.showChangelogModal();
                console.log("%c[Sabitaro Debug]%c 更新履歴モーダル (Changelog) を表示しました。", "color: #00d5ff; font-weight: bold;", "color: #eee;");
                return res;
            }
            const modal = document.getElementById('changelog-modal');
            if (modal) {
                modal.style.display = 'flex';
                console.log("%c[Sabitaro Debug]%c 更新履歴モーダル (Changelog) を表示しました (DOM直接)。", "color: #00d5ff; font-weight: bold;", "color: #eee;");
                return true;
            }
            console.warn("[Sabitaro Debug] changelog-modal が見つかりませんでした。");
            return false;
        },

        // ユーティリティの公開 (テスト・UI参照用)
        parseValueToLog10: parseValueToLog10,
        parseValueToNumber: parseValueToNumber,
        parseValueToBoolean: parseValueToBoolean,
        formatResourceVal: formatResourceVal
    };

    // グローバルに公開
    window.debug = debugManager;

    // F12 コンソール初期化メッセージ
    console.log(
        "%c[Sabitaro Debug]%c 開発者ツールはコンソールコマンドから起動できます。\n" +
        "有効化: %cdebug.enable()%c または %cdebug.toggle()%c を入力してください。",
        "color: #00d5ff; font-weight: bold;",
        "color: #888;",
        "color: #2ecc71; font-weight: bold; background: rgba(46, 204, 113, 0.15); padding: 1px 4px; border-radius: 3px;",
        "color: #888;",
        "color: #2ecc71; font-weight: bold; background: rgba(46, 204, 113, 0.15); padding: 1px 4px; border-radius: 3px;",
        "color: #888;"
    );
})(window);

