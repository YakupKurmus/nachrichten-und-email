/* =========================================================
   textEngine.js — Deutsche Sprach-, Tonalitäts-, Du/Sie-,
   Rechtschreib-, Grammatik-, Zeichensetzungs- & Emoji-Engine
   (inkl. optionaler Gemini-API-Anbindung)
   ========================================================= */

window.TextEngine = (() => {
  const TONES = [
    { id: 'freundlich', label: 'Freundlich', icon: '😊', desc: 'Warm, offen und sympathisch' },
    { id: 'professionell', label: 'Professionell', icon: '💼', desc: 'Sachlich, klar und seriös' },
    { id: 'formell', label: 'Höflich & Formell', icon: '🎩', desc: 'Respektvoll und gehoben' },
    { id: 'locker', label: 'Locker & Entspannt', icon: '👋', desc: 'Ungezwungen und alltagsnah' },
    { id: 'kurz', label: 'Kurz & Prägnant', icon: '⚡', desc: 'Direkt auf den Punkt' },
    { id: 'ueberzeugend', label: 'Überzeugend', icon: '🎯', desc: 'Klar, bestimmt und lösungsorientiert' },
    { id: 'wertschatzend', label: 'Wertschätzend', icon: '🤝', desc: 'Einfühlsam, dankbar und rücksichtsvoll' },
    { id: 'dringend', label: 'Dringend / Wichtig', icon: '⏰', desc: 'Mit klarer Priorität und Zeitrahmen' },
    { id: 'humorvoll', label: 'Humorvoll', icon: '😄', desc: 'Leicht und mit einem Augenzwinkern' }
  ];

  const TEMPLATES = [
    {
      id: 'termin',
      emoji: '📅',
      label: 'Termin vereinbaren',
      mode: 'email',
      formality: 'sie',
      salutation: 'frau',
      recipientName: 'Weber',
      tones: ['professionell', 'freundlich'],
      subject: 'Terminvorschlag für unser Gespräch',
      text: 'Ich möchte gern nächste Woche einen kurzen Termin mit Ihnen vereinbaren, um das neue Projekt zu besprechen. Passt es Ihnen am Dienstag- oder Donnerstagvormittag?'
    },
    {
      id: 'danke',
      emoji: '🙏',
      label: 'Herzliches Dankeschön',
      mode: 'message',
      formality: 'du',
      salutation: 'herr',
      recipientName: 'Lukas',
      tones: ['freundlich', 'wertschatzend'],
      subject: 'Vielen Dank für deine Unterstützung',
      text: 'Vielen Dank für deine schnelle Hilfe gestern. Das hat mir wirklich enorm weitergeholfen und viel Zeit gespart.'
    },
    {
      id: 'verschieben',
      emoji: '🔄',
      label: 'Termin verschieben',
      mode: 'message',
      formality: 'du',
      salutation: 'frau',
      recipientName: 'Sarah',
      tones: ['freundlich', 'kurz'],
      subject: 'Kurze Terminänderung',
      text: 'Entschuldige bitte, ich schaffe es heute leider nicht pünktlich um 15 Uhr. Können wir unser Treffen auf 16 Uhr oder auf morgen verschieben?'
    },
    {
      id: 'anfrage',
      emoji: '✉️',
      label: 'Geschäftliche Anfrage',
      mode: 'email',
      formality: 'sie',
      salutation: 'damen-herren',
      recipientName: '',
      tones: ['professionell', 'formell'],
      subject: 'Anfrage zu Ihrem Angebot',
      text: 'Ich interessiere mich für Ihr aktuelles Angebot und hätte noch zwei kurze Fragen zu den Konditionen sowie zur Lieferzeit. Über eine Rückmeldung würde ich mich sehr freuen.'
    },
    {
      id: 'dringend-update',
      emoji: '⏰',
      label: 'Dringende Rückfrage',
      mode: 'email',
      formality: 'sie',
      salutation: 'herr',
      recipientName: 'Schneider',
      tones: ['professionell', 'dringend', 'kurz'],
      subject: 'Dringend: Freigabe bis heute 16:00 Uhr',
      text: 'Für die finale Fertigstellung benötigen wir noch Ihre kurze Rückmeldung zu den Unterlagen im Anhang. Könnten Sie uns diese bis heute Nachmittag zukommen lassen?'
    },
    {
      id: 'geburtstag',
      emoji: '🎉',
      label: 'Geburtstagsgruß',
      mode: 'message',
      formality: 'du',
      salutation: 'frau',
      recipientName: 'Mia',
      tones: ['freundlich', 'locker', 'humorvoll'],
      subject: 'Alles Gute zum Geburtstag!',
      text: 'Alles Liebe und Gute zu deinem Geburtstag! Ich wünsche dir einen wunderschönen Tag, ganz viel Gesundheit und dass alle deine Wünsche in Erfüllung gehen.'
    }
  ];

  // Kontextbezogene Emoji-Zuordnung
  const CONTEXT_EMOJIS = [
    { regex: /\b(danke|dankeschön|vielen dank|dankbar|großartig|super|klasse)\b/i, emojis: ['🙏', '😊'] },
    { regex: /\b(termin|treffen|meeting|kalender|uhr|dienstag|mittwoch|donnerstag|freitag|montag|woche|morgen)\b/i, emojis: ['📅', '🗓️'] },
    { regex: /\b(geburtstag|glückwunsch|gratuliere|feier|feiern|jubiläum)\b/i, emojis: ['🎉', '🎂', '🥳'] },
    { regex: /\b(kaffee|essen|mittagessen|abendessen|lunch|drink|pause)\b/i, emojis: ['☕️', '🍽️'] },
    { regex: /\b(sorry|entschuldigung|entschuldige|leider|verzeihung|verspät|verschieben)\b/i, emojis: ['🙏', '😅'] },
    { regex: /\b(anhang|dokument|unterlagen|datei|pdf|bericht|angebot|vertrag)\b/i, emojis: ['📎', '📄'] },
    { regex: /\b(projekt|arbeit|team|büro|präsentation|strategie|ziel)\b/i, emojis: ['💼', '🚀'] },
    { regex: /\b(dringend|eilig|wichtig|deadline|frist|sofort|heute noch)\b/i, emojis: ['⏰', '⚡️'] },
    { regex: /\b(urlaub|ferien|reise|sommer|sonne|wochenende)\b/i, emojis: ['☀️', '🌴'] },
    { regex: /\b(anruf|telefon|telefonieren|call|sprechen)\b/i, emojis: ['📞', '💬'] },
    { regex: /\b(idee|vorschlag|tipp|lösung|kreativ)\b/i, emojis: ['💡', '✨'] },
    { regex: /\b(frage|rückfrage|unklar|wissen)\b/i, emojis: ['❓', '💬'] },
    { regex: /\b(erfolg|geschafft|fertig|perfekt|toll|freue mich)\b/i, emojis: ['✨', '🎉'] }
  ];

  const TONE_EMOJIS = {
    freundlich: ['😊', '🙂', '✨'],
    professionell: ['🤝', '📌', '✅'],
    formell: ['✨', '📩'],
    locker: ['👋', '😄', '✌️'],
    kurz: ['⚡️', '✅'],
    ueberzeugend: ['🎯', '🚀', '💡'],
    wertschatzend: ['🙏', '💛', '🤝'],
    dringend: ['⏰', '❗️'],
    humorvoll: ['😄', '😉', '🎉']
  };

  // Häufige deutsche Rechtschreib- und Tippfehler (Duden-konform)
  const SPELLING_RULES = [
    [/\bgramatik\b/gi, 'Grammatik'],
    [/\bzeichensetzug\b/gi, 'Zeichensetzung'],
    [/\brechtschreibug\b/gi, 'Rechtschreibung'],
    [/\bstandart\b/gi, 'Standard'],
    [/\bim vorraus\b/gi, 'im Voraus'],
    [/\bvorraus\b/gi, 'Voraus'],
    [/\bvorraussichtlich\b/gi, 'voraussichtlich'],
    [/\bvorraussetzung\b/gi, 'Voraussetzung'],
    [/\bgarnicht\b/gi, 'gar nicht'],
    [/\baufjedenfall\b/gi, 'auf jeden Fall'],
    [/\bauf jedenfall\b/gi, 'auf jeden Fall'],
    [/\baufkeinenfall\b/gi, 'auf keinen Fall'],
    [/\bzum beispiel\b/gi, 'zum Beispiel'],
    [/\bz\. ?b\.(?!\w)/gi, 'z. B.'],
    [/\bvielendank\b/gi, 'vielen Dank'],
    [/\bherzlichendank\b/gi, 'herzlichen Dank'],
    [/\bbischen\b/gi, 'bisschen'],
    [/\bein bisschen\b/gi, 'ein bisschen'],
    [/\bvieleicht\b/gi, 'vielleicht'],
    [/\bviellecht\b/gi, 'vielleicht'],
    [/\bwarscheinlich\b/gi, 'wahrscheinlich'],
    [/\bwahrscheindlich\b/gi, 'wahrscheinlich'],
    [/\beigendlich\b/gi, 'eigentlich'],
    [/\beigentich\b/gi, 'eigentlich'],
    [/\bnatuerlich\b/gi, 'natürlich'],
    [/\bnaechste\b/gi, 'nächste'],
    [/\bnaechsten\b/gi, 'nächsten'],
    [/\bnaechster\b/gi, 'nächster'],
    [/\brueckmeldung\b/gi, 'Rückmeldung'],
    [/\brueckfrage\b/gi, 'Rückfrage'],
    [/\brueckfragen\b/gi, 'Rückfragen'],
    [/\bgruesse\b/gi, 'Grüße'],
    [/\bgruß\b/gi, 'Gruß'],
    [/\bgruss\b/gi, 'Gruß'],
    [/\bspass\b/gi, 'Spaß'],
    [/\bstrase\b/gi, 'Straße'],
    [/\bstrasse\b/gi, 'Straße'],
    [/\bgros\b/gi, 'groß'],
    [/\bgross\b/gi, 'groß'],
    [/\bgrosse\b/gi, 'große'],
    [/\bgrossen\b/gi, 'großen'],
    [/\bgrosser\b/gi, 'großer'],
    [/\bgrosses\b/gi, 'großes'],
    [/\bweiss\b/gi, 'weiß'],
    [/\bweisst\b/gi, 'weißt'],
    [/\bheisst\b/gi, 'heißt'],
    [/\bschliessen\b/gi, 'schließen'],
    [/\bmuessen\b/gi, 'müssen'],
    [/\bkoennen\b/gi, 'können'],
    [/\bkoennte\b/gi, 'könnte'],
    [/\bkoennten\b/gi, 'könnten'],
    [/\bkoenntest\b/gi, 'könntest'],
    [/\bmoechte\b/gi, 'möchte'],
    [/\bmoechten\b/gi, 'möchten'],
    [/\bmoechtest\b/gi, 'möchtest'],
    [/\bwuerde\b/gi, 'würde'],
    [/\bwuerden\b/gi, 'würden'],
    [/\bwuerdest\b/gi, 'würdest'],
    [/\bhaette\b/gi, 'hätte'],
    [/\bhaetten\b/gi, 'hätten'],
    [/\bhaettest\b/gi, 'hättest'],
    [/\bfuer\b/gi, 'für'],
    [/\bueber\b/gi, 'über'],
    [/\bpuenktlich\b/gi, 'pünktlich'],
    [/\bentschuldigng\b/gi, 'Entschuldigung'],
    [/\bentschuldigug\b/gi, 'Entschuldigung'],
    [/\binterressiere\b/gi, 'interessiere'],
    [/\binterresse\b/gi, 'Interesse'],
    [/\bseperat\b/gi, 'separat'],
    [/\bagressiv\b/gi, 'aggressiv'],
    [/\bpaket\b/gi, 'Paket'],
    [/\bpacket\b/gi, 'Paket'],
    [/\breperatur\b/gi, 'Reparatur'],
    [/\breparieren\b/gi, 'reparieren'],
    [/\bmaschiene\b/gi, 'Maschine'],
    [/\bemail\b/gi, 'E-Mail'],
    [/\be-mail\b/gi, 'E-Mail'],
    [/\be mail\b/gi, 'E-Mail'],
    [/\be-mails\b/gi, 'E-Mails'],
    [/\bemails\b/gi, 'E-Mails'],
    [/\bwhatsapp\b/gi, 'WhatsApp'],
    [/\bimessage\b/gi, 'iMessage'],
    [/\bzur zeit\b/gi, 'zurzeit'],
    [/\bin kürze\b/gi, 'in Kürze'],
    [/\bmit freundlichen gruessen\b/gi, 'Mit freundlichen Grüßen'],
    [/\bliebe gruesse\b/gi, 'Liebe Grüße'],
    [/\bviele gruesse\b/gi, 'Viele Grüße'],
    [/\bbescheid geben\b/gi, 'Bescheid geben'],
    [/\bbescheid sagen\b/gi, 'Bescheid sagen'],
    [/\bheute abend\b/gi, 'heute Abend'],
    [/\bheute mittag\b/gi, 'heute Mittag'],
    [/\bheute nachmittag\b/gi, 'heute Nachmittag'],
    [/\bheute vormittag\b/gi, 'heute Vormittag'],
    [/\bheute morgen\b/gi, 'heute Morgen'],
    [/\bmorgen abend\b/gi, 'morgen Abend'],
    [/\bmorgen mittag\b/gi, 'morgen Mittag'],
    [/\bmorgen nachmittag\b/gi, 'morgen Nachmittag'],
    [/\bmorgen vormittag\b/gi, 'morgen Vormittag'],
    [/\bgestern abend\b/gi, 'gestern Abend'],
    [/\bgestern nachmittag\b/gi, 'gestern Nachmittag'],
    [/\bgestern vormittag\b/gi, 'gestern Vormittag'],
    // Häufiger Grammatikfehler: seid vs. seit
    [/\balles gute\b/gi, 'alles Gute'],
    [/\balles liebe\b/gi, 'alles Liebe'],
    [/\bgute besserung\b/gi, 'gute Besserung'],
    [/\bschönes wochenende\b/gi, 'schönes Wochenende'],
    [/\b(ich|wir) (sende|schicke|gebe|schreibe|danke|wünsche|gratuliere|teile|antworte|helfe) ihnen\b/gi, '$1 $2 Ihnen'],
    [/\bmit ihnen\b/gi, 'mit Ihnen'],
    [/\bfür sie\b/gi, 'für Sie'],
    [/\bbei ihnen\b/gi, 'bei Ihnen'],
    [/\bvon ihnen\b/gi, 'von Ihnen'],
    [/\bzu ihnen\b/gi, 'zu Ihnen'],
    [/\bseid (gestern|heute|letzter|letztem|einem|einer|zwei|drei|vier|fünf|vielen|einigen|langem|kurzem|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|wochen|tagen|monaten|jahren)\b/gi, 'seit $1'],
    // Häufiger Grammatikfehler: wie vs. als bei Komparativ
    [/\b(besser|schneller|größer|kleiner|mehr|weniger|früher|später|länger|kürzer|wichtiger) wie\b/gi, '$1 als'],
    // Grammatik: Genitiv nach „wegen“ bei häufigen Substantiven
    [/\bwegen dem Angebot\b/gi, 'wegen des Angebots'],
    [/\bwegen dem Termin\b/gi, 'wegen des Termins'],
    [/\bwegen dem Projekt\b/gi, 'wegen des Projekts'],
    [/\bwegen dem Problem\b/gi, 'wegen des Problems'],
    [/\bwegen dem Wetter\b/gi, 'wegen des Wetters'],
    [/\bwegen dem Gespräch\b/gi, 'wegen des Gesprächs'],
    [/\bwegen dem Treffen\b/gi, 'wegen des Treffens'],
    [/\bwegen dem Vertrag\b/gi, 'wegen des Vertrags'],
    // Grammatik: „weil“ + Hauptsatzstellung -> korrektes „denn“
    [/\bweil (ich|du|er|sie|es|wir|ihr|Sie) (bin|bist|ist|sind|habe|hast|hat|haben|kann|kannst|können|muss|musst|müssen|möchte|möchtest|möchten|will|willst|wollen|werde|wirst|wird|werden|komme|kommst|kommt|kommen)\b/gi, 'denn $1 $2'],
    // Fehlendes „ein“ vor „bisschen“
    [/\b(?<!ein\s)(?<!einem\s)(?<!eines\s)bisschen\b/gi, 'ein bisschen']
  ];

  // Häufige deutsche Substantive, die beim schnellen Tippen/Diktieren oft kleingeschrieben werden
  const COMMON_NOUNS = [
    'abend', 'abendessen', 'absage', 'adresse', 'angebot', 'angebote', 'anhang', 'anliegen',
    'anmeldung', 'anfrage', 'anruf', 'antwort', 'arbeit', 'arbeitszeit', 'aufgabe', 'aufgaben',
    'auftrag', 'auskunft', 'beispiel', 'bericht', 'bescheid', 'besprechung', 'bestätigung',
    'bestellung', 'betreff', 'bewerbung', 'bild', 'bilder', 'bitte', 'brief', 'büro',
    'chance', 'check', 'computer', 'dank', 'dankeschön', 'datei', 'dateien', 'daten', 'datum',
    'detail', 'details', 'dienstag', 'dokument', 'dokumente', 'donnerstag', 'druck',
    'eindruck', 'einladung', 'empfänger', 'ende', 'entscheidung', 'entschuldigung', 'entwurf',
    'erfolg', 'ergebnis', 'ergebnisse', 'erinnerung', 'erklärung', 'erlaubnis', 'essen',
    'fall', 'familie', 'februar', 'fehler', 'feier', 'feiertag', 'ferien', 'firma', 'foto',
    'fotos', 'frage', 'fragen', 'frau', 'freigabe', 'freitag', 'freude', 'freund', 'freunde',
    'freundin', 'frist', 'frühstück', 'gast', 'gäste', 'geburtstag', 'gedanke', 'gedanken',
    'geduld', 'geld', 'gelegenheit', 'geschenk', 'geschäft', 'gespräch', 'gesundheit', 'glück',
    'glückwunsch', 'grammatik', 'grund', 'gründe', 'gruppe', 'gruß', 'grüße',
    'handy', 'haus', 'herr', 'herren', 'herz', 'hilfe', 'hinweis', 'hinweise', 'hoffnung',
    'idee', 'ideen', 'info', 'infos', 'information', 'informationen', 'inhalt', 'interesse',
    'jahr', 'jahre', 'jahren', 'januar', 'juli', 'juni', 'kaffee', 'kalender', 'kind', 'kinder',
    'klient', 'kollege', 'kollegen', 'kollegin', 'kommunikation', 'konditionen', 'kontakt',
    'konzept', 'kosten', 'kraft', 'kunde', 'kunden', 'kundin', 'kürze',
    'lage', 'leben', 'leistung', 'leute', 'liebe', 'lieferung', 'lieferzeit', 'link', 'liste',
    'lösung', 'lösungen', 'luft', 'lust', 'mai', 'mail', 'mails', 'mann', 'märz', 'meeting',
    'meinung', 'mensch', 'menschen', 'minute', 'minuten', 'mitarbeiter', 'mittag', 'mittagessen',
    'mitteilung', 'mittwoch', 'möglichkeit', 'moment', 'monat', 'monate', 'monaten', 'montag',
    'mühe', 'musik', 'nachfrage', 'nachmittag', 'nachricht', 'nachrichten', 'nacht', 'name',
    'namen', 'nerven', 'notiz', 'nummer', 'oktober', 'ordnung', 'ort',
    'paket', 'papier', 'partner', 'pause', 'person', 'personen', 'plan', 'planung', 'platz',
    'post', 'präsentation', 'preis', 'preise', 'priorität', 'problem', 'probleme', 'produkt',
    'produkte', 'programm', 'projekt', 'projekte', 'prüfung', 'punkt', 'punkte',
    'qualität', 'rat', 'raum', 'rechnung', 'rechnungen', 'recht', 'rechtschreibung', 'regel',
    'regeln', 'reise', 'respekt', 'rest', 'richtung', 'rückfrage', 'rückfragen', 'rückmeldung',
    'rückruf', 'ruhe', 'sache', 'sachen', 'samstag', 'satz', 'sätze', 'schritt', 'schritte',
    'schule', 'seite', 'seiten', 'sekunde', 'sekunden', 'september', 'service', 'sicherheit',
    'sicht', 'sinn', 'situation', 'sommer', 'sonne', 'sonntag', 'sorge', 'sorgen', 'spaß',
    'sprache', 'stadt', 'stand', 'standard', 'start', 'stelle', 'stimmung', 'straße',
    'strategie', 'stress', 'stunde', 'stunden', 'suche', 'summe', 'system',
    'tag', 'tage', 'tagen', 'team', 'teil', 'teilnahme', 'telefon', 'telefonat', 'termin',
    'termine', 'terminvorschlag', 'text', 'texte', 'thema', 'themen', 'tipp', 'tipps',
    'treffen', 'überblick', 'überraschung', 'uhr', 'uhrzeit', 'umgang', 'umstände', 'unfall',
    'unterlage', 'unterlagen', 'unternehmen', 'unterschied', 'unterstützung', 'urlaub',
    'veränderung', 'veranstaltung', 'verantwortung', 'verbindung', 'vereinbarung', 'verfügung',
    'vergleich', 'verhalten', 'verhältnis', 'verlauf', 'verständnis', 'verspätung', 'vertrag',
    'vertrauen', 'verzeihung', 'voraus', 'vorbereitung', 'vorgang', 'vorhaben', 'vormittag',
    'vorschlag', 'vorschläge', 'vorsicht', 'vorteil', 'vorteile', 'vorstellung',
    'wahl', 'wahrheit', 'wasser', 'weg', 'weise', 'welt', 'wert', 'wetter', 'wichtigkeit',
    'wiedersehen', 'wille', 'wind', 'winter', 'wirkung', 'wirtschaft', 'wissen', 'woche',
    'wochen', 'wochenende', 'wohnung', 'wort', 'worte', 'wörter', 'wunsch', 'wünsche',
    'zahl', 'zahlen', 'zahlung', 'zeichen', 'zeichensetzung', 'zeit', 'zeitpunkt', 'zeitraum',
    'ziel', 'ziele', 'zimmer', 'zukunft', 'zusammenarbeit', 'zusage', 'zustand', 'zweifel'
  ];

  // Wörter, die am E-Mail-Anfang (nach Anredekomma) kleingeschrieben werden (keine Substantive, kein Sie/Ihr)
  const LOWERCASE_AFTER_SALUTATION_WORDS = new Set([
    'ich', 'wir', 'es', 'vielen', 'herzlichen', 'besten', 'liebe', 'lieber', 'bitte', 'danke',
    'gerne', 'gern', 'leider', 'heute', 'morgen', 'gestern', 'hiermit', 'anbei', 'bezüglich',
    'für', 'mit', 'nach', 'vor', 'zu', 'zur', 'zum', 'über', 'wegen', 'auf', 'in', 'im', 'am',
    'um', 'bei', 'durch', 'seit', 'während', 'da', 'weil', 'obwohl', 'falls', 'wenn', 'sobald',
    'können', 'könnten', 'kannst', 'könntest', 'haben', 'hätten', 'hast', 'hättest', 'möchte',
    'möchten', 'würde', 'würden', 'darf', 'dürfen', 'soll', 'sollen', 'entschuldigen',
    'entschuldige', 'entschuldigung', 'kurz', 'erst', 'nochmals', 'nochmal', 'schon', 'auch',
    'wie', 'wann', 'wo', 'was', 'wer', 'gibt', 'passt', 'geht', 'freut', 'lassen', 'lass',
    'bitte', 'vielleicht', 'wahrscheinlich', 'selbstverständlich', 'natürlich', 'zunächst',
    'abschließend', 'ergänzend', 'weiterhin', 'außerdem', 'darüber', 'dafür', 'dazu'
  ]);

  function matchCase(source, replacement) {
    if (!source) return replacement;
    if (source === source.toUpperCase() && source.length > 1) {
      return replacement.toUpperCase();
    }
    if (source[0] === source[0].toUpperCase()) {
      return replacement.charAt(0).toUpperCase() + replacement.slice(1);
    }
    return replacement;
  }

  /**
   * Intelligente Du <-> Sie Grammatik- & Pronomen-Anpassung
   */
  function adaptFormality(rawText, formality) {
    let text = rawText;

    if (formality === 'sie') {
      const phrasesToSie = [
        // Frage- und Verb-Pronomen-Stellungen
        [/\bkannst du\b/gi, 'können Sie'],
        [/\bkönntest du\b/gi, 'könnten Sie'],
        [/\bhast du\b/gi, 'haben Sie'],
        [/\bhättest du\b/gi, 'hätten Sie'],
        [/\bbist du\b/gi, 'sind Sie'],
        [/\bwarst du\b/gi, 'waren Sie'],
        [/\bwärst du\b/gi, 'wären Sie'],
        [/\bwillst du\b/gi, 'möchten Sie'],
        [/\bmöchtest du\b/gi, 'möchten Sie'],
        [/\bwürdest du\b/gi, 'würden Sie'],
        [/\bsolltest du\b/gi, 'sollten Sie'],
        [/\bdarfst du\b/gi, 'dürfen Sie'],
        [/\bmusst du\b/gi, 'müssen Sie'],
        [/\bwirst du\b/gi, 'werden Sie'],
        [/\bmacht dir\b/gi, 'macht Ihnen'],
        [/\bpasst dir\b/gi, 'passt es Ihnen'],
        [/\bgeht es dir\b/gi, 'geht es Ihnen'],
        [/\bgeht’s dir\b/gi, 'geht es Ihnen'],
        [/\bgeht's dir\b/gi, 'geht es Ihnen'],
        [/\bfreut dich\b/gi, 'freut Sie'],
        [/\bschaffst du\b/gi, 'schaffen Sie'],
        [/\bbrauchst du\b/gi, 'benötigen Sie'],
        [/\bweißt du\b/gi, 'wissen Sie'],
        [/\bverstehst du\b/gi, 'verstehen Sie'],
        [/\bkommst du\b/gi, 'kommen Sie'],
        [/\bgehst du\b/gi, 'gehen Sie'],
        [/\bsiehst du\b/gi, 'sehen Sie'],
        [/\bfindest du\b/gi, 'finden Sie'],
        [/\bdenkst du\b/gi, 'denken Sie'],
        [/\bmeinst du\b/gi, 'meinen Sie'],
        [/\barbeitest du\b/gi, 'arbeiten Sie'],
        // Imperative & feste Wendungen
        [/\bentschuldige bitte\b/gi, 'entschuldigen Sie bitte'],
        [/\bentschuldige\b/gi, 'entschuldigen Sie'],
        [/\bmelde dich\b/gi, 'melden Sie sich'],
        [/\bmeld dich\b/gi, 'melden Sie sich'],
        [/\bsag mir\b/gi, 'geben Sie mir'],
        [/\bgib mir\b/gi, 'geben Sie mir'],
        [/\bschick mir\b/gi, 'senden Sie mir'],
        [/\bschicke mir\b/gi, 'senden Sie mir'],
        [/\bschreib mir\b/gi, 'schreiben Sie mir'],
        [/\bschreibe mir\b/gi, 'schreiben Sie mir'],
        [/\bruf mich an\b/gi, 'rufen Sie mich an'],
        [/\blass uns\b/gi, 'lassen Sie uns'],
        [/\bnimm dir\b/gi, 'nehmen Sie sich'],
        [/\bmach dir\b/gi, 'machen Sie sich'],
        [/\bbleib gesund\b/gi, 'bleiben Sie gesund'],
        [/\bhab einen\b/gi, 'haben Sie einen'],
        [/\bhab eine\b/gi, 'haben Sie eine'],
        [/\bbeachte\b/gi, 'beachten Sie'],
        // Aussagesätze: du + Verb
        [/\bdu kannst\b/gi, 'Sie können'],
        [/\bdu könntest\b/gi, 'Sie könnten'],
        [/\bdu hast\b/gi, 'Sie haben'],
        [/\bdu hättest\b/gi, 'Sie hätten'],
        [/\bdu bist\b/gi, 'Sie sind'],
        [/\bdu warst\b/gi, 'Sie waren'],
        [/\bdu wärst\b/gi, 'Sie wären'],
        [/\bdu willst\b/gi, 'Sie möchten'],
        [/\bdu möchtest\b/gi, 'Sie möchten'],
        [/\bdu brauchst\b/gi, 'Sie benötigen'],
        [/\bdu würdest\b/gi, 'Sie würden'],
        [/\bdu solltest\b/gi, 'Sie sollten'],
        [/\bdu darfst\b/gi, 'Sie dürfen'],
        [/\bdu musst\b/gi, 'Sie müssen'],
        [/\bdu wirst\b/gi, 'Sie werden'],
        [/\bdu weißt\b/gi, 'Sie wissen'],
        [/\bdu findest\b/gi, 'Sie finden'],
        [/\bdu denkst\b/gi, 'Sie denken'],
        [/\bdu kommst\b/gi, 'Sie kommen'],
        [/\bdu gehst\b/gi, 'Sie gehen'],
        [/\bdu siehst\b/gi, 'Sie sehen'],
        // Präposition + Pronomen
        [/\bmit dir\b/gi, 'mit Ihnen'],
        [/\bfür dich\b/gi, 'für Sie'],
        [/\bbei dir\b/gi, 'bei Ihnen'],
        [/\bvon dir\b/gi, 'von Ihnen'],
        [/\bzu dir\b/gi, 'zu Ihnen'],
        [/\ban dich\b/gi, 'an Sie']
      ];

      for (const [rx, rep] of phrasesToSie) {
        text = text.replace(rx, (m) => {
          const firstUpper = m[0] === m[0].toUpperCase();
          return firstUpper ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep;
        });
      }

      // Einzelne Pronomen (Höflichkeitsform im Deutschen immer groß!)
      text = text
        .replace(/\bdeinem\b/gi, 'Ihrem')
        .replace(/\bdeinen\b/gi, 'Ihren')
        .replace(/\bdeiner\b/gi, 'Ihrer')
        .replace(/\bdeines\b/gi, 'Ihres')
        .replace(/\bdeine\b/gi, 'Ihre')
        .replace(/\bdein\b/gi, 'Ihr')
        .replace(/\bdir\b/gi, 'Ihnen')
        .replace(/\bdich\b/gi, 'Sie')
        .replace(/\bdu\b/gi, 'Sie');

      // Nebensatz-Verben in der 2. Pers. Singular an „Sie“ anpassen (z. B. „dass Sie mir hilfst“ -> „helfen“)
      const clauseVerbPairs = [
        ['hilfst', 'helfen'],
        ['schickst', 'schicken'],
        ['sendest', 'senden'],
        ['schreibst', 'schreiben'],
        ['machst', 'machen'],
        ['kommst', 'kommen'],
        ['gehst', 'gehen'],
        ['gibst', 'geben'],
        ['nimmst', 'nehmen'],
        ['brauchst', 'benötigen'],
        ['möchtest', 'möchten'],
        ['kannst', 'können'],
        ['könntest', 'könnten'],
        ['hast', 'haben'],
        ['hättest', 'hätten'],
        ['bist', 'sind'],
        ['wärst', 'wären'],
        ['wirst', 'werden'],
        ['würdest', 'würden'],
        ['weißt', 'wissen'],
        ['verstehst', 'verstehen'],
        ['antwortest', 'antworten'],
        ['meldest', 'melden'],
        ['erledigst', 'erledigen'],
        ['prüfst', 'prüfen'],
        ['schaust', 'schauen'],
        ['bleibst', 'bleiben'],
        ['findest', 'finden'],
        ['denkst', 'denken'],
        ['meinst', 'meinen'],
        ['arbeitest', 'arbeiten'],
        ['schaffst', 'schaffen']
      ];
      for (const [duVerb, sieVerb] of clauseVerbPairs) {
        const rx = new RegExp(`(\\bSie\\b[^,.!?\\n]{1,70}?)\\b${duVerb}\\b`, 'g');
        text = text.replace(rx, `$1${sieVerb}`);
      }
    } else {
      const phrasesToDu = [
        [/\bkönnen Sie\b/g, 'kannst du'],
        [/\bKönnen Sie\b/g, 'Kannst du'],
        [/\bkönnten Sie\b/g, 'könntest du'],
        [/\bKönnten Sie\b/g, 'Könntest du'],
        [/\bhaben Sie\b/g, 'hast du'],
        [/\bHaben Sie\b/g, 'Hast du'],
        [/\bhätten Sie\b/g, 'hättest du'],
        [/\bHätten Sie\b/g, 'Hättest du'],
        [/\bsind Sie\b/g, 'bist du'],
        [/\bSind Sie\b/g, 'Bist du'],
        [/\bwaren Sie\b/g, 'warst du'],
        [/\bWaren Sie\b/g, 'Warst du'],
        [/\bwären Sie\b/g, 'wärst du'],
        [/\bWären Sie\b/g, 'Wärst du'],
        [/\bmöchten Sie\b/g, 'möchtest du'],
        [/\bMöchten Sie\b/g, 'Möchtest du'],
        [/\bwürden Sie\b/g, 'würdest du'],
        [/\bWürden Sie\b/g, 'Würdest du'],
        [/\bsollten Sie\b/g, 'solltest du'],
        [/\bSollten Sie\b/g, 'Solltest du'],
        [/\bdürfen Sie\b/g, 'darfst du'],
        [/\bDürfen Sie\b/g, 'Darfst du'],
        [/\bmüssen Sie\b/g, 'musst du'],
        [/\bMüssen Sie\b/g, 'Musst du'],
        [/\bwerden Sie\b/g, 'wirst du'],
        [/\bWerden Sie\b/g, 'Wirst du'],
        [/\bbenötigen Sie\b/g, 'brauchst du'],
        [/\bBenötigen Sie\b/g, 'Brauchst du'],
        [/\bwissen Sie\b/g, 'weißt du'],
        [/\bWissen Sie\b/g, 'Weißt du'],
        [/\bpasst es Ihnen\b/g, 'passt es dir'],
        [/\bPasst es Ihnen\b/g, 'Passt es dir'],
        [/\bgeht es Ihnen\b/g, 'geht es dir'],
        [/\bGeht es Ihnen\b/g, 'Geht es dir'],
        [/\bentschuldigen Sie bitte\b/g, 'entschuldige bitte'],
        [/\bEntschuldigen Sie bitte\b/g, 'Entschuldige bitte'],
        [/\bentschuldigen Sie\b/g, 'entschuldige'],
        [/\bEntschuldigen Sie\b/g, 'Entschuldige'],
        [/\bmelden Sie sich\b/g, 'melde dich'],
        [/\bMelden Sie sich\b/g, 'Melde dich'],
        [/\bgeben Sie mir\b/g, 'gib mir'],
        [/\bGeben Sie mir\b/g, 'Gib mir'],
        [/\bsenden Sie mir\b/g, 'schick mir'],
        [/\bSenden Sie mir\b/g, 'Schick mir'],
        [/\bschreiben Sie mir\b/g, 'schreib mir'],
        [/\bSchreiben Sie mir\b/g, 'Schreib mir'],
        [/\brufen Sie mich an\b/g, 'ruf mich an'],
        [/\bRufen Sie mich an\b/g, 'Ruf mich an'],
        [/\blassen Sie uns\b/g, 'lass uns'],
        [/\bLassen Sie uns\b/g, 'Lass uns'],
        [/\bnehmen Sie sich\b/g, 'nimm dir'],
        [/\bNehmen Sie sich\b/g, 'Nimm dir'],
        [/\bmachen Sie sich\b/g, 'mach dir'],
        [/\bMachen Sie sich\b/g, 'Mach dir'],
        [/\bbleiben Sie gesund\b/g, 'bleib gesund'],
        [/\bBleiben Sie gesund\b/g, 'Bleib gesund'],
        [/\bSie können\b/g, 'du kannst'],
        [/\bSie könnten\b/g, 'du könntest'],
        [/\bSie haben\b/g, 'du hast'],
        [/\bSie hätten\b/g, 'du hättest'],
        [/\bSie sind\b/g, 'du bist'],
        [/\bSie waren\b/g, 'du warst'],
        [/\bSie möchten\b/g, 'du möchtest'],
        [/\bSie benötigen\b/g, 'du brauchst'],
        [/\bSie würden\b/g, 'du würdest'],
        [/\bSie sollten\b/g, 'du solltest'],
        [/\bSie dürfen\b/g, 'du darfst'],
        [/\bSie müssen\b/g, 'du musst'],
        [/\bSie werden\b/g, 'du wirst'],
        [/\bmit Ihnen\b/g, 'mit dir'],
        [/\bfür Sie\b/g, 'für dich'],
        [/\bbei Ihnen\b/g, 'bei dir'],
        [/\bvon Ihnen\b/g, 'von dir'],
        [/\bzu Ihnen\b/g, 'zu dir'],
        [/\ban Sie\b/g, 'an dich']
      ];

      for (const [rx, rep] of phrasesToDu) {
        text = text.replace(rx, rep);
      }

      text = text
        .replace(/\bIhrem\b/g, 'deinem')
        .replace(/\bIhren\b/g, 'deinen')
        .replace(/\bIhrer\b/g, 'deiner')
        .replace(/\bIhres\b/g, 'deines')
        .replace(/\bIhre\b/g, 'deine')
        .replace(/\bIhr\b/g, 'dein')
        .replace(/\bIhnen\b/g, 'dir');
    }

    return text;
  }

  /**
   * Wandelt beim Diktieren gesprochene Satzzeichen in echte Satzzeichen um
   */
  function convertSpokenPunctuation(inputText) {
    let text = inputText;
    let count = 0;

    const spokenRules = [
      [/\s*\bneuer absatz\b\s*/gi, '\n\n'],
      [/\s*\b(?:neue zeile|zeilenumbruch)\b\s*/gi, '\n'],
      [/\s*\b(?:punkt punkt punkt|auslassungspunkte)\b/gi, ' …'],
      [/\s*\bfragezeichen\b/gi, '?'],
      [/\s*\bausrufezeichen\b/gi, '!'],
      [/\s*\bdoppelpunkt\b/gi, ':'],
      [/\s*\b(?:semikolon|strichpunkt)\b/gi, ';'],
      [/\s*\bkomma\b/gi, ','],
      // „Punkt“ nur als gesprochenes Satzzeichen, nicht nach Artikeln („der Punkt“, „ein Punkt“, „den Punkt“)
      [/(?<!\b(?:der|die|das|den|dem|des|ein|eine|einen|einem|dieser|diesen|diesem|wichtiger|wichtigen|guter|guten|nächsten|letzten|ersten|zweiten)\s)\s*\bpunkt\b(?=\s|$)/gi, '.']
    ];

    for (const [rx, rep] of spokenRules) {
      const next = text.replace(rx, rep);
      if (next !== text) {
        count += 1;
        text = next;
      }
    }

    return { text, count };
  }

  /**
   * Bestimmt das passende Satzschlusszeichen (. ? ! …) für einen deutschen Satz
   */
  function classifySentenceEnding(sentence, tones = []) {
    const trimmed = sentence.trim();
    if (!trimmed) return '.';

    // Bereits mit Auslassungspunkten versehen
    if (/…$/.test(trimmed)) return '';

    const isStrictlyFormal = tones.includes('formell') && !tones.includes('freundlich') && !tones.includes('locker');

    // 1. Direkte Frage erkennen (keine indirekte Frage wie „Ich wollte fragen, wann …“)
    const startsWithIndirectLead =
      /^(ich|wir|er|sie|es|man)\s+(wollte|möchte|würde|frage|fragen|weiß|wüsste|schauen|prüfen|klären|sehen)\b/i.test(
        trimmed
      );

    const isDirectQuestionStart =
      /^(wann|wie|wo|wohin|woher|warum|weshalb|wieso|wer|wen|wem|was|welche|welcher|welches|wozu|worüber|womit|kannst|können|könntest|könnten|hast|haben|hättest|hätten|bist|sind|warst|waren|wärst|wären|passt|gehst|geht|würdest|würden|möchtest|möchten|willst|wollen|soll|sollen|darf|dürfen|musst|müssen|brauchst|benötigen|gibt es|ist es|kommst|kommen|schaffst|schaffen|weißt|wissen|kennst|kennen|findest|finden|meinst|meinen|denkst|denken|nimmst|nehmen|bringst|bringen|fährst|fahren|bleibst|bleiben)\b/i.test(
        trimmed
      );

    const hasQuestionTag = /,?\s*(oder|nicht wahr|stimmt’s|stimmt's|gell|ne)\s*$/i.test(trimmed);

    if ((!startsWithIndirectLead && isDirectQuestionStart) || hasQuestionTag) {
      return '?';
    }

    // 2. Klare Ausrufe, Glückwünsche & herzliche Wünsche -> „!“ (außer bei streng formeller Tonalität)
    const isShortExclamationWord =
      /^(großartig|wunderbar|perfekt|super|klasse|fantastisch|toll)(?:\s+\S+){0,2}$/i.test(trimmed);

    const isExclamation =
      isShortExclamationWord ||
      /^(alles gute|alles liebe|herzlichen glückwunsch|herzliche glückwünsche|glückwunsch|gratuliere|frohe weihnachten|frohe ostern|frohes neues jahr|guten rutsch|schönes wochenende|schönen urlaub|gute besserung|viel erfolg|viel spaß|viel glück|danke dir|vielen dank|herzlichen dank|tausend dank)\b/i.test(
        trimmed
      ) ||
      /\b(zum geburtstag|gute besserung|schönes wochenende|viel erfolg|viel spaß|freue mich riesig|freue mich sehr darauf)\b/i.test(
        trimmed
      );

    if (isExclamation && !isStrictlyFormal) {
      return '!';
    }

    return '.';
  }

  /**
   * Deutsche Rechtschreib-, Grammatik- und Zeichensetzungsprüfung (Duden-orientiert)
   * Setzt fehlende , . ! ? : … automatisch ein und bereinigt falsche Zeichensetzung.
   * Gibt { text, corrections } zurück.
   */
  function proofreadGerman(inputText, tones = []) {
    let text = inputText;
    let corrections = 0;

    const applyRule = (regex, replacement) => {
      const next = text.replace(regex, replacement);
      if (next !== text) {
        corrections += 1;
        text = next;
      }
    };

    // 0. Gesprochene Satzzeichen aus dem Diktat umwandeln
    const spoken = convertSpokenPunctuation(text);
    text = spoken.text;
    corrections += spoken.count;

    // 1. Auslassungspunkte (.., ..., ....) nach Duden normalisieren -> „…“
    //    (Keine doppelten Punkte „..“; vor „…“ steht nach ganzem Wort ein Leerzeichen)
    applyRule(/([A-Za-zÄÖÜäöüß0-9])\.{2,}/g, '$1 …');
    applyRule(/\s*…+\s*\.?/g, ' … ');
    applyRule(/^ … /g, '… ');

    // 2. Leerzeichen- & Zeichensetzungs-Grundregeln
    applyRule(/[ \t]+/g, ' ');
    applyRule(/\s+([,.!?;:])/g, '$1');
    // Genau ein Leerzeichen nach Satzzeichen vor Buchstaben (Uhrzeiten wie 15:30 & Daten wie 7.12. bleiben erhalten)
    applyRule(/([,.!?;:…])(?=[A-Za-zÄÖÜäöüß])/g, '$1 ');
    applyRule(/,{2,}/g, ',');
    applyRule(/!{2,}/g, '!');
    applyRule(/\?{2,}/g, '?');
    applyRule(/\n{3,}/g, '\n\n');

    // 3. Häufige Rechtschreib- & Grammatikregeln
    for (const [rx, rep] of SPELLING_RULES) {
      applyRule(rx, (match) => {
        if (typeof rep === 'string' && rep.includes('$')) {
          return match.replace(rx, rep);
        }
        if (/^[A-ZÄÖÜ]/.test(rep)) {
          return rep;
        }
        return matchCase(match, rep);
      });
    }

    // 4. Doppelpunkt bei typischen Ankündigungen (+ Großschreibung des folgenden Satzanfangs)
    applyRule(
      /(^|\n)(wichtig|dringend|hinweis|achtung|zur info|zur information|betreff|ps)\s+([a-zäöüßA-ZÄÖÜ0-9])/gi,
      (_, start, label, nextChar) =>
        `${start}${label.charAt(0).toUpperCase() + label.slice(1)}: ${nextChar.toUpperCase()}`
    );

    // 5. das -> dass nach typischen Auslösern (+ Komma!)
    applyRule(
      /\b(hoffe|denke|glaube|meine|finde|weiß|wusste|merke|sehe|höre|freue mich|ärgere mich|bedauere|schade|gut|schön|toll|super|wichtig|klar|sicher|möglich|wahrscheinlich|vielen Dank(?:\s+im Voraus|\s+dafür|\s+nochmals)?|herzlichen Dank(?:\s+im Voraus|\s+dafür)?|tut mir leid|wünsche dir|wünsche Ihnen|sagte|schrieb|erwähnte|bitte beachte|bitte beachten Sie),?\s+das\s+(ich|du|er|sie|es|wir|ihr|Sie|man|alles|alle|nichts|kein|keine|mein|dein|Ihr|unser|der|die|das|ein|eine|heute|morgen|es)\b/gi,
      '$1, dass $2'
    );

    // 6. Automatische Satzgrenzen im Fließtext (wenn Sätze ohne Punkt/Fragezeichen aneinanderhängen)
    // 6a. Direkter Frageanfang mitten im Text ohne Konjunktion/Komma -> vorherigen Satz mit „.“ abschließen
    applyRule(
      /(?<![,.!?:;\n])\b(?!und\b|oder\b|aber\b|denn\b|weil\b|dass\b|ob\b|wenn\b|falls\b|obwohl\b|wie\b|wann\b|wo\b|wohin\b|warum\b|weshalb\b|was\b|wer\b|fragen\b|wissen\b|sagen\b|klären\b|sehen\b|prüfen\b|überlegen\b)([A-Za-zÄÖÜäöüß0-9]{2,})\s+(kannst du|können Sie|könntest du|könnten Sie|hast du|haben Sie|hättest du|hätten Sie|bist du|sind Sie|passt dir|passt es|passt das|geht es|würdest du|würden Sie|möchtest du|möchten Sie|sollen wir|wollen wir|wie geht es|wann passt|wann können|wann kannst|wann treffen|wo treffen)\b/gi,
      (_, prevWord, qStart) => `${prevWord}. ${qStart.charAt(0).toUpperCase() + qStart.slice(1)}`
    );

    // 6b. Komma vor eigenständiger direkter Frage -> durch Punkt ersetzen
    applyRule(
      /,\s+(kannst du|können Sie|könntest du|könnten Sie|hast du|haben Sie|hättest du|hätten Sie|bist du|sind Sie|passt dir|passt es|passt das|würdest du|würden Sie|möchtest du|möchten Sie|sollen wir|wollen wir|wie geht es|wann passt|wann können|wann kannst|wie lange|wie spät)\b/gi,
      (_, qStart) => `. ${qStart.charAt(0).toUpperCase() + qStart.slice(1)}`
    );

    // 6c. Neuer Hauptsatz mitten im Fließtext ohne Satzzeichen (typisch beim Diktieren!)
    applyRule(
      /(?<![,.!?:;\n])\b(?!und\b|oder\b|aber\b|denn\b|weil\b|dass\b|wenn\b|ob\b|da\b|damit\b|obwohl\b|bevor\b|nachdem\b|während\b|sobald\b|falls\b|sodass\b|wie\b|als\b|wo\b|wann\b|warum\b|was\b|wer\b|sorry\b|entschuldigung\b|bitte\b|ja\b|nein\b|klar\b|super\b|perfekt\b|genau\b|übrigens\b|hallo\b|hey\b|hi\b)([A-Za-zÄÖÜäöüß0-9]{2,})\s+(ich habe|ich bin|ich kann|ich könnte|ich möchte|ich will|ich werde|ich brauche|ich würde|ich freue mich|ich hoffe|ich melde mich|ich schaffe|ich komme|ich schicke|ich sende|ich wünsche|wir haben|wir können|wir müssen|wir sollten|wir brauchen|es wäre|es tut mir leid|das wäre|das passt|das hat|vielen Dank|herzlichen Dank|alles Gute|bitte gib|bitte geben Sie|bitte sag|bitte sagen Sie|bitte schick|bitte senden Sie|bitte melde|bitte melden Sie|über eine Rückmeldung|für Rückfragen)\b/gi,
      (_, prevWord, nextStart) => `${prevWord}. ${nextStart.charAt(0).toUpperCase() + nextStart.slice(1)}`
    );

    // 7. Kommasetzung (Duden)
    // 7a. Einleitende Wörter & Interjektionen am Satzanfang
    applyRule(
      /(^|[.!?\n]\s*)(ja|nein|klar|na klar|super|perfekt|genau|übrigens|ach ja|sorry|entschuldigung|entschuldige bitte|entschuldigen Sie bitte|entschuldige|entschuldigen Sie)\s+(?=[A-Za-zÄÖÜäöüß])/gi,
      '$1$2, '
    );

    // 7b. Indirekte Fragen (fragen/wissen/sagen/prüfen + wann/ob/wie/wo/warum)
    applyRule(
      /\b(fragen|frage|wissen|weiß|sagen|sag|schauen|prüfen|klären|sehen|überlegen|verstehen|mitteilen|erfahren)\s+(ob|wann|wie|wo|wohin|warum|weshalb|wieso|wer|was|welche|welcher|welches)\b/gi,
      '$1, $2'
    );

    // 7c. Nebensatz-Konjunktionen im Satzinneren
    applyRule(
      /([A-Za-zÄÖÜäöüß0-9])\s+(dass|weil|obwohl|obgleich|damit|sodass|so dass|bevor|nachdem|während|sobald|falls|weshalb|weswegen|wobei|wohingegen)\b/gi,
      (_, prev, conj) => {
        const cleanConj = conj.toLowerCase() === 'so dass' ? 'sodass' : conj.toLowerCase();
        return `${prev}, ${cleanConj}`;
      }
    );

    // „da“ als Begründung vor Personalpronomen
    applyRule(
      /([A-Za-zÄÖÜäöüß0-9])\s+(da)\s+(ich|du|er|sie|es|wir|ihr|Sie|man)\b/gi,
      '$1, $2 $3'
    );

    // Entgegensetzende & begründende Konjunktionen
    applyRule(
      /([A-Za-zÄÖÜäöüß0-9])\s+(aber|sondern|jedoch|allerdings|denn)\b/gi,
      '$1, $2'
    );

    // „wenn“ / „ob“ nach Verben/Nomen (nicht nach und/oder/als/wie)
    applyRule(
      /\b(?!und\b|oder\b|als\b|wie\b|auch\b|selbst\b|nur\b|noch\b)([A-Za-zÄÖÜäöüß]{3,})\s+(wenn|ob)\s+(ich|du|er|sie|es|wir|ihr|Sie|man|das|dies|hier|dort|alles)\b/gi,
      '$1, $2 $3'
    );

    // Erweiterter Infinitiv mit „um ... zu“, „ohne ... zu“, „anstatt ... zu“, „statt ... zu“
    // (inkl. trennbarer Verben wie „abzuschließen“, „mitzuteilen“, „weiterzugeben“)
    applyRule(
      /([A-Za-zÄÖÜäöüß0-9])\s+(um|ohne|anstatt|statt)\s+([^,.!?;\n]{2,65}?(?:\bzu\s+[a-zäöüß]{3,}|[a-zäöüß]{2,}zu[a-zäöüß]{3,}))/gi,
      '$1, $2 $3'
    );

    // Komma vor Frage-Anhängsel am Satzende („..., oder?“ / „..., nicht wahr?“)
    applyRule(
      /([A-Za-zÄÖÜäöüß0-9])\s+(oder|nicht wahr|stimmt’s|stimmt's)\s*([?!.]*)\s*(?=$|\n)/gi,
      '$1, $2$3'
    );

    // Eindeutige Relativsätze („alles, was“, „nichts, was“, „etwas, das“, „welche/welcher/welches/denen/deren/dessen“)
    applyRule(/\b(alles|etwas|nichts)\s+(was|das)\b/gi, '$1, $2');
    applyRule(
      /([A-Za-zÄÖÜäöüß0-9])\s+(welcher|welche|welches|welchen|welchem|denen|deren|dessen)\b/gi,
      '$1, $2'
    );

    // Datumsangaben mit Wochentag: „Montag, den 7. Dezember“ / „Montag, 7. Dezember“
    applyRule(
      /\b(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)\s+(den\s+\d{1,2}\.|\d{1,2}\.)/gi,
      '$1, $2'
    );

    // 8. Substantive automatisch großschreiben (mit Schutz gegen Verben wie „ich wünsche“, „kurz fragen“)
    const nounRegex = new RegExp(`\\b(${COMMON_NOUNS.join('|')})\\b`, 'gi');
    applyRule(nounRegex, (m, word, offset, full) => {
      const lower = m.toLowerCase();
      const before = full.slice(Math.max(0, offset - 22), offset).toLowerCase();

      if (lower === 'morgen') {
        if (/\b(heute|guten|am|den|einem|einen)\s+$/.test(before)) {
          return 'Morgen';
        }
        return m;
      }
      if (lower === 'bitte') {
        if (/\b(eine|die|meine|deine|ihre|diese|kurze)\s+$/.test(before)) {
          return 'Bitte';
        }
        return m;
      }
      if (lower === 'recht') {
        if (/\b(das|ein|mein|dein|ihr)\s+$/.test(before)) {
          return 'Recht';
        }
        return m;
      }
      if (lower === 'dank') {
        if (/\b(vielen|herzlichen|besten|großen|tausend|der|ein)\s+$/.test(before)) {
          return 'Dank';
        }
        return m;
      }
      // Wörter, die sowohl Substantiv als auch Verb sein können -> nur nach Artikel/Zahlwort/Adjektiv groß!
      if (
        lower === 'fragen' ||
        lower === 'frage' ||
        lower === 'wünsche' ||
        lower === 'grüße' ||
        lower === 'liebe' ||
        lower === 'sorge' ||
        lower === 'suche' ||
        lower === 'stelle' ||
        lower === 'essen' ||
        lower === 'treffen' ||
        lower === 'leben' ||
        lower === 'wissen'
      ) {
        if (
          /\b(der|die|das|den|dem|des|ein|eine|einen|einem|einer|mein|meine|dein|deine|ihr|ihre|unser|unsere|kein|keine|viele|alle|einige|zwei|drei|kurze|gute|beste|liebe|herzliche|freundliche|zum|zur|beim|auf der|nach dem|vor dem|bei)\s+$/.test(
            before
          )
        ) {
          return lower.charAt(0).toUpperCase() + lower.slice(1);
        }
        return m;
      }
      const capitalized = lower.charAt(0).toUpperCase() + lower.slice(1);
      return m === capitalized ? m : capitalized;
    });

    // Substantiv-Endungen (-ung, -heit, -keit, -schaft, -tion, -tät, -ment, -nis) nach Artikeln/Präpositionen
    applyRule(
      /\b(der|die|das|den|dem|des|ein|eine|einen|einem|einer|mein|meine|dein|deine|Ihr|Ihre|unser|unsere|kein|keine|diese|dieser|dieses|zur|zum|mit|für|bei|nach|vor|über)\s+([a-zäöüß]{3,}(?:ung|ungen|heit|heiten|keit|keiten|schaft|schaften|tion|tionen|tät|täten|ment|mente|nis|nisse))\b/g,
      (_, art, noun) => `${art} ${noun.charAt(0).toUpperCase() + noun.slice(1)}`
    );

    // Spezielle Schreibweisen fixieren
    applyRule(/\bE-mail\b/g, 'E-Mail');
    applyRule(/\bE-mails\b/g, 'E-Mails');

    // Doppelte/fehlerhafte Zeichenkombinationen bereinigen
    applyRule(/,\s*,/g, ',');
    applyRule(/\.\s*,/g, '.');
    applyRule(/,\s*\./g, '.');
    applyRule(/\s+([,.!?;:])/g, '$1');
    applyRule(/[ \t]+/g, ' ');

    // 9. Satz-für-Satz-Prüfung: Großschreibung am Satzanfang & passendes Satzschlusszeichen (. ? ! …)
    const paragraphs = text.split('\n');
    const processedParagraphs = paragraphs.map((para) => {
      const trimmedPara = para.trim();
      if (!trimmedPara) return '';

      // In einzelne Sätze anhand bestehender Endzeichen (. ! ? …) aufteilen
      const tokens = trimmedPara.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [trimmedPara];
      const rebuilt = tokens.map((rawSeg) => {
        const seg = rawSeg.trim();
        if (!seg) return '';

        const endingMatch = seg.match(/([.!?…]+)$/);
        let bodyPart = endingMatch ? seg.slice(0, -endingMatch[1].length).trim() : seg;
        let existingEnd = endingMatch ? endingMatch[1] : '';

        // Erstes Wort am Satzanfang großschreiben
        bodyPart = bodyPart.replace(/^([a-zäöüß])/, (ch) => ch.toUpperCase());

        if (!existingEnd) {
          const suggested = classifySentenceEnding(bodyPart, tones);
          if (suggested) {
            existingEnd = suggested;
            corrections += 1;
          }
        } else if (existingEnd === '.') {
          // Prüfen, ob ein fälschlicher Punkt am Ende einer direkten Frage oder eines Ausrufs steht
          const suggested = classifySentenceEnding(bodyPart, tones);
          if (suggested === '?' || suggested === '!') {
            existingEnd = suggested;
            corrections += 1;
          }
        } else if (/\.{2,}/.test(existingEnd)) {
          existingEnd = ' …';
          corrections += 1;
        }

        if (existingEnd === '…' && /[A-Za-zÄÖÜäöüß0-9]$/.test(bodyPart)) {
          return `${bodyPart} …`;
        }
        return `${bodyPart}${existingEnd}`;
      });

      return rebuilt.filter(Boolean).join(' ');
    });

    text = processedParagraphs.join('\n').trim();

    return { text, corrections };
  }

  /**
   * Korrekte deutsche Anrede nach Duden & DIN 5008
   * (inkl. Komma bei „Guten Tag, Herr Müller,“ vs. kein Komma bei „Sehr geehrter Herr Müller,“)
   */
  function buildSalutation({ mode, formality, salutation, recipientName, tones, variant = 0 }) {
    const name = (recipientName || '').trim();
    const has = (t) => tones.includes(t);
    const isFormal = has('formell') || (has('professionell') && formality === 'sie');
    const isWarm = has('freundlich') || has('wertschatzend');
    const isCasual = has('locker') || has('humorvoll');

    if (salutation === 'damen-herren') {
      if (formality === 'sie') {
        if (isCasual && !has('formell')) {
          return variant % 2 === 0 ? 'Guten Tag zusammen,' : 'Hallo zusammen,';
        }
        return 'Sehr geehrte Damen und Herren,';
      } else {
        const options = isCasual
          ? ['Hallo zusammen,', 'Hey ihr Lieben,', 'Hi alle zusammen,']
          : ['Hallo zusammen,', 'Liebe alle,', 'Hallo miteinander,'];
        return options[variant % options.length];
      }
    }

    const isHerr = salutation === 'herr';
    const titleLabel = isHerr ? 'Herr' : 'Frau';
    const displayNameFormal = name ? `${titleLabel} ${name}` : `${titleLabel} [Name]`;

    if (formality === 'sie') {
      if (isFormal && !isCasual) {
        const formalPrefix = isHerr ? 'Sehr geehrter' : 'Sehr geehrte';
        const options =
          mode === 'email'
            ? [`${formalPrefix} ${displayNameFormal},`, `Guten Tag, ${displayNameFormal},`]
            : [`Guten Tag, ${displayNameFormal},`, `${formalPrefix} ${displayNameFormal},`];
        return options[variant % options.length];
      }
      if (isWarm || isCasual) {
        const options = [`Guten Tag, ${displayNameFormal},`, `Hallo ${displayNameFormal},`];
        return options[variant % options.length];
      }
      const prefix = isHerr ? 'Sehr geehrter' : 'Sehr geehrte';
      return `${prefix} ${displayNameFormal},`;
    } else {
      if (name) {
        if (isCasual && !has('formell')) {
          const options = [`Hey ${name},`, `Hi ${name},`, `Hallo ${name},`];
          return options[variant % options.length];
        }
        if (isWarm || mode === 'email') {
          const dear = isHerr ? 'Lieber' : 'Liebe';
          const options = [`Hallo ${name},`, `${dear} ${name},`, `Hi ${name},`];
          return options[variant % options.length];
        }
        return `Hallo ${name},`;
      } else {
        if (isWarm && mode === 'email') {
          const options = isHerr ? ['Hallo,', 'Lieber Freund,', 'Hi,'] : ['Hallo,', 'Liebe Freundin,', 'Hi,'];
          return options[variant % options.length];
        }
        const options = isCasual ? ['Hey,', 'Hi,', 'Hallo,'] : ['Hallo,', 'Hi,'];
        return options[variant % options.length];
      }
    }
  }

  /**
   * Bereinigt, passt Du/Sie an, wendet Tonalität und Rechtschreib-/Zeichensetzungsprüfung an
   */
  function polishBodyText(rawText, { formality, tones, autoProofread = true }) {
    let text = (rawText || '').trim();
    if (!text) return { text: '', corrections: 0 };

    const beforeAdapt = text;
    text = adaptFormality(text, formality);
    let corrections = text !== beforeAdapt ? 1 : 0;

    // Stilistische Anpassungen je nach Tonalität
    const has = (t) => tones.includes(t);
    if (has('formell') || (has('professionell') && !has('locker'))) {
      text = text
        .replace(/\bsorry\b/gi, () => (formality === 'sie' ? 'Entschuldigen Sie bitte' : 'Entschuldige bitte'))
        .replace(/\bhi\b/gi, (m) => matchCase(m, 'hallo'))
        .replace(/\bhey\b/gi, (m) => matchCase(m, 'hallo'))
        .replace(/\bvoll\b/gi, (m) => matchCase(m, 'sehr'))
        .replace(/\bmega\b/gi, (m) => matchCase(m, 'sehr'))
        .replace(/\bcool\b/gi, (m) => matchCase(m, 'erfreulich'))
        .replace(/\bok\b/gi, 'in Ordnung');
    } else if (has('locker')) {
      text = text
        .replace(/\bbezüglich\b/gi, (m) => matchCase(m, 'wegen'))
        .replace(/\bzukommen lassen\b/gi, 'schicken');
    }

    if (has('kurz')) {
      text = text
        .replace(/\b(eigentlich|sozusagen|halt eben|irgendwie|im Grunde genommen)\s+/gi, '')
        .replace(/\s{2,}/g, ' ');
    }

    if (autoProofread) {
      const checked = proofreadGerman(text, tones);
      text = checked.text;
      corrections += checked.corrections;
    } else {
      // Minimale Grundformatierung
      text = text.replace(/[ \t]+/g, ' ').trim();
      text = text.replace(/(^\s*|[.!?]\s+|\n\s*)([a-zäöüß])/g, (_, prefix, ch) => prefix + ch.toUpperCase());
      if (!/[.!?]$/.test(text)) text += '.';
    }

    return { text, corrections };
  }

  /**
   * Kleinschreibung am Anfang der ersten Zeile nach Anredekomma (Duden / DIN 5008)
   */
  function formatFirstWordAfterComma(paragraph) {
    if (!paragraph) return paragraph;
    return paragraph.replace(/^([A-ZÄÖÜ][a-zäöüß]+)\b/, (word) => {
      // Höflichkeitspronomen bleiben immer groß
      if (/^(Sie|Ihnen|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihres)$/.test(word)) {
        return word;
      }
      if (LOWERCASE_AFTER_SALUTATION_WORDS.has(word.toLowerCase())) {
        return word.charAt(0).toLowerCase() + word.slice(1);
      }
      return word;
    });
  }

  function buildOpening({ mode, formality, tones, variant }) {
    const has = (t) => tones.includes(t);

    if (has('kurz') && !has('dringend')) {
      return '';
    }

    if (has('dringend')) {
      const optsSie = [
        'ich melde mich mit einer wichtigen und zeitkritischen Angelegenheit bei Ihnen.',
        'es geht um ein dringendes Anliegen, bei dem ich kurz Ihre Unterstützung benötige.'
      ];
      const optsDu = [
        'ich melde mich kurz wegen einer wirklich wichtigen Sache bei dir.',
        'ich bräuchte kurz und zeitnah deine Rückmeldung zu einem wichtigen Punkt.'
      ];
      return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
    }

    if (mode === 'message' && !has('formell') && !has('wertschatzend')) {
      if (has('humorvoll')) {
        return formality === 'sie'
          ? 'ich hoffe, Ihr Tag verläuft bisher deutlich entspannter als mein Kaffeeverbrauch.'
          : 'ich hoffe, dein Tag läuft super und der Kaffee wirkt schon!';
      }
      if (has('freundlich') && variant % 2 === 1) {
        return formality === 'sie' ? 'ich hoffe, es geht Ihnen gut!' : 'ich hoffe, dir geht es gut!';
      }
      return '';
    }

    if (has('wertschatzend')) {
      const optsSie = [
        'ich hoffe, es geht Ihnen gut und Sie haben eine angenehme Woche.',
        'vielen Dank vorab für Ihre wertvolle Zeit und Ihre Mühe.'
      ];
      const optsDu = [
        'ich hoffe, es geht dir richtig gut!',
        'erst einmal vielen Dank, dass du dir kurz Zeit nimmst.'
      ];
      return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
    }

    if (has('humorvoll')) {
      const optsSie = [
        'ich hoffe, diese Nachricht erreicht Sie bei bester Laune und mit noch warmem Kaffee.',
        'eine kurze Unterbrechung aus der digitalen Poststelle – ich hoffe, Sie haben einen angenehmen Tag!'
      ];
      const optsDu = [
        'ich hoffe, du hast heute schon mindestens einmal gelacht!',
        'ein kurzes Lebenszeichen von mir – ich hoffe, bei dir läuft alles rund!'
      ];
      return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
    }

    if (mode === 'email') {
      if (has('formell')) {
        const optsSie = [
          'ich hoffe, diese Nachricht erreicht Sie wohlbehalten.',
          'vielen Dank vorab für Ihre Aufmerksamkeit.'
        ];
        const optsDu = [
          'ich hoffe, es geht dir gut.',
          'ich möchte mich heute mit einem kurzen Anliegen an dich wenden.'
        ];
        return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
      }
      if (has('freundlich')) {
        const optsSie = [
          'ich hoffe, Sie haben eine angenehme Woche.',
          'ich hoffe, es geht Ihnen gut!'
        ];
        const optsDu = [
          'ich hoffe, dir geht es gut!',
          'ich hoffe, du hast eine tolle Woche!'
        ];
        return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
      }
    }

    return '';
  }

  function buildClosingLine({ mode, formality, tones, variant }) {
    const has = (t) => tones.includes(t);

    if (has('kurz') && mode === 'message' && !has('ueberzeugend') && !has('dringend')) {
      return '';
    }

    if (has('dringend')) {
      const optsSie = [
        'Für eine zeitnahe Rückmeldung bin ich Ihnen sehr dankbar.',
        'Bitte geben Sie mir so bald wie möglich kurz Bescheid.'
      ];
      const optsDu = [
        'Sag mir bitte so schnell wie möglich kurz Bescheid.',
        'Es wäre super, wenn du dich zeitnah kurz melden könntest!'
      ];
      return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
    }

    if (has('ueberzeugend')) {
      const optsSie = [
        'Lassen Sie uns das gerne direkt angehen – ich freue mich auf Ihre Rückmeldung, damit wir den nächsten Schritt festlegen können.',
        'Ich bin überzeugt, dass wir hier gemeinsam eine hervorragende Lösung finden. Wann passt es Ihnen am besten?'
      ];
      const optsDu = [
        'Lass uns das am besten direkt festmachen – gib mir einfach kurz Bescheid, wie es für dich passt!',
        'Ich bin sicher, dass das richtig gut wird. Sag mir gerne kurz, wann wir starten können!'
      ];
      return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
    }

    if (has('wertschatzend')) {
      const optsSie = [
        'Herzlichen Dank für Ihre Unterstützung und Ihr Verständnis.',
        'Ich weiß Ihre Hilfe wirklich sehr zu schätzen und freue mich auf Ihre Antwort.'
      ];
      const optsDu = [
        'Danke dir schon jetzt von Herzen für deine Unterstützung!',
        'Ich schätze deine Hilfe wirklich sehr – melde dich einfach, sobald es bei dir passt.'
      ];
      return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
    }

    if (has('humorvoll')) {
      const optsSie = [
        'Ich freue mich auf Ihre Rückmeldung und wünsche Ihnen noch einen rundum entspannten Tag!',
        'Vielen Dank im Voraus und weiterhin starke Nerven für den Rest der Woche!'
      ];
      const optsDu = [
        'Melde dich einfach, sobald du kurz Luft hast – bis ganz bald!',
        'Ich freue mich auf deine Antwort und wünsche dir noch einen grandiosen Tag!'
      ];
      return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
    }

    if (mode === 'email') {
      if (has('formell') || has('professionell')) {
        const optsSie = [
          'Für Rückfragen stehe ich Ihnen jederzeit gerne zur Verfügung.',
          'Über eine kurze Rückmeldung freue ich mich sehr.'
        ];
        const optsDu = [
          'Bei Fragen melde dich jederzeit gerne bei mir.',
          'Ich freue mich auf deine Rückmeldung.'
        ];
        return (formality === 'sie' ? optsSie : optsDu)[variant % 2];
      }
      if (has('freundlich')) {
        return formality === 'sie'
          ? 'Ich freue mich schon auf Ihre Rückmeldung!'
          : 'Ich freue mich auf deine Antwort!';
      }
    }

    return '';
  }

  /**
   * Grußformel (im Deutschen nach Duden OHNE Komma nach „Mit freundlichen Grüßen“)
   */
  function buildSignOff({ mode, formality, tones, senderName, variant }) {
    const has = (t) => tones.includes(t);
    const name = (senderName || '').trim();

    if (mode === 'message' && has('kurz') && !has('formell')) {
      return name ? `Liebe Grüße\n${name}` : '';
    }

    let formula = '';
    if (formality === 'sie') {
      if (has('formell')) {
        formula = ['Mit freundlichen Grüßen', 'Mit besten Grüßen'][variant % 2];
      } else if (has('wertschatzend') || has('freundlich')) {
        formula = ['Herzliche Grüße', 'Freundliche Grüße', 'Beste Grüße'][variant % 3];
      } else if (has('locker')) {
        formula = ['Viele Grüße', 'Beste Grüße'][variant % 2];
      } else {
        formula = ['Mit freundlichen Grüßen', 'Beste Grüße'][variant % 2];
      }
    } else {
      if (has('formell') || has('professionell')) {
        formula = ['Viele Grüße', 'Beste Grüße'][variant % 2];
      } else if (has('wertschatzend')) {
        formula = ['Herzliche Grüße', 'Alles Liebe', 'Liebe Grüße'][variant % 3];
      } else if (has('locker') || has('humorvoll')) {
        formula = ['Liebe Grüße', 'Bis bald', 'Viele Grüße'][variant % 3];
      } else {
        formula = ['Liebe Grüße', 'Viele Grüße'][variant % 2];
      }
    }

    if (mode === 'message' && !name && (has('locker') || has('kurz'))) {
      return `${formula}!`;
    }

    return name ? `${formula}\n${name}` : formula;
  }

  function pickFittingEmojis(rawText, tones, mode) {
    const picked = [];
    const addUnique = (e) => {
      if (e && !picked.includes(e)) picked.push(e);
    };

    for (const entry of CONTEXT_EMOJIS) {
      if (entry.regex.test(rawText)) {
        addUnique(entry.emojis[0]);
      }
      if (picked.length >= 3) break;
    }

    for (const tone of tones) {
      const list = TONE_EMOJIS[tone];
      if (list) addUnique(list[0]);
      if (picked.length >= 4) break;
    }

    if (picked.length === 0) {
      addUnique(mode === 'email' ? '✨' : '😊');
    }

    return picked;
  }

  function suggestSubject(rawText, tones) {
    const clean = (rawText || '').trim();
    const isUrgent = tones.includes('dringend');
    const prefix = isUrgent ? 'Wichtig: ' : '';

    if (!clean) return `${prefix}Kurze Nachricht`;

    if (/\b(termin|treffen|meeting|gespräch)\b/i.test(clean)) return `${prefix}Terminvorschlag & Abstimmung`;
    if (/\b(danke|dankeschön|vielen dank)\b/i.test(clean)) return `${prefix}Herzlichen Dank`;
    if (/\b(geburtstag|glückwunsch|gratuliere)\b/i.test(clean)) return 'Alles Gute zum Geburtstag!';
    if (/\b(verschieben|absage|verspät|leider nicht)\b/i.test(clean)) return `${prefix}Kurze Terminänderung`;
    if (/\b(angebot|anfrage|konditionen|preis)\b/i.test(clean)) return `${prefix}Anfrage zu Ihrem Angebot`;
    if (/\b(unterlagen|anhang|dokument|freigabe)\b/i.test(clean)) return `${prefix}Unterlagen & kurze Rückmeldung`;
    if (/\b(frage|rückfrage)\b/i.test(clean)) return `${prefix}Kurze Rückfrage`;

    const checked = proofreadGerman(clean).text;
    const words = checked.replace(/[^\wäöüÄÖÜß\s-]/g, '').split(/\s+/).filter(Boolean).slice(0, 5);
    if (words.length > 0) {
      const snippet = words.join(' ');
      return `${prefix}${snippet.charAt(0).toUpperCase() + snippet.slice(1)}`;
    }
    return `${prefix}Kurze Rückmeldung`;
  }

  function generateLocal(options) {
    const {
      mode = 'message',
      formality = 'du',
      salutation = 'herr',
      recipientName = '',
      senderName = '',
      rawText = '',
      tones = ['freundlich'],
      includeEmojis = false,
      autoProofread = true,
      customSubject = '',
      variant = 0
    } = options;

    const activeTones = tones.length > 0 ? tones : ['freundlich'];
    const greeting = buildSalutation({ mode, formality, salutation, recipientName, tones: activeTones, variant });
    const polished = polishBodyText(rawText, { formality, tones: activeTones, autoProofread });
    const body = polished.text;
    const subject = (customSubject || '').trim() || suggestSubject(rawText, activeTones);

    if (!body) {
      return {
        subject,
        salutation: greeting,
        text: '',
        corrections: 0,
        previewEmojis: pickFittingEmojis('', activeTones, mode)
      };
    }

    const opening = buildOpening({ mode, formality, tones: activeTones, variant });
    const closingLine = buildClosingLine({ mode, formality, tones: activeTones, variant });
    const signOff = buildSignOff({ mode, formality, tones: activeTones, senderName, variant });
    const emojis = pickFittingEmojis(rawText, activeTones, mode);

    const has = (t) => activeTones.includes(t);
    const isVeryFormal = has('formell') && mode === 'email';

    let finalGreeting = greeting;
    let finalBody = body;
    let finalClosing = closingLine;
    let finalSignOff = signOff;

    if (includeEmojis && emojis.length > 0) {
      const bodyEmoji = emojis[0];
      const primaryTone = activeTones.find((t) => TONE_EMOJIS[t]) || 'freundlich';
      const closingEmoji = (TONE_EMOJIS[primaryTone] && TONE_EMOJIS[primaryTone][0]) || '✨';

      if (mode === 'message') {
        if (!isVeryFormal) {
          finalGreeting = `${greeting.replace(/,$/, '')} ${has('locker') || has('freundlich') ? '👋' : bodyEmoji},`;
        }
        finalBody = `${finalBody} ${bodyEmoji}`;
        if (finalClosing) {
          finalClosing = `${finalClosing} ${closingEmoji}`;
        } else if (finalSignOff) {
          const lines = finalSignOff.split('\n');
          lines[0] = `${lines[0]} ${closingEmoji}`;
          finalSignOff = lines.join('\n');
        }
      } else {
        finalBody = `${finalBody} ${bodyEmoji}`;
        if (finalClosing && !isVeryFormal) {
          finalClosing = `${finalClosing} ${closingEmoji}`;
        } else if (finalSignOff && !isVeryFormal) {
          const lines = finalSignOff.split('\n');
          lines[0] = `${lines[0]} ${closingEmoji}`;
          finalSignOff = lines.join('\n');
        }
      }
    }

    let assembled = '';
    if (mode === 'message') {
      const parts = [];
      if (opening) {
        const capOpening = opening.charAt(0).toUpperCase() + opening.slice(1);
        parts.push(`${finalGreeting}\n${capOpening}`);
      } else {
        parts.push(finalGreeting);
      }
      parts.push(finalBody);
      if (finalClosing) parts.push(finalClosing);
      if (finalSignOff) parts.push(finalSignOff);
      assembled = parts.join('\n\n');
    } else {
      // Korrekte deutsche E-Mail-Struktur nach Duden / DIN 5008
      const paragraphs = [finalGreeting];
      if (opening) {
        paragraphs.push(formatFirstWordAfterComma(opening));
        paragraphs.push(finalBody);
      } else {
        paragraphs.push(formatFirstWordAfterComma(finalBody));
      }
      if (finalClosing) paragraphs.push(finalClosing);
      if (finalSignOff) paragraphs.push(finalSignOff);
      assembled = paragraphs.join('\n\n');
    }

    return {
      subject: includeEmojis && !isVeryFormal && has('dringend') ? `⏰ ${subject}` : subject,
      salutation: greeting,
      text: assembled,
      corrections: polished.corrections,
      previewEmojis: emojis
    };
  }

  /**
   * Optionale Gemini-API-Formulierung mit strikten Duden-Vorgaben
   */
  async function generateWithGemini(options, apiKey) {
    const toneLabels = (options.tones || ['freundlich'])
      .map((id) => TONES.find((t) => t.id === id)?.label || id)
      .join(', ');

    const salutationMap = {
      herr: 'Herr',
      frau: 'Frau',
      'damen-herren': 'Damen und Herren'
    };

    const prompt = [
      'Du bist ein erstklassiger deutschsprachiger Schreibassistent im Stil von Apple Writing Tools.',
      `Erstelle genau eine fertig formulierte ${options.mode === 'email' ? 'E-Mail' : 'Kurznachricht (iMessage/Chat)'} auf Deutsch.`,
      'WICHTIG: Achte zwingend auf fehlerfreie deutsche Rechtschreibung (aktueller Duden), einwandfreie Grammatik, korrekte Groß- und Kleinschreibung sowie exakte Zeichensetzung (Kommasetzung bei Nebensätzen, Infinitivgruppen, Anreden; nach Anredekomma in E-Mails Kleinschreibung des ersten Wortes sofern kein Substantiv/Sie; kein Komma nach der Grußformel).',
      `Anredeform: ${options.formality === 'sie' ? 'Sie (förmlich, Pronomen Sie/Ihr/Ihnen groß)' : 'Du (persönlich, Pronomen du/dir/dein im Satzinneren klein)'}.`,
      `Empfänger-Anrede: ${salutationMap[options.salutation] || 'Herr'}${options.recipientName ? ' ' + options.recipientName : ''}.`,
      options.senderName ? `Absendername: ${options.senderName}.` : 'Kein Absendername vorgegeben.',
      `Gewünschte Tonalitäten (kombiniere alle harmonisch): ${toneLabels}.`,
      options.includeEmojis
        ? 'Füge passende, geschmackvolle Emojis an geeigneten Stellen ein.'
        : 'Verwende KEINE Emojis.',
      options.mode === 'email'
        ? 'Gib die Antwort als JSON zurück: {"subject": "Passender Betreff", "text": "Vollständiger E-Mail-Text mit Anrede und Grußformel"}'
        : 'Gib die Antwort als JSON zurück: {"subject": "", "text": "Vollständiger Nachrichtentext"}',
      '',
      `Ausgangstext / Stichpunkte des Nutzers (korrigiere alle Rechtschreib-, Grammatik- und Zeichensetzungsfehler):\n"""${options.rawText}"""`
    ].join('\n');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.5
        }
      })
    });

    if (!response.ok) {
      throw new Error(`Gemini API Fehler (${response.status})`);
    }

    const data = await response.json();
    const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const parsed = JSON.parse(rawJson);
    const localMeta = generateLocal(options);

    return {
      subject: (options.customSubject || '').trim() || parsed.subject || localMeta.subject,
      salutation: localMeta.salutation,
      text: parsed.text || localMeta.text,
      corrections: localMeta.corrections,
      previewEmojis: localMeta.previewEmojis
    };
  }

  return {
    TONES,
    TEMPLATES,
    buildSalutation,
    proofreadGerman,
    generateLocal,
    generateWithGemini
  };
})();
