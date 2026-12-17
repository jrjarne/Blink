// ============================================================================
// BLINK MULTIPLAYER 3.0 — EINHEITLICHER ONLINE-HUB
// Ein fester Button oben · Ein einheitliches Fenster für alle 4 Online-Modi:
// 1) Blink-Arena (1v1 Echtzeit)
// 2) Das Verhör (1v1 Taktik)
// 3) Daily Challenge (Gruppe / Live)
// 4) Blink-Sudoku (Gruppe / Live)
// ============================================================================
(function initBlinkMultiplayerSuite() {
    if (window.__BLINK_MULTIPLAYER_READY) return;
    window.__BLINK_MULTIPLAYER_READY = true;

    const VH_PREFIX = 'blink-vh-p2p-';
    const CR_PREFIX = 'blink-cr-p2p-';
    const KL_PREFIX = 'blink-kl-p2p-';

    const ONLINE_MODES = [
        { id: 'arena', label: 'Blink', sub: '1v1 · Echtzeit' },
        { id: 'verhoer', label: 'Das Verhör', sub: '1v1 · Taktik' },
        { id: 'daily', label: 'Daily Challenge', sub: '1v1 · Freunde' },
        { id: 'sudoku', label: 'Blink-Sudoku', sub: '1v1 · Freunde' }
    ];

    const mpHub = {
        selectedMode: 'arena',
        suppressAutoOpen: false
    };

    // ------------------------------------------------------------------------
    // 0. GEMEINSAME HELFER: CODE, LINK, QR-CODE, AVATAR & ZEIT
    // ------------------------------------------------------------------------
    function genRoomCode(len = 4) {
        if (typeof window.genRoomCode === 'function') return window.genRoomCode(len);
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let out = '';
        for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)];
        return out;
    }

    function escHtml(str) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);
        return String(str || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    function buildShareUrl(gameTab, paramKey, code) {
        const cleanCode = String(code || '').trim().toUpperCase();
        const base = window.location.href.split('#')[0].split('?')[0];
        return `${base}#/spielen/${gameTab}?${paramKey}=${encodeURIComponent(cleanCode)}`;
    }

    const _qrSvgCache = new Map();
    function buildQrSvgHTML(text, sizePx = 196) {
        const cacheKey = `${sizePx}|${text}`;
        if (_qrSvgCache.has(cacheKey)) return _qrSvgCache.get(cacheKey);
        let html = '';
        if (typeof qrcode === 'function') {
            try {
                const qr = qrcode(0, 'M');
                qr.addData(text);
                qr.make();
                const count = qr.getModuleCount();
                const margin = 2;
                const total = count + margin * 2;
                let rects = '';
                for (let r = 0; r < count; r++) {
                    for (let c = 0; c < count; c++) {
                        if (qr.isDark(r, c)) {
                            rects += `<rect x="${c + margin}" y="${r + margin}" width="1.03" height="1.03" rx="0.16"/>`;
                        }
                    }
                }
                html = `<svg width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" class="block rounded-xl bg-white" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><g fill="#0f172a">${rects}</g></svg>`;
            } catch (e) { }
        }
        if (!html) {
            const enc = encodeURIComponent(text);
            html = `<img src="https://api.qrserver.com/v1/create-qr-code/?size=${sizePx}x${sizePx}&margin=8&data=${enc}" width="${sizePx}" height="${sizePx}" alt="QR-Code" class="block rounded-xl bg-white" />`;
        }
        if (_qrSvgCache.size > 16) _qrSvgCache.clear();
        _qrSvgCache.set(cacheKey, html);
        return html;
    }

    function fallbackCopy(text) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) { }
        ta.remove();
    }

    function copyTextToClipboard(text, toastMsg = 'Kopiert!', btnEl = null, flashLabel = '✓ Kopiert!') {
        if (!text) return;
        const done = () => {
            if (typeof playSound === 'function') playSound('tick');
            if (typeof showSonnerToast === 'function') showSonnerToast(toastMsg, 'success');
            if (btnEl) {
                if (!btnEl.dataset.origHtml) btnEl.dataset.origHtml = btnEl.innerHTML;
                btnEl.innerHTML = flashLabel;
                clearTimeout(btnEl._copyResetTimer);
                btnEl._copyResetTimer = setTimeout(() => {
                    if (btnEl.dataset.origHtml) btnEl.innerHTML = btnEl.dataset.origHtml;
                }, 1700);
            }
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done).catch(() => {
                fallbackCopy(text);
                done();
            });
        } else {
            fallbackCopy(text);
            done();
        }
    }

    function getMyNameSafe() {
        return typeof getPlayerName === 'function' ? getPlayerName() : 'Spieler';
    }

    function getMyProfileSafe() {
        return typeof getPlayerProfile === 'function' ? getPlayerProfile() : null;
    }

    function renderAvatarSafe(prof, size = 28) {
        if (typeof window.renderAvatarSafe === 'function') return window.renderAvatarSafe(prof, size);
        if (typeof getPlayerAvatarSVG === 'function') {
            return getPlayerAvatarSVG(prof || undefined, size);
        }
        return `<span class="inline-flex items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300 font-bold mono" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px">●</span>`;
    }

    function fmtSecondsMMSS(sec) {
        const s = Math.max(0, sec || 0);
        const m = String(Math.floor(s / 60)).padStart(2, '0');
        const rem = String(Math.floor(s % 60)).padStart(2, '0');
        const tenths = String(Math.floor((s % 1) * 10));
        return `${m}:${rem}.${tenths}`;
    }

    function getCurrentTabOnlineDefault() {
        const tab = (typeof labState !== 'undefined' && labState.activeGameTab) ? labState.activeGameTab : 'arena';
        if (['arena', 'verhoer', 'daily', 'sudoku'].includes(tab)) return tab;
        return mpHub.selectedMode || 'arena';
    }

    function getActiveOnlineSession() {
        if (typeof p2pState !== 'undefined' && (p2pState.peer || p2pState.connected)) {
            return {
                kind: 'arena',
                label: 'Blink',
                code: p2pState.roomCode || '----',
                connected: Boolean(p2pState.connected),
                isHost: p2pState.role === 'host',
                count: p2pState.connected ? 2 : 1,
                phase: (typeof gameState !== 'undefined' && gameState.isRunning) ? 'playing' : 'lobby'
            };
        }
        if (vhNet.active) {
            return {
                kind: 'verhoer',
                label: 'Das Verhör',
                code: vhNet.roomCode || '----',
                connected: Boolean(vhNet.connected),
                isHost: vhNet.role === 'host',
                count: vhNet.connected ? 2 : 1,
                phase: (typeof vhState !== 'undefined' && vhState.isRunning) ? 'playing' : 'lobby'
            };
        }
        if (crState.active) {
            const is1v1Room = (crState.maxPlayers || 2) <= 2;
            const liveCount = crState.leaderboard.length;
            return {
                kind: crState.mode,
                label: crState.mode === 'sudoku' ? 'Blink-Sudoku' : 'Daily Challenge',
                code: crState.roomCode || '----',
                connected: is1v1Room ? liveCount >= 2 : true,
                isHost: crState.role === 'host',
                is1v1: is1v1Room,
                count: liveCount,
                phase: crState.phase
            };
        }
        return null;
    }

    function closeAllOtherSessionsExcept(keepKind) {
        if (keepKind !== 'arena' && typeof p2pState !== 'undefined' && (p2pState.peer || p2pState.connected)) {
            if (typeof p2pDisconnect === 'function') p2pDisconnect(true);
        }
        if (keepKind !== 'verhoer' && vhNet.active) {
            vhNetDisconnect(true);
        }
        if (keepKind !== 'daily' && keepKind !== 'sudoku' && crState.active) {
            crLeaveRoom(true);
        }
    }

    // ------------------------------------------------------------------------
    // 1. GEMEINSAME DOM-ELEMENTE: COUNTDOWN & VERHÖR-POPUP
    // ------------------------------------------------------------------------
    function injectSharedModals() {
        if (document.getElementById('cr-countdown-overlay')) return;

        const wrap = document.createElement('div');
        wrap.innerHTML = `
            <!-- 1. SYNCHRONER 3-2-1 COUNTDOWN OVERLAY (GRUPPEN-MODI) -->
            <div id="cr-countdown-overlay" class="hidden fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[70] flex flex-col items-center justify-center p-6 text-center pointer-events-auto">
                <div class="text-xs font-bold uppercase tracking-[0.25em] text-cyan-400 mono mb-3" id="cr-countdown-label">Runde startet gleich</div>
                <div id="cr-countdown-digit" class="text-7xl sm:text-8xl font-extrabold text-white heading-font">3</div>
            </div>

            <!-- 2. VERHÖR ZUG-POPUP („DU BIST DRAN!“ MIT INTERSTELLAR-SOUND) -->
            <div id="vh-turn-toast" class="vh-turn-toast pointer-events-none" aria-live="polite">
                <span id="vh-turn-toast-dot" class="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0 animate-pulse"></span>
                <div class="min-w-0 text-left">
                    <div id="vh-turn-toast-title" class="text-xs sm:text-sm font-extrabold text-white leading-tight">Du bist dran!</div>
                    <div id="vh-turn-toast-sub" class="text-[10.5px] mono text-slate-300 leading-tight mt-0.5">Ziehe vom Stapel oder rufe M₁ zurück</div>
                </div>
            </div>
        `;
        while (wrap.firstElementChild) {
            document.body.appendChild(wrap.firstElementChild);
        }
    }

    function openUnifiedOnlineModal(preferredMode = null) {
        if (window.BlinkGameHub && typeof window.BlinkGameHub.openOnlineOverlay === 'function') {
            const session = getActiveOnlineSession();
            const target = session ? session.kind : (preferredMode || getCurrentTabOnlineDefault());
            window.BlinkGameHub.openOnlineOverlay(target);
        }
    }

    function closeUnifiedOnlineModal() {
        if (window.BlinkGameHub && typeof window.BlinkGameHub.closeOverlay === 'function') {
            window.BlinkGameHub.closeOverlay(true);
        }
    }

    function updateGlobalOnlineButton() {
        if (window.BlinkGameHub && typeof window.BlinkGameHub.syncOnlineInline === 'function') {
            window.BlinkGameHub.syncOnlineInline();
        }
    }

    function enhanceArenaP2PHooks() {
        const panel = document.getElementById('online-p2p-panel');
        if (panel && !document.getElementById('mp-arena-clean-card')) {
            // Versteckt das alte kleinteilige Sidebar-Formular (Elemente bleiben für games.js im DOM)
            const idleBox = document.getElementById('p2p-idle-controls');
            const activeBox = document.getElementById('p2p-active-controls');
            if (idleBox) idleBox.classList.add('mp-legacy-hidden');
            if (activeBox) activeBox.classList.add('mp-legacy-hidden');

            const card = document.createElement('div');
            card.id = 'mp-arena-clean-card';
            card.className = 'space-y-2.5';
            panel.appendChild(card);
        }

        const modeSel = document.getElementById('select-game-mode');
        if (modeSel && !modeSel.__mpCleanBound) {
            modeSel.__mpCleanBound = true;
            modeSel.addEventListener('change', () => {
                if (modeSel.value === 'online' && !mpHub.suppressAutoOpen && typeof p2pState !== 'undefined' && !p2pState.connected && !p2pState.peer) {
                    openUnifiedOnlineModal('arena');
                }
                syncArenaSidebarCard();
            });
        }

        if (typeof window.p2pUpdateUI === 'function' && !window.p2pUpdateUI.__mpHubWrapped) {
            const origUpdate = window.p2pUpdateUI;
            const wrapped = function (statusText = null, tone = 'idle') {
                origUpdate(statusText, tone);
                syncArenaSidebarCard();
                updateGlobalOnlineButton();
            };
            wrapped.__mpHubWrapped = true;
            window.p2pUpdateUI = wrapped;
        }

        if (typeof window.p2pHandleMessage === 'function' && !window.p2pHandleMessage.__mpHubWrapped) {
            const origMsg = window.p2pHandleMessage;
            const wrappedMsg = function (msg) {
                const wasRunning = typeof gameState !== 'undefined' && Boolean(gameState.isRunning);
                origMsg(msg);
                const nowRunning = Boolean(msg && msg.type === 'STATE_SYNC' && msg.isRunning);
                if (nowRunning && !wasRunning) {
                    closeUnifiedOnlineModal();
                    const targetArenaMode = (msg.ruleMode === 'cluster' || (typeof gameState !== 'undefined' && gameState.ruleMode === 'cluster'))
                        ? 'cluster-arena'
                        : 'arena';
                    if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                        window.BlinkGameHub.openGame(targetArenaMode);
                    }
                }
                if (!msg || msg.type !== 'STATE_SYNC' || wasRunning !== nowRunning) {
                    syncArenaSidebarCard();
                    updateGlobalOnlineButton();
                }
            };
            wrappedMsg.__mpHubWrapped = true;
            window.p2pHandleMessage = wrappedMsg;
        }

        if (typeof window.setGameSubTab === 'function' && !window.setGameSubTab.__mpHubWrapped) {
            const origTab = window.setGameSubTab;
            const wrappedTab = function (tab) {
                const res = origTab.apply(this, arguments);
                if (!getActiveOnlineSession() && ['arena', 'verhoer', 'daily', 'sudoku'].includes(tab)) {
                    mpHub.selectedMode = tab;
                }
                updateGlobalOnlineButton();
                return res;
            };
            wrappedTab.__mpHubWrapped = true;
            window.setGameSubTab = wrappedTab;
        }

        syncArenaSidebarCard();
    }

    function syncArenaSidebarCard() {
        const card = document.getElementById('mp-arena-clean-card');
        if (!card || typeof p2pState === 'undefined') return;

        if (p2pState.connected) {
            const opp = escHtml(p2pState.oppName || 'Online-Gegner');
            card.innerHTML = `
                <div class="text-xs text-slate-300 leading-snug">
                    Verbunden mit <strong class="text-white">${opp}</strong> · Code <span class="mono font-bold text-cyan-300">${escHtml(p2pState.roomCode)}</span>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="window.BlinkMultiplayer.openHub('arena')" class="flex-1 py-2 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white font-bold text-xs transition">Online-Raum</button>
                    <button type="button" onclick="window.BlinkMultiplayer.disconnectArena()" class="px-3 py-2 rounded-full border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold text-xs transition">Trennen</button>
                </div>
            `;
        } else if (p2pState.peer && p2pState.roomCode) {
            card.innerHTML = `
                <div class="text-xs text-amber-200 leading-snug">
                    Raum <strong class="mono">${escHtml(p2pState.roomCode)}</strong> ist offen — warte auf Gegner.
                </div>
                <button type="button" onclick="window.BlinkMultiplayer.openHub('arena')" class="w-full py-2 rounded-full bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs transition">QR-Code &amp; Link zeigen</button>
            `;
        } else {
            card.innerHTML = `
                <button type="button" onclick="window.BlinkMultiplayer.openHub('arena')" class="w-full py-2.5 rounded-full bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-extrabold text-xs transition">Online-Raum öffnen</button>
            `;
        }
    }

   // Arena-Aktionen (mit stayInHub bleibt der Nutzer sauber in der Inline-Lobby)
    function hubCreateArenaRoom(stayInHub = false, forcedCode = null, silentToast = false) {
        closeAllOtherSessionsExcept('arena');
        if (!stayInHub && typeof setGameSubTab === 'function' && typeof labState !== 'undefined' && labState.activeGameTab !== 'arena') {
            setGameSubTab('arena');
        }
        if (typeof p2pCreateRoom === 'function') p2pCreateRoom(forcedCode, silentToast);
        if (typeof syncGameConfigUI === 'function') syncGameConfigUI();
        syncArenaSidebarCard();
        updateGlobalOnlineButton();
    }

    function hubJoinArenaRoom(code, stayInHub = false) {
        const clean = String(code || '').trim().toUpperCase();
        if (clean.length < 4) {
            if (typeof showSonnerToast === 'function') showSonnerToast('Bitte gib den 4-stelligen Raum-Code ein.', 'warn');
            return;
        }
        closeAllOtherSessionsExcept('arena');
        if (!stayInHub && typeof setGameSubTab === 'function' && typeof labState !== 'undefined' && labState.activeGameTab !== 'arena') {
            setGameSubTab('arena');
        }
        const inp = document.getElementById('p2p-join-input');
        if (inp) inp.value = clean;
        if (typeof p2pJoinRoom === 'function') p2pJoinRoom();
        if (typeof syncGameConfigUI === 'function') syncGameConfigUI();
        syncArenaSidebarCard();
        updateGlobalOnlineButton();
    }

    function hubStartArenaMatch() {
        closeUnifiedOnlineModal();
        if (typeof setGameSubTab === 'function' && typeof labState !== 'undefined' && labState.activeGameTab !== 'arena') {
            setGameSubTab('arena');
        }
        if (typeof startNewBlinkGame === 'function') startNewBlinkGame();
    }

    function hubDisconnectArena() {
        if (typeof p2pDisconnect === 'function') p2pDisconnect(false);
        if (typeof initBlinkGameLobby === 'function') initBlinkGameLobby();
        syncArenaSidebarCard();
        updateGlobalOnlineButton();
    }

    // ------------------------------------------------------------------------
    // 3. DAS VERHÖR ONLINE 1v1 (HOST-AUTORITATIV + INTERSTELLAR-SOUND + H2H)
    // ------------------------------------------------------------------------
    const vhNet = {
        active: false,
        peer: null,
        conn: null,
        role: null, // 'host' | 'guest'
        roomCode: '',
        connected: false,
        statusText: 'Getrennt',
        oppName: '',
        oppProfile: null,
        connectTimer: null,
        seriesScore: { host: 0, guest: 0 },
        hostGame: null,
        viewMeta: {
            intStep: null,
            intDemand: null,
            intMatchIndices: [],
            oppSlotIndices: [],
            intAttackerIsMe: false,
            pendingIdx: null
        }
    };

    function vhNetSend(payload) {
        if (vhNet.conn && vhNet.conn.open) {
            vhNet.conn.send(payload);
        }
    }

    function vhNetDisconnect(silent = false) {
        if (vhNet.connectTimer) { clearTimeout(vhNet.connectTimer); vhNet.connectTimer = null; }
        if (vhNet.conn) { try { vhNet.conn.close(); } catch (e) { } }
        if (vhNet.peer) { try { vhNet.peer.destroy(); } catch (e) { } }
        const wasActive = vhNet.active;
        vhNet.conn = null;
        vhNet.peer = null;
        vhNet.active = false;
        vhNet.connected = false;
        vhNet.role = null;
        vhNet.roomCode = '';
        vhNet.statusText = 'Getrennt';
        vhNet.oppName = '';
        vhNet.oppProfile = null;
        vhNet.seriesScore = { host: 0, guest: 0 };
        vhNet.hostGame = null;
        vhNet.viewMeta = { intStep: null, intDemand: null, intMatchIndices: [], oppSlotIndices: [], intAttackerIsMe: false, pendingIdx: null };

        updateGlobalOnlineButton();
        if (wasActive && typeof vhInitLobby === 'function') {
            vhInitLobby();
        }
        if (!silent && typeof showSonnerToast === 'function') {
            showSonnerToast('Verhör-Online-Verbindung getrennt.', 'neutral');
        }
    }

   function vhNetCreateRoom(stayInHub = false, forcedCode = null, silentToast = false) {
        if (typeof Peer === 'undefined') {
            showSonnerToast('Online-Transport nicht verfügbar (Internetverbindung nötig).', 'warn');
            return;
        }
        closeAllOtherSessionsExcept('verhoer');
        vhNetDisconnect(true);
        if (!stayInHub && typeof setGameSubTab === 'function' && typeof labState !== 'undefined' && labState.activeGameTab !== 'verhoer') {
            setGameSubTab('verhoer');
        }

        const code = (typeof forcedCode === 'string' && forcedCode.trim().length >= 4)
            ? forcedCode.trim().toUpperCase()
            : genRoomCode(4);
        vhNet.active = true;
        vhNet.role = 'host';
        vhNet.roomCode = code;
        vhNet.statusText = 'Erstelle Raum...';
        updateGlobalOnlineButton();

        const peer = new Peer(VH_PREFIX + code);
        vhNet.peer = peer;

        peer.on('open', () => {
            vhNet.statusText = 'Warte auf Gegner';
            updateGlobalOnlineButton();
            if (!silentToast) showSonnerToast(`Verhör-Raum ${code} geöffnet!`, 'success');
        });

        peer.on('connection', (conn) => {
            if (vhNet.conn && vhNet.conn.open) {
                conn.close();
                return;
            }
            vhNetAttachConn(conn);
        });

        peer.on('error', (err) => {
            showSonnerToast(`Online-Fehler: ${err.type || 'Raum nicht erreichbar'}`, 'warn');
            vhNetDisconnect(true);
        });
    }

    function vhNetJoinRoom(forcedCode = null, stayInHub = false) {
        if (typeof Peer === 'undefined') {
            showSonnerToast('Online-Transport nicht verfügbar (Internetverbindung nötig).', 'warn');
            return;
        }
        const inp = document.getElementById('mp-hub-join-input');
        const code = (forcedCode || (inp ? inp.value : '')).trim().toUpperCase();
        if (code.length < 4) {
            showSonnerToast('Bitte gib den 4-stelligen Raum-Code ein.', 'warn');
            return;
        }
        closeAllOtherSessionsExcept('verhoer');
        vhNetDisconnect(true);
        if (!stayInHub && typeof setGameSubTab === 'function' && typeof labState !== 'undefined' && labState.activeGameTab !== 'verhoer') {
            setGameSubTab('verhoer');
        }

        vhNet.active = true;
        vhNet.role = 'guest';
        vhNet.roomCode = code;
        vhNet.statusText = 'Verbinde...';
        updateGlobalOnlineButton();

        const peer = new Peer();
        vhNet.peer = peer;

        vhNet.connectTimer = setTimeout(() => {
            vhNet.connectTimer = null;
            if (vhNet.active && !vhNet.connected && vhNet.role === 'guest') {
                showSonnerToast(`Verhör-Raum ${code} antwortet nicht.`, 'warn');
                vhNetDisconnect(true);
            }
        }, 10000);

        peer.on('open', () => {
            const conn = peer.connect(VH_PREFIX + code, { reliable: true });
            conn.on('open', () => {
                if (vhNet.connectTimer) { clearTimeout(vhNet.connectTimer); vhNet.connectTimer = null; }
            });
            vhNetAttachConn(conn);
        });

        peer.on('error', () => {
            if (vhNet.connectTimer) { clearTimeout(vhNet.connectTimer); vhNet.connectTimer = null; }
            showSonnerToast(`Verhör-Raum ${code} nicht gefunden.`, 'warn');
            vhNetDisconnect(true);
        });
    }

    function vhNetAttachConn(conn) {
        vhNet.conn = conn;
        conn.on('open', () => {
            vhNet.connected = true;
            vhNet.statusText = 'Verbunden';
            if (typeof playSound === 'function') playSound('win');
            vhNetSend({ type: 'VH_HELLO', name: getMyNameSafe(), profile: getMyProfileSafe() });
            updateGlobalOnlineButton();
            if (typeof renderVerhoerStandaloneUI === 'function') renderVerhoerStandaloneUI();
            if (vhNet.role === 'host' && klState.pendingAutoStart === 'verhoer') {
                klOnPairRoomConnected('verhoer');
                return;
            }
            const msg = vhNet.role === 'host'
                ? 'Gegner im Verhör verbunden! Klicke auf „Spiel starten“.'
                : 'Verbunden! Warte auf den Start durch den Host...';
            showSonnerToast(msg, 'success');
        });

        conn.on('data', (msg) => vhNetHandleMessage(msg));

        conn.on('close', () => {
            showSonnerToast('Verhör-Gegner hat die Verbindung getrennt.', 'warn');
            vhNetDisconnect(true);
        });
    }

    function vhHostPlaceCard(g, role, card) {
        g.hands[role] = g.hands[role].filter(Boolean);
        g.hands[role].push(card);
        g.lastCleared[role] = null;
        return g.hands[role].length - 1;
    }

    function vhHostPushLog(g, html) {
        g.logs.unshift(html);
        if (g.logs.length > 25) g.logs.pop();
    }

    function vhHostStartOnlineMatch() {
        if (!vhNet.active || vhNet.role !== 'host' || !vhNet.connected) {
            showSonnerToast('Verbinde dich zuerst mit einem Gegner im Online-Menü.', 'warn');
            openUnifiedOnlineModal('verhoer');
            return;
        }
        const deck125 = shuffleArray(CARDS_125);
        const firstDiscard = deck125.pop();
        const hostStart = deck125.splice(0, 5);
        const guestStart = deck125.splice(0, 5);
        const starter = Math.random() < 0.5 ? 'host' : 'guest';
        const starterName = starter === 'host' ? getMyNameSafe() : (vhNet.oppName || 'Gegner');

        vhNet.hostGame = {
            isRunning: true,
            deck: deck125,
            discardHistory: [firstDiscard],
            hands: { host: hostStart, guest: guestStart },
            lastCleared: { host: null, guest: null },
            trios: { host: [], guest: [] },
            turn: starter,
            phase: 'draw',
            sktMeldedThisTurn: false,
            sktSwappedThisTurn: false,
            recalledKey: null,
            intType: null,
            intStep: null,
            intAttacker: null,
            intDemand: null,
            intMatchIndices: [],
            pendingIdx: null,
            pendingCard: null,
            intNote: '',
            logs: [
                `<span class="text-cyan-300 font-bold">${escHtml(starterName)}</span> beginnt · M₁: (${firstDiscard.join(',')})`
            ],
            winInfo: null
        };

        closeUnifiedOnlineModal();
        if (typeof setGameSubTab === 'function' && typeof labState !== 'undefined' && labState.activeGameTab !== 'verhoer') {
            setGameSubTab('verhoer');
        }
        if (typeof playSound === 'function') playSound('flip');
        vhHostBroadcastState('Online-Verhör gestartet!', 'success');
    }

    function vhHostBuildViewFor(targetRole) {
        const g = vhNet.hostGame;
        const oppRole = targetRole === 'host' ? 'guest' : 'host';
        const oppLiveSlots = g.hands[oppRole].map((c, i) => (c ? i : -1)).filter(i => i !== -1);
        const isAttacker = g.intAttacker === targetRole;

        let viewIntStep = null;
        let viewPendingCard = null;
        let viewPendingIdx = null;
        let viewMatchIndices = [];
        let viewStrictMatches = [];

        if (g.phase === 'interrogation') {
            if (isAttacker) {
                viewIntStep = g.intStep === 'defender_pick' ? 'wait_defender' : g.intStep;
                if (g.intStep === 'decide') viewPendingCard = g.pendingCard;
                if (g.intStep === 'strict_pick') {
                    viewStrictMatches = (g.intMatchIndices || [])
                        .filter(i => Boolean(g.hands[oppRole][i]))
                        .map(i => ({ idx: i, card: g.hands[oppRole][i] }));
                }
            } else {
                if (g.intStep === 'defender_pick') {
                    viewIntStep = 'defender_pick';
                    viewMatchIndices = g.intMatchIndices;
                } else if (g.intStep === 'strict_pick') {
                    viewIntStep = 'wait_strict_pick';
                    viewMatchIndices = g.intMatchIndices;
                } else if (g.intStep === 'decide') {
                    viewIntStep = 'wait_decision';
                    viewPendingCard = g.pendingCard;
                    viewPendingIdx = g.pendingIdx;
                } else if (g.intStep === 'no_match') {
                    viewIntStep = 'wait_no_match';
                } else {
                    viewIntStep = 'wait_attacker';
                }
            }
        }

        return {
            isRunning: g.isRunning,
            isMyTurn: g.turn === targetRole,
            phase: g.phase,
            sktMeldedThisTurn: g.turn === targetRole ? Boolean(g.sktMeldedThisTurn) : false,
            sktSwappedThisTurn: g.turn === targetRole ? Boolean(g.sktSwappedThisTurn) : false,
            deckCount: g.deck.length,
            discardHistory: g.discardHistory.slice(-2),
            myHand: g.hands[targetRole].filter(Boolean),
            oppHandCount: oppLiveSlots.length,
            oppSlotIndices: oppLiveSlots,
            myTrios: g.trios[targetRole],
            oppTrios: g.trios[oppRole],
            recalledKey: g.turn === targetRole ? g.recalledKey : null,
            intType: g.intType,
            intStep: viewIntStep,
            intAttackerIsMe: isAttacker,
            intDemand: g.intDemand,
            intMatchIndices: viewMatchIndices,
            strictMatches: viewStrictMatches,
            pendingCard: viewPendingCard,
            pendingIdx: viewPendingIdx,
            intNote: g.intNote,
            logs: g.logs,
            seriesScore: {
                host: vhNet.seriesScore ? (vhNet.seriesScore.host || 0) : 0,
                guest: vhNet.seriesScore ? (vhNet.seriesScore.guest || 0) : 0
            },
            winInfo: g.winInfo ? { didWin: g.winInfo.winnerRole === targetRole, cluster: g.winInfo.cluster, winnerName: g.winInfo.winnerName } : null
        };
    }

    function vhHostBroadcastState(toastMsg = '', toastTone = 'neutral') {
        if (!vhNet.hostGame) return;
        const hostView = vhHostBuildViewFor('host');
        const guestView = vhHostBuildViewFor('guest');
        vhApplyOnlineView(hostView, toastMsg, toastTone);
        vhNetSend({ type: 'VH_SYNC', view: guestView, toastMsg, toastTone });
    }

    function vhApplyOnlineView(view, toastMsg = '', toastTone = 'neutral') {
        if (typeof vhState === 'undefined' || !view) return;
        const wasRunning = vhState.isRunning;

        vhState.isRunning = view.isRunning;
        vhState.turn = view.isMyTurn ? 'player' : 'ai';
        vhState.phase = view.phase;
        vhState.deck = new Array(view.deckCount).fill([0, 0, 0]);
        vhState.discardHistory = view.discardHistory || [];
        vhState.playerHand = view.myHand || [];
        vhState.aiHand = new Array(view.oppHandCount || 0).fill([0, 0, 0]);
        vhState.playerTrios = view.myTrios || [];
        vhState.aiTrios = view.oppTrios || [];
        vhState.recalledKey = view.recalledKey || null;
        vhState.sktMeldedThisTurn = Boolean(view.sktMeldedThisTurn);
        vhState.sktSwappedThisTurn = Boolean(view.sktSwappedThisTurn);
        vhState.intType = view.intType || null;
        vhState.intStep = view.intStep || null;
        vhState.strictMatches = Array.isArray(view.strictMatches) ? view.strictMatches : [];
        vhState.intDemandLabel = view.intDemand?.label || '';
        vhState.pendingCard = view.pendingCard || null;
        vhState.intNote = view.intNote || '';
        vhState.logs = view.logs || [];
        vhState.winInfo = view.winInfo || null;
        if (view.seriesScore && typeof view.seriesScore === 'object') {
            vhNet.seriesScore = {
                host: view.seriesScore.host || 0,
                guest: view.seriesScore.guest || 0
            };
        }
        if (!view.isMyTurn || view.phase === 'interrogation' || view.phase === 'ended') {
            vhState.selectedIdx = null;
            vhState.sktDraftIndices = [];
        }

        vhNet.viewMeta = {
            intStep: view.intStep,
            intDemand: view.intDemand,
            intMatchIndices: view.intMatchIndices || [],
            oppSlotIndices: view.oppSlotIndices || [],
            intAttackerIsMe: Boolean(view.intAttackerIsMe),
            pendingIdx: typeof view.pendingIdx === 'number' ? view.pendingIdx : null
        };

        if (!wasRunning && view.isRunning) {
            closeUnifiedOnlineModal();
            if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                window.BlinkGameHub.openGame('verhoer');
            }
            if (typeof syncActiveGameModeMusic === 'function') syncActiveGameModeMusic();
        } else if (wasRunning && !view.isRunning) {
            if (typeof stopGameMusic === 'function') stopGameMusic();
            if (view.winInfo) {
                if (typeof playSound === 'function') playSound(view.winInfo.didWin ? 'win' : 'error');
                if (view.winInfo.didWin && window.BlinkHaptics) {
                    window.BlinkHaptics.burst(document.getElementById('vh-discard-pile'), 'emerald', 28);
                }
                klReportLocalMatchResult(Boolean(view.winInfo.didWin));
            }
        }

        if (toastMsg && typeof showSonnerToast === 'function') {
            showSonnerToast(toastMsg, toastTone);
        }
        if (typeof renderVerhoerStandaloneUI === 'function') renderVerhoerStandaloneUI();
    }

    function vhHostProcessAction(role, action) {
        const g = vhNet.hostGame;
        if (!g || !action || !action.kind) return;
        const oppRole = role === 'host' ? 'guest' : 'host';
        const actorRaw = role === 'host' ? getMyNameSafe() : (vhNet.oppName || 'Gegner');
        const actorName = escHtml(actorRaw);
        const oppName = escHtml(oppRole === 'host' ? getMyNameSafe() : (vhNet.oppName || 'Gegner'));
        const actorColor = role === 'host' ? 'text-cyan-400' : 'text-rose-400';

        const refillVhDeck = () => {
            const used = new Set();
            ['host', 'guest'].forEach(r => {
                (g.hands[r] || []).forEach(c => { if (c) used.add(keyOf(...c)); });
                (g.trios[r] || []).forEach(t => (t || []).forEach(c => { if (c) used.add(keyOf(...c)); }));
            });
            (g.discardHistory || []).forEach(c => { if (c) used.add(keyOf(...c)); });
            const avail = CARDS_125.filter(c => !used.has(keyOf(...c)));
            g.deck = shuffleArray(avail.length > 0 ? avail : CARDS_125);
        };

        if (action.kind === 'ABORT') {
            g.isRunning = false;
            g.phase = 'idle';
            g.winInfo = null;
            vhHostBroadcastState(`${actorRaw} hat die Partie beendet.`, 'warn');
            return;
        }
        if (!g.isRunning) return;

        if (action.kind === 'CALL_CLUSTER') {
            const winClu = findValidCluster5FromPool(g.hands[role].filter(Boolean), g.trios[role]);
            if (!winClu) return;
            if (!vhNet.seriesScore) vhNet.seriesScore = { host: 0, guest: 0 };
            vhNet.seriesScore[role] = (vhNet.seriesScore[role] || 0) + 1;
            g.isRunning = false;
            g.phase = 'ended';
            g.winInfo = { winnerRole: role, winnerName: actorRaw, cluster: winClu };
            vhHostPushLog(g, `<span class="text-emerald-400 font-bold">${actorName} ruft Cluster!</span>`);
            vhHostBroadcastState(`${actorRaw} gewinnt mit einem Cluster!`, 'success');
            return;
        }

        if (action.kind === 'DEFENDER_SHOW_CARD' && g.phase === 'interrogation' && g.intStep === 'defender_pick' && g.intAttacker === oppRole) {
            const idx = action.idx;
            if (!g.intMatchIndices.includes(idx) || !g.hands[role][idx]) return;
            g.pendingIdx = idx;
            g.pendingCard = g.hands[role][idx];
            g.intStep = 'decide';
            vhHostPushLog(g, `<span class="text-amber-300">Verhör:</span> ${actorName} zeigt (${g.pendingCard.join(',')})`);
            vhHostBroadcastState();
            return;
        }

        if (g.turn !== role) return;

        if (action.kind === 'DRAW_DECK' && g.phase === 'draw') {
            if (g.deck.length === 0) refillVhDeck();
            const card = g.deck.shift();
            vhHostPlaceCard(g, role, card);
            g.recalledKey = null;
            g.phase = 'action';
            vhHostPushLog(g, `<span class="${actorColor} font-bold">${actorName}:</span> Zieht blind vom Stapel`);
            vhHostBroadcastState();
            return;
        }

        if (action.kind === 'RECALL' && g.phase === 'draw' && g.discardHistory.length > 0) {
            const taken = g.discardHistory.pop();
            vhHostPlaceCard(g, role, taken);
            g.recalledKey = keyOf(...taken);
            g.phase = 'action';
            vhHostPushLog(g, `<span class="text-amber-300 font-bold">${actorName}:</span> Rückruf (${taken.join(',')}) von M₁`);
            vhHostBroadcastState();
            return;
        }

        if (action.kind === 'MELD_SKT' && (g.phase === 'action' || g.phase === 'bonus_discard')) {
            if (g.sktMeldedThisTurn || g.sktSwappedThisTurn) return;
            const indices = Array.isArray(action.indices) ? [...new Set(action.indices)] : [];
            if (indices.length !== 3) return;
            const cards = indices.map(i => g.hands[role][i]).filter(Boolean);
            if (cards.length !== 3) return;
            const [c1, c2, c3] = cards;
            if (!areCardsCompletelyDifferent(c1, c2) || !areCardsCompletelyDifferent(c1, c3) || !areCardsCompletelyDifferent(c2, c3)) return;

            indices.sort((a, b) => a - b);
            g.trios[role].push(indices.map(i => g.hands[role][i]));
            indices.forEach(i => {
                if (g.deck.length === 0) refillVhDeck();
                g.hands[role][i] = g.deck.shift();
            });
            g.sktMeldedThisTurn = true;
            vhHostPushLog(g, `<span class="text-purple-300 font-bold">${actorName}:</span> SKT ausgelegt (+3)`);
            vhHostBroadcastState(`${actorName} legt ein 3er-SKT aus!`, 'success');
            return;
        }

        if (action.kind === 'SWAP_OPP_SKT' && (g.phase === 'action' || g.phase === 'bonus_discard')) {
            if (g.sktMeldedThisTurn || g.sktSwappedThisTurn) return;
            const { handIdx, trioIdx, cardIdx } = action;
            const handCard = g.hands[role]?.[handIdx];
            const oppTrio = g.trios[oppRole]?.[trioIdx];
            const targetCard = oppTrio?.[cardIdx];
            if (!handCard || !oppTrio || !targetCard) return;
            if (keyOf(...handCard) === keyOf(...targetCard)) return;
            for (let i = 0; i < oppTrio.length; i++) {
                if (i === cardIdx) continue;
                if (!areCardsCompletelyDifferent(handCard, oppTrio[i])) return;
            }
            oppTrio[cardIdx] = handCard;
            g.hands[role][handIdx] = targetCard;
            if (g.recalledKey && keyOf(...handCard) === g.recalledKey) g.recalledKey = null;
            g.sktSwappedThisTurn = true;
            vhHostPushLog(g, `<span class="text-amber-300 font-bold">${actorName}:</span> SKT-Tausch (${handCard.join(',')}) ⇄ (${targetCard.join(',')})`);
            vhHostBroadcastState(`${actorName} tauscht eine Karte im Gegner-SKT!`, 'neutral');
            return;
        }

        if (action.kind === 'DISCARD' && (g.phase === 'action' || g.phase === 'bonus_discard')) {
            const idx = action.idx;
            const card = g.hands[role][idx];
            if (!card) return;
            if (g.phase === 'action' && g.recalledKey && keyOf(...card) === g.recalledKey) return;

            const prevTop = g.discardHistory.length > 0 ? g.discardHistory[g.discardHistory.length - 1] : null;
            g.hands[role].splice(idx, 1);
            g.lastCleared[role] = null;
            g.discardHistory.push(card);
            g.recalledKey = null;

            if (g.phase === 'bonus_discard') {
                vhHostPushLog(g, `<span class="${actorColor} font-bold">${actorName}:</span> Tausch-Abwurf (${card.join(',')}) → M₁`);
                g.turn = oppRole;
                g.phase = 'draw';
                g.sktMeldedThisTurn = false;
                g.sktSwappedThisTurn = false;
                g.intType = null;
                g.intStep = null;
                g.intAttacker = null;
                vhHostBroadcastState();
                return;
            }

            const dH = prevTop ? hammingDistance(card, prevTop) : 3;
            vhHostPushLog(g, `<span class="${actorColor} font-bold">${actorName}:</span> (${card.join(',')}) → M₁`);

            if (dH === 3) {
                g.turn = oppRole;
                g.phase = 'draw';
                g.sktMeldedThisTurn = false;
                g.sktSwappedThisTurn = false;
                vhHostBroadcastState();
            } else {
                g.phase = 'interrogation';
                g.intType = dH === 2 ? 'standard' : 'strict';
                g.intStep = 'choose_prop';
                g.intAttacker = role;
                g.intDemand = null;
                g.intMatchIndices = [];
                vhHostBroadcastState(
                    dH === 2 ? `Standard-Verhör von ${actorName}!` : `⚡ Verschärftes Verhör von ${actorName}!`,
                    dH === 2 ? 'neutral' : 'warn'
                );
            }
            return;
        }

        if (action.kind === 'DEMAND_PROP' && g.phase === 'interrogation' && g.intStep === 'choose_prop') {
            const { dim, val } = action;
            const dimNames = ['Anzahl', 'Farbe', 'Symbol'];
            const valName = dim === 0 ? `${PALETTE_X[val].count}× (${PALETTE_X[val].word})` : (dim === 1 ? PALETTE_Y[val].name : PALETTE_Z[val].name);
            const label = `${dimNames[dim]}: ${valName}`;
            g.intDemand = { dim, val, label };

            const matches = g.hands[oppRole]
                .map((c, i) => (c && c[dim] === val) ? i : -1)
                .filter(i => i !== -1);

            if (matches.length === 0) {
                g.intStep = 'no_match';
                g.intNote = `${oppName} besitzt keine Karte mit ${label}.`;
                vhHostPushLog(g, `<span class="text-amber-300">Verhör:</span> ${oppName} hat kein ${valName}`);
                vhHostBroadcastState();
            } else if (matches.length === 1) {
                g.pendingIdx = matches[0];
                g.pendingCard = g.hands[oppRole][matches[0]];
                g.intStep = 'decide';
                vhHostPushLog(g, `<span class="text-amber-300">Verhör:</span> ${oppName} zeigt (${g.pendingCard.join(',')})`);
                vhHostBroadcastState();
            } else if (g.intType === 'strict') {
                g.intMatchIndices = matches;
                g.intStep = 'strict_pick';
                vhHostPushLog(g, `<span class="text-amber-300">⚡ Verschärftes Verhör:</span> ${oppName} zeigt alle ${matches.length} Karten (${valName})`);
                vhHostBroadcastState();
            } else {
                g.intMatchIndices = matches;
                g.intStep = 'defender_pick';
                vhHostPushLog(g, `<span class="text-amber-300">Verhör:</span> ${actorName} fordert ${valName}`);
                vhHostBroadcastState();
            }
            return;
        }

        if (action.kind === 'STRICT_PICK' && g.phase === 'interrogation' && g.intStep === 'strict_pick') {
            const idx = action.idx;
            if (!g.intMatchIndices.includes(idx) || !g.hands[oppRole][idx]) return;
            g.pendingIdx = idx;
            g.pendingCard = g.hands[oppRole][idx];
            g.intStep = 'decide';
            vhHostPushLog(g, `<span class="text-amber-300">⚡ Auswahl:</span> ${actorName} wählt (${g.pendingCard.join(',')})`);
            vhHostBroadcastState();
            return;
        }

        if (action.kind === 'RESOLVE_DECISION' && g.phase === 'interrogation' && g.intStep === 'decide') {
            const idx = g.pendingIdx;
            const card = g.pendingCard;
            if (idx === null || !card) return;

            if (g.deck.length === 0) refillVhDeck();
            g.hands[oppRole][idx] = g.deck.shift();
            g.pendingIdx = null;
            g.pendingCard = null;
            g.intStep = null;
            g.intDemand = null;
            g.intMatchIndices = [];

            if (action.takeCard) {
                vhHostPlaceCard(g, role, card);
                g.phase = 'bonus_discard';
                vhHostPushLog(g, `<span class="text-emerald-400 font-bold">${actorName}:</span> Übernimmt (${card.join(',')})`);
                vhHostBroadcastState(`${actorName} übernimmt (${card.join(',')}) auf die Hand.`, 'neutral');
            } else {
                g.discardHistory.push(card);
                g.turn = oppRole;
                g.phase = 'draw';
                g.sktMeldedThisTurn = false;
                g.sktSwappedThisTurn = false;
                g.intType = null;
                g.intAttacker = null;
                vhHostPushLog(g, `<span class="text-rose-400 font-bold">Strafabwurf:</span> ${oppName} muss (${card.join(',')}) abwerfen`);
                vhHostBroadcastState(`${actorName} lehnt (${card.join(',')}) ab → Ablagestapel M₁.`, 'warn');
            }
            return;
        }

        if (action.kind === 'END_NO_MATCH' && g.phase === 'interrogation' && g.intStep === 'no_match') {
            g.turn = oppRole;
            g.phase = 'draw';
            g.sktMeldedThisTurn = false;
            g.sktSwappedThisTurn = false;
            g.intType = null;
            g.intStep = null;
            g.intAttacker = null;
            g.intDemand = null;
            vhHostBroadcastState();
        }
    }

    function vhNetDispatchAction(action) {
        if (!vhNet.active) return;
        if (vhNet.role === 'host') {
            vhHostProcessAction('host', action);
        } else {
            vhNetSend({ type: 'VH_ACTION', action });
        }
    }

    function vhNetHandleMessage(msg) {
        if (!msg || !msg.type) return;

        if (msg.type === 'VH_HELLO') {
            if (typeof msg.name === 'string' && msg.name.trim()) vhNet.oppName = msg.name.trim().slice(0, 18);
            if (msg.profile && typeof msg.profile === 'object') vhNet.oppProfile = msg.profile;
            updateGlobalOnlineButton();
            if (typeof renderVerhoerStandaloneUI === 'function') renderVerhoerStandaloneUI();
            return;
        }

        if (msg.type === 'VH_H2H_RESET') {
            vhNet.seriesScore = { host: 0, guest: 0 };
            if (typeof renderVerhoerStandaloneUI === 'function') renderVerhoerStandaloneUI();
            showSonnerToast('Verhör Head-to-Head auf 0 : 0 zurückgesetzt.', 'neutral');
            return;
        }

        if (vhNet.role === 'host') {
            if (msg.type === 'VH_ACTION') {
                vhHostProcessAction('guest', msg.action);
            } else if (msg.type === 'VH_REMATCH_REQ') {
                if (!vhNet.hostGame || !vhNet.hostGame.isRunning) {
                    vhHostStartOnlineMatch();
                } else {
                    showSonnerToast(`${vhNet.oppName || 'Gegner'} möchte eine neue Verhör-Partie starten.`, 'neutral');
                }
            }
            return;
        }

        if (msg.type === 'VH_SYNC') {
            vhApplyOnlineView(msg.view, msg.toastMsg, msg.toastTone);
        }
    }

    function enhanceVerhoerHooks() {
        const ensureOfflineDrawSlot = () => {
            if (typeof vhState === 'undefined' || !Array.isArray(vhState.playerHand)) return;
            const liveCount = vhState.playerHand.filter(Boolean).length;
            if (liveCount < 6 && !vhState.playerHand.some(c => !c)) {
                vhState.playerHand.push(null);
            }
        };

        const wrapFn = (name, onlineHandler, offlinePrep = null) => {
            if (typeof window[name] !== 'function' || window[name].__vhNetWrapped) return;
            const orig = window[name];
            const wrapped = function (...args) {
                if (vhNet.active) return onlineHandler.apply(this, args);
                if (typeof offlinePrep === 'function') offlinePrep.apply(this, args);
                const res = orig.apply(this, args);
                compactVerhoerHandIfNeeded();
                return res;
            };
            wrapped.__vhNetWrapped = true;
            window[name] = wrapped;
        };

        wrapFn('vhStartNewGame', () => {
            if (vhNet.role === 'host') vhHostStartOnlineMatch();
            else if (vhNet.connected) {
                vhNetSend({ type: 'VH_REMATCH_REQ' });
                showSonnerToast('Rematch-Anfrage an den Host gesendet...', 'neutral');
            } else {
                openUnifiedOnlineModal('verhoer');
            }
        });

        wrapFn('vhAbortGame', (skipConfirm = false) => {
            if (!skipConfirm && typeof window.openBlinkConfirm === 'function') {
                window.openBlinkConfirm({
                    title: 'Online-Verhör beenden?',
                    message: 'Möchtest du die laufende Online-Partie wirklich abbrechen?',
                    confirmLabel: 'Ja, beenden',
                    cancelLabel: 'Weiterspielen',
                    danger: true,
                    onConfirm: () => vhNetDispatchAction({ kind: 'ABORT' })
                });
                return;
            }
            vhNetDispatchAction({ kind: 'ABORT' });
        });

        wrapFn('vhDrawFromDeck', () => {
            if (!vhState.isRunning || vhState.turn !== 'player' || vhState.phase !== 'draw') return;
            if (typeof playSound === 'function') playSound('play');
            vhNetDispatchAction({ kind: 'DRAW_DECK' });
        }, () => {
            if (vhState.isRunning && vhState.turn === 'player' && vhState.phase === 'draw') {
                ensureOfflineDrawSlot();
            }
        });

        wrapFn('vhOnDiscardPileClick', () => {
            if (!vhState.isRunning || vhState.turn !== 'player') return;
            if (vhState.phase === 'draw') {
                if (vhState.discardHistory.length === 0) return;
                if (typeof playSound === 'function') playSound('flip');
                vhNetDispatchAction({ kind: 'RECALL' });
                return;
            }
            if ((vhState.phase === 'action' || vhState.phase === 'bonus_discard') && vhState.selectedIdx !== null) {
                vhConfirmSelectedDiscard();
            }
        }, () => {
            if (vhState.isRunning && vhState.turn === 'player' && vhState.phase === 'draw') {
                ensureOfflineDrawSlot();
            }
        });

        wrapFn('vhConfirmSelectedDiscard', (forceIdx = null) => {
            const idx = forceIdx !== null ? forceIdx : vhState.selectedIdx;
            if (idx === null || !vhState.isRunning || vhState.turn !== 'player') return;
            if (vhState.phase !== 'action' && vhState.phase !== 'bonus_discard') return;
            const card = vhState.playerHand[idx];
            if (!card) return;
            if (vhState.phase === 'action' && vhState.recalledKey && keyOf(...card) === vhState.recalledKey) {
                triggerInvalidShake(`vh-card-${idx}`);
                return;
            }
            const skipFly = Boolean(window._hapticSkipNextFly);
            window._hapticSkipNextFly = false;
            const sendIt = () => {
                if (typeof playSound === 'function') playSound('play');
                vhNetDispatchAction({ kind: 'DISCARD', idx });
            };
            if (!skipFly && window.BlinkHaptics) {
                const cardEl = document.getElementById(`vh-card-${idx}`);
                const discEl = document.getElementById('vh-discard-pile');
                if (cardEl && discEl) {
                    window.BlinkHaptics.flyCard(cardEl, discEl, sendIt, { duration: 175, tone: 'amber' });
                    return;
                }
            }
            sendIt();
        });

        wrapFn('vhDemandProperty', (dim, val) => {
            if (typeof playSound === 'function') playSound('tick');
            vhNetDispatchAction({ kind: 'DEMAND_PROP', dim, val });
        });

        wrapFn('vhStrictPick', (slotIdx) => {
            if (typeof playSound === 'function') playSound('flip');
            vhNetDispatchAction({ kind: 'STRICT_PICK', idx: slotIdx });
        });

        wrapFn('vhResolveDecision', (takeCard) => {
            if (typeof playSound === 'function') playSound(takeCard ? 'play' : 'tick');
            vhNetDispatchAction({ kind: 'RESOLVE_DECISION', takeCard: Boolean(takeCard) });
        }, (takeCard) => {
            if (takeCard) ensureOfflineDrawSlot();
        });

        wrapFn('vhEndPlayerTurn', () => {
            vhNetDispatchAction({ kind: 'END_NO_MATCH' });
        });

        wrapFn('vhValidateSktDraft', () => {
            if (vhState.sktMeldedThisTurn || vhState.sktSwappedThisTurn) {
                vhState.sktDraftIndices = [];
                showSonnerToast(
                    vhState.sktSwappedThisTurn
                        ? 'Du hast in diesem Zug bereits eine SKT-Karte getauscht – kein eigenes SKT mehr möglich.'
                        : 'Pro Runde darf maximal 1 SKT ausgelegt werden.',
                    'warn'
                );
                renderVerhoerStandaloneUI();
                return;
            }
            const indices = [...vhState.sktDraftIndices];
            const cards = indices.map(i => vhState.playerHand[i]).filter(Boolean);
            if (cards.length !== 3) {
                vhState.sktDraftIndices = [];
                renderVerhoerStandaloneUI();
                return;
            }
            const [c1, c2, c3] = cards;
            const ok = areCardsCompletelyDifferent(c1, c2) && areCardsCompletelyDifferent(c1, c3) && areCardsCompletelyDifferent(c2, c3);
            if (ok) {
                vhState.sktDraftIndices = [];
                vhState.selectedIdx = null;
                if (typeof playSound === 'function') playSound('flip');
                if (window.BlinkHaptics) window.BlinkHaptics.burst(document.getElementById('vh-player-skt-box'), 'purple', 18);
                vhNetDispatchAction({ kind: 'MELD_SKT', indices });
            } else {
                triggerInvalidShake('vh-player-skt-box');
                showSonnerToast('Kein gültiges SKT (paarweise d_H = 3 nötig)!', 'warn');
                setTimeout(() => {
                    vhState.sktDraftIndices = [];
                    renderVerhoerStandaloneUI();
                }, 520);
            }
        });

        wrapFn('vhSwapWithOppSkt', (handIdx, trioIdx, cardIdx) => {
            if (!vhState.isRunning || vhState.turn !== 'player') return false;
            if (vhState.phase === 'draw') {
                showSonnerToast('Schritt 1: Ziehe zuerst eine 6. Karte (Stapel oder M₁), bevor du tauscht!', 'warn');
                return false;
            }
            if (vhState.sktMeldedThisTurn) {
                showSonnerToast('Du hast in diesem Zug bereits ein SKT abgelegt – Kartentausch erst im nächsten Zug.', 'warn');
                return false;
            }
            if (vhState.sktSwappedThisTurn) {
                showSonnerToast('Pro Zug ist maximal 1 Kartentausch im Gegner-SKT erlaubt.', 'warn');
                return false;
            }
            const handCard = vhState.playerHand[handIdx];
            if (!handCard || !vhState.aiTrios[trioIdx]?.[cardIdx]) return false;
            if (typeof vhIsValidOppSktSwap === 'function' && !vhIsValidOppSktSwap(handCard, trioIdx, cardIdx)) {
                const reasons = typeof vhGetOppSktSwapConflictReasons === 'function'
                    ? vhGetOppSktSwapConflictReasons(handCard, trioIdx, cardIdx)
                    : [];
                triggerInvalidShake(`vh-opp-skt-${trioIdx}-${cardIdx}`);
                triggerInvalidShake(`vh-card-${handIdx}`);
                showSonnerToast(
                    reasons.length > 0
                        ? `Ungültiger Tausch! Das Gegner-SKT hätte Dopplungen bei: ${reasons.join(', ')}.`
                        : 'Ungültiger Tausch! Das Gegner-SKT muss paarweise verschieden bleiben.',
                    'warn'
                );
                return false;
            }
            vhState.selectedIdx = null;
            vhState.sktDraftIndices = [];
            if (typeof playSound === 'function') playSound('flip');
            if (window.BlinkHaptics) {
                const targetEl = document.getElementById(`vh-opp-skt-${trioIdx}-${cardIdx}`);
                if (targetEl) window.BlinkHaptics.burst(targetEl, 'amber', 16);
            }
            vhNetDispatchAction({ kind: 'SWAP_OPP_SKT', handIdx, trioIdx, cardIdx });
            return true;
        });

        wrapFn('vhCallCluster', () => {
            if (!vhState.isRunning) return;
            const winCluster = findValidCluster5FromPool(vhState.playerHand.filter(Boolean), vhState.playerTrios);
            if (!winCluster) {
                showSonnerToast('Noch kein vollständiges Cluster vorhanden!', 'warn');
                return;
            }
            vhNetDispatchAction({ kind: 'CALL_CLUSTER' });
        });

        if (typeof window.renderVerhoerStandaloneUI === 'function' && !window.renderVerhoerStandaloneUI.__vhNetPost) {
            const origRender = window.renderVerhoerStandaloneUI;
            const wrappedRender = function () {
                compactVerhoerHandIfNeeded();
                origRender();
                postRenderVerhoerOnline();
            };
            wrappedRender.__vhNetPost = true;
            window.renderVerhoerStandaloneUI = wrappedRender;
        }
    }

    const vhTurnAlert = {
        wasMyTurn: false,
        wasDefenderPick: false,
        hideTimer: null
    };

    function playVerhoerTurnChime(kind = 'turn') {
        const soundChk = document.getElementById('chk-sound-enabled');
        if (soundChk && !soundChk.checked) return;
        const volEl = document.getElementById('range-sound-volume');
        const vol = Math.max(0.08, Math.min(1, (volEl ? parseFloat(volEl.value) : 25) / 100));

        try {
            const ctx = typeof getAudioContext === 'function' ? getAudioContext() : null;
            if (!ctx) {
                if (typeof playSound === 'function') playSound('flip');
                return;
            }
            if (ctx.state === 'suspended') ctx.resume();

            const now = ctx.currentTime;
            const master = ctx.createGain();
            master.gain.setValueAtTime(0.85 * vol, now);
            master.connect(ctx.destination);

            const padFilter = ctx.createBiquadFilter();
            padFilter.type = 'lowpass';
            padFilter.frequency.setValueAtTime(520, now);
            padFilter.connect(master);

            const padFreqs = kind === 'interrogation' ? [87.31, 130.81, 220.0] : [110.0, 164.81, 220.0];
            padFreqs.forEach((f, idx) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = idx === 0 ? 'sawtooth' : 'triangle';
                osc.frequency.setValueAtTime(f, now);
                osc.detune.setValueAtTime(idx === 1 ? 4 : (idx === 2 ? -3 : 0), now);
                g.gain.setValueAtTime(0.0001, now);
                g.gain.linearRampToValueAtTime((idx === 0 ? 0.055 : 0.045), now + 0.16);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 1.38);
                osc.connect(g);
                g.connect(padFilter);
                osc.start(now);
                osc.stop(now + 1.42);
            });

            const arpNotes = kind === 'interrogation'
                ? [493.88, 659.25, 523.25, 659.25, 587.33, 659.25]
                : [440.0, 659.25, 493.88, 659.25, 523.25];
            const stepSec = kind === 'interrogation' ? 0.105 : 0.122;

            const triggerPianoNote = (freq, startAt, level, dur) => {
                const oscMain = ctx.createOscillator();
                const oscHarm = ctx.createOscillator();
                const gMain = ctx.createGain();
                const gHarm = ctx.createGain();

                oscMain.type = 'triangle';
                oscMain.frequency.setValueAtTime(freq, startAt);
                oscHarm.type = 'sine';
                oscHarm.frequency.setValueAtTime(freq * 2, startAt);

                gMain.gain.setValueAtTime(0.0001, startAt);
                gMain.gain.linearRampToValueAtTime(level, startAt + 0.011);
                gMain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);

                gHarm.gain.setValueAtTime(0.0001, startAt);
                gHarm.gain.linearRampToValueAtTime(level * 0.24, startAt + 0.008);
                gHarm.gain.exponentialRampToValueAtTime(0.0001, startAt + dur * 0.52);

                oscMain.connect(gMain);
                oscHarm.connect(gHarm);
                gMain.connect(master);
                gHarm.connect(master);

                oscMain.start(startAt);
                oscHarm.start(startAt);
                oscMain.stop(startAt + dur + 0.03);
                oscHarm.stop(startAt + dur + 0.03);
            };

            arpNotes.forEach((freq, i) => {
                const t = now + i * stepSec;
                const isLast = i === arpNotes.length - 1;
                triggerPianoNote(freq, t, isLast ? 0.20 : 0.16, isLast ? 0.92 : 0.56);
                triggerPianoNote(freq, t + 0.24, 0.038, 0.50);
            });
        } catch (e) {
            if (typeof playSound === 'function') playSound('flip');
        }
    }

    function showVerhoerTurnPopup(title, subtitle, kind = 'turn') {
        const view = document.getElementById('game-view-verhoer');
        const page = document.getElementById('page-game');
        if (!view || view.classList.contains('hidden') || !page || page.classList.contains('hidden')) return;

        const toast = document.getElementById('vh-turn-toast');
        const titleEl = document.getElementById('vh-turn-toast-title');
        const subEl = document.getElementById('vh-turn-toast-sub');
        const dotEl = document.getElementById('vh-turn-toast-dot');
        if (!toast) return;

        if (titleEl) titleEl.textContent = title;
        if (subEl) subEl.textContent = subtitle;
        if (dotEl) {
            dotEl.className = `w-2.5 h-2.5 rounded-full shrink-0 animate-pulse ${kind === 'interrogation' ? 'bg-amber-400' : 'bg-cyan-400'}`;
        }
        toast.classList.toggle('is-interrogation', kind === 'interrogation');
        toast.classList.remove('is-visible');
        void toast.offsetWidth;
        toast.classList.add('is-visible');

        playVerhoerTurnChime(kind);
        if (window.BlinkHaptics && typeof window.BlinkHaptics.vibrate === 'function') {
            window.BlinkHaptics.vibrate(kind === 'interrogation' ? [22, 35, 22] : [16, 28, 16]);
        }

        if (vhTurnAlert.hideTimer) clearTimeout(vhTurnAlert.hideTimer);
        vhTurnAlert.hideTimer = setTimeout(() => {
            toast.classList.remove('is-visible');
        }, 2400);
    }

    function replaceBotTextInTree(rootEl, oppName) {
        if (!rootEl || !oppName) return;
        const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
            if (!/bot/i.test(node.nodeValue)) continue;
            node.nodeValue = node.nodeValue
                .replace(/\bdes\s+Taktik-Bots\b/gi, `von ${oppName}`)
                .replace(/\bvom\s+Taktik-Bot\b/gi, `von ${oppName}`)
                .replace(/\bbeim\s+Taktik-Bot\b/gi, `bei ${oppName}`)
                .replace(/\bzum\s+Taktik-Bot\b/gi, `zu ${oppName}`)
                .replace(/\b(?:den|dem|der)\s+Taktik-Bot\b/gi, oppName)
                .replace(/\bTaktik-Bot\b/gi, oppName)
                .replace(/\bdes\s+Bots\b/gi, `von ${oppName}`)
                .replace(/\bvom\s+Bot\b/gi, `von ${oppName}`)
                .replace(/\bbeim\s+Bot\b/gi, `bei ${oppName}`)
                .replace(/\bzum\s+Bot\b/gi, `zu ${oppName}`)
                .replace(/\b(?:den|dem|der)\s+Bot\b/gi, oppName)
                .replace(/\bBots\b/g, `${oppName}s`)
                .replace(/\bBot\b/g, oppName);
        }
    }

    function updateVerhoerTurnFeedback(oppName) {
        const handBox = document.getElementById('vh-player-hand-box');
        const handHint = document.getElementById('vh-hand-hint');
        const isDefenderPick = Boolean(vhNet.active && vhState.isRunning && vhState.phase === 'interrogation' && vhNet.viewMeta.intStep === 'defender_pick');
        const isMyDrawTurn = Boolean(vhState.isRunning && vhState.turn === 'player' && vhState.phase === 'draw');
        const isMyTurnNow = Boolean(vhState.isRunning && (vhState.turn === 'player' || isDefenderPick) && vhState.phase !== 'ended');

        if (handBox) {
            handBox.classList.toggle('vh-my-turn-glow', isMyTurnNow && vhState.phase !== 'interrogation');
            handBox.classList.toggle('vh-int-hand-focus', vhState.isRunning && vhState.phase === 'interrogation');
        }
        if (handHint && vhState.isRunning && vhState.phase === 'interrogation') {
            handHint.textContent = 'Deine Handkarten zum Vergleichen sichtbar';
        }

        if (!vhState.isRunning) {
            vhTurnAlert.wasMyTurn = false;
            vhTurnAlert.wasDefenderPick = false;
            const toast = document.getElementById('vh-turn-toast');
            if (toast) toast.classList.remove('is-visible');
            return;
        }

        if (isMyDrawTurn && !vhTurnAlert.wasMyTurn) {
            showVerhoerTurnPopup('Du bist dran!', 'Ziehe vom Nachziehstapel oder rufe M₁ zurück', 'turn');
        } else if (isDefenderPick && !vhTurnAlert.wasDefenderPick) {
            const demandLbl = vhNet.viewMeta.intDemand?.label || 'eine Eigenschaft';
            showVerhoerTurnPopup('Verhör · Du bist gefragt!', `${oppName} fordert ${demandLbl}`, 'interrogation');
        }

        vhTurnAlert.wasMyTurn = vhState.turn === 'player';
        vhTurnAlert.wasDefenderPick = isDefenderPick;
    }

    function compactVerhoerHandIfNeeded() {
        if (typeof vhState === 'undefined' || !Array.isArray(vhState.playerHand)) return;
        if (!vhState.playerHand.some(c => !c)) return;
        const idxMap = new Map();
        const compacted = [];
        vhState.playerHand.forEach((c, oldIdx) => {
            if (c) {
                idxMap.set(oldIdx, compacted.length);
                compacted.push(c);
            }
        });
        vhState.playerHand = compacted;
        if (vhState.selectedIdx !== null) {
            vhState.selectedIdx = idxMap.has(vhState.selectedIdx) ? idxMap.get(vhState.selectedIdx) : null;
        }
        if (Array.isArray(vhState.sktDraftIndices) && vhState.sktDraftIndices.length > 0) {
            vhState.sktDraftIndices = vhState.sktDraftIndices
                .map(oldIdx => (idxMap.has(oldIdx) ? idxMap.get(oldIdx) : -1))
                .filter(i => i !== -1);
        }
        if ('lastClearedSlot' in vhState) vhState.lastClearedSlot = null;
    }

    function applyVerhoerNeutralClusterBtnAndHandRow() {
        const handEl = document.getElementById('vh-player-hand');
        if (handEl) {
            handEl.classList.add('vh-hand-compact-row');
            handEl.classList.remove('grid', 'grid-cols-3', 'sm:grid-cols-6', 'gap-2');
        }
        const deckBtn = document.getElementById('vh-deck-btn');
        if (deckBtn && typeof vhState !== 'undefined') {
            deckBtn.disabled = !(vhState.isRunning && vhState.turn === 'player' && vhState.phase === 'draw');
        }
        const intPanel = document.getElementById('vh-interrogation-panel');
        if (intPanel && typeof vhState !== 'undefined') {
            intPanel.classList.toggle('hidden', !(vhState.isRunning && vhState.phase === 'interrogation'));
        }
        const tagClu = document.getElementById('vh-btn-cluster-tag');
        if (tagClu) {
            tagClu.textContent = '';
            tagClu.classList.add('hidden');
        }
        const btnClu = document.getElementById('vh-btn-cluster');
        if (btnClu) {
            const active = typeof vhState !== 'undefined' && Boolean(vhState.isRunning);
            btnClu.disabled = !active;
            btnClu.className = active
                ? 'vh-cluster-cta-btn px-5 py-2.5 rounded-full font-extrabold text-xs sm:text-sm tracking-wide transition inline-flex items-center gap-2 cursor-pointer'
                : 'vh-cluster-cta-btn is-idle px-5 py-2.5 rounded-full font-extrabold text-xs sm:text-sm tracking-wide transition inline-flex items-center gap-2 opacity-50 cursor-default';
        }
    }

    function postRenderVerhoerOnline() {
        applyVerhoerNeutralClusterBtnAndHandRow();
        document.querySelectorAll('#vh-player-hand .vh-card-under-review').forEach(el => {
            el.classList.remove('vh-card-under-review');
        });
        const oppLabelEl = document.getElementById('vh-opp-name-label') || document.querySelector('#game-view-verhoer .xl\\:col-span-6 .text-xs.font-bold.text-white');
        const oppIconWrap = document.getElementById('vh-opp-avatar-slot') || (oppLabelEl ? oppLabelEl.closest('.flex.items-center.gap-2\\.5')?.firstElementChild : null);
        const botBarName = document.getElementById('vh-bar-bot-name') || document.getElementById('vh-bar-bot-lbl')?.previousElementSibling;
        const botSktOwner = document.getElementById('vh-bot-skt-owner');
        const flowOppLabel = document.getElementById('vh-flow-opp-label');
        const lobbyDesc = document.getElementById('vh-lobby-desc');
        const xrayBtn = document.getElementById('vh-btn-xray');
        const xrayBody = document.getElementById('vh-xray-body');
        const botBarLbl = document.getElementById('vh-bar-bot-lbl');
        const botBar = document.getElementById('vh-bar-bot');

        if (oppIconWrap && !oppIconWrap.dataset.botSvg) oppIconWrap.dataset.botSvg = oppIconWrap.innerHTML;
        if (lobbyDesc && !lobbyDesc.dataset.botHtml) lobbyDesc.dataset.botHtml = lobbyDesc.innerHTML;

        if (!vhNet.active) {
            if (oppLabelEl) oppLabelEl.textContent = 'Taktik-Bot';
            if (oppIconWrap && oppIconWrap.dataset.botSvg) oppIconWrap.innerHTML = oppIconWrap.dataset.botSvg;
            if (botBarName) botBarName.textContent = 'Bot';
            if (botSktOwner) botSktOwner.textContent = 'Bot';
            if (flowOppLabel) flowOppLabel.textContent = 'Bot';
            if (lobbyDesc && lobbyDesc.dataset.botHtml) lobbyDesc.innerHTML = lobbyDesc.dataset.botHtml;
            if (xrayBtn) xrayBtn.classList.remove('hidden');
            renderVerhoerH2HUI('');
            updateVerhoerTurnFeedback('Taktik-Bot');
            return;
        }

        const oppName = vhNet.connected ? (vhNet.oppName || 'Online-Gegner') : 'Gegner';
        const oppDisplay = vhNet.connected ? oppName : 'Warte auf Gegner...';

        if (oppLabelEl) oppLabelEl.textContent = oppDisplay;
        if (oppIconWrap) {
            if (vhNet.connected) oppIconWrap.innerHTML = renderAvatarSafe(vhNet.oppProfile, 28);
            else if (oppIconWrap.dataset.botSvg) oppIconWrap.innerHTML = oppIconWrap.dataset.botSvg;
        }
        if (botBarName) botBarName.textContent = oppName;
        if (botSktOwner) botSktOwner.textContent = oppName;
        if (flowOppLabel) flowOppLabel.textContent = oppName.slice(0, 12);
        if (lobbyDesc) {
            const descKey = `${vhNet.connected ? 1 : 0}|${oppName}|${vhNet.roomCode}`;
            if (lobbyDesc.dataset.vhOnlineKey !== descKey) {
                lobbyDesc.dataset.vhOnlineKey = descKey;
                lobbyDesc.innerHTML = vhNet.connected
                    ? `Online-Duell gegen <strong class="text-white">${escHtml(oppName)}</strong> im <strong>$\\mathbb{F}_5^3$ (125 Karten)</strong> — sammle als Erster ein vollständiges <strong>Cluster</strong> aus Hand und SKTs.`
                    : `Raum <strong class="text-cyan-300 mono">${escHtml(vhNet.roomCode)}</strong> ist offen — warte auf deinen Online-Gegner im <strong>$\\mathbb{F}_5^3$</strong>.`;
                if (typeof safeRenderMathJax === 'function') safeRenderMathJax(lobbyDesc);
            }
        }
        if (xrayBtn) xrayBtn.classList.add('hidden');
        if (xrayBody) xrayBody.classList.add('hidden');

        if (botBarLbl) botBarLbl.textContent = `${vhState.aiTrios.length} SKT`;
        if (botBar) botBar.style.width = `${Math.min(100, vhState.aiTrios.length * 45)}%`;

        const bannerTxt = document.getElementById('vh-banner-text');
        if (bannerTxt) {
            if (!vhState.isRunning && vhState.phase === 'idle') {
                bannerTxt.textContent = vhNet.connected
                    ? (vhNet.role === 'host'
                        ? `Verbunden mit ${oppName} — klicke auf „Spielen“, um zu starten.`
                        : `Verbunden mit ${oppName} — warte auf den Spielstart...`)
                    : `Online-Raum ${vhNet.roomCode} offen — warte auf Gegner...`;
            } else if (vhState.isRunning) {
                if (vhState.phase === 'interrogation') {
                    if (vhNet.viewMeta.intStep === 'defender_pick') {
                        bannerTxt.textContent = `${oppName} fordert ${vhNet.viewMeta.intDemand?.label || 'eine Eigenschaft'} — wähle deine Karte!`;
                    } else if (vhNet.viewMeta.intStep === 'wait_decision') {
                        const cTxt = vhState.pendingCard ? ` (${vhState.pendingCard.join(',')})` : '';
                        bannerTxt.textContent = `${oppName} prüft deine Karte${cTxt} — Übernehmen oder Abwurf auf M₁?`;
                    } else if (vhNet.viewMeta.intStep === 'wait_no_match') {
                        bannerTxt.textContent = `Keine passende Karte bei dir — Zug wechselt gleich...`;
                    } else if (vhNet.viewMeta.intStep === 'wait_attacker') {
                        bannerTxt.textContent = `${oppName} führt gerade ein Verhör gegen dich aus...`;
                    } else if (vhNet.viewMeta.intStep === 'wait_defender') {
                        bannerTxt.textContent = `Warte darauf, welche passende Karte ${oppName} vorzeigt...`;
                    }
                } else if (vhState.turn === 'ai') {
                    bannerTxt.textContent = `${oppName} ist am Zug...`;
                }
            }
            replaceBotTextInTree(bannerTxt, oppName);
        }

        const intPanel = document.getElementById('vh-interrogation-panel');
        const intTitle = document.getElementById('vh-int-title');
        const intBadge = document.getElementById('vh-int-badge');
        const intBody = document.getElementById('vh-int-body');
        if (intPanel && intBody && vhState.phase === 'interrogation' && vhState.isRunning) {
            const step = vhNet.viewMeta.intStep;
            const isStrict = vhState.intType === 'strict';
            const modeLabel = isStrict ? 'Verschärftes Verhör' : 'Standard-Verhör';
            intPanel.classList.toggle('is-strict', isStrict);

            if (step === 'wait_attacker') {
                if (intTitle) intTitle.textContent = modeLabel;
                if (intBadge) intBadge.textContent = oppName;
                intBody.innerHTML = `<div class="vh-int-wait"><span class="vh-int-dot animate-pulse"></span><span><strong class="text-white">${escHtml(oppName)}</strong> wählt eine Ausprägung…</span></div>`;
            } else if (step === 'wait_decision') {
                const c = vhState.pendingCard;
                if (intTitle) intTitle.textContent = modeLabel;
                if (intBadge) intBadge.textContent = `${oppName} entscheidet`;
                if (c) {
                    const [x, y, z] = c;
                    intBody.innerHTML = `
                        <div class="vh-int-decide">
                            <div class="vh-int-decide-meta">
                                <div class="vh-int-preview-card card-63-88">
                                    ${renderLargePlayingCardInner(c, true)}
                                </div>
                                <div class="min-w-0 space-y-0.5">
                                    <div class="text-xs sm:text-sm font-bold text-white truncate">${PALETTE_X[x].count}× ${PALETTE_Y[y].name} ${PALETTE_Z[z].name}</div>
                                    <div class="text-[11px] mono text-slate-400">(${x}, ${y}, ${z})</div>
                                    <p class="vh-int-lead pt-0.5"><strong>${escHtml(oppName)}</strong> entscheidet über Aufnahme oder Abwurf auf M₁…</p>
                                </div>
                            </div>
                        </div>
                    `;
                } else {
                    intBody.innerHTML = `<div class="vh-int-wait"><span class="vh-int-dot animate-pulse"></span><span><strong class="text-white">${escHtml(oppName)}</strong> entscheidet über deine Karte…</span></div>`;
                }
                if (typeof vhNet.viewMeta.pendingIdx === 'number') {
                    const reviewedEl = document.getElementById(`vh-card-${vhNet.viewMeta.pendingIdx}`);
                    if (reviewedEl) reviewedEl.classList.add('vh-card-under-review');
                }
            } else if (step === 'wait_no_match') {
                if (intTitle) intTitle.textContent = modeLabel;
                if (intBadge) intBadge.textContent = 'Kein Treffer';
                intBody.innerHTML = `<div class="vh-int-wait"><span>Keine passende Karte für <strong class="text-white">${escHtml(vhNet.viewMeta.intDemand?.label || '')}</strong> — Zug wechselt…</span></div>`;
            } else if (step === 'wait_defender') {
                if (intTitle) intTitle.textContent = 'Standard-Verhör';
                if (intBadge) intBadge.textContent = `Warte auf ${oppName}`;
                intBody.innerHTML = `<div class="vh-int-wait"><span class="vh-int-dot animate-pulse"></span><span><strong class="text-white">${escHtml(oppName)}</strong> wählt eine passende Karte zum Vorzeigen…</span></div>`;
            } else if (step === 'defender_pick') {
                if (intTitle) intTitle.textContent = 'Standard-Verhör';
                if (intBadge) intBadge.textContent = 'Karte zeigen';
                const choices = (vhNet.viewMeta.intMatchIndices || []).map(slotIdx => {
                    const card = vhState.playerHand[slotIdx];
                    if (!card) return '';
                    return `
                        <button type="button" onclick="window.BlinkMultiplayer.vhDefenderPick(${slotIdx})" class="vh-int-card-choice card-63-88">
                            ${renderLargePlayingCardInner(card, true)}
                        </button>
                    `;
                }).join('');
                intBody.innerHTML = `
                    <p class="vh-int-lead"><strong>${escHtml(oppName)}</strong> fordert <strong>${escHtml(vhNet.viewMeta.intDemand?.label || '')}</strong> — wähle eine Karte:</p>
                    <div class="vh-int-card-row">${choices}</div>
                `;
            } else if (step === 'wait_strict_pick') {
                const matchList = vhNet.viewMeta.intMatchIndices || [];
                if (intTitle) intTitle.textContent = 'Verschärftes Verhör';
                if (intBadge) intBadge.textContent = `${matchList.length} gezeigt`;
                intBody.innerHTML = `<div class="vh-int-wait"><span class="vh-int-dot animate-pulse"></span><span><strong class="text-white">${escHtml(oppName)}</strong> sieht deine ${matchList.length} passenden Karten und wählt aus…</span></div>`;
                matchList.forEach(slotIdx => {
                    const el = document.getElementById(`vh-card-${slotIdx}`);
                    if (el) el.classList.add('vh-card-under-review');
                });
            }
            replaceBotTextInTree(intPanel, oppName);
        }

        replaceBotTextInTree(document.getElementById('vh-bot-trios'), oppName);

        if (vhState.phase === 'ended' && vhState.winInfo) {
            const et = document.getElementById('vh-end-title');
            const ed = document.getElementById('vh-end-desc');
            if (et) et.textContent = vhState.winInfo.didWin ? 'Perfektes Cluster!' : `${vhState.winInfo.winnerName || oppName} gewinnt!`;
            if (ed) ed.textContent = vhState.winInfo.didWin
                ? `Du hast ${oppName} im Online-Verhör besiegt.`
                : `${oppName} hat zuerst ein vollständiges Cluster gebildet.`;
        }

        renderVerhoerH2HUI(oppName);
        updateVerhoerTurnFeedback(oppName);
    }

    function renderVerhoerH2HUI(oppName) {
        const pill = document.getElementById('vh-h2h-pill');
        const endBanner = document.getElementById('vh-end-h2h-banner');
        const show = Boolean(vhNet.active && vhNet.connected);

        if (pill) pill.classList.toggle('hidden', !show);
        if (endBanner) endBanner.classList.toggle('hidden', !(show && vhState.phase === 'ended'));
        if (!show) return;

        const sc = vhNet.seriesScore || { host: 0, guest: 0 };
        const isGuest = vhNet.role === 'guest';
        const myWins = isGuest ? (sc.guest || 0) : (sc.host || 0);
        const oppWins = isGuest ? (sc.host || 0) : (sc.guest || 0);

        if (pill) {
            pill.innerHTML = `
                <span class="text-[9.5px] uppercase tracking-wider text-slate-400 mono">H2H</span>
                <span class="text-xs sm:text-sm font-extrabold mono text-cyan-300">${myWins}</span>
                <span class="text-[11px] text-slate-500 font-bold">:</span>
                <span class="text-xs sm:text-sm font-extrabold mono text-rose-400">${oppWins}</span>
                <button type="button" onclick="window.BlinkMultiplayer.vhResetH2H()" title="Serie auf 0 : 0 zurücksetzen"
                    class="ml-0.5 w-4 h-4 rounded-full bg-white/[0.06] hover:bg-white/[0.18] text-[9.5px] text-slate-300 flex items-center justify-center transition">↺</button>
            `;
        }

        if (endBanner && vhState.phase === 'ended' && typeof buildH2HBannerHTML === 'function') {
            endBanner.innerHTML = buildH2HBannerHTML(getMyNameSafe(), oppName || 'Gegner', myWins, oppWins, 'window.BlinkMultiplayer.vhResetH2H()');
        }
    }

    function resetVerhoerSeriesScore() {
        vhNet.seriesScore = { host: 0, guest: 0 };
        if (vhNet.connected) vhNetSend({ type: 'VH_H2H_RESET' });
        if (typeof playSound === 'function') playSound('tick');
        if (typeof renderVerhoerStandaloneUI === 'function') renderVerhoerStandaloneUI();
        if (typeof showSonnerToast === 'function') showSonnerToast('Verhör Head-to-Head auf 0 : 0 zurückgesetzt.', 'neutral');
    }

    // ------------------------------------------------------------------------
    // 4. GRUPPEN-MODUS (DAILY CHALLENGE & BLINK-SUDOKU · 2–30+ SPIELER)
    // ------------------------------------------------------------------------
    const crState = {
        active: false,
        mode: 'daily', // 'daily' | 'sudoku'
        role: null,    // 'host' | 'guest'
        roomCode: '',
        peer: null,
        hostConn: null,
        guestConns: new Map(),
        players: new Map(),
        leaderboard: [],
        phase: 'idle', // 'idle' | 'lobby' | 'playing' | 'results'
        roundNum: 0,
        hostPlays: true,
        maxPlayers: 2,
        timeLimitSec: 180,
        dailyVariant: 'random',
        sudokuEmptyCount: 10,
        sudokuDiffName: 'Leicht',
        roundStartAt: 0,
        timerHandle: null,
        broadcastTimer: null,
        myHintsUsed: 0,
        myFinished: false,
        myFinishSec: null,
        lastSentSig: '',
        resultsReason: ''
    };

    function computeKahootScore(p, mode) {
        if (mode === 'daily') {
            let pts = (p.progress || 0) * 200;
            if (p.finished) {
                pts += 500;
                const sec = p.finishSec || 999;
                pts += Math.max(0, Math.round(600 * Math.exp(-sec / 120)));
            }
            pts -= (p.mistakes || 0) * 35;
            pts -= (p.hints || 0) * 80;
            return Math.max(0, Math.round(pts));
        } else {
            let pts = (p.progress || 0) * 80 + (p.linesDone || 0) * 50;
            if (p.finished) {
                pts += 600;
                const sec = p.finishSec || 999;
                pts += Math.max(0, Math.round(700 * Math.exp(-sec / 180)));
            }
            pts -= (p.hints || 0) * 100;
            return Math.max(0, Math.round(pts));
        }
    }

    function buildSortedLeaderboard() {
        const arr = Array.from(crState.players.values()).map(p => ({
            ...p,
            score: computeKahootScore(p, crState.mode)
        }));
        arr.sort((a, b) => {
            if (a.finished !== b.finished) return a.finished ? -1 : 1;
            if (b.score !== a.score) return b.score - a.score;
            if (b.progress !== a.progress) return b.progress - a.progress;
            return (a.finishSec || 99999) - (b.finishSec || 99999);
        });
        return arr;
    }

    function crHostBroadcast(payload) {
        crState.guestConns.forEach(conn => {
            if (conn && conn.open) {
                try { conn.send(payload); } catch (e) { }
            }
        });
    }

    function crHostScheduleLeaderboardBroadcast(immediate = false) {
        if (crState.role !== 'host') return;
        const doSend = () => {
            crState.broadcastTimer = null;
            crState.leaderboard = buildSortedLeaderboard();
            const remainingSec = crGetRemainingSeconds();
            crHostBroadcast({
                type: 'CR_LEADERBOARD',
                phase: crState.phase,
                leaderboard: crState.leaderboard,
                remainingSec
            });
            updateClassroomLiveBars();
            updateGlobalOnlineButton();
            if (klState.active && klState.role === 'teacher' && klState.activeRaceCode) {
                renderKursLobbyUI();
            }

            if (crState.phase === 'playing' && crState.leaderboard.length > 0) {
                const activePlayers = crState.leaderboard.filter(p => p.online);
                if (activePlayers.length > 0 && activePlayers.every(p => p.finished)) {
                    if (crState.autoEndTimer) clearTimeout(crState.autoEndTimer);
                    crState.autoEndTimer = setTimeout(() => {
                        crState.autoEndTimer = null;
                        if (crState.phase === 'playing') crHostEndRound('Alle Teilnehmenden sind fertig!');
                    }, 900);
                }
            }
        };

        if (immediate) {
            if (crState.broadcastTimer) clearTimeout(crState.broadcastTimer);
            doSend();
        } else if (!crState.broadcastTimer) {
            crState.broadcastTimer = setTimeout(doSend, 280);
        }
    }

    function crGetRemainingSeconds() {
        if (crState.phase !== 'playing' || !crState.timeLimitSec || !crState.roundStartAt) return null;
        const elapsed = (performance.now() - crState.roundStartAt) / 1000;
        return Math.max(0, Math.ceil(crState.timeLimitSec - elapsed));
    }

    function crStartClockTicker() {
        if (crState.timerHandle) clearInterval(crState.timerHandle);
        crState.timerHandle = setInterval(() => {
            if (crState.phase !== 'playing') return;
            updateClassroomLiveBars();
            if (crState.role === 'host' && crState.timeLimitSec > 0) {
                const rem = crGetRemainingSeconds();
                if (rem !== null && rem <= 0) {
                    crHostEndRound('Die Zeit ist abgelaufen!');
                }
            }
        }, 500);
    }

    function crLeaveRoom(silent = false) {
        if (crState.timerHandle) { clearInterval(crState.timerHandle); crState.timerHandle = null; }
        if (crState.broadcastTimer) { clearTimeout(crState.broadcastTimer); crState.broadcastTimer = null; }
        if (crState.joinTimer) { clearTimeout(crState.joinTimer); crState.joinTimer = null; }
        if (crState.autoEndTimer) { clearTimeout(crState.autoEndTimer); crState.autoEndTimer = null; }
        if (crState.countdownTimer) { clearTimeout(crState.countdownTimer); crState.countdownTimer = null; }
        const cdOv = document.getElementById('cr-countdown-overlay');
        if (cdOv) cdOv.classList.add('hidden');
        window.__CR_LOCK_CLOSE = false;
        if (crState.role === 'host') {
            crHostBroadcast({ type: 'CR_CLOSED' });
            crState.guestConns.forEach(c => { try { c.close(); } catch (e) { } });
        } else if (crState.hostConn) {
            try { crState.hostConn.close(); } catch (e) { }
        }
        if (crState.peer) { try { crState.peer.destroy(); } catch (e) { } }

        crState.active = false;
        crState.role = null;
        crState.roomCode = '';
        crState.peer = null;
        crState.hostConn = null;
        crState.guestConns.clear();
        crState.players.clear();
        crState.leaderboard = [];
        crState.phase = 'idle';
        crState.roundStartAt = 0;
        crState.myHintsUsed = 0;
        crState.myFinished = false;
        crState.myFinishSec = null;
        crState.lastSentSig = '';

        updateClassroomLiveBars();
        updateGlobalOnlineButton();
        if (!silent && typeof showSonnerToast === 'function') {
            showSonnerToast('Raum verlassen.', 'neutral');
        }
    }

    function crCreateRoom(mode, stayInHub = false, forcedCode = null, silentToast = false, maxPlayers = 2) {
        if (typeof Peer === 'undefined') {
            showSonnerToast('Online-Transport nicht verfügbar (Internetverbindung nötig).', 'warn');
            return;
        }
        const targetMode = mode === 'sudoku' ? 'sudoku' : 'daily';
        closeAllOtherSessionsExcept(targetMode);
        crLeaveRoom(true);
        if (!stayInHub && typeof setGameSubTab === 'function' && typeof labState !== 'undefined' && labState.activeGameTab !== targetMode) {
            setGameSubTab(targetMode);
        }

        const code = (typeof forcedCode === 'string' && forcedCode.trim().length >= 4)
            ? forcedCode.trim().toUpperCase()
            : genRoomCode(4);
        crState.active = true;
        crState.mode = targetMode;
        crState.role = 'host';
        crState.roomCode = code;
        crState.phase = 'lobby';
        crState.roundNum = 0;
        crState.maxPlayers = Math.max(2, parseInt(maxPlayers, 10) || 2);
        if (crState.maxPlayers <= 2) crState.hostPlays = true;
        crState.players.clear();

        if (crState.hostPlays) {
            crState.players.set('__host__', {
                id: '__host__',
                name: getMyNameSafe(),
                profile: getMyProfileSafe(),
                progress: 0, total: 0, linesDone: 0,
                mistakes: 0, hints: 0,
                finished: false, finishSec: null,
                online: true, isHost: true
            });
        }
        crState.leaderboard = buildSortedLeaderboard();

        const peer = new Peer(CR_PREFIX + code);
        crState.peer = peer;

        peer.on('open', () => {
            if (!silentToast) showSonnerToast(`Raum ${code} geöffnet! QR-Code jetzt scanbar.`, 'success');
            updateClassroomLiveBars();
            updateGlobalOnlineButton();
            if (klState.active && klState.role === 'teacher' && klState.activeRaceCode) {
                renderKursLobbyUI();
            }
        });

        peer.on('connection', (conn) => {
            const pid = conn.peer || ('g-' + Math.random().toString(36).slice(2, 8));
            crState.guestConns.set(pid, conn);

            conn.on('data', (msg) => crHostHandleGuestMsg(pid, conn, msg));
            conn.on('close', () => {
                crState.guestConns.delete(pid);
                const p = crState.players.get(pid);
                if (p) {
                    if (crState.phase === 'lobby') crState.players.delete(pid);
                    else p.online = false;
                    crHostScheduleLeaderboardBroadcast(false);
                }
            });
        });

        peer.on('error', (err) => {
            showSonnerToast(`Online-Fehler: ${err.type || 'Verbindung fehlgeschlagen'}`, 'warn');
            crLeaveRoom(true);
        });

        updateClassroomLiveBars();
        updateGlobalOnlineButton();
    }

    function crJoinRoom(mode, forcedCode = null) {
        if (typeof Peer === 'undefined') {
            showSonnerToast('Online-Transport nicht verfügbar (Internetverbindung nötig).', 'warn');
            return;
        }
        const inp = document.getElementById('mp-hub-join-input');
        const code = (forcedCode || (inp ? inp.value : '')).trim().toUpperCase();
        if (code.length < 4) {
            showSonnerToast('Bitte gib den 4-stelligen Raum-Code ein.', 'warn');
            return;
        }
        const targetMode = mode === 'sudoku' ? 'sudoku' : 'daily';
        closeAllOtherSessionsExcept(targetMode);
        crLeaveRoom(true);

        crState.active = true;
        crState.mode = targetMode;
        crState.role = 'guest';
        crState.roomCode = code;
        crState.phase = 'lobby';
        updateGlobalOnlineButton();

        const peer = new Peer();
        crState.peer = peer;

        crState.joinTimer = setTimeout(() => {
            crState.joinTimer = null;
            if (crState.active && crState.role === 'guest' && (!crState.hostConn || !crState.hostConn.open)) {
                showSonnerToast(`Raum ${code} nicht erreichbar.`, 'warn');
                crLeaveRoom(true);
            }
        }, 10000);

        peer.on('open', () => {
            const conn = peer.connect(CR_PREFIX + code, { reliable: true });
            crState.hostConn = conn;
            conn.on('open', () => {
                if (crState.joinTimer) { clearTimeout(crState.joinTimer); crState.joinTimer = null; }
                if (typeof playSound === 'function') playSound('win');
                conn.send({ type: 'CR_JOIN', name: getMyNameSafe(), profile: getMyProfileSafe() });
                showSonnerToast(`Raum ${code} beigetreten!`, 'success');
                updateClassroomLiveBars();
                updateGlobalOnlineButton();
            });
            conn.on('data', (msg) => crGuestHandleHostMsg(msg));
            conn.on('close', () => {
                showSonnerToast('Raum wurde vom Host beendet.', 'warn');
                crLeaveRoom(true);
            });
        });

        peer.on('error', () => {
            if (crState.joinTimer) { clearTimeout(crState.joinTimer); crState.joinTimer = null; }
            showSonnerToast(`Raum ${code} nicht gefunden.`, 'warn');
            crLeaveRoom(true);
        });
    }

    function crHostHandleGuestMsg(pid, conn, msg) {
        if (!msg || !msg.type) return;

        if (msg.type === 'CR_JOIN') {
            const limit = crState.maxPlayers || 2;
            if (!crState.players.has(pid) && crState.players.size >= limit) {
                try {
                    conn.send({
                        type: 'CR_FULL',
                        message: limit <= 2
                            ? 'Dieser 1v1-Freunde-Raum ist bereits voll (max. 2 Spieler). Für 20–30 Personen bitte die Kurs-Lobby nutzen.'
                            : 'Dieser Raum hat die maximale Teilnehmerzahl erreicht.'
                    });
                } catch (e) { }
                setTimeout(() => { try { conn.close(); } catch (e) { } }, 140);
                crState.guestConns.delete(pid);
                return;
            }
            const cleanName = (typeof msg.name === 'string' && msg.name.trim()) ? msg.name.trim().slice(0, 18) : `Gast ${crState.players.size + 1}`;
            const existing = crState.players.get(pid);
            crState.players.set(pid, {
                id: pid,
                name: cleanName,
                profile: msg.profile || null,
                progress: existing ? existing.progress : 0,
                total: existing ? existing.total : (crState.lastPuzzlePayload?.total || 0),
                linesDone: existing ? existing.linesDone : 0,
                mistakes: existing ? existing.mistakes : 0,
                hints: existing ? existing.hints : 0,
                finished: existing ? existing.finished : false,
                finishSec: existing ? existing.finishSec : null,
                online: true,
                isHost: false
            });
            conn.send({
                type: 'CR_WELCOME',
                myId: pid,
                mode: crState.mode,
                roomCode: crState.roomCode,
                maxPlayers: crState.maxPlayers || 2,
                phase: crState.phase,
                timeLimitSec: crState.timeLimitSec,
                roundNum: crState.roundNum,
                leaderboard: buildSortedLeaderboard(),
                activePuzzle: crState.phase === 'playing' ? crState.lastPuzzlePayload : null,
                remainingSec: crGetRemainingSeconds()
            });
            crHostScheduleLeaderboardBroadcast(true);
            if (crState.role === 'host' && (klState.pendingAutoStart === 'daily' || klState.pendingAutoStart === 'sudoku')) {
                klOnPairRoomConnected(crState.mode);
            }
            return;
        }

        if (msg.type === 'CR_PROFILE_UPDATE') {
            const p = crState.players.get(pid);
            if (p) {
                if (typeof msg.name === 'string' && msg.name.trim()) p.name = msg.name.trim().slice(0, 18);
                if (msg.profile) p.profile = msg.profile;
                crHostScheduleLeaderboardBroadcast(false);
            }
            return;
        }

        if (msg.type === 'CR_PROGRESS' && crState.phase === 'playing') {
            const p = crState.players.get(pid);
            if (!p) return;
            p.progress = Math.max(0, msg.progress || 0);
            if (typeof msg.total === 'number') p.total = msg.total;
            p.linesDone = Math.max(0, msg.linesDone || 0);
            p.mistakes = Math.max(0, msg.mistakes || 0);
            p.hints = Math.max(0, msg.hints || 0);
            if (msg.finished && !p.finished) {
                p.finished = true;
                p.finishSec = Math.max(0.5, msg.finishSec || ((performance.now() - crState.roundStartAt) / 1000));
            }
            crHostScheduleLeaderboardBroadcast(Boolean(msg.finished));
        }
    }

    function crGuestHandleHostMsg(msg) {
        if (!msg || !msg.type) return;

        if (msg.type === 'CR_FULL') {
            showSonnerToast(msg.message || 'Dieser 1v1-Raum ist bereits voll.', 'warn');
            crLeaveRoom(true);
            return;
        }

        if (msg.type === 'CR_WELCOME') {
            crState.myId = msg.myId;
            crState.mode = msg.mode;
            crState.maxPlayers = msg.maxPlayers || 2;
            crState.phase = msg.phase;
            crState.timeLimitSec = msg.timeLimitSec || 0;
            crState.roundNum = msg.roundNum || 0;
            crState.leaderboard = msg.leaderboard || [];
            if (msg.phase === 'playing' && msg.activePuzzle) {
                if (typeof setGameSubTab === 'function') setGameSubTab(crState.mode);
                crApplyPuzzlePayload(msg.activePuzzle, false);
                if (msg.remainingSec) {
                    crState.roundStartAt = performance.now() - ((crState.timeLimitSec - msg.remainingSec) * 1000);
                }
                crStartClockTicker();
            }
            updateClassroomLiveBars();
            updateGlobalOnlineButton();
            if (klState.active && klState.role === 'teacher' && klState.activeRaceCode) {
                renderKursLobbyUI();
            }
            return;
        }

        if (msg.type === 'CR_START') {
            crState.mode = msg.mode;
            crState.phase = 'playing';
            crState.roundNum = msg.roundNum || 1;
            crState.timeLimitSec = msg.timeLimitSec || 0;
            crState.myHintsUsed = 0;
            crState.myFinished = false;
            crState.myFinishSec = null;
            crState.lastSentSig = '';
            if (typeof setGameSubTab === 'function' && typeof labState !== 'undefined' && labState.activeGameTab !== crState.mode) {
                setGameSubTab(crState.mode);
            }
            crApplyPuzzlePayload(msg.puzzle, true);
            return;
        }

        if (msg.type === 'CR_LEADERBOARD') {
            crState.leaderboard = msg.leaderboard || [];
            if (msg.phase) crState.phase = msg.phase;
            updateClassroomLiveBars();
            updateGlobalOnlineButton();
            if (klState.active && klState.role === 'teacher' && klState.activeRaceCode) {
                renderKursLobbyUI();
            }
            return;
        }

        if (msg.type === 'CR_END') {
            crState.phase = 'results';
            crState.leaderboard = msg.leaderboard || crState.leaderboard;
            if (crState.timerHandle) { clearInterval(crState.timerHandle); crState.timerHandle = null; }
            if (typeof stopGameMusic === 'function') stopGameMusic();
            crOpenResultsPodium(msg.reason || 'Runde beendet!');
            return;
        }

        if (msg.type === 'CR_CLOSED') {
            showSonnerToast('Der Raum wurde vom Host geschlossen.', 'warn');
            crLeaveRoom(true);
        }
    }

    function crHostToggleHostPlays(val) {
        if (crState.role !== 'host') return;
        crState.hostPlays = Boolean(val);
        if (crState.hostPlays) {
            crState.players.set('__host__', {
                id: '__host__',
                name: getMyNameSafe(),
                profile: getMyProfileSafe(),
                progress: 0, total: 0, linesDone: 0,
                mistakes: 0, hints: 0,
                finished: false, finishSec: null,
                online: true, isHost: true
            });
        } else {
            crState.players.delete('__host__');
        }
        crHostScheduleLeaderboardBroadcast(true);
    }

    function crHostSetTimeLimit(sec) {
        crState.timeLimitSec = parseInt(sec, 10) || 0;
        if (typeof playSound === 'function') playSound('tick');
    }

    function crHostSetSudokuDiff(emptyCount, diffName) {
        crState.sudokuEmptyCount = emptyCount;
        crState.sudokuDiffName = diffName;
        if (typeof playSound === 'function') playSound('tick');
    }

    function crHostSetDailyVariant(variant) {
        crState.dailyVariant = variant;
        if (typeof playSound === 'function') playSound('tick');
    }

    function crHostStartRound() {
        if (!crState.active || crState.role !== 'host') return;
        if (crState.players.size === 0) {
            showSonnerToast('Mindestens 1 Teilnehmender (oder „Selbst mitspielen“) wird benötigt.', 'warn');
            return;
        }

        crState.roundNum++;
        crState.phase = 'playing';
        crState.myHintsUsed = 0;
        crState.myFinished = false;
        crState.myFinishSec = null;
        crState.lastSentSig = '';

        let puzzlePayload = null;
        if (crState.mode === 'daily') {
            const seed = crState.dailyVariant === 'today'
                ? parseInt(getTodayDateKey().replace(/-/g, ''), 10) * 2654435761
                : Math.floor(Math.random() * 1000000000);
            const rng = createSeededRNG(seed);
            const { board, sols } = generateDailyBoard(rng);
            puzzlePayload = {
                mode: 'daily',
                cards: board,
                total: sols.length,
                label: `Live-Raum #${crState.roomCode} · Runde ${crState.roundNum}`
            };
        } else {
            const solution = generateMagicSquare25();
            const fixed = new Array(25).fill(true);
            const indices = Array.from({ length: 25 }, (_, i) => i);
            for (let i = indices.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [indices[i], indices[j]] = [indices[j], indices[i]];
            }
            for (let k = 0; k < crState.sudokuEmptyCount; k++) {
                fixed[indices[k]] = false;
            }
            puzzlePayload = {
                mode: 'sudoku',
                solution,
                fixed,
                emptyCount: crState.sudokuEmptyCount,
                diffName: crState.sudokuDiffName,
                total: crState.sudokuEmptyCount,
                label: `Live-Raum #${crState.roomCode} · Runde ${crState.roundNum}`
            };
        }

        crState.lastPuzzlePayload = puzzlePayload;
        crState.players.forEach(p => {
            p.progress = 0;
            p.total = puzzlePayload.total;
            p.linesDone = 0;
            p.mistakes = 0;
            p.hints = 0;
            p.finished = false;
            p.finishSec = null;
        });

        crHostBroadcast({
            type: 'CR_START',
            mode: crState.mode,
            roundNum: crState.roundNum,
            timeLimitSec: crState.timeLimitSec,
            puzzle: puzzlePayload
        });

        if (crState.hostPlays) {
            crApplyPuzzlePayload(puzzlePayload, true);
        } else {
            crRunCountdown(() => {
                crState.roundStartAt = performance.now();
                crStartClockTicker();
                crHostScheduleLeaderboardBroadcast(true);
            });
        }
    }

    function crHostEndRound(reason = 'Runde ausgewertet!') {
        if (!crState.active || crState.role !== 'host') return;
        crState.phase = 'results';
        if (crState.timerHandle) { clearInterval(crState.timerHandle); crState.timerHandle = null; }
        crState.leaderboard = buildSortedLeaderboard();
        crHostBroadcast({
            type: 'CR_END',
            leaderboard: crState.leaderboard,
            reason
        });
        if (typeof stopGameMusic === 'function') stopGameMusic();
        crOpenResultsPodium(reason);
    }

    function crRunCountdown(onGo) {
        const ov = document.getElementById('cr-countdown-overlay');
        const dig = document.getElementById('cr-countdown-digit');
        const lbl = document.getElementById('cr-countdown-label');
        if (!ov || !dig) {
            if (typeof onGo === 'function') onGo();
            return;
        }
        window.__CR_LOCK_CLOSE = true;
        if (lbl) lbl.textContent = crState.mode === 'daily' ? `Daily Challenge · Runde ${crState.roundNum}` : `Blink-Sudoku · Runde ${crState.roundNum}`;
        ov.classList.remove('hidden');

        const steps = ['3', '2', '1', 'LOS!'];
        let i = 0;
        if (crState.countdownTimer) { clearTimeout(crState.countdownTimer); crState.countdownTimer = null; }
        const showStep = () => {
            if (!crState.active) {
                ov.classList.add('hidden');
                window.__CR_LOCK_CLOSE = false;
                return;
            }
            dig.classList.remove('cr-countdown-num');
            void dig.offsetWidth;
            dig.textContent = steps[i];
            dig.classList.add('cr-countdown-num');
            if (typeof playSound === 'function') playSound(i === 3 ? 'flip' : 'tick');
            i++;
            if (i < steps.length) {
                crState.countdownTimer = setTimeout(showStep, 760);
            } else {
                crState.countdownTimer = setTimeout(() => {
                    crState.countdownTimer = null;
                    ov.classList.add('hidden');
                    window.__CR_LOCK_CLOSE = false;
                    if (crState.active && typeof onGo === 'function') onGo();
                }, 520);
            }
        };
        showStep();
    }

    function crApplyPuzzlePayload(puzzle, withCountdown = true) {
        closeUnifiedOnlineModal();

        if (puzzle.mode === 'daily' && typeof dailyState !== 'undefined') {
            dailyState.isPractice = true;
            dailyState.isAnimating = false;
            dailyState._rubberDone = false;
            dailyState.cards = puzzle.cards.map(c => [...c]);
            dailyState.solutions = getAllClustersInBoard(dailyState.cards);
            dailyState.foundKeys = new Set();
            dailyState.selectedIndices = [];
            dailyState.mistakes = 0;
            dailyState.hintIndices = [];

            const lbl = document.getElementById('daily-date-label');
            if (lbl) lbl.textContent = puzzle.label || 'Live · Daily Challenge';
            const fb = document.getElementById('daily-feedback-text');
            if (fb) fb.textContent = `Live-Runde aktiv! Finde alle ${dailyState.solutions.length} Cluster so schnell wie möglich.`;
            renderDailyUI();
        } else if (puzzle.mode === 'sudoku' && typeof sudokuState !== 'undefined') {
            sudokuState.emptyCount = puzzle.emptyCount;
            sudokuState.diffName = puzzle.diffName || 'Live';
            sudokuState.solved = false;
            sudokuState.solution = puzzle.solution.map(c => [...c]);
            sudokuState.fixed = [...puzzle.fixed];
            sudokuState.board = sudokuState.solution.map((c, idx) => sudokuState.fixed[idx] ? [...c] : null);
            sudokuState.notes = Array.from({ length: 25 }, () => createEmptySudokuNote());
            sudokuState.inputMode = 'card';
            sudokuState.selectedCell = sudokuState.fixed.findIndex(f => !f);
            renderSudokuUI();
        }

        const startPlaying = () => {
            crState.roundStartAt = performance.now();
            crStartClockTicker();
            if (typeof syncActiveGameModeMusic === 'function') syncActiveGameModeMusic();
            updateClassroomLiveBars();
            crReportMyProgress(true);
        };

        if (withCountdown) crRunCountdown(startPlaying);
        else startPlaying();
    }

    function crReportMyProgress(force = false) {
        if (!crState.active || crState.phase !== 'playing') return;
        if (crState.role === 'host' && !crState.hostPlays) return;

        let progress = 0, total = 0, linesDone = 0, mistakes = 0, finished = false;
        if (crState.mode === 'daily' && typeof dailyState !== 'undefined') {
            progress = dailyState.foundKeys.size;
            total = dailyState.solutions.length;
            mistakes = dailyState.mistakes || 0;
            finished = total > 0 && progress >= total;
        } else if (crState.mode === 'sudoku' && typeof sudokuState !== 'undefined') {
            const evalRes = evaluateSudokuLines();
            linesDone = evalRes.validRows + evalRes.validCols + evalRes.validDiags;
            total = sudokuState.emptyCount || 10;
            finished = Boolean(sudokuState.solved || (evalRes.validRows === 5 && evalRes.validCols === 5 && evalRes.validDiags === 2 && !evalRes.hasDuplicate));
            if (finished) {
                progress = total;
            } else {
                let filledOk = 0;
                sudokuState.board.forEach((c, idx) => {
                    if (!sudokuState.fixed[idx] && c && !evalRes.errorCells.has(idx)) filledOk++;
                });
                progress = filledOk;
            }
        }

        if (finished && !crState.myFinished) {
            crState.myFinished = true;
            crState.myFinishSec = Math.max(0.5, (performance.now() - crState.roundStartAt) / 1000);
            klReportLocalMatchResult(true);
        }

        const sig = `${progress}|${total}|${linesDone}|${mistakes}|${crState.myHintsUsed}|${crState.myFinished}`;
        if (!force && sig === crState.lastSentSig) return;
        crState.lastSentSig = sig;

        if (crState.role === 'host') {
            const me = crState.players.get('__host__');
            if (me) {
                me.progress = progress;
                me.total = total;
                me.linesDone = linesDone;
                me.mistakes = mistakes;
                me.hints = crState.myHintsUsed;
                if (crState.myFinished && !me.finished) {
                    me.finished = true;
                    me.finishSec = crState.myFinishSec;
                }
                crHostScheduleLeaderboardBroadcast(crState.myFinished);
            }
        } else if (crState.hostConn && crState.hostConn.open) {
            crState.hostConn.send({
                type: 'CR_PROGRESS',
                progress, total, linesDone, mistakes,
                hints: crState.myHintsUsed,
                finished: crState.myFinished,
                finishSec: crState.myFinishSec
            });
        }
    }

    function crOpenResultsPodium(reasonText = '') {
        crState.resultsReason = reasonText;
        updateClassroomLiveBars();
        updateGlobalOnlineButton();
        const isKursTeacherOnLesson = Boolean(
            klState.active && klState.role === 'teacher' &&
            typeof state !== 'undefined' && state.currentPage === 'lesson'
        );
        if (isKursTeacherOnLesson) {
            renderKursLobbyUI();
        } else {
            openUnifiedOnlineModal(crState.mode);
        }
        if (typeof playSound === 'function') playSound('win');
        if (window.BlinkHaptics) {
            setTimeout(() => window.BlinkHaptics.burst(document.getElementById('g3-online-overlay') || document.body, 'amber', 32), 180);
        }
    }

    function updateClassroomLiveBars() {
        ['daily', 'sudoku'].forEach(m => {
            const bar = document.getElementById(`cr-${m}-live-bar`);
            const isActiveHere = crState.active && crState.mode === m;
            if (!bar) return;
            bar.classList.toggle('hidden', !isActiveHere);
            if (!isActiveHere) return;

            const myId = crState.role === 'host' ? '__host__' : crState.myId;
            const myRankIdx = crState.leaderboard.findIndex(p => p.id === myId);
            const myRankTxt = myRankIdx >= 0 ? `#${myRankIdx + 1} / ${crState.leaderboard.length}` : `${crState.leaderboard.length} Teiln.`;
            const finishedCnt = crState.leaderboard.filter(p => p.finished).length;
            const remSec = crGetRemainingSeconds();
            const timerTxt = crState.phase === 'playing'
                ? (remSec !== null ? `⏱ ${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}` : `⏱ ${fmtSecondsMMSS((performance.now() - crState.roundStartAt) / 1000)}`)
                : (crState.phase === 'results' ? 'Ausgewertet' : 'Warte-Lobby');

            bar.innerHTML = `
                <div class="flex flex-wrap items-center justify-between gap-2.5">
                    <div class="flex flex-wrap items-center gap-2 text-xs mono">
                        <span class="w-2 h-2 rounded-full ${crState.phase === 'playing' ? 'bg-emerald-400 animate-pulse' : 'bg-cyan-400'}"></span>
                        <span class="font-extrabold text-white">Raum ${escHtml(crState.roomCode)}</span>
                        <span class="opacity-35">·</span>
                        <span class="text-cyan-300 font-bold">${myRankTxt}</span>
                        <span class="opacity-35">·</span>
                        <span class="text-slate-300">${finishedCnt}/${crState.leaderboard.length} fertig</span>
                        <span class="opacity-35">·</span>
                        <span class="font-bold ${remSec !== null && remSec <= 15 ? 'text-rose-400' : 'text-amber-300'}">${timerTxt}</span>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" onclick="window.BlinkMultiplayer.openHub('${m}')" class="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-[11px] font-bold text-white transition">
                            ${crState.phase === 'results' ? 'Podium' : 'Live-Ranking'}
                        </button>
                        ${crState.role === 'host' && crState.phase === 'playing' ? `
                            <button type="button" onclick="window.BlinkMultiplayer.crEndRound()" class="px-3 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] transition">Auswerten</button>
                        ` : ''}
                    </div>
                </div>
            `;
        });
    }

    function enhanceClassroomHooks() {
        const dailyGrid = document.getElementById('daily-cards-grid');
        if (dailyGrid && !document.getElementById('cr-daily-live-bar')) {
            const bar = document.createElement('div');
            bar.id = 'cr-daily-live-bar';
            bar.className = 'hidden cr-live-bar';
            dailyGrid.parentElement.insertBefore(bar, dailyGrid);
        }

        const sdkGrid = document.getElementById('sudoku-grid');
        if (sdkGrid && !document.getElementById('cr-sudoku-live-bar')) {
            const bar = document.createElement('div');
            bar.id = 'cr-sudoku-live-bar';
            bar.className = 'hidden cr-live-bar';
            sdkGrid.parentElement.insertBefore(bar, sdkGrid);
        }

        if (typeof window.evaluateDailySelection === 'function' && !window.evaluateDailySelection.__crWrapped) {
            const origEval = window.evaluateDailySelection;
            const wrapped = function () {
                const res = origEval.apply(this, arguments);
                if (crState.active && crState.mode === 'daily' && crState.phase === 'playing') {
                    setTimeout(() => crReportMyProgress(false), 40);
                } else if (klState.active && klState.myAssignment?.isBotMatch && typeof dailyState !== 'undefined' && dailyState.solutions?.length > 0 && dailyState.foundKeys?.size >= dailyState.solutions.length) {
                    klReportLocalMatchResult(true);
                }
                return res;
            };
            wrapped.__crWrapped = true;
            window.evaluateDailySelection = wrapped;
        }

        if (typeof window.giveDailyHint === 'function' && !window.giveDailyHint.__crWrapped) {
            const origHint = window.giveDailyHint;
            const wrapped = function () {
                if (crState.active && crState.mode === 'daily' && crState.phase === 'playing') {
                    crState.myHintsUsed++;
                    setTimeout(() => crReportMyProgress(false), 40);
                }
                return origHint.apply(this, arguments);
            };
            wrapped.__crWrapped = true;
            window.giveDailyHint = wrapped;
        }

        if (typeof window.renderSudokuUI === 'function' && !window.renderSudokuUI.__crWrapped) {
            const origRender = window.renderSudokuUI;
            const wrapped = function () {
                const res = origRender.apply(this, arguments);
                if (crState.active && crState.mode === 'sudoku' && crState.phase === 'playing') {
                    crReportMyProgress(false);
                } else if (klState.active && klState.myAssignment?.isBotMatch && typeof sudokuState !== 'undefined' && sudokuState.solved) {
                    klReportLocalMatchResult(true);
                }
                return res;
            };
            wrapped.__crWrapped = true;
            window.renderSudokuUI = wrapped;
        }

        if (typeof window.giveSudokuHint === 'function' && !window.giveSudokuHint.__crWrapped) {
            const origHint = window.giveSudokuHint;
            const wrapped = function () {
                if (crState.active && crState.mode === 'sudoku' && crState.phase === 'playing') {
                    crState.myHintsUsed++;
                }
                return origHint.apply(this, arguments);
            };
            wrapped.__crWrapped = true;
            window.giveSudokuHint = wrapped;
        }
    }

    // ------------------------------------------------------------------------
    // 5. PROFIL-SYNC & DEEP-LINK AUTO-JOIN
    // ------------------------------------------------------------------------
    function syncMyIdentityToActiveRooms() {
        const name = getMyNameSafe();
        const profile = getMyProfileSafe();

        if (vhNet.active && vhNet.connected) {
            vhNetSend({ type: 'VH_HELLO', name, profile });
        }

        if (crState.active) {
            if (crState.role === 'host') {
                const me = crState.players.get('__host__');
                if (me) {
                    me.name = name;
                    me.profile = profile;
                    crHostScheduleLeaderboardBroadcast(false);
                }
            } else if (crState.hostConn && crState.hostConn.open) {
                crState.hostConn.send({ type: 'CR_PROFILE_UPDATE', name, profile });
            }
        }

        if (klState.active && klState.role === 'student' && klState.hostConn && klState.hostConn.open) {
            klState.hostConn.send({ type: 'KL_PROFILE_UPDATE', name, profile });
        }
    }

    function wireIdentityHooks() {
        ['setPlayerName', 'updatePlayerProfileField', 'randomizePlayerProfile'].forEach(fnName => {
            if (typeof window[fnName] === 'function' && !window[fnName].__mpIdWrapped) {
                const orig = window[fnName];
                const wrapped = function (...args) {
                    const r = orig.apply(this, args);
                    syncMyIdentityToActiveRooms();
                    return r;
                };
                wrapped.__mpIdWrapped = true;
                window[fnName] = wrapped;
            }
        });
    }

    function handleDeepLink(gameTab, params) {
        if (!params) return;
        const kursCode = (params.get('kurs') || '').trim().toUpperCase();
        if (kursCode) {
            if (typeof window.openKursLobbyPage === 'function') {
                window.openKursLobbyPage(kursCode);
            }
            return;
        }
        const joinCode = (params.get('join') || '').trim().toUpperCase();
        const roomCode = (params.get('room') || '').trim().toUpperCase();

        if (joinCode) {
            const target = gameTab === 'verhoer' ? 'verhoer' : 'arena';
            if (window.BlinkGameHub && typeof window.BlinkGameHub.handleOnlineDeepLink === 'function') {
                window.BlinkGameHub.handleOnlineDeepLink(target, joinCode);
            }
            return;
        }

        if (roomCode) {
            const target = gameTab === 'sudoku' ? 'sudoku' : 'daily';
            if (window.BlinkGameHub && typeof window.BlinkGameHub.handleOnlineDeepLink === 'function') {
                window.BlinkGameHub.handleOnlineDeepLink(target, roomCode);
            }
        }
    }

    // ------------------------------------------------------------------------
    // 6. KAHOOT-STYLE KURS-LOBBY (2ER-GRUPPEN AUSLOSUNG & BEAMER-DASHBOARD)
    // ------------------------------------------------------------------------
    const KL_MODES = [
        { id: 'arena-normal', label: 'Blink', sub: '1v1 Echtzeit · 2 Stapel', short: 'Blink', accent: 'g3-accent-cyan' },
        { id: 'arena-cluster', label: 'Cluster-Arena', sub: '1v1 Echtzeit · 3 Stapel', short: 'Cluster-Arena', accent: 'g3-accent-sky' },
        { id: 'verhoer', label: 'Das Verhör', sub: '1v1 Taktik · 125 Karten', short: 'Das Verhör', accent: 'g3-accent-amber' },
        { id: 'daily', label: 'Daily Challenge', sub: '20–30 Rennen oder 2er', short: 'Daily Challenge', accent: 'g3-accent-emerald' },
        { id: 'sudoku', label: 'Blink-Sudoku', sub: '20–30 Rennen oder 2er', short: 'Blink-Sudoku', accent: 'g3-accent-purple' }
    ];

    function klModeIconSvg(modeId) {
        switch (modeId) {
            case 'arena-normal':
                return '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>';
            case 'arena-cluster':
                return '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>';
            case 'verhoer':
                return '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>';
            case 'daily':
                return '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="3"/><path stroke-linecap="round" d="M16 2v4M8 2v4M3 10h18"/></svg>';
            case 'sudoku':
                return '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>';
            default:
                return '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/></svg>';
        }
    }

    const klState = {
        active: false,
        role: null,            // 'teacher' | 'student' | null
        kursCode: '',
        prefillCode: '',
        mode: 'arena-normal',
        groupFormat: 'race',   // 'race' (Alle 20-30 gegeneinander bei Daily/Sudoku) | 'duos' (2er-Gruppen)
        qrExpanded: false,
        activeRaceCode: '',
        raceStartTimer: null,
        phase: 'lobby',        // 'lobby' | 'playing'
        roundNum: 0,
        peer: null,
        hostConn: null,
        guestConns: new Map(), // pid -> conn (teacher)
        students: new Map(),   // pid -> { id, name, profile, online } (teacher)
        rosterList: [],        // [{ id, name, profile, online }] (student view)
        pairs: [],             // [{ tableNum, roomCode, mode, isBotMatch, playerA, playerB, status, winnerName }]
        pastPairs: new Set(),  // 'idA|idB'
        botPlayedIds: new Set(),
        myId: '',
        myAssignment: null,    // { tableNum, roomCode, mode, pairRole, oppName, isBotMatch, roundNum }
        pendingAutoStart: null,// 'arena' | 'verhoer' | 'daily' | 'sudoku' | null
        partnerWaitTimer: null,
        partnerFallbackReady: false,
        joinTimer: null,
        resultSentForRound: 0
    };

    function klGetModeMeta(modeId) {
        return KL_MODES.find(m => m.id === modeId) || KL_MODES[0];
    }

    function klBuildShareUrl(code) {
        const clean = String(code || '').trim().toUpperCase();
        const base = window.location.href.split('#')[0].split('?')[0];
        return `${base}#/kurs/lobby?kurs=${encodeURIComponent(clean)}`;
    }

    function klSaveStudentSession() {
        try {
            if (klState.active && klState.role === 'student' && klState.kursCode) {
                sessionStorage.setItem('blink_kurs_student_v1', JSON.stringify({
                    kursCode: klState.kursCode,
                    name: getMyNameSafe()
                }));
            } else {
                sessionStorage.removeItem('blink_kurs_student_v1');
            }
        } catch (e) { }
    }

    function klLoadSavedStudentCode() {
        try {
            const raw = sessionStorage.getItem('blink_kurs_student_v1');
            if (!raw) return '';
            const parsed = JSON.parse(raw);
            return typeof parsed?.kursCode === 'string' ? parsed.kursCode : '';
        } catch (e) {
            return '';
        }
    }

    function klPairHistoryKey(idA, idB) {
        return idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
    }

    function klClearTimers() {
        if (klState.partnerWaitTimer) { clearTimeout(klState.partnerWaitTimer); klState.partnerWaitTimer = null; }
        if (klState.joinTimer) { clearTimeout(klState.joinTimer); klState.joinTimer = null; }
        if (klState.raceStartTimer) { clearTimeout(klState.raceStartTimer); klState.raceStartTimer = null; }
    }

    function klTeacherBroadcast(payload) {
        if (klState.role !== 'teacher') return;
        klState.guestConns.forEach(conn => {
            if (conn && conn.open) {
                try { conn.send(payload); } catch (e) { }
            }
        });
    }

    function klBuildRosterArray() {
        return Array.from(klState.students.values()).map(s => ({
            id: s.id,
            name: s.name,
            profile: s.profile || null,
            online: Boolean(s.online)
        }));
    }

    function klTeacherSyncLobby() {
        if (!klState.active || klState.role !== 'teacher') return;
        const roster = klBuildRosterArray();
        klState.rosterList = roster;
        klTeacherBroadcast({
            type: 'KL_SYNC',
            kursCode: klState.kursCode,
            mode: klState.mode,
            phase: klState.phase,
            roundNum: klState.roundNum,
            roster
        });
        renderKursLobbyUI();
        syncKursSidebars();
    }

    function klSyncKursSidebars() {
        if (window.BlinkGameHub && typeof window.BlinkGameHub.refreshSidebar === 'function') {
            window.BlinkGameHub.refreshSidebar();
        }
        if (window.BlinkWorkspaceRails && typeof window.BlinkWorkspaceRails.syncAllRails === 'function') {
            window.BlinkWorkspaceRails.syncAllRails();
        }
    }
    function syncKursSidebars() { klSyncKursSidebars(); }

    const KL_ADMIN_ACCOUNTS = new Set(['jarne', 'saranoelle']);

    function klCanHostTeacherLobby() {
        const u = (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getUsername === 'function')
            ? String(window.BlinkCloudAuth.getUsername() || '').trim().toLowerCase()
            : '';
        return Boolean(u && KL_ADMIN_ACCOUNTS.has(u));
    }

    function klCreateTeacherLobby() {
        if (!klCanHostTeacherLobby()) {
            showSonnerToast('Nur berechtigte Kursleiter-Konten können eine Kurs-Lobby eröffnen.', 'warn');
            return;
        }
        if (typeof Peer === 'undefined') {
            showSonnerToast('Online-Transport nicht verfügbar (Internetverbindung nötig).', 'warn');
            return;
        }
        klLeaveLobby(true);
        closeAllOtherSessionsExcept('__none__');

        const code = genRoomCode(4);
        klState.active = true;
        klState.role = 'teacher';
        klState.kursCode = code;
        klState.phase = 'lobby';
        klState.roundNum = 0;
        klState.students.clear();
        klState.guestConns.clear();
        klState.pairs = [];
        klState.pastPairs.clear();
        klState.botPlayedIds.clear();
        klState.rosterList = [];

        const peer = new Peer(KL_PREFIX + code);
        klState.peer = peer;

        peer.on('open', () => {
            if (typeof playSound === 'function') playSound('win');
            showSonnerToast(`Kurs-Lobby ${code} geöffnet! QR-Code bereit für den Beamer.`, 'success');
            renderKursLobbyUI();
            syncKursSidebars();
        });

        peer.on('connection', (conn) => {
            const pid = conn.peer || ('st-' + Math.random().toString(36).slice(2, 9));
            klState.guestConns.set(pid, conn);

            conn.on('data', (msg) => klTeacherHandleStudentMsg(pid, conn, msg));
            conn.on('close', () => {
                klState.guestConns.delete(pid);
                const st = klState.students.get(pid);
                if (st) {
                    if (klState.phase === 'lobby') {
                        klState.students.delete(pid);
                    } else {
                        st.online = false;
                    }
                    klTeacherSyncLobby();
                }
            });
        });

        peer.on('error', (err) => {
            showSonnerToast(`Kurs-Lobby Fehler: ${err?.type || 'Verbindung fehlgeschlagen'}`, 'warn');
            klLeaveLobby(true);
        });

        renderKursLobbyUI();
        syncKursSidebars();
    }

    function klJoinAsStudent(forcedCode = null, customName = null) {
        if (typeof Peer === 'undefined') {
            showSonnerToast('Online-Transport nicht verfügbar (Internetverbindung nötig).', 'warn');
            return;
        }
        const codeInp = document.getElementById('kl-join-code-input');
        const nameInp = document.getElementById('kl-join-name-input');
        const rawName = (customName !== null ? customName : (nameInp ? nameInp.value : '')).trim();
        if (rawName && typeof window.setPlayerName === 'function') {
            window.setPlayerName(rawName.slice(0, 18));
        }
        const code = String(forcedCode || (codeInp ? codeInp.value : '') || klState.prefillCode || '').trim().toUpperCase();
        if (code.length < 4) {
            showSonnerToast('Bitte gib den 4-stelligen Kurs-Code ein.', 'warn');
            return;
        }

        klLeaveLobby(true);
        closeAllOtherSessionsExcept('__none__');

        klState.active = true;
        klState.role = 'student';
        klState.kursCode = code;
        klState.phase = 'lobby';
        klState.myAssignment = null;
        klState.pendingAutoStart = null;
        klState.partnerFallbackReady = false;
        renderKursLobbyUI();
        syncKursSidebars();

        const peer = new Peer();
        klState.peer = peer;

        klState.joinTimer = setTimeout(() => {
            klState.joinTimer = null;
            if (klState.active && klState.role === 'student' && (!klState.hostConn || !klState.hostConn.open)) {
                showSonnerToast(`Kurs-Lobby ${code} nicht gefunden oder nicht erreichbar.`, 'warn');
                klLeaveLobby(true);
            }
        }, 10000);

        peer.on('open', () => {
            const conn = peer.connect(KL_PREFIX + code, { reliable: true });
            klState.hostConn = conn;

            conn.on('open', () => {
                if (klState.joinTimer) { clearTimeout(klState.joinTimer); klState.joinTimer = null; }
                if (typeof playSound === 'function') playSound('win');
                conn.send({
                    type: 'KL_JOIN',
                    name: getMyNameSafe(),
                    profile: getMyProfileSafe()
                });
                klSaveStudentSession();
                showSonnerToast(`Mit Kurs-Lobby ${code} verbunden!`, 'success');
                renderKursLobbyUI();
                syncKursSidebars();
            });

            conn.on('data', (msg) => klStudentHandleTeacherMsg(msg));
            conn.on('close', () => {
                showSonnerToast('Die Kurs-Lobby wurde von der Lehrkraft geschlossen.', 'warn');
                klLeaveLobby(true);
            });
        });

        peer.on('error', () => {
            if (klState.joinTimer) { clearTimeout(klState.joinTimer); klState.joinTimer = null; }
            showSonnerToast(`Kurs-Lobby ${code} konnte nicht verbunden werden.`, 'warn');
            klLeaveLobby(true);
        });
    }

    function klLeaveLobby(silent = false) {
        klClearTimers();
        klState.pendingAutoStart = null;
        klState.partnerFallbackReady = false;

        if (klState.role === 'teacher') {
            klTeacherBroadcast({ type: 'KL_CLOSED' });
            klState.guestConns.forEach(c => { try { c.close(); } catch (e) { } });
        } else if (klState.hostConn) {
            try { klState.hostConn.close(); } catch (e) { }
        }
        if (klState.peer) {
            try { klState.peer.destroy(); } catch (e) { }
        }

        if (klState.role === 'teacher' && klState.activeRaceCode) {
            crLeaveRoom(true);
            klState.activeRaceCode = '';
        }
        const wasStudentInGame = klState.role === 'student' && klState.myAssignment;
        klState.active = false;
        klState.role = null;
        klState.kursCode = '';
        klState.phase = 'lobby';
        klState.roundNum = 0;
        klState.peer = null;
        klState.hostConn = null;
        klState.guestConns.clear();
        klState.students.clear();
        klState.rosterList = [];
        klState.pairs = [];
        klState.myId = '';
        klState.myAssignment = null;
        klSaveStudentSession();

        if (wasStudentInGame) {
            closeAllOtherSessionsExcept('__none__');
        }
        renderStudentMatchBanner();
        renderKursLobbyUI();
        syncKursSidebars();
        if (!silent && typeof showSonnerToast === 'function') {
            showSonnerToast('Kurs-Lobby verlassen.', 'neutral');
        }
    }

    function klTeacherSetMode(modeId) {
        if (!KL_MODES.some(m => m.id === modeId)) return;
        klState.mode = modeId;
        if (typeof playSound === 'function') playSound('tick');
        if (klState.active && klState.role === 'teacher') {
            klTeacherSyncLobby();
        } else {
            renderKursLobbyUI();
        }
    }

    function klTeacherRemoveStudent(pid) {
        if (!klState.active || klState.role !== 'teacher') return;
        const conn = klState.guestConns.get(pid);
        if (conn) {
            try { conn.send({ type: 'KL_CLOSED' }); conn.close(); } catch (e) { }
            klState.guestConns.delete(pid);
        }
        klState.students.delete(pid);
        if (typeof playSound === 'function') playSound('tick');
        klTeacherSyncLobby();
    }

    function klShuffleCopy(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    function klBuildSmartPairs(onlineList, roundNum, startTableNum = 1) {
        const pool = klShuffleCopy(onlineList);
        let oddStudent = null;

        // Ungerade Schülerzahl -> 1 Person spielt automatisch gegen Bot/KI (fair rotierend)
        if (pool.length % 2 === 1) {
            let candidateIdx = pool.findIndex(s => !klState.botPlayedIds.has(s.id));
            if (candidateIdx < 0) {
                klState.botPlayedIds.clear();
                candidateIdx = 0;
            }
            oddStudent = pool.splice(candidateIdx, 1)[0];
            if (oddStudent) klState.botPlayedIds.add(oddStudent.id);
        }

        const built = [];
        let tableCursor = startTableNum;

        while (pool.length >= 2) {
            const a = pool.shift();
            // Bevorzuge Partner, gegen den a in diesem Kurs noch nicht gespielt hat
            let partnerIdx = pool.findIndex(cand => !klState.pastPairs.has(klPairHistoryKey(a.id, cand.id)));
            if (partnerIdx < 0) partnerIdx = 0;
            const b = pool.splice(partnerIdx, 1)[0];
            klState.pastPairs.add(klPairHistoryKey(a.id, b.id));

            built.push({
                tableNum: tableCursor++,
                roomCode: 'KL' + genRoomCode(4),
                mode: klState.mode,
                roundNum,
                isBotMatch: false,
                playerA: { id: a.id, name: a.name, profile: a.profile },
                playerB: { id: b.id, name: b.name, profile: b.profile },
                status: 'connecting',
                winnerName: ''
            });
        }

        if (oddStudent) {
            built.push({
                tableNum: tableCursor++,
                roomCode: 'BOT-' + roundNum,
                mode: klState.mode,
                roundNum,
                isBotMatch: true,
                playerA: { id: oddStudent.id, name: oddStudent.name, profile: oddStudent.profile },
                playerB: null,
                status: 'playing',
                winnerName: ''
            });
        }

        return built;
    }

    function klDispatchPairToStudents(pair) {
        if (pair.isBotMatch) {
            const connA = klState.guestConns.get(pair.playerA.id);
            if (connA && connA.open) {
                connA.send({
                    type: 'KL_ASSIGN',
                    assignment: {
                        tableNum: pair.tableNum,
                        roomCode: pair.roomCode,
                        mode: pair.mode,
                        roundNum: pair.roundNum,
                        pairRole: 'bot',
                        oppName: 'Bot / KI',
                        isBotMatch: true
                    }
                });
            }
            return;
        }
        const connA = klState.guestConns.get(pair.playerA.id);
        const connB = klState.guestConns.get(pair.playerB.id);
        if (connA && connA.open) {
            connA.send({
                type: 'KL_ASSIGN',
                assignment: {
                    tableNum: pair.tableNum,
                    roomCode: pair.roomCode,
                    mode: pair.mode,
                    roundNum: pair.roundNum,
                    pairRole: 'host',
                    oppName: pair.playerB.name,
                    isBotMatch: false
                }
            });
        }
        if (connB && connB.open) {
            connB.send({
                type: 'KL_ASSIGN',
                assignment: {
                    tableNum: pair.tableNum,
                    roomCode: pair.roomCode,
                    mode: pair.mode,
                    roundNum: pair.roundNum,
                    pairRole: 'guest',
                    oppName: pair.playerA.name,
                    isBotMatch: false
                }
            });
        }
    }

    function klTeacherSetGroupFormat(fmt) {
        klState.groupFormat = fmt === 'duos' ? 'duos' : 'race';
        if (typeof playSound === 'function') playSound('tick');
        renderKursLobbyUI();
    }

    function klToggleQrSize() {
        klState.qrExpanded = !klState.qrExpanded;
        if (typeof playSound === 'function') playSound('tick');
        renderKursLobbyUI();
    }

    function klTeacherStartPairings() {
        if (!klState.active || klState.role !== 'teacher') return;
        const onlineList = Array.from(klState.students.values()).filter(s => s.online);
        if (onlineList.length === 0) {
            showSonnerToast('Noch keine Schüler verbunden! Lasse zuerst den QR-Code scannen.', 'warn');
            return;
        }

        if (klState.raceStartTimer) { clearTimeout(klState.raceStartTimer); klState.raceStartTimer = null; }
        if (klState.activeRaceCode) {
            crLeaveRoom(true);
            klState.activeRaceCode = '';
        }

        const isRaceEligible = klState.mode === 'daily' || klState.mode === 'sudoku';
        if (isRaceEligible && klState.groupFormat === 'race') {
            klState.roundNum++;
            klState.phase = 'playing';
            klState.pairs = [];
            const raceCode = 'KR' + genRoomCode(4);
            klState.activeRaceCode = raceCode;
            crState.hostPlays = false;
            crCreateRoom(klState.mode, true, raceCode, true, 60);

            if (typeof playSound === 'function') playSound('win');
            klTeacherBroadcast({
                type: 'KL_CLASS_RACE',
                mode: klState.mode,
                roomCode: raceCode,
                roundNum: klState.roundNum
            });
            klTeacherSyncLobby();
            showSonnerToast(`Klassen-Wettrennen (${onlineList.length} Schüler) verbindet sich — Start in Kürze!`, 'success');

            klState.raceStartTimer = setTimeout(() => {
                klState.raceStartTimer = null;
                if (klState.active && klState.role === 'teacher' && klState.activeRaceCode === raceCode && crState.active && crState.phase === 'lobby') {
                    crHostStartRound();
                    renderKursLobbyUI();
                }
            }, 1500);
            return;
        }

        klState.roundNum++;
        klState.phase = 'playing';
        klState.pairs = klBuildSmartPairs(onlineList, klState.roundNum, 1);

        if (typeof playSound === 'function') playSound('win');
        klState.pairs.forEach(pair => klDispatchPairToStudents(pair));
        klTeacherSyncLobby();

        const duoCount = klState.pairs.filter(p => !p.isBotMatch).length;
        const botCount = klState.pairs.filter(p => p.isBotMatch).length;
        showSonnerToast(
            `Runde ${klState.roundNum} gestartet: ${duoCount} Zweiergruppe${duoCount === 1 ? '' : 'n'}${botCount ? ' + 1× Bot-Match' : ''}!`,
            'success'
        );
    }

    function klTeacherRecallAll() {
        if (!klState.active || klState.role !== 'teacher') return;
        if (klState.raceStartTimer) { clearTimeout(klState.raceStartTimer); klState.raceStartTimer = null; }
        if (klState.activeRaceCode) {
            crLeaveRoom(true);
            klState.activeRaceCode = '';
        }
        klState.phase = 'lobby';
        klState.pairs = [];
        // Entferne Schüler, die zwischenzeitlich offline gegangen sind
        Array.from(klState.students.entries()).forEach(([pid, st]) => {
            if (!st.online) klState.students.delete(pid);
        });
        klTeacherBroadcast({ type: 'KL_RECALL' });
        if (typeof playSound === 'function') playSound('tick');
        klTeacherSyncLobby();
        showSonnerToast('Alle Schüler wurden zurück in die Warte-Lobby geholt.', 'neutral');
    }

    function klGetUnpairedOnlineStudents() {
        const pairedIds = new Set();
        klState.pairs.forEach(p => {
            if (p.playerA) pairedIds.add(p.playerA.id);
            if (p.playerB) pairedIds.add(p.playerB.id);
        });
        return Array.from(klState.students.values()).filter(s => s.online && !pairedIds.has(s.id));
    }

    function klTeacherHandleStudentMsg(pid, conn, msg) {
        if (!msg || !msg.type) return;

        if (msg.type === 'KL_JOIN') {
            const cleanName = (typeof msg.name === 'string' && msg.name.trim())
                ? msg.name.trim().slice(0, 18)
                : `Schüler ${klState.students.size + 1}`;
            klState.students.set(pid, {
                id: pid,
                name: cleanName,
                profile: msg.profile || null,
                online: true
            });
            conn.send({
                type: 'KL_WELCOME',
                myId: pid,
                kursCode: klState.kursCode,
                mode: klState.mode,
                phase: klState.phase,
                roundNum: klState.roundNum,
                roster: klBuildRosterArray()
            });

            // Wenn ein Klassen-Wettrennen läuft -> Nachzügler direkt ins laufende Rennen schicken!
            if (klState.phase === 'playing' && klState.activeRaceCode) {
                conn.send({
                    type: 'KL_CLASS_RACE',
                    mode: klState.mode,
                    roomCode: klState.activeRaceCode,
                    roundNum: klState.roundNum
                });
            } else if (klState.phase === 'playing') {
                const unpaired = klGetUnpairedOnlineStudents();
                if (unpaired.length >= 2) {
                    const latePairs = klBuildSmartPairs(unpaired.slice(0, 2), klState.roundNum, klState.pairs.length + 1);
                    latePairs.forEach(lp => {
                        klState.pairs.push(lp);
                        klDispatchPairToStudents(lp);
                    });
                }
            }

            klTeacherSyncLobby();
            return;
        }

        if (msg.type === 'KL_PROFILE_UPDATE') {
            const st = klState.students.get(pid);
            if (st) {
                if (typeof msg.name === 'string' && msg.name.trim()) st.name = msg.name.trim().slice(0, 18);
                if (msg.profile) st.profile = msg.profile;
                klTeacherSyncLobby();
            }
            return;
        }

        if (msg.type === 'KL_PAIR_STATUS') {
            const pair = klState.pairs.find(p => p.tableNum === msg.tableNum);
            if (pair && pair.status === 'connecting' && msg.status === 'playing') {
                pair.status = 'playing';
                renderKursLobbyUI();
            }
            return;
        }

        if (msg.type === 'KL_MATCH_RESULT') {
            const pair = klState.pairs.find(p =>
                p.tableNum === msg.tableNum ||
                p.playerA?.id === pid ||
                p.playerB?.id === pid
            );
            if (pair && pair.status !== 'finished') {
                pair.status = 'finished';
                pair.winnerName = String(msg.winnerName || '').slice(0, 22);
                renderKursLobbyUI();
            }
        }
    }

    function klAbortActiveStudentMatch() {
        klClearTimers();
        klState.pendingAutoStart = null;
        klState.partnerFallbackReady = false;
        closeAllOtherSessionsExcept('__none__');
        if (window.BlinkGameHub && typeof window.BlinkGameHub.exitFocusMode === 'function') {
            window.BlinkGameHub.exitFocusMode(true);
        } else {
            if (typeof abortCurrentBlinkGame === 'function') abortCurrentBlinkGame(true);
            if (typeof vhAbortGame === 'function' && typeof vhState !== 'undefined' && vhState.isRunning) vhAbortGame(true);
        }
    }

    function klStudentPlayBotNow() {
        if (!klState.active || klState.role !== 'student') return;
        const fallbackAssign = {
            tableNum: klState.myAssignment?.tableNum || 0,
            roomCode: 'BOT-SOLO',
            mode: klState.myAssignment?.mode || klState.mode,
            roundNum: klState.roundNum || 1,
            pairRole: 'bot',
            oppName: 'Bot / KI',
            isBotMatch: true
        };
        klExecuteStudentAssignment(fallbackAssign);
    }

    function klExecuteStudentAssignment(assign) {
        if (!assign) return;
        klAbortActiveStudentMatch();
        klState.myAssignment = assign;
        klState.phase = 'playing';
        klState.resultSentForRound = 0;
        klState.partnerFallbackReady = false;

        if (typeof window.navigateTo === 'function') {
            window.navigateTo._bypassGuard = true;
            try { window.navigateTo('game'); } finally { window.navigateTo._bypassGuard = false; }
        }

        const mode = assign.mode || 'arena-normal';

        // FALL A: Ungerade Schülerzahl -> Spielt direkt gegen Bot / Solo
        if (assign.isBotMatch || assign.pairRole === 'bot') {
            renderStudentMatchBanner();
            if (mode === 'arena-normal' || mode === 'arena-cluster') {
                const rule = mode === 'arena-cluster' ? 'cluster' : 'normal';
                const modeSel = document.getElementById('select-game-mode');
                const ruleSel = document.getElementById('select-rule-mode');
                const diffSel = document.getElementById('select-ai-difficulty');
                if (modeSel) modeSel.value = 'ai';
                if (ruleSel) ruleSel.value = rule;
                if (diffSel && !diffSel.value) diffSel.value = 'medium';
                if (typeof gameState !== 'undefined') {
                    gameState.isTrainingMatch = false;
                    gameState.mode = 'ai';
                    gameState.ruleMode = rule;
                }
                if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                    window.BlinkGameHub.openGame(rule === 'cluster' ? 'cluster-arena' : 'arena');
                }
                setTimeout(() => {
                    if (typeof startNewBlinkGame === 'function') startNewBlinkGame();
                    showSonnerToast('Kurs-Runde gestartet: Du spielst gegen den Blink-Bot!', 'success');
                }, 120);
            } else if (mode === 'verhoer') {
                if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                    window.BlinkGameHub.openGame('verhoer');
                }
                setTimeout(() => {
                    if (typeof vhStartNewGame === 'function') vhStartNewGame();
                    showSonnerToast('Kurs-Runde gestartet: Du spielst gegen den Taktik-Bot!', 'success');
                }, 120);
            } else if (mode === 'daily') {
                if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                    window.BlinkGameHub.openGame('daily');
                }
                setTimeout(() => {
                    if (typeof initDailyChallenge === 'function') initDailyChallenge(true);
                    if (window.BlinkGameHub && typeof window.BlinkGameHub.replayActivePuzzle === 'function') {
                        window.BlinkGameHub.replayActivePuzzle();
                    }
                    showSonnerToast('Kurs-Runde gestartet: Löse das Cluster-Rätsel!', 'success');
                }, 120);
            } else if (mode === 'sudoku') {
                if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                    window.BlinkGameHub.openGame('sudoku');
                }
                setTimeout(() => {
                    if (typeof startSudokuGame === 'function') startSudokuGame(10, 'Mittel');
                    if (window.BlinkGameHub && typeof window.BlinkGameHub.replayActivePuzzle === 'function') {
                        window.BlinkGameHub.replayActivePuzzle();
                    }
                    showSonnerToast('Kurs-Runde gestartet: Löse das Blink-Sudoku!', 'success');
                }, 120);
            }
            return;
        }

        // FALL B: 2er-Gruppe (Host oder Gast)
        renderStudentMatchBanner();

        // Fallback-Option nach 8.5s anbieten, falls Partner-Gerät offline ging
        klState.partnerWaitTimer = setTimeout(() => {
            klState.partnerWaitTimer = null;
            const stillWaiting = (mode.startsWith('arena') && typeof p2pState !== 'undefined' && !p2pState.connected) ||
                (mode === 'verhoer' && !vhNet.connected) ||
                ((mode === 'daily' || mode === 'sudoku') && crState.phase !== 'playing');
            if (klState.active && klState.myAssignment && stillWaiting) {
                klState.partnerFallbackReady = true;
                renderStudentMatchBanner();
            }
        }, 8500);

        if (mode === 'arena-normal' || mode === 'arena-cluster') {
            const rule = mode === 'arena-cluster' ? 'cluster' : 'normal';
            mpHub.suppressAutoOpen = true;
            try {
                const modeSel = document.getElementById('select-game-mode');
                const ruleSel = document.getElementById('select-rule-mode');
                if (modeSel) modeSel.value = 'online';
                if (ruleSel) ruleSel.value = rule;
                if (typeof gameState !== 'undefined') {
                    gameState.isTrainingMatch = false;
                    gameState.mode = 'online';
                    gameState.ruleMode = rule;
                }
            } finally {
                mpHub.suppressAutoOpen = false;
            }
            if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                window.BlinkGameHub.openGame(rule === 'cluster' ? 'cluster-arena' : 'arena');
            }
            if (assign.pairRole === 'host') {
                klState.pendingAutoStart = 'arena';
                hubCreateArenaRoom(false, assign.roomCode, true);
            } else {
                setTimeout(() => {
                    if (!klState.active || klState.myAssignment !== assign) return;
                    hubJoinArenaRoom(assign.roomCode, false);
                }, 480);
            }
            return;
        }

        if (mode === 'verhoer') {
            if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                window.BlinkGameHub.openGame('verhoer');
            }
            if (assign.pairRole === 'host') {
                klState.pendingAutoStart = 'verhoer';
                vhNetCreateRoom(false, assign.roomCode, true);
            } else {
                setTimeout(() => {
                    if (!klState.active || klState.myAssignment !== assign) return;
                    vhNetJoinRoom(assign.roomCode, false);
                }, 480);
            }
            return;
        }

        if (mode === 'daily' || mode === 'sudoku') {
            if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                window.BlinkGameHub.openGame(mode);
            }
            if (assign.pairRole === 'host') {
                klState.pendingAutoStart = mode;
                crState.hostPlays = true;
                crCreateRoom(mode, false, assign.roomCode, true);
            } else {
                setTimeout(() => {
                    if (!klState.active || klState.myAssignment !== assign) return;
                    crJoinRoom(mode, assign.roomCode);
                }, 480);
            }
        }
    }

    function klOnPairRoomConnected(kind) {
        if (!klState.active || klState.role !== 'student' || !klState.myAssignment) return;
        if (klState.pendingAutoStart !== kind) return;
        klState.pendingAutoStart = null;
        klState.partnerFallbackReady = false;
        if (klState.partnerWaitTimer) { clearTimeout(klState.partnerWaitTimer); klState.partnerWaitTimer = null; }

        if (klState.hostConn && klState.hostConn.open) {
            klState.hostConn.send({
                type: 'KL_PAIR_STATUS',
                tableNum: klState.myAssignment.tableNum,
                status: 'playing'
            });
        }
        renderStudentMatchBanner();

        setTimeout(() => {
            if (!klState.active) return;
            if (kind === 'arena') hubStartArenaMatch();
            else if (kind === 'verhoer') vhHostStartOnlineMatch();
            else if (kind === 'daily' || kind === 'sudoku') crHostStartRound();
        }, 280);
    }

    function klReportLocalMatchResult(didWin) {
        if (!klState.active || klState.role !== 'student' || !klState.myAssignment) return;
        const rNum = klState.myAssignment.roundNum || 1;
        if (klState.resultSentForRound === rNum) return;
        if (!didWin && !klState.myAssignment.isBotMatch) {
            // Im echten 1v1 meldet der Gewinner seinen eigenen Namen zuverlässig (verhindert Doppelmeldung)
            return;
        }
        klState.resultSentForRound = rNum;
        const winnerName = didWin
            ? getMyNameSafe()
            : (klState.myAssignment.oppName || 'Bot / KI');
        if (klState.hostConn && klState.hostConn.open) {
            klState.hostConn.send({
                type: 'KL_MATCH_RESULT',
                tableNum: klState.myAssignment.tableNum,
                winnerName
            });
        }
    }

    function klStudentHandleTeacherMsg(msg) {
        if (!msg || !msg.type) return;

        if (msg.type === 'KL_WELCOME' || msg.type === 'KL_SYNC') {
            if (msg.myId) klState.myId = msg.myId;
            if (msg.mode) klState.mode = msg.mode;
            if (msg.phase) klState.phase = msg.phase;
            if (typeof msg.roundNum === 'number') klState.roundNum = msg.roundNum;
            if (Array.isArray(msg.roster)) klState.rosterList = msg.roster;
            renderKursLobbyUI();
            renderStudentMatchBanner();
            syncKursSidebars();
            return;
        }

        if (msg.type === 'KL_CLASS_RACE' && msg.roomCode) {
            klAbortActiveStudentMatch();
            klState.roundNum = msg.roundNum || (klState.roundNum + 1);
            klState.phase = 'playing';
            klState.myAssignment = {
                tableNum: 0,
                roomCode: msg.roomCode,
                mode: msg.mode || 'daily',
                roundNum: klState.roundNum,
                pairRole: 'race',
                oppName: 'Alle im Kurs',
                isBotMatch: false
            };
            if (typeof window.navigateTo === 'function') {
                window.navigateTo._bypassGuard = true;
                try { window.navigateTo('game'); } finally { window.navigateTo._bypassGuard = false; }
            }
            if (window.BlinkGameHub && typeof window.BlinkGameHub.openGame === 'function') {
                window.BlinkGameHub.openGame(msg.mode === 'sudoku' ? 'sudoku' : 'daily');
            }
            renderStudentMatchBanner();
            setTimeout(() => {
                if (!klState.active || !klState.myAssignment || klState.myAssignment.roomCode !== msg.roomCode) return;
                crJoinRoom(msg.mode === 'sudoku' ? 'sudoku' : 'daily', msg.roomCode);
            }, 320);
            showSonnerToast('Klassen-Wettrennen gestartet — mach dich bereit!', 'success');
            return;
        }

        if (msg.type === 'KL_ASSIGN' && msg.assignment) {
            klState.roundNum = msg.assignment.roundNum || (klState.roundNum + 1);
            if (typeof playSound === 'function') playSound('flip');
            const oppTxt = msg.assignment.isBotMatch ? 'Bot / KI' : msg.assignment.oppName;
            showSonnerToast(`Tisch ${msg.assignment.tableNum}: Du spielst gegen ${oppTxt}!`, 'success');
            klExecuteStudentAssignment(msg.assignment);
            return;
        }

        if (msg.type === 'KL_RECALL') {
            klAbortActiveStudentMatch();
            klState.myAssignment = null;
            klState.phase = 'lobby';
            renderStudentMatchBanner();
            if (typeof window.openKursLobbyPage === 'function') {
                window.openKursLobbyPage();
            }
            showSonnerToast('Runde beendet — zurück in der Kurs-Lobby.', 'neutral');
            return;
        }

        if (msg.type === 'KL_CLOSED') {
            showSonnerToast('Die Kurs-Lobby wurde von der Lehrkraft beendet.', 'warn');
            klLeaveLobby(true);
        }
    }

    function ensureStudentMatchBannerDOM() {
        let bar = document.getElementById('kl-student-banner');
        if (bar) return bar;
        const gamePage = document.getElementById('page-game');
        if (!gamePage) return null;
        bar = document.createElement('div');
        bar.id = 'kl-student-banner';
        bar.className = 'hidden kl-student-banner shrink-0';
        gamePage.insertBefore(bar, gamePage.firstElementChild);
        return bar;
    }

    function renderStudentMatchBanner() {
        const bar = ensureStudentMatchBannerDOM();
        if (!bar) return;
        const show = klState.active && klState.role === 'student' && Boolean(klState.myAssignment);
        bar.classList.toggle('hidden', !show);
        if (!show) return;

        const a = klState.myAssignment;
        const modeMeta = klGetModeMeta(a.mode);
        const oppLabel = a.isBotMatch ? 'Bot / KI' : escHtml(a.oppName || 'Partner');
        bar.innerHTML = `
            <div class="kl-student-banner-inner">
                <div class="flex items-center gap-2 min-w-0 flex-wrap">
                    <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
                    <span class="mono text-[11px] font-extrabold text-white">Kurs ${escHtml(klState.kursCode)}</span>
                    <span class="opacity-35">·</span>
                    <span class="text-[11px] font-bold text-cyan-300">${a.pairRole === 'race' ? '🏆 Klassen-Wettrennen (Alle im Kurs)' : `Tisch ${a.tableNum}: Du vs. ${oppLabel}`}</span>
                    <span class="hidden sm:inline text-[10.5px] mono text-slate-400">(${escHtml(modeMeta.short)} · Runde ${a.roundNum || 1})</span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                    ${klState.partnerFallbackReady ? `
                        <button type="button" onclick="window.BlinkKursLobby.playBotFallback()"
                            class="px-3 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] transition">
                            Partner fehlt? Gegen Bot starten
                        </button>
                    ` : ''}
                    <button type="button" onclick="window.openKursLobbyPage()"
                        class="px-3 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-[11px] font-semibold text-slate-200 transition">
                        Kurs-Lobby
                    </button>
                </div>
            </div>
        `;
    }

    function renderKursLobbyUI() {
        const root = document.getElementById('kurs-lobby-root');
        if (!root) return;

        // 1. LEHRKRAFT-ANSICHT (BEAMER-DASHBOARD)
        if (klState.active && klState.role === 'teacher') {
            const shareUrl = klBuildShareUrl(klState.kursCode);
            const qrExpanded = Boolean(klState.qrExpanded);
            const qrSize = qrExpanded ? 288 : 164;
            const qrHtml = buildQrSvgHTML(shareUrl, qrSize);
            const onlineStudents = Array.from(klState.students.values()).filter(s => s.online);
            const count = onlineStudents.length;
            const duoPreview = Math.floor(count / 2);
            const hasOdd = count % 2 === 1;
            const activeModeMeta = klGetModeMeta(klState.mode);

            const isRaceEligible = klState.mode === 'daily' || klState.mode === 'sudoku';
            const isClassRace = isRaceEligible && klState.groupFormat === 'race';
            const formatLabel = isClassRace ? 'Alle (20–30 · Rangliste)' : '2er-Gruppen (1v1)';
            const isClassRaceActive = klState.phase === 'playing' && Boolean(klState.activeRaceCode);
            const raceBoard = crState.leaderboard || [];
            const raceFinishedCnt = raceBoard.filter(p => p.finished).length;

            const raceSection = isClassRaceActive ? `
                <div class="aceternity-bento-card p-6 sm:p-7 space-y-5">
                    <div class="kl-card-head flex flex-wrap items-center justify-between gap-3 pb-4">
                        <div class="flex items-center gap-3 min-w-0">
                            <span class="apple-set-title-badge" aria-hidden="true">
                                ${klModeIconSvg(klState.mode)}
                            </span>
                            <div class="min-w-0">
                                <div class="flex flex-wrap items-center gap-2">
                                    <h3 class="text-base sm:text-lg font-extrabold heading-font kl-heading truncate">
                                        Beamer-Rangliste
                                    </h3>
                                    <span class="g3-stat-pill">Runde ${klState.roundNum} · ${raceFinishedCnt}/${raceBoard.length} fertig</span>
                                </div>
                                <p class="text-[11.5px] kl-muted">${escHtml(activeModeMeta.label)} · Live-Wettrennen</p>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            ${crState.phase === 'playing' ? `
                                <button type="button" onclick="window.BlinkMultiplayer.crEndRound(); window.BlinkKursLobby.render();"
                                    class="modal-pill-cta px-4 py-2 rounded-full font-bold text-xs inline-flex items-center gap-1.5 transition">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                                    <span>Runde auswerten</span>
                                </button>
                            ` : `
                                <button type="button" onclick="window.BlinkKursLobby.startPairings()"
                                    class="modal-pill-cta px-4 py-2 rounded-full font-bold text-xs inline-flex items-center gap-1.5 transition">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 3l14 9-14 9V3z"/></svg>
                                    <span>Neue Runde starten</span>
                                </button>
                            `}
                            <button type="button" onclick="window.BlinkKursLobby.recallAll()"
                                class="g3-action-btn px-3.5 py-2 rounded-full font-semibold text-xs transition">
                                Alle in Lobby holen
                            </button>
                        </div>
                    </div>
                    ${raceBoard.length > 0 ? `
                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            ${raceBoard.map((p, idx) => {
                                const medal = idx === 0 ? '1.' : (idx === 1 ? '2.' : (idx === 2 ? '3.' : `#${idx + 1}`));
                                const pct = p.total > 0 ? Math.min(100, Math.round((p.progress / p.total) * 100)) : 0;
                                return `
                                    <div class="kl-pair-card rounded-2xl p-3 flex items-center gap-2.5">
                                        <span class="w-6 text-center text-xs font-extrabold mono shrink-0 kl-heading">${medal}</span>
                                        <span class="shrink-0">${renderAvatarSafe(p.profile, 24)}</span>
                                        <div class="min-w-0 flex-1">
                                            <div class="text-xs font-bold kl-heading truncate">${escHtml(p.name)}</div>
                                            <div class="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden mt-1">
                                                <div class="h-full rounded-full ${p.finished ? 'bg-emerald-400' : 'bg-cyan-400'}" style="width:${pct}%"></div>
                                            </div>
                                        </div>
                                        <div class="text-right mono shrink-0">
                                            <div class="text-xs font-extrabold kl-heading">${(p.score || 0).toLocaleString('de-DE')}</div>
                                            <div class="text-[9.5px] kl-muted">${p.finished && p.finishSec ? fmtSecondsMMSS(p.finishSec) : `${p.progress}/${p.total || '?'}`}</div>
                                        </div>
                                    </div>
                                `;
                            }).join('')}
                        </div>
                    ` : `
                        <div class="kl-empty-box py-6 text-center text-xs kl-muted mono rounded-xl">Teilnehmende verbinden sich mit dem Wettrennen…</div>
                    `}
                </div>
            ` : '';

            const finishedPairs = klState.pairs.filter(p => p.status === 'finished').length;
            const pairsSection = !isClassRaceActive && klState.phase === 'playing' && klState.pairs.length > 0 ? `
                <div class="aceternity-bento-card p-6 sm:p-7 space-y-5">
                    <div class="kl-card-head flex flex-wrap items-center justify-between gap-3 pb-4">
                        <div class="flex items-center gap-3 min-w-0">
                            <span class="apple-set-title-badge" aria-hidden="true">
                                ${klModeIconSvg(klState.mode)}
                            </span>
                            <div class="min-w-0">
                                <div class="flex flex-wrap items-center gap-2">
                                    <h3 class="text-base sm:text-lg font-extrabold heading-font kl-heading truncate">
                                        Aktive Zweiergruppen
                                    </h3>
                                    <span class="g3-stat-pill">Runde ${klState.roundNum} · ${finishedPairs}/${klState.pairs.length} fertig</span>
                                </div>
                                <p class="text-[11.5px] kl-muted">${escHtml(activeModeMeta.label)} · Live-Beamer-Übersicht</p>
                            </div>
                        </div>
                        <div class="flex flex-wrap items-center gap-2">
                            <button type="button" onclick="window.BlinkKursLobby.startPairings()"
                                class="modal-pill-cta px-4 py-2 rounded-full font-bold text-xs inline-flex items-center gap-1.5 transition">
                                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                                <span>Neue Runde mischen</span>
                            </button>
                            <button type="button" onclick="window.BlinkKursLobby.recallAll()"
                                class="g3-action-btn px-3.5 py-2 rounded-full font-semibold text-xs transition">
                                Alle in Lobby holen
                            </button>
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        ${klState.pairs.map(p => {
                            const badgeCls = p.status === 'finished'
                                ? 'g3-stat-pill is-done'
                                : (p.status === 'playing'
                                    ? 'g3-live-badge'
                                    : 'g3-stat-pill');
                            const badgeTxt = p.status === 'finished'
                                ? (p.winnerName ? `Sieger: ${escHtml(p.winnerName)}` : 'Beendet')
                                : (p.status === 'playing' ? 'Live' : 'Verbindet…');
                            return `
                                <div class="kl-pair-card rounded-2xl p-3.5 space-y-2.5">
                                    <div class="flex items-center justify-between gap-2">
                                        <span class="text-[10.5px] font-bold uppercase tracking-wider kl-muted mono">Tisch ${p.tableNum}</span>
                                        <span class="${badgeCls}">${badgeTxt}</span>
                                    </div>
                                    <div class="flex items-center justify-between gap-2">
                                        <div class="flex items-center gap-2 min-w-0 flex-1">
                                            <span class="shrink-0">${renderAvatarSafe(p.playerA.profile, 24)}</span>
                                            <span class="text-xs font-bold kl-heading truncate">${escHtml(p.playerA.name)}</span>
                                        </div>
                                        <span class="text-[10px] font-bold mono kl-muted shrink-0">${p.isBotMatch ? 'KI' : 'vs'}</span>
                                        <div class="flex items-center justify-end gap-2 min-w-0 flex-1">
                                            <span class="text-xs font-bold ${p.isBotMatch ? 'text-amber-400' : 'kl-heading'} truncate">${p.isBotMatch ? 'Bot / KI' : escHtml(p.playerB?.name || '')}</span>
                                            ${p.isBotMatch ? '' : `<span class="shrink-0">${renderAvatarSafe(p.playerB?.profile, 24)}</span>`}
                                        </div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            ` : '';

            root.innerHTML = `
                <div class="aceternity-bento-card p-6 sm:p-7 space-y-6">
                    <div class="kl-card-head flex flex-col lg:flex-row items-start justify-between gap-6 pb-6">
                        <!-- Links: Lobby-Infos, Kurs-Code & Aktionen -->
                        <div class="space-y-4 flex-1 min-w-0 w-full">
                            <div class="flex items-start justify-between gap-3">
                                <div class="flex items-center gap-3 min-w-0">
                                    <span class="apple-set-title-badge" aria-hidden="true">
                                        ${klModeIconSvg(klState.mode)}
                                    </span>
                                    <div class="min-w-0">
                                        <div class="flex flex-wrap items-center gap-2">
                                            <h2 class="text-lg sm:text-xl font-extrabold heading-font kl-heading truncate">
                                                ${escHtml(activeModeMeta.label)}
                                            </h2>
                                            <span class="g3-live-badge shrink-0">
                                                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                                Beamer-Lobby aktiv
                                            </span>
                                        </div>
                                        <p class="text-[11.5px] kl-muted mt-0.5">${escHtml(formatLabel)} · Bis zu 30 Teilnehmende</p>
                                    </div>
                                </div>
                            </div>

                            <div class="apple-inset-group">
                                <div class="flex flex-wrap items-center justify-between gap-3">
                                    <div class="space-y-0.5">
                                        <div class="g3-setting-label !pl-0">Kurs-Code</div>
                                        <div class="text-2xl sm:text-3xl font-extrabold mono tracking-[0.22em] kl-code-accent">
                                            ${escHtml(klState.kursCode)}
                                        </div>
                                    </div>
                                    <div class="flex flex-wrap items-center gap-2">
                                        <button type="button" onclick="window.BlinkMultiplayer.copyCode('${escHtml(klState.kursCode)}', this)"
                                            class="g3-action-btn px-3.5 py-2 rounded-full text-xs font-bold transition">
                                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>
                                            <span>Code kopieren</span>
                                        </button>
                                        <button type="button" onclick="window.BlinkMultiplayer.copyLink('${escHtml(shareUrl)}', this)"
                                            class="g3-action-btn px-3.5 py-2 rounded-full text-xs font-bold transition">
                                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path stroke-linecap="round" stroke-linejoin="round" d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>
                                            <span>Link kopieren</span>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div class="flex flex-wrap items-center justify-between gap-3">
                                <p class="text-xs kl-muted leading-relaxed max-w-xl">
                                    Teilnehmende scannen den QR-Code rechts oder geben unter <strong class="kl-heading">Kurs → Kurs-Lobby</strong> den Code <strong class="kl-heading mono">${escHtml(klState.kursCode)}</strong> ein.
                                </p>
                                <button type="button" onclick="window.BlinkKursLobby.leaveLobby()"
                                    class="kl-danger-btn px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition shrink-0">
                                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                                    <span>Lobby schließen</span>
                                </button>
                            </div>
                        </div>

                        <!-- Rechts: QR-Code-Karte (Klick zum Vergrößern/Verkleinern) -->
                        <button type="button" onclick="window.BlinkKursLobby.toggleQrSize()"
                            title="${qrExpanded ? 'Klicken zum Verkleinern' : 'Klicken zum Vergrößern'}"
                            class="kl-qr-card ${qrExpanded ? 'is-expanded' : ''} rounded-2xl p-3.5 flex flex-col items-center gap-2.5 shrink-0 self-center lg:self-start cursor-pointer text-center">
                            <div class="mp-qr-frame p-2.5 bg-white rounded-xl shadow-sm">${qrHtml}</div>
                            <div class="text-center">
                                ${qrExpanded ? `<div class="text-lg font-extrabold mono tracking-[0.22em] kl-code-accent">${escHtml(klState.kursCode)}</div>` : ''}
                                <span class="text-[10.5px] mono font-semibold kl-muted">${qrExpanded ? 'Klicken zum Verkleinern' : 'Klicken zum Vergrößern'}</span>
                            </div>
                        </button>
                    </div>

                    <!-- Verbundene Teilnehmende & Start-Button -->
                    <div class="kl-roster-panel rounded-2xl p-4 sm:p-5 space-y-4">
                        <div class="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <div class="flex items-center gap-2">
                                    <span class="text-sm font-extrabold kl-heading">
                                        ${count} ${count === 1 ? 'Teilnehmende/r' : 'Teilnehmende'} in der Lobby
                                    </span>
                                    <span class="g3-stat-pill">${count}/30</span>
                                </div>
                                <div class="text-xs kl-muted mono mt-0.5">
                                    ${count === 0
                                        ? 'Warte auf Beitritt per QR-Code oder Code-Eingabe…'
                                        : (isClassRace
                                            ? `Alle ${count} spielen gleichzeitig auf demselben Rätsel gegeneinander`
                                            : `${duoPreview} Zweiergruppe${duoPreview === 1 ? '' : 'n'}${hasOdd ? ' + 1× automatisch gegen Bot/KI (ungerade Anzahl)' : ' (geht glatt auf)'}`)}
                                </div>
                            </div>
                            <button type="button" onclick="window.BlinkKursLobby.startPairings()" ${count === 0 ? 'disabled' : ''}
                                class="modal-pill-cta px-5 py-2.5 rounded-full font-bold text-xs sm:text-sm tracking-wide inline-flex items-center gap-2 transition disabled:opacity-40 disabled:pointer-events-none">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 3l14 9-14 9V3z"/>
                                </svg>
                                <span>${isClassRace
                                    ? 'Klassen-Wettrennen starten'
                                    : (klState.roundNum > 0 ? 'Neue 2er-Gruppen auslosen & starten' : '2er-Gruppen auslosen & starten')}</span>
                            </button>
                        </div>

                        ${count > 0 ? `
                            <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                                ${onlineStudents.map(st => `
                                    <div class="kl-student-chip rounded-xl px-2.5 py-2 flex items-center gap-2 min-w-0">
                                        <span class="shrink-0">${renderAvatarSafe(st.profile, 24)}</span>
                                        <span class="text-xs font-bold kl-heading truncate flex-1">${escHtml(st.name)}</span>
                                        <button type="button" onclick="window.BlinkKursLobby.removeStudent('${escHtml(st.id)}')"
                                            title="Entfernen" class="kl-muted hover:text-rose-400 text-xs font-bold px-1">×</button>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `
                            <div class="kl-empty-box py-8 text-center text-xs kl-muted mono rounded-xl">
                                Sobald Teilnehmende den QR-Code scannen, erscheinen ihre Namen live hier.
                            </div>
                        `}
                    </div>
                </div>
                ${raceSection}
                ${pairsSection}
            `;
            return;
        }

        // 2. SCHÜLER-WARTEANSICHT (VERBUNDEN MIT LEHRKRAFT)
        if (klState.active && klState.role === 'student') {
            const modeMeta = klGetModeMeta(klState.mode);
            const onlineRoster = (klState.rosterList || []).filter(s => s.online);
            const lateWaiting = klState.phase === 'playing' && !klState.myAssignment;

            root.innerHTML = `
                <div class="aceternity-bento-card p-6 sm:p-9 space-y-6 text-center">
                    <div class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-xs font-extrabold text-cyan-300 mono mx-auto">
                        <span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
                        Verbunden mit Kurs ${escHtml(klState.kursCode)}
                    </div>

                    <div class="space-y-2 max-w-lg mx-auto">
                        <h2 class="text-2xl font-extrabold text-white heading-font">
                            ${lateWaiting ? 'Runde läuft bereits' : 'Du bist in der Kurs-Lobby!'}
                        </h2>
                        <p class="text-xs sm:text-sm text-slate-400 leading-relaxed">
                            ${lateWaiting
                                ? 'Sobald ein weiterer Mitschüler beitritt, werdet ihr automatisch gepaart – oder starte direkt ein Match gegen den Bot.'
                                : 'Lehne dich kurz zurück: Sobald die Lehrkraft die Zweiergruppen auslost, startet dein Spiel automatisch auf deinem Bildschirm.'}
                        </p>
                    </div>

                    <div class="kl-roster-panel rounded-2xl p-4 max-w-xl mx-auto space-y-3 text-left">
                        <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="text-slate-400 mono">Geplanter Spielmodus:</span>
                            <span class="font-extrabold text-cyan-300">${escHtml(modeMeta.label)}</span>
                        </div>
                        <div class="flex items-center justify-between gap-2 text-xs border-t border-white/[0.06] pt-2.5">
                            <span class="text-slate-400 mono">Dein Anzeigename:</span>
                            <span class="font-bold text-white">${escHtml(getMyNameSafe())}</span>
                        </div>
                        <div class="border-t border-white/[0.06] pt-2.5 space-y-2">
                            <div class="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mono">
                                Anwesend im Kurs (${onlineRoster.length})
                            </div>
                            <div class="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                                ${onlineRoster.map(st => `
                                    <span class="kl-student-chip inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${st.id === klState.myId ? 'border-cyan-400/60 text-cyan-200' : 'text-slate-200'}">
                                        ${renderAvatarSafe(st.profile, 16)}
                                        <span>${escHtml(st.name)}</span>
                                    </span>
                                `).join('')}
                            </div>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center justify-center gap-3 pt-1">
                        ${lateWaiting ? `
                            <button type="button" onclick="window.BlinkKursLobby.playBotFallback()"
                                class="modal-pill-cta px-5 py-2.5 rounded-full font-extrabold text-xs transition">
                                🤖 Jetzt gegen Bot mitspielen
                            </button>
                        ` : ''}
                        ${klState.myAssignment ? `
                            <button type="button" onclick="navigateTo('game')"
                                class="modal-pill-cta px-5 py-2.5 rounded-full font-extrabold text-xs transition">
                                ▶ Zurück zu deinem laufenden Spiel
                            </button>
                        ` : ''}
                        <button type="button" onclick="window.BlinkKursLobby.leaveLobby()"
                            class="px-4 py-2 rounded-full border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold transition">
                            Lobby verlassen
                        </button>
                    </div>
                </div>
            `;
            return;
        }

        // 3. START-ANSICHT (SCHÜLER BEITRETEN · LEHRKRAFT-KARTE NUR FÜR ADMIN-ACCOUNTS)
        const prefill = escHtml(klState.prefillCode || klLoadSavedStudentCode() || '');
        const curName = escHtml(getMyNameSafe());
        const isAdmin = klCanHostTeacherLobby();
        const adminUsername = (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getUsername === 'function')
            ? String(window.BlinkCloudAuth.getUsername() || '').trim()
            : '';
        const startRaceEligible = klState.mode === 'daily' || klState.mode === 'sudoku';

        const modeRowsHtml = KL_MODES.map(m => {
            const active = klState.mode === m.id;
            return `
                <button type="button" onclick="window.BlinkKursLobby.setMode('${m.id}')"
                    class="kl-mode-row g3-mode-btn ${m.accent || 'g3-accent-cyan'} ${active ? 'is-active' : ''}">
                    <span class="g3-mode-icon">${klModeIconSvg(m.id)}</span>
                    <span class="min-w-0 flex-1 text-left">
                        <span class="block text-[13px] font-bold truncate kl-mode-title">${escHtml(m.label)}</span>
                        <span class="block text-[10.5px] mono truncate kl-mode-sub">${escHtml(m.sub)}</span>
                    </span>
                    <span class="kl-mode-check" aria-hidden="true">
                        ${active
                            ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>'
                            : '<span class="kl-mode-radio"></span>'}
                    </span>
                </button>
            `;
        }).join('');

        const studentJoinCardHtml = `
            <div class="aceternity-bento-card p-6 sm:p-7 flex flex-col justify-between gap-5">
                <div class="space-y-4">
                    <div class="kl-card-head flex items-center justify-between gap-3 pb-4">
                        <div class="flex items-center gap-3 min-w-0">
                            <span class="apple-set-title-badge" aria-hidden="true">
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3"/>
                                </svg>
                            </span>
                            <div class="min-w-0">
                                <h2 class="text-lg sm:text-xl font-extrabold heading-font kl-heading truncate">
                                    Kurs-Lobby beitreten
                                </h2>
                                <p class="text-[11.5px] kl-muted">Mit 4-stelligem Beamer-Code</p>
                            </div>
                        </div>
                        <span class="g3-stat-pill shrink-0">Teilnehmende</span>
                    </div>

                    <p class="text-xs kl-muted leading-relaxed">
                        Gib deinen Namen und den 4-stelligen Code vom Beamer ein. Sobald die Kursleitung startet, öffnet sich dein Spiel automatisch.
                    </p>

                    <div class="g3-setting-block">
                        <div class="g3-setting-label">Zugangsdaten</div>
                        <div class="apple-inset-group">
                            <div class="kl-field-row">
                                <label for="kl-join-name-input" class="kl-field-label">Dein Name</label>
                                <input id="kl-join-name-input" type="text" maxlength="18" value="${curName}" placeholder="z. B. Lea"
                                    class="kl-field-input text-sm font-semibold">
                            </div>
                            <div class="kl-field-row">
                                <label for="kl-join-code-input" class="kl-field-label">Kurs-Code</label>
                                <input id="kl-join-code-input" type="text" maxlength="6" value="${prefill}" placeholder="ABCD"
                                    onkeydown="if(event.key==='Enter') window.BlinkKursLobby.joinFromInputs()"
                                    class="kl-field-input text-sm sm:text-base font-extrabold uppercase tracking-[0.22em] mono">
                            </div>
                        </div>
                    </div>
                </div>

                <div class="space-y-3 pt-1">
                    <button type="button" onclick="window.BlinkKursLobby.joinFromInputs()"
                        class="modal-pill-cta w-full py-3 px-5 rounded-full font-bold text-xs sm:text-sm tracking-wide inline-flex items-center justify-center gap-2 transition">
                        <span>Kurs-Lobby beitreten</span>
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-6-6l6 6-6 6"/>
                        </svg>
                    </button>
                    ${!isAdmin ? `
                        <div class="pt-2 border-t border-white/[0.06] text-center text-[11px] kl-muted">
                            Kursleitung?
                            <button type="button" onclick="toggleSettingsModal()" class="text-cyan-400 hover:underline font-semibold ml-1">
                                Mit Admin-Konto anmelden
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;

        if (!isAdmin) {
            root.innerHTML = `<div class="max-w-lg mx-auto">${studentJoinCardHtml}</div>`;
            return;
        }

        root.innerHTML = `
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <!-- Links: Als Schüler beitreten -->
                <div class="lg:col-span-5 flex flex-col [&>*]:flex-1">
                    ${studentJoinCardHtml}
                </div>

                <!-- Rechts: Als Admin / Kursleitung neue Kurs-Lobby eröffnen -->
                <div class="lg:col-span-7 aceternity-bento-card p-6 sm:p-7 flex flex-col justify-between gap-5">
                    <div class="space-y-4">
                        <div class="kl-card-head flex items-center justify-between gap-3 pb-4">
                            <div class="flex items-center gap-3 min-w-0">
                                <span class="apple-set-title-badge" aria-hidden="true">
                                    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                        <rect x="2" y="3" width="20" height="14" rx="2.5"/>
                                        <path stroke-linecap="round" stroke-linejoin="round" d="M8 21h8m-4-4v4"/>
                                    </svg>
                                </span>
                                <div class="min-w-0">
                                    <h2 class="text-lg sm:text-xl font-extrabold heading-font kl-heading truncate">
                                        Neue Kurs-Lobby eröffnen
                                    </h2>
                                    <p class="text-[11.5px] kl-muted">Für 20–30 Teilnehmende · QR-Code &amp; Beamer</p>
                                </div>
                            </div>
                            <span class="g3-live-badge shrink-0">
                                <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                                Admin${adminUsername ? ` · ${escHtml(adminUsername)}` : ''}
                            </span>
                        </div>

                        <div class="g3-setting-block">
                            <div class="g3-setting-label">Spielmodus wählen</div>
                            <div class="apple-inset-group kl-mode-list">
                                ${modeRowsHtml}
                            </div>
                        </div>

                        ${startRaceEligible ? `
                            <div class="g3-setting-block">
                                <div class="g3-setting-label">Kurs-Format</div>
                                <div class="g3-seg-rail">
                                    <button type="button" onclick="window.BlinkKursLobby.setGroupFormat('race')"
                                        class="g3-seg-btn ${klState.groupFormat === 'race' ? 'is-active' : ''}">
                                        Alle (20–30 · Rangliste)
                                    </button>
                                    <button type="button" onclick="window.BlinkKursLobby.setGroupFormat('duos')"
                                        class="g3-seg-btn ${klState.groupFormat === 'duos' ? 'is-active' : ''}">
                                        2er-Gruppen (1v1)
                                    </button>
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div class="pt-1">
                        <button type="button" onclick="window.BlinkKursLobby.createTeacherLobby()"
                            class="modal-pill-cta w-full py-3 px-5 rounded-full font-bold text-xs sm:text-sm tracking-wide inline-flex items-center justify-center gap-2 transition">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14m-7-7h14"/>
                            </svg>
                            <span>Neue Kurs-Lobby eröffnen</span>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    window.BlinkKursLobby = {
        isActive: () => Boolean(klState.active),
        getState: () => klState,
        createTeacherLobby: klCreateTeacherLobby,
        joinFromInputs: () => klJoinAsStudent(null, null),
        joinWithCode: (code) => klJoinAsStudent(code, null),
        leaveLobby: () => klLeaveLobby(false),
        setMode: klTeacherSetMode,
        setGroupFormat: klTeacherSetGroupFormat,
        toggleQrSize: klToggleQrSize,
        removeStudent: klTeacherRemoveStudent,
        startPairings: klTeacherStartPairings,
        recallAll: klTeacherRecallAll,
        playBotFallback: klStudentPlayBotNow,
        onPairRoomConnected: klOnPairRoomConnected,
        reportLocalMatchResult: klReportLocalMatchResult,
        setPrefillCode: (code) => {
            if (code) klState.prefillCode = String(code).trim().toUpperCase();
        },
        render: renderKursLobbyUI,
        renderBanner: renderStudentMatchBanner
    };

    function bootMultiplayerSuite() {
        injectSharedModals();
        enhanceArenaP2PHooks();
        enhanceVerhoerHooks();
        enhanceClassroomHooks();
        wireIdentityHooks();
        ensureStudentMatchBannerDOM();
        renderKursLobbyUI();
    }

    function getFullOnlineSession() {
        const s = getActiveOnlineSession();
        if (!s) return null;
        const paramKey = (s.kind === 'daily' || s.kind === 'sudoku') ? 'room' : 'join';
        const url = buildShareUrl(s.kind, paramKey, s.code);
        const base = {
            ...s,
            url,
            qrHtml: buildQrSvgHTML(url, 146)
        };
        if (s.kind === 'arena') {
            return {
                ...base,
                oppName: p2pState.oppName || '',
                oppProfile: p2pState.oppProfile || null
            };
        }
        if (s.kind === 'verhoer') {
            return {
                ...base,
                oppName: vhNet.oppName || '',
                oppProfile: vhNet.oppProfile || null
            };
        }
        const myCrId = crState.role === 'host' ? '__host__' : crState.myId;
        const oppCr = (crState.leaderboard || []).find(p => p.id !== myCrId) || null;
        return {
            ...base,
            is1v1: (crState.maxPlayers || 2) <= 2,
            maxPlayers: crState.maxPlayers || 2,
            oppName: oppCr ? oppCr.name : '',
            oppProfile: oppCr ? oppCr.profile : null,
            leaderboard: crState.leaderboard || [],
            myId: myCrId,
            timeLimitSec: crState.timeLimitSec,
            dailyVariant: crState.dailyVariant,
            sudokuEmptyCount: crState.sudokuEmptyCount,
            hostPlays: crState.hostPlays
        };
    }

    window.BlinkMultiplayer = {
        handleDeepLink,
        openHub: openUnifiedOnlineModal,
        closeHub: closeUnifiedOnlineModal,
        getSession: getActiveOnlineSession,
        getFullSession: getFullOnlineSession,
        getOnlineSettings: () => ({
            timeLimitSec: crState.timeLimitSec,
            dailyVariant: crState.dailyVariant,
            sudokuEmptyCount: crState.sudokuEmptyCount,
            hostPlays: crState.hostPlays
        }),
        copyCode: (code, btnEl) => copyTextToClipboard(code, `Raum-Code ${code} kopiert!`, btnEl, '✓ ' + escHtml(code)),
        copyLink: (url, btnEl) => copyTextToClipboard(url, 'Einladungslink kopiert!', btnEl, '✓ Kopiert!'),
        createInline: (modeId) => {
            if (!ONLINE_MODES.some(m => m.id === modeId)) return;
            mpHub.selectedMode = modeId;
            if (modeId === 'arena') hubCreateArenaRoom(true);
            else if (modeId === 'verhoer') vhNetCreateRoom(true);
            else crCreateRoom(modeId, true);
        },
        joinInline: (modeId, code) => {
            if (!ONLINE_MODES.some(m => m.id === modeId)) return;
            const clean = String(code || '').trim().toUpperCase();
            if (clean.length < 4) {
                if (typeof showSonnerToast === 'function') showSonnerToast('Bitte gib den 4-stelligen Raum-Code ein.', 'warn');
                return;
            }
            mpHub.selectedMode = modeId;
            if (modeId === 'arena') hubJoinArenaRoom(clean, true);
            else if (modeId === 'verhoer') vhNetJoinRoom(clean, true);
            else crJoinRoom(modeId, clean);
        },
        startSession: (modeId) => {
            if (modeId === 'arena') hubStartArenaMatch();
            else if (modeId === 'verhoer') vhHostStartOnlineMatch();
            else crHostStartRound();
        },
        leaveSession: (modeId) => {
            if (modeId === 'arena') hubDisconnectArena();
            else if (modeId === 'verhoer') vhNetDisconnect(false);
            else crLeaveRoom(false);
        },
        disconnectArena: hubDisconnectArena,
        vhResetH2H: resetVerhoerSeriesScore,
        vhDefenderPick: (slotIdx) => vhNetDispatchAction({ kind: 'DEFENDER_SHOW_CARD', idx: slotIdx }),
        crEndRound: () => crHostEndRound('Runde ausgewertet!'),
        crLeave: () => crLeaveRoom(false),
        crSetTime: crHostSetTimeLimit,
        crSetSudokuDiff: crHostSetSudokuDiff,
        crSetDailyVar: crHostSetDailyVariant,
        crToggleHostPlays: crHostToggleHostPlays
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootMultiplayerSuite);
    } else {
        bootMultiplayerSuite();
    }
})();