/* =========================================================
   textEngine.js — Deutsche Sprach-, Tonalitäts-, Du/Sie-,
   Rechtschreib-, Grammatik-, Zeichensetzungs- & Emoji-Engine
   (100 % Safari-/iOS-kompatibel, ohne RegExp-Lookbehinds,
    mit echtem Umlaut-Wortgrenzen-Schutz)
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

  const LANGUAGES = [
    { code: 'de', label: 'Deutsch', native: 'Original', flag: '🇩🇪', rtl: false },
    { code: 'en', label: 'Englisch', native: 'English', flag: '🇬🇧', rtl: false },
    { code: 'tr', label: 'Türkisch', native: 'Türkçe', flag: '🇹🇷', rtl: false },
    { code: 'fr', label: 'Französisch', native: 'Français', flag: '🇫🇷', rtl: false },
    { code: 'es', label: 'Spanisch', native: 'Español', flag: '🇪🇸', rtl: false },
    { code: 'it', label: 'Italienisch', native: 'Italiano', flag: '🇮🇹', rtl: false },
    { code: 'nl', label: 'Niederländisch', native: 'Nederlands', flag: '🇳🇱', rtl: false },
    { code: 'pl', label: 'Polnisch', native: 'Polski', flag: '🇵🇱', rtl: false },
    { code: 'pt', label: 'Portugiesisch', native: 'Português', flag: '🇵🇹', rtl: false },
    { code: 'ar', label: 'Arabisch', native: 'العربية', flag: '🇸🇦', rtl: true },
    { code: 'ru', label: 'Russisch', native: 'Русский', flag: '🇷🇺', rtl: false },
    { code: 'ja', label: 'Japanisch', native: '日本語', flag: '🇯🇵', rtl: false }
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
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(danke|dankeschön|vielen dank|dankbar|großartig|super|klasse)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['🙏', '😊'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(termin|treffen|meeting|kalender|uhr|dienstag|mittwoch|donnerstag|freitag|montag|woche|morgen)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['📅', '🗓️'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(geburtstag|glückwunsch|gratuliere|feier|feiern|jubiläum)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['🎉', '🎂', '🥳'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(kaffee|essen|mittagessen|abendessen|lunch|drink|pause)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['☕️', '🍽️'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(sorry|entschuldigung|entschuldige|leider|verzeihung|verspät|verschieben|krank)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['🙏', '😅'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(anhang|dokument|unterlagen|datei|pdf|bericht|angebot|vertrag)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['📎', '📄'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(projekt|arbeit|team|büro|präsentation|strategie|ziel)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['💼', '🚀'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(dringend|eilig|wichtig|deadline|frist|sofort|heute noch)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['⏰', '⚡️'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(urlaub|ferien|reise|sommer|sonne|wochenende)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['☀️', '🌴'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(anruf|telefon|telefonieren|call|sprechen)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['📞', '💬'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(idee|vorschlag|tipp|lösung|kreativ)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['💡', '✨'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(frage|rückfrage|unklar|wissen)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['❓', '💬'] },
    { regex: /(?:^|[^A-Za-zÄÖÜäöüß])(erfolg|geschafft|fertig|perfekt|toll|freue mich)(?=$|[^A-Za-zÄÖÜäöüß])/i, emojis: ['✨', '🎉'] }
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

  // Umlaut-sichere Wortgrenzen-Helfer (in JS behandelt \b Umlaute äöüß falsch!)
  const W_CHAR = 'A-Za-zÄÖÜäöüß';
  const NOT_W = `[^${W_CHAR}]`;

  function deWordRegex(pattern, flags = 'gi') {
    return new RegExp(`(^|${NOT_W})(${pattern})(?=$|${NOT_W})`, flags);
  }

  function replaceDeWord(text, pattern, replacer, flags = 'gi') {
    const rx = deWordRegex(pattern, flags);
    return text.replace(rx, (full, before, match) => {
      const rep = typeof replacer === 'function' ? replacer(match, before) : replacer;
      return before + rep;
    });
  }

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

  // Häufige deutsche Rechtschreib-, Tipp- und Grammatikkorrekturen (umlaut-sicher!)
  const SPELLING_PAIRS = [
    ['gramatik', 'Grammatik'],
    ['grammatikfehler', 'Grammatikfehler'],
    ['zeichensetzug', 'Zeichensetzung'],
    ['zeihensetzung', 'Zeichensetzung'],
    ['rechtschreibug', 'Rechtschreibung'],
    ['standart', 'Standard'],
    ['im vorraus', 'im Voraus'],
    ['vorraus', 'Voraus'],
    ['vorraussichtlich', 'voraussichtlich'],
    ['vorraussetzung', 'Voraussetzung'],
    ['garnicht', 'gar nicht'],
    ['aufjedenfall', 'auf jeden Fall'],
    ['auf jedenfall', 'auf jeden Fall'],
    ['aufkeinenfall', 'auf keinen Fall'],
    ['zum beispiel', 'zum Beispiel'],
    ['vielendank', 'vielen Dank'],
    ['herzlichendank', 'herzlichen Dank'],
    ['vielen dank', 'vielen Dank'],
    ['herzlichen dank', 'herzlichen Dank'],
    ['bischen', 'bisschen'],
    ['vieleicht', 'vielleicht'],
    ['viellecht', 'vielleicht'],
    ['warscheinlich', 'wahrscheinlich'],
    ['wahrscheindlich', 'wahrscheinlich'],
    ['eigendlich', 'eigentlich'],
    ['eigentich', 'eigentlich'],
    ['natuerlich', 'natürlich'],
    ['naechste', 'nächste'],
    ['naechsten', 'nächsten'],
    ['naechster', 'nächster'],
    ['rueckmeldung', 'Rückmeldung'],
    ['rueckfrage', 'Rückfrage'],
    ['rueckfragen', 'Rückfragen'],
    ['gruesse', 'Grüße'],
    ['gruss', 'Gruß'],
    ['spass', 'Spaß'],
    ['strase', 'Straße'],
    ['strasse', 'Straße'],
    ['gros', 'groß'],
    ['gross', 'groß'],
    ['grosse', 'große'],
    ['grossen', 'großen'],
    ['grosser', 'großer'],
    ['grosses', 'großes'],
    ['weiss', 'weiß'],
    ['weisst', 'weißt'],
    ['heisst', 'heißt'],
    ['schliessen', 'schließen'],
    ['muessen', 'müssen'],
    ['koennen', 'können'],
    ['koennte', 'könnte'],
    ['koennten', 'könnten'],
    ['koenntest', 'könntest'],
    ['moechte', 'möchte'],
    ['moechten', 'möchten'],
    ['moechtest', 'möchtest'],
    ['wuerde', 'würde'],
    ['wuerden', 'würden'],
    ['wuerdest', 'würdest'],
    ['haette', 'hätte'],
    ['haetten', 'hätten'],
    ['haettest', 'hättest'],
    ['fuer', 'für'],
    ['ueber', 'über'],
    ['puenktlich', 'pünktlich'],
    ['entschuldigng', 'Entschuldigung'],
    ['entschuldigug', 'Entschuldigung'],
    ['interressiere', 'interessiere'],
    ['interresse', 'Interesse'],
    ['seperat', 'separat'],
    ['agressiv', 'aggressiv'],
    ['packet', 'Paket'],
    ['reperatur', 'Reparatur'],
    ['reparieren', 'reparieren'],
    ['maschiene', 'Maschine'],
    ['email', 'E-Mail'],
    ['e-mail', 'E-Mail'],
    ['e mail', 'E-Mail'],
    ['e-mails', 'E-Mails'],
    ['emails', 'E-Mails'],
    ['whatsapp', 'WhatsApp'],
    ['imessage', 'iMessage'],
    ['zur zeit', 'zurzeit'],
    ['in kürze', 'in Kürze'],
    ['alles gute', 'alles Gute'],
    ['alles liebe', 'alles Liebe'],
    ['gute besserung', 'gute Besserung'],
    ['schönes wochenende', 'schönes Wochenende'],
    ['guten tag', 'Guten Tag'],
    ['guten morgen', 'Guten Morgen'],
    ['guten abend', 'Guten Abend'],
    ['mit freundlichen gruessen', 'Mit freundlichen Grüßen'],
    ['liebe gruesse', 'Liebe Grüße'],
    ['viele gruesse', 'Viele Grüße'],
    ['bescheid geben', 'Bescheid geben'],
    ['bescheid sagen', 'Bescheid sagen'],
    ['heute abend', 'heute Abend'],
    ['heute mittag', 'heute Mittag'],
    ['heute nachmittag', 'heute Nachmittag'],
    ['heute vormittag', 'heute Vormittag'],
    ['heute morgen', 'heute Morgen'],
    ['morgen abend', 'morgen Abend'],
    ['morgen mittag', 'morgen Mittag'],
    ['morgen nachmittag', 'morgen Nachmittag'],
    ['morgen vormittag', 'morgen Vormittag'],
    ['gestern abend', 'gestern Abend'],
    ['gestern nachmittag', 'gestern Nachmittag'],
    ['gestern vormittag', 'gestern Vormittag'],
    ['ein termin', 'einen Termin'],
    ['ein vorschlag', 'einen Vorschlag'],
    ['ein anruf', 'einen Anruf'],
    ['wegen dem angebot', 'wegen des Angebots'],
    ['wegen dem termin', 'wegen des Termins'],
    ['wegen dem projekt', 'wegen des Projekts'],
    ['wegen dem problem', 'wegen des Problems'],
    ['wegen dem wetter', 'wegen des Wetters'],
    ['wegen dem gespräch', 'wegen des Gesprächs'],
    ['wegen dem treffen', 'wegen des Treffens'],
    ['wegen dem vertrag', 'wegen des Vertrags'],
    ['mit ihnen', 'mit Ihnen'],
    ['bei ihnen', 'bei Ihnen'],
    ['von ihnen', 'von Ihnen'],
    ['zu ihnen', 'zu Ihnen'],
    ['für sie', 'für Sie']
  ];

  // Häufige deutsche Substantive (Großschreibung)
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

  // Wörter, die am E-Mail-Anfang nach Anredekomma kleingeschrieben werden (DIN 5008 / Duden)
  const LOWERCASE_AFTER_SALUTATION_WORDS = new Set([
    'ich', 'wir', 'es', 'vielen', 'herzlichen', 'besten', 'liebe', 'lieber', 'bitte', 'danke',
    'gerne', 'gern', 'leider', 'heute', 'morgen', 'gestern', 'hiermit', 'anbei', 'bezüglich',
    'für', 'mit', 'nach', 'vor', 'zu', 'zur', 'zum', 'über', 'wegen', 'auf', 'in', 'im', 'am',
    'um', 'bei', 'durch', 'seit', 'während', 'da', 'weil', 'obwohl', 'falls', 'wenn', 'sobald',
    'können', 'könnten', 'kannst', 'könntest', 'haben', 'hätten', 'hast', 'hättest', 'möchte',
    'möchten', 'würde', 'würden', 'darf', 'dürfen', 'soll', 'sollen', 'entschuldigen',
    'entschuldige', 'kurz', 'erst', 'nochmals', 'nochmal', 'schon', 'auch',
    'wie', 'wann', 'wo', 'was', 'wer', 'gibt', 'passt', 'geht', 'freut', 'lassen', 'lass',
    'vielleicht', 'wahrscheinlich', 'selbstverständlich', 'natürlich', 'zunächst',
    'abschließend', 'ergänzend', 'weiterhin', 'außerdem', 'darüber', 'dafür', 'dazu'
  ]);

  // Wörter, die vor einem potenziellen neuen Hauptsatz/Fragesatz NICHT mit Punkt getrennt werden dürfen
  const NON_SPLIT_PREV_WORDS = new Set([
    'und', 'oder', 'aber', 'denn', 'weil', 'dass', 'das', 'ob', 'wenn', 'falls', 'obwohl',
    'da', 'damit', 'bevor', 'nachdem', 'während', 'sobald', 'sodass', 'wie', 'als', 'wo',
    'wohin', 'woher', 'wann', 'warum', 'weshalb', 'wieso', 'was', 'wer', 'wen', 'wem',
    'fragen', 'frage', 'wissen', 'weiß', 'sagen', 'sag', 'klären', 'sehen', 'prüfen',
    'schauen', 'überlegen', 'sorry', 'entschuldigung', 'entschuldige', 'bitte', 'ja', 'nein',
    'klar', 'super', 'perfekt', 'genau', 'übrigens', 'hallo', 'hey', 'hi', 'nicht', 'nur',
    'auch', 'noch', 'schon', 'sehr', 'ganz', 'mal', 'eben', 'kurz', 'gerne', 'gern', 'leider'
  ]);

  /**
   * Schützt URLs, E-Mails, Daten (07.12.2026 / 7. Dezember), Uhrzeiten (14:30)
   * und Abkürzungen (z. B., Dr., ca., Nr., ...) vor der Satzzeichen-Segmentierung.
   */
  function protectSpecialTokens(text) {
    const tokens = [];
    const store = (val) => {
      const key = `§PROT${tokens.length}§`;
      tokens.push(val);
      return key;
    };

    let out = text;

    // 1. URLs & E-Mail-Adressen
    out = out.replace(/https?:\/\/[^\s]+/gi, (m) => store(m));
    out = out.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, (m) => store(m));

    // 2. Numerische Daten (07.12.2026, 7.12.)
    out = out.replace(/\b\d{1,2}\.\d{1,2}\.(?:\d{2,4})?/g, (m) => store(m));

    // 3. Uhrzeiten (14:30, 9:00)
    out = out.replace(/\b\d{1,2}:\d{2}\b/g, (m) => store(m));

    // 4. Abkürzungen mit Punkt (korrekte deutsche Groß-/Kleinschreibung: z. B., d. h., u. a., o. Ä., i. d. R.)
    const abbrMap = {
      'z.b.': 'z. B.',
      'd.h.': 'd. h.',
      'u.a.': 'u. a.',
      'o.ä.': 'o. Ä.',
      's.o.': 's. o.',
      'i.d.r.': 'i. d. R.'
    };
    out = out.replace(/(^|[^A-Za-zÄÖÜäöüß])(z\.\s*b\.|d\.\s*h\.|u\.\s*a\.|o\.\s*ä\.|s\.\s*o\.|i\.\s*d\.\s*r\.)(?=$|[^A-Za-zÄÖÜäöüß])/gi, (_, pre, abbr) => {
      const compact = abbr.toLowerCase().replace(/\s+/g, '');
      return pre + store(abbrMap[compact] || abbr);
    });

    out = out.replace(
      /(^|[^A-Za-zÄÖÜäöüß])(Dr\.|Prof\.|Hr\.|Fr\.|Str\.|Nr\.|Tel\.|ca\.|bzw\.|usw\.|etc\.|evtl\.|inkl\.|exkl\.|zzgl\.|ggf\.|Mio\.|Mrd\.|Std\.|Min\.|Sek\.|Mo\.|Di\.|Mi\.|Do\.|Sa\.|So\.|Jan\.|Feb\.|Apr\.|Aug\.|Sept\.|Okt\.|Nov\.|Dez\.)(?=$|\s)/g,
      (_, pre, abbr) => pre + store(abbr)
    );

    // 5. Ordnungszahlen vor Monaten/Substantiven (7. Dezember, 1. Mai, 2. Platz)
    out = out.replace(
      /\b(\d{1,2}\.)\s+(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Platz|Mal|Stock|Etage|Halbjahr|Quartal|Woche|Tag|Stunde|Semester|Klasse)\b/gi,
      (_, num, noun) => `${store(num)} ${noun.charAt(0).toUpperCase() + noun.slice(1).toLowerCase()}`
    );

    return { text: out, tokens };
  }

  function restoreSpecialTokens(text, tokens) {
    return text.replace(/§PROT(\d+)§/g, (_, idx) => tokens[Number(idx)] ?? '');
  }

  /**
   * Intelligente Du <-> Sie Grammatik- & Pronomen-Anpassung (umlaut-sicher!)
   */
  function adaptFormality(rawText, formality) {
    const prot = protectSpecialTokens(rawText);
    let text = prot.text;

    if (formality === 'sie') {
      const phrasesToSie = [
        ['passt dir das', 'passt Ihnen das'],
        ['passt dir es', 'passt es Ihnen'],
        ['kannst du', 'können Sie'],
        ['könntest du', 'könnten Sie'],
        ['hast du', 'haben Sie'],
        ['hättest du', 'hätten Sie'],
        ['bist du', 'sind Sie'],
        ['warst du', 'waren Sie'],
        ['wärst du', 'wären Sie'],
        ['willst du', 'möchten Sie'],
        ['möchtest du', 'möchten Sie'],
        ['würdest du', 'würden Sie'],
        ['solltest du', 'sollten Sie'],
        ['darfst du', 'dürfen Sie'],
        ['musst du', 'müssen Sie'],
        ['wirst du', 'werden Sie'],
        ['macht dir', 'macht Ihnen'],
        ['passt dir', 'passt es Ihnen'],
        ['geht es dir', 'geht es Ihnen'],
        ['geht’s dir', 'geht es Ihnen'],
        ["geht's dir", 'geht es Ihnen'],
        ['freut dich', 'freut Sie'],
        ['schaffst du', 'schaffen Sie'],
        ['brauchst du', 'benötigen Sie'],
        ['weißt du', 'wissen Sie'],
        ['verstehst du', 'verstehen Sie'],
        ['kommst du', 'kommen Sie'],
        ['gehst du', 'gehen Sie'],
        ['siehst du', 'sehen Sie'],
        ['findest du', 'finden Sie'],
        ['denkst du', 'denken Sie'],
        ['meinst du', 'meinen Sie'],
        ['arbeitest du', 'arbeiten Sie'],
        ['entschuldige bitte', 'entschuldigen Sie bitte'],
        ['entschuldige', 'entschuldigen Sie'],
        ['melde dich', 'melden Sie sich'],
        ['meld dich', 'melden Sie sich'],
        ['sag mir', 'geben Sie mir'],
        ['gib mir', 'geben Sie mir'],
        ['schick mir', 'senden Sie mir'],
        ['schicke mir', 'senden Sie mir'],
        ['schreib mir', 'schreiben Sie mir'],
        ['schreibe mir', 'schreiben Sie mir'],
        ['ruf mich an', 'rufen Sie mich an'],
        ['lass uns', 'lassen Sie uns'],
        ['nimm dir', 'nehmen Sie sich'],
        ['mach dir', 'machen Sie sich'],
        ['bleib gesund', 'bleiben Sie gesund'],
        ['hab einen', 'haben Sie einen'],
        ['hab eine', 'haben Sie eine'],
        ['beachte', 'beachten Sie'],
        ['du kannst', 'Sie können'],
        ['du könntest', 'Sie könnten'],
        ['du hast', 'Sie haben'],
        ['du hättest', 'Sie hätten'],
        ['du bist', 'Sie sind'],
        ['du warst', 'Sie waren'],
        ['du wärst', 'Sie wären'],
        ['du willst', 'Sie möchten'],
        ['du möchtest', 'Sie möchten'],
        ['du brauchst', 'Sie benötigen'],
        ['du würdest', 'Sie würden'],
        ['du solltest', 'Sie sollten'],
        ['du darfst', 'Sie dürfen'],
        ['du musst', 'Sie müssen'],
        ['du wirst', 'Sie werden'],
        ['du weißt', 'Sie wissen'],
        ['du findest', 'Sie finden'],
        ['du denkst', 'Sie denken'],
        ['du kommst', 'Sie kommen'],
        ['du gehst', 'Sie gehen'],
        ['du siehst', 'Sie sehen'],
        ['mit dir', 'mit Ihnen'],
        ['für dich', 'für Sie'],
        ['bei dir', 'bei Ihnen'],
        ['von dir', 'von Ihnen'],
        ['zu dir', 'zu Ihnen'],
        ['an dich', 'an Sie']
      ];

      for (const [src, rep] of phrasesToSie) {
        text = replaceDeWord(text, src, (m) => {
          const firstUpper = m[0] === m[0].toUpperCase();
          return firstUpper ? rep.charAt(0).toUpperCase() + rep.slice(1) : rep;
        });
      }

      const pronounPairs = [
        ['deinem', 'Ihrem'],
        ['deinen', 'Ihren'],
        ['deiner', 'Ihrer'],
        ['deines', 'Ihres'],
        ['deine', 'Ihre'],
        ['dein', 'Ihr'],
        ['dir', 'Ihnen'],
        ['dich', 'Sie'],
        ['du', 'Sie']
      ];
      for (const [src, rep] of pronounPairs) {
        text = replaceDeWord(text, src, rep);
      }

      // Nebensatz-Verben in der 2. Pers. Singular an „Sie“ anpassen (z. B. „dass Sie mir hilfst“ -> „helfen“)
      const clauseVerbPairs = [
        ['hilfst', 'helfen'], ['schickst', 'schicken'], ['sendest', 'senden'],
        ['schreibst', 'schreiben'], ['machst', 'machen'], ['kommst', 'kommen'],
        ['gehst', 'gehen'], ['gibst', 'geben'], ['nimmst', 'nehmen'],
        ['brauchst', 'benötigen'], ['möchtest', 'möchten'], ['kannst', 'können'],
        ['könntest', 'könnten'], ['hast', 'haben'], ['hättest', 'hätten'],
        ['bist', 'sind'], ['wärst', 'wären'], ['wirst', 'werden'],
        ['würdest', 'würden'], ['weißt', 'wissen'], ['verstehst', 'verstehen'],
        ['antwortest', 'antworten'], ['meldest', 'melden'], ['erledigst', 'erledigen'],
        ['prüfst', 'prüfen'], ['schaust', 'schauen'], ['bleibst', 'bleiben'],
        ['findest', 'finden'], ['denkst', 'denken'], ['meinst', 'meinen'],
        ['arbeitest', 'arbeiten'], ['schaffst', 'schaffen']
      ];
      for (const [duVerb, sieVerb] of clauseVerbPairs) {
        const rx = new RegExp(`((?:^|${NOT_W})Sie(?=$|${NOT_W})[^,.!?\\n]{1,75}?${NOT_W})${duVerb}(?=$|${NOT_W})`, 'g');
        text = text.replace(rx, `$1${sieVerb}`);
      }
    } else {
      const phrasesToDu = [
        ['können Sie', 'kannst du'], ['Können Sie', 'Kannst du'],
        ['könnten Sie', 'könntest du'], ['Könnten Sie', 'Könntest du'],
        ['haben Sie', 'hast du'], ['Haben Sie', 'Hast du'],
        ['hätten Sie', 'hättest du'], ['Hätten Sie', 'Hättest du'],
        ['sind Sie', 'bist du'], ['Sind Sie', 'Bist du'],
        ['waren Sie', 'warst du'], ['Waren Sie', 'Warst du'],
        ['wären Sie', 'wärst du'], ['Wären Sie', 'Wärst du'],
        ['möchten Sie', 'möchtest du'], ['Möchten Sie', 'Möchtest du'],
        ['würden Sie', 'würdest du'], ['Würden Sie', 'Würdest du'],
        ['sollten Sie', 'solltest du'], ['Sollten Sie', 'Solltest du'],
        ['dürfen Sie', 'darfst du'], ['Dürfen Sie', 'Darfst du'],
        ['müssen Sie', 'musst du'], ['Müssen Sie', 'Musst du'],
        ['werden Sie', 'wirst du'], ['Werden Sie', 'Wirst du'],
        ['benötigen Sie', 'brauchst du'], ['Benötigen Sie', 'Brauchst du'],
        ['wissen Sie', 'weißt du'], ['Wissen Sie', 'Weißt du'],
        ['passt es Ihnen', 'passt es dir'], ['Passt es Ihnen', 'Passt es dir'],
        ['geht es Ihnen', 'geht es dir'], ['Geht es Ihnen', 'Geht es dir'],
        ['entschuldigen Sie bitte', 'entschuldige bitte'], ['Entschuldigen Sie bitte', 'Entschuldige bitte'],
        ['entschuldigen Sie', 'entschuldige'], ['Entschuldigen Sie', 'Entschuldige'],
        ['melden Sie sich', 'melde dich'], ['Melden Sie sich', 'Melde dich'],
        ['geben Sie mir', 'gib mir'], ['Geben Sie mir', 'Gib mir'],
        ['senden Sie mir', 'schick mir'], ['Senden Sie mir', 'Schick mir'],
        ['schreiben Sie mir', 'schreib mir'], ['Schreiben Sie mir', 'Schreib mir'],
        ['rufen Sie mich an', 'ruf mich an'], ['Rufen Sie mich an', 'Ruf mich an'],
        ['lassen Sie uns', 'lass uns'], ['Lassen Sie uns', 'Lass uns'],
        ['nehmen Sie sich', 'nimm dir'], ['Nehmen Sie sich', 'Nimm dir'],
        ['machen Sie sich', 'mach dir'], ['Machen Sie sich', 'Mach dir'],
        ['bleiben Sie gesund', 'bleib gesund'], ['Bleiben Sie gesund', 'Bleib gesund'],
        ['Sie können', 'du kannst'], ['Sie könnten', 'du könntest'],
        ['Sie haben', 'du hast'], ['Sie hätten', 'du hättest'],
        ['Sie sind', 'du bist'], ['Sie waren', 'du warst'],
        ['Sie möchten', 'du möchtest'], ['Sie benötigen', 'du brauchst'],
        ['Sie würden', 'du würdest'], ['Sie sollten', 'du solltest'],
        ['Sie dürfen', 'du darfst'], ['Sie müssen', 'du musst'],
        ['Sie werden', 'du wirst'],
        ['mit Ihnen', 'mit dir'], ['für Sie', 'für dich'],
        ['bei Ihnen', 'bei dir'], ['von Ihnen', 'von dir'],
        ['zu Ihnen', 'zu dir'], ['an Sie', 'an dich']
      ];

      for (const [src, rep] of phrasesToDu) {
        text = replaceDeWord(text, src, rep, 'g');
      }

      const pronounToDu = [
        ['Ihrem', 'deinem'], ['Ihren', 'deinen'], ['Ihrer', 'deiner'],
        ['Ihres', 'deines'], ['Ihre', 'deine'], ['Ihr', 'dein'], ['Ihnen', 'dir']
      ];
      for (const [src, rep] of pronounToDu) {
        text = replaceDeWord(text, src, rep, 'g');
      }
    }

    return restoreSpecialTokens(text, prot.tokens);
  }

  /**
   * Wandelt beim Diktieren gesprochene Satzzeichen in echte Satzzeichen um
   */
  function convertSpokenPunctuation(inputText) {
    let text = inputText;
    let count = 0;

    const run = (rx, rep) => {
      const next = text.replace(rx, rep);
      if (next !== text) {
        count += 1;
        text = next;
      }
    };

    run(/\s*(?:^|[^A-Za-zÄÖÜäöüß])neuer absatz(?=$|[^A-Za-zÄÖÜäöüß])\s*/gi, '\n\n');
    run(/\s*(?:^|[^A-Za-zÄÖÜäöüß])(?:neue zeile|zeilenumbruch)(?=$|[^A-Za-zÄÖÜäöüß])\s*/gi, '\n');
    run(/\s*(?:^|[^A-Za-zÄÖÜäöüß])(?:punkt punkt punkt|auslassungspunkte)(?=$|[^A-Za-zÄÖÜäöüß])/gi, ' …');
    run(/\s*(?:^|[^A-Za-zÄÖÜäöüß])fragezeichen(?=$|[^A-Za-zÄÖÜäöüß])/gi, '?');
    run(/\s*(?:^|[^A-Za-zÄÖÜäöüß])ausrufezeichen(?=$|[^A-Za-zÄÖÜäöüß])/gi, '!');
    run(/\s*(?:^|[^A-Za-zÄÖÜäöüß])doppelpunkt(?=$|[^A-Za-zÄÖÜäöüß])/gi, ':');
    run(/\s*(?:^|[^A-Za-zÄÖÜäöüß])(?:semikolon|strichpunkt)(?=$|[^A-Za-zÄÖÜäöüß])/gi, ';');
    run(/\s*(?:^|[^A-Za-zÄÖÜäöüß])komma(?=$|[^A-Za-zÄÖÜäöüß])/gi, ',');

    // „Punkt“ nur als Satzzeichen (nicht „der Punkt“, „ein Punkt“, „den Punkt“, „auf den Punkt“)
    const articleBeforePoint = new Set([
      'der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem',
      'dieser', 'diesen', 'diesem', 'wichtiger', 'wichtigen', 'guter', 'guten',
      'nächsten', 'letzten', 'ersten', 'zweiten', 'dritten', 'auf'
    ]);
    run(/([A-Za-zÄÖÜäöüß0-9]+)\s+punkt(?=\s|$)/gi, (full, prev) => {
      if (articleBeforePoint.has(prev.toLowerCase())) return full;
      return `${prev}.`;
    });

    return { text, count };
  }

  /**
   * Bestimmt das passende Satzschlusszeichen (. ? ! …) für einen einzelnen deutschen Satz
   */
  function classifySentenceEnding(sentence, tones = []) {
    const trimmed = sentence.trim();
    if (!trimmed) return '.';
    if (/…$/.test(trimmed)) return '';

    const isStrictlyFormal =
      tones.includes('formell') && !tones.includes('freundlich') && !tones.includes('locker');

    // Indirekte Fragen (z. B. „Ich wollte fragen, wann …“, „Ich weiß nicht, ob …“) -> Punkt!
    const startsWithIndirectLead =
      /^(ich|wir|er|sie|es|man)\s+(wollte|möchte|würde|frage|fragen|weiß|wüsste|schauen|prüfen|klären|sehen)\b/i.test(
        trimmed
      );

    // Direkter Frageanfang (W-Wort oder Verb am Satzanfang)
    const isDirectQuestionStart = new RegExp(
      `^(wann|wie|wo|wohin|woher|warum|weshalb|wieso|wer|wen|wem|was|welche|welcher|welches|wozu|worüber|womit|kannst|können|könntest|könnten|hast|haben|hättest|hätten|bist|sind|warst|waren|wärst|wären|passt|gehst|geht|würdest|würden|möchtest|möchten|willst|wollen|soll|sollen|darf|dürfen|musst|müssen|brauchst|benötigen|gibt es|ist es|kommst|kommen|schaffst|schaffen|weißt|wissen|kennst|kennen|findest|finden|meinst|meinen|denkst|denken|nimmst|nehmen|bringst|bringen|fährst|fahren|bleibst|bleiben)(?=$|${NOT_W})`,
      'i'
    ).test(trimmed);

    // Frage-Anhängsel am Satzende („..., oder?“, „..., nicht wahr?“, „..., bitte?“)
    const hasQuestionTag = /,?\s*(oder|nicht wahr|stimmt’s|stimmt's|gell|ne)\s*$/i.test(trimmed);

    if ((!startsWithIndirectLead && isDirectQuestionStart) || hasQuestionTag) {
      return '?';
    }

    // Klare Ausrufe, Glückwünsche & herzliche Wünsche -> „!“
    const isShortExclamationWord =
      /^(großartig|wunderbar|perfekt|super|klasse|fantastisch|toll)(?:\s+\S+){0,2}$/i.test(trimmed);

    const isExclamation =
      isShortExclamationWord ||
      /^(alles gute|alles liebe|herzlichen glückwunsch|herzliche glückwünsche|glückwunsch|gratuliere|frohe weihnachten|frohe ostern|frohes neues jahr|guten rutsch|schönes wochenende|schönen urlaub|gute besserung|viel erfolg|viel spaß|viel glück|danke dir|vielen dank|herzlichen dank|tausend dank)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(
        trimmed
      ) ||
      /(?:^|[^A-Za-zÄÖÜäöüß])(zum geburtstag|gute besserung|schönes wochenende|viel erfolg|viel spaß|freue mich riesig|freue mich sehr darauf)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(
        trimmed
      );

    if (isExclamation && !isStrictlyFormal) {
      return '!';
    }

    return '.';
  }

  /**
   * Komplett überarbeitete, Safari-/iOS-sichere deutsche Rechtschreib-,
   * Grammatik- und Zeichensetzungsprüfung (Duden-konform).
   * Gibt { text, corrections } zurück.
   */
  function proofreadGerman(inputText, tones = []) {
    if (!inputText || !inputText.trim()) return { text: '', corrections: 0 };

    let corrections = 0;

    // 1. Gesprochene Diktat-Satzzeichen zuerst umwandeln
    const spoken = convertSpokenPunctuation(inputText);
    let text = spoken.text;
    corrections += spoken.count;

    // 2. Spezielle Tokens (URLs, E-Mails, Daten, Uhrzeiten, Abkürzungen) schützen
    const protectedData = protectSpecialTokens(text);
    text = protectedData.text;

    const applyRule = (regex, replacement) => {
      const next = text.replace(regex, replacement);
      if (next !== text) {
        corrections += 1;
        text = next;
      }
    };

    // 3. Auslassungspunkte & Zeichen-Hygiene
    applyRule(/([A-Za-zÄÖÜäöüß0-9§])\.{2,}/g, '$1 …');
    applyRule(/\s*…+\s*\.?/g, ' … ');
    applyRule(/^ … /g, '… ');
    applyRule(/[ \t]+/g, ' ');
    applyRule(/\s+([,.!?;:])/g, '$1');
    applyRule(/([,.!?;:…])(?=[A-Za-zÄÖÜäöüß])/g, '$1 ');
    applyRule(/,{2,}/g, ',');
    applyRule(/!{2,}/g, '!');
    applyRule(/\?{2,}/g, '?');
    applyRule(/\n{3,}/g, '\n\n');

    // 4. Versehentliche doppelte Wörter entfernen (z. B. „gramatik Gramatik“ -> „gramatik“, außer „die die“, „der der“, „das das“?)
    applyRule(
      new RegExp(`(^|${NOT_W})([${W_CHAR}]{2,})\\s+\\2(?=$|${NOT_W})`, 'gi'),
      (full, pre, word) => {
        const lower = word.toLowerCase();
        if (lower === 'die' || lower === 'der' || lower === 'sie') return full;
        return pre + word;
      }
    );

    // 5. Rechtschreib- & feste Grammatik-Paare (umlaut-sicher!)
    for (const [src, rep] of SPELLING_PAIRS) {
      const next = replaceDeWord(text, src, (m) => {
        if (/^[A-ZÄÖÜ]/.test(rep)) return rep;
        return matchCase(m, rep);
      });
      if (next !== text) {
        corrections += 1;
        text = next;
      }
    }

    // „seid“ -> „seit“ vor Zeitangaben
    applyRule(
      deWordRegex(
        'seid\\s+(?:gestern|heute|letzter|letztem|einem|einer|zwei|drei|vier|fünf|vielen|einigen|langem|kurzem|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|wochen|tagen|monaten|jahren)'
      ),
      (_, pre, match) => pre + match.replace(/^seid/i, (w) => matchCase(w, 'seit'))
    );

    // Komparativ „wie“ -> „als“
    applyRule(
      deWordRegex('(besser|schneller|größer|kleiner|mehr|weniger|früher|später|länger|kürzer|wichtiger)\\s+wie'),
      (_, pre, match) => pre + match.replace(/\swie$/i, ' als')
    );

    // „ich/wir sende/schicke/... ihnen“ -> „Ihnen“
    applyRule(
      deWordRegex('(ich|wir)\\s+(sende|schicke|gebe|schreibe|danke|wünsche|gratuliere|teile|antworte|helfe)\\s+ihnen'),
      (_, pre, match) => pre + match.replace(/\sihnen$/i, ' Ihnen')
    );

    // „bisschen“ ohne vorangehendes „ein/einem/eines“ -> „ein bisschen“
    applyRule(
      new RegExp(`(^|${NOT_W})([${W_CHAR}]+)\\s+bisschen(?=$|${NOT_W})`, 'gi'),
      (full, pre, prev) => {
        if (/^(ein|einem|eines|kein|keinem)$/i.test(prev)) return full;
        return `${pre}${prev} ein bisschen`;
      }
    );

    // „weil“ + Hauptsatzstellung -> korrektes „denn“
    applyRule(
      deWordRegex(
        'weil\\s+(ich|du|er|sie|es|wir|ihr|Sie)\\s+(bin|bist|ist|sind|habe|hast|hat|haben|kann|kannst|können|muss|musst|müssen|möchte|möchtest|möchten|will|willst|wollen|werde|wirst|wird|werden|komme|kommst|kommt|kommen|brauche|brauchst|braucht|brauchen|warte|wartest|warten|gehe|gehst|gehen|mache|machst|machen|suche|suchst|suchen)'
      ),
      (_, pre, match) => pre + match.replace(/^weil/i, (w) => matchCase(w, 'denn'))
    );

    // 6. Doppelpunkt bei typischen Ankündigungen (+ Großschreibung danach)
    applyRule(
      /(^|\n)(wichtig|dringend|hinweis|achtung|zur info|zur information|betreff|ps)\s+([A-Za-zÄÖÜäöüß0-9])/gi,
      (_, start, label, nextChar) =>
        `${start}${label.charAt(0).toUpperCase() + label.slice(1)}: ${nextChar.toUpperCase()}`
    );

    // 7. Falschen Punkt vor Nebensatz-Konjunktionen reparieren (z. B. „können. weil“ -> „können, weil“)
    applyRule(
      new RegExp(
        `([${W_CHAR}0-9§])\\.\\s+(dass|weil|obwohl|obgleich|damit|sodass|bevor|nachdem|während|sobald|falls|weshalb|weswegen|wobei|aber|sondern|denn)(?=$|${NOT_W})`,
        'gi'
      ),
      (_, prev, conj) => `${prev}, ${conj.toLowerCase()}`
    );

    // 8. „das“ -> „, dass“ nach typischen Auslösern (Verben des Denkens, Hoffens, Sagens, Dankens)
    applyRule(
      new RegExp(
        `(^|${NOT_W})(hoffe|denke|glaube|meine|finde|weiß|wusste|merke|sehe|höre|sagen|sagte|schreiben|schrieb|erwähnte|freue mich|ärgere mich|bedauere|schade|gut|schön|toll|super|wichtig|klar|sicher|möglich|wahrscheinlich|vielen Dank(?:\\s+im Voraus|\\s+dafür|\\s+nochmals)?|herzlichen Dank(?:\\s+im Voraus|\\s+dafür)?|tut mir leid|wünsche dir|wünsche Ihnen|bitte beachte|bitte beachten Sie|das Problem|der Grund|die Nachricht),?\\s+das\\s+(ich|du|er|sie|es|wir|ihr|Sie|man|alles|alle|nichts|kein|keine|mein|meine|dein|deine|Ihr|Ihre|unser|unsere|sein|seine|ihr|ihre|der|die|das|ein|eine|heute|morgen)(?=$|${NOT_W})`,
        'gi'
      ),
      (_, pre, lead, subj) => `${pre}${lead}, dass ${subj}`
    );

    // 9. Automatische Satzgrenzen im Fließtext (ohne Lookbehinds!)
    // 9a. Direkter Frageanfang mitten im Text -> vorherigen Satz mit „.“ beenden
    applyRule(
      new RegExp(
        `(^|\\s)([${W_CHAR}0-9§]{2,})\\s+(kannst du|können Sie|könntest du|könnten Sie|hast du|haben Sie|hättest du|hätten Sie|bist du|sind Sie|passt dir|passt es|passt das|passt Ihnen|geht es|würdest du|würden Sie|möchtest du|möchten Sie|sollen wir|wollen wir|wie geht es|wann passt|wann können|wann kannst|wann treffen|wo treffen)(?=$|${NOT_W})`,
        'gi'
      ),
      (full, pre, prevWord, qStart) => {
        if (NON_SPLIT_PREV_WORDS.has(prevWord.toLowerCase())) return full;
        return `${pre}${prevWord}. ${qStart.charAt(0).toUpperCase() + qStart.slice(1)}`;
      }
    );

    // 9b. Komma vor eigenständiger direkter Frage -> durch Punkt ersetzen
    applyRule(
      new RegExp(
        `,\\s+(kannst du|können Sie|könntest du|könnten Sie|hast du|haben Sie|hättest du|hätten Sie|bist du|sind Sie|passt dir|passt es|passt das|passt Ihnen|würdest du|würden Sie|möchtest du|möchten Sie|sollen wir|wollen wir|wie geht es|wann passt|wann können|wann kannst|wie lange|wie spät)(?=$|${NOT_W})`,
        'gi'
      ),
      (_, qStart) => `. ${qStart.charAt(0).toUpperCase() + qStart.slice(1)}`
    );

    // 9c. Neuer Hauptsatz mitten im Fließtext ohne Satzzeichen (inkl. Zeitadverb + Verb-Inversion)
    applyRule(
      new RegExp(
        `(^|\\s)([${W_CHAR}0-9§]{2,})\\s+(ich habe|ich bin|ich kann|ich könnte|ich möchte|ich will|ich werde|ich brauche|ich würde|ich freue mich|ich hoffe|ich melde mich|ich schaffe|ich komme|ich schicke|ich sende|ich wünsche|ich wollte|wir haben|wir können|wir müssen|wir sollten|wir brauchen|wir sehen uns|wir treffen uns|es wäre|es tut mir leid|das wäre|das passt|das hat|vielen Dank|herzlichen Dank|danke dir|danke Ihnen|alles Gute|bitte gib|bitte geben Sie|bitte sag|bitte sagen Sie|bitte schick|bitte senden Sie|bitte melde|bitte melden Sie|über eine Rückmeldung|für Rückfragen|(?:seit gestern|seit heute|seit letzter Woche|heute Nachmittag|morgen früh|nächste Woche)\\s+(?:warte|bin|habe|komme|melde|schicke|sende|kann|muss|möchte|würde|gehen|treffen|haben)\\s+(?:ich|wir))(?=$|${NOT_W})`,
        'gi'
      ),
      (full, pre, prevWord, nextStart) => {
        if (NON_SPLIT_PREV_WORDS.has(prevWord.toLowerCase())) return full;
        return `${pre}${prevWord}. ${nextStart.charAt(0).toUpperCase() + nextStart.slice(1)}`;
      }
    );

    // 10. Deutsche Kommasetzung (Duden)
    // 10a. Vorangestellte Nebensätze („Wenn du Zeit hast, können wir …“, „Falls es klappt, melde ich mich …“)
    applyRule(
      new RegExp(
        `(^|[.!?\\n]\\s*)(wenn|falls|weil|da|obwohl|sobald|nachdem|bevor|während)\\s+([^,.!?\\n]{3,65}?)\\s+(kannst du|können Sie|können wir|kann ich|könnte ich|komme ich|kommen wir|melde ich|melden wir|melde dich|melden Sie|schicke ich|sende ich|schreibe ich|gebe ich|gib mir|geben Sie|sag mir|sagen Sie|lass uns|lassen Sie|wäre es|würde ich|würden wir|ist es|sind wir|bin ich|haben wir|habe ich|müssen wir|muss ich|möchte ich|freue ich|passt es|klappt es|gehen wir|treffen wir|sehen wir|starten wir|machen wir)(?=$|${NOT_W})`,
        'gi'
      ),
      (_, start, conj, subClause, mainVerb) => `${start}${conj} ${subClause}, ${mainVerb}`
    );

    // 10b. Einleitende Wörter & Interjektionen am Satzanfang (ohne „entschuldigen Sie, bitte“ zu zerreißen!)
    applyRule(
      /(^|[.!?\n]\s*)(ja|nein|klar|na klar|super|perfekt|genau|übrigens|ach ja|sorry|entschuldigung|entschuldige bitte|entschuldigen Sie bitte|entschuldige(?!\s+bitte)|entschuldigen Sie(?!\s+bitte))\s+(?=[A-Za-zÄÖÜäöüß])/gi,
      '$1$2, '
    );

    // 10c. Indirekte Fragen („fragen, wann/ob/wie/wo“, „wissen, ob/wann …“)
    applyRule(
      new RegExp(
        `(^|${NOT_W})(fragen|frage|wissen|weiß|sagen|sag|schauen|prüfen|klären|sehen|überlegen|verstehen|mitteilen|erfahren)\\s+(ob|wann|wie|wo|wohin|warum|weshalb|wieso|wer|was|welche|welcher|welches)(?=$|${NOT_W})`,
        'gi'
      ),
      '$1$2, $3'
    );

    // 10d. Nachgestellte Nebensatz-Konjunktionen im Satzinneren
    applyRule(
      new RegExp(
        `([${W_CHAR}0-9§])\\s+(dass|weil|obwohl|obgleich|damit|sodass|so dass|bevor|nachdem|während|sobald|falls|weshalb|weswegen|wobei|wohingegen)(?=$|${NOT_W})`,
        'gi'
      ),
      (_, prev, conj) => {
        const cleanConj = conj.toLowerCase() === 'so dass' ? 'sodass' : conj.toLowerCase();
        return `${prev}, ${cleanConj}`;
      }
    );

    // „da“ als Begründung vor Personalpronomen
    applyRule(
      new RegExp(`([${W_CHAR}0-9§])\\s+(da)\\s+(ich|du|er|sie|es|wir|ihr|Sie|man)(?=$|${NOT_W})`, 'gi'),
      '$1, $2 $3'
    );

    // Entgegensetzende & begründende Konjunktionen
    applyRule(
      new RegExp(`([${W_CHAR}0-9§])\\s+(aber|sondern|jedoch|allerdings|denn)(?=$|${NOT_W})`, 'gi'),
      '$1, $2'
    );

    // „wenn“ / „ob“ im Satzinneren nach Nomen/Verb (nicht nach und/oder/als/wie/auch)
    applyRule(
      new RegExp(
        `(^|\\s)([${W_CHAR}]{3,})\\s+(wenn|ob)\\s+(ich|du|er|sie|es|wir|ihr|Sie|man|das|dies|hier|dort|alles)(?=$|${NOT_W})`,
        'gi'
      ),
      (full, pre, prevWord, conj, nextWord) => {
        if (/^(und|oder|als|wie|auch|selbst|nur|noch|aber)$/i.test(prevWord)) return full;
        return `${pre}${prevWord}, ${conj} ${nextWord}`;
      }
    );

    // Erweiterter Infinitiv („um … zu …“, „ohne … zu …“, „anstatt … zu …“, „statt … zu …“, inkl. trennbarer Verben)
    applyRule(
      new RegExp(
        `([${W_CHAR}0-9§])\\s+(um|ohne|anstatt|statt)\\s+([^,.!?;\\n]{2,65}?(?:(?:^|${NOT_W})zu\\s+[a-zäöüß]{3,}|[a-zäöüß]{2,}zu[a-zäöüß]{3,}))`,
        'gi'
      ),
      '$1, $2 $3'
    );

    // Frage-Anhängsel & nachgestelltes „bitte“ am Satzende („..., oder?“, „..., bitte?“)
    applyRule(
      new RegExp(`([${W_CHAR}0-9§])\\s+(oder|nicht wahr|stimmt’s|stimmt's|bitte)\\s*([?!.]*)\\s*(?=$|\\n)`, 'gi'),
      (full, prev, tag, endPunct) => {
        if (tag.toLowerCase() === 'bitte' && /^(und|ja|nein)$/i.test(prev)) return full;
        return `${prev}, ${tag}${endPunct}`;
      }
    );

    // Relativsätze („alles, was“, „nichts, was“, „etwas, das“, „welche/denen/deren/dessen“)
    applyRule(deWordRegex('(alles|etwas|nichts)\\s+(was|das)'), (_, pre, match) => {
      const parts = match.split(/\s+/);
      return `${pre}${parts[0]}, ${parts[1]}`;
    });
    applyRule(
      new RegExp(`([${W_CHAR}0-9§])\\s+(welcher|welche|welches|welchen|welchem|denen|deren|dessen)(?=$|${NOT_W})`, 'gi'),
      '$1, $2'
    );

    // Datumsangaben mit Wochentag („Montag, 7. Dezember“ / „Montag, den 7. Dezember“)
    applyRule(
      new RegExp(`(^|${NOT_W})(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)\\s+(den\\s+(?:§PROT\\d+§|\\d{1,2}\\.)|§PROT\\d+§|\\d{1,2}\\.)`, 'gi'),
      '$1$2, $3'
    );

    // 11. Substantive automatisch großschreiben (umlaut-sicher + Verb-Schutz!)
    const nounSet = new Set(COMMON_NOUNS);
    const ambiguousVerbNouns = new Set([
      'fragen', 'frage', 'wünsche', 'grüße', 'liebe', 'sorge', 'suche', 'stelle',
      'essen', 'treffen', 'leben', 'wissen'
    ]);

    const nounScanRegex = new RegExp(`(^|${NOT_W})([${W_CHAR}]{3,})(?=$|${NOT_W})`, 'g');
    applyRule(nounScanRegex, (full, pre, word, offset) => {
      const lower = word.toLowerCase();
      if (!nounSet.has(lower)) return full;

      const before = text.slice(Math.max(0, offset - 24), offset + pre.length).toLowerCase();

      if (lower === 'morgen') {
        return /(?:^|[^a-zäöüß])(heute|guten|am|den|einem|einen)\s+$/.test(before) ? pre + 'Morgen' : full;
      }
      if (lower === 'bitte') {
        return /(?:^|[^a-zäöüß])(eine|die|meine|deine|ihre|diese|kurze)\s+$/.test(before) ? pre + 'Bitte' : full;
      }
      if (lower === 'recht') {
        return /(?:^|[^a-zäöüß])(das|ein|mein|dein|ihr)\s+$/.test(before) ? pre + 'Recht' : full;
      }
      if (lower === 'dank') {
        return /(?:^|[^a-zäöüß])(vielen|herzlichen|besten|großen|tausend|der|ein)\s+$/.test(before) ? pre + 'Dank' : full;
      }
      if (ambiguousVerbNouns.has(lower)) {
        const hasArticle = /(?:^|[^a-zäöüß])(der|die|das|den|dem|des|ein|eine|einen|einem|einer|mein|meine|dein|deine|ihr|ihre|unser|unsere|kein|keine|viele|alle|einige|zwei|drei|kurze|gute|beste|liebe|herzliche|freundliche|zum|zur|beim|auf der|nach dem|vor dem|bei)\s+$/.test(
          before
        );
        return hasArticle ? pre + lower.charAt(0).toUpperCase() + lower.slice(1) : full;
      }

      const cap = lower.charAt(0).toUpperCase() + lower.slice(1);
      return word === cap ? full : pre + cap;
    });

    // Substantiv-Endungen (-ung, -heit, -keit, -schaft, -tion, -tät, -ment, -nis) nach Artikeln/Präpositionen
    applyRule(
      new RegExp(
        `(^|${NOT_W})(der|die|das|den|dem|des|ein|eine|einen|einem|einer|mein|meine|dein|deine|Ihr|Ihre|unser|unsere|kein|keine|diese|dieser|dieses|zur|zum|mit|für|bei|nach|vor|über)\\s+([a-zäöüß]{3,}(?:ung|ungen|heit|heiten|keit|keiten|schaft|schaften|tion|tionen|tät|täten|ment|mente|nis|nisse))(?=$|${NOT_W})`,
        'g'
      ),
      (_, pre, art, noun) => `${pre}${art} ${noun.charAt(0).toUpperCase() + noun.slice(1)}`
    );

    // Doppelte/fehlerhafte Zeichenkombinationen bereinigen
    applyRule(/,\s*,/g, ',');
    applyRule(/\.\s*,/g, '.');
    applyRule(/,\s*\./g, '.');
    applyRule(/\s+([,.!?;:])/g, '$1');
    applyRule(/[ \t]+/g, ' ');

    // 12. Satz-für-Satz-Abschluss: Satzanfang groß & passendes Satzschlusszeichen (. ? ! …)
    const paragraphs = text.split('\n');
    const processedParagraphs = paragraphs.map((para) => {
      const trimmedPara = para.trim();
      if (!trimmedPara) return '';

      const segments = trimmedPara.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [trimmedPara];
      const rebuilt = segments.map((rawSeg) => {
        const seg = rawSeg.trim();
        if (!seg) return '';

        const endingMatch = seg.match(/([.!?…]+)$/);
        let bodyPart = endingMatch ? seg.slice(0, -endingMatch[1].length).trim() : seg;
        let existingEnd = endingMatch ? endingMatch[1] : '';

        // Erstes Zeichen am Satzanfang großschreiben
        bodyPart = bodyPart.replace(/^([a-zäöüß])/, (ch) => ch.toUpperCase());

        // Auch nach Doppelpunkt vor vollständigem Satz (mind. 2 Wörter) großschreiben
        bodyPart = bodyPart.replace(/:\s+([a-zäöüß])([a-zäöüß]+\s+[a-zäöüß]+)/, (_, first, rest) => `: ${first.toUpperCase()}${rest}`);

        if (!existingEnd) {
          const suggested = classifySentenceEnding(bodyPart, tones);
          if (suggested) {
            existingEnd = suggested;
            corrections += 1;
          }
        } else if (existingEnd === '.') {
          const suggested = classifySentenceEnding(bodyPart, tones);
          if (suggested === '?' || suggested === '!') {
            existingEnd = suggested;
            corrections += 1;
          }
        } else if (/\.{2,}/.test(existingEnd)) {
          existingEnd = ' …';
          corrections += 1;
        }

        if (existingEnd === '…' && /[A-Za-zÄÖÜäöüß0-9§]$/.test(bodyPart)) {
          return `${bodyPart} …`;
        }
        return `${bodyPart}${existingEnd}`;
      });

      return rebuilt.filter(Boolean).join(' ');
    });

    text = processedParagraphs.join('\n').trim();

    // 13. Geschützte Tokens (URLs, E-Mails, Daten, Uhrzeiten, Abkürzungen) wiederherstellen
    text = restoreSpecialTokens(text, protectedData.tokens);

    return { text, corrections };
  }

  /**
   * Korrekte deutsche Anrede nach Duden & DIN 5008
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
   * Formuliert den eigentlichen Inhaltstext aktiv in die gewählten Tonalitäten um
   * (funktioniert sofort lokal & offline, auch wenn mehrere Tonalitäten kombiniert sind)
   */
  function rewriteBodyByTone(inputText, { formality, tones, variant = 0 }) {
    let text = inputText;
    const has = (t) => tones.includes(t);
    const isSie = formality === 'sie';

    const applyPairs = (pairs) => {
      for (const [src, rep] of pairs) {
        text = replaceDeWord(text, src, (m) => {
          const val = typeof rep === 'function' ? rep(m) : rep;
          return matchCase(m, val);
        });
      }
    };

    // 1. Höflich & Formell: gehobene, respektvolle, sehr höfliche Sprache
    if (has('formell')) {
      applyPairs([
        ['sorry', isSie ? 'ich bitte vielmals um Entschuldigung' : 'bitte entschuldige vielmals'],
        ['entschuldige bitte', isSie ? 'ich bitte höflich um Entschuldigung' : 'bitte entschuldige vielmals'],
        ['entschuldigen Sie bitte', 'ich bitte höflich um Entschuldigung'],
        ['ich will', variant % 2 === 0 ? 'gerne möchte ich' : 'ich würde gerne'],
        ['ich möchte mal', 'gerne möchte ich'],
        ['ich wollte kurz fragen', 'gerne möchte ich mich erkundigen'],
        ['ich wollte fragen', 'gerne möchte ich mich erkundigen'],
        ['ich brauche', 'ich benötige'],
        ['wir brauchen', 'wir benötigen'],
        ['ich schaffe es nicht zum Treffen', 'kann ich bedauerlicherweise nicht an unserem Termin teilnehmen'],
        ['und schaffe es nicht zum Treffen', 'und kann bedauerlicherweise nicht an unserem Termin teilnehmen'],
        ['ich schaffe es nicht', 'leider ist es mir zeitlich nicht möglich'],
        ['schaffe ich nicht', 'ist mir leider nicht möglich'],
        ['ich bin krank', 'aus gesundheitlichen Gründen falle ich bedauerlicherweise aus'],
        ['ich bin heute leider krank', 'aus gesundheitlichen Gründen falle ich heute bedauerlicherweise aus'],
        ['mir Bescheid sagen', 'mir freundlich mitteilen'],
        ['Bescheid sagen', 'eine kurze Rückmeldung geben'],
        ['ich komme später', 'ich werde mich bedauerlicherweise etwas verspäten'],
        ['ich bin später da', 'ich werde bedauerlicherweise etwas später eintreffen'],
        ['passt es Ihnen', 'wäre es Ihnen möglich'],
        ['passt Ihnen das', 'wäre dieser Vorschlag für Sie passend'],
        ['passt das bei Ihnen', 'lässt sich dies zeitlich für Sie einrichten'],
        ['können Sie mir bitte', 'wären Sie so freundlich, mir'],
        ['können Sie mir', 'könnten Sie mir freundlicherweise'],
        ['senden Sie mir', 'ich bitte Sie höflich, mir zuzusenden –'],
        ['schicken', 'zukommen lassen'],
        ['schick mir', 'senden Sie mir bitte'],
        ['klappt das', 'lässt sich dies einrichten'],
        ['klappt nicht', 'lässt sich bedauerlicherweise nicht einrichten'],
        ['wegen', 'bezüglich'],
        ['vielen Dank', 'ich bedanke mich recht herzlich'],
        ['danke dir', 'herzlichen Dank'],
        ['danke Ihnen', 'ich danke Ihnen verbindlichst'],
        ['super', 'ausgesprochen erfreulich'],
        ['toll', 'sehr erfreulich'],
        ['cool', 'sehr erfreulich'],
        ['ok', 'in Ordnung'],
        ['mega', 'außerordentlich'],
        ['echt', 'wirklich'],
        ['voll', 'sehr']
      ]);
      // Bereinige eventuelle doppelte Bindestriche aus Ersetzungen
      text = text.replace(/\s*–\s*(?=[A-Za-zÄÖÜäöüß])/g, ' ');
    }

    // 2. Professionell (ohne Locker): präzise, sachliche Geschäftssprache
    if (has('professionell') && !has('locker')) {
      applyPairs([
        ['sorry', isSie ? 'entschuldigen Sie bitte' : 'entschuldige bitte'],
        ['ich wollte mal fragen', 'ich möchte mich kurz erkundigen'],
        ['ich wollte kurz fragen', 'ich hätte eine kurze Rückfrage'],
        ['ich habe eine Frage', 'ich habe eine kurze Rückfrage'],
        ['guck mal', isSie ? 'bitte prüfen Sie' : 'bitte prüfe'],
        ['schau mal', isSie ? 'bitte prüfen Sie' : 'bitte prüfe'],
        ['gib mir Bescheid', 'gib mir bitte eine kurze Rückmeldung'],
        ['geben Sie mir Bescheid', 'geben Sie mir bitte eine kurze Rückmeldung'],
        ['sag mir Bescheid', isSie ? 'geben Sie mir bitte eine kurze Rückmeldung' : 'gib mir bitte kurz Rückmeldung'],
        ['mir Bescheid sagen', 'mir eine kurze Rückmeldung geben'],
        ['ich bin heute leider krank', 'ich falle heute krankheitsbedingt leider aus'],
        ['ich bin krank', 'ich falle krankheitsbedingt leider aus'],
        ['und schaffe es nicht zum Treffen', 'und kann leider nicht am Termin teilnehmen'],
        ['ich schaffe es heute leider nicht', 'heute ist es mir terminlich leider nicht möglich'],
        ['ich schaffe es nicht', 'es ist mir terminlich leider nicht möglich'],
        ['klappt nicht', 'lässt sich leider nicht umsetzen'],
        ['klappt das', 'lässt sich das einrichten'],
        ['schicken', 'zusenden'],
        ['Treffen', variant % 2 === 0 ? 'Termin' : 'Gespräch'],
        ['mega', 'sehr'],
        ['voll', 'sehr'],
        ['echt', 'wirklich'],
        ['cool', 'sehr gut'],
        ['ok', 'in Ordnung'],
        ['hi', 'hallo'],
        ['hey', 'hallo']
      ]);
    }

    // 3. Locker & Entspannt: natürlich, alltagsnah, ungezwungen
    if (has('locker') && !has('formell')) {
      applyPairs([
        ['zukommen lassen', 'kurz rüberschicken'],
        ['bezüglich', 'wegen'],
        ['bedauerlicherweise', 'leider'],
        ['aus gesundheitlichen Gründen', 'weil ich leider flachliege'],
        ['vereinbaren', 'ausmachen'],
        ['benötige', 'brauche'],
        ['benötigen', 'brauchen'],
        ['Rückmeldung', 'kurz Bescheid'],
        ['erfreulich', 'super'],
        ['Entschuldigen Sie bitte', isSie ? 'Tut mir leid' : 'Sorry'],
        ['Entschuldige bitte', 'Sorry'],
        ['sehr gerne', 'total gerne']
      ]);
    }

    // 4. Freundlich (wenn nicht streng formell): warm, offen, sympathisch
    if (has('freundlich') && !has('formell') && !has('kurz')) {
      applyPairs([
        ['ich brauche', variant % 2 === 0 ? 'ich würde mich sehr freuen über' : 'ich bräuchte bitte kurz'],
        ['ich benötige', 'ich würde mich sehr freuen über'],
        ['muss verschieben', 'muss leider verschieben'],
        ['geht nicht', 'klappt leider nicht']
      ]);
    }

    // 5. Überzeugend: klar, bestimmt, aktiv, ohne zögerliche Weichmacher
    if (has('ueberzeugend')) {
      applyPairs([
        ['vielleicht können wir', 'am besten sollten wir'],
        ['vielleicht könnten wir', 'ich schlage vor, dass wir'],
        ['eventuell können wir', 'lassen wir uns direkt'],
        ['ich glaube', 'ich bin überzeugt'],
        ['ich denke', 'aus meiner Sicht steht fest'],
        ['man könnte', 'wir sollten gezielt'],
        ['vielleicht', 'gezielt'],
        ['eventuell', 'direkt'],
        ['eigentlich', '']
      ]);
    }

    // 6. Wertschätzend: empathisch, dankbar, anerkennend
    if (has('wertschatzend')) {
      applyPairs([
        ['danke', 'herzlichen Dank'],
        ['vielen Dank', 'vielen herzlichen Dank'],
        ['bitte senden Sie mir', 'es wäre eine große Hilfe, wenn Sie mir zusenden könnten –'],
        ['bitte schick mir', 'es wäre mir eine riesige Hilfe, wenn du mir kurz schicken könntest –']
      ]);
      text = text.replace(/\s*–\s*(?=[A-Za-zÄÖÜäöüß])/g, ' ');
    }

    // 7. Dringend / Wichtig: zeitliche Priorität schärfen
    if (has('dringend')) {
      applyPairs([
        ['irgendwann', 'möglichst zeitnah'],
        ['bald', 'möglichst kurzfristig'],
        ['bei Gelegenheit', 'bitte mit hoher Priorität'],
        ['kurze Rückmeldung', 'zeitnahe Rückmeldung']
      ]);
    }

    // 8. Kurz & Prägnant: Füllwörter & lange Umwege radikal kürzen
    if (has('kurz')) {
      applyPairs([
        ['ich wollte nur mal kurz fragen,', ''],
        ['ich wollte kurz fragen,', ''],
        ['ich möchte mich heute bei Ihnen melden,', ''],
        ['eigentlich', ''],
        ['sozusagen', ''],
        ['halt eben', ''],
        ['irgendwie', ''],
        ['im Grunde genommen', ''],
        ['wenn es dir nichts ausmacht,', ''],
        ['wenn es Ihnen nichts ausmacht,', ''],
        ['wirklich enorm', 'sehr'],
        ['sehr viel', 'viel']
      ]);
      text = text.replace(/^\s*,\s*/, '').replace(/\s{2,}/g, ' ').trim();
    }

    // 9. Humorvoll: charmante, leichte Note (bei Du etwas lockerer, bei Sie stilvoll)
    if (has('humorvoll') && !has('dringend') && !has('formell')) {
      applyPairs([
        ['Termin', variant % 2 === 0 ? 'kurzes Kaffeegespräch' : 'Termin'],
        ['Meeting', variant % 2 === 0 ? 'Meeting (versprochen: kurz und schmerzlos!)' : 'Meeting']
      ]);
    }

    return text.replace(/\s{2,}/g, ' ').trim();
  }

  /**
   * Bereinigt, passt Du/Sie an, formuliert aktiv in die gewählte Tonalität um
   * und prüft Rechtschreibung, Grammatik & Zeichensetzung
   */
  function polishBodyText(rawText, { formality, tones, mode = 'message', variant = 0, autoProofread = true }) {
    let text = (rawText || '').trim();
    if (!text) return { text: '', corrections: 0 };

    const beforeAdapt = text;
    text = adaptFormality(text, formality);
    let corrections = text !== beforeAdapt ? 1 : 0;

    // Erst Rechtschreibung & Zeichensetzung bereinigen, dann stilistisch in die Tonalität umschreiben,
    // danach final Satzzeichen & Groß-/Kleinschreibung absichern!
    if (autoProofread) {
      const preCheck = proofreadGerman(text, tones);
      text = preCheck.text;
      corrections += preCheck.corrections;
    }

    const beforeRewrite = text;
    text = rewriteBodyByTone(text, { formality, tones, mode, variant });
    if (text !== beforeRewrite) {
      corrections += 1;
    }

    if (autoProofread) {
      const finalCheck = proofreadGerman(text, tones);
      text = finalCheck.text;
    } else {
      text = text.replace(/[ \t]+/g, ' ').trim();
      text = text.replace(/(^\s*|[.!?]\s+|\n\s*)([a-zäöüß])/g, (_, prefix, ch) => prefix + ch.toUpperCase());
      if (!/[.!?…]$/.test(text)) text += '.';
    }

    return { text, corrections };
  }

  /**
   * Kleinschreibung am Anfang der ersten Zeile nach Anredekomma (Duden / DIN 5008)
   */
  function formatFirstWordAfterComma(paragraph) {
    if (!paragraph) return paragraph;
    return paragraph.replace(/^([A-ZÄÖÜ][a-zäöüß]+)(?=$|[^A-Za-zÄÖÜäöüß])/, (word) => {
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

    if (/(?:^|[^A-Za-zÄÖÜäöüß])(termin|treffen|meeting|gespräch)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(clean)) return `${prefix}Terminvorschlag & Abstimmung`;
    if (/(?:^|[^A-Za-zÄÖÜäöüß])(danke|dankeschön|vielen dank)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(clean)) return `${prefix}Herzlichen Dank`;
    if (/(?:^|[^A-Za-zÄÖÜäöüß])(geburtstag|glückwunsch|gratuliere)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(clean)) return 'Alles Gute zum Geburtstag!';
    if (/(?:^|[^A-Za-zÄÖÜäöüß])(verschieben|absage|verspät|leider nicht|krank)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(clean)) return `${prefix}Kurze Terminänderung`;
    if (/(?:^|[^A-Za-zÄÖÜäöüß])(angebot|anfrage|konditionen|preis)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(clean)) return `${prefix}Anfrage zu Ihrem Angebot`;
    if (/(?:^|[^A-Za-zÄÖÜäöüß])(unterlagen|anhang|dokument|freigabe)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(clean)) return `${prefix}Unterlagen & kurze Rückmeldung`;
    if (/(?:^|[^A-Za-zÄÖÜäöüß])(frage|rückfrage)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(clean)) return `${prefix}Kurze Rückfrage`;

    const checked = proofreadGerman(clean, tones).text;
    const words = checked.replace(/[^A-Za-zÄÖÜäöüß0-9\s-]/g, '').split(/\s+/).filter(Boolean).slice(0, 5);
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
    const polished = polishBodyText(rawText, { formality, tones: activeTones, mode, variant, autoProofread });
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
   * Echte KI-Neuformulierung über Google Gemini API (mit Modell-Kaskade & AbortSignal)
   */
  async function generateWithGemini(options, apiKey, signal = null) {
    const activeTones = options.tones && options.tones.length ? options.tones : ['freundlich'];
    const toneDetails = activeTones
      .map((id) => {
        const t = TONES.find((item) => item.id === id);
        return t ? `${t.label} (${t.desc})` : id;
      })
      .join(' + ');

    const salutationMap = {
      herr: 'Herr',
      frau: 'Frau',
      'damen-herren': 'Damen und Herren'
    };

    const recipientLabel =
      options.salutation === 'damen-herren'
        ? 'Damen und Herren'
        : `${salutationMap[options.salutation] || 'Herr'}${options.recipientName ? ' ' + options.recipientName.trim() : ''}`;

    const targetLangCode = options.targetLanguage || 'de';
    const targetLangObj = LANGUAGES.find((l) => l.code === targetLangCode) || LANGUAGES[0];
    const isTranslation = targetLangCode !== 'de';

    const variantHint =
      options.variant && options.variant > 0
        ? `Erzeuge eine frische, spürbar anders formulierte Variante (#${options.variant + 1}) bei gleichem Inhalt.`
        : '';

    const languageRule = isTranslation
      ? `ZIELSPRACHE: Schreibe und übersetze das komplette Ergebnis (inkl. Anrede, Betreff, Haupttext und Grußformel) natürlich, idiomatisch und kulturell passend auf **${targetLangObj.label} (${targetLangObj.native})**! Achte in ${targetLangObj.label} auf einwandfreie Rechtschreibung, Grammatik, Zeichensetzung und die passende Höflichkeitsstufe (${options.formality === 'sie' ? 'förmlich' : 'persönlich'}).`
      : '- Achte zwingend auf perfekte deutsche Rechtschreibung (aktueller Duden), einwandfreie Grammatik und exakte Zeichensetzung (, . ! ? : …; bei E-Mails nach Anredekomma Kleinschreibung des ersten Wortes sofern kein Substantiv/Sie; kein Komma nach der Grußformel).';

    const prompt = [
      'Du bist ein erstklassiger mehrsprachiger Schreib- und Übersetzungsassistent im Stil von Apple Intelligence Writing Tools.',
      `AUFGABE: Formuliere den Ausgangstext des Nutzers aktiv, flüssig und stilistisch überzeugend NEU als fertige ${
        options.mode === 'email' ? 'E-Mail' : 'Kurznachricht (iMessage/Chat)'
      }${isTranslation ? ` auf ${targetLangObj.label}` : ' auf Deutsch'}.`,
      'WICHTIG ZUR NEUFORMULIERUNG:',
      '- Kopiere den Ausgangstext NICHT einfach 1:1 ab, sondern formuliere Wortwahl, Satzbau und Ausdrucksweise spürbar und natürlich in die gewünschte(n) Tonalität(en) um.',
      '- Bewahre alle inhaltlichen Fakten (Namen, Zeiten, Daten, Termine, Bitten, Absagen) vollständig und exakt – erfinde keine neuen Fakten hinzu.',
      `- Ziel-Tonalität(en) (kombiniere alle harmonisch): ${toneDetails}.`,
      `- Anredeform: ${
        options.formality === 'sie'
          ? 'Sie / förmlich'
          : 'Du / persönlich'
      }.`,
      `- Empfänger-Anrede: ${recipientLabel}.`,
      options.senderName ? `- Absendername für die Grußformel: ${options.senderName.trim()}.` : '- Kein Absendername vorgegeben (keinen Platzhalter erfinden).',
      options.includeEmojis
        ? '- Füge passende, geschmackvolle Emojis an geeigneten Stellen hinzu.'
        : '- Verwende KEINE Emojis.',
      languageRule,
      variantHint,
      options.mode === 'email'
        ? `Antworte ausschließlich als gültiges JSON: {"subject": "Prägnanter Betreff auf ${targetLangObj.label}", "text": "Vollständig neu formulierter E-Mail-Text auf ${targetLangObj.label} inkl. Anrede und Grußformel"}`
        : `Antworte ausschließlich als gültiges JSON: {"subject": "", "text": "Vollständig neu formulierter Nachrichtentext auf ${targetLangObj.label}"}`,
      '',
      `Ausgangstext des Nutzers:\n"""${options.rawText}"""`
    ]
      .filter(Boolean)
      .join('\n');

    const models = ['gemini-3.8-flash', 'gemini-2.5-flash'];
    let lastError = null;

    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const fetchOpts = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: options.variant > 0 ? 0.85 : 0.65
          }
        })
      };
      if (signal) fetchOpts.signal = signal;

      const response = await fetch(url, fetchOpts);
      if (!response.ok) {
        lastError = new Error(`Gemini API Fehler (${response.status})`);
        // Bei 404/400 Modell-Fallback versuchen; bei 401/403 (falscher Schlüssel) direkt abbrechen
        if (response.status === 401 || response.status === 403) {
          throw lastError;
        }
        continue;
      }

      const data = await response.json();
      const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawJson) {
        lastError = new Error('Leere Antwort von Gemini');
        continue;
      }

      const parsed = JSON.parse(rawJson);
      const localMeta = generateLocal(options);

      return {
        subject: (options.customSubject || '').trim() || parsed.subject || localMeta.subject,
        salutation: localMeta.salutation,
        text: (parsed.text || localMeta.text).trim(),
        corrections: localMeta.corrections,
        previewEmojis: localMeta.previewEmojis,
        engine: 'gemini',
        model
      };
    }

    throw lastError || new Error('Gemini API nicht erreichbar');
  }

  /**
   * Kostenlose, schlüssellose Übersetzung über MyMemory API (CORS-fähig)
   * Erhält Absätze und übersetzt längere Absätze in sicheren <= 450-Zeichen-Abschnitten.
   */
  function decodeHtmlEntities(str) {
    return String(str || '')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
  }

  function splitIntoChunks(text, maxLen = 440) {
    if (text.length <= maxLen) return [text];
    const sentences = text.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [text];
    const chunks = [];
    let current = '';

    for (const s of sentences) {
      const part = s.trim();
      if (!part) continue;
      if ((current + ' ' + part).trim().length <= maxLen) {
        current = (current + ' ' + part).trim();
      } else {
        if (current) chunks.push(current);
        if (part.length <= maxLen) {
          current = part;
        } else {
          // Sehr langer Satz ohne Trennzeichen -> wortweise teilen
          const words = part.split(/\s+/);
          let buf = '';
          for (const w of words) {
            if ((buf + ' ' + w).trim().length <= maxLen) {
              buf = (buf + ' ' + w).trim();
            } else {
              if (buf) chunks.push(buf);
              buf = w;
            }
          }
          current = buf;
        }
      }
    }
    if (current) chunks.push(current);
    return chunks;
  }

  async function translateChunkMyMemory(chunk, targetLang, signal = null) {
    const trimmed = (chunk || '').trim();
    if (!trimmed) return '';

    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=de|${encodeURIComponent(targetLang)}`;
    const opts = signal ? { signal } : {};
    const res = await fetch(url, opts);
    if (!res.ok) {
      throw new Error(`Übersetzungs-Fehler (${res.status})`);
    }
    const data = await res.json();
    const translated = data?.responseData?.translatedText;
    if (!translated || /MYMEMORY WARNING/i.test(translated)) {
      throw new Error('Übersetzungsdienst vorübergehend ausgelastet');
    }
    return decodeHtmlEntities(translated).trim();
  }

  async function translateBlock(fullText, targetLang, signal = null) {
    if (!fullText || !fullText.trim() || targetLang === 'de') return fullText;

    // Absätze (\n\n) und einzelne Zeilen (\n) sauber erhalten
    const lines = fullText.split('\n');
    const outLines = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        outLines.push('');
        continue;
      }
      // Einzelne kurze Eigennamen-Zeile (z. B. Absendername am Ende ohne Leerzeichen) nicht verunstalten
      if (/^[A-ZÄÖÜ][a-zäöüß-]+$/.test(trimmed) && outLines.length >= 2) {
        outLines.push(trimmed);
        continue;
      }
      const chunks = splitIntoChunks(trimmed, 440);
      const translatedChunks = [];
      for (const ch of chunks) {
        translatedChunks.push(await translateChunkMyMemory(ch, targetLang, signal));
      }
      outLines.push(translatedChunks.join(' '));
    }

    return outLines.join('\n');
  }

  async function translateWithFallback(localResult, targetLang, signal = null) {
    if (!targetLang || targetLang === 'de') return localResult;

    const [translatedSubject, translatedText] = await Promise.all([
      localResult.subject ? translateBlock(localResult.subject, targetLang, signal) : Promise.resolve(''),
      localResult.text ? translateBlock(localResult.text, targetLang, signal) : Promise.resolve('')
    ]);

    return {
      ...localResult,
      subject: translatedSubject || localResult.subject,
      text: translatedText || localResult.text,
      engine: 'translate'
    };
  }

  return {
    TONES,
    LANGUAGES,
    TEMPLATES,
    buildSalutation,
    proofreadGerman,
    generateLocal,
    generateWithGemini,
    translateWithFallback
  };
})();
