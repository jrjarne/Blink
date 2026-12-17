// ============================================================================
// KURSSITZUNG 08: ABSCHLUSSSITZUNG (PLAYTESTING, FINALE & FRAGEN-RÜCKBLICK)
// Ausgerichtet an Kurs_Blink_Komplett.pptx (Folien 51–55) · 3×5 Aufgaben
// ============================================================================
(function initBlinkLesson08() {
    if (window.BlinkLesson08) return;
    const S = window.BlinkLessonShared;
    if (!S) return;

    const STORAGE_KEY = 'blink_lesson_08_v1';
    const API = 'BlinkLesson08';

    // 1. PLAYTEST-DIAGNOSE (1–5 · Folie 52)
    const PLAYTEST_QUIZ = [
        {
            tag: 'Diagnose 1 · Zu wenig Tempo',
            prompt: 'Im Playtest einer neuen Cluster-Variante dauert jede Runde 15 Minuten, weil kaum jemand ein komplettes Cluster auf der Hand sammelt. Welche kleine Anpassung hilft sofort?',
            options: [
                { id: 'hc',  text: 'Auf das 25er-Hyper-Cluster-Deck wechseln ODER offene Tausch-/Auslage-Aktionen (wie SKTs) einführen, damit die Clusterdichte steigt!' },
                { id: '250', text: 'Das Deck auf 250 Karten verdoppeln.' },
                { id: '2h',  text: 'Handlimit auf 2 Karten senken.' },
                { id: 'none', text: 'Gar nichts ändern.' }
            ],
            answer: 'hc',
            explain: 'Richtig! Höhere Clusterdichte (Hyper-Cluster) oder Zwischenziele (SKTs) lösen zähe Sammelphasen sofort auf.'
        },
        {
            tag: 'Diagnose 2 · Unklare Streitfrage',
            prompt: 'Zwei Gruppen spielen dasselbe neue Spiel — und bei beiden entsteht mitten im Spiel Streit, ob man eine gerade abgelegte Karte sofort wieder aufnehmen darf. Was ist der beste Fix?',
            options: [
                { id: 'clar', text: 'Genau 1 klaren Satz in der Anleitung ergänzen („Die soeben abgeworfene Karte darf nicht im selben Zug zurückgenommen werden“).' },
                { id: 'del',  text: 'Den gesamten Ablagestapel abschaffen.' },
                { id: 'ref',  text: 'Immer einen Schiedsrichter danebenstellen.' },
                { id: 'ign',  text: 'Die Gruppen einfach weiterstreiten lassen.' }
            ],
            answer: 'clar',
            explain: 'Genau dafür ist Playtesting mit fremden Spielenden da: Unausgesprochene Annahmen werden sichtbar und lassen sich mit einem einzigen klaren Satz heilen!'
        },
        {
            tag: 'Diagnose 3 · Dauer-Deadlock',
            prompt: 'In einer rundenbasierten Variante mit strenger Ablegeregel bleiben nach 6 Zügen beide Personen ohne legalen Zug stecken. Welche Minimal-Regel rettet das Spiel?',
            options: [
                { id: 'pass', text: 'Eine klare Stocken-Regel: Kann man nicht ablegen, zieht man 1 Karte nach (oder tauscht 1 Handkarte mit dem Stapel).' },
                { id: 'restart', text: 'Bei jedem Stocken das komplette Spiel neu mischen.' },
                { id: 'end', text: 'Sofort unentschieden abbrechen.' },
                { id: 'all', text: 'Einfach jede beliebige Karte immer erlauben.' }
            ],
            answer: 'pass',
            explain: 'Schlank und wirksam — eine einzige Fallback-Aktion verhindert Sackgassen, ohne die eigentliche Mathe-Regel aufzuweichen.'
        },
        {
            tag: 'Diagnose 4 · Gutes Feedback formulieren',
            prompt: 'Welche Art von Playtest-Feedback hilft einem Designer-Team am meisten beim Nachjustieren?',
            options: [
                { id: 'spec', text: 'Konkretes „+“ & „–“: Benennen, WAS genau Spaß gemacht hat und in WELCHER Situation es gehakt hat — plus eine kleine konkrete Idee.' },
                { id: 'bad',  text: 'Nur „War irgendwie komisch.“' },
                { id: 'rew',  text: 'Das komplette Spiel durch ein völlig anderes ersetzen.' },
                { id: 'ok',   text: 'Aus Höflichkeit gar keine Schwachstelle nennen.' }
            ],
            answer: 'spec',
            explain: 'Perfekt! Konstruktives +/–-Feedback (Folie 52) hilft Teams gezielt an den echten Stellschrauben (Mechanics) zu drehen.'
        },
        {
            tag: 'Diagnose 5 · Profi · Weniger ist mehr',
            prompt: 'Eine Gruppe merkt im Playtest, dass eine Zusatz-Sonderregel (Bonuspunkte für blaue Sterne) im Spiel ständig vergessen wird und niemandem fehlt. Was ist die beste Entscheidung?',
            options: [
                { id: 'cut',  text: 'Mutig streichen! Gutes Spieldesign ist fertig, wenn man nichts mehr WEGLASSEN kann.' },
                { id: 'more', text: 'Noch drei weitere Sonderregeln für andere Farben ergänzen.' },
                { id: 'pen',  text: 'Strafpunkte fürs Vergessen einführen.' },
                { id: 'big',  text: 'Die Regel doppelt so groß drucken.' }
            ],
            answer: 'cut',
            explain: 'Die goldene Regel im Spieldesign! Jede gestrichene Regel, die nichts zum Spaß beiträgt, macht das Spiel klarer, schneller und eleganter.'
        }
    ];

    // 2. BLINK-MEISTERPRÜFUNG TEIL 1 (SITZUNG 1–4 VERNETZT) (1–5)
    const FINALE1_QUIZ = [
        {
            tag: 'Finale I · 1 (Tupel & Vollraum)',
            prompt: 'Warum modellieren wir eine Blink-Karte als geordnetes Tripel (x₁, x₂, x₃) statt als Menge {x₁, x₂, x₃}?',
            options: [
                { id: 'pos', text: 'Weil im Tripel jede Position eindeutig ein Merkmal trägt und doppelte Ziffern wie (3, 3, 3) erhalten bleiben.' },
                { id: 'ord', text: 'Weil Mengen keine Zahlen enthalten dürfen.' },
                { id: 'sm',  text: 'Weil ein Tripel weniger Karten ergibt als eine Menge.' },
                { id: 'rnd', text: 'Beide Schreibweisen sind vollständig identisch.' }
            ],
            answer: 'pos',
            explain: 'Sitzt perfekt (Sitzung 1 & 2)! In einer Menge würde {3, 3, 3} zu {3} kollabieren und man wüsste nicht mehr, welches Merkmal welchen Wert hat.'
        },
        {
            tag: 'Finale I · 2 (Relationseigenschaften)',
            prompt: 'Vergleiche Match-Relation (~_M) und Cluster-Relation (~_C). Welche Eigenschaft teilen BEIDE Relationen — und welche gilt bei KEINER von beiden?',
            options: [
                { id: 'sym_nt', text: 'Beide sind SYMMETRISCH ✓ — und KEINE der beiden ist transitiv ✗!' },
                { id: 'ref_tr', text: 'Beide sind reflexiv ✓ und transitiv ✓.' },
                { id: 'only_r', text: 'Beide sind reflexiv ✓, aber nicht symmetrisch ✗.' },
                { id: 'none',   text: 'Sie haben gar keine gemeinsame Eigenschaft.' }
            ],
            answer: 'sym_nt',
            explain: 'Souverän! Der einzige Unterschied bei den 3 Standard-Eigenschaften ist die Reflexivität (~_M reflexiv ✓, ~_C irreflexiv ✗)!'
        },
        {
            tag: 'Finale I · 3 (Match- & Komplementärgraph)',
            prompt: 'Eine 7-Karten-Menge hat im Match-Graph G genau 14 Kanten. Wie viele Kanten hat ihr Cluster-Graph Ḡ?',
            options: [
                { id: '7',  text: '21 − 14 = 7 Kanten' },
                { id: '14', text: '14 Kanten' },
                { id: '21', text: '21 Kanten' },
                { id: '28', text: '28 Kanten' }
            ],
            answer: '7',
            explain: 'Perfekt gerechnet (Sitzung 3 & 4)! In 7 Knoten gibt es maximal 7·6/2 = 21 Paare → |E(Ḡ)| = 21 − 14 = 7!'
        },
        {
            tag: 'Finale I · 4 (Handschlaglemma)',
            prompt: 'In einem Match-Graph aus 6 Karten haben die Knoten die Grade (5, 3, 3, 2, 2, 1). Wie viele Kanten gibt es im zugehörigen CLUSTER-Graph Ḡ?',
            options: [
                { id: '7',  text: '7 Kanten (denn |E(G)| = 16/2 = 8, und 15 − 8 = 7!)' },
                { id: '8',  text: '8 Kanten' },
                { id: '15', text: '15 Kanten' },
                { id: '16', text: '16 Kanten' }
            ],
            answer: '7',
            explain: 'Genial kombiniert! Gradsumme in G = 16 → |E(G)| = 8. Maximal gibt es 6·5/2 = 15 Kanten → im Cluster-Graph Ḡ bleiben 15 − 8 = 7 Kanten!'
        },
        {
            tag: 'Finale I · 5 (Profi · Dualität)',
            prompt: 'Ein Knoten v ist im Match-Graph von 6 Karten mit allen 5 anderen verbunden (deg_G(v) = 5). Kann v Teil eines Clusters innerhalb dieser 6 Karten sein?',
            options: [
                { id: 'no',  text: 'Nein! In Ḡ hat v den Grad 5 − 5 = 0 (isoliert) — er clustert mit keiner einzigen der anderen 5 Karten!' },
                { id: 'yes', text: 'Ja, sogar mit jeder beliebigen anderen Karte.' },
                { id: 'skt', text: 'Zumindest in einem SKT.' },
                { id: 'dep', text: 'Das hängt von der Farbe von v ab.' }
            ],
            answer: 'no',
            explain: 'Blitzschnell über den Komplementärgraph bewiesen! deg_G(v) = 5 ⇔ deg_Ḡ(v) = 0 → v kann in keinem einzigen Cluster-Paar vorkommen!'
        }
    ];

    // 3. BLINK-MEISTERPRÜFUNG TEIL 2 (SITZUNG 5–7 VERNETZT) (1–5)
    const FINALE2_QUIZ = [
        {
            tag: 'Finale II · 1 (125er-Deck)',
            prompt: 'Wie viele gültige Startkartentrios (SKTs) enthalten eine fest gewählte Karte k im 125er-Deck?',
            options: [
                { id: '864',  text: '(64 · 27) / 2 = 864 SKTs!' },
                { id: '1728', text: '64 · 27 = 1.728 SKTs' },
                { id: '64',   text: '64 SKTs' },
                { id: '27',   text: '27 SKTs' }
            ],
            answer: '864',
            explain: 'Meisterhaft! Zu k passen 4³ = 64 zweite Karten, zu beiden dann 3³ = 27 dritte Karten; da die Reihenfolge der beiden Partner egal ist, teilen wir durch 2: (64·27)/2 = 864!'
        },
        {
            tag: 'Finale II · 2 (Vektoren mod 5)',
            prompt: 'Berechne im ℤ₅³ die 4. Karte auf der strengen Cluster-Geraden g(t) = (2, 4, 1) + t · (3, 1, 2) (mod 5) für t = 3!',
            options: [
                { id: 'a', text: '(1, 2, 2)' },
                { id: 'b', text: '(0, 2, 0)' },
                { id: 'c', text: '(4, 1, 3)' },
                { id: 'd', text: '(3, 0, 4)' }
            ],
            answer: 'a',
            explain: 'Exakt gerechnet! x₁: 2 + 9 = 11 ≡ 1 · x₂: 4 + 3 = 7 ≡ 2 · x₃: 1 + 6 = 7 ≡ 2 → (1, 2, 2)!'
        },
        {
            tag: 'Finale II · 3 (Die 155 Ebenen)',
            prompt: 'Welche Aussage über die 155 Ebenen im ℤ₅³ ist VOLLSTÄNDIG richtig?',
            options: [
                { id: 'all', text: '15 Koordinatenebenen (0 Cluster) + 60 Hyper-Cluster (120 Cluster, genau 1 Null in n) + 80 MDS-Ebenen (15 Cluster, 0 Nullen in n) = 155.' },
                { id: 'eq',  text: 'Alle 155 Ebenen enthalten exakt 120 Cluster.' },
                { id: 'no0', text: 'Hyper-Cluster erkennt man an 0 Nullen im Normalenvektor.' },
                { id: '125', text: 'Es gibt insgesamt nur 125 Ebenen.' }
            ],
            answer: 'all',
            explain: '100 % treffsicher — das gesamte ℤ₅³-Ebenen-Universum im Kopf!'
        },
        {
            tag: 'Finale II · 4 (Cluster-Arena & Das Verhör)',
            prompt: 'Welche mathematische Gemeinsamkeit verbindet das Ablegen in der „Cluster-Arena“ und das Tauschen am Gegner-SKT in „Das Verhör“?',
            options: [
                { id: 'skt', text: 'Beide erhalten exakt die SKT-Invariante: Die neue Karte muss mit den beiden bleibenden Karten des Trios clustern (d_H = 3)!' },
                { id: 'sim', text: 'Beide werden ohne Züge gleichzeitig gespielt.' },
                { id: '60',  text: 'Beide nutzen das 60er-Blink-Deck.' },
                { id: 'm2',  text: 'Beide erfordern immer genau 2 gleiche Merkmale.' }
            ],
            answer: 'skt',
            explain: 'Richtig! Ein einziges klares mathematisches Konzept (SKT-Invariante) erzeugt in zwei Spielen völlig unterschiedliche Aesthetics (Speed vs. Taktik)!'
        },
        {
            tag: 'Finale II · 5 (Kurs-Motto · Folie 54)',
            prompt: 'Welcher rote Faden zog sich durch alle 8 Sitzungen unseres Blink-Kurses?',
            options: [
                { id: 'arc', text: 'Spielen → Modellieren (Tripel, Relationen, Graphen, ℤ₅³) → Gestalten (MDA & eigene Spielvarianten)!' },
                { id: 'calc', text: 'Auswendiglernen von 500 Rechenformeln ohne Praxis.' },
                { id: 'rnd', text: 'Reines Glücksspiel ohne mathematische Struktur.' },
                { id: 'only1', text: 'Nur das Grundspiel Blink ohne Variationen.' }
            ],
            answer: 'arc',
            explain: 'Herzlichen Glückwunsch zur Blink-Meisterprüfung! Vom ersten Spielzug bis zum eigenen mathematischen Kartenspiel!'
        }
    ];

    const DEFAULT_STATE = {
        ptIdx: 0, ptAnswers: {},
        f1Idx: 0, f1Answers: {},
        f2Idx: 0, f2Answers: {},
        playtest: {
            gameName: '',
            fun: 4, clarity: 4, fairness: 4, math: 4,
            plus: '', minus: '',
            sentAt: null
        },
        reviewTab: 1, // 1 = Sitzung 1 Forschungsfragen, 7 = Sitzung 7 Offene Fragen
        checkedReviewIds: [],
        feedbackText: '', feedbackSentAt: null
    };

    let st = loadState();
    const subs = S.createSubmissionController(8, {
        obsLabel: 'Playtesting-Protokolle',
        qLabel: 'Kurs-Feedback'
    });

    // Cross-Session Fragen-Board (Sitzung 1 + Sitzung 7) — isoliert gerendert!
    const crossReview = {
        attempted: false,
        loading: false,
        tableMissing: false,
        items: []
    };

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                return {
                    ...DEFAULT_STATE,
                    ...p,
                    playtest: { ...DEFAULT_STATE.playtest, ...(p.playtest || {}) },
                    checkedReviewIds: Array.isArray(p.checkedReviewIds) ? p.checkedReviewIds : []
                };
            }
        } catch (e) {}
        return JSON.parse(JSON.stringify(DEFAULT_STATE));
    }

    function saveState() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (e) {}
    }

    function getProgress() {
        let done = 0;
        done += PLAYTEST_QUIZ.filter((q, i) => st.ptAnswers[i] === q.answer).length;
        done += FINALE1_QUIZ.filter((q, i) => st.f1Answers[i] === q.answer).length;
        done += FINALE2_QUIZ.filter((q, i) => st.f2Answers[i] === q.answer).length;
        return { done, total: 15 };
    }

    function renderIntoHost() {
        if (!S.isLessonVisible(8)) return;
        const host = document.getElementById('lesson-dynamic-content');
        if (host) render(host);
    }

    function selectPt(i) { st.ptIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepPt(d) { st.ptIdx = (st.ptIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerPt(id) { st.ptAnswers[st.ptIdx] = id; S.playFeedback(id === PLAYTEST_QUIZ[st.ptIdx].answer); saveState(); renderIntoHost(); }

    function selectF1(i) { st.f1Idx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepF1(d) { st.f1Idx = (st.f1Idx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerF1(id) { st.f1Answers[st.f1Idx] = id; S.playFeedback(id === FINALE1_QUIZ[st.f1Idx].answer); saveState(); renderIntoHost(); }

    function selectF2(i) { st.f2Idx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepF2(d) { st.f2Idx = (st.f2Idx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerF2(id) { st.f2Answers[st.f2Idx] = id; S.playFeedback(id === FINALE2_QUIZ[st.f2Idx].answer); saveState(); renderIntoHost(); }

    function updatePlaytest(key, val) {
        st.playtest[key] = typeof val === 'number' ? val : String(val || '').slice(0, 450);
        saveState();
        if (typeof val === 'number') {
            S.playTick();
            renderIntoHost();
        }
    }
    async function submitPlaytest() {
        const pt = st.playtest;
        if (!pt.plus.trim() && !pt.minus.trim()) {
            S.toast('Bitte trage mindestens ein + oder – zum Playtest ein.', 'warn');
            return;
        }
        const text = [
            `PLAYTEST: ${pt.gameName.trim() || 'Eigene Spielvariante'}`,
            `Bewertung (1–5): Spaß ${pt.fun}/5 · Klarheit ${pt.clarity}/5 · Fairness ${pt.fairness}/5 · Mathe ${pt.math}/5`,
            `(+) Läuft super: ${pt.plus.trim() || '—'}`,
            `(–) Nachjustieren: ${pt.minus.trim() || '—'}`
        ].join('\n');
        const res = await subs.submit('observation', text);
        if (res.ok) {
            st.playtest.sentAt = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        }
        saveState();
        S.playTick();
        S.toast(res.ok ? 'Playtest-Protokoll an die Kursleitung gesendet!' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }

    function updateFeedback(v) { st.feedbackText = String(v || '').slice(0, 700); saveState(); }
    async function submitFeedback() {
        const text = String(st.feedbackText || '').trim();
        if (!text) { S.toast('Bitte zuerst dein Kurs-Feedback eingeben.', 'warn'); return; }
        const res = await subs.submit('question', text);
        if (res.ok) {
            st.feedbackSentAt = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        }
        saveState();
        S.playTick();
        S.toast(res.ok ? 'Vielen Dank! Dein Feedback ist eingegangen.' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }

    // Cross-Session Fragen-Board (Sitzung 1 & Sitzung 7)
    function renderCrossReviewHtml() {
        const s1List = crossReview.items.filter(x => Number(x.lesson_num) === 1);
        const s7List = crossReview.items.filter(x => Number(x.lesson_num) === 7);
        const activeList = st.reviewTab === 7 ? s7List : s1List;
        return `
            <div class="l1-inner p-5 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="g3-seg-rail">
                        <button type="button" onclick="window.${API}.setReviewTab(1)"
                            class="g3-seg-btn ${st.reviewTab === 1 ? 'is-active' : ''}">
                            Forschungsfragen S1 (${s1List.length})
                        </button>
                        <button type="button" onclick="window.${API}.setReviewTab(7)"
                            class="g3-seg-btn ${st.reviewTab === 7 ? 'is-active' : ''}">
                            Offene Fragen S7 (${s7List.length})
                        </button>
                    </div>
                    <button type="button" onclick="window.${API}.refreshReviewBoard()" class="g3-action-btn px-3 py-1 rounded-full text-[11px] font-medium">
                        ${crossReview.loading ? 'Lädt…' : '↻ Aktualisieren'}
                    </button>
                </div>

                ${crossReview.tableMissing ? `
                    <div class="text-xs kl-muted p-3 rounded-xl bg-black/15">
                        Supabase-Tabelle <code class="mono kl-heading">blink_lesson_submissions</code> noch nicht angelegt — sobald sie aktiv ist, erscheinen hier automatisch alle Fragen aus Sitzung 1 &amp; 7.
                    </div>
                ` : activeList.length === 0 ? `
                    <div class="text-xs kl-muted text-center py-4">
                        Noch keine Fragen aus Sitzung ${st.reviewTab} in Supabase gespeichert.
                    </div>
                ` : `
                    <div class="space-y-2 max-h-80 overflow-y-auto pr-1">
                        ${activeList.map(it => {
                            const idKey = String(it.id);
                            const done = st.checkedReviewIds.includes(idKey);
                            return `
                                <button type="button" onclick="window.${API}.toggleReviewDone('${idKey}')"
                                    class="w-full text-left p-3 rounded-xl flex items-start gap-3 text-xs transition-all ${done ? 'bg-emerald-500/12 ring-1 ring-emerald-400/35' : 'bg-black/15 hover:bg-white/[0.04]'}">
                                    <span class="mono mt-0.5 ${done ? 'text-emerald-400 font-bold' : 'kl-muted'}">${done ? '✓' : '○'}</span>
                                    <div class="min-w-0 space-y-0.5">
                                        <div class="text-[11px] kl-muted font-semibold">${S.esc(it.author || 'Gast')}</div>
                                        <p class="kl-heading leading-relaxed ${done ? 'line-through opacity-75' : ''}">${S.esc(it.content)}</p>
                                    </div>
                                </button>
                            `;
                        }).join('')}
                    </div>
                `}
            </div>
        `;
    }

    function updateCrossReviewOnly() {
        const host = document.getElementById('l8-review-board-host');
        if (host) host.innerHTML = renderCrossReviewHtml();
    }

    async function loadCrossReview(force = false) {
        if (crossReview.loading && !force) return;
        crossReview.attempted = true;
        crossReview.loading = true;
        updateCrossReviewOnly();
        const res = await S.fetchQuestionsByLessons([1, 7]);
        crossReview.tableMissing = Boolean(res.tableMissing);
        if (res.ok) crossReview.items = res.items;
        crossReview.loading = false;
        updateCrossReviewOnly();
    }

    function setReviewTab(num) {
        st.reviewTab = num === 7 ? 7 : 1;
        S.playTick();
        saveState();
        updateCrossReviewOnly();
    }

    function toggleReviewDone(idKey) {
        const idx = st.checkedReviewIds.indexOf(idKey);
        if (idx >= 0) st.checkedReviewIds.splice(idx, 1);
        else st.checkedReviewIds.push(idKey);
        S.playTick();
        saveState();
        updateCrossReviewOnly();
    }

    function renderRatingRow(key, label) {
        const cur = st.playtest[key] || 4;
        return `
            <div class="flex items-center justify-between gap-2 text-xs">
                <span class="kl-muted">${label}</span>
                <div class="flex items-center gap-1">
                    ${[1, 2, 3, 4, 5].map(n => `
                        <button type="button" onclick="window.${API}.updatePlaytest('${key}', ${n})"
                            class="w-7 h-7 rounded-lg mono text-[11px] font-semibold transition-all ${cur >= n ? 'bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-400/40' : 'bg-white/[0.04] kl-muted'}">
                            ${n}
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    }

    function render(container) {
        if (!container) return;
        const prog = getProgress();
        const allProg = S.getAllLessonProgress();
        const totalDone = allProg.reduce((s, p) => s + p.done, 0);
        const totalMax = allProg.reduce((s, p) => s + p.total, 0);

        container.innerHTML = `
            <div class="l1-flow max-w-3xl mx-auto space-y-12 pb-6">

                ${S.renderHeader({
                    lessonNum: 8,
                    lead: 'Willkommen zur Abschlusssitzung! Heute spielen wir unsere letzte Daily Challenge, testen eure eigenen Spielvarianten live, blicken zurück auf eure Forschungsfragen aus Sitzung 1 & 7 und feiern den Kursabschluss.',
                    goals: [
                        'Letzte Daily Challenge & Gesamt-Rückblick auf alle 8 Sitzungen',
                        'Playtesting: Eure eigenen Spielvarianten live spielen & bewerten',
                        'Forschungsfragen aus Sitzung 1 & 7 gemeinsam klären'
                    ],
                    done: prog.done,
                    total: prog.total
                })}

                <!-- WARM-UP + PERSÖNLICHER KURS-FORTSCHRITT -->
                <section class="l1-chapter space-y-4">
                    <div class="l1-inner l1-inner-accent p-5 flex flex-wrap items-center justify-between gap-4">
                        <div class="space-y-1 max-w-md">
                            <div class="l1-step-tag">Einstieg · 5 Min (Folie 51)</div>
                            <h3 class="text-sm font-semibold kl-heading">Letzte Daily Challenge</h3>
                            <p class="text-xs kl-muted">Zum Start in unsere letzte Sitzung lösen wir noch einmal gemeinsam die heutige Daily Challenge!</p>
                        </div>
                        <button type="button" onclick="window.BlinkLessonShared.openGameMode('daily')" class="modal-pill-cta px-5 py-2.5 rounded-full text-xs font-semibold shrink-0">
                            Daily Challenge starten →
                        </button>
                    </div>

                    <div class="l1-inner p-5 space-y-3">
                        <div class="flex items-center justify-between text-xs">
                            <span class="font-semibold kl-heading">Dein persönlicher Kurs-Fortschritt (Sitzung 1–8)</span>
                            <span class="mono kl-heading font-semibold">${totalDone} / ${totalMax} Aufgaben</span>
                        </div>
                        <div class="grid grid-cols-4 sm:grid-cols-8 gap-2">
                            ${allProg.map(p => {
                                const pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
                                return `
                                    <button type="button" onclick="openLessonPage(${p.num})"
                                        class="p-2.5 rounded-xl bg-black/15 hover:bg-white/[0.06] flex flex-col items-center gap-1 transition-all">
                                        <span class="mono text-[10px] kl-muted">S0${p.num}</span>
                                        <span class="mono text-xs font-bold ${pct >= 80 ? 'text-emerald-400' : 'kl-heading'}">${p.done}/${p.total}</span>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    </div>
                </section>

                <!-- PLAYTESTING-LABOR (FOLIE 52) -->
                <section class="l1-chapter space-y-4">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <div class="l1-step-tag">Erarbeitung I · 25 Min · Gruppenarbeit (Folie 52)</div>
                            <h3 class="text-base font-semibold kl-heading mt-0.5">Playtesting: Eure Spiele sind live!</h3>
                        </div>
                        <button type="button" onclick="window.BlinkLessonShared.openGameMode('arena')" class="g3-action-btn px-4 py-1.5 rounded-full text-xs font-medium">
                            Spielbereich öffnen →
                        </button>
                    </div>

                    ${S.renderGuestNameBar()}

                    <div class="l1-inner p-6 space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-semibold kl-heading">Playtest-Protokoll</span>
                            ${st.playtest.sentAt ? `<span class="text-[11px] text-emerald-400">Gesendet (${st.playtest.sentAt})</span>` : ''}
                        </div>
                        <input type="text" value="${S.esc(st.playtest.gameName)}" oninput="window.${API}.updatePlaytest('gameName', this.value)"
                            placeholder="Welches Spiel habt ihr gerade getestet?"
                            class="w-full px-3.5 py-2 rounded-xl bg-black/20 border border-white/[0.08] text-xs kl-heading outline-none focus:border-cyan-400">

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            ${renderRatingRow('fun', 'Spielspaß & Tempo')}
                            ${renderRatingRow('clarity', 'Klarheit der Regeln')}
                            ${renderRatingRow('fairness', 'Fairness & Balance')}
                            ${renderRatingRow('math', 'Mathe-Integration')}
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div class="l1-note-box">
                                <label class="text-[11px] font-semibold text-emerald-400">+ Was läuft super?</label>
                                <textarea rows="2" oninput="window.${API}.updatePlaytest('plus', this.value)"
                                    placeholder="Spielspaß, Tempo, funktionierende Mechaniken…">${S.esc(st.playtest.plus)}</textarea>
                            </div>
                            <div class="l1-note-box">
                                <label class="text-[11px] font-semibold text-amber-300">– Wo hakt es noch?</label>
                                <textarea rows="2" oninput="window.${API}.updatePlaytest('minus', this.value)"
                                    placeholder="Deadlocks, Unklarheiten, Ideen zum Nachjustieren…">${S.esc(st.playtest.minus)}</textarea>
                            </div>
                        </div>

                        <div class="flex justify-end">
                            <button type="button" onclick="window.${API}.submitPlaytest()" class="modal-pill-cta px-5 py-2 rounded-full text-xs font-semibold">
                                Playtest-Protokoll absenden
                            </button>
                        </div>
                    </div>
                </section>

                <!-- AUFGABE 1: PLAYTEST-DIAGNOSE (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 1 · Playtest-Diagnose',
                    title: 'Spiele gezielt nachjustieren',
                    intro: 'Fünf echte Playtest-Situationen — finde jeweils die kleinste, wirksamste Regelanpassung.',
                    items: PLAYTEST_QUIZ,
                    idx: st.ptIdx,
                    answers: st.ptAnswers,
                    apiName: API,
                    selectFn: 'selectPt',
                    stepFn: 'stepPt',
                    answerFn: 'answerPt'
                })}

                <!-- AUFGABE 2 & 3: GROSSE BLINK-MEISTERPRÜFUNG (2×5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 2 · Kurs-Finale Teil I',
                    title: 'Blink-Meisterprüfung: Modell, Relationen & Graphen',
                    intro: 'Fünf vernetzte Abschlussfragen zu den Sitzungen 1 bis 4.',
                    items: FINALE1_QUIZ,
                    idx: st.f1Idx,
                    answers: st.f1Answers,
                    apiName: API,
                    selectFn: 'selectF1',
                    stepFn: 'stepF1',
                    answerFn: 'answerF1'
                })}

                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 3 · Kurs-Finale Teil II',
                    title: 'Blink-Meisterprüfung: Cluster, ℤ₅³, 155 Ebenen & MDA',
                    intro: 'Fünf vernetzte Abschlussfragen zu den Sitzungen 5 bis 7.',
                    items: FINALE2_QUIZ,
                    idx: st.f2Idx,
                    answers: st.f2Answers,
                    apiName: API,
                    selectFn: 'selectF2',
                    stepFn: 'stepF2',
                    answerFn: 'answerF2'
                })}

                <!-- LIVE-RÜCKBLICK AUF EURE FRAGEN (SITZUNG 1 & SITZUNG 7 · FOLIE 53) -->
                <section class="l1-chapter space-y-4">
                    <div>
                        <div class="l1-step-tag">Erarbeitung II · 15 Min · Plenum (Folie 53)</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Rückblick auf eure Fragen (Sitzung 1 &amp; Sitzung 7)</h3>
                        <p class="text-xs kl-muted mt-1">Hier werden alle eure Forschungsfragen aus Sitzung 1 und offenen Fragen aus Sitzung 7 live eingeblendet — klickt Fragen an, um sie im Plenum als geklärt abzuhaken!</p>
                    </div>
                    <div id="l8-review-board-host">${renderCrossReviewHtml()}</div>
                </section>

                <!-- KURSABSCHLUSS & FEEDBACKRUNDE (FOLIE 54) -->
                <section class="l1-chapter space-y-5">
                    <div class="l1-inner l1-inner-accent p-6 text-center space-y-2">
                        <div class="l1-step-tag mono">Kursabschluss · Folie 54</div>
                        <h3 class="text-lg font-semibold kl-heading">Vielen Dank fürs Mitforschen!</h3>
                        <p class="text-xs kl-muted">Spielen → Modellieren → Gestalten · Jarne Röhr &amp; Sara-Noelle Hoffmann</p>
                    </div>

                    <div class="l1-note-box">
                        <div class="flex items-center justify-between gap-2">
                            <label class="text-xs font-medium kl-heading">Dein Abschluss-Feedback zum Kurs (Highlights, Wünsche, Ideen)</label>
                            ${st.feedbackSentAt ? `<span class="text-[11px] text-emerald-400">Gesendet (${st.feedbackSentAt})</span>` : ''}
                        </div>
                        <textarea rows="3" oninput="window.${API}.updateFeedback(this.value)"
                            placeholder="Was hat dir am meisten Spaß gemacht? Was sollten wir beim nächsten Mal beibehalten oder verbessern?">${S.esc(st.feedbackText)}</textarea>
                        <div class="flex justify-end">
                            <button type="button" onclick="window.${API}.submitFeedback()" class="modal-pill-cta px-5 py-2 rounded-full text-xs font-semibold">
                                Feedback absenden
                            </button>
                        </div>
                    </div>

                    ${subs.renderHost(API)}
                    ${S.renderFooterNav(null, '')}
                </section>
            </div>
        `;

        if (typeof enhanceCustomSelects === 'function') enhanceCustomSelects();
        subs.onRendered();
        if (!crossReview.attempted && !crossReview.loading) {
            loadCrossReview(false);
        }
    }

    S.registerLesson(8, {
        render,
        getProgress,
        selectPt, stepPt, answerPt,
        selectF1, stepF1, answerF1,
        selectF2, stepF2, answerF2,
        updatePlaytest, submitPlaytest,
        updateFeedback, submitFeedback,
        setReviewTab, toggleReviewDone,
        refreshReviewBoard: () => loadCrossReview(true),
        setAdminTab: subs.setTab,
        refreshAdminBoard: () => subs.fetch(true),
        deleteAdminItem: subs.deleteItem,
        copyAdminBoard: subs.copyActive
    });
})();
