# Nachrichten & E-Mail Studio

Eine deutschsprachige Web-App im **Apple macOS Design** zum Verfassen, Diktieren und stilvollen Formulieren von **Nachrichten (iMessage/Chat)** und **E-Mails**.

## Funktionen

- **Nachricht oder E-Mail**: Umschaltbar per macOS-Segmented-Control, Seitenleiste oder Apple-Menü (`⌘1` / `⌘2`) mit Live-Vorschau im Apple-Nachrichten- und Apple-Mail-Stil.
- **Eintippen oder Diktieren**: Integrierte deutsche Spracherkennung (`de-DE`) über die Web Speech API (`⌘D`) inklusive gesprochener Satzzeichen (*„Komma“*, *„Punkt“*, *„Fragezeichen“*, *„Ausrufezeichen“*, *„Doppelpunkt“*, *„Punkt Punkt Punkt“*, *„Neue Zeile“*).
- **Mehrfachauswahl von Text-Tonalitäten**: 9 frei kombinierbare Tonalitäten (*Freundlich*, *Professionell*, *Höflich & Formell*, *Locker & Entspannt*, *Kurz & Prägnant*, *Überzeugend*, *Wertschätzend*, *Dringend / Wichtig*, *Humorvoll*).
- **Rechtschreibung, Grammatik & Zeichensetzung**: Automatische deutsche Prüfung für `,`, `.`, `!`, `?`, `:`, `…`, Kommasetzung, Groß-/Kleinschreibung, `dass`/`das`, `seit`/`seid`, Du-/Sie-Konjugation und DIN-5008-E-Mail-Regeln (`⌘K`).
- **Passende Emojis**: Zuschaltbares Kontrollkästchen (`⌘E`) für kontext- und tonalitätsgerechte Emojis.
- **Anredeform & Empfänger**: Auswahl zwischen **Du** und **Sie** sowie **Herr**, **Frau** oder **Damen & Herren**.
- **Apple-Layout, Apple-Menüleiste & Vollbildmodus**: Transluzente macOS-Menüleiste, Hell-/Dunkelmodus (`⌘⇧D`), Schnellvorlagen, Entwurfsverwaltung (`⌘S`) und Vollbildmodus (`⌃⌘F` / `F11`).
- **100 % lokal nutzbar** (+ optionaler Gemini-API-Schlüssel in den Einstellungen `⌘,`).

## Starten

### Auf macOS (empfohlen inkl. Diktierfunktion)
Doppelklick auf `App starten.command` oder im Terminal:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Anschließend im Browser `http://127.0.0.1:8765` öffnen.

### Direkt oder über GitHub Pages
Die App benötigt keinen Build-Schritt und kann direkt über `index.html` oder über **GitHub Pages** betrieben werden.
