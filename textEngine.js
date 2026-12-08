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
    { id: 'kurz', label: 'Kurz & Prägnant', desc: 'Kompakt und direkt auf den Punkt' },
    { id: 'ausfuehrlich', label: 'Ausführlich / Lang', desc: 'Strukturiert, klar und vollständig ausformuliert' },
    { id: 'formell', label: 'Formell / Höflich', desc: 'Gehoben, respektvoll und verbindlich' },
    { id: 'freundlich', label: 'Freundlich', desc: 'Warm, offen und sympathisch' },
    { id: 'persoenlich', label: 'Persönlich', desc: 'Authentisch, nahbar und menschlich' },
    { id: 'liebevoll', label: 'Liebevoll', desc: 'Herzlich, warmherzig und einfühlsam' },
    { id: 'amtlich', label: 'Amtlich / Behörde', desc: 'Sachlich, präzise und behördengerecht' }
  ];

  const LANGUAGES = [
    { code: 'de', label: 'Deutsch', native: 'Deutsch', flag: '🇩🇪', rtl: false, speech: 'de-DE' },
    { code: 'en', label: 'Englisch', native: 'English', flag: '🇬🇧', rtl: false, speech: 'en-US' },
    { code: 'tr', label: 'Türkisch', native: 'Türkçe', flag: '🇹🇷', rtl: false, speech: 'tr-TR' },
    { code: 'fr', label: 'Französisch', native: 'Français', flag: '🇫🇷', rtl: false, speech: 'fr-FR' },
    { code: 'es', label: 'Spanisch', native: 'Español', flag: '🇪🇸', rtl: false, speech: 'es-ES' },
    { code: 'it', label: 'Italienisch', native: 'Italiano', flag: '🇮🇹', rtl: false, speech: 'it-IT' },
    { code: 'nl', label: 'Niederländisch', native: 'Nederlands', flag: '🇳🇱', rtl: false, speech: 'nl-NL' },
    { code: 'pl', label: 'Polnisch', native: 'Polski', flag: '🇵🇱', rtl: false, speech: 'pl-PL' },
    { code: 'pt', label: 'Portugiesisch', native: 'Português', flag: '🇵🇹', rtl: false, speech: 'pt-PT' },
    { code: 'ar', label: 'Arabisch', native: 'العربية', flag: '🇸🇦', rtl: true, speech: 'ar-SA' },
    { code: 'ru', label: 'Russisch', native: 'Русский', flag: '🇷🇺', rtl: false, speech: 'ru-RU' },
    { code: 'ja', label: 'Japanisch', native: '日本語', flag: '🇯🇵', rtl: false, speech: 'ja-JP' }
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
      tones: ['formell', 'freundlich'],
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
      tones: ['persoenlich', 'kurz'],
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
      tones: ['liebevoll', 'persoenlich'],
      subject: 'Vielen Dank für deine Unterstützung',
      text: 'Vielen Dank für deine schnelle Hilfe gestern. Das hat mir wirklich sehr weitergeholfen und viel Zeit gespart.'
    },
    {
      id: 'anfrage',
      icon: '✉️',
      label: 'Anfrage zum Angebot',
      mode: 'email',
      formality: 'sie',
      salutation: 'neutral',
      recipientName: '',
      tones: ['formell'],
      subject: 'Anfrage zu Ihrem Angebot',
      text: 'Ich interessiere mich für Ihr aktuelles Angebot und hätte noch zwei Fragen zu den Konditionen und der Lieferzeit. Ich freue mich auf Ihre Rückmeldung.'
    },
    {
      id: 'behoerde',
      icon: '🏛️',
      label: 'Antrag / Behörde',
      mode: 'email',
      formality: 'sie',
      salutation: 'neutral',
      recipientName: '',
      tones: ['amtlich', 'formell'],
      subject: 'Nachreichung der angeforderten Unterlagen',
      text: 'Bezugnehmend auf Ihr Schreiben sende ich Ihnen anbei die angeforderten Unterlagen zur weiteren Bearbeitung. Bitte bestätigen Sie mir kurz den Eingang.'
    },
    {
      id: 'geburtstag',
      icon: '🎉',
      label: 'Geburtstagsgruß',
      mode: 'message',
      formality: 'du',
      salutation: 'frau',
      recipientName: 'Mia',
      tones: ['liebevoll', 'freundlich'],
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
    ['wegen dem projekt', 'wegen des Projekts'], ['wegen dem problem', 'wegen des Problems'],
    ['den unterricht nicht teilnehmen', 'nicht am Unterricht teilnehmen'],
    ['im unterricht nicht teilnehmen', 'nicht am Unterricht teilnehmen'],
    ['den unterricht teilnehmen', 'am Unterricht teilnehmen'],
    ['an den unterricht', 'am Unterricht'],
    ['die ganze woche', 'die ganze Woche'],
    ['den ganzen tag', 'den ganzen Tag'],
    ['der ganze tag', 'der ganze Tag']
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

    // Fälschlich großgeschriebene häufige Adjektive nach Artikeln (z. B. "die Ganze Woche" -> "die ganze Woche")
    apply(
      new RegExp(`(^|${NW})(der|die|das|den|dem|des|ein|eine|einen|einem|einer|mein|meine|dein|deine|ihr|ihre|unser|unsere)\\s+(Ganze|Ganzen|Ganzer|Gesamte|Gesamten|Nächste|Nächsten|Letzte|Letzten|Kommende|Kommenden|Gute|Guten|Schöne|Schönen|Kurze|Kurzen|Kleine|Kleinen|Große|Großen|Neue|Neuen|Wichtige|Wichtigen)\\s+([A-ZÄÖÜ][a-zäöüß]+)`, 'g'),
      (_, pre, art, adj, noun) => `${pre}${art} ${adj.toLowerCase()} ${noun}`
    );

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
     5. Vollständige Satz- & Stichpunkt-Neuformulierung (v3.0)
     Formuliert Stichpunkte & ganze Sätze fließend, grammatikalisch korrekt
     und spürbar passend zur gewählten Tonalität in 3 Varianten um.
     ========================================================================== */
  function toDassClause(sentence) {
    const clean = sentence.trim().replace(/[,.;!?]+$/, '').trim();
    // Nicht anwenden bei trennbaren Verben am Satzende (z. B. "... kommt am Montag an")
    if (/\s(an|auf|aus|ab|ein|mit|nach|vor|zu|zurück|weiter|weg|los|teil)$/i.test(clean)) return null;
    const m = clean.match(/^((?:Der|Die|Das|Ein|Eine|Unser|Unsere|Mein|Meine|Ihr|Ihre)\s+[A-ZÄÖÜ][a-zäöüß-]+|[A-ZÄÖÜa-zäöüß][A-Za-zÄÖÜäöüß-]+)\s+(kann|können|muss|müssen|wird|werden|ist|sind|hat|haben|möchte|möchten|darf|dürfen|soll|sollen|bleibt|fällt|kommt|fehlt|prüfen|senden|schicken)\s+(.+)$/);
    if (!m) return null;
    const rawSubj = m[1];
    const subj = /^(Ich|Wir|Er|Sie|Es|Man|Du|Ihr)$/.test(rawSubj) && rawSubj !== 'Sie'
      ? rawSubj.toLowerCase()
      : rawSubj.replace(/^(Der|Die|Das|Ein|Eine|Unser|Unsere|Mein|Meine)\s/, (a) => a.toLowerCase());
    const verb = m[2].toLowerCase();
    const rest = m[3].replace(/[,.;!?]+$/, '').trim();
    if (/(^|\s)(dass|weil|obwohl)\s/i.test(rest)) return null;
    return `dass ${subj} ${rest} ${verb}`;
  }

  function invertWithAdverb(adverb, sentence) {
    const clean = sentence.trim();
    const m = clean.match(/^(Ich|Wir|Er|Sie|Es|Man)\s+(prüfe|prüfen|sende|senden|schicke|schicken|kläre|klären|melde|melden|habe|haben|bin|sind|kann|können|werde|werden|möchte|möchten|reiche|reichen|bitte|bitten|danke|freue|freuen)\s+(.+)$/);
    if (!m) return null;
    const subj = m[1] === 'Sie' ? 'Sie' : m[1].toLowerCase();
    return `${adverb} ${m[2].toLowerCase()} ${subj} ${m[3]}`;
  }

  function addSimpleArticle(phrase) {
    if (/^(der|die|das|den|dem|ein|eine|einen|mein|meine|meinen|unser|unsere|unseren|ihr|ihre|ihren|dein|deine|deinen)\b/i.test(phrase)) {
      return phrase;
    }
    if (/^(Termin|Vertrag|Vorschlag|Antrag|Bericht)\b/i.test(phrase)) return `den ${phrase}`;
    if (/^(Treffen|Meeting|Gespräch|Angebot|Dokument|Projekt)\b/i.test(phrase)) return `das ${phrase}`;
    if (/^(Unterlagen|Dokumente|Fragen|Bestätigung|Rechnung|Anfrage|Nachricht)\b/i.test(phrase)) return `die ${phrase}`;
    return phrase;
  }

  function rewriteSentenceByIntent(sentence, { formality, tones, variant = 0, sentenceIndex = 0, totalSentences = 1 }) {
    const s = sentence.trim();
    if (!s) return '';

    const has = (t) => tones.includes(t);
    const isSie = formality === 'sie';
    const isOfficial = has('amtlich');
    const isFormal = has('formell') || isOfficial;
    const isPro = (has('professionell') || isOfficial) && !has('persoenlich') && !has('liebevoll');
    const isCasual = (has('persoenlich') || has('locker')) && !isFormal;
    const isShort = has('kurz') && !has('ausfuehrlich');
    const isDetailed = has('ausfuehrlich');
    const isWarm = has('freundlich') || has('liebevoll') || has('wertschatzend');
    const isLoving = has('liebevoll');
    const isPersuasive = has('ueberzeugend');
    const isUrgent = has('dringend');

    let out = s.replace(/[,.;!?]+$/, '').trim();

    // 0A) Unterrichts- / Schul- / Kurs- / Arbeitsabwesenheit einer Person (z. B. "Mert kann leider die ganze Woche nicht am Unterricht teilnehmen")
    const absMatch = out.match(/^([A-ZÄÖÜ][a-zäöüß-]+)\s+(?:kann|wird|muss)\s+(?:leider\s+)?(.+?)\s+(?:nicht\s+(?:am|an\s+dem|beim|in\s+der)\s+|dem\s+)?(Unterricht|Schule|Sportunterricht|Training|Kurs|Meeting|Termin|Praktikum)(?:\s+(?:nicht\s+)?(?:teilnehmen|besuchen|fernbleiben|erscheinen))?$/i);
    if (absMatch) {
      const person = absMatch[1];
      const whenRaw = absMatch[2].replace(/\bleider\b/gi, '').replace(/\s+/g, ' ').trim();
      const when = whenRaw || 'vorerst';
      const place = absMatch[3];
      const prep = /^schule$/i.test(place) ? 'die Schule' : `am ${place}`;
      const prepFern = /^schule$/i.test(place) ? 'der Schule' : `dem ${place}`;

      if (isShort) {
        return [
          `${person} kann ${when} leider nicht ${prep} teilnehmen.`,
          `${person} fehlt ${when} entschuldigt im ${place}.`,
          `${person} ist ${when} leider verhindert und nimmt nicht ${prep} teil.`
        ][variant % 3];
      }
      if (isOfficial || isFormal) {
        return [
          `Hiermit möchte ich ${isSie ? 'Ihnen' : 'dir'} mitteilen, dass ${person} ${when} leider nicht ${prep} teilnehmen kann.`,
          `Ich möchte ${isSie ? 'Sie' : 'dich'} darüber informieren, dass ${person} ${prepFern} ${when} bedauerlicherweise fernbleiben muss.`,
          `Leider muss ich ${person} für ${when} vom ${place} entschuldigen, da eine Teilnahme nicht möglich ist.`
        ][variant % 3];
      }
      if (isLoving || isCasual) {
        return [
          `Leider kann ${person} ${when} nicht ${prep} teilnehmen.`,
          `Ich wollte ${isSie ? 'Ihnen' : 'dir'} kurz Bescheid geben, dass ${person} ${when} leider nicht ${prep} dabei sein kann.`,
          `${person} schafft es ${when} leider nicht zum ${place}.`
        ][variant % 3];
      }
      return [
        `Ich möchte ${isSie ? 'Sie' : 'dich'} kurz informieren, dass ${person} ${when} leider nicht ${prep} teilnehmen kann.`,
        `Leider kann ${person} ${when} nicht ${prep} erscheinen.`,
        `Hiermit gebe ich ${isSie ? 'Ihnen' : 'dir'} Bescheid, dass ${person} ${when} vom ${place} entschuldigt ist.`
      ][variant % 3];
    }

    // 0B) Sportkarenz / Sportbefreiung / Befreiung für Zeitraum (z. B. "Sportkarenz für 14 Tage")
    const karenzMatch = out.match(/^(?:es\s+gilt\s+(?:eine\s+)?)?(Sportkarenz|Sportbefreiung|Befreiung(?:\s+vom\s+Sportunterricht)?|Krankschreibung|Pause|Schonung)(?:\s+(?:für|von|über)\s+(.+?))?$/i);
    if (karenzMatch) {
      const term = karenzMatch[1];
      const dur = (karenzMatch[2] || '').trim();
      const durDativ = dur.replace(/\b(\d+)\s+Tage\b/gi, '$1 Tagen').replace(/\b(\d+)\s+Monate\b/gi, '$1 Monaten');
      const lead = sentenceIndex > 0 ? ['Zudem', 'Darüber hinaus', 'Außerdem'][variant % 3] : '';
      const durFor = dur ? ` für ${dur}` : '';
      const durDauer = durDativ ? ` für die Dauer von ${durDativ}` : '';
      if (isShort) {
        return [
          `${lead ? lead + ' besteht ' : 'Es besteht '}eine ${term}${durFor}.`,
          `${lead ? lead + ' gilt ' : 'Es gilt '}eine ${term}${durFor}.`,
          `Eine ${term}${durFor} ist erforderlich.`
        ][variant % 3];
      }
      if (isOfficial || isFormal) {
        return [
          `${lead ? lead + ' besteht ' : 'Es besteht '}eine ${term}${durDauer}.`,
          `${lead ? lead + ' ist ' : 'Es ist '}${dur ? `für ${dur} ` : ''}eine ${term} erforderlich.`,
          `${lead ? lead + ' gilt ' : 'Es gilt '}eine ${term}${durFor}.`
        ][variant % 3];
      }
      return [
        `${lead ? lead + ' gilt ' : 'Es gilt '}eine ${term}${durFor}.`,
        `${lead ? lead + ' ist ' : 'Es ist '}eine ${term}${durDauer} nötig.`,
        `${lead ? lead + ' besteht ' : 'Es besteht '}eine ${term}${durFor}.`
      ][variant % 3];
    }

    // 0C) Bestätigung / Attest / Unterlagen wird/werden nachgereicht
    const docFollowMatch = out.match(/^(?:eine\s+|die\s+)?(ärztliche\s+)?(Bestätigung|Bescheinigung|Krankschreibung|Unterlagen|Dokumente|Attest|Nachweis)\s+(?:wird|werden|folgt|folgen)\s*(nachgereicht|nachgesendet|nachgeliefert|zugesendet|geschickt|eingereicht)?$/i);
    if (docFollowMatch) {
      const adj = (docFollowMatch[1] || '').trim();
      const doc = docFollowMatch[2];
      const isPlural = /^(Unterlagen|Dokumente)$/i.test(doc);
      const isNeut = /^Attest$/i.test(doc);
      const isMasc = /^Nachweis$/i.test(doc);
      const artDef = isPlural ? 'Die' : (isNeut ? 'Das' : (isMasc ? 'Der' : 'Die'));
      const artIndef = isPlural ? 'Entsprechende' : (isNeut ? 'Ein entsprechendes' : (isMasc ? 'Ein entsprechender' : 'Eine entsprechende'));
      const adjPart = adj ? `${adj} ` : '';
      const docFull = `${adjPart}${doc}`;
      const verbPass = isPlural ? 'werden' : 'wird';

      if (isShort) {
        return [
          `${artDef} ${docFull} ${verbPass} umgehend nachgereicht.`,
          `${artDef} ${docFull} reichen wir zeitnah nach.`,
          `${artIndef} ${docFull} folgt in Kürze.`
        ][variant % 3];
      }
      if (isOfficial || isFormal) {
        return [
          `${artDef} entsprechende ${docFull} ${verbPass} selbstverständlich umgehend nachgereicht.`,
          `${artIndef} ${docFull} lassen wir ${isSie ? 'Ihnen' : 'dir'} schnellstmöglich zukommen.`,
          `Selbstverständlich reichen wir ${artDef.toLowerCase()} ${docFull} umgehend nach.`
        ][variant % 3];
      }
      return [
        `${artDef} ${docFull} reichen wir selbstverständlich nach.`,
        `${artIndef} ${docFull} schicke ich ${isSie ? 'Ihnen' : 'dir'} so bald wie möglich nach.`,
        `${artDef} ${docFull} ${verbPass} natürlich noch nachgereicht.`
      ][variant % 3];
    }

    // 0D) Infinitiv-Stichpunkte (z. B. "Termin nächste Woche verschieben", "Unterlagen nachreichen")
    const infMatch = out.match(/^([A-ZÄÖÜa-zäöüß][^,.!?]{3,70}?)\s+(verschieben|verlegen|nachreichen|besprechen|klären|prüfen|bestätigen|absagen|stornieren|vereinbaren|senden|schicken|übermitteln|abstimmen)$/i);
    if (infMatch && !/^(ich|wir|er|sie|es|du|ihr|können|könnten|kannst|möchte|möchten|bitte|würde|würden|sollen|wollen)\b/i.test(out)) {
      const obj = addSimpleArticle(infMatch[1].trim());
      const verb = infMatch[2].toLowerCase();
      if (sentenceIndex === 0) {
        if (isFormal || isOfficial) {
          return [
            `Gerne möchte ich ${obj} ${verb}.`,
            `Ich möchte mich erkundigen, ob wir ${obj} ${verb} können.`,
            `Hiermit möchte ich anfragen, ob wir ${obj} ${verb} können.`
          ][variant % 3];
        }
        return [
          `Ich würde gerne ${obj} ${verb}.`,
          `Können wir ${obj} ${verb}?`,
          `Lass${isSie ? 'en Sie' : ''} uns gerne ${obj} ${verb}.`
        ][variant % 3];
      } else {
        if (isFormal || isOfficial) {
          return [
            `Zudem möchte ich ${obj} ${verb}.`,
            `Darüber hinaus werde ich ${obj} ${verb}.`,
            `Außerdem möchte ich ${obj} gerne ${verb}.`
          ][variant % 3];
        }
        return [
          `Außerdem möchte ich ${obj} ${verb}.`,
          `Zudem werde ich ${obj} ${verb}.`,
          `Darüber hinaus können wir ${obj} ${verb}.`
        ][variant % 3];
      }
    }

    // Restore original punctuation for full-sentence rules below
    out = s;

    // A) Entschuldigung / Absage / Krankmeldung als ganzen Satz sauber umformulieren
    const sickMatch = out.match(/^(?:sorry,?\s*|entschuldig(?:e|en Sie)(?:\s+bitte)?,?\s*|tut mir leid,?\s*)?ich (?:bin|liege) (heute |morgen )?(?:leider )?(?:krank|flach)(?:\s+und\s+(?:kann|schaffe es)\s+(?:leider\s+)?nicht\s+(?:zum|am)\s+(meeting|treffen|termin|gespräch)(?:\s+(?:kommen|teilnehmen))?)?[.!?]?$/i);
    if (sickMatch) {
      const when = (sickMatch[1] || '').trim() || 'heute';
      const hasEvent = Boolean(sickMatch[2]);
      const eventWord = hasEvent ? (isFormal || isPro ? 'Termin' : 'Treffen') : '';
      if (isShort) {
        const opts = hasEvent
          ? [
              `Ich bin ${when} krank und kann nicht am ${eventWord} teilnehmen.`,
              `Ich falle ${when} krankheitsbedingt beim ${eventWord} aus.`,
              `Leider bin ich ${when} krank und muss den ${eventWord} absagen.`
            ]
          : [
              `Ich bin ${when} leider krank.`,
              `Ich falle ${when} krankheitsbedingt aus.`,
              `Ich muss mich für ${when} krankmelden.`
            ];
        return opts[variant % opts.length];
      }
      if (isOfficial || isFormal) {
        const opts = hasEvent
          ? [
              `Hiermit teile ich mit, dass ich ${when} krankheitsbedingt leider nicht am ${eventWord} teilnehmen kann.`,
              `Ich bitte um Entschuldigung – aus gesundheitlichen Gründen kann ich ${when} leider nicht an unserem ${eventWord} teilnehmen.`,
              `Aus gesundheitlichen Gründen ist mir eine Teilnahme am ${eventWord} ${when} bedauerlicherweise nicht möglich.`
            ]
          : [
              `Aus gesundheitlichen Gründen falle ich ${when} bedauerlicherweise aus.`,
              `Hiermit melde ich mich für ${when} aus gesundheitlichen Gründen ab.`,
              `Bedauerlicherweise bin ich ${when} krankheitsbedingt verhindert.`
            ];
        return opts[variant % opts.length];
      }
      if (isLoving) {
        const opts = hasEvent
          ? [
              `Es tut mir wirklich sehr leid, aber ich bin ${when} leider krank und schaffe es nicht zu unserem ${eventWord}.`,
              `Ich wäre so gern dabei gewesen, liege aber ${when} leider krank im Bett und muss unser ${eventWord} absagen.`,
              `Leider hat es mich ${when} erwischt und ich kann nicht zu unserem ${eventWord} kommen.`
            ]
          : [
              `Leider hat es mich ${when} erwischt und ich bin krank.`,
              `Es tut mir leid, ich liege ${when} leider krank im Bett.`,
              `Ich bin ${when} leider nicht fit und muss mich auskurieren.`
            ];
        return opts[variant % opts.length];
      }
      if (isCasual) {
        const opts = hasEvent
          ? [
              `Sorry, ich bin ${when} leider krank und schaffe es nicht zum ${eventWord}.`,
              `Tut mir leid, mich hat es ${when} erwischt – ich kann leider nicht zum ${eventWord} kommen.`,
              `Ich liege ${when} leider flach und muss unser ${eventWord} absagen.`
            ]
          : [
              `Sorry, ich liege ${when} leider flach.`,
              `Mich hat es ${when} leider erwischt, ich bin krank.`,
              `Ich bin ${when} leider krank und muss pausieren.`
            ];
        return opts[variant % opts.length];
      }
      const warmOpts = hasEvent
        ? [
            `Es tut mir leid, ich bin ${when} leider krank und schaffe es nicht zum ${eventWord}.`,
            `Leider falle ich ${when} krankheitsbedingt aus und kann nicht am ${eventWord} teilnehmen.`,
            `Ich muss für ${when} leider absagen, da ich krank bin und nicht zum ${eventWord} kommen kann.`
          ]
        : [
            `Es tut mir leid, ich bin ${when} leider krank.`,
            `Leider bin ich ${when} krankheitsbedingt verhindert.`,
            `Ich muss mich für ${when} leider krankmelden.`
          ];
      return warmOpts[variant % warmOpts.length];
    }

    // B) Bitten um Unterlagen / Zusendung („Kannst du mir ... schicken?“ / „Bitte schick mir ...“)
    const sendMatch = out.match(/^(?:bitte\s+)?(?:kannst du|können Sie|könntest du|könnten Sie|schick|schicke|senden Sie)\s+mir\s+(?:bitte\s+)?(?:kurz\s+)?(.+?)(?:\s+(?:schicken|zusenden|zukommen lassen|senden))?[?!.]?$/i);
    if (sendMatch && sendMatch[1] && sendMatch[1].length > 2) {
      const obj = sendMatch[1].replace(/\s+(?:schicken|zusenden|zukommen lassen|senden)$/i, '').trim();
      if (isShort) {
        const opts = isSie
          ? [`Bitte senden Sie mir ${obj}.`, `Könnten Sie mir kurz ${obj} senden?`, `Bitte lassen Sie mir ${obj} zukommen.`]
          : [`Bitte schick mir ${obj}.`, `Kannst du mir kurz ${obj} schicken?`, `Schick mir bitte ${obj}.`];
        return opts[variant % opts.length];
      }
      if (isOfficial || isFormal) {
        const opts = isSie
          ? [
              `Ich bitte Sie, mir ${obj} zukommen zu lassen.`,
              `Wären Sie so freundlich, mir ${obj} zuzusenden?`,
              `Ich wäre Ihnen sehr dankbar, wenn Sie mir ${obj} übermitteln könnten.`
            ]
          : [
              `Könntest du mir bitte ${obj} zusenden?`,
              `Wärst du so freundlich, mir ${obj} zukommen zu lassen?`,
              `Ich wäre dir dankbar, wenn du mir ${obj} schicken könntest.`
            ];
        return opts[variant % opts.length];
      }
      if (isCasual || isLoving) {
        const opts = isSie
          ? [
              `Könnten Sie mir bei Gelegenheit ${obj} schicken?`,
              `Ich würde mich freuen, wenn Sie mir kurz ${obj} senden könnten.`,
              `Hätten Sie die Möglichkeit, mir ${obj} zuzusenden?`
            ]
          : [
              `Kannst du mir kurz ${obj} schicken?`,
              `Magst du mir bei Gelegenheit ${obj} rüberschicken?`,
              `Wäre super, wenn du mir ${obj} schicken könntest.`
            ];
        return opts[variant % opts.length];
      }
      if (isWarm) {
        const opts = isSie
          ? [
              `Könnten Sie mir bitte ${obj} zusenden?`,
              `Ich würde mich sehr freuen, wenn Sie mir ${obj} zukommen lassen könnten.`,
              `Hätten Sie kurz Zeit, mir ${obj} zu schicken?`
            ]
          : [
              `Könntest du mir bitte kurz ${obj} schicken?`,
              `Ich würde mich sehr freuen, wenn du mir ${obj} schicken könntest.`,
              `Hast du kurz Zeit, mir ${obj} zuzusenden?`
            ];
        return opts[variant % opts.length];
      }
    }

    // C) Termin-Verschiebung / Rückfrage („Können wir ... verschieben?“)
    const moveMatch = out.match(/^(?:kannst du|können Sie|könntest du|könnten Sie|können wir)\s+(?:bitte\s+)?(?:das|unser|den)\s+(meeting|treffen|termin|gespräch)\s+(?:auf\s+.+?)?verschieben[?!.]?$/i);
    if (moveMatch) {
      const details = out.match(/auf\s+(.+?)\s+verschieben/i);
      const targetTime = details ? ` auf ${details[1]}` : '';
      const ev = isFormal || isPro ? 'Termin' : 'Treffen';
      if (isOfficial || isFormal) {
        const opts = isSie
          ? [
              `Wäre es möglich, unseren ${ev}${targetTime} zu verlegen?`,
              `Ich möchte höflich anfragen, ob wir unseren ${ev}${targetTime} verschieben können.`,
              `Lässt sich unser ${ev} bei Ihnen${targetTime} verschieben?`
            ]
          : [
              `Wäre es möglich, unser ${ev}${targetTime} zu verschieben?`,
              `Könnten wir unser ${ev}${targetTime} verlegen?`,
              `Passt es dir, wenn wir unser ${ev}${targetTime} verschieben?`
            ];
        return opts[variant % opts.length];
      }
      if (isCasual || isLoving) {
        const opts = [
          `Können wir unser ${ev}${targetTime} verschieben?`,
          `Passt es ${isSie ? 'Ihnen' : 'dir'}, wenn wir das ${ev}${targetTime} verlegen?`,
          `Wollen wir das ${ev}${targetTime} schieben?`
        ];
        return opts[variant % opts.length];
      }
      const opts = [
        `Können wir den ${ev}${targetTime} verschieben?`,
        `Wäre es für ${isSie ? 'Sie' : 'dich'} in Ordnung, das ${ev}${targetTime} zu verlegen?`,
        `Lässt sich unser ${ev}${targetTime} verschieben?`
      ];
      return opts[variant % opts.length];
    }

    // D) Allgemeine stilistische Glättung & Varianten-Variation auf Satzebene
    if (isOfficial) {
      const officialMap = [
        ['sorry', isSie ? 'Ich bitte um Entschuldigung' : 'Bitte entschuldige'],
        ['ich wollte kurz fragen', 'hiermit erkundige ich mich'],
        ['ich wollte fragen', 'hiermit möchte ich anfragen'],
        ['ich will', 'ich beantrage beziehungsweise wünsche'],
        ['ich brauche', 'ich benötige'],
        ['wir brauchen', 'wir benötigen'],
        ['wegen', 'bezüglich'],
        ['schicken', 'übermitteln'],
        ['zusenden', 'übermitteln'],
        ['klappt das', 'ist dies umsetzbar'],
        ['klappt nicht', 'ist leider nicht möglich'],
        ['super', 'erfreulich'],
        ['cool', 'erfreulich'],
        ['ok', 'einverstanden']
      ];
      for (const [a, b] of officialMap) out = replaceWord(out, a, (m) => keepCase(m, b));
    } else if (isFormal) {
      const formalMap = [
        ['sorry', isSie ? 'Ich bitte um Entschuldigung' : 'Bitte entschuldige'],
        ['ich wollte kurz fragen', variant === 1 ? 'gerne möchte ich kurz nachfragen' : 'gerne möchte ich mich erkundigen'],
        ['ich wollte fragen', variant === 1 ? 'ich möchte höflich nachfragen' : 'gerne möchte ich mich erkundigen'],
        ['ich will', 'ich möchte gerne'],
        ['ich brauche', 'ich benötige'],
        ['wir brauchen', 'wir benötigen'],
        ['wegen', variant === 2 ? 'hinsichtlich' : 'bezüglich'],
        ['schicken', variant === 2 ? 'zusenden' : 'zukommen lassen'],
        ['klappt das', 'lässt sich dies einrichten'],
        ['klappt nicht', 'lässt sich leider nicht einrichten'],
        ['passt das', isSie ? 'wäre dies für Sie passend' : 'wäre dies für dich passend'],
        ['super', 'sehr erfreulich'],
        ['cool', 'sehr erfreulich'],
        ['ok', 'in Ordnung'],
        ['mega', 'sehr'],
        ['echt', 'wirklich']
      ];
      for (const [a, b] of formalMap) out = replaceWord(out, a, (m) => keepCase(m, b));
    } else if (isCasual || isLoving) {
      const casualMap = [
        ['zukommen lassen', variant === 2 ? 'schicken' : 'rüberschicken'],
        ['übermitteln', 'schicken'],
        ['bezüglich', 'wegen'],
        ['bedauerlicherweise', 'leider'],
        ['benötige', 'brauche'],
        ['benötigen', 'brauchen'],
        ['vereinbaren', variant === 1 ? 'abstimmen' : 'ausmachen'],
        ['Entschuldigen Sie bitte', isSie ? 'Tut mir leid' : 'Sorry'],
        ['Entschuldige bitte', variant === 1 ? 'Tut mir leid' : 'Sorry']
      ];
      for (const [a, b] of casualMap) out = replaceWord(out, a, (m) => keepCase(m, b));
    } else {
      // Freundlich / Standard mit sanfter Varianten-Nuance
      if (variant === 1) {
        for (const [a, b] of [
          ['ich wollte kurz fragen', 'ich habe eine kurze Frage'],
          ['schicken', 'zusenden'],
          ['Bescheid sagen', 'kurz Rückmeldung geben'],
          ['klappt das', 'lässt sich das einrichten']
        ]) {
          out = replaceWord(out, a, (m) => keepCase(m, b));
        }
      } else if (variant === 2) {
        for (const [a, b] of [
          ['ich möchte', 'ich würde gerne'],
          ['können wir', 'wäre es möglich, dass wir'],
          ['vielen Dank', 'herzlichen Dank'],
          ['super', 'wunderbar']
        ]) {
          out = replaceWord(out, a, (m) => keepCase(m, b));
        }
      }
    }

    if (isDetailed && variant > 0) {
      for (const [a, b] of [
        ['kurz', 'in Ruhe'],
        ['Infos', 'Informationen'],
        ['Info', 'Information']
      ]) {
        out = replaceWord(out, a, (m) => keepCase(m, b));
      }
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

    // E) Aktive Satzstruktur-Neuformulierung für allgemeine Sätze (damit sich V1/V2/V3 & Tonalitäten klar vom Original abheben!)
    if (out === s && !/[?]$/.test(out)) {
      const dass = toDassClause(out);
      if (sentenceIndex === 0 && dass && !/^(hiermit|gerne möchte|ich möchte (?:Sie|dich|Ihnen|dir))/i.test(out)) {
        if (isOfficial) {
          out = [
            `Hiermit teile ich ${isSie ? 'Ihnen' : 'dir'} mit, ${dass}.`,
            `Hiermit möchte ich ${isSie ? 'Sie' : 'dich'} darüber informieren, ${dass}.`,
            `Ich darf ${isSie ? 'Ihnen' : 'dir'} hiermit mitteilen, ${dass}.`
          ][variant % 3];
        } else if (isFormal) {
          out = [
            `Gerne möchte ich ${isSie ? 'Ihnen' : 'dir'} mitteilen, ${dass}.`,
            `Ich möchte ${isSie ? 'Sie' : 'dich'} darüber informieren, ${dass}.`,
            `Hiermit gebe ich ${isSie ? 'Ihnen' : 'dir'} kurz Bescheid, ${dass}.`
          ][variant % 3];
        } else if (isDetailed) {
          out = [
            `Ich möchte ${isSie ? 'dir' : 'dir'} kurz mitteilen, ${dass}.`.replace(isSie ? 'dir' : '__', isSie ? 'Ihnen' : '__'),
            `Gerne gebe ich ${isSie ? 'Ihnen' : 'dir'} die Information weiter, ${dass}.`,
            `Ich wollte ${isSie ? 'Sie' : 'dich'} kurz wissen lassen, ${dass}.`
          ][variant % 3];
        } else if (variant === 1) {
          out = `Ich wollte ${isSie ? 'Ihnen' : 'dir'} kurz Bescheid geben, ${dass}.`;
        } else if (variant === 2) {
          out = `Gerne informiere ich ${isSie ? 'Sie' : 'dich'} darüber, ${dass}.`;
        }
      } else if (sentenceIndex > 0 && totalSentences > 1 && variant > 0 && !/^(zudem|außerdem|darüber hinaus|des weiteren|selbstverständlich|vielen dank|bitte)/i.test(out)) {
        const adv = variant === 1 ? 'Zudem' : 'Außerdem';
        const inverted = invertWithAdverb(adv, out);
        if (inverted) {
          out = inverted;
        } else if (dass) {
          out = `${variant === 1 ? 'Darüber hinaus gilt,' : 'Zudem möchte ich erwähnen,'} ${dass}.`;
        }
      }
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
    const isOfficial = has('amtlich');
    const isFormal = has('formell') || isOfficial || (has('professionell') && formality === 'sie');
    const isCasual = has('persoenlich') || has('locker') || has('humorvoll');
    const isLoving = has('liebevoll');

    if (salutation === 'neutral' || salutation === 'damen-herren') {
      if (formality === 'sie') {
        if (isOfficial) return ['Sehr geehrte Damen und Herren,', 'Sehr geehrte Damen und Herren,', 'Guten Tag,'][variant % 3];
        if (isFormal) return ['Sehr geehrte Damen und Herren,', 'Guten Tag,', 'Guten Tag, sehr geehrte Damen und Herren,'][variant % 3];
        return ['Guten Tag,', 'Hallo,', 'Sehr geehrte Damen und Herren,'][variant % 3];
      }
      return isLoving
        ? ['Hallo,', 'Hey,', 'Hallo ihr Lieben,'][variant % 3]
        : ['Hallo,', 'Hi,', 'Hey,'][variant % 3];
    }

    const isHerr = salutation === 'herr';
    const title = isHerr ? 'Herr' : 'Frau';
    const fullFormal = name ? `${title} ${name}` : `${title} [Name]`;

    if (formality === 'sie') {
      const prefix = isHerr ? 'Sehr geehrter' : 'Sehr geehrte';
      if (isOfficial) {
        return [`${prefix} ${fullFormal},`, `${prefix} ${fullFormal},`, `Guten Tag, ${fullFormal},`][variant % 3];
      }
      if (isFormal && !isCasual) {
        const opts = mode === 'email'
          ? [`${prefix} ${fullFormal},`, `Guten Tag, ${fullFormal},`, `${prefix} ${fullFormal},`]
          : [`Guten Tag, ${fullFormal},`, `${prefix} ${fullFormal},`, `Hallo ${fullFormal},`];
        return opts[variant % opts.length];
      }
      if (isLoving) {
        const dear = isHerr ? 'Lieber' : 'Liebe';
        return [`${dear} ${fullFormal},`, `Guten Tag, ${fullFormal},`, `Hallo ${fullFormal},`][variant % 3];
      }
      return [`Guten Tag, ${fullFormal},`, `Hallo ${fullFormal},`, `${prefix} ${fullFormal},`][variant % 3];
    } else {
      if (name) {
        const dear = isHerr ? 'Lieber' : 'Liebe';
        if (isLoving) return [`${dear} ${name},`, `Hallo ${name},`, `Hey ${name},`][variant % 3];
        if (isCasual && !has('formell')) return [`Hey ${name},`, `Hallo ${name},`, `Hi ${name},`][variant % 3];
        return [`Hallo ${name},`, `${dear} ${name},`, `Hi ${name},`][variant % 3];
      }
      return isCasual ? ['Hey,', 'Hallo,', 'Hi,'][variant % 3] : ['Hallo,', 'Hi,', 'Hey,'][variant % 3];
    }
  }

  function buildSignOff({ mode, formality, tones, senderName, variant = 0, hadExisting = false }) {
    const has = (t) => tones.includes(t);
    const name = (senderName || '').trim();

    if (mode === 'message' && !hadExisting && !name) {
      if (has('kurz') || variant === 0) return '';
    }

    let formula = '';
    if (formality === 'sie') {
      if (has('amtlich')) formula = ['Mit freundlichen Grüßen', 'Hochachtungsvoll', 'Mit freundlichen Grüßen'][variant % 3];
      else if (has('formell')) formula = ['Mit freundlichen Grüßen', 'Mit besten Grüßen', 'Freundliche Grüße'][variant % 3];
      else if (has('liebevoll') || has('freundlich')) formula = ['Herzliche Grüße', 'Freundliche Grüße', 'Beste Grüße'][variant % 3];
      else formula = ['Mit freundlichen Grüßen', 'Beste Grüße', 'Viele Grüße'][variant % 3];
    } else {
      if (has('amtlich') || has('formell')) formula = ['Viele Grüße', 'Beste Grüße', 'Freundliche Grüße'][variant % 3];
      else if (has('liebevoll')) formula = ['Alles Liebe', 'Herzliche Grüße', 'Ganz liebe Grüße'][variant % 3];
      else if (has('persoenlich')) formula = ['Liebe Grüße', 'Bis bald', 'Viele Grüße'][variant % 3];
      else formula = ['Liebe Grüße', 'Viele Grüße', 'Beste Grüße'][variant % 3];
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
    freundlich: '😊', formell: '✨', kurz: '⚡️', ausfuehrlich: '📝',
    persoenlich: '👋', liebevoll: '💛', amtlich: '📄'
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

  function suggestSubject(rawText, tones, variant = 0) {
    const clean = (rawText || '').trim();
    const prefix = tones.includes('dringend') ? 'Wichtig: ' : '';
    if (!clean) return `${prefix}Kurze Nachricht`;

    const nameMatch = clean.match(/^([A-ZÄÖÜ][a-zäöüß]{2,18})\s+(?:kann|ist|hat|muss|wird|fehlt|bleibt)\b/);
    const person = nameMatch && !/^(Ich|Wir|Sie|Der|Die|Das|Ein|Eine|Heute|Morgen|Leider|Bitte)$/i.test(nameMatch[1]) ? nameMatch[1] : '';

    if (/(unterricht|schule|sportkarenz|sportbefreiung)/i.test(clean)) {
      const hasSport = /(sportkarenz|sportbefreiung)/i.test(clean);
      const who = person ? `${person}: ` : '';
      const opts = hasSport
        ? [
            `${who}Entschuldigung & Sportkarenz`,
            `${who}Unterrichtsabwesenheit und Sportbefreiung`,
            `Information zur Abwesenheit${person ? ` von ${person}` : ''} & Sportkarenz`
          ]
        : [
            `${who}Entschuldigung vom Unterricht`,
            `${who}Abwesenheitsmeldung`,
            `Information zur Unterrichtsabwesenheit${person ? ` von ${person}` : ''}`
          ];
      return `${prefix}${opts[variant % opts.length]}`;
    }
    if (/(bestätigung|attest|bescheinigung)/i.test(clean)) {
      return `${prefix}${['Nachreichung der Bestätigung', 'Information & Bestätigung', 'Kurze Mitteilung & Nachweis'][variant % 3]}`;
    }
    if (/(termin|treffen|meeting|gespräch)/i.test(clean)) {
      return `${prefix}${['Terminabstimmung', 'Rückfrage zum Termin', 'Terminvorschlag'][variant % 3]}`;
    }
    if (/(danke|dankeschön)/i.test(clean)) return `${prefix}Vielen Dank`;
    if (/(geburtstag|glückwunsch)/i.test(clean)) return 'Alles Gute zum Geburtstag!';
    if (/(krank|absage|verschieben)/i.test(clean)) {
      return `${prefix}${['Kurze Terminänderung', 'Abwesenheitsmeldung', 'Kurze Rückmeldung'][variant % 3]}`;
    }
    if (/(angebot|anfrage|konditionen)/i.test(clean)) return `${prefix}Anfrage zu Ihrem Angebot`;
    if (/(unterlagen|anhang|dokument|freigabe)/i.test(clean)) return `${prefix}Unterlagen & Rückmeldung`;

    const words = proofreadGerman(clean, tones).text.replace(/[^A-Za-zÄÖÜäöüß0-9\s-]/g, '').split(/\s+/).filter(Boolean).slice(0, 6);
    const stopEnd = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'und', 'oder', 'mit', 'für', 'von', 'zu', 'am', 'im', 'in', 'ganze', 'ganzen', 'sehr', 'leider']);
    while (words.length > 2 && stopEnd.has(words[words.length - 1].toLowerCase())) words.pop();
    return words.length ? `${prefix}${words.join(' ')}` : `${prefix}Kurze Rückmeldung`;
  }

  /* ==========================================================================
     7. Hauptfunktion: Lokale Neuformulierung (v3.0)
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
    const subject = (customSubject || '').trim() || suggestSubject(core || rawText, activeTones, variant);

    if (!core) {
      return { subject, salutation: greeting, text: '', corrections: 0, previewEmojis: pickEmojis('', activeTones), engine: 'local' };
    }

    // 1. Du/Sie-Anpassung + Rechtschreibung/Zeichensetzung (Zeilenend-Kommas bei Stichpunkten bereinigen)
    let working = convertFormality(core, formality)
      .split('\n')
      .map((l) => l.trim().replace(/,\s*$/, ''))
      .join('\n');
    let corrections = working !== core ? 1 : 0;

    if (autoProofread) {
      const checked = proofreadGerman(working, activeTones);
      working = checked.text;
      corrections += checked.corrections;
    }

    // 2. Prüfen ob Stichpunkte (mehrere kurze Zeilen) vorliegen -> zusammenhängend ausformulieren!
    const rawLines = working.split('\n').map((l) => l.trim()).filter(Boolean);
    const isBulletNotes = rawLines.length >= 2 && rawLines.every((l) => l.length <= 95);

    if (isBulletNotes) {
      const rewritten = rawLines
        .map((line, idx) => rewriteSentenceByIntent(line, {
          formality,
          tones: activeTones,
          variant,
          sentenceIndex: idx,
          totalSentences: rawLines.length
        }))
        .filter(Boolean);
      working = rewritten.join(' ').trim();
    } else {
      let globalIdx = 0;
      const rewrittenParas = working.split('\n').map((para) => {
        const tp = para.trim();
        if (!tp) return '';
        const prot = protectTokens(tp);
        const segs = prot.text.match(/[^.!?…]+(?:[.!?…]+|$)/g) || [prot.text];
        return segs
          .map((seg) => {
            const restored = restoreTokens(seg.trim(), prot.tokens);
            const res = rewriteSentenceByIntent(restored, {
              formality,
              tones: activeTones,
              variant,
              sentenceIndex: globalIdx,
              totalSentences: segs.length
            });
            globalIdx += 1;
            return res;
          })
          .filter(Boolean)
          .join(' ');
      });
      working = rewrittenParas.join('\n').trim();
    }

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
        finalGreeting = `${greeting.replace(/,$/, '')} ${activeTones.includes('persoenlich') || activeTones.includes('liebevoll') || activeTones.includes('freundlich') ? '👋' : e2},`;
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

  function generateLocalVariants(options) {
    const baseTones = options.tones && options.tones.length ? [...options.tones] : ['formell'];
    const v0 = generateLocal({ ...options, tones: baseTones, variant: 0 });
    const v1 = generateLocal({ ...options, tones: baseTones, variant: 1 });
    const v2 = generateLocal({ ...options, tones: baseTones, variant: 2 });

    const variants = [v0, v1, v2].map((v) => ({
      subject: options.mode === 'email' ? v.subject : '',
      body: v.text
    }));

    return {
      variants,
      salutation: v0.salutation,
      previewEmojis: v0.previewEmojis,
      engine: 'local'
    };
  }

  /* ==========================================================================
     8. Google Gemini KI-Neuformulierung & Übersetzung (3 Varianten — v3.0)
     - Aktuelle reale Modell-IDs (gemini-2.5-flash, gemini-3.6-flash, ...)
     - Kein veralteter temperature-Parameter (verhindert 400 auf Gemini 3.5/3.6)
     - Filtert Thinking-Parts sauber aus candidates[0].content.parts heraus
     - Erzwingt vollständige Neuformulierung statt wörtlicher Übernahme
     ========================================================================== */
  function extractGeminiJsonText(data) {
    const parts = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts) || !parts.length) return '';
    const answerParts = parts
      .filter((p) => p && !p.thought && typeof p.text === 'string' && p.text.trim())
      .map((p) => p.text);
    const raw = (answerParts.length ? answerParts : parts.map((p) => p?.text || '')).join('\n').trim();
    return raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  }

  async function generateVariantsWithGemini(options, apiKey, signal = null) {
    const cleanKey = String(apiKey || '').trim();
    if (!cleanKey) throw new Error('Kein Gemini API-Schlüssel hinterlegt');

    const activeTones = options.tones && options.tones.length ? options.tones : ['formell'];
    const toneList = activeTones
      .map((id) => {
        const t = TONES.find((x) => x.id === id);
        return t ? `${t.label} (${t.desc})` : id;
      })
      .join(', ');

    const salInfo = extractExistingSalutation(options.rawText || '');
    const signInfo = extractExistingSignOff(salInfo.body);
    const effRecipient = (options.recipientName || '').trim() || salInfo.name;
    const effSender = (options.senderName || '').trim() || signInfo.sender;

    const salMap = { herr: 'Herr', frau: 'Frau', neutral: 'Neutral', 'damen-herren': 'Damen und Herren' };
    const recipient =
      options.salutation === 'neutral' || options.salutation === 'damen-herren' || !effRecipient
        ? (options.formality === 'sie' ? 'neutrale Anrede (z. B. "Guten Tag," oder "Sehr geehrte Damen und Herren,")' : 'neutrale Anrede (z. B. "Hallo,")')
        : `${salMap[options.salutation] || 'Frau'} ${effRecipient}`;

    const langObj = LANGUAGES.find((l) => l.code === (options.targetLanguage || 'de')) || LANGUAGES[0];
    const isTranslated = langObj.code !== 'de';

    const prompt = [
      'Du bist ein erstklassiger professioneller Texter und Stil-Experte.',
      `AUFGABE: Formuliere den GESAMTEN Ausgangstext des Nutzers vollständig in flüssige, zusammenhängende, natürlich klingende Sätze als ${
        options.mode === 'email' ? 'E-Mail' : 'Kurznachricht'
      }${isTranslated ? ` auf ${langObj.label} (${langObj.native})` : ' auf Deutsch'} neu.`,
      'WICHTIGSTE REGEL — VOLLSTÄNDIGE NEUFORMULIERUNG:',
      '- Übernimm den Ausgangstext NIEMALS wörtlich und lass KEINE Stichpunkte, Fragmente oder holprigen Formulierungen stehen!',
      '- Verbinde Stichpunkte und kurze Zeilen zu einem eleganten, flüssigen Fließtext mit stimmigen Übergängen.',
      '- Stimme Wortwahl, Satzbau, Höflichkeitsgrad und Ausdruck im GESAMTEN Text spürbar auf diese Tonalität(en) ab: ' + toneList + '.',
      '- Behalte alle Fakten, Namen, Daten, Zeiträume und Informationen vollständig bei, erfinde aber keine fremden Fakten hinzu.',
      'WEITERE REGELN:',
      '- Erzeuge GENAU 3 deutlich unterschiedliche, vollständig ausformulierte Varianten (Variante 1: klar & klassisch, Variante 2: besonders flüssig & stilvoll, Variante 3: eigenständig & ausdrucksstark).',
      `- Modus: ${options.mode === 'email' ? 'E-Mail mit genau EINER passenden Anrede, ausformuliertem Haupttext und genau EINER passenden Grußformel' : 'Kurznachricht (Chat/SMS), kein Betreff, keine förmliche Grußformel nötig'}.`,
      `- Ansprache: konsequent "${options.formality === 'sie' ? 'Sie (Sie/Ihnen/Ihr großgeschrieben)' : 'du (du/dir/dein)'}" in allen 3 Varianten.`,
      options.mode === 'email'
        ? `- Anrede: ${recipient}. Betreff: ${options.customSubject && options.customSubject.trim() ? `basiert auf "${options.customSubject.trim()}", sinnvoll ausformuliert` : 'schlage für jede Variante einen prägnanten, passenden Betreff vor (NICHT einfach die ersten Wörter des Textes abschneiden!)'}.`
        : '',
      effSender ? `- Absendername: ${effSender}.` : '- Kein Absendername vorgegeben (keinen Platzhalter erfinden).',
      '- Prüfe ob im Ausgangstext schon Anrede oder Gruß stehen, damit es KEINE doppelten Anreden, KEINE doppelten Grüße und KEINE Satzwiederholungen gibt.',
      options.includeEmojis ? '- Füge sparsam passende Emojis ein.' : '- Verwende KEINE Emojis.',
      isTranslated
        ? `- Übersetze alle 3 Varianten (inkl. Betreff, Anrede und Gruß) idiomatisch und fehlerfrei auf ${langObj.label}.`
        : '- Korrigiere ausnahmslos alle Rechtschreib-, Grammatik- und Zeichensetzungsfehler nach Duden (z. B. Groß-/Kleinschreibung von Adjektiven, Präpositionen, Kommasetzung).',
      'Antworte ausschließlich als valides JSON im Format: {"variants":[{"subject":"...","body":"..."},{"subject":"...","body":"..."},{"subject":"...","body":"..."}]}. Bei Nachrichten ist subject = "".',
      '',
      `Ausgangstext:\n"""${options.rawText}"""`
    ]
      .filter(Boolean)
      .join('\n');

    const schemaConfig = {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          variants: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                subject: { type: 'STRING' },
                body: { type: 'STRING' }
              },
              required: ['subject', 'body']
            }
          }
        },
        required: ['variants']
      }
    };

    const models = ['gemini-2.5-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-2.0-flash'];
    let lastErr = null;

    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(cleanKey)}`;

      for (const genConfig of [schemaConfig, { responseMimeType: 'application/json' }]) {
        const fetchOpts = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: genConfig
          })
        };
        if (signal) fetchOpts.signal = signal;

        let res;
        try {
          res = await fetch(url, fetchOpts);
        } catch (netErr) {
          if (netErr && netErr.name === 'AbortError') throw netErr;
          lastErr = new Error('Netzwerkfehler bei Gemini API');
          break;
        }

        if (!res.ok) {
          let detail = '';
          try {
            const errJson = await res.json();
            detail = errJson?.error?.message ? `: ${errJson.error.message}` : '';
          } catch (_) {}
          lastErr = new Error(`Gemini Fehler (${res.status})${detail}`);
          if (res.status === 401 || res.status === 403) throw lastErr;
          if (res.status === 400 && genConfig === schemaConfig) continue;
          break;
        }

        const data = await res.json();
        const rawJson = extractGeminiJsonText(data);
        if (!rawJson) {
          lastErr = new Error(`Leere Antwort von ${model}`);
          continue;
        }

        let parsed;
        try {
          const m = rawJson.match(/\{[\s\S]*\}/);
          parsed = JSON.parse(m ? m[0] : rawJson);
        } catch (_) {
          lastErr = new Error(`Ungültiges JSON von ${model}`);
          continue;
        }

        const fallback = generateLocalVariants(options);
        const list = Array.isArray(parsed.variants) ? parsed.variants.slice(0, 3) : [];
        if (!list.length) {
          lastErr = new Error(`Keine Varianten von ${model}`);
          continue;
        }

        const variants = [0, 1, 2].map((idx) => {
          const item = list[idx] || list[list.length - 1];
          return {
            subject: options.mode === 'email' ? String(item.subject || fallback.variants[idx].subject).trim() : '',
            body: String(item.body || item.text || fallback.variants[idx].body).trim()
          };
        });

        return {
          variants,
          salutation: fallback.salutation,
          previewEmojis: fallback.previewEmojis,
          engine: 'gemini',
          model
        };
      }
    }

    throw lastErr || new Error('Gemini API nicht erreichbar');
  }

  let cachedFastSpec = null;

  async function fetchWithTimeout(url, opts, timeoutMs = 7500) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    let timer = null;
    const parentSignal = opts.signal;
    const onParentAbort = () => { if (ctrl) ctrl.abort(); };

    if (parentSignal) {
      if (parentSignal.aborted) {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        throw err;
      }
      parentSignal.addEventListener('abort', onParentAbort, { once: true });
    }
    if (ctrl) {
      timer = setTimeout(() => ctrl.abort(), timeoutMs);
    }

    try {
      return await fetch(url, ctrl ? { ...opts, signal: ctrl.signal } : opts);
    } catch (e) {
      if (parentSignal && parentSignal.aborted) {
        const err = new Error('Aborted');
        err.name = 'AbortError';
        throw err;
      }
      if (e && e.name === 'AbortError') {
        throw new Error('Zeitüberschreitung bei Gemini API');
      }
      throw e;
    } finally {
      if (timer) clearTimeout(timer);
      if (parentSignal) parentSignal.removeEventListener('abort', onParentAbort);
    }
  }

  async function generateWithGemini(options, apiKey, signal = null) {
    const cleanKey = String(apiKey || '').trim();
    if (!cleanKey) throw new Error('Kein Gemini API-Schlüssel hinterlegt');

    const activeTones = options.tones && options.tones.length ? options.tones : ['formell'];
    const toneList = activeTones
      .map((id) => TONES.find((x) => x.id === id)?.label || id)
      .join(', ');

    const salInfo = extractExistingSalutation(options.rawText || '');
    const signInfo = extractExistingSignOff(salInfo.body);
    const effRecipient = (options.recipientName || '').trim() || salInfo.name;
    const effSender = (options.senderName || '').trim() || signInfo.sender;

    const salMap = { herr: 'Herr', frau: 'Frau', neutral: 'Neutral', 'damen-herren': 'Damen und Herren' };
    const recipient =
      options.salutation === 'neutral' || options.salutation === 'damen-herren' || !effRecipient
        ? (options.formality === 'sie' ? 'neutral (z. B. Guten Tag, / Sehr geehrte Damen und Herren,)' : 'neutral (z. B. Hallo,)')
        : `${salMap[options.salutation] || 'Frau'} ${effRecipient}`;

    const srcLangObj = LANGUAGES.find((l) => l.code === (options.sourceLanguage || 'de')) || LANGUAGES[0];
    const langObj = LANGUAGES.find((l) => l.code === (options.targetLanguage || 'de')) || LANGUAGES[0];
    const isTranslateMode = options.mode === 'translate';
    const prev = (options.previousText || '').trim();

    const prompt = isTranslateMode
      ? [
          `Übersetze den folgenden Text präzise, natürlich und idiomatisch von ${srcLangObj.label} (${srcLangObj.native}) nach ${langObj.label} (${langObj.native}).`,
          `Tonalität: ${toneList}. Ansprache: ${options.formality === 'sie' ? 'Sie / höflich' : 'Du / locker'}.`,
          `Alle Fakten und Absätze bewahren, perfekte Rechtschreibung/Grammatik in ${langObj.label}, keine Erklärungen oder Kommentare hinzufügen. ${options.includeEmojis ? 'Passende Emojis beibehalten oder sparsam nutzen.' : 'Keine neuen Emojis hinzufügen.'}`,
          prev ? `Alternative, ebenso natürliche Übersetzung erstellen (anderer Satzbau/Wortwahl als vorher): """${prev.slice(0, 350)}"""` : '',
          'Nur JSON: {"subject":"","body":"..."}',
          `Text:\n"""${options.rawText}"""`
        ].filter(Boolean).join('\n')
      : [
          `Formuliere den gesamten Text als ${options.mode === 'email' ? 'E-Mail' : 'Kurznachricht'} auf ${langObj.label} komplett neu (keine wörtliche Übernahme, Stichpunkte zu flüssigem Text verbinden, perfekte Rechtschreibung/Grammatik, alle Fakten bewahren, keine neuen Fakten erfinden).`,
          `Tonalität: ${toneList}. Ansprache: ${options.formality === 'sie' ? 'Sie' : 'Du'}.`,
          options.mode === 'email'
            ? `Anrede: ${recipient}. Betreff: ${options.customSubject && options.customSubject.trim() ? options.customSubject.trim() : 'kurz & passend vorschlagen'}.`
            : 'Kein Betreff (subject=""), keine förmliche Grußformel nötig.',
          effSender ? `Absender: ${effSender}.` : 'Kein Absender-Platzhalter.',
          `Genau 1 Anrede, höchstens 1 Gruß (keine Doppelungen). ${options.includeEmojis ? 'Sparsam passende Emojis.' : 'Keine Emojis.'}`,
          prev ? `Neu formulieren (anderer Satzbau/Wortwahl als vorher): """${prev.slice(0, 350)}"""` : '',
          'Nur JSON: {"subject":"...","body":"..."}',
          `Text:\n"""${options.rawText}"""`
        ].filter(Boolean).join('\n');

    const baseSpecs = [
      { id: 'gemini-3.5-flash-lite', thinkingConfig: { thinkingLevel: 'MINIMAL' } },
      { id: 'gemini-2.5-flash-lite', thinkingConfig: { thinkingBudget: 0 } },
      { id: 'gemini-2.5-flash', thinkingConfig: { thinkingBudget: 0 } },
      { id: 'gemini-2.0-flash', thinkingConfig: null }
    ];

    const specs = cachedFastSpec
      ? [cachedFastSpec, ...baseSpecs.filter((s) => s.id !== cachedFastSpec.id)]
      : baseSpecs;

    const baseGenConfig = {
      responseMimeType: 'application/json',
      maxOutputTokens: 700,
      responseSchema: {
        type: 'OBJECT',
        properties: {
          subject: { type: 'STRING' },
          body: { type: 'STRING' }
        },
        required: ['subject', 'body']
      }
    };

    let lastErr = null;

    for (const spec of specs) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${spec.id}:generateContent?key=${encodeURIComponent(cleanKey)}`;
      const primaryConfig = spec.thinkingConfig
        ? { ...baseGenConfig, thinkingConfig: spec.thinkingConfig }
        : baseGenConfig;
      const configs = spec.thinkingConfig ? [primaryConfig, { responseMimeType: 'application/json', maxOutputTokens: 700 }] : [primaryConfig];

      for (const genConfig of configs) {
        const fetchOpts = {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: genConfig
          })
        };
        if (signal) fetchOpts.signal = signal;

        let res;
        try {
          res = await fetchWithTimeout(url, fetchOpts, 7500);
        } catch (netErr) {
          if (netErr && netErr.name === 'AbortError') throw netErr;
          lastErr = netErr instanceof Error ? netErr : new Error('Netzwerkfehler bei Gemini API');
          break;
        }

        if (!res.ok) {
          let detail = '';
          try {
            const errJson = await res.json();
            detail = errJson?.error?.message ? `: ${errJson.error.message}` : '';
          } catch (_) {}
          lastErr = new Error(`Gemini Fehler (${res.status})${detail}`);
          if (res.status === 401 || res.status === 403) throw lastErr;
          if (res.status === 400 && genConfig === primaryConfig && configs.length > 1) continue;
          break;
        }

        const data = await res.json();
        const rawJson = extractGeminiJsonText(data);
        if (!rawJson) {
          lastErr = new Error(`Leere Antwort von ${spec.id}`);
          continue;
        }

        let parsed;
        try {
          const m = rawJson.match(/\{[\s\S]*\}/);
          parsed = JSON.parse(m ? m[0] : rawJson);
        } catch (_) {
          lastErr = new Error(`Ungültiges JSON von ${spec.id}`);
          continue;
        }

        const body = String(parsed.body || parsed.text || '').trim();
        if (!body) {
          lastErr = new Error(`Leerer Text von ${spec.id}`);
          continue;
        }

        cachedFastSpec = spec;
        const fallbackSubject = options.mode === 'email'
          ? ((options.customSubject || '').trim() || suggestSubject(options.rawText, activeTones, options.variant || 0))
          : '';

        return {
          subject: options.mode === 'email' ? String(parsed.subject || fallbackSubject).trim() : '',
          salutation: '',
          text: body,
          corrections: 0,
          previewEmojis: [],
          engine: 'gemini',
          model: spec.id
        };
      }
    }

    cachedFastSpec = null;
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

  async function translateLine(line, lang, signal, sourceLang = 'de') {
    const trimmed = line.trim();
    if (!trimmed) return '';
    const src = sourceLang || 'de';
    if (src === lang) return trimmed;
    const chunks = chunkText(trimmed, 440);
    const results = [];
    for (const ch of chunks) {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(ch)}&langpair=${encodeURIComponent(src)}|${encodeURIComponent(lang)}`;
      const res = await fetch(url, signal ? { signal } : {});
      if (!res.ok) throw new Error(`Übersetzungsfehler (${res.status})`);
      const data = await res.json();
      const tr = data?.responseData?.translatedText;
      if (!tr || /MYMEMORY WARNING/i.test(tr)) throw new Error('Übersetzungsdienst ausgelastet');
      results.push(decodeEntities(tr).trim());
    }
    return results.join(' ');
  }

  async function translateMultiLine(str, targetLang, signal, sourceLang = 'de') {
    if (!str || !str.trim()) return '';
    const src = sourceLang || 'de';
    if (src === targetLang) return str.trim();
    const lines = str.split('\n');
    const out = [];
    for (const line of lines) {
      const t = line.trim();
      if (!t) { out.push(''); continue; }
      if (src === 'de' && /^[A-ZÄÖÜ][a-zäöüß-]+$/.test(t) && out.length >= 2) { out.push(t); continue; }
      out.push(await translateLine(t, targetLang, signal, src));
    }
    return out.join('\n');
  }

  async function translateText(rawText, sourceLang, targetLang, signal = null) {
    const src = sourceLang || 'de';
    const tgt = targetLang || 'en';
    if (!rawText || !rawText.trim()) return { subject: '', text: '', engine: 'translate' };
    if (src === tgt) return { subject: '', text: rawText.trim(), engine: 'translate' };
    const translated = await translateMultiLine(rawText, tgt, signal, src);
    return { subject: '', text: translated || rawText.trim(), engine: 'translate' };
  }

  async function translateResult(localRes, targetLang, signal = null, sourceLang = 'de') {
    const src = sourceLang || 'de';
    if (!targetLang || targetLang === src) return localRes;
    const [subject, text] = await Promise.all([
      localRes.subject ? translateMultiLine(localRes.subject, targetLang, signal, src) : Promise.resolve(''),
      localRes.text ? translateMultiLine(localRes.text, targetLang, signal, src) : Promise.resolve('')
    ]);
    return { ...localRes, subject: subject || localRes.subject, text: text || localRes.text, engine: 'translate' };
  }

  async function translateVariants(localBundle, targetLang, signal = null, sourceLang = 'de') {
    const src = sourceLang || 'de';
    if (!targetLang || targetLang === src) return localBundle;
    const translated = [];
    for (const v of localBundle.variants) {
      const [subject, body] = await Promise.all([
        v.subject ? translateMultiLine(v.subject, targetLang, signal, src) : Promise.resolve(''),
        v.body ? translateMultiLine(v.body, targetLang, signal, src) : Promise.resolve('')
      ]);
      translated.push({ subject: subject || v.subject, body: body || v.body });
    }
    return { ...localBundle, variants: translated, engine: 'translate' };
  }

  return {
    TONES,
    LANGUAGES,
    TEMPLATES,
    buildSalutation,
    proofreadGerman,
    generateLocal,
    generateLocalVariants,
    generateWithGemini,
    generateVariantsWithGemini,
    translateText,
    translateResult,
    translateVariants
  };
})();
