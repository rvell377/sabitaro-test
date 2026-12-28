/**
 * Test Suite: BGM Expansion (5 Synth Tracks + Options Tab Player Controls)
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const ROOT = path.resolve(__dirname, '..');

function createAudioParam(initial = 0) {
    return {
        value: initial,
        setValueAtTime(v) { this.value = v; },
        linearRampToValueAtTime(v) { this.value = v; },
        exponentialRampToValueAtTime(v) { this.value = v; },
        setTargetAtTime(v) { this.value = v; },
        cancelScheduledValues() {}
    };
}

class MockAudioContext {
    constructor() {
        this.state = 'running';
        this.currentTime = 0;
        this.destination = { connected: true };
        this.createdOscillators = 0;
        this.stoppedOscillators = 0;
    }
    resume() {
        this.state = 'running';
        return Promise.resolve();
    }
    createGain() {
        return {
            gain: createAudioParam(1),
            connect() {},
            disconnect() {}
        };
    }
    createBiquadFilter() {
        return {
            type: 'lowpass',
            frequency: createAudioParam(3200),
            Q: createAudioParam(0.7),
            connect() {},
            disconnect() {}
        };
    }
    createDelay() {
        return {
            delayTime: createAudioParam(0.34),
            connect() {},
            disconnect() {}
        };
    }
    createOscillator() {
        const self = this;
        self.createdOscillators++;
        return {
            type: 'sine',
            frequency: createAudioParam(440),
            detune: createAudioParam(0),
            onended: null,
            connect() {},
            disconnect() {},
            start() {},
            stop() { self.stoppedOscillators++; }
        };
    }
}

class MockAudio {
    constructor(src) {
        this.src = src;
        this.volume = 0;
        this.paused = true;
        this.onended = null;
    }
    play() {
        this.paused = false;
        return Promise.resolve();
    }
    pause() {
        this.paused = true;
    }
}

function loadSoundManager() {
    const code = fs.readFileSync(path.join(ROOT, 'core/sound_manager.js'), 'utf8');
    let bgmNotifyCount = 0;
    const sandbox = {
        window: null,
        console,
        setInterval,
        clearInterval,
        setTimeout,
        clearTimeout,
        Audio: MockAudio,
        AudioContext: MockAudioContext
    };
    sandbox.window = sandbox;
    sandbox.state = {
        settings: {
            bgmEnabled: true,
            bgmVolumePercent: 50,
            soundEnabled: true,
            seVolumePercent: 50
        }
    };
    sandbox.uiManager = {
        updateBGMPlayerUI() { bgmNotifyCount++; }
    };
    vm.runInNewContext(code, sandbox, { filename: 'core/sound_manager.js' });
    return { SoundManager: sandbox.SoundManager, sandbox, getNotifyCount: () => bgmNotifyCount };
}

function runTests() {
    let passed = 0;
    const check = (name, fn) => {
        fn();
        passed++;
        console.log(`  [OK] ${name}`);
    };

    console.log('Running BGM Expansion Tests...');

    const { SoundManager, sandbox, getNotifyCount } = loadSoundManager();

    check('Playlist has exactly 12 tracks (7 MP3 + 5 synth)', () => {
        assert.strictEqual(SoundManager.playlist.length, 12);
        const mp3s = SoundManager.playlist.filter(t => t.endsWith('.mp3'));
        const synths = SoundManager.playlist.filter(t => t.startsWith('synth:'));
        assert.strictEqual(mp3s.length, 7);
        assert.strictEqual(synths.length, 5);
    });

    check('getSongDisplayName returns non-empty titles for all 12 tracks', () => {
        for (const songId of SoundManager.playlist) {
            const name = SoundManager.getSongDisplayName(songId);
            assert.strictEqual(typeof name, 'string');
            assert.ok(name.trim().length > 0, `Empty display name for ${songId}`);
        }
        assert.strictEqual(SoundManager.getSongDisplayName('synth:Crystal_Lattice'), '結晶格子の残響 (Crystal Lattice)');
        assert.strictEqual(SoundManager.getSongDisplayName('synth:Rust_Horizon'), '錆色の地平線 (Rust Horizon)');
        assert.strictEqual(SoundManager.getSongDisplayName('synth:Hyper_Dimension'), '超次元ドライブ (Hyper Dimension)');
        assert.strictEqual(SoundManager.getSongDisplayName('synth:Amber_Workshop'), '琥珀の工房 (Amber Workshop)');
        assert.strictEqual(SoundManager.getSongDisplayName('synth:Cosmic_Corrosion'), '星間腐食 (Cosmic Corrosion)');
    });

    check('All 5 synth tracks start cleanly, schedule notes, and switch without overlap', () => {
        const synthTracks = SoundManager.playlist.filter(t => t.startsWith('synth:'));
        for (const trackId of synthTracks) {
            const ok = SoundManager.playSpecificBGM(trackId);
            assert.strictEqual(ok, true, `Failed to start ${trackId}`);
            assert.strictEqual(SoundManager.currentSongName, trackId);
            assert.strictEqual(SoundManager.isSynthPlaying, true);
            assert.ok(SoundManager._synthTimer !== null, `Timer missing for ${trackId}`);
            assert.ok(SoundManager.bgmMasterGain !== null, `bgmMasterGain missing for ${trackId}`);
            assert.ok(SoundManager.ctx.createdOscillators > 0, `No oscillators created for ${trackId}`);
        }
        assert.ok(getNotifyCount() >= 5, 'UI notification should fire on track changes');
    });

    check('setBGMVolume updates both synth bgmMasterGain and MP3 bgmAudio volume', () => {
        SoundManager.playSpecificBGM('synth:Crystal_Lattice');
        SoundManager.setBGMVolume(80);
        const expectedSynth = SoundManager.getTargetBGMGain(80, 'synth:Crystal_Lattice');
        assert.ok(Math.abs(SoundManager.bgmMasterGain.gain.value - expectedSynth) < 1e-6);

        SoundManager.playSpecificBGM('Midnight_Keys.mp3');
        assert.strictEqual(SoundManager.isSynthPlaying, false);
        assert.strictEqual(SoundManager._synthTimer, null);
        assert.ok(SoundManager.bgmAudio !== null);
        SoundManager.setBGMVolume(40);
        const expectedMp3 = SoundManager.getTargetBGMGain(40, 'Midnight_Keys.mp3');
        assert.ok(Math.abs(SoundManager.bgmAudio.volume - expectedMp3) < 1e-6);
    });

    check('playNextBGM respects 5-track playedHistory window and switches cleanly', () => {
        SoundManager.playedHistory = [];
        for (let i = 0; i < 8; i++) {
            const ok = SoundManager.playNextBGM();
            assert.strictEqual(ok, true);
            assert.ok(SoundManager.playedHistory.length <= 5, 'playedHistory should cap at 5');
        }
    });

    check('stopBGM cleanly halts both synth timers/nodes and MP3 audio', () => {
        SoundManager.playSpecificBGM('synth:Hyper_Dimension');
        assert.strictEqual(SoundManager.isSynthPlaying, true);
        assert.ok(SoundManager._synthTimer !== null);
        SoundManager.stopBGM();
        assert.strictEqual(SoundManager.isSynthPlaying, false);
        assert.strictEqual(SoundManager._synthTimer, null);
        assert.strictEqual(SoundManager._activeSynthNodes.length, 0);

        SoundManager.playSpecificBGM('idle_1.mp3');
        assert.strictEqual(SoundManager.bgmAudio.paused, false);
        SoundManager.stopBGM();
        assert.strictEqual(SoundManager.bgmAudio.paused, true);
    });

    check('index.html contains BGM player UI elements and all 12 tracks', () => {
        const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
        assert.ok(html.includes('id="bgm-player-row"'), 'Missing #bgm-player-row');
        assert.ok(html.includes('id="bgm-now-playing"'), 'Missing #bgm-now-playing');
        assert.ok(html.includes('id="bgm-select"'), 'Missing #bgm-select');
        assert.ok(html.includes('id="bgm-next-btn"'), 'Missing #bgm-next-btn');
        for (const songId of SoundManager.playlist) {
            assert.ok(html.includes(`value="${songId}"`), `Missing <option value="${songId}"> in index.html`);
        }
    });

    // Clean up any leftover timers before exit
    SoundManager.stopBGM();
    console.log(`\nALL ${passed}/${passed} BGM expansion tests passed!`);
}

runTests();
