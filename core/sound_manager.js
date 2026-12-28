/**
 * 超次元・錆び落とし職人・錆太郎 - sound_manager.js
 * Web Audio APIを使用した、プログラム合成による効果音（SE）およびオリジナルBGM管理システムです。
 */

(function(window) {
    function midiToFreq(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    const SONG_DISPLAY_NAMES = {
        'Midnight_Keys.mp3': 'Midnight Keys',
        'Momentum_Unbound.mp3': 'Momentum Unbound',
        'Morning_Ascent.mp3': 'Morning Ascent',
        'Skybound_Meadow.mp3': 'Skybound Meadow',
        'The_Glass_Orchard.mp3': 'The Glass Orchard',
        'idle_1.mp3': 'Idle Ambient I',
        'idle_2.mp3': 'Idle Ambient II',
        'synth:Crystal_Lattice': '結晶格子の残響 (Crystal Lattice)',
        'synth:Rust_Horizon': '錆色の地平線 (Rust Horizon)',
        'synth:Hyper_Dimension': '超次元ドライブ (Hyper Dimension)',
        'synth:Amber_Workshop': '琥珀の工房 (Amber Workshop)',
        'synth:Cosmic_Corrosion': '星間腐食 (Cosmic Corrosion)'
    };

    const SYNTH_TRACKS = {
        'synth:Crystal_Lattice': {
            bpm: 84,
            totalSteps: 224, // 8th notes (~80s)
            chords: [
                { bass: 50, pad: [62, 66, 69, 73], arp: [74, 78, 81, 85, 81, 78] }, // Dmaj7
                { bass: 47, pad: [59, 62, 66, 69], arp: [71, 74, 78, 81, 78, 74] }, // Bm7
                { bass: 43, pad: [55, 59, 62, 66], arp: [67, 71, 74, 78, 74, 71] }, // Gmaj7
                { bass: 45, pad: [57, 61, 64, 66], arp: [69, 73, 76, 78, 76, 73] }  // A6
            ],
            melodyA: [
                81, null, 78, null, 74, null, 76, 78, null, null, 73, null, 74, null, null, null,
                78, null, 81, null, 83, null, 81, 78, null, 76, 74, null, 76, null, null, null
            ],
            melodyB: [
                86, null, 85, null, 81, null, 78, null, 76, null, 78, 81, null, null, 74, null,
                78, null, 76, null, 74, null, 73, null, 74, null, 76, null, 78, null, null, null
            ],
            style: 'crystal'
        },
        'synth:Rust_Horizon': {
            bpm: 76,
            totalSteps: 192, // 8th notes (~75.8s)
            chords: [
                { bass: 41, pad: [53, 57, 60, 64], arp: [65, 69, 72, 76] }, // Fmaj7
                { bass: 38, pad: [50, 53, 57, 60], arp: [62, 65, 69, 72] }, // Dm7
                { bass: 46, pad: [58, 62, 65, 69], arp: [70, 74, 77, 81] }, // Bbmaj7
                { bass: 48, pad: [55, 58, 60, 64], arp: [67, 70, 72, 76] }  // C9
            ],
            melodyA: [
                72, null, null, 74, 76, null, 72, null, 69, null, null, null, 67, null, 69, null,
                70, null, 69, null, 65, null, 67, null, 69, null, 67, null, 65, null, null, null
            ],
            melodyB: [
                77, null, 76, null, 74, null, 72, null, 69, null, 72, null, 74, null, null, null,
                74, null, 72, null, 70, null, 69, null, 67, null, 69, null, 65, null, null, null
            ],
            style: 'epiano'
        },
        'synth:Hyper_Dimension': {
            bpm: 112,
            totalSteps: 256, // 8th notes (~68.6s)
            chords: [
                { bass: 45, pad: [57, 60, 64], arp: [69, 72, 76, 81, 76, 72, 76, 81] }, // Am
                { bass: 41, pad: [53, 57, 60], arp: [65, 69, 72, 77, 72, 69, 72, 77] }, // F
                { bass: 48, pad: [60, 64, 67], arp: [72, 76, 79, 84, 79, 76, 79, 84] }, // C
                { bass: 43, pad: [55, 59, 62], arp: [67, 71, 74, 79, 74, 71, 74, 79] }  // G
            ],
            melodyA: [
                81, null, 81, 84, 83, null, 79, null, 76, null, 79, null, 81, null, null, null,
                77, null, 77, 81, 79, null, 76, null, 74, null, 76, null, 79, null, null, null
            ],
            melodyB: [
                88, null, 86, null, 84, null, 81, 84, 83, null, 79, null, 76, null, null, null,
                84, null, 83, null, 81, null, 79, null, 76, null, 79, null, 81, null, null, null
            ],
            style: 'synthwave'
        },
        'synth:Amber_Workshop': {
            bpm: 88,
            totalSteps: 224, // 8th notes (~76.4s)
            chords: [
                { bass: 48, pad: [60, 64, 67, 71], arp: [72, 76, 79, 83, 79, 76] }, // Cmaj7
                { bass: 45, pad: [57, 60, 64, 67], arp: [69, 72, 76, 79, 76, 72] }, // Am7
                { bass: 41, pad: [53, 57, 60, 64], arp: [65, 69, 72, 76, 72, 69] }, // Fmaj7
                { bass: 43, pad: [55, 59, 62, 64], arp: [67, 71, 74, 76, 74, 71] }  // G6
            ],
            melodyA: [
                76, null, 79, 81, 79, null, 76, null, 72, null, 74, 76, 74, null, null, null,
                77, null, 76, 74, 72, null, 74, null, 76, null, 74, null, 72, null, null, null
            ],
            melodyB: [
                84, null, 83, 81, 79, null, 76, null, 79, null, 81, 79, 76, null, null, null,
                81, null, 79, 77, 76, null, 74, null, 72, null, 74, null, 76, null, null, null
            ],
            style: 'musicbox'
        },
        'synth:Cosmic_Corrosion': {
            bpm: 68,
            totalSteps: 160, // 8th notes (~70.6s)
            chords: [
                { bass: 40, pad: [52, 55, 59, 62], arp: [64, 71, 74, 78, 83] }, // Em9
                { bass: 36, pad: [48, 52, 55, 59], arp: [60, 67, 71, 76, 79] }, // Cmaj7
                { bass: 45, pad: [52, 57, 60, 64], arp: [69, 72, 76, 79, 84] }, // Am7
                { bass: 47, pad: [54, 59, 62, 66], arp: [71, 74, 78, 81, 83] }  // Bm7
            ],
            melodyA: [
                76, null, null, null, 74, null, null, 71, null, null, 67, null, null, null, 71, null,
                72, null, null, null, 71, null, null, 67, null, null, 64, null, null, null, null, null
            ],
            melodyB: [
                83, null, null, null, 79, null, null, 78, null, null, 76, null, null, null, 74, null,
                76, null, null, 74, 71, null, null, null, 67, null, null, 66, 64, null, null, null
            ],
            style: 'cosmic'
        }
    };

    const SoundManager = {
        ctx: null,
        masterVolume: 0.1, // 全体音量
        bgmAudio: null, // BGM用の HTMLAudioElement インスタンス
        bgmVolume: 0.05, // BGMはゲームプレイを邪魔しないよう控えめな音量に設定
        currentSongName: "", // 再生中のBGM曲名
        playlist: [
            'Midnight_Keys.mp3',
            'Momentum_Unbound.mp3',
            'Morning_Ascent.mp3',
            'Skybound_Meadow.mp3',
            'The_Glass_Orchard.mp3',
            'idle_1.mp3',
            'idle_2.mp3',
            'synth:Crystal_Lattice',
            'synth:Rust_Horizon',
            'synth:Hyper_Dimension',
            'synth:Amber_Workshop',
            'synth:Cosmic_Corrosion'
        ],
        playedHistory: [], // 直近に再生した曲の履歴（同じ曲の連続再生防止）

        // Synth BGM 状態管理
        bgmMasterGain: null,
        _bgmFilter: null,
        _bgmDelay: null,
        _bgmDelayFeedback: null,
        _bgmDelayWet: null,
        _bgmTrackGain: null,
        _synthTimer: null,
        _synthEndTimer: null,
        _synthSessionId: 0,
        _activeSynthNodes: [],
        isSynthPlaying: false,

        isSynthTrack(songName) {
            return typeof songName === 'string' && songName.indexOf('synth:') === 0;
        },

        getSongDisplayName(songId) {
            if (!songId) return '停止中';
            if (SONG_DISPLAY_NAMES[songId]) {
                return SONG_DISPLAY_NAMES[songId];
            }
            return String(songId)
                .replace(/^synth:/, '')
                .replace(/\.mp3$/i, '')
                .replace(/_/g, ' ');
        },

        getBGMVolumeScale(songName) {
            // idle_1, idle_2 に対するブースト補正を引き上げ (6.0 -> 10.0)
            if (songName === 'idle_1.mp3' || songName === 'idle_2.mp3') {
                return 10.0;
            }
            if (this.isSynthTrack(songName)) {
                return 2.4;
            }
            return 1.0;
        },

        getTargetBGMGain(percent, songName) {
            const p = (typeof percent === 'number' && !isNaN(percent)) ? Math.max(0, Math.min(100, percent)) : 50;
            const boost = this.getBGMVolumeScale(songName || this.currentSongName);
            return Math.min(this.bgmVolume * (p / 100) * boost, 1.0);
        },

        ensureSynthBus() {
            if (!this.ctx) return null;
            if (this.bgmMasterGain) return this.bgmMasterGain;

            const masterGain = this.ctx.createGain();
            const volPercent = (window.state && window.state.settings && typeof window.state.settings.bgmVolumePercent === 'number')
                ? window.state.settings.bgmVolumePercent : 50;
            const initialGain = this.getTargetBGMGain(volPercent, this.currentSongName || 'synth:Crystal_Lattice');
            if (masterGain.gain && typeof masterGain.gain.setValueAtTime === 'function') {
                masterGain.gain.setValueAtTime(initialGain, this.ctx.currentTime || 0);
            } else if (masterGain.gain) {
                masterGain.gain.value = initialGain;
            }

            // 温かみのあるローパスフィルタ + 繊細なディレイ空間処理
            if (typeof this.ctx.createBiquadFilter === 'function') {
                const filter = this.ctx.createBiquadFilter();
                filter.type = 'lowpass';
                if (filter.frequency && typeof filter.frequency.setValueAtTime === 'function') {
                    filter.frequency.setValueAtTime(3200, this.ctx.currentTime || 0);
                } else if (filter.frequency) {
                    filter.frequency.value = 3200;
                }
                if (filter.Q && typeof filter.Q.setValueAtTime === 'function') {
                    filter.Q.setValueAtTime(0.7, this.ctx.currentTime || 0);
                }
                masterGain.connect(filter);
                filter.connect(this.ctx.destination);
                this._bgmFilter = filter;

                if (typeof this.ctx.createDelay === 'function') {
                    const delay = this.ctx.createDelay(1.0);
                    const feedback = this.ctx.createGain();
                    const wet = this.ctx.createGain();
                    if (delay.delayTime && typeof delay.delayTime.setValueAtTime === 'function') {
                        delay.delayTime.setValueAtTime(0.34, this.ctx.currentTime || 0);
                    } else if (delay.delayTime) {
                        delay.delayTime.value = 0.34;
                    }
                    if (feedback.gain && typeof feedback.gain.setValueAtTime === 'function') {
                        feedback.gain.setValueAtTime(0.24, this.ctx.currentTime || 0);
                    } else if (feedback.gain) {
                        feedback.gain.value = 0.24;
                    }
                    if (wet.gain && typeof wet.gain.setValueAtTime === 'function') {
                        wet.gain.setValueAtTime(0.20, this.ctx.currentTime || 0);
                    } else if (wet.gain) {
                        wet.gain.value = 0.20;
                    }
                    filter.connect(delay);
                    delay.connect(feedback);
                    feedback.connect(delay);
                    delay.connect(wet);
                    wet.connect(this.ctx.destination);
                    this._bgmDelay = delay;
                    this._bgmDelayFeedback = feedback;
                    this._bgmDelayWet = wet;
                }
            } else {
                masterGain.connect(this.ctx.destination);
            }

            this.bgmMasterGain = masterGain;
            return this.bgmMasterGain;
        },

        setBGMVolume(percent) {
            if (this.bgmAudio && this.currentSongName && !this.isSynthTrack(this.currentSongName)) {
                this.bgmAudio.volume = this.getTargetBGMGain(percent, this.currentSongName);
            }
            if (this.bgmMasterGain && this.bgmMasterGain.gain) {
                const synthGain = this.getTargetBGMGain(
                    percent,
                    this.isSynthTrack(this.currentSongName) ? this.currentSongName : 'synth:Crystal_Lattice'
                );
                const now = this.ctx ? (this.ctx.currentTime || 0) : 0;
                const g = this.bgmMasterGain.gain;
                if (typeof g.cancelScheduledValues === 'function') {
                    g.cancelScheduledValues(now);
                }
                if (typeof g.setTargetAtTime === 'function') {
                    g.setTargetAtTime(synthGain, now, 0.03);
                } else if (typeof g.setValueAtTime === 'function') {
                    g.setValueAtTime(synthGain, now);
                }
                g.value = synthGain;
            }
        },

        _notifyBGMChange() {
            if (window.uiManager && typeof window.uiManager.updateBGMPlayerUI === 'function') {
                try {
                    window.uiManager.updateBGMPlayerUI();
                } catch (e) {}
            }
        },

        _registerSynthNode(node) {
            this._activeSynthNodes.push(node);
            if (node && typeof node === 'object') {
                node.onended = () => {
                    const idx = this._activeSynthNodes.indexOf(node);
                    if (idx !== -1) this._activeSynthNodes.splice(idx, 1);
                };
            }
        },

        stopSynthBGM() {
            this._synthSessionId++;
            if (this._synthTimer !== null) {
                clearInterval(this._synthTimer);
                this._synthTimer = null;
            }
            if (this._synthEndTimer !== null) {
                clearTimeout(this._synthEndTimer);
                this._synthEndTimer = null;
            }
            this.isSynthPlaying = false;

            const nodes = this._activeSynthNodes.slice();
            this._activeSynthNodes = [];
            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i];
                try {
                    n.onended = null;
                    if (typeof n.stop === 'function') n.stop();
                    if (typeof n.disconnect === 'function') n.disconnect();
                } catch (e) {}
            }

            if (this._bgmTrackGain) {
                try {
                    this._bgmTrackGain.disconnect();
                } catch (e) {}
                this._bgmTrackGain = null;
            }
        },

        _stopMP3BGM(clearInstance) {
            if (this.bgmAudio) {
                try {
                    this.bgmAudio.pause();
                    if (clearInstance) {
                        this.bgmAudio.onended = null;
                    }
                } catch (e) {}
                if (clearInstance) {
                    this.bgmAudio = null;
                }
            }
        },

        _playSynthNote(dest, freq, startTime, duration, options) {
            if (!this.ctx || !dest || !freq || !isFinite(freq)) return;
            const opts = options || {};
            const type = opts.type || 'sine';
            const peak = typeof opts.gain === 'number' ? opts.gain : 0.12;
            const attack = typeof opts.attack === 'number' ? opts.attack : 0.02;
            const detune = typeof opts.detune === 'number' ? opts.detune : 0;

            const osc = this.ctx.createOscillator();
            const env = this.ctx.createGain();
            osc.type = type;
            if (osc.frequency && typeof osc.frequency.setValueAtTime === 'function') {
                osc.frequency.setValueAtTime(freq, startTime);
            } else if (osc.frequency) {
                osc.frequency.value = freq;
            }
            if (detune && osc.detune && typeof osc.detune.setValueAtTime === 'function') {
                osc.detune.setValueAtTime(detune, startTime);
            }

            const safeDur = Math.max(duration, attack + 0.04);
            if (env.gain && typeof env.gain.setValueAtTime === 'function') {
                env.gain.setValueAtTime(0.0001, startTime);
                env.gain.linearRampToValueAtTime(peak, startTime + attack);
                if (typeof env.gain.exponentialRampToValueAtTime === 'function') {
                    env.gain.exponentialRampToValueAtTime(0.0001, startTime + safeDur);
                } else {
                    env.gain.linearRampToValueAtTime(0.0001, startTime + safeDur);
                }
            } else if (env.gain) {
                env.gain.value = peak;
            }

            osc.connect(env);
            env.connect(dest);

            this._registerSynthNode(osc);
            osc.start(startTime);
            osc.stop(startTime + safeDur + 0.02);
        },

        _scheduleSynthStep(track, stepIdx, stepSec, trackGain) {
            if (!this.ctx || !trackGain) return;
            const now = this.ctx.currentTime || 0;
            const chordIdx = Math.floor((stepIdx % 64) / 16);
            const stepInChord = stepIdx % 16;
            const stepIn32 = stepIdx % 32;
            const phraseIdx = Math.floor(stepIdx / 32);
            const chord = track.chords[chordIdx % track.chords.length];
            const melody = (phraseIdx % 2 === 0) ? track.melodyA : track.melodyB;
            const melNote = melody[stepIn32];

            if (track.style === 'crystal') {
                // Warm detuned pad on chord changes
                if (stepInChord === 0) {
                    const padDur = stepSec * 16.5;
                    chord.pad.forEach((m, idx) => {
                        this._playSynthNote(trackGain, midiToFreq(m), now, padDur, {
                            type: idx % 2 === 0 ? 'sine' : 'triangle',
                            gain: 0.055,
                            attack: 0.65,
                            detune: idx % 2 === 0 ? -4 : 4
                        });
                    });
                    this._playSynthNote(trackGain, midiToFreq(chord.bass), now, padDur, {
                        type: 'sine',
                        gain: 0.13,
                        attack: 0.25
                    });
                }
                // Delicate crystalline arpeggio
                if (stepIdx % 2 === 0) {
                    const arpMidi = chord.arp[(stepIdx / 2) % chord.arp.length];
                    this._playSynthNote(trackGain, midiToFreq(arpMidi), now, stepSec * 2.2, {
                        type: 'triangle',
                        gain: 0.055,
                        attack: 0.012
                    });
                }
                // Crystalline bell melody
                if (melNote !== null) {
                    const f = midiToFreq(melNote);
                    this._playSynthNote(trackGain, f, now, stepSec * 3.8, {
                        type: 'sine',
                        gain: 0.12,
                        attack: 0.01
                    });
                    this._playSynthNote(trackGain, f * 2, now, stepSec * 1.4, {
                        type: 'sine',
                        gain: 0.032,
                        attack: 0.008
                    });
                }
            } else if (track.style === 'epiano') {
                // Mellow electric-piano chords
                if (stepInChord === 0 || stepInChord === 10) {
                    const dur = stepInChord === 0 ? stepSec * 10 : stepSec * 6;
                    chord.pad.forEach((m) => {
                        this._playSynthNote(trackGain, midiToFreq(m), now, dur, {
                            type: 'sine',
                            gain: 0.075,
                            attack: 0.025
                        });
                        this._playSynthNote(trackGain, midiToFreq(m + 12), now, stepSec * 1.1, {
                            type: 'triangle',
                            gain: 0.022,
                            attack: 0.008
                        });
                    });
                }
                // Deep sub-bass
                if (stepInChord === 0 || stepInChord === 8) {
                    this._playSynthNote(trackGain, midiToFreq(chord.bass), now, stepSec * 8, {
                        type: 'sine',
                        gain: 0.16,
                        attack: 0.08
                    });
                }
                // Nostalgic lead
                if (melNote !== null) {
                    this._playSynthNote(trackGain, midiToFreq(melNote), now, stepSec * 3.2, {
                        type: 'triangle',
                        gain: 0.11,
                        attack: 0.04,
                        detune: 3
                    });
                }
            } else if (track.style === 'synthwave') {
                // Driving synthwave arpeggio every step
                const arpMidi = chord.arp[stepIdx % chord.arp.length];
                this._playSynthNote(trackGain, midiToFreq(arpMidi), now, stepSec * 1.35, {
                    type: 'sawtooth',
                    gain: 0.048,
                    attack: 0.008
                });
                // Pulse bass on every 2nd step
                if (stepIdx % 2 === 0) {
                    const bassNote = (stepIdx % 4 === 2) ? chord.bass + 12 : chord.bass;
                    this._playSynthNote(trackGain, midiToFreq(bassNote), now, stepSec * 1.8, {
                        type: 'triangle',
                        gain: 0.14,
                        attack: 0.01
                    });
                }
                // Pad sustain on chord start
                if (stepInChord === 0) {
                    chord.pad.forEach((m) => {
                        this._playSynthNote(trackGain, midiToFreq(m), now, stepSec * 15, {
                            type: 'sine',
                            gain: 0.045,
                            attack: 0.35
                        });
                    });
                }
                // Bright lead
                if (melNote !== null) {
                    this._playSynthNote(trackGain, midiToFreq(melNote), now, stepSec * 2.5, {
                        type: 'square',
                        gain: 0.042,
                        attack: 0.015
                    });
                    this._playSynthNote(trackGain, midiToFreq(melNote), now, stepSec * 2.8, {
                        type: 'triangle',
                        gain: 0.075,
                        attack: 0.015
                    });
                }
            } else if (track.style === 'musicbox') {
                // Gentle chord bed
                if (stepInChord === 0) {
                    chord.pad.forEach((m) => {
                        this._playSynthNote(trackGain, midiToFreq(m), now, stepSec * 16, {
                            type: 'sine',
                            gain: 0.05,
                            attack: 0.5
                        });
                    });
                    this._playSynthNote(trackGain, midiToFreq(chord.bass), now, stepSec * 14, {
                        type: 'triangle',
                        gain: 0.11,
                        attack: 0.04
                    });
                }
                // Music-box / marimba plucks
                if (stepIdx % 2 === 1) {
                    const arpMidi = chord.arp[Math.floor(stepIdx / 2) % chord.arp.length];
                    this._playSynthNote(trackGain, midiToFreq(arpMidi), now, stepSec * 1.6, {
                        type: 'sine',
                        gain: 0.085,
                        attack: 0.006
                    });
                }
                if (melNote !== null) {
                    const f = midiToFreq(melNote);
                    this._playSynthNote(trackGain, f, now, stepSec * 2.6, {
                        type: 'sine',
                        gain: 0.125,
                        attack: 0.005
                    });
                    this._playSynthNote(trackGain, f * 3, now, stepSec * 0.45, {
                        type: 'sine',
                        gain: 0.02,
                        attack: 0.004
                    });
                }
            } else if (track.style === 'cosmic') {
                // Deep-space ambient drone
                if (stepInChord === 0) {
                    const droneDur = stepSec * 17;
                    this._playSynthNote(trackGain, midiToFreq(chord.bass), now, droneDur, {
                        type: 'sine',
                        gain: 0.15,
                        attack: 1.4
                    });
                    this._playSynthNote(trackGain, midiToFreq(chord.bass + 7), now, droneDur, {
                        type: 'triangle',
                        gain: 0.06,
                        attack: 1.8,
                        detune: -5
                    });
                    chord.pad.forEach((m, idx) => {
                        this._playSynthNote(trackGain, midiToFreq(m), now, droneDur, {
                            type: 'sine',
                            gain: 0.048,
                            attack: 1.5,
                            detune: idx % 2 === 0 ? -6 : 6
                        });
                    });
                }
                // Sparse stardust arpeggios
                if (stepIdx % 4 === 2) {
                    const arpMidi = chord.arp[Math.floor(stepIdx / 4) % chord.arp.length];
                    this._playSynthNote(trackGain, midiToFreq(arpMidi), now, stepSec * 5.0, {
                        type: 'sine',
                        gain: 0.065,
                        attack: 0.06
                    });
                }
                // Ethereal melody
                if (melNote !== null) {
                    this._playSynthNote(trackGain, midiToFreq(melNote), now, stepSec * 6.0, {
                        type: 'sine',
                        gain: 0.095,
                        attack: 0.35
                    });
                }
            }
        },

        _startSynthTrack(songId) {
            const track = SYNTH_TRACKS[songId];
            if (!track) return false;

            this.resume();
            if (!this.ctx) return false;

            const bus = this.ensureSynthBus();
            if (!bus) return false;

            const volumePercent = (window.state && window.state.settings && typeof window.state.settings.bgmVolumePercent === 'number')
                ? window.state.settings.bgmVolumePercent : 50;
            this.currentSongName = songId;
            this.setBGMVolume(volumePercent);

            const sessionId = ++this._synthSessionId;
            const trackGain = this.ctx.createGain();
            const now = this.ctx.currentTime || 0;
            if (trackGain.gain && typeof trackGain.gain.setValueAtTime === 'function') {
                trackGain.gain.setValueAtTime(0.001, now);
                if (typeof trackGain.gain.linearRampToValueAtTime === 'function') {
                    trackGain.gain.linearRampToValueAtTime(1.0, now + 2.2);
                } else {
                    trackGain.gain.setValueAtTime(1.0, now);
                }
            } else if (trackGain.gain) {
                trackGain.gain.value = 1.0;
            }
            trackGain.connect(bus);
            this._bgmTrackGain = trackGain;
            this.isSynthPlaying = true;

            const stepSec = 60 / track.bpm / 2; // 8th note duration
            const stepMs = Math.max(40, Math.round(stepSec * 1000));
            const fadeOutSteps = Math.max(4, Math.round(3.0 / stepSec));
            let currentStep = 0;

            // 最初のステップを即時スケジュール
            this._scheduleSynthStep(track, currentStep, stepSec, trackGain);
            currentStep++;

            this._synthTimer = setInterval(() => {
                if (sessionId !== this._synthSessionId || !this.isSynthPlaying) {
                    return;
                }
                if (currentStep === track.totalSteps - fadeOutSteps && trackGain.gain) {
                    const t = this.ctx ? (this.ctx.currentTime || 0) : 0;
                    if (typeof trackGain.gain.setValueAtTime === 'function' && typeof trackGain.gain.linearRampToValueAtTime === 'function') {
                        trackGain.gain.setValueAtTime(1.0, t);
                        trackGain.gain.linearRampToValueAtTime(0.001, t + fadeOutSteps * stepSec);
                    }
                }
                if (currentStep >= track.totalSteps) {
                    this.stopSynthBGM();
                    this.playNextBGM();
                    return;
                }
                this._scheduleSynthStep(track, currentStep, stepSec, trackGain);
                currentStep++;
            }, stepMs);

            this._notifyBGMChange();
            return true;
        },

        playSpecificBGM(songId) {
            if (window.state && window.state.settings && window.state.settings.bgmEnabled === false) {
                return false;
            }
            if (!songId || this.playlist.indexOf(songId) === -1) {
                return false;
            }

            // 既存の再生（MP3 / Synth 両方）を完全に停止
            this.stopSynthBGM();
            this._stopMP3BGM(true);

            this.playedHistory.push(songId);
            while (this.playedHistory.length > 5) {
                this.playedHistory.shift();
            }

            this.currentSongName = songId;

            if (this.isSynthTrack(songId)) {
                return this._startSynthTrack(songId);
            }

            // MP3トラックの再生
            const volumePercent = (window.state && window.state.settings && typeof window.state.settings.bgmVolumePercent === 'number')
                ? window.state.settings.bgmVolumePercent : 50;

            this.bgmAudio = new Audio('music/' + songId);
            this.bgmAudio.volume = this.getTargetBGMGain(volumePercent, songId);

            // 曲が終了したら自動的に次の曲へ
            this.bgmAudio.onended = () => {
                this.playNextBGM();
            };

            const playPromise = this.bgmAudio.play();
            if (playPromise && typeof playPromise.catch === 'function') {
                playPromise.catch(() => {
                    console.log("BGM autoplay blocked. Waiting for user interaction.");
                });
            }

            this._notifyBGMChange();
            return true;
        },

        startBGM() {
            if (!window.state || !window.state.settings || !window.state.settings.bgmEnabled) return;
            if (this.isSynthPlaying) return;
            if (this.bgmAudio) {
                // すでに再生中の場合は何もしない、または一時停止中なら再開
                if (this.bgmAudio.paused) {
                    const p = this.bgmAudio.play();
                    if (p && typeof p.catch === 'function') p.catch(() => {});
                }
                this._notifyBGMChange();
                return;
            }
            if (this.currentSongName && this.playlist.indexOf(this.currentSongName) !== -1) {
                this.playSpecificBGM(this.currentSongName);
                return;
            }

            this.playNextBGM();
        },

        playNextBGM() {
            if (window.state && window.state.settings && window.state.settings.bgmEnabled === false) return false;

            // 履歴に基づいて、直近で流れていない曲からランダム選択
            let availableList = this.playlist.filter(song => !this.playedHistory.includes(song));
            if (availableList.length === 0) {
                this.playedHistory = []; // 履歴リセット
                availableList = this.playlist.filter(song => song !== this.currentSongName);
                if (availableList.length === 0) availableList = this.playlist;
            }

            const nextSong = availableList[Math.floor(Math.random() * availableList.length)];
            return this.playSpecificBGM(nextSong);
        },

        stopBGM() {
            this.stopSynthBGM();
            this._stopMP3BGM(false);
            this._notifyBGMChange();
        },

        updateBGMState() {
            if (window.state && window.state.settings && window.state.settings.bgmEnabled) {
                this.startBGM();
            } else {
                this.stopBGM();
            }
        },

        init() {
            if (this.ctx) return;
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (AudioCtx) {
                    this.ctx = new AudioCtx();
                }
            } catch (e) {
                console.warn("Web Audio API is not supported in this browser.");
            }
        },

        resume() {
            this.init();
            if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
                this.ctx.resume();
            }
        },

        play(type) {
            if (window.state && window.state.isProcessingOfflineTime) return;
            // settings.soundEnabled が有効な場合のみ再生
            if (!window.state || !window.state.settings || !window.state.settings.soundEnabled) return;
            this.resume();
            if (!this.ctx) return;

            switch (type) {
                case 'click':
                    this.playClick();
                    break;
                case 'prestige':
                    this.playPrestige();
                    break;
                case 'crunch':
                    this.playCrunch();
                    break;
                case 'eternity':
                    this.playEternity();
                    break;
                case 'milestone':
                    this.playMilestone();
                    break;
            }
        },

        playClick() {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'sine'; // 柔らかなサイン波
            osc.frequency.setValueAtTime(600, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.05);

            const seVolumePercent = window.state && window.state.settings ? window.state.settings.seVolumePercent : 50;
            const volume = this.masterVolume * (seVolumePercent / 100) * 0.8;
            gain.gain.setValueAtTime(volume, this.ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.05);
        },

        playPrestige() {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'triangle'; // 少し中音域が豊かな三角波
            osc.frequency.setValueAtTime(220, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.3);

            const seVolumePercent = window.state && window.state.settings ? window.state.settings.seVolumePercent : 50;
            const volume = this.masterVolume * (seVolumePercent / 100) * 1.2;
            gain.gain.setValueAtTime(volume, this.ctx.currentTime);
            gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.3);
        },

        playCrunch() {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'sawtooth'; // 荒々しい鋸歯状波
            osc.frequency.setValueAtTime(300, this.ctx.currentTime);
            osc.frequency.linearRampToValueAtTime(60, this.ctx.currentTime + 0.5);

            const seVolumePercent = window.state && window.state.settings ? window.state.settings.seVolumePercent : 50;
            const volume = this.masterVolume * (seVolumePercent / 100) * 1.5;
            gain.gain.setValueAtTime(volume, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.5);
        },

        playEternity() {
            // アルペジオ（キラキラした上昇和音）を再生
            const now = this.ctx.currentTime;
            const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // Cメジャーコード
            const seVolumePercent = window.state && window.state.settings ? window.state.settings.seVolumePercent : 50;
            const volume = this.masterVolume * (seVolumePercent / 100) * 1.0;

            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.06);

                gain.gain.setValueAtTime(0, now);
                gain.gain.setValueAtTime(volume, now + idx * 0.06);
                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.4);

                osc.start(now + idx * 0.06);
                osc.stop(now + idx * 0.06 + 0.4);
            });
        },

        playMilestone() {
            const now = this.ctx.currentTime;
            // ピポパポ という短いメロディ
            const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5 -> E5 -> G5 -> C6
            const seVolumePercent = window.state && window.state.settings ? window.state.settings.seVolumePercent : 50;
            const volume = this.masterVolume * (seVolumePercent / 100) * 0.8;
            freqs.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.05);

                gain.gain.setValueAtTime(volume, now + idx * 0.05);
                gain.gain.linearRampToValueAtTime(0.001, now + idx * 0.05 + 0.1);

                osc.start(now + idx * 0.05);
                osc.stop(now + idx * 0.05 + 0.1);
            });
        }
    };

    window.SoundManager = SoundManager;
})(window);
