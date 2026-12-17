// ============================================================================
// KURSSITZUNG 06: HYPER-CLUSTER UND VEKTOREN IM ℝ³ / ℤ₅³
// Ausgerichtet an Kurs_Blink_Komplett.pptx (Folien 40–45) · 5×5 Aufgaben + 5×5-Grid
// ============================================================================
(function initBlinkLesson06() {
    if (window.BlinkLesson06) return;
    const S = window.BlinkLessonShared;
    if (!S) return;

    const STORAGE_KEY = 'blink_lesson_06_v1';
    const API = 'BlinkLesson06';

    // Perfektes 5×5-Hyper-Cluster (exakt wie in models.js: x0=(0,0,0), u=(1,2,3), v=(2,1,1), n=(4,0,2))
    const HC_U = [1, 2, 3];
    const HC_V = [2, 1, 1];
    function getHyperGridCard(s, t) {
        return [
            S.mod5(s * HC_U[0] + t * HC_V[0]),
            S.mod5(s * HC_U[1] + t * HC_V[1]),
            S.mod5(s * HC_U[2] + t * HC_V[2])
        ];
    }

    // 1. CLUSTERDICHTE & 5×5-MUSTER (1–5 · Folie 40–41)
    const DENSE_QUIZ = [
        {
            tag: 'Aufgabe 1 · Clusterdichte (Folie 40)',
            prompt: 'Wie viele gültige Cluster verstecken sich in einem speziell gewählten 25-Karten-Hyper-Cluster?',
            options: [
                { id: '10',  text: 'Genau 10 Cluster (5 Zeilen + 5 Spalten)' },
                { id: '25',  text: 'Genau 25 Cluster' },
                { id: '120', text: 'Genau 120 Cluster (~37× höhere Dichte als Zufall!)' },
                { id: '155', text: '155 Cluster' }
            ],
            answer: '120',
            explain: 'Richtig! Während 25 zufällige Karten im Schnitt nur ca. 3,2 Cluster enthalten, liefert ein 25er-Hyper-Cluster satte 120 Cluster (~37× so viel)!'
        },
        {
            tag: 'Aufgabe 2 · Rolle der 3 grauen Startkarten',
            prompt: 'Im 5×5-Bauplan eines Hyper-Clusters (Folie 41) sind 3 Startkarten x, y, z markiert. Wozu reichen genau diese 3 Karten aus?',
            options: [
                { id: 'span', text: 'Sie legen den Startpunkt x und die beiden Richtungsvektoren u = y − x und v = z − x eindeutig fest — damit stehen alle 25 Karten fest!' },
                { id: 'rand', text: 'Die restlichen 22 Karten werden zufällig dazugemischt.' },
                { id: 'only3', text: 'Sie bestimmen nur die erste Zeile.' },
                { id: 'none', text: 'Sie werden vor Spielbeginn aussortiert.' }
            ],
            answer: 'span',
            explain: 'Genau! Wie in der analytischen Geometrie spannen 3 nicht-kollineare Punkte x, y, z eine komplette Ebene E = { x + s·u + t·v (mod 5) } aus 25 Karten auf!'
        },
        {
            tag: 'Aufgabe 3 · Zeilen, Spalten & Diagonalen',
            prompt: 'Warum bildet in unserem Hyper-Cluster oben (u = (1,2,3), v = (2,1,1)) JEDE Zeile, JEDE Spalte und JEDE Diagonale ein strenges Cluster?',
            options: [
                { id: 'nozero', text: 'Weil die Richtungsvektoren u, v, u+v = (3,3,4) und u−v = (4,1,2) alle KEINE 0 enthalten — jede Koordinate durchläuft alle 5 Werte!' },
                { id: 'same',   text: 'Weil alle 25 Karten dieselbe Farbe haben.' },
                { id: 'lucky',  text: 'Nur bei t = 0, ab der zweiten Spalte bricht das Muster.' },
                { id: 'six',    text: 'Weil wir modulo 6 rechnen.' }
            ],
            answer: 'nozero',
            explain: 'Volltreffer! Da 5 eine Primzahl ist, durchläuft t·d (mod 5) für jedes d ≠ 0 alle 5 Werte {0, 1, 2, 3, 4} genau einmal!'
        },
        {
            tag: 'Aufgabe 4 · Zufall vs. Struktur',
            prompt: 'Zieht man 25 Karten rein zufällig aus dem 125er-Deck (wie in einer Zufalls-Daily-Challenge), wie viele Cluster sind im Durchschnitt enthalten?',
            options: [
                { id: '3',   text: 'Nur rund 3,3 Cluster — deshalb fühlt sich die Zufalls-Auslage oft schwer an!' },
                { id: '60',  text: 'Etwa 60 Cluster.' },
                { id: '120', text: 'Immer genau 120 Cluster.' },
                { id: '0',   text: 'Garantiert 0 Cluster.' }
            ],
            answer: '3',
            explain: 'Genau! 120 / 3,26 ≈ 37 → das erklärt den Faktor „~37× höhere Clusterdichte“ auf Folie 40!'
        },
        {
            tag: 'Aufgabe 5 · Profi · Warum genau 120 = 5! ?',
            prompt: 'In unserem Hyper-Cluster gilt die feste Beziehung x₃ ≡ 3·x₁ (mod 5), während x₂ frei alle 5 Werte annehmen darf. Warum entstehen dadurch EXAKT 120 Cluster?',
            options: [
                { id: 'fac', text: 'Zu jeder der 5 Anzahlen x₁ ist x₃ fest mitbestimmt (automatisch verschieden!) — für die 5 verschiedenen Farben x₂ gibt es genau 5! = 120 Zuordnungen!' },
                { id: 'mul', text: 'Weil 25 · 5 − 5 = 120 ist.' },
                { id: 'sub', text: 'Weil 125 − 5 = 120 ist.' },
                { id: 'rnd', text: 'Die Zahl 120 ist nur gerundet.' }
            ],
            answer: 'fac',
            explain: 'Wunderschöne Kombination aus Algebra & Kombinatorik! Sobald x₁ und x₃ gekoppelt sind, ergibt jede beliebige Permutation der 5 Farben x₂ auf die 5 Anzahlen ein gültiges Cluster → exakt 5! = 120!'
        }
    ];

    // 2. MOD-5-VEKTOR-LABOR (1–5 · Custom-Dropdowns (x₁, x₂, x₃) + Live-Karte!)
    const MOD5_TASKS = [
        {
            tag: 'Aufgabe 1 · Einstieg (Addition)',
            formula: 'p + v  (mod 5)   mit  p = (1, 2, 0),  v = (1, 1, 2)',
            target: [2, 3, 2],
            explain: '(1+1, 2+1, 0+2) = (2, 3, 2) — noch ganz ohne Überlauf!'
        },
        {
            tag: 'Aufgabe 2 · Überlauf mod 5',
            formula: 'p + v  (mod 5)   mit  p = (3, 4, 2),  v = (2, 3, 4)',
            target: [0, 2, 1],
            explain: '(3+2, 4+3, 2+4) = (5, 7, 6) ≡ (0, 2, 1) mod 5! (5 → 0, 7 → 2, 6 → 1)'
        },
        {
            tag: 'Aufgabe 3 · Punkt auf einer Geraden',
            formula: 'p + 3 · v  (mod 5)   mit  p = (0, 0, 0),  v = (1, 2, 3)',
            target: [3, 1, 4],
            explain: '3 · (1, 2, 3) = (3, 6, 9) ≡ (3, 1, 4) mod 5!'
        },
        {
            tag: 'Aufgabe 4 · Startpunkt + Skalar',
            formula: 'p + 2 · v  (mod 5)   mit  p = (4, 1, 3),  v = (2, 1, 1)',
            target: [3, 3, 0],
            explain: '(4 + 4, 1 + 2, 3 + 2) = (8, 3, 5) ≡ (3, 3, 0) mod 5!'
        },
        {
            tag: 'Aufgabe 5 · Profi · Ebenenpunkt',
            formula: 'x₀ + 2·u + 3·v  (mod 5)   mit  x₀=(1,0,2), u=(1,2,3), v=(2,1,1)',
            target: [4, 2, 1],
            explain: 'Stark gerechnet! x₁: 1+2+6=9≡4 · x₂: 0+4+3=7≡2 · x₃: 2+6+3=11≡1 → (4, 2, 1)!'
        }
    ];

    // 3. GERADEN & STRENGE CLUSTER (1–5 · Folie 42)
    const LINE_QUIZ = [
        {
            tag: 'Aufgabe 1 · Größe einer Geraden',
            prompt: 'Wie viele Karten liegen auf einer Geraden g: p + t · v (mod 5) für t ∈ {0, 1, 2, 3, 4} (mit v ≠ (0,0,0))?',
            options: [
                { id: '3',  text: '3 Karten (ein SKT)' },
                { id: '5',  text: 'Genau 5 Karten' },
                { id: '10', text: '10 Karten' },
                { id: '25', text: '25 Karten' }
            ],
            answer: '5',
            explain: 'Genau! Für jeden der 5 Parameterwerte t = 0, 1, 2, 3, 4 entsteht genau ein Punkt im ℤ₅³ → 5 Karten!'
        },
        {
            tag: 'Aufgabe 2 · Bedingung für strenges Cluster',
            prompt: 'Wann genau bilden die 5 Karten einer Geraden p + t · v (mod 5) ein gültiges (strenges) Cluster?',
            options: [
                { id: 'allnz', text: 'Genau dann, wenn ALLE 3 Einträge von v ungleich 0 sind (v₁, v₂, v₃ ∈ {1, 2, 3, 4}).' },
                { id: 'onez',  text: 'Genau dann, wenn mindestens ein Eintrag von v gleich 0 ist.' },
                { id: 'sum5',  text: 'Nur wenn v₁ + v₂ + v₃ = 5 gilt.' },
                { id: 'always', text: 'Jede beliebige Gerade im ℤ₅³ ist immer ein Cluster.' }
            ],
            answer: 'allnz',
            explain: 'Richtig! Nur wenn kein Eintrag 0 ist, ändern sich bei jedem Schritt ALLE 3 Merkmale gleichzeitig (d_H = 3 für alle Paare)!'
        },
        {
            tag: 'Aufgabe 3 · Was passiert bei einer 0?',
            prompt: 'Betrachte die Gerade g: (1, 3, 2) + t · (2, 0, 3) (mod 5). Warum ist g KEIN Cluster?',
            options: [
                { id: 'const', text: 'Weil v₂ = 0 ist: Alle 5 Karten behalten starr dieselbe Farbe x₂ = 3 (Blau)!' },
                { id: 'short', text: 'Weil die Gerade nur 3 Karten enthält.' },
                { id: 'out',   text: 'Weil die Werte größer als 5 werden.' },
                { id: 'is',    text: 'Doch, das ist ein gültiges Cluster.' }
            ],
            answer: 'const',
            explain: 'Genau! Eine 0 im Richtungsvektor friert die zugehörige Koordinate ein → statt 0 Matches entsteht sogar eine komplette K₅-Match-Clique!'
        },
        {
            tag: 'Aufgabe 4 · Vielfache Richtungsvektoren',
            prompt: 'Vergleiche g₁: (0,0,0) + t · (1, 2, 3) und g₂: (0,0,0) + t · (2, 4, 1) (mod 5). Was fällt auf?',
            options: [
                { id: 'same', text: 'Beide erzeugen exakt dieselben 5 Karten (nur in anderer Reihenfolge), weil (2,4,1) ≡ 2·(1,2,3) mod 5!' },
                { id: 'disj', text: 'Sie haben außer (0,0,0) keine einzige Karte gemeinsam.' },
                { id: 'g2no', text: 'Nur g₁ ist ein Cluster, g₂ nicht.' },
                { id: '25',   text: 'Zusammen bilden sie 25 Karten.' }
            ],
            answer: 'same',
            explain: 'Stark erkannt! Jedes nicht-triviale Vielfache k·v (k ∈ {1,2,3,4}) zeigt mod 5 in dieselbe Richtung und erzeugt dieselbe Gerade!'
        },
        {
            tag: 'Aufgabe 5 · Profi · Strenge Cluster durch einen Punkt',
            prompt: 'Wie viele verschiedene strenge Cluster (Geraden mit nullfreiem Richtungsvektor) verlaufen durch eine fest gewählte Karte p im ℤ₅³?',
            options: [
                { id: '4',  text: '4 strenge Cluster' },
                { id: '16', text: '4³ / 4 = 64 / 4 = 16 strenge Cluster' },
                { id: '31', text: '31 strenge Cluster' },
                { id: '64', text: '64 strenge Cluster' }
            ],
            answer: '16',
            explain: 'Brilliant! Es gibt 4·4·4 = 64 nullfreie Richtungsvektoren, aber jeweils 4 skalare Vielfache (1v, 2v, 3v, 4v) beschreiben dieselbe Gerade → 64 / 4 = 16!'
        }
    ];

    // 4. NORMALENVEKTOR-KRITERIUM & EBENEN-KLASSIFIKATOR (1–5 · Folie 43–44)
    const PLANE_TASKS = [
        {
            tag: 'Ebene 1 · Koordinatenebene',
            prompt: 'Gegeben ist die Ebene mit dem Normalenvektor n = (0, 1, 0) (Gleichung: x₂ ≡ 3 mod 5). Wie viele Cluster enthält diese 25-Karten-Ebene?',
            options: [
                { id: '0',   text: '0 Cluster (Koordinatenebene · 2 Nullen in n)' },
                { id: '15',  text: '15 Cluster (Schräge MDS-Ebene · 0 Nullen in n)' },
                { id: '120', text: '120 Cluster (Hyper-Cluster · genau 1 Null in n)' }
            ],
            answer: '0',
            explain: 'Richtig! 2 Nullen im Normalenvektor bedeuten: eine Koordinate ist konstant (alle 25 Karten sind blau) → kein einziges Cluster möglich (0 Cluster)!'
        },
        {
            tag: 'Ebene 2 · Hyper-Cluster-Check',
            prompt: 'Unser 5×5-Beispiel oben hat den Normalenvektor n = (4, 0, 2) (Gleichung: 4x₁ + 2x₃ ≡ 0 mod 5). Zu welchem Ebenentyp gehört sie?',
            options: [
                { id: '0',   text: '0 Cluster (Koordinatenebene · 2 Nullen)' },
                { id: '15',  text: '15 Cluster (Schräge MDS-Ebene · 0 Nullen)' },
                { id: '120', text: '120 Cluster (Hyper-Cluster · genau 1 Null!)' }
            ],
            answer: '120',
            explain: 'Volltreffer! n = (4, 0, 2) hat GENAU EINE Null (n₂ = 0) → perfektes Hyper-Cluster mit 120 Clustern!'
        },
        {
            tag: 'Ebene 3 · Schräge MDS-Ebene',
            prompt: 'Die Ebene im Erweiterten 3D-Modell mit Normalenvektor n = (1, 3, 3) hat KEINE einzige Null. Wie viele Cluster stecken in ihr?',
            options: [
                { id: '0',   text: '0 Cluster (Koordinatenebene · 2 Nullen)' },
                { id: '15',  text: '15 Cluster (Schräge MDS-Ebene · 0 Nullen)' },
                { id: '120', text: '120 Cluster (Hyper-Cluster · genau 1 Null)' }
            ],
            answer: '15',
            explain: 'Genau! 0 Nullen im Normalenvektor → keine Koordinate ist starr, aber alle 3 sind gekoppelt (MDS-Code) → genau 15 strenge Cluster (und keine weiteren)!'
        },
        {
            tag: 'Ebene 4 · Kreuzprodukt berechnen',
            prompt: 'Berechne den Normalenvektor n = u × v (mod 5) für u = (1, 0, 2) und v = (0, 1, 0). Was für eine Ebene spannen u und v auf?',
            options: [
                { id: '0',   text: '0 Cluster (2 Nullen in n)' },
                { id: '15',  text: '15 Cluster (0 Nullen in n)' },
                { id: '120', text: '120 Cluster — denn n = (0−2, 0−0, 1−0) ≡ (3, 0, 1) hat genau 1 Null!' }
            ],
            answer: '120',
            explain: 'Stark gerechnet! n = (3, 0, 1) hat genau 1 Null (und Check: n·u = 3+0+2 = 5 ≡ 0, n·v = 0) → echtes Hyper-Cluster!'
        },
        {
            tag: 'Ebene 5 · Profi · Kreuzprodukt aus dem 3D-Modell',
            prompt: 'Profi: Im Erweiterten 3D-Modell spannen u = (2, 0, 1) und v = (2, 1, 0) eine 25-Karten-Ebene auf. Bestimme n = u × v (mod 5) und den Ebenentyp!',
            options: [
                { id: '0',   text: '0 Cluster (2 Nullen)' },
                { id: '15',  text: '15 Cluster — denn n = (0−1, 2−0, 2−0) ≡ (4, 2, 2) hat 0 Nullen!' },
                { id: '120', text: '120 Cluster (genau 1 Null)' }
            ],
            answer: '15',
            explain: 'Meisterhaft! n = (4, 2, 2) ≡ 4 · (1, 3, 3) (mod 5) besitzt KEINE Null → schräge MDS-Ebene mit nur 15 Clustern (obwohl sowohl u als auch v eine Null hatten)!'
        }
    ];

    // 5. PROFI-CHECK ALLE 155 EBENEN (1–5 · Folie 44)
    const PROFI_QUIZ = [
        {
            tag: 'Profi 1 · Warum 155 Ebenen?',
            prompt: 'Wie kommt man im ℤ₅³ exakt auf die Gesamtzahl von 155 verschiedenen Ebenen (Folie 44)?',
            options: [
                { id: '155', text: 'Es gibt (5³ − 1) / (5 − 1) = 124 / 4 = 31 verschiedene Normalenrichtungen, und zu jeder Richtung 5 parallele Verschiebungen d ∈ {0..4} → 31 · 5 = 155!' },
                { id: 'add', text: '125 Karten + 25 Karten + 5 Karten = 155.' },
                { id: 'rnd', text: '155 ist nur ein Schätzwert aus Simulationen.' },
                { id: 'sq',  text: '5 · 5 · 6 + 5 = 155.' }
            ],
            answer: '155',
            explain: 'Kristallklare Rechnung! Von den 124 Normalenvektoren ≠ (0,0,0) ergeben jeweils 4 skalare Vielfache dieselbe Stellung → 31 Stellungen × 5 Parallel-Ebenen = 155!'
        },
        {
            tag: 'Profi 2 · Wie viele Hyper-Cluster gibt es?',
            prompt: 'Wie teilen sich die 155 Ebenen auf die drei Typen (0 Cluster · 120 Cluster · 15 Cluster) auf?',
            options: [
                { id: 'split', text: '15 Koordinatenebenen (0 Cluster) + 60 Hyper-Cluster (120 Cluster) + 80 schräge MDS-Ebenen (15 Cluster) = 155!' },
                { id: 'eq',    text: 'Jeweils ca. 50 pro Typ.' },
                { id: 'most',  text: '120 Hyper-Cluster + 35 andere = 155.' },
                { id: 'one',   text: 'Nur genau 1 einziges Hyper-Cluster im gesamten ℤ₅³.' }
            ],
            answer: 'split',
            explain: 'Exakt! 2 Nullen: 3·5 = 15 · 1 Null: 3·4·5 = 60 Hyper-Cluster · 0 Nullen: 4·4·5 = 80 MDS-Ebenen → 15 + 60 + 80 = 155!'
        },
        {
            tag: 'Profi 3 · Warum mod 5 (Primzahl)?',
            prompt: 'Warum funktioniert die elegante Vektor- und Ebenengeometrie im 5×5×5-Deck so perfekt — und was wäre bei einem 4×4×4-Deck (mod 4) anders?',
            options: [
                { id: 'prime', text: '5 ist eine Primzahl (ℤ₅ ist ein Körper ohne Nullteiler!). Mod 4 gilt z. B. 2 · 2 ≡ 0, sodass Geraden zusammenfallen!' },
                { id: 'size',  text: 'Nur weil 4 kleiner als 5 ist.' },
                { id: 'same',  text: 'Mod 4 verhält sich exakt genauso wie mod 5.' },
                { id: 'col',   text: 'Weil es nur 4 Grundfarben gibt.' }
            ],
            answer: 'prime',
            explain: 'Echte Hochschulmathematik verständlich auf den Punkt gebracht! Weil 5 prim ist, hat jede Zahl ≠ 0 ein multiplikatives Inverses in 𝔽₅ — deshalb bleiben alle Geraden und Ebenen sauber!'
        },
        {
            tag: 'Profi 4 · Skalarmultiplikation am Normalenvektor',
            prompt: 'Vergleiche die Ebenen 4x₁ + 2x₃ ≡ 0 (mod 5) und 2x₁ + 1x₃ ≡ 0 (mod 5). Wie stehen sie zueinander?',
            options: [
                { id: 'id',   text: 'Es ist EXAKT dieselbe Ebene — die zweite Gleichung entsteht durch Multiplikation mit 3 (mod 5): 3·4=12≡2, 3·2=6≡1!' },
                { id: 'par',  text: 'Sie sind parallel und disjunkt.' },
                { id: 'perp', text: 'Sie schneiden sich in genau 1 Punkt.' },
                { id: 'diff', text: 'Die eine hat 120 Cluster, die andere 0.' }
            ],
            answer: 'id',
            explain: 'Genau deshalb teilen wir beim Zählen der 155 Ebenen durch 4 (die 4 Faktoren 1, 2, 3, 4 mod 5)!'
        },
        {
            tag: 'Profi 5 · Schnitt zweier Hyper-Cluster',
            prompt: 'Zwei verschiedene, nicht-parallele Ebenen im ℤ₅³ schneiden sich — aus wie vielen Karten besteht ihre Schnittmenge?',
            options: [
                { id: '1',  text: 'Aus genau 1 Karte.' },
                { id: '5',  text: 'Aus genau 5 Karten (einer Schnittgeraden im ℤ₅³)!' },
                { id: '10', text: 'Aus 10 Karten.' },
                { id: '0',  text: 'Nicht-parallele Ebenen schneiden sich gar nicht.' }
            ],
            answer: '5',
            explain: 'Genau wie im ℝ³ schneiden sich zwei nicht-parallele Ebenen in einer Geraden — und jede Gerade im ℤ₅³ besteht aus exakt 5 Karten!'
        }
    ];

    const DEFAULT_STATE = {
        gridHighlight: 'row0', // 'row0' | 'col0' | 'diag' | 'anti' | 'starts'
        denseIdx: 0, denseAnswers: {},
        modIdx: 0, modInputs: { 0: [0, 0, 0], 1: [0, 0, 0], 2: [0, 0, 0], 3: [0, 0, 0], 4: [0, 0, 0] }, modStatus: {},
        lineIdx: 0, lineAnswers: {},
        planeIdx: 0, planeAnswers: {},
        profiIdx: 0, profiAnswers: {},
        obsText: '', obsSentAt: null,
        qList: []
    };

    let st = loadState();
    const subs = S.createSubmissionController(6, {
        obsLabel: 'Vorwissen & Aha-Momente',
        qLabel: 'Fragen zu Vektoren & Ebenen'
    });

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                return {
                    ...DEFAULT_STATE,
                    ...p,
                    modInputs: { 0: [0, 0, 0], 1: [0, 0, 0], 2: [0, 0, 0], 3: [0, 0, 0], 4: [0, 0, 0], ...(p.modInputs || {}) },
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
        done += DENSE_QUIZ.filter((q, i) => st.denseAnswers[i] === q.answer).length;
        done += MOD5_TASKS.filter((_, i) => st.modStatus[i] === 'ok').length;
        done += LINE_QUIZ.filter((q, i) => st.lineAnswers[i] === q.answer).length;
        done += PLANE_TASKS.filter((q, i) => st.planeAnswers[i] === q.answer).length;
        done += PROFI_QUIZ.filter((q, i) => st.profiAnswers[i] === q.answer).length;
        return { done, total: 25 };
    }

    function renderIntoHost() {
        if (!S.isLessonVisible(6)) return;
        const host = document.getElementById('lesson-dynamic-content');
        if (host) render(host);
    }

    function setGridHighlight(m) { st.gridHighlight = m; S.playTick(); saveState(); renderIntoHost(); }

    function selectDense(i) { st.denseIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepDense(d) { st.denseIdx = (st.denseIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerDense(id) { st.denseAnswers[st.denseIdx] = id; S.playFeedback(id === DENSE_QUIZ[st.denseIdx].answer); saveState(); renderIntoHost(); }

    function selectMod(i) { st.modIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepMod(d) { st.modIdx = (st.modIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function setModCoord(axis, val) {
        const cur = [...(st.modInputs[st.modIdx] || [0, 0, 0])];
        cur[axis] = S.mod5(val);
        st.modInputs[st.modIdx] = cur;
        delete st.modStatus[st.modIdx];
        saveState();
        renderIntoHost();
    }
    function checkMod() {
        const cur = st.modInputs[st.modIdx] || [0, 0, 0];
        const tgt = MOD5_TASKS[st.modIdx].target;
        const ok = cur[0] === tgt[0] && cur[1] === tgt[1] && cur[2] === tgt[2];
        st.modStatus[st.modIdx] = ok ? 'ok' : 'bad';
        S.playFeedback(ok, ok);
        saveState();
        renderIntoHost();
    }

    function selectLine(i) { st.lineIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepLine(d) { st.lineIdx = (st.lineIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerLine(id) { st.lineAnswers[st.lineIdx] = id; S.playFeedback(id === LINE_QUIZ[st.lineIdx].answer); saveState(); renderIntoHost(); }

    function selectPlane(i) { st.planeIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepPlane(d) { st.planeIdx = (st.planeIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerPlane(id) { st.planeAnswers[st.planeIdx] = id; S.playFeedback(id === PLANE_TASKS[st.planeIdx].answer); saveState(); renderIntoHost(); }

    function selectProfi(i) { st.profiIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepProfi(d) { st.profiIdx = (st.profiIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerProfi(id) { st.profiAnswers[st.profiIdx] = id; S.playFeedback(id === PROFI_QUIZ[st.profiIdx].answer); saveState(); renderIntoHost(); }

    function updateObs(v) { st.obsText = String(v || '').slice(0, 700); saveState(); }
    async function submitObs() {
        const text = String(st.obsText || '').trim();
        if (!text) { S.toast('Bitte zuerst einen Beitrag eintragen.', 'warn'); return; }
        const res = await subs.submit('observation', text);
        if (res.ok) {
            st.obsSentAt = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        }
        saveState();
        S.playTick();
        S.toast(res.ok ? 'Beitrag an die Kursleitung gesendet!' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }
    async function addQuestion() {
        const inp = document.getElementById('l6-q-input');
        if (!inp) return;
        const text = inp.value.trim();
        if (!text) return;
        st.qList.push({ id: Date.now().toString(36), text: text.slice(0, 320) });
        inp.value = '';
        saveState();
        S.playTick();
        const res = await subs.submit('question', text);
        S.toast(res.ok ? 'Frage an die Kursleitung gesendet!' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }
    function removeQuestion(id) {
        st.qList = st.qList.filter(q => q.id !== id);
        S.playTick();
        saveState();
        renderIntoHost();
    }

    function isCellHighlighted(s, t, mode) {
        if (mode === 'starts') return (s === 0 && t === 0) || (s === 1 && t === 0) || (s === 0 && t === 1);
        if (mode === 'row0') return s === 0;
        if (mode === 'col0') return t === 0;
        if (mode === 'diag') return s === t;
        if (mode === 'anti') return (s + t) % 5 === 4;
        return false;
    }

    function render(container) {
        if (!container) return;
        const prog = getProgress();

        const mTask = MOD5_TASKS[st.modIdx];
        const mCur = st.modInputs[st.modIdx] || [0, 0, 0];
        const mStat = st.modStatus[st.modIdx];
        const mSolved = MOD5_TASKS.filter((_, i) => st.modStatus[i] === 'ok').length;

        const gridCells = [];
        for (let s = 0; s < 5; s++) {
            for (let t = 0; t < 5; t++) {
                const c = getHyperGridCard(s, t);
                const hi = isCellHighlighted(s, t, st.gridHighlight);
                const colHex = (typeof PALETTE_Y !== 'undefined' && PALETTE_Y[c[1]]) ? PALETTE_Y[c[1]].hex : '#38bdf8';
                const cnt = (typeof PALETTE_X !== 'undefined' && PALETTE_X[c[0]]) ? PALETTE_X[c[0]].count : c[0];
                const sym = typeof getSymbolInnerSVG === 'function'
                    ? `<svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0">${getSymbolInnerSVG(c[2], colHex, '#0f172a', 1.2)}</svg>`
                    : '';
                gridCells.push(`
                    <div class="p-2 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all ${hi ? 'bg-cyan-400/18 ring-1 ring-cyan-400/60' : 'bg-black/15 opacity-60'}">
                        <div class="flex items-center gap-1">${sym}<span class="mono text-[11px] font-bold kl-heading">${cnt}×</span></div>
                        <span class="mono text-[9.5px] kl-muted">(${c.join(',')})</span>
                    </div>
                `);
            }
        }

        container.innerHTML = `
            <div class="l1-flow max-w-3xl mx-auto space-y-12 pb-6">

                ${S.renderHeader({
                    lessonNum: 6,
                    lead: 'Wie können 25 ausgewählte Karten 120 Cluster enthalten — 37× mehr als reiner Zufall? Heute öffnen wir den Werkzeugkasten der analytischen Geometrie modulo 5: Vektoren, Geraden, Normalenvektoren und alle 155 Ebenen im ℤ₅³!',
                    goals: [
                        'Clusterdichte: Zufall (Daily Challenge) vs. Hyper-Cluster',
                        'Vektoren, Geraden (5 Karten) & Ebenen (25 Karten) mod 5',
                        'Normalenvektor-Kriterium & alle 155 Ebenen im Überblick'
                    ],
                    done: prog.done,
                    total: prog.total
                })}

                <!-- BAUPLAN EINES HYPER-CLUSTERS (5×5-GITTER + TOOLSPRÜNGE) -->
                <section class="l1-chapter space-y-4">
                    <div>
                        <div class="l1-step-tag">Einstieg & Erarbeitung I · Folie 40–41</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Bauplan eines 5×5-Hyper-Clusters (120 Cluster!)</h3>
                    </div>

                    <div class="l1-inner p-5 space-y-4">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div class="flex flex-wrap gap-1.5">
                                ${[
                                    ['starts', '3 Startkarten (x, y, z)'],
                                    ['row0', 'Zeile (Richtung v)'],
                                    ['col0', 'Spalte (Richtung u)'],
                                    ['diag', 'Diagonale (u + v)'],
                                    ['anti', 'Nebendiagonale (u − v)']
                                ].map(([k, lbl]) => `
                                    <button type="button" onclick="window.${API}.setGridHighlight('${k}')"
                                        class="px-3 py-1.5 rounded-full text-[11px] font-medium transition-all ${st.gridHighlight === k ? 'bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-400/40' : 'bg-white/[0.04] kl-muted hover:text-white'}">
                                        ${lbl}
                                    </button>
                                `).join('')}
                            </div>
                            <span class="mono text-[11px] kl-muted">u=(1,2,3) · v=(2,1,1) · n=(4,0,2)</span>
                        </div>
                        <div class="grid grid-cols-5 gap-2">
                            ${gridCells.join('')}
                        </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div class="l1-inner l1-inner-accent p-4 flex items-center justify-between gap-3">
                            <div>
                                <div class="text-xs font-semibold kl-heading">Stochastik-Labor</div>
                                <div class="text-[11px] kl-muted">Clusterdichte live simulieren</div>
                            </div>
                            <button type="button" onclick="window.BlinkLessonShared.openLab('phase')" class="g3-action-btn px-3.5 py-1.5 rounded-full text-[11px] font-medium shrink-0">
                                Öffnen →
                            </button>
                        </div>
                        <div class="l1-inner l1-inner-accent p-4 flex items-center justify-between gap-3">
                            <div>
                                <div class="text-xs font-semibold kl-heading">Erweitertes 3D-Modell</div>
                                <div class="text-[11px] kl-muted">Hyper-Cluster im 3D-Raum drehen</div>
                            </div>
                            <button type="button" onclick="window.BlinkLessonShared.openAdvancedModel('hyper120')" class="modal-pill-cta px-3.5 py-1.5 rounded-full text-[11px] font-semibold shrink-0">
                                3D öffnen →
                            </button>
                        </div>
                    </div>
                </section>

                <!-- AUFGABE 1: CLUSTERDICHTE & 5×5-MUSTER (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 1 · Zufall vs. Hyper-Cluster',
                    title: 'Das Geheimnis der 120 Cluster',
                    intro: 'Vergleiche 25 zufällige Karten mit unserem 5×5-Hyper-Cluster.',
                    items: DENSE_QUIZ,
                    idx: st.denseIdx,
                    answers: st.denseAnswers,
                    apiName: API,
                    selectFn: 'selectDense',
                    stepFn: 'stepDense',
                    answerFn: 'answerDense'
                })}

                <!-- AUFGABE 2: MOD-5-VEKTOR-LABOR (1–5 · Custom-Dropdowns!) -->
                <section class="l1-chapter space-y-4">
                    <div class="flex flex-wrap items-end justify-between gap-3">
                        <div>
                            <div class="l1-step-tag">Aufgabe 2 · Exkurs Vektoren mod 5 (Folie 42)</div>
                            <h3 class="text-base font-semibold kl-heading mt-0.5">Mod-5-Vektor-Labor</h3>
                        </div>
                        ${S.renderFiveDots(5, st.modIdx, i => st.modStatus[i] === 'ok' ? 'ok' : (st.modStatus[i] === 'bad' ? 'bad' : ''), `window.${API}.selectMod`)}
                    </div>
                    <p class="text-xs kl-muted leading-relaxed">
                        Wir rechnen pro Koordinate <strong class="kl-heading">modulo 5</strong> (Rest bei Division durch 5 → Werte <span class="mono kl-heading">0, 1, 2, 3, 4</span>).
                        Stelle das gesuchte Ergebnistripel über die Dropdowns ein — die passende 125er-Karte aktualisiert sich live!
                    </p>
                    <div class="l1-inner p-6 space-y-5">
                        <div class="flex items-center justify-between text-[11px] kl-muted">
                            <span class="mono font-medium kl-heading">${mTask.tag}</span>
                            <span class="mono">${mSolved}/5 gelöst</span>
                        </div>

                        <div class="p-3.5 rounded-xl bg-black/20 text-center mono text-xs sm:text-sm font-semibold kl-heading">
                            ${mTask.formula}
                        </div>

                        <div class="flex flex-col sm:flex-row items-center justify-center gap-6">
                            <div class="flex flex-col items-center gap-1.5">
                                <span class="mono text-[11px] kl-muted">Deine Karte: (${mCur.join(', ')})</span>
                                ${S.renderMiniBlinkCard(mCur, 'w-[100px] sm:w-[112px]', false)}
                            </div>

                            <div class="space-y-3 w-full max-w-[230px]">
                                ${[
                                    [0, 'x₁ (mod 5)'],
                                    [1, 'x₂ (mod 5)'],
                                    [2, 'x₃ (mod 5)']
                                ].map(([ax, lbl]) => `
                                    <div class="flex items-center justify-between gap-3 text-xs">
                                        <span class="kl-muted mono">${lbl}</span>
                                        <select onchange="window.${API}.setModCoord(${ax}, this.value)" class="fu-select mono text-xs px-3 py-2 w-28">
                                            ${[0, 1, 2, 3, 4].map(v => `<option value="${v}" ${mCur[ax] === v ? 'selected' : ''}>${v}</option>`).join('')}
                                        </select>
                                    </div>
                                `).join('')}
                                <button type="button" onclick="window.${API}.checkMod()" class="modal-pill-cta w-full py-2 rounded-full text-xs font-semibold">
                                    Ergebnis prüfen
                                </button>
                            </div>
                        </div>

                        ${mStat ? `
                            <div class="text-xs leading-relaxed p-3.5 rounded-xl ${mStat === 'ok' ? 'bg-emerald-500/10 text-emerald-300' : 'bg-rose-500/10 text-rose-300'}">
                                ${mStat === 'ok' ? mTask.explain : 'Noch nicht ganz — rechne jede Koordinate einzeln und ziehe bei ≥ 5 einfach so oft 5 ab, bis der Wert in {0, 1, 2, 3, 4} liegt!'}
                            </div>
                        ` : ''}

                        <div class="flex items-center justify-between pt-1">
                            <button type="button" onclick="window.${API}.stepMod(-1)" class="ca-link-action">← Zurück</button>
                            <button type="button" onclick="window.${API}.stepMod(1)" class="ca-link-action">Nächste →</button>
                        </div>
                    </div>
                </section>

                <!-- AUFGABE 3: GERADEN & STRENGE CLUSTER (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 3 · Geraden im ℤ₅³',
                    title: 'Gerade = strenges Cluster?',
                    intro: 'Wann bilden die 5 Punkte einer Geraden p + t·v (mod 5) ein gültiges Cluster?',
                    items: LINE_QUIZ,
                    idx: st.lineIdx,
                    answers: st.lineAnswers,
                    apiName: API,
                    selectFn: 'selectLine',
                    stepFn: 'stepLine',
                    answerFn: 'answerLine'
                })}

                <!-- AUFGABE 4: NORMALENVEKTOR-KRITERIUM & 155 EBENEN (1–5) -->
                <section class="l1-chapter space-y-4">
                    <div>
                        <div class="l1-step-tag">Erarbeitung II · Folie 43–44</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Alle 155 Ebenen über den Normalenvektor n = (n₁, n₂, n₃)</h3>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <div class="l1-inner p-3.5 space-y-1">
                            <div class="mono text-[11px] text-rose-300 font-semibold">2 Nullen in n · 15 Ebenen</div>
                            <div class="font-semibold kl-heading">0 Cluster</div>
                            <p class="kl-muted text-[11px]">Koordinatenebenen (1 Merkmal starr konstant).</p>
                        </div>
                        <div class="l1-inner l1-inner-accent p-3.5 space-y-1">
                            <div class="mono text-[11px] text-emerald-300 font-semibold">Genau 1 Null in n · 60 Ebenen</div>
                            <div class="font-semibold kl-heading">120 Cluster (Hyper-Cluster!)</div>
                            <p class="kl-muted text-[11px]">Zwei Merkmale gekoppelt, drittes frei → 5! = 120.</p>
                        </div>
                        <div class="l1-inner p-3.5 space-y-1">
                            <div class="mono text-[11px] text-cyan-300 font-semibold">0 Nullen in n · 80 Ebenen</div>
                            <div class="font-semibold kl-heading">15 Cluster (MDS-Ebene)</div>
                            <p class="kl-muted text-[11px]">Alle 3 Merkmale gekoppelt → genau 15 strenge Cluster.</p>
                        </div>
                    </div>
                </section>

                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 4 · Ebenen-Klassifikator',
                    title: 'Hyper-Cluster am Normalenvektor erkennen',
                    intro: 'Bestimme anhand von n (oder u × v mod 5), wie viele Cluster in der 25-Karten-Ebene stecken.',
                    items: PLANE_TASKS,
                    idx: st.planeIdx,
                    answers: st.planeAnswers,
                    apiName: API,
                    selectFn: 'selectPlane',
                    stepFn: 'stepPlane',
                    answerFn: 'answerPlane'
                })}

                <!-- AUFGABE 5: PROFI-CHECK (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 5 · Profi-Check',
                    title: 'Die 155 Ebenen durchdringen',
                    intro: 'Fünf tiefere Fragen zu ℤ₅, Primzahl-Symmetrie, Skalarmultiplikation und Schnittgeraden.',
                    items: PROFI_QUIZ,
                    idx: st.profiIdx,
                    answers: st.profiAnswers,
                    apiName: API,
                    selectFn: 'selectProfi',
                    stepFn: 'stepProfi',
                    answerFn: 'answerProfi'
                })}

                <!-- LIVE-ABGABE & ADMIN-BOARD -->
                <section class="l1-chapter space-y-5">
                    <div>
                        <div class="l1-step-tag">Austausch · Live-Abgabe</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Euer Vorwissen &amp; Aha-Momente zu Vektoren</h3>
                    </div>
                    ${S.renderGuestNameBar()}
                    <div class="l1-note-box">
                        <div class="flex items-center justify-between gap-2">
                            <label class="text-xs font-medium kl-heading">Was kanntest du schon zu Vektoren/Ebenen — und was war bei den 155 Ebenen neu?</label>
                            ${st.obsSentAt ? `<span class="text-[11px] text-emerald-400">Gesendet (${st.obsSentAt})</span>` : ''}
                        </div>
                        <textarea rows="2" oninput="window.${API}.updateObs(this.value)"
                            placeholder="Dein Vorwissen oder dein größter Aha-Moment aus Sitzung 6…">${S.esc(st.obsText)}</textarea>
                        <div class="flex justify-end">
                            <button type="button" onclick="window.${API}.submitObs()" class="g3-action-btn px-4 py-1.5 rounded-full text-xs font-medium">Absenden</button>
                        </div>
                    </div>
                    <div class="l1-inner p-5 space-y-3">
                        <label class="text-xs font-medium kl-heading block">Offene Frage zu Vektoren mod 5 oder Hyper-Clustern</label>
                        <div class="flex flex-wrap gap-2">
                            <input id="l6-q-input" type="text" maxlength="320"
                                onkeydown="if(event.key==='Enter'){event.preventDefault();window.${API}.addQuestion();}"
                                placeholder="Welche Frage sollen wir im Plenum klären?"
                                class="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl bg-black/20 border border-white/[0.08] text-xs kl-heading outline-none focus:border-cyan-400">
                            <button type="button" onclick="window.${API}.addQuestion()" class="modal-pill-cta px-4 py-2 rounded-full text-xs font-semibold">Absenden</button>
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
                    ${S.renderFooterNav(7, 'Eigene Spielvarianten designen & neuer Modus: Das Verhör')}
                </section>
            </div>
        `;

        if (typeof enhanceCustomSelects === 'function') enhanceCustomSelects();
        subs.onRendered();
    }

    S.registerLesson(6, {
        render,
        getProgress,
        setGridHighlight,
        selectDense, stepDense, answerDense,
        selectMod, stepMod, setModCoord, checkMod,
        selectLine, stepLine, answerLine,
        selectPlane, stepPlane, answerPlane,
        selectProfi, stepProfi, answerProfi,
        updateObs, submitObs, addQuestion, removeQuestion,
        setAdminTab: subs.setTab,
        refreshAdminBoard: () => subs.fetch(true),
        deleteAdminItem: subs.deleteItem,
        copyAdminBoard: subs.copyActive
    });
})();
