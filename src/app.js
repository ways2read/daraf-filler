import { ALL_AREAS, AUDIENCES, NAV_SECTIONS, STAGE_OPTIONS } from './data/framework.js';
import {
  buildExportFilename,
  computeAreaGap,
  computeProgress,
  createEmptyAssessment,
  escapeHtml,
  formatAudienceRating,
  formatStageLabel,
  getAssessmentDisplayName,
  loadDisplayPrefs,
  loadStore,
  parseAssessmentJson,
  saveDisplayPrefs,
  saveStore,
  serializeAssessmentJson,
} from './state/store.js';
import { generateDocxBytes } from './export/docx.js';
import { generateHtmlReport } from './export/htmlReport.js';
import { generateMarkdownReport } from './export/markdown.js';
import { renderHeader, renderMainContent, renderSidebarNav } from './ui/render.js';

let store = loadStore();
let prefs = loadDisplayPrefs();
let uiState = {
  displayPanelOpen: false,
  pendingDeleteId: null,
};

const els = {
  header: document.getElementById('app-header'),
  sidebar: document.getElementById('section-nav'),
  main: document.getElementById('main-content'),
  livePolite: document.getElementById('live-polite'),
  liveAssertive: document.getElementById('live-assertive'),
  fileInput: document.getElementById('import-file-input'),
  confirmDialog: document.getElementById('confirm-dialog'),
  confirmTitle: document.getElementById('confirm-dialog-title'),
  confirmBody: document.getElementById('confirm-dialog-body'),
  confirmOk: document.getElementById('confirm-dialog-ok'),
  confirmCancel: document.getElementById('confirm-dialog-cancel'),
};

function getActiveAssessment() {
  return store.items.find((i) => i.id === store.activeId) || store.items[0];
}

function getActiveSection() {
  const assessment = getActiveAssessment();
  const valid = NAV_SECTIONS.some((s) => s.id === assessment.lastSection);
  return valid ? assessment.lastSection : 'setup';
}

function announce(message, priority = 'polite') {
  const region = priority === 'assertive' ? els.liveAssertive : els.livePolite;
  if (!region) return;
  region.textContent = '';
  // Small delay ensures assistive tech always announces repeated or consecutive messages
  setTimeout(() => {
    region.textContent = message;
  }, 40);
}

function applyDisplayPrefs() {
  const root = document.documentElement;
  root.setAttribute('data-theme', prefs.theme);
  root.setAttribute('data-font-size', prefs.fontSize);
  root.setAttribute('data-reading-spacing', String(Boolean(prefs.readingSpacing)));
}

function touchAndPersist() {
  const assessment = getActiveAssessment();
  assessment.updatedAt = new Date().toISOString();
  saveStore(store);
}

function renderChromeOnly() {
  const assessment = getActiveAssessment();
  const progress = computeProgress(assessment);
  const activeSection = getActiveSection();

  // Preserve focus if user is inside header (e.g. display preferences panel)
  const activeId = document.activeElement?.id || '';
  const activePref = document.activeElement?.getAttribute?.('data-pref') || '';
  const activeVal = document.activeElement?.value || '';
  const inHeader = els.header.contains(document.activeElement);

  els.header.innerHTML = renderHeader(assessment, progress, prefs, uiState);
  els.sidebar.innerHTML = renderSidebarNav(assessment, progress, activeSection);

  if (inHeader) {
    if (activePref) {
      const selector = activeVal
        ? `[data-pref="${activePref}"][value="${activeVal}"]`
        : `[data-pref="${activePref}"]`;
      els.header.querySelector(selector)?.focus();
    } else if (activeId) {
      document.getElementById(activeId)?.focus();
    }
  }
}

function renderAll({ focusHeading = false, focusElementId = '' } = {}) {
  const assessment = getActiveAssessment();
  const progress = computeProgress(assessment);
  const activeSection = getActiveSection();

  els.header.innerHTML = renderHeader(assessment, progress, prefs, uiState);
  els.sidebar.innerHTML = renderSidebarNav(assessment, progress, activeSection);
  els.main.innerHTML = renderMainContent(assessment, progress, activeSection, store);

  if (focusElementId) {
    const target = document.getElementById(focusElementId);
    if (target) {
      if (!target.hasAttribute('tabindex') && !['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName)) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus();
      target.scrollIntoView({ block: 'start' });
      return;
    }
  }

  if (focusHeading) {
    const heading = document.getElementById('section-heading');
    if (heading) {
      heading.focus();
      heading.scrollIntoView({ block: 'start' });
    }
  }
}

/**
 * In-place DOM update for an area card after radio selection so focus stays intact for screen readers.
 */
function syncAreaCardUI(areaId) {
  const assessment = getActiveAssessment();
  const area = ALL_AREAS.find((a) => a.id === areaId);
  const card = document.getElementById(areaId);
  if (!area || !card) return;

  const entry = assessment.areas[areaId];
  const gap = computeAreaGap(entry);
  const hasCurrent = Boolean(entry.current);
  const hasTarget = Boolean(entry.target);
  const isComplete = (hasCurrent && hasTarget) || entry.current === 'na';

  // Update status pill
  const statusEl = document.getElementById(`status-${areaId}`);
  if (statusEl) {
    let statusText = 'Not yet started';
    let statusClass = 'pill-empty';
    if (entry.current === 'na') {
      statusText = 'Marked N/A';
      statusClass = 'pill-neutral';
    } else if (isComplete) {
      if (gap !== null && gap > 0) {
        statusText = `Answered · Gap +${gap} stage${gap === 1 ? '' : 's'}`;
        statusClass = 'pill-gap';
      } else if (gap === 0) {
        statusText = 'Answered · Target matches current';
        statusClass = 'pill-done';
      } else if (gap !== null && gap < 0) {
        statusText = `Answered · Target below current (${gap})`;
        statusClass = 'pill-warn';
      } else {
        statusText = 'Answered';
        statusClass = 'pill-done';
      }
    } else if (hasCurrent || hasTarget) {
      statusText = hasCurrent ? 'Needs target stage' : 'Needs current stage';
      statusClass = 'pill-partial';
    }
    statusEl.textContent = statusText;
    statusEl.className = `area-status-pill ${statusClass}`;
  }

  // Update stage option rows & tags
  for (const opt of STAGE_OPTIONS) {
    const curInput = document.getElementById(`${areaId}-cur-${opt.value}`);
    const row = curInput?.closest('.stage-option-row');
    if (row) {
      const isCur = entry.current === opt.value;
      const isTgt = entry.target === opt.value;
      row.classList.toggle('is-current-selected', isCur);
      row.classList.toggle('is-target-marked', isTgt);
      const markers = row.querySelector('.stage-markers');
      if (markers) {
        markers.innerHTML =
          (isCur ? '<span class="tag tag-current">Current</span>' : '') +
          (isTgt ? '<span class="tag tag-target">Target</span>' : '');
      }
    }
    const tgtInput = document.getElementById(`${areaId}-tgt-${opt.value}`);
    const pill = tgtInput?.closest('.pill-choice');
    if (pill) {
      pill.classList.toggle('is-selected', entry.target === opt.value);
    }
  }

  // Update target preview & gap feedback
  const fbEl = document.getElementById(`feedback-${areaId}`);
  if (fbEl) {
    const targetStatement = entry.target && area.stages[entry.target] ? area.stages[entry.target] : '';
    let html = '';
    if (targetStatement) {
      html += `<p class="target-preview"><strong>Selected target (${escapeHtml(formatStageLabel(entry.target))}):</strong> ${escapeHtml(targetStatement)}</p>`;
    }
    if (gap !== null && gap > 0) {
      html += `<p class="gap-callout gap-positive"><strong>Gap to close:</strong> +${gap} stage${gap === 1 ? '' : 's'} (from ${escapeHtml(formatStageLabel(entry.current))} to ${escapeHtml(formatStageLabel(entry.target))})</p>`;
    } else if (gap === 0) {
      html += `<p class="gap-callout gap-zero"><strong>Target matches current stage</strong> (${escapeHtml(formatStageLabel(entry.current))}).</p>`;
    } else if (gap !== null && gap < 0) {
      html += `<p class="gap-callout gap-warn" role="note"><strong>Note:</strong> Selected target stage (${escapeHtml(formatStageLabel(entry.target))}) is lower than current stage (${escapeHtml(formatStageLabel(entry.current))}). Leave as is if intentional, or adjust above.</p>`;
    } else if (entry.current === 'na') {
      html += `<p class="gap-callout">This area is marked <strong>N/A</strong>. Setting a target stage is optional.</p>`;
    }
    fbEl.innerHTML = html;
  }

  // Ensure Clear buttons appear when values are set
  const fieldsets = card.querySelectorAll('fieldset');
  const currentLegend = fieldsets[0]?.querySelector('legend');
  const targetLegend = fieldsets[1]?.querySelector('legend');
  if (currentLegend) {
    const existing = currentLegend.querySelector('.btn-clear');
    if (hasCurrent && !existing) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-clear';
      btn.dataset.action = 'clear-area-field';
      btn.dataset.areaId = areaId;
      btn.dataset.field = 'current';
      btn.setAttribute('aria-label', `Clear current stage for ${area.code}. ${area.title}`);
      btn.textContent = 'Clear';
      currentLegend.appendChild(btn);
    } else if (!hasCurrent && existing) {
      existing.remove();
    }
  }
  if (targetLegend) {
    const existing = targetLegend.querySelector('.btn-clear');
    if (hasTarget && !existing) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-clear';
      btn.dataset.action = 'clear-area-field';
      btn.dataset.areaId = areaId;
      btn.dataset.field = 'target';
      btn.setAttribute('aria-label', `Clear target stage for ${area.code}. ${area.title}`);
      btn.textContent = 'Clear';
      targetLegend.appendChild(btn);
    } else if (!hasTarget && existing) {
      existing.remove();
    }
  }

  // Update jump link state
  const jumpLink = els.main.querySelector(`.area-jump-nav a[href="#${areaId}"]`);
  if (jumpLink) {
    jumpLink.classList.toggle('is-done', isComplete);
    jumpLink.textContent = `${area.code}. ${area.title}${isComplete ? ' (answered)' : ''}`;
  }

  renderChromeOnly();
}

function syncAudienceCardUI(audId) {
  const assessment = getActiveAssessment();
  const aud = AUDIENCES.find((a) => a.id === audId);
  const card = document.getElementById(audId);
  if (!aud || !card) return;

  const entry = assessment.audiences[audId];
  const pillStatus = card.querySelector('.area-status-pill');
  if (pillStatus) {
    pillStatus.textContent = formatAudienceRating(entry.rating);
    pillStatus.className = `area-status-pill ${entry.rating ? 'pill-done' : 'pill-empty'}`;
  }

  card.querySelectorAll('input[type="radio"]').forEach((input) => {
    input.closest('.pill-choice')?.classList.toggle('is-selected', input.value === entry.rating);
  });

  const legend = card.querySelector('legend');
  if (legend) {
    const existing = legend.querySelector('.btn-clear');
    if (entry.rating && !existing) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-clear';
      btn.dataset.action = 'clear-audience-rating';
      btn.dataset.audienceId = audId;
      btn.setAttribute('aria-label', `Clear rating for ${aud.name}`);
      btn.textContent = 'Clear';
      legend.appendChild(btn);
    } else if (!entry.rating && existing) {
      existing.remove();
    }
  }

  const subcount = els.main.querySelector('.section-subcount');
  if (subcount) {
    const progress = computeProgress(assessment);
    subcount.innerHTML = `<strong>${progress.audiencesComplete} of ${progress.totalAudiences}</strong> audiences rated.`;
  }

  renderChromeOnly();
}

function triggerDownload(content, filename, mimeType) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function openPrintableReport(assessment) {
  const html = generateHtmlReport(assessment);
  const win = window.open('', '_blank');
  if (win && win.document) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try {
        win.print();
      } catch {
        // User can use the built-in Print button in the opened tab
      }
    }, 250);
    announce('Printable report opened in a new window.');
    return;
  }
  // Fallback if popup blocked: print via hidden iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.title = 'Printable assessment report';
  document.body.appendChild(iframe);
  iframe.contentDocument.open();
  iframe.contentDocument.write(html);
  iframe.contentDocument.close();
  iframe.contentWindow.focus();
  iframe.contentWindow.print();
  setTimeout(() => iframe.remove(), 3000);
  announce('Print dialog opened.');
}

function navigateTo(sectionId, { targetElementId = '' } = {}) {
  const assessment = getActiveAssessment();
  assessment.lastSection = sectionId;
  saveStore(store);

  if (targetElementId) {
    renderAll({ focusElementId: `heading-${targetElementId}` });
  } else {
    renderAll({ focusHeading: true });
  }
  const sec = NAV_SECTIONS.find((s) => s.id === sectionId);
  if (sec) {
    announce(`Opened section: ${sec.label}`);
  }
}

// Global click delegation
document.addEventListener('click', (event) => {
  // Allow clicking anywhere on a stage description row (when not selecting text) to choose that radio
  const stageRow = event.target.closest('.stage-option-row');
  if (stageRow && !event.target.closest('input, label, button, a')) {
    const selection = typeof window !== 'undefined' ? window.getSelection()?.toString() : '';
    if (!selection) {
      const radio = stageRow.querySelector('input[type="radio"]');
      if (radio) {
        radio.focus();
        if (!radio.checked) {
          radio.checked = true;
          radio.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      return;
    }
  }

  const btn = event.target.closest('[data-action]');
  if (!btn) return;

  const action = btn.dataset.action;
  const assessment = getActiveAssessment();

  if (action === 'navigate') {
    navigateTo(btn.dataset.section);
    return;
  }

  if (action === 'jump-area') {
    navigateTo(btn.dataset.section, { targetElementId: btn.dataset.target });
    return;
  }

  if (action === 'toggle-display-panel') {
    uiState.displayPanelOpen = !uiState.displayPanelOpen;
    renderChromeOnly();
    const toggleBtn = els.header.querySelector('[data-action="toggle-display-panel"]');
    toggleBtn?.focus();
    announce(
      uiState.displayPanelOpen
        ? 'Display and accessibility preferences opened.'
        : 'Display and accessibility preferences closed.'
    );
    return;
  }

  if (action === 'clear-area-field') {
    const areaId = btn.dataset.areaId;
    const field = btn.dataset.field;
    if (assessment.areas[areaId]) {
      assessment.areas[areaId][field] = '';
      touchAndPersist();
      const radioSelector = `input[data-area-id="${areaId}"][data-area-field="${field}"]`;
      document.querySelectorAll(radioSelector).forEach((el) => {
        el.checked = false;
      });
      syncAreaCardUI(areaId);
      const firstRadio = document.querySelector(radioSelector);
      firstRadio?.focus();
      announce(`Cleared ${field} stage.`);
    }
    return;
  }

  if (action === 'clear-audience-rating') {
    const audId = btn.dataset.audienceId;
    if (assessment.audiences[audId]) {
      assessment.audiences[audId].rating = '';
      touchAndPersist();
      const radioSelector = `input[data-audience-id="${audId}"][data-audience-field="rating"]`;
      document.querySelectorAll(radioSelector).forEach((el) => {
        el.checked = false;
      });
      syncAudienceCardUI(audId);
      document.querySelector(radioSelector)?.focus();
      announce('Cleared audience rating.');
    }
    return;
  }

  if (action === 'set-status') {
    const nextStatus = btn.dataset.status === 'completed' ? 'completed' : 'draft';
    assessment.status = nextStatus;
    assessment.completedAt = nextStatus === 'completed' ? new Date().toISOString() : null;
    touchAndPersist();
    renderAll({ focusHeading: true });
    announce(
      nextStatus === 'completed'
        ? 'Assessment marked as Completed. You can now export the final completed report.'
        : 'Assessment reopened as Draft.'
    );
    return;
  }

  if (action === 'download-json') {
    const filename = buildExportFilename(assessment, 'json');
    triggerDownload(serializeAssessmentJson(assessment), filename, 'application/json;charset=utf-8');
    announce(`Saved progress file ${filename}.`);
    return;
  }

  if (action === 'export-html') {
    const filename = buildExportFilename(assessment, 'html');
    triggerDownload(generateHtmlReport(assessment), filename, 'text/html;charset=utf-8');
    announce(`Downloaded accessible HTML report ${filename}.`);
    return;
  }

  if (action === 'export-docx') {
    const filename = buildExportFilename(assessment, 'docx');
    const bytes = generateDocxBytes(assessment);
    triggerDownload(
      bytes,
      filename,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    announce(`Downloaded Word document ${filename}.`);
    return;
  }

  if (action === 'export-md') {
    const filename = buildExportFilename(assessment, 'md');
    triggerDownload(generateMarkdownReport(assessment), filename, 'text/markdown;charset=utf-8');
    announce(`Downloaded Markdown report ${filename}.`);
    return;
  }

  if (action === 'print-report') {
    openPrintableReport(assessment);
    return;
  }

  if (action === 'trigger-import') {
    els.fileInput.value = '';
    els.fileInput.click();
    return;
  }

  if (action === 'new-assessment') {
    const fresh = createEmptyAssessment();
    store.items.unshift(fresh);
    store.activeId = fresh.id;
    saveStore(store);
    renderAll({ focusHeading: true });
    announce('Started a new blank assessment.');
    return;
  }

  if (action === 'duplicate-assessment') {
    const copy = parseAssessmentJson(serializeAssessmentJson(assessment));
    copy.id = createEmptyAssessment().id;
    copy.status = 'draft';
    copy.completedAt = null;
    copy.meta.unitName = assessment.meta.unitName
      ? `${assessment.meta.unitName} (Copy)`
      : 'Untitled Assessment (Copy)';
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    store.items.unshift(copy);
    store.activeId = copy.id;
    saveStore(store);
    renderAll({ focusHeading: true });
    announce(`Duplicated assessment as ${copy.meta.unitName}.`);
    return;
  }

  if (action === 'switch-assessment') {
    const id = btn.dataset.id;
    const found = store.items.find((i) => i.id === id);
    if (found) {
      store.activeId = found.id;
      saveStore(store);
      renderAll({ focusHeading: true });
      announce(`Switched to ${getAssessmentDisplayName(found)}.`);
    }
    return;
  }

  if (action === 'delete-assessment') {
    const id = btn.dataset.id;
    const target = store.items.find((i) => i.id === id);
    if (!target || store.items.length <= 1) return;
    uiState.pendingDeleteId = id;
    els.confirmTitle.textContent = 'Delete saved assessment?';
    els.confirmBody.textContent = `This will permanently remove "${getAssessmentDisplayName(target)}" from this browser. Download a .json backup first if you may need it later.`;
    if (typeof els.confirmDialog.showModal === 'function') {
      els.confirmDialog.showModal();
    } else {
      confirmDelete();
    }
  }
});

// Change delegation (radios, selects, preferences)
document.addEventListener('change', (event) => {
  const target = event.target;
  const assessment = getActiveAssessment();

  // Display preferences
  if (target.dataset.pref) {
    const key = target.dataset.pref;
    prefs[key] = target.type === 'checkbox' ? target.checked : target.value;
    saveDisplayPrefs(prefs);
    applyDisplayPrefs();
    renderChromeOnly();
    announce(`Updated display setting: ${key}.`);
    return;
  }

  // Metadata select or date
  if (target.dataset.meta) {
    assessment.meta[target.dataset.meta] = target.value;
    touchAndPersist();
    renderChromeOnly();
    return;
  }

  // Priority date
  if (target.dataset.priority) {
    assessment.priorities[target.dataset.priority] = target.value;
    touchAndPersist();
    renderChromeOnly();
    return;
  }

  // Area current/target radio
  if (target.dataset.areaId && (target.dataset.areaField === 'current' || target.dataset.areaField === 'target')) {
    const areaId = target.dataset.areaId;
    const field = target.dataset.areaField;
    assessment.areas[areaId][field] = target.value;
    touchAndPersist();
    syncAreaCardUI(areaId);
    const gap = computeAreaGap(assessment.areas[areaId]);
    const gapMsg =
      gap !== null && gap > 0
        ? ` Gap is plus ${gap} stage${gap === 1 ? '' : 's'}.`
        : gap !== null && gap < 0
          ? ' Note: target stage is lower than current stage.'
          : '';
    announce(
      `Saved ${field} stage as ${formatStageLabel(target.value)}.${gapMsg}`
    );
    return;
  }

  // Audience rating radio
  if (target.dataset.audienceId && target.dataset.audienceField === 'rating') {
    const audId = target.dataset.audienceId;
    assessment.audiences[audId].rating = target.value;
    touchAndPersist();
    syncAudienceCardUI(audId);
    announce(`Saved rating as ${formatAudienceRating(target.value)}.`);
  }
});

// Live text input delegation (no re-render of main content so caret never jumps)
let chromeUpdateTimer = null;
document.addEventListener('input', (event) => {
  const target = event.target;
  const assessment = getActiveAssessment();

  if (target.dataset.meta) {
    assessment.meta[target.dataset.meta] = target.value;
    touchAndPersist();
    clearTimeout(chromeUpdateTimer);
    chromeUpdateTimer = setTimeout(() => renderChromeOnly(), 350);
    return;
  }

  if (target.dataset.areaId && (target.dataset.areaField === 'notes' || target.dataset.areaField === 'wordingFeedback')) {
    assessment.areas[target.dataset.areaId][target.dataset.areaField] = target.value;
    touchAndPersist();
    return;
  }

  if (target.dataset.audienceId && target.dataset.audienceField === 'notes') {
    assessment.audiences[target.dataset.audienceId].notes = target.value;
    touchAndPersist();
    return;
  }

  if (target.dataset.priority) {
    assessment.priorities[target.dataset.priority] = target.value;
    touchAndPersist();
  }
});

// File import (.json)
els.fileInput?.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const imported = parseAssessmentJson(text);
    const existingIdx = store.items.findIndex((i) => i.id === imported.id);
    if (existingIdx >= 0) {
      store.items[existingIdx] = imported;
    } else {
      store.items.unshift(imported);
    }
    store.activeId = imported.id;
    saveStore(store);
    renderAll({ focusHeading: true });
    announce(`Loaded assessment "${getAssessmentDisplayName(imported)}" from ${file.name}.`);
  } catch (err) {
    announce(`Could not load file: ${err.message}`, 'assertive');
  }
});

function confirmDelete() {
  const id = uiState.pendingDeleteId;
  uiState.pendingDeleteId = null;
  if (!id || store.items.length <= 1) return;
  const target = store.items.find((i) => i.id === id);
  const removedName = target ? getAssessmentDisplayName(target) : 'assessment';
  store.items = store.items.filter((i) => i.id !== id);
  if (store.activeId === id) {
    store.activeId = store.items[0].id;
  }
  saveStore(store);
  renderAll({ focusHeading: true });
  announce(`Deleted "${removedName}".`);
}

els.confirmOk?.addEventListener('click', () => {
  els.confirmDialog.close();
  confirmDelete();
});

els.confirmCancel?.addEventListener('click', () => {
  uiState.pendingDeleteId = null;
  els.confirmDialog.close();
});

// Service Worker registration for offline PWA use (HTTP/HTTPS only)
if (
  typeof navigator !== 'undefined' &&
  'serviceWorker' in navigator &&
  (location.protocol === 'https:' || location.protocol === 'http:')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Service worker is optional; app continues normally without it.
    });
  });
}

// Initial boot
applyDisplayPrefs();
renderAll();
