/* =========================================================
   app.js — Nachrichten & E-Mail Studio Controller
   Apple Menu Bar, Dictation (Web Speech API), Multi-Tone UI,
   Fullscreen Mode, Drafts, Live Preview & Shortcuts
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
    includeEmojis: false,
    autoProofread: true,
    variant: 0,
    theme: 'light',
    sidebarCollapsed: false,
    isFullscreen: false,
    geminiApiKey: '',
    drafts: [],
    generatedSubject: 'Kurze Rückmeldung',
    generatedText: '',
    isRecording: false,
    mobileTab: 'compose'
  };

  // DOM References
  const $ = (id) => document.getElementById(id);
  const el = {
    macWindow: $('mac-window'),
    menubarClock: $('menubar-clock'),
    menubarThemeBtn: $('menubar-theme-btn'),
    themeIconSun: $('theme-icon-sun'),
    themeIconMoon: $('theme-icon-moon'),
    menubarFullscreenBtn: $('menubar-fullscreen-btn'),
    fsIconEnter: $('fs-icon-enter'),
    fsIconExit: $('fs-icon-exit'),
    menubarDictationIndicator: $('menubar-dictation-indicator'),
    engineBadge: $('engine-badge'),

    // Sidebar & Toolbar
    navMessage: $('nav-message'),
    navEmail: $('nav-email'),
    segMessage: $('seg-message'),
    segEmail: $('seg-email'),
    toolbarTitle: $('toolbar-title'),
    toolbarFsLabel: $('toolbar-fs-label'),
    templatesList: $('templates-list'),
    draftsList: $('drafts-list'),
    draftCount: $('draft-count'),

    // Form Controls
    salutationPreviewPill: $('salutation-preview-pill'),
    btnFormalityDu: $('btn-formality-du'),
    btnFormalitySie: $('btn-formality-sie'),
    btnSalHerr: $('btn-sal-herr'),
    btnSalFrau: $('btn-sal-frau'),
    btnSalDamenHerren: $('btn-sal-damen-herren'),
    recipientNameField: $('recipient-name-field'),
    inputRecipientName: $('input-recipient-name'),
    inputSenderName: $('input-sender-name'),
    emailOnlyFields: $('email-only-fields'),
    inputRecipientEmail: $('input-recipient-email'),
    inputEmailSubject: $('input-email-subject'),

    // Input & Dictation
    btnDictate: $('btn-dictate'),
    dictateBtnLabel: $('dictate-btn-label'),
    btnStopDictation: $('btn-stop-dictation'),
    btnClearInput: $('btn-clear-input'),
    btnInsertSample: $('btn-insert-sample'),
    dictationBar: $('dictation-bar'),
    dictationStatusTitle: $('dictation-status-title'),
    dictationInterim: $('dictation-interim'),
    inputText: $('input-text'),
    charCounter: $('char-counter'),

    // Tones & Emojis
    toneGrid: $('tone-grid'),
    toneCountBadge: $('tone-count-badge'),
    checkboxProofread: $('checkbox-proofread'),
    proofreadBadge: $('proofread-badge'),
    checkboxEmojis: $('checkbox-emojis'),
    emojiPreviewStrip: $('emoji-preview-strip'),
    btnGenerate: $('btn-generate'),
    btnGenerateLabel: $('btn-generate-label'),
    btnVariant: $('btn-variant'),

    // Preview & Output
    previewHeading: $('preview-heading'),
    activeTags: $('active-tags'),
    btnCopyOutput: $('btn-copy-output'),
    btnOpenExternal: $('btn-open-external'),
    openExternalLabel: $('open-external-label'),
    imessageFrame: $('imessage-frame'),
    imessageAvatar: $('imessage-avatar'),
    imessageContactName: $('imessage-contact-name'),
    imessageTimestamp: $('imessage-timestamp'),
    imessageBubble: $('imessage-bubble'),
    mailFrame: $('mail-frame'),
    mailPreviewTo: $('mail-preview-to'),
    mailPreviewSubject: $('mail-preview-subject'),
    mailPreviewDate: $('mail-preview-date'),
    mailBodyPreview: $('mail-body-preview'),
    outputText: $('output-text'),
    outputCounter: $('output-counter'),

    // Menu Checkmarks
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
    toast: $('mac-toast'),

    // iPhone / iOS Elements
    metaThemeColor: $('meta-theme-color'),
    iosNavTitle: $('ios-nav-title'),
    iosDictationPill: $('ios-dictation-pill'),
    iosThemeBtn: $('ios-theme-btn'),
    iosThemeSun: $('ios-theme-sun'),
    iosThemeMoon: $('ios-theme-moon'),
    iosFullscreenBtn: $('ios-fullscreen-btn'),
    iosSegMessage: $('ios-seg-message'),
    iosSegEmail: $('ios-seg-email'),
    iosSwitchDarkmode: $('ios-switch-darkmode'),
    iosPreviewDot: $('ios-preview-dot'),
    iosDraftBadge: $('ios-draft-badge')
  };

  let openMenuName = null;
  let toastTimer = null;
  let recognition = null;
  let dictationBaseText = '';

  /* =========================================================
     Initialization
     ========================================================= */
  function init() {
    loadPreferences();
    loadDrafts();
    renderToneChips();
    renderTemplates();
    renderDrafts();
    bindMenuBar();
    bindControls();
    bindMobileIOS();
    bindKeyboardShortcuts();
    startClock();
    applyTheme(state.theme);
    syncAllUI();
    updateOutput(false);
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
      // Ignore storage errors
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
      // Ignore storage errors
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
      // Ignore storage errors
    }
  }

  /* =========================================================
     Apple Menu Bar & Dropdowns
     ========================================================= */
  function bindMenuBar() {
    const triggers = document.querySelectorAll('.menubar-btn[data-menu]');

    triggers.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const menuId = btn.dataset.menu;
        if (openMenuName === menuId) {
          closeAllMenus();
        } else {
          openMenu(menuId);
        }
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
      case 'about':
        showAboutModal();
        break;
      case 'settings':
        showSettingsModal();
        break;
      case 'shortcuts':
        showShortcutsModal();
        break;
      case 'dictation-help':
        showDictationHelpModal();
        break;
      case 'toggle-fullscreen':
        toggleFullscreen();
        break;
      case 'toggle-theme':
        toggleTheme();
        break;
      case 'toggle-sidebar':
        toggleSidebar();
        break;
      case 'mode-message':
        setMode('message');
        break;
      case 'mode-email':
        setMode('email');
        break;
      case 'formality-du':
        setFormality('du');
        break;
      case 'formality-sie':
        setFormality('sie');
        break;
      case 'salutation-herr':
        setSalutation('herr');
        break;
      case 'salutation-frau':
        setSalutation('frau');
        break;
      case 'salutation-damen-herren':
        setSalutation('damen-herren');
        break;
      case 'toggle-proofread':
        setAutoProofread(!state.autoProofread);
        break;
      case 'toggle-emojis':
        setIncludeEmojis(!state.includeEmojis);
        break;
      case 'reset-tones':
        state.tones = ['freundlich'];
        renderToneChips();
        syncAllUI();
        updateOutput(false);
        showToast('Tonalität auf „Freundlich“ zurückgesetzt');
        break;
      case 'generate':
        updateOutput(true);
        break;
      case 'copy-output':
        copyOutput();
        break;
      case 'toggle-dictation':
        toggleDictation();
        break;
      case 'insert-sample':
        insertSampleForCurrentMode();
        break;
      case 'clear-input':
        clearInput();
        break;
      case 'save-draft':
        saveCurrentDraft();
        break;
      case 'export-txt':
        exportTextFile();
        break;
      case 'open-external':
        openInExternalApp();
        break;
      case 'print':
        window.print();
        break;
      case 'reset-all':
        resetAllFields();
        break;
    }
  }

  /* =========================================================
     UI Rendering & Control Binding
     ========================================================= */
  function renderToneChips() {
    el.toneGrid.innerHTML = '';
    window.TextEngine.TONES.forEach((tone) => {
      const active = state.tones.includes(tone.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tone-chip${active ? ' active' : ''}`;
      btn.dataset.tone = tone.id;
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
    updateOutput(false);
  }

  function renderTemplates() {
    el.templatesList.innerHTML = '';
    window.TextEngine.TEMPLATES.forEach((tpl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sidebar-item template-item';
      btn.innerHTML = `
        <span class="template-emoji" aria-hidden="true">${tpl.emoji}</span>
        <span class="sidebar-label">${tpl.label}</span>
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
    updateOutput(false);
    if (isMobileViewport()) setMobileTab('compose');
    showToast(`Vorlage „${tpl.label}“ geladen`);
  }

  function renderDrafts() {
    el.draftCount.textContent = String(state.drafts.length);
    if (el.iosDraftBadge) {
      el.iosDraftBadge.textContent = String(state.drafts.length);
      el.iosDraftBadge.hidden = state.drafts.length === 0;
    }
    if (state.drafts.length === 0) {
      el.draftsList.innerHTML = '<p class="sidebar-empty">Noch keine Entwürfe gespeichert.</p>';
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
    // Mode switches
    [el.navMessage, el.segMessage].forEach((b) => b.addEventListener('click', () => setMode('message')));
    [el.navEmail, el.segEmail].forEach((b) => b.addEventListener('click', () => setMode('email')));

    // Formality Du / Sie
    el.btnFormalityDu.addEventListener('click', () => setFormality('du'));
    el.btnFormalitySie.addEventListener('click', () => setFormality('sie'));

    // Salutation Herr / Frau / Damen & Herren
    el.btnSalHerr.addEventListener('click', () => setSalutation('herr'));
    el.btnSalFrau.addEventListener('click', () => setSalutation('frau'));
    el.btnSalDamenHerren.addEventListener('click', () => setSalutation('damen-herren'));

    // Text inputs
    el.inputRecipientName.addEventListener('input', (e) => {
      state.recipientName = e.target.value;
      syncAllUI();
      updateOutput(false);
    });

    el.inputSenderName.addEventListener('input', (e) => {
      state.senderName = e.target.value;
      savePreferences();
      updateOutput(false);
    });

    el.inputRecipientEmail.addEventListener('input', (e) => {
      state.recipientEmail = e.target.value;
      syncPreviewHeaders();
    });

    el.inputEmailSubject.addEventListener('input', (e) => {
      state.customSubject = e.target.value;
      updateOutput(false);
    });

    el.inputText.addEventListener('input', (e) => {
      state.rawText = e.target.value;
      updateInputCounter();
      updateOutput(false);
    });

    // Proofread & Emoji Checkboxes
    el.checkboxProofread.addEventListener('change', (e) => {
      setAutoProofread(e.target.checked);
    });

    el.checkboxEmojis.addEventListener('change', (e) => {
      setIncludeEmojis(e.target.checked);
    });

    // Dictation buttons
    el.btnDictate.addEventListener('click', toggleDictation);
    el.btnStopDictation.addEventListener('click', stopDictation);
    el.menubarDictationIndicator.addEventListener('click', stopDictation);

    // Clear & Sample
    el.btnClearInput.addEventListener('click', clearInput);
    el.btnInsertSample.addEventListener('click', insertSampleForCurrentMode);

    // Generate & Variant
    el.btnGenerate.addEventListener('click', async () => {
      await updateOutput(true);
      if (isMobileViewport() && state.rawText.trim()) {
        setMobileTab('preview');
      }
    });
    el.btnVariant.addEventListener('click', () => {
      state.variant += 1;
      updateOutput(true);
      showToast('Neue Formulierungsvariante erstellt');
    });

    // Editable Output syncs directly back to visual Apple Preview
    el.outputText.addEventListener('input', (e) => {
      state.generatedText = e.target.value;
      renderVisualPreviewText(state.generatedText);
      updateOutputCounter();
    });

    el.mailPreviewSubject.addEventListener('input', (e) => {
      state.generatedSubject = e.target.value;
      state.customSubject = e.target.value;
      el.inputEmailSubject.value = e.target.value;
    });

    // Preview & Toolbar actions
    el.btnCopyOutput.addEventListener('click', copyOutput);
    el.btnOpenExternal.addEventListener('click', openInExternalApp);
    $('btn-save-draft').addEventListener('click', saveCurrentDraft);
    $('btn-toggle-sidebar').addEventListener('click', toggleSidebar);
    $('btn-toolbar-fullscreen').addEventListener('click', toggleFullscreen);
    el.menubarFullscreenBtn.addEventListener('click', toggleFullscreen);
    el.menubarThemeBtn.addEventListener('click', toggleTheme);

    // Traffic Lights
    $('btn-traffic-close').addEventListener('click', resetAllFields);
    $('btn-traffic-minimize').addEventListener('click', toggleSidebar);
    $('btn-traffic-fullscreen').addEventListener('click', toggleFullscreen);

    // Modal controls
    el.modalCloseBtn.addEventListener('click', closeModal);
    el.modalOkBtn.addEventListener('click', closeModal);
    el.modalOverlay.addEventListener('click', (e) => {
      if (e.target === el.modalOverlay) closeModal();
    });

    // Sync browser fullscreen exits (e.g. pressing ESC)
    document.addEventListener('fullscreenchange', syncNativeFullscreenState);
    document.addEventListener('webkitfullscreenchange', syncNativeFullscreenState);
  }

  /* =========================================================
     iPhone / iOS Mobile Navigation & Tab Bar
     ========================================================= */
  function isMobileViewport() {
    return window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
  }

  function bindMobileIOS() {
    // Mode switch in iOS Navbar
    if (el.iosSegMessage) el.iosSegMessage.addEventListener('click', () => setMode('message'));
    if (el.iosSegEmail) el.iosSegEmail.addEventListener('click', () => setMode('email'));

    // Navbar quick buttons
    if (el.iosThemeBtn) el.iosThemeBtn.addEventListener('click', toggleTheme);
    if (el.iosFullscreenBtn) el.iosFullscreenBtn.addEventListener('click', toggleFullscreen);
    if (el.iosDictationPill) el.iosDictationPill.addEventListener('click', stopDictation);

    // iOS Dark Mode Switch inside Menü tab
    if (el.iosSwitchDarkmode) {
      el.iosSwitchDarkmode.addEventListener('change', (e) => {
        state.theme = e.target.checked ? 'dark' : 'light';
        applyTheme(state.theme);
        savePreferences();
        showToast(state.theme === 'dark' ? 'Dunkelmodus aktiviert' : 'Hellmodus aktiviert');
      });
    }

    // Bottom Tab Bar buttons
    document.querySelectorAll('[data-mobile-tab-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setMobileTab(btn.dataset.mobileTabBtn);
      });
    });

    // iOS Menü list actions
    document.querySelectorAll('[data-ios-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.iosAction;
        handleMenuAction(action);
        if (action === 'insert-sample' || action === 'reset-all') {
          setMobileTab('compose');
        }
      });
    });

    setMobileTab('compose');
  }

  function setMobileTab(tab) {
    state.mobileTab = tab;
    document.body.setAttribute('data-mobile-tab', tab);

    document.querySelectorAll('[data-mobile-tab-btn]').forEach((btn) => {
      const isActive = btn.dataset.mobileTabBtn === tab;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-current', isActive ? 'page' : 'false');
    });

    updateIosNavTitle();
  }

  function updateIosNavTitle() {
    if (!el.iosNavTitle) return;
    if (state.mobileTab === 'library') {
      el.iosNavTitle.textContent = 'Vorlagen';
    } else if (state.mobileTab === 'menu') {
      el.iosNavTitle.textContent = 'Menü';
    } else if (state.mobileTab === 'preview') {
      el.iosNavTitle.textContent = state.mode === 'email' ? 'E-Mail-Vorschau' : 'Vorschau';
    } else {
      el.iosNavTitle.textContent = state.mode === 'email' ? 'E-Mail' : 'Nachricht';
    }
  }

  /* =========================================================
     State Setters & Sync
     ========================================================= */
  function setMode(mode) {
    state.mode = mode;
    syncAllUI();
    updateOutput(false);
  }

  function setFormality(formality) {
    state.formality = formality;
    syncAllUI();
    updateOutput(false);
  }

  function setSalutation(salutation) {
    state.salutation = salutation;
    syncAllUI();
    updateOutput(false);
  }

  function setAutoProofread(enabled) {
    state.autoProofread = Boolean(enabled);
    el.checkboxProofread.checked = state.autoProofread;
    syncAllUI();
    updateOutput(false);
    showToast(
      state.autoProofread
        ? 'Rechtschreib-, Grammatik- & Zeichensetzungsprüfung aktiviert'
        : 'Automatische Korrektur deaktiviert'
    );
  }

  function setIncludeEmojis(enabled) {
    state.includeEmojis = Boolean(enabled);
    el.checkboxEmojis.checked = state.includeEmojis;
    syncAllUI();
    updateOutput(false);
  }

  function syncAllUI() {
    const isEmail = state.mode === 'email';

    // Mode active states
    el.navMessage.classList.toggle('active', !isEmail);
    el.navEmail.classList.toggle('active', isEmail);
    el.segMessage.classList.toggle('active', !isEmail);
    el.segMessage.setAttribute('aria-selected', String(!isEmail));
    el.segEmail.classList.toggle('active', isEmail);
    el.segEmail.setAttribute('aria-selected', String(isEmail));

    if (el.iosSegMessage && el.iosSegEmail) {
      el.iosSegMessage.classList.toggle('active', !isEmail);
      el.iosSegMessage.setAttribute('aria-selected', String(!isEmail));
      el.iosSegEmail.classList.toggle('active', isEmail);
      el.iosSegEmail.setAttribute('aria-selected', String(isEmail));
    }
    updateIosNavTitle();

    el.toolbarTitle.textContent = isEmail ? 'Neue E-Mail verfassen' : 'Neue Nachricht verfassen';
    el.btnGenerateLabel.textContent = isEmail ? 'E-Mail formulieren' : 'Nachricht formulieren';
    el.previewHeading.textContent = isEmail ? 'Apple-Mail-Vorschau' : 'Apple-Nachrichten-Vorschau';
    el.openExternalLabel.textContent = isEmail ? 'In Mail öffnen' : 'In Nachrichten';

    el.emailOnlyFields.hidden = !isEmail;
    el.imessageFrame.hidden = isEmail;
    el.mailFrame.hidden = !isEmail;

    // Formality Du / Sie
    el.btnFormalityDu.classList.toggle('active', state.formality === 'du');
    el.btnFormalityDu.setAttribute('aria-checked', String(state.formality === 'du'));
    el.btnFormalitySie.classList.toggle('active', state.formality === 'sie');
    el.btnFormalitySie.setAttribute('aria-checked', String(state.formality === 'sie'));

    // Salutation Herr / Frau / Damen & Herren
    el.btnSalHerr.classList.toggle('active', state.salutation === 'herr');
    el.btnSalHerr.setAttribute('aria-checked', String(state.salutation === 'herr'));
    el.btnSalFrau.classList.toggle('active', state.salutation === 'frau');
    el.btnSalFrau.setAttribute('aria-checked', String(state.salutation === 'frau'));
    el.btnSalDamenHerren.classList.toggle('active', state.salutation === 'damen-herren');
    el.btnSalDamenHerren.setAttribute('aria-checked', String(state.salutation === 'damen-herren'));

    // Recipient input hint
    const isGroup = state.salutation === 'damen-herren';
    el.inputRecipientName.disabled = isGroup;
    el.inputRecipientName.placeholder = isGroup
      ? 'Nicht benötigt bei „Damen & Herren“'
      : state.formality === 'sie'
      ? state.salutation === 'herr' ? 'z. B. Müller' : 'z. B. Schmidt'
      : state.salutation === 'herr' ? 'z. B. Lukas' : 'z. B. Anna';

    // Live Salutation preview badge
    const salPreview = window.TextEngine.buildSalutation({
      mode: state.mode,
      formality: state.formality,
      salutation: state.salutation,
      recipientName: state.recipientName,
      tones: state.tones,
      variant: state.variant
    });
    el.salutationPreviewPill.textContent = salPreview;

    // Tone count badge
    const count = state.tones.length;
    el.toneCountBadge.textContent = `${count} aktiv`;

    // Proofread & Emoji visual states
    el.checkboxProofread.checked = state.autoProofread;
    el.checkboxEmojis.checked = state.includeEmojis;
    el.emojiPreviewStrip.classList.toggle('enabled', state.includeEmojis);

    // Format menu checkmarks
    el.menuCheckDu.textContent = state.formality === 'du' ? '✓' : '';
    el.menuCheckSie.textContent = state.formality === 'sie' ? '✓' : '';
    el.menuCheckHerr.textContent = state.salutation === 'herr' ? '✓' : '';
    el.menuCheckFrau.textContent = state.salutation === 'frau' ? '✓' : '';
    el.menuCheckDamenHerren.textContent = state.salutation === 'damen-herren' ? '✓' : '';
    el.menuCheckProofread.textContent = state.autoProofread ? '✓' : '';
    el.menuCheckEmojis.textContent = state.includeEmojis ? '✓' : '';

    // Engine badge
    el.engineBadge.textContent = state.geminiApiKey ? 'Gemini KI' : 'Lokal';

    // Active Meta Tags in Preview
    renderActiveMetaTags();
    syncPreviewHeaders();
    updateInputCounter();
  }

  function renderActiveMetaTags() {
    const salNames = { herr: 'Herr', frau: 'Frau', 'damen-herren': 'Damen & Herren' };
    const tags = [
      state.formality === 'sie' ? 'Sie' : 'Du',
      salNames[state.salutation],
      ...state.tones.map((id) => window.TextEngine.TONES.find((t) => t.id === id)?.label || id)
    ];
    if (state.includeEmojis) tags.push('Emojis aktiv');

    el.activeTags.innerHTML = tags.map((t) => `<span class="meta-tag">${escapeHtml(t)}</span>`).join('');
  }

  function syncPreviewHeaders() {
    const name = state.recipientName.trim();
    const salLabel =
      state.salutation === 'damen-herren'
        ? 'Damen und Herren'
        : name
        ? state.formality === 'sie'
          ? `${state.salutation === 'herr' ? 'Herr' : 'Frau'} ${name}`
          : name
        : state.salutation === 'herr'
        ? 'Herr Empfänger'
        : 'Frau Empfängerin';

    el.imessageContactName.textContent = salLabel;
    el.imessageAvatar.textContent = (name || salLabel).charAt(0).toUpperCase();

    const emailAddr = state.recipientEmail.trim();
    el.mailPreviewTo.textContent = emailAddr ? `${salLabel} <${emailAddr}>` : salLabel;
  }

  /* =========================================================
     Text Generation (Local Instant + Optional Gemini API)
     ========================================================= */
  async function updateOutput(useAIWhenConfigured = false) {
    const options = {
      mode: state.mode,
      formality: state.formality,
      salutation: state.salutation,
      recipientName: state.recipientName,
      senderName: state.senderName,
      rawText: state.rawText,
      tones: state.tones,
      includeEmojis: state.includeEmojis,
      autoProofread: state.autoProofread,
      customSubject: state.customSubject,
      variant: state.variant
    };

    if (useAIWhenConfigured && state.geminiApiKey && state.rawText.trim()) {
      el.btnGenerate.disabled = true;
      el.btnGenerateLabel.textContent = 'Formuliere mit Gemini…';
      try {
        const res = await window.TextEngine.generateWithGemini(options, state.geminiApiKey);
        applyGenerationResult(res);
        showToast('Mit Gemini KI formuliert');
        return;
      } catch (err) {
        showToast('KI nicht erreichbar – lokale Engine verwendet');
      } finally {
        el.btnGenerate.disabled = false;
        el.btnGenerateLabel.textContent = state.mode === 'email' ? 'E-Mail formulieren' : 'Nachricht formulieren';
      }
    }

    const res = window.TextEngine.generateLocal(options);
    applyGenerationResult(res);
  }

  function applyGenerationResult(res) {
    state.generatedSubject = res.subject;
    state.generatedText = res.text;

    el.mailPreviewSubject.value = res.subject;
    el.outputText.value = res.text;

    if (!state.autoProofread) {
      el.proofreadBadge.textContent = 'Aus';
    } else if (res.corrections > 0) {
      el.proofreadBadge.textContent =
        res.corrections === 1 ? '1 Korrektur' : `${res.corrections} Korrekturen`;
    } else {
      el.proofreadBadge.textContent = 'Aktiv';
    }

    // Update preview emoji strip with detected fitting emojis
    if (res.previewEmojis && res.previewEmojis.length > 0) {
      el.emojiPreviewStrip.innerHTML = res.previewEmojis
        .slice(0, 3)
        .map((e) => `<span>${e}</span>`)
        .join('');
    }

    renderVisualPreviewText(res.text);
    updateOutputCounter();
    if (el.iosPreviewDot) {
      el.iosPreviewDot.hidden = !res.text.trim();
    }
  }

  function renderVisualPreviewText(text) {
    const fallback =
      state.mode === 'email'
        ? 'Tippe oder diktiere links deinen Text, um hier sofort deine fertig formulierte E-Mail zu sehen.'
        : 'Tippe oder diktiere links deinen Text, um hier sofort deine fertig formulierte Nachricht zu sehen.';

    el.imessageBubble.textContent = text || fallback;
    el.mailBodyPreview.textContent = text || fallback;
  }

  function updateInputCounter() {
    const text = el.inputText.value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    const chars = el.inputText.value.length;
    el.charCounter.textContent = `${words} ${words === 1 ? 'Wort' : 'Wörter'} · ${chars} Zeichen`;
  }

  function updateOutputCounter() {
    const text = el.outputText.value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    const chars = el.outputText.value.length;
    el.outputCounter.textContent = `${words} ${words === 1 ? 'Wort' : 'Wörter'} · ${chars} Zeichen`;
  }

  /* =========================================================
     Dictation (Web Speech API — German de-DE)
     ========================================================= */
  function toggleDictation() {
    if (state.isRecording) {
      stopDictation();
    } else {
      startDictation();
    }
  }

  function startDictation() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      showDictationHelpModal(
        'Ihr aktueller Browser unterstützt die Web Speech API leider nicht. Verwenden Sie Safari, Google Chrome oder Microsoft Edge auf macOS (oder die macOS-Systemdiktierfunktion über Fn/🌐).'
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
        el.dictationStatusTitle.textContent = 'Höre zu (Deutsch)…';
        el.dictationInterim.textContent = 'Sprechen Sie jetzt deutlich in Ihr Mikrofon.';
      };

      recognition.onresult = (event) => {
        let finalTranscript = '';
        let interimTranscript = '';

        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += piece + ' ';
          } else {
            interimTranscript += piece;
          }
        }

        const combined = [dictationBaseText, finalTranscript.trim(), interimTranscript.trim()]
          .filter(Boolean)
          .join(' ');

        el.inputText.value = combined;
        state.rawText = combined;
        el.dictationInterim.textContent = interimTranscript
          ? `Erkannt: „${interimTranscript}“`
          : 'Spracheingabe wird live übernommen…';

        updateInputCounter();
        updateOutput(false);
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          showToast('Mikrofonzugriff verweigert – bitte im Browser erlauben');
        } else if (event.error === 'no-speech') {
          showToast('Keine Sprache erkannt – bitte erneut versuchen');
        } else if (event.error !== 'aborted') {
          showToast(`Diktat-Hinweis: ${event.error}`);
        }
        cleanupDictationUI();
      };

      recognition.onend = () => {
        cleanupDictationUI();
      };

      recognition.start();
    } catch (err) {
      cleanupDictationUI();
      showToast('Diktat konnte nicht gestartet werden');
    }
  }

  function stopDictation() {
    if (recognition) {
      try {
        recognition.stop();
      } catch (_) {
        // Ignore stop errors
      }
    }
    cleanupDictationUI();
    showToast('Diktat beendet');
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
     Fullscreen Mode (Native API + Edge-to-Edge macOS Mode)
     ========================================================= */
  async function toggleFullscreen() {
    const entering = !state.isFullscreen;

    if (entering) {
      state.isFullscreen = true;
      document.body.classList.add('is-fullscreen');
      syncFullscreenIcons();

      const docEl = document.documentElement;
      try {
        if (docEl.requestFullscreen) {
          await docEl.requestFullscreen();
        } else if (docEl.webkitRequestFullscreen) {
          docEl.webkitRequestFullscreen();
        }
      } catch (_) {
        // Graceful fallback: edge-to-edge viewport fullscreen stays active
      }
      showToast('Vollbildmodus aktiviert');
    } else {
      state.isFullscreen = false;
      document.body.classList.remove('is-fullscreen');
      syncFullscreenIcons();

      try {
        if (document.fullscreenElement && document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitFullscreenElement && document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      } catch (_) {
        // Ignore exit errors
      }
      showToast('Vollbildmodus beendet');
    }
  }

  function syncNativeFullscreenState() {
    const nativeFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    if (!nativeFs && state.isFullscreen) {
      state.isFullscreen = false;
      document.body.classList.remove('is-fullscreen');
      syncFullscreenIcons();
    } else if (nativeFs && !state.isFullscreen) {
      state.isFullscreen = true;
      document.body.classList.add('is-fullscreen');
      syncFullscreenIcons();
    }
  }

  function syncFullscreenIcons() {
    el.fsIconEnter.hidden = state.isFullscreen;
    el.fsIconExit.hidden = !state.isFullscreen;
    el.toolbarFsLabel.textContent = state.isFullscreen ? 'Beenden' : 'Vollbild';
  }

  /* =========================================================
     Theme, Sidebar, Drafts & Actions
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
    el.themeIconSun.hidden = !isDark;
    el.themeIconMoon.hidden = isDark;
    if (el.iosThemeSun) el.iosThemeSun.hidden = !isDark;
    if (el.iosThemeMoon) el.iosThemeMoon.hidden = isDark;
    if (el.iosSwitchDarkmode) el.iosSwitchDarkmode.checked = isDark;
    if (el.metaThemeColor) {
      el.metaThemeColor.setAttribute('content', isDark ? '#000000' : '#f2f2f7');
    }
  }

  function toggleSidebar() {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    el.macWindow.classList.toggle('sidebar-collapsed', state.sidebarCollapsed);
  }

  function insertSampleForCurrentMode() {
    const sample =
      state.mode === 'email'
        ? window.TextEngine.TEMPLATES.find((t) => t.id === 'termin')
        : window.TextEngine.TEMPLATES.find((t) => t.id === 'danke');
    if (sample) applyTemplate(sample);
  }

  function clearInput() {
    state.rawText = '';
    el.inputText.value = '';
    updateInputCounter();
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
    showToast('Eingabefelder zurückgesetzt');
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
      showToast('In die Zwischenablage kopiert');
    } catch (_) {
      el.outputText.select();
      document.execCommand('copy');
      showToast('Text kopiert');
    }
  }

  function openInExternalApp() {
    const text = el.outputText.value.trim();
    if (!text) {
      showToast('Bitte zuerst einen Text eingeben oder diktieren');
      return;
    }

    if (state.mode === 'email') {
      const to = encodeURIComponent(state.recipientEmail.trim());
      const subject = encodeURIComponent(el.mailPreviewSubject.value.trim());
      const body = encodeURIComponent(text);
      window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
      showToast('Apple Mail wird geöffnet…');
    } else {
      const body = encodeURIComponent(text);
      window.location.href = `sms:&body=${body}`;
      showToast('Apple Nachrichten wird geöffnet…');
    }
  }

  function exportTextFile() {
    const text = el.outputText.value.trim();
    if (!text) {
      showToast('Kein Text zum Exportieren vorhanden');
      return;
    }
    const content =
      state.mode === 'email'
        ? `Betreff: ${el.mailPreviewSubject.value}\n\n${text}`
        : text;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.mode === 'email' ? 'E-Mail' : 'Nachricht'}-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Als .txt Datei exportiert');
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
    state.includeEmojis = Boolean(draft.includeEmojis);

    el.inputRecipientName.value = state.recipientName;
    el.inputRecipientEmail.value = state.recipientEmail;
    el.inputEmailSubject.value = state.customSubject;
    el.inputText.value = state.rawText;

    renderToneChips();
    syncAllUI();
    updateOutput(false);
    if (isMobileViewport()) setMobileTab('compose');
    showToast(`Entwurf „${draft.title}“ geöffnet`);
  }

  function deleteDraft(id) {
    state.drafts = state.drafts.filter((d) => d.id !== id);
    persistDrafts();
    renderDrafts();
    showToast('Entwurf gelöscht');
  }

  /* =========================================================
     Keyboard Shortcuts (macOS style)
     ========================================================= */
  function bindKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      const mod = e.metaKey || e.ctrlKey;

      if (e.key === 'Escape') {
        closeAllMenus();
        if (!el.modalOverlay.hidden) closeModal();
        return;
      }

      if (e.key === 'F11' || (e.ctrlKey && e.metaKey && e.key.toLowerCase() === 'f')) {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (!mod) return;

      if (e.key === '1') {
        e.preventDefault();
        setMode('message');
      } else if (e.key === '2') {
        e.preventDefault();
        setMode('email');
      } else if (e.key === ',') {
        e.preventDefault();
        showSettingsModal();
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveCurrentDraft();
      } else if (e.key.toLowerCase() === 'd' && e.shiftKey) {
        e.preventDefault();
        toggleTheme();
      } else if (e.key.toLowerCase() === 'd' && !e.shiftKey) {
        e.preventDefault();
        toggleDictation();
      } else if (e.key.toLowerCase() === 'k' && !e.shiftKey) {
        e.preventDefault();
        setAutoProofread(!state.autoProofread);
      } else if (e.key.toLowerCase() === 'e' && e.shiftKey) {
        e.preventDefault();
        exportTextFile();
      } else if (e.key.toLowerCase() === 'e' && !e.shiftKey) {
        e.preventDefault();
        setIncludeEmojis(!state.includeEmojis);
      } else if (e.key.toLowerCase() === 'c' && e.shiftKey) {
        e.preventDefault();
        copyOutput();
      } else if (e.key === '\\') {
        e.preventDefault();
        toggleSidebar();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        updateOutput(true);
      }
    });
  }

  /* =========================================================
     Clock & Modals & Toasts
     ========================================================= */
  function startClock() {
    const update = () => {
      const now = new Date();
      const weekday = now.toLocaleDateString('de-DE', { weekday: 'short' });
      const dayMonth = now.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
      const time = now.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });

      el.menubarClock.textContent = `${weekday} ${dayMonth}  ${time}`;
      el.imessageTimestamp.textContent = `Heute, ${time}`;
      el.mailPreviewDate.textContent = now.toLocaleDateString('de-DE', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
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
      el.modalFooter.innerHTML = '<button type="button" class="mac-primary-btn compact" id="modal-ok-dyn">Fertig</button>';
      $('modal-ok-dyn').addEventListener('click', closeModal);
    }
    el.modalOverlay.hidden = false;
  }

  function closeModal() {
    el.modalOverlay.hidden = true;
  }

  function showAboutModal() {
    openModal(
      'Über Nachrichten & E-Mail Studio',
      `
        <div style="text-align:center; padding: 6px 0;">
          <img src="app-icon.png" alt="Nachrichten & E-Mail App-Icon" class="about-app-icon" width="72" height="72" />
          <div style="margin-top: 8px;"><strong style="font-size: 16px;">Nachrichten &amp; E-Mail Studio</strong></div>
          <p style="color: var(--text-secondary); margin: 4px 0 0;">Version 1.0 · Apple macOS &amp; iPhone Design</p>
        </div>
        <p style="margin: 0; color: var(--text-secondary);">
          Verfasse und diktiere Nachrichten sowie E-Mails mit frei kombinierbaren Text-Tonalitäten, automatischer Rechtschreib-, Grammatik- und Zeichensetzungsprüfung, flexibler Anredeform (Du / Sie, Herr / Frau / Damen und Herren), optionalen Emojis und Vollbildmodus.
        </p>
      `
    );
  }

  function showSettingsModal() {
    openModal(
      'Einstellungen',
      `
        <div class="form-field">
          <label class="field-label">Erscheinungsbild</label>
          <div class="segmented-control full-width">
            <button type="button" class="segment-btn ${state.theme === 'light' ? 'active' : ''}" id="set-theme-light">Hell</button>
            <button type="button" class="segment-btn ${state.theme === 'dark' ? 'active' : ''}" id="set-theme-dark">Dunkel</button>
          </div>
        </div>
        <div class="form-field">
          <label class="field-label" for="set-gemini-key">Optional: Gemini API-Schlüssel für KI-Umformulierung</label>
          <input type="password" id="set-gemini-key" class="mac-input" value="${escapeHtml(state.geminiApiKey)}" placeholder="Leer lassen für sofortige lokale Engine" />
          <span class="input-mode-hint">Wird ausschließlich lokal in deinem Browser gespeichert. Ohne Schlüssel arbeitet die App 100 % offline mit der integrierten deutschen Sprach-Engine.</span>
        </div>
      `,
      `
        <button type="button" class="mac-secondary-btn" style="height:32px;" id="modal-cancel-set">Abbrechen</button>
        <button type="button" class="mac-primary-btn compact" id="modal-save-set">Speichern</button>
      `
    );

    let chosenTheme = state.theme;
    const btnLight = $('set-theme-light');
    const btnDark = $('set-theme-dark');

    btnLight.addEventListener('click', () => {
      chosenTheme = 'light';
      btnLight.classList.add('active');
      btnDark.classList.remove('active');
      applyTheme('light');
    });
    btnDark.addEventListener('click', () => {
      chosenTheme = 'dark';
      btnDark.classList.add('active');
      btnLight.classList.remove('active');
      applyTheme('dark');
    });

    $('modal-cancel-set').addEventListener('click', () => {
      applyTheme(state.theme);
      closeModal();
    });

    $('modal-save-set').addEventListener('click', () => {
      state.theme = chosenTheme;
      state.geminiApiKey = $('set-gemini-key').value.trim();
      savePreferences();
      syncAllUI();
      closeModal();
      showToast('Einstellungen gespeichert');
    });
  }

  function showShortcutsModal() {
    openModal(
      'Tastaturkurzbefehle',
      `
        <table class="shortcut-table">
          <tr><td>Modus: Nachricht</td><td>⌘ 1</td></tr>
          <tr><td>Modus: E-Mail</td><td>⌘ 2</td></tr>
          <tr><td>Text formulieren / aktualisieren</td><td>⌘ ↵</td></tr>
          <tr><td>Diktat starten / stoppen</td><td>⌘ D</td></tr>
          <tr><td>Rechtschreib- &amp; Grammatikprüfung</td><td>⌘ K</td></tr>
          <tr><td>Passende Emojis ein/aus</td><td>⌘ E</td></tr>
          <tr><td>Entwurf sichern</td><td>⌘ S</td></tr>
          <tr><td>Ergebnis kopieren</td><td>⌘ ⇧ C</td></tr>
          <tr><td>Seitenleiste ein-/ausblenden</td><td>⌘ \\</td></tr>
          <tr><td>Hell- / Dunkelmodus</td><td>⌘ ⇧ D</td></tr>
          <tr><td>Vollbildmodus</td><td>⌃ ⌘ F / F11</td></tr>
        </table>
      `
    );
  }

  function showDictationHelpModal(customMsg = '') {
    openModal(
      'Tipps zur Diktierfunktion',
      `
        ${customMsg ? `<p style="margin:0; color:var(--red); font-weight:500;">${escapeHtml(customMsg)}</p>` : ''}
        <p style="margin:0;">Klicke auf <strong>Diktieren</strong> (oder drücke <strong>⌘D</strong>) und sprich deinen Text einfach auf Deutsch ein. Gesprochene Sätze werden live in das Textfeld und in die Vorschau übernommen.</p>
        <ul style="margin:0; padding-left:18px; color:var(--text-secondary);">
          <li>Erlaube beim ersten Klick den Mikrofonzugriff im Browser.</li>
          <li>Satzzeichen werden automatisch ergänzt – du kannst sie beim Diktieren auch mitsprechen (z. B. <em>„Komma“</em>, <em>„Punkt“</em>, <em>„Fragezeichen“</em>, <em>„Ausrufezeichen“</em>, <em>„Doppelpunkt“</em>, <em>„Punkt Punkt Punkt“</em> oder <em>„Neue Zeile“</em>).</li>
          <li>Funktioniert optimal in <strong>Safari</strong>, <strong>Chrome</strong> und <strong>Edge</strong> (über <code>localhost</code> oder <code>https</code>).</li>
          <li>Auf dem Mac kannst du zusätzlich jederzeit die native Apple-Diktierfunktion über die Mikrofon-/Fn-Taste im Textfeld nutzen.</li>
        </ul>
      `
    );
  }

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2400);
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
