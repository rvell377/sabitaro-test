/**
 * 超次元・錆び落とし職人・錆太郎 - ui_mobile.js
 * Extracted Mobile Specific UI logic (navigation and hold-to-confirm).
 */

(function(window) {
    const addEv = (el, type, fn) => { if (el) el.addEventListener(type, fn); };

    const UIMobile = {
        updateMobileSubNav: function() {
            const container = this.elements.mobileSubNavContainer;
            if (!container) return;

            // If the sub-nav is toggled out, hide it
            if (this.mobileSubNavToggledOut) {
                container.style.display = 'none';
                return;
            }

            // Find the active group for currentTab
            const activeBtn = document.querySelector(`.tab-btn[data-tab="${currentTab}"]`);
            let activeGroup = '';
            if (activeBtn) {
                const group = activeBtn.closest('.tab-group');
                if (group) {
                    activeGroup = group.getAttribute('data-group');
                }
            }

            if (!activeGroup) {
                container.style.display = 'none';
                return;
            }

            // Find all desktop tab buttons in this activeGroup's tab-sub-nav
            const groupEl = document.querySelector(`#main-tab-nav .tab-group[data-group="${activeGroup}"]`);
            if (!groupEl) {
                container.style.display = 'none';
                return;
            }

            const subNav = groupEl.querySelector('.tab-sub-nav');
            if (!subNav) {
                container.style.display = 'none';
                return;
            }

            // Get all buttons inside tab-sub-nav
            const desktopBtns = Array.from(subNav.querySelectorAll('.tab-btn'));
            // Filter to only those that are visible (not style.display = 'none')
            const visibleBtns = desktopBtns.filter(btn => btn.style.display !== 'none');

            // If there's 0 or 1 visible sub-tab, we don't need sub-nav on mobile
            if (visibleBtns.length <= 1) {
                container.style.display = 'none';
                return;
            }

            // Rebuild the sub-nav contents if the number of visible buttons, locked states, or active tab changed
            const visibleTabIds = visibleBtns.map(btn => {
                const tabId = btn.getAttribute('data-cryst-tab') || btn.getAttribute('data-tab');
                const lockedFlag = btn.classList.contains('locked') ? 'L' : 'U';
                return `${tabId}:${lockedFlag}`;
            }).join(',');
            const currentTabId = activeGroup === 'crystallization' ? (state.crystallizationSubTab || 'reactor') : currentTab;
            const stateKey = `${visibleTabIds}|${currentTabId}`;

            if (this._lastMobileSubNavStateKey === stateKey) {
                // If nothing changed, just make sure it's visible
                container.style.display = 'flex';
                return;
            }
            this._lastMobileSubNavStateKey = stateKey;

            // Build sub-nav buttons
            container.innerHTML = '';
            visibleBtns.forEach(desktopBtn => {
                const subTabId = desktopBtn.getAttribute('data-tab');
                const crystTabId = desktopBtn.getAttribute('data-cryst-tab');
                const label = desktopBtn.textContent.trim();
                const btn = document.createElement('button');
                btn.className = 'mobile-sub-nav-btn';
                const isActive = crystTabId 
                    ? (activeGroup === 'crystallization' && (state.crystallizationSubTab || 'reactor') === crystTabId)
                    : (subTabId === currentTab);
                if (isActive) {
                    btn.classList.add('active');
                }
                if (desktopBtn.classList.contains('locked')) {
                    btn.classList.add('locked');
                }
                btn.textContent = label;
                btn.onclick = (e) => {
                    e.stopPropagation();
                    desktopBtn.click();
                };
                container.appendChild(btn);
            });

            container.style.display = 'flex';
        },

        setupHoldOrConfirm: function(btn, action, confirmMsg) {
            if (!btn) return;

            const getState = () => (window.state || (typeof state !== 'undefined' ? state : null));
            const isHoldRequired = () => {
                const s = getState();
                return (s && s.settings && s.settings.holdToConfirmReset === false) ? false : true;
            };

            // 1. Desktop confirm OR Mobile one-tap (when holdToConfirmReset === false)
            addEv(btn, 'click', () => {
                const s = getState();
                if (btn.disabled) return;
                if (s && s.uiMode === 'mobile') {
                    if (!isHoldRequired()) {
                        if (window.SoundManager) SoundManager.play('click');
                        action();
                    }
                    return;
                }
                if (window.SoundManager) SoundManager.play('click');
                if (confirm(confirmMsg)) {
                    action();
                }
            });

            // 2. Mobile hold-to-confirm behavior (when holdToConfirmReset !== false)
            let holdTimer = null;
            let startTimestamp = null;
            const holdDuration = 1000; // 1 second
            let isHolding = false;

            const startHold = (e) => {
                const s = getState();
                if (isHolding) return;
                if (!s || s.uiMode !== 'mobile') return;
                if (!isHoldRequired()) return;
                if (btn.disabled) return;

                isHolding = true;
                startTimestamp = performance.now();
                btn.classList.add('hold-confirm-btn');

                if (e.cancelable) e.preventDefault();
                if (window.SoundManager) SoundManager.play('click');

                const updateProgress = () => {
                    if (!isHolding) return;
                    const now = performance.now();
                    const elapsed = now - startTimestamp;
                    const pct = Math.min(elapsed / holdDuration, 1);

                    btn.style.setProperty('--hold-progress', (pct * 100) + '%');

                    if (elapsed >= holdDuration) {
                        executeReset();
                    } else {
                        holdTimer = requestAnimationFrame(updateProgress);
                    }
                };

                holdTimer = requestAnimationFrame(updateProgress);
            };

            const cancelHold = () => {
                if (!isHolding) return;
                isHolding = false;
                if (holdTimer) {
                    cancelAnimationFrame(holdTimer);
                    holdTimer = null;
                }
                btn.style.removeProperty('--hold-progress');
                btn.classList.remove('hold-confirm-btn');
            };

            const touchMoveHandler = (e) => {
                if (!isHolding) return;
                const touch = e.touches[0];
                if (!touch) return;
                const rect = btn.getBoundingClientRect();
                const isInside = (
                    touch.clientX >= rect.left &&
                    touch.clientX <= rect.right &&
                    touch.clientY >= rect.top &&
                    touch.clientY <= rect.bottom
                );
                if (!isInside) {
                    cancelHold();
                }
            };

            const executeReset = () => {
                cancelHold();
                action();
            };

            addEv(btn, 'mousedown', startHold);
            if (btn) btn.addEventListener('touchstart', startHold, { passive: false });
            addEv(btn, 'mouseup', cancelHold);
            addEv(btn, 'touchend', cancelHold);
            addEv(btn, 'touchcancel', cancelHold);
            addEv(btn, 'mouseleave', cancelHold);
            addEv(btn, 'touchmove', touchMoveHandler);
        }
    };

    const uiManager = window.uiManager || {};
    Object.assign(uiManager, UIMobile);
    window.uiManager = uiManager;
    window.UIMobile = UIMobile;
})(window);
