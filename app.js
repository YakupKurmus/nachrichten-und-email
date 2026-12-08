/* ==========================================================================
   app.js — TextFlow Controller (v4.2 — Lovable Mobile UI in Blautönen)
   Eine Variante + Neu generieren · Einheitliches Teilen (Mail / WhatsApp / Teilen)
   ========================================================================== */

(() => {
  const DRAFTS_KEY = 'textflow_drafts_v2';
  const PREFS_KEY = 'textflow_prefs_v3';

  const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

  const PALETTES = [
    { id: 'blau', label: 'Blautöne', swatch: 'linear-gradient(135deg, #2563eb, #38bdf8)', darkMeta: '#050914', lightMeta: '#eef5ff' },
    { id: 'grau', label: 'Grautöne', swatch: 'linear-gradient(135deg, #475569, #cbd5e1)', darkMeta: '#0a0c10', lightMeta: '#f1f3f6' },
    { id: 'lila', label: 'Lilatöne', swatch: 'linear-gradient(135deg, #9333ea, #d8b4fe)', darkMeta: '#10081c', lightMeta: '#f7f2ff' },
    { id: 'violett', label: 'Violetttöne', swatch: 'linear-gradient(135deg, #5b21b6, #818cf8)', darkMeta: '#0b071c', lightMeta: '#f3f1ff' },
    { id: 'gruen', label: 'Grüntöne', swatch: 'linear-gradient(135deg, #059669, #34d399)', darkMeta: '#04120c', lightMeta: '#effdf6' },
    { id: 'tuerkis', label: 'Türkistöne', swatch: 'linear-gradient(135deg, #0d9488, #2dd4bf)', darkMeta: '#041216', lightMeta: '#eefdfa' },
    { id: 'orange', label: 'Orangetöne', swatch: 'linear-gradient(135deg, #ea580c, #fbbf24)', darkMeta: '#160a04', lightMeta: '#fff7ed' },
    { id: 'braun', label: 'Brauntöne', swatch: 'linear-gradient(135deg, #8b4c24, #d99b66)', darkMeta: '#130c08', lightMeta: '#faf4ef' },
    { id: 'olive', label: 'Olivetöne', swatch: 'linear-gradient(135deg, #5c7520, #b5d15c)', darkMeta: '#0d1107', lightMeta: '#f6f8ef' },
    { id: 'beige', label: 'Beigetöne', swatch: 'linear-gradient(135deg, #9c7e54, #ecd4b2)', darkMeta: '#15120d', lightMeta: '#faf6ef' }
  ];

  const state = {
    view: 'home', // 'home' | 'controls' | 'result'
    mode: 'email', // 'email' | 'message' | 'translate'
    recipientEmail: '',
    salutation: 'frau', // 'frau' | 'herr' | 'neutral'
    recipientName: '',
    formality: 'sie', // 'du' | 'sie'
    customSubject: '',
    rawText: '',
    tones: ['formell'],
    autoProofread: true,
    includeEmojis: false,
    targetLanguage: 'de', // Zielsprache für E-Mail/Nachricht
    sourceLanguage: 'de', // Ausgangssprache im Übersetzen-Modus (Von)
    translateTarget: 'en', // Zielsprache im Übersetzen-Modus (Nach)
    dictationLanguage: 'auto', // 'auto' (folgt ausgewählter Sprache) oder Sprachcode
    langPickerSlot: 'target', // 'source' | 'target'
    senderName: '',
    geminiApiKey: '',
    theme: 'dark',
    palette: 'blau',
    loading: false,
    result: null, // { subject, body } | null
    attempt: 0,
    lastEngine: 'local', // 'gemini' | 'local' | 'fallback'
    lastGeminiError: '',
    isRecording: false,
    menuOpen: false,
    tonePopOpen: false,
    sheetType: null, // 'design' | 'translate' | 'templates' | 'settings' | null
    drafts: []
  };

  const $ = (id) => document.getElementById(id);

  const el = {
    metaThemeColor: $('meta-theme-color'),
    btnMenuPill: $('btn-menu-pill'),
    menuPillLabel: $('menu-pill-label'),
    menuBackdrop: $('menu-backdrop'),
    floatingMenu: $('floating-menu'),
    fmenuAi: $('fmenu-ai'),
    fmenuAiLabel: $('fmenu-ai-label'),
    fmenuModeEmail: $('fmenu-mode-email'),
    fmenuModeMessage: $('fmenu-mode-message'),
    fmenuModeTranslate: $('fmenu-mode-translate'),
    fmenuOpenControls: $('fmenu-open-controls'),
    fmenuOpenDesign: $('fmenu-open-design'),
    fmenuDesignLabel: $('fmenu-design-label'),
    fmenuOpenTranslate: $('fmenu-open-translate'),
    fmenuLangLabel: $('fmenu-lang-label'),
    fmenuOpenTemplates: $('fmenu-open-templates'),
    fmenuOpenSettings: $('fmenu-open-settings'),
    fmenuReset: $('fmenu-reset'),
    btnTheme: $('btn-theme'),
    iconSun: $('icon-sun'),
    iconMoon: $('icon-moon'),

    // View 1: Home Composer
    heroTitle: $('hero-title'),
    homeModeMessage: $('home-mode-message'),
    homeModeEmail: $('home-mode-email'),
    homeModeTranslate: $('home-mode-translate'),
    homeTranslateBar: $('home-translate-bar'),
    homeSrcLangBtn: $('home-src-lang-btn'),
    homeSrcFlag: $('home-src-flag'),
    homeSrcName: $('home-src-name'),
    homeSwapLangs: $('home-swap-langs'),
    homeTgtLangBtn: $('home-tgt-lang-btn'),
    homeTgtFlag: $('home-tgt-flag'),
    homeTgtName: $('home-tgt-name'),
    dictationLive: $('dictation-live'),
    dictationInterim: $('dictation-interim'),
    inputText: $('input-text'),
    btnComposerPlus: $('btn-composer-plus'),
    btnClear: $('btn-clear'),
    tonePopoverAnchor: $('tone-popover-anchor'),
    btnToneTrigger: $('btn-tone-trigger'),
    composerToneLabel: $('composer-tone-label'),
    toneBackdrop: $('tone-backdrop'),
    tonePopover: $('tone-popover'),
    popDu: $('pop-du'),
    popSie: $('pop-sie'),
    popoverToneList: $('popover-tone-list'),
    btnDictate: $('btn-dictate'),
    iconMic: $('icon-mic'),
    iconMicOff: $('icon-mic-off'),
    micLangBadge: $('mic-lang-badge'),
    btnGenerate: $('btn-generate'),
    ctaSparkles: $('cta-sparkles'),
    ctaSpinner: $('cta-spinner'),
    charCounter: $('char-counter'),
    dictationLangSelect: $('dictation-lang-select'),
    btnQuickGenerate: $('btn-quick-generate'),

    // View 2: Steuerelemente
    ctrlModeEmail: $('ctrl-mode-email'),
    ctrlModeMessage: $('ctrl-mode-message'),
    ctrlModeTranslate: $('ctrl-mode-translate'),
    ctrlEmailFields: $('ctrl-email-fields'),
    ctrlFormalityRow: $('ctrl-formality-row'),
    ctrlToneBlock: $('ctrl-tone-block'),
    ctrlSwitchesBox: $('ctrl-switches-box'),
    inputEmail: $('input-email'),
    salFrau: $('sal-frau'),
    salHerr: $('sal-herr'),
    salNeutral: $('sal-neutral'),
    inputRecipient: $('input-recipient'),
    inputSubject: $('input-subject'),
    formDu: $('form-du'),
    formSie: $('form-sie'),
    toneList: $('tone-list'),
    ctrlLangSingle: $('ctrl-lang-single'),
    ctrlLangPair: $('ctrl-lang-pair'),
    ctrlOpenTranslatePair: $('ctrl-open-translate-pair'),
    ctrlDictationLang: $('ctrl-dictation-lang'),
    quickLang: $('quick-lang'),
    chkProofread: $('chk-proofread'),
    chkEmojis: $('chk-emojis'),
    btnControlsApply: $('btn-controls-apply'),

    // View 3: Ergebnis
    btnRegenerate: $('btn-regenerate'),
    badgeLang: $('badge-lang'),
    badgeEngine: $('badge-engine'),
    aiDot: $('ai-dot'),
    engineLabel: $('engine-label'),
    resultLoading: $('result-loading'),
    loadingText: $('loading-text'),
    resultEmpty: $('result-empty'),
    resultEmail: $('result-email'),
    resultMessage: $('result-message'),

    // E-Mail Ergebnis
    emailToBar: $('email-to-bar'),
    emailToVal: $('email-to-val'),
    btnCopyRecipient: $('btn-copy-recipient'),
    btnCopySubjectIcon: $('btn-copy-subject-icon'),
    btnCopyBodyIcon: $('btn-copy-body-icon'),
    outputSubject: $('output-subject'),
    outputEmailBody: $('output-email-body'),
    btnOpenMail: $('btn-open-mail'),
    btnCopyEmail: $('btn-copy-email'),
    btnShareEmail: $('btn-share-email'),

    // Nachricht Ergebnis
    outputMsgBody: $('output-msg-body'),
    outputMsgCount: $('output-msg-count'),
    btnCopyMsgIcon: $('btn-copy-msg-icon'),
    btnWhatsappMsg: $('btn-whatsapp-msg'),
    btnCopyMsg: $('btn-copy-msg'),
    btnSendMsg: $('btn-send-msg'),

    // Bottom Dock
    dockReadyDot: $('dock-ready-dot'),

    // Glass Sheet
    sheetBackdrop: $('sheet-backdrop'),
    glassSheet: $('glass-sheet'),
    sheetTitle: $('sheet-title'),
    btnSheetClose: $('btn-sheet-close'),
    sheetDesign: $('sheet-design'),
    designDark: $('design-dark'),
    designLight: $('design-light'),
    designGrid: $('design-grid'),
    sheetTranslate: $('sheet-translate'),
    langSlotSource: $('lang-slot-source'),
    langSlotTarget: $('lang-slot-target'),
    slotSrcFlag: $('slot-src-flag'),
    slotSrcName: $('slot-src-name'),
    slotTgtFlag: $('slot-tgt-flag'),
    slotTgtName: $('slot-tgt-name'),
    btnSwapLangs: $('btn-swap-langs'),
    langPickerHint: $('lang-picker-hint'),
    btnApplyTranslate: $('btn-apply-translate'),
    sheetTemplates: $('sheet-templates'),
    sheetSettings: $('sheet-settings'),
    langGrid: $('lang-grid'),
    templatesList: $('templates-list'),
    btnSaveDraft: $('btn-save-draft'),
    btnExportTxt: $('btn-export-txt'),
    draftsList: $('drafts-list'),
    inputSender: $('input-sender'),
    inputGeminiKey: $('input-gemini-key'),
    btnSaveKey: $('btn-save-key'),
    btnClearKey: $('btn-clear-key'),

    toast: $('toast')
  };

  let toastTimer = null;
  let autoUpdateTimer = null;
  let abortCtrl = null;
  let recognition = null;
  let dictationBase = '';

  /* ==========================================================================
     Init & Persistence
     ========================================================================== */
  function init() {
    if (el.inputText && el.inputText.contentEditable !== 'plaintext-only') {
      el.inputText.contentEditable = 'true';
    }
    loadPrefs();
    loadDrafts();
    renderTones();
    renderDesigns();
    renderLanguages();
    renderTemplates();
    renderDrafts();
    bindEvents();
    applyPalette(state.palette);
    applyTheme(state.theme);
    el.glassSheet.inert = true;
    setView('home');
    syncUI();
  }

  function getComposerText() {
    if (!el.inputText) return '';
    let txt = (el.inputText.innerText || '').replace(/\r\n/g, '\n');
    if (txt === '\n') txt = '';
    return txt;
  }

  function setComposerText(val) {
    if (!el.inputText) return;
    const clean = String(val || '').slice(0, 5000);
    el.inputText.textContent = clean;
  }

  function loadPrefs() {
    try {
      const v1 = JSON.parse(localStorage.getItem('ne_studio_prefs_v1') || '{}');
      const v2 = JSON.parse(localStorage.getItem('textflow_prefs_v2') || '{}');
      const v3 = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      const merged = { ...v1, ...v2, ...v3 };

      if (v3.theme === 'light' || v3.theme === 'dark') {
        state.theme = v3.theme;
      }
      if (v3.palette && PALETTES.some((p) => p.id === v3.palette)) {
        state.palette = v3.palette;
      }
      if (merged.senderName) {
        state.senderName = merged.senderName;
        el.inputSender.value = merged.senderName;
      }
      if (merged.geminiApiKey) {
        state.geminiApiKey = merged.geminiApiKey;
        el.inputGeminiKey.value = merged.geminiApiKey;
      }
      if (v3.sourceLanguage && window.TextEngine.LANGUAGES.some((l) => l.code === v3.sourceLanguage)) {
        state.sourceLanguage = v3.sourceLanguage;
      }
      if (v3.translateTarget && window.TextEngine.LANGUAGES.some((l) => l.code === v3.translateTarget)) {
        state.translateTarget = v3.translateTarget;
      }
      if (v3.dictationLanguage === 'auto' || (v3.dictationLanguage && window.TextEngine.LANGUAGES.some((l) => l.code === v3.dictationLanguage))) {
        state.dictationLanguage = v3.dictationLanguage;
      }
      if (state.sourceLanguage === state.translateTarget) {
        state.translateTarget = state.sourceLanguage === 'de' ? 'en' : 'de';
      }
    } catch (_) {}
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        theme: state.theme,
        palette: state.palette,
        senderName: state.senderName,
        geminiApiKey: state.geminiApiKey,
        sourceLanguage: state.sourceLanguage,
        translateTarget: state.translateTarget,
        dictationLanguage: state.dictationLanguage
      }));
    } catch (_) {}
  }

  function loadDrafts() {
    try {
      const saved = JSON.parse(localStorage.getItem(DRAFTS_KEY) || '[]');
      if (Array.isArray(saved)) state.drafts = saved;
    } catch (_) {
      state.drafts = [];
    }
  }

  function saveDrafts() {
    try {
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(state.drafts));
    } catch (_) {}
  }

  /* ==========================================================================
     Render Lists
     ========================================================================== */
  function toggleTone(id) {
    const idx = state.tones.indexOf(id);
    if (idx >= 0) {
      if (state.tones.length === 1) {
        showToast('Mindestens eine Tonalität bleibt aktiv');
        return;
      }
      state.tones.splice(idx, 1);
    } else {
      state.tones.push(id);
    }
    renderTones();
    syncUI();
    scheduleAutoRefresh();
  }

  function renderTones() {
    el.toneList.innerHTML = '';
    el.popoverToneList.innerHTML = '';

    window.TextEngine.TONES.forEach((t) => {
      const active = state.tones.includes(t.id);

      [el.toneList, el.popoverToneList].forEach((container) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tone-chip${active ? ' active' : ''}`;
        btn.setAttribute('aria-pressed', String(active));
        btn.title = t.desc;
        btn.textContent = t.label;
        btn.addEventListener('click', () => toggleTone(t.id));
        container.appendChild(btn);
      });
    });
  }

  function renderDesigns() {
    el.designGrid.innerHTML = '';
    PALETTES.forEach((p) => {
      const active = state.palette === p.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `design-card${active ? ' active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(active));
      btn.innerHTML = `<span class="design-swatch" style="background:${p.swatch}"></span><span class="design-name">${p.label}</span><svg class="design-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
      btn.addEventListener('click', () => {
        applyPalette(p.id);
        savePrefs();
        renderDesigns();
        syncUI();
        showToast(`Design: ${p.label}`);
      });
      el.designGrid.appendChild(btn);
    });
  }

  function getLangByCode(code) {
    return window.TextEngine.LANGUAGES.find((l) => l.code === code) || window.TextEngine.LANGUAGES[0];
  }

  function getSourceLang() {
    return getLangByCode(state.sourceLanguage);
  }

  function getTranslateTargetLang() {
    return getLangByCode(state.translateTarget);
  }

  function getAutoDictationLang() {
    return state.mode === 'translate'
      ? getSourceLang()
      : getLangByCode(state.targetLanguage);
  }

  function getDictationLang() {
    if (state.mode === 'translate') {
      return getSourceLang();
    }
    return state.dictationLanguage === 'auto'
      ? getAutoDictationLang()
      : getLangByCode(state.dictationLanguage);
  }

  function renderDictationLangSelects() {
    const autoLang = getAutoDictationLang();
    const isTranslateMode = state.mode === 'translate';
    const currentVal = isTranslateMode ? state.sourceLanguage : state.dictationLanguage;
    const sig = `${isTranslateMode ? 't' : 'w'}:${autoLang.code}:${currentVal}`;

    [el.dictationLangSelect, el.ctrlDictationLang].forEach((sel, idx) => {
      if (!sel) return;
      if (sel.dataset.sig === sig) {
        if (sel.value !== currentVal) sel.value = currentVal;
        return;
      }
      sel.dataset.sig = sig;
      const isCompact = idx === 0;
      sel.innerHTML = '';

      if (!isTranslateMode) {
        const autoOpt = document.createElement('option');
        autoOpt.value = 'auto';
        autoOpt.textContent = isCompact
          ? `${autoLang.flag} ${autoLang.label}`
          : `Auto (${autoLang.flag} ${autoLang.label})`;
        autoOpt.selected = currentVal === 'auto';
        sel.appendChild(autoOpt);
      }

      window.TextEngine.LANGUAGES.forEach((l) => {
        const opt = document.createElement('option');
        opt.value = l.code;
        opt.textContent = `${l.flag} ${l.label}`;
        opt.selected = currentVal === l.code;
        sel.appendChild(opt);
      });
    });
  }

  function setDictationLanguage(val) {
    if (state.mode === 'translate') {
      if (val && val !== 'auto' && val !== state.sourceLanguage) {
        if (val === state.translateTarget) {
          state.translateTarget = state.sourceLanguage;
        }
        state.sourceLanguage = val;
        savePrefs();
        renderLanguages();
        syncUI();
        const src = getSourceLang();
        const tgt = getTranslateTargetLang();
        showToast(`Diktieren & Von: ${src.flag} ${src.label} → ${tgt.flag} ${tgt.label}`);
        restartDictationIfActive();
      }
      return;
    }

    state.dictationLanguage = val === 'auto' ? 'auto' : val;
    savePrefs();
    syncUI();
    const dl = getDictationLang();
    showToast(
      state.dictationLanguage === 'auto'
        ? `Diktier-Sprache: Auto (${dl.flag} ${dl.label})`
        : `Diktier-Sprache: ${dl.flag} ${dl.label}`
    );
    restartDictationIfActive();
  }

  function restartDictationIfActive() {
    if (!state.isRecording) return;
    stopDictation();
    setTimeout(() => {
      startDictation();
    }, 120);
  }

  function setLangPickerSlot(slot) {
    state.langPickerSlot = slot === 'source' ? 'source' : 'target';
    renderLanguages();
  }

  function renderLanguages() {
    const srcLang = getSourceLang();
    const tgtLang = getTranslateTargetLang();
    const pickingSource = state.langPickerSlot === 'source';

    if (el.slotSrcFlag) el.slotSrcFlag.textContent = srcLang.flag;
    if (el.slotSrcName) el.slotSrcName.textContent = srcLang.label;
    if (el.slotTgtFlag) el.slotTgtFlag.textContent = tgtLang.flag;
    if (el.slotTgtName) el.slotTgtName.textContent = tgtLang.label;

    if (el.langSlotSource) {
      el.langSlotSource.classList.toggle('active', pickingSource);
      el.langSlotSource.setAttribute('aria-pressed', String(pickingSource));
    }
    if (el.langSlotTarget) {
      el.langSlotTarget.classList.toggle('active', !pickingSource);
      el.langSlotTarget.setAttribute('aria-pressed', String(!pickingSource));
    }
    if (el.langPickerHint) {
      el.langPickerHint.textContent = pickingSource
        ? 'Ausgangssprache wählen (Von)'
        : 'Zielsprache wählen (Nach)';
    }

    el.langGrid.innerHTML = '';
    el.quickLang.innerHTML = '';

    window.TextEngine.LANGUAGES.forEach((l) => {
      const opt = document.createElement('option');
      opt.value = l.code;
      opt.textContent = `${l.flag} ${l.label}`;
      opt.selected = state.targetLanguage === l.code;
      el.quickLang.appendChild(opt);

      const isSource = state.sourceLanguage === l.code;
      const isTarget = state.translateTarget === l.code;
      const isCurrentSlot = pickingSource ? isSource : isTarget;
      const isOtherSlot = pickingSource ? isTarget : isSource;

      let tagHtml = '';
      if (isSource) {
        tagHtml = `<span class="lang-role-tag${pickingSource ? '' : ' secondary'}">Von</span>`;
      } else if (isTarget) {
        tagHtml = `<span class="lang-role-tag${pickingSource ? ' secondary' : ''}">Nach</span>`;
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lang-btn${isCurrentSlot ? ' active' : ''}${isOtherSlot ? ' other-slot' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(isCurrentSlot));
      btn.innerHTML = `<span class="flag">${l.flag}</span><span class="lang-btn-text"><strong>${l.label}</strong><small>${l.native}</small></span>${tagHtml}`;
      btn.addEventListener('click', () => pickTranslateLanguage(l.code));
      el.langGrid.appendChild(btn);
    });
  }

  function pickTranslateLanguage(code) {
    if (state.langPickerSlot === 'source') {
      if (code === state.translateTarget) {
        state.translateTarget = state.sourceLanguage;
      }
      state.sourceLanguage = code;
    } else {
      if (code === state.sourceLanguage) {
        state.sourceLanguage = state.translateTarget;
      }
      state.translateTarget = code;
    }

    savePrefs();
    renderLanguages();
    syncUI();

    const src = getSourceLang();
    const tgt = getTranslateTargetLang();
    showToast(`${src.flag} ${src.label} → ${tgt.flag} ${tgt.label}`);
    restartDictationIfActive();

    if (state.mode === 'translate' && state.rawText.trim() && state.result) {
      generateResult({ regenerate: false, openResultTab: false });
    }
  }

  function swapTranslateLanguages() {
    const prevSrc = state.sourceLanguage;
    state.sourceLanguage = state.translateTarget;
    state.translateTarget = prevSrc;
    savePrefs();
    renderLanguages();
    syncUI();
    const src = getSourceLang();
    const tgt = getTranslateTargetLang();
    showToast(`Getauscht: ${src.flag} ${src.label} → ${tgt.flag} ${tgt.label}`);
    restartDictationIfActive();
    if (state.mode === 'translate' && state.rawText.trim() && state.result) {
      generateResult({ regenerate: false, openResultTab: false });
    }
  }

  function openTranslateSheet(slot = 'target') {
    state.langPickerSlot = slot === 'source' ? 'source' : 'target';
    renderLanguages();
    openSheet('translate');
  }

  function setLanguage(code, fromSheet = false) {
    state.targetLanguage = code;
    renderLanguages();
    syncUI();
    const lang = getLangByCode(code);
    showToast(code === 'de' ? 'Sprache: Deutsch' : `Zielsprache: ${lang.flag} ${lang.label}`);
    restartDictationIfActive();
    if (fromSheet) closeSheet();
    if (state.mode !== 'translate' && state.rawText.trim() && state.result) {
      generateResult({ regenerate: false, openResultTab: false });
    }
  }

  function renderTemplates() {
    el.templatesList.innerHTML = '';
    window.TextEngine.TEMPLATES.forEach((tpl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sheet-row';
      btn.innerHTML = `<span>${tpl.icon}</span><span>${tpl.label}</span>`;
      btn.addEventListener('click', () => {
        state.mode = tpl.mode;
        state.formality = tpl.formality;
        state.salutation = tpl.salutation === 'damen-herren' ? 'neutral' : tpl.salutation;
        state.recipientName = tpl.recipientName;
        state.tones = [...tpl.tones];
        state.customSubject = tpl.mode === 'email' ? tpl.subject : '';
        state.rawText = tpl.text;

        el.inputRecipient.value = state.recipientName;
        el.inputSubject.value = state.customSubject;
        setComposerText(state.rawText);

        renderTones();
        syncUI();
        closeSheet();
        showToast(`Vorlage „${tpl.label}“ geladen`);
        generateResult({ regenerate: false, openResultTab: true });
      });
      el.templatesList.appendChild(btn);
    });
  }

  function renderDrafts() {
    if (!state.drafts.length) {
      el.draftsList.innerHTML = '<p class="empty-note">Noch keine Entwürfe gespeichert.</p>';
      return;
    }

    el.draftsList.innerHTML = '';
    state.drafts.forEach((d) => {
      const row = document.createElement('div');
      row.className = 'draft-item';

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'draft-open';
      const modeLabel = d.mode === 'email' ? 'E-Mail' : (d.mode === 'translate' ? 'Übersetzen' : 'Nachricht');
      openBtn.innerHTML = `<strong>${esc(d.title)}</strong><small>${modeLabel} · ${esc(d.date)}</small>`;
      openBtn.addEventListener('click', () => {
        state.mode = d.mode === 'message' ? 'message' : (d.mode === 'translate' ? 'translate' : 'email');
        state.formality = d.formality === 'du' ? 'du' : 'sie';
        state.salutation = d.salutation === 'herr' ? 'herr' : d.salutation === 'frau' ? 'frau' : 'neutral';
        state.recipientName = d.recipientName || '';
        state.recipientEmail = d.recipientEmail || '';
        state.customSubject = d.customSubject || '';
        state.rawText = d.rawText || '';
        state.tones = d.tones && d.tones.length ? [...d.tones] : ['formell'];
        state.targetLanguage = d.targetLanguage || 'de';
        if (d.sourceLanguage) state.sourceLanguage = d.sourceLanguage;
        if (d.translateTarget) state.translateTarget = d.translateTarget;
        state.includeEmojis = Boolean(d.includeEmojis);

        el.inputRecipient.value = state.recipientName;
        el.inputEmail.value = state.recipientEmail;
        el.inputSubject.value = state.customSubject;
        setComposerText(state.rawText);

        renderTones();
        renderLanguages();
        syncUI();
        closeSheet();
        setView('home');
        showToast('Entwurf geladen');
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'draft-del';
      delBtn.title = 'Löschen';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        state.drafts = state.drafts.filter((x) => x.id !== d.id);
        saveDrafts();
        renderDrafts();
        showToast('Entwurf gelöscht');
      });

      row.appendChild(openBtn);
      row.appendChild(delBtn);
      el.draftsList.appendChild(row);
    });
  }

  /* ==========================================================================
     Events
     ========================================================================== */
  function bindEvents() {
    // Top-left Floating Pill Menü
    el.btnMenuPill.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleMenu();
    });
    el.menuBackdrop.addEventListener('click', closeMenu);
    if (el.toneBackdrop) el.toneBackdrop.addEventListener('click', closeTonePopover);

    el.fmenuAi.addEventListener('click', () => { closeMenu(); openSheet('settings'); });
    el.fmenuModeEmail.addEventListener('click', () => { switchMode('email'); closeMenu(); });
    el.fmenuModeMessage.addEventListener('click', () => { switchMode('message'); closeMenu(); });
    if (el.fmenuModeTranslate) el.fmenuModeTranslate.addEventListener('click', () => { switchMode('translate'); closeMenu(); });
    if (el.homeModeEmail) el.homeModeEmail.addEventListener('click', () => switchMode('email'));
    if (el.homeModeMessage) el.homeModeMessage.addEventListener('click', () => switchMode('message'));
    if (el.homeModeTranslate) el.homeModeTranslate.addEventListener('click', () => switchMode('translate'));
    if (el.homeSrcLangBtn) el.homeSrcLangBtn.addEventListener('click', () => openTranslateSheet('source'));
    if (el.homeTgtLangBtn) el.homeTgtLangBtn.addEventListener('click', () => openTranslateSheet('target'));
    if (el.homeSwapLangs) el.homeSwapLangs.addEventListener('click', swapTranslateLanguages);
    el.fmenuOpenControls.addEventListener('click', () => { closeMenu(); setView('controls'); });
    el.fmenuOpenDesign.addEventListener('click', () => { closeMenu(); openSheet('design'); });
    el.fmenuOpenTranslate.addEventListener('click', () => { closeMenu(); openTranslateSheet('target'); });
    if (el.langSlotSource) el.langSlotSource.addEventListener('click', () => setLangPickerSlot('source'));
    if (el.langSlotTarget) el.langSlotTarget.addEventListener('click', () => setLangPickerSlot('target'));
    if (el.btnSwapLangs) el.btnSwapLangs.addEventListener('click', swapTranslateLanguages);
    if (el.btnApplyTranslate) {
      el.btnApplyTranslate.addEventListener('click', () => {
        if (state.mode !== 'translate') switchMode('translate');
        closeSheet();
        if (state.rawText.trim()) {
          generateResult({ regenerate: false, openResultTab: true });
        } else {
          setView('home');
          el.inputText.focus();
        }
      });
    }
    el.fmenuOpenTemplates.addEventListener('click', () => { closeMenu(); openSheet('templates'); });
    el.fmenuOpenSettings.addEventListener('click', () => { closeMenu(); openSheet('settings'); });
    el.fmenuReset.addEventListener('click', () => { closeMenu(); resetAll(); });

    el.btnTheme.addEventListener('click', toggleTheme);
    el.designDark.addEventListener('click', () => { applyTheme('dark'); savePrefs(); });
    el.designLight.addEventListener('click', () => { applyTheme('light'); savePrefs(); });

    // Composer (contenteditable plaintext-only -> verhindert iOS Kontakt-Autofill zuverlässig)
    el.inputText.addEventListener('input', () => {
      let val = getComposerText();
      if (!val.length && el.inputText.innerHTML !== '') {
        el.inputText.innerHTML = '';
      }
      if (val.length > 5000) {
        val = val.slice(0, 5000);
        setComposerText(val);
      }
      state.rawText = val;
      syncUI();
      if (!state.rawText.trim()) {
        state.result = null;
        renderResult();
      }
    });

    el.inputText.addEventListener('paste', (e) => {
      if (el.inputText.contentEditable === 'plaintext-only') return;
      e.preventDefault();
      const plain = (e.clipboardData || window.clipboardData)?.getData('text/plain') || '';
      if (plain) document.execCommand('insertText', false, plain);
    });

    el.btnComposerPlus.addEventListener('click', () => {
      closeTonePopover();
      setView('controls');
    });

    el.btnClear.addEventListener('click', () => {
      state.rawText = '';
      state.result = null;
      state.attempt = 0;
      setComposerText('');
      syncUI();
      renderResult();
      el.inputText.focus();
    });

    el.btnToneTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleTonePopover();
    });

    [el.popDu, el.formDu].forEach((b) => b.addEventListener('click', () => {
      state.formality = 'du';
      syncUI();
      scheduleAutoRefresh();
    }));
    [el.popSie, el.formSie].forEach((b) => b.addEventListener('click', () => {
      state.formality = 'sie';
      syncUI();
      scheduleAutoRefresh();
    }));

    el.btnDictate.addEventListener('click', toggleDictation);
    if (el.dictationLangSelect) {
      el.dictationLangSelect.addEventListener('change', (e) => setDictationLanguage(e.target.value));
    }
    if (el.ctrlDictationLang) {
      el.ctrlDictationLang.addEventListener('change', (e) => setDictationLanguage(e.target.value));
    }
    el.btnGenerate.addEventListener('click', () => generateResult({ regenerate: false, openResultTab: true }));
    el.btnQuickGenerate.addEventListener('click', () => generateResult({ regenerate: false, openResultTab: true }));

    // View 2: Steuerelemente
    el.ctrlModeEmail.addEventListener('click', () => switchMode('email'));
    el.ctrlModeMessage.addEventListener('click', () => switchMode('message'));
    if (el.ctrlModeTranslate) el.ctrlModeTranslate.addEventListener('click', () => switchMode('translate'));
    if (el.ctrlOpenTranslatePair) el.ctrlOpenTranslatePair.addEventListener('click', () => openTranslateSheet('target'));

    el.salFrau.addEventListener('click', () => { state.salutation = 'frau'; syncUI(); scheduleAutoRefresh(); });
    el.salHerr.addEventListener('click', () => { state.salutation = 'herr'; syncUI(); scheduleAutoRefresh(); });
    el.salNeutral.addEventListener('click', () => { state.salutation = 'neutral'; syncUI(); scheduleAutoRefresh(); });

    el.inputEmail.addEventListener('input', (e) => {
      state.recipientEmail = e.target.value;
      renderResult();
    });
    el.inputRecipient.addEventListener('input', (e) => {
      state.recipientName = e.target.value;
      scheduleAutoRefresh(500);
    });
    el.inputSubject.addEventListener('input', (e) => {
      state.customSubject = e.target.value;
      scheduleAutoRefresh(500);
    });

    el.quickLang.addEventListener('change', (e) => setLanguage(e.target.value, false));
    el.chkProofread.addEventListener('change', (e) => { state.autoProofread = e.target.checked; scheduleAutoRefresh(200); });
    el.chkEmojis.addEventListener('change', (e) => { state.includeEmojis = e.target.checked; scheduleAutoRefresh(200); });

    el.btnControlsApply.addEventListener('click', () => {
      if (state.rawText.trim()) {
        generateResult({ regenerate: false, openResultTab: true });
      } else {
        setView('home');
        el.inputText.focus();
      }
    });

    // View 3: Ergebnis & Neu generieren
    el.btnRegenerate.addEventListener('click', () => generateResult({ regenerate: true, openResultTab: false }));
    el.badgeLang.addEventListener('click', () => openTranslateSheet('target'));
    el.badgeEngine.addEventListener('click', () => openSheet('settings'));

    el.outputSubject.addEventListener('input', (e) => {
      if (state.result) state.result.subject = e.target.value;
    });
    el.outputEmailBody.addEventListener('input', (e) => {
      if (state.result) state.result.body = e.target.value;
      autoResize(el.outputEmailBody);
    });
    el.outputMsgBody.addEventListener('input', (e) => {
      if (state.result) state.result.body = e.target.value;
      el.outputMsgCount.textContent = `${e.target.value.length} Zeichen`;
      autoResize(el.outputMsgBody);
    });

    // E-Mail Kopieren & Teilen (analog zu Nachricht)
    el.btnCopyRecipient.addEventListener('click', () => copyText(el.btnCopyRecipient, state.recipientEmail.trim(), true));
    el.btnCopySubjectIcon.addEventListener('click', () => copyText(el.btnCopySubjectIcon, state.result?.subject || '', true));
    el.btnCopyBodyIcon.addEventListener('click', () => copyText(el.btnCopyBodyIcon, state.result?.body || '', true));
    el.btnOpenMail.addEventListener('click', openMailApp);
    el.btnCopyEmail.addEventListener('click', () => copyText(el.btnCopyEmail, buildAllEmailText(), false));
    el.btnShareEmail.addEventListener('click', shareEmail);

    // Nachricht Kopieren & Teilen
    el.btnWhatsappMsg.addEventListener('click', shareToWhatsApp);
    el.btnCopyMsg.addEventListener('click', () => copyText(el.btnCopyMsg, state.result?.body || '', false));
    el.btnCopyMsgIcon.addEventListener('click', () => copyText(el.btnCopyMsgIcon, state.result?.body || '', true));
    el.btnSendMsg.addEventListener('click', shareMessage);

    // Bottom Dock
    document.querySelectorAll('[data-view-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.viewBtn));
    });

    // Glass Sheet
    el.btnSheetClose.addEventListener('click', closeSheet);
    el.sheetBackdrop.addEventListener('click', closeSheet);
    el.btnSaveDraft.addEventListener('click', saveCurrentDraft);
    el.btnExportTxt.addEventListener('click', exportTxt);

    el.inputSender.addEventListener('input', (e) => {
      state.senderName = e.target.value;
      savePrefs();
      syncUI();
      scheduleAutoRefresh(500);
    });
    el.btnSaveKey.addEventListener('click', () => {
      state.geminiApiKey = el.inputGeminiKey.value.trim();
      savePrefs();
      syncUI();
      showToast(state.geminiApiKey ? 'Gemini KI-Schlüssel gespeichert' : 'Schlüssel entfernt – Lokale Engine aktiv');
      closeSheet();
    });
    el.btnClearKey.addEventListener('click', () => {
      state.geminiApiKey = '';
      el.inputGeminiKey.value = '';
      savePrefs();
      syncUI();
      showToast('API-Schlüssel entfernt');
    });

    document.addEventListener('click', (e) => {
      if (state.tonePopOpen && !el.tonePopover.contains(e.target) && !el.btnToneTrigger.contains(e.target)) {
        closeTonePopover();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (state.menuOpen) closeMenu();
        if (state.tonePopOpen) closeTonePopover();
        if (state.sheetType) closeSheet();
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'm') { e.preventDefault(); toggleMenu(); }
      else if (e.key.toLowerCase() === 'd') { e.preventDefault(); toggleDictation(); }
      else if (e.key === 'Enter') { e.preventDefault(); generateResult({ regenerate: false, openResultTab: true }); }
    });
  }

  /* ==========================================================================
     Navigation, Menus & Popovers
     ========================================================================== */
  function setView(view) {
    state.view = view;
    document.body.setAttribute('data-view', view);
    closeMenu();
    closeTonePopover();

    ['home', 'controls', 'result'].forEach((v) => {
      const sec = $(`view-${v}`);
      if (sec) sec.inert = v !== view;
    });

    document.querySelectorAll('[data-view-btn]').forEach((btn) => {
      const on = btn.dataset.viewBtn === view;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', String(on));
    });

    if (view === 'result') {
      renderResult();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toggleMenu() {
    if (state.menuOpen) closeMenu();
    else openMenu();
  }

  function openMenu() {
    closeTonePopover();
    state.menuOpen = true;
    el.floatingMenu.hidden = false;
    el.menuBackdrop.hidden = false;
    el.btnMenuPill.setAttribute('aria-expanded', 'true');
  }

  function closeMenu() {
    state.menuOpen = false;
    el.floatingMenu.hidden = true;
    el.menuBackdrop.hidden = true;
    el.btnMenuPill.setAttribute('aria-expanded', 'false');
  }

  function toggleTonePopover() {
    if (state.tonePopOpen) closeTonePopover();
    else {
      closeMenu();
      if (document.activeElement && document.activeElement.blur) {
        document.activeElement.blur();
      }
      state.tonePopOpen = true;
      if (el.toneBackdrop) el.toneBackdrop.hidden = false;
      el.tonePopover.hidden = false;
      el.btnToneTrigger.setAttribute('aria-expanded', 'true');
    }
  }

  function closeTonePopover() {
    state.tonePopOpen = false;
    if (el.toneBackdrop) el.toneBackdrop.hidden = true;
    el.tonePopover.hidden = true;
    el.btnToneTrigger.setAttribute('aria-expanded', 'false');
  }

  function openSheet(type) {
    state.sheetType = type;
    const titles = {
      design: 'Design & Farbwelt',
      translate: 'Übersetzen (Von ⇄ Nach)',
      templates: 'Vorlagen & Entwürfe',
      settings: 'Gemini API & Absender'
    };
    el.sheetTitle.textContent = titles[type] || 'Optionen';
    el.sheetDesign.hidden = type !== 'design';
    el.sheetTranslate.hidden = type !== 'translate';
    el.sheetTemplates.hidden = type !== 'templates';
    el.sheetSettings.hidden = type !== 'settings';
    el.sheetBackdrop.hidden = false;
    el.glassSheet.hidden = false;
    el.glassSheet.inert = false;
  }

  function closeSheet() {
    state.sheetType = null;
    el.sheetBackdrop.hidden = true;
    el.glassSheet.hidden = true;
    el.glassSheet.inert = true;
  }

  /* ==========================================================================
     UI Sync & Result Rendering
     ========================================================================== */
  function getLang() {
    return state.mode === 'translate'
      ? getTranslateTargetLang()
      : getLangByCode(state.targetLanguage);
  }

  function switchMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode;
    state.result = null;
    state.attempt = 0;
    if (mode === 'message') state.formality = 'du';
    else if (mode === 'email') state.formality = 'sie';
    syncUI();
    renderResult();
    restartDictationIfActive();
    if (mode === 'translate') {
      const src = getSourceLang();
      const tgt = getTranslateTargetLang();
      showToast(`Modus: Übersetzen (${src.flag} → ${tgt.flag})`);
    } else {
      showToast(mode === 'email' ? 'Modus: E-Mail' : 'Modus: Nachricht');
    }
  }

  function syncUI() {
    const isEmail = state.mode === 'email';
    const isMessage = state.mode === 'message';
    const isTranslateMode = state.mode === 'translate';
    const srcLang = getSourceLang();
    const tgtLang = getTranslateTargetLang();
    const outLang = getLang();
    const isTranslated = isTranslateMode || outLang.code !== 'de';
    const hasGemini = Boolean(state.geminiApiKey);
    const hasResult = Boolean(state.result && state.result.body);

    const activePalette = PALETTES.find((p) => p.id === state.palette) || PALETTES[0];
    el.menuPillLabel.textContent = isEmail
      ? 'TextFlow · E-Mail'
      : (isTranslateMode ? 'TextFlow · Übersetzen' : 'TextFlow · Nachricht');
    el.fmenuAiLabel.textContent = hasGemini ? 'KI-Engine: Gemini KI' : 'KI-Engine: Lokal';
    el.fmenuDesignLabel.textContent = `Design · ${activePalette.label}`;
    el.fmenuLangLabel.textContent = `Übersetzen · ${srcLang.code.toUpperCase()} → ${tgtLang.code.toUpperCase()}`;

    el.fmenuModeEmail.classList.toggle('active', isEmail);
    el.fmenuModeEmail.setAttribute('aria-checked', String(isEmail));
    el.fmenuModeMessage.classList.toggle('active', isMessage);
    el.fmenuModeMessage.setAttribute('aria-checked', String(isMessage));
    if (el.fmenuModeTranslate) {
      el.fmenuModeTranslate.classList.toggle('active', isTranslateMode);
      el.fmenuModeTranslate.setAttribute('aria-checked', String(isTranslateMode));
    }

    if (el.homeModeEmail) {
      el.homeModeEmail.classList.toggle('active', isEmail);
      el.homeModeEmail.setAttribute('aria-checked', String(isEmail));
    }
    if (el.homeModeMessage) {
      el.homeModeMessage.classList.toggle('active', isMessage);
      el.homeModeMessage.setAttribute('aria-checked', String(isMessage));
    }
    if (el.homeModeTranslate) {
      el.homeModeTranslate.classList.toggle('active', isTranslateMode);
      el.homeModeTranslate.setAttribute('aria-checked', String(isTranslateMode));
    }
    if (el.homeTranslateBar) {
      el.homeTranslateBar.hidden = !isTranslateMode;
    }
    if (el.homeSrcFlag) el.homeSrcFlag.textContent = srcLang.flag;
    if (el.homeSrcName) el.homeSrcName.textContent = srcLang.label;
    if (el.homeTgtFlag) el.homeTgtFlag.textContent = tgtLang.flag;
    if (el.homeTgtName) el.homeTgtName.textContent = tgtLang.label;

    const primaryTone = window.TextEngine.TONES.find((t) => t.id === state.tones[0])?.label || 'Freundlich';
    const shortTone = primaryTone.split('/')[0].split('&')[0].trim();
    const toneSummary = state.tones.length > 1 ? `${shortTone} +${state.tones.length - 1}` : shortTone;

    el.composerToneLabel.textContent = toneSummary;
    if (el.tonePopoverAnchor) el.tonePopoverAnchor.hidden = isTranslateMode;
    if (isTranslateMode && state.tonePopOpen) closeTonePopover();

    const senderClean = state.senderName.trim();
    el.heroTitle.innerHTML = isTranslateMode
      ? 'Was möchtest du<br/>übersetzen?'
      : (senderClean
        ? `Was geht dir durch<br/>den Kopf, ${esc(senderClean)}?`
        : (isEmail ? 'Was möchtest du<br/>heute schreiben?' : 'Welche Nachricht<br/>möchtest du senden?'));

    el.inputText.setAttribute(
      'data-placeholder',
      isTranslateMode
        ? `Text auf ${srcLang.label} eingeben oder diktieren…`
        : (isEmail ? 'Schreibe oder diktiere deine Stichpunkte…' : 'Schreibe oder diktiere deine Nachricht…')
    );

    const dictLang = getDictationLang();
    el.inputText.setAttribute('lang', dictLang.code);
    el.inputText.setAttribute('dir', dictLang.rtl ? 'rtl' : 'ltr');
    if (el.micLangBadge) el.micLangBadge.textContent = dictLang.code.toUpperCase();
    el.btnDictate.title = `Auf ${dictLang.label} diktieren (Strg/⌘+D)`;
    el.btnDictate.setAttribute('aria-label', `Auf ${dictLang.label} diktieren`);
    renderDictationLangSelects();

    if (el.btnQuickGenerate) {
      el.btnQuickGenerate.textContent = isTranslateMode ? 'Text übersetzen →' : 'Text formulieren →';
    }

    el.btnClear.hidden = !state.rawText.length;
    el.charCounter.textContent = `${state.rawText.length} / 5000 Zeichen`;

    el.btnGenerate.disabled = state.loading;
    el.ctaSparkles.hidden = state.loading;
    el.ctaSpinner.hidden = !state.loading;

    el.btnRegenerate.disabled = state.loading || !state.rawText.trim();
    el.btnRegenerate.classList.toggle('spinning', state.loading);

    // Controls View
    el.ctrlModeEmail.classList.toggle('active', isEmail);
    el.ctrlModeMessage.classList.toggle('active', isMessage);
    if (el.ctrlModeTranslate) el.ctrlModeTranslate.classList.toggle('active', isTranslateMode);
    el.ctrlEmailFields.hidden = !isEmail;
    if (el.ctrlFormalityRow) el.ctrlFormalityRow.hidden = isTranslateMode;
    if (el.ctrlToneBlock) el.ctrlToneBlock.hidden = isTranslateMode;
    if (el.ctrlSwitchesBox) el.ctrlSwitchesBox.hidden = isTranslateMode;
    if (el.ctrlLangSingle) el.ctrlLangSingle.hidden = isTranslateMode;
    if (el.ctrlLangPair) el.ctrlLangPair.hidden = !isTranslateMode;
    if (el.ctrlOpenTranslatePair) {
      el.ctrlOpenTranslatePair.textContent = `${srcLang.flag} ${srcLang.label} → ${tgtLang.flag} ${tgtLang.label}`;
    }
    if (el.btnControlsApply) {
      const span = el.btnControlsApply.querySelector('span');
      if (span) span.textContent = isTranslateMode ? 'Übernehmen & übersetzen' : 'Übernehmen & formulieren';
    }

    [
      [el.salFrau, 'frau'],
      [el.salHerr, 'herr'],
      [el.salNeutral, 'neutral']
    ].forEach(([btn, val]) => btn.classList.toggle('active', state.salutation === val));

    const isNeutral = state.salutation === 'neutral';
    el.inputRecipient.disabled = isNeutral;
    el.inputRecipient.placeholder = isNeutral ? 'Neutral' : 'Müller';

    [el.formDu, el.popDu].forEach((b) => b.classList.toggle('active', state.formality === 'du'));
    [el.formSie, el.popSie].forEach((b) => b.classList.toggle('active', state.formality === 'sie'));

    el.quickLang.value = state.targetLanguage;
    el.chkProofread.checked = state.autoProofread;
    el.chkEmojis.checked = state.includeEmojis;

    // Result badges & Dock dot
    el.badgeLang.hidden = !isTranslated;
    el.badgeLang.textContent = isTranslateMode
      ? `${srcLang.flag} → ${tgtLang.flag} ${tgtLang.label}`
      : `${outLang.flag} ${outLang.label}`;
    const usedGemini = hasResult ? state.lastEngine === 'gemini' : hasGemini;
    el.aiDot.classList.toggle('connected', usedGemini);
    if (hasResult && state.lastEngine === 'fallback') {
      el.engineLabel.textContent = 'Lokal (Fallback)';
      el.badgeEngine.title = state.lastGeminiError || 'Gemini nicht erreichbar – API-Schlüssel prüfen';
    } else {
      el.engineLabel.textContent = usedGemini ? 'Gemini KI' : 'Lokal';
      el.badgeEngine.title = 'KI-Einstellungen öffnen';
    }
    el.dockReadyDot.hidden = !hasResult;
  }

  function autoGrowComposer() {}

  function autoResize(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.max(ta.scrollHeight, 100)}px`;
  }

  function renderResult() {
    const isEmail = state.mode === 'email';
    const hasResult = Boolean(state.result && state.result.body);
    const lang = getLang();
    const dir = lang.rtl ? 'rtl' : 'ltr';

    el.resultLoading.hidden = !state.loading;
    el.resultEmpty.hidden = state.loading || hasResult;
    el.resultEmail.hidden = state.loading || !hasResult || !isEmail;
    el.resultMessage.hidden = state.loading || !hasResult || isEmail;
    el.dockReadyDot.hidden = !hasResult;

    if (!hasResult || state.loading) return;

    if (isEmail) {
      const toAddr = state.recipientEmail.trim();
      el.emailToBar.hidden = !toAddr;
      el.emailToVal.textContent = toAddr;

      el.outputSubject.value = state.result.subject || '';
      el.outputEmailBody.value = state.result.body || '';
      el.outputSubject.setAttribute('dir', dir);
      el.outputEmailBody.setAttribute('dir', dir);
      el.btnOpenMail.disabled = !state.result.body;
      el.btnCopyEmail.disabled = !state.result.body;
      el.btnShareEmail.disabled = !state.result.body;
      requestAnimationFrame(() => autoResize(el.outputEmailBody));
    } else {
      el.outputMsgBody.value = state.result.body || '';
      el.outputMsgBody.setAttribute('dir', dir);
      el.outputMsgCount.textContent = `${(state.result.body || '').length} Zeichen`;
      el.btnWhatsappMsg.disabled = !state.result.body;
      el.btnCopyMsg.disabled = !state.result.body;
      el.btnSendMsg.disabled = !state.result.body;
      requestAnimationFrame(() => autoResize(el.outputMsgBody));
    }
  }

  /* ==========================================================================
     Single-Variant Generation & Regenerate
     ========================================================================== */
  function getOptions(previousText = '') {
    const isTranslateMode = state.mode === 'translate';
    return {
      mode: state.mode,
      formality: state.formality,
      salutation: state.salutation,
      recipientName: state.recipientName,
      senderName: state.senderName,
      rawText: state.rawText,
      tones: state.tones.length ? [...state.tones] : ['freundlich'],
      sourceLanguage: isTranslateMode ? state.sourceLanguage : 'de',
      targetLanguage: isTranslateMode ? state.translateTarget : state.targetLanguage,
      includeEmojis: state.includeEmojis,
      autoProofread: state.autoProofread,
      customSubject: state.mode === 'email' ? state.customSubject : '',
      variant: state.attempt,
      previousText
    };
  }

  function scheduleAutoRefresh(delay = 320) {
    if (!state.result || !state.rawText.trim()) return;
    if (state.geminiApiKey || state.mode === 'translate' || state.targetLanguage !== 'de') return;
    clearTimeout(autoUpdateTimer);
    autoUpdateTimer = setTimeout(() => {
      const local = window.TextEngine.generateLocal(getOptions());
      state.result = { subject: state.mode === 'email' ? local.subject : '', body: local.text };
      renderResult();
    }, delay);
  }

  async function generateResult({ regenerate = false, openResultTab = true } = {}) {
    if (!state.rawText.trim()) {
      showToast('Bitte zuerst einen Text eingeben.');
      setView('home');
      el.inputText.focus();
      return;
    }

    clearTimeout(autoUpdateTimer);
    closeTonePopover();
    if (abortCtrl) { try { abortCtrl.abort(); } catch (_) {} }
    abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;

    const prevBody = regenerate && state.result ? state.result.body : '';
    state.attempt = regenerate ? state.attempt + 1 : 0;

    const opts = getOptions(prevBody);
    const isTranslateMode = state.mode === 'translate';
    const srcLang = getSourceLang();
    const lang = getLang();
    const isTranslated = isTranslateMode || opts.targetLanguage !== 'de';

    state.loading = true;
    el.loadingText.textContent = isTranslateMode
      ? (regenerate
        ? `Alternative Übersetzung (${srcLang.flag} → ${lang.flag}) wird erstellt…`
        : `Übersetze ${srcLang.flag} ${srcLang.label} → ${lang.flag} ${lang.label}…`)
      : (regenerate
        ? (isTranslated ? `Neue Formulierung auf ${lang.label} wird erstellt…` : 'Neue Formulierung wird erstellt…')
        : (isTranslated ? `Text wird auf ${lang.label} formuliert…` : 'Text wird neu formuliert…'));

    if (openResultTab) setView('result');
    syncUI();
    renderResult();

    try {
      state.lastGeminiError = '';
      if (state.geminiApiKey) {
        try {
          const res = await window.TextEngine.generateWithGemini(opts, state.geminiApiKey, abortCtrl?.signal || null);
          state.result = { subject: state.mode === 'email' ? res.subject : '', body: res.text };
          state.lastEngine = 'gemini';
          if (regenerate) showToast('Neu generiert');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          const msg = err && err.message ? err.message : 'Gemini nicht erreichbar';
          state.lastGeminiError = msg;
          state.lastEngine = 'fallback';
          showToast(`${msg.slice(0, 72)} – Direkte Übersetzung/Fallback aktiv`, 4500);
        }
      } else {
        state.lastEngine = 'local';
      }

      if (isTranslateMode) {
        try {
          const translated = await window.TextEngine.translateText(
            opts.rawText,
            opts.sourceLanguage,
            opts.targetLanguage,
            abortCtrl?.signal || null
          );
          state.result = { subject: '', body: translated.text };
          if (regenerate) showToast('Neu übersetzt');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          state.result = { subject: '', body: opts.rawText.trim() };
          showToast('Übersetzung benötigt Internet oder Gemini-Schlüssel', 3500);
          return;
        }
      }

      const localRes = window.TextEngine.generateLocal(opts);

      if (isTranslated) {
        try {
          const translated = await window.TextEngine.translateResult(localRes, opts.targetLanguage, abortCtrl?.signal || null, 'de');
          state.result = { subject: state.mode === 'email' ? translated.subject : '', body: translated.text };
          if (regenerate) showToast('Neu generiert');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          state.result = { subject: state.mode === 'email' ? localRes.subject : '', body: localRes.text };
          showToast('Übersetzung benötigt Internet oder Gemini-Schlüssel', 3500);
          return;
        }
      }

      state.result = { subject: state.mode === 'email' ? localRes.subject : '', body: localRes.text };
      if (regenerate) showToast('Neu generiert');
    } finally {
      state.loading = false;
      syncUI();
      renderResult();
    }
  }

  /* ==========================================================================
     Copy, Share (E-Mail & Nachricht einheitlich), WhatsApp, Mail & Export
     ========================================================================== */
  function buildAllEmailText() {
    if (!state.result) return '';
    const recipient = state.recipientEmail.trim();
    return [
      recipient && `An: ${recipient}`,
      state.result.subject && `Betreff: ${state.result.subject}`,
      state.result.body
    ].filter(Boolean).join('\n\n');
  }

  async function copyText(button, text, iconOnly) {
    if (!text) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = text;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        document.body.removeChild(tmp);
      }

      showToast('Kopiert!');
      if (!button) return;
      const origHtml = button.innerHTML;
      button.classList.add('copied');
      button.innerHTML = iconOnly ? CHECK_SVG : '✓ Kopiert!';
      clearTimeout(button._copyTimer);
      button._copyTimer = setTimeout(() => {
        button.classList.remove('copied');
        button.innerHTML = origHtml;
      }, 1600);
    } catch (_) {
      showToast('Kopieren nicht möglich');
    }
  }

  function openMailApp() {
    if (!state.result || !state.result.body.trim()) {
      showToast('Noch kein Text vorhanden');
      return;
    }
    const to = encodeURIComponent(state.recipientEmail.trim());
    const sub = encodeURIComponent(state.result.subject || '');
    const body = encodeURIComponent(state.result.body);
    window.location.href = `mailto:${to}?subject=${sub}&body=${body}`;
    showToast('E-Mail-App wird geöffnet…');
  }

  function shareEmail() {
    if (!state.result || !state.result.body.trim()) {
      showToast('Noch kein Text vorhanden');
      return;
    }
    if (navigator.share) {
      const shareData = {
        title: state.result.subject || 'E-Mail',
        text: state.result.subject
          ? `${state.result.subject}\n\n${state.result.body}`
          : state.result.body
      };
      navigator.share(shareData).catch(() => {});
    } else {
      openMailApp();
    }
  }

  function shareToWhatsApp() {
    if (!state.result || !state.result.body.trim()) {
      showToast('Noch kein Text zum Teilen vorhanden');
      return;
    }
    const url = `https://wa.me/?text=${encodeURIComponent(state.result.body.trim())}`;
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) window.location.href = url;
    showToast('WhatsApp wird geöffnet…');
  }

  function shareMessage() {
    if (!state.result || !state.result.body.trim()) {
      showToast('Noch kein Text vorhanden');
      return;
    }
    if (navigator.share) {
      navigator.share({ text: state.result.body }).catch(() => {});
    } else {
      window.location.href = `sms:?&body=${encodeURIComponent(state.result.body)}`;
      showToast('Nachrichten-App wird geöffnet…');
    }
  }

  function saveCurrentDraft() {
    if (!state.rawText.trim()) {
      showToast('Kein Text zum Speichern');
      return;
    }
    const title = (state.mode === 'email' ? (state.result?.subject || state.customSubject) : '') || state.rawText.trim().slice(0, 42);
    state.drafts.unshift({
      id: Date.now().toString(36),
      title,
      date: new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }),
      mode: state.mode,
      formality: state.formality,
      salutation: state.salutation,
      recipientName: state.recipientName,
      recipientEmail: state.recipientEmail,
      customSubject: state.customSubject,
      rawText: state.rawText,
      tones: [...state.tones],
      targetLanguage: state.targetLanguage,
      sourceLanguage: state.sourceLanguage,
      translateTarget: state.translateTarget,
      includeEmojis: state.includeEmojis
    });
    state.drafts = state.drafts.slice(0, 20);
    saveDrafts();
    renderDrafts();
    showToast('Entwurf gespeichert');
  }

  function exportTxt() {
    if (!state.result || !state.result.body.trim()) {
      showToast('Zuerst Text formulieren');
      return;
    }
    const content = state.mode === 'email' ? buildAllEmailText() : state.result.body;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.mode === 'email' ? 'email' : (state.mode === 'translate' ? 'uebersetzung' : 'nachricht')}-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Als .txt exportiert');
  }

  function resetAll() {
    state.recipientEmail = '';
    state.recipientName = '';
    state.customSubject = '';
    state.rawText = '';
    state.tones = ['formell'];
    state.targetLanguage = 'de';
    state.includeEmojis = false;
    state.autoProofread = true;
    state.result = null;
    state.attempt = 0;

    el.inputEmail.value = '';
    el.inputRecipient.value = '';
    el.inputSubject.value = '';
    setComposerText('');
    autoGrowComposer();

    renderTones();
    renderLanguages();
    syncUI();
    renderResult();
    setView('home');
    showToast('Alle Felder zurückgesetzt');
  }

  /* ==========================================================================
     Dictation (Web Speech API — folgt automatisch der ausgewählten Sprache)
     ========================================================================== */
  function toggleDictation() {
    if (state.isRecording) stopDictation();
    else startDictation();
  }

  function startDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('Diktieren wird von diesem Browser nicht unterstützt.');
      return;
    }

    const dictLang = getDictationLang();
    const rec = new SR();
    recognition = rec;
    rec.lang = dictLang.speech || 'de-DE';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    dictationBase = state.rawText.trim() ? `${state.rawText.trim()} ` : '';

    rec.onstart = () => {
      if (recognition !== rec) return;
      state.isRecording = true;
      el.btnDictate.classList.add('listening');
      el.btnDictate.setAttribute('aria-pressed', 'true');
      el.iconMic.hidden = true;
      el.iconMicOff.hidden = false;
      el.dictationLive.hidden = false;
      el.dictationInterim.textContent = `${dictLang.flag} Höre zu (${dictLang.label})…`;
    };

    rec.onresult = (e) => {
      if (recognition !== rec) return;
      let finalText = '';
      let interimText = '';
      for (let i = 0; i < e.results.length; i++) {
        const alt = e.results[i] && e.results[i][0];
        const t = alt && alt.transcript ? alt.transcript : '';
        if (e.results[i].isFinal) finalText += `${t.trim()} `;
        else interimText += t;
      }
      const combined = (dictationBase + finalText + interimText).trim().slice(0, 5000);
      state.rawText = combined;
      setComposerText(combined);
      autoGrowComposer();
      el.dictationInterim.textContent = interimText.trim() || `${dictLang.flag} Höre zu (${dictLang.label})…`;
      syncUI();
    };

    rec.onerror = (e) => {
      if (recognition !== rec) return;
      const errMap = {
        'not-allowed': 'Bitte Mikrofonzugriff erlauben.',
        'service-not-allowed': 'Spracherkennung im Browser nicht erlaubt.',
        'language-not-supported': `Diktieren auf ${dictLang.label} wird von diesem Gerät nicht unterstützt.`,
        'audio-capture': 'Kein Mikrofon gefunden.',
        'network': 'Netzwerkfehler bei der Spracherkennung.',
        'no-speech': `Keine Sprache erkannt (${dictLang.label}).`
      };
      if (e && e.error && errMap[e.error]) {
        showToast(errMap[e.error], 3500);
      }
      stopDictation();
    };

    rec.onend = () => {
      if (recognition !== rec) return;
      if (state.isRecording) stopDictation();
    };

    try {
      rec.start();
    } catch (_) {
      stopDictation();
    }
  }

  function stopDictation() {
    state.isRecording = false;
    if (recognition) {
      try { recognition.stop(); } catch (_) {}
      recognition = null;
    }
    el.btnDictate.classList.remove('listening');
    el.btnDictate.setAttribute('aria-pressed', 'false');
    el.iconMic.hidden = false;
    el.iconMicOff.hidden = true;
    el.dictationLive.hidden = true;
  }

  /* ==========================================================================
     Theme & Toast
     ========================================================================== */
  function applyPalette(paletteId) {
    const pal = PALETTES.find((p) => p.id === paletteId) || PALETTES[0];
    state.palette = pal.id;
    document.documentElement.setAttribute('data-palette', pal.id);
    updateMetaThemeColor();
  }

  function updateMetaThemeColor() {
    if (!el.metaThemeColor) return;
    const pal = PALETTES.find((p) => p.id === state.palette) || PALETTES[0];
    el.metaThemeColor.setAttribute('content', state.theme === 'dark' ? pal.darkMeta : pal.lightMeta);
  }

  function applyTheme(theme) {
    state.theme = theme;
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    el.iconSun.hidden = !isDark;
    el.iconMoon.hidden = isDark;
    if (el.designDark) el.designDark.classList.toggle('active', isDark);
    if (el.designLight) el.designLight.classList.toggle('active', !isDark);
    updateMetaThemeColor();
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    savePrefs();
  }

  function showToast(msg, duration = 2400) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, duration);
  }

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  init();
})();
