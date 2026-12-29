/**
 * 超次元・錆び落とし職人・錆太郎 - ui_crystallization.js
 * 結晶化UI（描画・イベントハンドラ）
 */

(function(window) {
    const uiManager = window.uiManager || {};
    let isDraggingSculpture = false;

    Object.assign(uiManager, {
        updateReactorUI: function() {
            if (!state.reactorSettings || !state.crystalMass) return;

            const temp = state.reactorSettings.temperature !== undefined ? state.reactorSettings.temperature : 20;
            const hum = state.reactorSettings.humidity !== undefined ? state.reactorSettings.humidity : 50;
            const ph = state.reactorSettings.ph !== undefined ? state.reactorSettings.ph : 7.0;
            const aer = state.reactorSettings.aeration !== undefined ? state.reactorSettings.aeration : 0;

            let calcTemp = temp;
            let calcHum = hum;
            let calcPh = ph;
            let calcAer = aer;

            if (state.activeCrystalTrial === 1) calcTemp = 0;
            if (state.activeCrystalTrial === 2) calcPh = 1.0;
            if (state.activeCrystalTrial === 3) calcHum = 0;

            // 1. Update slider values, Study 3/83 dynamic ranges, and text labels to match state.reactorSettings
            const isCrystActive = ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0);
            const hasStudy3 = state.unlockedStudies && state.unlockedStudies.includes(3);
            const hasStudy83 = state.unlockedStudies && state.unlockedStudies.includes(83);
            if (this.elements.reactorTempSlider) {
                const targetTempMin = hasStudy83 ? -50 : 0;
                const targetTempMax = hasStudy83 ? 300 : (hasStudy3 ? 200 : 150);
                if (String(this.elements.reactorTempSlider.min) !== String(targetTempMin)) this.elements.reactorTempSlider.min = String(targetTempMin);
                if (String(this.elements.reactorTempSlider.max) !== String(targetTempMax)) this.elements.reactorTempSlider.max = String(targetTempMax);
                const isForced = state.activeCrystalTrial === 1;
                const isBlowout = state.reactorBlowoutPenalty && state.reactorBlowoutPenalty > 0;
                this.elements.reactorTempSlider.disabled = !isCrystActive || isForced || isBlowout;
                this.elements.reactorTempSlider.value = isForced ? 0 : (isBlowout ? 20 : temp);
                if (this.elements.reactorTempVal) {
                    if (!isCrystActive) {
                        this.elements.reactorTempVal.textContent = `${temp} (初回結晶化で解放)`;
                        this.elements.reactorTempVal.style.color = "var(--text-dim)";
                    } else if (isBlowout) {
                        this.elements.reactorTempVal.textContent = `20℃ (急冷中 ${state.reactorBlowoutPenalty.toFixed(1)}s)`;
                        this.elements.reactorTempVal.style.color = "#ff5252";
                    } else if (isForced) {
                        this.elements.reactorTempVal.textContent = "0 (強制固定)";
                        this.elements.reactorTempVal.style.color = "#e74c3c";
                    } else {
                        this.elements.reactorTempVal.textContent = temp;
                        this.elements.reactorTempVal.style.color = "";
                    }
                }
            }

            if (this.elements.reactorHumSlider) {
                const isForced = state.activeCrystalTrial === 3;
                this.elements.reactorHumSlider.disabled = !isCrystActive || isForced;
                this.elements.reactorHumSlider.value = isForced ? 0 : hum;
                if (this.elements.reactorHumVal) {
                    this.elements.reactorHumVal.textContent = !isCrystActive ? `${hum} (未稼働)` : (isForced ? "0 (強制固定)" : hum);
                    this.elements.reactorHumVal.style.color = !isCrystActive ? "var(--text-dim)" : (isForced ? "#e74c3c" : "");
                }
            }

            if (this.elements.reactorPhSlider) {
                const targetPhMin = hasStudy83 ? '0.0' : '1.0';
                if (String(this.elements.reactorPhSlider.min) !== targetPhMin) this.elements.reactorPhSlider.min = targetPhMin;
                const isForced = state.activeCrystalTrial === 2;
                this.elements.reactorPhSlider.disabled = !isCrystActive || isForced;
                this.elements.reactorPhSlider.value = isForced ? 1.0 : ph;
                if (this.elements.reactorPhVal) {
                    this.elements.reactorPhVal.textContent = !isCrystActive ? `${ph.toFixed(1)} (未稼働)` : (isForced ? "1.0 (強制固定)" : ph.toFixed(1));
                    this.elements.reactorPhVal.style.color = !isCrystActive ? "var(--text-dim)" : (isForced ? "#e74c3c" : "");
                }
            }

            const aerSlider = (this.elements && this.elements.reactorAerationSlider) || document.getElementById('reactor-aeration-slider');
            const aerValEl = (this.elements && this.elements.reactorAerationVal) || document.getElementById('reactor-aeration-val');
            if (aerSlider) {
                aerSlider.disabled = !isCrystActive;
                aerSlider.value = aer;
                if (aer > 15) {
                    aerSlider.classList.add('oxidizing');
                    aerSlider.classList.remove('neutral');
                } else if (aer < -15) {
                    aerSlider.classList.remove('oxidizing');
                    aerSlider.classList.remove('neutral');
                } else {
                    aerSlider.classList.remove('oxidizing');
                    aerSlider.classList.add('neutral');
                }
                if (aerValEl) {
                    const sign = aer > 0 ? "+" : "";
                    let label = `${sign}${aer}%`;
                    if (aer >= 50) label += " (好気酸化)";
                    else if (aer <= -50) label += " (嫌気脱気)";
                    else if (aer === 0) label += " (大気平衡)";
                    aerValEl.textContent = label;
                    if (aer > 0) aerValEl.style.color = '#f39c12';
                    else if (aer < 0) aerValEl.style.color = '#00e5ff';
                    else aerValEl.style.color = '';
                }
            }

            // 2. Update Raw Crystallon value
            if (this.elements.reactorRawCrystallon) {
                this.elements.reactorRawCrystallon.textContent = Math.floor(state.rawCrystallon || 0).toLocaleString();
            }

            // 3. Fetch fitness values using Calc.getCrystalFitness(phase, t, h, ph, aer) for Goethite, Hematite, and Magnetite.
            if (window.Calc && typeof Calc.getCrystalFitness === 'function') {
                const fitG = Calc.getCrystalFitness('goethite', calcTemp, calcHum, calcPh, calcAer);
                const fitH = Calc.getCrystalFitness('hematite', calcTemp, calcHum, calcPh, calcAer);
                const fitM = Calc.getCrystalFitness('magnetite', calcTemp, calcHum, calcPh, calcAer);

                // 4. Render fitness percentage and update the progress bars' widths and colors
                const pctG = fitG * 100;
                const pctH = fitH * 100;
                const pctM = fitM * 100;

                if (this.elements.fitGoethite) this.elements.fitGoethite.textContent = pctG.toFixed(1);
                if (this.elements.fitHematite) this.elements.fitHematite.textContent = pctH.toFixed(1);
                if (this.elements.fitMagnetite) this.elements.fitMagnetite.textContent = pctM.toFixed(1);

                if (this.elements.barGoethite) {
                    this.elements.barGoethite.style.width = pctG + '%';
                    this.elements.barGoethite.style.backgroundColor = '#f39c12';
                }
                if (this.elements.barHematite) {
                    this.elements.barHematite.style.width = pctH + '%';
                    this.elements.barHematite.style.backgroundColor = '#e74c3c';
                }
                if (this.elements.barMagnetite) {
                    this.elements.barMagnetite.style.width = pctM + '%';
                    this.elements.barMagnetite.style.backgroundColor = '#34495e';
                }
            }

            // 5. Display crystal mass values for Goethite, Hematite, Magnetite, and Akaganeite
            const mG = state.crystalMass.goethite || 0;
            const mH = state.crystalMass.hematite || 0;
            const mM = state.crystalMass.magnetite || 0;
            const mA = state.crystalMass.akaganeite || 0;

            if (this.elements.massGoethite) this.elements.massGoethite.textContent = mG.toFixed(2);
            if (this.elements.massHematite) this.elements.massHematite.textContent = mH.toFixed(2);
            if (this.elements.massMagnetite) this.elements.massMagnetite.textContent = mM.toFixed(2);
            if (this.elements.massAkaganeite) this.elements.massAkaganeite.textContent = mA.toFixed(2);

            // 6. Dynamic liquid coloring and ternary plot drawing
            let wG = 0, wH = 0, wM = 0;
            if (window.Calc && typeof Calc.getCrystalFitness === 'function') {
                wG = Calc.getCrystalFitness('goethite', calcTemp, calcHum, calcPh, calcAer);
                wH = Calc.getCrystalFitness('hematite', calcTemp, calcHum, calcPh, calcAer);
                wM = Calc.getCrystalFitness('magnetite', calcTemp, calcHum, calcPh, calcAer);
            }
            const sum = wG + wH + wM;
            let pG = 1/3, pH = 1/3, pM = 1/3;
            if (sum > 0) {
                pG = wG / sum;
                pH = wH / sum;
                pM = wM / sum;
            }

            let r = 50, g = 50, b = 50;
            if (sum > 0) {
                r = pG * 243 + pH * 231 + pM * 44;
                g = pG * 156 + pH * 76 + pM * 62;
                b = pG * 18 + pH * 60 + pM * 80;
            }

            if (this.elements.reactorLiquidTank) {
                this.elements.reactorLiquidTank.style.background = 'linear-gradient(180deg, rgba(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ', 0.25) 0%, rgba(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ', 0.8) 100%)';
                this.elements.reactorLiquidTank.style.borderColor = 'rgba(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ', 0.5)';
                this.elements.reactorLiquidTank.style.boxShadow = 'inset 0 0 10px rgba(0,0,0,0.5), 0 0 8px rgba(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ', 0.3)';
            }

            this.drawTernaryPlot(calcTemp, calcHum, calcPh, calcAer);

            // 7. Crystal Resonance & Harmonic Frequency UI
            if (window.Calc && typeof Calc.getCrystalHarmony === 'function') {
                const harmony = Calc.getCrystalHarmony();
                const heRate = Calc.getHarmonicEnergyGainPerSec();
                const he = (state.crystalResonance && state.crystalResonance.harmonicEnergy) || 0;
                const activeMode = (state.crystalResonance && state.crystalResonance.activeMode) || 'needle';

                const harmonyEl = this.elements.crystalHarmonyIndex || document.getElementById('crystal-harmony-index');
                if (harmonyEl) {
                    harmonyEl.textContent = (harmony * 100).toFixed(1) + '%';
                }

                const heEl = this.elements.crystalHarmonicEnergy || document.getElementById('crystal-harmonic-energy');
                if (heEl) {
                    heEl.textContent = (typeof UIFormatter !== 'undefined' && UIFormatter.formatNumber)
                        ? (he >= 1e6 ? UIFormatter.formatNumber(he, 2, 'Scientific') : he.toFixed(2))
                        : (he >= 1e6 ? he.toExponential(2) : he.toFixed(2));
                }

                const heGainEl = this.elements.crystalHeGainRate || document.getElementById('crystal-he-gain-rate');
                if (heGainEl) {
                    const formattedRate = (typeof UIFormatter !== 'undefined' && UIFormatter.formatNumber)
                        ? (heRate >= 1e6 ? UIFormatter.formatNumber(heRate, 2, 'Scientific') : heRate.toFixed(2))
                        : (heRate >= 1e6 ? heRate.toExponential(2) : heRate.toFixed(2));
                    heGainEl.textContent = `(+${formattedRate}/s)`;
                }

                // Update bonuses and active indicator for the 4 modes
                const modeMap = {
                    needle: {
                        btn: this.elements.resonanceBtnNeedle || document.getElementById('resonance-btn-needle'),
                        bonusEl: this.elements.resonanceBonusNeedle || document.getElementById('resonance-bonus-needle'),
                        color: '#f39c12',
                        glow: 'rgba(243, 156, 18, 0.4)'
                    },
                    plate: {
                        btn: this.elements.resonanceBtnPlate || document.getElementById('resonance-btn-plate'),
                        bonusEl: this.elements.resonanceBonusPlate || document.getElementById('resonance-bonus-plate'),
                        color: '#e74c3c',
                        glow: 'rgba(231, 76, 60, 0.4)'
                    },
                    octa: {
                        btn: this.elements.resonanceBtnOcta || document.getElementById('resonance-btn-octa'),
                        bonusEl: this.elements.resonanceBonusOcta || document.getElementById('resonance-bonus-octa'),
                        color: '#3498db',
                        glow: 'rgba(52, 152, 219, 0.4)'
                    },
                    symphony: {
                        btn: this.elements.resonanceBtnSymphony || document.getElementById('resonance-btn-symphony'),
                        bonusEl: this.elements.resonanceBonusSymphony || document.getElementById('resonance-bonus-symphony'),
                        color: '#a26bfd',
                        glow: 'rgba(162, 107, 253, 0.4)'
                    }
                };

                for (const modeKey of ['needle', 'plate', 'octa', 'symphony']) {
                    const info = modeMap[modeKey];
                    const bonus = Calc.getResonanceBonus(modeKey);
                    if (info.bonusEl) {
                        info.bonusEl.textContent = (typeof UIFormatter !== 'undefined' && UIFormatter.formatNumber)
                            ? (bonus >= 1e6 ? UIFormatter.formatNumber(bonus, 2, 'Scientific') : bonus.toFixed(2))
                            : (bonus >= 1e6 ? bonus.toExponential(2) : bonus.toFixed(2));
                    }
                    if (info.btn) {
                        const isActive = (modeKey === activeMode);
                        const badge = info.btn.querySelector('.resonance-active-badge');
                        if (badge) {
                            badge.style.display = isActive ? 'inline-block' : 'none';
                        }
                        if (isActive) {
                            info.btn.style.background = 'rgba(255, 255, 255, 0.12)';
                            info.btn.style.boxShadow = `0 0 12px ${info.glow}`;
                            info.btn.style.borderColor = info.color;
                        } else {
                            info.btn.style.background = 'rgba(255, 255, 255, 0.04)';
                            info.btn.style.boxShadow = 'none';
                            info.btn.style.borderColor = `rgba(${modeKey === 'needle' ? '243, 156, 18' : modeKey === 'plate' ? '231, 76, 60' : modeKey === 'octa' ? '52, 152, 219' : '162, 107, 253'}, 0.4)`;
                        }
                    }
                }
            }

            // 8. Thermal Topotaxy indicator & Steam Pressure display
            const topotaxyBanner = document.getElementById('topotaxy-active-banner');
            const protectedBedrock = Math.max(5.0, ((state.crystalMass && state.crystalMass.goethite) || 0) * 0.15);
            const isTopotaxyEnabled = !!(state.reactorSettings && state.reactorSettings.topotaxyEnabled === true);
            const isTopotaxyActive = (isTopotaxyEnabled && calcTemp >= 130.0 && ((state.crystalMass && state.crystalMass.goethite) || 0) > protectedBedrock);
            if (topotaxyBanner) {
                topotaxyBanner.style.display = isTopotaxyActive ? 'block' : 'none';
            }
            const steamEl = document.getElementById('topotaxy-steam-val');
            const steamContainer = document.getElementById('topotaxy-steam-container');
            if (steamEl && steamContainer) {
                const steam = state.topotaxySteam || 0;
                if (steam > 0.01) {
                    const speedBonus = ((Math.log10(1 + steam) * 0.05) * 100).toFixed(1);
                    steamContainer.style.display = 'block';
                    steamEl.textContent = `${steam.toFixed(1)} hPa (+${speedBonus}% 速度)`;
                } else {
                    steamContainer.style.display = 'none';
                }
            }

            // 9. Supersaturation Gauge & Crystal Surge UI
            const supersatVal = state.reactorSupersaturation || 0.0;
            const dissolvedSolute = state.reactorDissolvedSolute || 0.0;
            const threshold = (typeof Calc.getSaturationThreshold === 'function') ? Calc.getSaturationThreshold() : 10.0;

            const supersatValEl = document.getElementById('reactor-supersat-val');
            if (supersatValEl) {
                supersatValEl.textContent = supersatVal.toFixed(1) + '%';
            }

            const soluteValEl = document.getElementById('reactor-solute-val');
            if (soluteValEl) {
                soluteValEl.textContent = dissolvedSolute.toFixed(2);
            }

            const thresholdValEl = document.getElementById('reactor-threshold-val');
            if (thresholdValEl) {
                thresholdValEl.textContent = threshold.toFixed(1);
            }

            const supersatStatusEl = document.getElementById('reactor-supersat-status');
            if (supersatStatusEl) {
                if (supersatVal >= 150.0) {
                    supersatStatusEl.textContent = '極限過飽和 (自発核発生)';
                    supersatStatusEl.style.color = '#ff007f';
                    supersatStatusEl.style.background = 'rgba(255, 0, 127, 0.15)';
                } else if (supersatVal >= 100.0) {
                    supersatStatusEl.textContent = '過飽和 (サージ可能！)';
                    supersatStatusEl.style.color = '#ffd700';
                    supersatStatusEl.style.background = 'rgba(255, 215, 0, 0.15)';
                } else {
                    supersatStatusEl.textContent = '未飽和 (溶解蓄積中)';
                    supersatStatusEl.style.color = '#00e5ff';
                    supersatStatusEl.style.background = 'rgba(0, 229, 255, 0.1)';
                }
            }

            const supersatBar = document.getElementById('reactor-supersat-bar');
            if (supersatBar) {
                const pct = Math.min(100, Math.max(0, (supersatVal / 200.0) * 100));
                supersatBar.style.width = pct + '%';
                supersatBar.classList.remove('stage-pulse', 'stage-labile');
                if (supersatVal >= 150.0) {
                    supersatBar.classList.add('stage-labile');
                } else if (supersatVal >= 100.0) {
                    supersatBar.classList.add('stage-pulse');
                }
            }

            const surgeBtn = document.getElementById('btn-trigger-surge');
            const surgeLabel = document.getElementById('btn-surge-label');
            if (surgeBtn) {
                const totalMassForSurge = (typeof Calc !== 'undefined' && typeof Calc.getTotalCrystalMass === 'function')
                    ? Calc.getTotalCrystalMass()
                    : ((state.crystalMass ? ((state.crystalMass.goethite || 0) + (state.crystalMass.hematite || 0) + (state.crystalMass.magnetite || 0) + (state.crystalMass.akaganeite || 0)) : 0));
                const capForSurge = state.crystalMassCap !== undefined ? state.crystalMassCap : 200.0;
                const remainingCapForSurge = Math.max(0, capForSurge - totalMassForSurge);

                if (remainingCapForSurge <= 0) {
                    surgeBtn.disabled = true;
                    surgeBtn.classList.remove('ready');
                    if (surgeLabel) {
                        surgeLabel.textContent = '⚠️ 結晶質量上限のため獲得量 0';
                    }
                } else if (supersatVal >= 100.0) {
                    surgeBtn.disabled = false;
                    surgeBtn.classList.add('ready');
                    const bonusMult = 1 + Math.pow(Math.min(200.0, supersatVal) / 100.0, 1.8) * 0.75;
                    const bonusPct = Math.round((bonusMult - 1) * 100);
                    const estMass = Math.min(remainingCapForSurge, dissolvedSolute * bonusMult);
                    const estPowder = Math.floor(estMass * 0.1);
                    if (surgeLabel) {
                        surgeLabel.textContent = `⚡ 結晶サージ発動！ (+${bonusPct}% 成長 / 研磨粉 +${estPowder})`;
                    }
                } else {
                    surgeBtn.disabled = true;
                    surgeBtn.classList.remove('ready');
                    if (surgeLabel) {
                        surgeLabel.textContent = `⚡ 結晶サージ (過飽和度 100% で発動可能)`;
                    }
                }
            }

            const powderEl = document.getElementById('crystal-polishing-powder-val');
            if (powderEl) {
                const powder = Math.floor(state.crystalPolishingPowder || 0);
                powderEl.textContent = powder.toLocaleString();
            }

            // 10. Hydrothermal Pressure & Overclock UI (Step 3)
            const pressure = (typeof state.reactorPressure === 'number' && !isNaN(state.reactorPressure)) ? state.reactorPressure : 0.0;
            const blowoutPenalty = state.reactorBlowoutPenalty || 0;
            const steamBoostTimer = state.reactorSteamBoostTimer || 0;
            const ventCooldown = state.reactorVentCooldown || 0;

            const pressureValEl = (this.elements && this.elements.reactorPressureVal) || document.getElementById('reactor-pressure-val');
            if (pressureValEl) {
                pressureValEl.textContent = pressure.toFixed(1) + '%';
            }

            const pressureStatusEl = (this.elements && this.elements.reactorPressureStatus) || document.getElementById('reactor-pressure-status');
            const overclockBadgeEl = (this.elements && this.elements.reactorOverclockBadge) || document.getElementById('reactor-overclock-badge');
            const overclockTextEl = (this.elements && this.elements.reactorOverclockText) || document.getElementById('reactor-overclock-text');
            const pressureBarEl = (this.elements && this.elements.reactorPressureBar) || document.getElementById('reactor-pressure-bar');

            if (pressureBarEl) {
                pressureBarEl.style.width = Math.min(100, Math.max(0, pressure)) + '%';
                pressureBarEl.classList.remove('warning', 'critical', 'blowout');
            }
            if (overclockBadgeEl) {
                overclockBadgeEl.classList.remove('normal', 'warning', 'critical', 'blowout');
            }

            if (blowoutPenalty > 0) {
                if (pressureStatusEl) {
                    pressureStatusEl.textContent = '急冷中 (BLOWOUT)';
                    pressureStatusEl.style.color = '#ff5252';
                    pressureStatusEl.style.background = 'rgba(231, 76, 60, 0.2)';
                }
                if (overclockBadgeEl && overclockTextEl) {
                    overclockBadgeEl.classList.add('blowout');
                    overclockTextEl.textContent = `⚠️ 急冷ペナルティ中: ${blowoutPenalty.toFixed(1)}s`;
                }
                if (pressureBarEl) {
                    pressureBarEl.classList.add('blowout');
                }
            } else if (pressure >= 85.0 && pressure <= 98.0) {
                const mult = (typeof Calc.getHydrothermalOverclockMultiplier === 'function') ? Calc.getHydrothermalOverclockMultiplier() : 1.0;
                if (pressureStatusEl) {
                    pressureStatusEl.textContent = '🔥 超臨界 (OVERCLOCK)';
                    pressureStatusEl.style.color = '#ff1744';
                    pressureStatusEl.style.background = 'rgba(255, 23, 68, 0.2)';
                }
                if (overclockBadgeEl && overclockTextEl) {
                    overclockBadgeEl.classList.add('critical');
                    overclockTextEl.textContent = `🔥 CRITICAL OVERCLOCK x${mult.toFixed(1)}`;
                }
                if (pressureBarEl) {
                    pressureBarEl.classList.add('critical');
                }
            } else if (pressure > 98.0) {
                if (pressureStatusEl) {
                    pressureStatusEl.textContent = '⚠️ 吹鳴直前 (CRITICAL)';
                    pressureStatusEl.style.color = '#ff1744';
                    pressureStatusEl.style.background = 'rgba(255, 23, 68, 0.25)';
                }
                if (overclockBadgeEl && overclockTextEl) {
                    overclockBadgeEl.classList.add('critical');
                    overclockTextEl.textContent = `⚠️ BLOWOUT IMMINENT x10.0`;
                }
                if (pressureBarEl) {
                    pressureBarEl.classList.add('critical');
                }
            } else if (pressure >= 60.0) {
                if (pressureStatusEl) {
                    pressureStatusEl.textContent = '内圧警戒 (WARNING)';
                    pressureStatusEl.style.color = '#f39c12';
                    pressureStatusEl.style.background = 'rgba(243, 156, 18, 0.2)';
                }
                if (overclockBadgeEl && overclockTextEl) {
                    overclockBadgeEl.classList.add('warning');
                    overclockTextEl.textContent = '内圧上昇中 (WARNING)';
                }
                if (pressureBarEl) {
                    pressureBarEl.classList.add('warning');
                }
            } else {
                if (pressureStatusEl) {
                    pressureStatusEl.textContent = '安全 (SAFE)';
                    pressureStatusEl.style.color = '#00e5ff';
                    pressureStatusEl.style.background = 'rgba(0, 229, 255, 0.15)';
                }
                if (overclockBadgeEl && overclockTextEl) {
                    overclockBadgeEl.classList.add('normal');
                    overclockTextEl.textContent = '通常稼働 (NORMAL)';
                }
            }

            // Vent Valve button update
            const ventBtn = (this.elements && this.elements.reactorVentBtn) || document.getElementById('reactor-vent-btn');
            const ventLabel = (this.elements && this.elements.reactorVentLabel) || document.getElementById('reactor-vent-label');
            if (ventBtn) {
                if (blowoutPenalty > 0) {
                    ventBtn.disabled = true;
                    if (ventLabel) ventLabel.textContent = `排気弁ロック (急冷中)`;
                } else if (ventCooldown > 0) {
                    ventBtn.disabled = true;
                    if (ventLabel) ventLabel.textContent = `排気冷却 (${ventCooldown.toFixed(1)}s)`;
                } else if (pressure <= 0) {
                    ventBtn.disabled = true;
                    if (ventLabel) ventLabel.textContent = `排気弁開放 (内圧 0%)`;
                } else {
                    ventBtn.disabled = false;
                    if (ventLabel) ventLabel.textContent = `💨 排気弁開放 (減圧 -35%)`;
                }
            }

            // Steam boost badge update
            const steamBoostBadge = (this.elements && this.elements.reactorSteamBoostBadge) || document.getElementById('reactor-steam-boost-badge');
            const steamBoostTimerEl = (this.elements && this.elements.reactorSteamBoostTimer) || document.getElementById('reactor-steam-boost-timer');
            if (steamBoostBadge) {
                if (steamBoostTimer > 0) {
                    steamBoostBadge.style.display = 'inline-block';
                    if (steamBoostTimerEl) steamBoostTimerEl.textContent = steamBoostTimer.toFixed(1);
                } else {
                    steamBoostBadge.style.display = 'none';
                }
            }

            // 11. Ostwald Warm-Bath Ripening & Seed Bedrock Chamber UI Update (Step 4)
            const ripeningBadge = (this.elements && this.elements.reactorRipeningBadge) || document.getElementById('reactor-ripening-badge');
            const ripeningText = (this.elements && this.elements.reactorRipeningText) || document.getElementById('reactor-ripening-text');
            const ripeningCondBadge = (this.elements && this.elements.reactorRipeningConditionBadge) || document.getElementById('reactor-ripening-condition-badge');
            const ripeningIndicator = (this.elements && this.elements.reactorRipeningIndicator) || document.getElementById('reactor-ripening-indicator');
            const ripeningIndicatorText = (this.elements && this.elements.reactorRipeningIndicatorText) || document.getElementById('reactor-ripening-indicator-text');
            const ripeningToggleBtn = (this.elements && this.elements.reactorRipeningToggleBtn) || document.getElementById('reactor-ripening-toggle-btn');
            const ripeningToggleLabel = (this.elements && this.elements.reactorRipeningToggleLabel) || document.getElementById('reactor-ripening-toggle-label');

            const isRipeningActive = (window.Calc && typeof Calc.isRipeningActive === 'function') ? Calc.isRipeningActive() : false;
            const ripeningEnabled = Boolean(state.reactorRipeningActive);

            if (ripeningCondBadge) {
                ripeningCondBadge.textContent = `現在: ${calcTemp}℃ (適正: 60℃〜80℃)`;
                if (calcTemp >= 60 && calcTemp <= 80) {
                    ripeningCondBadge.style.color = '#ffd700';
                    ripeningCondBadge.style.background = 'rgba(255, 215, 0, 0.15)';
                    ripeningCondBadge.style.border = '1px solid rgba(255, 215, 0, 0.4)';
                } else {
                    ripeningCondBadge.style.color = '#aaa';
                    ripeningCondBadge.style.background = 'rgba(255, 255, 255, 0.08)';
                    ripeningCondBadge.style.border = 'none';
                }
            }

            if (ripeningBadge && ripeningText) {
                if (!ripeningEnabled) {
                    ripeningBadge.className = 'ripening-status-badge off';
                    ripeningText.textContent = '熟成停止 (OFF)';
                } else if (isRipeningActive) {
                    ripeningBadge.className = 'ripening-status-badge active';
                    ripeningText.textContent = '✨ 温浴熟成稼働中';
                } else {
                    ripeningBadge.className = 'ripening-status-badge standby';
                    const hasAkaForRipening = ((state.crystalMass && state.crystalMass.akaganeite) || 0) > 0.001;
                    ripeningText.textContent = !hasAkaForRipening ? '⏸️ 待機中 (アカガネイトなし)' : '⏸️ 待機中 (温度不適合)';
                }
            }

            if (ripeningToggleBtn && ripeningToggleLabel) {
                if (ripeningEnabled) {
                    ripeningToggleBtn.classList.add('active-mode');
                    ripeningToggleLabel.textContent = isRipeningActive ? '温浴熟成モード: 稼働中 (ON)' : '温浴熟成モード: 待機中 (ON)';
                } else {
                    ripeningToggleBtn.classList.remove('active-mode');
                    ripeningToggleLabel.textContent = '温浴熟成モード: 停止中 (OFF)';
                }
            }

            if (ripeningIndicator) {
                if (ripeningEnabled && isRipeningActive) {
                    ripeningIndicator.style.display = 'block';
                    if (ripeningIndicatorText) {
                        const fitG = (window.Calc && typeof Calc.getCrystalFitness === 'function') ? Calc.getCrystalFitness('goethite', calcTemp, calcHum, calcPh, calcAer) : 1.0;
                        const fitH = (window.Calc && typeof Calc.getCrystalFitness === 'function') ? Calc.getCrystalFitness('hematite', calcTemp, calcHum, calcPh, calcAer) : 1.0;
                        const fitM = (window.Calc && typeof Calc.getCrystalFitness === 'function') ? Calc.getCrystalFitness('magnetite', calcTemp, calcHum, calcPh, calcAer) : 1.0;

                        let targetPhaseName = '針鉄鉱';
                        if (fitH > fitG && fitH >= fitM) {
                            targetPhaseName = '赤鉄鉱';
                        } else if (fitM > fitG && fitM > fitH) {
                            targetPhaseName = '磁鉄鉱';
                        }
                        ripeningIndicatorText.textContent = `✨ 温浴熟成中: アカガネイト浄化(-5%/s) ➔ ${targetPhaseName}転移(+50%)`;
                    }
                } else {
                    ripeningIndicator.style.display = 'none';
                }
            }

            // Seed Bedrock values update
            const { goethite: seedG, hematite: seedH, magnetite: seedM } = Calc.getSeedBedrockMass();

            const seedGoethiteVal = (this.elements && this.elements.seedGoethiteVal) || document.getElementById('seed-goethite-val');
            const seedHematiteVal = (this.elements && this.elements.seedHematiteVal) || document.getElementById('seed-hematite-val');
            const seedMagnetiteVal = (this.elements && this.elements.seedMagnetiteVal) || document.getElementById('seed-magnetite-val');
            if (seedGoethiteVal) seedGoethiteVal.textContent = `${seedG.toFixed(1)}g / 1,000g`;
            if (seedHematiteVal) seedHematiteVal.textContent = `${seedH.toFixed(1)}g / 1,000g`;
            if (seedMagnetiteVal) seedMagnetiteVal.textContent = `${seedM.toFixed(1)}g / 1,000g`;

            const seedGrowthMultVal = (this.elements && this.elements.seedGrowthMultVal) || document.getElementById('seed-growth-mult-val');
            const seedMult = (window.Calc && typeof Calc.getSeedBedrockGrowthMultiplier === 'function') ? Calc.getSeedBedrockGrowthMultiplier() : 1.0;
            if (seedGrowthMultVal) {
                seedGrowthMultVal.textContent = `x${seedMult.toFixed(2)}`;
            }

            const seedInitialMassVal = (this.elements && this.elements.seedInitialMassVal) || document.getElementById('seed-initial-mass-val');
            if (seedInitialMassVal) {
                const { goethite, hematite, magnetite } = Calc.getNextCrystallizationCrystalMass();
                seedInitialMassVal.textContent = `針鉄鉱 ${goethite.toFixed(1)}g / 赤鉄鉱 ${hematite.toFixed(1)}g / 磁鉄鉱 ${magnetite.toFixed(1)}g`;
            }

            // Seed Bedrock Imprint Button
            const seedImprintBtn = (this.elements && this.elements.reactorSeedImprintBtn) || document.getElementById('reactor-seed-imprint-btn');
            const seedImprintLabel = (this.elements && this.elements.reactorSeedImprintLabel) || document.getElementById('reactor-seed-imprint-label');

            if (seedImprintBtn) {
                const currentG = (state.crystalMass && state.crystalMass.goethite) || 0.0;
                const currentH = (state.crystalMass && state.crystalMass.hematite) || 0.0;
                const currentM = (state.crystalMass && state.crystalMass.magnetite) || 0.0;
                const extG = Math.min(currentG * 0.05, Math.max(0.0, 1000.0 - seedG));
                const extH = Math.min(currentH * 0.05, Math.max(0.0, 1000.0 - seedH));
                const extM = Math.min(currentM * 0.05, Math.max(0.0, 1000.0 - seedM));
                const totalExt = extG + extH + extM;

                if (blowoutPenalty > 0) {
                    seedImprintBtn.disabled = true;
                    if (seedImprintLabel) seedImprintLabel.textContent = `母岩刻印ロック (急冷中)`;
                } else if (totalExt >= 0.001) {
                    seedImprintBtn.disabled = false;
                    if (seedImprintLabel) seedImprintLabel.textContent = `🪨 母岩刻印 (+${totalExt.toFixed(2)}g を種結晶化)`;
                } else {
                    seedImprintBtn.disabled = true;
                    if (seedImprintLabel) seedImprintLabel.textContent = `母岩刻印 (質量不足 または 上限到達)`;
                }
            }

            // CM9: Auto-Tuner panel visibility
            const autoTuneContainer = (this.elements && this.elements.reactorAutoTuneContainer) || document.getElementById('reactor-auto-tune-container');
            if (autoTuneContainer) {
                const hasCM9 = state.crystalMilestones && state.crystalMilestones.includes('cryst_mile_9');
                autoTuneContainer.style.display = hasCM9 ? 'block' : 'none';
            }

            // Phase 2A: Multi-Crystal Coexistence & Safe Environment Controls
            if (typeof this.updateMultiCrystalControlsUI === 'function') {
                this.updateMultiCrystalControlsUI(isCrystActive);
            }
        },

        ensureMultiCrystalControls: function() {
            let container = document.getElementById('reactor-multi-crystal-controls');
            if (container) return container;

            const reactorTab = document.getElementById('cryst-subtab-reactor');
            if (!reactorTab) return null;

            container = document.createElement('div');
            container.id = 'reactor-multi-crystal-controls';
            container.className = 'upgrade-card';
            container.style.cssText = 'margin: 14px 0; padding: 14px; background: rgba(20, 14, 34, 0.85); border: 1px solid rgba(162, 107, 253, 0.45); border-radius: 10px;';

            container.innerHTML = `
                <h4 style="margin: 0 0 10px 0; color: #c084fc; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
                    <span>🧬 多相共存・安全運転コントロール</span>
                </h4>
                <p style="margin: 0 0 12px; font-size: 0.85rem; line-height: 1.5;">
                    <strong>3種類を同時に育てる</strong>には「3相均等」を選びます。各相の成長上限が総容量の34%になり、ほかの相にも空きが残ります。針鉄鉱の相転移を防ぐには「熱トポタキシ変換」をOFFにします。
                </p>
                <div style="margin-bottom: 12px;">
                    <div style="font-size: 0.8rem; color: var(--text-dim); margin-bottom: 6px;">⚡ クイック環境プリセット</div>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 6px;">
                        <button type="button" id="btn-reactor-preset-goethite" data-preset="goethite" class="reactor-action-btn" style="min-height: 44px; padding: 6px 8px; font-size: 0.82rem; font-weight: bold; background: linear-gradient(135deg, rgba(241,196,15,0.22), rgba(0,0,0,0.45)); border: 1px solid #f1c40f; color: #f1c40f; border-radius: 6px; cursor: pointer;">針鉄</button>
                        <button type="button" id="btn-reactor-preset-hematite" data-preset="hematite" class="reactor-action-btn" style="min-height: 44px; padding: 6px 8px; font-size: 0.82rem; font-weight: bold; background: linear-gradient(135deg, rgba(231,76,60,0.22), rgba(0,0,0,0.45)); border: 1px solid #e74c3c; color: #e74c3c; border-radius: 6px; cursor: pointer;">赤鉄</button>
                        <button type="button" id="btn-reactor-preset-magnetite" data-preset="magnetite" class="reactor-action-btn" style="min-height: 44px; padding: 6px 8px; font-size: 0.82rem; font-weight: bold; background: linear-gradient(135deg, rgba(52,152,219,0.22), rgba(0,0,0,0.45)); border: 1px solid #3498db; color: #3498db; border-radius: 6px; cursor: pointer;">磁鉄</button>
                        <button type="button" id="btn-reactor-preset-balanced" data-preset="balanced" class="reactor-action-btn" style="min-height: 44px; padding: 6px 8px; font-size: 0.82rem; font-weight: bold; background: linear-gradient(135deg, rgba(162,107,253,0.28), rgba(0,0,0,0.45)); border: 1px solid #a26bfd; color: #e0c3fc; border-radius: 6px; cursor: pointer;">3相均等</button>
                    </div>
                </div>
                <div style="margin-bottom: 12px;">
                    <div style="font-size: 0.8rem; color: var(--text-dim); margin-bottom: 6px;">🛡️ 安全運転・相転移スイッチ</div>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 8px;">
                        <button type="button" id="btn-toggle-topotaxy" class="reactor-action-btn" style="min-height: 44px; padding: 8px 10px; font-size: 0.82rem; font-weight: bold; border-radius: 6px; cursor: pointer;">熱トポタキシ変換: OFF</button>
                        <button type="button" id="btn-toggle-auto-safe-vent" class="reactor-action-btn" style="min-height: 44px; padding: 8px 10px; font-size: 0.82rem; font-weight: bold; border-radius: 6px; cursor: pointer;">自動安全排気: OFF</button>
                    </div>
                </div>
                <div style="margin-bottom: 12px;">
                    <div style="font-size: 0.8rem; color: var(--text-dim); margin-bottom: 6px;">⚡ 自動結晶サージ (Auto-Surge)</div>
                    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px;">
                        <button type="button" id="btn-toggle-auto-surge" class="reactor-action-btn" style="min-height: 44px; padding: 8px 12px; font-size: 0.82rem; font-weight: bold; border-radius: 6px; cursor: pointer; flex: 1 1 180px;">⚡ 自動結晶サージ: OFF</button>
                        <div style="display: flex; align-items: center; gap: 6px;">
                            <span style="font-size: 0.78rem; color: var(--text-dim);">閾値:</span>
                            <button type="button" class="btn-auto-surge-thresh" data-thresh="100" style="min-height: 44px; min-width: 54px; padding: 4px 10px; font-size: 0.8rem; font-weight: bold; border-radius: 6px; cursor: pointer;">100%</button>
                            <button type="button" class="btn-auto-surge-thresh" data-thresh="145" style="min-height: 44px; min-width: 54px; padding: 4px 10px; font-size: 0.8rem; font-weight: bold; border-radius: 6px; cursor: pointer;">145%</button>
                            <button type="button" class="btn-auto-surge-thresh" data-thresh="195" style="min-height: 44px; min-width: 54px; padding: 4px 10px; font-size: 0.8rem; font-weight: bold; border-radius: 6px; cursor: pointer;">195%</button>
                        </div>
                    </div>
                </div>
                <div>
                    <div style="font-size: 0.8rem; color: var(--text-dim); margin-bottom: 6px;">📊 相別上限配分 (%) ＆ 質量還元 (80%粗結晶回収)</div>
                    <div style="display: flex; flex-direction: column; gap: 8px;">
                        ${[
                            { key: 'goethite', label: '針鉄鉱 (Goethite)', color: '#f1c40f' },
                            { key: 'hematite', label: '赤鉄鉱 (Hematite)', color: '#e74c3c' },
                            { key: 'magnetite', label: '磁鉄鉱 (Magnetite)', color: '#3498db' }
                        ].map(p => `
                            <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; padding: 8px; background: rgba(0,0,0,0.28); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px;">
                                <span style="font-size: 0.82rem; font-weight: bold; color: ${p.color}; min-width: 125px;">${p.label}</span>
                                <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 6px;">
                                    ${[100, 50, 34].map(pct => `
                                        <button type="button" class="btn-phase-cap-ratio" data-phase="${p.key}" data-ratio="${pct}" style="min-height: 44px; min-width: 52px; padding: 4px 8px; font-size: 0.78rem; font-weight: bold; border-radius: 6px; cursor: pointer;">${pct}%</button>
                                    `).join('')}
                                    <button type="button" class="btn-reclaim-phase" data-phase="${p.key}" style="min-height: 44px; padding: 4px 10px; font-size: 0.78rem; font-weight: bold; background: rgba(255, 159, 67, 0.18); border: 1px solid rgba(255, 159, 67, 0.7); color: #ffbe76; border-radius: 6px; cursor: pointer;">25%還元(空き確保)</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;

            const grid = reactorTab.querySelector('.upgrade-grid');
            if (grid && grid.parentNode === reactorTab) {
                reactorTab.insertBefore(container, grid);
            } else {
                reactorTab.appendChild(container);
            }

            const self = this;
            const isReactorReady = () => ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0);
            const saveNow = () => {
                if (typeof saveGame === 'function') {
                    saveGame();
                } else if (window.stateManager && typeof window.stateManager.saveGame === 'function') {
                    window.stateManager.saveGame();
                }
            };

            container.querySelectorAll('[data-preset]').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (!isReactorReady()) return;
                    const presetId = btn.getAttribute('data-preset');
                    if (window.Action && typeof Action.applyReactorPreset === 'function') {
                        if (Action.applyReactorPreset(presetId)) {
                            self.updateReactorUI();
                        }
                    }
                });
            });

            const topoBtn = container.querySelector('#btn-toggle-topotaxy');
            if (topoBtn) {
                topoBtn.addEventListener('click', () => {
                    if (!isReactorReady() || !state.reactorSettings) return;
                    state.reactorSettings.topotaxyEnabled = !(state.reactorSettings.topotaxyEnabled === true);
                    if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                    saveNow();
                    self.updateReactorUI();
                });
            }

            const ventBtn = container.querySelector('#btn-toggle-auto-safe-vent');
            if (ventBtn) {
                ventBtn.addEventListener('click', () => {
                    if (!isReactorReady() || !state.reactorSettings) return;
                    state.reactorSettings.autoSafeVent = !(state.reactorSettings.autoSafeVent === true);
                    if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                    saveNow();
                    self.updateReactorUI();
                });
            }

            const autoSurgeBtn = container.querySelector('#btn-toggle-auto-surge');
            if (autoSurgeBtn) {
                autoSurgeBtn.addEventListener('click', () => {
                    if (!isReactorReady() || !state.reactorSettings) return;
                    state.reactorSettings.autoSurgeEnabled = !(state.reactorSettings.autoSurgeEnabled === true);
                    if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                    saveNow();
                    self.updateReactorUI();
                });
            }

            container.querySelectorAll('.btn-auto-surge-thresh').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (!isReactorReady() || !state.reactorSettings) return;
                    const thresh = Number(btn.getAttribute('data-thresh'));
                    if ([100, 145, 195].includes(thresh)) {
                        state.reactorSettings.autoSurgeThreshold = thresh;
                        if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                        saveNow();
                        self.updateReactorUI();
                    }
                });
            });

            container.querySelectorAll('.btn-phase-cap-ratio').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (!isReactorReady() || !state.reactorSettings) return;
                    const phase = btn.getAttribute('data-phase');
                    const ratio = Number(btn.getAttribute('data-ratio'));
                    if (!state.reactorSettings.phaseCapRatios || typeof state.reactorSettings.phaseCapRatios !== 'object') {
                        state.reactorSettings.phaseCapRatios = { goethite: 100, hematite: 100, magnetite: 100 };
                    }
                    state.reactorSettings.phaseCapRatios[phase] = ratio;
                    if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                    saveNow();
                    self.updateReactorUI();
                });
            });

            container.querySelectorAll('.btn-reclaim-phase').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (!isReactorReady()) return;
                    const phase = btn.getAttribute('data-phase');
                    if (window.Action && typeof Action.reclaimCrystalMass === 'function') {
                        const res = Action.reclaimCrystalMass(phase, 0.25);
                        if (res && res.success && window.uiManager && typeof window.uiManager.showToast === 'function') {
                            const names = { goethite: '針鉄鉱', hematite: '赤鉄鉱', magnetite: '磁鉄鉱' };
                            window.uiManager.showToast({
                                name: `♻️ ${names[phase] || phase} 25%還元完了`,
                                icon: '♻️',
                                desc: `${res.dissolved.toFixed(2)}g を溶解し、粗結晶 +${res.reclaimedRaw.toFixed(2)} を回収しました。`
                            });
                        }
                        self.updateReactorUI();
                    }
                });
            });

            return container;
        },

        updateMultiCrystalControlsUI: function(isCrystActive) {
            const container = this.ensureMultiCrystalControls();
            if (!container || !state.reactorSettings) return;

            const isReady = Boolean(isCrystActive);
            const topoOn = state.reactorSettings.topotaxyEnabled === true;
            const autoVentOn = state.reactorSettings.autoSafeVent === true;
            const ratios = (state.reactorSettings.phaseCapRatios && typeof state.reactorSettings.phaseCapRatios === 'object')
                ? state.reactorSettings.phaseCapRatios
                : { goethite: 100, hematite: 100, magnetite: 100 };

            container.querySelectorAll('[data-preset]').forEach(btn => {
                btn.disabled = !isReady;
                btn.style.opacity = isReady ? '1' : '0.45';
            });

            const topoBtn = container.querySelector('#btn-toggle-topotaxy');
            if (topoBtn) {
                topoBtn.disabled = !isReady;
                topoBtn.textContent = topoOn ? '熱トポタキシ変換: ON (130℃+変換)' : '熱トポタキシ変換: OFF (針鉄鉱保護)';
                topoBtn.style.background = topoOn ? 'rgba(231, 76, 60, 0.35)' : 'rgba(255, 255, 255, 0.06)';
                topoBtn.style.border = topoOn ? '1px solid #e74c3c' : '1px solid rgba(255, 255, 255, 0.25)';
                topoBtn.style.color = topoOn ? '#ff9f95' : '#ccc';
                topoBtn.style.opacity = isReady ? '1' : '0.45';
            }

            const ventBtn = container.querySelector('#btn-toggle-auto-safe-vent');
            if (ventBtn) {
                ventBtn.disabled = !isReady;
                ventBtn.textContent = autoVentOn ? '自動安全排気: ON (88%自動排気)' : '自動安全排気: OFF';
                ventBtn.style.background = autoVentOn ? 'rgba(46, 204, 113, 0.3)' : 'rgba(255, 255, 255, 0.06)';
                ventBtn.style.border = autoVentOn ? '1px solid #2ecc71' : '1px solid rgba(255, 255, 255, 0.25)';
                ventBtn.style.color = autoVentOn ? '#a3f7bf' : '#ccc';
                ventBtn.style.opacity = isReady ? '1' : '0.45';
            }

            const autoSurgeOn = state.reactorSettings.autoSurgeEnabled === true;
            const autoSurgeThresh = [100, 145, 195].includes(state.reactorSettings.autoSurgeThreshold)
                ? state.reactorSettings.autoSurgeThreshold
                : 145;

            const autoSurgeBtn = container.querySelector('#btn-toggle-auto-surge');
            if (autoSurgeBtn) {
                autoSurgeBtn.disabled = !isReady;
                autoSurgeBtn.textContent = autoSurgeOn
                    ? `⚡ 自動結晶サージ: ON (${autoSurgeThresh}%発動)`
                    : '⚡ 自動結晶サージ: OFF';
                autoSurgeBtn.style.background = autoSurgeOn ? 'rgba(241, 196, 15, 0.28)' : 'rgba(255, 255, 255, 0.06)';
                autoSurgeBtn.style.border = autoSurgeOn ? '1px solid #f1c40f' : '1px solid rgba(255, 255, 255, 0.25)';
                autoSurgeBtn.style.color = autoSurgeOn ? '#ffeaa7' : '#ccc';
                autoSurgeBtn.style.opacity = isReady ? '1' : '0.45';
            }

            container.querySelectorAll('.btn-auto-surge-thresh').forEach(btn => {
                const thresh = Number(btn.getAttribute('data-thresh'));
                const isSelected = autoSurgeThresh === thresh;
                btn.disabled = !isReady;
                btn.style.background = isSelected ? 'rgba(241, 196, 15, 0.38)' : 'rgba(255, 255, 255, 0.06)';
                btn.style.border = isSelected ? '1px solid #f1c40f' : '1px solid rgba(255, 255, 255, 0.2)';
                btn.style.color = isSelected ? '#fff' : '#bbb';
                btn.style.opacity = isReady ? '1' : '0.45';
            });

            container.querySelectorAll('.btn-phase-cap-ratio').forEach(btn => {
                const phase = btn.getAttribute('data-phase');
                const ratio = Number(btn.getAttribute('data-ratio'));
                const current = (typeof ratios[phase] === 'number' && Number.isFinite(ratios[phase])) ? ratios[phase] : 100;
                const isSelected = Math.round(current) === ratio;
                btn.disabled = !isReady;
                btn.style.background = isSelected ? 'rgba(162, 107, 253, 0.42)' : 'rgba(255, 255, 255, 0.06)';
                btn.style.border = isSelected ? '1px solid #c084fc' : '1px solid rgba(255, 255, 255, 0.2)';
                btn.style.color = isSelected ? '#fff' : '#bbb';
                btn.style.opacity = isReady ? '1' : '0.45';
            });

            container.querySelectorAll('.btn-reclaim-phase').forEach(btn => {
                const phase = btn.getAttribute('data-phase');
                const mass = (state.crystalMass && state.crystalMass[phase]) || 0;
                const canReclaim = isReady && mass > 0.0001;
                btn.disabled = !canReclaim;
                btn.style.opacity = canReclaim ? '1' : '0.45';
            });
        },

        drawTernaryPlot: function(temp, hum, ph, aer) {
            const canvas = this.elements.ternaryCanvas;
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            ctx.clearRect(0, 0, 220, 200);

            // Triangle vertices
            const xG = 110, yG = 25;
            const xH = 30, yH = 165;
            const xM = 190, yM = 165;

            // Fetch fitnesses
            let wG = 0, wH = 0, wM = 0;
            if (window.Calc && typeof Calc.getCrystalFitness === 'function') {
                wG = Calc.getCrystalFitness('goethite', temp, hum, ph, aer);
                wH = Calc.getCrystalFitness('hematite', temp, hum, ph, aer);
                wM = Calc.getCrystalFitness('magnetite', temp, hum, ph, aer);
            }

            const sum = wG + wH + wM;
            let pG = 1/3, pH = 1/3, pM = 1/3;
            if (sum > 0) {
                pG = wG / sum;
                pH = wH / sum;
                pM = wM / sum;
            }

            // Pointer position
            const x = pG * xG + pH * xH + pM * xM;
            const y = pG * yG + pH * yH + pM * yM;

            // Draw triangle outline
            ctx.strokeStyle = 'rgba(255,255,255,0.15)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(xG, yG);
            ctx.lineTo(xH, yH);
            ctx.lineTo(xM, yM);
            ctx.closePath();
            ctx.stroke();

            // Draw grid lines (dotted lines from vertices to opposite midpoints)
            const mBottomX = 110, mBottomY = 165;
            const mRightX = 150, mRightY = 95;
            const mLeftX = 70, mLeftY = 95;

            ctx.setLineDash([2, 2]);
            ctx.strokeStyle = 'rgba(255,255,255,0.08)';
            ctx.lineWidth = 1;

            ctx.beginPath();
            ctx.moveTo(xG, yG);
            ctx.lineTo(mBottomX, mBottomY);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(xH, yH);
            ctx.lineTo(mRightX, mRightY);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(xM, yM);
            ctx.lineTo(mLeftX, mLeftY);
            ctx.stroke();

            ctx.setLineDash([]);

            // Draw labels near vertices
            ctx.font = '10px sans-serif';
            
            // Goethite (top)
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f39c12';
            ctx.fillText('針鉄鉱 (Goethite)', 110, 15);

            // Hematite (bottom-left)
            ctx.textAlign = 'left';
            ctx.fillStyle = '#e74c3c';
            ctx.fillText('赤鉄鉱 (Hematite)', 10, 182);

            // Magnetite (bottom-right)
            ctx.textAlign = 'right';
            ctx.fillStyle = '#526f8d';
            ctx.fillText('磁鉄鉱 (Magnetite)', 210, 182);

            // Draw pointer
            // Glowing halo
            ctx.fillStyle = 'rgba(162, 107, 253, 0.4)';
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, 2 * Math.PI);
            ctx.fill();

            // Inner dot
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, 2 * Math.PI);
            ctx.fill();
        },

        openSculptureReplaceModal: function(newId) {
            const modal = document.getElementById('modal-sculpture-replace');
            const list = document.getElementById('modal-sculpture-replace-list');
            const cancelBtn = document.getElementById('modal-sculpture-replace-cancel');
            if (!modal || !list) return;

            const newSc = (window.GAME_DATA && GAME_DATA.sculptures) ? GAME_DATA.sculptures.find(s => s.id === newId) : null;
            const newName = newSc ? newSc.name : newId;

            list.innerHTML = '';
            if (typeof Calc !== 'undefined' && typeof Calc.ensureExhibitionSlots === 'function') {
                Calc.ensureExhibitionSlots();
            }

            state.exhibitionSlots.forEach((currentId, slotIdx) => {
                const curSc = (window.GAME_DATA && GAME_DATA.sculptures) ? GAME_DATA.sculptures.find(s => s.id === currentId) : null;
                const curName = curSc ? curSc.name : (currentId || '空き台座');

                const row = document.createElement('div');
                row.style.display = 'flex';
                row.style.justifyContent = 'space-between';
                row.style.alignItems = 'center';
                row.style.gap = '10px';
                row.style.background = 'rgba(255, 255, 255, 0.05)';
                row.style.padding = '10px 14px';
                row.style.borderRadius = '6px';
                row.style.border = '1px solid rgba(255, 255, 255, 0.1)';

                row.innerHTML = `
                    <div>
                        <div style="font-weight: bold; color: #e0d0ff; font-size: 0.95rem;">台座 #${slotIdx + 1}: ${curName}</div>
                        <div style="font-size: 0.8rem; color: var(--text-dim); margin-top: 2px;">${curSc ? (curSc.effectDesc || curSc.desc || '') : '（空き台座）'}</div>
                    </div>
                    <button class="modern-btn replace-slot-btn" style="padding: 6px 14px; background: #a26bfd; color: #fff; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; transition: background 0.2s; flex-shrink: 0; white-space: nowrap; min-height: 44px;">ここに展示</button>
                `;

                const btn = row.querySelector('.replace-slot-btn');
                btn.onclick = () => {
                    if (window.Action && typeof Action.exhibitSculpture === 'function') {
                        const success = Action.exhibitSculpture(newId, slotIdx);
                        if (success) {
                            if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                            modal.style.display = 'none';
                            this.update(true);
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: `🔄 展示交代: ${newName}`,
                                    icon: '🏛️',
                                    desc: `台座 #${slotIdx + 1} に「${newName}」を展示しました！`,
                                    effect: newSc ? (newSc.effectDesc || newSc.desc || '') : ''
                                });
                            }
                        }
                    }
                };
                list.appendChild(row);
            });

            if (cancelBtn) {
                cancelBtn.onclick = () => {
                    modal.style.display = 'none';
                };
            }
            modal.onclick = (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            };
            modal.style.display = 'flex';
        },

        updateGalleryUI: function() {
            if (isDraggingSculpture) return;
            if (typeof Calc !== 'undefined' && typeof Calc.ensureExhibitionSlots === 'function') {
                Calc.ensureExhibitionSlots();
            }
            if (!state.unlockedSculptures) state.unlockedSculptures = [];
            if (!state.exhibitionSlots) state.exhibitionSlots = [null];

            const slotsContainer = document.getElementById('gallery-slots-container');
            const catalogContainer = document.getElementById('gallery-catalog-container');
            const buffsContainer = document.getElementById('gallery-buffs-container');

            if (!slotsContainer || !catalogContainer || !buffsContainer) return;

            // 1. Render Exhibition Slots (Museum Pedestal Style)
            let slotsHTML = '';
            state.exhibitionSlots.forEach((sculptureId, slotIdx) => {
                if (sculptureId === null) {
                    slotsHTML += `
                        <div class="gallery-pedestal-card" data-slot-idx="${slotIdx}" style="border-style: dashed; border-color: rgba(212, 175, 55, 0.3); background: rgba(10, 8, 15, 0.5); justify-content: center; align-items: center; min-height: 140px;">
                            <div style="color: rgba(212, 175, 55, 0.6); font-size: 1.5rem; margin-bottom: 6px;">🏛️</div>
                            <div style="color: var(--text-dim); font-size: 0.85rem; font-weight: bold;">[ 空き展示台座 ]</div>
                            <div style="font-size: 0.72rem; color: #666; margin-top: 4px;">目録から彫刻を展示可能</div>
                        </div>
                    `;
                } else {
                    const sculpture = GAME_DATA.sculptures.find(s => s.id === sculptureId);
                    const displayName = sculpture ? sculpture.name : sculptureId;
                    const imgHtml = (sculpture && sculpture.image)
                        ? `<div class="sculpture-pedestal-thumb"><img class="sculpture-pedestal-img" src="${sculpture.image}" alt="${displayName}" loading="lazy"></div>`
                        : '';
                    const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier(sculptureId) : 1.0;
                    const pData = (state.sculpturePolish && state.sculpturePolish[sculptureId]) || { level: 0 };
                    const dragAttr = (state.uiMode !== 'mobile') ? ' draggable="true"' : '';
                    slotsHTML += `
                        <div class="gallery-pedestal-card" data-slot-idx="${slotIdx}"${dragAttr} data-sculpture-id="${sculptureId}" style="min-height: 140px;">
                            <div>
                                <span class="brass-plaque" style="font-size: 0.65rem; margin-bottom: 8px;">PEDESTAL #${slotIdx + 1}</span>
                                ${imgHtml}
                                <div style="font-weight: bold; color: #e0d0ff; font-size: 1.05rem; text-shadow: 0 0 10px rgba(162, 107, 253, 0.5); margin: 6px 0;">${displayName}</div>
                                <div style="font-size: 0.75rem; color: #ffd700; margin-bottom: 2px;">研磨 Lv.${pData.level || 0} (×${pMult.toFixed(2)})</div>
                                <div style="font-size: 0.75rem; color: #a26bfd;">展示中 (加護発動中)</div>
                            </div>
                            <div style="margin-top: 10px;">
                                <button class="gallery-remove-btn" data-slot-idx="${slotIdx}" style="padding: 4px 10px; font-size: 0.78rem; background: rgba(192, 57, 43, 0.8); border: 1px solid #c0392b; color: #fff; border-radius: 4px; cursor: pointer; transition: all 0.2s ease;">台座から降ろす</button>
                            </div>
                        </div>
                    `;
                }
            });
            if (slotsContainer.innerHTML !== slotsHTML) {
                slotsContainer.innerHTML = slotsHTML;
            }

            // 2. Render Exhibition Synergy Sets
            const synergiesContainer = document.getElementById('gallery-synergies-container');
            if (synergiesContainer && GAME_DATA.sculptureSynergies) {
                let synHTML = '';
                GAME_DATA.sculptureSynergies.forEach(syn => {
                    const isActive = (typeof Calc !== 'undefined' && typeof Calc.hasExhibitionSynergy === 'function') ? Calc.hasExhibitionSynergy(syn.id) : false;
                    const reqNames = syn.req.map(reqId => {
                        const sc = GAME_DATA.sculptures.find(s => s.id === reqId);
                        const isEx = state.exhibitionSlots.includes(reqId);
                        return `<span style="color: ${isEx ? '#2ecc71' : '#888'}; font-weight: ${isEx ? 'bold' : 'normal'};">${sc ? sc.name : reqId}</span>`;
                    }).join(' + ');

                    synHTML += `
                        <div style="flex: 1 1 calc(50% - 10px); min-width: min(260px, 100%); background: ${isActive ? 'rgba(162, 107, 253, 0.15)' : 'rgba(0,0,0,0.25)'}; border: 1px solid ${isActive ? '#ffd700' : 'rgba(255,255,255,0.1)'}; border-radius: 6px; padding: 10px 14px; box-shadow: ${isActive ? '0 0 10px rgba(255, 215, 0, 0.25)' : 'none'};">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                                <span style="font-weight: bold; color: ${isActive ? '#ffd700' : '#888'}; font-size: 0.95rem;">${syn.name}</span>
                                <span style="font-size: 0.7rem; padding: 2px 6px; border-radius: 3px; font-weight: bold; background: ${isActive ? '#ffd700' : '#444'}; color: #000;">${isActive ? 'RESONATING' : 'INACTIVE'}</span>
                            </div>
                            <div style="font-size: 0.8rem; color: #ddd; margin-bottom: 4px;">${syn.desc}</div>
                            <div style="font-size: 0.72rem; color: var(--text-dim);">必要展示: ${reqNames}</div>
                        </div>
                    `;
                });
                if (synergiesContainer.innerHTML !== synHTML) {
                    synergiesContainer.innerHTML = synHTML;
                }
            }

            // 3. Render Sculpture Catalog (構造は解放/展示/モード変化時のみ再構築し、素材量や研磨ゲージはインプレース更新でちらつき・クリック抜けを完全防止)
            const catalogStructHash = `${(state.unlockedSculptures || []).join(',')}|${(state.exhibitionSlots || []).map(x => x || '').join(',')}|${state.uiMode || 'classic'}`;
            const hasExistingCards = typeof catalogContainer.querySelector === 'function' ? !!catalogContainer.querySelector('.gallery-catalog-card') : !!catalogContainer.innerHTML;
            if (catalogStructHash !== this._lastGalleryCatalogStructHash || !hasExistingCards) {
                this._lastGalleryCatalogStructHash = catalogStructHash;
                let catalogHTML = '';
                GAME_DATA.sculptures.forEach(sc => {
                    const isCrafted = state.unlockedSculptures.includes(sc.id);
                    const isExhibited = state.exhibitionSlots.includes(sc.id);
                    const imgHtml = sc.image
                        ? `<div class="sculpture-catalog-thumb"><img class="sculpture-catalog-img" src="${sc.image}" alt="${sc.name}" loading="lazy"></div>`
                        : '';

                    let statusText = '';
                    let actionBtnHTML = '';
                    if (isExhibited) {
                        statusText = `<span style="color: #a26bfd; font-weight: bold;">[ 展示中 ]</span>`;
                        actionBtnHTML = `<button id="sc-action-btn-${sc.id}" class="gallery-exhibiting-btn" disabled style="width: 100%; padding: 8px; font-weight: bold; background: #333; color: #777; border: 1px solid #444; border-radius: 4px; cursor: not-allowed; opacity: 0.6;">展示中 (Active)</button>`;
                    } else if (isCrafted) {
                        statusText = `<span style="color: #2ecc71; font-weight: bold;">[ クラフト済・展示可能 ]</span>`;
                        const hasEmptySlot = state.exhibitionSlots.includes(null);
                        const btnLabel = hasEmptySlot ? "展示する" : "展示する (入替)";
                        const btnBg = hasEmptySlot ? "#a26bfd" : "#8e44ad";
                        actionBtnHTML = `<button id="sc-action-btn-${sc.id}" class="gallery-exhibit-btn" data-id="${sc.id}" style="width: 100%; padding: 8px; font-weight: bold; background: ${btnBg}; color: #fff; border: none; border-radius: 4px; cursor: pointer; transition: background 0.2s;">${btnLabel}</button>`;
                    } else {
                        statusText = `<span style="color: #e67e22; font-weight: bold;">[ 未クラフト ]</span>`;
                        actionBtnHTML = `<button id="sc-action-btn-${sc.id}" class="gallery-craft-btn" data-id="${sc.id}" style="width: 100%; padding: 8px; font-weight: bold; background: #555; color: #fff; border: none; border-radius: 4px; cursor: not-allowed; opacity: 0.5;">クラフト</button>`;
                    }

                    let polishSectionHTML = '';
                    if (isCrafted) {
                        polishSectionHTML = `
                            <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 4px; padding: 10px; margin-bottom: 12px;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                                    <span id="sc-polish-lvl-${sc.id}" style="font-size: 0.82rem; color: #ffd700; font-weight: bold;">✨ 研磨度: Lv.0 / 10</span>
                                    <span id="sc-polish-mult-${sc.id}" style="font-size: 0.82rem; color: #00d5ff; font-family: monospace;">効果倍率: ×1.00</span>
                                </div>
                                <div style="width: 100%; height: 6px; background: rgba(0,0,0,0.4); border-radius: 3px; overflow: hidden; margin-bottom: 6px;">
                                    <div id="sc-polish-bar-${sc.id}" style="width: 0%; height: 100%; background: linear-gradient(90deg, #ffd700, #00d5ff); transition: width 0.2s;"></div>
                                </div>
                                <div id="sc-polish-xp-${sc.id}" style="font-size: 0.72rem; color: var(--text-dim); text-align: right; margin-bottom: 8px;">0 / 60 XP</div>
                                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                                    <button id="sc-polish-btn-${sc.id}" class="gallery-polish-btn" data-id="${sc.id}" style="padding: 6px 4px; font-size: 0.75rem; background: #444; color: #fff; border: 1px solid #333; border-radius: 4px; cursor: not-allowed; line-height: 1.2;">
                                        💎 素材研磨 (+50%XP)<br><small id="sc-polish-cost-${sc.id}" style="font-size: 0.68rem; opacity: 0.85;"></small>
                                    </button>
                                    <button id="sc-manual-btn-${sc.id}" class="gallery-manual-btn" data-id="${sc.id}" style="padding: 6px 4px; font-size: 0.75rem; background: #444; color: #fff; border: 1px solid #333; border-radius: 4px; cursor: not-allowed; line-height: 1.2;">
                                        🧤 職人の手入れ (+30s)<br><small id="sc-manual-cd-${sc.id}" style="font-size: 0.68rem; opacity: 0.85;">CT: 2.0s</small>
                                    </button>
                                </div>
                                <button id="sc-powder-btn-${sc.id}" class="gallery-powder-btn" data-id="${sc.id}" style="margin-top: 6px; width: 100%; padding: 6px 4px; font-size: 0.75rem; background: #444; color: #fff; border: 1px solid #333; border-radius: 4px; cursor: not-allowed; line-height: 1.2;">
                                    ✨ 粉末研磨 (+100%XP) <small id="sc-powder-cost-${sc.id}" style="font-size: 0.7rem; opacity: 0.9;"></small>
                                </button>
                            </div>
                        `;
                    }

                    const dragAttrs = (isCrafted && !isExhibited && state.uiMode !== 'mobile')
                        ? ` draggable="true" data-sculpture-id="${sc.id}"`
                        : '';
                    catalogHTML += `
                        <div class="gallery-catalog-card"${dragAttrs} style="background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1); border-radius: 6px; padding: 15px; display: flex; flex-direction: column; justify-content: space-between;">
                            <div>
                                <div class="sculpture-catalog-header">
                                    ${imgHtml}
                                    <div style="flex: 1; min-width: 0;">
                                        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 6px; flex-wrap: wrap; margin-bottom: 6px;">
                                            <span style="font-weight: bold; font-size: 1.05rem; color: #a26bfd;">💎 ${sc.name}</span>
                                            <span style="font-size: 0.78rem;">${statusText}</span>
                                        </div>
                                        <div style="font-size: 0.85rem; color: #ccc; line-height: 1.45;">${sc.desc}</div>
                                    </div>
                                </div>
                                <div style="font-size: 0.82rem; color: var(--text-dim); margin: 10px 0 12px;">必要素材: <span id="sc-cost-${sc.id}"></span></div>
                                ${polishSectionHTML}
                            </div>
                            <div>
                                ${actionBtnHTML}
                            </div>
                        </div>
                    `;
                });
                catalogContainer.innerHTML = catalogHTML;
            }

            // 3b. In-place dynamic updates for costs, craft availability, and polish gauges (DOM破壊なし)
            const now = Date.now();
            GAME_DATA.sculptures.forEach(sc => {
                const isCrafted = state.unlockedSculptures.includes(sc.id);
                const isExhibited = state.exhibitionSlots.includes(sc.id);

                // Cost texts & craft affordability
                let costTexts = [];
                let canAfford = true;
                for (const [resource, amt] of Object.entries(sc.cost)) {
                    const playerAmt = (state.crystalMass && state.crystalMass[resource]) || 0;
                    const nameJP = resource === 'goethite' ? '針鉄鉱' :
                                   resource === 'hematite' ? '赤鉄鉱' :
                                   resource === 'magnetite' ? '磁鉄鉱' :
                                   resource === 'akaganeite' ? 'アカガネイト' : resource;
                    const hasEnough = playerAmt >= amt;
                    if (!hasEnough) canAfford = false;
                    costTexts.push(`<span style="color: ${hasEnough ? '#2ecc71' : '#e74c3c'};">${nameJP}: ${playerAmt.toFixed(2)} / ${amt}g</span>`);
                }
                const costHTML = costTexts.join(', ');
                const costEl = document.getElementById(`sc-cost-${sc.id}`);
                if (costEl && costEl.innerHTML !== costHTML) {
                    costEl.innerHTML = costHTML;
                }

                if (!isCrafted && !isExhibited) {
                    const craftBtn = document.getElementById(`sc-action-btn-${sc.id}`);
                    if (craftBtn) {
                        const shouldDisable = !canAfford;
                        if (craftBtn.disabled !== shouldDisable) craftBtn.disabled = shouldDisable;
                        const nextBg = canAfford ? '#e67e22' : '#555';
                        const nextCursor = canAfford ? 'pointer' : 'not-allowed';
                        const nextOpacity = canAfford ? '1' : '0.5';
                        if (craftBtn.style.background !== nextBg) craftBtn.style.background = nextBg;
                        if (craftBtn.style.cursor !== nextCursor) craftBtn.style.cursor = nextCursor;
                        if (craftBtn.style.opacity !== nextOpacity) craftBtn.style.opacity = nextOpacity;
                    }
                }

                if (isCrafted) {
                    const polishData = (state.sculpturePolish && state.sculpturePolish[sc.id]) || { level: 0, xp: 0 };
                    const pLvl = polishData.level || 0;
                    const pXp = polishData.xp || 0;
                    const maxLvl = (typeof Calc !== 'undefined' && typeof Calc.getMaxPolishLevel === 'function') ? Calc.getMaxPolishLevel() : 10;
                    const pReq = (typeof Calc !== 'undefined' && typeof Calc.getSculptureXpReq === 'function') ? Calc.getSculptureXpReq(pLvl) : 60;
                    const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier(sc.id) : 1.0;
                    const xpPct = (pLvl >= maxLvl) ? 100 : Math.min(100, Math.floor((pXp / pReq) * 100));

                    const matCostTexts = [];
                    let canAffordPolish = (pLvl < maxLvl);
                    for (const [res, amt] of Object.entries(sc.cost)) {
                        const need = Math.max(1, Math.round(amt * 0.15 * (1 + pLvl * 0.1)));
                        const playerAmt = (state.crystalMass && state.crystalMass[res]) || 0;
                        const nameJP = res === 'goethite' ? '針' : res === 'hematite' ? '赤' : res === 'magnetite' ? '磁' : 'アカ';
                        if (playerAmt < need) canAffordPolish = false;
                        matCostTexts.push(`${nameJP}: ${need}g`);
                    }
                    const polishCostLabel = `(${matCostTexts.join(' / ')})`;

                    const lastManual = (window.Action && Action.lastManualPolishTimes && Action.lastManualPolishTimes[sc.id]) || 0;
                    const cdRemNum = Math.max(0, (2000 - (now - lastManual)) / 1000);
                    const isManualOnCd = cdRemNum > 0;
                    const canManual = !isManualOnCd && pLvl < maxLvl;

                    const lvlEl = document.getElementById(`sc-polish-lvl-${sc.id}`);
                    const multEl = document.getElementById(`sc-polish-mult-${sc.id}`);
                    const barEl = document.getElementById(`sc-polish-bar-${sc.id}`);
                    const xpEl = document.getElementById(`sc-polish-xp-${sc.id}`);
                    const pBtn = document.getElementById(`sc-polish-btn-${sc.id}`);
                    const pCostEl = document.getElementById(`sc-polish-cost-${sc.id}`);
                    const mBtn = document.getElementById(`sc-manual-btn-${sc.id}`);
                    const mCdEl = document.getElementById(`sc-manual-cd-${sc.id}`);

                    const nextLvlTxt = `✨ 研磨度: Lv.${pLvl} / ${maxLvl}`;
                    const nextMultTxt = `効果倍率: ×${pMult.toFixed(2)}`;
                    const nextBarW = `${xpPct}%`;
                    const nextXpTxt = pLvl >= maxLvl ? 'MAX LEVEL' : `${Math.floor(pXp)} / ${pReq} XP`;
                    const nextCdTxt = isManualOnCd ? `CT: ${cdRemNum.toFixed(1)}s` : 'CT: 2.0s';

                    if (lvlEl && lvlEl.textContent !== nextLvlTxt) lvlEl.textContent = nextLvlTxt;
                    if (multEl && multEl.textContent !== nextMultTxt) multEl.textContent = nextMultTxt;

                    const pwBtn = document.getElementById(`sc-powder-btn-${sc.id}`);
                    const pwCostEl = document.getElementById(`sc-powder-cost-${sc.id}`);
                    if (pwBtn) {
                        const needPowder = Math.max(1, Math.round((1 + pLvl * 0.5) * 2));
                        const curPowder = state.crystalPolishingPowder || 0;
                        const canPowder = pLvl < maxLvl && curPowder >= needPowder;
                        pwBtn.disabled = !canPowder;
                        pwBtn.style.background = canPowder ? 'linear-gradient(135deg, #f39c12, #d35400)' : '#444';
                        pwBtn.style.cursor = canPowder ? 'pointer' : 'not-allowed';
                        pwBtn.style.opacity = canPowder ? '1' : '0.55';
                        if (pwCostEl) {
                            const nextPwTxt = pLvl >= maxLvl ? '(MAX)' : `(必要: ${needPowder}個 / 所持: ${Math.floor(curPowder)}個)`;
                            if (pwCostEl.textContent !== nextPwTxt) pwCostEl.textContent = nextPwTxt;
                        }
                    }
                    if (barEl && barEl.style.width !== nextBarW) barEl.style.width = nextBarW;
                    if (xpEl && xpEl.textContent !== nextXpTxt) xpEl.textContent = nextXpTxt;
                    if (pCostEl && pCostEl.textContent !== polishCostLabel) pCostEl.textContent = polishCostLabel;
                    if (mCdEl && mCdEl.textContent !== nextCdTxt) mCdEl.textContent = nextCdTxt;

                    if (pBtn) {
                        const pDisabled = !canAffordPolish;
                        if (pBtn.disabled !== pDisabled) pBtn.disabled = pDisabled;
                        const pBg = canAffordPolish ? 'rgba(243, 156, 18, 0.8)' : '#444';
                        const pBorder = canAffordPolish ? '1px solid #f39c12' : '1px solid #333';
                        const pCur = canAffordPolish ? 'pointer' : 'not-allowed';
                        if (pBtn.style.background !== pBg) pBtn.style.background = pBg;
                        if (pBtn.style.border !== pBorder) pBtn.style.border = pBorder;
                        if (pBtn.style.cursor !== pCur) pBtn.style.cursor = pCur;
                    }
                    if (mBtn) {
                        const mDisabled = !canManual;
                        if (mBtn.disabled !== mDisabled) mBtn.disabled = mDisabled;
                        const mBg = canManual ? 'rgba(52, 152, 219, 0.8)' : '#444';
                        const mBorder = canManual ? '1px solid #3498db' : '1px solid #333';
                        const mCur = canManual ? 'pointer' : 'not-allowed';
                        if (mBtn.style.background !== mBg) mBtn.style.background = mBg;
                        if (mBtn.style.border !== mBorder) mBtn.style.border = mBorder;
                        if (mBtn.style.cursor !== mCur) mBtn.style.cursor = mCur;
                    }
                }
            });

            // 4. Render Active Buffs
            let buffsHTML = '';
            let activeCount = 0;
            state.exhibitionSlots.forEach(sculptureId => {
                if (sculptureId !== null) {
                    const sculpture = GAME_DATA.sculptures.find(s => s.id === sculptureId);
                    if (sculpture) {
                        const pMult = (typeof Calc !== 'undefined' && typeof Calc.getSculpturePolishMultiplier === 'function') ? Calc.getSculpturePolishMultiplier(sculptureId) : 1.0;
                        const pData = (state.sculpturePolish && state.sculpturePolish[sculptureId]) || { level: 0 };
                        buffsHTML += `<li style="margin-bottom: 8px;"><strong style="color: #a26bfd;">${sculpture.name}</strong> <span style="color: #ffd700; font-size: 0.82rem;">(研磨 Lv.${pData.level || 0}, ×${pMult.toFixed(2)})</span>: ${sculpture.effectDesc}</li>`;
                        activeCount++;
                    }
                }
            });
            if (activeCount === 0) {
                buffsHTML = `<div style="font-size: 0.9rem; color: var(--text-dim);">現在発動中の効果はありません。彫刻を展示スロットにセットしてください。</div>`;
            }
            if (buffsContainer.innerHTML !== buffsHTML) {
                buffsContainer.innerHTML = buffsHTML;
            }
        },

        updateLatticeUI: function() {
            try {
                // 1. Update CP Display and Respec on the main tab controls
                const pointsEl = document.getElementById('cryst-points');
                if (pointsEl) {
                    pointsEl.textContent = state.crystalPoints || 0;
                }
                const respecToggle = document.getElementById('cryst-respec-toggle');
                if (respecToggle) {
                    respecToggle.checked = !!state.respecCrystalStudies;
                }

                // 2. Update Preset Slot Statuses and Load buttons
                if (state.crystalPresets) {
                    for (let i = 0; i < 3; i++) {
                        const preset = state.crystalPresets[i];
                        const statusEl = document.getElementById(`cryst-preset-status-${i}`);
                        const loadBtn = document.querySelector(`.cryst-load-preset-btn[data-slot="${i}"]`);
                        if (statusEl) {
                            if (preset && Array.isArray(preset) && preset.length > 0) {
                                statusEl.textContent = `研究数: ${preset.length}`;
                                statusEl.style.color = '#a26bfd';
                                if (loadBtn) loadBtn.disabled = false;
                            } else {
                                statusEl.textContent = "未保存";
                                statusEl.style.color = 'var(--text-dim)';
                                if (loadBtn) loadBtn.disabled = true;
                            }
                        }
                    }
                }

                // 2.5 Render Lattice Summary Card in main subtab (hash-guarded to prevent 30fps innerHTML flicker)
                const summaryContainer = document.getElementById('cryst-lattice-summary-container');
                if (summaryContainer) {
                    const totalStudies = (window.GAME_DATA && GAME_DATA.crystalStudies) ? GAME_DATA.crystalStudies.length : 16;
                    const unlocked = (state.unlockedStudies || []).map(Number);
                    const unlockedCount = unlocked.length;
                    const pct = Math.round((unlockedCount / Math.max(1, totalStudies)) * 100);

                    let spentCP = 0;
                    if (window.GAME_DATA && GAME_DATA.crystalStudies) {
                        unlocked.forEach(id => {
                            const s = GAME_DATA.crystalStudies.find(x => x.id === id);
                            if (s && s.cost) spentCP += s.cost;
                        });
                    }

                    const summaryHash = `${unlockedCount}|${totalStudies}|${spentCP}|${unlocked.join(',')}`;
                    if (summaryHash !== this._lastLatticeSummaryHash || !summaryContainer.innerHTML) {
                        this._lastLatticeSummaryHash = summaryHash;
                        const accent = '#a26bfd';
                        summaryContainer.innerHTML = `
                            <div style="background: linear-gradient(135deg, rgba(162, 107, 253, 0.08), rgba(0,0,0,0.3)); border-radius: 12px; padding: 15px; border: 1px solid rgba(162, 107, 253, 0.3); margin-top: 15px;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
                                    <div>
                                        <h4 style="margin: 0; color: ${accent}; font-size: 0.95rem; display: flex; align-items: center; gap: 6px;">
                                            <span>⚛️ 結晶格子ツリー 進行状況</span>
                                        </h4>
                                        <div style="font-size: 0.75rem; color: var(--text-dim); margin-top: 3px;">習得済み研究: <b>${unlockedCount} / ${totalStudies}</b> (${pct}%) ｜ 投資済みCP: <b>${spentCP} CP</b></div>
                                    </div>
                                    <button id="open-lattice-overlay-summary-btn" class="modern-btn" style="padding: 6px 14px; font-size: 0.85rem; background: rgba(162, 107, 253, 0.25); border: 1px solid ${accent}; color: #fff; cursor: pointer; border-radius: 6px; font-weight: bold; transition: all 0.2s;">
                                        🌐 ツリー全画面展開
                                    </button>
                                </div>
                                <div style="display: flex; flex-wrap: wrap; gap: 6px; max-height: 80px; overflow-y: auto; padding: 4px; background: rgba(0,0,0,0.2); border-radius: 6px;">
                                    ${unlockedCount > 0 ? unlocked.map(id => {
                                        const st = (window.GAME_DATA && GAME_DATA.crystalStudies) ? GAME_DATA.crystalStudies.find(s => s.id === id) : null;
                                        return `<span style="font-size: 0.72rem; padding: 2px 8px; background: rgba(162, 107, 253, 0.2); border: 1px solid rgba(162, 107, 253, 0.4); border-radius: 4px; color: #e0d0ff;">#${id} ${st ? st.name : ''}</span>`;
                                    }).join('') : '<span style="font-size: 0.75rem; color: var(--text-dim); padding: 4px;">研究はまだ習得されていません。ツリーを開いて研究を習得しましょう。</span>'}
                                </div>
                            </div>
                        `;
                        const openBtn = document.getElementById('open-lattice-overlay-summary-btn');
                        if (openBtn) {
                            openBtn.onclick = () => {
                                this.openLatticeOverlay();
                            };
                        }
                    }
                }

                // 3. Optimize: Only render lattice grid if the overlay is visible (active)
                const overlay = document.getElementById('cryst-lattice-overlay');
                const isOverlayVisible = overlay && overlay.style.display !== 'none';
                if (!isOverlayVisible) {
                    this._lastLatticeHash = null; // Clear hash so it forces render upon opening
                    return;
                }

                // 4. Update CP Display and Respec inside the overlay
                const pointsOverlayEl = document.getElementById('cryst-points-overlay');
                if (pointsOverlayEl) {
                    pointsOverlayEl.textContent = state.crystalPoints || 0;
                }
                const respecToggleOverlay = document.getElementById('cryst-respec-toggle-overlay');
                if (respecToggleOverlay) {
                    respecToggleOverlay.checked = !!state.respecCrystalStudies;
                }

                // 5. Check hash of the state
                const currentHash = state.crystalPoints + "_" + JSON.stringify(state.unlockedStudies) + "_" + state.respecCrystalStudies;
                if (currentHash === this._lastLatticeHash) {
                    return;
                }
                this._lastLatticeHash = currentHash;

                const container = document.getElementById('cryst-studies-container');
                if (!container) return;

                this.updateStudiesUI(container);
            } catch (err) {
                console.error("Error in updateLatticeUI:", err);
            }
        },

        updateStudiesUI: function(container) {
            try {
                // 最大行・列数を動的に算出し、コンテナのCSS Gridテンプレートを可変にする
                const maxRow = Math.max(...GAME_DATA.crystalStudies.map(s => s.row || 1));
                const maxCol = Math.max(...GAME_DATA.crystalStudies.map(s => s.col || 1));

                container.style.display = 'grid';
                container.style.gridTemplateRows = `repeat(${maxRow}, auto)`;
                container.style.gridTemplateColumns = `repeat(${maxCol}, 1fr)`;
                container.style.position = 'relative';
                container.style.gap = '35px 15px'; // 行間に十分な隙間を空けて接続線を描画しやすくする

                let html = '';
                GAME_DATA.crystalStudies.forEach(study => {
                    const isUnlocked = state.unlockedStudies.includes(study.id);
                    const isExcluded = study.excl && study.excl.some(eId => state.unlockedStudies.includes(eId));
                    // 重ね合わせ(81)がアンロックされている場合は排他チェックをバイパスする
                    const hasStudy81 = state.unlockedStudies.includes(81);
                    const isLocked = study.req && study.req.length > 0 && !study.req.some(rId => state.unlockedStudies.includes(rId));
                    const canAfford = state.crystalPoints >= study.cost;
                    const isVerLocked = !!study.isLockedForVer17;

                    // 各カードに論理行・論理列の配置スタイルを適用、接続線用のz-indexも指定
                    let cardStyle = `padding: 15px; border-radius: 6px; display: flex; flex-direction: column; justify-content: space-between; min-height: 160px; transition: all 0.2s; position: relative; z-index: 2; grid-row: ${study.row}; grid-column: ${study.col};`;
                    let btnHTML = "";

                    if (isVerLocked) {
                        cardStyle += " background: rgba(0, 0, 0, 0.6); border: 1px solid #222; opacity: 0.5; filter: grayscale(1);";
                        btnHTML = `<button style="width: 100%; padding: 8px; border: none; border-radius: 4px; background: #111; color: #555; font-weight: bold; cursor: not-allowed;" disabled>🔒 Next Ver Release</button>`;
                    } else if (isUnlocked) {
                        cardStyle += " background: rgba(162, 107, 253, 0.12); border: 2px solid #a26bfd; box-shadow: 0 0 10px rgba(162, 107, 253, 0.2);";
                        btnHTML = `<button style="width: 100%; padding: 8px; border: none; border-radius: 4px; background: #6c3fc6; color: #fff; font-weight: bold; cursor: not-allowed;" disabled>購入済み (Active)</button>`;
                    } else if (!hasStudy81 && isExcluded) {
                        cardStyle += " background: rgba(0, 0, 0, 0.4); border: 1px solid #333; opacity: 0.4;";
                        btnHTML = `<button style="width: 100%; padding: 8px; border: none; border-radius: 4px; background: #222; color: #666; font-weight: bold; cursor: not-allowed;" disabled>選択不可 (Excluded)</button>`;
                    } else if (isLocked) {
                        cardStyle += " background: rgba(0, 0, 0, 0.5); border: 1px dashed #444; opacity: 0.6;";
                        btnHTML = `<button style="width: 100%; padding: 8px; border: none; border-radius: 4px; background: #222; color: #555; font-weight: bold; cursor: not-allowed;" disabled>ロック中 (Locked)</button>`;
                    } else { // Available
                        if (canAfford) {
                            cardStyle += " background: rgba(162, 107, 253, 0.03); border: 2px solid #555;";
                            btnHTML = `<button class="study-buy-btn" data-id="${study.id}" style="width: 100%; padding: 8px; border: none; border-radius: 4px; background: #a26bfd; color: #fff; font-weight: bold; cursor: pointer; transition: background 0.2s;">購入 (${study.cost} CP)</button>`;
                        } else {
                            cardStyle += " background: rgba(0, 0, 0, 0.2); border: 1px solid #444;";
                            btnHTML = `<button style="width: 100%; padding: 8px; border: none; border-radius: 4px; background: #444; color: #aaa; font-weight: bold; cursor: not-allowed;" disabled>CP不足 (${study.cost} CP)</button>`;
                        }
                    }

                    // Requirements name helper
                    let reqText = "";
                    if (study.req && study.req.length > 0) {
                        const reqNames = study.req.map(rId => {
                            const s = GAME_DATA.crystalStudies.find(x => x.id === rId);
                            return s ? s.name : `No.${rId}`;
                        }).join(", ");
                        reqText = `<div style="font-size: 0.75rem; color: var(--text-dim); margin-top: 5px;">前提: ${reqNames}</div>`;
                    }

                    // Exclusions name helper
                    let exclText = "";
                    if (!hasStudy81 && study.excl && study.excl.length > 0) {
                        const exclNames = study.excl.map(eId => {
                            const s = GAME_DATA.crystalStudies.find(x => x.id === eId);
                            return s ? s.name : `No.${eId}`;
                        }).join(", ");
                        exclText = `<div style="font-size: 0.75rem; color: #e74c3c; margin-top: 3px;">排他: ${exclNames}</div>`;
                    }

                    // 解放不可理由・進行ガイダンスの明示
                    let guidanceHTML = "";
                    if (!isUnlocked && !isVerLocked) {
                        if (isExcluded && !hasStudy81) {
                            const exclNames = study.excl.map(eId => {
                                const s = GAME_DATA.crystalStudies.find(x => x.id === eId);
                                return s ? `${s.name}(No.${eId})` : `No.${eId}`;
                            }).join(", ");
                            guidanceHTML = `<div style="font-size: 0.75rem; color: #e74c3c; margin-top: 6px; background: rgba(231,76,60,0.12); border: 1px solid rgba(231,76,60,0.3); padding: 4px 8px; border-radius: 4px;">⚠️ 排他: ${exclNames} を解放済みのため選択不可</div>`;
                        } else if (isLocked) {
                            const reqNames = study.req.map(rId => {
                                const s = GAME_DATA.crystalStudies.find(x => x.id === rId);
                                return s ? `${s.name}(No.${rId})` : `No.${rId}`;
                            }).join(", ");
                            guidanceHTML = `<div style="font-size: 0.75rem; color: #f39c12; margin-top: 6px; background: rgba(243,156,18,0.12); border: 1px solid rgba(243,156,18,0.3); padding: 4px 8px; border-radius: 4px;">🔒 前提: ${reqNames} を先に解放してください</div>`;
                        } else if (!canAfford) {
                            const neededCP = study.cost - (state.crystalPoints || 0);
                            guidanceHTML = `<div style="font-size: 0.75rem; color: #3498db; margin-top: 6px; background: rgba(52,152,219,0.12); border: 1px solid rgba(52,152,219,0.3); padding: 4px 8px; border-radius: 4px;">💡 あと ${neededCP} CP 必要（結晶化リセットでCP獲得）</div>`;
                        }
                    }

                    const isStartNode = study.id === 1;
                    const startBadge = isStartNode ? `<div class="start-study-badge">🚩 スタート地点 (初期研究)</div>` : '';
                    const cardClass = isStartNode ? "study-card start-study-node" : "study-card";

                    html += `
                        <div class="${cardClass}" data-id="${study.id}" style="${cardStyle}">
                            <div>
                                ${startBadge}
                                <div style="font-weight: bold; font-size: 1.05rem; color: #a26bfd; margin-bottom: 5px;">${study.name}</div>
                                <div style="font-size: 0.85rem; color: #eee; line-height: 1.4;">${study.desc}</div>
                                ${reqText}
                                ${exclText}
                                ${guidanceHTML}
                            </div>
                            <div style="margin-top: 15px;">
                                ${btnHTML}
                            </div>
                        </div>
                    `;
                });
                container.innerHTML = html;

                // SVGコンテナを追加（背景に描画するため z-index: 1）
                let svg = document.getElementById('cryst-studies-svg');
                if (!svg) {
                    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                    svg.id = 'cryst-studies-svg';
                    svg.style.position = 'absolute';
                    svg.style.top = '0';
                    svg.style.left = '0';
                    svg.style.width = '100%';
                    svg.style.height = '100%';
                    svg.style.pointerEvents = 'none';
                    svg.style.zIndex = '1';
                }
                container.appendChild(svg);

                // 初回描画時に接続線を引く
                requestAnimationFrame(() => {
                    this.drawLatticeConnections();
                });
            } catch (err) {
                console.error("Error in updateStudiesUI:", err);
            }
        },

        scrollToStudy: function(studyId = 1, smooth = true) {
            const overlay = document.getElementById('cryst-lattice-overlay');
            if (!overlay || overlay.style.display === 'none') return;

            const overlayBody = overlay.querySelector('.cryst-lattice-overlay-body');
            const container = document.getElementById('cryst-studies-container');
            if (!overlayBody || !container) return;

            const card = container.querySelector(`.study-card[data-id="${studyId}"]`);
            if (card) {
                const cardLeft = card.offsetLeft;
                const cardTop = card.offsetTop;
                const cardWidth = card.offsetWidth;
                const bodyWidth = overlayBody.clientWidth;

                // 水平方向: 対象カードが画面水平中央に来るように計算
                const targetScrollLeft = Math.max(0, cardLeft - (bodyWidth / 2) + (cardWidth / 2));
                // 垂直方向: 最上部（行1なら0、それ以外は適度な余白）
                const targetScrollTop = cardTop <= 100 ? 0 : Math.max(0, cardTop - 40);

                if (typeof overlayBody.scrollTo === 'function') {
                    overlayBody.scrollTo({
                        left: targetScrollLeft,
                        top: targetScrollTop,
                        behavior: smooth ? 'smooth' : 'auto'
                    });
                } else {
                    overlayBody.scrollLeft = targetScrollLeft;
                    overlayBody.scrollTop = targetScrollTop;
                }
            }
        },

        openLatticeOverlay: function() {
            const overlay = document.getElementById('cryst-lattice-overlay');
            if (overlay) {
                overlay.style.display = 'flex';
                if (document.body && document.body.classList) {
                    document.body.classList.add('cryst-overlay-active');
                }
                this._lastLatticeHash = null;
                this.updateLatticeUI();
                
                // DOMレイアウト確定後にスタート地点（Study 1）へ自動スクロール
                requestAnimationFrame(() => {
                    setTimeout(() => {
                        this.scrollToStudy(1, false);
                    }, 50);
                });
            }
        },

        closeLatticeOverlay: function() {
            const overlay = document.getElementById('cryst-lattice-overlay');
            if (overlay) {
                overlay.style.display = 'none';
                if (document.body && document.body.classList) {
                    document.body.classList.remove('cryst-overlay-active');
                }
                this.updateLatticeUI();
            }
        },

        drawLatticeConnections: function(retryCount = 0) {
            try {
                const overlay = document.getElementById('cryst-lattice-overlay');
                if (!overlay || overlay.style.display === 'none') return;

            const container = document.getElementById('cryst-studies-container');
            const svg = document.getElementById('cryst-studies-svg');
            if (!container || !svg) return;

            // 前の接続線をクリア
            svg.innerHTML = '';

            const containerRect = container.getBoundingClientRect();
            if (containerRect.width === 0 || containerRect.height === 0) {
                if (retryCount < 5) {
                    requestAnimationFrame(() => {
                        setTimeout(() => {
                            this.drawLatticeConnections(retryCount + 1);
                        }, 50);
                    });
                }
                return;
            }

            // 接続情報の構築 (reqに基づくもの + visualLoopbacksによる逆行フィードバックループ)
            const connections = [];
            GAME_DATA.crystalStudies.forEach(study => {
                if (study.req && study.req.length > 0) {
                    study.req.forEach(pId => {
                        connections.push({ from: pId, to: study.id, isLoopback: false });
                    });
                }
                if (study.visualLoopbacks && study.visualLoopbacks.length > 0) {
                    study.visualLoopbacks.forEach(targetId => {
                        connections.push({ from: study.id, to: targetId, isLoopback: true });
                    });
                }
            });

            // 曲線タイプのマッピングデータベース (docs/lattice_maze_coordinates_v1.7.mdに基づく)
            const curveMap = {
                "4->51": "left-arm", "4->53": "right-arm",
                "61->71": "right-arm", "62->71": "left-arm", "62->72": "right-arm", "63->72": "left-arm",
                "71->81": "right-arm", "72->81": "left-arm", "71->82": "left-arm", "72->83": "right-arm",
                "82->2": "long-loopback", "83->3": "long-loopback",
                "82->91": "right-arm", "81->91": "left-arm", "81->92": "right-arm", "83->92": "left-arm",
                "91->99": "right-arm", "92->99": "left-arm", "99->1": "long-loopback", "1->99": "long-loopback",
                "101->102": "left-arm", "101->103": "right-arm", "102->104": "right-leg", "103->104": "left-leg",
                "102->105": "left-arm", "103->106": "right-arm", "104->105": "left-arm", "104->106": "right-arm",
                "105->107": "left-arm", "107->110": "left-arm", "110->201": "left-leg", "202->203": "right-leg",
                "106->108": "right-arm", "108->111": "right-arm", "111->204": "right-leg", "205->206": "left-leg",
                "107->109": "right-leg", "108->109": "left-leg", "104->109": "straight", "110->112": "right-leg",
                "111->112": "left-leg", "209->210": "left-arm", "209->216": "right-arm", "210->211": "left-leg",
                "211->212": "left-leg", "212->213": "left-leg", "213->214": "left-leg", "214->215": "right-arm",
                "216->217": "right-leg", "217->218": "right-leg", "218->219": "right-leg", "219->220": "right-leg",
                "220->221": "left-arm", "203->102": "long-loopback", "206->103": "long-loopback",
                "224->112": "long-loopback", "215->210": "long-loopback", "221->216": "long-loopback",
                "201->207": "right-leg", "204->207": "left-leg", "202->208": "right-leg", "205->208": "left-leg",
                "211->223": "right-leg", "217->223": "left-leg", "212->224": "right-leg", "218->224": "left-leg"
            };

            connections.forEach(conn => {
                const cardP = container.querySelector(`.study-card[data-id="${conn.from}"]`);
                const cardC = container.querySelector(`.study-card[data-id="${conn.to}"]`);
                if (!cardP || !cardC) return;

                const rP = cardP.getBoundingClientRect();
                const rC = cardC.getBoundingClientRect();

                // カードの中心座標をコンテナ内の相対位置で算出
                const pCenterX = rP.left - containerRect.left + rP.width / 2;
                const pCenterY = rP.top - containerRect.top + rP.height / 2;
                const cCenterX = rC.left - containerRect.left + rC.width / 2;
                const cCenterY = rC.top - containerRect.top + rC.height / 2;

                const dx = cCenterX - pCenterX;
                const dy = cCenterY - pCenterY;

                let x1 = pCenterX, y1 = pCenterY;
                let x2 = cCenterX, y2 = cCenterY;

                const curveType = curveMap[`${conn.from}->${conn.to}`] || "straight";
                const isLoopback = conn.isLoopback || (curveType === "long-loopback");

                // --- 接続点（フチ）の動的計算 (Edge-to-Edge) ---
                if (isLoopback) {
                    y1 = rP.top - containerRect.top; // 上端
                    y2 = rC.bottom - containerRect.top; // 下端
                } else if (Math.abs(dy) > Math.abs(dx)) {
                    // 縦方向
                    if (dy > 0) {
                        y1 = rP.bottom - containerRect.top;
                        y2 = rC.top - containerRect.top;
                    } else {
                        y1 = rP.top - containerRect.top;
                        y2 = rC.bottom - containerRect.top;
                    }
                } else {
                    // 横方向
                    if (dx > 0) {
                        x1 = rP.right - containerRect.left;
                        x2 = rC.left - containerRect.left;
                    } else {
                        x1 = rP.left - containerRect.left;
                        x2 = rC.right - containerRect.left;
                    }
                }

                const isParentUnlocked = state.unlockedStudies.includes(conn.from);
                const isChildUnlocked = state.unlockedStudies.includes(conn.to);

                let strokeColor = '#333';
                let opacity = 0.3;
                let strokeWidth = 1.5;
                let isDashed = isLoopback;

                if (isLoopback) {
                    if (isParentUnlocked) {
                        strokeColor = '#e74c3c'; // アクティブな逆行ループは赤
                        opacity = 0.8;
                        strokeWidth = 2.5;
                    } else {
                        strokeColor = '#442222';
                        opacity = 0.3;
                        strokeWidth = 1.5;
                    }
                } else {
                    if (isParentUnlocked && isChildUnlocked) {
                        strokeColor = '#a26bfd'; // 両方有効なら明るい紫
                        opacity = 1.0;
                        strokeWidth = 3.0;
                    } else if (isParentUnlocked) {
                        strokeColor = '#6c3fc6'; // 片方（親）のみ有効
                        opacity = 0.6;
                        strokeWidth = 2.0;
                    } else {
                        strokeColor = '#222';
                        opacity = 0.3;
                        strokeWidth = 1.5;
                    }
                }

                const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');

                if (curveType === "left-arm") {
                    // 左腕: 左に大きく膨らむ二次ベジェ (オフセット約250px)
                    const ctrlX = Math.min(x1, x2) - 250;
                    const ctrlY = (y1 + y2) / 2;
                    pathEl.setAttribute('d', `M ${x1} ${y1} Q ${ctrlX} ${ctrlY} ${x2} ${y2}`);
                } else if (curveType === "right-arm") {
                    // 右腕: 右に大きく膨らむ二次ベジェ (オフセット約250px)
                    const ctrlX = Math.max(x1, x2) + 250;
                    const ctrlY = (y1 + y2) / 2;
                    pathEl.setAttribute('d', `M ${x1} ${y1} Q ${ctrlX} ${ctrlY} ${x2} ${y2}`);
                } else if (curveType === "left-leg") {
                    // 左脚: 左下に膨らむ曲線
                    const ctrlX = x1 - 150;
                    const ctrlY = y2 - 80;
                    pathEl.setAttribute('d', `M ${x1} ${y1} Q ${ctrlX} ${ctrlY} ${x2} ${y2}`);
                } else if (curveType === "right-leg") {
                    // 右脚: 右下に膨らむ曲線
                    const ctrlX = x1 + 150;
                    const ctrlY = y2 - 80;
                    pathEl.setAttribute('d', `M ${x1} ${y1} Q ${ctrlX} ${ctrlY} ${x2} ${y2}`);
                } else if (isLoopback) {
                    // 長距離ループバック: 画面の左右外周を大きく迂回
                    let ctrlX;
                    if ((conn.from === 99 && conn.to === 1) || (conn.from === 1 && conn.to === 99)) {
                        ctrlX = containerRect.width - 50;
                    } else {
                        const isLeft = x1 < containerRect.width / 2;
                        ctrlX = isLeft ? 50 : containerRect.width - 50;
                    }
                    const ctrlY = (y1 + y2) / 2;
                    pathEl.setAttribute('d', `M ${x1} ${y1} Q ${ctrlX} ${ctrlY} ${x2} ${y2}`);
                } else {
                    // 直線
                    pathEl.setAttribute('d', `M ${x1} ${y1} L ${x2} ${y2}`);
                }

                pathEl.setAttribute('id', `path-${conn.from}-${conn.to}`);
                pathEl.setAttribute('class', 'connector-path');
                pathEl.setAttribute('stroke', strokeColor);
                pathEl.setAttribute('stroke-width', strokeWidth);
                pathEl.setAttribute('fill', 'none');
                pathEl.setAttribute('opacity', opacity);
                if (isDashed) {
                    pathEl.setAttribute('stroke-dasharray', '6,4');
                }

                svg.appendChild(pathEl);
            });
            } catch (err) {
                console.error("Error in drawLatticeConnections:", err);
            }
        },

        highlightLatticeConnections: function(nodeId, enable) {
            const container = document.getElementById('cryst-studies-container');
            if (!container) return;

            // コネクションの全リストを drawLatticeConnections と同様に構築
            const connections = [];
            GAME_DATA.crystalStudies.forEach(study => {
                if (study.req && study.req.length > 0) {
                    study.req.forEach(pId => {
                        connections.push({ from: pId, to: study.id });
                    });
                }
                if (study.visualLoopbacks && study.visualLoopbacks.length > 0) {
                    study.visualLoopbacks.forEach(targetId => {
                        connections.push({ from: study.id, to: targetId });
                    });
                }
            });

            connections.forEach(conn => {
                if (conn.from === nodeId || conn.to === nodeId) {
                    const path = document.getElementById(`path-${conn.from}-${conn.to}`);
                    if (path) {
                        if (enable) {
                            path.classList.add('highlighted');
                        } else {
                            path.classList.remove('highlighted');
                        }
                    }
                }
            });
        },

        updateTrialsUI: function() {
            // 進捗バー以外の要素（試練リストやアクティブ試練）が変化した時のみ再描画
            const currentHash = (state.activeCrystalTrial || "null") + "_" + JSON.stringify(state.trialLevels || {});
            if (currentHash === this._lastTrialsHash) return;
            this._lastTrialsHash = currentHash;

            const listContainer = document.getElementById('cryst-trials-list');
            const activeNameEl = document.getElementById('cryst-active-trial-name');
            const activeDescEl = document.getElementById('cryst-active-trial-desc');
            const giveupBtn = document.getElementById('cryst-giveup-trial-btn');
            const activeCard = document.getElementById('cryst-active-trial-card');

            if (!listContainer || !activeNameEl || !activeDescEl || !giveupBtn || !activeCard) return;

            // 1. Update Active Trial Status
            const activeId = state.activeCrystalTrial;
            if (activeId) {
                const trial = GAME_DATA.crystalTrials.find(t => t.id === activeId);
                activeNameEl.textContent = `挑戦中: ${trial.name}`;
                activeDescEl.style.display = 'block';
                activeDescEl.textContent = `${trial.desc} (目標: 1.00e${trial.goalLog.toLocaleString()} 錆)`;
                giveupBtn.style.display = 'block';
                activeCard.style.background = 'rgba(192, 57, 43, 0.1)';
                activeCard.style.borderColor = 'rgba(192, 57, 43, 0.4)';
            } else {
                activeNameEl.textContent = "アクティブな試練はありません";
                activeDescEl.style.display = 'none';
                giveupBtn.style.display = 'none';
                activeCard.style.background = 'rgba(162, 107, 253, 0.05)';
                activeCard.style.borderColor = 'rgba(162, 107, 253, 0.2)';
            }

            // 2. Render List of Trials
            let html = '';
            GAME_DATA.crystalTrials.forEach(trial => {
                const cleared = state.trialLevels && state.trialLevels[trial.id] >= 1;
                const isActive = activeId === trial.id;
                
                let statusText = cleared 
                    ? '<span style="color: #2ecc71; font-weight: bold;">[ クリア済み ]</span>' 
                    : '<span style="color: var(--text-dim); font-weight: bold;">[ 未クリア ]</span>';
                
                let btnHTML = "";
                let progressHTML = "";

                if (isActive) {
                    statusText = '<span style="color: #e74c3c; font-weight: bold;">[ 挑戦中 ]</span>';
                    btnHTML = `<button style="width: 100%; padding: 8px; border: none; border-radius: 4px; background: #c0392b; color: #fff; font-weight: bold; cursor: not-allowed;" disabled>挑戦中</button>`;
                    
                    // Show progress bar
                    const progressVal = Decimal.fromValue_noAlloc(state.pointsLog).div(trial.goalLog).mul(100).min(100).max(0).toNumber();
                    progressHTML = `
                        <div id="cryst-trial-progress-container" style="margin-top: 12px;">
                            <div style="display: flex; justify-content: space-between; font-size: 0.75rem; margin-bottom: 4px; color: var(--text-dim);">
                                <span id="cryst-trial-progress-text">進捗: e${Math.max(0, Math.floor(state.pointsLog.toNumber())).toLocaleString()} / e${trial.goalLog.toLocaleString()}</span>
                                <span id="cryst-trial-progress-pct">${progressVal.toFixed(1)}%</span>
                            </div>
                            <div style="width: 100%; height: 8px; background: rgba(255,255,255,0.05); border-radius: 4px; overflow: hidden; border: 1px solid rgba(255,255,255,0.1);">
                                <div id="cryst-trial-progress-bar" style="width: ${progressVal}%; height: 100%; background: #e74c3c; box-shadow: 0 0 8px rgba(231, 76, 60, 0.5);"></div>
                            </div>
                        </div>
                    `;
                } else if (activeId) {
                    btnHTML = `<button style="width: 100%; padding: 8px; border: none; border-radius: 4px; background: #333; color: #666; font-weight: bold; cursor: not-allowed;" disabled>他の試練に挑戦中</button>`;
                } else {
                    btnHTML = `<button class="trial-start-btn" data-id="${trial.id}" style="width: 100%; padding: 8px; border: none; border-radius: 4px; background: #a26bfd; color: #fff; font-weight: bold; cursor: pointer; transition: background 0.2s;">挑戦開始</button>`;
                }

                const envInfo = trial.envConstraint ? `<div style="font-size: 0.8rem; color: #3498db; margin-bottom: 3px;">🌡️ <b>環境強制:</b> ${trial.envConstraint}</div>` : '';
                const dimInfo = trial.dimConstraint ? `<div style="font-size: 0.8rem; color: #e67e22; margin-bottom: 3px;">⚙️ <b>次元制限:</b> ${trial.dimConstraint}</div>` : '';
                const imInfo = trial.disabledIMs ? `<div style="font-size: 0.8rem; color: #e74c3c; margin-bottom: 3px;">🚫 <b>無効化IM:</b> ${trial.disabledIMs}</div>` : '';
                const weakInfo = trial.weakness ? `<div style="font-size: 0.8rem; color: #95a5a6; margin-bottom: 3px;">📉 <b>弱体化:</b> ${trial.weakness}</div>` : '';
                const passReward = trial.passiveReward ? `<div style="font-size: 0.8rem; color: #f1c40f; margin-bottom: 3px;">✨ <b>恒久報酬:</b> ${trial.passiveReward}</div>` : '';

                html += `
                    <div style="background: rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.1); border-radius: 6px; padding: 15px; display: flex; flex-direction: column; justify-content: space-between; min-height: 240px;">
                        <div>
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                                <span style="font-weight: bold; font-size: 1.1rem; color: #a26bfd;">⚔️ ${trial.name}</span>
                                ${statusText}
                            </div>
                            <div style="font-size: 0.9rem; color: #ccc; margin-bottom: 10px; line-height: 1.4;">${trial.desc}</div>
                            <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 4px; padding: 8px; margin-bottom: 10px;">
                                ${envInfo}
                                ${dimInfo}
                                ${imInfo}
                                ${weakInfo}
                                <div style="font-size: 0.8rem; color: #e74c3c; margin-top: 4px; font-weight: bold;">🎯 目標: 1.00e${trial.goalLog.toLocaleString()} 錆</div>
                                <div style="font-size: 0.8rem; color: #2ecc71; margin-top: 2px; font-weight: bold;">🎁 最大結晶質量Cap: +${trial.capBonus.toLocaleString()}g</div>
                                ${passReward}
                            </div>
                            ${progressHTML}
                        </div>
                        <div style="margin-top: 10px;">
                            ${btnHTML}
                        </div>
                    </div>
                `;
            });
            listContainer.innerHTML = html;
        },

        updateTrialProgressOnly: function() {
            this.updateActiveCrystalTrialBar();
            const activeId = state.activeCrystalTrial;
            if (!activeId) return;
            const trial = GAME_DATA.crystalTrials.find(t => t.id === activeId);
            if (!trial) return;

            const progressVal = Decimal.fromValue_noAlloc(state.pointsLog).div(trial.goalLog).mul(100).min(100).max(0).toNumber();
            
            const textEl = document.getElementById('cryst-trial-progress-text');
            if (textEl) {
                textEl.textContent = `進捗: e${Math.max(0, Math.floor(state.pointsLog.toNumber())).toLocaleString()} / e${trial.goalLog.toLocaleString()}`;
            }
            const pctEl = document.getElementById('cryst-trial-progress-pct');
            if (pctEl) {
                pctEl.textContent = `${progressVal.toFixed(1)}%`;
            }
            const barEl = document.getElementById('cryst-trial-progress-bar');
            if (barEl) {
                barEl.style.width = `${progressVal}%`;
            }
        },

        updateActiveCrystalTrialBar: function() {
            const bar = document.getElementById('active-crystal-trial-bar');
            if (!bar) return;
            const activeId = state.activeCrystalTrial;
            if (!activeId) {
                bar.style.display = 'none';
                return;
            }
            const trial = GAME_DATA.crystalTrials.find(t => t.id === activeId);
            if (!trial) {
                bar.style.display = 'none';
                return;
            }
            bar.style.display = 'flex';
            bar.style.justifyContent = 'space-between';
            bar.style.alignItems = 'center';
            const titleEl = document.getElementById('active-crystal-trial-title');
            if (titleEl) {
                const curPts = state.pointsLog ? (typeof state.pointsLog.toNumber === 'function' ? state.pointsLog.toNumber() : Number(state.pointsLog)) : 0;
                titleEl.textContent = `🚨 結晶化試練進行中: ${trial.name} (現在: e${Math.max(0, Math.floor(curPts)).toLocaleString()} / 目標: e${trial.goalLog.toLocaleString()})`;
            }
        },

        setupCrystEventListeners: function() {
            const addEv = (el, type, fn) => { if (el) el.addEventListener(type, fn); };
            const self = this;

            // ウィンドウサイズ変更時にSVGの接続線を再描画する
            window.addEventListener('resize', () => {
                if (typeof self.drawLatticeConnections === 'function') {
                    self.drawLatticeConnections();
                }
            });

            // Helper: Study Buy handling with rich failure toasts
            const handleStudyBuy = (studyId) => {
                if (!studyId || !window.Action || typeof Action.buyStudy !== 'function') return;
                const study = (window.GAME_DATA && GAME_DATA.crystalStudies) ? GAME_DATA.crystalStudies.find(s => s.id === studyId) : null;
                const success = Action.buyStudy(studyId);
                if (success) {
                    if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                    self.update(true);
                    if (window.uiManager && typeof window.uiManager.showToast === 'function' && study) {
                        window.uiManager.showToast({
                            name: `🔬 研究解放: ${study.name}`,
                            icon: '🔬',
                            desc: study.desc,
                            effect: study.effect
                        });
                    }
                } else {
                    if (window.uiManager && typeof window.uiManager.showToast === 'function' && study) {
                        const unlocked = state.unlockedStudies || [];
                        if (unlocked.includes(studyId)) {
                            window.uiManager.showToast({
                                name: '⚠️ 習得済み',
                                icon: '⚠️',
                                desc: 'この研究は既に解放されています。',
                                tier: 'warning'
                            });
                        } else if (study.isLockedForVer17) {
                            window.uiManager.showToast({
                                name: '🔒 未実装',
                                icon: '🔒',
                                desc: 'この研究は次期バージョン（v0.2.0以降）で解放予定です。',
                                tier: 'warning'
                            });
                        } else if (study.excl && study.excl.some(eId => unlocked.includes(eId))) {
                            window.uiManager.showToast({
                                name: '⛔ 排他制限',
                                icon: '⛔',
                                desc: '相反する系統の研究を既に解放しているため、選択できません。',
                                tier: 'warning'
                            });
                        } else if (study.req && study.req.length > 0 && !study.req.some(rId => unlocked.includes(rId))) {
                            window.uiManager.showToast({
                                name: '🔒 前提条件未達成',
                                icon: '🔒',
                                desc: '前提となる研究が解放されていません。ツリーの接続元を先に解放してください。',
                                tier: 'warning'
                            });
                        } else if ((state.crystalPoints || 0) < study.cost) {
                            window.uiManager.showToast({
                                name: '💎 結晶点 (CP) 不足',
                                icon: '💎',
                                desc: `解放には ${study.cost} CP 必要です。（現在所持: ${state.crystalPoints || 0} CP）`,
                                tier: 'warning'
                            });
                        } else {
                            window.uiManager.showToast({
                                name: '⚠️ 解放不可',
                                icon: '⚠️',
                                desc: '研究の解放条件を満たしていません。',
                                tier: 'warning'
                            });
                        }
                    }
                }
            };

            // Helper: Execute preset loading with or without prior respec
            const executePresetLoad = (slotIdx, respecFirst) => {
                if (window.Action && typeof Action.loadCrystalPreset === 'function') {
                    const res = Action.loadCrystalPreset(slotIdx, respecFirst);
                    if (window.SoundManager && typeof SoundManager.play === 'function') {
                        SoundManager.play('click');
                    }
                    self.update(true);

                    if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                        if (!res || res.reason === 'empty_preset') {
                            window.uiManager.showToast({
                                name: '⚠️ 読込不可',
                                icon: '⚠️',
                                desc: '指定されたスロットには研究ツリーが保存されていません。',
                                tier: 'warning'
                            });
                        } else if (res.boughtCount > 0 && res.failCount === 0) {
                            const respecMsg = res.respecFirst ? ` (CP ${res.refundedCP || 0} 返金後)` : '';
                            window.uiManager.showToast({
                                name: '📥 プリセット読込完了',
                                icon: '✅',
                                desc: `プリセットの研究を適用しました${respecMsg}（${res.boughtCount}個解放）。`
                            });
                        } else if (res.boughtCount > 0 && res.failCount > 0) {
                            window.uiManager.showToast({
                                name: '📥 プリセット一部適用',
                                icon: '⚠️',
                                desc: `${res.boughtCount}個の研究を適用しました。CP不足等のため ${res.failCount}個は未解放です。`,
                                tier: 'warning'
                            });
                        } else if (res.alreadyCount === res.total) {
                            window.uiManager.showToast({
                                name: 'ℹ️ 適用済み',
                                icon: 'ℹ️',
                                desc: '保存されている研究は、すべて解放済みです。'
                            });
                        } else if (res.failCount > 0 && res.boughtCount === 0) {
                            window.uiManager.showToast({
                                name: '⚠️ CP不足',
                                icon: '💎',
                                desc: `CPが不足しているため、プリセットの研究を解放できませんでした（未解放: ${res.failCount}個）。`,
                                tier: 'warning'
                            });
                        }
                    }
                }
            };

            // Helper: Preset Load handling with informative feedback and mode selection modal
            const handlePresetLoad = (slotIdx) => {
                const preset = state.crystalPresets && state.crystalPresets[slotIdx];
                if (!preset || !Array.isArray(preset) || preset.length === 0) {
                    if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                        window.uiManager.showToast({
                            name: '⚠️ 読込不可',
                            icon: '⚠️',
                            desc: '指定されたスロットには研究ツリーが保存されていません。',
                            tier: 'warning'
                        });
                    }
                    return;
                }

                // 現在解放中の研究が存在する場合は確認モーダルを表示、なければ直接差分ロード
                const currentCount = (state.unlockedStudies || []).length;
                const modal = document.getElementById('modal-preset-load-confirm');
                if (currentCount > 0 && modal) {
                    modal.style.display = 'flex';
                    const descEl = document.getElementById('modal-preset-load-desc');
                    if (descEl) {
                        descEl.innerHTML = `スロット ${slotIdx + 1} の研究プリセット（${preset.length}個）を読み込みます。<br>現在、<b>${currentCount}個</b> の研究が解放されています。適用方法を選択してください：`;
                    }
                    const cancelBtn = document.getElementById('modal-preset-cancel-btn');
                    const diffBtn = document.getElementById('modal-preset-diff-btn');
                    const respecBtn = document.getElementById('modal-preset-respec-btn');

                    const cleanup = () => {
                        modal.style.display = 'none';
                        modal.onclick = null;
                        if (cancelBtn) cancelBtn.onclick = null;
                        if (diffBtn) diffBtn.onclick = null;
                        if (respecBtn) respecBtn.onclick = null;
                    };

                    modal.onclick = (e) => {
                        if (e.target === modal) cleanup();
                    };
                    if (cancelBtn) cancelBtn.onclick = () => cleanup();
                    if (diffBtn) diffBtn.onclick = () => {
                        cleanup();
                        executePresetLoad(slotIdx, false);
                    };
                    if (respecBtn) respecBtn.onclick = () => {
                        cleanup();
                        executePresetLoad(slotIdx, true);
                    };
                } else {
                    executePresetLoad(slotIdx, false);
                }
            };

            // Helper: Preset Save handling
            const handlePresetSave = (slotIdx) => {
                if (window.Action && typeof Action.saveCrystalPreset === 'function') {
                    const success = Action.saveCrystalPreset(slotIdx);
                    if (success) {
                        if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                        self.update(true);
                        if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                            const count = (state.unlockedStudies || []).length;
                            window.uiManager.showToast({
                                name: `💾 スロット ${slotIdx + 1} に保存`,
                                icon: '💾',
                                desc: `現在の研究構成（${count}個）をプリセットに保存しました。`
                            });
                        }
                    }
                }
            };

            // Sculpture Gallery click delegation
            const galleryTab = document.getElementById('cryst-subtab-gallery');
            addEv(galleryTab, 'click', (e) => {
                const target = e.target;
                if (!target) return;
                
                // Craft button
                const craftBtn = typeof target.closest === 'function' ? target.closest('.gallery-craft-btn') : (target.classList && target.classList.contains('gallery-craft-btn') ? target : null);
                if (craftBtn) {
                    const id = craftBtn.getAttribute('data-id');
                    if (window.Action && typeof Action.craftSculpture === 'function') {
                        const success = Action.craftSculpture(id);
                        if (success) {
                            if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                            self._lastGalleryCatalogStructHash = null;
                            self.update(true);
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                const sc = (window.GAME_DATA && GAME_DATA.sculptures) ? GAME_DATA.sculptures.find(s => s.id === id) : null;
                                window.uiManager.showToast({
                                    name: `🎨 彫刻完成: ${sc ? sc.name : id}`,
                                    icon: '🗿',
                                    desc: sc ? sc.desc : '新たな彫刻をクラフトしました！',
                                    effect: sc ? (sc.effectDesc || sc.desc || '') : ''
                                });
                            }
                        } else {
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: '⚠️ クラフト不可',
                                    icon: '⚠️',
                                    desc: '結晶素材が不足しているか、既に作成済みです。',
                                    tier: 'warning'
                                });
                            }
                        }
                    }
                    return;
                }

                // Exhibit button
                const exhibitBtn = typeof target.closest === 'function' ? target.closest('.gallery-exhibit-btn') : (target.classList && target.classList.contains('gallery-exhibit-btn') ? target : null);
                if (exhibitBtn) {
                    const id = exhibitBtn.getAttribute('data-id');
                    if (window.Action && typeof Action.exhibitSculpture === 'function') {
                        const isAlreadyExhibited = state.exhibitionSlots && state.exhibitionSlots.includes(id);
                        const hasEmptySlot = state.exhibitionSlots && state.exhibitionSlots.includes(null);
                        
                        if (isAlreadyExhibited) {
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: '⚠️ 展示中',
                                    icon: '⚠️',
                                    desc: 'この彫刻はすでに展示台に設置されています。',
                                    tier: 'warning'
                                });
                            }
                            return;
                        }
                        if (!hasEmptySlot) {
                            if (typeof self.openSculptureReplaceModal === 'function') {
                                self.openSculptureReplaceModal(id);
                            } else if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: '⚠️ 展示スロット満杯',
                                    icon: '⚠️',
                                    desc: '展示スロットに空きがありません。台座から降ろしてから展示してください。',
                                    tier: 'warning'
                                });
                            }
                            return;
                        }

                        const success = Action.exhibitSculpture(id);
                        if (success) {
                            if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                            self._lastGalleryCatalogStructHash = null;
                            self.update(true);
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                const sc = (window.GAME_DATA && GAME_DATA.sculptures) ? GAME_DATA.sculptures.find(s => s.id === id) : null;
                                window.uiManager.showToast({
                                    name: `🏛️ 展示開始: ${sc ? sc.name : id}`,
                                    icon: '🏛️',
                                    desc: '彫刻を台座に展示し、効果が発動しました！',
                                    effect: sc ? (sc.effectDesc || sc.desc || '') : ''
                                });
                            }
                        } else {
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: '⚠️ 展示失敗',
                                    icon: '⚠️',
                                    desc: '展示スロットに空きがないか、条件を満たしていません。',
                                    tier: 'warning'
                                });
                            }
                        }
                    }
                    return;
                }

                // Remove button
                const removeBtn = target.closest('.gallery-remove-btn');
                if (removeBtn) {
                    const idx = parseInt(removeBtn.getAttribute('data-slot-idx'));
                    if (window.Action && typeof Action.removeSculpture === 'function') {
                        const success = Action.removeSculpture(idx);
                        if (success) {
                            if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                            self.update(true);
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: '📦 展示解除',
                                    icon: '📦',
                                    desc: `スロット ${idx + 1} の彫刻を台座から降ろしました。`
                                });
                            }
                        }
                    }
                    return;
                }

                // Material Polish button
                const polishBtn = target.closest('.gallery-polish-btn');
                if (polishBtn) {
                    const id = polishBtn.getAttribute('data-id');
                    if (window.Action && typeof Action.polishSculptureWithMaterial === 'function') {
                        const success = Action.polishSculptureWithMaterial(id);
                        if (success) {
                            if (window.SoundManager) SoundManager.play('click');
                            self.update(true);
                        }
                    }
                    return;
                }

                // Powder Polish button
                const powderBtn = target.closest('.gallery-powder-btn');
                if (powderBtn) {
                    const id = powderBtn.getAttribute('data-id');
                    if (window.Action && typeof Action.polishSculptureWithPowder === 'function') {
                        const success = Action.polishSculptureWithPowder(id);
                        if (success) {
                            if (window.SoundManager) SoundManager.play('click');
                            self.update(true);
                        }
                    }
                    return;
                }

                // Manual Care button
                const manualBtn = target.closest('.gallery-manual-btn');
                if (manualBtn) {
                    const id = manualBtn.getAttribute('data-id');
                    if (window.Action && typeof Action.manualPolishClick === 'function') {
                        const success = Action.manualPolishClick(id);
                        if (success) {
                            if (window.SoundManager) SoundManager.play('click');
                            self.update(true);
                        }
                    }
                    return;
                }
            });

            // Sculpture Gallery Drag & Drop Exhibition (QoL #16)
            addEv(galleryTab, 'dragstart', (e) => {
                const dragEl = e.target && typeof e.target.closest === 'function'
                    ? e.target.closest('[draggable="true"][data-sculpture-id]')
                    : null;
                if (!dragEl) return;
                const sculptureId = dragEl.getAttribute('data-sculpture-id');
                if (!sculptureId) return;
                const fromSlotAttr = dragEl.getAttribute('data-slot-idx');
                const fromSlot = (fromSlotAttr !== null && fromSlotAttr !== '') ? parseInt(fromSlotAttr, 10) : null;
                isDraggingSculpture = true;
                dragEl.classList.add('dragging');
                if (e.dataTransfer) {
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', JSON.stringify({ sculptureId, fromSlot }));
                }
            });

            addEv(galleryTab, 'dragend', () => {
                isDraggingSculpture = false;
                if (galleryTab) {
                    galleryTab.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
                    galleryTab.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
                }
                if (typeof self.updateGalleryUI === 'function') self.updateGalleryUI();
            });

            addEv(galleryTab, 'dragover', (e) => {
                const pedestal = e.target && typeof e.target.closest === 'function'
                    ? e.target.closest('.gallery-pedestal-card[data-slot-idx]')
                    : null;
                if (!pedestal) return;
                e.preventDefault();
                if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
                if (!pedestal.classList.contains('drag-over')) {
                    if (galleryTab) {
                        galleryTab.querySelectorAll('.gallery-pedestal-card.drag-over').forEach(el => {
                            if (el !== pedestal) el.classList.remove('drag-over');
                        });
                    }
                    pedestal.classList.add('drag-over');
                }
            });

            addEv(galleryTab, 'dragleave', (e) => {
                const pedestal = e.target && typeof e.target.closest === 'function'
                    ? e.target.closest('.gallery-pedestal-card[data-slot-idx]')
                    : null;
                if (!pedestal) return;
                if (e.relatedTarget && pedestal.contains(e.relatedTarget)) return;
                pedestal.classList.remove('drag-over');
            });

            addEv(galleryTab, 'drop', (e) => {
                const pedestal = e.target && typeof e.target.closest === 'function'
                    ? e.target.closest('.gallery-pedestal-card[data-slot-idx]')
                    : null;
                if (!pedestal) return;
                e.preventDefault();
                pedestal.classList.remove('drag-over');
                isDraggingSculpture = false;

                const targetSlotIdx = parseInt(pedestal.getAttribute('data-slot-idx'), 10);
                if (!Number.isInteger(targetSlotIdx) || !Array.isArray(state.exhibitionSlots) || targetSlotIdx < 0 || targetSlotIdx >= state.exhibitionSlots.length) {
                    if (typeof self.updateGalleryUI === 'function') self.updateGalleryUI();
                    return;
                }

                let sculptureId = null;
                let fromSlot = null;
                const raw = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
                if (raw) {
                    try {
                        const parsed = JSON.parse(raw);
                        if (parsed && typeof parsed === 'object') {
                            sculptureId = parsed.sculptureId || null;
                            fromSlot = Number.isInteger(parsed.fromSlot) ? parsed.fromSlot : null;
                        } else if (typeof parsed === 'string') {
                            sculptureId = parsed;
                        }
                    } catch (_) {
                        sculptureId = raw;
                    }
                }

                if (Number.isInteger(fromSlot) && fromSlot >= 0 && fromSlot < state.exhibitionSlots.length) {
                    // Slot <-> Slot swap
                    if (fromSlot !== targetSlotIdx) {
                        const tmp = state.exhibitionSlots[targetSlotIdx];
                        state.exhibitionSlots[targetSlotIdx] = state.exhibitionSlots[fromSlot];
                        state.exhibitionSlots[fromSlot] = tmp;
                        if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                        if (typeof saveGame === 'function') saveGame();
                        if (typeof self.update === 'function') self.update(true);
                    }
                } else if (sculptureId && window.Action && typeof Action.exhibitSculpture === 'function') {
                    // Catalog -> Slot exhibit or replace
                    const success = Action.exhibitSculpture(sculptureId, targetSlotIdx);
                    if (success) {
                        if (window.SoundManager && typeof SoundManager.play === 'function') SoundManager.play('click');
                        if (typeof self.update === 'function') self.update(true);
                        if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                            const sc = (window.GAME_DATA && GAME_DATA.sculptures) ? GAME_DATA.sculptures.find(s => s.id === sculptureId) : null;
                            window.uiManager.showToast({
                                name: `🏛️ 展示開始: ${sc ? sc.name : sculptureId}`,
                                icon: '🏛️',
                                desc: `台座 #${targetSlotIdx + 1} に展示し、効果が発動しました！`,
                                effect: sc ? (sc.effectDesc || sc.desc || '') : ''
                            });
                        }
                    }
                }

                if (galleryTab) {
                    galleryTab.querySelectorAll('.dragging').forEach(el => el.classList.remove('dragging'));
                    galleryTab.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
                }
                if (typeof self.updateGalleryUI === 'function') self.updateGalleryUI();
            });

            // Subtab: Lattice (Crystal Tree tab events)
            const latticeTab = document.getElementById('cryst-subtab-lattice');
            if (latticeTab) {
                addEv(latticeTab, 'click', (e) => {
                    const buyBtn = e.target.closest('.study-buy-btn');
                    if (buyBtn) {
                        const studyId = parseInt(buyBtn.getAttribute('data-id'));
                        handleStudyBuy(studyId);
                        return;
                    }

                    const saveBtn = e.target.closest('.cryst-save-preset-btn');
                    if (saveBtn) {
                        const slotIdx = parseInt(saveBtn.getAttribute('data-slot'));
                        handlePresetSave(slotIdx);
                        return;
                    }

                    const loadBtn = e.target.closest('.cryst-load-preset-btn');
                    if (loadBtn) {
                        const slotIdx = parseInt(loadBtn.getAttribute('data-slot'));
                        handlePresetLoad(slotIdx);
                        return;
                    }
                });

                // Crystal Studies hover/highlight delegation on lattice tab
                addEv(latticeTab, 'mouseover', (e) => {
                    const card = e.target.closest('.study-card');
                    if (!card) return;
                    const studyId = parseInt(card.getAttribute('data-id'));
                    self.highlightLatticeConnections(studyId, true);
                });
                addEv(latticeTab, 'mouseout', (e) => {
                    const card = e.target.closest('.study-card');
                    if (!card) return;
                    const studyId = parseInt(card.getAttribute('data-id'));
                    self.highlightLatticeConnections(studyId, false);
                });
            }

            // Crystal Studies Overlay event delegation (Fullscreen overlay)
            const latticeOverlay = document.getElementById('cryst-lattice-overlay');
            if (latticeOverlay) {
                addEv(latticeOverlay, 'click', (e) => {
                    const buyBtn = e.target.closest('.study-buy-btn');
                    if (buyBtn) {
                        const studyId = parseInt(buyBtn.getAttribute('data-id'));
                        handleStudyBuy(studyId);
                        return;
                    }
                });

                addEv(latticeOverlay, 'mouseover', (e) => {
                    const card = e.target.closest('.study-card');
                    if (!card) return;
                    const studyId = parseInt(card.getAttribute('data-id'));
                    self.highlightLatticeConnections(studyId, true);
                });
                addEv(latticeOverlay, 'mouseout', (e) => {
                    const card = e.target.closest('.study-card');
                    if (!card) return;
                    const studyId = parseInt(card.getAttribute('data-id'));
                    self.highlightLatticeConnections(studyId, false);
                });
            }

            // Crystal Trials click delegation
            const trialsTab = document.getElementById('cryst-subtab-trials');
            addEv(trialsTab, 'click', (e) => {
                const btn = e.target.closest('.trial-start-btn');
                if (!btn) return;
                const id = parseInt(btn.getAttribute('data-id'));
                const trial = GAME_DATA.crystalTrials.find(t => t.id === id);
                if (trial && confirm(`${trial.name} を開始しますか？\n無限リセット（Big Crunch相当）が行われます。`)) {
                    if (window.Action && typeof Action.startTrial === 'function') {
                        const success = Action.startTrial(id);
                        if (success) {
                            if (window.SoundManager) SoundManager.play('click');
                            self.update(true);
                        }
                    }
                }
            });

            // Give up button click (Trials Subtab)
            addEv(document.getElementById('cryst-giveup-trial-btn'), 'click', () => {
                if (window.SoundManager) SoundManager.play('click');
                if (confirm('試練への挑戦をあきらめて、無限リセット（Big Crunch相当）を行いますか？')) {
                    if (window.Action && typeof Action.exitTrial === 'function') {
                        const success = Action.exitTrial();
                        if (success) {
                            self.update(true);
                        }
                    }
                }
            });

            // Active Trial Bar Exit button (Persistent top bar)
            addEv(document.getElementById('btn-exit-crystal-trial'), 'click', () => {
                if (window.SoundManager) SoundManager.play('click');
                if (confirm('試練への挑戦をあきらめて、無限リセット（Big Crunch相当）を行いますか？')) {
                    if (window.Action && typeof Action.exitTrial === 'function') {
                        const success = Action.exitTrial();
                        if (success) {
                            self.update(true);
                        }
                    }
                }
            });

            // Respec toggle change listener (synchronized)
            addEv(document.getElementById('cryst-respec-toggle'), 'change', (e) => {
                state.respecCrystalStudies = e.target.checked;
                const overlayToggle = document.getElementById('cryst-respec-toggle-overlay');
                if (overlayToggle) overlayToggle.checked = e.target.checked;
                saveGame();
            });
            addEv(document.getElementById('cryst-respec-toggle-overlay'), 'change', (e) => {
                state.respecCrystalStudies = e.target.checked;
                const normalToggle = document.getElementById('cryst-respec-toggle');
                if (normalToggle) normalToggle.checked = e.target.checked;
                saveGame();
            });

            // Immediate Respec button click (100% refund)
            const handleImmediateRespec = () => {
                if (!state.unlockedStudies || state.unlockedStudies.length === 0) {
                    if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                        window.uiManager.showToast({
                            name: '⚠️ リスペック不可',
                            icon: '⚠️',
                            desc: '解放済みの研究がありません。',
                            tier: 'warning'
                        });
                    }
                    return;
                }
                if (confirm('結晶格子ツリーを即時リスペックしますか？\n（消費したCPは100%全額返還され、研究はすべて未解放状態に戻ります）')) {
                    if (window.SoundManager) SoundManager.play('click');
                    if (window.Action && typeof Action.respecStudiesImmediately === 'function') {
                        Action.respecStudiesImmediately();
                    }
                }
            };
            addEv(document.getElementById('cryst-respec-immediate-btn'), 'click', handleImmediateRespec);
            addEv(document.getElementById('cryst-respec-immediate-overlay-btn'), 'click', handleImmediateRespec);

            // Overlay Open/Close controls
            addEv(document.getElementById('cryst-open-overlay-btn'), 'click', () => {
                self.openLatticeOverlay();
            });
            addEv(document.getElementById('cryst-close-overlay-btn'), 'click', () => {
                self.closeLatticeOverlay();
            });
            addEv(document.getElementById('cryst-mobile-fab-close'), 'click', () => {
                self.closeLatticeOverlay();
            });
            addEv(document.getElementById('cryst-jump-start-btn'), 'click', () => {
                self.scrollToStudy(1, true);
            });
            window.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    const overlay = document.getElementById('cryst-lattice-overlay');
                    if (overlay && overlay.style.display !== 'none') {
                        self.closeLatticeOverlay();
                    }
                }
            });

            // Crystallization Reactor Sliders (初回結晶化前は環境変更をブロック)
            const isReactorReady = () => ((state.crystallizationCount || 0) > 0 || (state.totalCrystallizationCount || 0) > 0);
            addEv(this.elements.reactorTempSlider, 'input', (e) => {
                if (!isReactorReady()) { e.target.value = (state.reactorSettings && state.reactorSettings.temperature) || 20; return; }
                if (state.reactorBlowoutPenalty && state.reactorBlowoutPenalty > 0) {
                    e.target.value = 20;
                    return;
                }
                const val = parseInt(e.target.value);
                if (state.reactorSettings) state.reactorSettings.temperature = val;
                if (this.elements.reactorTempVal) this.elements.reactorTempVal.textContent = val;
                this.update(true);
            });
            addEv(this.elements.reactorHumSlider, 'input', (e) => {
                if (!isReactorReady()) { e.target.value = (state.reactorSettings && state.reactorSettings.humidity) || 50; return; }
                const val = parseInt(e.target.value);
                if (state.reactorSettings) state.reactorSettings.humidity = val;
                if (this.elements.reactorHumVal) this.elements.reactorHumVal.textContent = val;
                this.update(true);
            });
            addEv(this.elements.reactorPhSlider, 'input', (e) => {
                if (!isReactorReady()) { e.target.value = (state.reactorSettings && state.reactorSettings.ph) || 7.0; return; }
                const val = parseFloat(e.target.value);
                if (state.reactorSettings) state.reactorSettings.ph = val;
                if (this.elements.reactorPhVal) this.elements.reactorPhVal.textContent = val.toFixed(1);
                this.update(true);
            });
            const aerSliderEl = (this.elements && this.elements.reactorAerationSlider) || document.getElementById('reactor-aeration-slider');
            addEv(aerSliderEl, 'input', (e) => {
                if (!isReactorReady()) { e.target.value = (state.reactorSettings && state.reactorSettings.aeration) || 0; return; }
                const val = parseInt(e.target.value);
                if (state.reactorSettings) state.reactorSettings.aeration = val;
                const aerValEl = (this.elements && this.elements.reactorAerationVal) || document.getElementById('reactor-aeration-val');
                if (aerValEl) {
                    const sign = val > 0 ? "+" : "";
                    let label = `${sign}${val}%`;
                    if (val >= 50) label += " (好気酸化)";
                    else if (val <= -50) label += " (嫌気脱気)";
                    else if (val === 0) label += " (大気平衡)";
                    aerValEl.textContent = label;
                    if (val > 0) aerValEl.style.color = '#f39c12';
                    else if (val < 0) aerValEl.style.color = '#00e5ff';
                    else aerValEl.style.color = '';
                }
                this.update(true);
            });

            const saveHandler = () => {
                if (state.reactorBlowoutPenalty && state.reactorBlowoutPenalty > 0) {
                    if (state.reactorSettings) state.reactorSettings.temperature = 20;
                }
                saveGame();
            };
            addEv(this.elements.reactorTempSlider, 'change', saveHandler);
            addEv(this.elements.reactorHumSlider, 'change', saveHandler);
            addEv(this.elements.reactorPhSlider, 'change', saveHandler);
            addEv(aerSliderEl, 'change', saveHandler);

            // Crystal Resonance mode switching
            const resonanceContainer = document.getElementById('resonance-mode-container');
            if (resonanceContainer) {
                addEv(resonanceContainer, 'click', (e) => {
                    if (!isReactorReady()) return;
                    const btn = e.target.closest('.resonance-mode-btn');
                    if (!btn) return;
                    const mode = btn.getAttribute('data-mode');
                    if (mode && window.Action && typeof Action.setResonanceMode === 'function') {
                        const success = Action.setResonanceMode(mode);
                        if (success) {
                            if (window.SoundManager && typeof SoundManager.play === 'function') {
                                SoundManager.play('click');
                            }
                            self.updateReactorUI();
                        }
                    }
                });
            }

            // Step 1: Crystal Surge Button
            const surgeBtn = document.getElementById('btn-trigger-surge');
            if (surgeBtn) {
                addEv(surgeBtn, 'click', () => {
                    if (!isReactorReady()) return;
                    if (window.Action && typeof Action.triggerCrystalSurge === 'function') {
                        const res = Action.triggerCrystalSurge();
                        if (res && res.success) {
                            if (window.SoundManager && typeof SoundManager.play === 'function') {
                                SoundManager.play('crystal_gain');
                            }
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: '⚡ 結晶サージ発動！',
                                    icon: '✨',
                                    desc: `過飽和溶液から一気に結晶が析出しました！`,
                                    effect: `析出量: +${res.surgedMass.toFixed(2)}g / 研磨粉: +${res.powderGain}個`
                                });
                            }
                            self.updateReactorUI();
                        }
                    }
                });
            }

            // Step 3: Hydrothermal Vent Valve Button
            const ventBtn = (this.elements && this.elements.reactorVentBtn) || document.getElementById('reactor-vent-btn');
            if (ventBtn) {
                addEv(ventBtn, 'click', () => {
                    if (!isReactorReady()) return;
                    if (window.Action && typeof Action.ventReactorPressure === 'function') {
                        const res = Action.ventReactorPressure();
                        if (res && res.success) {
                            if (window.SoundManager && typeof SoundManager.play === 'function') {
                                SoundManager.play('click');
                            }
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: '💨 排気弁開放！',
                                    icon: '💨',
                                    desc: `蒸気圧を -${res.vented.toFixed(1)}% 減圧しました！`,
                                    effect: `5秒間、生産速度 +50% ブースト発動！`
                                });
                            }
                            self.updateReactorUI();
                        }
                    }
                });
            }

            // Step 4: Ostwald Ripening Toggle Button
            const ripeningToggleBtn = (this.elements && this.elements.reactorRipeningToggleBtn) || document.getElementById('reactor-ripening-toggle-btn');
            if (ripeningToggleBtn) {
                addEv(ripeningToggleBtn, 'click', () => {
                    if (!isReactorReady()) return;
                    if (window.Action && typeof Action.toggleReactorRipening === 'function') {
                        const newState = Action.toggleReactorRipening();
                        if (window.SoundManager && typeof SoundManager.play === 'function') {
                            SoundManager.play('click');
                        }
                        if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                            window.uiManager.showToast({
                                name: newState ? '✨ 温浴熟成モード起動' : '⏸️ 温浴熟成モード停止',
                                icon: '✨',
                                desc: newState ? '適正温度（60℃〜80℃）でアカガネイトの浄化と優良相転移が行われます。' : 'オストワルド温浴熟成を停止しました。',
                                effect: newState ? 'アカガネイト浄化 -5%/秒 (50%優良結晶へ転移)' : ''
                            });
                        }
                        self.updateReactorUI();
                    }
                });
            }

            // Step 4: Seed Bedrock Imprint Button
            const seedImprintBtn = (this.elements && this.elements.reactorSeedImprintBtn) || document.getElementById('reactor-seed-imprint-btn');
            if (seedImprintBtn) {
                addEv(seedImprintBtn, 'click', () => {
                    if (!isReactorReady()) return;
                    if (window.Action && typeof Action.imprintSeedBedrock === 'function') {
                        const res = Action.imprintSeedBedrock();
                        if (res && res.success) {
                            if (window.SoundManager && typeof SoundManager.play === 'function') {
                                SoundManager.play('click');
                            }
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: '🪨 母岩種結晶刻印完了！',
                                    icon: '🪨',
                                    desc: `各結晶の5%（計 +${res.totalImprinted.toFixed(2)}g）を母岩に刻印しました！`,
                                    effect: `永続成長倍率 & 次回初期質量アップ！`
                                });
                            }
                            self.updateReactorUI();
                        } else if (res && res.reason === 'blowout_penalty') {
                            if (window.uiManager && typeof window.uiManager.showToast === 'function') {
                                window.uiManager.showToast({
                                    name: '⚠️ 刻印不可',
                                    icon: '⚠️',
                                    desc: '吹鳴急冷ペナルティ中は刻印できません。',
                                    tier: 'warning'
                                });
                            }
                        }
                    }
                });
            }

            // CM9: Auto-Tune buttons
            addEv(document.getElementById('btn-auto-tune-goethite'), 'click', () => {
                if (window.Action && typeof Action.autoTuneReactor === 'function') {
                    if (Action.autoTuneReactor('goethite')) {
                        if (window.SoundManager && typeof SoundManager.play === 'function') {
                            SoundManager.play('click');
                        }
                        self.updateReactorUI();
                    }
                }
            });
            addEv(document.getElementById('btn-auto-tune-hematite'), 'click', () => {
                if (window.Action && typeof Action.autoTuneReactor === 'function') {
                    if (Action.autoTuneReactor('hematite')) {
                        if (window.SoundManager && typeof SoundManager.play === 'function') {
                            SoundManager.play('click');
                        }
                        self.updateReactorUI();
                    }
                }
            });
            addEv(document.getElementById('btn-auto-tune-magnetite'), 'click', () => {
                if (window.Action && typeof Action.autoTuneReactor === 'function') {
                    if (Action.autoTuneReactor('magnetite')) {
                        if (window.SoundManager && typeof SoundManager.play === 'function') {
                            SoundManager.play('click');
                        }
                        self.updateReactorUI();
                    }
                }
            });

            // Phase 2A: Initialize Multi-Crystal Coexistence controls
            if (typeof this.ensureMultiCrystalControls === 'function') {
                this.ensureMultiCrystalControls();
            }
        }
    });

    window.uiManager = uiManager;
})(window);
