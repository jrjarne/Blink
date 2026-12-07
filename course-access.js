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

    const DEFAULT_CONFIG = {
        enabled: false,       // false = gesamte Website frei; true = Freigaben aktiv
        hideLocked: false,    // false = Schloss-Badge + ausgegraut; true = komplett ausblenden
        activeSession: 1,
        pages: {
            models: true,
            lab: false,
            ai: false,
            game: true
        },
        games: {
            arena: true,
            verhoer: false,
            daily: false,
            sudoku: false
        },
        lessons: [1]
    };

    // Didaktisch sinnvolle Presets für Sitzung 1 bis 8 (danach frei anpassbar)
    const SESSION_PRESETS = {
        1: { pages: { models: true,  lab: false, ai: false, game: true  }, games: { arena: true,  verhoer: false, daily: false, sudoku: false }, lessons: [1] },
        2: { pages: { models: true,  lab: false, ai: false, game: true  }, games: { arena: true,  verhoer: false, daily: true,  sudoku: false }, lessons: [1, 2] },
        3: { pages: { models: true,  lab: false, ai: false, game: true  }, games: { arena: true,  verhoer: true,  daily: true,  sudoku: false }, lessons: [1, 2, 3] },
        4: { pages: { models: true,  lab: true,  ai: false, game: true  }, games: { arena: true,  verhoer: true,  daily: true,  sudoku: false }, lessons: [1, 2, 3, 4] },
        5: { pages: { models: true,  lab: true,  ai: false, game: true  }, games: { arena: true,  verhoer: true,  daily: true,  sudoku: true  }, lessons: [1, 2, 3, 4, 5] },
        6: { pages: { models: true,  lab: true,  ai: true,  game: true  }, games: { arena: true,  verhoer: true,  daily: true,  sudoku: true  }, lessons: [1, 2, 3, 4, 5, 6] },
        7: { pages: { models: true,  lab: true,  ai: true,  game: true  }, games: { arena: true,  verhoer: true,  daily: true,  sudoku: true  }, lessons: [1, 2, 3, 4, 5, 6, 7] },
        8: { pages: { models: true,  lab: true,  ai: true,  game: true  }, games: { arena: true,  verhoer: true,  daily: true,  sudoku: true  }, lessons: [1, 2, 3, 4, 5, 6, 7, 8] }
    };

    const caState = {
        config: cloneConfig(DEFAULT_CONFIG),
        previewAsStudent: false,
        saving: false,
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
            activeSession: Math.max(1, Math.min(8, Number(c.activeSession) || 1)),
            pages: {
                models: c.pages?.models !== undefined ? Boolean(c.pages.models) : true,
                lab: c.pages?.lab !== undefined ? Boolean(c.pages.lab) : false,
                ai: c.pages?.ai !== undefined ? Boolean(c.pages.ai) : false,
                game: c.pages?.game !== undefined ? Boolean(c.pages.game) : true
            },
            games: {
                arena: c.games?.arena !== undefined ? Boolean(c.games.arena) : true,
                verhoer: c.games?.verhoer !== undefined ? Boolean(c.games.verhoer) : false,
                daily: c.games?.daily !== undefined ? Boolean(c.games.daily) : false,
                sudoku: c.games?.sudoku !== undefined ? Boolean(c.games.sudoku) : false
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
        if (modeId === 'arena') return Boolean(caState.config.games.arena);
        if (modeId === 'verhoer') return Boolean(caState.config.games.verhoer);
        if (modeId === 'daily') return Boolean(caState.config.games.daily);
        if (modeId === 'sudoku') return Boolean(caState.config.games.sudoku);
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
        const order = ['arena', 'verhoer', 'daily', 'sudoku'];
        for (const m of order) {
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
                caState.config = cloneConfig(data.config);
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
        el.classList.toggle('ca-locked', Boolean(locked && !hideWhenLocked));
        el.classList.toggle('ca-hidden', Boolean(locked && hideWhenLocked));
        if (locked) {
            el.setAttribute('aria-disabled', 'true');
        } else {
            el.removeAttribute('aria-disabled');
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

        // 1. Obere Hauptnavigation
        const navMap = [
            { id: 'nav-btn-models', allowed: isPageAllowed('models') },
            { id: 'nav-btn-lab',    allowed: isPageAllowed('lab') },
            { id: 'nav-btn-ai',     allowed: isPageAllowed('ai') },
            { id: 'nav-btn-game',   allowed: isPageAllowed('game') }
        ];
        navMap.forEach(({ id, allowed }) => {
            setLockVisual(document.getElementById(id), restricted && !allowed, hide);
        });

        // 2. Kurs-Sitzungen in der oberen Leiste (#lesson-tab-1..8)
        for (let i = 1; i <= 8; i++) {
            const tab = document.getElementById(`lesson-tab-${i}`);
            setLockVisual(tab, restricted && !isLessonAllowed(i), hide);
        }

        // 3. Spiele-Tabs (#game-tab-arena, #game-tab-verhoer, #game-tab-daily, #game-tab-sudoku)
        ['arena', 'verhoer', 'daily', 'sudoku'].forEach(modeId => {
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
            setTimeout(() => { try { window.updateNavIndicator(); } catch (e) {} }, 40);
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
            } else if (cp === 'game' && state.gameTab && !isGameModeAllowed(state.gameTab)) {
                if (typeof window.switchGameTab === 'function') {
                    window.switchGameTab(getFirstAllowedGameMode());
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

        if (typeof window.switchGameTab === 'function') {
            const origSwitch = window.switchGameTab;
            window.switchGameTab = function guardedSwitchGameTab(tabId) {
                if (!isGameModeAllowed(tabId)) {
                    const labels = { arena: 'Blink & Cluster-Arena', verhoer: 'Das Verhör', daily: 'Daily Challenge', sudoku: 'Blink-Sudoku' };
                    notifyBlocked(labels[tabId] || 'Dieser Spielmodus');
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

        if (typeof window.navigateTo === 'function') {
            window.navigateTo('lesson');
        }
        renderAdminPanel();
        if (window.BlinkWorkspaceRails && typeof window.BlinkWorkspaceRails.syncAllRails === 'function') {
            window.BlinkWorkspaceRails.syncAllRails();
        }
    }

    function applySessionPreset(num) {
        const n = Math.max(1, Math.min(8, Number(num) || 1));
        const preset = SESSION_PRESETS[n];
        if (!preset) return;
        caState.config.enabled = true;
        caState.config.activeSession = n;
        caState.config.pages = { ...preset.pages };
        caState.config.games = { ...preset.games };
        caState.config.lessons = [...preset.lessons];
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function setEnabled(val) {
        caState.config.enabled = Boolean(val);
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function setHideLocked(val) {
        caState.config.hideLocked = Boolean(val);
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function togglePage(key) {
        if (!(key in caState.config.pages)) return;
        caState.config.pages[key] = !caState.config.pages[key];
        caState.config.enabled = true;
        if (typeof playSound === 'function') playSound('tick');
        renderAdminPanel();
        applyAllRestrictions();
    }

    function toggleGame(key) {
        if (!(key in caState.config.games)) return;
        caState.config.games[key] = !caState.config.games[key];
        caState.config.enabled = true;
        if (caState.config.games[key]) caState.config.pages.game = true;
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

        const pageRows = [
            { key: 'models', label: '3D-Modelle', sub: 'Basis-Modell, Hyper-Cluster & Würfel' },
            { key: 'game',   label: 'Spielen', sub: 'Spielbereich (einzelne Modi unten steuerbar)' },
            { key: 'lab',    label: 'Stochastik-Labor', sub: 'Simulationen & Wahrscheinlichkeiten' },
            { key: 'ai',     label: 'KI-Training', sub: 'Eigene KIs trainieren & Arena-Liga' }
        ];

        const gameRows = [
            { key: 'arena',   label: 'Blink & Cluster-Arena', sub: 'Standard (2 Stapel) & Cluster (3 Stapel)' },
            { key: 'verhoer', label: 'Das Verhör', sub: '125-Karten-Taktik' },
            { key: 'daily',   label: 'Daily Challenge', sub: 'Tagesrätsel' },
            { key: 'sudoku',  label: 'Blink-Sudoku', sub: '5×5-Logikrätsel' }
        ];

        root.innerHTML = `
            <div class="aceternity-bento-card p-6 sm:p-7 space-y-6">
                <div class="kl-card-head flex flex-wrap items-center justify-between gap-4 pb-5">
                    <div class="flex items-center gap-3 min-w-0">
                        <span class="apple-set-title-badge" aria-hidden="true">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                                <rect x="3" y="11" width="18" height="11" rx="2"/>
                                <path stroke-linecap="round" stroke-linejoin="round" d="M7 11V7a5 5 0 0110 0v4"/>
                            </svg>
                        </span>
                        <div class="min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                                <h2 class="text-lg sm:text-xl font-extrabold heading-font kl-heading truncate">
                                    Kurs-Freigaben
                                </h2>
                                <span class="${c.enabled ? 'g3-live-badge' : 'g3-stat-pill'} shrink-0">
                                    ${c.enabled ? `Aktiv · Sitzung ${c.activeSession}` : 'Alle Bereiche offen'}
                                </span>
                            </div>
                            <p class="text-[11.5px] kl-muted mt-0.5">Lege zentral fest, was Teilnehmende für die aktuelle Sitzung sehen dürfen.</p>
                        </div>
                    </div>

                    <div class="flex flex-wrap items-center gap-2">
                        <button type="button" onclick="window.BlinkCourseAccess.toggleStudentPreview()"
                            class="g3-action-btn px-3.5 py-2 rounded-full text-xs font-bold transition">
                            ${caState.previewAsStudent ? 'Schüler-Vorschau beenden' : 'Schüler-Ansicht testen'}
                        </button>
                        <button type="button" onclick="window.BlinkCourseAccess.saveToCloud()" ${caState.saving ? 'disabled' : ''}
                            class="modal-pill-cta px-5 py-2 rounded-full font-bold text-xs inline-flex items-center gap-1.5 transition disabled:opacity-50">
                            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                            <span>${caState.saving ? 'Speichere…' : 'Live veröffentlichen'}</span>
                        </button>
                    </div>
                </div>

                <!-- Modus & Darstellung -->
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="g3-setting-block">
                        <div class="g3-setting-label">Freigabe-Modus</div>
                        <div class="g3-seg-rail">
                            <button type="button" onclick="window.BlinkCourseAccess.setEnabled(false)"
                                class="g3-seg-btn ${!c.enabled ? 'is-active' : ''}">
                                Alles offen
                            </button>
                            <button type="button" onclick="window.BlinkCourseAccess.setEnabled(true)"
                                class="g3-seg-btn ${c.enabled ? 'is-active' : ''}">
                                Nach Sitzung steuern
                            </button>
                        </div>
                    </div>

                    <div class="g3-setting-block">
                        <div class="g3-setting-label">Gesperrte Bereiche für Schüler</div>
                        <div class="g3-seg-rail">
                            <button type="button" onclick="window.BlinkCourseAccess.setHideLocked(false)"
                                class="g3-seg-btn ${!c.hideLocked ? 'is-active' : ''}">
                                Mit Schloss anzeigen
                            </button>
                            <button type="button" onclick="window.BlinkCourseAccess.setHideLocked(true)"
                                class="g3-seg-btn ${c.hideLocked ? 'is-active' : ''}">
                                Komplett ausblenden
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Schnellwahl-Presets Sitzung 1..8 -->
                <div class="g3-setting-block">
                    <div class="g3-setting-label">Schnellwahl nach Kurssitzung (Preset laden)</div>
                    <div class="grid grid-cols-4 sm:grid-cols-8 gap-2">
                        ${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `
                            <button type="button" onclick="window.BlinkCourseAccess.applyPreset(${n})"
                                class="g3-mode-btn kl-mode-tile g3-accent-cyan justify-center !px-2 !py-2 ${c.enabled && c.activeSession === n ? 'is-active' : ''}">
                                <span class="mono text-xs font-extrabold">S${n}</span>
                            </button>
                        `).join('')}
                    </div>
                </div>

                <!-- Einzel-Freigaben: Bereiche & Spielmodi -->
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div class="g3-setting-block">
                        <div class="g3-setting-label">Hauptbereiche (Start &amp; Kurs-Lobby bleiben immer offen)</div>
                        <div class="apple-inset-group">
                            ${pageRows.map(row => {
                                const on = Boolean(c.pages[row.key]);
                                return `
                                    <button type="button" onclick="window.BlinkCourseAccess.togglePage('${row.key}')"
                                        class="w-full flex items-center justify-between gap-3 text-left transition">
                                        <span class="min-w-0">
                                            <span class="block text-[13px] font-bold kl-heading">${row.label}</span>
                                            <span class="block text-[11px] kl-muted">${row.sub}</span>
                                        </span>
                                        <span class="ca-switch ${on ? 'is-on' : ''}" aria-hidden="true"><span></span></span>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>

                    <div class="g3-setting-block">
                        <div class="g3-setting-label">Spielmodi (unter „Spielen“)</div>
                        <div class="apple-inset-group">
                            ${gameRows.map(row => {
                                const on = Boolean(c.games[row.key]) && Boolean(c.pages.game);
                                return `
                                    <button type="button" onclick="window.BlinkCourseAccess.toggleGame('${row.key}')"
                                        class="w-full flex items-center justify-between gap-3 text-left transition">
                                        <span class="min-w-0">
                                            <span class="block text-[13px] font-bold kl-heading">${row.label}</span>
                                            <span class="block text-[11px] kl-muted">${row.sub}</span>
                                        </span>
                                        <span class="ca-switch ${on ? 'is-on' : ''}" aria-hidden="true"><span></span></span>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </div>

                <!-- Kurssitzungen 1–8 -->
                <div class="g3-setting-block">
                    <div class="g3-setting-label">Freigegebene Kurssitzungen (1–8)</div>
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        ${[1, 2, 3, 4, 5, 6, 7, 8].map(n => {
                            const on = c.lessons.includes(n);
                            return `
                                <button type="button" onclick="window.BlinkCourseAccess.toggleLesson(${n})"
                                    class="g3-mode-btn kl-mode-tile g3-accent-amber ${on ? 'is-active' : ''}">
                                    <span class="g3-mode-icon mono text-[10.5px] font-extrabold">U${n}</span>
                                    <span class="min-w-0 flex-1 text-xs font-bold kl-heading">Sitzung ${n}</span>
                                    <span class="kl-mode-check" aria-hidden="true">
                                        ${on
                                            ? '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>'
                                            : '<svg class="w-3.5 h-3.5 opacity-55" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>'}
                                    </span>
                                </button>
                            `;
                        }).join('')}
                    </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07] text-[11px] kl-muted mono">
                    <span>${savedLabel}</span>
                    <span>${caState.cloudTableMissing ? 'Hinweis: Tabelle blink_course_access noch in Supabase anlegen' : 'Live-Sync über Supabase aktiv'}</span>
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
        togglePage,
        toggleGame,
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
