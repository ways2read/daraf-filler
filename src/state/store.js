import {
  ALL_AREAS,
  AUDIENCES,
  AUDIENCE_RATING_BY_VALUE,
  FRAMEWORK_META,
  GROUPS,
  STAGE_BY_VALUE,
  UNIT_TYPES,
} from '../data/framework.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatUnitType(value) {
  return UNIT_TYPES.find((u) => u.value === value)?.label ?? value;
}

export const STORAGE_KEY = 'daraf_assessments_v1';
export const PREFS_KEY = 'daraf_display_prefs_v1';
export const EXPORT_SCHEMA_VERSION = 1;

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `daraf-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function todayISODate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyAssessment(overrides = {}) {
  const now = new Date().toISOString();
  const areas = {};
  for (const area of ALL_AREAS) {
    areas[area.id] = {
      current: '',
      target: '',
      notes: '',
      wordingFeedback: '',
    };
  }
  const audiences = {};
  for (const aud of AUDIENCES) {
    audiences[aud.id] = {
      rating: '',
      notes: '',
    };
  }

  return {
    schemaVersion: EXPORT_SCHEMA_VERSION,
    frameworkVersion: FRAMEWORK_META.version,
    id: generateId(),
    status: 'draft', // 'draft' | 'completed'
    createdAt: now,
    updatedAt: now,
    completedAt: null,
    lastSection: 'setup',
    meta: {
      unitName: '',
      unitType: 'country',
      assessmentDate: todayISODate(),
      targetHorizon: '3 years',
      participants: '',
      facilitator: '',
      contextNotes: '',
    },
    areas,
    audiences,
    priorities: {
      summary: '',
      topActions: '',
      nextReviewDate: '',
    },
    ...overrides,
  };
}

export function sanitizeAssessment(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid assessment data: expected an object.');
  }

  const base = createEmptyAssessment();
  const validStageValues = new Set(['', ...Object.keys(STAGE_BY_VALUE)]);
  const validAudienceValues = new Set(['', ...Object.keys(AUDIENCE_RATING_BY_VALUE)]);

  base.id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : base.id;
  base.status = raw.status === 'completed' ? 'completed' : 'draft';
  base.createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : base.createdAt;
  base.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString();
  base.completedAt = typeof raw.completedAt === 'string' ? raw.completedAt : null;
  base.lastSection = typeof raw.lastSection === 'string' ? raw.lastSection : 'setup';

  if (raw.meta && typeof raw.meta === 'object') {
    base.meta.unitName = String(raw.meta.unitName ?? '');
    base.meta.unitType = ['country', 'region', 'language_community', 'other'].includes(
      raw.meta.unitType
    )
      ? raw.meta.unitType
      : 'country';
    base.meta.assessmentDate = String(raw.meta.assessmentDate ?? todayISODate());
    base.meta.targetHorizon = String(raw.meta.targetHorizon ?? '3 years') || '3 years';
    base.meta.participants = String(raw.meta.participants ?? '');
    base.meta.facilitator = String(raw.meta.facilitator ?? '');
    base.meta.contextNotes = String(raw.meta.contextNotes ?? '');
  }

  if (raw.areas && typeof raw.areas === 'object') {
    for (const area of ALL_AREAS) {
      const entry = raw.areas[area.id];
      if (entry && typeof entry === 'object') {
        const cur = String(entry.current ?? '');
        const tgt = String(entry.target ?? '');
        base.areas[area.id] = {
          current: validStageValues.has(cur) ? cur : '',
          target: validStageValues.has(tgt) ? tgt : '',
          notes: String(entry.notes ?? ''),
          wordingFeedback: String(entry.wordingFeedback ?? ''),
        };
      }
    }
  }

  if (raw.audiences && typeof raw.audiences === 'object') {
    for (const aud of AUDIENCES) {
      const entry = raw.audiences[aud.id];
      if (entry && typeof entry === 'object') {
        const rating = String(entry.rating ?? '');
        base.audiences[aud.id] = {
          rating: validAudienceValues.has(rating) ? rating : '',
          notes: String(entry.notes ?? ''),
        };
      }
    }
  }

  if (raw.priorities && typeof raw.priorities === 'object') {
    base.priorities.summary = String(raw.priorities.summary ?? '');
    base.priorities.topActions = String(raw.priorities.topActions ?? '');
    base.priorities.nextReviewDate = String(raw.priorities.nextReviewDate ?? '');
  }

  return base;
}

/**
 * Compute numeric gap between target stage and current stage when both are 1..5.
 * Returns null if either is empty, 'na', or 'dont_know'.
 */
export function computeAreaGap(areaEntry) {
  if (!areaEntry) return null;
  const cur = STAGE_BY_VALUE[areaEntry.current]?.number ?? null;
  const tgt = STAGE_BY_VALUE[areaEntry.target]?.number ?? null;
  if (cur === null || tgt === null) return null;
  return tgt - cur;
}

export function formatStageLabel(value) {
  if (!value) return 'Not yet selected';
  return STAGE_BY_VALUE[value]?.shortLabel ?? value;
}

export function formatAudienceRating(value) {
  if (!value) return 'Not yet rated';
  return AUDIENCE_RATING_BY_VALUE[value]?.label ?? value;
}

export function computeProgress(assessment) {
  const totalAreas = ALL_AREAS.length;
  let areasComplete = 0;
  let areasPartial = 0;
  let areasUnanswered = 0;
  const incompleteAreas = [];
  const dontKnowAreas = [];
  const naAreas = [];
  const priorityGaps = [];
  const lowerTargetWarnings = [];

  for (const area of ALL_AREAS) {
    const entry = assessment.areas[area.id] || { current: '', target: '', notes: '', wordingFeedback: '' };
    const hasCurrent = Boolean(entry.current);
    const hasTarget = Boolean(entry.target);
    // An area is considered answered if current is N/A (target optional or N/A) OR both current & target are set
    const isComplete = (hasCurrent && hasTarget) || entry.current === 'na';

    if (isComplete) {
      areasComplete += 1;
    } else if (hasCurrent || hasTarget) {
      areasPartial += 1;
      incompleteAreas.push({
        area,
        missing: !hasCurrent ? 'current stage' : 'target stage',
      });
    } else {
      areasUnanswered += 1;
      incompleteAreas.push({
        area,
        missing: 'current and target stage',
      });
    }

    if (entry.current === 'dont_know' || entry.target === 'dont_know') {
      dontKnowAreas.push({ area, entry });
    }
    if (entry.current === 'na' || entry.target === 'na') {
      naAreas.push({ area, entry });
    }

    const gap = computeAreaGap(entry);
    if (gap !== null && gap > 0) {
      priorityGaps.push({
        area,
        current: Number(entry.current),
        target: Number(entry.target),
        gap,
        notes: entry.notes,
      });
    } else if (gap !== null && gap < 0) {
      lowerTargetWarnings.push({
        area,
        current: Number(entry.current),
        target: Number(entry.target),
        gap,
      });
    }
  }

  priorityGaps.sort((a, b) => b.gap - a.gap || a.current - b.current);

  const totalAudiences = AUDIENCES.length;
  let audiencesComplete = 0;
  const incompleteAudiences = [];
  const underservedAudiences = [];
  const dontKnowAudiences = [];

  for (const aud of AUDIENCES) {
    const entry = assessment.audiences[aud.id] || { rating: '', notes: '' };
    if (entry.rating) {
      audiencesComplete += 1;
      if (entry.rating === 'not_served' || entry.rating === 'partly_served') {
        underservedAudiences.push({ audience: aud, entry });
      }
      if (entry.rating === 'dont_know') {
        dontKnowAudiences.push({ audience: aud, entry });
      }
    } else {
      incompleteAudiences.push(aud);
    }
  }

  const groupProgress = GROUPS.map((group) => {
    let done = 0;
    for (const area of group.areas) {
      const entry = assessment.areas[area.id];
      if (entry && ((entry.current && entry.target) || entry.current === 'na')) {
        done += 1;
      }
    }
    return {
      groupId: group.id,
      done,
      total: group.areas.length,
    };
  });

  const hasUnitName = Boolean(assessment.meta.unitName && assessment.meta.unitName.trim());
  const totalItems = totalAreas + totalAudiences;
  const completedItems = areasComplete + audiencesComplete;
  const percent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  const readyToComplete = hasUnitName && areasComplete === totalAreas && audiencesComplete === totalAudiences;

  return {
    totalAreas,
    areasComplete,
    areasPartial,
    areasUnanswered,
    incompleteAreas,
    dontKnowAreas,
    naAreas,
    priorityGaps,
    lowerTargetWarnings,
    totalAudiences,
    audiencesComplete,
    incompleteAudiences,
    underservedAudiences,
    dontKnowAudiences,
    groupProgress,
    hasUnitName,
    totalItems,
    completedItems,
    percent,
    readyToComplete,
  };
}

export function getAssessmentDisplayName(assessment) {
  const name = assessment?.meta?.unitName?.trim();
  return name || 'Untitled Assessment';
}

export function slugifyFilename(text) {
  return (
    String(text || 'assessment')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'assessment'
  );
}

export function buildExportFilename(assessment, ext) {
  const slug = slugifyFilename(assessment.meta.unitName || 'accessible-reading');
  const statusTag = assessment.status === 'completed' ? 'completed' : 'draft';
  const dateTag = assessment.meta.assessmentDate || todayISODate();
  return `accessible-reading-${slug}-${statusTag}-${dateTag}.${ext}`;
}

export function serializeAssessmentJson(assessment) {
  return JSON.stringify(
    {
      ...assessment,
      schemaVersion: EXPORT_SCHEMA_VERSION,
      frameworkVersion: FRAMEWORK_META.version,
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

export function parseAssessmentJson(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }
  if (!parsed || typeof parsed !== 'object' || (!parsed.areas && !parsed.meta)) {
    throw new Error('This JSON file does not appear to be an Accessible Reading Self-Assessment file.');
  }
  return sanitizeAssessment(parsed);
}

/**
 * Local storage persistence for multiple assessments & display preferences.
 */
export function loadStore(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) {
    const first = createEmptyAssessment();
    return { activeId: first.id, items: [first] };
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      const first = createEmptyAssessment();
      return { activeId: first.id, items: [first] };
    }
    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed.items)
      ? parsed.items.map((item) => sanitizeAssessment(item))
      : [];
    if (items.length === 0) {
      const first = createEmptyAssessment();
      return { activeId: first.id, items: [first] };
    }
    const activeId = items.some((i) => i.id === parsed.activeId) ? parsed.activeId : items[0].id;
    return { activeId, items };
  } catch {
    const first = createEmptyAssessment();
    return { activeId: first.id, items: [first] };
  }
}

export function saveStore(store, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export function loadDisplayPrefs(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const defaults = {
    theme: 'auto', // 'auto' | 'light' | 'dark' | 'high-contrast'
    fontSize: 'normal', // 'normal' | 'large' | 'xlarge'
    readingSpacing: false,
  };
  if (!storage) return defaults;
  try {
    const raw = storage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      theme: ['auto', 'light', 'dark', 'high-contrast'].includes(parsed.theme) ? parsed.theme : 'auto',
      fontSize: ['normal', 'large', 'xlarge'].includes(parsed.fontSize) ? parsed.fontSize : 'normal',
      readingSpacing: Boolean(parsed.readingSpacing),
    };
  } catch {
    return defaults;
  }
}

export function saveDisplayPrefs(
  prefs,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  if (!storage) return false;
  try {
    storage.setItem(PREFS_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}
