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
        }
    };

    Object.assign(window, mathUtils);
    window.mathUtils = mathUtils;
})(window);
