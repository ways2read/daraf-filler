import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  ALL_AREAS,
  AUDIENCES,
  FRAMEWORK_META,
  GROUPS,
  STAGE_OPTIONS,
} from '../src/data/framework.js';
import {
  buildExportFilename,
  computeAreaGap,
  computeProgress,
  createEmptyAssessment,
  parseAssessmentJson,
  serializeAssessmentJson,
} from '../src/state/store.js';
import { generateHtmlReport } from '../src/export/htmlReport.js';
import { generateMarkdownReport } from '../src/export/markdown.js';
import { generateDocxBytes } from '../src/export/docx.js';
import { buildOfflineBundle } from '../scripts/build-offline.mjs';

test('framework specification contains all 5 groups, 17 area rows (1-6, 7a, 7b, 8-16), 85 stage statements, and 9 audiences', () => {
  assert.equal(GROUPS.length, 5);
  assert.equal(ALL_AREAS.length, 17);
  assert.deepEqual(
    ALL_AREAS.map((a) => a.code),
    ['1', '2', '3', '4', '5', '6', '7a', '7b', '8', '9', '10', '11', '12', '13', '14', '15', '16']
  );

  let statementCount = 0;
  for (const area of ALL_AREAS) {
    for (const stageKey of ['1', '2', '3', '4', '5']) {
      assert.ok(
        typeof area.stages[stageKey] === 'string' && area.stages[stageKey].trim().length > 15,
        `Area ${area.code} stage ${stageKey} should have a non-empty statement`
      );
      statementCount += 1;
    }
  }
  assert.equal(statementCount, 85);
  assert.equal(AUDIENCES.length, 9);
  assert.equal(STAGE_OPTIONS.length, 7);
  assert.equal(FRAMEWORK_META.purpose.length, 6);
  assert.equal(FRAMEWORK_META.relatedFrameworks.length, 6);
});

test('progress, gap calculation, N/A handling, and JSON save/resume round-trip work accurately', () => {
  const a = createEmptyAssessment();
  a.meta.unitName = 'Example Republic';
  a.areas['area-1'].current = '2';
  a.areas['area-1'].target = '4';
  a.areas['area-1'].notes = 'Marrakesh Treaty ratified; implementing law drafted.';
  a.areas['area-1'].wordingFeedback = 'Clarify cross-border sharing examples.';

  a.areas['area-2'].current = 'na';
  a.areas['area-3'].current = 'dont_know';
  a.areas['area-3'].target = '3';

  a.audiences['aud-blind'].rating = 'well_served';
  a.audiences['aud-dyslexia'].rating = 'not_served';
  a.audiences['aud-dyslexia'].notes = 'Needs priority outreach.';

  assert.equal(computeAreaGap(a.areas['area-1']), 2);
  assert.equal(computeAreaGap(a.areas['area-2']), null);
  assert.equal(computeAreaGap(a.areas['area-3']), null);

  const progress = computeProgress(a);
  assert.equal(progress.areasComplete, 3); // area-1 (cur+tgt), area-2 (N/A), area-3 (cur+tgt)
  assert.equal(progress.audiencesComplete, 2);
  assert.equal(progress.priorityGaps.length, 1);
  assert.equal(progress.priorityGaps[0].gap, 2);
  assert.equal(progress.dontKnowAreas.length, 1);
  assert.equal(progress.underservedAudiences.length, 1);
  assert.equal(progress.readyToComplete, false);

  // Round-trip JSON
  const json = serializeAssessmentJson(a);
  const restored = parseAssessmentJson(json);
  assert.equal(restored.meta.unitName, 'Example Republic');
  assert.equal(restored.areas['area-1'].current, '2');
  assert.equal(restored.areas['area-1'].target, '4');
  assert.equal(restored.areas['area-1'].wordingFeedback, 'Clarify cross-border sharing examples.');
  assert.equal(restored.audiences['aud-dyslexia'].rating, 'not_served');

  // Filename convention
  assert.match(buildExportFilename(a, 'docx'), /^accessible-reading-example-republic-draft-\d{4}-\d{2}-\d{2}\.docx$/);
  a.status = 'completed';
  assert.match(buildExportFilename(a, 'html'), /^accessible-reading-example-republic-completed-\d{4}-\d{2}-\d{2}\.html$/);
});

test('HTML report renders accessible semantic structure for both Draft and Completed states and escapes untrusted input', () => {
  const a = createEmptyAssessment();
  a.meta.unitName = 'Test <Country> & "Friends"';
  a.areas['area-1'].current = '1';
  a.areas['area-1'].target = '3';
  a.areas['area-1'].notes = '<script>alert(1)</script>';

  const draftHtml = generateHtmlReport(a);
  assert.ok(draftHtml.includes('DRAFT FOR REVIEW'));
  assert.ok(draftHtml.includes('Items Still To Complete'));
  assert.ok(draftHtml.includes('Skip to main content'));
  assert.ok(draftHtml.includes('scope="col"'));
  assert.ok(draftHtml.includes('scope="row"'));
  assert.ok(!draftHtml.includes('<script>alert(1)</script>'), 'Must escape script tags');
  assert.ok(draftHtml.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

  // Complete all items and mark completed
  for (const area of ALL_AREAS) {
    a.areas[area.id].current = '2';
    a.areas[area.id].target = '4';
  }
  for (const aud of AUDIENCES) {
    a.audiences[aud.id].rating = 'partly_served';
  }
  a.status = 'completed';
  a.completedAt = '2026-12-21T06:40:00.000Z';

  const completedHtml = generateHtmlReport(a);
  assert.ok(completedHtml.includes('Completed Profile Report'));
  assert.ok(!completedHtml.includes('Items Still To Complete'));
});

test('Markdown report reflects Draft pending items and Completed final output', () => {
  const a = createEmptyAssessment();
  a.meta.unitName = 'Sample Region';
  a.areas['area-4'].current = '2';
  a.areas['area-4'].target = '5';
  const mdDraft = generateMarkdownReport(a);
  assert.ok(mdDraft.includes('DRAFT FOR REVIEW'));
  assert.ok(mdDraft.includes('Items Still To Complete'));
  assert.ok(mdDraft.includes('4. Born accessible publishing'));

  a.status = 'completed';
  const mdDone = generateMarkdownReport(a);
  assert.ok(mdDone.includes('Completed Profile Report'));
  assert.ok(!mdDone.includes('Items Still To Complete'));
});

test('OOXML Word (.docx) generator produces a valid ZIP archive with accessible Word XML parts', () => {
  const a = createEmptyAssessment();
  a.meta.unitName = 'Aotearoa & Pacific';
  a.areas['area-1'].current = '3';
  a.areas['area-1'].target = '5';
  a.areas['area-1'].notes = 'Needs cross-border review & <updates>.';
  a.areas['area-1'].wordingFeedback = 'Mention sign language earlier.';
  a.audiences['aud-blind'].rating = 'well_served';

  const bytes = generateDocxBytes(a);
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(bytes.length > 2000);
  // ZIP local file header signature PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);

  const textView = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  assert.ok(textView.includes('[Content_Types].xml'));
  assert.ok(textView.includes('_rels/.rels'));
  assert.ok(textView.includes('word/document.xml'));
  assert.ok(textView.includes('word/styles.xml'));
  assert.ok(textView.includes('w:tblHeader'));
  assert.ok(textView.includes('Aotearoa &amp; Pacific'));
  assert.ok(textView.includes('Needs cross-border review &amp; &lt;updates&gt;.'));
  assert.ok(textView.includes('Suggested Wording Changes to the Draft Framework'));
});

test('offline single-file bundle builds cleanly and contains valid, syntax-checked JavaScript', () => {
  const { outPath, sizeBytes } = buildOfflineBundle();
  assert.ok(fs.existsSync(outPath));
  assert.ok(sizeBytes > 25000);

  const html = fs.readFileSync(outPath, 'utf8');
  assert.ok(html.includes('<style>'));
  assert.ok(html.includes('<script>'));
  assert.ok(!html.includes('src="./src/app.js"'));
  assert.ok(!html.includes('href="./src/styles/main.css"'));

  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(scriptMatch && scriptMatch[1], 'Bundled script tag must be present');
  // Parse JS syntax (throws SyntaxError if anything collided or broke during bundling)
  assert.doesNotThrow(() => {
    new Function(scriptMatch[1]);
  });
});
