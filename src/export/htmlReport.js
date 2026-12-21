import {
  ALL_AREAS,
  AUDIENCES,
  FRAMEWORK_META,
  GROUPS,
} from '../data/framework.js';
import {
  computeAreaGap,
  computeProgress,
  escapeHtml,
  formatAudienceRating,
  formatStageLabel,
  formatUnitType,
  getAssessmentDisplayName,
} from '../state/store.js';

function nl2br(str) {
  return escapeHtml(str).replace(/\r?\n/g, '<br>');
}

function renderStageMeter(current, target) {
  const curNum = Number(current);
  const tgtNum = Number(target);
  const cells = [1, 2, 3, 4, 5]
    .map((n) => {
      const isCur = curNum === n;
      const isTgt = tgtNum === n;
      const inGap = curNum > 0 && tgtNum > curNum && n > curNum && n < tgtNum;
      let cls = 'step';
      let mark = String(n);
      if (isCur && isTgt) {
        cls += ' step-both';
        mark = `${n} (C/T)`;
      } else if (isCur) {
        cls += ' step-current';
        mark = `${n} (Current)`;
      } else if (isTgt) {
        cls += ' step-target';
        mark = `${n} (Target)`;
      } else if (inGap) {
        cls += ' step-gap';
      }
      return `<span class="${cls}">${mark}</span>`;
    })
    .join('');

  return `<div class="meter" aria-hidden="true">${cells}</div>`;
}

/**
 * Generates a fully self-contained, offline, WCAG AAA accessible HTML review report.
 */
export function generateHtmlReport(assessment) {
  const progress = computeProgress(assessment);
  const unitName = getAssessmentDisplayName(assessment);
  const isCompleted = assessment.status === 'completed';
  const docTitle = `${FRAMEWORK_META.title} — ${unitName} (${isCompleted ? 'Completed' : 'Draft'})`;

  const feedbackItems = ALL_AREAS.filter((a) => assessment.areas[a.id]?.wordingFeedback?.trim());

  const pendingHtml =
    !isCompleted && (progress.incompleteAreas.length > 0 || progress.incompleteAudiences.length > 0)
      ? `<section id="pending" aria-labelledby="pending-heading" class="callout callout-draft">
          <h2 id="pending-heading">Items Still To Complete (Draft Checklist)</h2>
          <p>This document is an offline draft exported for review. The following items still need consensus ratings:</p>
          ${
            progress.incompleteAreas.length > 0
              ? `<h3>Core Areas Pending (${progress.incompleteAreas.length})</h3>
                 <ul>
                   ${progress.incompleteAreas
                     .map(
                       ({ area, missing }) =>
                         `<li><strong>${escapeHtml(area.code)}. ${escapeHtml(area.title)}</strong> (${escapeHtml(area.groupFullTitle)}) — missing ${escapeHtml(missing)}</li>`
                     )
                     .join('')}
                 </ul>`
              : ''
          }
          ${
            progress.incompleteAudiences.length > 0
              ? `<h3>Audiences Pending (${progress.incompleteAudiences.length})</h3>
                 <ul>
                   ${progress.incompleteAudiences.map((a) => `<li>${escapeHtml(a.name)}</li>`).join('')}
                 </ul>`
              : ''
          }
        </section>`
      : '';

  const gapsTableHtml =
    progress.priorityGaps.length > 0
      ? `<table>
          <caption>Core areas with a gap between current stage and target stage, ordered from largest gap to smallest</caption>
          <thead>
            <tr>
              <th scope="col">Area</th>
              <th scope="col">Current Stage</th>
              <th scope="col">Target Stage</th>
              <th scope="col">Gap</th>
              <th scope="col">Visual Profile (1 to 5)</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            ${progress.priorityGaps
              .map(
                (g) => `<tr>
                  <th scope="row">${escapeHtml(g.area.code)}. ${escapeHtml(g.area.title)}</th>
                  <td>${escapeHtml(formatStageLabel(String(g.current)))}</td>
                  <td>${escapeHtml(formatStageLabel(String(g.target)))}</td>
                  <td><strong>+${g.gap} stage${g.gap === 1 ? '' : 's'}</strong></td>
                  <td>${renderStageMeter(g.current, g.target)}</td>
                  <td>${g.notes ? nl2br(g.notes) : '—'}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : '<p>No positive gaps between current and target stages are currently recorded.</p>';

  const dontKnowHtml =
    progress.dontKnowAreas.length > 0
      ? `<h3>Areas Marked &ldquo;Don&apos;t know&rdquo; (Information Needed)</h3>
         <ul>
           ${progress.dontKnowAreas
             .map(
               ({ area, entry }) =>
                 `<li><strong>${escapeHtml(area.code)}. ${escapeHtml(area.title)}</strong>: Current = ${escapeHtml(formatStageLabel(entry.current))}, Target = ${escapeHtml(formatStageLabel(entry.target))}${entry.notes ? ` — ${escapeHtml(entry.notes)}` : ''}</li>`
             )
             .join('')}
         </ul>`
      : '';

  const groupsHtml = GROUPS.map((group) => {
    const rows = group.areas
      .map((area) => {
        const entry = assessment.areas[area.id] || { current: '', target: '', notes: '' };
        const gap = computeAreaGap(entry);
        const gapLabel =
          gap === null
            ? 'Not applicable'
            : gap > 0
              ? `+${gap} stage${gap === 1 ? '' : 's'}`
              : gap === 0
                ? 'No gap (0)'
                : `${gap} stage${gap === -1 ? '' : 's'}`;
        const curStatement = area.stages[entry.current] || '';
        const tgtStatement = area.stages[entry.target] || '';

        return `<tr>
          <th scope="row">${escapeHtml(area.code)}. ${escapeHtml(area.title)}</th>
          <td>
            <strong>${escapeHtml(formatStageLabel(entry.current))}</strong>
            ${curStatement ? `<p class="stage-desc">${escapeHtml(curStatement)}</p>` : ''}
          </td>
          <td>
            <strong>${escapeHtml(formatStageLabel(entry.target))}</strong>
            ${tgtStatement ? `<p class="stage-desc">${escapeHtml(tgtStatement)}</p>` : ''}
          </td>
          <td>
            <span>${escapeHtml(gapLabel)}</span>
            ${renderStageMeter(entry.current, entry.target)}
          </td>
          <td>${entry.notes ? nl2br(entry.notes) : '—'}</td>
        </tr>`;
      })
      .join('');

    return `<section id="${escapeHtml(group.id)}" aria-labelledby="${escapeHtml(group.id)}-heading">
      <h3 id="${escapeHtml(group.id)}-heading">${escapeHtml(group.fullTitle)}</h3>
      <table>
        <caption>${escapeHtml(group.fullTitle)} — current stage, target stage, gap, and evidence notes</caption>
        <thead>
          <tr>
            <th scope="col">Area</th>
            <th scope="col">Current Stage</th>
            <th scope="col">Target Stage (${escapeHtml(assessment.meta.targetHorizon || '3 years')})</th>
            <th scope="col">Gap</th>
            <th scope="col">Evidence &amp; Notes</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </section>`;
  }).join('\n');

  const audiencesRowsHtml = AUDIENCES.map((aud) => {
    const entry = assessment.audiences[aud.id] || { rating: '', notes: '' };
    return `<tr>
      <th scope="row">${escapeHtml(aud.name)}</th>
      <td><strong>${escapeHtml(formatAudienceRating(entry.rating))}</strong></td>
      <td>${entry.notes ? nl2br(entry.notes) : '—'}</td>
    </tr>`;
  }).join('');

  const wordingFeedbackHtml =
    feedbackItems.length > 0
      ? `<section id="wording-feedback" aria-labelledby="wording-heading">
          <h2 id="wording-heading">6. Suggested Wording Changes to the Draft Framework</h2>
          <table>
            <caption>Group feedback on draft framework statements</caption>
            <thead>
              <tr>
                <th scope="col">Area</th>
                <th scope="col">Suggested Rewording or Comment</th>
              </tr>
            </thead>
            <tbody>
              ${feedbackItems
                .map(
                  (area) => `<tr>
                    <th scope="row">${escapeHtml(area.code)}. ${escapeHtml(area.title)}</th>
                    <td>${nl2br(assessment.areas[area.id].wordingFeedback)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </section>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(docTitle)}</title>
  <style>
    :root {
      --bg: #ffffff;
      --surface: #f8fafc;
      --text: #0f172a;
      --muted: #334155;
      --border: #94a3b8;
      --accent: #1b365d;
      --accent-soft: #e8eff7;
      --draft-bg: #fef3c7;
      --draft-border: #92400e;
      --done-bg: #dcfce7;
      --done-border: #166534;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      font-size: 1rem;
      line-height: 1.6;
      color: var(--text);
      background: var(--bg);
    }
    .skip-link {
      position: absolute;
      left: -9999px;
      top: 0;
      background: var(--accent);
      color: #fff;
      padding: 0.75rem 1rem;
      font-weight: 700;
      z-index: 100;
    }
    .skip-link:focus { left: 0.5rem; top: 0.5rem; }
    .container {
      max-width: 68rem;
      margin: 0 auto;
      padding: 1.5rem 1.25rem 3rem;
    }
    header {
      border-bottom: 3px solid var(--accent);
      padding-bottom: 1rem;
      margin-bottom: 1.5rem;
    }
    h1 { color: var(--accent); margin: 0 0 0.25rem; font-size: 1.85rem; line-height: 1.25; }
    .subtitle { margin: 0 0 1rem; font-size: 1.15rem; color: var(--muted); }
    h2 { color: var(--accent); margin: 2rem 0 0.75rem; font-size: 1.4rem; border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; }
    h3 { color: #1e3a8a; margin: 1.4rem 0 0.5rem; font-size: 1.15rem; }
    .status-banner {
      padding: 0.85rem 1rem;
      border-radius: 0.4rem;
      border: 2px solid;
      font-weight: 700;
      margin: 0.75rem 0;
    }
    .status-draft { background: var(--draft-bg); border-color: var(--draft-border); color: #451a03; }
    .status-completed { background: var(--done-bg); border-color: var(--done-border); color: #052e16; }
    .callout {
      padding: 1rem 1.25rem;
      border-radius: 0.4rem;
      border-left: 5px solid var(--accent);
      background: var(--surface);
      margin: 1.25rem 0;
    }
    .callout-draft { background: var(--draft-bg); border-left-color: var(--draft-border); }
    .toc {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 0.4rem;
      padding: 1rem 1.25rem;
      margin-bottom: 1.5rem;
    }
    .toc h2 { margin-top: 0; border-bottom: none; font-size: 1.1rem; }
    .toc ul { margin: 0.4rem 0 0; padding-left: 1.25rem; }
    .toc li { margin: 0.25rem 0; }
    a { color: #1d4ed8; }
    a:focus-visible, button:focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }
    .toolbar { margin: 1rem 0; display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .print-btn {
      background: var(--accent);
      color: #fff;
      border: 2px solid var(--accent);
      border-radius: 0.35rem;
      padding: 0.5rem 1rem;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 1rem 0 1.5rem;
      font-size: 0.95rem;
    }
    caption {
      text-align: left;
      font-weight: 700;
      color: var(--muted);
      margin-bottom: 0.4rem;
    }
    th, td {
      border: 1px solid var(--border);
      padding: 0.6rem 0.7rem;
      text-align: left;
      vertical-align: top;
    }
    thead th {
      background: var(--accent-soft);
      color: var(--accent);
      font-weight: 700;
    }
    tbody tr:nth-child(even) { background: var(--surface); }
    .stage-desc { margin: 0.35rem 0 0; font-size: 0.9rem; color: var(--muted); }
    .meter { display: flex; flex-wrap: wrap; gap: 0.2rem; margin-top: 0.35rem; font-size: 0.75rem; }
    .step { border: 1px solid var(--border); border-radius: 0.2rem; padding: 0.1rem 0.35rem; background: #fff; color: var(--muted); }
    .step-current { background: #1b365d; color: #fff; border-color: #1b365d; font-weight: 700; }
    .step-target { background: #0f766e; color: #fff; border-color: #0f766e; font-weight: 700; }
    .step-both { background: #4338ca; color: #fff; border-color: #4338ca; font-weight: 700; }
    .step-gap { background: #e0f2fe; border-color: #0284c7; color: #0c4a6e; }
    dl.meta-grid {
      display: grid;
      grid-template-columns: minmax(12rem, 16rem) 1fr;
      gap: 0.5rem 1rem;
      border: 1px solid var(--border);
      padding: 1rem;
      border-radius: 0.4rem;
      background: var(--surface);
    }
    dl.meta-grid dt { font-weight: 700; color: var(--accent); }
    dl.meta-grid dd { margin: 0; }
    footer {
      margin-top: 2.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
      font-size: 0.9rem;
      color: var(--muted);
    }
    @media (max-width: 48rem) {
      dl.meta-grid { grid-template-columns: 1fr; }
      table, thead, tbody, tr, th, td { display: block; }
      thead { position: absolute; left: -9999px; }
      tr { border: 1px solid var(--border); margin-bottom: 0.75rem; padding: 0.5rem; }
      th, td { border: none; padding: 0.3rem 0; }
    }
    @media print {
      .no-print { display: none !important; }
      body { font-size: 10.5pt; }
      .container { max-width: none; padding: 0; }
      h2, h3 { break-after: avoid; }
      tr { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <a href="#main-content" class="skip-link">Skip to main content</a>
  <div class="container">
    <header>
      <h1>${escapeHtml(FRAMEWORK_META.title)}</h1>
      <p class="subtitle">${escapeHtml(unitName)} — ${isCompleted ? 'Completed Profile Report' : 'Draft Review Report'}</p>
      <div class="status-banner ${isCompleted ? 'status-completed' : 'status-draft'}" role="note">
        ${
          isCompleted
            ? `Completed Self-Assessment${assessment.completedAt ? ` (${escapeHtml(assessment.completedAt.slice(0, 10))})` : ''}`
            : `DRAFT FOR REVIEW — In progress (${progress.areasComplete} of ${progress.totalAreas} core areas and ${progress.audiencesComplete} of ${progress.totalAudiences} audiences completed)`
        }
      </div>
      <div class="toolbar no-print">
        <button type="button" class="print-btn" onclick="window.print()">Print or Save as PDF</button>
      </div>
    </header>

    <nav class="toc no-print" aria-label="Report sections">
      <h2>Contents</h2>
      <ul>
        <li><a href="#details">1. Assessment Details</a></li>
        ${pendingHtml ? '<li><a href="#pending">Items Still To Complete (Draft Checklist)</a></li>' : ''}
        <li><a href="#profile">2. Profile Summary and Priority Gaps</a></li>
        <li><a href="#detailed">3. Detailed Self-Assessment by Group</a></li>
        <li><a href="#audiences">4. Audiences Served</a></li>
        <li><a href="#priorities">5. Agreed Priorities and Next Steps</a></li>
        ${feedbackItems.length > 0 ? '<li><a href="#wording-feedback">6. Suggested Wording Changes</a></li>' : ''}
      </ul>
    </nav>

    <main id="main-content">
      <section id="details" aria-labelledby="details-heading">
        <h2 id="details-heading">1. Assessment Details</h2>
        <dl class="meta-grid">
          <dt>Country, region or community</dt>
          <dd>${escapeHtml(unitName)}</dd>
          <dt>Unit of assessment</dt>
          <dd>${escapeHtml(formatUnitType(assessment.meta.unitType))}</dd>
          <dt>Status</dt>
          <dd>${isCompleted ? 'Completed' : 'Draft (in progress)'}</dd>
          <dt>Assessment date</dt>
          <dd>${escapeHtml(assessment.meta.assessmentDate || 'Not specified')}</dd>
          <dt>Target horizon</dt>
          <dd>${escapeHtml(assessment.meta.targetHorizon || '3 years')}</dd>
          <dt>Participating group</dt>
          <dd>${assessment.meta.participants ? nl2br(assessment.meta.participants) : 'Not specified'}</dd>
          <dt>Facilitator / contact</dt>
          <dd>${escapeHtml(assessment.meta.facilitator || 'Not specified')}</dd>
          <dt>Context notes</dt>
          <dd>${assessment.meta.contextNotes ? nl2br(assessment.meta.contextNotes) : 'None recorded'}</dd>
          <dt>Completion overview</dt>
          <dd>${progress.areasComplete} of ${progress.totalAreas} core areas and ${progress.audiencesComplete} of ${progress.totalAudiences} audiences answered (${progress.percent}%).</dd>
        </dl>
        <div class="callout">
          <strong>About this profile:</strong> This framework produces a shared profile, not a score. There is no overall total and no ranking between countries. The gaps between current stages and target stages are the starting point for discussing priorities.
        </div>
      </section>

      ${pendingHtml}

      <section id="profile" aria-labelledby="profile-heading">
        <h2 id="profile-heading">2. Profile Summary and Priority Gaps</h2>
        ${gapsTableHtml}
        ${dontKnowHtml}
      </section>

      <section id="detailed" aria-labelledby="detailed-heading">
        <h2 id="detailed-heading">3. Detailed Self-Assessment by Group</h2>
        ${groupsHtml}
      </section>

      <section id="audiences" aria-labelledby="audiences-heading">
        <h2 id="audiences-heading">4. Audiences Served</h2>
        <table>
          <caption>How well different reader audiences are currently served</caption>
          <thead>
            <tr>
              <th scope="col">Audience</th>
              <th scope="col">How well served</th>
              <th scope="col">Notes</th>
            </tr>
          </thead>
          <tbody>
            ${audiencesRowsHtml}
          </tbody>
        </table>
      </section>

      <section id="priorities" aria-labelledby="priorities-heading">
        <h2 id="priorities-heading">5. Agreed Priorities and Next Steps</h2>
        <h3>Priority Discussion Summary</h3>
        <p>${assessment.priorities.summary ? nl2br(assessment.priorities.summary) : 'Not yet recorded.'}</p>
        <h3>Agreed Next Actions and Responsibilities</h3>
        <p>${assessment.priorities.topActions ? nl2br(assessment.priorities.topActions) : 'Not yet recorded.'}</p>
        <h3>Planned Review Date</h3>
        <p>${escapeHtml(assessment.priorities.nextReviewDate || 'Not specified.')}</p>
      </section>

      ${wordingFeedbackHtml}
    </main>

    <footer>
      <p>Generated offline from the Accessible Reading Self-Assessment Framework (${escapeHtml(FRAMEWORK_META.subtitle)}). Last updated: ${escapeHtml((assessment.updatedAt || '').slice(0, 10))}.</p>
    </footer>
  </div>
</body>
</html>`;
}
