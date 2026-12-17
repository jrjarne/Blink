        function safeRenderMathJax(targetEl = null) {
            if (typeof MathJax !== 'undefined' && typeof MathJax.typesetPromise === 'function') {
                const targets = targetEl ? (Array.isArray(targetEl) ? targetEl : [targetEl]) : undefined;
                MathJax.typesetPromise(targets).catch((err) => console.log('MathJax Error:', err));
            }
        }

        // Gemeinsame Kern-Utilities (geteilt von core, games, game-hub, multiplayer, cloud-auth)
        window.escapeHtml = function escapeHtml(str) {
            return String(str || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
        };
        window.genRoomCode = function genRoomCode(len = 4) {
            const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            let out = '';
            for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
            return out;
        };
        window.renderAvatarSafe = function renderAvatarSafe(prof, size = 28) {
            if (typeof getPlayerAvatarSVG === 'function') {
                return getPlayerAvatarSVG(prof || undefined, size);
            }
            return `<span class="inline-flex items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300 font-bold mono" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px">●</span>`;
        };

       // ============================================================================
        // CINEMATIC SOUND-DESIGN (INTERSTELLAR „CORNFIELD CHASE“ · WEB AUDIO API)
        // ============================================================================
        let audioCtx = null;
        let audioOutputGain = null;
        let audioMasterBus = null;
        let audioOrganBus = null;
        let audioReverbBus = null;
        let soundEnabled = localStorage.getItem('blink_sound_enabled') === 'true';
        let musicEnabled = localStorage.getItem('blink_music_enabled') === 'true';
        let soundVolume = parseFloat(localStorage.getItem('blink_sound_volume') || '0.20');
        if (isNaN(soundVolume)) soundVolume = 0.20;
        let cornfieldStep = 0; // Lässt Klicks musikalisch durch das Motiv wandern

        function createCathedralReverb(ctx, duration = 2.8, decay = 2.5) {
            const rate = ctx.sampleRate;
            const preDelay = Math.floor(rate * 0.032); // 32 ms Pre-Delay (Temple Church Raumgefühl)
            const length = Math.floor(rate * duration);
            const impulse = ctx.createBuffer(2, length, rate);

            for (let ch = 0; ch < 2; ch++) {
                const data = impulse.getChannelData(ch);
                let lpState = 0;
                for (let i = 0; i < length; i++) {
                    if (i < preDelay) { data[i] = 0; continue; }
                    const t = (i - preDelay) / (length - preDelay);
                    const env = Math.pow(1 - t, decay);
                    const white = Math.random() * 2 - 1;
                    lpState = lpState * 0.86 + white * 0.14;
                    data[i] = lpState * env * 2.5;
                }
            }
            const convolver = ctx.createConvolver();
            convolver.buffer = impulse;
            return convolver;
        }

        function getAudioContext() {
            if (!audioCtx) {
                const AudioCtor = window.AudioContext || window.webkitAudioContext;
                if (AudioCtor) {
                    audioCtx = new AudioCtor();

                    // Master-Lautstärke (wird über die Einstellungen geregelt)
                    audioOutputGain = audioCtx.createGain();
                    audioOutputGain.gain.value = soundVolume;
                    audioOutputGain.connect(audioCtx.destination);

                    // Transparenter Master-Kompressor für große Dynamik ohne Clipping
                    const comp = audioCtx.createDynamicsCompressor();
                    comp.threshold.value = -15;
                    comp.knee.value = 24;
                    comp.ratio.value = 4.5;
                    comp.attack.value = 0.012;
                    comp.release.value = 0.24;
                    comp.connect(audioOutputGain);

                    audioMasterBus = audioCtx.createGain();
                    audioMasterBus.gain.value = 0.35;
                    audioMasterBus.connect(comp);

                    // Warmer Kirchenorgel-Bus mit sanfter Tiefen-Anhebung
                    const organWarmth = audioCtx.createBiquadFilter();
                    organWarmth.type = 'lowshelf';
                    organWarmth.frequency.value = 170;
                    organWarmth.gain.value = 4.0;

                    audioOrganBus = audioCtx.createGain();
                    audioOrganBus.gain.value = 0.90;
                    audioOrganBus.connect(organWarmth);
                    organWarmth.connect(audioMasterBus);

                    // Kathedralen-Hall (2,8 s, seidig & weit)
                    const reverb = createCathedralReverb(audioCtx, 2.8, 2.5);
                    const hp = audioCtx.createBiquadFilter();
                    hp.type = 'highpass';
                    hp.frequency.value = 125;
                    const lp = audioCtx.createBiquadFilter();
                    lp.type = 'lowpass';
                    lp.frequency.value = 2200;

                    audioReverbBus = audioCtx.createGain();
                    audioReverbBus.gain.value = 0.68;
                    audioReverbBus.connect(reverb);
                    reverb.connect(hp);
                    hp.connect(lp);
                    lp.connect(comp);
                }
            }
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume().catch(() => {});
            }
            return audioCtx;
        }

        function routeCornfield(ctx, node, { pan = 0, wet = 0.72, toOrgan = false } = {}) {
            let target = node;
            if (typeof ctx.createStereoPanner === 'function' && pan !== 0) {
                const panner = ctx.createStereoPanner();
                panner.pan.value = Math.max(-1, Math.min(1, pan));
                node.connect(panner);
                target = panner;
            }
            target.connect(toOrgan ? audioOrganBus : audioMasterBus);
            if (wet > 0 && audioReverbBus) {
                const send = ctx.createGain();
                send.gain.value = wet * 0.35;
                target.connect(send);
                send.connect(audioReverbBus);
            }
        }

        // Glasklares, intimes Interstellar-Klavier / Celesta (mit zartem Filz-Anschlag)
        function playCornfieldKey(ctx, freq, start, duration, volume = 0.075, pan = 0, wet = 0.78) {
            const env = ctx.createGain();
            env.gain.setValueAtTime(0.0001, start);
            env.gain.linearRampToValueAtTime(volume, start + 0.010);
            env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.Q.value = 0.6;
            lp.frequency.setValueAtTime(Math.min(4600, freq * 5.5), start);
            lp.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.6), start + duration);

            env.connect(lp);
            routeCornfield(ctx, lp, { pan, wet, toOrgan: false });

            // Reine, glockenklare Obertöne (Klavier + Hauch von Celesta)
            [
                { mult: 1, amp: 1.00, wave: 'sine',     det:  0 },
                { mult: 1, amp: 0.28, wave: 'triangle', det:  2.5 },
                { mult: 2, amp: 0.24, wave: 'sine',     det: -1.5 },
                { mult: 3, amp: 0.08, wave: 'sine',     det:  0 }
            ].forEach(p => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = p.wave;
                osc.frequency.setValueAtTime(freq * p.mult, start);
                if (p.det) osc.detune.setValueAtTime(p.det, start);
                g.gain.value = p.amp;
                osc.connect(g);
                g.connect(env);
                osc.start(start);
                osc.stop(start + duration + 0.04);
            });
        }

        // Echte Temple-Church-Kirchenorgel (Register: 16' Sub, 8' Prinzipal, 4' Oktave, 2 2/3' Quinte)
        function playTempleOrgan(ctx, freq, start, attack, hold, release, { volume = 0.065, maxFilter = 1900, wet = 0.92, fullStops = true } = {}) {
            const total = attack + hold + release;
            const stops = fullStops
                ? [
                    { mult: 0.5, pan:  0.00, det:  0, wave: 'sine',     amp: 0.65 }, // 16' Sub-Pedal
                    { mult: 1.0, pan: -0.62, det: -5, wave: 'triangle', amp: 0.55 }, // 8' Links
                    { mult: 1.0, pan:  0.62, det:  5, wave: 'triangle', amp: 0.55 }, // 8' Rechts
                    { mult: 1.0, pan:  0.00, det:  0, wave: 'sawtooth', amp: 0.22 }, // 8' Zungen-Wärme
                    { mult: 2.0, pan: -0.35, det:  3, wave: 'sine',     amp: 0.28 }, // 4' Oktave
                    { mult: 3.0, pan:  0.35, det: -3, wave: 'sine',     amp: 0.12 }  // 2 2/3' Quinte (Kathedralen-Glanz)
                ]
                : [
                    { mult: 0.5, pan:  0.00, det:  0, wave: 'sine',     amp: 0.55 },
                    { mult: 1.0, pan: -0.50, det: -4, wave: 'triangle', amp: 0.50 },
                    { mult: 1.0, pan:  0.50, det:  4, wave: 'triangle', amp: 0.50 },
                    { mult: 2.0, pan:  0.00, det:  0, wave: 'sine',     amp: 0.20 }
                ];

            stops.forEach(s => {
                const osc = ctx.createOscillator();
                const lp = ctx.createBiquadFilter();
                const g = ctx.createGain();

                osc.type = s.wave;
                osc.frequency.setValueAtTime(freq * s.mult, start);
                if (s.det) osc.detune.setValueAtTime(s.det, start);

                // Sanfte Orgel-Schwellkasten-Dynamik (öffnet sich nach oben!)
                lp.type = 'lowpass';
                lp.Q.value = 0.75;
                lp.frequency.setValueAtTime(220, start);
                lp.frequency.exponentialRampToValueAtTime(maxFilter, start + attack + hold * 0.6);
                lp.frequency.exponentialRampToValueAtTime(280, start + total);

                g.gain.setValueAtTime(0.0001, start);
                g.gain.linearRampToValueAtTime(volume * s.amp, start + attack);
                g.gain.setValueAtTime(volume * s.amp, start + attack + hold);
                g.gain.exponentialRampToValueAtTime(0.0001, start + total);

                osc.connect(lp);
                lp.connect(g);
                routeCornfield(ctx, g, { pan: s.pan, wet, toOrgan: true });

                osc.start(start);
                osc.stop(start + total + 0.06);
            });
        }

        // Subtiler, organischer Uhrwerk-Impuls (Interstellar Zeit-Motiv)
        function playClockPulse(ctx, start, volume = 0.025) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(1180, start);
            osc.frequency.exponentialRampToValueAtTime(420, start + 0.018);
            g.gain.setValueAtTime(0.0001, start);
            g.gain.linearRampToValueAtTime(volume, start + 0.002);
            g.gain.exponentialRampToValueAtTime(0.0001, start + 0.024);
            osc.connect(g);
            routeCornfield(ctx, g, { pan: 0, wet: 0.25, toOrgan: false });
            osc.start(start);
            osc.stop(start + 0.03);
        }

        // Gemeinsame Cornfield-Chase-Progression (a-Moll: Fmaj7 → G6 → Am → Em/G)
        // Wird sowohl vom Soundtrack als auch von den Karten-Sounds (passend & unpassend) genutzt
       const CORNFIELD_BARS = [
            {
                bass: 87.31, pad: 174.61, fifth: 261.63, // F2 / F3 / C4
                arp: [440.00, 659.25, 440.00, 659.25, 440.00, 659.25], // A4 - E5 Pendel
                high: [880.00, 659.25], top: 880.00,
                goodNotes: [523.25, 659.25, 440.00], // C5, E5, A4 (sanft im selben Register)
                errPair: [349.23, 329.63]            // F4 → E4 (rein diatonisch a-Moll)
            },
            {
                bass: 98.00, pad: 196.00, fifth: 293.66, // G2 / G3 / D4
                arp: [493.88, 659.25, 493.88, 659.25, 493.88, 659.25], // H4 - E5 Pendel
                high: [987.77, 659.25], top: 987.77,
                goodNotes: [587.33, 659.25, 493.88], // D5, E5, H4
                errPair: [293.66, 261.63]            // D4 → C4 (rein diatonisch a-Moll)
            },
            {
                bass: 110.00, pad: 220.00, fifth: 329.63, // A2 / A3 / E4
                arp: [523.25, 659.25, 523.25, 659.25, 523.25, 659.25], // C5 - E5 Pendel
                high: [1046.50, 659.25], top: 1046.50,
                goodNotes: [523.25, 659.25, 440.00], // C5, E5, A4
                errPair: [261.63, 246.94]            // C4 → H3 (rein diatonisch a-Moll)
            },
            {
                bass: 98.00, pad: 196.00, fifth: 329.63, // G2 / G3 / E4 (Em/G Schwebung)
                arp: [587.33, 659.25, 523.25, 659.25, 493.88, 659.25], // D5-E5-C5-E5-H4-E5 Abstieg
                high: [1174.66, 987.77], top: 987.77,
                goodNotes: [587.33, 493.88, 659.25], // D5, H4, E5
                errPair: [329.63, 293.66]            // E4 → D4 (rein diatonisch a-Moll)
            }
        ];

        function getQuantizedSoundTime(ctx, maxSnapSec = 0.085) {
            const now = ctx.currentTime;
            if (!gameMusicState.active || !gameMusicState.nextNoteTime) return now;
            const eighth = gameMusicState.eighthSec || 0.254;
            const halfStep = eighth * 0.5;
            let t = gameMusicState.nextNoteTime;
            while (t - halfStep > now + 0.005) t -= halfStep;
            const delta = t - now;
            return (delta > 0.004 && delta <= maxSnapSec) ? t : now;
        }

        function playSoftOrchestralPlayTone(ctx, dest, freq, startTime) {
            const osc = ctx.createOscillator();
            const lp = ctx.createBiquadFilter();
            const env = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, startTime);
            lp.type = 'lowpass';
            lp.Q.value = 0.5;
            lp.frequency.setValueAtTime(1050, startTime);
            lp.frequency.exponentialRampToValueAtTime(420, startTime + 0.42);
            env.gain.setValueAtTime(0.0001, startTime);
            env.gain.linearRampToValueAtTime(0.014, startTime + 0.026);
            env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.44);
            osc.connect(lp);
            lp.connect(env);
            env.connect(dest);
            if (audioReverbBus) {
                const send = ctx.createGain();
                send.gain.value = 0.58;
                env.connect(send);
                send.connect(audioReverbBus);
            }
            osc.start(startTime);
            osc.stop(startTime + 0.48);
        }

        function playSoftOrchestralErrorTone(ctx, dest, bassFreq, hiErr, loErr, startTime) {
            // Tiefer, gedämpfter Cello-/Kontrabass-Impuls auf dem Grundton des laufenden Takts
            const lowOsc = ctx.createOscillator();
            const lowLp = ctx.createBiquadFilter();
            const lowEnv = ctx.createGain();
            lowOsc.type = 'triangle';
            lowOsc.frequency.setValueAtTime(bassFreq, startTime);
            lowLp.type = 'lowpass';
            lowLp.frequency.setValueAtTime(260, startTime);
            lowLp.frequency.exponentialRampToValueAtTime(125, startTime + 0.30);
            lowEnv.gain.setValueAtTime(0.0001, startTime);
            lowEnv.gain.linearRampToValueAtTime(0.022, startTime + 0.022);
            lowEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.32);
            lowOsc.connect(lowLp);
            lowLp.connect(lowEnv);
            lowEnv.connect(dest);
            if (audioReverbBus) {
                const send = ctx.createGain();
                send.gain.value = 0.38;
                lowEnv.connect(send);
                send.connect(audioReverbBus);
            }
            lowOsc.start(startTime);
            lowOsc.stop(startTime + 0.36);

            // Sehr leiser, eine Oktave tiefer gedämpfter Seufzer (lässt die obere Klavier-Melodie unberührt)
            const sighOsc = ctx.createOscillator();
            const sighLp = ctx.createBiquadFilter();
            const sighEnv = ctx.createGain();
            sighOsc.type = 'sine';
            sighOsc.frequency.setValueAtTime(hiErr * 0.5, startTime);
            sighOsc.frequency.exponentialRampToValueAtTime(loErr * 0.5, startTime + 0.22);
            sighLp.type = 'lowpass';
            sighLp.frequency.setValueAtTime(380, startTime);
            sighEnv.gain.setValueAtTime(0.0001, startTime);
            sighEnv.gain.linearRampToValueAtTime(0.011, startTime + 0.024);
            sighEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.28);
            sighOsc.connect(sighLp);
            sighLp.connect(sighEnv);
            sighEnv.connect(dest);
            sighOsc.start(startTime);
            sighOsc.stop(startTime + 0.32);
        }

        const _soundLastPlayedMs = {};
        function playSound(type = 'tick') {
            // Bei Sieg darf der warme Schlussakkord auch erklingen, wenn nur der Soundtrack an war
            const allowMusicResolution = (type === 'win') && musicEnabled &&
                (gameMusicState.active || (performance.now() - (gameMusicState.lastStopAt || 0) < 1200));
            if (!soundEnabled && !allowMusicResolution) return;

            // Globaler Doppel-Sound-Schutz: verhindert, dass mehrere Klick-Handler denselben Sound doppelt abfeuern
            const nowMs = performance.now();
            const cooldownMs = (type === 'tick') ? 120 : ((type === 'play' || type === 'error') ? 65 : 0);
            if (cooldownMs > 0) {
                const prevMs = _soundLastPlayedMs[type] || 0;
                if (nowMs - prevMs < cooldownMs) return;
                _soundLastPlayedMs[type] = nowMs;
            }

            try {
                const ctx = getAudioContext();
                if (!ctx || !audioMasterBus) return;
                const now = ctx.currentTime;

                const motifLow = [440.00, 493.88, 523.25, 493.88];
                const motifBass = [174.61, 196.00, 220.00, 196.00];
                const activeBarIdx = gameMusicState.active ? gameMusicState.currentBarIdx : (cornfieldStep % 4);
                const bar = CORNFIELD_BARS[activeBarIdx] || CORNFIELD_BARS[0];
                const musicPlaying = Boolean(gameMusicState.active && musicEnabled);

                if (type === 'tick') {
                    const step = cornfieldStep % 4;
                    cornfieldStep++;
                    if (musicPlaying) {
                        // Wenn Musik läuft: nur ein hauchzarter Impuls, damit nichts übertönt oder hakt
                        playClockPulse(ctx, now, 0.011);
                        playCornfieldKey(ctx, bar.arp[step % bar.arp.length], now, 0.35, 0.014, 0, 0.88);
                    } else {
                        // Einzelner, klarer Klick-Impuls ohne verzögerte zweite Echo-Note
                        playClockPulse(ctx, now, 0.020);
                        playCornfieldKey(ctx, motifLow[step], now, 0.42, 0.044, 0, 0.76);
                        playTempleOrgan(ctx, motifBass[step], now, 0.05, 0.03, 0.28, { volume: 0.020, maxFilter: 680, wet: 0.70, fullStops: false });
                    }

                } else if (type === 'play') {
                    // Passende Karte: organischer Orchester-Akzent exakt auf den Akkordtönen des laufenden Takts
                    const noteIdx = cornfieldStep % bar.goodNotes.length;
                    cornfieldStep++;
                    const qTime = musicPlaying ? getQuantizedSoundTime(ctx, 0.075) : now;
                    const pan = (cornfieldStep % 2 === 0) ? -0.22 : 0.22;

                    if (musicPlaying && gameMusicState.musicGain) {
                        const dest = gameMusicState.musicGain;
                        playSoftOrchestralPlayTone(ctx, dest, bar.goodNotes[noteIdx], qTime);
                    } else {
                        playCornfieldKey(ctx, bar.goodNotes[noteIdx], now, 0.78, 0.028, pan, 0.90);
                        playTempleOrgan(ctx, bar.pad, now, 0.08, 0.08, 0.40, { volume: 0.015, maxFilter: 680, wet: 0.90, fullStops: false });
                    }

                } else if (type === 'flip') {
                    // Überlagerungs-Schutz beim schnellen Klicken auf die Hero-Karten:
                    // Voller Orgel+Wellen-Sound nur mit Cooldown; schnelle Klicks spielen einzelne,
                    // aufsteigende, knackige Töne ohne Klang-Matsch.
                    const tMs = performance.now();
                    if (!window._heroFlipSoundState) {
                        window._heroFlipSoundState = { lastWaveMs: 0, lastNoteMs: 0 };
                    }
                    const st = window._heroFlipSoundState;
                    const turbo = typeof window._currentHeroTurbo === 'number' ? window._currentHeroTurbo : 0;

                    if (turbo >= 10) {
                        // 10. Turbo-Spin: Einmaliger, klarer Cluster-Akkord
                        st.lastWaveMs = tMs;
                        st.lastNoteMs = tMs;
                        const chord = [440.00, 523.25, 659.25, 783.99, 880.00];
                        chord.forEach((f, idx) => {
                            playCornfieldKey(ctx, f, now + idx * 0.045, 1.35, 0.052, (idx - 2) * 0.22, 0.88);
                        });
                        playTempleOrgan(ctx, 110.00, now, 0.20, 0.35, 1.10, { volume: 0.055, maxFilter: 1350, wet: 0.90, fullStops: true });
                    } else if (turbo === 0 && (tMs - st.lastWaveMs) > 1350) {
                        // Normaler erster Klick: voller eleganter Flip-Sound (mit Cooldown)
                        st.lastWaveMs = tMs;
                        st.lastNoteMs = tMs;
                        playTempleOrgan(ctx, 87.31, now, 0.24, 0.18, 0.65, { volume: 0.058, maxFilter: 1180, wet: 0.88, fullStops: true });
                        const wave = [
                            { f: 440.00, t: 0.00, p: -0.35 },
                            { f: 659.25, t: 0.10, p:  0.35 },
                            { f: 493.88, t: 0.20, p: -0.25 },
                            { f: 659.25, t: 0.30, p:  0.25 }
                        ];
                        wave.forEach(n => playCornfieldKey(ctx, n.f, now + n.t, 0.72, 0.050, n.p, 0.86));
                    } else if ((tMs - st.lastNoteMs) > 95) {
                        // Schneller Turbo-Spin: ein sauberer, ansteigender Ton ohne Überlagerung
                        st.lastNoteMs = tMs;
                        const scale = [440.00, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880.00, 987.77, 1046.50];
                        const freq = scale[Math.min(scale.length - 1, Math.max(0, turbo))];
                        const pan = (turbo % 2 === 0 ? -0.25 : 0.25);
                        playCornfieldKey(ctx, freq, now, 0.42, 0.052, pan, 0.80);
                    }

                } else if (type === 'clusterDepart') {
                    // Subtiler, sanfter Ausflug-Sound (zartes absteigendes Echo + hauchdünner Luftzug)
                    playCornfieldKey(ctx, 659.25, now, 0.72, 0.026, -0.32, 0.88);
                    playCornfieldKey(ctx, 440.00, now + 0.11, 0.90, 0.020, 0.32, 0.90);

                    const bufLen = Math.floor(ctx.sampleRate * 0.48);
                    const nBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
                    const data = nBuf.getChannelData(0);
                    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1);
                    const src = ctx.createBufferSource();
                    src.buffer = nBuf;
                    const flt = ctx.createBiquadFilter();
                    flt.type = 'bandpass';
                    flt.Q.setValueAtTime(1.8, now);
                    flt.frequency.setValueAtTime(920, now);
                    flt.frequency.exponentialRampToValueAtTime(240, now + 0.46);
                    const g = ctx.createGain();
                    g.gain.setValueAtTime(0.0001, now);
                    g.gain.linearRampToValueAtTime(0.018, now + 0.09);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
                    src.connect(flt);
                    flt.connect(g);
                    g.connect(ctx.destination);
                    src.start(now);
                    src.stop(now + 0.48);

                } else if (type === 'error') {
                    // Unpassende Karte: gedämpfter, dunkler Orchester-Vorhalt in a-Moll (klar hörbar, aber Teil des Themes)
                    const [hiErr, loErr] = bar.errPair;
                    const qTime = musicPlaying ? getQuantizedSoundTime(ctx, 0.07) : now;

                    if (musicPlaying && gameMusicState.musicGain) {
                        const dest = gameMusicState.musicGain;
                        playSoftOrchestralErrorTone(ctx, dest, bar.bass, hiErr, loErr, qTime);
                    } else {
                        playTempleOrgan(ctx, bar.bass, now, 0.05, 0.10, 0.42, { volume: 0.032, maxFilter: 340, wet: 0.88, fullStops: false });
                        playCornfieldKey(ctx, hiErr, now, 0.32, 0.026, -0.16, 0.86);
                        playCornfieldKey(ctx, loErr, now + 0.085, 0.46, 0.022, 0.16, 0.90);
                    }

                } else if (type === 'win') {
     // Wenn der Soundtrack gerade taktgenau ausklingt, übernimmt er die Dur-Auflösung nahtlos auf der Eins
     if (gameMusicState.endingPhase === 'cadence') {
       gameMusicState.endingOutcome = 'win';
       return;
     }
     if (gameMusicState.endingPhase === 'coda' && (performance.now() - (gameMusicState.lastStopAt || 0) < 1600)) {
       return;
     }
                    // Warme Auflösung in einen leuchtenden A-Dur(add9)-Kathedralen-Schlussakkord
                    const arp = [
                        { f: 440.00, t: 0.00, p: -0.42 }, // A4
                        { f: 659.25, t: 0.13, p:  0.42 }, // E5
                        { f: 554.37, t: 0.26, p: -0.32 }, // C#5 (warme Dur-Aufhellung!)
                        { f: 659.25, t: 0.39, p:  0.32 }, // E5
                        { f: 880.00, t: 0.54, p:  0.00 }  // A5 Gipfel
                    ];
                    arp.forEach((n, idx) => {
                        const v = 0.046 + idx * 0.004;
                        playCornfieldKey(ctx, n.f, now + n.t, idx === arp.length - 1 ? 2.4 : 1.15, v, n.p, 0.92);
                    });

                    // Warmer, weit ausklingender Kathedralen-Schlussakkord (A2 + A3 + E4 + H4 + C#5)
                    playTempleOrgan(ctx, 110.00, now + 0.18, 0.45, 0.95, 2.00, { volume: 0.095, maxFilter: 2250, wet: 0.95, fullStops: true });  // A2 + 16' A1
                    playTempleOrgan(ctx, 220.00, now + 0.22, 0.45, 0.90, 1.95, { volume: 0.068, maxFilter: 2400, wet: 0.95, fullStops: true });  // A3
                    playTempleOrgan(ctx, 329.63, now + 0.26, 0.45, 0.88, 1.90, { volume: 0.056, maxFilter: 2500, wet: 0.95, fullStops: false }); // E4
                    playTempleOrgan(ctx, 493.88, now + 0.32, 0.48, 0.82, 1.85, { volume: 0.032, maxFilter: 2550, wet: 0.95, fullStops: false }); // H4 (add9)
                    playTempleOrgan(ctx, 554.37, now + 0.38, 0.52, 0.80, 1.85, { volume: 0.036, maxFilter: 2450, wet: 0.95, fullStops: false }); // C#5 (warme Auflösung)
                }
            } catch (e) {}
        }

        function updateSoundButtonUI() {
            const chk = document.getElementById('chk-sound-enabled');
            const slider = document.getElementById('range-sound-volume');
            const lbl = document.getElementById('sound-volume-label');
            const pct = Math.round(soundVolume * 100);
            if (chk) chk.checked = soundEnabled;
            const mChk = document.getElementById('chk-music-enabled');
            if (mChk) mChk.checked = musicEnabled;
            if (slider) { slider.value = pct; slider.style.setProperty('--range-fill', `${pct}%`); }
            if (lbl) lbl.textContent = `${pct} %`;
        }

        function setSoundEnabled(enabled) {
            soundEnabled = Boolean(enabled);
            localStorage.setItem('blink_sound_enabled', soundEnabled ? 'true' : 'false');
            updateSoundButtonUI();
            if (soundEnabled) playSound('tick');
        }

        function setSoundVolume(rawPct) {
            const pct = Math.max(0, Math.min(100, parseInt(rawPct, 10) || 0));
            soundVolume = pct / 100;
            localStorage.setItem('blink_sound_volume', String(soundVolume));
            if (audioOutputGain && audioCtx) {
                audioOutputGain.gain.setTargetAtTime(soundVolume, audioCtx.currentTime, 0.02);
            }
            const lbl = document.getElementById('sound-volume-label');
            if (lbl) lbl.textContent = `${pct} %`;
        }

        function playTestSound() {
            if (!soundEnabled) {
                setSoundEnabled(true);
            } else {
                playSound('flip');
            }
        }

// ============================================================================
 // ADAPTIVER CORNFIELD-CHASE-SOUNDTRACK (NAHTLOSES AUSPENDELN AM ENDE)
 // ============================================================================
 const gameMusicState = {
   active: false,
   mode: null,
   timer: null,
   step: 0,
   nextNoteTime: 0,
   eighthSec: 60 / 116 / 2,
   currentBarIdx: 0,
   currentTension: 0,
   targetTension: 0.04,
   lastStopAt: 0,
   endingPhase: 'none',      // 'none' | 'cadence' | 'coda'
   endingOutcome: 'resolve', // 'resolve' | 'win'
   endingBarIdx: 0,
   endingStepsTotal: 0,
   endingStepsDone: 0,
   musicGain: null,
   musicComp: null
 };

 // Berechnet den Spielfortschritt (0.0 = entspannter Start, 1.0 = fokussiertes Finale)
 function computeLiveMusicTension(mode) {
   try {
     if (mode === 'arena' && typeof gameState !== 'undefined' && gameState.isRunning) {
       const pRem = (gameState.playerDeck ? gameState.playerDeck.length : 0) + (gameState.playerHand ? gameState.playerHand.length : 0);
       const hasOpp = gameState.mode === 'ai' || gameState.mode === 'online';
       const aRem = hasOpp ? ((gameState.aiDeck ? gameState.aiDeck.length : 0) + (gameState.aiHand ? gameState.aiHand.length : 0)) : 99;
       const maxInitial = hasOpp ? 29 : 30;
       const minRem = Math.min(pRem, aRem);

       const rawProgress = Math.min(1, Math.max(0, (maxInitial - minRem) / Math.max(1, maxInitial - 1)));
       let t = Math.pow(rawProgress, 1.25);
       if (gameState.streak >= 3) t += 0.06;
       return Math.min(1, Math.max(0, t));
     }

     if (mode === 'verhoer' && typeof vhState !== 'undefined' && vhState.isRunning && typeof getMaxClusterSubsetSize === 'function') {
       const pProg = getMaxClusterSubsetSize(vhState.playerHand, vhState.playerTrios);
       const bProg = getMaxClusterSubsetSize(vhState.aiHand, vhState.aiTrios);
       const maxProg = Math.max(pProg, bProg);
       let t = maxProg <= 2 ? 0.06 : (maxProg === 3 ? 0.42 : (maxProg === 4 ? 0.82 : 1.0));
       if (vhState.phase === 'interrogation') t = Math.min(1.0, t + 0.14);
       return t;
     }

     if (mode === 'daily' && typeof dailyState !== 'undefined' && dailyState.solutions.length > 0) {
       return Math.min(1, Math.max(0.05, dailyState.foundKeys.size / dailyState.solutions.length));
     }

     if (mode === 'sudoku' && typeof sudokuState !== 'undefined' && !sudokuState.solved) {
       const filled = sudokuState.board.filter(Boolean).length;
       const totalEmpty = Math.max(1, sudokuState.emptyCount || 10);
       const placed = Math.max(0, filled - (25 - totalEmpty));
       return Math.min(1, Math.max(0.05, placed / totalEmpty));
     }

     if (mode === 'endgame' && typeof endgameState !== 'undefined' && endgameState.status === 'playing') {
       const rem = endgameState.hand.length;
       if (rem <= 1) return 0.90;
       if (rem === 2) return 0.65;
       if (rem === 3) return 0.35;
       return 0.08;
     }

     if (mode === 'cascade' && typeof cascadeState !== 'undefined' && !cascadeState.gameOver) {
       let filled = 0;
       let topDanger = false;
       for (let r = 0; r < 5; r++) {
         for (let c = 0; c < 5; c++) {
           if (cascadeState.board[r] && cascadeState.board[r][c]) {
             filled++;
             if (r <= 1) topDanger = true;
           }
         }
       }
       let t = Math.max(0.05, (filled - 5) / 15);
       if (topDanger) t = Math.max(t, 0.82);
       return Math.min(1, t);
     }
   } catch (e) {}
   return 0.05;
 }

 function ensureMusicComp(ctx) {
   if (!gameMusicState.musicComp && ctx && audioOutputGain) {
     const comp = ctx.createDynamicsCompressor();
     comp.threshold.value = -15;
     comp.knee.value = 22;
     comp.ratio.value = 4.0;
     comp.attack.value = 0.015;
     comp.release.value = 0.25;
     comp.connect(audioOutputGain);
     gameMusicState.musicComp = comp;
   }
   return gameMusicState.musicComp;
 }

 function createFreshMusicBus(ctx) {
   const comp = ensureMusicComp(ctx);
   if (!comp) return null;
   const bus = ctx.createGain();
   bus.gain.value = 0.0001;
   bus.connect(comp);
   gameMusicState.musicGain = bus;
   return bus;
 }

 // Warmes, intimes Filz-Klavier (Cornfield Chase)
 function playMusicKey(ctx, dest, freq, start, duration, volume, pan = 0, brightness = 3.8) {
   const env = ctx.createGain();
   env.gain.setValueAtTime(0.0001, start);
   env.gain.linearRampToValueAtTime(volume, start + 0.009);
   env.gain.exponentialRampToValueAtTime(volume * 0.42, start + duration * 0.35);
   env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

   const lp = ctx.createBiquadFilter();
   lp.type = 'lowpass';
   lp.Q.value = 0.6;
   lp.frequency.setValueAtTime(Math.min(4000, freq * brightness), start);
   lp.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.35), start + duration);

   env.connect(lp);
   let target = lp;
   if (typeof ctx.createStereoPanner === 'function' && pan !== 0) {
     const panner = ctx.createStereoPanner();
     panner.pan.value = pan;
     lp.connect(panner);
     target = panner;
   }
   target.connect(dest);
   if (audioReverbBus) {
     const send = ctx.createGain();
     send.gain.value = 0.48;
     target.connect(send);
     send.connect(audioReverbBus);
   }

   [
     { mult: 1, amp: 1.00, wave: 'sine',     det: 0 },
     { mult: 1, amp: 0.26, wave: 'triangle', det: 2.0 },
     { mult: 2, amp: 0.20, wave: 'sine',     det: -1.5 },
     { mult: 3, amp: 0.05, wave: 'sine',     det: 0.8 }
   ].forEach(p => {
     const osc = ctx.createOscillator();
     const g = ctx.createGain();
     osc.type = p.wave;
     osc.frequency.setValueAtTime(freq * p.mult, start);
     if (p.det) osc.detune.setValueAtTime(p.det, start);
     g.gain.value = p.amp;
     osc.connect(g);
     g.connect(env);
     osc.start(start);
     osc.stop(start + duration + 0.05);
   });
 }

 // Sanfte, warme Temple-Church-Orgel
 function playMusicOrganPad(ctx, dest, freq, start, duration, volume, maxFilter = 1050, fullStops = false) {
   const stops = fullStops
     ? [
         { mult: 0.5, amp: 0.60, wave: 'sine',     det: 0,    pan: 0.00 },
         { mult: 1.0, amp: 0.48, wave: 'triangle', det: -4.0, pan: -0.52 },
         { mult: 1.0, amp: 0.48, wave: 'triangle', det: 4.0,  pan: 0.52 },
         { mult: 1.0, amp: 0.14, wave: 'sawtooth', det: 0,    pan: 0.00 },
         { mult: 2.0, amp: 0.20, wave: 'sine',     det: 2.5,  pan: -0.25 },
         { mult: 3.0, amp: 0.07, wave: 'sine',     det: -2.5, pan: 0.25 }
       ]
     : [
         { mult: 0.5, amp: 0.55, wave: 'sine',     det: 0,    pan: 0.00 },
         { mult: 1.0, amp: 0.46, wave: 'triangle', det: -3.5, pan: -0.42 },
         { mult: 1.0, amp: 0.46, wave: 'triangle', det: 3.5,  pan: 0.42 },
         { mult: 2.0, amp: 0.15, wave: 'sine',     det: 0,    pan: 0.00 }
       ];

   stops.forEach(s => {
     const osc = ctx.createOscillator();
     const lp = ctx.createBiquadFilter();
     const g = ctx.createGain();

     osc.type = s.wave;
     osc.frequency.setValueAtTime(freq * s.mult, start);
     if (s.det) osc.detune.setValueAtTime(s.det, start);

     lp.type = 'lowpass';
     lp.Q.value = 0.65;
     lp.frequency.setValueAtTime(200, start);
     lp.frequency.exponentialRampToValueAtTime(maxFilter, start + duration * 0.42);
     lp.frequency.exponentialRampToValueAtTime(240, start + duration);

     g.gain.setValueAtTime(0.0001, start);
     g.gain.linearRampToValueAtTime(volume * s.amp, start + Math.min(0.24, duration * 0.25));
     g.gain.setValueAtTime(volume * s.amp, start + duration * 0.65);
     g.gain.exponentialRampToValueAtTime(0.0001, start + duration);

     osc.connect(lp);
     lp.connect(g);

     let target = g;
     if (typeof ctx.createStereoPanner === 'function' && s.pan !== 0) {
       const panner = ctx.createStereoPanner();
       panner.pan.value = s.pan;
       g.connect(panner);
       target = panner;
     }
     target.connect(dest);
     if (audioReverbBus) {
       const send = ctx.createGain();
       send.gain.value = fullStops ? 0.55 : 0.44;
       target.connect(send);
       send.connect(audioReverbBus);
     }

     osc.start(start);
     osc.stop(start + duration + 0.08);
   });
 }

 function playMusicPulseBass(ctx, dest, freq, start, duration, volume = 0.020, cutoff = 320) {
   const osc = ctx.createOscillator();
   const lp = ctx.createBiquadFilter();
   const g = ctx.createGain();
   osc.type = 'triangle';
   osc.frequency.setValueAtTime(freq, start);
   lp.type = 'lowpass';
   lp.frequency.setValueAtTime(cutoff, start);
   lp.frequency.exponentialRampToValueAtTime(130, start + duration);
   g.gain.setValueAtTime(0.0001, start);
   g.gain.linearRampToValueAtTime(volume, start + 0.015);
   g.gain.exponentialRampToValueAtTime(0.0001, start + duration);
   osc.connect(lp);
   lp.connect(g);
   g.connect(dest);
   osc.start(start);
   osc.stop(start + duration + 0.03);
 }

 function playMusicTick(ctx, dest, start, volume = 0.014) {
   const osc = ctx.createOscillator();
   const g = ctx.createGain();
   osc.type = 'triangle';
   osc.frequency.setValueAtTime(1180, start);
   osc.frequency.exponentialRampToValueAtTime(410, start + 0.015);
   g.gain.setValueAtTime(0.0001, start);
   g.gain.linearRampToValueAtTime(volume, start + 0.002);
   g.gain.exponentialRampToValueAtTime(0.0001, start + 0.022);
   osc.connect(g);
   g.connect(dest);
   osc.start(start);
   osc.stop(start + 0.03);
 }

 function startGameMusic(mode = 'arena') {
   if (!musicEnabled) return;
   if (gameMusicState.active && gameMusicState.mode === mode && gameMusicState.endingPhase === 'none') return;
   stopGameMusic(true);

   try {
     const ctx = getAudioContext();
     if (!ctx) return;
     const dest = createFreshMusicBus(ctx);
     if (!dest) return;

     const now = ctx.currentTime;
     dest.gain.setValueAtTime(0.0001, now);
     dest.gain.linearRampToValueAtTime(0.86, now + 1.1);

     gameMusicState.active = true;
     gameMusicState.mode = mode;
     gameMusicState.endingPhase = 'none';
     gameMusicState.endingOutcome = 'resolve';
     gameMusicState.endingBarIdx = 0;
     gameMusicState.endingStepsTotal = 0;
     gameMusicState.endingStepsDone = 0;
     gameMusicState.step = 0;
     gameMusicState.eighthSec = 60 / 116 / 2;
     gameMusicState.nextNoteTime = now + 0.05;
     gameMusicState.currentBarIdx = 0;
     gameMusicState.currentTension = 0;
     gameMusicState.targetTension = computeLiveMusicTension(mode);

     const scheduleStep = (t) => {
       const s = gameMusicState.step;
       const isEnding = gameMusicState.endingPhase === 'cadence';
       // Beim Ausklingen bleibt exakt die laufende Harmonie stehen → 0 % Akkord-Sprung!
       const barIdx = isEnding ? gameMusicState.endingBarIdx : (Math.floor(s / 6) % 4);
       const beatInBar = s % 6;
       gameMusicState.currentBarIdx = barIdx;
       const bar = CORNFIELD_BARS[barIdx];

       if (beatInBar === 0 && !isEnding) {
         gameMusicState.targetTension = computeLiveMusicTension(gameMusicState.mode);
       }
       gameMusicState.currentTension += (gameMusicState.targetTension - gameMusicState.currentTension) * 0.14;
       const tension = gameMusicState.currentTension;

       // --- NAHTLOSES AUSPENDELN IM SELBEN RHYTHMUS & IN DERSELBEN HARMONIE ---
       if (isEnding) {
         const idx = gameMusicState.endingStepsDone;
         const total = Math.max(1, gameMusicState.endingStepsTotal);
         const isFinalNote = idx >= total - 1;
         const progress = (idx + 1) / total; // 0 → 1

         // Organisches, kaum merkliches Ritardando (+5 % bis +16 %)
         const liveBpm = (116 + tension * 5) * (1 - progress * 0.14);
         const stepDur = 60 / liveBpm / 2;
         gameMusicState.eighthSec = stepDur;

         const pan = isFinalNote ? 0 : ((beatInBar % 2 === 0) ? -0.24 : 0.24);
         const baseVol = 0.042 + tension * 0.012;
         const noteVol = baseVol * (1 - progress * 0.42);
         const noteDur = isFinalNote ? 1.65 : stepDur * 3.1;
         const brightness = (3.4 + tension * 1.4) * (1 - progress * 0.24);

         // Exakt der nächste natürliche Pendel-Ton aus dem laufenden Takt
         playMusicKey(audioCtx, dest, bar.arp[beatInBar], t, noteDur, noteVol, pan, brightness);

         if (isFinalNote) {
           // Auf dem letzten Ton: hauchzarter, harmonisch identischer Nachklang
           if (gameMusicState.endingOutcome === 'win') {
             // Eine einzige, glasklare Konsonanz-Oktave exakt aus demselben Takt (kein Akkordbruch!)
             playMusicKey(audioCtx, dest, bar.high[0], t + 0.025, 1.75, 0.020, 0.12, 3.6);
           }
           // Federleichtes Orgel-Atem-Polster auf genau demselben Grundton, damit kein Loch entsteht
           playMusicOrganPad(audioCtx, dest, bar.bass, t, 1.55, 0.016 + tension * 0.012, 620, false);

           // Scheduler beenden & Bus ab t + 0.65s komplett klickfrei in die Stille gleiten lassen
           gameMusicState.endingPhase = 'coda';
           if (gameMusicState.timer) {
             clearInterval(gameMusicState.timer);
             gameMusicState.timer = null;
           }
           dest.gain.setTargetAtTime(0.0001, t + 0.65, 0.34);
           setTimeout(() => {
             if (gameMusicState.endingPhase === 'coda' && gameMusicState.musicGain === dest) {
               gameMusicState.endingPhase = 'none';
             }
           }, Math.round((t + 2.2 - audioCtx.currentTime) * 1000));
         }

         gameMusicState.endingStepsDone++;
         gameMusicState.step++;
         return stepDur;
       }

       // --- REGULÄRER CORNFIELD-CHASE-VERLAUF ---
       const liveBpm = 116 + tension * 5;
       const stepDur = 60 / liveBpm / 2;
       gameMusicState.eighthSec = stepDur;

       // 1. Filz-Klavier (3/4-Pendel – immer im Vordergrund)
       const pan = (beatInBar % 2 === 0) ? -0.28 : 0.28;
       const accent = beatInBar === 0 ? 1.18 : (beatInBar === 3 ? 1.04 : 0.88);
       playMusicKey(
         audioCtx, dest, bar.arp[beatInBar], t,
         stepDur * (3.2 - tension * 0.45),
         (0.042 + tension * 0.014) * accent, pan, 3.4 + tension * 1.6
       );

       // 2. Subtiles Interstellar-Uhrwerk
       if (beatInBar % 2 === 0) {
         playMusicTick(audioCtx, dest, t, (beatInBar === 0 ? 0.014 : 0.008) + tension * 0.005);
       } else if (tension >= 0.78) {
         playMusicTick(audioCtx, dest, t, 0.006 + (tension - 0.78) * 0.012);
       }

       // 3. Weicher Bass-Puls ab ca. 35 % Fortschritt
       if (tension >= 0.35) {
         const bassFactor = Math.min(1, (tension - 0.35) / 0.65);
         const pulseVol = 0.008 + bassFactor * 0.020;
         playMusicPulseBass(audioCtx, dest, bar.bass, t, stepDur * 0.92, beatInBar === 0 ? pulseVol * 1.2 : pulseVol, 240 + bassFactor * 200);
       }

       // 4. Warme, maßvolle Temple-Church-Orgel
       if (beatInBar === 0 && tension >= 0.24) {
         const barDur = stepDur * 6.35;
         const orgFactor = Math.min(1, (tension - 0.24) / 0.76);
         const fullStops = tension >= 0.62;
         playMusicOrganPad(audioCtx, dest, bar.bass, t, barDur, 0.018 + orgFactor * 0.046, 440 + orgFactor * 1150, fullStops);

         if (tension >= 0.45) {
           playMusicOrganPad(audioCtx, dest, bar.pad, t, barDur, 0.014 + orgFactor * 0.026, 760 + orgFactor * 950, false);
         }
         if (tension >= 0.72) {
           playMusicOrganPad(audioCtx, dest, bar.fifth, t, barDur, 0.010 + orgFactor * 0.016, 1100 + orgFactor * 700, false);
         }
       }

       // 5. Zarte hohe Klavier-Oktav-Gegenmelodie im letzten Drittel
       if (tension >= 0.60 && (beatInBar === 0 || (tension >= 0.84 && beatInBar === 4))) {
         const note = beatInBar === 0 ? bar.high[0] : bar.high[1];
         const highVol = 0.014 + Math.min(1, (tension - 0.60) / 0.40) * 0.016;
         playMusicKey(audioCtx, dest, note, t, stepDur * 4.2, highVol, 0.14, 4.6);
       }

       gameMusicState.step++;
       return stepDur;
     };

     const runScheduler = () => {
       if ((!gameMusicState.active && gameMusicState.endingPhase !== 'cadence') || !musicEnabled || !audioCtx) return;
       const nowTime = audioCtx.currentTime;
       if (gameMusicState.nextNoteTime < nowTime - 0.25) {
         gameMusicState.nextNoteTime = nowTime + 0.03;
       }
       const scheduleAheadSec = 0.14;
       while (gameMusicState.nextNoteTime < nowTime + scheduleAheadSec) {
         const stepDur = scheduleStep(gameMusicState.nextNoteTime);
         gameMusicState.nextNoteTime += stepDur;
         if (gameMusicState.endingPhase === 'coda') break;
       }
     };

     runScheduler();
     gameMusicState.timer = setInterval(runScheduler, 35);
   } catch (e) {}
 }

 function stopGameMusic(immediate = false) {
   const wasActive = gameMusicState.active;
   if (wasActive) {
     gameMusicState.lastStopAt = performance.now();
   }
   gameMusicState.active = false;
   gameMusicState.mode = null;

   const oldBus = gameMusicState.musicGain;
   if (!oldBus || !audioCtx) {
     if (gameMusicState.timer) { clearInterval(gameMusicState.timer); gameMusicState.timer = null; }
     gameMusicState.endingPhase = 'none';
     return;
   }

   try {
     const now = audioCtx.currentTime;

     if (immediate) {
       if (gameMusicState.timer) { clearInterval(gameMusicState.timer); gameMusicState.timer = null; }
       gameMusicState.endingPhase = 'none';
       oldBus.gain.setTargetAtTime(0.0001, now, 0.03);
       setTimeout(() => { try { oldBus.disconnect(); } catch (e) {} }, 220);
       return;
     }

     const isLeavingGamePage = (typeof state !== 'undefined' && state.currentPage !== 'game');

     // Beim Verlassen der Spiel-Seite: weiches, klickfreies Ausblenden
     if (!wasActive || isLeavingGamePage || !musicEnabled) {
       if (gameMusicState.timer) { clearInterval(gameMusicState.timer); gameMusicState.timer = null; }
       gameMusicState.endingPhase = 'none';
       oldBus.gain.setTargetAtTime(0.0001, now, 0.24);
       return;
     }

     // SPIELENDE: Nahtlos auf dem aktuellen Akkord auspendeln (2 Schritte bei ungeradem, 3 bei geradem Beat)
     // → landet exakt auf dem ruhigen Akkordton ohne jeden harmonischen oder rhythmischen Sprung!
     gameMusicState.endingPhase = 'cadence';
     gameMusicState.endingOutcome = 'resolve';
     gameMusicState.endingBarIdx = gameMusicState.currentBarIdx;
     gameMusicState.endingStepsTotal = (gameMusicState.step % 2 === 0) ? 3 : 2;
     gameMusicState.endingStepsDone = 0;
   } catch (e) {}
 }
        function setMusicEnabled(enabled) {
            musicEnabled = Boolean(enabled);
            localStorage.setItem('blink_music_enabled', musicEnabled ? 'true' : 'false');
            updateSoundButtonUI();
            if (!musicEnabled) {
                stopGameMusic();
            } else if (typeof syncActiveGameModeMusic === 'function') {
                syncActiveGameModeMusic();
            }
        }

        // ============================================================================
        // GLEITENDE AUSWAHL-PILLS (STEUERUNG FÜR ALLE MODELL-SCHALTER)
        // ============================================================================
        function moveSlidingPill(containerId, activeBtnId) {
            const container = document.getElementById(containerId);
            const btn = document.getElementById(activeBtnId);
            if (!container || !btn) return;
            container.dataset.activeBtn = activeBtnId;
            const pill = container.querySelector('.sliding-pill-bg');
            if (!pill) return;

            requestAnimationFrame(() => {
                if (btn.offsetWidth === 0) return;
            if (window.BlinkModePhysics) {
                window.BlinkModePhysics.animatePill(pill, btn.offsetLeft, btn.offsetTop, btn.offsetWidth, btn.offsetHeight);
                return;
            }
                pill.style.width = `${btn.offsetWidth}px`;
                pill.style.height = `${btn.offsetHeight}px`;
                pill.style.transform = `translate3d(${btn.offsetLeft}px, ${btn.offsetTop}px, 0)`;
                pill.style.opacity = '1';
            });
        }

        function syncAllSlidingPills() {
            const defaults = {
                'basic-layer-tabs': 'basic-x-all',
                'basic-layout-tabs': 'layout-btn-split',
                'basic-2d-tabs': 'sub2d-btn-ring',
                'adv-struct-tabs': 'adv-struct-hyper120',
                'adv-layer-tabs': 'adv-x-all',
                'game-mode-tabs': 'game-tab-arena',
                'lab-mode-tabs': 'lab-tab-montecarlo',
                'models-mode-tabs': 'model-tab-basic-model',
                'lesson-mode-tabs': 'lesson-tab-1'
            };
            Object.entries(defaults).forEach(([cid, fallbackBtn]) => {
                const c = document.getElementById(cid);
                if (c) moveSlidingPill(cid, c.dataset.activeBtn || fallbackBtn);
            });
        }

        function openModelsPage() {
            if (state.currentPage === 'basic-model' || state.currentPage === 'advanced-model') return;
            navigateTo(state.lastModelPage || 'basic-model');
        }

        function updateModelsSharedBar(modelPageId) {
            const isAdv = modelPageId === 'advanced-model';
            ['basic-model', 'advanced-model'].forEach(m => {
                const btn = document.getElementById(`model-tab-${m}`);
                if (btn) btn.className = `relative z-10 px-3.5 py-1 rounded-full text-xs transition-colors ${m === modelPageId ? 'pill-btn-active' : 'pill-btn-idle'}`;
            });
            const pill = document.getElementById('models-sliding-pill');
            if (pill) {
                pill.classList.toggle('sliding-pill-cyan', !isAdv);
                pill.classList.toggle('sliding-pill-purple', isAdv);
            }
            moveSlidingPill('models-mode-tabs', `model-tab-${modelPageId}`);
        }

        let _pillResizeRaf = 0;
        window.addEventListener('resize', () => {
            if (_pillResizeRaf) return;
            _pillResizeRaf = requestAnimationFrame(() => {
                _pillResizeRaf = 0;
                syncAllSlidingPills();
            });
        }, { passive: true });

        const CARDS_60 = [
            [1,4,0],[4,2,2],[1,5,2],[0,2,4],[4,1,1],[0,0,5],[0,1,3],[0,2,0],[4,4,0],[4,4,3],
            [4,1,4],[4,0,1],[3,0,4],[2,0,2],[4,2,3],[2,2,0],[2,5,5],[0,3,1],[1,4,1],[4,5,4],
            [0,5,3],[0,5,5],[1,5,3],[4,3,0],[3,2,1],[2,4,3],[3,4,5],[1,0,0],[1,1,2],[1,2,3],
            [1,1,1],[4,0,5],[4,3,5],[2,3,0],[3,1,0],[2,0,1],[0,3,2],[1,2,5],[1,0,4],[1,3,4],
            [0,4,1],[2,3,1],[2,2,4],[2,5,4],[2,1,3],[0,1,4],[3,2,2],[3,3,3],[3,5,1],[0,0,0],
            [3,5,0],[2,4,2],[4,5,2],[3,1,5],[3,0,3],[3,3,2],[2,1,5],[1,3,5],[3,4,4],[0,4,2]
        ];

        const CARDS_125 = [];
        for (let x = 0; x < 5; x++) {
            for (let y = 0; y < 5; y++) {
                for (let z = 0; z < 5; z++) {
                    CARDS_125.push([x, y, z]);
                }
            }
        }

        const PALETTE_X = [
            { hex: '#38bdf8', word: 'Fünf', count: 5, name: 'X=0 (Fünf • 5 Symbole)', short: 'X=0 (Fünf)' },
            { hex: '#34d399', word: 'Eins', count: 1, name: 'X=1 (Eins • 1 Symbol)',  short: 'X=1 (Eins)' },
            { hex: '#facc15', word: 'Zwei', count: 2, name: 'X=2 (Zwei • 2 Symbole)', short: 'X=2 (Zwei)' },
            { hex: '#fb923c', word: 'Drei', count: 3, name: 'X=3 (Drei • 3 Symbole)', short: 'X=3 (Drei)' },
            { hex: '#f472b6', word: 'Vier', count: 4, name: 'X=4 (Vier • 4 Symbole)', short: 'X=4 (Vier)' },
            { hex: '#c084fc', word: 'Komplement', count: 6, name: 'X=5* (Komplement)', short: 'X=5* (Kompl.)' }
        ];

        const PALETTE_Y = [
            { hex: '#92400E', strokeHex: '#B45309', cardStroke: '#451A03', name: 'Braun', label: 'Y=0 (Braun)' },
            { hex: '#EF4444', strokeHex: '#F87171', cardStroke: '#7F1D1D', name: 'Rot',   label: 'Y=1 (Rot)' },
            { hex: '#22C55E', strokeHex: '#4ADE80', cardStroke: '#14532D', name: 'Grün',  label: 'Y=2 (Grün)' },
            { hex: '#3B82F6', strokeHex: '#60A5FA', cardStroke: '#1E3A8A', name: 'Blau',  label: 'Y=3 (Blau)' },
            { hex: '#FACC15', strokeHex: '#FDE047', cardStroke: '#713F12', name: 'Gelb',  label: 'Y=4 (Gelb)' },
            { hex: '#94A3B8', strokeHex: '#CBD5E1', cardStroke: '#334155', name: 'Grau',  label: 'Y=5 (Grau)' }
        ];

        const PALETTE_Z = [
            { hex: '#F8FAFC', nodeStroke: '#CBD5E1', threeHex: '#38bdf8', name: 'Stern',   label: 'Z=0 (Stern)' },
            { hex: '#F8FAFC', nodeStroke: '#CBD5E1', threeHex: '#a855f7', name: 'Dreieck', label: 'Z=1 (Dreieck)' },
            { hex: '#F8FAFC', nodeStroke: '#CBD5E1', threeHex: '#06b6d4', name: 'Tropfen', label: 'Z=2 (Tropfen)' },
            { hex: '#F8FAFC', nodeStroke: '#CBD5E1', threeHex: '#f59e0b', name: 'Mond',    label: 'Z=3 (Mond)' },
            { hex: '#F8FAFC', nodeStroke: '#CBD5E1', threeHex: '#ec4899', name: 'Blume',   label: 'Z=4 (Blume)' },
            { hex: '#F8FAFC', nodeStroke: '#CBD5E1', threeHex: '#6366f1', name: 'Blitz',   label: 'Z=5 (Blitz)' }
        ];

        const CARD_SLOTS_BY_X = {
            1: ['pos-3'],
            2: ['pos-1', 'pos-5'],
            3: ['pos-1', 'pos-3', 'pos-5'],
            4: ['pos-1', 'pos-2', 'pos-4', 'pos-5'],
            0: ['pos-1', 'pos-2', 'pos-3', 'pos-4', 'pos-5'],
            5: ['pos-1', 'pos-2', 'pos-6l', 'pos-6r', 'pos-4', 'pos-5']
        };

        function getSymbolInnerSVG(zIndex, fillColor, strokeColor = '#0f172a', strokeWidth = 1.2) {
            switch (zIndex) {
                case 0: // Stern
                    return `<polygon points="12,1.8 15.1,8.2 22.2,9.2 17,14.1 18.3,21.2 12,17.8 5.7,21.2 7,14.1 1.8,9.2 8.9,8.2" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linejoin="round"/>`;
                case 1: // Dreieck
                    return `<polygon points="12,2.5 21.8,20.2 2.2,20.2" fill="${fillColor}" stroke="${strokeColor}" stroke-width="1.3" stroke-linejoin="round"/>`;
                case 2: // Tropfen
                    return `<path d="M12,2 C12,2 4.8,11.2 4.8,16.2 C4.8,20.1 8,22.8 12,22.8 C16,22.8 19.2,20.1 19.2,16.2 C19.2,11.2 12,2 12,2 Z" fill="${fillColor}" stroke="${strokeColor}" stroke-width="1.3" stroke-linejoin="round"/>`;
                case 3: // Kräftiger, voluminöser Halbmond
                    return `<path d="M18.0,2.2 A10.5,10.5 0 1,0 18.0,21.8 A5.2,5.2 0 1,1 18.0,2.2 Z" fill="${fillColor}" stroke="${strokeColor}" stroke-width="1.3" stroke-linejoin="round"/>`;
                case 4: // Blume
                    return `<g fill="${fillColor}" stroke="${strokeColor}" stroke-width="1.1">
                        <circle cx="12" cy="6.2" r="4.3"/>
                        <circle cx="12" cy="17.8" r="4.3"/>
                        <circle cx="6.2" cy="12" r="4.3"/>
                        <circle cx="17.8" cy="12" r="4.3"/>
                        <circle cx="12" cy="12" r="3.3"/>
                    </g>`;
                case 5: // Blitz
                    return `<polygon points="13.8,1.8 5.2,13.2 11.4,13.2 9.6,22.4 19.2,10.4 13.0,10.4" fill="${fillColor}" stroke="${strokeColor}" stroke-width="1.3" stroke-linejoin="round"/>`;
                default:
                    return `<circle cx="12" cy="12" r="8" fill="${fillColor}"/>`;
            }
        }

        function getSymbolSVG(zIndex, fillColor, size = 18, strokeColor = '#0f172a', strokeWidth = 1.2) {
            return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" class="inline-block shrink-0" style="overflow:visible">${getSymbolInnerSVG(zIndex, fillColor, strokeColor, strokeWidth)}</svg>`;
        }

        function renderCardSymbolsHTML(x, y, z) {
            const colorHex = PALETTE_Y[y].hex;
            const strokeCol = PALETTE_Y[y].cardStroke;
            const slots = CARD_SLOTS_BY_X[x] || ['pos-3'];
            const singleSvg = `<svg viewBox="0 0 24 24" class="w-full h-full block" style="overflow:visible">${getSymbolInnerSVG(z, colorHex, strokeCol, 1.25)}</svg>`;

            const slotsHTML = slots
                .map(pos => `<div class="blink-slot ${pos}">${singleSvg}</div>`)
                .join('');

            return `<div class="blink-symbol-stage">${slotsHTML}</div>`;
        }

        const state = {
            currentPage: 'home',
            currentLesson: 1,
            theme: 'onyx-oled',
            showGameCoords: true,
            show3DLabels: true,
            subView2D: 'ring',
            splitLeftPercent: 48,
            filterX: null,
            cycleLayer: 0,
            colorMode: 'y',
            showEmptyNodes: true,
            showFullSpace: true,
            showCycleLines: true,
            showGridBox: true,
            highlightedCard: null,
            highlightedProp: null,
            searchQuery: ''
        };

        function keyOf(x, y, z) { return `${x},${y},${z}`; }

        function toggleModalState(modalId) {
            const modal = document.getElementById(modalId);
            if (!modal) return;
            const innerCard = modal.children[0];
            if (modal._closeTimer) {
                clearTimeout(modal._closeTimer);
                modal._closeTimer = null;
            }
            
            if (modal.classList.contains('hidden')) {
                modal.classList.remove('hidden');
                modal.classList.add('flex');
                requestAnimationFrame(() => {
                    modal.classList.remove('opacity-0');
                    innerCard.classList.remove('scale-95');
                    innerCard.classList.add('scale-100');
                });
            } else {
                modal.classList.add('opacity-0');
                innerCard.classList.remove('scale-100');
                innerCard.classList.add('scale-95');
                modal._closeTimer = setTimeout(() => {
                    modal._closeTimer = null;
                    if (modal.classList.contains('opacity-0')) {
                        modal.classList.remove('flex');
                        modal.classList.add('hidden');
                    }
                }, 200);
            }
        }

        const GAME_INFO_TABS = ['arena', 'cluster-arena', 'verhoer', 'daily', 'sudoku', 'endgame', 'cascade', 'deduction'];
        const GAME_INFO_SUBTITLES = {
            arena:           'Blink · 60er-Standardkartendeck & Standardregeln (2 Ablagestapel)',
            'cluster-arena': 'Cluster-Arena · 25er-Hypercluster aus dem 125er-Deck & 3 Ablagestapel',
            verhoer:         'Das Verhör · Taktisches Cluster-Duell im F₅³ (125 Karten)',
            daily:           'Daily Challenge · Alle versteckten Cluster im 4×3-Feld',
            sudoku:          'Blink-Sudoku · 5×5 Magisches Quadrat im F₅³',
            endgame:         'Endgame-Puzzles · Perfekte Zugfolge ohne Deadlock',
            cascade:         'Cluster-Cascade · 5×5 Fallspiel mit Kettenreaktionen',
            deduction:       'Wer bin ich? · Logische Deduktion im 5×5×5-Raum (125 Karten)'
        };

        const GAME_INFO_TITLES = {
            arena:           'Blink',
            'cluster-arena': 'Cluster-Arena',
            verhoer:         'Das Verhör',
            daily:           'Daily Challenge',
            sudoku:          'Blink-Sudoku',
            endgame:         'Endgame-Puzzles',
            cascade:         'Cluster-Cascade',
            deduction:       'Wer bin ich?'
        };

        function setGameInfoModalTab(tab = 'arena', silent = false) {
            const validTab = GAME_INFO_TABS.includes(tab) ? tab : 'arena';
            if (!silent) playSound('tick');

            GAME_INFO_TABS.forEach(t => {
                const btn = document.getElementById(`game-info-tab-${t}`);
                const view = document.getElementById(`game-info-view-${t}`);
                if (btn) btn.classList.toggle('is-active', t === validTab);
                if (view) view.classList.toggle('hidden', t !== validTab);
            });

            const titleEl = document.getElementById('game-info-active-title');
            if (titleEl) titleEl.textContent = GAME_INFO_TITLES[validTab] || 'Spielregeln';
            const sub = document.getElementById('game-info-subtitle');
            if (sub) sub.textContent = GAME_INFO_SUBTITLES[validTab] || '';

            safeRenderMathJax(document.getElementById(`game-info-view-${validTab}`));
        }

        function toggleGameInfoModal(preferredTab = null) {
            const modal = document.getElementById('game-info-modal');
            const isOpening = modal && modal.classList.contains('hidden');
            toggleModalState('game-info-modal');
            if (isOpening) {
                const activeGame = (typeof preferredTab === 'string' && GAME_INFO_TABS.includes(preferredTab))
                    ? preferredTab
                    : ((typeof labState !== 'undefined' && GAME_INFO_TABS.includes(labState.activeGameTab)) ? labState.activeGameTab : 'arena');
                setGameInfoModalTab(activeGame, true);
            }
        }

        const SETTINGS_SECTIONS = {
            cloud:      { title: 'Cloud-Konto', sub: 'Spielstand, Charakter & Elo geräteübergreifend synchronisieren' },
            audio:      { title: 'Audio & Sound', sub: 'Klick-Akustik, Spielmusik & Master-Lautstärke' },
            appearance: { title: 'Design & Ansicht', sub: 'Farbschema und visuelle Hilfen' },
            mapping:    { title: 'Codierung', sub: 'Zuordnung von Anzahl (X), Farbe (Y) und Symbol (Z)' },
            profile:    { title: 'Charakter & Profil', sub: 'Erstelle deinen Avatar für Arena, Verhör & Online-1v1' }
        };
        let activeSettingsSection = 'cloud';

        function setSettingsSection(sectionId = 'cloud', silent = false) {
            const sec = SETTINGS_SECTIONS[sectionId] ? sectionId : 'cloud';
            if (!silent && activeSettingsSection !== sec && typeof playSound === 'function') playSound('tick');
            activeSettingsSection = sec;

            Object.keys(SETTINGS_SECTIONS).forEach(key => {
                const pane = document.getElementById(`ios-pane-${key}`);
                const nav = document.getElementById(`ios-nav-${key}`);
                if (pane) pane.classList.toggle('hidden', key !== sec);
                if (nav) nav.classList.toggle('is-active', key === sec);
            });

            const profileCard = document.getElementById('ios-nav-profile-card');
            if (profileCard) profileCard.classList.toggle('is-active', sec === 'profile');

            const titleEl = document.getElementById('ios-detail-title');
            const subEl = document.getElementById('ios-detail-subtitle');
            if (titleEl) titleEl.textContent = SETTINGS_SECTIONS[sec].title;
            if (subEl) subEl.textContent = SETTINGS_SECTIONS[sec].sub;

            // Kontext-Controls in der Kopfzeile umschalten
            const randBtn = document.getElementById('profile-randomize-btn');
            const cloudBadge = document.getElementById('profile-cloud-pill-badge');
            const mapTabs = document.getElementById('mapping-mode-tabs');
            if (randBtn) randBtn.classList.toggle('hidden', sec !== 'profile');
            if (cloudBadge) cloudBadge.classList.toggle('hidden', sec !== 'cloud');
            if (mapTabs) mapTabs.classList.toggle('hidden', sec !== 'mapping');

            if (sec === 'profile' && typeof renderProfileModalUI === 'function') {
                renderProfileModalUI();
            } else if (sec === 'cloud' && window.BlinkCloudAuth && typeof window.BlinkCloudAuth.render === 'function') {
                window.BlinkCloudAuth.render();
            } else if (sec === 'audio' && window.BlinkHaptics && typeof window.BlinkHaptics.syncRanges === 'function') {
                requestAnimationFrame(() => window.BlinkHaptics.syncRanges());
            } else if (sec === 'mapping') {
                const defaultMode = (state.currentPage === 'advanced-model') ? 'advanced' : 'basic';
                setMappingModalMode(defaultMode, true);
            }
        }

        function toggleSettingsModal(preferredSection = null) {
            const modal = document.getElementById('settings-modal');
            if (!modal) return;
            const isOpen = !modal.classList.contains('hidden');
            if (isOpen && preferredSection && SETTINGS_SECTIONS[preferredSection] && preferredSection !== activeSettingsSection) {
                setSettingsSection(preferredSection, false);
                return;
            }
            if (!isOpen) {
                const target = (preferredSection && SETTINGS_SECTIONS[preferredSection]) ? preferredSection : activeSettingsSection;
                setSettingsSection(target, true);
                if (typeof playSound === 'function') playSound('tick');
            }
            toggleModalState('settings-modal');
            if (!isOpen && activeSettingsSection === 'mapping') {
                requestAnimationFrame(() => {
                    const defaultMode = (state.currentPage === 'advanced-model') ? 'advanced' : 'basic';
                    setMappingModalMode(defaultMode, true);
                });
            }
        }

        function applyTheme(themeId) {
            state.theme = themeId;
            localStorage.setItem('blink_theme', themeId);
            document.documentElement.setAttribute('data-theme', themeId);
            ['foerde-midnight', 'academic-light', 'onyx-oled', 'gargantua-interstellar', 'arrakis-dune', 'kachow-cars'].forEach(t => {
                const btn = document.getElementById(`theme-btn-${t}`);
                if (!btn) return;
                const isActive = t === themeId;
                btn.classList.toggle('is-theme-active', isActive);
                btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
            });
            buildGridAndAxes();
            if (advState.initialized) buildAdvGridAndAxes();
            if (typeof render2DCycleGraphs === 'function') render2DCycleGraphs();
        }

        function toggleGameCoords(checked) {
            state.showGameCoords = checked;
            if (gameState.initialized) renderBlinkGameUI();
        }

        function toggle3DLabels(checked) {
            state.show3DLabels = checked;
            buildGridAndAxes();
            if (advState.initialized) buildAdvGridAndAxes();
            if (typeof render2DCycleGraphs === 'function') render2DCycleGraphs();
        }

        function initNavigationAndModal() {
            const homeGrid = document.getElementById('home-lessons-grid');
            if (homeGrid) {
                let gridHtml = '';
                for (let i = 1; i <= 8; i++) {
                    const num = String(i).padStart(2, '0');
                    gridHtml += `
                        <button id="home-lesson-card-${i}" onclick="openLessonPage(${i})" class="home-lesson-chip group text-left rounded-2xl px-4 py-3.5 transition-all duration-200 flex items-center justify-between gap-3">
                            <div class="flex items-center gap-3">
                                <span class="home-lesson-num mono text-xs font-bold transition-colors">${num}</span>
                                <span class="home-lesson-label text-xs sm:text-sm font-semibold transition-colors">Sitzung ${i}</span>
                            </div>
                            <svg class="home-lesson-arrow w-3.5 h-3.5 group-hover:translate-x-0.5 transition-all" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                        </button>
                    `;
                }
                homeGrid.innerHTML = gridHtml;
                if (window.BlinkCourseAccess && typeof window.BlinkCourseAccess.applyAll === 'function') {
                    window.BlinkCourseAccess.applyAll();
                }
            }

            setMappingModalMode('basic', true);
            enhanceCustomSelects();
        }

        function setMappingModalMode(mode = 'basic', silent = false) {
            if (!silent) playSound('tick');
            const isAdv = mode === 'advanced';

            const rowsBasic = [
                { anzW: 'Eins', anzI: 1, colW: 'Rot',   colI: 1, symW: 'Dreieck', symI: 1 },
                { anzW: 'Zwei', anzI: 2, colW: 'Grün',  colI: 2, symW: 'Tropfen', symI: 2 },
                { anzW: 'Drei', anzI: 3, colW: 'Blau',  colI: 3, symW: 'Mond',    symI: 3 },
                { anzW: 'Vier', anzI: 4, colW: 'Gelb',  colI: 4, symW: 'Blume',   symI: 4 },
                { anzW: 'Fünf', anzI: 0, colW: 'Grau',  colI: 5, symW: 'Blitz',   symI: 5 },
                { anzW: '',     anzI: '', colW: 'Braun', colI: 0, symW: 'Stern',  symI: 0 }
            ];

            const rowsAdv = [
                { anzW: 'Fünf', anzI: 0, colW: 'Braun', colI: 0, symW: 'Stern',   symI: 0 },
                { anzW: 'Eins', anzI: 1, colW: 'Rot',   colI: 1, symW: 'Dreieck', symI: 1 },
                { anzW: 'Zwei', anzI: 2, colW: 'Grün',  colI: 2, symW: 'Tropfen', symI: 2 },
                { anzW: 'Drei', anzI: 3, colW: 'Blau',  colI: 3, symW: 'Mond',    symI: 3 },
                { anzW: 'Vier', anzI: 4, colW: 'Gelb',  colI: 4, symW: 'Blume',   symI: 4 }
            ];

            const rows = isAdv ? rowsAdv : rowsBasic;
            const tbody = document.getElementById('modal-table-body');
            if (tbody) {
                tbody.innerHTML = rows.map(r => `
                    <tr>
                        <td class="pl-4 pr-2 font-semibold text-white">${r.anzW}</td>
                        <td class="apple-map-col-sep text-center px-2 mono font-bold text-[13px] ${isAdv ? 'text-purple-300' : 'text-cyan-300'}">${r.anzI}</td>
                        <td class="pl-4 pr-2 font-medium text-white">
                            <span class="inline-flex items-center gap-2">
                                <span class="w-3.5 h-3.5 rounded-full border border-white/25 shadow-sm shrink-0" style="background:${PALETTE_Y[r.colI].hex}"></span>
                                <span>${r.colW}</span>
                            </span>
                        </td>
                        <td class="apple-map-col-sep text-center px-2 mono font-bold text-[13px] text-emerald-300">${r.colI}</td>
                        <td class="pl-4 pr-2 font-medium text-white">
                            <span class="inline-flex items-center gap-2">
                                ${getSymbolSVG(r.symI, '#F8FAFC', 15, '#0f172a', 1.25)}
                                <span>${r.symW}</span>
                            </span>
                        </td>
                        <td class="text-center pl-2 pr-3 mono font-bold text-[13px] text-slate-200">${r.symI}</td>
                    </tr>
                `).join('');
            }

            const sub = document.getElementById('mapping-modal-subtitle');
            if (sub) {
                sub.textContent = isAdv
                    ? 'Erweitertes Modell (125 Karten)'
                    : 'Grundlegendes Modell (180 Karten)';
            }
            

            ['basic', 'advanced'].forEach(m => {
                const btn = document.getElementById(`mapping-tab-${m}`);
                if (btn) btn.className = `relative z-10 px-3 py-1 rounded-full text-[11px] transition-colors ${m === mode ? 'pill-btn-active' : 'pill-btn-idle'}`;
            });

            const pill = document.getElementById('mapping-sliding-pill');
            if (pill) {
                pill.classList.toggle('sliding-pill-cyan', !isAdv);
                pill.classList.toggle('sliding-pill-purple', isAdv);
            }

            requestAnimationFrame(() => moveSlidingPill('mapping-mode-tabs', `mapping-tab-${mode}`));
        }

        function closeAllCustomSelects(exceptWrap = null) {
            document.querySelectorAll('.fu-cselect.open').forEach(el => {
                if (el === exceptWrap) return;
                el.classList.remove('open');
                const m = el._portalMenu;
                if (m) {
                    m.classList.remove('is-portal-open');
                    m.style.top = '';
                    m.style.left = '';
                    m.style.width = '';
                    m.style.minWidth = '';
                    if (el.isConnected && m.parentNode !== el) {
                        el.appendChild(m);
                    } else if (!el.isConnected && m.parentNode) {
                        m.remove();
                    }
                }
            });
            // Verwaiste Portal-Menüs aufräumen (z. B. nach Re-Render via innerHTML)
            document.querySelectorAll('body > .fu-cselect-menu').forEach(m => {
                const owner = m._ownerWrap;
                if (!owner || !owner.isConnected || !owner.classList.contains('open')) {
                    m.classList.remove('is-portal-open');
                    if (owner && owner.isConnected) {
                        m.style.top = '';
                        m.style.left = '';
                        m.style.width = '';
                        m.style.minWidth = '';
                        owner.appendChild(m);
                    } else {
                        m.remove();
                    }
                }
            });
        }

        function positionCustomSelectMenu(wrap, trigger, menu) {
            if (!wrap.isConnected || !trigger.isConnected) {
                closeAllCustomSelects();
                return;
            }
            const rect = trigger.getBoundingClientRect();
            if ((rect.width === 0 && rect.height === 0) || rect.bottom < 0 || rect.top > window.innerHeight) {
                closeAllCustomSelects();
                return;
            }
            const isFull = wrap.classList.contains('fu-cselect-full');
            menu.style.minWidth = `${Math.max(rect.width, 120)}px`;
            menu.style.width = isFull ? `${rect.width}px` : 'max-content';

            const menuRect = menu.getBoundingClientRect();
            const menuH = menuRect.height || 220;
            const menuW = menuRect.width || rect.width;
            const spaceBelow = window.innerHeight - rect.bottom - 10;
            const spaceAbove = rect.top - 10;

            let top = rect.bottom + 6;
            if (spaceBelow < menuH && spaceAbove > spaceBelow) {
                top = Math.max(10, rect.top - menuH - 6);
            } else if (top + menuH > window.innerHeight - 10) {
                top = Math.max(10, window.innerHeight - menuH - 10);
            }
            const left = Math.max(10, Math.min(rect.left, window.innerWidth - menuW - 10));
            menu.style.top = `${Math.round(top)}px`;
            menu.style.left = `${Math.round(left)}px`;
        }

        function enhanceCustomSelects() {
            const valDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');

            document.querySelectorAll('select.fu-select').forEach(select => {
                if (select.dataset.cselectReady === '1') return;
                select.dataset.cselectReady = '1';

                const isFull = select.classList.contains('w-full');
                const isMono = select.classList.contains('mono');

                const wrap = document.createElement('div');
                wrap.className = `fu-cselect${isFull ? ' fu-cselect-full' : ''}`;

                // Trigger-Button übernimmt Schriftgröße & Padding des Originals
                const trigger = document.createElement('button');
                trigger.type = 'button';
                const copiedClasses = [...select.classList].filter(c => c !== 'fu-select' && c !== 'appearance-none');
                trigger.className = `fu-cselect-trigger ${copiedClasses.join(' ')}`;

                const labelSpan = document.createElement('span');
                labelSpan.className = 'truncate';

                const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                chevron.setAttribute('viewBox', '0 0 24 24');
                chevron.setAttribute('fill', 'none');
                chevron.setAttribute('stroke', 'currentColor');
                chevron.setAttribute('stroke-width', '2.2');
                chevron.setAttribute('stroke-linecap', 'round');
                chevron.setAttribute('stroke-linejoin', 'round');
                chevron.setAttribute('class', 'fu-cselect-chevron');
                chevron.innerHTML = '<polyline points="6 9 12 15 18 9"></polyline>';

                trigger.append(labelSpan, chevron);

                const menu = document.createElement('div');
                menu.className = 'fu-cselect-menu';
                menu._ownerWrap = wrap;
                wrap._portalMenu = menu;
                wrap._repositionMenu = () => positionCustomSelectMenu(wrap, trigger, menu);

                const syncUI = () => {
                    const activeOpt = select.options[select.selectedIndex] || select.options[0];
                    labelSpan.textContent = activeOpt ? activeOpt.textContent : '';
                    menu.querySelectorAll('.fu-cselect-option').forEach(btn => {
                        btn.classList.toggle('is-selected', btn.dataset.val === select.value);
                    });
                };

                Array.from(select.options).forEach(opt => {
                    const item = document.createElement('button');
                    item.type = 'button';
                    item.dataset.val = opt.value;
                    item.className = `fu-cselect-option${isMono ? ' mono text-xs' : ''}`;
                    item.innerHTML = `
                        <span class="truncate">${opt.textContent}</span>
                        <svg class="fu-cselect-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                    `;
                    item.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const changed = select.value !== opt.value;
                        select.value = opt.value;
                        syncUI();
                        closeAllCustomSelects();
                        playSound('tick');
                        if (changed) {
                            select.dispatchEvent(new Event('change', { bubbles: true }));
                        }
                    });
                    menu.appendChild(item);
                });

                trigger.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const wasOpen = wrap.classList.contains('open');
                    closeAllCustomSelects(wasOpen ? null : wrap);
                    if (!wasOpen) {
                        wrap.classList.add('open');
                        document.body.appendChild(menu);
                        menu.classList.add('is-portal-open');
                        positionCustomSelectMenu(wrap, trigger, menu);
                    }
                    playSound('tick');
                });

                // Hält das Custom-Menü synchron, auch wenn select.value per JS gesetzt wird
                if (valDesc && valDesc.get && valDesc.set) {
                    Object.defineProperty(select, 'value', {
                        get() { return valDesc.get.call(this); },
                        set(v) { valDesc.set.call(this, v); syncUI(); }
                    });
                }

                select.classList.add('hidden');
                select.parentNode.insertBefore(wrap, select);
                wrap.append(trigger, menu, select);
                syncUI();
            });

            if (!window._fuCustomSelectBound) {
                window._fuCustomSelectBound = true;
                window.addEventListener('click', (e) => {
                    if (e.target && e.target.closest && e.target.closest('.fu-cselect-menu.is-portal-open')) return;
                    closeAllCustomSelects();
                });
                window.addEventListener('keydown', (e) => {
                    if (e.key === 'Escape') closeAllCustomSelects();
                });
                window.addEventListener('resize', () => closeAllCustomSelects());
                window.addEventListener('scroll', (e) => {
                    if (e.target && e.target.classList && e.target.classList.contains('fu-cselect-menu')) return;
                    const openWrap = document.querySelector('.fu-cselect.open');
                    if (openWrap && typeof openWrap._repositionMenu === 'function') {
                        openWrap._repositionMenu();
                    }
                }, true);
            }
        }

     let _isApplyingHashRoute = false;
        let _lastSyncedHash = '';

        function buildRouteHash() {
            const p = state.currentPage || 'home';
            if (p === 'home') return '#/start';
            if (p === 'basic-model') return '#/modelle/grundlegend';
            if (p === 'advanced-model') return '#/modelle/erweitert';
            if (p === 'lesson') {
                if (state.lessonSubView === 'lobby') return '#/kurs/lobby';
                return `#/kurs/${state.currentLesson || 1}`;
            }
            if (p === 'ai') return '#/ki';
            if (p === 'lab') {
                const sub = (typeof phaseState !== 'undefined' && phaseState.activeTab) ? phaseState.activeTab : 'montecarlo';
                const labMap = { montecarlo: 'montecarlo', phase: 'clusterdichte' };
                return `#/labor/${labMap[sub] || 'montecarlo'}`;
            }
            if (p === 'game') {
                const sub = (typeof labState !== 'undefined' && labState.activeGameTab) ? labState.activeGameTab : 'arena';
                return `#/spielen/${sub}`;
            }
            return '#/start';
        }

        function syncUrlHash(replace = false) {
            if (_isApplyingHashRoute) return;
            const nextHash = buildRouteHash();
            if (window.location.hash === nextHash) {
                _lastSyncedHash = nextHash;
                return;
            }
            _lastSyncedHash = nextHash;
            try {
                if (replace && window.history && typeof window.history.replaceState === 'function') {
                    window.history.replaceState(null, '', nextHash);
                } else {
                    window.location.hash = nextHash;
                }
            } catch (e) {
                window.location.hash = nextHash;
            }
        }

        function applyRouteFromHash(isInitial = false) {
            const fullHash = (window.location.hash || '').replace(/^#\/?/, '').trim();
            const qIdx = fullHash.indexOf('?');
            const pathOnly = (qIdx >= 0 ? fullHash.slice(0, qIdx) : fullHash).toLowerCase();
            const queryStr = qIdx >= 0 ? fullHash.slice(qIdx + 1) : '';
            const params = new URLSearchParams(queryStr);
            const parts = pathOnly ? pathOnly.split('/').filter(Boolean) : [];
            const main = parts[0] || 'start';
            const sub = parts[1] || '';

            _isApplyingHashRoute = true;
            try {
                if (main === 'modelle' || main === 'models') {
                    navigateTo(sub === 'erweitert' || sub === 'advanced' ? 'advanced-model' : 'basic-model');
                } else if (main === 'ki' || main === 'ai' || main === 'brain') {
                    navigateTo('ai');
                } else if (main === 'labor' || main === 'lab') {
                    if (sub === 'ki' || sub === 'brain') {
                        navigateTo('ai');
                    } else {
                        navigateTo('lab');
                        if (state.currentPage === 'lab') {
                            const subMap = { montecarlo: 'montecarlo', clusterdichte: 'phase', phase: 'phase' };
                            if (typeof setLabSubTab === 'function') setLabSubTab(subMap[sub] || 'montecarlo');
                        }
                    }
                } else if (main === 'kurs' || main === 'lesson') {
                    if (sub === 'lobby' || sub === 'duos' || params.get('kurs')) {
                        openKursLobbyPage(params.get('kurs') || null);
                    } else {
                        const num = Math.max(1, Math.min(8, parseInt(sub, 10) || 1));
                        openLessonPage(num);
                    }
                } else if (main === 'spielen' || main === 'game') {
                    navigateTo('game');
                    if (state.currentPage === 'game') {
                        const validGameTabs = ['arena', 'cluster-arena', 'verhoer', 'daily', 'sudoku', 'endgame', 'cascade', 'deduction'];
                        const targetMode = validGameTabs.includes(sub) ? sub : 'arena';
                        if (window.BlinkGameHub && typeof window.BlinkGameHub.selectMode === 'function') {
                            window.BlinkGameHub.selectMode(targetMode);
                        } else if (typeof setGameSubTab === 'function') {
                            setGameSubTab(targetMode === 'cluster-arena' ? 'arena' : targetMode);
                        }
                    }
                } else {
                    navigateTo('home');
                }
            } finally {
                _isApplyingHashRoute = false;
            }
            syncUrlHash(isInitial);

            if ((params.get('join') || params.get('room') || params.get('kurs')) && window.BlinkMultiplayer && typeof window.BlinkMultiplayer.handleDeepLink === 'function') {
                const targetSub = sub || 'arena';
                setTimeout(() => window.BlinkMultiplayer.handleDeepLink(targetSub, params), isInitial ? 260 : 60);
            }
        }

        window.addEventListener('hashchange', () => {
            if (window.location.hash === _lastSyncedHash) return;
            applyRouteFromHash(false);
        });

        function isAnyBlinkGameRunning() {
            const arenaRunning = typeof gameState !== 'undefined' && Boolean(gameState.isRunning);
            const hubFocus = Boolean(window.BlinkGameHub && typeof window.BlinkGameHub.isAnyModeInFocus === 'function' && window.BlinkGameHub.isAnyModeInFocus());
            return arenaRunning || hubFocus;
        }

        function navigateTo(pageId) {
            const prevPage = state.currentPage;
            if (!navigateTo._bypassGuard && prevPage === 'game' && pageId !== 'game' && isAnyBlinkGameRunning() && typeof showBlinkConfirm === 'function') {
                showBlinkConfirm({
                    title: 'Spielbereich verlassen?',
                    message: 'Du hast noch eine laufende Partie. Möchtest du sie beenden und den Bereich wechseln?',
                    confirmLabel: 'Beenden & wechseln',
                    cancelLabel: 'Bleiben',
                    danger: true,
                    onConfirm: () => {
                        if (window.BlinkGameHub && typeof window.BlinkGameHub.exitFocusMode === 'function') {
                            window.BlinkGameHub.exitFocusMode(true);
                        } else if (typeof abortCurrentBlinkGame === 'function') {
                            abortCurrentBlinkGame(true);
                        }
                        navigateTo._bypassGuard = true;
                        try { navigateTo(pageId); } finally { navigateTo._bypassGuard = false; }
                    }
                });
                return;
            }
            const isModelSubSwitch = (prevPage === 'basic-model' || prevPage === 'advanced-model') && (pageId === 'basic-model' || pageId === 'advanced-model');
            const skipPageEnter = (prevPage === pageId) || isModelSubSwitch;
            state.currentPage = pageId;
            syncUrlHash();
    if (pageId !== 'game' && typeof stopGameMusic === 'function') stopGameMusic();
    if (pageId !== 'ai' && typeof window.stopCareerGymBattle === 'function') window.stopCareerGymBattle(true);
    if (typeof window.sync3DAnimLoop === 'function') window.sync3DAnimLoop();
    if (navigateTo._ready) playSound('tick');
    navigateTo._ready = true;

    // 1. Seiten ein-/ausblenden mit sanfter Transition
    ['home', 'basic-model', 'advanced-model', 'lab', 'ai', 'game', 'lesson'].forEach(p => {
        const el = document.getElementById(`page-${p}`);
        if (!el) return;
        const isTarget = (p === pageId);
        el.classList.toggle('hidden', !isTarget);
        if (isTarget) {
            el.classList.remove('page-enter');
            void el.offsetWidth;
            if (!skipPageEnter) el.classList.add('page-enter');
        }
    });

    // 2. Stagger-Animation & STRATA-Bühne auf Startseite aktualisieren
    if (pageId === 'home') {
        document.querySelectorAll('#page-home .stagger-item').forEach(item => {
            item.style.animation = 'none';
            void item.offsetHeight;
            item.style.animation = null;
        });
        if (window.BlinkStrataHome && typeof window.BlinkStrataHome.refresh === 'function') {
            requestAnimationFrame(() => window.BlinkStrataHome.refresh());
        }
    }

   // 3. Navigation & Indikator (respektiert das aktive Theme)
    const isModelPage = (pageId === 'basic-model' || pageId === 'advanced-model');
    if (isModelPage) state.lastModelPage = pageId;

    const modelsBar = document.getElementById('models-shared-bar');
    if (modelsBar) {
        modelsBar.classList.toggle('hidden', !isModelPage);
        if (isModelPage) updateModelsSharedBar(pageId);
    }

    const navKey = isModelPage ? 'models' : pageId;
    const navButtons = {
        'home': 'nav-btn-home',
        'models': 'nav-btn-models',
        'lab': 'nav-btn-lab',
        'ai': 'nav-btn-ai',
        'lesson': 'nav-btn-lessons',
        'game': 'nav-btn-game'
    };

    const navBar = document.getElementById('main-nav-bar');
    const indicator = document.getElementById('nav-indicator');
    const isMonochromeTheme = state.theme === 'academic-light' || state.theme === 'onyx-oled';

    Object.entries(navButtons).forEach(([key, btnId]) => {
                const btn = document.getElementById(btnId);
                if (!btn) return;
                const isSpecial = (key === 'game');
                const keepLocked = btn.classList.contains('ca-locked');
                const keepHidden = btn.classList.contains('ca-hidden');

                if (key === navKey) {
                    btn.className = `nav-item-clean font-bold ${isSpecial ? 'text-emerald-400' : 'text-cyan-400'}`;
                } else {
                    btn.className = `nav-item-clean ${isSpecial ? 'text-slate-400 hover:text-emerald-400' : 'text-slate-400 hover:text-white'}`;
                }
                if (keepLocked) btn.classList.add('ca-locked');
                if (keepHidden) btn.classList.add('ca-hidden');
            });

    updateNavIndicator();

    // 4. Einmalige, saubere Canvas-Initialisierung & Pill-Sync nach Sichtbarwerden
    if (pageId === 'basic-model') {
        requestAnimationFrame(() => {
            resize3DCanvas();
            setCameraView('iso', true);
            refreshAll();
            syncAllSlidingPills();
        });
    } else if (pageId === 'advanced-model') {
        if (!advState.initialized) initAdvancedModel();
        requestAnimationFrame(() => {
            resizeAdv3DCanvas();
            setAdvCameraView('iso', true);
            updateAdv3DScene();
            renderAdv2DGrid();
            syncAllSlidingPills();
        });
    } else if (pageId === 'lab') {
        initStochastikLabIfNeeded();
    } else if (pageId === 'ai') {
        if (typeof renderBrainLabUI === 'function') renderBrainLabUI();
    } else if (pageId === 'game') {
                if (!gameState.initialized) initBlinkGameLobby();
                initGameModesIfNeeded();
                requestAnimationFrame(() => syncAllSlidingPills());
            } else if (pageId === 'lesson') {
                if (state.lessonSubView !== 'access') {
                    const targetTabId = state.lessonSubView === 'lobby' ? 'lesson-tab-lobby' : `lesson-tab-${state.currentLesson}`;
                    requestAnimationFrame(() => moveSlidingPill('lesson-mode-tabs', targetTabId));
                }
            }
        }

        function updateNavIndicator() {
            const pageId = state.currentPage || 'home';
            const isModelPage = (pageId === 'basic-model' || pageId === 'advanced-model');
            const navKey = isModelPage ? 'models' : pageId;
            const navButtons = {
                'home': 'nav-btn-home',
                'models': 'nav-btn-models',
                'lab': 'nav-btn-lab',
                'ai': 'nav-btn-ai',
                'lesson': 'nav-btn-lessons',
                'game': 'nav-btn-game'
            };
            const navBar = document.getElementById('main-nav-bar');
            const indicator = document.getElementById('nav-indicator');
            const btn = document.getElementById(navButtons[navKey]);
            if (!navBar || !indicator || !btn || btn.classList.contains('ca-hidden')) return;
            const isSpecial = (navKey === 'game');
            const isMonochromeTheme = state.theme === 'academic-light' || state.theme === 'onyx-oled';

            requestAnimationFrame(() => {
                const navRect = navBar.getBoundingClientRect();
                const targetRect = btn.getBoundingClientRect();
                if (targetRect.width <= 0) return;
                indicator.style.width = `${Math.round(targetRect.width)}px`;
                if (window.BlinkModePhysics) {
                    window.BlinkModePhysics.animateNavPill(indicator, targetRect.left - navRect.left, targetRect.width);
                } else {
                    indicator.style.left = `${Math.round(targetRect.left - navRect.left)}px`;
                }
                if (isMonochromeTheme) {
                    indicator.style.backgroundColor = 'var(--border-focus)';
                    indicator.style.boxShadow = 'none';
                } else {
                    indicator.style.backgroundColor = isSpecial ? '#34d399' : '#22d3ee';
                    indicator.style.boxShadow = `0 0 10px ${isSpecial ? 'rgba(52,211,153,0.7)' : 'rgba(34,211,238,0.7)'}`;
                }
            });
        }
        window.updateNavIndicator = updateNavIndicator;
        function openKursLobbyPage(prefillCode = null) {
            state.lessonSubView = 'lobby';
            if (prefillCode && window.BlinkKursLobby && typeof window.BlinkKursLobby.setPrefillCode === 'function') {
                window.BlinkKursLobby.setPrefillCode(prefillCode);
            }
            const sessionCard = document.getElementById('lesson-session-card');
            const lobbyRoot = document.getElementById('kurs-lobby-root');
            if (sessionCard) sessionCard.classList.add('hidden');
            if (lobbyRoot) lobbyRoot.classList.remove('hidden');

            const lobbyTab = document.getElementById('lesson-tab-lobby');
            if (lobbyTab) { lobbyTab.classList.add('pill-btn-active'); lobbyTab.classList.remove('pill-btn-idle'); }
            const lessonPillL = document.querySelector('#lesson-mode-tabs .sliding-pill-bg');
            if (lessonPillL) lessonPillL.style.opacity = '';
            for (let i = 1; i <= 8; i++) {
                const btn = document.getElementById(`lesson-tab-${i}`);
                if (btn) { btn.classList.remove('pill-btn-active'); btn.classList.add('pill-btn-idle'); }
            }

            if (window.BlinkKursLobby && typeof window.BlinkKursLobby.render === 'function') {
                window.BlinkKursLobby.render();
            }
            navigateTo('lesson');
        }

        function openLessonPage(lessonNum) {
            state.lessonSubView = 'session';
            state.currentLesson = Math.max(1, Math.min(8, lessonNum));
            const sessionCard = document.getElementById('lesson-session-card');
            const lobbyRoot = document.getElementById('kurs-lobby-root');
            if (sessionCard) sessionCard.classList.remove('hidden');
            if (lobbyRoot) lobbyRoot.classList.add('hidden');

            const lobbyTab = document.getElementById('lesson-tab-lobby');
            if (lobbyTab) { lobbyTab.classList.remove('pill-btn-active'); lobbyTab.classList.add('pill-btn-idle'); }
            const lessonPillS = document.querySelector('#lesson-mode-tabs .sliding-pill-bg');
            if (lessonPillS) lessonPillS.style.opacity = '';
            const LESSON_TITLES = {
                1: 'Vorstellung des Spiels & erste Modellierung',
                2: 'Modellierung von Blink & mathematische Relationen',
                3: 'Blink als Match-Graph',
                4: 'Erarbeitung der Cluster und SKTs',
                5: 'Spieldesign und Cluster-Variation',
                6: 'Hyper-Cluster und Vektoren im ℝ³',
                7: 'Design eigener Spielvarianten',
                8: 'Abschlusssitzung'
            };
            const numStr = String(state.currentLesson).padStart(2, '0');
            const badgeEl = document.getElementById('lesson-badge-number');
            const titleEl = document.getElementById('lesson-title-heading');
            if (badgeEl) badgeEl.textContent = numStr;
            if (titleEl) titleEl.textContent = LESSON_TITLES[state.currentLesson] || `Kurssitzung ${state.currentLesson}`;

            for (let i = 1; i <= 8; i++) {
                const btn = document.getElementById(`lesson-tab-${i}`);
                if (btn) {
                    btn.classList.toggle('pill-btn-active', i === state.currentLesson);
                    btn.classList.toggle('pill-btn-idle', i !== state.currentLesson);
                }
            }

            const contentEl = document.getElementById('lesson-dynamic-content');
            if (contentEl) {
                const lessonMod = state.currentLesson === 1
                    ? window.BlinkLesson01
                    : (window.BlinkLessons && window.BlinkLessons[state.currentLesson]);
                if (lessonMod && typeof lessonMod.render === 'function') {
                    lessonMod.render(contentEl);
                } else {
                    contentEl.innerHTML = `
                        <div class="rounded-2xl border border-dashed border-white/[0.10] bg-white/[0.015] min-h-[280px] flex flex-col items-center justify-center text-center p-8 space-y-2.5">
                            <span class="mono text-[11px] font-bold uppercase tracking-widest text-slate-500">Sitzung ${numStr} / 08</span>
                            <p class="text-xs text-slate-400 max-w-sm leading-relaxed">
                                Dieser Bereich ist für die Inhalte von Kurssitzung ${state.currentLesson} vorbereitet.
                            </p>
                        </div>
                    `;
                }
            }

            safeRenderMathJax();
            navigateTo('lesson');
        }

        function stepLesson(delta) {
            let next = state.currentLesson + delta;
            if (next < 1) next = 8;
            if (next > 8) next = 1;
            openLessonPage(next);
        }

        function setupDraggableResizer(resizerId, workspaceId, badgeId, onPercentChange) {
            const resizer = document.getElementById(resizerId);
            const workspace = document.getElementById(workspaceId);
            const badge = document.getElementById(badgeId);
            let isDragging = false;

            resizer.addEventListener('pointerdown', (e) => {
                isDragging = true;
                resizer.setPointerCapture(e.pointerId);
                resizer.classList.add('dragging');
                badge.classList.remove('hidden');
                document.body.style.cursor = 'col-resize';
            });

            resizer.addEventListener('pointermove', (e) => {
                if (!isDragging) return;
                const rect = workspace.getBoundingClientRect();
                if (rect.width <= 0) return;
                const relX = e.clientX - rect.left;
                const pct = Math.max(20, Math.min(80, Math.round((relX / rect.width) * 100)));
                onPercentChange(pct);
            });

            const finishDrag = () => {
                if (!isDragging) return;
                isDragging = false;
                resizer.classList.remove('dragging');
                badge.classList.add('hidden');
                document.body.style.cursor = '';
            };

            resizer.addEventListener('pointerup', finishDrag);
            resizer.addEventListener('pointercancel', finishDrag);
        }

        function setSplitPercentage(leftPct) {
            state.splitLeftPercent = Math.max(20, Math.min(80, leftPct));
            const p3d = document.getElementById('panel-3d');
            const badge = document.getElementById('split-drag-badge');
            p3d.style.width = window.innerWidth >= 1024 ? `${state.splitLeftPercent}%` : '100%';
            if (badge) badge.textContent = `3D: ${state.splitLeftPercent}% | 2D: ${100 - state.splitLeftPercent}%`;
            resize3DCanvas();
        }

        function getCardsForLayer(layerIdx) {
            if (layerIdx >= 0 && layerIdx <= 4) return CARDS_60.filter(c => c[0] === layerIdx);
            const counts = Array.from({ length: 6 }, () => Array(6).fill(0));
            for (const [x, y, z] of CARDS_60) counts[y][z]++;
            const comp = [];
            for (let y = 0; y < 6; y++) {
                for (let z = 0; z < 6; z++) if (counts[y][z] === 1) comp.push([5, y, z]);
            }
            return comp;
        }

        function computeLayerCycles(layerIdx) {
            const layerCards = getCardsForLayer(layerIdx);
            const adjY = Array.from({ length: 6 }, () => []);
            const adjZ = Array.from({ length: 6 }, () => []);

            layerCards.forEach(([x, y, z]) => {
                adjY[y].push({ z, card: [x, y, z] });
                adjZ[z].push({ y, card: [x, y, z] });
            });

            const visitedEdges = new Set();
            const cycles = [];

            for (let startY = 0; startY < 6; startY++) {
                for (const edge of adjY[startY]) {
                    const firstEdgeKey = `${startY}-${edge.z}`;
                    if (visitedEdges.has(firstEdgeKey)) continue;

                    const cycleNodes = [];
                    let currY = startY;
                    let currZ = edge.z;
                    let currCard = edge.card;

                    while (true) {
                        visitedEdges.add(`${currY}-${currZ}`);
                        cycleNodes.push({ nodeType: 'Y', id: currY, outCard: currCard, nextType: 'Z', nextId: currZ });

                        const zNeighbors = adjZ[currZ];
                        let nextEdge = zNeighbors.find(n => !visitedEdges.has(`${n.y}-${currZ}`));
                        if (!nextEdge) break;

                        visitedEdges.add(`${nextEdge.y}-${currZ}`);
                        cycleNodes.push({ nodeType: 'Z', id: currZ, outCard: nextEdge.card, nextType: 'Y', nextId: nextEdge.y });

                        currY = nextEdge.y;
                        if (currY === startY) break;

                        const yNeighbors = adjY[currY];
                        const nextYEdge = yNeighbors.find(n => !visitedEdges.has(`${currY}-${n.z}`));
                        if (!nextYEdge) break;
                        currZ = nextYEdge.z;
                        currCard = nextYEdge.card;
                    }
                    cycles.push(cycleNodes);
                }
            }
            cycles.sort((a, b) => b.length - a.length);
            return cycles;
        }

        const container = document.getElementById('canvas-container');
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
        const _isTouchGpu = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, _isTouchGpu ? 1.25 : 1.75));
        container.appendChild(renderer.domElement);

        const controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;

        scene.add(new THREE.AmbientLight(0xffffff, 0.78));
        const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.88);
        dirLight1.position.set(18, 25, 22);
        scene.add(dirLight1);
        const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.35);
        dirLight2.position.set(-18, -15, -15);
        scene.add(dirLight2);

        const SPACING = 2.2;
        function gridToWorld(x, y, z) {
            return new THREE.Vector3(x * SPACING - 2.0 * SPACING, y * SPACING - 2.5 * SPACING, z * SPACING - 2.5 * SPACING);
        }

        const gridGroup = new THREE.Group();
        const nodesGroup = new THREE.Group();
        const cycleLinesGroup = new THREE.Group();
        const highlight3DGroup = new THREE.Group();
        scene.add(gridGroup, nodesGroup, cycleLinesGroup, highlight3DGroup);

        function createTextSprite(text, color = '#e2e8f0', fontSize = 36, scale = 1.45) {
            const canvas = document.createElement('canvas');
            canvas.width = 320;
            canvas.height = 128;
            const ctx = canvas.getContext('2d');
            ctx.font = `bold ${fontSize}px "JetBrains Mono", monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = color;
            ctx.fillText(text, 160, 64);

            const texture = new THREE.CanvasTexture(canvas);
            const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
            const sprite = new THREE.Sprite(material);
            sprite.scale.set(scale * 2.3, scale, 1);
            return sprite;
        }

        function disposeThreeGroup(group, sharedGeos = null) {
            if (!group) return;
            group.traverse(obj => {
                if (obj.geometry && (!sharedGeos || !sharedGeos.has(obj.geometry))) {
                    obj.geometry.dispose();
                }
                if (obj.material) {
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    mats.forEach(m => {
                        if (m.map) m.map.dispose();
                        m.dispose();
                    });
                }
            });
            group.clear();
        }
        window.disposeThreeGroup = disposeThreeGroup;

        function buildGridAndAxes() {
            disposeThreeGroup(gridGroup);
            const isLight = state.theme === 'academic-light' || state.theme === 'arrakis-dune';
            const lineMat = new THREE.LineBasicMaterial({ color: isLight ? 0x64748b : 0x334155, transparent: true, opacity: isLight ? 0.35 : 0.25 });
            const points = [];

            for (let y = 0; y < 6; y++) for (let z = 0; z < 6; z++) points.push(gridToWorld(0, y, z), gridToWorld(4, y, z));
            for (let x = 0; x < 5; x++) for (let z = 0; z < 6; z++) points.push(gridToWorld(x, 0, z), gridToWorld(x, 5, z));
            for (let x = 0; x < 5; x++) for (let y = 0; y < 6; y++) points.push(gridToWorld(x, y, 0), gridToWorld(x, y, 5));
            gridGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), lineMat));

            if (!state.show3DLabels) return;
            const origin = gridToWorld(-0.45, -0.45, -0.45);
            const xCol = isLight ? '#0284c7' : '#38bdf8';
            const yCol = isLight ? '#059669' : '#34d399';
            const zCol = isLight ? '#7c3aed' : '#c084fc';

            gridGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([origin, gridToWorld(4.65, -0.45, -0.45)]), new THREE.LineBasicMaterial({ color: xCol })));
            for (let x = 0; x < 5; x++) {
                const lbl = createTextSprite(`${x}:${PALETTE_X[x].word}`, xCol, 30, 1.15);
                lbl.position.copy(gridToWorld(x, -0.68, -0.55));
                gridGroup.add(lbl);
            }

            gridGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([origin, gridToWorld(-0.45, 5.65, -0.45)]), new THREE.LineBasicMaterial({ color: yCol })));
            for (let y = 0; y < 6; y++) {
                const lbl = createTextSprite(`${y}:${PALETTE_Y[y].name}`, isLight ? '#0f172a' : PALETTE_Y[y].strokeHex, 28, 1.15);
                lbl.position.copy(gridToWorld(-0.82, y, -0.55));
                gridGroup.add(lbl);
            }

            gridGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([origin, gridToWorld(-0.45, -0.45, 5.65)]), new THREE.LineBasicMaterial({ color: zCol })));
            for (let z = 0; z < 6; z++) {
                const lbl = createTextSprite(`${z}:${PALETTE_Z[z].name}`, zCol, 28, 1.15);
                lbl.position.copy(gridToWorld(-0.78, -0.68, z));
                gridGroup.add(lbl);
            }
        }

        const cardSphereGeo = new THREE.SphereGeometry(0.43, 28, 28);
        const emptySphereGeo = new THREE.SphereGeometry(0.13, 10, 10);
        const haloRingGeo = new THREE.OctahedronGeometry(0.72, 1);
        const SHARED_3D_GEOS = new Set([cardSphereGeo, emptySphereGeo, haloRingGeo]);
        window.SHARED_3D_GEOS = SHARED_3D_GEOS;
        const CARDS_60_SET = new Set(CARDS_60.map(([x, y, z]) => keyOf(x, y, z)));

        function update3DScene() {
            disposeThreeGroup(nodesGroup, SHARED_3D_GEOS);
            disposeThreeGroup(cycleLinesGroup, SHARED_3D_GEOS);
            disposeThreeGroup(highlight3DGroup, SHARED_3D_GEOS);

            const activeSet = CARDS_60_SET;
            let visibleCount = 0;

            for (let x = 0; x < 5; x++) {
                for (let y = 0; y < 6; y++) {
                    for (let z = 0; z < 6; z++) {
                        const key = keyOf(x, y, z);
                        const isCard = activeSet.has(key);
                        const matchesSlice = (state.filterX === null || state.filterX === x);

                        const isHighlightedCard = state.highlightedCard && state.highlightedCard.x === x && state.highlightedCard.y === y && state.highlightedCard.z === z;
                        const renderAsFullSphere = isCard || state.showFullSpace;
                        const isHighlightedByProp = state.highlightedProp && renderAsFullSphere && (state.cycleLayer === x) &&
                            ((state.highlightedProp.type === 'Y' && state.highlightedProp.index === y) ||
                             (state.highlightedProp.type === 'Z' && state.highlightedProp.index === z));
                        const isEmphasized = isHighlightedCard || isHighlightedByProp;

                        if (!renderAsFullSphere && !state.showEmptyNodes && !isHighlightedCard) continue;
                        const pos = gridToWorld(x, y, z);

                        if (renderAsFullSphere) {
                            if (matchesSlice) visibleCount++;
                            let hexColor = PALETTE_Y[y].hex;
                            if (state.colorMode === 'x') hexColor = PALETTE_X[x].hex;
                            if (state.colorMode === 'z') hexColor = PALETTE_Z[z].threeHex;

                            let opacity = matchesSlice ? 1.0 : 0.10;
                            if ((state.highlightedCard || state.highlightedProp) && matchesSlice && !isEmphasized) opacity = 0.30;
                            if (isEmphasized) opacity = 1.0;

                            const mat = new THREE.MeshStandardMaterial({
                                color: new THREE.Color(hexColor),
                                roughness: 0.25,
                                metalness: 0.18,
                                emissive: new THREE.Color(isEmphasized ? '#ffffff' : hexColor),
                                emissiveIntensity: isEmphasized ? 0.55 : (matchesSlice ? 0.22 : 0.02),
                                transparent: true,
                                opacity
                            });

                            const mesh = new THREE.Mesh(cardSphereGeo, mat);
                            mesh.position.copy(pos);
                            if (isEmphasized) mesh.scale.set(1.38, 1.38, 1.38);
                            mesh.userData = { x, y, z, isCard: true, isRealCard: isCard, matchesSlice, hexColor };
                            nodesGroup.add(mesh);

                            if (isEmphasized) {
                                const halo = new THREE.Mesh(haloRingGeo, new THREE.MeshBasicMaterial({ color: 0xfacc15, wireframe: true, transparent: true, opacity: 0.9 }));
                                halo.position.copy(pos);
                                halo.userData = { isRotatingHalo: true };
                                highlight3DGroup.add(halo);
                            }
                        } else {
                            const mesh = new THREE.Mesh(emptySphereGeo, new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: matchesSlice ? 0.18 : 0.03 }));
                            mesh.position.copy(pos);
                            mesh.userData = { x, y, z, isCard: false, matchesSlice };
                            nodesGroup.add(mesh);
                        }
                    }
                }
            }

            if (state.showCycleLines && !state.showFullSpace) {
                for (let x = 0; x < 5; x++) {
                    if (state.filterX !== null && state.filterX !== x) continue;
                    const cycles = computeLayerCycles(x);
                    const layerColor = new THREE.Color(PALETTE_X[x].hex);
                    const baseOpacity = state.filterX === x ? 0.85 : 0.35;

                    cycles.forEach(cycle => {
                        const segPoints = [];
                        for (let i = 0; i < cycle.length; i++) {
                            const c1 = cycle[i].outCard;
                            const c2 = cycle[(i + 1) % cycle.length].outCard;
                            segPoints.push(gridToWorld(c1[0], c1[1], c1[2]), gridToWorld(c2[0], c2[1], c2[2]));
                        }
                        cycleLinesGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(segPoints), new THREE.LineBasicMaterial({ color: layerColor, transparent: true, opacity: baseOpacity })));
                    });
                }
            }

            gridGroup.visible = state.showGridBox;
            const totalTarget = state.showFullSpace ? 180 : 60;
            const counterEl = document.getElementById('visible-counter');
            if (counterEl) counterEl.textContent = `${visibleCount} / ${totalTarget}`;
            update3DLegend();
        }

        function update3DLegend() {
            const legendEl = document.getElementById('color-legend');
            let items = [];
            if (state.colorMode === 'y') items = PALETTE_Y.map((p, i) => ({ hex: p.hex, name: `Y=${i} ${p.name}` }));
            else if (state.colorMode === 'x') items = PALETTE_X.slice(0, 5).map((p, i) => ({ hex: p.hex, name: `X=${i} (${p.word})` }));
            else items = PALETTE_Z.map((p, i) => ({ hex: p.threeHex, name: `Z=${i} ${p.name}` }));

            legendEl.innerHTML = items.map(item => `
                <div class="apple-legend-chip">
                    <span class="w-2 h-2 rounded-full shrink-0" style="background:${item.hex}"></span>
                    <span>${item.name}</span>
                </div>
            `).join('');
        }

        function resize3DCanvas() {
            if (!container || container.clientWidth <= 0 || container.clientHeight <= 0) return;
            camera.aspect = container.clientWidth / container.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(container.clientWidth, container.clientHeight);
        }

        if (typeof ResizeObserver !== 'undefined') {
            new ResizeObserver(() => resize3DCanvas()).observe(container);
        }

        function toggle3DInfoBox(forceExpand = null) {
            const body = document.getElementById('info-box-3d-body');
            const label = document.getElementById('info-box-3d-toggle-text');
            const btn = document.getElementById('btn-toggle-3d-opts');
            const shouldExpand = forceExpand !== null ? forceExpand : body.classList.contains('hidden');
            body.classList.toggle('hidden', !shouldExpand);
            if (label) label.textContent = shouldExpand ? 'Schließen' : 'Optionen';
            if (btn) btn.classList.toggle('is-open', shouldExpand);
        }

        function toggleTooltipBox() {
            const preview = document.getElementById('tt-card-preview');
            const status = document.getElementById('tt-status');
            const btn = document.getElementById('btn-toggle-tooltip');
            const isHidden = preview.classList.contains('hidden');
            preview.classList.toggle('hidden', !isHidden);
            status.classList.toggle('hidden', !isHidden);
            if (btn) {
                const span = btn.querySelector('span');
                if (span) span.textContent = isHidden ? 'Minimieren' : 'Vorschau';
                btn.classList.toggle('is-open', !isHidden);
            }
        }

        function animateCameraLerp(cam, ctrl, targetPos, targetLookAt, duration = 420) {
            if (cam._lerpRaf) cancelAnimationFrame(cam._lerpRaf);
            const startPos = cam.position.clone();
            const startLook = ctrl.target.clone();
            const startTime = performance.now();

            // Bricht den Flug sofort ab, falls der Nutzer manuell mit der Maus eingreift
            const cancelOnUserDrag = () => {
                if (cam._lerpRaf) {
                    cancelAnimationFrame(cam._lerpRaf);
                    cam._lerpRaf = null;
                }
                ctrl.removeEventListener('start', cancelOnUserDrag);
            };
            ctrl.addEventListener('start', cancelOnUserDrag);

            function step(now) {
                const t = Math.min((now - startTime) / duration, 1);
                // Weiches Abbremsen am Ziel (easeOutCubic)
                const ease = 1 - Math.pow(1 - t, 3);

                cam.position.lerpVectors(startPos, targetPos, ease);
                ctrl.target.lerpVectors(startLook, targetLookAt, ease);
                ctrl.update();

                if (t < 1) {
                    cam._lerpRaf = requestAnimationFrame(step);
                } else {
                    cam._lerpRaf = null;
                    ctrl.removeEventListener('start', cancelOnUserDrag);
                }
            }
            cam._lerpRaf = requestAnimationFrame(step);
        }

        function setCameraView(mode, instant = false) {
            ['iso', 'xy', 'xz', 'yz'].forEach(m => {
                const b = document.getElementById(`basic-cam-${m}`);
                if (b) b.classList.toggle('is-active', m === mode);
            });
            const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
            const distScale = aspect < 1.05 ? 1.24 : 1.0;
            const targetLook = new THREE.Vector3(0, -0.3, 0);
            const targetPos = new THREE.Vector3();

            if (mode === 'iso') targetPos.set(16.5 * distScale, 13.0 * distScale, 18.5 * distScale);
            else if (mode === 'xy') targetPos.set(0, -0.3, 25 * distScale);
            else if (mode === 'xz') targetPos.set(0, 25 * distScale, 0.01);
            else if (mode === 'yz') targetPos.set(25 * distScale, -0.3, 0);

            if (instant) {
                controls.target.copy(targetLook);
                camera.position.copy(targetPos);
                controls.update();
            } else {
                animateCameraLerp(camera, controls, targetPos, targetLook, 420);
            }
        }

        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        let hovered3DMesh = null;
        let _raycastRaf = null;
        let _lastRayClientX = 0, _lastRayClientY = 0;

        function run3DHoverRaycast() {
            _raycastRaf = null;
            const rect = renderer.domElement.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;
            mouse.x = ((_lastRayClientX - rect.left) / rect.width) * 2 - 1;
            mouse.y = -((_lastRayClientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(mouse, camera);
            const hit = raycaster.intersectObjects(nodesGroup.children).find(i => i.object.userData.matchesSlice && i.object.userData.isCard);

            if (hit) {
                const { x, y, z } = hit.object.userData;
                renderer.domElement.style.cursor = 'pointer';
                if (hovered3DMesh !== hit.object) {
                    hovered3DMesh = hit.object;
                    highlightCardAcrossViews(x, y, z, false);
                }
            } else {
                renderer.domElement.style.cursor = 'grab';
                if (hovered3DMesh) {
                    hovered3DMesh = null;
                    clearHighlights();
                }
            }
        }

        renderer.domElement.addEventListener('pointermove', (event) => {
            _lastRayClientX = event.clientX;
            _lastRayClientY = event.clientY;
            if (!_raycastRaf) {
                _raycastRaf = requestAnimationFrame(run3DHoverRaycast);
            }
        }, { passive: true });

        renderer.domElement.addEventListener('click', () => {
            if (hovered3DMesh) {
                const { x, y, z } = hovered3DMesh.userData;
                if (state.cycleLayer !== x) selectCycleLayer(x, false);
                highlightCardAcrossViews(x, y, z, false);
            }
        });

        function set2DSubView(subMode) {
            if (state.subView2D !== subMode) playSound('tick');
            state.subView2D = subMode;
            ['ring', 'bipartite', 'matrix'].forEach(m => {
                const btn = document.getElementById(`sub2d-btn-${m}`);
                if (btn) btn.className = `relative z-10 px-3 py-1 rounded-full transition-colors ${m === subMode ? 'pill-btn-active' : 'pill-btn-idle'}`;
            });
            moveSlidingPill('basic-2d-tabs', `sub2d-btn-${subMode}`);

            document.getElementById('card-2d-ring').classList.toggle('hidden', subMode !== 'ring');
            document.getElementById('card-2d-bipartite').classList.toggle('hidden', subMode !== 'bipartite');
            document.getElementById('card-2d-matrix').classList.toggle('hidden', subMode !== 'matrix');
            render2DCycleGraphs();
        }

        function render2DCycleGraphs() {
            const layer = state.cycleLayer;
            const layerCards = getCardsForLayer(layer);
            const cycles = computeLayerCycles(layer);

            for (let i = 0; i <= 5; i++) {
                const btn = document.getElementById(`cyc-layer-${i}`);
                if (btn) btn.className = i === layer
                    ? 'px-1.5 py-0.5 rounded text-[10px] font-bold mono border transition bg-amber-400 text-slate-950 border-amber-300'
                    : 'px-1.5 py-0.5 rounded text-[10px] font-semibold mono border transition bg-slate-900 text-slate-400 border-slate-800 hover:text-white';
            }

            const summaryBadge = document.getElementById('cycle-summary-badge');
            const layerInfo = PALETTE_X[layer];
            if (cycles.length === 1) {
                summaryBadge.textContent = `${layerInfo.short}: 1 Hamilton-Ring (12er)`;
                summaryBadge.className = 'hidden sm:inline-block text-[11px] mono font-semibold px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
            } else {
                summaryBadge.textContent = `${layerInfo.short}: ${cycles.length} Ringe (${cycles.map(c => `${c.length}er`).join(' + ')})`;
                summaryBadge.className = 'hidden sm:inline-block text-[11px] mono font-semibold px-2 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30';
            }

            const active2D = state.subView2D || 'ring';
            if (active2D === 'bipartite') {
                renderBipartiteSVG(layer, layerCards);
            } else if (active2D === 'matrix') {
                renderLayerIncidenceMatrix(layer, layerCards);
            } else {
                renderCycleRingSVG(layer, cycles);
                renderCycleChainsList(layer, cycles);
            }
        }

        function isCardHighlighted(x, y, z) {
            if (state.highlightedCard) return state.highlightedCard.x === x && state.highlightedCard.y === y && state.highlightedCard.z === z;
            if (state.highlightedProp) return (state.highlightedProp.type === 'Y' && state.highlightedProp.index === y) || (state.highlightedProp.type === 'Z' && state.highlightedProp.index === z);
            return false;
        }

        function isPropNodeHighlighted(type, idx) {
            if (state.highlightedProp) return state.highlightedProp.type === type && state.highlightedProp.index === idx;
            if (state.highlightedCard) return (type === 'Y' && state.highlightedCard.y === idx) || (type === 'Z' && state.highlightedCard.z === idx);
            return false;
        }

        function get2DSvgPalette() {
            const isLight = state.theme === 'academic-light' || state.theme === 'arrakis-dune';
            const isOnyx = state.theme === 'onyx-oled';
            return {
                isLight,
                headerFill: isLight ? '#ffffff' : (isOnyx ? '#18181b' : '#0b1220'),
                headerStroke: isLight ? '#cfd1cb' : (isOnyx ? '#2c2c30' : 'rgba(255,255,255,0.10)'),
                headerY: isLight ? '#18181b' : (isOnyx ? '#ededed' : '#38bdf8'),
                headerMid: isLight ? '#585854' : (isOnyx ? '#a1a1aa' : '#fcd34d'),
                headerZ: isLight ? '#18181b' : '#e2e8f0',
                nodeFill: isLight ? '#ffffff' : (isOnyx ? '#141416' : '#0f172a'),
                badgeFill: isLight ? '#ffffff' : (isOnyx ? '#141416' : '#090d16'),
                badgeActiveFill: isLight ? '#18181b' : (isOnyx ? '#27272a' : '#1e293b'),
                textMain: isLight ? '#18181b' : '#f8fafc',
                textSub: isLight ? '#585854' : '#94a3b8',
                textActive: isLight ? '#ffffff' : (isOnyx ? '#ffffff' : '#fde047'),
                activeStroke: isLight ? '#18181b' : '#ffffff',
                symFill: isLight ? '#18181b' : '#F8FAFC',
                symStroke: isLight ? '#ffffff' : '#0f172a',
                zNodeStroke: isLight ? '#a1a1aa' : (isOnyx ? '#52525b' : '#94a3b8'),
                ringStroke1: isLight ? '#18181b' : (isOnyx ? '#a1a1aa' : '#38bdf8'),
                ringStroke2: isLight ? '#71717a' : (isOnyx ? '#71717a' : '#c084fc')
            };
        }

        function renderBipartiteSVG(layer, layerCards) {
            const svg = document.getElementById('svg-bipartite');
            if (!svg) return;
            const pal = get2DSvgPalette();
            const hasAnyHighlight = Boolean(state.highlightedCard || state.highlightedProp);
            const leftX = 95, rightX = 445, startY = 58, stepY = 62;

            const incidentColorsForZ = Array.from({ length: 6 }, () => []);
            layerCards.forEach(([x, y, z]) => incidentColorsForZ[z].push(y));

            let html = `
                <rect x="10" y="6" width="170" height="24" rx="12" fill="${pal.headerFill}" stroke="${pal.headerStroke}"/>
                <text x="95" y="21.5" text-anchor="middle" fill="${pal.headerY}" font-size="10" font-weight="bold" class="mono">KNOTEN: 6 FARBEN (Y)</text>
                <rect x="188" y="6" width="164" height="24" rx="12" fill="${pal.headerFill}" stroke="${pal.headerStroke}"/>
                <text x="270" y="21.5" text-anchor="middle" fill="${pal.headerMid}" font-size="10" font-weight="bold" class="mono">KANTEN: 12 KARTEN</text>
                <rect x="360" y="6" width="170" height="24" rx="12" fill="${pal.headerFill}" stroke="${pal.headerStroke}"/>
                <text x="445" y="21.5" text-anchor="middle" fill="${pal.headerZ}" font-size="10" font-weight="bold" class="mono">KNOTEN: 6 SYMBOLE (Z)</text>
            `;

            const badgePositions = [];
            layerCards.forEach(([x, y, z]) => {
                const y1 = startY + y * stepY;
                const y2 = startY + z * stepY;
                const active = isCardHighlighted(x, y, z);
                const strokeColor = active ? pal.activeStroke : PALETTE_Y[y].hex;
                const opacity = hasAnyHighlight ? (active ? 1.0 : 0.16) : (pal.isLight ? 0.78 : 0.84);
                const ctrlX1 = leftX + 120, ctrlX2 = rightX - 120;

                html += `<path d="M ${leftX} ${y1} C ${ctrlX1} ${y1}, ${ctrlX2} ${y2}, ${rightX} ${y2}" fill="none" stroke="${strokeColor}" stroke-width="${active ? 4.0 : 2.4}" stroke-opacity="${opacity}" class="svg-edge-line" />`;

                const t = 0.24 + ((y * 2 + z) % 7) * 0.085;
                const mt = 1 - t;
                const bx = mt*mt*mt*leftX + 3*mt*mt*t*ctrlX1 + 3*mt*t*t*ctrlX2 + t*t*t*rightX;
                const by = mt*mt*mt*y1 + 3*mt*mt*t*y1 + 3*mt*t*t*y2 + t*t*t*y2;
                badgePositions.push({ x, y, z, bx, by, active });
            });

            badgePositions.sort((a, b) => (a.active ? 1 : 0) - (b.active ? 1 : 0));
            badgePositions.forEach(({ x, y, z, bx, by, active }) => {
                const badgeOpacity = hasAnyHighlight ? (active ? 1.0 : 0.25) : 0.98;
                const labelStr = x === 5 ? `*(${y},${z})` : `(${x},${y},${z})`;
                html += `
                    <g class="svg-card-badge" style="opacity:${badgeOpacity}"
                       onmouseenter="highlightCardAcrossViews(${x},${y},${z}, false)"
                       onmouseout="if(!this.contains(event.relatedTarget)) clearHighlights()"
                       onclick="highlightCardAcrossViews(${x},${y},${z}, true)">
                        <rect x="${bx - 36}" y="${by - 11}" width="72" height="22" rx="11" fill="${active ? pal.badgeActiveFill : pal.badgeFill}" stroke="${active ? pal.activeStroke : PALETTE_Y[y].strokeHex}" stroke-width="${active ? 2.2 : 1.5}" />
                        <svg x="${bx - 31}" y="${by - 8}" width="16" height="16" viewBox="0 0 24 24">${getSymbolInnerSVG(z, PALETTE_Y[y].hex, '#020617', 1.1)}</svg>
                        <text x="${bx + 7}" y="${by + 3.5}" text-anchor="middle" fill="${active ? pal.textActive : pal.textMain}" font-size="10" font-weight="bold" class="mono">${labelStr}</text>
                    </g>
                `;
            });

            for (let y = 0; y < 6; y++) {
                const cy = startY + y * stepY;
                const active = isPropNodeHighlighted('Y', y);
                const col = PALETTE_Y[y];
                html += `
                    <g class="svg-prop-node" style="opacity:${hasAnyHighlight ? (active ? 1.0 : 0.35) : 1.0}"
                       onmouseenter="highlightPropertyAcrossViews('Y', ${y})"
                       onmouseout="if(!this.contains(event.relatedTarget)) clearHighlights()"
                       onclick="highlightPropertyAcrossViews('Y', ${y})">
                        <circle cx="${leftX}" cy="${cy}" r="${active ? 22 : 19}" fill="${pal.nodeFill}" stroke="${active ? pal.activeStroke : col.strokeHex}" stroke-width="${active ? 3.2 : 2.4}" />
                        <circle cx="${leftX - 34}" cy="${cy}" r="7.5" fill="${col.hex}" stroke="${pal.activeStroke}" stroke-width="1" />
                        <text x="${leftX}" y="${cy - 2}" text-anchor="middle" fill="${pal.textMain}" font-size="10.5" font-weight="bold" class="mono">Y=${y}</text>
                        <text x="${leftX}" y="${cy + 10}" text-anchor="middle" fill="${pal.isLight ? col.cardStroke : col.strokeHex}" font-size="9" font-weight="700">${col.name}</text>
                    </g>
                `;
            }

            for (let z = 0; z < 6; z++) {
                const cz = startY + z * stepY;
                const active = isPropNodeHighlighted('Z', z);
                const sym = PALETTE_Z[z];
                const r = active ? 21 : 18;
                const incY = incidentColorsForZ[z];
                html += `
                    <g class="svg-prop-node" style="opacity:${hasAnyHighlight ? (active ? 1.0 : 0.35) : 1.0}"
                       onmouseenter="highlightPropertyAcrossViews('Z', ${z})"
                       onmouseout="if(!this.contains(event.relatedTarget)) clearHighlights()"
                       onclick="highlightPropertyAcrossViews('Z', ${z})">
                        <rect x="${rightX - r}" y="${cz - r}" width="${r * 2}" height="${r * 2}" rx="10" fill="${pal.nodeFill}" stroke="${active ? pal.activeStroke : pal.zNodeStroke}" stroke-width="${active ? 3.2 : 2.0}" />
                        <svg x="${rightX + 24}" y="${cz - 11}" width="21" height="21" viewBox="0 0 24 24">${getSymbolInnerSVG(z, pal.symFill, pal.symStroke, 1.1)}</svg>
                        <circle cx="${rightX + 52}" cy="${cz - 5}" r="4" fill="${incY[0] !== undefined ? PALETTE_Y[incY[0]].hex : '#cbd5e1'}" stroke="${pal.nodeFill}" stroke-width="1"/>
                        <circle cx="${rightX + 52}" cy="${cz + 5}" r="4" fill="${incY[1] !== undefined ? PALETTE_Y[incY[1]].hex : '#cbd5e1'}" stroke="${pal.nodeFill}" stroke-width="1"/>
                        <text x="${rightX}" y="${cz - 2}" text-anchor="middle" fill="${pal.textMain}" font-size="10.5" font-weight="bold" class="mono">Z=${z}</text>
                        <text x="${rightX}" y="${cz + 10}" text-anchor="middle" fill="${pal.textSub}" font-size="8.5" font-weight="700">${sym.name}</text>
                    </g>
                `;
            }
            svg.innerHTML = html;
        }

        function renderCycleRingSVG(layer, cycles) {
            const svg = document.getElementById('svg-cycle-ring');
            if (!svg) return;
            const pal = get2DSvgPalette();
            const hasAnyHighlight = Boolean(state.highlightedCard || state.highlightedProp);
            let html = '';

            const circleConfigs = cycles.length === 1
                ? [{ cx: 270, cy: 222, r: 158, ringStroke: pal.ringStroke1, title: `Hamilton-Zyklus (${PALETTE_X[layer].short})` }]
                : cycles.map((c, idx) => idx === 0
                    ? { cx: 165, cy: 225, r: 116, ringStroke: pal.ringStroke1, title: `Zyklus 1 (${c.length}er-Ring)` }
                    : { cx: 416, cy: 225, r: 80, ringStroke: pal.ringStroke2, title: `Zyklus 2 (${c.length}er-Ring)` });

            cycles.forEach((cycle, cIdx) => {
                const { cx, cy, r, ringStroke, title } = circleConfigs[cIdx];
                const n = cycle.length;

                html += `
                    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ringStroke}" stroke-opacity="0.28" stroke-width="1.8" stroke-dasharray="5,5" />
                    <text x="${cx}" y="${cy - r - 28}" text-anchor="middle" fill="${pal.textMain}" font-size="11" font-weight="bold" class="mono">${title}</text>
                    <text x="${cx}" y="${cy - 4}" text-anchor="middle" fill="${pal.textSub}" font-size="10" font-weight="bold" class="mono">X=${layer === 5 ? '5*' : layer} (${PALETTE_X[layer].word})</text>
                `;

                const pts = cycle.map((step, i) => {
                    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n;
                    return { ...step, px: cx + r * Math.cos(angle), py: cy + r * Math.sin(angle), angle };
                });

                pts.forEach((p1, i) => {
                    const p2 = pts[(i + 1) % n];
                    const [kx, ky, kz] = p1.outCard;
                    const active = isCardHighlighted(kx, ky, kz);

                    html += `<line x1="${p1.px}" y1="${p1.py}" x2="${p2.px}" y2="${p2.py}" stroke="${active ? pal.activeStroke : PALETTE_Y[ky].hex}" stroke-width="${active ? 4.0 : 2.6}" stroke-opacity="${hasAnyHighlight ? (active ? 1.0 : 0.22) : 0.9}" class="svg-edge-line" />`;

                    const midAngle = p1.angle + Math.PI / n;
                    const badgeR = r + (cycles.length === 1 ? 16 : 14);
                    const bx = cx + badgeR * Math.cos(midAngle);
                    const by = cy + badgeR * Math.sin(midAngle);
                    const labelStr = kx === 5 ? `*(${ky},${kz})` : `(${kx},${ky},${kz})`;

                    html += `
                        <g class="svg-card-badge" style="opacity:${hasAnyHighlight ? (active ? 1.0 : 0.28) : 0.98}"
                           onmouseenter="highlightCardAcrossViews(${kx},${ky},${kz}, false)"
                           onmouseleave="clearHighlights()"
                           onclick="highlightCardAcrossViews(${kx},${ky},${kz}, true)">
                            <rect x="${bx - 32}" y="${by - 10}" width="64" height="20" rx="10" fill="${active ? pal.badgeActiveFill : pal.badgeFill}" stroke="${active ? pal.activeStroke : PALETTE_Y[ky].strokeHex}" stroke-width="${active ? 2.2 : 1.5}" />
                            <svg x="${bx - 28}" y="${by - 7}" width="14" height="14" viewBox="0 0 24 24">${getSymbolInnerSVG(kz, PALETTE_Y[ky].hex, '#020617', 1.1)}</svg>
                            <text x="${bx + 6}" y="${by + 3.5}" text-anchor="middle" fill="${active ? pal.textActive : pal.textMain}" font-size="9" font-weight="bold" class="mono">${labelStr}</text>
                        </g>
                    `;
                });

                pts.forEach((p) => {
                    const active = isPropNodeHighlighted(p.nodeType, p.id);
                    const nodeOpacity = hasAnyHighlight ? (active ? 1.0 : 0.32) : 1.0;

                    if (p.nodeType === 'Y') {
                        const col = PALETTE_Y[p.id];
                        const rad = active ? 21 : 18;
                        html += `
                            <g class="svg-prop-node" style="opacity:${nodeOpacity}"
                               onmouseenter="highlightPropertyAcrossViews('Y', ${p.id})"
                               onmouseout="if(!this.contains(event.relatedTarget)) clearHighlights()"
                               onclick="highlightPropertyAcrossViews('Y', ${p.id})">
                                <circle cx="${p.px}" cy="${p.py}" r="${rad}" fill="${pal.nodeFill}" stroke="${active ? pal.activeStroke : col.strokeHex}" stroke-width="${active ? 3.2 : 2.4}" />
                                <circle cx="${p.px}" cy="${p.py - 9}" r="3.5" fill="${col.hex}" />
                                <text x="${p.px}" y="${p.py + 2}" text-anchor="middle" fill="${pal.textMain}" font-size="9.5" font-weight="bold" class="mono">Y=${p.id}</text>
                                <text x="${p.px}" y="${p.py + 11}" text-anchor="middle" fill="${pal.isLight ? col.cardStroke : col.strokeHex}" font-size="8" font-weight="700">${col.name}</text>
                            </g>
                        `;
                    } else {
                        const s = active ? 20 : 17;
                        html += `
                            <g class="svg-prop-node" style="opacity:${nodeOpacity}"
                               onmouseenter="highlightPropertyAcrossViews('Z', ${p.id})"
                               onmouseout="if(!this.contains(event.relatedTarget)) clearHighlights()"
                               onclick="highlightPropertyAcrossViews('Z', ${p.id})">
                                <rect x="${p.px - s}" y="${p.py - s}" width="${s * 2}" height="${s * 2}" rx="9" fill="${pal.nodeFill}" stroke="${active ? pal.activeStroke : pal.zNodeStroke}" stroke-width="${active ? 3.2 : 2.0}" />
                                <svg x="${p.px - 7}" y="${p.py - 14}" width="14" height="14" viewBox="0 0 24 24">${getSymbolInnerSVG(p.id, pal.symFill, pal.symStroke, 1.0)}</svg>
                                <text x="${p.px}" y="${p.py + 10}" text-anchor="middle" fill="${pal.textMain}" font-size="8.5" font-weight="bold" class="mono">Z=${p.id}</text>
                            </g>
                        `;
                    }
                });
            });
            svg.innerHTML = html;
        }

        function renderCycleChainsList(layer, cycles) {
            const listEl = document.getElementById('cycle-chains-list');
            if (!listEl) return;
            const pal = get2DSvgPalette();
            listEl.innerHTML = cycles.map((cycle, idx) => {
                const stepsHtml = cycle.map(step => {
                    const [kx, ky, kz] = step.outCard;
                    const nodeContent = step.nodeType === 'Y'
                        ? `<span class="w-2.5 h-2.5 rounded-full inline-block" style="background:${PALETTE_Y[step.id].hex}"></span> Y=${step.id}`
                        : `${getSymbolSVG(step.id, pal.symFill, 12, pal.symStroke, 1.1)} Z=${step.id}`;
                    const cardLabel = kx === 5 ? `*(${ky},${kz})` : `(${kx},${ky},${kz})`;
                    return `
                        <button onclick="highlightPropertyAcrossViews('${step.nodeType}', ${step.id})" class="apple-chain-chip is-node">${nodeContent}</button>
                        <span class="text-slate-500 text-[10px]">─</span>
                        <button onclick="highlightCardAcrossViews(${kx},${ky},${kz}, true)" class="apple-chain-chip is-card">${getSymbolSVG(kz, PALETTE_Y[ky].hex, 12, '#0f172a', 1.2)}<span>${cardLabel}</span></button>
                        <span class="text-slate-500 text-[10px]">→</span>
                    `;
                }).join('');
                return `<div class="apple-chain-card"><div class="text-[11px] font-bold text-amber-300 mb-2 mono">Zyklus ${idx + 1} (${cycle.length} Karten)</div><div class="flex flex-wrap items-center gap-1">${stepsHtml}<span class="apple-chain-chip is-loop">↺ Y=${cycle[0].id}</span></div></div>`;
            }).join('');
        }

        function renderLayerIncidenceMatrix(layer, layerCards) {
            const titleEl = document.getElementById('layer-matrix-title');
            const matEl = document.getElementById('layer-incidence-matrix');
            if (!titleEl || !matEl) return;
            titleEl.textContent = layer === 5 ? `6×6 Komplement-Matrix (X=5*)` : `6×6 Schicht-Matrix X=${layer} (${PALETTE_X[layer].word})`;
            const grid = Array.from({ length: 6 }, () => Array(6).fill(null));
            layerCards.forEach(([x, y, z]) => grid[y][z] = [x, y, z]);
            const pal = get2DSvgPalette();

            let html = `<table class="apple-mat-table w-full text-center mono text-[11px] border-separate">
                <colgroup>
                    <col class="apple-mat-col-y">
                    <col><col><col><col><col><col>
                    <col class="apple-mat-col-sum">
                </colgroup>
                <thead><tr><th class="apple-mat-corner">Y \\ Z</th>`;
            for (let z = 0; z < 6; z++) {
                html += `<th class="apple-mat-col-hdr">
                    <div class="apple-mat-col-hdr-inner">
                        <span class="apple-mat-hdr-top">${getSymbolSVG(z, pal.symFill, 13, pal.symStroke, 1.1)}<span>Z=${z}</span></span>
                        <span class="apple-mat-hdr-sub">${PALETTE_Z[z].name}</span>
                    </div>
                </th>`;
            }
            html += `<th class="apple-mat-sum-hdr">∑</th></tr></thead><tbody>`;

            for (let y = 0; y < 6; y++) {
                html += `<tr><th scope="row" class="apple-mat-row-hdr"><span class="apple-mat-dot" style="background:${PALETTE_Y[y].hex}"></span><span class="apple-mat-row-code">Y=${y}</span><span class="apple-mat-row-name">${PALETTE_Y[y].name}</span></th>`;
                for (let z = 0; z < 6; z++) {
                    const card = grid[y][z];
                    if (card) {
                        const [kx, ky, kz] = card;
                        const active = isCardHighlighted(kx, ky, kz);
                        const lbl = kx === 5 ? `*${ky},${kz}` : `${kx},${ky},${kz}`;
                        html += `<td class="apple-mat-td"><button type="button" onclick="highlightCardAcrossViews(${kx},${ky},${kz}, true)" class="apple-mat-cell ${active ? 'is-active' : ''}">${getSymbolSVG(kz, PALETTE_Y[ky].hex, 15, '#0f172a', 1.2)}<span>(${lbl})</span></button></td>`;
                    } else {
                        html += `<td class="apple-mat-td"><div class="apple-mat-empty" aria-hidden="true">·</div></td>`;
                    }
                }
                html += `<td class="apple-mat-sum">2</td></tr>`;
            }
            html += `</tbody></table>`;
            matEl.innerHTML = html;
        }

        function updatePhysicalCardPreview(x, y, z) {
            const prev = document.getElementById('tt-card-preview');
            if (prev) prev.innerHTML = renderCardSymbolsHTML(x, y, z, 13);
        }

        function highlightCardAcrossViews(x, y, z, lockLayer = false) {
            if (lockLayer && x <= 4 && state.cycleLayer !== x) state.cycleLayer = x;
            state.highlightedCard = { x, y, z };
            state.highlightedProp = null;
            const anz = PALETTE_X[x], col = PALETTE_Y[y], sym = PALETTE_Z[z];
            updatePhysicalCardPreview(x, y, z);
            const coordsEl = document.getElementById('tt-coords');
            const statusEl = document.getElementById('tt-status');
            if (coordsEl) coordsEl.textContent = x === 5 ? `Komplement *(${y}, ${z})` : `Karte (${x}, ${y}, ${z}) → ${anz.count}× ${col.name} ${sym.name}`;
            const inDeck60 = CARDS_60.some(c => c[0] === x && c[1] === y && c[2] === z);
            const deckSuffix = (state.showFullSpace && x < 5) ? (inDeck60 ? ' · im 60er-Deck' : ' · Vollraum') : '';
            if (statusEl) statusEl.textContent = `X=${x} (${anz.word}) • Y=${y} (${col.name}) • Z=${z} (${sym.name})${deckSuffix}`;
            update3DScene();
            render2DCycleGraphs();
        }

        function highlightPropertyAcrossViews(type, index) {
            state.highlightedProp = { type, index };
            state.highlightedCard = null;
            update3DScene();
            render2DCycleGraphs();
        }

        function clearHighlights() {
            state.highlightedCard = null;
            state.highlightedProp = null;
            update3DScene();
            render2DCycleGraphs();
        }

        function renderProjectionMatrices() {
            const matXY = Array.from({ length: 5 }, () => Array(6).fill(0));
            const matXZ = Array.from({ length: 5 }, () => Array(6).fill(0));
            const matYZ = Array.from({ length: 6 }, () => Array(6).fill(0));
            for (const [x, y, z] of CARDS_60) { matXY[x][y]++; matXZ[x][z]++; matYZ[y][z]++; }

            let htmlXY = `<table class="w-full text-center mono text-xs border-separate border-spacing-1"><thead><tr><th>X\\Y</th>${[0,1,2,3,4,5].map(y => `<th>Y=${y}</th>`).join('')}</tr></thead><tbody>`;
            for (let x = 0; x < 5; x++) htmlXY += `<tr><td class="text-cyan-300 font-bold">X=${x}</td>${[0,1,2,3,4,5].map(y => `<td class="py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold">${matXY[x][y]}</td>`).join('')}</tr>`;
            const mxy = document.getElementById('matrix-xy');
            if (mxy) mxy.innerHTML = htmlXY + `</tbody></table>`;

            let htmlXZ = `<table class="w-full text-center mono text-xs border-separate border-spacing-1"><thead><tr><th>X\\Z</th>${[0,1,2,3,4,5].map(z => `<th>Z=${z}</th>`).join('')}</tr></thead><tbody>`;
            for (let x = 0; x < 5; x++) htmlXZ += `<tr><td class="text-cyan-300 font-bold">X=${x}</td>${[0,1,2,3,4,5].map(z => `<td class="py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold">${matXZ[x][z]}</td>`).join('')}</tr>`;
            const mxz = document.getElementById('matrix-xz');
            if (mxz) mxz.innerHTML = htmlXZ + `</tbody></table>`;

            let htmlYZ = `<table class="w-full text-center mono text-xs border-separate border-spacing-1"><thead><tr><th>Y\\Z</th>${[0,1,2,3,4,5].map(z => `<th>Z=${z}</th>`).join('')}</tr></thead><tbody>`;
            for (let y = 0; y < 6; y++) htmlYZ += `<tr><td class="text-slate-200 font-bold">Y=${y}</td>${[0,1,2,3,4,5].map(z => `<td class="py-1 rounded ${matYZ[y][z] === 2 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-purple-500/25 text-purple-200 font-bold'}">${matYZ[y][z]}</td>`).join('')}</tr>`;
            const myz = document.getElementById('matrix-yz');
            if (myz) myz.innerHTML = htmlYZ + `</tbody></table>`;
        }

        function renderCardList() {
            const countEl = document.getElementById('card-list-count');
            const gridEl = document.getElementById('card-list-grid');
            if (!countEl || !gridEl) return;
            const q = state.searchQuery.trim().toLowerCase();
            const sourceCards = state.showFullSpace
                ? Array.from({ length: 180 }, (_, idx) => [Math.floor(idx / 36), Math.floor((idx % 36) / 6), idx % 6])
                : [...CARDS_60].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
            const totalCards = state.showFullSpace ? 180 : 60;
            const listHead = document.getElementById('basic-card-list-heading');
            if (listHead) listHead.textContent = state.showFullSpace ? 'Alle 180 Vollraum-Karten im Format 63:88' : 'Alle 60 Spielkarten im Format 63:88';
            const filtered = sourceCards.filter(([x, y, z]) => `(${x},${y},${z}) ${PALETTE_X[x].word.toLowerCase()} ${PALETTE_Y[y].name.toLowerCase()} ${PALETTE_Z[z].name.toLowerCase()}`.includes(q));
            countEl.textContent = `${filtered.length} / ${totalCards} Karten`;
            gridEl.innerHTML = filtered.map(([x, y, z]) => `
                <button onclick="selectCycleLayer(${x}); setLayoutMode('split'); highlightCardAcrossViews(${x},${y},${z}, true);" class="card-63-88 p-1.5 rounded-xl border-2 border-slate-300 bg-white text-left flex flex-col justify-between shadow hover:border-cyan-400 transition overflow-hidden">
                    <div class="blink-card-inner">
                        <div class="blink-card-top">
                            <span>(${x},${y},${z})</span>
                            <span class="blink-card-badge">${PALETTE_X[x].count}×</span>
                        </div>
                        <div class="flex-1 w-full min-h-0 my-0.5 pointer-events-none overflow-hidden">
                            ${renderCardSymbolsHTML(x, y, z)}
                        </div>
                        <div class="blink-card-bot">
                            <span class="truncate">${PALETTE_Y[y].name}</span>
                            <span class="truncate">${PALETTE_Z[z].name}</span>
                        </div>
                    </div>
                </button>
            `).join('');
        }

        function toggleBasicFullSpace(forceVal = null) {
            const next = forceVal !== null ? Boolean(forceVal) : !state.showFullSpace;
            state.showFullSpace = next;
            playSound('tick');

            if (next) {
                state.filterX = null;
                if (state.cycleLayer === 5) state.cycleLayer = 0;
                updateGlobalLayerButtons();
            }

            const btn = document.getElementById('btn-basic-fullspace');
            if (btn) {
                btn.classList.toggle('is-active', next);
                btn.setAttribute('aria-pressed', next ? 'true' : 'false');
            }
            if (state.currentPage === 'basic-model') updateModelsSharedBar('basic-model');
            refreshAll();
        }

        function selectActiveLayer(layerVal) {
            playSound('tick');
            if (layerVal === 'all') {
                state.filterX = null;
                if (state.cycleLayer === 5) state.cycleLayer = 0;
            } else {
                const num = parseInt(layerVal, 10);
                if (num === 5) { state.filterX = null; state.cycleLayer = 5; }
                else { state.filterX = num; state.cycleLayer = num; }
            }
            updateGlobalLayerButtons();
            refreshAll();
        }

        function selectCycleLayer(layerIdx, sync3DFilter = true) {
            state.cycleLayer = layerIdx;
            if (sync3DFilter) state.filterX = layerIdx <= 4 ? layerIdx : null;
            updateGlobalLayerButtons();
            refreshAll();
        }

        function updateGlobalLayerButtons() {
            let activeKey = 'all';
            if (state.cycleLayer === 5 && state.filterX === null) {
                activeKey = '5';
            } else if (state.filterX !== null) {
                activeKey = String(state.filterX);
            }

            ['all', '0', '1', '2', '3', '4', '5'].forEach(k => {
                const btn = document.getElementById(`basic-x-${k}`);
                if (!btn) return;
                const active = (k === activeKey);
                const pad = k === 'all' ? 'px-2.5' : 'px-2';
                btn.className = `relative z-10 ${pad} py-0.5 rounded-full transition-colors ${active ? 'pill-btn-active' : 'pill-btn-idle'}`;
            });
            moveSlidingPill('basic-layer-tabs', `basic-x-${activeKey}`);
        }

        function setLayoutMode(mode) {
            const splitWorkspace = document.getElementById('basic-split-workspace');
            const matWorkspace = document.getElementById('basic-matrices-workspace');
            const p3d = document.getElementById('panel-3d');
            const p2d = document.getElementById('panel-2d');
            const resizer = document.getElementById('split-resizer');

            playSound('tick');
            ['split', '3d', '2d', 'matrices'].forEach(m => {
                const btn = document.getElementById(`layout-btn-${m}`);
                if (btn) btn.className = `relative z-10 px-3 py-1 rounded-full transition-colors ${m === mode ? 'pill-btn-active' : 'pill-btn-idle'}`;
            });
            moveSlidingPill('basic-layout-tabs', `layout-btn-${mode}`);
            if (mode === 'matrices') {
                splitWorkspace.classList.add('hidden');
                matWorkspace.classList.remove('hidden');
                return;
            }
            splitWorkspace.classList.remove('hidden');
            matWorkspace.classList.add('hidden');

            p3d.classList.toggle('hidden', mode === '2d');
            p2d.classList.toggle('hidden', mode === '3d');
            resizer.classList.toggle('lg:flex', mode === 'split');
            resizer.classList.toggle('lg:hidden', mode !== 'split');
            if (mode === '3d') p3d.style.width = '100%';
            else if (mode === 'split') setSplitPercentage(state.splitLeftPercent);

            setTimeout(() => { resize3DCanvas(); setCameraView('iso'); }, 40);
        }

        // ============================================================================
        // EINHEITLICHE SICHERHEITSABFRAGE & ERSTBESUCHER-ONBOARDING
        // ============================================================================
        const blinkConfirmState = { onConfirm: null, onCancel: null, open: false };

        window.showBlinkConfirm = function ({
            title = 'Aktion bestätigen?',
            message = '',
            confirmLabel = 'Bestätigen',
            cancelLabel = 'Abbrechen',
            danger = true,
            onConfirm = null,
            onCancel = null
        } = {}) {
            const modal = document.getElementById('blink-confirm-modal');
            if (!modal) {
                if (typeof onConfirm === 'function') onConfirm();
                return;
            }
            blinkConfirmState.onConfirm = onConfirm;
            blinkConfirmState.onCancel = onCancel;
            blinkConfirmState.open = true;

            const tEl = document.getElementById('blink-confirm-title');
            const mEl = document.getElementById('blink-confirm-msg');
            const okBtn = document.getElementById('blink-confirm-ok');
            const cancelBtn = document.getElementById('blink-confirm-cancel');
            if (tEl) tEl.textContent = title;
            if (mEl) mEl.textContent = message;
            if (cancelBtn) cancelBtn.textContent = cancelLabel;
            if (okBtn) {
                okBtn.textContent = confirmLabel;
                okBtn.className = `${danger ? 'blink-confirm-danger-btn' : 'modal-pill-cta'} px-4 py-2 rounded-full font-bold text-xs tracking-wide transition`;
            }

            if (typeof playSound === 'function') playSound('tick');
            modal.classList.remove('hidden');
            modal.classList.add('flex');
            requestAnimationFrame(() => {
                modal.classList.remove('opacity-0');
                const sheet = modal.firstElementChild;
                if (sheet) sheet.classList.remove('scale-95');
            });
            if (cancelBtn) setTimeout(() => cancelBtn.focus(), 40);
        };

        window.closeBlinkConfirm = function (confirmed = false) {
            const modal = document.getElementById('blink-confirm-modal');
            if (!modal || !blinkConfirmState.open) return;
            blinkConfirmState.open = false;
            const cbConfirm = blinkConfirmState.onConfirm;
            const cbCancel = blinkConfirmState.onCancel;
            blinkConfirmState.onConfirm = null;
            blinkConfirmState.onCancel = null;

            modal.classList.add('opacity-0');
            const sheet = modal.firstElementChild;
            if (sheet) sheet.classList.add('scale-95');
            if (modal._closeTimer) clearTimeout(modal._closeTimer);
            modal._closeTimer = setTimeout(() => {
                modal._closeTimer = null;
                if (!blinkConfirmState.open) {
                    modal.classList.add('hidden');
                    modal.classList.remove('flex');
                }
            }, 180);

            if (confirmed && typeof cbConfirm === 'function') cbConfirm();
            else if (!confirmed && typeof cbCancel === 'function') cbCancel();
        };

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && blinkConfirmState.open) {
                e.stopImmediatePropagation();
                closeBlinkConfirm(false);
            }
        }, true);

        // ============================================================================
        // PERSÖNLICHE BESTZEITEN & 1-KLICK „NÄCHSTES RÄTSEL“-FLOW (SUDOKU · ENDGAME · DEDUKTION)
        // ============================================================================
        (function initBlinkPuzzleRecords() {
            const STORAGE_KEY = 'blink_puzzle_records_v1';
            const TIERS = [
                { id: 'iron',        label: 'Iron',        sudokuEmpty: 8 },
                { id: 'silver',      label: 'Silver',      sudokuEmpty: 11 },
                { id: 'gold',        label: 'Gold',        sudokuEmpty: 14 },
                { id: 'diamond',     label: 'Diamond',     sudokuEmpty: 16 },
                { id: 'grandmaster', label: 'Grandmaster', sudokuEmpty: 18 },
                { id: 'challenger',  label: 'Challenger',  sudokuEmpty: 21 }
            ];

            function loadAll() {
                try {
                    const raw = localStorage.getItem(STORAGE_KEY);
                    return raw ? JSON.parse(raw) : {};
                } catch { return {}; }
            }

            function saveAll(data) {
                try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
            }

            function formatTime(ms) {
                const safe = Math.max(0, Number(ms) || 0);
                const totalSec = safe / 1000;
                const mins = Math.floor(totalSec / 60);
                const secs = Math.floor(totalSec % 60);
                const tenths = Math.floor((safe % 1000) / 100);
                return `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;
            }

            function getNextTier(diffId) {
                const idx = TIERS.findIndex(t => t.id === diffId);
                if (idx < 0 || idx >= TIERS.length - 1) return null;
                return TIERS[idx + 1];
            }

            function getTierById(diffId) {
                return TIERS.find(t => t.id === diffId) || TIERS[0];
            }

            function inferSudokuTier(emptyCount) {
                if (emptyCount >= 20) return TIERS[5];
                if (emptyCount >= 17) return TIERS[4];
                if (emptyCount >= 15) return TIERS[3];
                if (emptyCount >= 13) return TIERS[2];
                if (emptyCount >= 10) return TIERS[1];
                return TIERS[0];
            }

            function recordSolve(mode, key, elapsedMs, moves = null) {
                const all = loadAll();
                const fullKey = `${mode}:${key}`;
                const prev = all[fullKey] || null;
                const safeMs = Math.max(100, Math.round(Number(elapsedMs) || 0));
                const isNewRecord = !prev || !prev.bestMs || safeMs < prev.bestMs;
                const nextRec = {
                    bestMs: isNewRecord ? safeMs : prev.bestMs,
                    bestMoves: (moves !== null && (!prev || prev.bestMoves == null || moves < prev.bestMoves)) ? moves : (prev ? prev.bestMoves : moves),
                    solvedCount: (prev ? (prev.solvedCount || 0) : 0) + 1,
                    lastMs: safeMs,
                    updatedAt: Date.now()
                };
                all[fullKey] = nextRec;
                saveAll(all);
                return {
                    elapsedMs: safeMs,
                    bestMs: nextRec.bestMs,
                    prevBestMs: prev ? prev.bestMs : null,
                    isNewRecord,
                    solvedCount: nextRec.solvedCount,
                    moves
                };
            }

            function getRecord(mode, key) {
                const all = loadAll();
                return all[`${mode}:${key}`] || null;
            }

            window.BlinkPuzzleRecords = {
                TIERS,
                formatTime,
                getNextTier,
                getTierById,
                inferSudokuTier,
                recordSolve,
                getRecord
            };
        })();

        // ============================================================================
        // APPLE-FEINSCHLIFF: iOS-SHEET-TIEFE & ROLLENDE ZAHLEN (NUMBER ROLL)
        // ============================================================================
        (function initApplePolish() {
            // 1. iOS-Sheet-Tiefe: erkennt jedes geöffnete Modal automatisch (gecachte Knoten)
            let modalNodes = [];
            function syncSheetDepth() {
                let anyOpen = false;
                for (let i = 0; i < modalNodes.length; i++) {
                    if (!modalNodes[i].classList.contains('hidden')) {
                        anyOpen = true;
                        break;
                    }
                }
                document.body.classList.toggle('ios-sheet-open', anyOpen);
            }

            // 2. Rollende Zahlen (sanfter Richtungs-Roll bei Zahlenänderung ohne Reflow-Thrashing)
            const WATCHED_IDS = [
                'player-deck-count',
                'vh-deck-count',
                'ai-total-remaining',
                'score-player-total',
                'score-ai-total',
                'eg-solved-counter',
                'eg-moves-pill',
                'mc-clu-k-val',
                'mc-conv-status',
                'sdk-stat-rows',
                'sdk-stat-cols',
                'sdk-stat-diags'
            ];

            function parseLeadingNum(txt) {
                const m = String(txt || '').match(/-?\d+(?:[.,]\d+)?/);
                return m ? parseFloat(m[0].replace(',', '.')) : null;
            }

            function triggerRoll(el, prevVal, nextVal) {
                const dirCls = (prevVal !== null && nextVal !== null && nextVal < prevVal)
                    ? 'num-roll-down'
                    : 'num-roll-up';
                el.classList.remove('num-roll-up', 'num-roll-down');
                requestAnimationFrame(() => {
                    el.classList.add(dirCls);
                });
            }

            function setup() {
                modalNodes = Array.from(document.querySelectorAll('[id$="-modal"]'));
                const modalObserver = new MutationObserver(syncSheetDepth);
                for (let i = 0; i < modalNodes.length; i++) {
                    modalObserver.observe(modalNodes[i], { attributes: true, attributeFilter: ['class'] });
                }
                syncSheetDepth();

                WATCHED_IDS.forEach(id => {
                    const el = document.getElementById(id);
                    if (!el) return;
                    let lastText = el.textContent;
                    let lastNum = parseLeadingNum(lastText);
                    const obs = new MutationObserver(() => {
                        const curText = el.textContent;
                        if (curText === lastText) return;
                        const curNum = parseLeadingNum(curText);
                        triggerRoll(el, lastNum, curNum);
                        lastText = curText;
                        lastNum = curNum;
                    });
                    obs.observe(el, { characterData: true, childList: true });
                });
            }

            window.BlinkApplePolish = { syncSheetDepth, triggerRoll };

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', setup);
            } else {
                setup();
            }
        })();

        // ============================================================================
        // INTERAKTIVER LIVE-SPOTLIGHT WEBSITE-GUIDE (HAPTISCH & IN-PLACE)
        // ============================================================================
        (function initBlinkSiteGuide() {
            const ALL_STEPS = [
                {
                    id: 'nav-dock',
                    page: 'home',
                    area: 'Navigation',
                    title: 'Schwebendes Navigations-Dock',
                    desc: 'Wechsle oben jederzeit direkt zwischen Modellen, Stochastik-Labor, KI-Training, Kurssitzungen und Spieltisch.',
                    target: '#main-nav-bar',
                    padding: 8,
                    radius: 24,
                    events: ['pointerover', 'click'],
                    enter: () => { if (typeof navigateTo === 'function') navigateTo('home'); }
                },
                {
                    id: 'model-3d',
                    page: 'basic-model',
                    area: '3D-Modelle',
                    title: 'Der 3D-Koordinatenraum',
                    desc: 'Jede Blink-Karte ist ein Punkt im Raum. Ziehe direkt im 3D-Feld zum Drehen, zoome hinein oder klicke einzelne Karten an.',
                    target: '#panel-3d',
                    fallback: '#canvas-container',
                    padding: 4,
                    radius: 16,
                    events: ['pointerdown', 'wheel'],
                    enter: () => {
                        if (typeof navigateTo === 'function') navigateTo('basic-model');
                    }
                },
                {
                    id: 'model-layers',
                    page: 'basic-model',
                    area: '3D-Modelle',
                    title: 'Modelle, Schichten & Ansichten',
                    desc: 'Über die linke Leiste wechselst du zwischen Grundlegendem und Erweitertem Modell (ℤ₅³), filterst Schichten und steuerst die Perspektive.',
                    target: '#ws-rail-basic-model .g3-rail-card',
                    fallback: '#ws-rail-basic-model',
                    fallback2: '#basic-layer-tabs',
                    padding: 8,
                    radius: 20,
                    events: ['click'],
                    enter: () => {
                        if (typeof navigateTo === 'function') navigateTo('basic-model');
                    }
                },
                {
                    id: 'lab-tabs',
                    page: 'lab',
                    area: 'Stochastik-Labor',
                    title: 'Monte-Carlo & Clusterdichte',
                    desc: 'Wähle links zwischen Monte-Carlo-Engine und Clusterdichte-Vergleich und starte eigene Simulationen direkt in Echtzeit.',
                    target: '#ws-rail-lab .g3-rail-card',
                    fallback: '#ws-rail-lab',
                    fallback2: '#lab-mode-tabs',
                    padding: 8,
                    radius: 20,
                    events: ['click'],
                    enter: () => { if (typeof navigateTo === 'function') navigateTo('lab'); }
                },
                {
                    id: 'ai-lab',
                    page: 'ai',
                    area: 'KI-Training',
                    title: 'Deine eigene Blink-KI',
                    desc: 'Erschaffe hier deine eigene KI, verteile Fokuspunkte auf strategische Eigenschaften und trainiere sie live im Scrim gegen dich.',
                    target: '#ai-empty-state',
                    fallback: '#ai-profile-panel',
                    fallback2: '#ai-creator-panel',
                    padding: 8,
                    radius: 20,
                    events: ['click'],
                    enter: () => { if (typeof navigateTo === 'function') navigateTo('ai'); }
                },
                {
                    id: 'course-tabs',
                    page: 'lesson',
                    area: 'Schülerkurs',
                    title: '8 Sitzungen & Kurs-Lobby',
                    desc: 'In der linken Leiste springst du zwischen allen 8 interaktiven Kurssitzungen und der gemeinsamen Live-Kurs-Lobby.',
                    target: '#ws-rail-lesson .g3-rail-card',
                    fallback: '#ws-rail-lesson',
                    fallback2: '#lesson-mode-tabs',
                    padding: 8,
                    radius: 20,
                    events: ['click'],
                    enter: () => {
                        if (typeof openLessonPage === 'function') openLessonPage((typeof state !== 'undefined' && state.currentLesson) || 1);
                        else if (typeof navigateTo === 'function') navigateTo('lesson');
                    }
                },
                {
                    id: 'game-modes',
                    page: 'game',
                    area: 'Spielen',
                    title: 'Duelle & Rätsel-Modi',
                    desc: 'Wähle in der linken Leiste deinen Modus: Blink-Duell, Das Verhör, Daily Challenge, Blink-Sudoku, Endgame-Puzzles oder Cluster-Cascade.',
                    target: '#g3-left-modes .g3-rail-card',
                    fallback: '#g3-left-modes',
                    fallback2: '#game-mode-tabs',
                    padding: 8,
                    radius: 20,
                    events: ['click'],
                    enter: () => { if (typeof navigateTo === 'function') navigateTo('game'); }
                },
                {
                    id: 'settings-gear',
                    page: null,
                    area: 'Einstellungen',
                    title: 'Themes, Audio, Cloud & Codierung',
                    desc: 'Klicke auf das Zahnrad oben rechts für die 6 Farb-Themes, Sound & Musik, dein Cloud-Konto und die Codierungstabelle.',
                    target: '#settings-gear-btn',
                    padding: 8,
                    radius: 24,
                    events: ['click'],
                    enter: () => { /* bleibt auf der aktuellen Seite für flüssigen Abschluss */ }
                }
            ];

            let activeSteps = [];
            let currentIdx = 0;
            let isOpen = false;
            let triedIds = new Set();
            let detachTargetListeners = null;
            let repositionRaf = null;
            let settleTimer = null;

            const els = () => ({
                root: document.getElementById('blink-guide-root'),
                maskHole: document.getElementById('guide-mask-hole'),
                spot: document.getElementById('blink-guide-spot'),
                card: document.getElementById('blink-guide-card'),
                progress: document.getElementById('guide-progress-fill'),
                counter: document.getElementById('guide-step-counter'),
                area: document.getElementById('guide-area-badge'),
                title: document.getElementById('guide-card-title'),
                desc: document.getElementById('guide-card-desc'),
                dots: document.getElementById('guide-dots'),
                prevBtn: document.getElementById('guide-prev-btn'),
                nextBtn: document.getElementById('guide-next-btn'),
                closeBtn: document.getElementById('guide-close-btn')
            });

            function isPageAllowedForGuide(pageId) {
                if (!pageId) return true;
                try {
                    if (window.BlinkCourseAccess && typeof window.BlinkCourseAccess.isPageAllowed === 'function') {
                        return window.BlinkCourseAccess.isPageAllowed(pageId) !== false;
                    }
                } catch (_) { /* ignore */ }
                return true;
            }

            function resolveTarget(step) {
                const selectors = [step.target, step.fallback, step.fallback2].filter(Boolean);
                for (const sel of selectors) {
                    const node = document.querySelector(sel);
                    if (!node) continue;
                    const rect = node.getBoundingClientRect();
                    if (rect.width > 4 && rect.height > 4) return node;
                }
                return null;
            }

            function clearTargetListeners() {
                if (typeof detachTargetListeners === 'function') {
                    detachTargetListeners();
                    detachTargetListeners = null;
                }
            }

            function renderSpotCelebrate(step) {
                const { spot } = els();
                if (spot) spot.classList.toggle('is-celebrate', triedIds.has(step.id));
            }

            function renderDots() {
                const { dots } = els();
                if (!dots) return;
                dots.innerHTML = '';
                activeSteps.forEach((step, idx) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'guide-dot-btn';
                    if (idx === currentIdx) btn.classList.add('is-current');
                    else if (triedIds.has(step.id)) btn.classList.add('is-tried');
                    btn.title = `${idx + 1}. ${step.title}`;
                    btn.setAttribute('aria-label', `Schritt ${idx + 1}: ${step.title}`);
                    btn.addEventListener('click', () => goToStep(idx));
                    dots.appendChild(btn);
                });
            }

            function positionOverlay() {
                if (!isOpen) return;
                const step = activeSteps[currentIdx];
                if (!step) return;
                const { spot, card, maskHole } = els();
                if (!spot || !card) return;

                const vw = window.innerWidth;
                const vh = window.innerHeight;
                const targetEl = resolveTarget(step);
                const pad = step.padding != null ? step.padding : 8;

                let spotRect;
                if (targetEl) {
                    const r = targetEl.getBoundingClientRect();
                    const left = Math.max(8, r.left - pad);
                    const top = Math.max(8, r.top - pad);
                    const right = Math.min(vw - 8, r.right + pad);
                    const bottom = Math.min(vh - 8, r.bottom + pad);
                    const width = Math.max(24, right - left);
                    const height = Math.max(24, bottom - top);
                    const safeRadius = Math.min(step.radius || 18, Math.floor(Math.min(width, height) / 2), 26);

                    spotRect = { left, top, width, height, right, bottom };
                    spot.style.opacity = '1';
                    spot.style.left = `${Math.round(left)}px`;
                    spot.style.top = `${Math.round(top)}px`;
                    spot.style.width = `${Math.round(width)}px`;
                    spot.style.height = `${Math.round(height)}px`;
                    spot.style.borderRadius = `${safeRadius}px`;

                    if (maskHole) {
                        maskHole.setAttribute('x', String(Math.round(left)));
                        maskHole.setAttribute('y', String(Math.round(top)));
                        maskHole.setAttribute('width', String(Math.round(width)));
                        maskHole.setAttribute('height', String(Math.round(height)));
                        maskHole.setAttribute('rx', String(safeRadius));
                        maskHole.setAttribute('ry', String(safeRadius));
                    }
                } else {
                    spot.style.opacity = '0';
                    if (maskHole) {
                        maskHole.setAttribute('width', '0');
                        maskHole.setAttribute('height', '0');
                    }
                    spotRect = { left: vw / 2, top: vh / 2, width: 0, height: 0, right: vw / 2, bottom: vh / 2 };
                }

                // Intelligente Platzierung der Karte neben/unter/über dem Spotlight
                const cardW = card.offsetWidth || Math.min(368, vw - 24);
                const cardH = card.offsetHeight || 240;
                const gap = 16;
                const margin = 14;
                const isHugeTarget = spotRect.width > vw * 0.62 && spotRect.height > vh * 0.52;
                const isTallLeftRail = spotRect.height > spotRect.width * 1.15 && spotRect.left < vw * 0.35;

                let cardLeft;
                let cardTop;

                if (isHugeTarget) {
                    // Großer 3D-Canvas: Karte dezent unten rechts parken, damit die Fläche frei bleibt
                    cardLeft = vw - cardW - 20;
                    cardTop = vh - cardH - 20;
                } else if (isTallLeftRail && spotRect.right + gap + cardW <= vw - margin) {
                    // Linke Modus-Leiste: Karte direkt rechts daneben platzieren
                    cardLeft = spotRect.right + gap;
                    cardTop = Math.max(margin, spotRect.top + 10);
                } else if (spotRect.bottom + gap + cardH <= vh - margin) {
                    // Darunter
                    cardTop = spotRect.bottom + gap;
                    cardLeft = spotRect.left + (spotRect.width - cardW) / 2;
                } else if (spotRect.top - gap - cardH >= margin) {
                    // Darüber
                    cardTop = spotRect.top - gap - cardH;
                    cardLeft = spotRect.left + (spotRect.width - cardW) / 2;
                } else if (spotRect.right + gap + cardW <= vw - margin) {
                    // Rechts daneben
                    cardLeft = spotRect.right + gap;
                    cardTop = spotRect.top + (spotRect.height - cardH) / 2;
                } else if (spotRect.left - gap - cardW >= margin) {
                    // Links daneben
                    cardLeft = spotRect.left - gap - cardW;
                    cardTop = spotRect.top + (spotRect.height - cardH) / 2;
                } else {
                    // Sicherer Fallback unten rechts
                    cardLeft = vw - cardW - 18;
                    cardTop = vh - cardH - 18;
                }

                cardLeft = Math.max(margin, Math.min(vw - cardW - margin, cardLeft));
                cardTop = Math.max(margin, Math.min(vh - cardH - margin, cardTop));

                card.style.left = `${Math.round(cardLeft)}px`;
                card.style.top = `${Math.round(cardTop)}px`;
            }

            function scheduleReposition() {
                if (!isOpen) return;
                if (repositionRaf) cancelAnimationFrame(repositionRaf);
                repositionRaf = requestAnimationFrame(() => {
                    repositionRaf = null;
                    positionOverlay();
                });
            }

            function attachStepInteraction(step) {
                clearTargetListeners();
                const targetEl = resolveTarget(step);
                if (!targetEl || !step.events || !step.events.length) return;

                const onInteract = () => {
                    if (!isOpen) return;
                    if (!triedIds.has(step.id)) {
                        triedIds.add(step.id);
                        renderSpotCelebrate(step);
                        renderDots();
                        try { if (typeof playSound === 'function') playSound('tick'); } catch (_) {}
                        try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
                    }
                    // Nach Interaktion (z.B. Tab-Wechsel) Position sanft nachjustieren
                    setTimeout(scheduleReposition, 120);
                };

                step.events.forEach((evt) => {
                    targetEl.addEventListener(evt, onInteract, { passive: true, capture: true });
                });

                detachTargetListeners = () => {
                    step.events.forEach((evt) => {
                        targetEl.removeEventListener(evt, onInteract, { capture: true });
                    });
                };
            }

            function goToStep(idx) {
                if (!isOpen || !activeSteps.length) return;
                currentIdx = Math.max(0, Math.min(activeSteps.length - 1, idx));
                const step = activeSteps[currentIdx];

                clearTargetListeners();
                if (settleTimer) clearTimeout(settleTimer);

                try {
                    if (typeof step.enter === 'function') step.enter();
                } catch (_) { /* ignore navigation hiccups */ }

                const { progress, counter, area, title, desc, prevBtn, nextBtn } = els();
                const total = activeSteps.length;
                if (progress) progress.style.width = `${Math.round(((currentIdx + 1) / total) * 100)}%`;
                if (counter) counter.textContent = `${currentIdx + 1} / ${total}`;
                if (area) area.textContent = step.area;
                if (title) title.textContent = step.title;
                if (desc) desc.textContent = step.desc;
                if (prevBtn) prevBtn.disabled = currentIdx === 0;
                if (nextBtn) nextBtn.textContent = currentIdx === total - 1 ? 'Fertig ✓' : 'Weiter →';

                renderSpotCelebrate(step);
                renderDots();

                try { if (typeof playSound === 'function') playSound('tick'); } catch (_) {}

                // Warten bis die neue Seite sichtbar ist, Ziel ggf. ins Sichtfeld scrollen & Spotlight setzen
                requestAnimationFrame(() => {
                    const targetEl = resolveTarget(step);
                    if (targetEl) {
                        const r = targetEl.getBoundingClientRect();
                        if (r.top < 10 || r.bottom > window.innerHeight - 10) {
                            try { targetEl.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' }); } catch (_) {}
                        }
                    }
                    positionOverlay();
                    attachStepInteraction(step);
                });

                // Zweiter Settle-Pass für WebGL/Resize/Scroll-Animationen
                settleTimer = setTimeout(() => {
                    if (!isOpen) return;
                    positionOverlay();
                    if (!detachTargetListeners) attachStepInteraction(step);
                }, 240);
            }

            function handleKeydown(e) {
                if (!isOpen) return;
                const tag = (e.target && e.target.tagName) || '';
                if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
                    if (e.key === 'Escape') closeGuide(false);
                    return;
                }
                if (e.key === 'Escape') {
                    e.preventDefault();
                    closeGuide(false);
                } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    if (currentIdx < activeSteps.length - 1) goToStep(currentIdx + 1);
                    else closeGuide(true);
                } else if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    if (currentIdx > 0) goToStep(currentIdx - 1);
                }
            }

            function openGuide() {
                const { root } = els();
                if (!root) return;

                activeSteps = ALL_STEPS.filter((s) => isPageAllowedForGuide(s.page));
                if (!activeSteps.length) return;

                triedIds = new Set();
                isOpen = true;
                root.classList.remove('hidden');
                root.setAttribute('aria-hidden', 'false');
                requestAnimationFrame(() => root.classList.add('is-active'));

                window.addEventListener('resize', scheduleReposition, { passive: true });
                window.addEventListener('scroll', scheduleReposition, { passive: true, capture: true });
                document.addEventListener('keydown', handleKeydown);

                goToStep(0);
            }

            function closeGuide(returnHome) {
                if (!isOpen) return;
                isOpen = false;
                clearTargetListeners();
                if (settleTimer) clearTimeout(settleTimer);
                if (repositionRaf) cancelAnimationFrame(repositionRaf);

                window.removeEventListener('resize', scheduleReposition);
                window.removeEventListener('scroll', scheduleReposition, { capture: true });
                document.removeEventListener('keydown', handleKeydown);

                const { root, spot } = els();
                if (spot) spot.classList.remove('is-celebrate');
                if (root) {
                    root.classList.remove('is-active');
                    root.setAttribute('aria-hidden', 'true');
                    setTimeout(() => {
                        if (!isOpen) root.classList.add('hidden');
                    }, 240);
                }

                if (returnHome && typeof navigateTo === 'function') {
                    navigateTo('home');
                }
            }

            function bindControls() {
                const { prevBtn, nextBtn, closeBtn } = els();
                if (prevBtn) prevBtn.addEventListener('click', () => goToStep(currentIdx - 1));
                if (nextBtn) nextBtn.addEventListener('click', () => {
                    if (currentIdx < activeSteps.length - 1) goToStep(currentIdx + 1);
                    else closeGuide(true);
                });
                if (closeBtn) closeBtn.addEventListener('click', () => closeGuide(false));
            }

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', bindControls);
            } else {
                bindControls();
            }

            window.openSiteTutorial = openGuide;
            window.closeSiteTutorial = () => closeGuide(false);
            window.BlinkSiteGuide = { open: openGuide, close: closeGuide, goToStep };
        })();

        // ============================================================================
        // STARTPAGE: ORIGINALE HERO-KARTEN -> GLAS-EBENE (SKT -> CLUSTER -> HYPERCLUSTER)
        // ============================================================================
        (function initBlinkStrataHome() {
            // Exakte 5×5 Slot-Zentren der Nano-Banana-Quarzglas-Platte (100 % ohne Überlappung!)
            const GRID_X_PCT = [14.0, 32.0, 50.0, 68.0, 86.0];
            const GRID_Y_PCT = [15.4, 32.7, 50.0, 67.3, 84.6];
            const GRID_X_SVG = [70, 160, 250, 340, 430];
            const GRID_Y_SVG = [77, 163, 250, 337, 423];
            const SVG_NS = 'http://www.w3.org/2000/svg';

            const STAGES = [
                {
                    num: '01',
                    count: '3 KARTEN · SKT',
                    title: '<span class="whitespace-nowrap">Lern- und Forschungs-</span><br><span class="whitespace-nowrap">umgebung zu Blink</span>',
                    subtitle: 'Drei Karten bilden ein starkes Kartentripel (SKT) – alle Werte gleich oder paarweise verschieden. Scrolle, um daraus ein Cluster und ein Hypercluster zu entfalten.'
                },
                {
                    num: '02',
                    count: '5 KARTEN · CLUSTER',
                    title: 'Vom Tripel zum<br>Cluster.',
                    subtitle: 'Fünf Karten mit paarweise verschiedenen Merkmalen in Farbe, Form und Anzahl: Geometrisch spannen sie eine vollständige Gerade in 𝔽₅³ auf.'
                },
                {
                    num: '03',
                    count: '25 KARTEN · HYPERCLUSTER',
                    title: 'Die affine Ebene:<br>Das Hypercluster.',
                    subtitle: '25 Karten ordnen sich zu einem 5×5-Hypercluster – jede Zeile, Spalte und jede Diagonale bildet ein gültiges Cluster.'
                }
            ];

            let currentTrio = [[3, 1, 1], [0, 4, 0], [2, 2, 4]];
            let cardItems = [];
            let targetP = 0;
            let curP = 0;
            let targetTiltX = 0;
            let targetTiltY = 0;
            let curTiltX = 0;
            let curTiltY = 0;
            let isStrataDragging = false;
            let dragStartX = 0;
            let dragStartY = 0;
            let targetDragRotX = 0;
            let targetDragRotZ = 0;
            let targetDragPanX = 0;
            let targetDragPanY = 0;
            let curDragRotX = 0;
            let curDragRotZ = 0;
            let curDragPanX = 0;
            let curDragPanY = 0;
            let hoveredCard = null;
            let activeStageIdx = -1;
            let rafId = null;
            let lastFrameTs = 0;
            let swapTimer = null;
            let snapTimer = null;
            let rawScrollP = 0;
            let onlySktMode = false;
            let quartzHydrated = false;
            const prefersReduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            function hydrateQuartzImages() {
                if (quartzHydrated || onlySktMode) return;
                quartzHydrated = true;
                const { quartzStrip, quartzFull } = getEls();
                [quartzStrip, quartzFull].forEach((img) => {
                    if (!img) return;
                    const lazySrc = img.getAttribute('data-src');
                    if (lazySrc && img.getAttribute('src') !== lazySrc) {
                        img.src = lazySrc;
                    }
                });
            }

            function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
            function smooth(v) { const t = clamp01(v); return t * t * (3 - 2 * t); }
            function smoother(v) { const t = clamp01(v); return t * t * t * (t * (t * 6 - 15) + 10); }
            function seg(p, a, b) { return smoother((p - a) / (b - a)); }
            function lerp(a, b, t) { return a + (b - a) * t; }

            // Seidenweiche, langsame Scroll-Kurve auf 680vh mit 3 ruhigen Einrast-Plateaus & 2 großzügigen, flüssigen Übergängen:
            // [0.00 .. 0.14] -> Fest eingerastet bei 01 · SKT (p = 0.00)
            // [0.14 .. 0.38] -> Langsamer, butterweicher Übergang SKT -> Cluster (~140vh Scrollweg)
            // [0.38 .. 0.62] -> Ruhiges Halte-Plateau bei 02 · CLUSTER (~140vh Haltezone)
            // [0.62 .. 0.86] -> Langsamer, butterweicher Übergang Cluster -> Hypercluster (~140vh Scrollweg)
            // [0.86 .. 1.00] -> Fest eingerastet bei 03 · HYPERCLUSTER (p = 1.00)
            function mapScrollToChoreo(raw) {
                if (raw <= 0.14) return 0.0;
                if (raw < 0.38) return lerp(0.0, 0.56, smoother((raw - 0.14) / 0.24));
                if (raw <= 0.62) return 0.56;
                if (raw < 0.86) return lerp(0.56, 1.0, smoother((raw - 0.62) / 0.24));
                return 1.0;
            }

            // Baut ein mathematisch exaktes STRENGES 5x5-Hypercluster C(u,v) = center + (u-2)*a + (v-2)*b (mod 5) in F_5^3!
            // Garantiert: a_k != 0, b_k != 0, (a_k+b_k) != 0, (a_k-b_k) != 0 fuer alle k in {0,1,2}
            // und a, b linear unabhaengig -> JEDE Zeile, JEDE Spalte UND BEIDE Hauptdiagonalen haben
            // garantiert ALLE 5 Farben, ALLE 5 Symbole und ALLE 5 Anzahlen (strenge Cluster)!
            function buildGridFromTrio(trio) {
                const mod5 = n => ((n % 5) + 5) % 5;
                const c0 = trio && trio[0] ? trio[0] : [3, 1, 1];
                const c1 = trio && trio[1] ? trio[1] : [0, 4, 0];

                let dirA = [mod5(c1[0] - c0[0]), mod5(c1[1] - c0[1]), mod5(c1[2] - c0[2])];
                if (dirA[0] === 0 || dirA[1] === 0 || dirA[2] === 0) {
                    dirA = [dirA[0] || 2, dirA[1] || 3, dirA[2] || 4];
                }

                const dirB = [
                    mod5(2 * dirA[0]),
                    mod5(3 * dirA[1]),
                    mod5(2 * dirA[2])
                ];

                const grid = [];
                for (let v = 0; v < 5; v++) {
                    const dv = v - 2;
                    for (let u = 0; u < 5; u++) {
                        const du = u - 2;
                        const card = [
                            mod5(c1[0] + du * dirA[0] + dv * dirB[0]),
                            mod5(c1[1] + du * dirA[1] + dv * dirB[1]),
                            mod5(c1[2] + du * dirA[2] + dv * dirB[2])
                        ];
                        grid.push({ u, v, card });
                    }
                }
                return grid;
            }

            let cachedEls = null;
            let lastHighlightBand = -1;

            function getEls() {
                if (cachedEls && cachedEls.page && document.body.contains(cachedEls.page)) {
                    return cachedEls;
                }
                const vecPlane = document.getElementById('strata-vec-plane');
                const vecOuter = document.getElementById('strata-vec-outer');
                cachedEls = {
                    page: document.getElementById('page-home'),
                    heroHost: document.getElementById('strata-original-hero-host'),
                    viewport: document.getElementById('strata-3d-viewport'),
                    stack: document.getElementById('strata-3d-stack'),
                    shadow: document.getElementById('strata-floor-shadow'),
                    affine: document.getElementById('strata-layer-affine'),
                    affineStrip: document.getElementById('strata-affine-strip'),
                    affineFull: document.getElementById('strata-affine-full'),
                    affine2: document.getElementById('strata-layer-affine-2'),
                    coords: document.getElementById('strata-layer-coords'),
                    quartzStrip: document.getElementById('strata-quartz-strip'),
                    quartzFull: document.getElementById('strata-quartz-full'),
                    shadowsLayer: document.getElementById('strata-layer-shadows'),
                    cardsLayer: document.getElementById('strata-layer-cards'),
                    nodesGroup: document.getElementById('strata-coord-nodes'),
                    vecMid: document.getElementById('strata-vec-row-mid'),
                    vecPulseMid: document.getElementById('strata-vec-pulse-mid'),
                    vecPlane,
                    vecPlaneLines: vecPlane ? Array.from(vecPlane.querySelectorAll('line')) : [],
                    vecOuter,
                    vecOuterLines: vecOuter ? Array.from(vecOuter.querySelectorAll('.strata-vec-line')) : [],
                    vecOuterPulses: vecOuter ? Array.from(vecOuter.querySelectorAll('.strata-vec-pulse')) : [],
                    copyCol: document.querySelector('.strata-copy-col'),
                    badgeNum: document.getElementById('strata-badge-num'),
                    badgeCount: document.getElementById('strata-badge-count'),
                    headline: document.getElementById('strata-headline'),
                    subtitle: document.getElementById('strata-subtitle'),
                    meterFill: document.getElementById('strata-scroll-meter-fill'),
                    cueText: document.getElementById('strata-scroll-cue-text'),
                    callouts: Array.from(document.querySelectorAll('#strata-callouts .strata-callout'))
                };
                return cachedEls;
            }

            function syncHoverClasses() {
                for (let i = 0; i < cardItems.length; i++) {
                    const it = cardItems[i];
                    const isSelf = Boolean(hoveredCard && hoveredCard.u === it.u && hoveredCard.v === it.v);
                    const isLine = Boolean(hoveredCard && !isSelf && (hoveredCard.u === it.u || hoveredCard.v === it.v));
                    it.el.classList.toggle('is-hover-focus', isSelf);
                    it.el.classList.toggle('is-hover-line', isLine);
                }
            }

            function buildCardsAndNodes() {
                const { cardsLayer, shadowsLayer, nodesGroup } = getEls();
                if (!cardsLayer) return;

                cardsLayer.innerHTML = '';
                if (shadowsLayer) shadowsLayer.innerHTML = '';
                if (nodesGroup) nodesGroup.innerHTML = '';
                cardItems = [];
                hoveredCard = null;

                const cells = buildGridFromTrio(currentTrio);

                cells.forEach(({ u, v, card }) => {
                    const [x, y, z] = card;
                    const isMidRow = v === 2;
                    const isSKT = isMidRow && u >= 1 && u <= 3;
                    const isInnerRow = v === 1 || v === 3;
                    const role = isSKT ? 'skt' : (isMidRow ? 'cluster' : (isInnerRow ? 'inner' : 'outer'));

                    // Separater 3D-Schwebe-Schatten direkt auf der Quarzglas-Platte
                    let shadowEl = null;
                    if (shadowsLayer) {
                        shadowEl = document.createElement('div');
                        shadowEl.className = 'strata-card-shadow';
                        shadowEl.style.left = `${GRID_X_PCT[u]}%`;
                        shadowEl.style.top = `${GRID_Y_PCT[v]}%`;
                        shadowsLayer.appendChild(shadowEl);
                    }

                    const cardEl = document.createElement('div');
                    cardEl.className = 'strata-card';
                    if (isSKT) cardEl.classList.add('is-skt');

                    if (typeof renderCardSymbolsHTML === 'function') {
                        cardEl.innerHTML = renderCardSymbolsHTML(x, y, z);
                    }

                    cardEl.style.left = `${GRID_X_PCT[u]}%`;
                    cardEl.style.top = `${GRID_Y_PCT[v]}%`;

                    // Interaktives Cluster-Hover: Karte + ihre gesamte Zeile & Spalte heben sich weich an
                    cardEl.addEventListener('pointerenter', () => {
                        if (curP <= 0.18) return;
                        hoveredCard = { u, v };
                        syncHoverClasses();
                        requestTick();
                    }, { passive: true });

                    cardEl.addEventListener('pointerleave', () => {
                        if (hoveredCard && hoveredCard.u === u && hoveredCard.v === v) {
                            hoveredCard = null;
                            syncHoverClasses();
                            requestTick();
                        }
                    }, { passive: true });

                    cardsLayer.appendChild(cardEl);

                    let dotEl = null;
                    if (nodesGroup) {
                        dotEl = document.createElementNS(SVG_NS, 'circle');
                        dotEl.setAttribute('cx', String(GRID_X_SVG[u]));
                        dotEl.setAttribute('cy', String(GRID_Y_SVG[v]));
                        dotEl.setAttribute('r', isSKT ? '5.2' : '4.2');
                        dotEl.setAttribute('class', 'strata-coord-dot');
                        nodesGroup.appendChild(dotEl);
                    }

                    const radialDist = Math.hypot(u - 2, v - 2);
                    cardItems.push({ el: cardEl, shadowEl, dotEl, u, v, role, radialDist, hoverZ: 0 });
                });
            }

            function updateStageCopy(stageIdx) {
                if (stageIdx === activeStageIdx) return;
                activeStageIdx = stageIdx;

                const stage = STAGES[stageIdx] || STAGES[0];
                const { copyCol, badgeNum, badgeCount, headline, subtitle } = getEls();

                if (badgeNum) badgeNum.textContent = stage.num;
                if (badgeCount) badgeCount.textContent = stage.count;

                if (copyCol && headline && subtitle) {
                    if (swapTimer) clearTimeout(swapTimer);
                    copyCol.classList.add('is-swapping');
                    swapTimer = setTimeout(() => {
                        headline.innerHTML = stage.title;
                        subtitle.textContent = stage.subtitle;
                        copyCol.classList.remove('is-swapping');
                    }, 110);
                }

                const { callouts } = getEls();
                for (let i = 0; i < callouts.length; i++) {
                    const btn = callouts[i];
                    const s = parseInt(btn.getAttribute('data-strata-step') || '0', 10);
                    btn.classList.toggle('is-active', s === stageIdx);
                }
            }

            function renderFrame(p, tiltX, tiltY, timeSec, dt) {
                const {
                    heroHost, viewport, stack, shadow, affine, affineStrip, affineFull, affine2, coords, quartzStrip, quartzFull,
                    shadowsLayer, cardsLayer, vecMid, vecPulseMid, vecPlaneLines, vecOuterLines, vecOuterPulses,
                    meterFill, cueText
                } = getEls();
                if (!stack) return;

                const sTilt = seg(p, 0.00, 0.28);
                const sCross = seg(p, 0.12, 0.26);
                const sGlass = seg(p, 0.08, 0.30);
                const sCluster = seg(p, 0.30, 0.58);
                const sExpand = seg(p, 0.58, 0.78);
                const sHyper = seg(p, 0.62, 0.96);

                const stageIdx = p < 0.34 ? 0 : (p < 0.66 ? 1 : 2);
                updateStageCopy(stageIdx);

                // Synchroner Kamera-Winkel für Hero-Karten UND Glas-Bühne (inkl. 3D-Maus-Drag)
                const breatheRx = (!prefersReduced() && p > 0.20 && !isStrataDragging) ? Math.sin(timeSec * 0.75) * 0.7 : 0;
                const sharedRx = lerp(0, 52, sTilt) + lerp(0, 2, sHyper) + tiltY * 4.2 + curDragRotX + breatheRx;
                const sharedRz = lerp(0, -30, sTilt) + lerp(0, -10, sHyper) + tiltX * 4.8 + curDragRotZ;

                if (heroHost) {
                    const heroOp = clamp01(1 - sCross);
                    const heroScale = lerp(1.0, 0.84, sTilt);
                    const heroY = lerp(0, 10, sTilt);
                    heroHost.style.opacity = heroOp.toFixed(3);
                    heroHost.style.transform = `translate3d(0, ${heroY.toFixed(1)}px, 0) scale(${heroScale.toFixed(3)}) rotateX(${sharedRx.toFixed(2)}deg) rotateZ(${sharedRz.toFixed(2)}deg)`;
                    heroHost.classList.toggle('is-hidden-pointer', p > 0.18);
                }

                if (viewport) {
                    const vpOp = clamp01(seg(p, 0.06, 0.22));
                    viewport.style.opacity = vpOp.toFixed(3);
                    viewport.classList.toggle('is-dormant', p <= 0.18);
                }

                const camScale = lerp(1.18, 1.32, sCluster) * lerp(1.0, 0.74, sExpand);
                const camY = lerp(4, 14, sTilt) + lerp(0, -8, sExpand) + curDragPanY;
                stack.style.transform = `translate3d(${curDragPanX.toFixed(1)}px, ${camY.toFixed(1)}px, 0) scale(${camScale.toFixed(3)}) rotateX(${sharedRx.toFixed(2)}deg) rotateZ(${sharedRz.toFixed(2)}deg)`;

                // Schwebende Glas-Ebenen + Schatten-Ebene direkt auf dem Quarzglas
                // Gleichmäßiger Schichtabstand (immer 48px Abstand pro Ebene zur Quarzplatte!):
                // 0 Ebenen (SKT) -> 1×5 SVG-Ebene bei zCoords-48 (Cluster) -> zwei 5×5 SVG-Ebenen bei zCoords-48 & zCoords-96 (Hypercluster)
                const zCoords = lerp(-34, 4, sGlass) + lerp(0, 14, sCluster * 0.5 + sHyper * 0.5);
                const LAYER_GAP = 48;
                const zAffine1 = zCoords - LAYER_GAP;
                const zAffine2 = zCoords - LAYER_GAP * 2;
                const zCards = lerp(22, 18, sTilt) + lerp(0, 30, sCluster * 0.4 + sHyper * 0.6);

                if (shadow) {
                    shadow.style.transform = `translate3d(0, 0, ${(zAffine2 - 36).toFixed(1)}px) scale(${lerp(0.84, 1.14, sGlass * 0.5 + sHyper * 0.5).toFixed(3)})`;
                    shadow.style.opacity = (sGlass * lerp(0.42, 0.68, sHyper)).toFixed(3);
                }

                if (coords) {
                    const coOp = clamp01(sGlass * 1.05);
                    coords.style.opacity = coOp >= 0.995 ? '1' : coOp.toFixed(3);
                    coords.style.transform = `translate3d(0, 0, ${zCoords.toFixed(1)}px)`;
                }

                if (shadowsLayer) {
                    shadowsLayer.style.transform = `translate3d(0, 0, ${(zCoords + 2.5).toFixed(1)}px)`;
                }

                if (quartzStrip) {
                    const stripOp = clamp01(1 - sExpand * 1.25) * 0.96;
                    quartzStrip.style.opacity = stripOp.toFixed(3);
                    quartzStrip.style.transform = `translateY(-50%) scaleY(${lerp(1.0, 1.35, sExpand).toFixed(3)})`;
                }
                if (quartzFull) {
                    const fullOp = clamp01(sExpand * 1.15) * 0.94;
                    quartzFull.style.opacity = fullOp.toFixed(3);
                    quartzFull.style.transform = `scaleY(${lerp(0.32, 1.0, sExpand).toFixed(3)})`;
                }

                if (affine) {
                    const affOp = clamp01(sCluster * 1.2);
                    affine.style.opacity = affOp >= 0.995 ? '1' : affOp.toFixed(3);
                    affine.style.transform = `translate3d(0, 0, ${zAffine1.toFixed(1)}px)`;
                }
                if (affineStrip) {
                    const aStripOp = clamp01(1 - sExpand * 1.25);
                    affineStrip.style.opacity = aStripOp.toFixed(3);
                    affineStrip.style.transform = `translateY(-50%) scaleY(${lerp(1.0, 1.35, sExpand).toFixed(3)})`;
                }
                if (affineFull) {
                    const aFullOp = clamp01(sExpand * 1.15);
                    affineFull.style.opacity = aFullOp >= 0.995 ? '1' : aFullOp.toFixed(3);
                    affineFull.style.transform = `scaleY(${lerp(0.32, 1.0, sExpand).toFixed(3)})`;
                }

                if (affine2) {
                    const aff2Op = clamp01(sHyper * 1.2);
                    affine2.style.opacity = aff2Op >= 0.995 ? '1' : aff2Op.toFixed(3);
                    affine2.style.transform = `translate3d(0, 0, ${zAffine2.toFixed(1)}px) scale(${lerp(0.92, 1, sHyper).toFixed(3)})`;
                }

                if (cardsLayer) {
                    cardsLayer.style.transform = `translate3d(0, 0, ${zCards.toFixed(1)}px)`;
                }

                // SVG-Vektorlinien & wandernde Energie-Impulse (ohne DOM-Queries im Frame!)
                if (vecMid) {
                    vecMid.style.opacity = (sGlass * 0.32 + sCluster * 0.68).toFixed(3);
                }
                if (vecPulseMid) {
                    vecPulseMid.style.opacity = (sCluster * 0.92).toFixed(3);
                }
                if (vecPlaneLines.length) {
                    const pOp = (clamp01(seg(p, 0.66, 0.86)) * 0.72).toFixed(3);
                    for (let i = 0; i < vecPlaneLines.length; i++) vecPlaneLines[i].style.opacity = pOp;
                }
                if (vecOuterLines.length) {
                    const oOp = (clamp01(seg(p, 0.80, 0.96)) * 0.66).toFixed(3);
                    for (let i = 0; i < vecOuterLines.length; i++) vecOuterLines[i].style.opacity = oOp;
                }
                if (vecOuterPulses.length) {
                    const dpOp = (clamp01(seg(p, 0.86, 0.98)) * 0.88).toFixed(3);
                    for (let i = 0; i < vecOuterPulses.length; i++) vecOuterPulses[i].style.opacity = dpOp;
                }

                // Highlight-Klassen nur bei Band-Wechsel anfassen (null Style-Recalc im Frame!)
                const hlBand = p < 0.42 ? 0 : (p < 0.72 ? 1 : 2);
                if (hlBand !== lastHighlightBand) {
                    lastHighlightBand = hlBand;
                    for (let i = 0; i < cardItems.length; i++) {
                        const it = cardItems[i];
                        if (it.role === 'skt') {
                            it.el.classList.toggle('is-skt', hlBand === 0);
                            it.el.classList.toggle('is-cluster-hl', hlBand === 1);
                        } else if (it.role === 'cluster') {
                            it.el.classList.toggle('is-cluster-hl', hlBand === 1);
                        }
                    }
                }

                const hoverBlend = 1 - Math.exp(-14 * (dt || 0.016));
                const liveFloatOn = !prefersReduced() && p > 0.22;

                for (let i = 0; i < cardItems.length; i++) {
                    const item = cardItems[i];
                    const du = item.u - 2;
                    const dv = item.v - 2;

                    // Sanftes Hover-Anheben für die gewählte Karte (+18px) & ihre Zeile/Spalte (+8px)
                    let targetHoverZ = 0;
                    if (hoveredCard && p > 0.20) {
                        if (hoveredCard.u === item.u && hoveredCard.v === item.v) targetHoverZ = 18;
                        else if (hoveredCard.u === item.u || hoveredCard.v === item.v) targetHoverZ = 7.5;
                    }
                    item.hoverZ += (targetHoverZ - item.hoverZ) * hoverBlend;

                    // Organisches Micro-Levitation-Atmen pro Karte
                    const microFloat = liveFloatOn
                        ? Math.sin(timeSec * 1.6 + item.u * 0.75 + item.v * 0.55) * 2.2
                        : 0;

                    let op = 0;
                    let tx = 0;
                    let ty = 0;
                    let tz = 0;
                    let sc = 1;
                    let rotX = 0;
                    let rotY = 0;
                    let rotZ = 0;

                    if (item.role === 'skt') {
                        op = sCross;
                        const spreadArc = Math.sin(sCluster * Math.PI);
                        tx = du * lerp(18, 0, sCluster);
                        ty = 0;
                        tz = spreadArc * 16 + (du === 0 ? lerp(5, 0, sCluster) : 0);
                        rotY = du * spreadArc * 14;
                        rotZ = du * lerp(5, 0, sTilt);
                        sc = lerp(1.36, 1.12, sCluster) * lerp(1.0, 0.89, sExpand);
                    } else if (item.role === 'cluster') {
                        const e = smoother(clamp01((sCluster - 0.06) / 0.88));
                        const arc = Math.sin(e * Math.PI);
                        op = e;
                        tx = Math.sign(du) * lerp(82, 0, e);
                        ty = lerp(-24, 0, e);
                        tz = lerp(-32, 0, e) + arc * 48;
                        rotY = -Math.sign(du) * (1 - e) * 58;
                        rotX = arc * 16;
                        rotZ = Math.sign(du) * (1 - e) * 14;
                        sc = lerp(0.76, 1.12, e) * lerp(1.0, 0.89, sExpand);
                    } else {
                        const delay = (item.radialDist - 1.0) * 0.14;
                        const e = smoother(clamp01((sHyper - delay) / 0.56));
                        const arc = Math.sin(e * Math.PI);
                        op = e;
                        tx = -du * lerp(46, 0, e);
                        ty = -dv * lerp(62, 0, e);
                        tz = lerp(-34, 0, e) + arc * 52;
                        rotX = -Math.sign(dv) * (1 - e) * 42;
                        rotY = Math.sign(du) * (1 - e) * 30;
                        rotZ = (du * dv) * (1 - e) * 5;
                        sc = lerp(0.68, 1.0, e);
                    }

                    const finalZ = tz + item.hoverZ + microFloat;
                    const hoverScale = item.hoverZ > 10 ? 1.045 : (item.hoverZ > 2 ? 1.015 : 1.0);
                    const finalScale = sc * hoverScale;

                    item.el.style.opacity = op.toFixed(3);
                    item.el.style.transform = `translate3d(${tx.toFixed(1)}%, ${ty.toFixed(1)}%, ${finalZ.toFixed(1)}px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg) scale(${finalScale.toFixed(3)})`;

                    // Realistischer Schwebe-Schatten direkt auf der Quarzglas-Platte:
                    // Je höher die Karte fliegt, desto weicher/breiter der Schatten; beim Landen wird er scharf!
                    if (item.shadowEl) {
                        const heightAboveGlass = Math.max(0, (zCards - zCoords) + finalZ);
                        const shScale = sc * (0.94 + Math.min(0.45, heightAboveGlass * 0.0045));
                        const shOp = op * Math.max(0.18, 0.88 - heightAboveGlass * 0.0075);
                        const shDx = tx + heightAboveGlass * 0.14;
                        const shDy = ty + heightAboveGlass * 0.18;
                        item.shadowEl.style.opacity = shOp.toFixed(3);
                        item.shadowEl.style.transform = `translate3d(${shDx.toFixed(1)}%, ${shDy.toFixed(1)}%, 0px) scale(${shScale.toFixed(3)})`;
                    }

                    if (item.dotEl) {
                        const dotOp = item.role === 'skt'
                            ? sGlass
                            : (item.role === 'cluster' ? sCluster : sHyper);
                        item.dotEl.style.opacity = (dotOp * 0.92).toFixed(3);
                    }
                }

                if (meterFill) {
                    meterFill.style.width = `${Math.round(8 + p * 92)}%`;
                }
                if (cueText) {
                    cueText.textContent = p > 0.88 ? '5×5 Hypercluster · 25 Karten' : 'Scrollen zum Entfalten';
                }
            }

            function tick(nowTs) {
                const { page } = getEls();
                if (!page || page.classList.contains('hidden')) {
                    rafId = null;
                    lastFrameTs = 0;
                    return;
                }

                const dt = lastFrameTs ? Math.min(0.05, Math.max(0.001, (nowTs - lastFrameTs) / 1000)) : 0.016;
                lastFrameTs = nowTs;

                // Sehr weiche, cineastische Delta-Time-Dämpfung (glättet einzelne Mausrad-Stufen zu einer durchgehend flüssigen Bewegung!)
                const scrollAlpha = 1 - Math.exp(-5.0 * dt);
                const tiltAlpha = 1 - Math.exp(-7.0 * dt);
                const dragAlpha = 1 - Math.exp((isStrataDragging ? -16.0 : -8.5) * dt);

                const dp = targetP - curP;
                const dx = targetTiltX - curTiltX;
                const dy = targetTiltY - curTiltY;
                const dRx = targetDragRotX - curDragRotX;
                const dRz = targetDragRotZ - curDragRotZ;
                const dPx = targetDragPanX - curDragPanX;
                const dPy = targetDragPanY - curDragPanY;

                curP += dp * scrollAlpha;
                curTiltX += dx * tiltAlpha;
                curTiltY += dy * tiltAlpha;
                curDragRotX += dRx * dragAlpha;
                curDragRotZ += dRz * dragAlpha;
                curDragPanX += dPx * dragAlpha;
                curDragPanY += dPy * dragAlpha;

                const motionSettled =
                    Math.abs(dp) < 0.00035 &&
                    Math.abs(dx) < 0.0015 &&
                    Math.abs(dy) < 0.0015 &&
                    Math.abs(dRx) < 0.02 &&
                    Math.abs(dRz) < 0.02 &&
                    Math.abs(dPx) < 0.05 &&
                    Math.abs(dPy) < 0.05;
                if (motionSettled) {
                    curP = targetP;
                    curTiltX = targetTiltX;
                    curTiltY = targetTiltY;
                    curDragRotX = targetDragRotX;
                    curDragRotZ = targetDragRotZ;
                    curDragPanX = targetDragPanX;
                    curDragPanY = targetDragPanY;
                }

                renderFrame(curP, curTiltX, curTiltY, nowTs / 1000, dt);

                // Weiterlaufen solange Bewegung aktiv ODER sanftes Micro-Levitation-Atmen auf Stufe 02/03 sichtbar ist
                const keepBreathing = !prefersReduced() && curP > 0.22;
                const hasHoverAnim = cardItems.some(it => Math.abs(it.hoverZ - (hoveredCard ? (hoveredCard.u === it.u && hoveredCard.v === it.v ? 18 : ((hoveredCard.u === it.u || hoveredCard.v === it.v) ? 7.5 : 0)) : 0)) > 0.15);

                if (!motionSettled || keepBreathing || hasHoverAnim) {
                    rafId = requestAnimationFrame(tick);
                } else {
                    rafId = null;
                    lastFrameTs = 0;
                }
            }

            function requestTick() {
                if (!rafId) {
                    lastFrameTs = 0;
                    rafId = requestAnimationFrame(tick);
                }
            }

            function scheduleMagneticSnap() {
                if (snapTimer) clearTimeout(snapTimer);
                snapTimer = setTimeout(() => {
                    const { page } = getEls();
                    if (!page || page.classList.contains('hidden')) return;
                    const maxScroll = Math.max(1, page.scrollHeight - page.clientHeight);
                    const r = clamp01(page.scrollTop / maxScroll);
                    // Nur wenn der Nutzer nach dem Scrollen mitten in einem Übergang stehen bleibt, sanft zum nächsten Zustand einloggen
                    let snapRaw = null;
                    if (r > 0.14 && r < 0.38) {
                        snapRaw = r < 0.26 ? 0.0 : 0.50;
                    } else if (r > 0.62 && r < 0.86) {
                        snapRaw = r < 0.74 ? 0.50 : 1.0;
                    }
                    if (snapRaw !== null) {
                        page.scrollTo({ top: Math.round(maxScroll * snapRaw), behavior: 'smooth' });
                    }
                }, 360);
            }

            function syncScrollTarget() {
                const { page } = getEls();
                if (!page) return;
                if (onlySktMode) {
                    if (page.scrollTop !== 0) page.scrollTop = 0;
                    rawScrollP = 0;
                    targetP = 0;
                    requestTick();
                    return;
                }
                if (page.scrollTop > 4) hydrateQuartzImages();
                const maxScroll = Math.max(1, page.scrollHeight - page.clientHeight);
                rawScrollP = clamp01(page.scrollTop / maxScroll);
                targetP = mapScrollToChoreo(rawScrollP);
                if (targetP <= 0.18 && hoveredCard) {
                    hoveredCard = null;
                    syncHoverClasses();
                }
                scheduleMagneticSnap();
                requestTick();
            }

            function setOnlySktMode(enabled) {
                const next = Boolean(enabled);
                if (next === onlySktMode) return;
                onlySktMode = next;
                const { page, subtitle } = getEls();
                if (page) {
                    page.classList.toggle('is-home-only-skt', next);
                    if (next) page.scrollTop = 0;
                }
                if (next) {
                    if (snapTimer) clearTimeout(snapTimer);
                    rawScrollP = 0;
                    targetP = 0;
                    curP = 0;
                    hoveredCard = null;
                    syncHoverClasses();
                    if (subtitle) {
                        subtitle.textContent = 'Drei Karten bilden ein starkes Kartentripel (SKT) – pro Merkmal sind alle Werte gleich oder paarweise verschieden. Klicke auf die Karten für ein neues SKT.';
                    }
                    renderFrame(0, 0, 0, performance.now() / 1000, 0.016);
                } else {
                    hydrateQuartzImages();
                    if (subtitle && activeStageIdx >= 0 && STAGES[activeStageIdx]) {
                        subtitle.textContent = STAGES[activeStageIdx].subtitle;
                    }
                    syncScrollTarget();
                }
            }

            function scrollToStage(stageIdx) {
                const { page } = getEls();
                if (!page) return;
                if (stageIdx > 0) hydrateQuartzImages();
                if (snapTimer) clearTimeout(snapTimer);
                const maxScroll = Math.max(1, page.scrollHeight - page.clientHeight);
                // 0 = SKT (0%), 1 = Cluster-Plateau-Mitte (50%), 2 = Hypercluster (100%)
                const targets = [0.0, 0.50, 1.0];
                const frac = targets[Math.max(0, Math.min(targets.length - 1, stageIdx))];
                page.scrollTo({ top: Math.round(maxScroll * frac), behavior: 'smooth' });
                try { if (typeof playSound === 'function') playSound('tick'); } catch (_) {}
            }

            function syncFromHeroTrio(trio) {
                if (!Array.isArray(trio) || trio.length < 3) return;
                currentTrio = trio.slice(0, 3);
                buildCardsAndNodes();
                renderFrame(curP, curTiltX, curTiltY, performance.now() / 1000, 0.016);
                requestTick();
            }

            function setup() {
                const { page, viewport } = getEls();
                if (!page || !viewport) return;

                if (Array.isArray(window.__lastHeroTrio) && window.__lastHeroTrio.length >= 3) {
                    currentTrio = window.__lastHeroTrio.slice(0, 3);
                }

                buildCardsAndNodes();
                if (window.BlinkCourseAccess && typeof window.BlinkCourseAccess.isRestrictedNow === 'function' && window.BlinkCourseAccess.getConfig) {
                    const restricted = window.BlinkCourseAccess.isRestrictedNow();
                    const cfg = window.BlinkCourseAccess.getConfig();
                    if (restricted && cfg && cfg.homeOnlySkt) {
                        setOnlySktMode(true);
                    }
                }
                syncScrollTarget();
                renderFrame(0, 0, 0, performance.now() / 1000, 0.016);

                // Quarzglas-Grafiken erst entspannt nach dem First Paint vorladen (0 KB Blockierung beim Start)
                window.addEventListener('load', () => {
                    const loadBg = () => hydrateQuartzImages();
                    if ('requestIdleCallback' in window) requestIdleCallback(loadBg, { timeout: 1500 });
                    else setTimeout(loadBg, 450);
                }, { once: true });

                page.addEventListener('scroll', syncScrollTarget, { passive: true });
                window.addEventListener('resize', syncScrollTarget, { passive: true });

                viewport.addEventListener('pointerdown', (e) => {
                    if (curP <= 0.18) return;
                    if (e.button !== 0 && e.pointerType === 'mouse') return;
                    isStrataDragging = true;
                    dragStartX = e.clientX;
                    dragStartY = e.clientY;
                    viewport.classList.add('is-strata-dragging');
                    try { viewport.setPointerCapture(e.pointerId); } catch (_) {}
                    requestTick();
                });

                viewport.addEventListener('pointermove', (e) => {
                    if (isStrataDragging) {
                        const dx = e.clientX - dragStartX;
                        const dy = e.clientY - dragStartY;
                        targetDragRotZ = Math.max(-56, Math.min(56, -dx * 0.24));
                        targetDragRotX = Math.max(-30, Math.min(30, dy * 0.18));
                        targetDragPanX = Math.max(-44, Math.min(44, dx * 0.14));
                        targetDragPanY = Math.max(-32, Math.min(32, dy * 0.10));
                        requestTick();
                        return;
                    }
                    if (e.pointerType === 'touch') return;
                    const r = viewport.getBoundingClientRect();
                    if (!r.width || !r.height) return;
                    targetTiltX = ((e.clientX - r.left) / r.width - 0.5) * 2;
                    targetTiltY = -((e.clientY - r.top) / r.height - 0.5) * 2;
                    requestTick();
                }, { passive: true });

                const endStrataDrag = (e) => {
                    if (!isStrataDragging) return;
                    isStrataDragging = false;
                    viewport.classList.remove('is-strata-dragging');
                    try { if (e && e.pointerId !== undefined) viewport.releasePointerCapture(e.pointerId); } catch (_) {}
                    targetDragRotX = 0;
                    targetDragRotZ = 0;
                    targetDragPanX = 0;
                    targetDragPanY = 0;
                    requestTick();
                };
                viewport.addEventListener('pointerup', endStrataDrag);
                viewport.addEventListener('pointercancel', endStrataDrag);

                viewport.addEventListener('pointerleave', () => {
                    if (isStrataDragging) return;
                    targetTiltX = 0;
                    targetTiltY = 0;
                    hoveredCard = null;
                    syncHoverClasses();
                    requestTick();
                }, { passive: true });

                document.querySelectorAll('#strata-callouts .strata-callout').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        const idx = parseInt(btn.getAttribute('data-strata-step') || '0', 10);
                        scrollToStage(idx);
                    });
                });
            }

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', setup);
            } else {
                setup();
            }

            window.BlinkStrataHome = {
                refresh: () => { syncScrollTarget(); renderFrame(curP, curTiltX, curTiltY, performance.now() / 1000, 0.016); requestTick(); },
                scrollToStage,
                syncFromHeroTrio,
                setOnlySktMode
            };
        })();

        // ============================================================================
