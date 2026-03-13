export const VIEW_HELP_CONTENT = {
  overview: {
    title: "Übersicht",
    description: "Die Übersicht ist das Diagnose-Dashboard deines aktiven Projekts. Hier prüfst du zuerst den Zustand des Lernstoffs, bevor du in die Session gehst oder Inhalte nachpflegst.",
    features: [
      {
        title: "Kennzahlen auf einen Blick",
        description: "Die obere Kennzahlenreihe verdichtet den kompletten Projektzustand auf wenige Zahlen. So erkennst du innerhalb von Sekunden, ob du heute nur kurz wiederholen musst oder ob sich Rückstand aufgebaut hat.",
        details: [
          "Heute dran zeigt, wie viele Karten aktuell in der Tageswarteschlange liegen.",
          "Rückstand macht sichtbar, ob ältere fällige Karten noch offen sind und sich stauen.",
          "Session und Heute geübt helfen dir dabei, den Fortschritt der laufenden Lerneinheit einzuordnen.",
        ],
      },
      {
        title: "Tagesfortschritt",
        description: "Der Fortschrittsblock zeigt nicht nur, wie weit du heute bist, sondern auch, aus welchen Kartentypen sich die Session zusammensetzt. Dadurch siehst du sofort, ob du gerade eher neue Inhalte aufbaust oder bestehendes Wissen absicherst.",
        details: [
          "Der Balken wächst mit jeder bewerteten Karte und bildet die aktuelle Session ab.",
          "Neu, Learning und Review zeigen die qualitative Mischung deiner Kartenlage.",
          "Wenn Learning hoch ist, arbeitest du gerade viele Karten in kurzen Wiederholungsintervallen nach.",
        ],
      },
      {
        title: "Projektstatistik",
        description: "In der Projektstatistik siehst du die längerfristige Qualität deines Decks. Diese Werte helfen dir zu verstehen, ob dein Material stabil sitzt oder ob Karten zu schwer, zu vage oder zu fehleranfällig formuliert sind.",
        details: [
          "Ø Stabilität beschreibt, wie robust sich Inhalte nach dem aktuellen Lernverlauf halten.",
          "Ø Schwierigkeit zeigt, wie anspruchsvoll dein Kartenbestand momentan eingeschätzt wird.",
          "Fehlversuche sind ein gutes Signal dafür, welche Themen oder Formulierungen problematisch sind.",
        ],
      },
      {
        title: "Forecast und Tageslimit",
        description: "Die Übersicht zeigt jetzt auch, wie sich die nächsten sieben Tage auf Basis der vorhandenen Due Dates füllen. Zusätzlich kannst du das tägliche Review-Limit klein und kontrolliert anpassen.",
        details: [
          "Der Forecast simuliert nichts, sondern zählt nur die bereits geplanten Fälligkeiten.",
          "Überfällige Karten bleiben im Heute-Bucket sichtbar.",
          "Das Tageslimit bestimmt, wie viele fällige Karten maximal in deine Tagesqueue laufen.",
        ],
      },
      {
        title: "Projektbezogene Sicht",
        description: "Die Übersicht ist immer strikt an das links aktive Projekt gebunden. Wenn du dort das Projekt wechselst, ändert sich die gesamte Analyse sofort mit.",
        details: [
          "Du bekommst keine gemischten Zahlen über mehrere Projekte hinweg.",
          "Das erleichtert die Planung, wenn du Fachgebiete oder Themenblöcke bewusst getrennt halten willst.",
        ],
      },
    ],
  },
  learn: {
    title: "Lernen",
    description: "Der Lernbereich ist der operative Kern der App. Hier gehst du Karte für Karte durch die heutige Warteschlange, deckst Antworten bewusst auf und steuerst mit deiner Bewertung das nächste Wiederholungsintervall.",
    features: [
      {
        title: "Aktuelle Session",
        description: "Die aktuelle Session reduziert den Ablauf auf einen klaren Rhythmus: lesen, erinnern, aufdecken, bewerten. Alles ist darauf ausgelegt, dass die Karte selbst im Vordergrund steht und die Entscheidung direkt danach folgt.",
        details: [
          "Solange die Antwort verborgen ist, konzentrierst du dich vollständig auf Abruf und Erinnerung.",
          "Nach dem Aufdecken kippt die visuelle Gewichtung bewusst in Richtung Antwort und Bewertung.",
          "Der Bereich eignet sich für den normalen Arbeitsfluss, wenn du nicht in den separaten Fokusmodus wechseln willst.",
        ],
      },
      {
        title: "Fokusfenster",
        description: "Das Fokusfenster öffnet dieselbe Session in einer ruhigen, zentrierten Umgebung. Es ist für Situationen gedacht, in denen du die Karte maximal isoliert sehen willst und möglichst wenig peripheren UI-Lärm haben möchtest.",
        details: [
          "Die Karte wird größer und zentraler dargestellt als im normalen Arbeitsbereich.",
          "Details können reduziert werden, damit fast nur noch Karte und Bewertung sichtbar bleiben.",
          "Die Session läuft nahtlos weiter; du verlierst beim Wechsel nichts.",
        ],
      },
      {
        title: "Bewertung mit Vorschau",
        description: "Die vier Bewertungsoptionen sind nicht nur Antwortknöpfe, sondern direkte Steuerinstrumente für dein Wiederholungssystem. Jede Option zeigt, wie stark sie die Karte zeitlich nach hinten oder vorne verschiebt.",
        details: [
          "Nochmal holt die Karte schnell zurück, wenn der Abruf nicht stabil war.",
          "Schwer, Gut und Einfach unterscheiden die nächste Wiederholung nach Erinnerungsqualität.",
          "Die Vorschau unter jeder Option macht die Scheduling-Entscheidung transparent statt versteckt.",
        ],
      },
      {
        title: "Scheduler-Transparenz",
        description: "Neben der Karte selbst siehst du die wichtigsten Scheduling-Signale offen: Schwierigkeit, Stabilität, Retrievability, Lapses und die nächste Fälligkeit. So bleibt das Wiederholungssystem erklärbar und nicht magisch.",
        details: [
          "Die Metriken zeigen, warum sich eine Karte eher früh oder spät wieder meldet.",
          "Die Intervallvorschau macht jede Bewertung zeitlich greifbar.",
          "Leech-Hinweise zeigen dir, wenn eine Karte inhaltlich überarbeitet oder vorübergehend suspendiert werden sollte.",
        ],
      },
      {
        title: "Warteschlange",
        description: "Unter der aktuellen Session siehst du die kommende Reihenfolge der Karten. Das ist nützlich, wenn du verstehen willst, was als Nächstes auf dich zukommt, ohne die laufende Karte zu verlassen.",
        details: [
          "Die Queue zeigt die nächsten Karten der heutigen Session in ihrer erwarteten Reihenfolge.",
          "So kannst du schnell erkennen, ob thematische Cluster oder viele ähnliche Karten direkt hintereinander liegen.",
        ],
      },
      {
        title: "Hotkeys",
        description: "Der Lernbereich ist vollständig per Tastatur nutzbar. Das ist vor allem dann hilfreich, wenn du viele Karten nacheinander zügig und ohne Mausbewegungen durchgehen willst.",
        details: [
          "Leertaste oder Enter deckt die aktuelle Antwort auf.",
          "Mit 1 bis 4 oder A, S, D, F bewertest du die Karte direkt.",
          "Im Fokusfenster schließt Escape das Fenster wieder.",
        ],
      },
    ],
  },
  import: {
    title: "Import",
    description: "Der Importbereich ist die Schleuse für neues Material. Hier bringst du Rohdaten in die App, prüfst sie vorab und übernimmst nur das, was wirklich als Lernkarte taugt.",
    features: [
      {
        title: "Dateiimport",
        description: "Dateien lassen sich direkt hochladen, solange sie als UTF-8 vorliegen. Das System erkennt typische Texttabellen automatisch und versucht, sinnvolle Kartenzeilen daraus zu bilden.",
        details: [
          "Unterstützt werden CSV-, TSV- und TXT-Dateien.",
          "Komma, Semikolon und Tab werden als Trennzeichen erkannt.",
          "Auch einfache Textdateien mit klaren Zeilenstrukturen können in die Vorschau geladen werden.",
        ],
      },
      {
        title: "Texteingabe",
        description: "Wenn du keine Datei hast, kannst du Karten direkt eintippen oder aus einer Quelle hineinkopieren. Das ist besonders praktisch für spontane Sammlungen, Notizen oder KI-generierten Rohtext.",
        details: [
          "Eine Zeile kann als Frage, Antwort und optionale Tags gelesen werden.",
          "Alternativ funktionieren Blöcke mit Leerzeilen, bei denen die erste Zeile vorne und der Rest hinten landet.",
          "Cloze-Syntax wie {{c1::...}} wird bereits im Import erkannt und als Cloze-Karte übernommen.",
        ],
      },
      {
        title: "Import-Vorschau",
        description: "Die Vorschau ist der entscheidende Qualitätsschritt vor dem eigentlichen Import. Du siehst dort, wie die App den Rohtext interpretiert hat, und kannst problematische Einträge direkt aussortieren.",
        details: [
          "Jede Zeile kann einzeln ein- oder ausgeschlossen werden.",
          "Über die Suche filterst du größere Importmengen schnell nach Begriffen oder Themen.",
          "Damit verhinderst du, dass fehlerhafte oder irrelevante Karten ungeprüft ins Projekt gelangen.",
        ],
      },
      {
        title: "Mapping und Validierung",
        description: "Nach dem Einlesen kannst du Spalten bewusst auf Vorderseite, Rückseite, Tags oder Notizen mappen. Gleichzeitig prüft die Vorschau, ob nach der Zuordnung Pflichtfelder fehlen oder ob Einträge doppelt wirken.",
        details: [
          "Die Feldzuordnung ist besonders nützlich bei fremden CSV-Strukturen oder ungewöhnlichen Headern.",
          "Fehler wie fehlende Vorder- oder Rückseiten blockieren einzelne Zeilen automatisch vom Import.",
          "Warnungen auf doppelte Inhalte helfen, Redundanz im Deck früh zu erkennen.",
        ],
      },
      {
        title: "Projektgebundener Import",
        description: "Alle ausgewählten Einträge landen immer im aktuell aktiven Projekt. So bleibt dein Material thematisch sauber getrennt und du importierst nicht versehentlich in den falschen Arbeitsbereich.",
        details: [
          "Vor dem Import solltest du links kurz kontrollieren, welches Projekt aktiv ist.",
          "Die Importquelle wird intern als Herkunft gespeichert, damit nachvollziehbar bleibt, woher Karten kamen.",
        ],
      },
    ],
  },
  cards: {
    title: "Karten",
    description: "Der Kartenbereich ist dein Redaktions- und Pflegeplatz. Hier bearbeitest du den bestehenden Bestand strukturiert, statt ihn nur passiv zu lernen.",
    features: [
      {
        title: "Karten manuell anlegen",
        description: "Neue Karten kannst du direkt im Projekt erstellen, ohne vorher einen Import anzustoßen. Das ist ideal für einzelne Begriffe, spontane Ideen oder gezielte Ergänzungen während des Lernens.",
        details: [
          "Du kannst Vorderseite, Rückseite, Tags und Notizen sofort pflegen.",
          "Auch Cloze-Karten lassen sich direkt hier schreiben.",
          "Damit eignet sich der Bereich gut für qualitativ kuratierte Karten statt Massenuploads.",
        ],
      },
      {
        title: "Bestehende Karten pflegen",
        description: "Alle vorhandenen Karten lassen sich direkt im Bestand überarbeiten. Das ist wichtig, wenn du merkst, dass eine Karte unklar formuliert, zu lang oder inhaltlich nicht sauber ist.",
        details: [
          "Bearbeiten ändert Inhalte, Tags und Notizen direkt am Eintrag.",
          "Zurücksetzen setzt eine Karte wieder näher an ihren Anfangszustand zurück.",
          "Löschen entfernt schlechte oder doppelte Karten konsequent aus dem Projekt.",
        ],
      },
      {
        title: "Rewrite-Queue für Leeches",
        description: "Problematische Karten mit vielen Fehlversuchen werden zusätzlich in einer eigenen Rewrite-Queue gesammelt. Dort bearbeitest du sie nicht nur, sondern führst sie bewusst wieder in einen sauberen Lernzustand zurück.",
        details: [
          "Leeches erscheinen ab vier Fehlversuchen automatisch in dieser Liste.",
          "Die Queue zeigt auch suspendierte Karten, damit nichts aus dem Blick gerät.",
          "Wenn du eine Leech-Karte speicherst, wird sie zurückgesetzt und verlässt die Queue automatisch.",
        ],
      },
      {
        title: "Suche, Filter und Auswahl",
        description: "Mit Suche, Statusfiltern und Auswahlmechanik kannst du auch größere Kartensammlungen systematisch durchgehen. Der Bereich ist damit nicht nur eine Liste, sondern ein echter Wartungsarbeitsplatz.",
        details: [
          "Du kannst Karten nach Textinhalt durchsuchen.",
          "Filter auf Fällig, Neu, Learning, Review, Leech oder Suspendiert erlauben gezielte Eingriffe in bestimmte Kartengruppen.",
          "Mehrfachauswahl spart Zeit, wenn du mehrere Einträge gesammelt bearbeiten oder bereinigen willst.",
        ],
      },
      {
        title: "Bulk-Aktionen und Export",
        description: "Neben Einzelpflege unterstützt der Bereich auch größere operative Eingriffe. Das hilft vor allem dann, wenn ein Projekt umgebaut, bereinigt oder in ein anderes Format überführt werden soll.",
        details: [
          "Sichtbare Karten lassen sich gesammelt markieren.",
          "Markierte Karten kannst du zusammen zurücksetzen, suspendieren oder löschen.",
          "Exporte als Text oder CSV erlauben dir, den Bestand extern weiterzuverwenden oder zu sichern.",
        ],
      },
    ],
  },
};
