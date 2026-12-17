// ============================================================================
// KURSSITZUNG 02: MODELLIERUNG VON BLINK & MATHEMATISCHE RELATIONEN
// Ausgerichtet an Kurs_Blink_Komplett.pptx (Folien 12–18) · 5×5 Aufgaben
// ============================================================================
(function initBlinkLesson02() {
    if (window.BlinkLesson02) return;
    const S = window.BlinkLessonShared;
    if (!S) return;

    const STORAGE_KEY = 'blink_lesson_02_v1';
    const API = 'BlinkLesson02';

    // 1. VOLLRAUM & TEILMENGEN (1–5)
    const VOL_QUIZ = [
        {
            tag: 'Aufgabe 1 · Einstieg',
            prompt: 'Im grundlegenden Modell ist jede Karte ein Tripel (x₁, x₂, x₃) aus 5 Anzahlen, 6 Farben und 6 Symbolen. Wie viele theoretische Karten enthält der gesamte 3D-Vollraum?',
            options: [
                { id: '17',  text: '5 + 6 + 6 = 17 Karten' },
                { id: '60',  text: '60 Karten' },
                { id: '180', text: '5 · 6 · 6 = 180 Karten' },
                { id: '216', text: '6 · 6 · 6 = 216 Karten' }
            ],
            answer: '180',
            explain: 'Richtig! Jede der 5 Anzahlen lässt sich frei mit jeder der 6 Farben und jedem der 6 Symbole kombinieren: 5 · 6 · 6 = 180 mögliche Tripel.'
        },
        {
            tag: 'Aufgabe 2 · Koordinatenebene',
            prompt: 'Wir betrachten im 180er-Vollraum alle Karten mit der festen Farbe Blau (x₂ = 3). Wie viele Karten liegen in dieser Schicht?',
            options: [
                { id: '11', text: '5 + 6 = 11 Karten' },
                { id: '25', text: '5 · 5 = 25 Karten' },
                { id: '30', text: '5 · 6 = 30 Karten' },
                { id: '36', text: '6 · 6 = 36 Karten' }
            ],
            answer: '30',
            explain: 'Genau! Ist x₂ = 3 fixiert, bleiben 5 Möglichkeiten für x₁ (Anzahl) und 6 Möglichkeiten für x₃ (Symbol) → 5 · 6 = 30 Karten.'
        },
        {
            tag: 'Aufgabe 3 · Achsenlinie',
            prompt: 'Wie viele Karten im 180er-Vollraum haben gleichzeitig Farbe Rot (x₂ = 1) UND Symbol Stern (x₃ = 0)?',
            options: [
                { id: '1',  text: 'Genau 1 Karte' },
                { id: '5',  text: 'Genau 5 Karten' },
                { id: '6',  text: 'Genau 6 Karten' },
                { id: '30', text: '30 Karten' }
            ],
            answer: '5',
            explain: 'Perfekt! Wenn Farbe und Symbol feststehen, variiert nur noch x₁ ∈ {0, 1, 2, 3, 4} → genau 5 Karten auf einer geraden Linie im 3D-Raum.'
        },
        {
            tag: 'Aufgabe 4 · Deck-Anteil',
            prompt: 'Das echte Spiel Blink verwendet 60 der 180 möglichen Tripel. Welcher Anteil des Vollraums ist tatsächlich mit Karten besetzt?',
            options: [
                { id: 'half',  text: 'Die Hälfte (1/2)' },
                { id: 'third', text: 'Ein Drittel (1/3)' },
                { id: 'fifth', text: 'Ein Fünftel (1/5)' },
                { id: 'sixth', text: 'Ein Sechstel (1/6)' }
            ],
            answer: 'third',
            explain: 'Richtig! 60 / 180 = 1/3 — im 3D-Raum bleibt also zwei Drittel des Gitters leer. Genau diese Lücken untersuchen wir gleich im 3D-Modell!'
        },
        {
            tag: 'Aufgabe 5 · Profi',
            prompt: 'Wie viele ANDERE Karten im 180er-Vollraum matchen mit einer fest gewählten Karte k = (1, 2, 3)?',
            options: [
                { id: '79',  text: '79 andere Karten' },
                { id: '80',  text: '80 andere Karten' },
                { id: '99',  text: '99 andere Karten' },
                { id: '100', text: '100 andere Karten' }
            ],
            answer: '79',
            explain: 'Stark gerechnet (Gegenereignis)! Nicht-Matches unterscheiden sich in allen 3 Merkmalen: (5−1)·(6−1)·(6−1) = 4·5·5 = 100. Von den 179 anderen Karten matchen also 179 − 100 = 79!'
        }
    ];

    // 2. HAMMING-ABSTAND & MATCH-CHECK (1–5 · Custom-Dropdowns)
    const HAMMING_TASKS = [
        {
            tag: 'Aufgabe 1 · Einstieg',
            a: [2, 1, 0],
            b: [2, 3, 4],
            hideCoords: false,
            explain: 'Nur x₁ = 2 (2×) stimmt überein; Farbe (1≠3) und Symbol (0≠4) sind verschieden → d_H = 2 ≤ 2 ⇒ Match!'
        },
        {
            tag: 'Aufgabe 2 · Sicher',
            a: [3, 2, 1],
            b: [1, 4, 5],
            hideCoords: false,
            explain: 'Alle 3 Koordinaten unterscheiden sich (3≠1, 2≠4, 1≠5) → d_H = 3 ⇒ Kein Match!'
        },
        {
            tag: 'Aufgabe 3 · Doppel-Match',
            a: [4, 3, 2],
            b: [4, 3, 5],
            hideCoords: false,
            explain: 'Anzahl (4) und Farbe (3) sind identisch, nur das Symbol unterscheidet sich (2≠5) → d_H = 1 ≤ 2 ⇒ Match!'
        },
        {
            tag: 'Aufgabe 4 · Sonderfall Reflexivität',
            a: [0, 5, 3],
            b: [0, 5, 3],
            hideCoords: false,
            explain: 'Beide Tripel sind exakt gleich (0=0, 5=5, 3=3) → d_H = 0 ≤ 2 ⇒ Match! Genau das bedeutet Reflexivität.'
        },
        {
            tag: 'Aufgabe 5 · Profi (ohne Tripel-Hinweis)',
            a: [1, 0, 4],
            b: [4, 5, 4],
            hideCoords: true,
            explain: '1× Braun Blume = (1,0,4) und 4× Grau Blume = (4,5,4): Nur das Symbol Blume (x₃ = 4) stimmt überein → d_H = 2 ⇒ Match!'
        }
    ];

    // 3. GEGENBEISPIEL-BAUKASTEN: TRANSITIVITÄT WIDERLEGEN (1–5)
    // Gegeben A ~ B. Wähle C mit B ~ C, aber A !~ C (d_H(A, C) = 3).
    const TRANS_TASKS = [
        {
            tag: 'Aufgabe 1 · Einstieg',
            a: [1, 1, 0],
            b: [1, 3, 2],
            hideCoords: false,
            candidates: [[2, 3, 4], [1, 4, 5], [3, 4, 5], [2, 1, 2]],
            answerIdx: 0,
            explain: 'C = (2,3,4) matcht mit B = (1,3,2) über die Farbe Blau (x₂ = 3), hat aber mit A = (1,1,0) kein einziges Merkmal gemeinsam (d_H(A,C) = 3)!'
        },
        {
            tag: 'Aufgabe 2 · Farbwechsel',
            a: [3, 2, 4],
            b: [0, 2, 1],
            hideCoords: false,
            candidates: [[4, 2, 0], [0, 5, 3], [1, 5, 3], [0, 4, 4]],
            answerIdx: 1,
            explain: 'B = (0,2,1) und C = (0,5,3) teilen x₁ = 0 (5×). Aber A = (3,2,4) und C = (0,5,3) haben d_H = 3 → Transitivität widerlegt!'
        },
        {
            tag: 'Aufgabe 3 · Symbolbrücke',
            a: [4, 0, 5],
            b: [2, 3, 5],
            hideCoords: false,
            candidates: [[2, 0, 1], [3, 1, 2], [1, 3, 2], [4, 3, 1]],
            answerIdx: 2,
            explain: 'A und B teilen das Symbol Blitz (5); B und C = (1,3,2) teilen Blau (3). Zwischen A = (4,0,5) und C = (1,3,2) gilt d_H = 3!'
        },
        {
            tag: 'Aufgabe 4 · Doppel-Match-Falle',
            a: [2, 4, 1],
            b: [2, 4, 3],
            hideCoords: false,
            candidates: [[2, 1, 0], [3, 4, 0], [0, 5, 5], [0, 1, 3]],
            answerIdx: 3,
            explain: 'Knifflig! Weil A und B schon 2 Merkmale teilen (x₁=2, x₂=4), darf C weder 2 noch 4 übernehmen — nur das dritte Merkmal von B (x₃=3) rettet das Gegenbeispiel: C = (0,1,3)!'
        },
        {
            tag: 'Aufgabe 5 · Profi (ohne Koordinaten)',
            a: [0, 3, 2],
            b: [4, 3, 0],
            hideCoords: true,
            candidates: [[1, 3, 5], [4, 2, 2], [4, 1, 5], [1, 1, 4]],
            answerIdx: 2,
            explain: 'A = 5× Blau Tropfen, B = 4× Blau Stern → C = 4× Rot Blitz teilt die Anzahl 4 mit B, aber teilt mit A weder Anzahl (5≠4), Farbe (Blau≠Rot) noch Symbol (Tropfen≠Blitz)!'
        }
    ];

    // 4. 3D-GEOMETRIE-DETEKTIV (1–5)
    const GEO3D_QUIZ = [
        {
            tag: 'Aufgabe 1 · Schicht im Raum',
            prompt: 'Im 3D-Koordinatenraum liegt auf jeder Achse ein Merkmal (x₁, x₂, x₃). Welche geometrische Figur bilden alle Karten mit genau derselben Farbe?',
            options: [
                { id: 'point', text: 'Einen einzelnen Punkt' },
                { id: 'line',  text: 'Eine gerade Linie' },
                { id: 'plane', text: 'Eine achsenparallele Ebene (Scheibe)' },
                { id: 'cube',  text: 'Den gesamten Würfel' }
            ],
            answer: 'plane',
            explain: 'Genau! Eine feste Koordinate (z. B. x₂ = 3) schneidet eine flache Scheibe — eine achsenparallele Ebene — aus dem 3D-Gitter.'
        },
        {
            tag: 'Aufgabe 2 · Match-Bereich im 3D-Raum',
            prompt: 'Du markierst eine Karte k im 3D-Raum. Wo genau liegen alle Karten, die mit k matchen?',
            options: [
                { id: 'sphere', text: 'In einer kleinen Kugel rund um k' },
                { id: 'planes', text: 'Auf den drei achsenparallelen Ebenen, die durch k verlaufen' },
                { id: 'diag',   text: 'Nur auf der Raumdiagonalen durch k' },
                { id: 'border', text: 'Nur auf dem Rand des 3D-Gitters' }
            ],
            answer: 'planes',
            explain: 'Richtig! „Mindestens eine Koordinate gleich“ bedeutet geometrisch genau die Vereinigung der 3 Koordinatenebenen x₁ = k₁, x₂ = k₂ und x₃ = k₃!'
        },
        {
            tag: 'Aufgabe 3 · Schnitt zweier Ebenen',
            prompt: 'Welche Karten liegen im Schnitt zweier verschiedener Koordinatenebenen durch k (z. B. gleiche Anzahl UND gleiche Farbe)?',
            options: [
                { id: 'd1', text: 'Alle Karten mit Hamming-Abstand d_H ≤ 1 zu k (eine Achsenlinie)' },
                { id: 'd3', text: 'Alle Nicht-Matches zu k (d_H = 3)' },
                { id: 'empty', text: 'Gar keine Karte, weil Ebenen sich nicht schneiden' },
                { id: 'all', text: 'Alle 60 Karten des Blink-Decks' }
            ],
            answer: 'd1',
            explain: 'Perfekt! Stimmen zwei Koordinaten überein, kann höchstens noch die dritte variieren → genau eine gerade Linie durch k (d_H ≤ 1).'
        },
        {
            tag: 'Aufgabe 4 · Komplement im 3D-Gitter',
            prompt: 'Schneidet man alle 3 Koordinatenebenen durch k aus dem 5×6×6-Vollraum heraus, bleiben genau die Nicht-Matches übrig. Wie groß ist dieser Rest?',
            options: [
                { id: '60',  text: '60 Karten' },
                { id: '80',  text: '80 Karten' },
                { id: '100', text: '4 · 5 · 5 = 100 Karten' },
                { id: '125', text: '5 · 5 · 5 = 125 Karten' }
            ],
            answer: '100',
            explain: 'Richtig! Streicht man eine Schicht pro Achse, bleibt ein kleinerer Quader der Größe (5−1) × (6−1) × (6−1) = 4 · 5 · 5 = 100 übrig.'
        },
        {
            tag: 'Aufgabe 5 · Profi · Grenze des 3D-Raums',
            prompt: 'Was ist die größte Schwäche der 3D-Darstellung, wenn man eine konkrete Blink-Spielrunde analysieren möchte?',
            options: [
                { id: 'coords', text: 'Man kann im 3D-Raum keine Koordinaten für Karten angeben.' },
                { id: 'moves',  text: 'Mehrschrittige Zugketten, Cliquen und Blockaden sind im 3D-Gitter schwer direkt abzulesen.' },
                { id: 'size',   text: 'Der 3D-Raum kann höchstens 30 Karten gleichzeitig fassen.' },
                { id: 'sym',    text: 'Symmetrische Relationen lassen sich im 3D-Raum grundsätzlich nicht darstellen.' }
            ],
            answer: 'moves',
            explain: 'Volltreffer! Der 3D-Raum zeigt Verteilung & Lücken super, aber Spielzüge über mehrere Schritte erkennt man viel besser, wenn man Karten direkt durch Kanten verbindet → Match-Graph in Sitzung 3!'
        }
    ];

    // 5. PROFI-CHECK RELATIONEN (1–5)
    const PROFI_QUIZ = [
        {
            tag: 'Profi 1 · Steckbrief',
            prompt: 'Welche Kombination von Eigenschaften beschreibt die Match-Relation ~_M korrekt?',
            options: [
                { id: 'rst',  text: 'Reflexiv ✓ · Symmetrisch ✓ · Transitiv ✓' },
                { id: 'rsnt', text: 'Reflexiv ✓ · Symmetrisch ✓ · Nicht transitiv ✗' },
                { id: 'nrs',  text: 'Nicht reflexiv ✗ · Symmetrisch ✓ · Transitiv ✓' },
                { id: 'rns',  text: 'Reflexiv ✓ · Nicht symmetrisch ✗ · Nicht transitiv ✗' }
            ],
            answer: 'rsnt',
            explain: 'Genau! Jede Karte matcht mit sich selbst (d_H = 0), die Reihenfolge ist egal (d_H(a,b) = d_H(b,a)), aber aus A ~ B und B ~ C folgt nicht A ~ C.'
        },
        {
            tag: 'Profi 2 · Spielbedeutung',
            prompt: 'Angenommen, die Match-Relation wäre transitiv. Was würde das für eine Blink-Partie bedeuten?',
            options: [
                { id: 'fast',  text: 'Das Spiel wäre noch schneller und abwechslungsreicher.' },
                { id: 'trapped', text: 'Das Deck würde in getrennte Gruppen zerfallen — man könnte nie über eine Zwischenkarte in eine fremde Gruppe wechseln.' },
                { id: 'same',  text: 'Spielerisch würde sich gar nichts ändern.' },
                { id: 'solo',  text: 'Keine Karte könnte mehr mit einer anderen matchen.' }
            ],
            answer: 'trapped',
            explain: 'Brilliant gedacht! Reflexiv + symmetrisch + transitiv wäre eine Äquivalenzrelation — sie zerschneidet das Deck in streng getrennte Inseln. Erst die fehlende Transitivität erlaubt das Wechseln zwischen Merkmalen!'
        },
        {
            tag: 'Profi 3 · Vergleichsrelation',
            prompt: 'Betrachte die engere Relation „a und b haben dieselbe Farbe“ (x₂(a) = x₂(b)). Welche Eigenschaft gilt hier ZUSÄTZLICH zur Match-Relation?',
            options: [
                { id: 'trans', text: 'Sie ist transitiv (und damit eine Äquivalenzrelation mit 6 Farbklassen).' },
                { id: 'irref', text: 'Sie ist nicht mehr reflexiv.' },
                { id: 'asym',  text: 'Sie ist nicht mehr symmetrisch.' },
                { id: 'none',  text: 'Sie hat exakt dieselben Eigenschaften wie die Match-Relation.' }
            ],
            answer: 'trans',
            explain: 'Richtig! Wenn A und B blau sind und B und C blau sind, dann sind auch A und C blau → reflexiv, symmetrisch und transitiv!'
        },
        {
            tag: 'Profi 4 · Doppel-Match-Relation',
            prompt: 'Betrachte die Relation R: „a und b stimmen in GENAU zwei Merkmalen überein“ (d_H(a, b) = 1). Ist R reflexiv?',
            options: [
                { id: 'yes', text: 'Ja, denn jede Karte stimmt mit sich selbst in zwei Merkmalen überein.' },
                { id: 'no',  text: 'Nein, denn für jede Karte gilt d_H(a, a) = 0 ≠ 1 (sie stimmt in allen 3 Merkmalen überein).' },
                { id: 'only5', text: 'Nur für Karten mit 5 Symbolen.' },
                { id: 'half', text: 'Genau für die Hälfte aller Karten.' }
            ],
            answer: 'no',
            explain: 'Messerscharf! „Genau zwei“ schließt „alle drei“ aus — deshalb gilt (a, a) ∉ R, die Relation ist irreflexiv (nicht reflexiv), aber weiterhin symmetrisch und nicht transitiv.'
        },
        {
            tag: 'Profi 5 · Maximale Zugkette',
            prompt: 'Du startest bei einer beliebigen Karte A im 180er-Vollraum und willst über gültige Matches zu einer völlig fremden Karte C (d_H(A, C) = 3) gelangen. Wie viele Züge brauchst du im Optimum höchstens?',
            options: [
                { id: '1', text: '1 Zug' },
                { id: '2', text: '2 Züge (eine einzige Zwischenkarte B reicht immer)' },
                { id: '3', text: 'Mindestens 3 Züge (pro Merkmal ein Zug)' },
                { id: '5', text: 'Bis zu 5 Züge' }
            ],
            answer: '2',
            explain: 'Volltreffer! B = (A₁, C₂, C₃) teilt mit A die erste Koordinate (d_H(A,B) ≤ 2) und mit C sogar zwei Koordinaten (d_H(B,C) ≤ 1) → im Vollraum reichen immer höchstens 2 Schritte!'
        }
    ];

    const DEFAULT_STATE = {
        volIdx: 0, volAnswers: {},
        hamIdx: 0, hamInputs: { 0: { d: 2, m: 'yes' }, 1: { d: 2, m: 'yes' }, 2: { d: 2, m: 'yes' }, 3: { d: 2, m: 'yes' }, 4: { d: 2, m: 'yes' } }, hamStatus: {},
        transIdx: 0, transAnswers: {},
        geoIdx: 0, geoAnswers: {},
        profiIdx: 0, profiAnswers: {},
        obsText: '', obsSentAt: null,
        qText: '', qList: []
    };

    let st = loadState();
    const subs = S.createSubmissionController(2, {
        obsLabel: '3D-Beobachtungen',
        qLabel: 'Fragen zu Relationen'
    });

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                return {
                    ...DEFAULT_STATE,
                    ...p,
                    hamInputs: { ...DEFAULT_STATE.hamInputs, ...(p.hamInputs || {}) },
                    qList: Array.isArray(p.qList) ? p.qList : []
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
        done += VOL_QUIZ.filter((q, i) => st.volAnswers[i] === q.answer).length;
        done += HAMMING_TASKS.filter((_, i) => st.hamStatus[i] === 'ok').length;
        done += TRANS_TASKS.filter((q, i) => st.transAnswers[i] === q.answerIdx).length;
        done += GEO3D_QUIZ.filter((q, i) => st.geoAnswers[i] === q.answer).length;
        done += PROFI_QUIZ.filter((q, i) => st.profiAnswers[i] === q.answer).length;
        return { done, total: 25 };
    }

    function renderIntoHost() {
        if (!S.isLessonVisible(2)) return;
        const host = document.getElementById('lesson-dynamic-content');
        if (host) render(host);
    }

    // Aktionen
    function selectVol(i) { st.volIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepVol(d) { st.volIdx = (st.volIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerVol(id) { st.volAnswers[st.volIdx] = id; S.playFeedback(id === VOL_QUIZ[st.volIdx].answer); saveState(); renderIntoHost(); }

    function selectHam(i) { st.hamIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepHam(d) { st.hamIdx = (st.hamIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function setHamField(field, val) {
        const cur = { ...(st.hamInputs[st.hamIdx] || { d: 2, m: 'yes' }) };
        cur[field] = field === 'd' ? Number(val) : String(val);
        st.hamInputs[st.hamIdx] = cur;
        delete st.hamStatus[st.hamIdx];
        saveState();
        renderIntoHost();
    }
    function checkHam() {
        const task = HAMMING_TASKS[st.hamIdx];
        const cur = st.hamInputs[st.hamIdx] || { d: 2, m: 'yes' };
        const trueD = S.hamming(task.a, task.b);
        const trueM = trueD <= 2 ? 'yes' : 'no';
        const ok = Number(cur.d) === trueD && cur.m === trueM;
        st.hamStatus[st.hamIdx] = ok ? 'ok' : 'bad';
        S.playFeedback(ok, ok);
        saveState();
        renderIntoHost();
    }

    function selectTrans(i) { st.transIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepTrans(d) { st.transIdx = (st.transIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function pickTrans(idx) {
        st.transAnswers[st.transIdx] = idx;
        S.playFeedback(idx === TRANS_TASKS[st.transIdx].answerIdx);
        saveState();
        renderIntoHost();
    }

    function selectGeo(i) { st.geoIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepGeo(d) { st.geoIdx = (st.geoIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerGeo(id) { st.geoAnswers[st.geoIdx] = id; S.playFeedback(id === GEO3D_QUIZ[st.geoIdx].answer); saveState(); renderIntoHost(); }

    function selectProfi(i) { st.profiIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepProfi(d) { st.profiIdx = (st.profiIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerProfi(id) { st.profiAnswers[st.profiIdx] = id; S.playFeedback(id === PROFI_QUIZ[st.profiIdx].answer); saveState(); renderIntoHost(); }

    function updateObs(val) { st.obsText = String(val || '').slice(0, 700); saveState(); }
    async function submitObs() {
        const text = String(st.obsText || '').trim();
        if (!text) { S.toast('Bitte zuerst eine Beobachtung eintragen.', 'warn'); return; }
        const res = await subs.submit('observation', text);
        if (res.ok) {
            st.obsSentAt = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        }
        saveState();
        S.playTick();
        S.toast(res.ok ? '3D-Beobachtung an die Kursleitung gesendet!' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }

    async function addQuestion() {
        const inp = document.getElementById('l2-q-input');
        if (!inp) return;
        const text = inp.value.trim();
        if (!text) return;
        st.qList.push({ id: Date.now().toString(36), text: text.slice(0, 320) });
        inp.value = '';
        saveState();
        S.playTick();
        const res = await subs.submit('question', text);
        S.toast(res.ok ? 'Frage an die Kursleitung gesendet!' : 'Frage lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }

    function removeQuestion(id) {
        st.qList = st.qList.filter(q => q.id !== id);
        S.playTick();
        saveState();
        renderIntoHost();
    }

    function render(container) {
        if (!container) return;
        const prog = getProgress();

        // Hamming-Aufgabe
        const hTask = HAMMING_TASKS[st.hamIdx];
        const hCur = st.hamInputs[st.hamIdx] || { d: 2, m: 'yes' };
        const hStat = st.hamStatus[st.hamIdx];
        const hSolved = HAMMING_TASKS.filter((_, i) => st.hamStatus[i] === 'ok').length;

        // Transitivitäts-Aufgabe
        const tTask = TRANS_TASKS[st.transIdx];
        const tPick = st.transAnswers[st.transIdx];
        const tOk = tPick === tTask.answerIdx;
        const tSolved = TRANS_TASKS.filter((q, i) => st.transAnswers[i] === q.answerIdx).length;

        container.innerHTML = `
            <div class="l1-flow max-w-3xl mx-auto space-y-12 pb-6">

                ${S.renderHeader({
                    lessonNum: 2,
                    lead: 'Heute legen wir unsere gemeinsame mathematische Fachsprache fest: geordnete Tripel, Hamming-Abstand, Match-Relation, Relationseigenschaften und den 3D-Koordinatenraum.',
                    goals: [
                        'Grundlegendes Modell (5×6×6) & Hamming-Abstand d_H',
                        'Reflexivität, Symmetrie & fehlende Transitivität verstehen',
                        'Die 60 Blink-Karten im 3D-Koordinatenraum erkunden'
                    ],
                    done: prog.done,
                    total: prog.total
                })}

                <!-- KAPITEL 1: VOLLRAUM & TEILMENGEN (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 1 · Grundlegendes Modell',
                    title: 'Der 180er-Vollraum und das 60er-Deck',
                    intro: 'Jede Karte entspricht einem Tripel (x₁, x₂, x₃) mit 5 Anzahlen, 6 Farben und 6 Symbolen. Teste dein Verständnis der Größenverhältnisse.',
                    items: VOL_QUIZ,
                    idx: st.volIdx,
                    answers: st.volAnswers,
                    apiName: API,
                    selectFn: 'selectVol',
                    stepFn: 'stepVol',
                    answerFn: 'answerVol'
                })}

                <!-- KAPITEL 2: HAMMING-ABSTAND & MATCH-RELATION (1–5) -->
                <section class="l1-chapter space-y-4">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <div class="l1-step-tag">Aufgabe 2 · Match-Relation</div>
                            <h3 class="text-base font-semibold kl-heading mt-0.5">Hamming-Abstand d_H bestimmen</h3>
                        </div>
                        ${S.renderFiveDots(5, st.hamIdx, i => st.hamStatus[i] === 'ok' ? 'ok' : (st.hamStatus[i] === 'bad' ? 'bad' : ''), `window.${API}.selectHam`)}
                    </div>
                    <p class="text-xs kl-muted leading-relaxed">
                        Der <strong class="kl-heading">Hamming-Abstand d_H(a, b)</strong> zählt, in wie vielen Merkmalen sich zwei Karten <em>unterscheiden</em>.
                        Match ⇔ <span class="mono kl-heading">d_H ≤ 2</span> · Kein Match ⇔ <span class="mono kl-heading">d_H = 3</span>.
                    </p>
                    <div class="l1-inner p-6 space-y-5">
                        <div class="flex items-center justify-between text-[11px] kl-muted">
                            <span class="mono font-medium kl-heading">${hTask.tag}</span>
                            <span class="mono">${hSolved}/5 gelöst</span>
                        </div>

                        <div class="flex flex-wrap items-center justify-center gap-6 py-2">
                            <div class="flex flex-col items-center gap-1.5">
                                <span class="mono text-[10px] kl-muted">Karte A${hTask.hideCoords ? '' : ` · (${hTask.a.join(', ')})`}</span>
                                ${S.renderMiniBlinkCard(hTask.a, 'w-[104px] sm:w-[116px]', hTask.hideCoords)}
                            </div>
                            <span class="mono text-lg font-bold kl-muted">vs.</span>
                            <div class="flex flex-col items-center gap-1.5">
                                <span class="mono text-[10px] kl-muted">Karte B${hTask.hideCoords ? '' : ` · (${hTask.b.join(', ')})`}</span>
                                ${S.renderMiniBlinkCard(hTask.b, 'w-[104px] sm:w-[116px]', hTask.hideCoords)}
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md mx-auto">
                            <div class="flex items-center justify-between gap-2 text-xs">
                                <span class="kl-muted">Hamming d_H</span>
                                <select onchange="window.${API}.setHamField('d', this.value)" class="fu-select mono text-xs px-3 py-2 w-32">
                                    ${[0, 1, 2, 3].map(v => `<option value="${v}" ${Number(hCur.d) === v ? 'selected' : ''}>d_H = ${v}</option>`).join('')}
                                </select>
                            </div>
                            <div class="flex items-center justify-between gap-2 text-xs">
                                <span class="kl-muted">Relation</span>
                                <select onchange="window.${API}.setHamField('m', this.value)" class="fu-select text-xs px-3 py-2 w-36">
                                    <option value="yes" ${hCur.m === 'yes' ? 'selected' : ''}>Match (✓)</option>
                                    <option value="no" ${hCur.m === 'no' ? 'selected' : ''}>Kein Match (✗)</option>
                                </select>
                            </div>
                        </div>

                        <div class="flex justify-center">
                            <button type="button" onclick="window.${API}.checkHam()" class="modal-pill-cta px-6 py-2 rounded-full text-xs font-semibold">
                                Prüfen
                            </button>
                        </div>

                        ${hStat ? `
                            <div class="text-xs leading-relaxed p-3.5 rounded-xl ${hStat === 'ok' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}">
                                ${hStat === 'ok' ? hTask.explain : 'Noch nicht ganz — zähle genau, wie viele der 3 Koordinaten (Anzahl, Farbe, Symbol) verschieden sind!'}
                            </div>
                        ` : ''}

                        <div class="flex items-center justify-between pt-1">
                            <button type="button" onclick="window.${API}.stepHam(-1)" class="ca-link-action">← Zurück</button>
                            <button type="button" onclick="window.${API}.stepHam(1)" class="ca-link-action">Nächste →</button>
                        </div>
                    </div>
                </section>

                <!-- KAPITEL 3: GEGENBEISPIEL-BAUKASTEN TRANSITIVITÄT (1–5) -->
                <section class="l1-chapter space-y-4">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <div class="l1-step-tag">Aufgabe 3 · Eigenschaften von Relationen</div>
                            <h3 class="text-base font-semibold kl-heading mt-0.5">Transitivität widerlegen: Finde Karte C!</h3>
                        </div>
                        ${S.renderFiveDots(5, st.transIdx, i => st.transAnswers[i] === TRANS_TASKS[i].answerIdx ? 'ok' : (st.transAnswers[i] !== undefined ? 'bad' : ''), `window.${API}.selectTrans`)}
                    </div>
                    <p class="text-xs kl-muted leading-relaxed">
                        Die Match-Relation ist <strong class="kl-heading">reflexiv ✓</strong> und <strong class="kl-heading">symmetrisch ✓</strong>,
                        aber <strong class="kl-heading">nicht transitiv ✗</strong>.
                        Gegeben sind <span class="mono kl-heading">A ~ B</span>. Klicke genau die Karte <span class="mono kl-heading">C</span> an, für die <span class="mono kl-heading">B ~ C</span> gilt, aber <span class="mono kl-heading">A ≁ C</span>!
                    </p>
                    <div class="l1-inner p-6 space-y-5">
                        <div class="flex items-center justify-between text-[11px] kl-muted">
                            <span class="mono font-medium kl-heading">${tTask.tag}</span>
                            <span class="mono">${tSolved}/5 gelöst</span>
                        </div>

                        <div class="flex flex-wrap items-center justify-center gap-4 pb-3 border-b border-white/[0.06]">
                            <div class="flex flex-col items-center gap-1">
                                <span class="mono text-[10px] kl-muted">Karte A</span>
                                ${S.renderMiniBlinkCard(tTask.a, 'w-[92px] sm:w-[104px]', tTask.hideCoords)}
                            </div>
                            <span class="mono text-xs font-bold text-emerald-400">~ Match ~</span>
                            <div class="flex flex-col items-center gap-1">
                                <span class="mono text-[10px] kl-muted">Karte B</span>
                                ${S.renderMiniBlinkCard(tTask.b, 'w-[92px] sm:w-[104px]', tTask.hideCoords)}
                            </div>
                            <span class="mono text-xs font-bold kl-muted">~ C ?</span>
                        </div>

                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            ${tTask.candidates.map((cand, ci) => {
                                const isSel = tPick === ci;
                                const isRight = tPick !== undefined && ci === tTask.answerIdx;
                                const ring = isSel
                                    ? (tOk ? 'ring-2 ring-emerald-400 bg-emerald-500/10' : 'ring-2 ring-rose-400 bg-rose-500/10')
                                    : (isRight ? 'ring-2 ring-emerald-400/70' : 'hover:bg-white/[0.05]');
                                return `
                                    <button type="button" onclick="window.${API}.pickTrans(${ci})"
                                        class="p-2.5 rounded-2xl flex flex-col items-center gap-1.5 transition-all ${ring}">
                                        <span class="mono text-[10px] kl-muted">Kandidat ${ci + 1}</span>
                                        ${S.renderMiniBlinkCard(cand, 'w-[84px] sm:w-[94px]', tTask.hideCoords)}
                                    </button>
                                `;
                            }).join('')}
                        </div>

                        ${tPick !== undefined ? `
                            <div class="text-xs leading-relaxed p-3.5 rounded-xl ${tOk ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}">
                                ${tOk ? tTask.explain : 'Prüfe beide Bedingungen: C muss mindestens ein Merkmal mit B teilen, aber KEIN einziges Merkmal mit A!'}
                            </div>
                        ` : ''}

                        <div class="flex items-center justify-between pt-1">
                            <button type="button" onclick="window.${API}.stepTrans(-1)" class="ca-link-action">← Zurück</button>
                            <button type="button" onclick="window.${API}.stepTrans(1)" class="ca-link-action">Nächste →</button>
                        </div>
                    </div>
                </section>

                <!-- KAPITEL 4: 3D-KOORDINATENRAUM (DIREKTSPRUNG + AUFGABE 4) -->
                <section class="l1-chapter space-y-4">
                    <div class="l1-inner l1-inner-accent p-5 flex flex-wrap items-center justify-between gap-4">
                        <div class="space-y-1 max-w-md">
                            <div class="l1-step-tag">Gruppenarbeit · 15 Min</div>
                            <h3 class="text-sm font-semibold kl-heading">Blink im 3D-Koordinatenraum erkunden</h3>
                            <p class="text-xs kl-muted leading-relaxed">
                                Öffne das 3D-Modell, drehe den Würfel und untersuche: Wie verteilen sich die 60 Karten? Wo liegen matchende Karten? Welche Lücken fallen auf?
                            </p>
                        </div>
                        <button type="button" onclick="window.BlinkLessonShared.openBasicModel()" class="modal-pill-cta px-5 py-2.5 rounded-full text-xs font-semibold shrink-0">
                            3D-Modell öffnen →
                        </button>
                    </div>
                </section>

                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 4 · Geometrie im 3D-Raum',
                    title: '3D-Geometrie-Detektiv',
                    intro: 'Übersetze die Match-Relation direkt in geometrische Objekte im 5×6×6-Gitter.',
                    items: GEO3D_QUIZ,
                    idx: st.geoIdx,
                    answers: st.geoAnswers,
                    apiName: API,
                    selectFn: 'selectGeo',
                    stepFn: 'stepGeo',
                    answerFn: 'answerGeo'
                })}

                <!-- KAPITEL 5: PROFI-CHECK RELATIONEN (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 5 · Profi-Check',
                    title: 'Relationen durchschauen',
                    intro: 'Fünf tiefere Fragen zu Äquivalenzrelationen, Doppel-Matches und kürzesten Zugketten.',
                    items: PROFI_QUIZ,
                    idx: st.profiIdx,
                    answers: st.profiAnswers,
                    apiName: API,
                    selectFn: 'selectProfi',
                    stepFn: 'stepProfi',
                    answerFn: 'answerProfi'
                })}

                <!-- SICHERUNG & LIVE-ABGABE -->
                <section class="l1-chapter space-y-5">
                    <div>
                        <div class="l1-step-tag">Sicherung · Live-Abgabe</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Eure 3D-Erkenntnisse & Fragen</h3>
                    </div>

                    ${S.renderGuestNameBar()}

                    <div class="l1-note-box">
                        <div class="flex items-center justify-between gap-2">
                            <label class="text-xs font-medium kl-heading">Beobachtung aus dem 3D-Koordinatenraum</label>
                            ${st.obsSentAt ? `<span class="text-[11px] text-emerald-400">Gesendet (${st.obsSentAt})</span>` : ''}
                        </div>
                        <textarea rows="2" oninput="window.${API}.updateObs(this.value)"
                            placeholder="Wie verteilen sich die 60 Karten? Welche Muster oder Lücken fallen im 3D-Raum auf?">${S.esc(st.obsText)}</textarea>
                        <div class="flex justify-end">
                            <button type="button" onclick="window.${API}.submitObs()" class="g3-action-btn px-4 py-1.5 rounded-full text-xs font-medium">
                                Beobachtung absenden
                            </button>
                        </div>
                    </div>

                    <div class="l1-inner p-5 space-y-3">
                        <label class="text-xs font-medium kl-heading block">Offene Frage zu Relationen oder zum 3D-Raum</label>
                        <div class="flex flex-wrap gap-2">
                            <input id="l2-q-input" type="text" maxlength="320"
                                onkeydown="if(event.key==='Enter'){event.preventDefault();window.${API}.addQuestion();}"
                                placeholder="z. B. Gibt es Karten mit besonders vielen Nachbarn im 60er-Deck?"
                                class="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-black/20 border border-white/[0.08] text-xs kl-heading outline-none focus:border-cyan-400">
                            <button type="button" onclick="window.${API}.addQuestion()" class="modal-pill-cta px-4 py-2 rounded-full text-xs font-semibold">
                                Absenden
                            </button>
                        </div>
                        ${st.qList.length > 0 ? `
                            <div class="space-y-2 pt-1">
                                ${st.qList.map((q, qi) => `
                                    <div class="p-3 rounded-xl bg-black/15 flex items-start justify-between gap-3 text-xs">
                                        <span class="kl-heading leading-relaxed"><span class="mono kl-muted mr-2">${qi + 1}.</span>${S.esc(q.text)}</span>
                                        <button type="button" onclick="window.${API}.removeQuestion('${q.id}')" class="kl-muted hover:text-rose-400 text-xs shrink-0">✕</button>
                                    </div>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>

                    ${subs.renderHost(API)}
                    ${S.renderFooterNav(3, 'Blink als Match-Graph — Grundlagen der Graphentheorie')}
                </section>
            </div>
        `;

        if (typeof enhanceCustomSelects === 'function') enhanceCustomSelects();
        subs.onRendered();
    }

    S.registerLesson(2, {
        render,
        getProgress,
        selectVol, stepVol, answerVol,
        selectHam, stepHam, setHamField, checkHam,
        selectTrans, stepTrans, pickTrans,
        selectGeo, stepGeo, answerGeo,
        selectProfi, stepProfi, answerProfi,
        updateObs, submitObs, addQuestion, removeQuestion,
        setAdminTab: subs.setTab,
        refreshAdminBoard: () => subs.fetch(true),
        deleteAdminItem: subs.deleteItem,
        copyAdminBoard: subs.copyActive
    });
})();
