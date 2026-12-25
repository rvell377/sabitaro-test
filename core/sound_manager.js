/**
 * 超次元・錆び落とし職人・錆太郎 - sound_manager.js
 * Web Audio APIを使用した、プログラム合成による効果音（SE）管理システムです。
 */

(function(window) {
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
            'idle_2.mp3'
        ],
        playedHistory: [], // 直近に再生した曲の履歴（同じ曲の連続再生防止）

        getBGMVolumeScale(songName) {
            // idle_1, idle_2 に対するブースト補正を引き上げ (6.0 -> 10.0)
            if (songName === 'idle_1.mp3' || songName === 'idle_2.mp3') {
                return 10.0;
            }
            return 1.0;
        },

        setBGMVolume(percent) {
            if (this.bgmAudio && this.currentSongName) {
                const boost = this.getBGMVolumeScale(this.currentSongName);
                this.bgmAudio.volume = Math.min(this.bgmVolume * (percent / 100) * boost, 1.0);
            }
        },

        startBGM() {
            if (!window.state || !window.state.settings || !window.state.settings.bgmEnabled) return;
            if (this.bgmAudio) {
                // すでに再生中の場合は何もしない、または一時停止中なら再開
                if (this.bgmAudio.paused) this.bgmAudio.play().catch(() => {});
                return;
            }

            this.playNextBGM();
        },

        playNextBGM() {
            if (!window.state || !window.state.settings || !window.state.settings.bgmEnabled) return;

            // 履歴に基づいて、直近で流れていない曲からランダム選択
            let availableList = this.playlist.filter(song => !this.playedHistory.includes(song));
            if (availableList.length === 0) {
                this.playedHistory = []; // 履歴リセット
                availableList = this.playlist;
            }

            const nextSong = availableList[Math.floor(Math.random() * availableList.length)];
            this.playedHistory.push(nextSong);
            if (this.playedHistory.length > 3) this.playedHistory.shift(); // 直近3曲まで履歴記憶

            if (this.bgmAudio) {
                this.bgmAudio.pause();
                this.bgmAudio.onended = null;
            }

            // 新しいオーディオ要素を作成してロード
            this.bgmAudio = new Audio('music/' + nextSong);
            this.currentSongName = nextSong;
            const boost = this.getBGMVolumeScale(nextSong);
            const volumePercent = window.state && window.state.settings ? window.state.settings.bgmVolumePercent : 50;
            this.bgmAudio.volume = Math.min(this.bgmVolume * (volumePercent / 100) * boost, 1.0);
            
            // 曲が終了したら自動的に次の曲へ
            this.bgmAudio.onended = () => {
                this.playNextBGM();
            };

            this.bgmAudio.play().catch(err => {
                console.log("BGM autoplay blocked. Waiting for user interaction.");
            });
        },

        stopBGM() {
            if (this.bgmAudio) {
                this.bgmAudio.pause();
            }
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
                this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            } catch (e) {
                console.warn("Web Audio API is not supported in this browser.");
            }
        },

        resume() {
            this.init();
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        },

        play(type) {
            if (window.state && state.isProcessingOfflineTime) return;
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
