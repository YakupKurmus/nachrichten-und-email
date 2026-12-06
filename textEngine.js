/* ============================================================================
   textEngine.js — Neu entwickelte deutsche Text-, Stil-, Grammatik-,
   Zeichensetzungs-, Übersetzungs- & KI-Engine (v2.0)
   - Kein primitives Wort-Flickwerk: echte Satz- & Sprechakt-Neuformulierung
   - Keine künstlichen Zusatzfloskeln durch Tonalitäten
   - Erkennt vorhandene Anreden & Grußformeln zuverlässig (keine Doppelungen)
   - Keine Satz- oder Wortwiederholungen
   - 100 % iOS/Safari-kompatibel (keine Lookbehinds, umlaut-sichere Wortgrenzen)
   ============================================================================ */

window.TextEngine = (() => {
  const TONES = [
    { id: 'freundlich', label: 'Freundlich', desc: 'Warm, offen und sympathisch' },
    { id: 'professionell', label: 'Professionell', desc: 'Klar, sachlich und geschäftsmäßig' },
    { id: 'formell', label: 'Höflich & Formell', desc: 'Gehoben, respektvoll und verbindlich' },
    { id: 'locker', label: 'Locker & Entspannt', desc: 'Natürlich, direkt und alltagsnah' },
    { id: 'kurz', label: 'Kurz & Prägnant', desc: 'Kompakt und direkt auf den Punkt' },
    { id: 'ueberzeugend', label: 'Überzeugend', desc: 'Klar, bestimmt und lösungsorientiert' },
    { id: 'wertschatzend', label: 'Wertschätzend', desc: 'Einfühlsam, respektvoll und dankbar' },
    { id: 'dringend', label: 'Dringend / Wichtig', desc: 'Klar priorisiert und zeitnah' },
    { id: 'humorvoll', label: 'Humorvoll', desc: 'Leicht, charmant und locker' }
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
      icon: '📅',
      label: 'Termin vereinbaren',
      mode: 'email',
      formality: 'sie',
      salutation: 'frau',
      recipientName: 'Weber',
      tones: ['professionell', 'freundlich'],
      subject: 'Terminvorschlag für unser Gespräch',
      text: 'Ich möchte nächste Woche gern einen kurzen Termin mit Ihnen vereinbaren, um das neue Projekt zu besprechen. Passt es Ihnen am Dienstag- oder Donnerstagvormittag?'
    },
    {
      id: 'absage',
      icon: '🔄',
      label: 'Termin verschieben',
      mode: 'message',
      formality: 'du',
      salutation: 'herr',
      recipientName: 'Lukas',
      tones: ['freundlich', 'kurz'],
      subject: 'Kurze Terminänderung',
      text: 'Ich schaffe es heute leider nicht pünktlich um 15 Uhr. Können wir unser Treffen auf 16 Uhr oder morgen verschieben?'
    },
    {
      id: 'danke',
      icon: '🙏',
      label: 'Dankeschön',
      mode: 'message',
      formality: 'du',
      salutation: 'frau',
      recipientName: 'Sarah',
      tones: ['freundlich', 'wertschatzend'],
      subject: 'Vielen Dank für deine Unterstützung',
      text: 'Vielen Dank für deine schnelle Hilfe gestern. Das hat mir wirklich sehr weitergeholfen und viel Zeit gespart.'
    },
    {
      id: 'anfrage',
      icon: '✉️',
      label: 'Anfrage zum Angebot',
      mode: 'email',
      formality: 'sie',
      salutation: 'damen-herren',
      recipientName: '',
      tones: ['professionell', 'formell'],
      subject: 'Anfrage zu Ihrem Angebot',
      text: 'Ich interessiere mich für Ihr aktuelles Angebot und hätte noch zwei Fragen zu den Konditionen und der Lieferzeit. Ich freue mich auf Ihre Rückmeldung.'
    },
    {
      id: 'dringend',
      icon: '⏰',
      label: 'Dringende Freigabe',
      mode: 'email',
      formality: 'sie',
      salutation: 'herr',
      recipientName: 'Schneider',
      tones: ['professionell', 'dringend'],
      subject: 'Wichtig: Rückmeldung bis heute 16:00 Uhr',
      text: 'Für den Abschluss benötigen wir noch Ihre kurze Freigabe zu den Unterlagen im Anhang. Könnten Sie uns diese bis heute Nachmittag senden?'
    },
    {
      id: 'geburtstag',
      icon: '🎉',
      label: 'Geburtstagsgruß',
      mode: 'message',
      formality: 'du',
      salutation: 'frau',
      recipientName: 'Mia',
      tones: ['freundlich', 'locker'],
      subject: 'Alles Gute zum Geburtstag!',
      text: 'Alles Gute zum Geburtstag! Ich wünsche dir einen wunderschönen Tag, viel Gesundheit und dass alle deine Wünsche in Erfüllung gehen.'
    }
  ];

  const W = 'A-Za-zÄÖÜäöüß';
  const NW = `[^${W}]`;

  function wordRx(pattern, flags = 'gi') {
    return new RegExp(`(^|${NW})(${pattern})(?=$|${NW})`, flags);
  }

  function replaceWord(text, pattern, replacer, flags = 'gi') {
    return text.replace(wordRx(pattern, flags), (_, pre, match) => {
      const val = typeof replacer === 'function' ? replacer(match, pre) : replacer;
      return pre + val;
    });
  }

  function keepCase(src, target) {
    if (!src || !target) return target;
    if (src[0] === src[0].toUpperCase() && src[0] !== src[0].toLowerCase()) {
      return target.charAt(0).toUpperCase() + target.slice(1);
    }
    return target;
  }

  /* ==========================================================================
     1. Token-Schutz (URLs, E-Mails, Daten, Uhrzeiten, Abkürzungen)
     ========================================================================== */
  function protectTokens(text) {
    const storeList = [];
    const save = (v) => {
      const id = `§T${storeList.length}§`;
      storeList.push(v);
      return id;
    };

    let out = text;
    out = out.replace(/https?:\/\/[^\s]+/gi, (m) => save(m));
    out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => save(m));
    out = out.replace(/\b\d{1,2}\.\d{1,2}\.(?:\d{2,4})?/g, (m) => save(m));
    out = out.replace(/\b\d{1,2}:\d{2}\b/g, (m) => save(m));

    const multiAbbr = {
      'z.b.': 'z. B.', 'd.h.': 'd. h.', 'u.a.': 'u. a.',
      'o.ä.': 'o. Ä.', 's.o.': 's. o.', 'i.d.r.': 'i. d. R.'
    };
    out = out.replace(wordRx('z\\.\\s*b\\.|d\\.\\s*h\\.|u\\.\\s*a\\.|o\\.\\s*ä\\.|s\\.\\s*o\\.|i\\.\\s*d\\.\\s*r\\.'), (_, pre, m) => {
      const key = m.toLowerCase().replace(/\s+/g, '');
      return pre + save(multiAbbr[key] || m);
    });

    out = out.replace(
      /(^|[^A-Za-zÄÖÜäöüß])(Dr\.|Prof\.|Hr\.|Fr\.|Str\.|Nr\.|Tel\.|ca\.|bzw\.|usw\.|etc\.|evtl\.|inkl\.|exkl\.|zzgl\.|ggf\.|Mio\.|Mrd\.|Std\.|Min\.|Sek\.)(?=$|\s)/g,
      (_, pre, abbr) => pre + save(abbr)
    );

    out = out.replace(
      /\b(\d{1,2}\.)\s+(Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Platz|Mal|Stock|Etage|Woche|Tag|Stunde|Semester|Klasse)\b/gi,
      (_, num, noun) => `${save(num)} ${noun.charAt(0).toUpperCase() + noun.slice(1).toLowerCase()}`
    );

    return { text: out, tokens: storeList };
  }

  function restoreTokens(text, tokens) {
    return text.replace(/§T(\d+)§/g, (_, idx) => tokens[Number(idx)] ?? '');
  }

  /* ==========================================================================
     2. Anrede- & Gruß-Erkennung (verhindert zuverlässig Doppelungen)
     ========================================================================== */
  function extractExistingSalutation(rawText) {
    const text = (rawText || '').trim();
    if (!text) return { found: false, name: '', body: '' };

    const rules = [
      /^(sehr geehrte damen und herren)\s*[,!:]?\s*(?:\n+|\s+)/i,
      /^(?:sehr geehrter?|guten tag,?|guten morgen,?|guten abend,?|hallo,?|lieber?|hey,?|hi,?)\s+(?:herr|frau)\s+([A-ZÄÖÜa-zäöüß-]{2,28})\s*[,!:]?\s*(?:\n+|\s+)/i,
      /^(?:hallo|hey|hi|guten tag|guten morgen|guten abend|liebe|servus|moin)\s+(?:zusammen|alle|alle zusammen|miteinander|ihr lieben)\s*[,!:]?\s*(?:\n+|\s+)/i,
      /^(?:hallo|hey|hi|lieber|liebe|servus|moin|guten tag|guten morgen|guten abend)\s+([A-ZÄÖÜ][a-zäöüß-]{1,24})\s*(?:[,!:]\s*|\n+)/i,
      /^(?:hallo|hey|hi|guten tag|guten morgen|guten abend|servus|moin)\s*(?:[,!:]\s*|\n+)/i
    ];

    for (let i = 0; i < rules.length; i++) {
      const m = text.match(rules[i]);
      if (m) {
        const rest = text.slice(m[0].length).trim();
        if (rest.length > 0) {
          const name = (i === 1 || i === 3) && m[1] ? m[1].trim() : '';
          return { found: true, name, body: rest };
        }
      }
    }
    return { found: false, name: '', body: text };
  }

  function extractExistingSignOff(rawText) {
    const text = (rawText || '').trim();
    if (!text) return { found: false, sender: '', body: '' };

    const formulas =
      '(?:mit freundlichen grüßen|mit besten grüßen|mit herzlichen grüßen|freundliche grüße|herzliche grüße|liebe grüße|viele grüße|beste grüße|schöne grüße|sonnige grüße|alles liebe|bis bald|bis dann|lg|vg|mfg|kind regards|best regards)';

    // Grußformel am Textende (nach Zeilenumbruch, Satzzeichen ODER direkt nach Leerzeichen beim Diktieren!)
    const rx = new RegExp(
      `(?:\\n+|(?:[.!?]\\s+)|\\s+)(${formulas})\\s*[,!]?(?:\\s*\\n+\\s*([A-ZÄÖÜ][a-zäöüß-]+(?:\\s+[A-ZÄÖÜ][a-zäöüß-]+)?)|\\s+([A-ZÄÖÜ][a-zäöüß-]+))?\\s*[.!]?\\s*$`,
      'i'
    );
    const m = text.match(rx);
    if (m) {
      const leadingPunct = m[0].match(/^([.!?])/);
      const body = (text.slice(0, m.index) + (leadingPunct ? leadingPunct[1] : '')).trim();
      const sender = (m[2] || m[3] || '').trim();
      if (body.length > 0) {
        return { found: true, sender, body };
      }
    }
    return { found: false, sender: '', body: text };
  }

  /* ==========================================================================
     3. Du <-> Sie Grammatik-Konverter
     ========================================================================== */
  function convertFormality(rawText, formality) {
    const prot = protectTokens(rawText);
    let text = prot.text;

    if (formality === 'sie') {
      const toSie = [
        ['passt dir das', 'passt Ihnen das'],
        ['passt dir es', 'passt es Ihnen'],
        ['passt dir', 'passt es Ihnen'],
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
        ['schaffst du', 'schaffen Sie'],
        ['brauchst du', 'benötigen Sie'],
        ['weißt du', 'wissen Sie'],
        ['kommst du', 'kommen Sie'],
        ['gehst du', 'gehen Sie'],
        ['macht dir', 'macht Ihnen'],
        ['geht es dir', 'geht es Ihnen'],
        ['freut dich', 'freut Sie'],
        ['entschuldige bitte', 'entschuldigen Sie bitte'],
        ['entschuldige', 'entschuldigen Sie'],
        ['melde dich', 'melden Sie sich'],
        ['meld dich', 'melden Sie sich'],
        ['sag mir', 'geben Sie mir'],
        ['gib mir', 'geben Sie mir'],
        ['schick mir', 'senden Sie mir'],
        ['schicke mir', 'senden Sie mir'],
        ['schreib mir', 'schreiben Sie mir'],
        ['ruf mich an', 'rufen Sie mich an'],
        ['lass uns', 'lassen Sie uns'],
        ['du kannst', 'Sie können'],
        ['du könntest', 'Sie könnten'],
        ['du hast', 'Sie haben'],
        ['du hättest', 'Sie hätten'],
        ['du bist', 'Sie sind'],
        ['du willst', 'Sie möchten'],
        ['du möchtest', 'Sie möchten'],
        ['du brauchst', 'Sie benötigen'],
        ['du musst', 'Sie müssen'],
        ['du wirst', 'Sie werden'],
        ['mit dir', 'mit Ihnen'],
        ['für dich', 'für Sie'],
        ['bei dir', 'bei Ihnen'],
        ['von dir', 'von Ihnen'],
        ['zu dir', 'zu Ihnen'],
        ['an dich', 'an Sie']
      ];
      for (const [src, rep] of toSie) {
        text = replaceWord(text, src, (m) => keepCase(m, rep));
      }
      for (const [src, rep] of [
        ['deinem', 'Ihrem'], ['deinen', 'Ihren'], ['deiner', 'Ihrer'],
        ['deines', 'Ihres'], ['deine', 'Ihre'], ['dein', 'Ihr'],
        ['dir', 'Ihnen'], ['dich', 'Sie'], ['du', 'Sie']
      ]) {
        text = replaceWord(text, src, rep);
      }

      const subVerbs = [
        ['hilfst', 'helfen'], ['schickst', 'schicken'], ['sendest', 'senden'],
        ['schreibst', 'schreiben'], ['machst', 'machen'], ['kommst', 'kommen'],
        ['gehst', 'gehen'], ['gibst', 'geben'], ['brauchst', 'benötigen'],
        ['möchtest', 'möchten'], ['kannst', 'können'], ['könntest', 'könnten'],
        ['hast', 'haben'], ['hättest', 'hätten'], ['bist', 'sind'],
        ['wirst', 'werden'], ['weißt', 'wissen'], ['meldest', 'melden'],
        ['schaffst', 'schaffen'], ['findest', 'finden'], ['denkst', 'denken']
      ];
      for (const [duV, sieV] of subVerbs) {
        const rx = new RegExp(`((?:^|${NW})Sie(?=$|${NW})[^,.!?\\n]{1,75}?${NW})${duV}(?=$|${NW})`, 'g');
        text = text.replace(rx, `$1${sieV}`);
      }
    } else {
      const toDu = [
        ['passt Ihnen das', 'passt dir das'],
        ['passt es Ihnen', 'passt es dir'],
        ['können Sie', 'kannst du'], ['Können Sie', 'Kannst du'],
        ['könnten Sie', 'könntest du'], ['Könnten Sie', 'Könntest du'],
        ['haben Sie', 'hast du'], ['Haben Sie', 'Hast du'],
        ['hätten Sie', 'hättest du'], ['Hätten Sie', 'Hättest du'],
        ['sind Sie', 'bist du'], ['Sind Sie', 'Bist du'],
        ['möchten Sie', 'möchtest du'], ['Möchten Sie', 'Möchtest du'],
        ['würden Sie', 'würdest du'], ['Würden Sie', 'Würdest du'],
        ['müssen Sie', 'musst du'], ['Müssen Sie', 'Musst du'],
        ['benötigen Sie', 'brauchst du'], ['Benötigen Sie', 'Brauchst du'],
        ['entschuldigen Sie bitte', 'entschuldige bitte'], ['Entschuldigen Sie bitte', 'Entschuldige bitte'],
        ['entschuldigen Sie', 'entschuldige'], ['Entschuldigen Sie', 'Entschuldige'],
        ['melden Sie sich', 'melde dich'], ['Melden Sie sich', 'Melde dich'],
        ['senden Sie mir', 'schick mir'], ['Senden Sie mir', 'Schick mir'],
        ['geben Sie mir', 'gib mir'], ['Geben Sie mir', 'Gib mir'],
        ['schreiben Sie mir', 'schreib mir'], ['Schreiben Sie mir', 'Schreib mir'],
        ['lassen Sie uns', 'lass uns'], ['Lassen Sie uns', 'Lass uns'],
        ['Sie können', 'du kannst'], ['Sie haben', 'du hast'],
        ['Sie sind', 'du bist'], ['Sie möchten', 'du möchtest'],
        ['mit Ihnen', 'mit dir'], ['für Sie', 'für dich'],
        ['bei Ihnen', 'bei dir'], ['von Ihnen', 'von dir'],
        ['zu Ihnen', 'zu dir'], ['an Sie', 'an dich']
      ];
      for (const [src, rep] of toDu) {
        text = replaceWord(text, src, rep, 'g');
      }
      for (const [src, rep] of [
        ['Ihrem', 'deinem'], ['Ihren', 'deinen'], ['Ihrer', 'deiner'],
        ['Ihres', 'deines'], ['Ihre', 'deine'], ['Ihr', 'dein'], ['Ihnen', 'dir']
      ]) {
        text = replaceWord(text, src, rep, 'g');
      }
    }

    return restoreTokens(text, prot.tokens);
  }

  /* ==========================================================================
     4. Rechtschreibung, Grammatik & Zeichensetzung (Duden-orientiert)
     ========================================================================== */
  const SPELLING = [
    ['gramatik', 'Grammatik'], ['zeihensetzung', 'Zeichensetzung'], ['zeichensetzug', 'Zeichensetzung'],
    ['rechtschreibug', 'Rechtschreibung'], ['standart', 'Standard'], ['im vorraus', 'im Voraus'],
    ['vorraus', 'Voraus'], ['vorraussichtlich', 'voraussichtlich'], ['garnicht', 'gar nicht'],
    ['aufjedenfall', 'auf jeden Fall'], ['auf jedenfall', 'auf jeden Fall'],
    ['vielendank', 'vielen Dank'], ['vielen dank', 'vielen Dank'], ['herzlichen dank', 'herzlichen Dank'],
    ['bischen', 'bisschen'], ['vieleicht', 'vielleicht'], ['warscheinlich', 'wahrscheinlich'],
    ['eigendlich', 'eigentlich'], ['natuerlich', 'natürlich'], ['naechste', 'nächste'],
    ['rueckmeldung', 'Rückmeldung'], ['rueckfrage', 'Rückfrage'], ['gruesse', 'Grüße'],
    ['spass', 'Spaß'], ['strasse', 'Straße'], ['gross', 'groß'], ['grosse', 'große'],
    ['weiss', 'weiß'], ['heisst', 'heißt'], ['muessen', 'müssen'], ['koennen', 'können'],
    ['koennte', 'könnte'], ['koennten', 'könnten'], ['moechte', 'möchte'], ['moechten', 'möchten'],
    ['wuerde', 'würde'], ['haette', 'hätte'], ['fuer', 'für'], ['ueber', 'über'],
    ['puenktlich', 'pünktlich'], ['seperat', 'separat'], ['packet', 'Paket'],
    ['email', 'E-Mail'], ['e-mail', 'E-Mail'], ['e mail', 'E-Mail'], ['emails', 'E-Mails'],
    ['zur zeit', 'zurzeit'], ['alles gute', 'alles Gute'], ['alles liebe', 'alles Liebe'],
    ['gute besserung', 'gute Besserung'], ['schönes wochenende', 'schönes Wochenende'],
    ['bescheid geben', 'Bescheid geben'], ['bescheid sagen', 'Bescheid sagen'],
    ['heute abend', 'heute Abend'], ['heute mittag', 'heute Mittag'],
    ['heute nachmittag', 'heute Nachmittag'], ['heute vormittag', 'heute Vormittag'],
    ['morgen abend', 'morgen Abend'], ['morgen nachmittag', 'morgen Nachmittag'],
    ['morgen vormittag', 'morgen Vormittag'], ['gestern abend', 'gestern Abend'],
    ['ein termin', 'einen Termin'], ['ein vorschlag', 'einen Vorschlag'],
    ['wegen dem angebot', 'wegen des Angebots'], ['wegen dem termin', 'wegen des Termins'],
    ['wegen dem projekt', 'wegen des Projekts'], ['wegen dem problem', 'wegen des Problems']
  ];

  const NOUN_SET = new Set([
    'abend', 'absage', 'adresse', 'angebot', 'anhang', 'anliegen', 'anfrage', 'anruf', 'antwort',
    'arbeit', 'aufgabe', 'auftrag', 'beispiel', 'bericht', 'bescheid', 'besprechung', 'bestätigung',
    'betreff', 'bewerbung', 'brief', 'büro', 'dank', 'datei', 'daten', 'datum', 'detail', 'dienstag',
    'dokument', 'dokumente', 'donnerstag', 'einladung', 'ende', 'entscheidung', 'entschuldigung',
    'erfolg', 'ergebnis', 'erinnerung', 'familie', 'fehler', 'feier', 'firma', 'foto', 'frage', 'fragen',
    'frau', 'freigabe', 'freitag', 'freude', 'freund', 'frist', 'geburtstag', 'geduld', 'geld',
    'gespräch', 'gesundheit', 'glück', 'glückwunsch', 'grammatik', 'grund', 'gruß', 'grüße',
    'handy', 'haus', 'herr', 'herren', 'hilfe', 'hinweis', 'idee', 'info', 'information', 'interesse',
    'jahr', 'kaffee', 'kalender', 'kollege', 'konditionen', 'kontakt', 'kosten', 'kunde', 'lieferzeit',
    'link', 'liste', 'lösung', 'mail', 'meeting', 'meinung', 'minute', 'mittag', 'mittwoch', 'moment',
    'monat', 'montag', 'mühe', 'nachmittag', 'nachricht', 'name', 'nummer', 'ordnung', 'paket', 'pause',
    'plan', 'platz', 'präsentation', 'preis', 'problem', 'produkt', 'projekt', 'punkt', 'rechnung',
    'rechtschreibung', 'reise', 'rückfrage', 'rückmeldung', 'sache', 'samstag', 'schritt', 'seite',
    'service', 'situation', 'sommer', 'sonne', 'sonntag', 'spaß', 'sprache', 'standard', 'straße',
    'stunde', 'tag', 'team', 'telefon', 'termin', 'termine', 'text', 'thema', 'tipp', 'treffen', 'uhr',
    'unterlage', 'unterlagen', 'unterstützung', 'urlaub', 'verständnis', 'verspätung', 'vertrag',
    'voraus', 'vormittag', 'vorschlag', 'vorteil', 'weg', 'wetter', 'woche', 'wochenende', 'wort',
    'wunsch', 'wünsche', 'zahlung', 'zeichensetzung', 'zeit', 'ziel', 'zusammenarbeit', 'zusage'
  ]);

  const AMBIGUOUS_NOUNS = new Set(['frage', 'fragen', 'wünsche', 'grüße', 'treffen', 'dank']);

  const NON_SPLIT = new Set([
    'und', 'oder', 'aber', 'denn', 'weil', 'dass', 'das', 'ob', 'wenn', 'falls', 'obwohl',
    'da', 'damit', 'bevor', 'nachdem', 'während', 'sobald', 'sodass', 'wie', 'als', 'wo',
    'wann', 'warum', 'was', 'wer', 'fragen', 'wissen', 'sagen', 'klären', 'prüfen', 'sorry',
    'entschuldigung', 'bitte', 'ja', 'nein', 'klar', 'super', 'perfekt', 'hallo', 'hey', 'hi',
    'nicht', 'nur', 'auch', 'noch', 'schon', 'sehr', 'kurz', 'gern', 'gerne', 'leider'
  ]);

  function convertSpokenPunctuation(input) {
    let text = input;
    let count = 0;
    const step = (rx, rep) => {
      const next = text.replace(rx, rep);
      if (next !== text) { count += 1; text = next; }
    };

    step(/\s*(?:^|[^A-Za-zÄÖÜäöüß])neuer absatz(?=$|[^A-Za-zÄÖÜäöüß])\s*/gi, '\n\n');
    step(/\s*(?:^|[^A-Za-zÄÖÜäöüß])(?:neue zeile|zeilenumbruch)(?=$|[^A-Za-zÄÖÜäöüß])\s*/gi, '\n');
    step(/\s*(?:^|[^A-Za-zÄÖÜäöüß])(?:punkt punkt punkt|auslassungspunkte)(?=$|[^A-Za-zÄÖÜäöüß])/gi, ' …');
    step(/\s*(?:^|[^A-Za-zÄÖÜäöüß])fragezeichen(?=$|[^A-Za-zÄÖÜäöüß])/gi, '?');
    step(/\s*(?:^|[^A-Za-zÄÖÜäöüß])ausrufezeichen(?=$|[^A-Za-zÄÖÜäöüß])/gi, '!');
    step(/\s*(?:^|[^A-Za-zÄÖÜäöüß])doppelpunkt(?=$|[^A-Za-zÄÖÜäöüß])/gi, ':');
    step(/\s*(?:^|[^A-Za-zÄÖÜäöüß])(?:semikolon|strichpunkt)(?=$|[^A-Za-zÄÖÜäöüß])/gi, ';');
    step(/\s*(?:^|[^A-Za-zÄÖÜäöüß])komma(?=$|[^A-Za-zÄÖÜäöüß])/gi, ',');

    const skipBeforePoint = new Set(['der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen', 'auf', 'dieser', 'wichtiger']);
    step(/([A-Za-zÄÖÜäöüß0-9]+)\s+punkt(?=\s|$)/gi, (full, prev) =>
      skipBeforePoint.has(prev.toLowerCase()) ? full : `${prev}.`
    );

    return { text, count };
  }

  function classifySentenceEnd(sentence, tones = []) {
    const t = sentence.trim();
    if (!t || /…$/.test(t)) return '';

    const strictFormal = tones.includes('formell') && !tones.includes('freundlich') && !tones.includes('locker');
    const indirectLead = /^(ich|wir|er|sie|es|man)\s+(wollte|möchte|würde|frage|fragen|weiß|prüfen|klären|sehen)\b/i.test(t);
    const directQ = new RegExp(
      `^(wann|wie|wo|wohin|warum|weshalb|wer|was|welche|welcher|welches|kannst|können|könntest|könnten|hast|haben|hättest|hätten|bist|sind|wärst|wären|passt|geht|würdest|würden|möchtest|möchten|willst|wollen|sollen|darf|dürfen|gibt es|ist es|schickst|sendest|kommst|schaffst)(?=$|${NW})`,
      'i'
    ).test(t);
    const qTag = /,?\s*(oder|nicht wahr|stimmt’s|stimmt's)\s*$/i.test(t);

    if ((!indirectLead && directQ) || qTag) return '?';

    const exclam =
      /^(alles gute|alles liebe|herzlichen glückwunsch|glückwunsch|gratuliere|schönes wochenende|gute besserung|viel erfolg|viel spaß|vielen dank|herzlichen dank)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(t) ||
      /(?:^|[^A-Za-zÄÖÜäöüß])(zum geburtstag|gute besserung|schönes wochenende|viel erfolg|viel spaß)(?=$|[^A-Za-zÄÖÜäöüß])/i.test(t);

    if (exclam && !strictFormal) return '!';
    return '.';
  }

  function proofreadGerman(inputText, tones = []) {
    if (!inputText || !inputText.trim()) return { text: '', corrections: 0 };

    let corrections = 0;
    const spoken = convertSpokenPunctuation(inputText);
    let text = spoken.text;
    corrections += spoken.count;

    const prot = protectTokens(text);
    text = prot.text;

    const apply = (rx, rep) => {
      const next = text.replace(rx, rep);
      if (next !== text) { corrections += 1; text = next; }
    };

    // Zeichen-Hygiene & Auslassungspunkte
    apply(/([A-Za-zÄÖÜäöüß0-9§])\.{2,}/g, '$1 …');
    apply(/\s*…+\s*\.?/g, ' … ');
    apply(/[ \t]+/g, ' ');
    apply(/\s+([,.!?;:])/g, '$1');
    apply(/([,.!?;:…])(?=[A-Za-zÄÖÜäöüß])/g, '$1 ');
    apply(/,{2,}/g, ',');
    apply(/!{2,}/g, '!');
    apply(/\?{2,}/g, '?');
    apply(/\n{3,}/g, '\n\n');

    // Doppelte Wörter entfernen
    apply(new RegExp(`(^|${NW})([${W}]{2,})\\s+\\2(?=$|${NW})`, 'gi'), (full, pre, word) => {
      const l = word.toLowerCase();
      return (l === 'die' || l === 'der' || l === 'sie') ? full : pre + word;
    });

    // Rechtschreibung & feste Wendungen
    for (const [src, rep] of SPELLING) {
      const next = replaceWord(text, src, (m) => (/^[A-ZÄÖÜ]/.test(rep) ? rep : keepCase(m, rep)));
      if (next !== text) { corrections += 1; text = next; }
    }

    // seid -> seit vor Zeitangaben
    apply(wordRx('seid\\s+(?:gestern|heute|letzter|letztem|einem|einer|zwei|drei|vielen|langem|kurzem|montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochen|tagen|monaten|jahren)'),
      (_, pre, m) => pre + m.replace(/^seid/i, (w) => keepCase(w, 'seit'))
    );
    // Komparativ wie -> als
    apply(wordRx('(besser|schneller|größer|kleiner|mehr|weniger|früher|später|länger|wichtiger)\\s+wie'),
      (_, pre, m) => pre + m.replace(/\swie$/i, ' als')
    );
    // weil + Hauptsatzstellung -> denn
    apply(wordRx('weil\\s+(ich|du|er|sie|es|wir|ihr|Sie)\\s+(bin|bist|ist|sind|habe|hast|hat|haben|kann|kannst|können|muss|musst|müssen|möchte|möchten|brauche|brauchen|komme|kommen)'),
      (_, pre, m) => pre + m.replace(/^weil/i, (w) => keepCase(w, 'denn'))
    );

    // Falscher Punkt vor Nebensatz (. weil / . dass / . aber)
    apply(new RegExp(`([${W}0-9§])\\.\\s+(dass|weil|obwohl|damit|sodass|bevor|nachdem|während|sobald|falls|aber|sondern|denn)(?=$|${NW})`, 'gi'),
      (_, prev, conj) => `${prev}, ${conj.toLowerCase()}`
    );

    // das -> , dass
    apply(new RegExp(`(^|${NW})(hoffe|denke|glaube|meine|finde|weiß|sagen|sagte|freue mich|tut mir leid|vielen Dank|herzlichen Dank|das Problem|der Grund|wünsche dir|wünsche Ihnen),?\\s+das\\s+(ich|du|er|sie|es|wir|ihr|Sie|man|alles|alle|nichts|mein|meine|dein|deine|Ihr|Ihre|unser|der|die|das|ein|eine)(?=$|${NW})`, 'gi'),
      (_, pre, lead, subj) => `${pre}${lead}, dass ${subj}`
    );

    // Satzgrenzen im Fließtext (Fragen & neue Hauptsätze)
    apply(new RegExp(`(^|\\s)([${W}0-9§]{2,})\\s+(kannst du|können Sie|könntest du|könnten Sie|hast du|haben Sie|hättest du|hätten Sie|bist du|sind Sie|passt dir|passt es|passt das|passt Ihnen|würdest du|würden Sie|möchtest du|möchten Sie|sollen wir|wollen wir|wie geht es|wann passt|wann können|wann kannst)(?=$|${NW})`, 'gi'),
      (full, pre, prev, q) => NON_SPLIT.has(prev.toLowerCase()) ? full : `${pre}${prev}. ${q.charAt(0).toUpperCase() + q.slice(1)}`
    );
    apply(new RegExp(`,\\s+(kannst du|können Sie|könntest du|könnten Sie|hast du|haben Sie|hättest du|hätten Sie|passt dir|passt es|passt das|passt Ihnen|würdest du|würden Sie|sollen wir|wollen wir)(?=$|${NW})`, 'gi'),
      (_, q) => `. ${q.charAt(0).toUpperCase() + q.slice(1)}`
    );
    apply(new RegExp(`(^|\\s)([${W}0-9§]{2,})\\s+(ich habe|ich bin|ich kann|ich könnte|ich möchte|ich will|ich werde|ich brauche|ich würde|ich freue mich|ich hoffe|ich melde mich|ich schaffe|ich komme|ich schicke|ich sende|ich wünsche|ich wollte|wir haben|wir können|wir müssen|es wäre|es tut mir leid|das wäre|das passt|das hat|vielen Dank|herzlichen Dank|danke dir|alles Gute|bitte gib|bitte geben Sie|bitte schick|bitte senden Sie)(?=$|${NW})`, 'gi'),
      (full, pre, prev, nxt) => NON_SPLIT.has(prev.toLowerCase()) ? full : `${pre}${prev}. ${nxt.charAt(0).toUpperCase() + nxt.slice(1)}`
    );

    // Kommasetzung (vorangestellte & nachgestellte Nebensätze, Infinitive, indirekte Fragen, Einleiter)
    apply(new RegExp(`(^|[.!?\\n]\\s*)(wenn|falls|weil|da|obwohl|sobald|nachdem|bevor|während)\\s+([^,.!?\\n]{3,65}?)\\s+(kannst du|können Sie|können wir|kann ich|komme ich|melde ich|melde dich|melden Sie|schicke ich|sende ich|gib mir|geben Sie|lass uns|lassen Sie|wäre es|würde ich|ist es|haben wir|habe ich|müssen wir|passt es|klappt es|gehen wir|treffen wir)(?=$|${NW})`, 'gi'),
      (_, start, conj, sub, main) => `${start}${conj} ${sub}, ${main}`
    );
    apply(/(^|[.!?\n]\s*)(ja|nein|klar|super|perfekt|genau|übrigens|sorry|entschuldigung|entschuldige bitte|entschuldigen Sie bitte|entschuldige(?!\s+bitte)|entschuldigen Sie(?!\s+bitte))\s+(?=[A-Za-zÄÖÜäöüß])/gi, '$1$2, ');
    apply(new RegExp(`(^|${NW})(fragen|frage|wissen|weiß|sagen|sag|schauen|prüfen|klären|sehen|mitteilen)\\s+(ob|wann|wie|wo|warum|wer|was|welche)(?=$|${NW})`, 'gi'), '$1$2, $3');
    apply(new RegExp(`([${W}0-9§])\\s+(dass|weil|obwohl|damit|sodass|so dass|bevor|nachdem|während|sobald|falls|weshalb|wobei|aber|sondern|jedoch|allerdings|denn)(?=$|${NW})`, 'gi'),
      (_, prev, conj) => `${prev}, ${conj.toLowerCase() === 'so dass' ? 'sodass' : conj.toLowerCase()}`
    );
    apply(new RegExp(`([${W}0-9§])\\s+(um|ohne|anstatt|statt)\\s+([^,.!?;\\n]{2,65}?(?:(?:^|${NW})zu\\s+[a-zäöüß]{3,}|[a-zäöüß]{2,}zu[a-zäöüß]{3,}))`, 'gi'), '$1, $2 $3');
    apply(new RegExp(`([${W}0-9§])\\s+(oder|nicht wahr)\\s*([?!.]*)\\s*(?=$|\\n)`, 'gi'), '$1, $2$3');
    apply(new RegExp(`(^|${NW})(Montag|Dienstag|Mittwoch|Donnerstag|Freitag|Samstag|Sonntag)\\s+(den\\s+(?:§T\\d+§|\\d{1,2}\\.)|§T\\d+§|\\d{1,2}\\.)`, 'gi'), '$1$2, $3');

    // Substantive großschreiben (mit Verb-Schutz)
    apply(new RegExp(`(^|${NW})([${W}]{3,})(?=$|${NW})`, 'g'), (full, pre, word, offset) => {
      const lower = word.toLowerCase();
      if (!NOUN_SET.has(lower)) return full;
      const before = text.slice(Math.max(0, offset - 22), offset + pre.length).toLowerCase();
      if (AMBIGUOUS_NOUNS.has(lower)) {
        const hasArt = /(?:^|[^a-zäöüß])(der|die|das|den|dem|ein|eine|einen|mein|meine|dein|deine|ihr|ihre|unser|kein|vielen|herzlichen|besten|liebe|viele|zwei|drei|kurze|zum|beim)\s+$/.test(before);
        return hasArt ? pre + lower.charAt(0).toUpperCase() + lower.slice(1) : full;
      }
      const cap = lower.charAt(0).toUpperCase() + lower.slice(1);
      return word === cap ? full : pre + cap;
    });

    // Substantiv-Endungen nach Artikeln
    apply(new RegExp(`(^|${NW})(der|die|das|den|dem|des|ein|eine|einen|einem|einer|mein|meine|dein|deine|Ihr|Ihre|unser|kein|keine|diese|dieser|zur|zum|mit|für|bei|nach|vor|über)\\s+([a-zäöüß]{3,}(?:ung|ungen|heit|keit|schaft|tion|tät|ment|nis))(?=$|${NW})`, 'g'),
      (_, pre, art, noun) => `${pre}${art} ${noun.charAt(0).toUpperCase() + noun.slice(1)}`
    );

    apply(/,\s*,/g, ',');
    apply(/\.\s*,/g, '.');
    apply(/,\s*\./g, '.');
    apply(/\s+([,.!?;:])/g, '$1');
    apply(/[ \t]+/g, ' ');

    // Satzweise Großschreibung & Satzschlusszeichen (. ? ! …)
    const paras = text.split('\n').map((p) => {
      const tp = p.trim();
      if (!tp) return '';
      const segs = tp.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [tp];
      return segs.map((raw) => {
        const s = raw.trim();
        if (!s) return '';
        const em = s.match(/([.!?…]+)$/);
        let body = em ? s.slice(0, -em[1].length).trim() : s;
        let end = em ? em[1] : '';
        body = body.replace(/^([a-zäöüß])/, (c) => c.toUpperCase());
        if (!end) {
          end = classifySentenceEnd(body, tones);
          if (end) corrections += 1;
        } else if (end === '.') {
          const better = classifySentenceEnd(body, tones);
          if (better === '?' || better === '!') { end = better; corrections += 1; }
        }
        if (end === '…' && /[A-Za-zÄÖÜäöüß0-9§]$/.test(body)) return `${body} …`;
        return `${body}${end}`;
      }).filter(Boolean).join(' ');
    });

    text = restoreTokens(paras.join('\n').trim(), prot.tokens);
    return { text, corrections };
  }

  /* ==========================================================================
     5. NEU: Satz- & Sprechakt-orientierte Stil-Neuformulierung (v2.0)
     Formuliert Sätze als Ganzes natürlich um – ohne Flickwerk & ohne Zusatztext!
     ========================================================================== */
  function rewriteSentenceByIntent(sentence, { formality, tones, variant = 0 }) {
    const s = sentence.trim();
    if (!s) return '';

    const has = (t) => tones.includes(t);
    const isSie = formality === 'sie';
    const isFormal = has('formell');
    const isPro = has('professionell') && !has('locker');
    const isCasual = has('locker') && !isFormal;
    const isShort = has('kurz');
    const isWarm = has('freundlich') || has('wertschatzend');
    const isPersuasive = has('ueberzeugend');
    const isUrgent = has('dringend');

    let out = s;

    // A) Entschuldigung / Absage / Krankmeldung als ganzen Satz sauber umformulieren
    const sickMatch = out.match(/^(?:sorry,?\s*|entschuldig(?:e|en Sie)(?:\s+bitte)?,?\s*|tut mir leid,?\s*)?ich (?:bin|liege) (heute |morgen )?(?:leider )?(?:krank|flach)(?:\s+und\s+(?:kann|schaffe es)\s+(?:leider\s+)?nicht\s+(?:zum|am)\s+(meeting|treffen|termin|gespräch)(?:\s+(?:kommen|teilnehmen))?)?[.!?]?$/i);
    if (sickMatch) {
      const when = (sickMatch[1] || '').trim() || 'heute';
      const hasEvent = Boolean(sickMatch[2]);
      const eventWord = hasEvent ? (isFormal || isPro ? 'Termin' : 'Treffen') : '';
      if (isShort) {
        return hasEvent
          ? `Ich bin ${when} krank und kann nicht am ${eventWord} teilnehmen.`
          : `Ich bin ${when} leider krank.`;
      }
      if (isFormal) {
        return hasEvent
          ? `Ich bitte um Entschuldigung – aus gesundheitlichen Gründen kann ich ${when} leider nicht an unserem ${eventWord} teilnehmen.`
          : `Aus gesundheitlichen Gründen falle ich ${when} bedauerlicherweise aus.`;
      }
      if (isPro) {
        return hasEvent
          ? `Ich falle ${when} krankheitsbedingt leider aus und kann am ${eventWord} nicht teilnehmen.`
          : `Ich falle ${when} krankheitsbedingt leider aus.`;
      }
      if (isCasual) {
        return hasEvent
          ? `Sorry, ich liege ${when} leider flach und schaffe es nicht zum ${eventWord}.`
          : `Sorry, ich liege ${when} leider flach.`;
      }
      return hasEvent
        ? `Es tut mir leid, ich bin ${when} leider krank und schaffe es nicht zum ${eventWord}.`
        : `Es tut mir leid, ich bin ${when} leider krank.`;
    }

    // B) Bitten um Unterlagen / Zusendung („Kannst du mir ... schicken?“ / „Bitte schick mir ...“)
    const sendMatch = out.match(/^(?:bitte\s+)?(?:kannst du|können Sie|könntest du|könnten Sie|schick|schicke|senden Sie)\s+mir\s+(?:bitte\s+)?(?:kurz\s+)?(.+?)(?:\s+(?:schicken|zusenden|zukommen lassen|senden))?[?!.]?$/i);
    if (sendMatch && sendMatch[1] && sendMatch[1].length > 2) {
      const obj = sendMatch[1].replace(/\s+(?:schicken|zusenden|zukommen lassen|senden)$/i, '').trim();
      if (isShort) {
        return isSie
          ? `Bitte senden Sie mir ${obj}.`
          : `Bitte schick mir ${obj}.`;
      }
      if (isFormal) {
        return isSie
          ? (variant % 2 === 0
              ? `Wären Sie so freundlich, mir ${obj} zukommen zu lassen?`
              : `Ich wäre Ihnen sehr dankbar, wenn Sie mir ${obj} zusenden könnten.`)
          : `Wärst du so freundlich, mir ${obj} zuzusenden?`;
      }
      if (isPro) {
        return isSie
          ? (isUrgent
              ? `Bitte senden Sie mir ${obj} zeitnah zu.`
              : `Könnten Sie mir bitte ${obj} zusenden?`)
          : `Könntest du mir bitte ${obj} zusenden?`;
      }
      if (isCasual) {
        return isSie
          ? `Können Sie mir kurz ${obj} rüberschicken?`
          : (variant % 2 === 0 ? `Schickst du mir kurz ${obj} rüber?` : `Kannst du mir kurz ${obj} schicken?`);
      }
      if (isPersuasive) {
        return isSie
          ? `Senden Sie mir am besten direkt ${obj} zu.`
          : `Schick mir am besten direkt ${obj}.`;
      }
      if (isWarm) {
        return isSie
          ? `Ich würde mich sehr freuen, wenn Sie mir ${obj} zusenden könnten.`
          : `Könntest du mir bitte kurz ${obj} schicken?`;
      }
    }

    // C) Termin-Verschiebung / Rückfrage („Können wir ... verschieben?“)
    const moveMatch = out.match(/^(?:kannst du|können Sie|könntest du|könnten Sie|können wir)\s+(?:bitte\s+)?(?:das|unser|den)\s+(meeting|treffen|termin|gespräch)\s+(?:auf\s+.+?)?verschieben[?!.]?$/i);
    if (moveMatch) {
      const details = out.match(/auf\s+(.+?)\s+verschieben/i);
      const targetTime = details ? ` auf ${details[1]}` : '';
      const ev = isFormal || isPro ? 'Termin' : 'Treffen';
      if (isFormal) {
        return isSie
          ? `Wäre es möglich, unseren ${ev}${targetTime} zu verlegen?`
          : `Wäre es möglich, unser ${ev}${targetTime} zu verschieben?`;
      }
      if (isPro) {
        return `Können wir den ${ev}${targetTime} verschieben?`;
      }
      if (isCasual) {
        return `Wollen wir das ${ev}${targetTime} schieben?`;
      }
    }

    // D) Allgemeine stilistische Glättung auf Satzebene (saubere Phrasen, keine kaputte Grammatik!)
    if (isFormal) {
      const formalMap = [
        ['sorry', isSie ? 'Ich bitte um Entschuldigung' : 'Bitte entschuldige'],
        ['ich wollte kurz fragen', 'gerne möchte ich mich erkundigen'],
        ['ich wollte fragen', 'gerne möchte ich mich erkundigen'],
        ['ich will', 'ich möchte gerne'],
        ['ich brauche', 'ich benötige'],
        ['wir brauchen', 'wir benötigen'],
        ['wegen', 'bezüglich'],
        ['schicken', 'zukommen lassen'],
        ['klappt das', 'lässt sich dies einrichten'],
        ['klappt nicht', 'lässt sich leider nicht einrichten'],
        ['passt das', 'wäre dies für Sie passend'],
        ['super', 'sehr erfreulich'],
        ['cool', 'sehr erfreulich'],
        ['ok', 'in Ordnung'],
        ['mega', 'sehr'],
        ['echt', 'wirklich']
      ];
      for (const [a, b] of formalMap) out = replaceWord(out, a, (m) => keepCase(m, b));
    } else if (isPro) {
      const proMap = [
        ['sorry', isSie ? 'Entschuldigen Sie bitte' : 'Entschuldige bitte'],
        ['ich wollte mal fragen', 'ich habe eine kurze Rückfrage'],
        ['ich wollte kurz fragen', 'ich habe eine kurze Rückfrage'],
        ['guck mal', isSie ? 'bitte prüfen Sie' : 'bitte prüfe'],
        ['schau mal', isSie ? 'bitte prüfen Sie' : 'bitte prüfe'],
        ['Bescheid sagen', 'eine kurze Rückmeldung geben'],
        ['klappt nicht', 'lässt sich leider nicht umsetzen'],
        ['klappt das', 'lässt sich das einrichten'],
        ['cool', 'sehr gut'],
        ['mega', 'sehr'],
        ['echt', 'wirklich'],
        ['ok', 'in Ordnung']
      ];
      for (const [a, b] of proMap) out = replaceWord(out, a, (m) => keepCase(m, b));
    } else if (isCasual) {
      const casualMap = [
        ['zukommen lassen', 'rüberschicken'],
        ['bezüglich', 'wegen'],
        ['bedauerlicherweise', 'leider'],
        ['benötige', 'brauche'],
        ['benötigen', 'brauchen'],
        ['vereinbaren', 'ausmachen'],
        ['Entschuldigen Sie bitte', isSie ? 'Tut mir leid' : 'Sorry'],
        ['Entschuldige bitte', 'Sorry']
      ];
      for (const [a, b] of casualMap) out = replaceWord(out, a, (m) => keepCase(m, b));
    }

    if (isPersuasive) {
      for (const [a, b] of [
        ['vielleicht können wir', 'am besten sollten wir'],
        ['vielleicht könnten wir', 'ich schlage vor, dass wir'],
        ['ich glaube', 'ich bin überzeugt'],
        ['eventuell', 'direkt'],
        ['vielleicht', 'gezielt']
      ]) {
        out = replaceWord(out, a, (m) => keepCase(m, b));
      }
    }

    if (isUrgent) {
      for (const [a, b] of [
        ['irgendwann', 'zeitnah'],
        ['bald', 'möglichst kurzfristig'],
        ['bei Gelegenheit', 'zeitnah']
      ]) {
        out = replaceWord(out, a, (m) => keepCase(m, b));
      }
    }

    if (isShort) {
      for (const filler of ['eigentlich', 'sozusagen', 'irgendwie', 'halt eben', 'im Grunde genommen', 'wirklich sehr']) {
        out = replaceWord(out, filler, filler === 'wirklich sehr' ? 'sehr' : '');
      }
      out = out.replace(/\s{2,}/g, ' ').trim();
    }

    return out;
  }

  function deduplicateText(text) {
    if (!text) return '';
    const adverbs = ['bedauerlicherweise', 'leider', 'freundlicherweise', 'gerne', 'gern', 'bitte', 'kurz'];
    const seenSentences = new Set();

    return text
      .split('\n')
      .map((para) => {
        const tp = para.trim();
        if (!tp) return '';
        const prot = protectTokens(tp);
        const segs = prot.text.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [prot.text];
        const kept = [];

        for (const seg of segs) {
          let s = restoreTokens(seg.trim(), prot.tokens);
          if (!s) continue;

          for (const adv of adverbs) {
            let used = false;
            s = replaceWord(s, adv, (m) => {
              if (!used) { used = true; return m; }
              return '';
            });
          }
          s = s.replace(/\s{2,}/g, ' ').replace(/\s+([,.!?;:])/g, '$1').replace(/,\s*,/g, ',').trim();

          const norm = s.toLowerCase().replace(/[^a-zäöüß0-9]+/g, ' ').trim();
          if (norm && seenSentences.has(norm)) continue;
          if (norm) seenSentences.add(norm);
          kept.push(s);
        }
        return kept.join(' ');
      })
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /* ==========================================================================
     6. Anrede, Grußformel, Betreff & Emojis
     ========================================================================== */
  function buildSalutation({ mode, formality, salutation, recipientName, tones, variant = 0 }) {
    const name = (recipientName || '').trim();
    const has = (t) => tones.includes(t);
    const isFormal = has('formell') || (has('professionell') && formality === 'sie');
    const isCasual = has('locker') || has('humorvoll');

    if (salutation === 'damen-herren') {
      if (formality === 'sie') {
        return isCasual && !has('formell') ? 'Guten Tag zusammen,' : 'Sehr geehrte Damen und Herren,';
      }
      const opts = isCasual ? ['Hallo zusammen,', 'Hey zusammen,'] : ['Hallo zusammen,', 'Liebe alle,'];
      return opts[variant % opts.length];
    }

    const isHerr = salutation === 'herr';
    const title = isHerr ? 'Herr' : 'Frau';
    const fullFormal = name ? `${title} ${name}` : `${title} [Name]`;

    if (formality === 'sie') {
      if (isFormal && !isCasual) {
        const prefix = isHerr ? 'Sehr geehrter' : 'Sehr geehrte';
        const opts = mode === 'email'
          ? [`${prefix} ${fullFormal},`, `Guten Tag, ${fullFormal},`]
          : [`Guten Tag, ${fullFormal},`, `${prefix} ${fullFormal},`];
        return opts[variant % opts.length];
      }
      return [`Guten Tag, ${fullFormal},`, `Hallo ${fullFormal},`][variant % 2];
    } else {
      if (name) {
        if (isCasual && !has('formell')) return [`Hey ${name},`, `Hi ${name},`, `Hallo ${name},`][variant % 3];
        const dear = isHerr ? 'Lieber' : 'Liebe';
        return [`Hallo ${name},`, `${dear} ${name},`, `Hi ${name},`][variant % 3];
      }
      return isCasual ? ['Hey,', 'Hi,', 'Hallo,'][variant % 3] : ['Hallo,', 'Hi,'][variant % 2];
    }
  }

  function buildSignOff({ mode, formality, tones, senderName, variant = 0, hadExisting = false }) {
    const has = (t) => tones.includes(t);
    const name = (senderName || '').trim();

    if (mode === 'message' && !hadExisting && !name && has('kurz')) return '';

    let formula = '';
    if (formality === 'sie') {
      if (has('formell')) formula = ['Mit freundlichen Grüßen', 'Mit besten Grüßen'][variant % 2];
      else if (has('wertschatzend') || has('freundlich')) formula = ['Herzliche Grüße', 'Freundliche Grüße', 'Beste Grüße'][variant % 3];
      else if (has('locker')) formula = ['Viele Grüße', 'Beste Grüße'][variant % 2];
      else formula = ['Mit freundlichen Grüßen', 'Beste Grüße'][variant % 2];
    } else {
      if (has('formell') || has('professionell')) formula = ['Viele Grüße', 'Beste Grüße'][variant % 2];
      else if (has('wertschatzend')) formula = ['Herzliche Grüße', 'Alles Liebe', 'Liebe Grüße'][variant % 3];
      else if (has('locker') || has('humorvoll')) formula = ['Liebe Grüße', 'Bis bald', 'Viele Grüße'][variant % 3];
      else formula = ['Liebe Grüße', 'Viele Grüße'][variant % 2];
    }

    return name ? `${formula}\n${name}` : formula;
  }

  const LOWER_AFTER_COMMA = new Set([
    'ich', 'wir', 'es', 'vielen', 'herzlichen', 'bitte', 'danke', 'gerne', 'gern', 'leider',
    'heute', 'morgen', 'gestern', 'hiermit', 'anbei', 'für', 'mit', 'nach', 'vor', 'zu', 'zur',
    'zum', 'über', 'wegen', 'auf', 'in', 'im', 'am', 'um', 'bei', 'seit', 'da', 'weil', 'obwohl',
    'falls', 'wenn', 'können', 'könnten', 'kannst', 'könntest', 'haben', 'hätten', 'möchte',
    'würde', 'wären', 'wärst', 'entschuldigen', 'entschuldige', 'aus', 'senden', 'schick', 'schickst'
  ]);

  function lowercaseAfterComma(p) {
    return p.replace(/^([A-ZÄÖÜ][a-zäöüß]+)(?=$|[^A-Za-zÄÖÜäöüß])/, (w) => {
      if (/^(Sie|Ihnen|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihres)$/.test(w)) return w;
      return LOWER_AFTER_COMMA.has(w.toLowerCase()) ? w.charAt(0).toLowerCase() + w.slice(1) : w;
    });
  }

  const EMOJI_TOPICS = [
    { rx: /(danke|dankbar|super|toll)/i, e: '🙏' },
    { rx: /(termin|treffen|meeting|uhr|dienstag|mittwoch|donnerstag|freitag|montag|woche)/i, e: '📅' },
    { rx: /(geburtstag|glückwunsch|feier)/i, e: '🎉' },
    { rx: /(kaffee|essen|mittagessen)/i, e: '☕️' },
    { rx: /(krank|sorry|entschuldig|verschieben|leider)/i, e: '🙏' },
    { rx: /(unterlagen|anhang|dokument|pdf|angebot)/i, e: '📎' },
    { rx: /(dringend|eilig|wichtig|frist|zeitnah)/i, e: '⏰' },
    { rx: /(projekt|arbeit|team)/i, e: '💼' },
    { rx: /(urlaub|wochenende|sonne)/i, e: '☀️' }
  ];

  const TONE_EMOJI = {
    freundlich: '😊', professionell: '🤝', formell: '✨', locker: '👋',
    kurz: '⚡️', ueberzeugend: '🎯', wertschatzend: '💛', dringend: '⏰', humorvoll: '😄'
  };

  function pickEmojis(text, tones) {
    const out = [];
    for (const item of EMOJI_TOPICS) {
      if (item.rx.test(text) && !out.includes(item.e)) out.push(item.e);
      if (out.length >= 2) break;
    }
    for (const t of tones) {
      if (TONE_EMOJI[t] && !out.includes(TONE_EMOJI[t])) out.push(TONE_EMOJI[t]);
      if (out.length >= 3) break;
    }
    return out.length ? out : ['😊'];
  }

  function suggestSubject(rawText, tones) {
    const clean = (rawText || '').trim();
    const prefix = tones.includes('dringend') ? 'Wichtig: ' : '';
    if (!clean) return `${prefix}Kurze Nachricht`;
    if (/(termin|treffen|meeting|gespräch)/i.test(clean)) return `${prefix}Terminabstimmung`;
    if (/(danke|dankeschön)/i.test(clean)) return `${prefix}Vielen Dank`;
    if (/(geburtstag|glückwunsch)/i.test(clean)) return 'Alles Gute zum Geburtstag!';
    if (/(krank|absage|verschieben)/i.test(clean)) return `${prefix}Kurze Terminänderung`;
    if (/(angebot|anfrage|konditionen)/i.test(clean)) return `${prefix}Anfrage zu Ihrem Angebot`;
    if (/(unterlagen|anhang|dokument|freigabe)/i.test(clean)) return `${prefix}Unterlagen & Rückmeldung`;
    const words = proofreadGerman(clean, tones).text.replace(/[^A-Za-zÄÖÜäöüß0-9\s-]/g, '').split(/\s+/).filter(Boolean).slice(0, 5);
    return words.length ? `${prefix}${words.join(' ')}` : `${prefix}Kurze Rückmeldung`;
  }

  /* ==========================================================================
     7. Hauptfunktion: Lokale Neuformulierung (v2.0)
     ========================================================================== */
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

    const activeTones = tones.length ? tones : ['freundlich'];

    const salInfo = extractExistingSalutation(rawText);
    const signInfo = extractExistingSignOff(salInfo.body);

    const effRecipient = (recipientName || '').trim() || salInfo.name;
    const effSender = (senderName || '').trim() || signInfo.sender;
    const core = signInfo.body.trim();

    const greeting = buildSalutation({ mode, formality, salutation, recipientName: effRecipient, tones: activeTones, variant });
    const subject = (customSubject || '').trim() || suggestSubject(core || rawText, activeTones);

    if (!core) {
      return { subject, salutation: greeting, text: '', corrections: 0, previewEmojis: pickEmojis('', activeTones), engine: 'local' };
    }

    // 1. Du/Sie-Anpassung + Rechtschreibung/Zeichensetzung
    let working = convertFormality(core, formality);
    let corrections = working !== core ? 1 : 0;

    if (autoProofread) {
      const checked = proofreadGerman(working, activeTones);
      working = checked.text;
      corrections += checked.corrections;
    }

    // 2. Satz-für-Satz-Neuformulierung in die Ziel-Tonalität (ohne Zusatzsätze!)
    const rewrittenParas = working.split('\n').map((para) => {
      const tp = para.trim();
      if (!tp) return '';
      const prot = protectTokens(tp);
      const segs = prot.text.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [prot.text];
      return segs
        .map((seg) => {
          const restored = restoreTokens(seg.trim(), prot.tokens);
          return rewriteSentenceByIntent(restored, { formality, tones: activeTones, variant });
        })
        .filter(Boolean)
        .join(' ');
    });
    working = rewrittenParas.join('\n').trim();

    // 3. Finale Zeichensetzung & Duplikat-Schutz
    if (autoProofread) {
      working = proofreadGerman(working, activeTones).text;
    }
    working = deduplicateText(working);

    const signOff = buildSignOff({ mode, formality, tones: activeTones, senderName: effSender, variant, hadExisting: signInfo.found });
    const emojis = pickEmojis(core, activeTones);
    const isVeryFormal = activeTones.includes('formell') && mode === 'email';

    let finalGreeting = greeting;
    let finalBody = working;
    let finalSignOff = signOff;

    if (includeEmojis && emojis.length) {
      const e1 = emojis[0];
      const e2 = emojis[1] || e1;
      if (mode === 'message' && !isVeryFormal) {
        finalGreeting = `${greeting.replace(/,$/, '')} ${activeTones.includes('locker') || activeTones.includes('freundlich') ? '👋' : e1},`;
      }
      finalBody = `${finalBody} ${e1}`;
      if (finalSignOff && !isVeryFormal) {
        const lines = finalSignOff.split('\n');
        lines[0] = `${lines[0]} ${e2}`;
        finalSignOff = lines.join('\n');
      }
    }

    const bodyForMode = mode === 'email' ? lowercaseAfterComma(finalBody) : finalBody;
    const blocks = [finalGreeting, bodyForMode];
    if (finalSignOff) blocks.push(finalSignOff);

    return {
      subject: includeEmojis && !isVeryFormal && activeTones.includes('dringend') ? `⏰ ${subject}` : subject,
      salutation: greeting,
      text: blocks.join('\n\n'),
      corrections,
      previewEmojis: emojis,
      engine: 'local'
    };
  }

  /* ==========================================================================
     8. Google Gemini KI-Neuformulierung & Übersetzung (gemini-3.8-flash)
     ========================================================================== */
  async function generateWithGemini(options, apiKey, signal = null) {
    const activeTones = options.tones && options.tones.length ? options.tones : ['freundlich'];
    const toneList = activeTones
      .map((id) => {
        const t = TONES.find((x) => x.id === id);
        return t ? `${t.label} (${t.desc})` : id;
      })
      .join(' + ');

    const salInfo = extractExistingSalutation(options.rawText || '');
    const signInfo = extractExistingSignOff(salInfo.body);
    const effRecipient = (options.recipientName || '').trim() || salInfo.name;
    const effSender = (options.senderName || '').trim() || signInfo.sender;

    const salMap = { herr: 'Herr', frau: 'Frau', 'damen-herren': 'Damen und Herren' };
    const recipient =
      options.salutation === 'damen-herren'
        ? 'Damen und Herren'
        : `${salMap[options.salutation] || 'Herr'}${effRecipient ? ' ' + effRecipient : ''}`;

    const langObj = LANGUAGES.find((l) => l.code === (options.targetLanguage || 'de')) || LANGUAGES[0];
    const isTranslated = langObj.code !== 'de';

    const prompt = [
      'Du bist ein erstklassiger Schreib- und Stil-Assistent.',
      `Formuliere den vorhandenen Ausgangstext des Nutzers vollständig, natürlich und stilistisch hochwertig als ${
        options.mode === 'email' ? 'E-Mail' : 'Kurznachricht'
      }${isTranslated ? ` auf ${langObj.label} (${langObj.native})` : ' auf Deutsch'} neu.`,
      'REGELN:',
      '- Stimme den gesamten Text über Wortwahl, Satzbau und Ausdruck spürbar auf diese Tonalität(en) ab: ' + toneList + '.',
      '- Füge KEINE neuen Inhalte, KEINE ungefragten Einleitungs- oder Schlussfloskeln hinzu, die nicht im Ausgangstext stehen.',
      '- Prüfe, ob im Ausgangstext bereits Anrede oder Grußformel vorhanden sind: Verwende genau EINE passende Anrede und höchstens EINE passende Grußformel (keine Doppelungen, keine Satzwiederholungen).',
      `- Anredeform: ${options.formality === 'sie' ? 'Sie (förmlich)' : 'Du (persönlich)'} · Empfänger: ${recipient}.`,
      effSender ? `- Absendername: ${effSender}.` : '- Kein Absendername vorgegeben (keinen Platzhalter erfinden).',
      options.includeEmojis ? '- Füge sparsam passende Emojis ein.' : '- Verwende KEINE Emojis.',
      isTranslated
        ? `- Übersetze den gesamten Text inkl. Anrede, Betreff und Gruß idiomatisch und fehlerfrei auf ${langObj.label}.`
        : '- Perfekte deutsche Rechtschreibung (Duden), Grammatik und Zeichensetzung (, . ! ? : …; bei E-Mails nach Anredekomma kleinschreiben sofern kein Substantiv/Sie; kein Komma nach der Grußformel).',
      options.variant > 0 ? `- Erzeuge eine deutlich andere stilistische Variante #${options.variant + 1} bei gleichem Inhalt.` : '',
      `Antworte ausschließlich als JSON: {"subject": "${options.mode === 'email' ? 'Kurzer Betreff' : ''}", "text": "Fertiger Text"}`,
      '',
      `Ausgangstext:\n"""${options.rawText}"""`
    ]
      .filter(Boolean)
      .join('\n');

    const models = ['gemini-3.8-flash', 'gemini-2.5-flash'];
    let lastErr = null;

    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const opts = {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: options.variant > 0 ? 0.85 : 0.6
          }
        })
      };
      if (signal) opts.signal = signal;

      const res = await fetch(url, opts);
      if (!res.ok) {
        lastErr = new Error(`Gemini Fehler (${res.status})`);
        if (res.status === 401 || res.status === 403) throw lastErr;
        continue;
      }

      const data = await res.json();
      const rawJson = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawJson) continue;

      const parsed = JSON.parse(rawJson);
      const meta = generateLocal(options);
      return {
        subject: (options.customSubject || '').trim() || parsed.subject || meta.subject,
        salutation: meta.salutation,
        text: (parsed.text || meta.text).trim(),
        corrections: meta.corrections,
        previewEmojis: meta.previewEmojis,
        engine: 'gemini',
        model
      };
    }

    throw lastErr || new Error('Gemini API nicht erreichbar');
  }

  /* ==========================================================================
     9. Kostenlose Übersetzung (ohne API-Key, MyMemory API)
     ========================================================================== */
  function decodeEntities(str) {
    return String(str || '')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
  }

  function chunkText(text, maxLen = 440) {
    if (text.length <= maxLen) return [text];
    const parts = text.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [text];
    const chunks = [];
    let cur = '';
    for (const p of parts) {
      const t = p.trim();
      if (!t) continue;
      if ((cur + ' ' + t).trim().length <= maxLen) {
        cur = (cur + ' ' + t).trim();
      } else {
        if (cur) chunks.push(cur);
        cur = t;
      }
    }
    if (cur) chunks.push(cur);
    return chunks;
  }

  async function translateLine(line, lang, signal) {
    const trimmed = line.trim();
    if (!trimmed) return '';
    const chunks = chunkText(trimmed, 440);
    const results = [];
    for (const ch of chunks) {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(ch)}&langpair=de|${encodeURIComponent(lang)}`;
      const res = await fetch(url, signal ? { signal } : {});
      if (!res.ok) throw new Error(`Übersetzungsfehler (${res.status})`);
      const data = await res.json();
      const tr = data?.responseData?.translatedText;
      if (!tr || /MYMEMORY WARNING/i.test(tr)) throw new Error('Übersetzungsdienst ausgelastet');
      results.push(decodeEntities(tr).trim());
    }
    return results.join(' ');
  }

  async function translateResult(localRes, targetLang, signal = null) {
    if (!targetLang || targetLang === 'de') return localRes;

    const translateMultiLine = async (str) => {
      if (!str || !str.trim()) return '';
      const lines = str.split('\n');
      const out = [];
      for (const line of lines) {
        const t = line.trim();
        if (!t) { out.push(''); continue; }
        if (/^[A-ZÄÖÜ][a-zäöüß-]+$/.test(t) && out.length >= 2) { out.push(t); continue; }
        out.push(await translateLine(t, targetLang, signal));
      }
      return out.join('\n');
    };

    const [subject, text] = await Promise.all([
      localRes.subject ? translateMultiLine(localRes.subject) : Promise.resolve(''),
      localRes.text ? translateMultiLine(localRes.text) : Promise.resolve('')
    ]);

    return { ...localRes, subject: subject || localRes.subject, text: text || localRes.text, engine: 'translate' };
  }

  return {
    TONES,
    LANGUAGES,
    TEMPLATES,
    buildSalutation,
    proofreadGerman,
    generateLocal,
    generateWithGemini,
    translateResult
  };
})();
