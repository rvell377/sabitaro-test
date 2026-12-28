/**
 * 超次元・錆び落とし職人・錆太郎 - ui_templates.js
 * Extracted HTML Template generation logic for Milestone, Autobuyer, and Achievement UIs.
 */

(function(window) {
    let lastAutobuyerHash = "";
    let lastAchievementHash = "";
    let lastMilestoneCardsHash = "";
    let lastMilestoneGoalKey = "";

    const UITemplates = {
        updateMilestoneUI: function() {
            if (!this.elements.milestoneList) return;
            
            // 状態を明示的に取得して描画
            const goalInfo = gameLogic.getNextGoalInfo();
            const accent = goalInfo ? goalInfo.themeColor : 'var(--color-prestige)';
            const isCrystExperienced = ((state.totalCrystallizationCount || 0) > 0 || (state.crystallizationCount || 0) > 0 || (state.crystalPoints || 0) > 0 || (state.rawCrystallon || 0) > 0 || (state.crystalMilestones && state.crystalMilestones.length > 0));
            const showIM = (gameLogic.isPostBC() || (state.totalInfinityCount || 0) > 0 || (state.infinityCount || 0) > 0 || isCrystExperienced);

            // 構造コンテナを初回のみ作成し、毎フレームの全体 innerHTML 破壊によるちらつきを防止
            let topHost = document.getElementById('milestone-top-goal-host');
            let cardsHost = document.getElementById('milestone-cards-host');
            if (!topHost || !cardsHost) {
                this.elements.milestoneList.innerHTML = '<div id="milestone-top-goal-host"></div><div id="milestone-cards-host"></div>';
                topHost = document.getElementById('milestone-top-goal-host');
                cardsHost = document.getElementById('milestone-cards-host');
                lastMilestoneGoalKey = "";
                lastMilestoneCardsHash = "";
            }

            // 1. 最優先目標（枠は目標切替時のみ再構築し、進捗バー・数値のみ差分更新）
            if (goalInfo) {
                const goalKey = `${goalInfo.name}|${accent}|${goalInfo.rewardPreview}`;
                if (goalKey !== lastMilestoneGoalKey) {
                    lastMilestoneGoalKey = goalKey;
                    topHost.innerHTML = `
                        <div class="upgrade-card" style="background: linear-gradient(135deg, ${accent}22, rgba(0,0,0,0.4)); border: 2px solid ${accent}; padding: 20px; margin-bottom: 20px;">
                            <div style="font-size: 0.8rem; color: ${accent}; text-transform: uppercase; margin-bottom: 8px; letter-spacing: 1px;">👑 現在の最優先目標</div>
                            <div style="font-size: 1.3rem; font-weight: bold; margin-bottom: 12px;">${goalInfo.name} <span id="milestone-goal-pct" style="color: ${accent}; font-family: monospace;">(${goalInfo.progress.toFixed(1)}%)</span></div>
                            <div style="width:100%; height:12px; background:rgba(255,255,255,0.05); border-radius:6px; overflow:hidden; border: 1px solid rgba(255,255,255,0.1); margin-bottom:12px;">
                                <div id="milestone-goal-bar" style="width:${goalInfo.progress}%; height:100%; background: linear-gradient(90deg, ${accent}, #fff); box-shadow: 0 0 10px ${accent}88; transition: width 0.3s ease;"></div>
                            </div>
                            <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                                <span style="color: var(--text-dim);"><b style="color:${accent}">報酬:</b> ${goalInfo.rewardPreview}</span>
                                <span style="color: #fff; font-weight: bold;">目標: <span id="milestone-goal-rem" style="color:${accent}">${goalInfo.remainingText}</span></span>
                            </div>
                        </div>
                    `;
                } else {
                    const pctEl = document.getElementById('milestone-goal-pct');
                    const barEl = document.getElementById('milestone-goal-bar');
                    const remEl = document.getElementById('milestone-goal-rem');
                    const nextPct = `(${goalInfo.progress.toFixed(1)}%)`;
                    const nextWidth = `${goalInfo.progress}%`;
                    if (pctEl && pctEl.textContent !== nextPct) pctEl.textContent = nextPct;
                    if (barEl && barEl.style.width !== nextWidth) barEl.style.width = nextWidth;
                    if (remEl && remEl.textContent !== goalInfo.remainingText) remEl.textContent = goalInfo.remainingText;
                }
            } else if (lastMilestoneGoalKey !== "NONE") {
                lastMilestoneGoalKey = "NONE";
                topHost.innerHTML = "";
            }

            // 2〜4. マイルストーン一覧（達成状況や解禁状態が変わった時のみ再描画）
            const cardsHash = `${isCrystExperienced ? 1 : 0}|${showIM ? 1 : 0}|${(state.crystalMilestones || []).join(',')}|${(state.infinityMilestones || []).join(',')}|${(state.prestigeMilestones || []).join(',')}`;
            if (cardsHash === lastMilestoneCardsHash) return;
            lastMilestoneCardsHash = cardsHash;

            // 2. 結晶化マイルストーン (CM) 一覧
            let cmHtml = "";
            if (GAME_DATA.crystalMilestones && isCrystExperienced) {
                const cmList = GAME_DATA.crystalMilestones.map(m => {
                    const reached = state.crystalMilestones && state.crystalMilestones.includes(m.id);
                    let condText = "";
                    if (m.goalCrystCount !== undefined && m.goalMass !== undefined) {
                        condText = `結晶化 ${m.goalCrystCount}回 OR 結晶質量 ${m.goalMass.toLocaleString()}g`;
                    } else if (m.goalCrystCount !== undefined) {
                        condText = `結晶化 ${m.goalCrystCount}回`;
                    } else if (m.goalMass !== undefined) {
                        condText = `結晶質量 ${m.goalMass.toLocaleString()}g`;
                    }
                    if (m.trialReq !== undefined) {
                        condText += ` ＋ CT${m.trialReq}クリア`;
                    }
                    return `
                        <div class="upgrade-card ${reached ? 'bought' : ''}" style="${reached ? `border-color: #a855f7; background: rgba(168, 85, 247, 0.08); box-shadow: 0 0 10px rgba(168, 85, 247, 0.2);` : ''}">
                            <div class="card-title" style="color: #c084fc;">🔮 ${m.name}</div>
                            <div class="card-desc">${m.desc}</div>
                            <div style="font-size: 0.75rem; color: ${reached ? '#c084fc' : 'var(--text-dim)'}; margin-top: 8px; font-weight: bold;">
                                ${reached ? '✅ 達成済み' : '条件: ' + condText}
                            </div>
                        </div>
                    `;
                }).join('');
                cmHtml = `
                    <div style="margin: 20px 0 10px; border-bottom: 1px solid #a855f7; padding-bottom: 5px; color: #c084fc; font-size: 0.85rem; text-transform: uppercase; font-weight: bold; letter-spacing: 1px;">🔮 結晶化マイルストーン (CM)</div>
                    <div class="upgrade-grid" style="margin-top: 0; padding-top: 0;">${cmList}</div>
                `;
            }

            // 3. 無限マイルストーン (IM) 一覧
            let imHtml = "";
            if (showIM) {
                const imList = GAME_DATA.infinityMilestones.map(m => {
                    const reached = state.infinityMilestones.includes(m.id);
                    return `
                        <div class="upgrade-card ${reached ? 'bought' : ''}" style="${reached ? `border-color: var(--color-infinity); background: rgba(52, 152, 219, 0.05);` : ''}">
                            <div class="card-title" style="color: var(--color-infinity)">${m.name}</div>
                            <div class="card-desc">${m.desc}</div>
                            <div style="font-size: 0.75rem; color: ${reached ? 'var(--color-infinity)' : 'var(--text-dim)'}; margin-top: 8px; font-weight: bold;">
                                ${reached ? '✅ 達成済み' : '条件: BC ' + m.goal + '回'}
                            </div>
                        </div>
                    `;
                }).join('');
                imHtml = `
                    <div style="margin: 20px 0 10px; border-bottom: 1px solid var(--color-infinity); padding-bottom: 5px; color: var(--color-infinity); font-size: 0.85rem; text-transform: uppercase; font-weight: bold; letter-spacing: 1px;">♾️ 無限マイルストーン</div>
                    <div class="upgrade-grid" style="margin-top: 0; padding-top: 0;">${imList}</div>
                `;
            }

            // 4. 転生マイルストーン (PM) 一覧
            const pmList = GAME_DATA.prestigeMilestones.map(m => {
                const reached = state.prestigeMilestones.includes(m.id);
                let condText = "";
                if (m.goal !== undefined) condText = `${m.goal}回 転生`;
                else if (m.goalPP !== undefined) condText = `${m.goalPP} PP`;
                else if (m.goalRust !== undefined) condText = `e${m.goalRust} 錆`;

                return `
                    <div class="upgrade-card ${reached ? 'bought' : ''}" style="${reached ? `border-color: var(--color-secondary); background: rgba(46, 204, 113, 0.05);` : ''}">
                        <div class="card-title">${m.name}</div>
                        <div class="card-desc">${m.desc}</div>
                        <div style="font-size: 0.75rem; color: ${reached ? 'var(--color-secondary)' : 'var(--text-dim)'}; margin-top: 8px; font-weight: bold;">
                            ${reached ? '✅ 達成済み' : '条件: ' + condText}
                        </div>
                    </div>
                `;
            }).join('');
            
            const pmHeader = `<div style="margin: 20px 0 10px; border-bottom: 1px solid var(--color-prestige); padding-bottom: 5px; color: var(--color-prestige); font-size: 0.85rem; text-transform: uppercase; font-weight: bold; letter-spacing: 1px;">🚩 転生マイルストーン</div>`;
            const pmContainer = `<div class="upgrade-grid" style="margin-top: 0; padding-top: 0;">${pmList}</div>`;

            cardsHost.innerHTML = cmHtml + imHtml + pmHeader + pmContainer;
        },

        updateAutobuyerUI: function(force = false) {
            if (!this.elements || !this.elements.autobuyerList) return;
            const rawAutoClickRate = (window.Calc && typeof Calc.getRawAutoClickRate === 'function') ? Calc.getRawAutoClickRate() : 0;
            const isPostBCFlag = (window.gameLogic && typeof gameLogic.isPostBC === 'function' && gameLogic.isPostBC()) ? 1 : 0;
            const imLen = state.infinityMilestones ? state.infinityMilestones.length : 0;
            const cmLen = state.crystalMilestones ? state.crystalMilestones.length : 0;
            const currentHash = JSON.stringify(state.autobuyers) + "|" + JSON.stringify(state.challengeLevels) + "|" + state.eternalUpgrades.length + "|" + (state.infinityUpgrades ? state.infinityUpgrades.length : 0) + "|" + imLen + "|" + cmLen + "|" + isPostBCFlag + "|" + (state.isInfinityBroken ? 1 : 0) + "|" + (state.debugMode ? 1 : 0) + "|" + rawAutoClickRate.toFixed(2);
            if (!force && currentHash === lastAutobuyerHash) return;
            lastAutobuyerHash = currentHash;

            this.elements.autobuyerList.innerHTML = '';
            const unlockedKeys = [];
            const addBuyer = (key, label, condition, intervalText = "", extraHtml = "", headerExtraHtml = "", customTitle = null) => {
                if (!condition) return;
                unlockedKeys.push(key);
                const active = (key === 'autoClick' || key === 'normalUpgrades') ? (state.autobuyers[key] !== false) : !!state.autobuyers[key];
                const titleText = customTitle || `${label} 自動購入`;
                const div = document.createElement('div');
                div.className = `upgrade-card ${active ? 'bought' : ''}`;
                div.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span class="card-title">${titleText} ${intervalText ? `<span class="interval-badge">${intervalText}</span>` : ''}</span>
                        <div style="display:flex; align-items:center; gap:8px;">
                            ${headerExtraHtml}
                            <div class="toggle-btn ${active ? 'active' : ''}" id="toggle-auto-${key}">
                                <div class="toggle-label">${active ? 'ON' : 'OFF'}</div>
                            </div>
                        </div>
                    </div>
                    ${extraHtml}
                `;
                this.elements.autobuyerList.appendChild(div);
                const btn = document.getElementById(`toggle-auto-${key}`);
                if (btn) btn.onclick = () => { 
                    state.autobuyers[key] = !active; 
                    if (window.saveGame) saveGame();
                    this.updateAutobuyerUI(true); 
                };
            };

            // 一括ON/OFF バー
            const bulkBar = document.createElement('div');
            bulkBar.className = 'upgrade-card';
            bulkBar.style.cssText = 'padding: 10px 14px; margin-bottom: 10px; background: rgba(46, 204, 113, 0.06); border: 1px solid rgba(46, 204, 113, 0.25); display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;';
            bulkBar.innerHTML = `
                <div>
                    <span style="font-size:0.85rem; color:#2ecc71; font-weight:bold;">🤖 自動化一括制御</span>
                    <div style="font-size:0.72rem; color:var(--text-dim); margin-top:2px;">解禁済みの自動化をまとめてON/OFFします</div>
                </div>
                <div style="display:flex; gap:6px;">
                    <button id="auto-all-on-btn" class="shop-btn" style="padding:4px 10px; font-size:0.75rem; background:#27ae60; color:#fff; border:1px solid rgba(255,255,255,0.25); border-radius:4px; cursor:pointer; font-weight:bold;">すべてON</button>
                    <button id="auto-all-off-btn" class="shop-btn" style="padding:4px 10px; font-size:0.75rem; background:#c0392b; color:#fff; border:1px solid rgba(255,255,255,0.25); border-radius:4px; cursor:pointer; font-weight:bold;">すべてOFF</button>
                </div>
            `;
            this.elements.autobuyerList.appendChild(bulkBar);

            // 自動クリック (彫刻 / 永久強化で実際に自動クリック源を持つ時のみ表示)
            const autoClickUnlocked = rawAutoClickRate > 0;
            const autoClickRateLabel = `${rawAutoClickRate.toFixed(1)}回/s`;
            addBuyer('autoClick', '自動クリック', autoClickUnlocked, autoClickRateLabel, '', '', '🖱️ 自動クリック (Auto-Click)');

            // 通常強化 自動購入 (inf_auto_upg 所持時のみ表示)
            const normalUpgAutoUnlocked = Boolean(state.infinityUpgrades && state.infinityUpgrades.includes('inf_auto_upg'));
            addBuyer('normalUpgrades', '通常強化', normalUpgAutoUnlocked, 'INSTANT', '', '', '✨ 通常強化 自動購入');

            // ∞強化 自動購入 (限界突破済み または CM7所持時のみ表示)
            const infUpgAutoUnlocked = Boolean(state.isInfinityBroken || (state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_7')));
            addBuyer('infUpgrades', '∞強化', infUpgAutoUnlocked, 'INSTANT', '', '', '♾️ ∞強化 自動購入');

            // 次元の自動購入モード一括制御バー（いずれかの次元オートバイヤーが解禁されている場合）
            const hasAnyDimBuyer = [1, 2, 3, 4, 5, 6, 7, 8].some(i => {
                const chId = (i === 1) ? 4 : (i === 2 ? 3 : 9);
                return (gameLogic.isPostBC() && state.challengeLevels && state.challengeLevels[chId] >= 1) || state.eternalUpgrades.includes('inf_echo_2');
            });

            if (hasAnyDimBuyer) {
                const globalMode = state.autobuyers.dimBuyMode || 'max';
                const isSingle = globalMode === 'single';
                const modeBar = document.createElement('div');
                modeBar.className = 'upgrade-card';
                modeBar.style.cssText = 'padding: 10px 14px; margin-bottom: 12px; background: rgba(0, 213, 255, 0.05); border: 1px solid rgba(0, 213, 255, 0.25); display: flex; justify-content: space-between; align-items: center;';
                modeBar.innerHTML = `
                    <div>
                        <span style="font-size:0.85rem; color:#00d5ff; font-weight:bold;">⚙️ 次元自動購入モード (Instant時)</span>
                        <div style="font-size:0.72rem; color:var(--text-dim); margin-top:2px;">即時購入時の購入単位を一括設定します</div>
                    </div>
                    <button id="toggle-dim-buy-mode-btn" class="shop-btn" style="padding:4px 12px; font-size:0.75rem; background:${isSingle ? '#27ae60' : '#2980b9'}; color:white; border:1px solid rgba(255,255,255,0.3); border-radius:4px; cursor:pointer; font-weight:bold;">
                        ${isSingle ? '1個ずつ購入 (Single)' : 'Max一括購入 (Max)'}
                    </button>
                `;
                this.elements.autobuyerList.appendChild(modeBar);
                const modeBtn = document.getElementById('toggle-dim-buy-mode-btn');
                if (modeBtn) {
                    modeBtn.onclick = () => {
                        state.autobuyers.dimBuyMode = (state.autobuyers.dimBuyMode === 'single') ? 'max' : 'single';
                        state.autobuyers.dimBuyModes = {};
                        if (this.showToast) {
                            this.showToast({
                                name: '自動購入設定',
                                icon: '🤖',
                                desc: `次元自動購入モードを「${state.autobuyers.dimBuyMode === 'single' ? '1個ずつ購入' : 'Max一括購入'}」に変更しました`
                            });
                        }
                        this.updateAutobuyerUI(true);
                        if (window.saveGame) saveGame();
                    };
                }
            }

            // 新しいICのIDマッピングに基づいて解禁判定
            for (let i = 1; i <= 8; i++) {
                const chId = (i === 1) ? 4 : (i === 2 ? 3 : 9); // T1:IC4, T2:IC3, T3-8:IC9
                const isUnlocked = (gameLogic.isPostBC() && state.challengeLevels && state.challengeLevels[chId] >= 1) || state.eternalUpgrades.includes('inf_echo_2');
                const reward = gameLogic.getChallengeReward(chId);
                const intervalText = (typeof reward === 'number') ? `${reward.toFixed(1)}s` : (reward === 'max' ? 'INSTANT' : '');
                
                const dimKey = `d${i}`;
                const currentMode = (state.autobuyers.dimBuyModes && state.autobuyers.dimBuyModes[dimKey]) || state.autobuyers.dimBuyMode || 'max';
                const isInstant = intervalText === 'INSTANT' || (state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_4'));
                
                let headerExtraHtml = "";
                if (isInstant && isUnlocked) {
                    const isSingle = currentMode === 'single';
                    headerExtraHtml = `
                        <button class="shop-btn" id="toggle-dim-mode-${dimKey}" title="クリックで購入モード個別切替 (1個 / Max)" style="padding: 2px 7px; font-size: 0.68rem; background: ${isSingle ? 'rgba(39, 174, 96, 0.85)' : 'rgba(41, 128, 185, 0.85)'}; color: white; border: 1px solid rgba(255,255,255,0.25); border-radius: 3px; cursor: pointer;">
                            ${isSingle ? '1個' : 'Max'}
                        </button>
                    `;
                }

                addBuyer(dimKey, `T${i}`, isUnlocked, intervalText, "", headerExtraHtml);

                if (isInstant && isUnlocked) {
                    const modeBtn = document.getElementById(`toggle-dim-mode-${dimKey}`);
                    if (modeBtn) {
                        modeBtn.onclick = (e) => {
                            e.stopPropagation();
                            state.autobuyers.dimBuyModes = state.autobuyers.dimBuyModes || {};
                            state.autobuyers.dimBuyModes[dimKey] = (currentMode === 'single') ? 'max' : 'single';
                            this.updateAutobuyerUI(true);
                            if (window.saveGame) saveGame();
                        };
                    }
                }
            }
            
            // Tickの自動購入 (IC1)
            const tickUnlocked = (gameLogic.isPostBC() && state.challengeLevels && state.challengeLevels[1] >= 1) || state.eternalUpgrades.includes('inf_echo_2');
            const tickReward = gameLogic.getChallengeReward(1);
            const tickIntervalText = (typeof tickReward === 'number') ? `${tickReward.toFixed(1)}s` : (tickReward === 'max' ? 'INSTANT' : '');
            addBuyer('tick', 'Tick', tickUnlocked, tickIntervalText);
            
            // 自動クランチ (IC6) + 精密設定
            const crunchReward = gameLogic.getChallengeReward(6);
            const crunchIntervalText = (typeof crunchReward === 'number') ? `${crunchReward.toFixed(0)}s` : (crunchReward === 'precision' ? 'SMART' : '');
            let crunchSettingsHtml = "";
            if (crunchReward === 'precision') {
                const s = state.autobuyers.crunchSettings || { mode: "fixed", value: "308", peakThreshold: 0.8, minTimeLimit: 5 };
                const isPeak = (s.mode === 'peak');
                const initRes = (!isPeak && typeof validatePrecisionInput === 'function') ? validatePrecisionInput(s.value, s.mode || 'fixed') : { valid: true, previewText: '' };
                const safeVal = String(s.value !== undefined ? s.value : "308").replace(/"/g, '&quot;');
                const peakPct = Math.round((s.peakThreshold !== undefined ? s.peakThreshold : 0.8) * 100);
                const minSec = s.minTimeLimit !== undefined ? s.minTimeLimit : 5;
                crunchSettingsHtml = `
                    <div class="precision-panel" style="margin-top:10px; padding:10px; background:rgba(0,0,0,0.3); border-radius:5px; border:1px solid var(--color-infinity);">
                        <div style="font-size:0.7rem; color:var(--color-infinity); margin-bottom:5px;">⚙️ 精密クランチ設定</div>
                        <select onchange="state.autobuyers.crunchSettings.mode = this.value; if(window.uiManager && uiManager.updateAutobuyerUI) { uiManager.updateAutobuyerUI(true); } else if(window.uiManager && uiManager.refreshInlinePrecisionPreview) { uiManager.refreshInlinePrecisionPreview(this.parentElement, this.value); } saveGame();" style="width:100%; background:#222; color:#fff; border:1px solid #444; font-size:0.75rem; border-radius:3px; padding:2px;">
                            <option value="fixed" ${s.mode === 'fixed' ? 'selected' : ''}>固定目標 (例: 1.37e3 / 1e308 / 1.5M / Log10)</option>
                            <option value="relative" ${s.mode === 'relative' ? 'selected' : ''}>前回比 (n倍)</option>
                            <option value="time" ${s.mode === 'time' ? 'selected' : ''}>時間指定 (秒)</option>
                            <option value="peak" ${isPeak ? 'selected' : ''}>効率優先 (ピーク監視)</option>
                        </select>
                        ${isPeak ? `
                            <div class="precision-preview" style="font-size:0.72rem; margin-top:6px; text-align:center; color:#00d5ff;">📉 閾値: ${peakPct}% / ⏳ 最小猶予: ${minSec}秒</div>
                        ` : `
                            <input type="text" value="${safeVal}"
                                oninput="if(window.uiManager && uiManager.refreshInlinePrecisionPreview) uiManager.refreshInlinePrecisionPreview(this.parentElement, state.autobuyers.crunchSettings.mode, this.value);"
                                onchange="const m = state.autobuyers.crunchSettings.mode || 'fixed'; const res = validatePrecisionInput(this.value, m); if (!res.valid) { alert('無効な値です。指数表記 (例: 1.37e3, 1e500, ee4)・単位 (1.5M, 100万)・Log10 (308, log308) を入力してください。'); const fb = (m === 'time' ? '1' : (m === 'relative' ? '2' : '308')); this.value = fb; state.autobuyers.crunchSettings.value = fb; } else { state.autobuyers.crunchSettings.value = this.value.trim(); } if(window.uiManager && uiManager.refreshInlinePrecisionPreview) uiManager.refreshInlinePrecisionPreview(this.parentElement, m, this.value); saveGame();"
                                style="width:100%; margin-top:5px; background:#111; color:var(--color-infinity); border:1px solid #444; font-size:0.8rem; text-align:center; border-radius:3px;">
                            <div class="precision-preview" style="font-size:0.68rem; margin-top:4px; text-align:center; color:${initRes.valid ? 'var(--text-dim, #aaa)' : '#ff6b6b'};">${initRes.previewText || ''}</div>
                        `}
                        <button type="button" class="modern-btn" onclick="if(window.uiManager && uiManager.showCrunchSettingsModal) uiManager.showCrunchSettingsModal();" style="width:100%; margin-top:6px; font-size:0.74rem;">⚙️ 詳細設定（ピーク監視・閾値）</button>
                    </div>
                `;
            }
            addBuyer('crunch', '自動クランチ', (gameLogic.isPostBC() && state.challengeLevels && state.challengeLevels[6] >= 1) || state.eternalUpgrades.includes('et_auto_inf'), crunchIntervalText, crunchSettingsHtml);

            // 自動転生 (IM10) + 設定
            if (state.infinityMilestones.includes('inf_mile_10')) {
                const s = state.autobuyers.prestigeSettings || { mode: "fixed", value: "20" };
                const initRes = (typeof validatePrecisionInput === 'function') ? validatePrecisionInput(s.value, s.mode || 'fixed') : { valid: true, previewText: '' };
                const safeVal = String(s.value !== undefined ? s.value : "20").replace(/"/g, '&quot;');
                const prestigeSettingsHtml = `
                    <div class="precision-panel" style="margin-top:10px; padding:10px; background:rgba(0,0,0,0.3); border-radius:5px; border:1px solid var(--color-prestige);">
                        <div style="font-size:0.7rem; color:var(--color-prestige); margin-bottom:5px;">⚙️ 自動転生設定</div>
                        <select onchange="state.autobuyers.prestigeSettings.mode = this.value; if(window.uiManager && uiManager.refreshInlinePrecisionPreview) uiManager.refreshInlinePrecisionPreview(this.parentElement, this.value); saveGame();" style="width:100%; background:#222; color:#fff; border:1px solid #444; font-size:0.75rem; border-radius:3px; padding:2px;">
                            <option value="fixed" ${s.mode === 'fixed' ? 'selected' : ''}>固定目標 (例: 1.37e3 / 1e308 / 1.5M / Log10)</option>
                            <option value="relative" ${s.mode === 'relative' ? 'selected' : ''}>前回比 (n倍)</option>
                            <option value="time" ${s.mode === 'time' ? 'selected' : ''}>時間指定 (秒)</option>
                        </select>
                        <input type="text" value="${safeVal}"
                            oninput="if(window.uiManager && uiManager.refreshInlinePrecisionPreview) uiManager.refreshInlinePrecisionPreview(this.parentElement, state.autobuyers.prestigeSettings.mode, this.value);"
                            onchange="const m = state.autobuyers.prestigeSettings.mode || 'fixed'; const res = validatePrecisionInput(this.value, m); if (!res.valid) { alert('無効な値です。指数表記 (例: 1.37e3, 1e500, ee4)・単位 (1.5M, 100万)・Log10 (20, log20) を入力してください。'); const fb = (m === 'time' ? '1' : (m === 'relative' ? '2' : '20')); this.value = fb; state.autobuyers.prestigeSettings.value = fb; } else { state.autobuyers.prestigeSettings.value = this.value.trim(); } if(window.uiManager && uiManager.refreshInlinePrecisionPreview) uiManager.refreshInlinePrecisionPreview(this.parentElement, m, this.value); saveGame();"
                            style="width:100%; margin-top:5px; background:#111; color:var(--color-prestige); border:1px solid #444; font-size:0.8rem; text-align:center; border-radius:3px;">
                        <div class="precision-preview" style="font-size:0.68rem; margin-top:4px; text-align:center; color:${initRes.valid ? 'var(--text-dim, #aaa)' : '#ff6b6b'};">${initRes.previewText || ''}</div>
                    </div>
                `;
                addBuyer('prestige', '自動転生', true, 'SMART', prestigeSettingsHtml);
            }

            // 自動次元供犠 (IC8) + 倍率設定
            const sacrificeUnlocked = (gameLogic.getChallengeReward(8) === 'auto');
            let sacrificeSettingsHtml = "";
            if (sacrificeUnlocked) {
                if (!state.autobuyers.sacrificeSettings) {
                    state.autobuyers.sacrificeSettings = { multiplier: "1.1" };
                }
                const sacS = state.autobuyers.sacrificeSettings;
                const sacValRaw = (sacS.multiplier !== undefined && sacS.multiplier !== null && String(sacS.multiplier).trim() !== '') ? String(sacS.multiplier) : "1.1";
                const sacInitRes = (typeof validatePrecisionInput === 'function') ? validatePrecisionInput(sacValRaw, 'relative') : { valid: true, previewText: '' };
                const safeSacVal = sacValRaw.replace(/"/g, '&quot;');
                sacrificeSettingsHtml = `
                    <div class="precision-panel" style="margin-top:10px; padding:10px; background:rgba(0,0,0,0.3); border-radius:5px; border:1px solid #f39c12;">
                        <div style="font-size:0.7rem; color:#f39c12; margin-bottom:5px;">⚙️ 自動供犠設定</div>
                        <div style="font-size:0.68rem; color:var(--text-dim, #aaa); margin-bottom:4px;">発動倍率 (例: 1.1 / 2 / 10 / 1.37e3 / 1e5 / 1.5K)</div>
                        <input type="text" value="${safeSacVal}"
                            oninput="if(window.uiManager && uiManager.refreshInlinePrecisionPreview) uiManager.refreshInlinePrecisionPreview(this.parentElement, 'relative', this.value);"
                            onchange="const res = validatePrecisionInput(this.value, 'relative'); if (!res.valid || !res.logDecimal || res.logDecimal.lt(0.001)) { alert('無効な値です。1より大きい倍率を入力してください (例: 1.1, 2, 10, 1.37e3, 1e5, 1.5K)。'); this.value = '1.1'; state.autobuyers.sacrificeSettings.multiplier = '1.1'; } else { state.autobuyers.sacrificeSettings.multiplier = this.value.trim(); } if(window.uiManager && uiManager.refreshInlinePrecisionPreview) uiManager.refreshInlinePrecisionPreview(this.parentElement, 'relative', this.value); saveGame();"
                            style="width:100%; margin-top:4px; background:#111; color:#f39c12; border:1px solid #444; font-size:0.8rem; text-align:center; border-radius:3px;">
                        <div class="precision-preview" style="font-size:0.68rem; margin-top:4px; text-align:center; color:${sacInitRes.valid ? 'var(--text-dim, #aaa)' : '#ff6b6b'};">${sacInitRes.previewText || ''}</div>
                    </div>
                `;
            }
            addBuyer('sacrifice', '次元供犠', sacrificeUnlocked, sacrificeUnlocked ? "SMART" : "", sacrificeSettingsHtml);

            // 解禁済みオートバイヤーが0個の時は一括バーを隠し、案内カードを表示
            if (unlockedKeys.length === 0) {
                bulkBar.style.display = 'none';
                const emptyCard = document.createElement('div');
                emptyCard.className = 'upgrade-card';
                emptyCard.style.cssText = 'padding: 16px; text-align: center; color: var(--text-dim); font-size: 0.82rem;';
                emptyCard.textContent = '現在利用可能な自動購入機はありません（無限挑戦のクリアや強化購入で解禁されます）';
                this.elements.autobuyerList.appendChild(emptyCard);
            }

            // 一括ON/OFFボタンのイベント接続
            const allOnBtn = document.getElementById('auto-all-on-btn');
            const allOffBtn = document.getElementById('auto-all-off-btn');
            if (allOnBtn) {
                allOnBtn.onclick = () => {
                    unlockedKeys.forEach(k => { state.autobuyers[k] = true; });
                    if (window.saveGame) saveGame();
                    this.updateAutobuyerUI(true);
                };
            }
            if (allOffBtn) {
                allOffBtn.onclick = () => {
                    unlockedKeys.forEach(k => { state.autobuyers[k] = false; });
                    if (window.saveGame) saveGame();
                    this.updateAutobuyerUI(true);
                };
            }
        },

        updateAchievementUI: function(force = false) {
            if (!this.elements.achievementList) return;
            const currentHash = state.achievements.length;
            if (!force && currentHash === lastAchievementHash) return;
            lastAchievementHash = currentHash;

            this.elements.achievementList.innerHTML = '';
            GAME_DATA.achievements.forEach(a => {
                const unlocked = state.achievements.includes(a.id); 
                const shouldShow = a.visibilityCheck ? a.visibilityCheck(state) : true;
                if (!shouldShow && !unlocked) return;

                let extraInfo = '';
                if (unlocked) {
                    const timestamp = state.achievementDates ? state.achievementDates[a.id] : null;
                    let dateStr = '';
                    if (timestamp) {
                        const date = new Date(timestamp);
                        const y = date.getFullYear();
                        const m = String(date.getMonth() + 1).padStart(2, '0');
                        const d = String(date.getDate()).padStart(2, '0');
                        const hh = String(date.getHours()).padStart(2, '0');
                        const mm = String(date.getMinutes()).padStart(2, '0');
                        dateStr = `獲得日: ${y}/${m}/${d} ${hh}:${mm}`;
                    }
                    const dateHtml = dateStr ? `<div style="font-size:0.65rem; color:#aaa; margin-top:2px;">${dateStr}</div>` : '';
                    extraInfo = `<div style="font-size:0.7rem; color:var(--color-primary)">効果: ${a.effect}</div>${dateHtml}`;
                } else {
                    extraInfo = `<div style="font-size:0.7rem; color:#e74c3c; margin-top:2px;">ヒント: ${a.hint || '条件不明'}</div>`;
                }

                const div = document.createElement('div'); 
                div.className = `achievement-card ${unlocked ? 'unlocked' : ''}`;
                div.innerHTML = `<div style="font-size: 2rem;">${a.icon}</div><div><div class="card-title">${a.name}</div><div class="card-desc">${unlocked ? a.desc : '???'}</div>${extraInfo}</div>`;
                this.elements.achievementList.appendChild(div);
            });
        },

        updateUIHeader: function(notation) {
            // 1. 常時更新（ヘッダー部分 - フォーカスレイヤーに基づく）
            let displayLog = state.pointsLog;
            let unit = "錆";
            let perSecLog = new Decimal(-Infinity);
            let perSecLabel = "毎秒(RPS): ";
            let nextGainLabel = "";

            const isSelectedIn = (el) => {
                if (!el || typeof window === 'undefined' || typeof window.getSelection !== 'function') return false;
                try {
                    const sel = window.getSelection();
                    if (!sel || sel.isCollapsed) return false;
                    return (sel.anchorNode && el.contains(sel.anchorNode)) || (sel.focusNode && el.contains(sel.focusNode));
                } catch (e) {
                    return false;
                }
            };
            const safeSetText = (el, text) => {
                if (!el || isSelectedIn(el)) return;
                if (el.textContent !== text) el.textContent = text;
            };

            const hasPrestigedEver = (state.totalPrestigeCount || 0) > 0 || (state.prestigeCount || 0) > 0 || (state.totalInfinityCount || 0) > 0 || (state.infinityCount || 0) > 0 || (state.crystallizationCount || 0) > 0 || decGt(state.prestigePointsLog, -Infinity);

            if (state.uiFocusLayer === 1) { // Infinity (IP)
                displayLog = state.infinityPointsLog;
                unit = "∞錆";
                perSecLog = gameLogic.getIPPerSecLog ? gameLogic.getIPPerSecLog() : new Decimal(-Infinity);
                perSecLabel = "IP/sec: ";
                const iGL = gameLogic.getInfGainLog();
                if (decGt(iGL, -Infinity)) nextGainLabel = ` | 次回: +${formatLog(iGL, notation)}`;
                else if ((state.totalInfinityCount || 0) > 0) nextGainLabel = ` | 次回: +0`;
            } else if (state.uiFocusLayer === 2) { // Crystallization (CP)
                const cpCount = state.crystalPoints || 0;
                displayLog = cpCount > 0 ? Math.log10(cpCount) : new Decimal(-Infinity);
                unit = "CP";
                perSecLabel = "粗結晶: ";
                const rawCryst = (state.rawCrystallon || 0);
                perSecLog = rawCryst > 0 ? Math.log10(rawCryst) : new Decimal(-Infinity);
                const cpGain = (window.Calc && Calc.getCPGain) ? Math.floor(Calc.getCPGain()) : 0;
                nextGainLabel = ` | 次回: +${cpGain} CP`;
            } else { // Rust (Default)
                displayLog = state.pointsLog;
                unit = "錆";
                perSecLog = (window.Calc && typeof Calc.getEffectiveRustPerSecLog === 'function')
                    ? Calc.getEffectiveRustPerSecLog()
                    : new Decimal(-Infinity);
                perSecLabel = "毎秒(RPS): ";
                const pGL = gameLogic.getPrestigeGainLog();
                if (decGt(pGL, -Infinity)) nextGainLabel = ` | 次回: +${formatLog(pGL, notation)} 記憶`;
                else if (hasPrestigedEver) nextGainLabel = ` | 次回: +0 記憶`;
            }

            if (state.uiFocusLayer === 2) {
                safeSetText(this.elements.pointDisplay, (state.crystalPoints || 0).toLocaleString());
            } else {
                safeSetText(this.elements.pointDisplay, formatLog(displayLog, notation));
            }
            if (this.elements.resourceUnit) safeSetText(this.elements.resourceUnit, unit);
            if (window.debugSpeed === 0) {
                perSecLog = new Decimal(-Infinity);
            }
            if (this.elements.dynamicStatusLine) {
                if (state.uiFocusLayer === 2) {
                    safeSetText(this.elements.dynamicStatusLine, `${perSecLabel}${(state.rawCrystallon || 0).toLocaleString()}${nextGainLabel}`);
                } else {
                    let autoClickSuffix = "";
                    if (state.uiFocusLayer !== 1 && window.debugSpeed !== 0 && window.Calc && typeof Calc.getAutoClickRate === 'function') {
                        const autoClickRate = Calc.getAutoClickRate();
                        if (autoClickRate > 0 && typeof Calc.getAutoClickRPSLog === 'function') {
                            let autoClickRpsLog = Calc.getAutoClickRPSLog();
                            if (state.activeCrystalTrial && typeof Calc.getTrialCompressedRateLog === 'function') {
                                autoClickRpsLog = Calc.getTrialCompressedRateLog(autoClickRpsLog, state.activeCrystalTrial);
                            }
                            autoClickSuffix = ` (+クリック: ${formatLog(autoClickRpsLog, notation)}/s)`;
                        }
                    }
                    safeSetText(this.elements.dynamicStatusLine, `${perSecLabel}${formatLog(perSecLog, notation)}${autoClickSuffix}${nextGainLabel}`);
                }
            }

            // フォーカスに応じた小さな表示の更新 (自動BC/転生中に消えたり出たりしてちらつかないよう解禁後は常時維持)
            if (this.elements.rustPointsTiny) {
                if (state.uiFocusLayer !== 0 && (decGt(state.pointsLog, -Infinity) || hasPrestigedEver)) {
                    this.elements.rustPointsTiny.style.display = 'inline-block';
                    safeSetText(this.elements.rustPointsTiny, `錆: ${formatLog(state.pointsLog, notation)}`);
                } else {
                    this.elements.rustPointsTiny.style.display = 'none';
                }
            }
            if (this.elements.prestigePointsTiny) {
                if (hasPrestigedEver) {
                    this.elements.prestigePointsTiny.style.display = 'inline-block';
                    safeSetText(this.elements.prestigePointsTiny, `記憶: ${decGt(state.prestigePointsLog, -Infinity) ? formatLog(state.prestigePointsLog, notation) : '0'}`);
                } else {
                    this.elements.prestigePointsTiny.style.display = 'none';
                    safeSetText(this.elements.prestigePointsTiny, '');
                }
            }
            if (this.elements.infinityPointsTiny) {
                const isInfUnlocked = ((state.totalInfinityCount || 0) > 0 || state.infinityCount > 0 || decGt(state.infinityPointsLog, -Infinity) || (state.totalCrystallizationCount || 0) > 0 || (state.crystallizationCount || 0) > 0);
                if (state.uiFocusLayer !== 1 && isInfUnlocked) {
                    this.elements.infinityPointsTiny.style.display = 'inline-block';
                    const totalIPSLog = gameLogic.getTotalIPPerSecLog();
                    if (decGte(totalIPSLog, -100)) {
                        safeSetText(this.elements.infinityPointsTiny, `IP: ${formatLog(state.infinityPointsLog, notation)} (+${formatLog(totalIPSLog, notation)}/s)`);
                    } else {
                        safeSetText(this.elements.infinityPointsTiny, `IP: ${formatLog(state.infinityPointsLog, notation)}`);
                    }
                } else {
                    this.elements.infinityPointsTiny.style.display = 'none';
                }
            }
            if (this.elements.crystalPointsTiny) {
                const isCrystUnlocked = ((state.totalCrystallizationCount || 0) > 0 || (state.crystallizationCount || 0) > 0 || (state.crystalPoints || 0) > 0 || decGte(state.pointsLog, 924.75));
                if (state.uiFocusLayer !== 2 && isCrystUnlocked) {
                    this.elements.crystalPointsTiny.style.display = 'inline-block';
                    safeSetText(this.elements.crystalPointsTiny, `CP: ${(state.crystalPoints || 0).toLocaleString()}`);
                } else {
                    this.elements.crystalPointsTiny.style.display = 'none';
                }
            }
            if (this.elements.eternityPointsTiny) {
                if ((state.eternalCount || 0) > 0 || decGt(state.eternityPointsLog, -Infinity)) {
                    this.elements.eternityPointsTiny.style.display = 'inline-block';
                    safeSetText(this.elements.eternityPointsTiny, `永: ${formatLog(state.eternityPointsLog, notation)}`);
                } else {
                    this.elements.eternityPointsTiny.style.display = 'none';
                }
            }
            
            // 貯蔵時間の表示更新
            if (this.elements.storedTimeTiny) {
                const stored = state.storedOfflineTime || 0;
                if (stored > 0) {
                    this.elements.storedTimeTiny.style.display = 'block';
                    this.elements.storedTimeTiny.textContent = stored < 60 ? `⌛ ${stored.toFixed(1)}s` : `⌛ ${Math.floor(stored / 60)}m`;
                    this.elements.storedTimeTiny.style.opacity = (state.isProcessingOfflineTime && Math.floor(Date.now() / 250) % 2 === 0) ? '0.6' : '1.0';
                    this.elements.storedTimeTiny.style.background = state.isProcessingOfflineTime ? 'var(--color-primary)' : 'var(--color-infinity)';
                } else {
                    this.elements.storedTimeTiny.style.display = 'none';
                }
            }

            // RPS display
            let rpsLog = (window.Calc && typeof Calc.getEffectiveRustPerSecLog === 'function')
                ? Calc.getEffectiveRustPerSecLog()
                : new Decimal(-Infinity);
            if (this.elements.rpsDisplay) this.elements.rpsDisplay.textContent = formatLog(rpsLog, notation);

            const emerBtn = document.getElementById('emergency-prestige-btn');
            if (emerBtn) {
                const isStuck = (decLte(rpsLog, -Infinity) && decLt(state.pointsLog, 20) && state.prestigeCount > 0);
                emerBtn.style.display = isStuck ? 'block' : 'none';
            }
        },

        updateUISettingsPanel: function() {
            if (this.elements.toggleBgSimBtn) {
                this.elements.toggleBgSimBtn.textContent = state.offlineSimOnBlur ? 'ON' : 'OFF';
                this.elements.toggleBgSimBtn.classList.toggle('active', state.offlineSimOnBlur);
            }
            if (this.elements.toggleSidePanelBtn) {
                this.elements.toggleSidePanelBtn.textContent = state.showSidePanel ? 'ON' : 'OFF';
                this.elements.toggleSidePanelBtn.classList.toggle('active', state.showSidePanel);
            }
            const bgmOn = !!(state.settings && state.settings.bgmEnabled);
            if (this.elements.toggleBgmBtn) {
                this.elements.toggleBgmBtn.textContent = bgmOn ? 'ON' : 'OFF';
                this.elements.toggleBgmBtn.classList.toggle('active', bgmOn);
            }
            if (this.elements.bgmVolumeSlider && state.settings) {
                this.elements.bgmVolumeSlider.disabled = !bgmOn;
                this.elements.bgmVolumeSlider.value = state.settings.bgmVolumePercent;
            }
            if (this.elements.bgmVolumeValue && state.settings) {
                this.elements.bgmVolumeValue.textContent = state.settings.bgmVolumePercent + "%";
            }
            if (typeof this.updateBGMPlayerUI === 'function') {
                this.updateBGMPlayerUI();
            }

            const soundOn = !!(state.settings && state.settings.soundEnabled);
            if (this.elements.toggleSoundBtn) {
                this.elements.toggleSoundBtn.textContent = soundOn ? 'ON' : 'OFF';
                this.elements.toggleSoundBtn.classList.toggle('active', soundOn);
            }
            if (this.elements.seVolumeSlider && state.settings) {
                this.elements.seVolumeSlider.disabled = !soundOn;
                this.elements.seVolumeSlider.value = state.settings.seVolumePercent;
            }
            if (this.elements.seVolumeValue && state.settings) {
                this.elements.seVolumeValue.textContent = state.settings.seVolumePercent + "%";
            }

            if (this.elements.toggleAutoSoundBtn) {
                const autoSoundOn = !!(state.settings && state.settings.autoSoundEnabled);
                this.elements.toggleAutoSoundBtn.textContent = autoSoundOn ? 'ON' : 'OFF';
                this.elements.toggleAutoSoundBtn.classList.toggle('active', autoSoundOn);
            }

            const resetTransformBtn = this.elements.toggleResetTransformBtn || document.getElementById('toggle-reset-transform-btn');
            if (resetTransformBtn) {
                const transformOn = !(state.settings && state.settings.resetTransformEffect === false);
                resetTransformBtn.textContent = transformOn ? 'ON' : 'OFF';
                resetTransformBtn.classList.toggle('active', transformOn);
            }

            const holdConfirmBtn = this.elements.toggleHoldConfirmBtn || document.getElementById('toggle-hold-confirm-btn');
            if (holdConfirmBtn) {
                const holdOn = !(state.settings && state.settings.holdToConfirmReset === false);
                holdConfirmBtn.textContent = holdOn ? 'ON' : 'OFF';
                holdConfirmBtn.classList.toggle('active', holdOn);
            }

            const shouldShowSound = true;
            if (this.elements.soundSettingsRow) {
                this.elements.soundSettingsRow.style.display = shouldShowSound ? 'flex' : 'none';
            }
            if (this.elements.seVolumeRow) {
                this.elements.seVolumeRow.style.display = shouldShowSound ? 'flex' : 'none';
            }
            if (this.elements.autoSoundSettingsRow) {
                const shouldShowAutoSound = true;
                this.elements.autoSoundSettingsRow.style.display = shouldShowAutoSound ? 'flex' : 'none';
            }

            if (this.elements.debugSpeedStatus) {
                const speed = window.debugSpeed || 1;
                this.elements.debugSpeedStatus.textContent = speed !== 1 ? `⚠️ 加速中: x${speed.toFixed(1)}` : `速度: x${speed.toFixed(1)}`;
                this.elements.debugSpeedStatus.style.color = speed !== 1 ? '#f1c40f' : 'var(--text-dim)';
            }
        },

        updateUIDimensionTab: function(notation) {
            if (this.elements.tickBtn) {
                const n = gameLogic.getTickAffordable(this.buyQuantity);
                const buyN = (this.buyQuantity === 'max' ? n : (this.buyQuantity === '10' ? 10 : 1));
                const displayN = n <= 0 ? (this.buyQuantity === 'max' ? 1 : buyN) : Math.min(n, buyN);
                const cL = gameLogic.getTickBuyCostLog(displayN); 
                this.elements.tickBtn.disabled = n <= 0 || decLt(state.pointsLog, Decimal.sub(cL, 1e-12));
                const costDisp = document.getElementById('tick-cost-display'); 
                if (costDisp) costDisp.textContent = `コスト: ${formatLog(cL, notation)} (${n <= 0 ? 0 : Math.min(n, buyN)})`;
            }

            if (currentTab === 'dimensions') {
                state.dimensions.forEach(d => {
                    const canBuyDim = (typeof Calc !== 'undefined' && typeof Calc.canBuyDimension === 'function') ? Calc.canBuyDimension(d.id) : true;
                    const visible = (d.id === 0 || (state.dimensions[d.id-1] && state.dimensions[d.id-1].bought > 0) || d.bought > 0 || decGt(state.infinityCount, 0) || (d.id === 7 && decGt(state.sacrificeMultiplierLog, 0)) || Boolean(state.activeCrystalTrial && canBuyDim));
                    const row = document.getElementById(`dim-row-${d.id}`); 
                    if (row) row.style.display = visible ? 'table-row' : 'none';
                    
                    const aff = gameLogic.getAffordable(d.id, this.buyQuantity); 
                    const buyN = (this.buyQuantity === 'max' ? aff : (this.buyQuantity === '10' ? 10 : 1));
                    const cL = gameLogic.getBuyCostLog(d.id, buyN); 
                    const bBtn = document.getElementById(`buy-dim-${d.id}`);
                    if (bBtn) { 
                        bBtn.disabled = !canBuyDim || decLt(state.pointsLog, Decimal.sub(cL, 1e-12)) || (this.buyQuantity === 'max' && aff <= 0); 
                        const qtySpan = document.getElementById(`buy-dim-qty-${d.id}`);
                        const costSpan = document.getElementById(`buy-dim-cost-${d.id}`);
                        const nextQtyText = canBuyDim ? `購入(${buyN})` : '❄️ 試練凍結';
                        const nextCostText = canBuyDim ? formatLog(cL, notation) : '使用不可';
                        if (qtySpan && costSpan) {
                            if (qtySpan.textContent !== nextQtyText) qtySpan.textContent = nextQtyText;
                            if (costSpan.textContent !== nextCostText) costSpan.textContent = nextCostText;
                        } else {
                            bBtn.innerHTML = `${nextQtyText}<br><span>${nextCostText}</span>`;
                        }
                    }
                    const countEl = document.getElementById(`dim-count-${d.id}`); 
                    if (countEl) countEl.textContent = formatLog(d.countLog, notation) + " (" + d.bought + ")";
                    const multEl = document.getElementById(`dim-mult-${d.id}`); 
                    if (multEl) multEl.textContent = formatLog(gameLogic.getDimMultLog(d.id), notation);
                    
                    const bar = document.getElementById(`progress-bar-${d.id}`); 
                    if (bar && visible && decGt(d.countLog, -Infinity)) { 
                        let speedLog = Decimal.add(d.countLog, gameLogic.getDimMultLog(d.id)).sub(1); 
                        let speed = Decimal.pow(10, speedLog).max(0.1).min(100).toNumber(); 
                        bar.style.width = (Date.now() * speed % 1000) / 10 + "%"; 
                    }
                });
            }
        },

        updateUIResetButtons: function(notation) {
            const pointsLogNum = (typeof state.pointsLog.toNumber === 'function') ? state.pointsLog.toNumber() : Number(state.pointsLog);
            const gL = gameLogic.getPrestigeGainLog();
            const iGL = gameLogic.getInfGainLog();
            const canCrunch = decGt(iGL, -Infinity);
            const showInfinityAlways = (state.totalInfinityCount || 0) > 0 || state.infinityCount > 0 || state.infinityMilestones.includes('inf_mile_10');

            if (this.elements.infinityBtn) {
                this.elements.infinityBtn.style.display = (canCrunch || showInfinityAlways) ? 'flex' : 'none';
                this.elements.infinityBtn.disabled = !canCrunch;
                
                if (this.elements.infinityLabel) {
                    this.elements.infinityLabel.textContent = canCrunch ? "BIG CRUNCH (Infinity)" : "Need e308 錆";
                }
                if (this.elements.infinityGainArea) {
                    this.elements.infinityGainArea.style.visibility = canCrunch ? 'visible' : 'hidden';
                    if (canCrunch && this.elements.infinityGain) {
                        this.elements.infinityGain.textContent = formatLog(iGL, notation);
                    }
                }
                if (this.elements.infinityIps) {
                    if (canCrunch) {
                        this.elements.infinityIps.style.display = 'inline';
                        const ipsLog = gameLogic.getCurrentIPSLog();
                        if (ipsLog.toString() === "-Infinity" || decLt(ipsLog, -100)) {
                            this.elements.infinityIps.textContent = " (現在: 0 IP/s)";
                        } else {
                            this.elements.infinityIps.textContent = ` (現在: ${formatLog(ipsLog, notation)} IP/s)`;
                        }
                    } else {
                        this.elements.infinityIps.style.display = 'none';
                    }
                }
            }

            if (this.elements.prestigeBtn) {
                const canPrestige = decGt(gL, -Infinity);
                const showPrestigeAlways = state.infinityCount > 0 || state.totalPrestigeCount > 0 || state.prestigeCount > 0 || state.infinityMilestones.includes('inf_mile_10');
                this.elements.prestigeBtn.style.display = (canPrestige || showPrestigeAlways) ? 'flex' : 'none';
                this.elements.prestigeBtn.disabled = !canPrestige;
                
                if (this.elements.prestigeLabel) {
                    this.elements.prestigeLabel.textContent = canPrestige ? "錆転生 (Prestige)" : "Need e20 錆";
                }
                if (this.elements.prestigeGainArea) {
                    this.elements.prestigeGainArea.style.visibility = canPrestige ? 'visible' : 'hidden';
                    if (canPrestige && this.elements.prestigeGain) {
                        this.elements.prestigeGain.textContent = formatLog(gL, notation);
                    }
                }
                const isPrestigeRecommended = decGt(state.pointsLog, 23) && (state.totalPrestigeCount || 0) === 0 && (state.prestigeCount || 0) === 0;
                this.elements.prestigeBtn.classList.toggle('prestige-pulse', isPrestigeRecommended);
            }

            const isCrystExperienced = ((state.totalCrystallizationCount || 0) > 0 || (state.crystallizationCount || 0) > 0 || (state.crystalPoints || 0) > 0 || (state.rawCrystallon || 0) > 0);
            const isInfExperienced = ((state.totalInfinityCount || 0) > 0 || (state.infinityCount || 0) > 0 || decGt(state.infinityPointsLog, -Infinity) || isCrystExperienced);
            const isPreExperienced = ((state.totalPrestigeCount || 0) > 0 || (state.prestigeCount || 0) > 0 || decGt(state.prestigePointsLog, -Infinity) || isInfExperienced);

            if (this.elements.prestigeArea) this.elements.prestigeArea.style.display = isPreExperienced ? 'block' : 'none';
            if (this.elements.prestigePoints) this.elements.prestigePoints.textContent = decGt(state.prestigePointsLog, -Infinity) ? formatLog(state.prestigePointsLog, notation) : '0';
            if (this.elements.prestigeMult) this.elements.prestigeMult.textContent = formatLog(gameLogic.getPrestigeMultLog(), notation);

            if (this.elements.infinityArea) this.elements.infinityArea.style.display = isInfExperienced ? 'block' : 'none';
            if (this.elements.infinityPoints) this.elements.infinityPoints.textContent = formatLog(state.infinityPointsLog, notation);
            if (this.elements.infinityPointsIps) {
                const totalIPSLog = gameLogic.getTotalIPPerSecLog();
                if (decGte(totalIPSLog, -100)) {
                    this.elements.infinityPointsIps.textContent = ` (効率: ${formatLog(totalIPSLog, notation)} IP/s)`;
                } else {
                    this.elements.infinityPointsIps.textContent = '';
                }
            }
            
            if (this.elements.tabBtnInfinity) this.elements.tabBtnInfinity.style.display = isInfExperienced ? 'inline-block' : 'none';
            if (this.elements.tabBtnEternal) this.elements.tabBtnEternal.style.display = (state.eternalCount > 0 || decGt(state.eternityPointsLog, -Infinity)) ? 'inline-block' : 'none';
            // 自動化タブ (Clean Separation: hasUnlockedAutomation)
            if (state.hasUnlockedAutomation === undefined) {
                const hasICClear = state.challengeLevels && Object.values(state.challengeLevels).some(lvl => lvl > 0);
                const hasBC = (state.infinityCount > 0) || (state.totalInfinityCount > 0);
                const hasCryst = (state.crystallizationCount > 0) || (state.totalCrystallizationCount > 0);
                state.hasUnlockedAutomation = Boolean(hasICClear || hasBC || hasCryst);
            } else if (!state.hasUnlockedAutomation) {
                const hasICClear = state.challengeLevels && Object.values(state.challengeLevels).some(lvl => lvl > 0);
                const hasBC = (state.infinityCount > 0) || (state.totalInfinityCount > 0);
                const hasCryst = (state.crystallizationCount > 0) || (state.totalCrystallizationCount > 0);
                if (hasICClear || hasBC || hasCryst) {
                    state.hasUnlockedAutomation = true;
                }
            }
            const showAutomation = Boolean(state.hasUnlockedAutomation);
            if (this.elements.tabGroupAutomation) this.elements.tabGroupAutomation.style.display = showAutomation ? '' : 'none';
            if (this.elements.mobileNavBtnAutomation) this.elements.mobileNavBtnAutomation.style.display = showAutomation ? 'flex' : 'none';
            if (this.elements.tabBtnAutomation) this.elements.tabBtnAutomation.style.display = showAutomation ? 'inline-block' : 'none';
            if (this.elements.tabBtnChallenges) this.elements.tabBtnChallenges.style.display = isInfExperienced ? 'inline-block' : 'none';
            if (this.elements.tabBtnMilestones) this.elements.tabBtnMilestones.style.display = (state.totalPrestigeCount > 0 || gameLogic.isPostBC() || isCrystExperienced) ? 'inline-block' : 'none';
            if (this.elements.tabGroupCrystallization) this.elements.tabGroupCrystallization.style.display = (decGte(state.pointsLog, 924.75) || isCrystExperienced) ? '' : 'none';
            if (this.elements.mobileNavBtnCrystallization) this.elements.mobileNavBtnCrystallization.style.display = (decGte(state.pointsLog, 924.75) || isCrystExperienced) ? 'flex' : 'none';
            
            const latticeBtn = document.getElementById('cryst-subtab-btn-lattice');
            const trialsBtn = document.getElementById('cryst-subtab-btn-trials');
            const isCrystUnlocked = ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0);
            if (latticeBtn) {
                latticeBtn.classList.toggle('locked', !isCrystUnlocked);
            }
            if (trialsBtn) {
                trialsBtn.classList.toggle('locked', !isCrystUnlocked);
            }
            
            if (this.elements.breakInfinityBtn) { 
                const hasIM50Discount = state.infinityMilestones && state.infinityMilestones.includes('inf_mile_50');
                const biCostLog = hasIM50Discount ? Math.log10(5e5) : 6;
                const biCostLabel = hasIM50Discount ? "5.00e5" : "1.00e6";
                const hasReachedInfinity = (state.infinityCount >= 1) || ((state.totalInfinityCount || 0) >= 1) || state.isInfinityBroken || decGte(state.infinityPointsLog, 0);
                this.elements.breakInfinityBtn.style.display = hasReachedInfinity ? 'block' : 'none'; 
                this.elements.breakInfinityBtn.textContent = state.isInfinityBroken ? "🌌 限界は突破された" : `限界突破を実行 (${biCostLabel} ∞錆)`; 
                this.elements.breakInfinityBtn.disabled = state.isInfinityBroken || decLt(state.infinityPointsLog, biCostLog); 
            }
            
            if (this.elements.breakEternityBtn) {
                this.elements.breakEternityBtn.style.display = (decGte(state.eternityPointsLog, 1) || state.isEternityBroken) ? 'block' : 'none';
                this.elements.breakEternityBtn.textContent = state.isEternityBroken ? "💎 永久の理を書き換えた" : "永久限界突破を実行 (10 永錆)";
                this.elements.breakEternityBtn.disabled = state.isEternityBroken || decLt(state.eternityPointsLog, 1);
            }

            if (this.elements.sacrificeContainer) {
                const hasT8 = state.dimensions[7] && state.dimensions[7].bought > 0;
                const everSacrificed = decGt(state.sacrificeMultiplierLog, 0);
                const showSacrificeAlways = state.infinityCount > 0 || state.totalPrestigeCount >= 8 || state.infinityMilestones.includes('inf_mile_10');
                
                const visible = hasT8 || everSacrificed || showSacrificeAlways;
                this.elements.sacrificeContainer.style.display = visible ? 'block' : 'none';

                if (visible) { 
                    const currentSac = state.sacrificeMultiplierLog; 
                    const nextSac = (decGt(state.dimensions[0].countLog, -Infinity)) ? Decimal.max(0, Decimal.mul(state.dimensions[0].countLog, 0.2)) : new Decimal(0); 
                    
                    if (this.elements.sacrificeLabel) {
                        this.elements.sacrificeLabel.textContent = (hasT8 || everSacrificed) ? "次元供犠 (Sacrifice)" : "Need T8";
                    }

                    if (this.elements.sacrificeMultArea) {
                        this.elements.sacrificeMultArea.style.display = 'block';
                        if (this.elements.sacrificeMult) {
                            let multText = formatLog(currentSac, notation);
                            if (hasT8) {
                                multText = `${formatLog(currentSac, notation)} -> x${formatLog(nextSac, notation)}`;
                            } else if (!everSacrificed) {
                                multText = "T8購入で解禁";
                            }
                            this.elements.sacrificeMult.textContent = multText;
                        }
                    }

                    if (this.elements.sacrificeBtn) {
                        this.elements.sacrificeBtn.disabled = !hasT8 || decLte(nextSac, currentSac);
                    }
                }
            }

            const eGL = gameLogic.getEternalGainLog();
            if (this.elements.eternityGain) this.elements.eternityGain.textContent = formatLog(eGL, notation);
            if (this.elements.eternityBtn) this.elements.eternityBtn.style.display = (decGt(eGL, -Infinity) || state.eternalCount > 0) ? 'flex' : 'none';
            if (this.elements.eternityArea) this.elements.eternityArea.style.display = (decGt(state.eternityPointsLog, -Infinity) || state.eternalCount > 0) ? 'block' : 'none';
            if (this.elements.eternityPoints) this.elements.eternityPoints.textContent = formatLog(state.eternityPointsLog, notation);

            const canCrystallize = pointsLogNum >= 924.75;

            if (this.elements.crystResetBtn) {
                const showCrystBtn = canCrystallize || isCrystExperienced;
                if (this.elements.crystResetAreaBtn) {
                    this.elements.crystResetAreaBtn.style.display = showCrystBtn ? 'block' : 'none';
                }
                this.elements.crystResetBtn.disabled = !canCrystallize;
                const crystLabelEl = document.getElementById('cryst-reset-label');
                if (crystLabelEl) {
                    const nextLabel = canCrystallize ? '錆の結晶化 (Crystallization)' : 'Need e924.75 錆';
                    if (crystLabelEl.textContent !== nextLabel) crystLabelEl.textContent = nextLabel;
                }
                const crystGainAreaEl = document.getElementById('cryst-reset-gain-area');
                if (crystGainAreaEl) {
                    crystGainAreaEl.style.visibility = canCrystallize ? 'visible' : 'hidden';
                }
                if (canCrystallize) {
                    if (this.elements.crystResetCpGain) {
                        const nextCp = String(Math.floor(gameLogic.getCPGain()));
                        if (this.elements.crystResetCpGain.textContent !== nextCp) this.elements.crystResetCpGain.textContent = nextCp;
                    }
                    if (this.elements.crystResetCrystallonGain) {
                        const nextCr = formatDecimal(gameLogic.getCrystallonGain(), notation);
                        if (this.elements.crystResetCrystallonGain.textContent !== nextCr) this.elements.crystResetCrystallonGain.textContent = nextCr;
                    }
                }
            }

            if (this.elements.challengeInfo) {
                if (state.activeChallenge) {
                    this.elements.challengeInfo.style.display = 'block';
                    if (this.elements.challengeName) {
                        const ch = GAME_DATA.challenges.find(c => c.id === state.activeChallenge);
                        this.elements.challengeName.textContent = `挑戦中: ${ch ? ch.name : '挑戦 #' + state.activeChallenge}`;
                    }
                } else {
                    this.elements.challengeInfo.style.display = 'none';
                }
            }
        },

        updateUIUpgradeTabs: function(notation) {
            if (currentTab === 'upgrades') {
                GAME_DATA.upgrades.forEach(u => {
                    const card = document.getElementById(`upg-card-${u.id}`);
                    const b = document.getElementById(`upg-buy-${u.id}`) || (u.id === 'click1' ? document.getElementById('upgrade-btn-0') : null);
                    if (card && b) {
                        const isBI = u.id.startsWith('bi_rust_upg_');
                        const show = !isBI || state.isInfinityBroken === true;
                        card.style.display = show ? '' : 'none';
                        
                        if (show) {
                            const bought = state.upgrades.includes(u.id);
                            const costLog = gameLogic.getUpgradeCostLog(u, 'upg');
                            b.disabled = bought || decLt(state.pointsLog, costLog);
                            b.textContent = bought ? '済' : `購入: ${formatLog(costLog, notation)}`;
                        }
                    }
                });
            }
            if (currentTab === 'infinity-tab') {
                GAME_DATA.infinityUpgrades.forEach(u => { 
                    const b = document.getElementById(`inf-buy-${u.id}`); 
                    if (b) { 
                        const bought = state.infinityUpgrades.includes(u.id); 
                        const costLog = gameLogic.getUpgradeCostLog(u, 'inf');
                        b.disabled = bought || decLt(state.infinityPointsLog, costLog); 
                        b.textContent = bought ? '済' : `購入: ${formatLog(costLog, notation)} IP`; 
                    } 
                });
            }
            if (currentTab === 'eternal-tab') {
                GAME_DATA.eternityUpgrades.forEach(u => {
                    const b = document.getElementById(`et-buy-${u.id}`);
                    if (b) {
                        if (u.comingSoon) {
                            b.disabled = true;
                            b.textContent = 'v0.2.0 実装予定';
                            return;
                        }
                        const bought = state.eternalUpgrades.includes(u.id);
                        const costLog = gameLogic.getUpgradeCostLog(u, 'et');
                        b.disabled = bought || decLt(state.eternityPointsLog, costLog);
                        b.textContent = bought ? '済' : `購入: ${formatLog(costLog, notation)} EP`;
                    }
                });
            }
        },

        updateBGMPlayerUI: function() {
            const nowPlayingEl = (this.elements && this.elements.bgmNowPlaying) || document.getElementById('bgm-now-playing');
            const selectEl = (this.elements && this.elements.bgmSelect) || document.getElementById('bgm-select');
            const bgmOn = !!(window.state && window.state.settings && window.state.settings.bgmEnabled);
            const sm = window.SoundManager;
            const currentSong = sm ? sm.currentSongName : '';
            const isPlaying = bgmOn && !!currentSong && (
                (sm && sm.isSynthPlaying) ||
                (sm && sm.bgmAudio && !sm.bgmAudio.paused) ||
                bgmOn
            );

            if (nowPlayingEl) {
                if (bgmOn && currentSong && sm && typeof sm.getSongDisplayName === 'function') {
                    nowPlayingEl.textContent = `♪ ${sm.getSongDisplayName(currentSong)}`;
                } else if (bgmOn && isPlaying) {
                    nowPlayingEl.textContent = '♪ 再生待機中';
                } else {
                    nowPlayingEl.textContent = '♪ 停止中';
                }
            }

            if (selectEl && document.activeElement !== selectEl) {
                if (bgmOn && currentSong && selectEl.value !== currentSong) {
                    const hasOpt = Array.prototype.some.call(selectEl.options || [], o => o.value === currentSong);
                    if (hasOpt) selectEl.value = currentSong;
                }
            }
        }
    };

    const uiManager = window.uiManager || {};
    Object.assign(uiManager, UITemplates);
    window.uiManager = uiManager;
    window.UITemplates = UITemplates;
})(window);
