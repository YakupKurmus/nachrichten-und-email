/* =========================================================
   app.js — Nachrichten & E-Mail Studio
   Minimal Fokus-Layout (Textbox & Text) + Modernes App-Menü
   ========================================================= */

(() => {
  const STORAGE_DRAFTS_KEY = 'ne_studio_drafts_v1';
  const STORAGE_PREFS_KEY = 'ne_studio_prefs_v1';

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
    mobileTab: 'compose',
    drawerOpen: false,
    drawerTab: 'modus'
  };

  const $ = (id) => document.getElementById(id);
  const el = {
    // Menüleiste (Desktop)
    menubarClock: $('menubar-clock'),
    menubarFullscreenBtn: $('menubar-fullscreen-btn'),
    fsIconEnter: $('fs-icon-enter'),
    fsIconExit: $('fs-icon-exit'),
    menubarDictationIndicator: $('menubar-dictation-indicator'),

    // Kopfzeile & Menü-Buttons
    btnMainMenu: $('btn-main-menu'),
    btnIosMenu: $('btn-ios-menu'),
    toolbarTitle: $('toolbar-title'),
    iosNavTitle: $('ios-nav-title'),
    iosDictationPill: $('ios-dictation-pill'),
    iosPreviewDot: $('ios-preview-dot'),
    metaThemeColor: $('meta-theme-color'),

    // Modernes Menü-Sheet
    menuDrawer: $('app-menu-drawer'),
    menuDrawerBackdrop: $('menu-drawer-backdrop'),
    menuLiveSummary: $('menu-live-summary'),
    btnCloseDrawer: $('btn-close-drawer'),
    btnDrawerDone: $('btn-drawer-done'),
    btnDrawerResetTones: $('btn-drawer-reset-tones'),
    drawerSwitchDarkmode: $('drawer-switch-darkmode'),

    // Reiter 1: Modus
    segMessage: $('seg-message'),
    segEmail: $('seg-email'),
    emailOnlyFields: $('email-only-fields'),
    inputRecipientEmail: $('input-recipient-email'),
    inputEmailSubject: $('input-email-subject'),

    // Reiter 2: Anrede
    salutationPreviewPill: $('salutation-preview-pill'),
    btnFormalityDu: $('btn-formality-du'),
    btnFormalitySie: $('btn-formality-sie'),
    btnSalHerr: $('btn-sal-herr'),
    btnSalFrau: $('btn-sal-frau'),
    btnSalDamenHerren: $('btn-sal-damen-herren'),
    inputRecipientName: $('input-recipient-name'),
    inputSenderName: $('input-sender-name'),

    // Reiter 3: Tonalität
    toneGrid: $('tone-grid'),
    toneCountBadge: $('tone-count-badge'),

    // Reiter 4: Übersetzen / Sprache
    languageGrid: $('language-grid'),
    languageActiveBadge: $('language-active-badge'),

    // Reiter 5: Optionen
    checkboxProofread: $('checkbox-proofread'),
    proofreadBadge: $('proofread-badge'),
    checkboxEmojis: $('checkbox-emojis'),
    emojiPreviewStrip: $('emoji-preview-strip'),
    aiEngineBadge: $('ai-engine-badge'),

    // Reiter 6: Vorlagen & Entwürfe
    templatesList: $('templates-list'),
    draftsList: $('drafts-list'),
    draftCount: $('draft-count'),

    // Schreiben (Fokus Textbox)
    dictationBar: $('dictation-bar'),
    dictationInterim: $('dictation-interim'),
    btnStopDictation: $('btn-stop-dictation'),
    btnDictate: $('btn-dictate'),
    dictateBtnLabel: $('dictate-btn-label'),
    btnClearInput: $('btn-clear-input'),
    inputText: $('input-text'),
    btnGenerate: $('btn-generate'),
    btnGenerateLabel: $('btn-generate-label'),

    // Vorschau (Fokus Text)
    aiStatusPill: $('ai-status-pill'),
    aiStatusText: $('ai-status-text'),
    previewLangPill: $('preview-lang-pill'),
    previewLangLabel: $('preview-lang-label'),
    previewSubjectRow: $('preview-subject-row'),
    mailPreviewSubject: $('mail-preview-subject'),
    outputText: $('output-text'),
    btnVariant: $('btn-variant'),
    btnCopyOutput: $('btn-copy-output'),
    btnOpenExternal: $('btn-open-external'),
    openExternalLabel: $('open-external-label'),

    // Apple-Menüleiste Checkmarks
    menuCheckDu: $('menu-check-du'),
    menuCheckSie: $('menu-check-sie'),
    menuCheckHerr: $('menu-check-herr'),
    menuCheckFrau: $('menu-check-frau'),
    menuCheckDamenHerren: $('menu-check-damen-herren'),
    menuCheckProofread: $('menu-check-proofread'),
    menuCheckEmojis: $('menu-check-emojis'),

    // Modal & Toast
    modalOverlay: $('modal-overlay'),
    modalTitle: $('modal-title'),
    modalBody: $('modal-body'),
    modalFooter: $('modal-footer'),
    modalCloseBtn: $('modal-close-btn'),
    modalOkBtn: $('modal-ok-btn'),
    toast: $('mac-toast')
  };

  let openMenuName = null;
  let toastTimer = null;
  let recognition = null;
  let dictationBaseText = '';
  let autoRewriteTimer = null;
  let activeAbortController = null;
  let lastAIKey = '';

  /* =========================================================
     Initialisierung
     ========================================================= */
  function init() {
    loadPreferences();
    loadDrafts();
    renderToneChips();
    renderLanguageGrid();
    renderTemplates();
    renderDrafts();
    bindMenuBar();
    bindMenuSheet();
    bindControls();
    bindMobileNav();
    bindKeyboardShortcuts();
    startClock();
    applyTheme(state.theme);
    syncAllUI();
    updateOutput(false);

    // Direkt Fokus auf die Textbox setzen (Desktop)
    if (!isMobileViewport() && el.inputText) {
      el.inputText.focus();
    }
  }

  function loadPreferences() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_PREFS_KEY) || '{}');
      if (saved.theme === 'dark' || saved.theme === 'light') {
        state.theme = saved.theme;
      } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        state.theme = 'dark';
      }
      if (saved.senderName) {
        state.senderName = saved.senderName;
        el.inputSenderName.value = saved.senderName;
      }
      if (saved.geminiApiKey) {
        state.geminiApiKey = saved.geminiApiKey;
      }
    } catch (_) {
      // Ignorieren
    }
  }

  function savePreferences() {
    try {
      localStorage.setItem(
        STORAGE_PREFS_KEY,
        JSON.stringify({
          theme: state.theme,
          senderName: state.senderName,
          geminiApiKey: state.geminiApiKey
        })
      );
    } catch (_) {
      // Ignorieren
    }
  }

  function loadDrafts() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_DRAFTS_KEY) || '[]');
      if (Array.isArray(saved)) state.drafts = saved;
    } catch (_) {
      state.drafts = [];
    }
  }

  function persistDrafts() {
    try {
      localStorage.setItem(STORAGE_DRAFTS_KEY, JSON.stringify(state.drafts));
    } catch (_) {
      // Ignorieren
    }
  }

  /* =========================================================
     Modernes Menü-Sheet (oben links) mit Pill-Reitern
     ========================================================= */
  function bindMenuSheet() {
    const toggleHandler = (e) => {
      e.stopPropagation();
      toggleDrawer();
    };

    if (el.btnMainMenu) el.btnMainMenu.addEventListener('click', toggleHandler);
    if (el.btnIosMenu) el.btnIosMenu.addEventListener('click', toggleHandler);
    if (el.btnCloseDrawer) el.btnCloseDrawer.addEventListener('click', closeDrawer);
    if (el.btnDrawerDone) el.btnDrawerDone.addEventListener('click', closeDrawer);
    if (el.menuDrawerBackdrop) el.menuDrawerBackdrop.addEventListener('click', closeDrawer);

    document.querySelectorAll('[data-drawer-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        setDrawerTab(tabBtn.dataset.drawerTab);
      });
    });

    document.querySelectorAll('[data-drawer-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.drawerAction;
        if (action === 'settings' || action === 'dictation-help' || action === 'reset-all') {
          closeDrawer();
        }
        handleMenuAction(action);
      });
    });

    if (el.btnDrawerResetTones) {
      el.btnDrawerResetTones.addEventListener('click', () => handleMenuAction('reset-tones'));
    }

    if (el.drawerSwitchDarkmode) {
      el.drawerSwitchDarkmode.addEventListener('change', (e) => {
        state.theme = e.target.checked ? 'dark' : 'light';
        applyTheme(state.theme);
        savePreferences();
        showToast(state.theme === 'dark' ? 'Dunkelmodus aktiviert' : 'Hellmodus aktiviert');
      });
    }
  }

  function openDrawer(tabName = null) {
    closeAllMenus();
    if (tabName) setDrawerTab(tabName);
    state.drawerOpen = true;
    el.menuDrawer.hidden = false;
    el.menuDrawerBackdrop.hidden = false;
    if (el.btnMainMenu) el.btnMainMenu.setAttribute('aria-expanded', 'true');
    if (el.btnIosMenu) el.btnIosMenu.setAttribute('aria-expanded', 'true');
  }

  function closeDrawer() {
    state.drawerOpen = false;
    el.menuDrawer.hidden = true;
    el.menuDrawerBackdrop.hidden = true;
    if (el.btnMainMenu) el.btnMainMenu.setAttribute('aria-expanded', 'false');
    if (el.btnIosMenu) el.btnIosMenu.setAttribute('aria-expanded', 'false');
  }

  function toggleDrawer() {
    if (state.drawerOpen) closeDrawer();
    else openDrawer();
  }

  function setDrawerTab(tabName) {
    state.drawerTab = tabName;
    document.querySelectorAll('[data-drawer-tab]').forEach((btn) => {
      const active = btn.dataset.drawerTab === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
      if (active && btn.scrollIntoView) {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    ['modus', 'anrede', 'tonalitaet', 'sprache', 'optionen', 'vorlagen'].forEach((name) => {
      const panel = $(`drawer-panel-${name}`);
      if (panel) {
        panel.hidden = name !== tabName;
        panel.classList.toggle('active', name === tabName);
      }
    });
  }

  /* =========================================================
     Apple-Menüleiste (Desktop)
     ========================================================= */
  function bindMenuBar() {
    const triggers = document.querySelectorAll('.menubar-btn[data-menu]');

    triggers.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const menuId = btn.dataset.menu;
        if (openMenuName === menuId) closeAllMenus();
        else openMenu(menuId);
      });

      btn.addEventListener('mouseenter', () => {
        if (openMenuName && openMenuName !== btn.dataset.menu) {
          openMenu(btn.dataset.menu);
        }
      });
    });

    document.querySelectorAll('.dropdown-item[data-action]').forEach((item) => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = item.dataset.action;
        closeAllMenus();
        handleMenuAction(action);
      });
    });

    document.addEventListener('click', () => closeAllMenus());
  }

  function openMenu(name) {
    closeAllMenus();
    openMenuName = name;
    const btn = document.querySelector(`.menubar-btn[data-menu="${name}"]`);
    const dropdown = $(`menu-${name}`);
    if (btn && dropdown) {
      btn.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
      dropdown.classList.add('open');
    }
  }

  function closeAllMenus() {
    openMenuName = null;
    document.querySelectorAll('.menubar-btn.open').forEach((b) => {
      b.classList.remove('open');
      b.setAttribute('aria-expanded', 'false');
    });
    document.querySelectorAll('.menubar-dropdown.open').forEach((d) => d.classList.remove('open'));
  }

  function handleMenuAction(action) {
    switch (action) {
      case 'about': showAboutModal(); break;
      case 'settings': showSettingsModal(); break;
      case 'dictation-help': showDictationHelpModal(); break;
      case 'toggle-drawer': toggleDrawer(); break;
      case 'toggle-fullscreen': toggleFullscreen(); break;
      case 'toggle-theme': toggleTheme(); break;
      case 'mode-message': setMode('message'); break;
      case 'mode-email': setMode('email'); break;
      case 'formality-du': setFormality('du'); break;
      case 'formality-sie': setFormality('sie'); break;
      case 'salutation-herr': setSalutation('herr'); break;
      case 'salutation-frau': setSalutation('frau'); break;
      case 'salutation-damen-herren': setSalutation('damen-herren'); break;
      case 'toggle-proofread': setAutoProofread(!state.autoProofread); break;
      case 'toggle-emojis': setIncludeEmojis(!state.includeEmojis); break;
      case 'reset-tones':
        state.tones = ['freundlich'];
        renderToneChips();
        syncAllUI();
        updateOutput(false);
        showToast('Tonalität zurückgesetzt');
        break;
      case 'generate': updateOutput(true); break;
      case 'copy-output': copyOutput(); break;
      case 'toggle-dictation': toggleDictation(); break;
      case 'clear-input': clearInput(); break;
      case 'save-draft': saveCurrentDraft(); break;
      case 'export-txt': exportTextFile(); break;
      case 'open-external': openInExternalApp(); break;
      case 'print': window.print(); break;
      case 'reset-all': resetAllFields(); break;
    }
  }

  /* =========================================================
     Rendering & Event-Bindung
     ========================================================= */
  function renderToneChips() {
    el.toneGrid.innerHTML = '';
    window.TextEngine.TONES.forEach((tone) => {
      const active = state.tones.includes(tone.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tone-chip${active ? ' active' : ''}`;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.title = tone.desc;
      btn.innerHTML = `
        <span class="tone-chip-check" aria-hidden="true">${active ? '✓' : ''}</span>
        <span>${tone.label}</span>
      `;
      btn.addEventListener('click', () => toggleTone(tone.id));
      el.toneGrid.appendChild(btn);
    });
  }

  function toggleTone(toneId) {
    const idx = state.tones.indexOf(toneId);
    if (idx >= 0) {
      if (state.tones.length === 1) {
        showToast('Mindestens eine Tonalität bleibt aktiv');
        return;
      }
      state.tones.splice(idx, 1);
    } else {
      state.tones.push(toneId);
    }
    renderToneChips();
    syncAllUI();
    scheduleAutoRewrite(350);
  }

  function renderLanguageGrid() {
    if (!el.languageGrid) return;
    el.languageGrid.innerHTML = '';
    window.TextEngine.LANGUAGES.forEach((lang) => {
      const active = state.targetLanguage === lang.code;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `lang-tile${active ? ' active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(active));
      btn.innerHTML = `
        <span class="lang-flag" aria-hidden="true">${lang.flag}</span>
        <span class="lang-copy">
          <strong>${lang.label}</strong>
          <span>${lang.native}</span>
        </span>
      `;
      btn.addEventListener('click', () => setTargetLanguage(lang.code));
      el.languageGrid.appendChild(btn);
    });
  }

  function setTargetLanguage(langCode) {
    state.targetLanguage = langCode || 'de';
    renderLanguageGrid();
    syncAllUI();
    scheduleAutoRewrite(220);
    const langObj = window.TextEngine.LANGUAGES.find((l) => l.code === state.targetLanguage);
    if (langObj) {
      showToast(
        state.targetLanguage === 'de'
          ? 'Sprache: Deutsch (Original)'
          : `Übersetze auf ${langObj.label}…`
      );
    }
  }

  function renderTemplates() {
    el.templatesList.innerHTML = '';
    window.TextEngine.TEMPLATES.forEach((tpl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'template-item';
      btn.innerHTML = `
        <span class="template-emoji" aria-hidden="true">${tpl.emoji}</span>
        <span class="sidebar-label">${tpl.label}</span>
        <span class="list-chevron">›</span>
      `;
      btn.addEventListener('click', () => applyTemplate(tpl));
      el.templatesList.appendChild(btn);
    });
  }

  function applyTemplate(tpl) {
    state.mode = tpl.mode;
    state.formality = tpl.formality;
    state.salutation = tpl.salutation;
    state.recipientName = tpl.recipientName;
    state.tones = [...tpl.tones];
    state.customSubject = tpl.mode === 'email' ? tpl.subject : '';
    state.rawText = tpl.text;
    state.variant = 0;

    el.inputRecipientName.value = state.recipientName;
    el.inputEmailSubject.value = state.customSubject;
    el.inputText.value = state.rawText;

    renderToneChips();
    syncAllUI();
    closeDrawer();
    if (isMobileViewport()) setMobileTab('compose');
    scheduleAutoRewrite(250);
    showToast(`Vorlage „${tpl.label}“ geladen`);
  }

  function renderDrafts() {
    el.draftCount.textContent = String(state.drafts.length);
    if (state.drafts.length === 0) {
      el.draftsList.innerHTML = '<p class="empty-hint">Noch keine Entwürfe gespeichert.</p>';
      return;
    }

    el.draftsList.innerHTML = '';
    state.drafts.forEach((draft) => {
      const row = document.createElement('div');
      row.className = 'draft-row';

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'draft-open-btn';
      openBtn.innerHTML = `
        <span class="draft-title">${escapeHtml(draft.title)}</span>
        <span class="draft-meta">${draft.mode === 'email' ? 'E-Mail' : 'Nachricht'} · ${escapeHtml(draft.date)}</span>
      `;
      openBtn.addEventListener('click', () => loadDraft(draft));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'draft-delete-btn';
      delBtn.title = 'Entwurf löschen';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteDraft(draft.id);
      });

      row.appendChild(openBtn);
      row.appendChild(delBtn);
      el.draftsList.appendChild(row);
    });
  }

  function bindControls() {
    el.segMessage.addEventListener('click', () => setMode('message'));
    el.segEmail.addEventListener('click', () => setMode('email'));

    el.btnFormalityDu.addEventListener('click', () => setFormality('du'));
    el.btnFormalitySie.addEventListener('click', () => setFormality('sie'));

    el.btnSalHerr.addEventListener('click', () => setSalutation('herr'));
    el.btnSalFrau.addEventListener('click', () => setSalutation('frau'));
    el.btnSalDamenHerren.addEventListener('click', () => setSalutation('damen-herren'));

    el.inputRecipientName.addEventListener('input', (e) => {
      state.recipientName = e.target.value;
      syncAllUI();
      scheduleAutoRewrite(800);
    });

    el.inputSenderName.addEventListener('input', (e) => {
      state.senderName = e.target.value;
      savePreferences();
      scheduleAutoRewrite(800);
    });

    el.inputRecipientEmail.addEventListener('input', (e) => {
      state.recipientEmail = e.target.value;
    });

    el.inputEmailSubject.addEventListener('input', (e) => {
      state.customSubject = e.target.value;
      scheduleAutoRewrite(800);
    });

    el.inputText.addEventListener('input', (e) => {
      state.rawText = e.target.value;
      el.btnClearInput.hidden = !state.rawText.length;
      scheduleAutoRewrite(1050);
    });

    // Wenn der Benutzer das Textfeld verlässt (Eingabe beendet), sofort neu formulieren
    el.inputText.addEventListener('blur', () => {
      if (state.rawText.trim()) {
        clearTimeout(autoRewriteTimer);
        updateOutput(true, false);
      }
    });

    el.checkboxProofread.addEventListener('change', (e) => setAutoProofread(e.target.checked));
    el.checkboxEmojis.addEventListener('change', (e) => setIncludeEmojis(e.target.checked));

    el.btnDictate.addEventListener('click', toggleDictation);
    el.btnStopDictation.addEventListener('click', stopDictation);
    el.menubarDictationIndicator.addEventListener('click', stopDictation);
    el.btnClearInput.addEventListener('click', clearInput);

    el.btnGenerate.addEventListener('click', async () => {
      clearTimeout(autoRewriteTimer);
      await updateOutput(true, true);
      if (isMobileViewport() && state.rawText.trim()) {
        setMobileTab('preview');
      }
    });

    el.btnVariant.addEventListener('click', () => {
      clearTimeout(autoRewriteTimer);
      state.variant += 1;
      updateOutput(true, true);
      showToast('Neue Variante wird formuliert…');
    });

    el.outputText.addEventListener('input', (e) => {
      state.generatedText = e.target.value;
    });

    el.mailPreviewSubject.addEventListener('input', (e) => {
      state.generatedSubject = e.target.value;
      state.customSubject = e.target.value;
      el.inputEmailSubject.value = e.target.value;
    });

    el.btnCopyOutput.addEventListener('click', copyOutput);
    el.btnOpenExternal.addEventListener('click', openInExternalApp);
    if (el.previewLangPill) {
      el.previewLangPill.addEventListener('click', () => openDrawer('sprache'));
    }
    $('btn-toolbar-fullscreen').addEventListener('click', toggleFullscreen);
    el.menubarFullscreenBtn.addEventListener('click', toggleFullscreen);

    $('btn-traffic-close').addEventListener('click', resetAllFields);
    $('btn-traffic-minimize').addEventListener('click', toggleDrawer);
    $('btn-traffic-fullscreen').addEventListener('click', toggleFullscreen);

    el.modalCloseBtn.addEventListener('click', closeModal);
    el.modalOkBtn.addEventListener('click', closeModal);
    el.modalOverlay.addEventListener('click', (e) => {
      if (e.target === el.modalOverlay) closeModal();
    });

    document.addEventListener('fullscreenchange', syncNativeFullscreenState);
    document.addEventListener('webkitfullscreenchange', syncNativeFullscreenState);
  }

  /* =========================================================
     iPhone / Mobile Pill-Dock Navigation
     ========================================================= */
  function isMobileViewport() {
    return window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
  }

  function bindMobileNav() {
    if (el.iosDictationPill) el.iosDictationPill.addEventListener('click', stopDictation);

    document.querySelectorAll('[data-mobile-tab-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setMobileTab(btn.dataset.mobileTabBtn);
      });
    });

    setMobileTab('compose');
  }

  function setMobileTab(tab) {
    state.mobileTab = tab;
    document.body.setAttribute('data-mobile-tab', tab);

    document.querySelectorAll('[data-mobile-tab-btn]').forEach((btn) => {
      const active = btn.dataset.mobileTabBtn === tab;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-current', active ? 'page' : 'false');
    });

    updateTitles();

    // Beim Wechsel auf „Vorschau“ sicherstellen, dass der Text frisch von der KI formuliert wurde
    if (tab === 'preview' && state.rawText.trim()) {
      clearTimeout(autoRewriteTimer);
      updateOutput(true, false);
    }
  }

  function updateTitles() {
    const modeTitle = state.mode === 'email' ? 'E-Mail' : 'Nachricht';
    if (el.toolbarTitle) el.toolbarTitle.textContent = modeTitle;
    if (el.iosNavTitle) {
      el.iosNavTitle.textContent = state.mobileTab === 'preview' ? 'Vorschau' : modeTitle;
    }
  }

  /* =========================================================
     State-Setter & UI-Synchronisation
     ========================================================= */
  function setMode(mode) {
    state.mode = mode;
    syncAllUI();
    scheduleAutoRewrite(250);
  }

  function setFormality(formality) {
    state.formality = formality;
    syncAllUI();
    scheduleAutoRewrite(250);
  }

  function setSalutation(salutation) {
    state.salutation = salutation;
    syncAllUI();
    scheduleAutoRewrite(250);
  }

  function setAutoProofread(enabled) {
    state.autoProofread = Boolean(enabled);
    el.checkboxProofread.checked = state.autoProofread;
    syncAllUI();
    scheduleAutoRewrite(250);
  }

  function setIncludeEmojis(enabled) {
    state.includeEmojis = Boolean(enabled);
    el.checkboxEmojis.checked = state.includeEmojis;
    syncAllUI();
    scheduleAutoRewrite(250);
  }

  function syncAllUI() {
    const isEmail = state.mode === 'email';

    el.segMessage.classList.toggle('active', !isEmail);
    el.segMessage.setAttribute('aria-checked', String(!isEmail));
    el.segEmail.classList.toggle('active', isEmail);
    el.segEmail.setAttribute('aria-checked', String(isEmail));

    el.emailOnlyFields.hidden = !isEmail;
    el.previewSubjectRow.hidden = !isEmail;
    el.openExternalLabel.textContent = isEmail ? 'In Mail' : 'Senden';
    el.btnClearInput.hidden = !state.rawText.length;

    updateTitles();

    // Du / Sie
    el.btnFormalityDu.classList.toggle('active', state.formality === 'du');
    el.btnFormalityDu.setAttribute('aria-checked', String(state.formality === 'du'));
    el.btnFormalitySie.classList.toggle('active', state.formality === 'sie');
    el.btnFormalitySie.setAttribute('aria-checked', String(state.formality === 'sie'));

    // Herr / Frau / Damen & Herren
    el.btnSalHerr.classList.toggle('active', state.salutation === 'herr');
    el.btnSalHerr.setAttribute('aria-checked', String(state.salutation === 'herr'));
    el.btnSalFrau.classList.toggle('active', state.salutation === 'frau');
    el.btnSalFrau.setAttribute('aria-checked', String(state.salutation === 'frau'));
    el.btnSalDamenHerren.classList.toggle('active', state.salutation === 'damen-herren');
    el.btnSalDamenHerren.setAttribute('aria-checked', String(state.salutation === 'damen-herren'));

    const isGroup = state.salutation === 'damen-herren';
    el.inputRecipientName.disabled = isGroup;
    el.inputRecipientName.placeholder = isGroup
      ? 'Nicht benötigt bei „Damen & Herren“'
      : state.formality === 'sie'
      ? state.salutation === 'herr' ? 'z. B. Müller' : 'z. B. Schmidt'
      : state.salutation === 'herr' ? 'z. B. Lukas' : 'z. B. Anna';

    const salPreview = window.TextEngine.buildSalutation({
      mode: state.mode,
      formality: state.formality,
      salutation: state.salutation,
      recipientName: state.recipientName,
      tones: state.tones,
      variant: state.variant
    });
    el.salutationPreviewPill.textContent = salPreview;

    el.toneCountBadge.textContent = `${state.tones.length} aktiv`;
    el.checkboxProofread.checked = state.autoProofread;
    el.checkboxEmojis.checked = state.includeEmojis;
    el.emojiPreviewStrip.classList.toggle('enabled', state.includeEmojis);

    // Apple-Menüleiste Checkmarks
    el.menuCheckDu.textContent = state.formality === 'du' ? '✓' : '';
    el.menuCheckSie.textContent = state.formality === 'sie' ? '✓' : '';
    el.menuCheckHerr.textContent = state.salutation === 'herr' ? '✓' : '';
    el.menuCheckFrau.textContent = state.salutation === 'frau' ? '✓' : '';
    el.menuCheckDamenHerren.textContent = state.salutation === 'damen-herren' ? '✓' : '';
    el.menuCheckProofread.textContent = state.autoProofread ? '✓' : '';
    el.menuCheckEmojis.textContent = state.includeEmojis ? '✓' : '';

    // Zielsprache & RTL-Ausrichtung synchronisieren
    const langObj =
      window.TextEngine.LANGUAGES.find((l) => l.code === state.targetLanguage) || window.TextEngine.LANGUAGES[0];
    const isTranslated = langObj.code !== 'de';

    if (el.languageActiveBadge) {
      el.languageActiveBadge.textContent = `${langObj.flag} ${langObj.label}`;
    }
    if (el.previewLangPill && el.previewLangLabel) {
      el.previewLangPill.hidden = !isTranslated;
      el.previewLangLabel.textContent = `${langObj.flag} ${langObj.label}`;
    }
    const dir = langObj.rtl ? 'rtl' : 'ltr';
    if (el.outputText) el.outputText.setAttribute('dir', dir);
    if (el.mailPreviewSubject) el.mailPreviewSubject.setAttribute('dir', dir);

    // Kurz-Untertitel im Menü-Header & KI-Badge
    const firstTone = window.TextEngine.TONES.find((t) => t.id === state.tones[0])?.label || 'Freundlich';
    const toneSummary = state.tones.length > 1 ? `${firstTone} +${state.tones.length - 1}` : firstTone;
    const langSuffix = isTranslated ? ` · ${langObj.flag} ${langObj.label}` : '';
    el.menuLiveSummary.textContent = `${isEmail ? 'E-Mail' : 'Nachricht'} · ${state.formality === 'sie' ? 'Sie' : 'Du'} · ${toneSummary}${langSuffix}`;
    if (el.aiEngineBadge) {
      el.aiEngineBadge.textContent = state.geminiApiKey ? 'Gemini KI' : 'Stil-KI';
    }
  }

  /* =========================================================
     Automatische KI-Neuformulierung & Übersetzung
     ========================================================= */
  function buildRequestKey(options) {
    return JSON.stringify([
      options.mode,
      options.formality,
      options.salutation,
      options.recipientName,
      options.senderName,
      options.rawText.trim(),
      [...options.tones].sort(),
      options.targetLanguage,
      options.includeEmojis,
      options.autoProofread,
      options.customSubject,
      options.variant
    ]);
  }

  function getCurrentOptions() {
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

  function scheduleAutoRewrite(delayMs = 1050) {
    clearTimeout(autoRewriteTimer);

    // Sofortige lokale Stil-Vorschau (bei Deutsch direkt endgültig; bei Übersetzung als schnelle Zwischenvorschau)
    if (state.targetLanguage === 'de' || !state.generatedText) {
      const localRes = window.TextEngine.generateLocal(getCurrentOptions());
      applyGenerationResult(localRes);
    }

    if (!state.rawText.trim()) {
      setAIStatus(false);
      lastAIKey = '';
      return;
    }

    autoRewriteTimer = setTimeout(() => {
      updateOutput(true, false);
    }, delayMs);
  }

  function setAIStatus(active, label = 'KI formuliert neu…') {
    if (el.aiStatusPill) el.aiStatusPill.hidden = !active;
    if (el.aiStatusText && label) el.aiStatusText.textContent = label;
    if (el.outputText) el.outputText.classList.toggle('is-rewriting', active);
  }

  async function updateOutput(useAIWhenConfigured = false, forceRefresh = false) {
    const options = getCurrentOptions();
    const trimmed = options.rawText.trim();

    if (!trimmed) {
      lastAIKey = '';
      setAIStatus(false);
      applyGenerationResult(window.TextEngine.generateLocal(options));
      return;
    }

    const reqKey = buildRequestKey(options);
    const isTranslating = options.targetLanguage !== 'de';
    const langObj =
      window.TextEngine.LANGUAGES.find((l) => l.code === options.targetLanguage) || window.TextEngine.LANGUAGES[0];

    if (useAIWhenConfigured && !forceRefresh && reqKey === lastAIKey) {
      return;
    }

    if (useAIWhenConfigured && state.geminiApiKey) {
      if (activeAbortController) {
        try { activeAbortController.abort(); } catch (_) {}
      }
      activeAbortController = typeof AbortController !== 'undefined' ? new AbortController() : null;

      el.btnGenerate.disabled = true;
      el.btnGenerateLabel.textContent = isTranslating ? 'Übersetze…' : 'Formuliere…';
      setAIStatus(true, isTranslating ? `Gemini übersetzt auf ${langObj.label}…` : 'Gemini KI formuliert neu…');

      try {
        const res = await window.TextEngine.generateWithGemini(
          options,
          state.geminiApiKey,
          activeAbortController ? activeAbortController.signal : null
        );
        lastAIKey = reqKey;
        applyGenerationResult(res);
        setAIStatus(false);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        showToast('Gemini nicht erreichbar – Fallback aktiv');
      } finally {
        el.btnGenerate.disabled = false;
        el.btnGenerateLabel.textContent = 'Formulieren';
        setAIStatus(false);
      }
    }

    // Lokale Stil-KI-Neuformulierung (+ kostenlose Übersetzung wenn Zielsprache !== Deutsch)
    const localRes = window.TextEngine.generateLocal(options);

    if (useAIWhenConfigured && isTranslating) {
      if (activeAbortController) {
        try { activeAbortController.abort(); } catch (_) {}
      }
      activeAbortController = typeof AbortController !== 'undefined' ? new AbortController() : null;

      el.btnGenerate.disabled = true;
      el.btnGenerateLabel.textContent = 'Übersetze…';
      setAIStatus(true, `Übersetze auf ${langObj.label}…`);

      try {
        const translated = await window.TextEngine.translateWithFallback(
          localRes,
          options.targetLanguage,
          activeAbortController ? activeAbortController.signal : null
        );
        lastAIKey = reqKey;
        applyGenerationResult(translated);
        setAIStatus(false);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        applyGenerationResult(localRes);
        showToast('Übersetzung benötigt Internetverbindung oder Gemini-Schlüssel');
        return;
      } finally {
        el.btnGenerate.disabled = false;
        el.btnGenerateLabel.textContent = 'Formulieren';
        setAIStatus(false);
      }
    }

    if (useAIWhenConfigured) {
      setAIStatus(true, 'Formuliere in gewählter Tonalität…');
    }
    lastAIKey = reqKey;
    applyGenerationResult(localRes);
    if (useAIWhenConfigured) {
      setTimeout(() => setAIStatus(false), 260);
    }
  }

  function applyGenerationResult(res) {
    state.generatedSubject = res.subject;
    state.generatedText = res.text;

    el.mailPreviewSubject.value = res.subject;
    el.outputText.value = res.text;

    if (!state.autoProofread) {
      el.proofreadBadge.textContent = 'Aus';
    } else if (res.corrections > 0) {
      el.proofreadBadge.textContent = res.corrections === 1 ? '1 Korrektur' : `${res.corrections} Korrekturen`;
    } else {
      el.proofreadBadge.textContent = 'Aktiv';
    }

    if (res.previewEmojis && res.previewEmojis.length > 0) {
      el.emojiPreviewStrip.textContent = res.previewEmojis.slice(0, 2).join('');
    }

    if (el.iosPreviewDot) {
      el.iosPreviewDot.hidden = !res.text.trim();
    }
  }

  /* =========================================================
     Diktierfunktion (Deutsch de-DE)
     ========================================================= */
  function toggleDictation() {
    if (state.isRecording) stopDictation();
    else startDictation();
  }

  function startDictation() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showDictationHelpModal(
        'Ihr Browser unterstützt die Web Speech API nicht direkt. Nutzen Sie Safari/Chrome oder die Apple-Systemdiktierfunktion über die Mikrofontaste.'
      );
      return;
    }

    try {
      recognition = new SpeechRecognition();
      recognition.lang = 'de-DE';
      recognition.continuous = true;
      recognition.interimResults = true;
      dictationBaseText = el.inputText.value.trim();

      recognition.onstart = () => {
        state.isRecording = true;
        el.btnDictate.classList.add('recording');
        el.dictateBtnLabel.textContent = 'Aufnahme…';
        el.dictationBar.hidden = false;
        el.menubarDictationIndicator.hidden = false;
        if (el.iosDictationPill) el.iosDictationPill.hidden = false;
        el.dictationInterim.textContent = 'Höre zu (Deutsch)…';
      };

      recognition.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalTranscript += piece + ' ';
          else interimTranscript += piece;
        }

        const combined = [dictationBaseText, finalTranscript.trim(), interimTranscript.trim()]
          .filter(Boolean)
          .join(' ');

        el.inputText.value = combined;
        state.rawText = combined;
        el.btnClearInput.hidden = !combined.length;
        el.dictationInterim.textContent = interimTranscript || 'Spracheingabe aktiv…';
        updateOutput(false);
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          showToast('Mikrofonzugriff bitte im Browser erlauben');
        } else if (event.error === 'no-speech') {
          showToast('Keine Sprache erkannt');
        }
        cleanupDictationUI();
      };

      recognition.onend = () => {
        cleanupDictationUI();
        if (state.rawText.trim()) {
          clearTimeout(autoRewriteTimer);
          updateOutput(true, false);
        }
      };
      recognition.start();
    } catch (_) {
      cleanupDictationUI();
      showToast('Diktat konnte nicht gestartet werden');
    }
  }

  function stopDictation() {
    if (recognition) {
      try { recognition.stop(); } catch (_) {}
    }
    cleanupDictationUI();
    if (state.rawText.trim()) {
      clearTimeout(autoRewriteTimer);
      updateOutput(true, false);
    }
    showToast('Diktat beendet – Text wird neu formuliert');
  }

  function cleanupDictationUI() {
    state.isRecording = false;
    el.btnDictate.classList.remove('recording');
    el.dictateBtnLabel.textContent = 'Diktieren';
    el.dictationBar.hidden = true;
    el.menubarDictationIndicator.hidden = true;
    if (el.iosDictationPill) el.iosDictationPill.hidden = true;
  }

  /* =========================================================
     Vollbildmodus
     ========================================================= */
  async function toggleFullscreen() {
    const entering = !state.isFullscreen;
    if (entering) {
      state.isFullscreen = true;
      document.body.classList.add('is-fullscreen');
      syncFullscreenIcons();
      const docEl = document.documentElement;
      try {
        if (docEl.requestFullscreen) await docEl.requestFullscreen();
        else if (docEl.webkitRequestFullscreen) docEl.webkitRequestFullscreen();
      } catch (_) {}
      showToast('Vollbildmodus aktiviert');
    } else {
      state.isFullscreen = false;
      document.body.classList.remove('is-fullscreen');
      syncFullscreenIcons();
      try {
        if (document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
        else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
      } catch (_) {}
      showToast('Vollbildmodus beendet');
    }
  }

  function syncNativeFullscreenState() {
    const nativeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    if (nativeFs !== state.isFullscreen) {
      state.isFullscreen = nativeFs;
      document.body.classList.toggle('is-fullscreen', nativeFs);
      syncFullscreenIcons();
    }
  }

  function syncFullscreenIcons() {
    el.fsIconEnter.hidden = state.isFullscreen;
    el.fsIconExit.hidden = !state.isFullscreen;
  }

  /* =========================================================
     Theme, Entwürfe & Aktionen
     ========================================================= */
  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(state.theme);
    savePreferences();
    showToast(state.theme === 'dark' ? 'Dunkelmodus aktiviert' : 'Hellmodus aktiviert');
  }

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    if (el.drawerSwitchDarkmode) el.drawerSwitchDarkmode.checked = isDark;
    if (el.metaThemeColor) {
      el.metaThemeColor.setAttribute('content', isDark ? '#000000' : '#ffffff');
    }
  }

  function clearInput() {
    state.rawText = '';
    el.inputText.value = '';
    el.btnClearInput.hidden = true;
    updateOutput(false);
    el.inputText.focus();
  }

  function resetAllFields() {
    state.recipientName = '';
    state.recipientEmail = '';
    state.customSubject = '';
    state.rawText = '';
    state.variant = 0;

    el.inputRecipientName.value = '';
    el.inputRecipientEmail.value = '';
    el.inputEmailSubject.value = '';
    el.inputText.value = '';

    syncAllUI();
    updateOutput(false);
    showToast('Alles zurückgesetzt');
  }

  async function copyOutput() {
    const text = el.outputText.value.trim();
    if (!text) {
      showToast('Kein Text zum Kopieren vorhanden');
      return;
    }

    const fullCopy =
      state.mode === 'email'
        ? `Betreff: ${el.mailPreviewSubject.value}\n\n${text}`
        : text;

    try {
      await navigator.clipboard.writeText(fullCopy);
      showToast('Kopiert');
    } catch (_) {
      el.outputText.select();
      document.execCommand('copy');
      showToast('Kopiert');
    }
  }

  function openInExternalApp() {
    const text = el.outputText.value.trim();
    if (!text) {
      showToast('Bitte zuerst einen Text eingeben');
      return;
    }

    if (state.mode === 'email') {
      const to = encodeURIComponent(state.recipientEmail.trim());
      const subject = encodeURIComponent(el.mailPreviewSubject.value.trim());
      const body = encodeURIComponent(text);
      window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
    } else {
      const body = encodeURIComponent(text);
      window.location.href = `sms:&body=${body}`;
    }
  }

  function exportTextFile() {
    const text = el.outputText.value.trim();
    if (!text) {
      showToast('Kein Text zum Exportieren');
      return;
    }
    const content = state.mode === 'email' ? `Betreff: ${el.mailPreviewSubject.value}\n\n${text}` : text;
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
    if (!text) {
      showToast('Nichts zum Sichern vorhanden');
      return;
    }

    const now = new Date();
    const dateStr = now.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' +
      now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

    const titleSource =
      state.mode === 'email'
        ? el.mailPreviewSubject.value.trim()
        : state.recipientName.trim() || state.rawText.trim().slice(0, 34);

    const draft = {
      id: Date.now().toString(36),
      title: titleSource || (state.mode === 'email' ? 'E-Mail-Entwurf' : 'Nachrichten-Entwurf'),
      date: dateStr,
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
    };

    state.drafts.unshift(draft);
    if (state.drafts.length > 20) state.drafts.pop();
    persistDrafts();
    renderDrafts();
    showToast('Entwurf gesichert');
  }

  function loadDraft(draft) {
    state.mode = draft.mode;
    state.formality = draft.formality;
    state.salutation = draft.salutation;
    state.recipientName = draft.recipientName || '';
    state.recipientEmail = draft.recipientEmail || '';
    state.customSubject = draft.customSubject || '';
    state.rawText = draft.rawText || '';
    state.tones = Array.isArray(draft.tones) && draft.tones.length ? [...draft.tones] : ['freundlich'];
    state.targetLanguage = draft.targetLanguage || 'de';
    state.includeEmojis = Boolean(draft.includeEmojis);

    el.inputRecipientName.value = state.recipientName;
    el.inputRecipientEmail.value = state.recipientEmail;
    el.inputEmailSubject.value = state.customSubject;
    el.inputText.value = state.rawText;

    renderToneChips();
    renderLanguageGrid();
    syncAllUI();
    closeDrawer();
    if (isMobileViewport()) setMobileTab('compose');
    scheduleAutoRewrite(220);
    showToast(`Entwurf geladen`);
  }

  function deleteDraft(id) {
    state.drafts = state.drafts.filter((d) => d.id !== id);
    persistDrafts();
    renderDrafts();
    showToast('Entwurf gelöscht');
  }

  /* =========================================================
     Kurzbefehle, Uhr & Modals
     ========================================================= */
  function bindKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      const mod = e.metaKey || e.ctrlKey;

      if (e.key === 'Escape') {
        closeAllMenus();
        if (state.drawerOpen) closeDrawer();
        if (!el.modalOverlay.hidden) closeModal();
        return;
      }

      if (e.key === 'F11' || (e.ctrlKey && e.metaKey && e.key.toLowerCase() === 'f')) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (!mod) return;

      if (e.key === '1') { e.preventDefault(); setMode('message'); }
      else if (e.key === '2') { e.preventDefault(); setMode('email'); }
      else if (e.key.toLowerCase() === 'm') { e.preventDefault(); toggleDrawer(); }
      else if (e.key === ',') { e.preventDefault(); showSettingsModal(); }
      else if (e.key.toLowerCase() === 's') { e.preventDefault(); saveCurrentDraft(); }
      else if (e.key.toLowerCase() === 'd' && e.shiftKey) { e.preventDefault(); toggleTheme(); }
      else if (e.key.toLowerCase() === 'd' && !e.shiftKey) { e.preventDefault(); toggleDictation(); }
      else if (e.key.toLowerCase() === 'k' && !e.shiftKey) { e.preventDefault(); setAutoProofread(!state.autoProofread); }
      else if (e.key.toLowerCase() === 'e' && e.shiftKey) { e.preventDefault(); exportTextFile(); }
      else if (e.key.toLowerCase() === 'e' && !e.shiftKey) { e.preventDefault(); setIncludeEmojis(!state.includeEmojis); }
      else if (e.key.toLowerCase() === 'c' && e.shiftKey) { e.preventDefault(); copyOutput(); }
      else if (e.key === 'Enter') { e.preventDefault(); updateOutput(true); }
    });
  }

  function startClock() {
    const update = () => {
      const now = new Date();
      const weekday = now.toLocaleDateString('de-DE', { weekday: 'short' });
      const dayMonth = now.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
      const time = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
      if (el.menubarClock) el.menubarClock.textContent = `${weekday} ${dayMonth}  ${time}`;
    };
    update();
    setInterval(update, 15000);
  }

  function openModal(title, bodyHtml, footerHtml = null) {
    el.modalTitle.textContent = title;
    el.modalBody.innerHTML = bodyHtml;
    if (footerHtml !== null) {
      el.modalFooter.innerHTML = footerHtml;
    } else {
      el.modalFooter.innerHTML = '<button type="button" class="primary-pill-btn compact" id="modal-ok-dyn">Fertig</button>';
      $('modal-ok-dyn').addEventListener('click', closeModal);
    }
    el.modalOverlay.hidden = false;
  }

  function closeModal() {
    el.modalOverlay.hidden = true;
  }

  function showAboutModal() {
    openModal(
      'Über Nachrichten & E-Mail',
      `
        <div style="text-align:center; padding: 6px 0;">
          <img src="app-icon.png" alt="App-Icon" class="about-app-icon" width="72" height="72" />
          <div style="margin-top: 8px;"><strong style="font-size: 16px;">Nachrichten &amp; E-Mail Studio</strong></div>
          <p style="color: var(--text-secondary); margin: 4px 0 0;">Apple macOS &amp; iPhone Design</p>
        </div>
      `
    );
  }

  function showSettingsModal() {
    openModal(
      'KI-Neuformulierung',
      `
        <div class="form-field">
          <label class="field-label" for="set-gemini-key">Google Gemini API-Schlüssel</label>
          <input type="password" id="set-gemini-key" class="modern-input" value="${escapeHtml(state.geminiApiKey)}" placeholder="AIza… (leer = lokale Stil-KI)" />
          <span style="font-size:12px; color:var(--text-tertiary);">
            Sobald dein Text fertig eingegeben ist, formuliert die KI ihn automatisch in der gewählten Tonalität neu. Mit einem kostenlosen Schlüssel aus <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:var(--accent);">Google AI Studio</a> nutzt die App live <strong>Gemini 3.8 Flash</strong> (Schlüssel bleibt lokal in deinem Browser).
          </span>
        </div>
      `,
      `
        <button type="button" class="action-secondary-pill" style="height:36px;" id="modal-cancel-set">Abbrechen</button>
        <button type="button" class="primary-pill-btn compact" id="modal-save-set">Speichern</button>
      `
    );

    $('modal-cancel-set').addEventListener('click', closeModal);
    $('modal-save-set').addEventListener('click', () => {
      state.geminiApiKey = $('set-gemini-key').value.trim();
      savePreferences();
      syncAllUI();
      closeModal();
      lastAIKey = '';
      if (state.rawText.trim()) {
        updateOutput(true, true);
      }
      showToast(state.geminiApiKey ? 'Gemini-KI aktiviert' : 'Lokale Stil-KI aktiv');
    });
  }

  function showDictationHelpModal(customMsg = '') {
    openModal(
      'Diktieren & Satzzeichen',
      `
        ${customMsg ? `<p style="margin:0; color:var(--red); font-weight:500;">${escapeHtml(customMsg)}</p>` : ''}
        <p style="margin:0;">Tippe auf <strong>Diktieren</strong> und sprich deinen Text einfach auf Deutsch ein. Satzzeichen werden automatisch ergänzt – oder direkt mitgesprochen (<em>„Komma“</em>, <em>„Punkt“</em>, <em>„Fragezeichen“</em>, <em>„Ausrufezeichen“</em>, <em>„Doppelpunkt“</em>, <em>„Neue Zeile“</em>).</p>
      `
    );
  }

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2200);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
