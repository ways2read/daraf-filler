import {
  ALL_AREAS,
  AUDIENCES,
  AUDIENCES_INTRO,
  AUDIENCE_RATINGS,
  FRAMEWORK_META,
  GROUPS,
  NAV_SECTIONS,
  STAGE_OPTIONS,
  UNIT_TYPES,
} from '../data/framework.js';
import {
  computeAreaGap,
  computeProgress,
  escapeHtml,
  formatAudienceRating,
  formatStageLabel,
  getAssessmentDisplayName,
} from '../state/store.js';

function formatTime(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function formatDateShort(isoString) {
  if (!isoString) return '';
  return isoString.slice(0, 10);
}

function renderStageBar(current, target) {
  const curNum = Number(current);
  const tgtNum = Number(target);
  return `<div class="stage-bar" aria-hidden="true">
    ${[1, 2, 3, 4, 5]
      .map((n) => {
        const isCur = curNum === n;
        const isTgt = tgtNum === n;
        const inGap = curNum > 0 && tgtNum > curNum && n > curNum && n < tgtNum;
        let cls = 'stage-bar-cell';
        let label = String(n);
        if (isCur && isTgt) {
          cls += ' is-both';
          label = `${n} C/T`;
        } else if (isCur) {
          cls += ' is-current';
          label = `${n} Cur`;
        } else if (isTgt) {
          cls += ' is-target';
          label = `${n} Tgt`;
        } else if (inGap) {
          cls += ' is-gap';
        }
        return `<span class="${cls}">${label}</span>`;
      })
      .join('')}
  </div>`;
}

export function renderHeader(assessment, progress, prefs, uiState) {
  const displayName = getAssessmentDisplayName(assessment);
  const isCompleted = assessment.status === 'completed';
  const savedTime = formatTime(assessment.updatedAt);

  return `
    <div class="header-inner">
      <div class="header-brand">
        <p class="eyebrow">DAISY Regional Networks — Self-Assessment Tool</p>
        <h1 class="site-title">${escapeHtml(FRAMEWORK_META.title)}</h1>
        <div class="header-meta" aria-label="Current assessment status">
          <span class="meta-chip meta-name"><strong>Assessment:</strong> ${escapeHtml(displayName)}</span>
          <span class="status-badge ${isCompleted ? 'status-completed' : 'status-draft'}">
            ${isCompleted ? 'Completed' : 'Draft in progress'}
          </span>
          <span class="meta-chip" id="autosave-indicator">
            ${savedTime ? `Saved locally at ${escapeHtml(savedTime)}` : 'Auto-saves locally'}
          </span>
          <span class="meta-chip">${progress.percent}% answered (${progress.completedItems}/${progress.totalItems})</span>
        </div>
      </div>

      <div class="header-actions">
        <button
          type="button"
          class="btn btn-secondary"
          data-action="toggle-display-panel"
          aria-expanded="${uiState.displayPanelOpen ? 'true' : 'false'}"
          aria-controls="display-prefs-panel"
        >
          Display &amp; Accessibility
        </button>
        <button
          type="button"
          class="btn btn-secondary"
          data-action="download-json"
        >
          Save File (.json)
        </button>
        <button
          type="button"
          class="btn btn-primary"
          data-action="navigate"
          data-section="export"
        >
          ${isCompleted ? 'Export Completed Report' : 'Export Draft / Resume'}
        </button>
      </div>
    </div>

    <section
      id="display-prefs-panel"
      class="display-panel"
      aria-label="Display and accessibility preferences"
      ${uiState.displayPanelOpen ? '' : 'hidden'}
    >
      <div class="display-panel-grid">
        <fieldset class="pref-group">
          <legend>Color theme</legend>
          <div class="pref-options">
            ${[
              { value: 'auto', label: 'System default' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'high-contrast', label: 'High contrast' },
            ]
              .map(
                (opt) => `
                <label class="pill-choice ${prefs.theme === opt.value ? 'is-selected' : ''}">
                  <input type="radio" name="pref-theme" value="${opt.value}" data-pref="theme" ${prefs.theme === opt.value ? 'checked' : ''}>
                  <span>${opt.label}</span>
                </label>`
              )
              .join('')}
          </div>
        </fieldset>

        <fieldset class="pref-group">
          <legend>Text size</legend>
          <div class="pref-options">
            ${[
              { value: 'normal', label: 'Standard' },
              { value: 'large', label: 'Large' },
              { value: 'xlarge', label: 'Extra large' },
            ]
              .map(
                (opt) => `
                <label class="pill-choice ${prefs.fontSize === opt.value ? 'is-selected' : ''}">
                  <input type="radio" name="pref-fontSize" value="${opt.value}" data-pref="fontSize" ${prefs.fontSize === opt.value ? 'checked' : ''}>
                  <span>${opt.label}</span>
                </label>`
              )
              .join('')}
          </div>
        </fieldset>

        <div class="pref-group">
          <span class="pref-label-heading">Reading comfort</span>
          <label class="checkbox-choice">
            <input type="checkbox" data-pref="readingSpacing" ${prefs.readingSpacing ? 'checked' : ''}>
            <span>Wider letter &amp; line spacing</span>
          </label>
        </div>
      </div>
    </section>
  `;
}

export function renderSidebarNav(assessment, progress, activeSection) {
  const groupCountMap = Object.fromEntries(
    progress.groupProgress.map((gp) => [gp.groupId, `${gp.done}/${gp.total}`])
  );

  return `
    <div class="nav-progress" aria-label="Overall progress">
      <div class="nav-progress-header">
        <span class="nav-progress-title">Overall Progress</span>
        <span class="nav-progress-pct">${progress.percent}%</span>
      </div>
      <div
        class="progress-track"
        role="progressbar"
        aria-label="Assessment completion"
        aria-valuemin="0"
        aria-valuemax="${progress.totalItems}"
        aria-valuenow="${progress.completedItems}"
        aria-valuetext="${progress.completedItems} of ${progress.totalItems} items answered (${progress.percent}%)"
      >
        <div class="progress-fill" style="width: ${progress.percent}%"></div>
      </div>
      <p class="nav-progress-sub">
        ${progress.areasComplete}/${progress.totalAreas} core areas · ${progress.audiencesComplete}/${progress.totalAudiences} audiences
      </p>
    </div>

    <ul class="nav-list">
      ${NAV_SECTIONS.map((sec) => {
        const isCurrent = sec.id === activeSection;
        let badge = '';
        if (sec.id === 'setup') {
          badge = progress.hasUnitName ? 'Named' : 'Needed';
        } else if (sec.kind === 'group') {
          badge = groupCountMap[sec.id] || '';
        } else if (sec.id === 'audiences') {
          badge = `${progress.audiencesComplete}/${progress.totalAudiences}`;
        } else if (sec.id === 'profile' && progress.priorityGaps.length > 0) {
          badge = `${progress.priorityGaps.length} gaps`;
        }
        return `
          <li>
            <button
              type="button"
              class="nav-btn ${isCurrent ? 'is-active' : ''}"
              data-action="navigate"
              data-section="${escapeHtml(sec.id)}"
              ${isCurrent ? 'aria-current="page"' : ''}
            >
              <span class="nav-btn-label">${escapeHtml(sec.label)}</span>
              ${badge ? `<span class="nav-btn-badge">${escapeHtml(badge)}</span>` : ''}
            </button>
          </li>`;
      }).join('')}
    </ul>
  `;
}

function renderSectionPager(activeSection) {
  const idx = NAV_SECTIONS.findIndex((s) => s.id === activeSection);
  const prev = idx > 0 ? NAV_SECTIONS[idx - 1] : null;
  const next = idx >= 0 && idx < NAV_SECTIONS.length - 1 ? NAV_SECTIONS[idx + 1] : null;

  return `
    <nav class="section-pager" aria-label="Step navigation">
      <div>
        ${
          prev
            ? `<button type="button" class="btn btn-secondary" data-action="navigate" data-section="${escapeHtml(prev.id)}">
                &larr; Previous: ${escapeHtml(prev.shortLabel)}
              </button>`
            : ''
        }
      </div>
      <div>
        ${
          next
            ? `<button type="button" class="btn btn-primary" data-action="navigate" data-section="${escapeHtml(next.id)}">
                Next: ${escapeHtml(next.shortLabel)} &rarr;
              </button>`
            : ''
        }
      </div>
    </nav>
  `;
}

function renderSetupSection(assessment, progress, store) {
  return `
    <section aria-labelledby="section-heading">
      <h2 id="section-heading" tabindex="-1">Setup &amp; Context</h2>
      <p class="section-intro">
        ${escapeHtml(FRAMEWORK_META.intro)}
      </p>

      <div class="callout callout-info">
        <h3 class="callout-title">How this tool works (and how to return later)</h3>
        <ul class="compact-list">
          <li><strong>Automatic saving:</strong> Every change saves immediately in this browser. You can close this page and return later to continue right where you left off.</li>
          <li><strong>Works offline:</strong> Once loaded, this tool works without an internet connection, and you can download a <strong>Save File (.json)</strong> anytime to move your work between devices or share with colleagues.</li>
          <li><strong>Profile, not a score:</strong> For each of the 16 core areas (17 rows including 7a and 7b), agree a <strong>Current stage</strong> and a <strong>Target stage</strong> (typically 3 years from now).</li>
        </ul>
      </div>

      ${
        store.items.length > 1
          ? `<div class="callout">
              <p>You have <strong>${store.items.length}</strong> saved assessments in this browser. <button type="button" class="btn-link" data-action="navigate" data-section="export">Switch or manage saved assessments</button>.</p>
            </div>`
          : ''
      }

      <div class="card form-card">
        <h3>Assessment Details</h3>

        <div class="form-grid">
          <div class="field field-wide">
            <label for="meta-unitName">Country, region, or language community <span class="req-hint">(required for completion)</span></label>
            <input
              type="text"
              id="meta-unitName"
              data-meta="unitName"
              value="${escapeHtml(assessment.meta.unitName)}"
              placeholder="For example: Kenya, State of Kerala, or Swahili language community"
              autocomplete="country-name"
            >
          </div>

          <div class="field">
            <label for="meta-unitType">Unit of assessment</label>
            <select id="meta-unitType" data-meta="unitType">
              ${UNIT_TYPES.map(
                (u) =>
                  `<option value="${u.value}" ${assessment.meta.unitType === u.value ? 'selected' : ''}>${escapeHtml(u.label)}</option>`
              ).join('')}
            </select>
          </div>

          <div class="field">
            <label for="meta-assessmentDate">Assessment date</label>
            <input
              type="date"
              id="meta-assessmentDate"
              data-meta="assessmentDate"
              value="${escapeHtml(assessment.meta.assessmentDate)}"
            >
          </div>

          <div class="field">
            <label for="meta-targetHorizon">Target stage horizon</label>
            <input
              type="text"
              id="meta-targetHorizon"
              data-meta="targetHorizon"
              value="${escapeHtml(assessment.meta.targetHorizon)}"
              placeholder="3 years"
            >
            <p class="field-hint">The framework defaults to three years from now.</p>
          </div>

          <div class="field">
            <label for="meta-facilitator">Facilitator or contact person (optional)</label>
            <input
              type="text"
              id="meta-facilitator"
              data-meta="facilitator"
              value="${escapeHtml(assessment.meta.facilitator)}"
              placeholder="Name, organization, or email"
            >
          </div>

          <div class="field field-wide">
            <label for="meta-participants">Participating group members and organizations</label>
            <textarea
              id="meta-participants"
              rows="3"
              data-meta="participants"
              placeholder="List participating disabled people's organizations, print-disabled readers, authorized entities, libraries, producers, education ministry, publishers, and funders."
            >${escapeHtml(assessment.meta.participants)}</textarea>
          </div>

          <div class="field field-wide">
            <label for="meta-contextNotes">Background or workshop context notes (optional)</label>
            <textarea
              id="meta-contextNotes"
              rows="3"
              data-meta="contextNotes"
              placeholder="Any scope notes, languages covered, or workshop context."
            >${escapeHtml(assessment.meta.contextNotes)}</textarea>
          </div>
        </div>
      </div>

      <div class="quick-resume-bar">
        <div>
          <strong>Need to continue a previous file?</strong>
          <span>Load a previously exported <code>.json</code> save file from your device.</span>
        </div>
        <button type="button" class="btn btn-secondary" data-action="trigger-import">
          Resume from Save File (.json)
        </button>
      </div>

      ${renderSectionPager('setup')}
    </section>
  `;
}

function renderAreaCard(area, entry, targetHorizon) {
  const gap = computeAreaGap(entry);
  const hasCurrent = Boolean(entry.current);
  const hasTarget = Boolean(entry.target);
  const isComplete = (hasCurrent && hasTarget) || entry.current === 'na';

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

  const targetStatement = entry.target && area.stages[entry.target] ? area.stages[entry.target] : '';

  return `
    <article class="card area-card" id="${escapeHtml(area.id)}" aria-labelledby="heading-${escapeHtml(area.id)}">
      <div class="area-card-header">
        <h3 id="heading-${escapeHtml(area.id)}">${escapeHtml(area.code)}. ${escapeHtml(area.title)}</h3>
        <span class="area-status-pill ${statusClass}" id="status-${escapeHtml(area.id)}">${escapeHtml(statusText)}</span>
      </div>

      <fieldset class="stage-fieldset">
        <legend class="fieldset-legend">
          <span>Current stage — ${escapeHtml(area.code)}. ${escapeHtml(area.title)}</span>
          ${
            hasCurrent
              ? `<button type="button" class="btn-clear" data-action="clear-area-field" data-area-id="${escapeHtml(area.id)}" data-field="current" aria-label="Clear current stage for ${escapeHtml(area.code)}. ${escapeHtml(area.title)}">Clear</button>`
              : ''
          }
        </legend>

        <div class="stage-options-list">
          ${STAGE_OPTIONS.map((opt) => {
            const isChecked = entry.current === opt.value;
            const isTarget = entry.target === opt.value;
            const desc = area.stages[opt.value] || '';
            const descId = `${area.id}-desc-${opt.value}`;
            const inputId = `${area.id}-cur-${opt.value}`;
            return `
              <div class="stage-option-row ${isChecked ? 'is-current-selected' : ''} ${isTarget ? 'is-target-marked' : ''} ${!desc ? 'is-meta-option' : ''}">
                <div class="stage-option-top">
                  <input
                    type="radio"
                    id="${escapeHtml(inputId)}"
                    name="${escapeHtml(area.id)}-current"
                    value="${escapeHtml(opt.value)}"
                    data-area-id="${escapeHtml(area.id)}"
                    data-area-field="current"
                    ${desc ? `aria-describedby="${escapeHtml(descId)}"` : ''}
                    ${isChecked ? 'checked' : ''}
                  >
                  <label for="${escapeHtml(inputId)}" class="stage-option-label">
                    <span class="stage-option-title">${escapeHtml(opt.shortLabel)}</span>
                    <span class="stage-markers">
                      ${isChecked ? '<span class="tag tag-current">Current</span>' : ''}
                      ${isTarget ? '<span class="tag tag-target">Target</span>' : ''}
                    </span>
                  </label>
                </div>
                ${desc ? `<p id="${escapeHtml(descId)}" class="stage-option-desc">${escapeHtml(desc)}</p>` : ''}
              </div>`;
          }).join('')}
        </div>
      </fieldset>

      <fieldset class="target-fieldset">
        <legend class="fieldset-legend">
          <span>Target stage (${escapeHtml(targetHorizon || '3 years')} from now) — ${escapeHtml(area.code)}. ${escapeHtml(area.title)}</span>
          ${
            hasTarget
              ? `<button type="button" class="btn-clear" data-action="clear-area-field" data-area-id="${escapeHtml(area.id)}" data-field="target" aria-label="Clear target stage for ${escapeHtml(area.code)}. ${escapeHtml(area.title)}">Clear</button>`
              : ''
          }
        </legend>
        <p class="field-hint">
          Select the stage the group aims to reach in ${escapeHtml(targetHorizon || '3 years')}. Each numbered option corresponds to the matching stage statement listed above.
        </p>

        <div class="target-pills">
          ${STAGE_OPTIONS.map((opt) => {
            const isChecked = entry.target === opt.value;
            const desc = area.stages[opt.value] || '';
            const descId = `${area.id}-desc-${opt.value}`;
            const inputId = `${area.id}-tgt-${opt.value}`;
            return `
              <label class="pill-choice target-pill ${isChecked ? 'is-selected' : ''}" for="${escapeHtml(inputId)}">
                <input
                  type="radio"
                  id="${escapeHtml(inputId)}"
                  name="${escapeHtml(area.id)}-target"
                  value="${escapeHtml(opt.value)}"
                  data-area-id="${escapeHtml(area.id)}"
                  data-area-field="target"
                  ${desc ? `aria-describedby="${escapeHtml(descId)}"` : ''}
                  ${isChecked ? 'checked' : ''}
                >
                <span>${escapeHtml(opt.shortLabel)}</span>
              </label>`;
          }).join('')}
        </div>

        <div class="target-feedback" id="feedback-${escapeHtml(area.id)}">
          ${
            targetStatement
              ? `<p class="target-preview"><strong>Selected target (${escapeHtml(formatStageLabel(entry.target))}):</strong> ${escapeHtml(targetStatement)}</p>`
              : ''
          }
          ${
            gap !== null && gap > 0
              ? `<p class="gap-callout gap-positive"><strong>Gap to close:</strong> +${gap} stage${gap === 1 ? '' : 's'} (from ${escapeHtml(formatStageLabel(entry.current))} to ${escapeHtml(formatStageLabel(entry.target))})</p>`
              : gap === 0
                ? `<p class="gap-callout gap-zero"><strong>Target matches current stage</strong> (${escapeHtml(formatStageLabel(entry.current))}).</p>`
                : gap !== null && gap < 0
                  ? `<p class="gap-callout gap-warn" role="note"><strong>Note:</strong> Selected target stage (${escapeHtml(formatStageLabel(entry.target))}) is lower than current stage (${escapeHtml(formatStageLabel(entry.current))}). Leave as is if intentional, or adjust above.</p>`
                  : entry.current === 'na'
                    ? `<p class="gap-callout">This area is marked <strong>N/A</strong>. Setting a target stage is optional.</p>`
                    : ''
          }
        </div>
      </fieldset>

      <div class="area-notes-block">
        <div class="field">
          <label for="${escapeHtml(area.id)}-notes">Evidence and discussion notes for ${escapeHtml(area.code)}. ${escapeHtml(area.title)} (optional)</label>
          <textarea
            id="${escapeHtml(area.id)}-notes"
            rows="2"
            data-area-id="${escapeHtml(area.id)}"
            data-area-field="notes"
            placeholder="Record supporting evidence, key challenges, or reasons behind the group's consensus..."
          >${escapeHtml(entry.notes)}</textarea>
        </div>

        <details class="wording-details" ${entry.wordingFeedback.trim() ? 'open' : ''}>
          <summary>
            Draft framework wording feedback (optional)${entry.wordingFeedback.trim() ? ' — note added' : ''}
          </summary>
          <div class="field wording-field">
            <label for="${escapeHtml(area.id)}-wording">Suggested rewording of stage statements for ${escapeHtml(area.code)}. ${escapeHtml(area.title)}</label>
            <textarea
              id="${escapeHtml(area.id)}-wording"
              rows="2"
              data-area-id="${escapeHtml(area.id)}"
              data-area-field="wordingFeedback"
              placeholder="If the group thinks any draft statement above should be reworded or clarified, note it here."
            >${escapeHtml(entry.wordingFeedback)}</textarea>
          </div>
        </details>
      </div>
    </article>
  `;
}

function renderGroupSection(group, assessment, progress) {
  const gp = progress.groupProgress.find((g) => g.groupId === group.id);
  const targetHorizon = assessment.meta.targetHorizon || '3 years';

  return `
    <section aria-labelledby="section-heading">
      <div class="section-header-row">
        <div>
          <h2 id="section-heading" tabindex="-1">${escapeHtml(group.fullTitle)}</h2>
          <p class="section-intro">
            ${gp ? `${gp.done} of ${gp.total} areas in this group answered.` : ''}
            Select the <strong>Current stage</strong> and <strong>Target stage (${escapeHtml(targetHorizon)})</strong> for each area below.
          </p>
        </div>
      </div>

      <nav class="area-jump-nav" aria-label="Areas in ${escapeHtml(group.fullTitle)}">
        <span class="jump-label">Jump to area:</span>
        <ul>
          ${group.areas
            .map((area) => {
              const e = assessment.areas[area.id];
              const done = e && ((e.current && e.target) || e.current === 'na');
              return `<li><a href="#${escapeHtml(area.id)}" class="jump-link ${done ? 'is-done' : ''}">${escapeHtml(area.code)}. ${escapeHtml(area.title)}${done ? ' (answered)' : ''}</a></li>`;
            })
            .join('')}
        </ul>
      </nav>

      ${group.areas
        .map((area) => renderAreaCard(area, assessment.areas[area.id], targetHorizon))
        .join('')}

      ${renderSectionPager(group.id)}
    </section>
  `;
}

function renderAudiencesSection(assessment, progress) {
  return `
    <section aria-labelledby="section-heading">
      <h2 id="section-heading" tabindex="-1">Audiences Served</h2>
      <p class="section-intro">${escapeHtml(AUDIENCES_INTRO)}</p>
      <p class="section-subcount"><strong>${progress.audiencesComplete} of ${progress.totalAudiences}</strong> audiences rated.</p>

      <div class="audiences-list">
        ${AUDIENCES.map((aud) => {
          const entry = assessment.audiences[aud.id] || { rating: '', notes: '' };
          return `
            <article class="card audience-card" id="${escapeHtml(aud.id)}" aria-labelledby="heading-${escapeHtml(aud.id)}">
              <div class="area-card-header">
                <h3 id="heading-${escapeHtml(aud.id)}">${escapeHtml(aud.name)}</h3>
                <span class="area-status-pill ${entry.rating ? 'pill-done' : 'pill-empty'}">
                  ${escapeHtml(formatAudienceRating(entry.rating))}
                </span>
              </div>

              <fieldset class="target-fieldset">
                <legend class="fieldset-legend">
                  <span>How well served: ${escapeHtml(aud.name)}</span>
                  ${
                    entry.rating
                      ? `<button type="button" class="btn-clear" data-action="clear-audience-rating" data-audience-id="${escapeHtml(aud.id)}" aria-label="Clear rating for ${escapeHtml(aud.name)}">Clear</button>`
                      : ''
                  }
                </legend>
                <div class="target-pills">
                  ${AUDIENCE_RATINGS.map((r) => {
                    const checked = entry.rating === r.value;
                    const inputId = `${aud.id}-rate-${r.value}`;
                    return `
                      <label class="pill-choice ${checked ? 'is-selected' : ''}" for="${escapeHtml(inputId)}">
                        <input
                          type="radio"
                          id="${escapeHtml(inputId)}"
                          name="${escapeHtml(aud.id)}-rating"
                          value="${escapeHtml(r.value)}"
                          data-audience-id="${escapeHtml(aud.id)}"
                          data-audience-field="rating"
                          ${checked ? 'checked' : ''}
                        >
                        <span>${escapeHtml(r.label)}</span>
                      </label>`;
                  }).join('')}
                </div>
              </fieldset>

              <div class="field">
                <label for="${escapeHtml(aud.id)}-notes">Notes for ${escapeHtml(aud.name)} (optional)</label>
                <textarea
                  id="${escapeHtml(aud.id)}-notes"
                  rows="2"
                  data-audience-id="${escapeHtml(aud.id)}"
                  data-audience-field="notes"
                  placeholder="Describe access gaps, available formats, or priorities for this audience..."
                >${escapeHtml(entry.notes)}</textarea>
              </div>
            </article>`;
        }).join('')}
      </div>

      ${renderSectionPager('audiences')}
    </section>
  `;
}

function renderProfileSection(assessment, progress) {
  const isCompleted = assessment.status === 'completed';

  return `
    <section aria-labelledby="section-heading">
      <h2 id="section-heading" tabindex="-1">Profile, Gaps &amp; Priorities</h2>

      <div class="callout callout-info">
        <strong>A profile, not a score:</strong> There is no overall total and no ranking between countries. Use the gaps between current and target stages—and the audiences left out—to agree what to prioritize next.
      </div>

      <div class="card readiness-card">
        <h3>Completion Checklist</h3>
        <ul class="checklist">
          <li class="${progress.hasUnitName ? 'check-ok' : 'check-todo'}">
            <span>${progress.hasUnitName ? 'Done:' : 'Missing:'} Country, region, or language community named (${escapeHtml(getAssessmentDisplayName(assessment))})</span>
            ${!progress.hasUnitName ? '<button type="button" class="btn-link" data-action="navigate" data-section="setup">Add name in Setup</button>' : ''}
          </li>
          <li class="${progress.areasComplete === progress.totalAreas ? 'check-ok' : 'check-todo'}">
            <span>${progress.areasComplete === progress.totalAreas ? 'Done:' : 'In progress:'} ${progress.areasComplete} of ${progress.totalAreas} core areas answered</span>
          </li>
          <li class="${progress.audiencesComplete === progress.totalAudiences ? 'check-ok' : 'check-todo'}">
            <span>${progress.audiencesComplete === progress.totalAudiences ? 'Done:' : 'In progress:'} ${progress.audiencesComplete} of ${progress.totalAudiences} audiences rated</span>
            ${progress.audiencesComplete < progress.totalAudiences ? '<button type="button" class="btn-link" data-action="navigate" data-section="audiences">Review Audiences</button>' : ''}
          </li>
        </ul>

        ${
          progress.incompleteAreas.length > 0
            ? `<details class="pending-details" open>
                <summary>Jump to ${progress.incompleteAreas.length} unanswered or partial core area${progress.incompleteAreas.length === 1 ? '' : 's'}</summary>
                <ul class="pending-list">
                  ${progress.incompleteAreas
                    .map(
                      ({ area, missing }) => `
                      <li>
                        <span><strong>${escapeHtml(area.code)}. ${escapeHtml(area.title)}</strong> (${escapeHtml(area.groupFullTitle)}) — missing ${escapeHtml(missing)}</span>
                        <button type="button" class="btn-link" data-action="jump-area" data-section="${escapeHtml(area.groupId)}" data-target="${escapeHtml(area.id)}">
                          Go to area ${escapeHtml(area.code)}
                        </button>
                      </li>`
                    )
                    .join('')}
                </ul>
              </details>`
            : ''
        }

        <div class="completion-actions">
          ${
            isCompleted
              ? `<div class="status-banner status-completed" role="status">
                  This assessment is marked <strong>Completed</strong>${assessment.completedAt ? ` (${escapeHtml(formatDateShort(assessment.completedAt))})` : ''}. You can export the final completed report now or reopen it as a draft.
                </div>
                <div class="btn-row">
                  <button type="button" class="btn btn-primary" data-action="navigate" data-section="export">Go to Export Completed Report</button>
                  <button type="button" class="btn btn-secondary" data-action="set-status" data-status="draft">Reopen as Draft</button>
                </div>`
              : `<div class="btn-row">
                  <button type="button" class="btn btn-primary" data-action="set-status" data-status="completed">
                    ${progress.readyToComplete ? 'Mark Assessment as Completed' : 'Mark as Completed Anyway'}
                  </button>
                  <button type="button" class="btn btn-secondary" data-action="navigate" data-section="export">
                    Export Draft for Review
                  </button>
                </div>
                ${
                  !progress.readyToComplete
                    ? '<p class="field-hint">Tip: You can export a draft for offline review at any time, or finish the remaining items above before marking as Completed.</p>'
                    : '<p class="field-hint">All core areas and audiences are answered. When the group agrees on the profile and priorities, mark it as Completed.</p>'
                }`
          }
        </div>
      </div>

      <div class="card">
        <h3>Priority Gaps (Largest Gaps First)</h3>
        ${
          progress.priorityGaps.length > 0
            ? `<div class="table-wrap">
                <table class="data-table">
                  <caption>Core areas where the target stage is higher than the current stage</caption>
                  <thead>
                    <tr>
                      <th scope="col">Area</th>
                      <th scope="col">Current</th>
                      <th scope="col">Target</th>
                      <th scope="col">Gap</th>
                      <th scope="col">Profile (1–5)</th>
                      <th scope="col">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${progress.priorityGaps
                      .map(
                        (g) => `
                        <tr>
                          <th scope="row">${escapeHtml(g.area.code)}. ${escapeHtml(g.area.title)}</th>
                          <td>${escapeHtml(formatStageLabel(String(g.current)))}</td>
                          <td>${escapeHtml(formatStageLabel(String(g.target)))}</td>
                          <td><strong>+${g.gap}</strong></td>
                          <td>${renderStageBar(g.current, g.target)}</td>
                          <td>
                            <button type="button" class="btn-link" data-action="jump-area" data-section="${escapeHtml(g.area.groupId)}" data-target="${escapeHtml(g.area.id)}" aria-label="Edit ${escapeHtml(g.area.code)}. ${escapeHtml(g.area.title)}">
                              Edit
                            </button>
                          </td>
                        </tr>`
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : '<p>No positive numeric gaps between current and target stages yet. Complete areas in Groups A–E to populate the priority gaps view.</p>'
        }
      </div>

      ${
        progress.underservedAudiences.length > 0 || progress.dontKnowAreas.length > 0
          ? `<div class="summary-two-col">
              ${
                progress.underservedAudiences.length > 0
                  ? `<div class="card">
                      <h3>Underserved Audiences</h3>
                      <ul class="compact-list">
                        ${progress.underservedAudiences
                          .map(
                            ({ audience, entry }) =>
                              `<li><strong>${escapeHtml(audience.name)}:</strong> ${escapeHtml(formatAudienceRating(entry.rating))}${entry.notes ? ` — ${escapeHtml(entry.notes)}` : ''}</li>`
                          )
                          .join('')}
                      </ul>
                    </div>`
                  : ''
              }
              ${
                progress.dontKnowAreas.length > 0
                  ? `<div class="card">
                      <h3>Marked &ldquo;Don&apos;t know&rdquo; (Needs Evidence)</h3>
                      <ul class="compact-list">
                        ${progress.dontKnowAreas
                          .map(
                            ({ area, entry }) =>
                              `<li><strong>${escapeHtml(area.code)}. ${escapeHtml(area.title)}:</strong> Current ${escapeHtml(formatStageLabel(entry.current))}, Target ${escapeHtml(formatStageLabel(entry.target))}</li>`
                          )
                          .join('')}
                      </ul>
                    </div>`
                  : ''
              }
            </div>`
          : ''
      }

      <div class="card">
        <h3>Full Profile Across All 16 Core Areas</h3>
        <div class="table-wrap">
          <table class="data-table">
            <caption>Complete overview of current stage, target stage, and gap for every area</caption>
            <thead>
              <tr>
                <th scope="col">Group</th>
                <th scope="col">Area</th>
                <th scope="col">Current Stage</th>
                <th scope="col">Target Stage</th>
                <th scope="col">Gap</th>
                <th scope="col">Edit</th>
              </tr>
            </thead>
            <tbody>
              ${ALL_AREAS.map((area) => {
                const entry = assessment.areas[area.id];
                const gap = computeAreaGap(entry);
                const gapLabel = gap === null ? '—' : gap > 0 ? `+${gap}` : String(gap);
                return `
                  <tr>
                    <td>${escapeHtml(area.groupLetter)}</td>
                    <th scope="row">${escapeHtml(area.code)}. ${escapeHtml(area.title)}</th>
                    <td>${escapeHtml(formatStageLabel(entry.current))}</td>
                    <td>${escapeHtml(formatStageLabel(entry.target))}</td>
                    <td>${escapeHtml(gapLabel)}</td>
                    <td>
                      <button type="button" class="btn-link" data-action="jump-area" data-section="${escapeHtml(area.groupId)}" data-target="${escapeHtml(area.id)}" aria-label="Edit ${escapeHtml(area.code)}. ${escapeHtml(area.title)}">
                        Edit
                      </button>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card form-card">
        <h3>Agreed Priorities &amp; Next Steps</h3>
        <div class="form-grid">
          <div class="field field-wide">
            <label for="prio-summary">Priority discussion summary</label>
            <textarea
              id="prio-summary"
              rows="4"
              data-priority="summary"
              placeholder="Summarize the top 3 to 5 priorities agreed by the group based on the profile gaps and underserved audiences..."
            >${escapeHtml(assessment.priorities.summary)}</textarea>
          </div>
          <div class="field field-wide">
            <label for="prio-actions">Agreed next actions, lead organizations, and milestones</label>
            <textarea
              id="prio-actions"
              rows="4"
              data-priority="topActions"
              placeholder="Who will take which next steps, and what evidence needs to be gathered for any 'Don't know' areas?"
            >${escapeHtml(assessment.priorities.topActions)}</textarea>
          </div>
          <div class="field">
            <label for="prio-reviewDate">Planned follow-up review date (optional)</label>
            <input
              type="date"
              id="prio-reviewDate"
              data-priority="nextReviewDate"
              value="${escapeHtml(assessment.priorities.nextReviewDate)}"
            >
          </div>
        </div>
      </div>

      ${renderSectionPager('profile')}
    </section>
  `;
}

function renderExportSection(assessment, progress, store) {
  const isCompleted = assessment.status === 'completed';

  return `
    <section aria-labelledby="section-heading">
      <h2 id="section-heading" tabindex="-1">Save, Resume &amp; Export</h2>

      <div class="status-banner ${isCompleted ? 'status-completed' : 'status-draft'}" role="note">
        ${
          isCompleted
            ? `<strong>Current status: Completed</strong> (${progress.areasComplete}/${progress.totalAreas} core areas, ${progress.audiencesComplete}/${progress.totalAudiences} audiences). Exports below will be generated as a <strong>Completed Profile Report</strong>.`
            : `<strong>Current status: Draft in progress</strong> (${progress.areasComplete}/${progress.totalAreas} core areas, ${progress.audiencesComplete}/${progress.totalAudiences} audiences answered). Exports below will be clearly marked as a <strong>Draft for Offline Review</strong> and include a checklist of pending items.`
        }
      </div>

      <div class="card">
        <h3>1. Export Offline Review Document (${isCompleted ? 'Completed' : 'Draft'})</h3>
        <p>
          Download a convenient, offline-readable version of this ${isCompleted ? 'completed' : 'draft'} framework to review with stakeholders, print, or read with assistive technology. All exports are generated directly on your device—no internet connection required.
        </p>

        <div class="export-grid">
          <div class="export-option">
            <h4>Accessible HTML Report (.html)</h4>
            <p>Best for screen readers, braille displays, and offline reading in any browser. Includes Table of Contents, semantic tables, and Print/PDF button.</p>
            <button type="button" class="btn btn-primary" data-action="export-html">
              Download ${isCompleted ? 'Completed' : 'Draft'} HTML Report
            </button>
          </div>

          <div class="export-option">
            <h4>Microsoft Word Document (.docx)</h4>
            <p>Genuine accessible Word document with heading styles and structured tables. Ideal for workshop circulation, Track Changes, and institutional sharing.</p>
            <button type="button" class="btn btn-primary" data-action="export-docx">
              Download ${isCompleted ? 'Completed' : 'Draft'} Word (.docx)
            </button>
          </div>

          <div class="export-option">
            <h4>Plain Text / Markdown (.md)</h4>
            <p>Lightweight structured text for email summaries, braille notetakers, or collaborative documentation.</p>
            <button type="button" class="btn btn-secondary" data-action="export-md">
              Download Markdown (.md)
            </button>
          </div>

          <div class="export-option">
            <h4>Print or Save as PDF</h4>
            <p>Opens a clean print-formatted view of the current report so you can print on paper or save a PDF directly from your browser.</p>
            <button type="button" class="btn btn-secondary" data-action="print-report">
              Open Printable Report
            </button>
          </div>
        </div>

        <div class="status-switch-row">
          ${
            isCompleted
              ? '<button type="button" class="btn btn-secondary" data-action="set-status" data-status="draft">Switch back to Draft status</button>'
              : `<button type="button" class="btn btn-secondary" data-action="set-status" data-status="completed">Mark assessment as Completed</button>
                 <button type="button" class="btn-link" data-action="navigate" data-section="profile">Review completion checklist</button>`
          }
        </div>
      </div>

      <div class="card">
        <h3>2. Save Progress to Return Later or Share Between Devices</h3>
        <p>
          Your work saves automatically in this browser so you can close the tab and continue later. To back up your work, move to another computer, or pass a draft to a colleague to continue editing, save a portable <strong>.json</strong> file.
        </p>

        <div class="btn-row">
          <button type="button" class="btn btn-primary" data-action="download-json">
            Download Save File (.json)
          </button>
          <button type="button" class="btn btn-secondary" data-action="trigger-import">
            Resume / Import from Save File (.json)
          </button>
        </div>
      </div>

      <div class="card">
        <h3>3. Saved Assessments in This Browser (${store.items.length})</h3>
        <p>You can keep multiple country, regional, or workshop draft assessments locally in this browser.</p>

        <div class="btn-row" style="margin-bottom: 1rem;">
          <button type="button" class="btn btn-secondary" data-action="new-assessment">
            Start New Blank Assessment
          </button>
          <button type="button" class="btn btn-secondary" data-action="duplicate-assessment">
            Duplicate Current Assessment
          </button>
        </div>

        <ul class="saved-list">
          ${store.items
            .map((item) => {
              const p = computeProgress(item);
              const isActive = item.id === assessment.id;
              return `
                <li class="saved-item ${isActive ? 'is-active' : ''}">
                  <div class="saved-item-info">
                    <strong>${escapeHtml(getAssessmentDisplayName(item))}</strong>
                    ${isActive ? '<span class="tag tag-current">Open now</span>' : ''}
                    <span class="status-badge ${item.status === 'completed' ? 'status-completed' : 'status-draft'}">
                      ${item.status === 'completed' ? 'Completed' : 'Draft'}
                    </span>
                    <div class="saved-item-meta">
                      ${p.percent}% answered · Updated ${escapeHtml(formatDateShort(item.updatedAt))} ${escapeHtml(formatTime(item.updatedAt))}
                    </div>
                  </div>
                  <div class="saved-item-actions">
                    ${
                      !isActive
                        ? `<button type="button" class="btn btn-secondary" data-action="switch-assessment" data-id="${escapeHtml(item.id)}">Open</button>`
                        : ''
                    }
                    ${
                      store.items.length > 1
                        ? `<button type="button" class="btn btn-danger-outline" data-action="delete-assessment" data-id="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(getAssessmentDisplayName(item))}">Delete</button>`
                        : ''
                    }
                  </div>
                </li>`;
            })
            .join('')}
        </ul>
      </div>

      <div class="card">
        <h3>4. Use This Tool Offline</h3>
        ${
          typeof location !== 'undefined' &&
          (location.protocol === 'file:' ||
            location.pathname.endsWith('accessible-reading-framework-offline.html'))
            ? `<p>
                You are currently using the <strong>standalone offline copy</strong> of this tool. You can copy or email this HTML file directly to colleagues so they can open it in any browser without internet access or a web server.
              </p>`
            : `<p>
                Once loaded, this web app is automatically cached by your browser for offline use (and can be installed as an app). You can also download a single-file standalone copy to save on your computer, share by email, or put on a USB drive for completely offline workshops:
              </p>
              <div class="btn-row">
                <a
                  class="btn btn-secondary"
                  href="./dist/accessible-reading-framework-offline.html"
                  download="accessible-reading-framework-offline.html"
                >
                  Download Standalone Offline Tool (.html)
                </a>
              </div>`
        }
      </div>

      ${renderSectionPager('export')}
    </section>
  `;
}

function renderGuideSection() {
  return `
    <section aria-labelledby="section-heading">
      <h2 id="section-heading" tabindex="-1">Framework Guide &amp; Accessibility</h2>

      <div class="card">
        <h3>Purpose and how to use it</h3>
        <p>${escapeHtml(FRAMEWORK_META.intro)}</p>
        <ul class="guide-list">
          ${FRAMEWORK_META.purpose
            .map(
              (item) =>
                `<li><strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.text)}</li>`
            )
            .join('')}
        </ul>
      </div>

      <div class="card">
        <h3>Related frameworks</h3>
        <div class="table-wrap">
          <table class="data-table">
            <caption>Related international frameworks that informed this self-assessment</caption>
            <thead>
              <tr>
                <th scope="col">Framework</th>
                <th scope="col">What it assesses</th>
                <th scope="col">What we borrowed</th>
              </tr>
            </thead>
            <tbody>
              ${FRAMEWORK_META.relatedFrameworks
                .map(
                  (rf) => `
                  <tr>
                    <th scope="row">${escapeHtml(rf.name)}</th>
                    <td>${escapeHtml(rf.assesses)}</td>
                    <td>${escapeHtml(rf.borrowed)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h3>Accessibility &amp; Screen Reader Tips</h3>
        <ul class="guide-list">
          <li><strong>Structured headings:</strong> Use your screen reader&apos;s heading navigation (e.g., <code>H</code>, <code>2</code>, <code>3</code>) to jump between the section title (<code>H2</code>) and each core area (<code>H3</code>).</li>
          <li><strong>Radio button descriptions:</strong> Every stage radio button is programmatically linked to its full stage statement so screen readers announce both the stage name and its full definition.</li>
          <li><strong>No conflicting shortcuts:</strong> This tool does not override single-key screen reader navigation commands.</li>
          <li><strong>Display customization:</strong> Use <strong>Display &amp; Accessibility</strong> in the header to switch between Light, Dark, and High Contrast themes, increase text size, or enable wider reading spacing. System high-contrast (Forced Colors) and browser zoom up to 400% are supported.</li>
          <li><strong>Offline access:</strong> Once opened in a modern browser, the tool is cached for offline use, or it can be opened directly from the standalone single-file HTML build with no server needed.</li>
        </ul>
      </div>

      ${renderSectionPager('guide')}
    </section>
  `;
}

export function renderMainContent(assessment, progress, activeSection, store) {
  if (activeSection === 'setup') {
    return renderSetupSection(assessment, progress, store);
  }
  if (activeSection === 'audiences') {
    return renderAudiencesSection(assessment, progress);
  }
  if (activeSection === 'profile') {
    return renderProfileSection(assessment, progress);
  }
  if (activeSection === 'export') {
    return renderExportSection(assessment, progress, store);
  }
  if (activeSection === 'guide') {
    return renderGuideSection();
  }
  const group = GROUPS.find((g) => g.id === activeSection) || GROUPS[0];
  return renderGroupSection(group, assessment, progress);
}
