// ============================================================================
// BLINK KURS-FREIGABEN (ADMIN-STEUERUNG PRO SITZUNG · SUPABASE + LIVE-SYNC)
// Steuert zentral, welche Bereiche, Spielmodi und Sitzungen (1–8) für
// Teilnehmende freigeschaltet sind. Admins (jarne, saranoelle) sehen immer
// alles und können die Schüler-Ansicht per 1-Klick testen.
// ============================================================================
(function initBlinkCourseAccess() {
    if (window.__BLINK_COURSE_ACCESS_READY) return;
    window.__BLINK_COURSE_ACCESS_READY = true;

    const ADMIN_ACCOUNTS = new Set(['jarne', 'saranoelle']);
    const TABLE_NAME = 'blink_course_access';
    const ROW_ID = 'default';
    const LOCAL_CACHE_KEY = 'blink_course_access_cache_v1';

    const ALL_GAME_IDS = ['arena', 'cluster-arena', 'verhoer', 'daily', 'sudoku', 'endgame', 'cascade', 'deduction'];
    const DUEL_GAME_IDS = ['arena', 'cluster-arena', 'verhoer'];
    const PUZZLE_GAME_IDS = ['daily', 'sudoku', 'endgame', 'cascade', 'deduction'];

    const DEFAULT_CONFIG = {
        enabled: false,       // false = gesamte Website frei; true = Freigaben aktiv
        hideLocked: false,    // false = Schloss-Badge + ausgegraut; true = komplett ausblenden
        homeOnlySkt: false,   // false = alle 3 Startpage-Ebenen (SKT, Cluster, Hypercluster); true = nur SKT
        activeSession: 1,
        pages: {
            models: true,
            lab: false,
            ai: false,
            game: true
        },
        games: {
            arena: true,
            'cluster-arena': false,
            verhoer: false,
            daily: false,
            sudoku: false,
            endgame: false,
            cascade: false,
            deduction: false
        },
        lessons: [1]
    };

    // Didaktisch sinnvolle Presets für Sitzung 1 bis 8 (danach frei anpassbar)
    const SESSION_PRESETS = {
        1: { homeOnlySkt: true,  pages: { models: true, lab: false, ai: false, game: true }, games: { arena: true, 'cluster-arena': false, verhoer: false, daily: false, sudoku: false, endgame: false, cascade: false, deduction: false }, lessons: [1] },
        2: { homeOnlySkt: true,  pages: { models: true, lab: false, ai: false, game: true }, games: { arena: true, 'cluster-arena': false, verhoer: false, daily: true,  sudoku: false, endgame: false, cascade: false, deduction: false }, lessons: [1, 2] },
        3: { homeOnlySkt: false, pages: { models: true, lab: false, ai: false, game: true }, games: { arena: true, 'cluster-arena': true,  verhoer: true,  daily: true,  sudoku: false, endgame: false, cascade: false, deduction: false }, lessons: [1, 2, 3] },
        4: { homeOnlySkt: false, pages: { models: true, lab: true,  ai: false, game: true }, games: { arena: true, 'cluster-arena': true,  verhoer: true,  daily: true,  sudoku: false, endgame: true,  cascade: false, deduction: false }, lessons: [1, 2, 3, 4] },
        5: { homeOnlySkt: false, pages: { models: true, lab: true,  ai: false, game: true }, games: { arena: true, 'cluster-arena': true,  verhoer: true,  daily: true,  sudoku: true,  endgame: true,  cascade: false, deduction: false }, lessons: [1, 2, 3, 4, 5] },
        6: { homeOnlySkt: false, pages: { models: true, lab: true,  ai: true,  game: true }, games: { arena: true, 'cluster-arena': true,  verhoer: true,  daily: true,  sudoku: true,  endgame: true,  cascade: true,  deduction: false }, lessons: [1, 2, 3, 4, 5, 6] },
        7: { homeOnlySkt: false, pages: { models: true, lab: true,  ai: true,  game: true }, games: { arena: true, 'cluster-arena': true,  verhoer: true,  daily: true,  sudoku: true,  endgame: true,  cascade: true,  deduction: true  }, lessons: [1, 2, 3, 4, 5, 6, 7] },
        8: { homeOnlySkt: false, pages: { models: true, lab: true,  ai: true,  game: true }, games: { arena: true, 'cluster-arena': true,  verhoer: true,  daily: true,  sudoku: true,  endgame: true,  cascade: true,  deduction: true  }, lessons: [1, 2, 3, 4, 5, 6, 7, 8] }
    };

    const caState = {
        config: cloneConfig(DEFAULT_CONFIG),
        previewAsStudent: false,
        saving: false,
        dirty: false,
        loadedFromCloud: false,
        cloudTableMissing: false,
        lastSavedAt: null,
        lastSavedBy: '',
        realtimeChannel: null,
        guardsInstalled: false
    };

    function cloneConfig(src) {
        const c = src || DEFAULT_CONFIG;
        const lessons = Array.isArray(c.lessons)
            ? Array.from(new Set(c.lessons.map(n => Number(n)).filter(n => n >= 1 && n <= 8))).sort((a, b) => a - b)
            : [1];
        return {
            enabled: Boolean(c.enabled),
            hideLocked: Boolean(c.hideLocked),
            homeOnlySkt: Boolean(c.homeOnlySkt),
            activeSession: Math.max(1, Math.min(8, Number(c.activeSession) || 1)),
            pages: {
                models: c.pages?.models !== undefined ? Boolean(c.pages.models) : true,
                lab: c.pages?.lab !== undefined ? Boolean(c.pages.lab) : false,
                ai: c.pages?.ai !== undefined ? Boolean(c.pages.ai) : false,
                game: c.pages?.game !== undefined ? Boolean(c.pages.game) : true
            },
            games: {
                arena: c.games?.arena !== undefined ? Boolean(c.games.arena) : true,
                'cluster-arena': c.games?.['cluster-arena'] !== undefined ? Boolean(c.games['cluster-arena']) : Boolean(c.games?.arena),
                verhoer: c.games?.verhoer !== undefined ? Boolean(c.games.verhoer) : false,
                daily: c.games?.daily !== undefined ? Boolean(c.games.daily) : false,
                sudoku: c.games?.sudoku !== undefined ? Boolean(c.games.sudoku) : false,
                endgame: c.games?.endgame !== undefined ? Boolean(c.games.endgame) : false,
                cascade: c.games?.cascade !== undefined ? Boolean(c.games.cascade) : false,
                deduction: c.games?.deduction !== undefined ? Boolean(c.games.deduction) : false
            },
            lessons
        };
    }

    function escHtml(s) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(s);
        return String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    }

    function getUsername() {
        return (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getUsername === 'function')
            ? String(window.BlinkCloudAuth.getUsername() || '').trim().toLowerCase()
            : '';
    }

    function isAdmin() {
        const u = getUsername();
        return Boolean(u && ADMIN_ACCOUNTS.has(u));
    }

    // Greifen die Beschränkungen für den aktuellen Nutzer?
    function isRestrictedNow() {
        if (!caState.config.enabled) return false;
        if (isAdmin() && !caState.previewAsStudent) return false;
        // Wenn Schüler in einer aktiven Kurs-Lobby ein Match zugewiesen bekommen hat,
        // Spielzugang kurzzeitig durchlassen
        return true;
    }

    function isInActiveKursMatch() {
        if (!window.BlinkKursLobby || typeof window.BlinkKursLobby.getState !== 'function') return false;
        const ks = window.BlinkKursLobby.getState();
        return Boolean(ks && ks.active && ks.role === 'student' && ks.phase === 'playing');
    }

    function isPageAllowed(pageId) {
        if (!isRestrictedNow()) return true;
        if (pageId === 'home' || pageId === 'lesson') return true;
        if (pageId === 'game' && isInActiveKursMatch()) return true;
        if (pageId === 'basic-model' || pageId === 'advanced-model' || pageId === 'models') {
            return Boolean(caState.config.pages.models);
        }
        if (pageId === 'lab') return Boolean(caState.config.pages.lab);
        if (pageId === 'ai') return Boolean(caState.config.pages.ai);
        if (pageId === 'game') return Boolean(caState.config.pages.game);
        return true;
    }

    function isGameModeAllowed(modeId) {
        if (!isRestrictedNow()) return true;
        if (isInActiveKursMatch()) return true;
        if (!caState.config.pages.game) return false;
        if (ALL_GAME_IDS.includes(modeId)) return Boolean(caState.config.games[modeId]);
        return true;
    }

    function isLessonAllowed(lessonNum) {
        if (!isRestrictedNow()) return true;
        return caState.config.lessons.includes(Number(lessonNum));
    }

    function getFirstAllowedLesson() {
        if (caState.config.lessons.length > 0) return caState.config.lessons[0];
        return 1;
    }

    function getFirstAllowedGameMode() {
        for (const m of ALL_GAME_IDS) {
            if (caState.config.games[m]) return m;
        }
        return 'arena';
    }

    function notifyBlocked(label) {
        if (typeof showSonnerToast === 'function') {
            showSonnerToast(`${label} ist für die aktuelle Kurssitzung noch nicht freigeschaltet.`, 'info', 2800);
        }
    }

    // ------------------------------------------------------------------------
    // 1. SUPABASE LADEN, SPEICHERN & LIVE-REALTIME
    // ------------------------------------------------------------------------
    function saveLocalCache() {
        try {
            localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify({
                config: caState.config,
                lastSavedAt: caState.lastSavedAt,
                lastSavedBy: caState.lastSavedBy
            }));
        } catch (e) {}
    }

    function loadLocalCache() {
        try {
            const raw = localStorage.getItem(LOCAL_CACHE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.config) {
                caState.config = cloneConfig(parsed.config);
                caState.lastSavedAt = parsed.lastSavedAt || null;
                caState.lastSavedBy = parsed.lastSavedBy || '';
            }
        } catch (e) {}
    }

    function getSupabaseClient() {
        if (window.BlinkCloudAuth && typeof window.BlinkCloudAuth.getClient === 'function') {
            return window.BlinkCloudAuth.getClient();
        }
        return null;
    }

    async function fetchFromCloud() {
        const client = getSupabaseClient();
        if (!client) return false;
        try {
            const { data, error } = await client
                .from(TABLE_NAME)
                .select('config, updated_by, updated_at')
                .eq('id', ROW_ID)
                .maybeSingle();

            if (error) {
                if (error.code === '42P01' || String(error.message || '').includes('does not exist') || String(error.message || '').includes('schema cache')) {
                    caState.cloudTableMissing = true;
                }
                return false;
            }
            caState.cloudTableMissing = false;
            caState.loadedFromCloud = true;
            if (data && data.config) {
                if (!(isAdmin() && caState.dirty)) {
                    caState.config = cloneConfig(data.config);
                }
                caState.lastSavedAt = data.updated_at || null;
                caState.lastSavedBy = data.updated_by || '';
                saveLocalCache();
            }
            applyAllRestrictions();
            renderAdminPanel();
            return true;
        } catch (e) {
            return false;
        }
    }

    async function pushToCloud() {
        if (!isAdmin()) return false;
        caState.saving = true;
        renderAdminPanel();
        saveLocalCache();

        const client = getSupabaseClient();
        const nowIso = new Date().toISOString();
        const who = getUsername() || 'admin';
        caState.lastSavedAt = nowIso;
        caState.lastSavedBy = who;

        if (!client) {
            caState.saving = false;
            applyAllRestrictions();
            renderAdminPanel();
            if (typeof showSonnerToast === 'function') {
                showSonnerToast('Lokal gespeichert (Cloud-Client nicht verbunden).', 'warn');
            }
            return false;
        }

        try {
            const { error } = await client
                .from(TABLE_NAME)
                .upsert({
                    id: ROW_ID,
                    config: caState.config,
                    updated_by: who,
                    updated_at: nowIso
                }, { onConflict: 'id' });

            if (error) {
                console.warn('[BlinkCourseAccess] upsert error:', error);
                const msg = String(error.message || '');
                const isMissing = error.code === '42P01' || msg.includes('does not exist') || msg.includes('schema cache');
                caState.cloudTableMissing = isMissing;
                if (typeof showSonnerToast === 'function') {
                    const userMsg = isMissing
                        ? 'Supabase erkennt die Tabelle noch nicht (Schema-Cache). Bitte kurz „NOTIFY pgrst, \'reload schema\'“ ausführen.'
                        : `Supabase-Fehler (${error.code || 'RLS'}): ${msg || 'Zugriff verweigert'}`;
                    showSonnerToast(userMsg, 'warn', 5200);
                }
                caState.saving = false;
                applyAllRestrictions();
                renderAdminPanel();
                return false;
            }

            caState.cloudTableMissing = false;
            caState.loadedFromCloud = true;
            caState.dirty = false;
            saveLocalCache();
            if (typeof showSonnerToast === 'function') {
                showSonnerToast(
                    caState.config.enabled
                        ? `Kurs-Freigaben live veröffentlicht (Sitzung ${caState.config.activeSession}).`
                        : 'Alle Bereiche wieder für alle Teilnehmenden freigegeben.',
                    'success'
                );
            }
        } catch (e) {
            if (typeof showSonnerToast === 'function') {
                showSonnerToast('Speichern fehlgeschlagen – bitte Verbindung prüfen.', 'error');
            }
        } finally {
            caState.saving = false;
            applyAllRestrictions();
            renderAdminPanel();
        }
        return true;
    }

    function subscribeRealtime() {
        const client = getSupabaseClient();
        if (!client || caState.realtimeChannel) return;
        try {
            caState.realtimeChannel = client
                .channel('blink-course-access-live')
                .on('postgres_changes', {
                    event: '*',
                    schema: 'public',
                    table: TABLE_NAME,
                    filter: `id=eq.${ROW_ID}`
                }, (payload) => {
                    const row = payload && payload.new;
                    if (row && row.config) {
                        caState.config = cloneConfig(row.config);
                        caState.lastSavedAt = row.updated_at || new Date().toISOString();
                        caState.lastSavedBy = row.updated_by || '';
                        saveLocalCache();
                        applyAllRestrictions();
                        renderAdminPanel();
                    }
                })
                .subscribe();
        } catch (e) {}
    }

    // ------------------------------------------------------------------------
    // 2. UI-BESCHRÄNKUNGEN ANWENDEN (NAV, SPIELE, SITZUNGEN, PREVIEW-BANNER)
    // ------------------------------------------------------------------------
    function setLockVisual(el, locked, hideWhenLocked) {
        if (!el) return;
        const showLock = Boolean(locked && !hideWhenLocked);
        el.classList.toggle('ca-locked', showLock);
        el.classList.toggle('ca-hidden', Boolean(locked && hideWhenLocked));
        if (locked) {
            el.setAttribute('aria-disabled', 'true');
        } else {
            el.removeAttribute('aria-disabled');
        }
        // Echtes Inline-SVG-Schloss für obere Nav-Buttons, Sitzungs-Tabs, Startseiten-Karten & Spiele-Tabs (100 % sichtbar in Safari/Chrome)
        if (el.classList.contains('nav-item-clean') || /^lesson-tab-\d+$/.test(el.id || '') || /^home-lesson-card-\d+$/.test(el.id || '') || /^game-tab-/.test(el.id || '')) {
            let ic = el.querySelector(':scope > .ca-nav-lock');
            if (showLock) {
                if (!ic) {
                    ic = document.createElement('span');
                    ic.className = 'ca-nav-lock';
                    ic.setAttribute('aria-hidden', 'true');
                    ic.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
                    el.appendChild(ic);
                }
            } else if (ic) {
                ic.remove();
            }
        }
    }

    function renderPreviewBanner() {
        let banner = document.getElementById('ca-preview-banner');
        const show = isAdmin() && caState.previewAsStudent;
        if (!show) {
            if (banner) banner.remove();
            return;
        }
        if (!banner) {
            banner = document.createElement('div');
            banner.id = 'ca-preview-banner';
            banner.className = 'ca-preview-banner';
            document.body.appendChild(banner);
        }
        banner.innerHTML = `
            <div class="ca-preview-banner-inner">
                <span class="inline-flex items-center gap-2 text-xs font-bold">
                    <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
                    <span>Schüler-Ansicht aktiv${caState.config.enabled ? ` · Sitzung ${caState.config.activeSession}` : ' · Alle Bereiche offen'}</span>
                </span>
                <button type="button" onclick="window.BlinkCourseAccess.toggleStudentPreview()"
                    class="g3-action-btn px-3 py-1 rounded-full text-[11px] font-bold">
                    Vorschau beenden
                </button>
            </div>
        `;
    }

    function applyAllRestrictions() {
        const restricted = isRestrictedNow();
        const hide = Boolean(restricted && caState.config.hideLocked);

        // 1. Obere Hauptnavigation + Startseiten-Schnellverlinkungen
        const navMap = [
            { id: 'nav-btn-models', allowed: isPageAllowed('models') },
            { id: 'nav-btn-lab',    allowed: isPageAllowed('lab') },
            { id: 'nav-btn-ai',     allowed: isPageAllowed('ai') },
            { id: 'nav-btn-game',   allowed: isPageAllowed('game') },
            { id: 'home-ql-models', allowed: isPageAllowed('models') },
            { id: 'home-ql-game',   allowed: isPageAllowed('game') }
        ];
        navMap.forEach(({ id, allowed }) => {
            setLockVisual(document.getElementById(id), restricted && !allowed, hide);
        });

        // 2. Kurs-Sitzungen in der oberen Leiste (#lesson-tab-1..8) & auf der Startseite (#home-lesson-card-1..8)
        for (let i = 1; i <= 8; i++) {
            const lockedLesson = restricted && !isLessonAllowed(i);
            setLockVisual(document.getElementById(`lesson-tab-${i}`), lockedLesson, hide);
            setLockVisual(document.getElementById(`home-lesson-card-${i}`), lockedLesson, hide);
        }

        // 3. Alle 8 Spiele-Tabs aktualisieren
        ALL_GAME_IDS.forEach(modeId => {
            const allowed = isGameModeAllowed(modeId);
            const tabBtn = document.getElementById(`game-tab-${modeId}`);
            setLockVisual(tabBtn, restricted && !allowed, hide);
        });

        // 4. Sidebars neu rendern, damit Schloss-Icons & Admin-Menüpunkt synchron bleiben
        if (window.BlinkWorkspaceRails && typeof window.BlinkWorkspaceRails.syncAllRails === 'function') {
            window.BlinkWorkspaceRails.syncAllRails();
        }
        if (window.BlinkGameHub && typeof window.BlinkGameHub.refreshSidebar === 'function') {
            window.BlinkGameHub.refreshSidebar();
        }

        // 5. Nav-Indicator neu positionieren, falls Tabs ein-/ausgeblendet wurden
        if (typeof window.updateNavIndicator === 'function') {
            requestAnimationFrame(() => { try { window.updateNavIndicator(); } catch (e) {} });
            setTimeout(() => { try { window.updateNavIndicator(); } catch (e) {} }, 80);
        }

        // 5b. Startpage-Modus anwenden (Nur SKT vs. alle 3 Ebenen SKT / Cluster / Hypercluster)
        if (window.BlinkStrataHome && typeof window.BlinkStrataHome.setOnlySktMode === 'function') {
            window.BlinkStrataHome.setOnlySktMode(Boolean(restricted && caState.config.homeOnlySkt));
        }

        // 6. Falls Nutzer gerade auf einer nun gesperrten Seite ist → sanft umleiten
        if (restricted && typeof state !== 'undefined') {
            const cp = state.currentPage;
            if (cp && !isPageAllowed(cp)) {
                if (typeof window.openLessonPage === 'function') {
                    window.openLessonPage(getFirstAllowedLesson());
                } else if (typeof window.navigateTo === 'function') {
                    window.navigateTo('home');
                }
            } else if (cp === 'lesson' && state.lessonSubView === 'session' && !isLessonAllowed(state.currentLesson)) {
                if (typeof window.openLessonPage === 'function') {
                    window.openLessonPage(getFirstAllowedLesson());
                }
            } else if (cp === 'game') {
                const activeMode = (typeof labState !== 'undefined' && labState.activeGameTab)
                    ? (labState.activeGameTab === 'arena' && typeof gameState !== 'undefined' && gameState.ruleMode === 'cluster' ? 'cluster-arena' : labState.activeGameTab)
                    : null;
                if (activeMode && !isGameModeAllowed(activeMode)) {
                    const fallbackMode = getFirstAllowedGameMode();
                    if (window.BlinkGameHub && typeof window.BlinkGameHub.selectMode === 'function') {
                        window.BlinkGameHub.selectMode(fallbackMode);
                    } else if (typeof window.setGameSubTab === 'function') {
                        window.setGameSubTab(fallbackMode === 'cluster-arena' ? 'arena' : fallbackMode);
                    }
                }
            }
        }

        renderPreviewBanner();
    }

    // ------------------------------------------------------------------------
    // 3. ROUTING-GUARDS (FÄNGT KLICKS, STARTSEITEN-KARTEN & HASH-LINKS AB)
    // ------------------------------------------------------------------------
    function installRoutingGuards() {
        if (caState.guardsInstalled) return;
        caState.guardsInstalled = true;

        if (typeof window.navigateTo === 'function') {
            const origNav = window.navigateTo;
            window.navigateTo = function guardedNavigateTo(pageId) {
                if (!isPageAllowed(pageId)) {
                    const labels = {
                        'basic-model': 'Die 3D-Modelle',
                        'advanced-model': 'Die 3D-Modelle',
                        'models': 'Die 3D-Modelle',
                        'lab': 'Das Stochastik-Labor',
                        'ai': 'Das KI-Training',
                        'game': 'Der Spielbereich'
                    };
                    notifyBlocked(labels[pageId] || 'Dieser Bereich');
                    return;
                }
                return origNav.apply(this, arguments);
            };
        }

        if (typeof window.openModelsPage === 'function') {
            const origModels = window.openModelsPage;
            window.openModelsPage = function guardedOpenModelsPage() {
                if (!isPageAllowed('models')) {
                    notifyBlocked('Die 3D-Modelle');
                    return;
                }
                return origModels.apply(this, arguments);
            };
        }

        if (typeof window.openLessonPage === 'function') {
            const origLesson = window.openLessonPage;
            window.openLessonPage = function guardedOpenLessonPage(lessonNum) {
                const targetNum = Math.max(1, Math.min(8, Number(lessonNum) || 1));
                const accessRoot = document.getElementById('kurs-access-root');
                if (accessRoot) accessRoot.classList.add('hidden');
                if (!isLessonAllowed(targetNum)) {
                    // Wenn die gewünschte Sitzung gesperrt ist, automatisch erste erlaubte öffnen
                    if (typeof state !== 'undefined' && state.currentPage === 'lesson' && state.lessonSubView === 'session') {
                        notifyBlocked(`Sitzung ${targetNum}`);
                        return;
                    }
                    return origLesson.call(this, getFirstAllowedLesson());
                }
                return origLesson.apply(this, arguments);
            };
        }

        if (typeof window.openKursLobbyPage === 'function') {
            const origLobby = window.openKursLobbyPage;
            window.openKursLobbyPage = function guardedOpenKursLobbyPage() {
                const accessRoot = document.getElementById('kurs-access-root');
                if (accessRoot) accessRoot.classList.add('hidden');
                return origLobby.apply(this, arguments);
            };
        }

        if (typeof window.setGameSubTab === 'function') {
            const origSwitch = window.setGameSubTab;
            window.setGameSubTab = function guardedSetGameSubTab(tabId) {
                const modeKey = (tabId === 'arena' && typeof gameState !== 'undefined' && gameState.ruleMode === 'cluster') ? 'cluster-arena' : tabId;
                if (!isGameModeAllowed(modeKey) && !(tabId === 'arena' && (isGameModeAllowed('arena') || isGameModeAllowed('cluster-arena')))) {
                    const labels = {
                        arena: 'Blink',
                        'cluster-arena': 'Cluster-Arena',
                        verhoer: 'Das Verhör',
                        daily: 'Daily Challenge',
                        sudoku: 'Blink-Sudoku',
                        endgame: 'Endspiel',
                        cascade: 'Kaskade',
                        deduction: 'Deduktion'
                    };
                    notifyBlocked(labels[modeKey] || 'Dieser Spielmodus');
                    return;
                }
                return origSwitch.apply(this, arguments);
            };
        }
    }

    // ------------------------------------------------------------------------
    // 4. ADMIN-PANEL „FREIGABEN“ IM KURS-TAB (100 % BLINK-DESIGN)
    // ------------------------------------------------------------------------
    function openAdminAccessPage() {
        if (!isAdmin()) {
            if (typeof showSonnerToast === 'function') {
                showSonnerToast('Freigaben können nur mit einem Admin-Konto verwaltet werden.', 'warn');
            }
            return;
        }
        if (typeof state !== 'undefined') {
            state.lessonSubView = 'access';
        }
        const sessionCard = document.getElementById('lesson-session-card');
        const lobbyRoot = document.getElementById('kurs-lobby-root');
        const accessRoot = document.getElementById('kurs-access-root');
        if (sessionCard) sessionCard.classList.add('hidden');
        if (lobbyRoot) lobbyRoot.classList.add('hidden');
        if (accessRoot) accessRoot.classList.remove('hidden');

        // Sub-Header-Tabs neutralisieren, damit dort nicht fälschlich Sitzung 1 aktiv bleibt
        const lobbyTab = document.getElementById('lesson-tab-lobby');
        if (lobbyTab) { lobbyTab.classList.remove('pill-btn-active'); lobbyTab.classList.add('pill-btn-idle'); }
        for (let i = 1; i <= 8; i++) {
            const b = document.getElementById(`lesson-tab-${i}`);
            if (b) { b.classList.remove('pill-btn-active'); b.classList.add('pill-btn-idle'); }
        }
        const lessonPill = document.querySelector('#lesson-mode-tabs .sliding-pill-bg');
        if (lessonPill) lessonPill.style.opacity = '0';

        if (typeof window.navigateTo === 'function') {
            window.navigateTo('lesson');
        }
        renderAdminPanel();
        if (window.BlinkWorkspaceRails && typeof window.BlinkWorkspaceRails.syncAllRails === 'function') {
            window.BlinkWorkspaceRails.syncAllRails();
        }
        if (typeof window.updateNavIndicator === 'function') {
            requestAnimationFrame(() => window.updateNavIndicator());
            setTimeout(() => window.updateNavIndicator(), 80);
        }
    }

    function applySessionPreset(num) {
        const n = Math.max(1, Math.min(8, Number(num) || 1));
        const preset = SESSION_PRESETS[n];
        if (!preset) return;
        caState.config.enabled = true;
        caState.config.activeSession = n;
        caState.config.homeOnlySkt = Boolean(preset.homeOnlySkt);
        caState.config.pages = { ...preset.pages };
        caState.config.games = { ...preset.games };
        caState.config.lessons = [...preset.lessons];
        caState.dirty = true;
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function setEnabled(val) {
        caState.config.enabled = Boolean(val);
        caState.dirty = true;
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function setHideLocked(val) {
        caState.config.hideLocked = Boolean(val);
        caState.dirty = true;
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function setHomeOnlySkt(val) {
        caState.config.homeOnlySkt = Boolean(val);
        caState.dirty = true;
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function togglePage(key) {
        if (!(key in caState.config.pages)) return;
        caState.config.pages[key] = !caState.config.pages[key];
        caState.config.enabled = true;
        caState.dirty = true;
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function toggleGame(key) {
        if (!(key in caState.config.games)) return;
        caState.config.games[key] = !caState.config.games[key];
        caState.config.enabled = true;
        if (caState.config.games[key]) caState.config.pages.game = true;
        caState.dirty = true;
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function toggleGameGroup(groupKey) {
        const list = groupKey === 'duel' ? DUEL_GAME_IDS : PUZZLE_GAME_IDS;
        const allOn = Boolean(caState.config.pages.game) && list.every(k => Boolean(caState.config.games[k]));
        const nextVal = !allOn;
        list.forEach(k => { caState.config.games[k] = nextVal; });
        caState.config.enabled = true;
        if (nextVal) caState.config.pages.game = true;
        caState.dirty = true;
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function toggleLesson(num) {
        const n = Number(num);
        if (n < 1 || n > 8) return;
        const set = new Set(caState.config.lessons);
        if (set.has(n)) {
            if (set.size <= 1) {
                if (typeof showSonnerToast === 'function') {
                    showSonnerToast('Mindestens eine Kurssitzung sollte freigegeben bleiben.', 'info');
                }
                return;
            }
            set.delete(n);
        } else {
            set.add(n);
        }
        caState.config.lessons = Array.from(set).sort((a, b) => a - b);
        caState.config.enabled = true;
        caState.dirty = true;
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function toggleStudentPreview() {
        if (!isAdmin()) return;
        caState.previewAsStudent = !caState.previewAsStudent;
        if (typeof playSound === 'function') playSound('tick');
        applyAllRestrictions();
        renderAdminPanel();
    }

    function renderAdminPanel() {
        const root = document.getElementById('kurs-access-root');
        if (!root) return;
        if (!isAdmin()) {
            root.innerHTML = '';
            return;
        }

        const c = caState.config;
        const savedLabel = caState.lastSavedAt
            ? `Zuletzt veröffentlicht: ${new Date(caState.lastSavedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr${caState.lastSavedBy ? ` (${escHtml(caState.lastSavedBy)})` : ''}`
            : 'Noch nicht in der Cloud veröffentlicht';

        const duelRows = [
            { key: 'arena',         label: 'Blink',         tip: '60er-Standarddeck · 2 Stapel' },
            { key: 'cluster-arena', label: 'Cluster-Arena', tip: '25er-Hypercluster · 3 Stapel' },
            { key: 'verhoer',       label: 'Das Verhör',    tip: '125-Karten-Taktikduell' }
        ];

        const puzzleRows = [
            { key: 'daily',     label: 'Daily',     tip: 'Daily Challenge (Tagesrätsel)' },
            { key: 'sudoku',    label: 'Sudoku',    tip: 'Blink-Sudoku (5×5-Logikgitter)' },
            { key: 'endgame',   label: 'Endspiel',  tip: 'Optimale Restzüge finden' },
            { key: 'cascade',   label: 'Kaskade',   tip: 'Kettenreaktion planen' },
            { key: 'deduction', label: 'Deduktion', tip: 'Geheime Karte ermitteln' }
        ];

        const activeGamesCount = c.pages.game
            ? ALL_GAME_IDS.filter(k => Boolean(c.games[k])).length
            : 0;

        const checkSvg = '<svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>';
        const lockSvg = '<svg class="w-3 h-3 shrink-0 opacity-45" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>';

        const renderSubItem = (on, label, tip, onclickExpr) => `
            <button type="button" onclick="${onclickExpr}" title="${tip}"
                class="ca-tree-item ${on ? 'is-on' : ''}">
                <span class="truncate">${label}</span>
                ${on ? checkSvg : lockSvg}
            </button>
        `;

        const renderTopArea = (key, title, desc) => {
            const on = Boolean(c.pages[key]);
            return `
                <button type="button" onclick="window.BlinkCourseAccess.togglePage('${key}')"
                    class="ca-area-row">
                    <span class="min-w-0 flex items-baseline gap-2 truncate">
                        <span class="text-[13px] font-semibold kl-heading">${title}</span>
                        <span class="text-[11.5px] kl-muted truncate hidden sm:inline">${desc}</span>
                    </span>
                    <span class="ca-switch ${on ? 'is-on' : ''}" aria-hidden="true"><span></span></span>
                </button>
            `;
        };

        root.innerHTML = `
            <div class="aceternity-bento-card p-5 sm:p-6 space-y-5">
                <!-- 1. Kopfzeile: Titel, Master-Status & 2 klare Aktionen -->
                <div class="kl-card-head flex flex-wrap items-center justify-between gap-3 pb-4">
                    <div class="flex items-center gap-3 min-w-0">
                        <h2 class="text-base sm:text-lg font-semibold heading-font kl-heading truncate">Kurs-Freigaben</h2>
                        <span class="${c.enabled ? 'g3-live-badge' : 'g3-stat-pill'} shrink-0">
                            ${c.enabled ? `Aktiv · Sitzung ${c.activeSession}` : 'Alles offen'}
                        </span>
                    </div>

                    <div class="flex items-center gap-2">
                        <button type="button" onclick="window.BlinkCourseAccess.toggleStudentPreview()"
                            class="g3-action-btn px-3.5 py-2 rounded-full text-xs font-medium transition">
                            ${caState.previewAsStudent ? 'Vorschau beenden' : 'Schüler-Ansicht'}
                        </button>
                        <button type="button" onclick="window.BlinkCourseAccess.saveToCloud()" ${caState.saving ? 'disabled' : ''}
                            class="modal-pill-cta px-4 py-2 rounded-full font-semibold text-xs inline-flex items-center gap-1.5 transition disabled:opacity-50">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                            <span>${caState.saving ? 'Speichere…' : 'Veröffentlichen'}</span>
                        </button>
                    </div>
                </div>

                <!-- 2. Globale Steuerung (1 ruhige Leiste: Aktiv · Darstellung · Vorlage) -->
                <div class="ca-toolbar">
                    <button type="button" onclick="window.BlinkCourseAccess.setEnabled(${!c.enabled})" class="ca-toolbar-toggle">
                        <span class="text-xs font-medium kl-heading">Freigaben aktiv</span>
                        <span class="ca-switch ${c.enabled ? 'is-on' : ''}" aria-hidden="true"><span></span></span>
                    </button>

                    <div class="ca-toolbar-sep" aria-hidden="true"></div>

                    <button type="button" onclick="window.BlinkCourseAccess.setHideLocked(${!c.hideLocked})" class="ca-toolbar-toggle">
                        <span class="text-xs font-medium kl-heading">Gesperrtes ausblenden</span>
                        <span class="ca-switch ${c.hideLocked ? 'is-on' : ''}" aria-hidden="true"><span></span></span>
                    </button>

                    <div class="ca-toolbar-sep" aria-hidden="true"></div>

                    <button type="button" onclick="window.BlinkCourseAccess.setHomeOnlySkt(${!c.homeOnlySkt})" class="ca-toolbar-toggle"
                        title="An: Startseite zeigt nur das SKT · Aus: Alle 3 Ebenen (SKT, Cluster, Hypercluster) scrollbar">
                        <span class="text-xs font-medium kl-heading">Startpage: Nur SKT</span>
                        <span class="ca-switch ${c.homeOnlySkt ? 'is-on' : ''}" aria-hidden="true"><span></span></span>
                    </button>

                    <div class="ca-toolbar-sep hidden lg:block" aria-hidden="true"></div>

                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="text-xs kl-muted">Vorlage:</span>
                        <div class="ca-preset-strip">
                            ${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `
                                <button type="button" onclick="window.BlinkCourseAccess.applyPreset(${n})"
                                    title="Standard-Freigaben für Kurssitzung ${n} übernehmen"
                                    class="ca-preset-btn ${c.enabled && c.activeSession === n ? 'is-on' : ''}">${n}</button>
                            `).join('')}
                        </div>
                    </div>
                </div>

                <!-- 3. Klare Seiten-Hierarchie (exakt wie in der oberen Navigation) -->
                <div class="space-y-2 ${!c.enabled ? 'ca-tree-open-all' : ''}">
                    <!-- Bereich 1–3: Einzelne Hauptseiten -->
                    ${renderTopArea('models', 'Modelle', '2D- & 3D-Visualisierung')}
                    ${renderTopArea('lab', 'Labor', 'Stochastik-Simulationen & Clusterdichte')}
                    ${renderTopArea('ai', 'KI-Training', 'Eigene KIs & Arena-Karriere')}

                    <!-- Bereich 4: Kurs → Unterpunkte: Sitzungen 1–8 -->
                    <div class="ca-area-group">
                        <div class="ca-area-row ca-area-static">
                            <span class="min-w-0 flex items-baseline gap-2 truncate">
                                <span class="text-[13px] font-semibold kl-heading">Kurs</span>
                                <span class="text-[11.5px] kl-muted">Kurs-Lobby immer offen · ${c.lessons.length} von 8 Sitzungen frei</span>
                            </span>
                            <span class="text-[11px] font-medium kl-muted shrink-0">Immer sichtbar</span>
                        </div>
                        <div class="ca-tree-branch">
                            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                ${[1, 2, 3, 4, 5, 6, 7, 8].map(n => {
                                    const on = c.lessons.includes(n);
                                    return renderSubItem(on, `Sitzung ${n}`, `Kurssitzung ${n} ${on ? 'sperren' : 'freigeben'}`, `window.BlinkCourseAccess.toggleLesson(${n})`);
                                }).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- Bereich 5: Spielen → Unterpunkte: Duelle (3) & Rätsel (5) -->
                    <div class="ca-area-group">
                        <button type="button" onclick="window.BlinkCourseAccess.togglePage('game')" class="ca-area-row">
                            <span class="min-w-0 flex items-baseline gap-2 truncate">
                                <span class="text-[13px] font-semibold kl-heading">Spielen</span>
                                <span class="text-[11.5px] kl-muted">${activeGamesCount} von ${ALL_GAME_IDS.length} Modi freigegeben</span>
                            </span>
                            <span class="ca-switch ${c.pages.game ? 'is-on' : ''}" aria-hidden="true"><span></span></span>
                        </button>

                        <div class="ca-tree-branch space-y-3 ${!c.pages.game ? 'is-dimmed' : ''}">
                            <div class="space-y-1.5">
                                <div class="flex items-center justify-between">
                                    <span class="text-[11px] font-medium kl-muted">Duelle</span>
                                    <button type="button" onclick="window.BlinkCourseAccess.toggleGameGroup('duel')" class="ca-link-action">
                                        ${DUEL_GAME_IDS.every(k => Boolean(c.games[k]) && Boolean(c.pages.game)) ? 'Alle sperren' : 'Alle aktivieren'}
                                    </button>
                                </div>
                                <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                    ${duelRows.map(r => renderSubItem(Boolean(c.games[r.key]) && Boolean(c.pages.game), r.label, r.tip, `window.BlinkCourseAccess.toggleGame('${r.key}')`)).join('')}
                                </div>
                            </div>

                            <div class="space-y-1.5">
                                <div class="flex items-center justify-between">
                                    <span class="text-[11px] font-medium kl-muted">Rätsel</span>
                                    <button type="button" onclick="window.BlinkCourseAccess.toggleGameGroup('puzzle')" class="ca-link-action">
                                        ${PUZZLE_GAME_IDS.every(k => Boolean(c.games[k]) && Boolean(c.pages.game)) ? 'Alle sperren' : 'Alle aktivieren'}
                                    </button>
                                </div>
                                <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                                    ${puzzleRows.map(r => renderSubItem(Boolean(c.games[r.key]) && Boolean(c.pages.game), r.label, r.tip, `window.BlinkCourseAccess.toggleGame('${r.key}')`)).join('')}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Fußzeile -->
                <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.05] text-[11px] kl-muted">
                    <span>${savedLabel}</span>
                    <span>${caState.cloudTableMissing ? 'Hinweis: Tabelle blink_course_access fehlt' : 'Live-Sync über Supabase aktiv'}</span>
                </div>
            </div>
        `;
    }

    // ------------------------------------------------------------------------
    // 5. BOOT & PUBLIC API
    // ------------------------------------------------------------------------
    function bootCourseAccess() {
        loadLocalCache();
        installRoutingGuards();
        applyAllRestrictions();

        // Supabase-Client kann kurz nach DOMContentLoaded bereit sein
        let tries = 0;
        const waitForClient = setInterval(() => {
            tries++;
            if (getSupabaseClient() || tries > 25) {
                clearInterval(waitForClient);
                if (getSupabaseClient()) {
                    fetchFromCloud().then(() => subscribeRealtime());
                }
            }
        }, 200);

        window.addEventListener('focus', () => {
            if (getSupabaseClient()) fetchFromCloud();
        });
    }

    window.BlinkCourseAccess = {
        isAdmin,
        isRestrictedNow,
        isPageAllowed,
        isGameModeAllowed,
        isLessonAllowed,
        getConfig: () => cloneConfig(caState.config),
        openAdminPage: openAdminAccessPage,
        applyPreset: applySessionPreset,
        setEnabled,
        setHideLocked,
        setHomeOnlySkt,
        togglePage,
        toggleGame,
        toggleGameGroup,
        toggleLesson,
        toggleStudentPreview,
        saveToCloud: pushToCloud,
        refreshFromCloud: fetchFromCloud,
        applyAll: applyAllRestrictions,
        render: renderAdminPanel,
        onAuthChanged: () => {
            if (!isAdmin()) caState.previewAsStudent = false;
            applyAllRestrictions();
            renderAdminPanel();
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bootCourseAccess);
    } else {
        bootCourseAccess();
    }
})();
