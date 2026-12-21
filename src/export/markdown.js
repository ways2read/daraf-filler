import {
  ALL_AREAS,
  AUDIENCES,
  FRAMEWORK_META,
  GROUPS,
} from '../data/framework.js';
import {
  computeAreaGap,
  computeProgress,
  formatAudienceRating,
  formatStageLabel,
  formatUnitType,
  getAssessmentDisplayName,
} from '../state/store.js';

function mdCell(text) {
  return String(text ?? '—')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ');
}

export function generateMarkdownReport(assessment) {
  const progress = computeProgress(assessment);
  const unitName = getAssessmentDisplayName(assessment);
  const isCompleted = assessment.status === 'completed';

  const lines = [];
  lines.push(`# ${FRAMEWORK_META.title}`);
  lines.push(`**${unitName}** — ${isCompleted ? 'Completed Profile Report' : 'Draft Review Report'}`);
  lines.push('');
  lines.push(
    isCompleted
      ? `> **Status:** Completed${assessment.completedAt ? ` (${assessment.completedAt.slice(0, 10)})` : ''}`
      : `> **Status:** DRAFT FOR REVIEW — In progress (${progress.areasComplete}/${progress.totalAreas} core areas and ${progress.audiencesComplete}/${progress.totalAudiences} audiences answered, ${progress.percent}%)`
  );
  lines.push('');

  lines.push('## 1. Assessment Details');
  lines.push('');
  lines.push(`- **Country, region or community:** ${unitName}`);
  lines.push(`- **Unit of assessment:** ${formatUnitType(assessment.meta.unitType)}`);
  lines.push(`- **Assessment date:** ${assessment.meta.assessmentDate || 'Not specified'}`);
  lines.push(`- **Target horizon:** ${assessment.meta.targetHorizon || '3 years'}`);
  lines.push(`- **Participating group:** ${assessment.meta.participants || 'Not specified'}`);
  lines.push(`- **Facilitator / contact:** ${assessment.meta.facilitator || 'Not specified'}`);
  if (assessment.meta.contextNotes) {
    lines.push(`- **Context notes:** ${assessment.meta.contextNotes}`);
  }
  lines.push('');
  lines.push(
    '_Note: This framework produces a profile, not a score. There is no overall total and no ranking between countries._'
  );
  lines.push('');

  if (!isCompleted && (progress.incompleteAreas.length > 0 || progress.incompleteAudiences.length > 0)) {
    lines.push('## Items Still To Complete (Draft Checklist)');
    lines.push('');
    for (const { area, missing } of progress.incompleteAreas) {
      lines.push(`- [ ] **${area.code}. ${area.title}** (${area.groupFullTitle}) — missing ${missing}`);
    }
    for (const aud of progress.incompleteAudiences) {
      lines.push(`- [ ] Audience: **${aud.name}** — not yet rated`);
    }
    lines.push('');
  }

  lines.push('## 2. Profile Summary and Priority Gaps');
  lines.push('');
  if (progress.priorityGaps.length > 0) {
    lines.push('| Area | Current Stage | Target Stage | Gap | Notes |');
    lines.push('| --- | --- | --- | --- | --- |');
    for (const g of progress.priorityGaps) {
      lines.push(
        `| ${mdCell(`${g.area.code}. ${g.area.title}`)} | ${mdCell(formatStageLabel(String(g.current)))} | ${mdCell(formatStageLabel(String(g.target)))} | +${g.gap} | ${mdCell(g.notes || '—')} |`
      );
    }
  } else {
    lines.push('No positive numeric gaps between current and target stages are recorded yet.');
  }
  lines.push('');

  if (progress.dontKnowAreas.length > 0) {
    lines.push("### Areas Marked \"Don't know\" (Follow-up Needed)");
    lines.push('');
    for (const { area, entry } of progress.dontKnowAreas) {
      lines.push(
        `- **${area.code}. ${area.title}** — Current: ${formatStageLabel(entry.current)}; Target: ${formatStageLabel(entry.target)}${entry.notes ? ` (${entry.notes})` : ''}`
      );
    }
    lines.push('');
  }

  lines.push('## 3. Detailed Self-Assessment by Group');
  lines.push('');
  for (const group of GROUPS) {
    lines.push(`### ${group.fullTitle}`);
    lines.push('');
    for (const area of group.areas) {
      const entry = assessment.areas[area.id] || { current: '', target: '', notes: '' };
      const gap = computeAreaGap(entry);
      const gapText = gap === null ? 'N/A' : gap > 0 ? `+${gap} stage(s)` : `${gap}`;
      lines.push(`#### ${area.code}. ${area.title}`);
      lines.push(
        `- **Current stage:** ${formatStageLabel(entry.current)}${area.stages[entry.current] ? ` — ${area.stages[entry.current]}` : ''}`
      );
      lines.push(
        `- **Target stage (${assessment.meta.targetHorizon || '3 years'}):** ${formatStageLabel(entry.target)}${area.stages[entry.target] ? ` — ${area.stages[entry.target]}` : ''}`
      );
      lines.push(`- **Gap:** ${gapText}`);
      if (entry.notes) {
        lines.push(`- **Evidence & notes:** ${entry.notes}`);
      }
      lines.push('');
    }
  }

  lines.push('## 4. Audiences Served');
  lines.push('');
  lines.push('| Audience | How well served | Notes |');
  lines.push('| --- | --- | --- |');
  for (const aud of AUDIENCES) {
    const entry = assessment.audiences[aud.id] || { rating: '', notes: '' };
    lines.push(
      `| ${mdCell(aud.name)} | ${mdCell(formatAudienceRating(entry.rating))} | ${mdCell(entry.notes || '—')} |`
    );
  }
  lines.push('');

  lines.push('## 5. Agreed Priorities and Next Steps');
  lines.push('');
  lines.push(`- **Priority discussion summary:** ${assessment.priorities.summary || 'Not yet recorded.'}`);
  lines.push(`- **Agreed next actions:** ${assessment.priorities.topActions || 'Not yet recorded.'}`);
  lines.push(`- **Planned review date:** ${assessment.priorities.nextReviewDate || 'Not specified.'}`);
  lines.push('');

  const feedbackItems = ALL_AREAS.filter((a) => assessment.areas[a.id]?.wordingFeedback?.trim());
  if (feedbackItems.length > 0) {
    lines.push('## 6. Suggested Wording Changes to the Draft Framework');
    lines.push('');
    for (const area of feedbackItems) {
      lines.push(`- **${area.code}. ${area.title}:** ${assessment.areas[area.id].wordingFeedback.trim()}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
