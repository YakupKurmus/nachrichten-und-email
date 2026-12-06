/* ==========================================================================
   app.js — Text- & E-Mail-Assistent Controller (v3.0 — Klartext Layout in Blau)
   3 Varianten, Diktieren, Rechtschreibung, 12 Sprachen, Gemini & Offline-KI
   ========================================================================== */

(() => {
  const DRAFTS_KEY = 'textflow_drafts_v2';
  const PREFS_KEY = 'textflow_prefs_v2';

  const COPY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>';
  const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

  const state = {
    mode: 'email', // 'email' | 'message'
    recipientEmail: '',
    salutation: 'frau', // 'frau' | 'herr' | 'neutral'
    recipientName: '',
    formality: 'sie', // 'du' | 'sie'
    customSubject: '',
    rawText: '',
    tones: ['formell'],
    autoProofread: true,
    includeEmojis: false,
    targetLanguage: 'de',
    senderName: '',
    geminiApiKey: '',
    theme: 'light',
    isFullscreen: false,
    loading: false,
    variants: null, // [{ subject, body }, { subject, body }, { subject, body }] | null
    activeVariant: 0,
    engineUsed: 'local',
    isRecording: false,
    drawerOpen: false,
    drawerTab: 'sprache',
    drafts: []
  };

  const $ = (id) => document.getElementById(id);

  const el = {
    metaThemeColor: $('meta-theme-color'),
    btnOpenMenu: $('btn-open-menu'),
    btnThemeMobile: $('btn-theme-mobile'),
    btnThemeDesktop: $('btn-theme-desktop'),
    modeEmail: $('mode-email'),
    modeMessage: $('mode-message'),

    // Composer fields
    emailRecipientBlock: $('email-recipient-block'),
    emailSalutationBlock: $('email-salutation-block'),
    emailSubjectBlock: $('email-subject-block'),
    inputEmail: $('input-email'),
    salFrau: $('sal-frau'),
    salHerr: $('sal-herr'),
    salNeutral: $('sal-neutral'),
    inputRecipient: $('input-recipient'),
    formDu: $('form-du'),
    formSie: $('form-sie'),
    inputSubject: $('input-subject'),
    inputTextLabel: $('input-text-label'),
    btnClear: $('btn-clear'),
    inputText: $('input-text'),
    dictationLive: $('dictation-live'),
    dictationInterim: $('dictation-interim'),
    btnDictate: $('btn-dictate'),
    iconMic: $('icon-mic'),
    iconMicOff: $('icon-mic-off'),
    dictateLabel: $('dictate-label'),
    charCounter: $('char-counter'),
    toneList: $('tone-list'),
    chkProofread: $('chk-proofread'),
    chkEmojis: $('chk-emojis'),
    quickLang: $('quick-lang'),
    btnGenerate: $('btn-generate'),
    ctaSparkles: $('cta-sparkles'),
    ctaSpinner: $('cta-spinner'),
    ctaLabel: $('cta-label'),

    // Result panel
    ergebnis: $('ergebnis'),
    badgeLang: $('badge-lang'),
    badgeEngine: $('badge-engine'),
    aiDot: $('ai-dot'),
    engineLabel: $('engine-label'),
    resultLoading: $('result-loading'),
    loadingText: $('loading-text'),
    resultEmpty: $('result-empty'),
    resultEmail: $('result-email'),
    resultMessage: $('result-message'),

    // E-Mail outputs & copy
    btnCopyRecipient: $('btn-copy-recipient'),
    btnCopySubject: $('btn-copy-subject'),
    btnCopyBody: $('btn-copy-body'),
    btnCopyAll: $('btn-copy-all'),
    btnOpenMail: $('btn-open-mail'),
    btnCopySubjectIcon: $('btn-copy-subject-icon'),
    btnCopyBodyIcon: $('btn-copy-body-icon'),
    outputSubject: $('output-subject'),
    outputEmailBody: $('output-email-body'),

    // Message outputs & copy
    outputMsgBody: $('output-msg-body'),
    outputMsgCount: $('output-msg-count'),
    btnCopyMsgIcon: $('btn-copy-msg-icon'),
    btnCopyMsg: $('btn-copy-msg'),
    btnSendMsg: $('btn-send-msg'),

    // Drawer
    drawerBackdrop: $('drawer-backdrop'),
    drawer: $('menu-drawer'),
    drawerSummary: $('drawer-summary'),
    btnCloseMenu: $('btn-close-menu'),
    btnDrawerDone: $('btn-drawer-done'),
    langActivePill: $('lang-active-pill'),
    langGrid: $('lang-grid'),
    templatesList: $('templates-list'),
    btnSaveDraft: $('btn-save-draft'),
    btnExportTxt: $('btn-export-txt'),
    draftCount: $('draft-count'),
    draftsList: $('drafts-list'),
    inputSender: $('input-sender'),
    inputGeminiKey: $('input-gemini-key'),
    btnSaveKey: $('btn-save-key'),
    btnClearKey: $('btn-clear-key'),
    btnDrawerTheme: $('btn-drawer-theme'),
    btnDrawerFullscreen: $('btn-drawer-fullscreen'),
    btnResetAll: $('btn-reset-all'),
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
    loadPrefs();
    loadDrafts();
    renderTones();
    renderLanguages();
    renderTemplates();
    renderDrafts();
    bindEvents();
    applyTheme(state.theme);
    syncUI();
  }

  function loadPrefs() {
    try {
      const legacy = JSON.parse(localStorage.getItem('ne_studio_prefs_v1') || '{}');
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      const merged = { ...legacy, ...saved };

      if (merged.theme === 'dark' || merged.theme === 'light') {
        state.theme = merged.theme;
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        state.theme = 'dark';
      }
      if (merged.senderName) {
        state.senderName = merged.senderName;
        el.inputSender.value = merged.senderName;
      }
      if (merged.geminiApiKey) {
        state.geminiApiKey = merged.geminiApiKey;
        el.inputGeminiKey.value = merged.geminiApiKey;
      }
    } catch (_) {}
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        theme: state.theme,
        senderName: state.senderName,
        geminiApiKey: state.geminiApiKey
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
     Render Lists (Tones, Languages, Templates, Drafts)
     ========================================================================== */
  function renderTones() {
    el.toneList.innerHTML = '';
    window.TextEngine.TONES.forEach((t) => {
      const active = state.tones.includes(t.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tone-chip${active ? ' active' : ''}`;
      btn.setAttribute('aria-pressed', String(active));
      btn.title = t.desc;
      btn.textContent = t.label;
      btn.addEventListener('click', () => {
        const idx = state.tones.indexOf(t.id);
        if (idx >= 0) {
          state.tones.splice(idx, 1);
        } else {
          state.tones.push(t.id);
        }
        renderTones();
        syncUI();
        scheduleAutoRefresh();
      });
      el.toneList.appendChild(btn);
    });
  }

  function renderLanguages() {
    el.langGrid.innerHTML = '';
    el.quickLang.innerHTML = '';

    window.TextEngine.LANGUAGES.forEach((l) => {
      const opt = document.createElement('option');
      opt.value = l.code;
      opt.textContent = `${l.flag} ${l.label}`;
      opt.selected = state.targetLanguage === l.code;
      el.quickLang.appendChild(opt);

      const active = state.targetLanguage === l.code;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lang-btn${active ? ' active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(active));
      btn.innerHTML = `<span class="flag">${l.flag}</span><span><strong>${l.label}</strong><small>${l.native}</small></span>`;
      btn.addEventListener('click', () => {
        setLanguage(l.code, true);
      });
      el.langGrid.appendChild(btn);
    });
  }

  function setLanguage(code, fromDrawer = false) {
    state.targetLanguage = code;
    renderLanguages();
    syncUI();
    const lang = getLang();
    showToast(code === 'de' ? 'Sprache: Deutsch' : `Zielsprache: ${lang.flag} ${lang.label}`);
    if (fromDrawer) closeDrawer();
    if (state.rawText.trim() && state.variants) {
      generateVariants(false);
    }
  }

  function renderTemplates() {
    el.templatesList.innerHTML = '';
    window.TextEngine.TEMPLATES.forEach((tpl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'action-row';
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
        el.inputText.value = state.rawText;

        renderTones();
        syncUI();
        closeDrawer();
        showToast(`Vorlage „${tpl.label}“ geladen`);
        generateVariants(true);
      });
      el.templatesList.appendChild(btn);
    });
  }

  function renderDrafts() {
    el.draftCount.textContent = String(state.drafts.length);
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
      openBtn.innerHTML = `<strong>${esc(d.title)}</strong><small>${d.mode === 'email' ? 'E-Mail' : 'Nachricht'} · ${esc(d.date)}</small>`;
      openBtn.addEventListener('click', () => {
        state.mode = d.mode === 'message' ? 'message' : 'email';
        state.formality = d.formality === 'du' ? 'du' : 'sie';
        state.salutation = d.salutation === 'herr' ? 'herr' : d.salutation === 'frau' ? 'frau' : 'neutral';
        state.recipientName = d.recipientName || '';
        state.recipientEmail = d.recipientEmail || '';
        state.customSubject = d.customSubject || '';
        state.rawText = d.rawText || '';
        state.tones = d.tones && d.tones.length ? [...d.tones] : ['formell'];
        state.targetLanguage = d.targetLanguage || 'de';
        state.includeEmojis = Boolean(d.includeEmojis);

        el.inputRecipient.value = state.recipientName;
        el.inputEmail.value = state.recipientEmail;
        el.inputSubject.value = state.customSubject;
        el.inputText.value = state.rawText;

        renderTones();
        renderLanguages();
        syncUI();
        closeDrawer();
        showToast('Entwurf geladen');
        if (state.rawText.trim()) generateVariants(true);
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
    // Header & Drawer
    el.btnOpenMenu.addEventListener('click', () => toggleDrawer());
    el.btnCloseMenu.addEventListener('click', closeDrawer);
    el.btnDrawerDone.addEventListener('click', closeDrawer);
    el.drawerBackdrop.addEventListener('click', closeDrawer);

    el.btnThemeMobile.addEventListener('click', toggleTheme);
    el.btnThemeDesktop.addEventListener('click', toggleTheme);
    el.btnDrawerTheme.addEventListener('click', toggleTheme);
    el.btnDrawerFullscreen.addEventListener('click', toggleFullscreen);

    document.querySelectorAll('[data-tab]').forEach((tab) => {
      tab.addEventListener('click', () => setDrawerTab(tab.dataset.tab));
    });

    // Mode switch
    el.modeEmail.addEventListener('click', () => switchMode('email'));
    el.modeMessage.addEventListener('click', () => switchMode('message'));

    // Anrede & Ansprache
    el.salFrau.addEventListener('click', () => { state.salutation = 'frau'; syncUI(); scheduleAutoRefresh(); });
    el.salHerr.addEventListener('click', () => { state.salutation = 'herr'; syncUI(); scheduleAutoRefresh(); });
    el.salNeutral.addEventListener('click', () => { state.salutation = 'neutral'; syncUI(); scheduleAutoRefresh(); });

    el.formDu.addEventListener('click', () => { state.formality = 'du'; syncUI(); scheduleAutoRefresh(); });
    el.formSie.addEventListener('click', () => { state.formality = 'sie'; syncUI(); scheduleAutoRefresh(); });

    // Inputs
    el.inputEmail.addEventListener('input', (e) => {
      state.recipientEmail = e.target.value;
      el.btnCopyRecipient.disabled = !state.recipientEmail.trim();
    });
    el.inputRecipient.addEventListener('input', (e) => {
      state.recipientName = e.target.value;
      scheduleAutoRefresh(600);
    });
    el.inputSubject.addEventListener('input', (e) => {
      state.customSubject = e.target.value;
      scheduleAutoRefresh(600);
    });
    el.inputText.addEventListener('input', (e) => {
      state.rawText = e.target.value.slice(0, 5000);
      if (e.target.value.length > 5000) e.target.value = state.rawText;
      syncUI();
      if (!state.rawText.trim()) {
        state.variants = null;
        renderResult();
      } else if (state.variants && state.targetLanguage === 'de' && !state.geminiApiKey) {
        scheduleAutoRefresh(650);
      }
    });

    el.btnClear.addEventListener('click', () => {
      state.rawText = '';
      state.variants = null;
      el.inputText.value = '';
      syncUI();
      renderResult();
      el.inputText.focus();
    });

    el.btnDictate.addEventListener('click', toggleDictation);

    el.chkProofread.addEventListener('change', (e) => {
      state.autoProofread = e.target.checked;
      scheduleAutoRefresh(200);
    });

    el.chkEmojis.addEventListener('change', (e) => {
      state.includeEmojis = e.target.checked;
      scheduleAutoRefresh(200);
    });

    el.quickLang.addEventListener('change', (e) => {
      setLanguage(e.target.value, false);
    });

    // Generate 3 variants
    el.btnGenerate.addEventListener('click', () => generateVariants(true));

    // Variant tabs
    document.querySelectorAll('[data-variant]').forEach((tab) => {
      tab.addEventListener('click', () => {
        if (!state.variants) return;
        state.activeVariant = Number(tab.dataset.variant);
        renderResult();
      });
    });

    // Badges
    el.badgeLang.addEventListener('click', () => openDrawer('sprache'));
    el.badgeEngine.addEventListener('click', () => openDrawer('einstellungen'));

    // Editable outputs keep state in sync
    el.outputSubject.addEventListener('input', (e) => {
      const v = getActiveVariant();
      if (v) v.subject = e.target.value;
    });
    el.outputEmailBody.addEventListener('input', (e) => {
      const v = getActiveVariant();
      if (v) v.body = e.target.value;
      autoResize(el.outputEmailBody);
    });
    el.outputMsgBody.addEventListener('input', (e) => {
      const v = getActiveVariant();
      if (v) v.body = e.target.value;
      el.outputMsgCount.textContent = `${e.target.value.length} Zeichen`;
      autoResize(el.outputMsgBody);
    });

    // Copy & Send actions
    el.btnCopyRecipient.addEventListener('click', () => copyText(el.btnCopyRecipient, state.recipientEmail.trim(), false));
    el.btnCopySubject.addEventListener('click', () => copyText(el.btnCopySubject, getActiveVariant()?.subject || '', false));
    el.btnCopySubjectIcon.addEventListener('click', () => copyText(el.btnCopySubjectIcon, getActiveVariant()?.subject || '', true));
    el.btnCopyBody.addEventListener('click', () => copyText(el.btnCopyBody, getActiveVariant()?.body || '', false));
    el.btnCopyBodyIcon.addEventListener('click', () => copyText(el.btnCopyBodyIcon, getActiveVariant()?.body || '', true));
    el.btnCopyAll.addEventListener('click', () => copyText(el.btnCopyAll, buildAllEmailText(), false));
    el.btnOpenMail.addEventListener('click', openExternal);

    el.btnCopyMsg.addEventListener('click', () => copyText(el.btnCopyMsg, getActiveVariant()?.body || '', false));
    el.btnCopyMsgIcon.addEventListener('click', () => copyText(el.btnCopyMsgIcon, getActiveVariant()?.body || '', true));
    el.btnSendMsg.addEventListener('click', openExternal);

    // Drawer Settings & Drafts
    el.inputSender.addEventListener('input', (e) => {
      state.senderName = e.target.value;
      savePrefs();
      scheduleAutoRefresh(600);
    });
    el.btnSaveKey.addEventListener('click', () => {
      state.geminiApiKey = el.inputGeminiKey.value.trim();
      savePrefs();
      syncUI();
      showToast(state.geminiApiKey ? 'Gemini KI-Schlüssel gespeichert' : 'Schlüssel entfernt – Lokale Engine aktiv');
    });
    el.btnClearKey.addEventListener('click', () => {
      state.geminiApiKey = '';
      el.inputGeminiKey.value = '';
      savePrefs();
      syncUI();
      showToast('API-Schlüssel entfernt');
    });

    el.btnSaveDraft.addEventListener('click', saveCurrentDraft);
    el.btnExportTxt.addEventListener('click', exportTxt);
    el.btnResetAll.addEventListener('click', () => { closeDrawer(); resetAll(); });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.drawerOpen) { closeDrawer(); return; }
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 'm') { e.preventDefault(); toggleDrawer(); }
      else if (e.key.toLowerCase() === 'd') { e.preventDefault(); toggleDictation(); }
      else if (e.key === 'Enter') { e.preventDefault(); generateVariants(true); }
    });
  }

  /* ==========================================================================
     State Sync & Rendering
     ========================================================================== */
  function getLang() {
    return window.TextEngine.LANGUAGES.find((l) => l.code === state.targetLanguage) || window.TextEngine.LANGUAGES[0];
  }

  function getActiveVariant() {
    return state.variants ? state.variants[state.activeVariant] || state.variants[0] : null;
  }

  function switchMode(mode) {
    if (state.mode === mode) return;
    state.mode = mode;
    state.variants = null;
    state.activeVariant = 0;
    state.formality = mode === 'message' ? 'du' : 'sie';
    syncUI();
    renderResult();
  }

  function syncUI() {
    const isEmail = state.mode === 'email';

    el.modeEmail.classList.toggle('active', isEmail);
    el.modeEmail.setAttribute('aria-checked', String(isEmail));
    el.modeMessage.classList.toggle('active', !isEmail);
    el.modeMessage.setAttribute('aria-checked', String(!isEmail));

    el.emailRecipientBlock.hidden = !isEmail;
    el.emailSalutationBlock.hidden = !isEmail;
    el.emailSubjectBlock.hidden = !isEmail;

    // Salutation
    [
      [el.salFrau, 'frau'],
      [el.salHerr, 'herr'],
      [el.salNeutral, 'neutral']
    ].forEach(([btn, val]) => {
      const on = state.salutation === val;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-checked', String(on));
    });

    const isNeutral = state.salutation === 'neutral';
    el.inputRecipient.disabled = isNeutral;
    el.inputRecipient.placeholder = isNeutral ? 'Neutral' : 'Müller';

    // Formality
    el.formDu.classList.toggle('active', state.formality === 'du');
    el.formDu.setAttribute('aria-checked', String(state.formality === 'du'));
    el.formSie.classList.toggle('active', state.formality === 'sie');
    el.formSie.setAttribute('aria-checked', String(state.formality === 'sie'));

    // Textarea labels & placeholders
    el.inputTextLabel.textContent = isEmail ? 'Inhalt / Stichpunkte' : 'Deine Nachricht';
    el.inputText.rows = isEmail ? 6 : 8;
    el.inputText.placeholder = isEmail
      ? 'z. B. Termin nächste Woche verschieben, Unterlagen nachreichen…'
      : 'Schreib einfach drauflos – die KI formuliert es schön.';
    el.btnClear.hidden = !state.rawText.length;
    el.charCounter.textContent = `${state.rawText.length} / 5000 Zeichen`;

    // Switches & Language
    el.chkProofread.checked = state.autoProofread;
    el.chkEmojis.checked = state.includeEmojis;
    el.quickLang.value = state.targetLanguage;

    const lang = getLang();
    const isTranslated = lang.code !== 'de';
    el.langActivePill.textContent = `${lang.flag} ${lang.label}`;
    el.badgeLang.hidden = !isTranslated;
    el.badgeLang.textContent = `${lang.flag} ${lang.label}`;

    // Engine status
    const hasGemini = Boolean(state.geminiApiKey);
    el.aiDot.classList.toggle('connected', hasGemini);
    el.engineLabel.textContent = hasGemini ? 'Gemini KI' : 'Lokal';

    // CTA Button
    el.btnGenerate.disabled = state.loading;
    el.ctaSparkles.hidden = state.loading;
    el.ctaSpinner.hidden = !state.loading;
    el.ctaLabel.textContent = state.loading
      ? (isTranslated ? `Übersetze (${lang.label})…` : 'Formuliere…')
      : (isEmail ? '3 E-Mail-Varianten erstellen' : '3 Nachrichten-Varianten erstellen');

    // Drawer summary
    const toneLabels = state.tones.length
      ? state.tones.map((id) => window.TextEngine.TONES.find((t) => t.id === id)?.label || id).slice(0, 2).join(', ')
      : 'Natürlich';
    el.drawerSummary.textContent = `${isEmail ? 'E-Mail' : 'Nachricht'} · ${state.formality === 'sie' ? 'Sie' : 'Du'} · ${toneLabels}${isTranslated ? ` · ${lang.flag}` : ''}`;

    el.btnCopyRecipient.disabled = !state.recipientEmail.trim();
  }

  function autoResize(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.max(ta.scrollHeight, 96)}px`;
  }

  function renderResult() {
    const isEmail = state.mode === 'email';
    const hasVariants = Array.isArray(state.variants) && state.variants.length > 0;
    const v = getActiveVariant();
    const lang = getLang();
    const dir = lang.rtl ? 'rtl' : 'ltr';

    document.querySelectorAll('[data-variant]').forEach((tab) => {
      const idx = Number(tab.dataset.variant);
      const active = hasVariants && state.activeVariant === idx;
      tab.disabled = !hasVariants || state.loading;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    el.resultLoading.hidden = !state.loading;
    el.resultEmpty.hidden = state.loading || hasVariants;
    el.resultEmail.hidden = state.loading || !hasVariants || !isEmail;
    el.resultMessage.hidden = state.loading || !hasVariants || isEmail;

    if (!v || state.loading) return;

    if (isEmail) {
      el.outputSubject.value = v.subject || '';
      el.outputEmailBody.value = v.body || '';
      el.outputSubject.setAttribute('dir', dir);
      el.outputEmailBody.setAttribute('dir', dir);
      el.btnCopyRecipient.disabled = !state.recipientEmail.trim();
      el.btnCopySubject.disabled = !v.subject;
      el.btnCopyBody.disabled = !v.body;
      el.btnCopyAll.disabled = !v.body;
      requestAnimationFrame(() => autoResize(el.outputEmailBody));
    } else {
      el.outputMsgBody.value = v.body || '';
      el.outputMsgBody.setAttribute('dir', dir);
      el.outputMsgCount.textContent = `${(v.body || '').length} Zeichen`;
      el.btnCopyMsg.disabled = !v.body;
      requestAnimationFrame(() => autoResize(el.outputMsgBody));
    }
  }

  /* ==========================================================================
     3-Variant Generation & Translation
     ========================================================================== */
  function getOptions() {
    return {
      mode: state.mode,
      formality: state.formality,
      salutation: state.salutation,
      recipientName: state.recipientName,
      senderName: state.senderName,
      rawText: state.rawText,
      tones: state.tones.length ? [...state.tones] : ['freundlich'],
      targetLanguage: state.targetLanguage,
      includeEmojis: state.includeEmojis,
      autoProofread: state.autoProofread,
      customSubject: state.mode === 'email' ? state.customSubject : ''
    };
  }

  function scheduleAutoRefresh(delay = 350) {
    if (!state.variants || !state.rawText.trim()) return;
    if (state.geminiApiKey || state.targetLanguage !== 'de') return;
    clearTimeout(autoUpdateTimer);
    autoUpdateTimer = setTimeout(() => {
      const localBundle = window.TextEngine.generateLocalVariants(getOptions());
      state.variants = localBundle.variants;
      renderResult();
    }, delay);
  }

  async function generateVariants(scrollOnMobile = true) {
    if (!state.rawText.trim()) {
      showToast('Bitte zuerst einen Text eingeben.');
      el.inputText.focus();
      return;
    }

    clearTimeout(autoUpdateTimer);
    if (abortCtrl) { try { abortCtrl.abort(); } catch (_) {} }
    abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;

    const opts = getOptions();
    const lang = getLang();
    const isTranslated = opts.targetLanguage !== 'de';

    state.loading = true;
    el.loadingText.textContent = isTranslated
      ? `Drei Varianten werden auf ${lang.label} formuliert…`
      : 'Drei Varianten werden formuliert…';
    syncUI();
    renderResult();

    try {
      // 1. Gemini KI (wenn Schlüssel hinterlegt)
      if (state.geminiApiKey) {
        try {
          const res = await window.TextEngine.generateVariantsWithGemini(opts, state.geminiApiKey, abortCtrl?.signal || null);
          state.variants = res.variants;
          state.activeVariant = 0;
          state.engineUsed = 'gemini';
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          showToast('Gemini nicht erreichbar – Lokale Engine aktiv');
        }
      }

      // 2. Lokale 3-Varianten-Engine (+ kostenlose Übersetzung falls Zielsprache !== Deutsch)
      const localBundle = window.TextEngine.generateLocalVariants(opts);

      if (isTranslated) {
        try {
          const translated = await window.TextEngine.translateVariants(localBundle, opts.targetLanguage, abortCtrl?.signal || null);
          state.variants = translated.variants;
          state.activeVariant = 0;
          state.engineUsed = 'translate';
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          state.variants = localBundle.variants;
          state.activeVariant = 0;
          state.engineUsed = 'local';
          showToast('Übersetzung benötigt Internet oder Gemini-Schlüssel');
          return;
        }
      }

      state.variants = localBundle.variants;
      state.activeVariant = 0;
      state.engineUsed = 'local';
    } finally {
      state.loading = false;
      syncUI();
      renderResult();
      if (scrollOnMobile && state.variants && window.innerWidth < 1024) {
        setTimeout(() => {
          el.ergebnis.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    }
  }

  /* ==========================================================================
     Copy, Mailto / SMS & Export
     ========================================================================== */
  function buildAllEmailText() {
    const v = getActiveVariant();
    if (!v) return '';
    const recipient = state.recipientEmail.trim();
    return [
      recipient && `An: ${recipient}`,
      v.subject && `Betreff: ${v.subject}`,
      v.body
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
      if (iconOnly) {
        button.innerHTML = CHECK_SVG;
      } else {
        button.innerHTML = `${CHECK_SVG}<span>Kopiert!</span>`;
      }
      clearTimeout(button._copyTimer);
      button._copyTimer = setTimeout(() => {
        button.classList.remove('copied');
        button.innerHTML = origHtml;
      }, 1700);
    } catch (_) {
      showToast('Kopieren nicht möglich');
    }
  }

  function openExternal() {
    const v = getActiveVariant();
    if (!v || !v.body.trim()) {
      showToast('Noch kein Text vorhanden');
      return;
    }

    if (state.mode === 'email') {
      const to = encodeURIComponent(state.recipientEmail.trim());
      const sub = encodeURIComponent(v.subject || '');
      const body = encodeURIComponent(v.body);
      window.location.href = `mailto:${to}?subject=${sub}&body=${body}`;
      showToast('E-Mail-App wird geöffnet…');
    } else if (navigator.share) {
      navigator.share({ text: v.body }).catch(() => {});
    } else {
      window.location.href = `sms:?&body=${encodeURIComponent(v.body)}`;
      showToast('Nachrichten-App wird geöffnet…');
    }
  }

  function saveCurrentDraft() {
    if (!state.rawText.trim()) {
      showToast('Kein Text zum Speichern');
      return;
    }
    const v = getActiveVariant();
    const title = (state.mode === 'email' ? (v?.subject || state.customSubject) : '') || state.rawText.trim().slice(0, 42);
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
      includeEmojis: state.includeEmojis
    });
    state.drafts = state.drafts.slice(0, 20);
    saveDrafts();
    renderDrafts();
    showToast('Entwurf gespeichert');
  }

  function exportTxt() {
    const v = getActiveVariant();
    if (!v || !v.body.trim()) {
      showToast('Zuerst Varianten erstellen');
      return;
    }
    const content = state.mode === 'email' ? buildAllEmailText() : v.body;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.mode === 'email' ? 'email' : 'nachricht'}-${new Date().toISOString().slice(0, 10)}.txt`;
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
    state.variants = null;
    state.activeVariant = 0;

    el.inputEmail.value = '';
    el.inputRecipient.value = '';
    el.inputSubject.value = '';
    el.inputText.value = '';

    renderTones();
    renderLanguages();
    syncUI();
    renderResult();
    showToast('Alle Felder zurückgesetzt');
  }

  /* ==========================================================================
     Dictation (Web Speech API, de-DE)
     ========================================================================== */
  function toggleDictation() {
    if (state.isRecording) stopDictation();
    else startDictation();
  }

  function startDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      showToast('Diktieren wird von diesem Browser nicht unterstützt (Chrome, Edge oder Safari nutzen).');
      return;
    }

    recognition = new SR();
    recognition.lang = 'de-DE';
    recognition.continuous = true;
    recognition.interimResults = true;

    dictationBase = state.rawText.trim() ? `${state.rawText.trim()} ` : '';
    let finalChunk = '';

    recognition.onstart = () => {
      state.isRecording = true;
      el.btnDictate.classList.add('listening');
      el.btnDictate.setAttribute('aria-pressed', 'true');
      el.iconMic.hidden = true;
      el.iconMicOff.hidden = false;
      el.dictateLabel.textContent = 'Diktat beenden';
      el.dictationLive.hidden = false;
      el.dictationInterim.textContent = 'Höre zu (Deutsch)…';
    };

    recognition.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalChunk += `${t.trim()} `;
        else interim += t;
      }
      const combined = (dictationBase + finalChunk + interim).trim().slice(0, 5000);
      state.rawText = combined;
      el.inputText.value = combined;
      el.dictationInterim.textContent = interim.trim() || 'Höre zu (Deutsch)…';
      syncUI();
    };

    recognition.onerror = (e) => {
      if (e.error === 'not-allowed') showToast('Bitte Mikrofonzugriff erlauben.');
      stopDictation();
    };

    recognition.onend = () => {
      if (state.isRecording) stopDictation();
    };

    try {
      recognition.start();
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
    el.dictateLabel.textContent = 'Diktieren';
    el.dictationLive.hidden = true;
  }

  /* ==========================================================================
     Drawer, Theme, Fullscreen & Toast
     ========================================================================== */
  function openDrawer(tab = null) {
    if (tab) setDrawerTab(tab);
    state.drawerOpen = true;
    el.drawer.hidden = false;
    el.drawerBackdrop.hidden = false;
    el.btnOpenMenu.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    state.drawerOpen = false;
    el.drawer.hidden = true;
    el.drawerBackdrop.hidden = true;
    el.btnOpenMenu.setAttribute('aria-expanded', 'false');
  }

  function toggleDrawer() {
    if (state.drawerOpen) closeDrawer();
    else openDrawer();
  }

  function setDrawerTab(tab) {
    state.drawerTab = tab;
    document.querySelectorAll('[data-tab]').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    ['sprache', 'vorlagen', 'entwuerfe', 'einstellungen'].forEach((id) => {
      const p = $(`panel-${id}`);
      if (p) { p.hidden = id !== tab; p.classList.toggle('active', id === tab); }
    });
  }

  function applyTheme(theme) {
    state.theme = theme;
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('.icon-sun').forEach((n) => { n.hidden = !isDark; });
    document.querySelectorAll('.icon-moon').forEach((n) => { n.hidden = isDark; });
    if (el.metaThemeColor) {
      el.metaThemeColor.setAttribute('content', isDark ? '#071021' : '#f3f7fe');
    }
  }

  function toggleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    savePrefs();
  }

  function toggleFullscreen() {
    const docEl = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      const req = docEl.requestFullscreen || docEl.webkitRequestFullscreen;
      if (req) req.call(docEl).catch(() => {});
    } else {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) exit.call(document).catch(() => {});
    }
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2200);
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
