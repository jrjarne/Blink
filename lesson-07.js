// ============================================================================
// KURSSITZUNG 07: DESIGN EIGENER SPIELVARIANTEN & DAS VERHÖR
// Ausgerichtet an Kurs_Blink_Komplett.pptx (Folien 46–50) · 5×5 Aufgaben + Studio
// ============================================================================
(function initBlinkLesson07() {
    if (window.BlinkLesson07) return;
    const S = window.BlinkLessonShared;
    if (!S) return;

    const STORAGE_KEY = 'blink_lesson_07_v1';
    const API = 'BlinkLesson07';

    // 1. WERKZEUGKASTEN-RECAP (SITZUNG 1–6) (1–5 · Folie 46)
    const RECAP_QUIZ = [
        {
            tag: 'Recap 1 · Tripel & Raum',
            prompt: 'Welcher Vorteil entsteht beim Wechsel vom 60er-Deck (5×6×6 Teilmenge) zum 125er-Deck (5×5×5 = ℤ₅³)?',
            options: [
                { id: 'sym', text: 'Alle 3 Merkmale haben exakt 5 Werte — dadurch werden Symmetrie, Rechnen mod 5 und Hyper-Cluster-Ebenen überhaupt erst möglich.' },
                { id: 'less', text: 'Das Deck wird kleiner und schneller mischbar.' },
                { id: 'no0', text: 'Es gibt keine Matches mehr.' },
                { id: 'col', text: 'Es kommen 2 neue Farben dazu.' }
            ],
            answer: 'sym',
            explain: 'Richtig! ℤ₅³ ist unser perfekter symmetrischer Spielplatz für Cluster-Varianten und Vektorgeometrie.'
        },
        {
            tag: 'Recap 2 · Relationen',
            prompt: 'Wie hängen die Match-Relation (~_M) und die Cluster-Relation (~_C) für zwei verschiedene Karten zusammen?',
            options: [
                { id: 'neg', text: 'Sie sind exakte Negationen voneinander: ~_M bedeutet d_H ≤ 2, ~_C bedeutet d_H = 3.' },
                { id: 'id',  text: 'Sie beschreiben dieselben Paare.' },
                { id: 'tr',  text: 'Beide sind transitiv.' },
                { id: 'ref', text: 'Beide sind reflexiv.' }
            ],
            answer: 'neg',
            explain: 'Genau! Deshalb gehen Match-Graph und Cluster-Graph einfach durch Vertauschen von Kanten und Nicht-Kanten ineinander über.'
        },
        {
            tag: 'Recap 3 · Graphen & Dualität',
            prompt: 'Du entdeckst im Match-Graph einer Kartenmenge eine unabhängige Menge der Größe 5. Was ist das im Cluster-Graph?',
            options: [
                { id: 'k5',  text: 'Eine vollständige 5er-Clique (K₅) — also ein echtes 5er-Cluster!' },
                { id: 'iso', text: '5 isolierte Knoten.' },
                { id: 'p5',  text: 'Ein Pfad ohne Verzweigungen.' },
                { id: 'skt', text: 'Nur ein 3er-SKT.' }
            ],
            answer: 'k5',
            explain: 'Perfekt vernetzt! Unabhängige Menge im Match-Graph ⇔ Clique im Cluster-Graph!'
        },
        {
            tag: 'Recap 4 · Hyper-Cluster',
            prompt: 'Woran erkennst du auf einen Blick, ob eine 25-Karten-Ebene im ℤ₅³ ein Hyper-Cluster mit 120 Clustern ist?',
            options: [
                { id: 'one0', text: 'Ihr Normalenvektor n = (n₁, n₂, n₃) enthält GENAU EINE Null!' },
                { id: 'two0', text: 'Ihr Normalenvektor enthält genau 2 Nullen.' },
                { id: 'no0',  text: 'Ihr Normalenvektor enthält 0 Nullen.' },
                { id: 'sum',  text: 'Die Summe der Koordinaten jeder Karte ist 10.' }
            ],
            answer: 'one0',
            explain: 'Richtig! 2 Nullen → 0 Cluster (15 Ebenen) · 1 Null → 120 Cluster (60 Hyper-Cluster) · 0 Nullen → 15 Cluster (80 MDS-Ebenen).'
        },
        {
            tag: 'Recap 5 · MDA-Design',
            prompt: 'Wie übersetzt man ein gewünschtes Spielgefühl (z. B. „taktisches Bluffen & Kombinieren“) im MDA-Framework in ein echtes Spiel?',
            options: [
                { id: 'mda', text: 'Zuerst Aesthetics festlegen, dann schlanke Mechanics (Zugphasen, Tausch, Information) entwerfen, die genau diese Dynamics erzeugen.' },
                { id: 'big', text: 'Möglichst viele unverbundene Sonderregeln schreiben.' },
                { id: 'rnd', text: 'Alles durch Würfelglück entscheiden lassen.' },
                { id: 'noa', text: 'Erst Regeln würfeln und gar nicht testen.' }
            ],
            answer: 'mda',
            explain: 'Genau das Prinzip hinter unserem nächsten Spielmodus „Das Verhör“ und eurer eigenen Variante heute!'
        }
    ];

    // 2. DAS VERHÖR: REGEL- & TAKTIK-TRAINER (1–5 · Folie 47)
    const VERHOER_TASKS = [
        {
            tag: 'Verhör 1 · 2-Match-Verhör auslösen',
            topDiscard: [2, 1, 3],
            hand: [[0, 4, 4], [2, 1, 0], [3, 1, 4]],
            prompt: 'Auf dem Ablagestapel liegt (2, 1, 3) = 2× Rot Mond. Welche deiner 3 Handkarten löst beim Abwerfen ein starkes 2-Match-Verhör („alle Karten einer Eigenschaft sehen!“) aus?',
            options: [
                { id: '0', text: 'Karte 1: (0, 4, 4)' },
                { id: '1', text: 'Karte 2: (2, 1, 0)' },
                { id: '2', text: 'Karte 3: (3, 1, 4)' }
            ],
            answer: '1',
            explain: 'Volltreffer! (2, 1, 0) stimmt mit (2, 1, 3) in ZWEI Merkmalen überein (Anzahl 2× UND Farbe Rot → d_H = 1) → 2-Match-Verhör!'
        },
        {
            tag: 'Verhör 2 · 1-Match vs. Kein Verhör',
            topDiscard: [4, 3, 2],
            hand: [[1, 0, 4], [4, 0, 1], [4, 3, 0]],
            prompt: 'Du möchtest dem Gegner beim Abwerfen KEIN Risiko bieten oder einfach ein neutrales Ablegen ohne Verhör spielen. Welche Karte löst KEIN Verhör aus (0 Matches)?',
            options: [
                { id: '0', text: 'Karte 1: (1, 0, 4) — 0 Matches (clustert mit der Ablage)' },
                { id: '1', text: 'Karte 2: (4, 0, 1) — 1 Match' },
                { id: '2', text: 'Karte 3: (4, 3, 0) — 2 Matches' }
            ],
            answer: '0',
            explain: 'Genau! (1, 0, 4) hat zu (4, 3, 2) Abstand d_H = 3 (0 Matches) → kein Verhör! Karte 2 löst ein 1-Match-Verhör aus, Karte 3 sogar ein 2-Match-Verhör.'
        },
        {
            tag: 'Verhör 3 · Gegner-SKT legal tauschen',
            topDiscard: null,
            enemySkt: [[0, 0, 0], [1, 1, 1], [2, 2, 2]],
            hand: [[3, 1, 4], [0, 3, 2], [1, 2, 0]],
            prompt: 'Beim Gegner liegt das offene SKT (0,0,0), (1,1,1), (2,2,2). Du willst die mittlere Karte (1,1,1) klauen — welche deiner Handkarten darfst du dafür hineinlegen, damit das Gegner-SKT gültig bleibt?',
            options: [
                { id: '0', text: 'Karte 1: (3, 1, 4) — clustert mit (0,0,0) UND (2,2,2)!' },
                { id: '1', text: 'Karte 2: (0, 3, 2) — kollidiert mit beiden!' },
                { id: '2', text: 'Karte 3: (1, 2, 0) — kollidiert mit beiden!' }
            ],
            answer: '0',
            explain: 'Perfekt! Wie in der Cluster-Arena muss die eingetauschte Karte mit den beiden BLEIBENDEN Karten des Gegner-SKT clustern → (3,1,4) erfüllt genau das!'
        },
        {
            tag: 'Verhör 4 · Zugreihenfolge im Verhör',
            topDiscard: null,
            prompt: 'In welcher festen Reihenfolge laufen die 3 Zugphasen in „Das Verhör“ ab?',
            options: [
                { id: '123', text: '1. Nachziehen (Deck/Ablage) → 2. Hauptaktion (SKT auslegen ODER 1 Karte mit Gegner-SKT tauschen) → 3. Ablegen (evtl. Verhör!)' },
                { id: '321', text: '1. Verhör → 2. Ablegen → 3. Nachziehen' },
                { id: 'sim', text: 'Alle spielen gleichzeitig ohne Züge wie im normalen Blink.' },
                { id: 'two', text: 'Nur Nachziehen und sofort 5er-Cluster aufdecken.' }
            ],
            answer: '123',
            explain: 'Richtig! Durch die 3 klaren Phasen und 5 Handkarten entsteht echte taktische Planung statt Hektik.'
        },
        {
            tag: 'Verhör 5 · Profi · Clevere Informationsabfrage',
            topDiscard: null,
            prompt: 'Du löst ein 2-Match-Verhör aus (du darfst dir ALLE Handkarten des Gegners mit einer bestimmten Eigenschaft zeigen lassen). Dir selbst fehlt zum 5er-Cluster zwingend eine Karte mit Anzahl 4× (und Farbe Gelb). Was fragst du taktisch am schlauesten ab?',
            options: [
                { id: 'targeted', text: 'Genau „Anzahl 4×“ oder „Farbe Gelb“ — so siehst du sofort, ob der Gegner deine fehlende Schlüsselkarte auf der Hand hält (und kannst sie im nächsten 1-Match-Verhör gezielt fordern)!' },
                { id: 'random',   text: 'Irgendeine Eigenschaft, die ich schon 3-mal habe.' },
                { id: 'blitz',    text: 'Das Symbol „Blitz“ (gibt es im 125er-Deck gar nicht!).' },
                { id: 'skip',     text: 'Auf das Verhör verzichten.' }
            ],
            answer: 'targeted',
            explain: 'Meisterhafte Deduktion! Im Verhör verknüpfen sich Match-Relation (zum Auslösen) und Cluster-Relation (als Siegbedingung) zu einem echten Taktikspiel!'
        }
    ];

    // 3. MECHANIK-PASSUNG: MDA × MATHE-KERN (1–5 · Folie 48)
    const DESIGN_QUIZ = [
        {
            tag: 'Design 1 · Kooperatives Spiel',
            prompt: 'Eine Gruppe möchte ein KOOPERATIVES Spiel entwerfen („alle zusammen gegen die Zeit oder den Stapel“). Welche Mechanik passt ideal zum Blink-Mathe-Kern?',
            options: [
                { id: 'coop', text: 'Gemeinsam aus offenen Karten ein 5×5-Hyper-Cluster oder möglichst viele disjunkte 5er-Cluster bauen, bevor der Nachziehstapel leer ist.' },
                { id: 'steal', text: 'Gegenseitig möglichst viele Handkarten wegnehmen.' },
                { id: 'solo', text: 'Jeder spielt komplett stumm allein ohne gemeinsamen Tisch.' },
                { id: 'none', text: 'Kooperative Kartenspiele sind mathematisch unmöglich.' }
            ],
            answer: 'coop',
            explain: 'Super Idee! Gemeinsame Konstruktionsziele (Cluster-Ketten, 5×5-Mosaik, begrenzte Kommunikation) erzeugen starkes Gemeinschaftsgefühl (Fellowship)!'
        },
        {
            tag: 'Design 2 · Schnelles Reaktionsspiel',
            prompt: 'Eure Ziel-Ästhetik ist „Adrenalin & Tempo“ (wie Blink, aber neu). Worauf müsst ihr bei der Mechanik achten?',
            options: [
                { id: 'fast', text: 'Kurze, visuell sofort prüfbare Regel (z. B. genau 1 gemeinsames Merkmal oder SKT-Invariante) und gleichzeitiges Handeln statt langer Grübel-Rechnungen.' },
                { id: 'calc', text: 'Vor jedem Zug muss jeder ein Kreuzprodukt mod 5 schriftlich ausrechnen.' },
                { id: 'hand15', text: 'Jeder startet mit 20 Handkarten.' },
                { id: 'slow', text: '10 Minuten Denkpause pro Zug.' }
            ],
            answer: 'fast',
            explain: 'Genau! Tempo-Spiele brauchen Regeln, die das Auge in unter einer Sekunde prüft — Mathe-Tiefe entsteht über die Kartenverteilung (z. B. Hyper-Cluster-Deck)!'
        },
        {
            tag: 'Design 3 · Taktik & Deduktion',
            prompt: 'Ihr wollt ein ruhiges, tiefes Taktik- oder Deduktionsspiel (wie „Das Verhör“ oder „Blink-Sudoku“). Welche Zutat erzeugt echte Spannung?',
            options: [
                { id: 'info', text: 'Unvollständige Information (verdeckte Handkarten/Hinweise) plus gezielte Aktionen, um Informationen oder passende Cluster-Teile zu ergattern.' },
                { id: 'allopen', text: 'Reines Glücks-Aufdecken ohne eigene Entscheidungen.' },
                { id: 'timer2', text: 'Ein 2-Sekunden-Buzzer.' },
                { id: 'noend', text: 'Gar keine Gewinnbedingung.' }
            ],
            answer: 'info',
            explain: 'Richtig! Verdeckte Information + logische Ausschlussverfahren über die 3 Merkmale sorgen für echte Aha-Momente.'
        },
        {
            tag: 'Design 4 · Deckwahl',
            prompt: 'Wann ist ein 25-Karten-Hyper-Cluster als Deck BESSER geeignet als das volle 125er-Deck?',
            options: [
                { id: 'hc', text: 'Wenn kurze, actionreiche Runden mit extrem hoher Cluster-Dichte entstehen sollen (sonst zieht man im 125er-Deck zu lange aneinander vorbei).' },
                { id: 'never', text: 'Niemals — mehr Karten sind immer besser.' },
                { id: 'match', text: 'Wenn man gar keine Cluster im Spiel haben möchte.' },
                { id: '6col', text: 'Wenn man die Farbe Grau unbedingt braucht.' }
            ],
            answer: 'hc',
            explain: 'Genau der Grund, warum unsere Cluster-Arena auf der Website das 25er-Hyper-Cluster nutzt!'
        },
        {
            tag: 'Design 5 · Profi · Kombiniere zwei Relationen',
            prompt: 'Warum ist „Das Verhör“ als Spieldesign besonders raffiniert?',
            options: [
                { id: 'both', text: 'Es kombiniert BEIDE Relationen in einem Spiel: Matches lösen das Verhör aus (~_M), während SKTs und 5er-Cluster (~_C) zum Sieg führen!' },
                { id: 'only1', text: 'Es ignoriert Farben komplett.' },
                { id: 'dice', text: 'Es nutzt drei 20-seitige Würfel.' },
                { id: 'short', text: 'Es hat nur 10 Karten.' }
            ],
            answer: 'both',
            explain: 'Genau diese Spannung zwischen „Sammeln von Verschiedenheit (~_C)“ und „Auslösen durch Gleichheit (~_M)“ macht jede Abwurf-Entscheidung spannend!'
        }
    ];

    // 4. BALANCING & SONDERFÄLLE (1–5 · Folie 48)
    const BAL_QUIZ = [
        {
            tag: 'Balancing 1 · Dominante Strategie',
            prompt: 'In einer neuen Variante bekommt man 1 Punkt für ein Match und 2 Punkte für ein 5er-Cluster. Alle testen — und niemand baut jemals Cluster, sondern alle legen nur blitzschnell Matches ab. Was ist passiert?',
            options: [
                { id: 'dom', text: 'Die Belohnung für Cluster ist im Verhältnis zum Aufwand viel zu klein → „dominante Strategie“ zerstört die Spieltiefe!' },
                { id: 'good', text: 'Das ist perfekt ausbalanciert.' },
                { id: 'bug', text: 'Das Deck ist kaputt.' },
                { id: 'more', text: 'Man sollte Matches 5 Punkte geben.' }
            ],
            answer: 'dom',
            explain: 'Typischer Balancing-Klassiker! Schwierige Strukturen (wie 5er-Cluster) müssen sich deutlich mehr lohnen als triviale Züge.'
        },
        {
            tag: 'Balancing 2 · Snowball-Effekt',
            prompt: 'Wer das erste SKT auslegt, darf danach jede Runde 2 Karten extra ziehen — nach 3 Runden ist der Rückstand uneinholbar. Wie verhindert man so einen „Snowball-Effekt“?',
            options: [
                { id: 'catch', text: 'Bonus begrenzen oder eine Interaktionsmöglichkeit für den Rückliegenden einbauen (wie das Klauen/Tauschen am offenen SKT im Verhör!).' },
                { id: 'extra', text: 'Dem Führenden 4 Karten extra geben.' },
                { id: 'hide', text: 'Punktestände geheim halten.' },
                { id: 'stop', text: 'Nach Zug 1 abbrechen.' }
            ],
            answer: 'catch',
            explain: 'Super! Offene Tausch- oder Verhörmöglichkeiten halten die Partie bis zum letzten Zug spannend.'
        },
        {
            tag: 'Balancing 3 · Leerer Nachziehstapel',
            prompt: 'Eure Anleitung vergisst zu regeln, was passiert, wenn der Nachziehstapel leer ist. Welche saubere Standard-Lösung passt fast immer?',
            options: [
                { id: 'reshuffle', text: 'Entweder Ablagestapel neu mischen (oberste Karte bleibt liegen) ODER sofortige Endwertung nach festgelegter Regel!' },
                { id: 'abort', text: 'Alle verlieren automatisch.' },
                { id: 'buy', text: 'Ein zweites Kartenspiel dazukaufen.' },
                { id: 'ignore', text: 'Einfach ohne Karten weiterspielen.' }
            ],
            answer: 'reshuffle',
            explain: 'Kurz, eindeutig und verhindert jedes abrupte Abbrechen mitten in der Partie!'
        },
        {
            tag: 'Balancing 4 · Erklärzeit-Regel',
            prompt: 'Gute Faustregel für unseren Kurs: Wie lange sollte man brauchen, um einer fremden Gruppe eure Spielanleitung komplett zu erklären?',
            options: [
                { id: '2min', text: 'Maximal 1–2 Minuten — kurz, strukturiert (Vorbereitung · Zug · Ende) und mit einem konkreten Beispiel!' },
                { id: '20min', text: 'Mindestens 20 Minuten Vorlesung.' },
                { id: 'none', text: 'Man sollte gar keine Regeln aufschreiben.' },
                { id: '10p', text: 'Mindestens 10 Seiten Text.' }
            ],
            answer: '2min',
            explain: 'Richtig! Wenn eure Anleitung in 2 Minuten sitzt, können alle anderen in Sitzung 8 sofort losspielen!'
        },
        {
            tag: 'Balancing 5 · Profi · Kurztest vor Abgabe',
            prompt: 'Was ist der schnellste 3-Minuten-Kurztest, bevor ihr eure Spielvariante heute im Plenum vorstellt?',
            options: [
                { id: 'dry', text: '3 echte Züge mit Beispielkarten durchspielen und gezielt 1× Deadlock, 1× Tausch/Sonderfall und 1× Spielende prüfen!' },
                { id: 'title', text: 'Nur das Logo schön anmalen.' },
                { id: 'read', text: 'Die Anleitung leise einmal überfliegen ohne Karten.' },
                { id: 'hope', text: 'Darauf hoffen, dass nächste Woche alles klappt.' }
            ],
            answer: 'dry',
            explain: 'Genau! Schon 3 echte Testzüge entlarven 90 % aller unklaren Formulierungen oder Blockaden!'
        }
    ];

    // 5. PROFI-CHECK DAS VERHÖR & SPIELDESIGN (1–5)
    const PROFI_QUIZ = [
        {
            tag: 'Profi 1 · Wahrscheinlichkeit eines Verhörs',
            prompt: 'Du wirfst im 125er-Deck eine beliebige Karte auf eine zufällige Ablagekarte. Wie groß ist ungefähr die Chance, dass MINDESTENS ein Match (1-Match- oder 2-Match-Verhör) entsteht?',
            options: [
                { id: '49', text: '60 / 124 ≈ 48,4 % (fast jeder zweite Abwurf löst ein Verhör aus!)' },
                { id: '5',  text: 'Nur etwa 5 %.' },
                { id: '95', text: 'Über 95 %.' },
                { id: '0',  text: '0 %.' }
            ],
            answer: '49',
            explain: 'Stark gerechnet! 64 der 124 anderen Karten clustern (d_H = 3 → kein Verhör), also lösen 124 − 64 = 60 Karten ein Verhör aus: 60/124 ≈ 48,4 % (und genau 12/124 ≈ 9,7 % sogar ein 2-Match-Verhör)!'
        },
        {
            tag: 'Profi 2 · 2-Match-Karten zählen',
            prompt: 'Wie viele Karten im 125er-Deck haben zu einer festen Ablagekarte GENAU 2 gemeinsame Merkmale (d_H = 1 → starkes 2-Match-Verhör)?',
            options: [
                { id: '4',  text: '4 Karten' },
                { id: '12', text: '3 · 4 = 12 Karten (1 Koordinate darf 4 andere Werte annehmen)' },
                { id: '27', text: '27 Karten' },
                { id: '64', text: '64 Karten' }
            ],
            answer: '12',
            explain: 'Genau! 3 Möglichkeiten, WELCHE Koordinate sich unterscheidet, mal 4 andere Werte → 3 · 4 = 12 Karten — selten genug, um ein echtes Highlight zu sein!'
        },
        {
            tag: 'Profi 3 · Handkarten-Größe',
            prompt: 'Warum spielt man „Das Verhör“ mit 5 Handkarten (statt 3 wie in Blink)?',
            options: [
                { id: 'five', text: 'Weil das Spielziel ein 5er-Cluster ist — man braucht Platz auf der Hand, um gleichzeitig ein SKT/Cluster zu sammeln UND Verhör-Abwurfkarten zu planen!' },
                { id: 'rand', text: 'Reiner Zufall.' },
                { id: 'fast', text: 'Um es hektischer zu machen.' },
                { id: 'less', text: 'Weil man weniger Optionen haben soll.' }
            ],
            answer: 'five',
            explain: 'Perfekt! 5 Handkarten passen exakt zur Größe eines 5er-Clusters und eröffnen echte Abwägungen zwischen Behalten und Abwerfen.'
        },
        {
            tag: 'Profi 4 · Offene vs. verdeckte SKTs',
            prompt: 'Warum muss man ein SKT im Verhör OFFEN auslegen, obwohl der Gegner dann 1 Karte darin tauschen darf?',
            options: [
                { id: 'inter', text: 'Das erzeugt Interaktion, Risiko-Abwägung und Gegenwehr (Counterplay) — sonst würde jeder nur stumm auf seiner Hand sammeln!' },
                { id: 'cheat', text: 'Nur damit man die Farben besser sieht.' },
                { id: 'space', text: 'Weil 5 Karten nicht in die Hand passen.' },
                { id: 'none',  text: 'Es hat spielerisch gar keinen Grund.' }
            ],
            answer: 'inter',
            explain: 'Ein Lehrbuchbeispiel für gute Dynamics: Risiko vs. Belohnung + Interaktion zwischen beiden Spielenden!'
        },
        {
            tag: 'Profi 5 · Ziel von Sitzung 8',
            prompt: 'Was ist das große Highlight in der Abschlusssitzung nächste Woche (Folie 49)?',
            options: [
                { id: 'live', text: 'Eure heute entworfenen Spielvarianten werden auf der Website spielbar sein — wir testen, spielen und verfeinern sie gemeinsam live!' },
                { id: 'exam', text: 'Eine 60-minütige schriftliche Klausur.' },
                { id: 'only1', text: 'Wir wiederholen nur Sitzung 1.' },
                { id: 'none', text: 'Es wird überhaupt nicht mehr gespielt.' }
            ],
            answer: 'live',
            explain: 'Genau! Reicht unten euren fertigen Spielentwurf samt Anleitung ein — dann können wir ihn direkt für Sitzung 8 vorbereiten!'
        }
    ];

    const DEFAULT_STATE = {
        recapIdx: 0, recapAnswers: {},
        vhIdx: 0, vhAnswers: {},
        desIdx: 0, desAnswers: {},
        balIdx: 0, balAnswers: {},
        profiIdx: 0, profiAnswers: {},
        studio: {
            name: '',
            team: '',
            aesthetic: 'taktisch',
            mathCore: 'cluster',
            deck: '125',
            rules: '',
            c1: false, c2: false, c3: false, c4: false,
            sentAt: null
        },
        qList: []
    };

    let st = loadState();
    const subs = S.createSubmissionController(7, {
        obsLabel: 'Spielvarianten (Teams)',
        qLabel: 'Offene Fragen für S8'
    });

    function loadState() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const p = JSON.parse(raw);
                return {
                    ...DEFAULT_STATE,
                    ...p,
                    studio: { ...DEFAULT_STATE.studio, ...(p.studio || {}) },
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
        done += RECAP_QUIZ.filter((q, i) => st.recapAnswers[i] === q.answer).length;
        done += VERHOER_TASKS.filter((q, i) => st.vhAnswers[i] === q.answer).length;
        done += DESIGN_QUIZ.filter((q, i) => st.desAnswers[i] === q.answer).length;
        done += BAL_QUIZ.filter((q, i) => st.balAnswers[i] === q.answer).length;
        done += PROFI_QUIZ.filter((q, i) => st.profiAnswers[i] === q.answer).length;
        return { done, total: 25 };
    }

    function renderIntoHost() {
        if (!S.isLessonVisible(7)) return;
        const host = document.getElementById('lesson-dynamic-content');
        if (host) render(host);
    }

    function selectRecap(i) { st.recapIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepRecap(d) { st.recapIdx = (st.recapIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerRecap(id) { st.recapAnswers[st.recapIdx] = id; S.playFeedback(id === RECAP_QUIZ[st.recapIdx].answer); saveState(); renderIntoHost(); }

    function selectVh(i) { st.vhIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepVh(d) { st.vhIdx = (st.vhIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerVh(id) { st.vhAnswers[st.vhIdx] = id; S.playFeedback(id === VERHOER_TASKS[st.vhIdx].answer); saveState(); renderIntoHost(); }

    function selectDes(i) { st.desIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepDes(d) { st.desIdx = (st.desIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerDes(id) { st.desAnswers[st.desIdx] = id; S.playFeedback(id === DESIGN_QUIZ[st.desIdx].answer); saveState(); renderIntoHost(); }

    function selectBal(i) { st.balIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepBal(d) { st.balIdx = (st.balIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerBal(id) { st.balAnswers[st.balIdx] = id; S.playFeedback(id === BAL_QUIZ[st.balIdx].answer); saveState(); renderIntoHost(); }

    function selectProfi(i) { st.profiIdx = i; S.playTick(); saveState(); renderIntoHost(); }
    function stepProfi(d) { st.profiIdx = (st.profiIdx + d + 5) % 5; S.playTick(); saveState(); renderIntoHost(); }
    function answerProfi(id) { st.profiAnswers[st.profiIdx] = id; S.playFeedback(id === PROFI_QUIZ[st.profiIdx].answer); saveState(); renderIntoHost(); }

    function updateStudio(key, val) {
        st.studio[key] = typeof val === 'boolean' ? val : String(val || '').slice(0, key === 'rules' ? 900 : 120);
        saveState();
        if (typeof val === 'boolean') renderIntoHost();
    }
    async function submitStudio() {
        const g = st.studio;
        if (!g.name.trim() || !g.rules.trim()) {
            S.toast('Bitte gib mindestens einen Spielnamen und eure Kurz-Anleitung ein.', 'warn');
            return;
        }
        const aesMap = { schnell: 'Schnell & hektisch', taktisch: 'Taktisch & grüblerisch', koop: 'Kooperativ', deduktion: 'Deduktion & Bluff', mix: 'Mix' };
        const coreMap = { match: 'Match-Relation', cluster: 'Cluster & SKT', hyper: 'Hyper-Cluster (25er)', graph: 'Graphen / Cliquen', mix: 'Kombination' };
        const deckMap = { '60': '60er-Blink-Deck', '125': '125er-Deck (5×5×5)', '25': '25er-Hyper-Cluster' };
        const body = [
            `SPIEL: ${g.name.trim()}${g.team.trim() ? ` (Team: ${g.team.trim()})` : ''}`,
            `Ästhetik: ${aesMap[g.aesthetic] || g.aesthetic} · Mathe-Kern: ${coreMap[g.mathCore] || g.mathCore} · Deck: ${deckMap[g.deck] || g.deck}`,
            `Regeln:\n${g.rules.trim()}`
        ].join('\n');
        const res = await subs.submit('observation', body);
        st.studio.sentAt = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
        saveState();
        S.playTick();
        S.toast(res.ok ? 'Spielvariante an die Kursleitung eingereicht!' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
        renderIntoHost();
    }

    async function addQuestion() {
        const inp = document.getElementById('l7-q-input');
        if (!inp) return;
        const text = inp.value.trim();
        if (!text) return;
        st.qList.push({ id: Date.now().toString(36), text: text.slice(0, 320) });
        inp.value = '';
        saveState();
        S.playTick();
        const res = await subs.submit('question', text);
        S.toast(res.ok ? 'Offene Frage für Sitzung 8 gespeichert!' : 'Lokal gespeichert.', res.ok ? 'success' : 'info');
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

        container.innerHTML = `
            <div class="l1-flow max-w-3xl mx-auto space-y-12 pb-6">

                ${S.renderHeader({
                    lessonNum: 7,
                    lead: 'Heute bündeln wir unseren kompletten mathematischen Werkzeugkasten aus Sitzung 1–6, lernen das taktische Duell „Das Verhör“ kennen und designen eure eigene Spielvariante für das große Finale!',
                    goals: [
                        'Kurs-Recap: Alle 6 Bausteine im Werkzeugkasten vernetzen',
                        'Neuer Spielmodus: Das Verhör (Taktik, SKT-Tausch & Information)',
                        'Eigene Spielvariante + Anleitung entwerfen & einreichen'
                    ],
                    done: prog.done,
                    total: prog.total
                })}

                <!-- WARM-UP DAILY CHALLENGE -->
                <section class="l1-chapter">
                    <div class="l1-inner p-5 flex flex-wrap items-center justify-between gap-4">
                        <div class="space-y-1 max-w-md">
                            <div class="l1-step-tag">Einstieg · 5 Min</div>
                            <h3 class="text-sm font-semibold kl-heading">Warm-up: Daily Challenge</h3>
                            <p class="text-xs kl-muted">5 Minuten Daily Challenge zum Aufwärmen — danach holen wir unseren Werkzeugkasten heraus.</p>
                        </div>
                        <button type="button" onclick="window.BlinkLessonShared.openGameMode('daily')" class="g3-action-btn px-4 py-2 rounded-full text-xs font-medium shrink-0">
                            Daily Challenge öffnen →
                        </button>
                    </div>
                </section>

                <!-- AUFGABE 1: WERKZEUGKASTEN-RECAP (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 1 · Think-Pair-Share (Folie 46)',
                    title: 'Was steckt in unserem Werkzeugkasten?',
                    intro: 'Tripel · Match- & Cluster-Relation · Graphen & Cliquen · SKTs & Cluster · Hyper-Cluster · MDA-Spieldesign.',
                    items: RECAP_QUIZ,
                    idx: st.recapIdx,
                    answers: st.recapAnswers,
                    apiName: API,
                    selectFn: 'selectRecap',
                    stepFn: 'stepRecap',
                    answerFn: 'answerRecap'
                })}

                <!-- KAPITEL 2: NEUE VARIANTE DAS VERHÖR + AUFGABE 2 (1–5) -->
                <section class="l1-chapter space-y-4">
                    <div>
                        <div class="l1-step-tag">Spielvorstellung · Folie 47</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Neue Variante: Das Verhör</h3>
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                        <div class="l1-inner p-3.5"><div class="l1-step-tag mono mb-1">1. Nachziehen</div><p class="kl-muted leading-snug">1 Karte vom Nachzieh- oder offenen Ablagestapel ziehen (5 Handkarten, 125er-Deck).</p></div>
                        <div class="l1-inner p-3.5"><div class="l1-step-tag mono mb-1">2. Hauptaktion</div><p class="kl-muted leading-snug">Ein <strong class="kl-heading">SKT</strong> offen auslegen ODER 1 Karte regelkonform mit dem Gegner-SKT tauschen.</p></div>
                        <div class="l1-inner p-3.5"><div class="l1-step-tag mono mb-1">3. Ablegen → Verhör!</div><p class="kl-muted leading-snug"><strong class="kl-heading">1 Match</strong>: 1 Karte fordern · <strong class="kl-heading">2 Matches</strong>: alle Karten einer Eigenschaft sehen!</p></div>
                    </div>
                </section>

                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 2 · Das Verhör trainieren',
                    title: 'Verhör-Regel- & Taktik-Trainer',
                    intro: 'Trainiere Abwürfe, SKT-Tauschzüge und clevere Informationsabfragen an 5 echten Spielsituationen.',
                    items: VERHOER_TASKS,
                    idx: st.vhIdx,
                    answers: st.vhAnswers,
                    apiName: API,
                    selectFn: 'selectVh',
                    stepFn: 'stepVh',
                    answerFn: 'answerVh',
                    extraVisualHtml: (q) => {
                        if (!q.hand && !q.topDiscard && !q.enemySkt) return '';
                        return `
                            <div class="space-y-3 py-1">
                                ${q.topDiscard ? `
                                    <div class="flex flex-col items-center gap-1">
                                        <span class="mono text-[10px] kl-muted">Oberste Ablagekarte · (${q.topDiscard.join(',')})</span>
                                        ${S.renderMiniBlinkCard(q.topDiscard, 'w-[86px] sm:w-[96px]', false)}
                                    </div>
                                ` : ''}
                                ${q.enemySkt ? `
                                    <div class="space-y-1">
                                        <div class="mono text-[10px] text-center kl-muted">Offenes Gegner-SKT (Mitte soll getauscht werden)</div>
                                        <div class="flex flex-wrap justify-center gap-3">
                                            ${q.enemySkt.map((c, idx) => `<div class="${idx === 1 ? 'ring-2 ring-amber-400/70 rounded-xl p-0.5' : ''}">${S.renderMiniBlinkCard(c, 'w-[80px] sm:w-[88px]', false)}</div>`).join('')}
                                        </div>
                                    </div>
                                ` : ''}
                                ${q.hand ? `
                                    <div class="space-y-1 pt-2 border-t border-white/[0.06]">
                                        <div class="mono text-[10px] text-center kl-muted">Deine 3 Handkarten</div>
                                        <div class="flex flex-wrap justify-center gap-3">
                                            ${q.hand.map((c, hi) => `
                                                <div class="flex flex-col items-center gap-1">
                                                    <span class="mono text-[10px] kl-muted">Karte ${hi + 1}</span>
                                                    ${S.renderMiniBlinkCard(c, 'w-[80px] sm:w-[88px]', false)}
                                                </div>
                                            `).join('')}
                                        </div>
                                    </div>
                                ` : ''}
                            </div>
                        `;
                    }
                })}

                <section class="l1-chapter">
                    <div class="l1-inner l1-inner-accent p-5 flex flex-wrap items-center justify-between gap-4">
                        <div class="space-y-1 max-w-md">
                            <div class="l1-step-tag">Partnerarbeit · 10 Min</div>
                            <h3 class="text-sm font-semibold kl-heading">Das Verhör jetzt live spielen!</h3>
                            <p class="text-xs kl-muted">Ziel: Als erste Person ein vollständiges 5er-Cluster bilden — mit geschicktem Verhör &amp; SKT-Tausch.</p>
                        </div>
                        <button type="button" onclick="window.BlinkLessonShared.openGameMode('verhoer')" class="modal-pill-cta px-5 py-2.5 rounded-full text-xs font-semibold shrink-0">
                            Das Verhör starten →
                        </button>
                    </div>
                </section>

                <!-- AUFGABE 3 & 4: DESIGN-ENTSCHEIDUNGEN & BALANCING -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 3 · MDA × Mathe-Kern',
                    title: 'Die passende Mechanik für eure Idee',
                    intro: 'Welcher Mathe-Kern und welches Deck passen zu welcher Spielästhetik?',
                    items: DESIGN_QUIZ,
                    idx: st.desIdx,
                    answers: st.desAnswers,
                    apiName: API,
                    selectFn: 'selectDes',
                    stepFn: 'stepDes',
                    answerFn: 'answerDes'
                })}

                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 4 · Balancing-Check',
                    title: 'Design-Fallen rechtzeitig erkennen',
                    intro: 'Fünf typische Stolperfallen (dominante Strategie, Snowballing, leerer Stapel) sicher entschärfen.',
                    items: BAL_QUIZ,
                    idx: st.balIdx,
                    answers: st.balAnswers,
                    apiName: API,
                    selectFn: 'selectBal',
                    stepFn: 'stepBal',
                    answerFn: 'answerBal'
                })}

                <!-- SPIELDESIGN-STUDIO: EURE EIGENE SPIELVARIANTE (FOLIE 48–49) -->
                <section class="l1-chapter space-y-4">
                    <div>
                        <div class="l1-step-tag">Erarbeitung · 20 Min · Gruppenarbeit (Folie 48)</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Studio: Eure eigene Spielvariante</h3>
                        <p class="text-xs kl-muted mt-1">Reicht euren Entwurf direkt hier ein — nächste Woche in Sitzung 8 sind eure Spielvarianten auf der Website spielbar!</p>
                    </div>

                    ${S.renderGuestNameBar()}

                    <div class="l1-inner p-6 space-y-4">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-semibold kl-heading">Spielvarianten-Steckbrief</span>
                            ${st.studio.sentAt ? `<span class="text-[11px] text-emerald-400">Eingereicht (${st.studio.sentAt})</span>` : ''}
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <input type="text" value="${S.esc(st.studio.name)}" oninput="window.${API}.updateStudio('name', this.value)"
                                placeholder="Name eurer Spielvariante…"
                                class="px-3.5 py-2 rounded-xl bg-black/20 border border-white/[0.08] text-xs kl-heading outline-none focus:border-cyan-400">
                            <input type="text" value="${S.esc(st.studio.team)}" oninput="window.${API}.updateStudio('team', this.value)"
                                placeholder="Team / Namen…"
                                class="px-3.5 py-2 rounded-xl bg-black/20 border border-white/[0.08] text-xs kl-heading outline-none focus:border-cyan-400">
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div class="space-y-1">
                                <span class="text-[11px] kl-muted block">01 · Ästhetik</span>
                                <select onchange="window.${API}.updateStudio('aesthetic', this.value)" class="fu-select w-full text-xs px-3 py-2">
                                    <option value="schnell" ${st.studio.aesthetic === 'schnell' ? 'selected' : ''}>Schnell &amp; hektisch</option>
                                    <option value="taktisch" ${st.studio.aesthetic === 'taktisch' ? 'selected' : ''}>Taktisch &amp; grüblerisch</option>
                                    <option value="koop" ${st.studio.aesthetic === 'koop' ? 'selected' : ''}>Kooperativ</option>
                                    <option value="deduktion" ${st.studio.aesthetic === 'deduktion' ? 'selected' : ''}>Deduktion &amp; Bluff</option>
                                    <option value="mix" ${st.studio.aesthetic === 'mix' ? 'selected' : ''}>Mix</option>
                                </select>
                            </div>
                            <div class="space-y-1">
                                <span class="text-[11px] kl-muted block">02 · Mathe-Kern</span>
                                <select onchange="window.${API}.updateStudio('mathCore', this.value)" class="fu-select w-full text-xs px-3 py-2">
                                    <option value="match" ${st.studio.mathCore === 'match' ? 'selected' : ''}>Match-Relation</option>
                                    <option value="cluster" ${st.studio.mathCore === 'cluster' ? 'selected' : ''}>Cluster &amp; SKT</option>
                                    <option value="hyper" ${st.studio.mathCore === 'hyper' ? 'selected' : ''}>Hyper-Cluster (25er)</option>
                                    <option value="graph" ${st.studio.mathCore === 'graph' ? 'selected' : ''}>Graphen &amp; Cliquen</option>
                                    <option value="mix" ${st.studio.mathCore === 'mix' ? 'selected' : ''}>Kombination</option>
                                </select>
                            </div>
                            <div class="space-y-1">
                                <span class="text-[11px] kl-muted block">03 · Kartendeck</span>
                                <select onchange="window.${API}.updateStudio('deck', this.value)" class="fu-select w-full text-xs px-3 py-2">
                                    <option value="60" ${st.studio.deck === '60' ? 'selected' : ''}>60er-Blink-Deck</option>
                                    <option value="125" ${st.studio.deck === '125' ? 'selected' : ''}>125er-Deck (5×5×5)</option>
                                    <option value="25" ${st.studio.deck === '25' ? 'selected' : ''}>25er-Hyper-Cluster</option>
                                </select>
                            </div>
                        </div>

                        <div class="l1-note-box">
                            <label class="text-[11px] font-semibold kl-heading">Spielanleitung (Vorbereitung · Zugablauf · Spielende &amp; Sonderfälle)</label>
                            <textarea rows="4" oninput="window.${API}.updateStudio('rules', this.value)"
                                placeholder="1. Vorbereitung: …&#10;2. Zugablauf: …&#10;3. Spielende &amp; Sonderfälle: …">${S.esc(st.studio.rules)}</textarea>
                        </div>

                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                            ${[
                                ['c1', '01 Ästhetik klar'],
                                ['c2', '02 Mathe-Kern aktiv'],
                                ['c3', '03 Regeln eindeutig'],
                                ['c4', '04 Kurztest bestanden']
                            ].map(([ck, lbl]) => `
                                <button type="button" onclick="window.${API}.updateStudio('${ck}', ${!st.studio[ck]})"
                                    class="px-3 py-2 rounded-xl text-left transition-all ${st.studio[ck] ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/40' : 'bg-white/[0.03] kl-muted'}">
                                    ${st.studio[ck] ? '✓' : '○'} ${lbl}
                                </button>
                            `).join('')}
                        </div>

                        <div class="flex justify-end">
                            <button type="button" onclick="window.${API}.submitStudio()" class="modal-pill-cta px-5 py-2 rounded-full text-xs font-semibold">
                                Spielvariante einreichen
                            </button>
                        </div>
                    </div>
                </section>

                <!-- AUFGABE 5: PROFI-CHECK (1–5) -->
                ${S.renderChoiceQuizBlock({
                    stepTag: 'Aufgabe 5 · Profi-Check',
                    title: 'Verhör-Wahrscheinlichkeiten & Design',
                    intro: 'Fünf abschließende Profi-Fragen zu Verhör-Chancen, 2-Match-Karten und Spielbalance.',
                    items: PROFI_QUIZ,
                    idx: st.profiIdx,
                    answers: st.profiAnswers,
                    apiName: API,
                    selectFn: 'selectProfi',
                    stepFn: 'stepProfi',
                    answerFn: 'answerProfi'
                })}

                <!-- OFFENE FRAGEN FÜR SITZUNG 8 + ADMIN-BOARD -->
                <section class="l1-chapter space-y-5">
                    <div>
                        <div class="l1-step-tag">Sicherung · Folie 49</div>
                        <h3 class="text-base font-semibold kl-heading mt-0.5">Offene Fragen für die Abschlusssitzung</h3>
                        <p class="text-xs kl-muted mt-1">Alle hier eingereichten Fragen erscheinen nächste Woche automatisch im Live-Rückblick von Sitzung 8!</p>
                    </div>
                    <div class="l1-inner p-5 space-y-3">
                        <div class="flex flex-wrap gap-2">
                            <input id="l7-q-input" type="text" maxlength="320"
                                onkeydown="if(event.key==='Enter'){event.preventDefault();window.${API}.addQuestion();}"
                                placeholder="Welche Frage möchtest du in Sitzung 8 unbedingt noch klären?"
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
                    ${S.renderFooterNav(8, 'Abschlusssitzung — Eure eigenen Spiele live testen & Rückblick')}
                </section>
            </div>
        `;

        if (typeof enhanceCustomSelects === 'function') enhanceCustomSelects();
        subs.onRendered();
    }

    S.registerLesson(7, {
        render,
        getProgress,
        selectRecap, stepRecap, answerRecap,
        selectVh, stepVh, answerVh,
        selectDes, stepDes, answerDes,
        selectBal, stepBal, answerBal,
        selectProfi, stepProfi, answerProfi,
        updateStudio, submitStudio, addQuestion, removeQuestion,
        setAdminTab: subs.setTab,
        refreshAdminBoard: () => subs.fetch(true),
        deleteAdminItem: subs.deleteItem,
        copyAdminBoard: subs.copyActive
    });
})();
