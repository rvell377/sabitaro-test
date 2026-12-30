/**
 * 超次元・錆び落とし職人・錆太郎 - ui_formatter.js
 * 数値、時間、倍率等のUI表示フォーマット関数を管理します。
 */

(function(window) {
    /**
     * 無効な値をチェックし、安全な代替値を返す内部関数
     */
    const isValid = (v) => {
        if (v === null || v === undefined) return false;
        if (v instanceof Decimal) {
            return isFinite(v.mag) && isFinite(v.layer) && !isNaN(v.mag) && !isNaN(v.layer);
        }
        return v !== -Infinity && !isNaN(v);
    };

    /**
     * 英語 Short Scale (Standard) の接尾辞を tier (0..999, 10^0 .. 10^2997) に対して生成
     * tier >= 1000 は null を返し Scientific へフォールバック
     */
    const STANDARD_BASE = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No"];
    const STANDARD_ONES = ["", "U", "D", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No"];
    const STANDARD_TENS = ["", "Dc", "Vg", "Tg", "Qag", "Qig", "Sxg", "Spg", "Ocg", "Nog"];
    const STANDARD_HUNDREDS = ["", "Ce", "Du", "Tc", "Qac", "Qic", "Sxc", "Spc", "Occ", "Noc"];

    const getStandardSuffix = (tier) => {
        if (!Number.isInteger(tier) || tier < 0 || tier > 999) return null;
        if (tier < STANDARD_BASE.length) return STANDARD_BASE[tier];
        const n = tier - 1; // tier 11 (10^33) => n = 10 => Dc
        const o = n % 10;
        const t = Math.floor(n / 10) % 10;
        const h = Math.floor(n / 100) % 10;
        return STANDARD_ONES[o] + STANDARD_TENS[t] + STANDARD_HUNDREDS[h];
    };

    // 万進法と、八十華厳「阿僧祇品」の後続単位。俱胝を基準に指数が倍増する。
    const JAPANESE_UNITS = [
        '万', '億', '兆', '京', '垓', '秭', '穣', '溝', '澗', '正', '載', '極',
        '恒河沙', '阿僧祇', '那由他', '不可思議', '無量大数'
    ].map((name, index) => ({ name, exponent: (index + 1) * 4 }));
    const KEGON_UNITS = [
        '矜羯羅', '阿伽羅', '最勝', '摩婆羅', '阿婆羅', '多婆羅', '界分', '普摩', '禰摩', '阿婆鈐', '彌伽婆',
        '毘攞伽', '毘伽婆', '僧羯邏摩', '毘薩羅', '毘贍婆', '毘盛伽', '毘素陀', '毘婆訶', '毘薄底', '毘佉擔',
        '称量', '一持', '異路', '顛倒', '三末耶', '毘覩羅', '奚婆羅', '伺察', '周広', '高出', '最妙', '泥羅婆',
        '訶理婆', '一動', '訶理蒲', '訶理三', '奚魯伽', '達攞歩陀', '訶魯那', '摩魯陀', '懺慕陀', '瑿攞陀',
        '摩魯摩', '調伏', '離憍慢', '不動', '極量', '阿麼怛羅', '勃麼怛羅', '伽麼怛羅', '那麼怛羅',
        '奚麼怛羅', '鞞麼怛羅', '鉢羅麼怛羅', '尸婆麼怛羅', '翳羅', '薜羅', '諦羅', '偈羅', '窣歩羅',
        '泥羅', '計羅', '細羅', '睥羅', '謎羅', '娑攞荼', '謎魯陀', '契魯陀', '摩覩羅', '娑母羅', '阿野娑',
        '迦麼羅', '阿怛羅', '醯魯耶', '薜魯婆', '羯羅波', '訶婆婆', '毘婆羅', '那婆羅', '摩攞羅', '娑婆羅',
        '迷攞普', '者麼羅', '馱麼羅', '鉢攞麼陀', '毘伽摩', '烏波跋多', '演説', '無尽', '出生', '無我',
        '阿畔多', '青蓮華', '鉢頭摩', '僧祇', '趣', '至', '阿僧祇', '阿僧祇転', '無量', '無量転', '無辺',
        '無辺転', '無等', '無等転', '不可数', '不可数転', '不可称', '不可称転', '不可思', '不可思転', '不可量',
        '不可量転', '不可説', '不可説転', '不可説不可説', '不可説不可説転'
    ].map((name, index) => ({ name, exponent: 112 * 2 ** index }));
    const KANJI_UNITS = [...JAPANESE_UNITS, ...KEGON_UNITS];
    const MAX_KEGON_EXPONENT = KEGON_UNITS[KEGON_UNITS.length - 1].exponent;
    const significantFormatters = Object.fromEntries([6, 9].map(precision => [
        precision,
        new Intl.NumberFormat('en-US', {
            useGrouping: false,
            minimumSignificantDigits: precision,
            maximumSignificantDigits: precision
        })
    ]));

    const formatMantissa = (value, precision) =>
        significantFormatters[precision]?.format(value) ?? value.toFixed(2);

    const formatKanjiLog = (log, precision) => {
        const suffixes = [];
        let remainder = log;
        for (let i = KANJI_UNITS.length - 1; i >= 0 && remainder >= 4; i--) {
            const { name, exponent } = KANJI_UNITS[i];
            if (remainder < exponent) continue;
            const count = Math.floor(remainder / exponent);
            remainder -= count * exponent;
            for (let j = 0; j < count; j++) suffixes.push(name);
        }
        const coefficient = formatMantissa(10 ** remainder, precision);
        if (Number(coefficient) >= 10000) {
            const roundedLog = log + (4 - remainder);
            if (roundedLog > log) return formatKanjiLog(roundedLog, precision);
        }
        return coefficient + suffixes.reverse().join(' ');
    };

    const formatKanji = (value, precision) => {
        const log = value.log10();
        const magnitude = log.abs().toNumber();
        if (magnitude <= MAX_KEGON_EXPONENT * 2) {
            if (log.lt(-2)) {
                if (log.gte(-6)) return precision ? formatMantissa(value.toNumber(), precision) : value.toNumber().toFixed(6).replace(/0+$/, '');
                return '1 / (' + formatKanjiLog(magnitude, precision) + ')';
            }
            return formatKanjiLog(log.toNumber(), precision);
        }

        // 表の最終単位を超える特殊な巨大数も、指数表記を出さず桁数を示す。
        // 再帰の段数は固定し、デバッグ入力の極端な Decimal にも対応する。
        const reciprocal = log.sign < 0 ? '1 / ' : '';
        const digits = log.abs().floor().add(1);
        const digitLog = digits.log10().toNumber();
        if (digitLog > MAX_KEGON_EXPONENT * 2) return reciprocal + '（桁数の表記範囲外）';
        return reciprocal + '（約' + formatKanjiLog(digitLog, precision) + '桁）';
    };

    /**
     * Decimalオブジェクトのフォーマット (v0.1.2 刷新版)
     */
    const formatDecimal = (d, stateNotation = "Scientific", precision = window.state?.numberPrecision) => {
        const significant = precision === 6 || precision === 9 ? precision : 0;
        try {
            if (!(d instanceof Decimal)) d = Decimal.fromValue_noAlloc(d);
            
            if (d.sign === 0 || (d.layer === 0 && d.mag === 0)) return "0.00";
            if (!isFinite(d.mag) || !isFinite(d.layer)) {
                if (isNaN(d.mag) || isNaN(d.layer)) return "NaN";
                return (d.sign < 0 ? "-" : "") + "Infinity";
            }
            if (d.sign < 0) return "-" + formatDecimal(d.abs(), stateNotation, significant);
            if (stateNotation === "JapaneseKegon") return formatKanji(d, significant);

            // 指数が 1e9 以上で再帰表記
            if (d.layer >= 2 || (d.layer === 1 && d.mag >= 1e9)) {
                return "e" + formatDecimal(d.log10(), stateNotation, significant);
            }

            const lDec = d.log10();
            const l = lDec.toNumber();
            if (!Number.isFinite(l)) return "0.00";
            if (l < -2) {
                const eNeg = Math.floor(l + 1e-12);
                const mNeg = Math.pow(10, l - eNeg);
                let resM = mNeg, resE = eNeg;
                if (significant ? Number(formatMantissa(resM, significant)) >= 10 : resM >= 9.995) { resM = 1; resE++; }
                return formatMantissa(resM, significant) + 'e' + resE;
            }
            if (l < 3) return formatMantissa(d.toNumber() + (significant ? 0 : 1e-9), significant);

            const e = Math.floor(l + 1e-12);
            const m = Math.pow(10, l - e);

            if (stateNotation === "Scientific") {
                let resM = m, resE = e;
                if (significant ? Number(formatMantissa(resM, significant)) >= 10 : resM >= 9.995) { resM = 1; resE++; }
                return formatMantissa(resM, significant) + 'e' + resE.toLocaleString();
            } else if (stateNotation === "Engineering") {
                let resE = Math.floor(e / 3) * 3;
                let resM = Math.pow(10, l - resE);
                if (significant ? Number(formatMantissa(resM, significant)) >= 1000 : resM >= 999.95) { resM = 1; resE += 3; }
                return formatMantissa(resM, significant) + 'e' + resE.toLocaleString();
            } else if (stateNotation === "Standard") {
                let index = Math.floor(e / 3);
                let resE = index * 3;
                let resM = Math.pow(10, l - resE);
                if (significant ? Number(formatMantissa(resM, significant)) >= 1000 : resM >= 999.95) {
                    resM = 1;
                    index++;
                }
                const suffix = getStandardSuffix(index);
                if (suffix !== null) {
                    return formatMantissa(resM, significant) + suffix;
                }
                let sciM = m, sciE = e;
                if (significant ? Number(formatMantissa(sciM, significant)) >= 10 : sciM >= 9.995) { sciM = 1; sciE++; }
                return formatMantissa(sciM, significant) + 'e' + sciE.toLocaleString();
            }
            return formatMantissa(m, significant) + 'e' + e.toLocaleString();
        } catch (e) {
            console.error("formatDecimal error:", e);
            return "ERR_D";
        }
    };

    const formatLog = (l, stateNotation = "Scientific", precision = window.state?.numberPrecision) => {
        if (!isValid(l)) return "0.00";
        if (l === Infinity || (l instanceof Decimal && isFinite(l.layer) && !isFinite(l.mag) && l.mag > 0)) return "Infinity";
        try {
            const d = Decimal.pow(10, l);
            return formatDecimal(d, stateNotation, precision);
        } catch (e) {
            console.error("formatLog error:", e, l);
            return "ERR_L";
        }
    };

    const formatTime = (s) => {
        if (s < 60) return s.toFixed(1) + "s";
        if (s < 3600) return Math.floor(s / 60) + "m " + (s % 60).toFixed(0) + "s";
        return Math.floor(s / 3600) + "h " + Math.floor((s % 3600) / 60) + "m";
    };

    const formatX = (val, notation) => "x" + formatLog(val, notation);
    const formatGain = (val, notation) => "+" + formatLog(val, notation);

    window.formatDecimal = formatDecimal;
    window.formatLog = formatLog;
    window.formatTime = formatTime;
    window.formatX = formatX;
    window.formatGain = formatGain;
    window.getStandardSuffix = getStandardSuffix;
})(window);
