/* ==========================================================================
   app.js — TextFlow Web App Controller (v2.0)
   Komplett neu geschrieben für die moderne Webbrowser-App
   ========================================================================== */

(() => {
  const DRAFTS_KEY = 'textflow_drafts_v2';
  const PREFS_KEY = 'textflow_prefs_v2';

  const state = {
    mode: 'message', // 'message' | 'email'
    formality: 'du', // 'du' | 'sie'
    salutation: 'herr', // 'herr' | 'frau' | 'damen-herren'
    recipientName: '',
    senderName: '',
    recipientEmail: '',
    customSubject: '',
    rawText: '',
    tones: ['freundlich'],
    targetLanguage: 'de',
    includeEmojis: false,
    autoProofread: true,
    variant: 0,
    theme: 'light',
    isFullscreen: false,
    geminiApiKey: '',
    drafts: [],
    generatedSubject: 'Kurze Rückmeldung',
    generatedText: '',
    isRecording: false,
    drawerOpen: false,
    drawerTab: 'modus',
    mobileView: 'write'
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    metaThemeColor: $('meta-theme-color'),
    btnOpenMenu: $('btn-open-menu'),
    topModeMessage: $('top-mode-message'),
    topModeEmail: $('top-mode-email'),
    btnAiSettings: $('btn-ai-settings'),
    aiDot: $('ai-dot'),
    aiNavLabel: $('ai-nav-label'),
    btnTheme: $('btn-theme'),
    iconSun: $('icon-sun'),
    iconMoon: $('icon-moon'),
    btnFullscreen: $('btn-fullscreen'),
    iconFsEnter: $('icon-fs-enter'),
    iconFsExit: $('icon-fs-exit'),
    mobileReadyDot: $('mobile-ready-dot'),

    // Write panel
    dictationBanner: $('dictation-banner'),
    dictationInterim: $('dictation-interim'),
    btnStopDictation: $('btn-stop-dictation'),
    inputText: $('input-text'),
    btnDictate: $('btn-dictate'),
    dictateLabel: $('dictate-label'),
    btnClear: $('btn-clear'),
    btnRewrite: $('btn-rewrite'),
    rewriteBtnLabel: $('rewrite-btn-label'),

    // Result panel
    aiWorkingBadge: $('ai-working-badge'),
    aiWorkingText: $('ai-working-text'),
    resultLangBadge: $('result-lang-badge'),
    resultLangText: $('result-lang-text'),
    subjectBar: $('subject-bar'),
    outputSubject: $('output-subject'),
    outputText: $('output-text'),
    btnVariant: $('btn-variant'),
    btnCopy: $('btn-copy'),
    btnSend: $('btn-send'),
    sendBtnLabel: $('send-btn-label'),

    // Drawer & tabs
    drawerBackdrop: $('drawer-backdrop'),
    drawer: $('menu-drawer'),
    drawerSummary: $('drawer-summary'),
    btnCloseMenu: $('btn-close-menu'),
    btnDrawerDone: $('btn-drawer-done'),

    // Tab 1: Modus
    cardModeMessage: $('card-mode-message'),
    cardModeEmail: $('card-mode-email'),
    drawerEmailFields: $('drawer-email-fields'),
    inputEmail: $('input-email'),
    inputSubject: $('input-subject'),

    // Tab 2: Anrede
    salutationPreview: $('salutation-preview'),
    btnDu: $('btn-du'),
    btnSie: $('btn-sie'),
    btnHerr: $('btn-herr'),
    btnFrau: $('btn-frau'),
    btnDh: $('btn-dh'),
    inputRecipient: $('input-recipient'),
    inputSender: $('input-sender'),

    // Tab 3: Tonalität
    toneCount: $('tone-count'),
    toneList: $('tone-list'),
    btnResetTones: $('btn-reset-tones'),

    // Tab 4: Übersetzen
    langActivePill: $('lang-active-pill'),
    langGrid: $('lang-grid'),

    // Tab 5: Optionen
    chkProofread: $('chk-proofread'),
    chkEmojis: $('chk-emojis'),
    emojiSample: $('emoji-sample'),
    btnDrawerAi: $('btn-drawer-ai'),
    drawerAiStatus: $('drawer-ai-status'),
    btnSaveDraft: $('btn-save-draft'),
    btnExportTxt: $('btn-export-txt'),
    btnDrawerFullscreen: $('btn-drawer-fullscreen'),
    btnResetAll: $('btn-reset-all'),

    // Tab 6: Vorlagen
    templatesList: $('templates-list'),
    draftCount: $('draft-count'),
    draftsList: $('drafts-list'),

    // Modal & Toast
    modalBackdrop: $('modal-backdrop'),
    modalTitle: $('modal-title'),
    modalBody: $('modal-body'),
    modalFoot: $('modal-foot'),
    btnModalClose: $('btn-modal-close'),
    toast: $('toast')
  };

  let toastTimer = null;
  let rewriteTimer = null;
  let abortCtrl = null;
  let lastKey = '';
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
    runRewrite(false, false);

    if (!isMobile() && el.inputText) {
      el.inputText.focus();
    }
  }

  function loadPrefs() {
    try {
      // Übernimmt bei Bedarf auch einen bereits früher gespeicherten Gemini-Schlüssel
      const old = JSON.parse(localStorage.getItem('ne_studio_prefs_v1') || '{}');
      const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}');
      const merged = { ...old, ...saved };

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
     Rendering Dynamic Lists
     ========================================================================== */
  function renderTones() {
    el.toneList.innerHTML = '';
    window.TextEngine.TONES.forEach((t) => {
      const active = state.tones.includes(t.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tone-btn${active ? ' active' : ''}`;
      btn.setAttribute('aria-pressed', String(active));
      btn.title = t.desc;
      btn.textContent = active ? `✓ ${t.label}` : t.label;
      btn.addEventListener('click', () => {
        const idx = state.tones.indexOf(t.id);
        if (idx >= 0) {
          if (state.tones.length === 1) {
            showToast('Mindestens eine Tonalität bleibt aktiv');
            return;
          }
          state.tones.splice(idx, 1);
        } else {
          state.tones.push(t.id);
        }
        renderTones();
        syncUI();
        scheduleRewrite(350);
      });
      el.toneList.appendChild(btn);
    });
  }

  function renderLanguages() {
    el.langGrid.innerHTML = '';
    window.TextEngine.LANGUAGES.forEach((l) => {
      const active = state.targetLanguage === l.code;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lang-btn${active ? ' active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(active));
      btn.innerHTML = `<span class="flag">${l.flag}</span><span><strong>${l.label}</strong><small>${l.native}</small></span>`;
      btn.addEventListener('click', () => {
        state.targetLanguage = l.code;
        renderLanguages();
        syncUI();
        scheduleRewrite(200);
        showToast(l.code === 'de' ? 'Sprache: Deutsch' : `Übersetze auf ${l.label}…`);
      });
      el.langGrid.appendChild(btn);
    });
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
        state.salutation = tpl.salutation;
        state.recipientName = tpl.recipientName;
        state.tones = [...tpl.tones];
        state.customSubject = tpl.mode === 'email' ? tpl.subject : '';
        state.rawText = tpl.text;
        state.variant = 0;

        el.inputRecipient.value = state.recipientName;
        el.inputSubject.value = state.customSubject;
        el.inputText.value = state.rawText;

        renderTones();
        syncUI();
        closeDrawer();
        if (isMobile()) setMobileView('write');
        scheduleRewrite(200);
        showToast(`Vorlage „${tpl.label}“ geladen`);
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
        state.mode = d.mode;
        state.formality = d.formality;
        state.salutation = d.salutation;
        state.recipientName = d.recipientName || '';
        state.recipientEmail = d.recipientEmail || '';
        state.customSubject = d.customSubject || '';
        state.rawText = d.rawText || '';
        state.tones = d.tones?.length ? [...d.tones] : ['freundlich'];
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
        if (isMobile()) setMobileView('write');
        scheduleRewrite(200);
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
    // Topbar & Drawer
    el.btnOpenMenu.addEventListener('click', () => toggleDrawer());
    el.btnCloseMenu.addEventListener('click', closeDrawer);
    el.btnDrawerDone.addEventListener('click', closeDrawer);
    el.drawerBackdrop.addEventListener('click', closeDrawer);

    document.querySelectorAll('[data-tab]').forEach((tab) => {
      tab.addEventListener('click', () => setDrawerTab(tab.dataset.tab));
    });

    // Mode buttons
    [el.topModeMessage, el.cardModeMessage].forEach((b) => b.addEventListener('click', () => setMode('message')));
    [el.topModeEmail, el.cardModeEmail].forEach((b) => b.addEventListener('click', () => setMode('email')));

    // Anrede
    el.btnDu.addEventListener('click', () => { state.formality = 'du'; syncUI(); scheduleRewrite(250); });
    el.btnSie.addEventListener('click', () => { state.formality = 'sie'; syncUI(); scheduleRewrite(250); });
    el.btnHerr.addEventListener('click', () => { state.salutation = 'herr'; syncUI(); scheduleRewrite(250); });
    el.btnFrau.addEventListener('click', () => { state.salutation = 'frau'; syncUI(); scheduleRewrite(250); });
    el.btnDh.addEventListener('click', () => { state.salutation = 'damen-herren'; syncUI(); scheduleRewrite(250); });

    el.inputRecipient.addEventListener('input', (e) => { state.recipientName = e.target.value; syncUI(); scheduleRewrite(700); });
    el.inputSender.addEventListener('input', (e) => { state.senderName = e.target.value; savePrefs(); scheduleRewrite(700); });
    el.inputEmail.addEventListener('input', (e) => { state.recipientEmail = e.target.value; });
    el.inputSubject.addEventListener('input', (e) => { state.customSubject = e.target.value; scheduleRewrite(700); });

    // Tones & Options
    el.btnResetTones.addEventListener('click', () => {
      state.tones = ['freundlich'];
      renderTones();
      syncUI();
      scheduleRewrite(250);
    });

    el.chkProofread.addEventListener('change', (e) => {
      state.autoProofread = e.target.checked;
      syncUI();
      scheduleRewrite(250);
    });

    el.chkEmojis.addEventListener('change', (e) => {
      state.includeEmojis = e.target.checked;
      syncUI();
      scheduleRewrite(250);
    });

    // Write panel
    el.inputText.addEventListener('input', (e) => {
      state.rawText = e.target.value;
      el.btnClear.hidden = !state.rawText.length;
      scheduleRewrite(1000);
    });

    el.inputText.addEventListener('blur', () => {
      if (state.rawText.trim()) {
        clearTimeout(rewriteTimer);
        runRewrite(true, false);
      }
    });

    el.btnClear.addEventListener('click', () => {
      state.rawText = '';
      el.inputText.value = '';
      el.btnClear.hidden = true;
      runRewrite(false, false);
      el.inputText.focus();
    });

    el.btnDictate.addEventListener('click', toggleDictation);
    el.btnStopDictation.addEventListener('click', stopDictation);

    el.btnRewrite.addEventListener('click', async () => {
      clearTimeout(rewriteTimer);
      await runRewrite(true, true);
      if (isMobile() && state.rawText.trim()) {
        setMobileView('result');
      }
    });

    // Result panel
    el.outputText.addEventListener('input', (e) => { state.generatedText = e.target.value; });
    el.outputSubject.addEventListener('input', (e) => {
      state.generatedSubject = e.target.value;
      state.customSubject = e.target.value;
      el.inputSubject.value = e.target.value;
    });
    el.resultLangBadge.addEventListener('click', () => openDrawer('sprache'));

    el.btnVariant.addEventListener('click', () => {
      clearTimeout(rewriteTimer);
      state.variant += 1;
      runRewrite(true, true);
      showToast('Neue Variante wird erstellt…');
    });

    el.btnCopy.addEventListener('click', copyOutput);
    el.btnSend.addEventListener('click', openExternal);

    // Topbar & Drawer Actions
    el.btnAiSettings.addEventListener('click', openAiModal);
    el.btnDrawerAi.addEventListener('click', () => { closeDrawer(); openAiModal(); });
    el.btnTheme.addEventListener('click', toggleTheme);
    el.btnFullscreen.addEventListener('click', toggleFullscreen);
    el.btnDrawerFullscreen.addEventListener('click', toggleFullscreen);
    el.btnSaveDraft.addEventListener('click', saveCurrentDraft);
    el.btnExportTxt.addEventListener('click', exportTxt);
    el.btnResetAll.addEventListener('click', () => { closeDrawer(); resetAll(); });

    // Mobile view switch
    document.querySelectorAll('[data-mobile-view-btn]').forEach((btn) => {
      btn.addEventListener('click', () => setMobileView(btn.dataset.mobileViewBtn));
    });

    // Modal
    el.btnModalClose.addEventListener('click', closeModal);
    el.modalBackdrop.addEventListener('click', (e) => { if (e.target === el.modalBackdrop) closeModal(); });

    // Fullscreen sync & shortcuts
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    document.addEventListener('keydown', onKeyDown);
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      if (state.drawerOpen) closeDrawer();
      if (!el.modalBackdrop.hidden) closeModal();
      return;
    }
    if (e.key === 'F11') { e.preventDefault(); toggleFullscreen(); return; }
    const mod = e.metaKey || e.ctrlKey;
    if (!mod) return;
    if (e.key.toLowerCase() === 'm') { e.preventDefault(); toggleDrawer(); }
    else if (e.key.toLowerCase() === 'd') { e.preventDefault(); toggleDictation(); }
    else if (e.key === 'Enter') { e.preventDefault(); runRewrite(true, true); }
  }

  /* ==========================================================================
     Navigation, Drawer & UI Sync
     ========================================================================== */
  function isMobile() {
    return window.matchMedia && window.matchMedia('(max-width: 820px)').matches;
  }

  function setMobileView(view) {
    state.mobileView = view;
    document.body.setAttribute('data-mobile-view', view);
    document.querySelectorAll('[data-mobile-view-btn]').forEach((b) => {
      const on = b.dataset.mobileViewBtn === view;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    if (view === 'result' && state.rawText.trim()) {
      clearTimeout(rewriteTimer);
      runRewrite(true, false);
    }
  }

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
      if (on && b.scrollIntoView) b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
    ['modus', 'anrede', 'tonalitaet', 'sprache', 'optionen', 'vorlagen'].forEach((id) => {
      const p = $(`panel-${id}`);
      if (p) { p.hidden = id !== tab; p.classList.toggle('active', id === tab); }
    });
  }

  function setMode(mode) {
    state.mode = mode;
    syncUI();
    scheduleRewrite(200);
  }

  function syncUI() {
    const isEmail = state.mode === 'email';

    el.topModeMessage.classList.toggle('active', !isEmail);
    el.topModeEmail.classList.toggle('active', isEmail);
    el.cardModeMessage.classList.toggle('active', !isEmail);
    el.cardModeEmail.classList.toggle('active', isEmail);

    el.drawerEmailFields.hidden = !isEmail;
    el.subjectBar.hidden = !isEmail;
    el.sendBtnLabel.textContent = isEmail ? 'In Mail öffnen' : 'Senden';
    el.btnClear.hidden = !state.rawText.length;

    // Anrede
    el.btnDu.classList.toggle('active', state.formality === 'du');
    el.btnSie.classList.toggle('active', state.formality === 'sie');
    el.btnHerr.classList.toggle('active', state.salutation === 'herr');
    el.btnFrau.classList.toggle('active', state.salutation === 'frau');
    el.btnDh.classList.toggle('active', state.salutation === 'damen-herren');

    const isGroup = state.salutation === 'damen-herren';
    el.inputRecipient.disabled = isGroup;
    el.inputRecipient.placeholder = isGroup
      ? 'Nicht benötigt bei „Damen & Herren“'
      : state.formality === 'sie' ? 'z. B. Weber' : 'z. B. Lukas';

    el.salutationPreview.textContent = window.TextEngine.buildSalutation({
      mode: state.mode,
      formality: state.formality,
      salutation: state.salutation,
      recipientName: state.recipientName,
      tones: state.tones,
      variant: state.variant
    });

    // Tones & Options
    el.toneCount.textContent = `${state.tones.length} aktiv`;
    el.chkProofread.checked = state.autoProofread;
    el.chkEmojis.checked = state.includeEmojis;
    el.emojiSample.classList.toggle('on', state.includeEmojis);

    // Language & RTL
    const lang = window.TextEngine.LANGUAGES.find((l) => l.code === state.targetLanguage) || window.TextEngine.LANGUAGES[0];
    const translated = lang.code !== 'de';
    el.langActivePill.textContent = `${lang.flag} ${lang.label}`;
    el.resultLangBadge.hidden = !translated;
    el.resultLangText.textContent = `${lang.flag} ${lang.label}`;
    const dir = lang.rtl ? 'rtl' : 'ltr';
    el.outputText.setAttribute('dir', dir);
    el.outputSubject.setAttribute('dir', dir);

    // AI status
    const hasGemini = Boolean(state.geminiApiKey);
    el.aiDot.classList.toggle('connected', hasGemini);
    el.aiNavLabel.textContent = hasGemini ? 'Gemini KI' : 'Stil-KI';
    el.drawerAiStatus.textContent = hasGemini ? 'Gemini KI' : 'Lokal';

    // Drawer summary
    const t0 = window.TextEngine.TONES.find((t) => t.id === state.tones[0])?.label || 'Freundlich';
    const tText = state.tones.length > 1 ? `${t0} +${state.tones.length - 1}` : t0;
    el.drawerSummary.textContent = `${isEmail ? 'E-Mail' : 'Nachricht'} · ${state.formality === 'sie' ? 'Sie' : 'Du'} · ${tText}${translated ? ` · ${lang.flag}` : ''}`;
  }

  /* ==========================================================================
     Auto-Rewrite & Translation Engine
     ========================================================================== */
  function getOptions() {
    return {
      mode: state.mode,
      formality: state.formality,
      salutation: state.salutation,
      recipientName: state.recipientName,
      senderName: state.senderName,
      rawText: state.rawText,
      tones: state.tones,
      targetLanguage: state.targetLanguage,
      includeEmojis: state.includeEmojis,
      autoProofread: state.autoProofread,
      customSubject: state.customSubject,
      variant: state.variant
    };
  }

  function makeKey(o) {
    return JSON.stringify([
      o.mode, o.formality, o.salutation, o.recipientName, o.senderName,
      o.rawText.trim(), [...o.tones].sort(), o.targetLanguage,
      o.includeEmojis, o.autoProofread, o.customSubject, o.variant
    ]);
  }

  function setBusy(on, label = 'Formuliere neu…') {
    el.aiWorkingBadge.hidden = !on;
    if (label) el.aiWorkingText.textContent = label;
    el.outputText.classList.toggle('busy', on);
  }

  function applyResult(res) {
    state.generatedSubject = res.subject;
    state.generatedText = res.text;
    el.outputSubject.value = res.subject;
    el.outputText.value = res.text;
    if (res.previewEmojis?.length) el.emojiSample.textContent = res.previewEmojis[0];
    el.mobileReadyDot.hidden = !res.text.trim();
  }

  function scheduleRewrite(delay = 1000) {
    clearTimeout(rewriteTimer);
    if (state.targetLanguage === 'de' || !state.generatedText) {
      applyResult(window.TextEngine.generateLocal(getOptions()));
    }
    if (!state.rawText.trim()) {
      setBusy(false);
      lastKey = '';
      return;
    }
    rewriteTimer = setTimeout(() => runRewrite(true, false), delay);
  }

  async function runRewrite(useAI = false, force = false) {
    const opts = getOptions();
    if (!opts.rawText.trim()) {
      lastKey = '';
      setBusy(false);
      applyResult(window.TextEngine.generateLocal(opts));
      return;
    }

    const key = makeKey(opts);
    if (useAI && !force && key === lastKey) return;

    const isTranslated = opts.targetLanguage !== 'de';
    const lang = window.TextEngine.LANGUAGES.find((l) => l.code === opts.targetLanguage) || window.TextEngine.LANGUAGES[0];

    // 1. Gemini KI (wenn API-Schlüssel konfiguriert)
    if (useAI && state.geminiApiKey) {
      if (abortCtrl) { try { abortCtrl.abort(); } catch (_) {} }
      abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;

      el.btnRewrite.disabled = true;
      el.rewriteBtnLabel.textContent = isTranslated ? 'Übersetze…' : 'Formuliere…';
      setBusy(true, isTranslated ? `Gemini übersetzt (${lang.label})…` : 'Gemini KI formuliert neu…');

      try {
        const res = await window.TextEngine.generateWithGemini(opts, state.geminiApiKey, abortCtrl?.signal || null);
        lastKey = key;
        applyResult(res);
        setBusy(false);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast('Gemini nicht erreichbar – Stil-Engine aktiv');
      } finally {
        el.btnRewrite.disabled = false;
        el.rewriteBtnLabel.textContent = 'Neu formulieren';
        setBusy(false);
      }
    }

    // 2. Lokale Satz- & Sprechakt-Neuformulierung (+ kostenlose Übersetzung wenn Zielsprache !== Deutsch)
    const localRes = window.TextEngine.generateLocal(opts);

    if (useAI && isTranslated) {
      if (abortCtrl) { try { abortCtrl.abort(); } catch (_) {} }
      abortCtrl = typeof AbortController !== 'undefined' ? new AbortController() : null;

      el.btnRewrite.disabled = true;
      el.rewriteBtnLabel.textContent = 'Übersetze…';
      setBusy(true, `Übersetze auf ${lang.label}…`);

      try {
        const tr = await window.TextEngine.translateResult(localRes, opts.targetLanguage, abortCtrl?.signal || null);
        lastKey = key;
        applyResult(tr);
        setBusy(false);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        applyResult(localRes);
        showToast('Übersetzung benötigt Internet oder Gemini-Schlüssel');
        return;
      } finally {
        el.btnRewrite.disabled = false;
        el.rewriteBtnLabel.textContent = 'Neu formulieren';
        setBusy(false);
      }
    }

    lastKey = key;
    applyResult(localRes);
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
      showToast('Spracherkennung wird von diesem Browser nicht unterstützt');
      return;
    }

    try {
      recognition = new SR();
      recognition.lang = 'de-DE';
      recognition.continuous = true;
      recognition.interimResults = true;
      dictationBase = el.inputText.value.trim();

      recognition.onstart = () => {
        state.isRecording = true;
        el.btnDictate.classList.add('recording');
        el.dictateLabel.textContent = 'Aufnahme…';
        el.dictationBanner.hidden = false;
        el.dictationInterim.textContent = 'Spracherkennung aktiv (Deutsch)…';
      };

      recognition.onresult = (ev) => {
        let fin = '';
        let inter = '';
        for (let i = 0; i < ev.results.length; i++) {
          const piece = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) fin += piece + ' ';
          else inter += piece;
        }
        const combined = [dictationBase, fin.trim(), inter.trim()].filter(Boolean).join(' ');
        el.inputText.value = combined;
        state.rawText = combined;
        el.btnClear.hidden = !combined.length;
        el.dictationInterim.textContent = inter || 'Sprache wird übernommen…';
        applyResult(window.TextEngine.generateLocal(getOptions()));
      };

      recognition.onerror = (ev) => {
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
          showToast('Bitte Mikrofonzugriff im Browser erlauben');
        }
        cleanupDictation();
      };

      recognition.onend = () => {
        cleanupDictation();
        if (state.rawText.trim()) {
          clearTimeout(rewriteTimer);
          runRewrite(true, false);
        }
      };

      recognition.start();
    } catch (_) {
      cleanupDictation();
      showToast('Diktat konnte nicht gestartet werden');
    }
  }

  function stopDictation() {
    if (recognition) { try { recognition.stop(); } catch (_) {} }
    cleanupDictation();
    if (state.rawText.trim()) {
      clearTimeout(rewriteTimer);
      runRewrite(true, false);
    }
    showToast('Diktat beendet');
  }

  function cleanupDictation() {
    state.isRecording = false;
    el.btnDictate.classList.remove('recording');
    el.dictateLabel.textContent = 'Diktieren';
    el.dictationBanner.hidden = true;
  }

  /* ==========================================================================
     Theme, Fullscreen, Copy, Send, Export & Drafts
     ========================================================================== */
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(state.theme);
    savePrefs();
  }

  function applyTheme(t) {
    const dark = t === 'dark';
    document.documentElement.setAttribute('data-theme', t);
    el.iconSun.hidden = !dark;
    el.iconMoon.hidden = dark;
    if (el.metaThemeColor) el.metaThemeColor.setAttribute('content', dark ? '#0b0f17' : '#f8fafc');
  }

  async function toggleFullscreen() {
    const enter = !state.isFullscreen;
    state.isFullscreen = enter;
    document.body.classList.toggle('is-fullscreen', enter);
    el.iconFsEnter.hidden = enter;
    el.iconFsExit.hidden = !enter;

    try {
      if (enter) {
        if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
        else if (document.documentElement.webkitRequestFullscreen) document.documentElement.webkitRequestFullscreen();
      } else {
        if (document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    } catch (_) {}
  }

  function syncFs() {
    const native = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    state.isFullscreen = native;
    document.body.classList.toggle('is-fullscreen', native);
    el.iconFsEnter.hidden = native;
    el.iconFsExit.hidden = !native;
  }

  async function copyOutput() {
    const text = el.outputText.value.trim();
    if (!text) { showToast('Kein Text vorhanden'); return; }
    const payload = state.mode === 'email' ? `Betreff: ${el.outputSubject.value}\n\n${text}` : text;
    try {
      await navigator.clipboard.writeText(payload);
      showToast('In die Zwischenablage kopiert');
    } catch (_) {
      el.outputText.select();
      document.execCommand('copy');
      showToast('Kopiert');
    }
  }

  function openExternal() {
    const text = el.outputText.value.trim();
    if (!text) { showToast('Bitte zuerst Text eingeben'); return; }
    if (state.mode === 'email') {
      window.location.href = `mailto:${encodeURIComponent(state.recipientEmail.trim())}?subject=${encodeURIComponent(el.outputSubject.value.trim())}&body=${encodeURIComponent(text)}`;
    } else {
      window.location.href = `sms:&body=${encodeURIComponent(text)}`;
    }
  }

  function exportTxt() {
    const text = el.outputText.value.trim();
    if (!text) { showToast('Kein Text vorhanden'); return; }
    const content = state.mode === 'email' ? `Betreff: ${el.outputSubject.value}\n\n${text}` : text;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.mode === 'email' ? 'E-Mail' : 'Nachricht'}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Als .txt exportiert');
  }

  function saveCurrentDraft() {
    const text = el.outputText.value.trim() || state.rawText.trim();
    if (!text) { showToast('Nichts zum Speichern vorhanden'); return; }
    const now = new Date();
    const date = `${now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })} ${now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}`;
    const title = state.mode === 'email'
      ? el.outputSubject.value.trim()
      : state.recipientName.trim() || state.rawText.trim().slice(0, 32);

    state.drafts.unshift({
      id: Date.now().toString(36),
      title: title || 'Entwurf',
      date,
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
    if (state.drafts.length > 20) state.drafts.pop();
    saveDrafts();
    renderDrafts();
    showToast('Entwurf gespeichert');
  }

  function resetAll() {
    state.recipientName = '';
    state.recipientEmail = '';
    state.customSubject = '';
    state.rawText = '';
    state.targetLanguage = 'de';
    state.variant = 0;

    el.inputRecipient.value = '';
    el.inputEmail.value = '';
    el.inputSubject.value = '';
    el.inputText.value = '';

    renderLanguages();
    syncUI();
    runRewrite(false, false);
    showToast('Zurückgesetzt');
  }

  /* ==========================================================================
     AI Settings Modal & Toast
     ========================================================================== */
  function openAiModal() {
    el.modalTitle.textContent = 'KI-Neuformulierung (Gemini)';
    el.modalBody.innerHTML = `
      <p style="margin:0;">
        Für absolut freie, menschliche Neuformulierung und Übersetzung in jeder Tonalität kannst du deinen kostenlosen <strong>Google Gemini API-Schlüssel</strong> eintragen (<a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--brand); font-weight:600;">Schlüssel erstellen ↗</a>).
      </p>
      <div class="field">
        <label for="modal-gemini-key">Gemini API-Schlüssel</label>
        <input type="password" id="modal-gemini-key" class="web-input" value="${esc(state.geminiApiKey)}" placeholder="AIza… (leer = lokale Stil-Engine)" />
      </div>
      <p style="margin:0; font-size:12px;">Der Schlüssel wird ausschließlich lokal in deinem Browser gespeichert.</p>
    `;
    el.modalFoot.innerHTML = `
      <button type="button" class="soft-btn" id="btn-modal-cancel">Abbrechen</button>
      <button type="button" class="primary-btn" id="btn-modal-save">Speichern</button>
    `;
    el.modalBackdrop.hidden = false;

    $('btn-modal-cancel').addEventListener('click', closeModal);
    $('btn-modal-save').addEventListener('click', () => {
      state.geminiApiKey = $('modal-gemini-key').value.trim();
      savePrefs();
      syncUI();
      closeModal();
      lastKey = '';
      if (state.rawText.trim()) runRewrite(true, true);
      showToast(state.geminiApiKey ? 'Gemini KI verbunden' : 'Lokale Stil-Engine aktiv');
    });
  }

  function closeModal() {
    el.modalBackdrop.hidden = true;
  }

  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.toast.hidden = true; }, 2200);
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
