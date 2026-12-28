/**
 * 超次元・錆び落とし職人・錆太郎 - math_utils.js
 * BreakEternity.js を用いた計算基盤および表示フォーマットを管理します。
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

    const mathUtils = {
        decGte: (a, b) => Decimal.gte(a, b),
        decLt: (a, b) => Decimal.lt(a, b),
        decGt: (a, b) => Decimal.gt(a, b),
        decLte: (a, b) => Decimal.lte(a, b),

        /**
         * 対数空間での加算: log10(10^l1 + 10^l2)
         * 公式: max(l1, l2) + log10(1 + 10^-|l1 - l2|)
         */
        addLog: (l1, l2) => {
            if (!isValid(l1)) return Decimal.fromValue_noAlloc(l2);
            if (!isValid(l2)) return Decimal.fromValue_noAlloc(l1);
            
            const d1 = Decimal.fromValue_noAlloc(l1);
            const d2 = Decimal.fromValue_noAlloc(l2);
            
            const max = d1.gt(d2) ? d1 : d2;
            const min = d1.gt(d2) ? d2 : d1;
            const diff = max.sub(min);

            // 指数の差が非常に大きい（16以上）場合、小さい方は無視できる
            if (diff.gte(16)) return max;

            // log10(10^max + 10^min) = max + log10(1 + 10^-(max-min))
            const res = max.add(Math.log10(1 + Math.pow(10, -diff.toNumber())));
            return isValid(res) ? res : max;
        },

        /**
         * 対数空間での減算: log10(10^l1 - 10^l2)
         * 公式: l1 + log10(1 - 10^-(l1 - l2))
         */
        subLog: (l1, l2) => {
            if (!isValid(l1)) return new Decimal(-Infinity);
            if (!isValid(l2)) return Decimal.fromValue_noAlloc(l1);
            
            const d1 = Decimal.fromValue_noAlloc(l1);
            const d2 = Decimal.fromValue_noAlloc(l2);

            if (d2.gte(d1)) return new Decimal(-Infinity);
            
            const diff = d1.sub(d2);
            if (diff.gte(16)) return d1;

            const res = d1.add(Math.log10(1 - Math.pow(10, -diff.toNumber())));
            return isValid(res) ? res : new Decimal(-Infinity);
        },

        /**
         * 10^l * mult + offset を対数空間で計算
         * 公式: log10(10^l * mult + offset)
         */
        safeLog10AddOffset: (l, mult = 1, offset = 1) => {
            if (!isValid(l)) return new Decimal(Math.log10(Math.max(1e-308, offset)));
            
            const dL = Decimal.fromValue_noAlloc(l);
            const logMult = Math.log10(Math.max(1e-308, mult));
            const logOffset = Math.log10(Math.max(1e-308, offset));
            
            // 1. log10(10^l * mult) = l + log10(mult)
            const term1 = dL.add(logMult);
            
            // 2. addLog(term1, logOffset) を実行
            return mathUtils.addLog(term1, logOffset);
        },

        /**
         * 自動購入機（クランチ/転生）の精密設定入力をパース・検証する
         * 対応形式:
         *  - 明示的Log10: log308, log(308), log10(308), log:308
         *  - 二重指数: ee5, 1e1e5, 1e2.5e4
         *  - 指数表記: 1.37e3, e308, 1e500, 2.5e924, 10^500, 2.5*10^500
         *  - 英語接尾辞: K, M, B, T, Qa, Qi, Sx, Sp, Oc, No, Dc, UDc, DDc, TDc, Vg, Ce など
         *  - 日本語単位: 万, 億, 兆, 京, 垓, 𥝱, 穣, 溝, 澗, 正, 載, 極, 恒河沙, 阿僧祇, 那由他, 不可思議, 無量大数
         *  - 通常数値:
         *      mode='time': 秒数 (>=0)
         *      mode='relative': 倍率 (>=1) -> log10(max(1, num))
         *      mode='fixed': >1000 は実数値 (log10(num)), 0<=num<=1000 は互換Log10値
         * @returns {{ valid: boolean, logDecimal: Decimal|null, seconds: number|null, previewText: string }}
         */
        validatePrecisionInput: (raw, mode = 'fixed') => {
            const invalid = (msg = '無効な入力') => ({ valid: false, logDecimal: null, seconds: null, previewText: msg });
            if (raw === null || raw === undefined) return invalid();
            const cleaned = String(raw).replace(/[\s,]/g, '');
            if (!cleaned || cleaned.startsWith('-')) return invalid();

            // Helper: format logDecimal into compact preview string
            const formatPreview = (logDec, targetMode) => {
                if (!isValid(logDec)) return '';
                const logNum = logDec.toNumber();
                let realStr;
                let logStr;
                if (logDec.gte(1e6) || !isFinite(logNum)) {
                    const logExp = Math.floor(logDec.log10().toNumber());
                    const logMant = logDec.div(Decimal.pow(10, logExp)).toNumber();
                    logStr = isFinite(logMant) ? `${logMant.toFixed(2)}e${logExp}` : logDec.toString();
                    realStr = `1e${logStr}`;
                } else if (logNum >= 1e5) {
                    const logExp = Math.floor(Math.log10(logNum));
                    const logMant = logNum / Math.pow(10, logExp);
                    logStr = `${logMant.toFixed(2)}e${logExp}`;
                    realStr = `1e${logStr}`;
                } else if (logNum >= 3) {
                    const exp = Math.floor(logNum + 1e-12);
                    let mant = Math.pow(10, logNum - exp);
                    if (mant >= 9.995) {
                        mant = 1.0;
                        realStr = `${mant.toFixed(2)}e${exp + 1}`;
                    } else {
                        realStr = `${mant.toFixed(2)}e${exp}`;
                    }
                    logStr = logNum.toFixed(2);
                } else {
                    const realVal = Math.pow(10, logNum);
                    realStr = realVal >= 100 ? realVal.toFixed(0) : (Number.isInteger(Number(realVal.toFixed(2))) ? String(Math.round(realVal)) : realVal.toFixed(2));
                    logStr = logNum.toFixed(2);
                }
                if (targetMode === 'relative') {
                    return `認識値: ${realStr}倍 (log10: +${logStr})`;
                }
                return `認識値: ${realStr} (log10: ${logStr})`;
            };

            if (mode === 'time') {
                if (!/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(cleaned)) {
                    return invalid('無効な秒数');
                }
                const sec = Number(cleaned);
                if (!isFinite(sec) || isNaN(sec) || sec < 0) {
                    return invalid('無効な秒数');
                }
                return {
                    valid: true,
                    logDecimal: null,
                    seconds: sec,
                    previewText: `認識値: ${sec}秒`
                };
            }

            let logDec = null;

            // 1. Explicit log10: log308, log(308), log10(308), log:308, log10:308
            const logParenMatch = cleaned.match(/^log(?:10)?\(([^()]+)\)$/i);
            const logColonMatch = !logParenMatch ? cleaned.match(/^log(?:10)?:(.+)$/i) : null;
            const logBareMatch = (!logParenMatch && !logColonMatch) ? cleaned.match(/^log(\d+(?:\.\d*)?(?:[eE]\+?\d+)?)$/i) : null;
            const logInner = logParenMatch ? logParenMatch[1] : (logColonMatch ? logColonMatch[1] : (logBareMatch ? logBareMatch[1] : null));
            if (logInner !== null) {
                if (!/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE]\+?\d+)?$/.test(logInner)) {
                    return invalid();
                }
                const d = Decimal.fromString(logInner);
                if (!isValid(d) || d.lt(0)) return invalid();
                logDec = d;
            }

            // 2. Double-exponential: ee5, 1e1e5, 1e2.5e4
            if (logDec === null) {
                const eeMatch = cleaned.match(/^ee(\+?(?:\d+(?:\.\d*)?|\.\d+))$/i);
                if (eeMatch) {
                    const innerExp = Decimal.fromString(eeMatch[1]);
                    if (!isValid(innerExp) || innerExp.lt(0)) return invalid();
                    logDec = Decimal.pow(10, innerExp);
                }
            }
            if (logDec === null) {
                const dblExpMatch = cleaned.match(/^(\d+(?:\.\d*)?|\.\d+)?[eE](\d+(?:\.\d*)?|\.\d+)[eE](\+?(?:\d+(?:\.\d*)?|\.\d+))$/);
                if (dblExpMatch) {
                    const m1 = dblExpMatch[1] !== undefined ? parseFloat(dblExpMatch[1]) : 1;
                    const m2 = Decimal.fromString(dblExpMatch[2]);
                    const e2 = Decimal.fromString(dblExpMatch[3]);
                    if (!isFinite(m1) || m1 <= 0 || !isValid(m2) || m2.lte(0) || !isValid(e2) || e2.lt(0)) return invalid();
                    logDec = Decimal.pow(10, e2).mul(m2).add(Math.log10(m1));
                }
            }

            // 3. Power of 10: 10^500, 2.5*10^500, 10^1e5
            if (logDec === null) {
                const pow10Match = cleaned.match(/^(?:(\d+(?:\.\d*)?|\.\d+)[*x×])?10\^(\+?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE]\+?\d+)?)$/i);
                if (pow10Match) {
                    const mant = pow10Match[1] !== undefined ? parseFloat(pow10Match[1]) : 1;
                    const expDec = Decimal.fromString(pow10Match[2]);
                    if (!isFinite(mant) || mant <= 0 || !isValid(expDec) || expDec.lt(0)) return invalid();
                    logDec = expDec.add(Math.log10(mant));
                }
            }

            // 4. Scientific notation: 1.37e3, e308, 1e500, 2.5e924
            if (logDec === null) {
                const sciMatch = cleaned.match(/^(\d+(?:\.\d*)?|\.\d+)?[eE](\+?(?:\d+(?:\.\d*)?|\.\d+))$/);
                if (sciMatch) {
                    const mant = sciMatch[1] !== undefined ? parseFloat(sciMatch[1]) : 1;
                    const expDec = Decimal.fromString(sciMatch[2]);
                    if (!isFinite(mant) || mant <= 0 || !isValid(expDec)) return invalid();
                    logDec = expDec.add(Math.log10(mant));
                }
            }

            // 5. English Standard / Short Scale suffixes
            if (logDec === null) {
                const engMatch = cleaned.match(/^(\d+(?:\.\d*)?|\.\d+)([a-zA-Z]+)$/);
                if (engMatch) {
                    const STANDARD_SUFFIXES = {
                        k: 3, m: 6, b: 9, t: 12,
                        qa: 15, qi: 18, sx: 21, sp: 24, oc: 27, no: 30,
                        dc: 33, udc: 36, ddc: 39, tdc: 42, qadc: 45, qidc: 48, sxdc: 51, spdc: 54, ocdc: 57, nodc: 60,
                        vg: 63, uvg: 66, dvg: 69, tvg: 72, qavg: 75, qivg: 78, sxvg: 81, spvg: 84, ocvg: 87, novg: 90,
                        tg: 93, qag: 123, qig: 153, sxg: 183, spg: 213, ocg: 243, nog: 273,
                        ce: 303
                    };
                    const exp = STANDARD_SUFFIXES[engMatch[2].toLowerCase()];
                    if (exp === undefined) return invalid();
                    const mant = parseFloat(engMatch[1]);
                    if (!isFinite(mant) || mant <= 0) return invalid();
                    logDec = new Decimal(exp).add(Math.log10(mant));
                }
            }

            // 6. Japanese units
            if (logDec === null) {
                const jpMatch = cleaned.match(/^(\d+(?:\.\d*)?|\.\d+)(万|億|兆|京|垓|𥝱|秭|穣|溝|澗|正|載|極|恒河沙|阿僧祇|那由他|不可思議|無量大数)$/);
                if (jpMatch) {
                    const JP_UNITS = {
                        '万': 4, '億': 8, '兆': 12, '京': 16, '垓': 20, '𥝱': 24, '秭': 24,
                        '穣': 28, '溝': 32, '澗': 36, '正': 40, '載': 44, '極': 48,
                        '恒河沙': 52, '阿僧祇': 56, '那由他': 60, '不可思議': 64, '無量大数': 68
                    };
                    const exp = JP_UNITS[jpMatch[2]];
                    const mant = parseFloat(jpMatch[1]);
                    if (exp === undefined || !isFinite(mant) || mant <= 0) return invalid();
                    logDec = new Decimal(exp).add(Math.log10(mant));
                }
            }

            // 7. Plain numbers
            if (logDec === null) {
                if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(cleaned)) {
                    return invalid();
                }
                const num = parseFloat(cleaned);
                if (isNaN(num) || num < 0) return invalid();

                if (mode === 'relative') {
                    if (!isFinite(num)) {
                        logDec = Decimal.fromString(cleaned).log10();
                    } else {
                        logDec = new Decimal(Math.log10(Math.max(1, num)));
                    }
                } else {
                    // mode === 'fixed'
                    if (!isFinite(num)) {
                        logDec = Decimal.fromString(cleaned).log10();
                    } else if (num > 1000) {
                        logDec = new Decimal(Math.log10(num));
                    } else {
                        // Backwards-compatible Log10 interpretation for 0 <= num <= 1000
                        logDec = new Decimal(num);
                    }
                }
            }

            if (!isValid(logDec) || logDec.lt(0)) {
                return invalid();
            }

            return {
                valid: true,
                logDecimal: logDec,
                seconds: null,
                previewText: formatPreview(logDec, mode)
            };
        },

        /**
         * 精密設定入力を Log10 (Decimal) に変換して返す。無効な場合は fallbackLog を返す。
         */
        parsePrecisionInputLog: (raw, mode = 'fixed', fallbackLog = 0) => {
            const res = mathUtils.validatePrecisionInput(raw, mode);
            if (res.valid && res.logDecimal !== null) {
                return res.logDecimal;
            }
            return (fallbackLog instanceof Decimal) ? fallbackLog : new Decimal(fallbackLog);
        }
    };

    Object.assign(window, mathUtils);
    window.mathUtils = mathUtils;
})(window);
