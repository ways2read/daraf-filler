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
import { createZip } from './zip.js';

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function paragraph(text, { style = '', bold = false, italic = false, color = '', spaceAfter = 120, spaceBefore = 0, shading = '' } = {}) {
  const pPrParts = [];
  if (style) pPrParts.push(`<w:pStyle w:val="${escapeXml(style)}"/>`);
  if (shading) pPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${escapeXml(shading)}"/>`);
  if (spaceBefore || spaceAfter) {
    pPrParts.push(`<w:spacing w:before="${spaceBefore}" w:after="${spaceAfter}"/>`);
  }
  const pPr = pPrParts.length ? `<w:pPr>${pPrParts.join('')}</w:pPr>` : '';

  const lines = String(text ?? '').split(/\r?\n/);
  const runs = lines
    .map((line, idx) => {
      const rPrParts = [];
      if (bold) rPrParts.push('<w:b/>');
      if (italic) rPrParts.push('<w:i/>');
      if (color) rPrParts.push(`<w:color w:val="${escapeXml(color)}"/>`);
      const rPr = rPrParts.length ? `<w:rPr>${rPrParts.join('')}</w:rPr>` : '';
      const br = idx > 0 ? '<w:br/>' : '';
      return `<w:r>${rPr}${br}<w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r>`;
    })
    .join('');

  return `<w:p>${pPr}${runs}</w:p>`;
}

function labelledParagraph(label, value, { spaceAfter = 100 } = {}) {
  return `<w:p><w:pPr><w:spacing w:after="${spaceAfter}"/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${escapeXml(label)}: </w:t></w:r><w:r><w:t xml:space="preserve">${escapeXml(value)}</w:t></w:r></w:p>`;
}

function tableCell(contentXml, { widthDxa = 2000, shading = '', header = false } = {}) {
  const tcPrParts = [`<w:tcW w:w="${widthDxa}" w:type="dxa"/>`];
  if (shading) {
    tcPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${escapeXml(shading)}"/>`);
  }
  tcPrParts.push(
    '<w:tcMar><w:top w:w="90" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:bottom w:w="90" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar>'
  );
  const inner = header
    ? `<w:p><w:pPr><w:spacing w:after="0"/></w:pPr><w:r><w:rPr><w:b/><w:color w:val="1B365D"/></w:rPr><w:t xml:space="preserve">${escapeXml(contentXml)}</w:t></w:r></w:p>`
    : contentXml;
  return `<w:tc><w:tcPr>${tcPrParts.join('')}</w:tcPr>${inner}</w:tc>`;
}

function buildTable(headers, rows, colWidths) {
  const tblPr = `<w:tblPr>
    <w:tblW w:w="9600" w:type="dxa"/>
    <w:tblBorders>
      <w:top w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
      <w:left w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
      <w:bottom w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
      <w:right w:val="single" w:sz="6" w:space="0" w:color="94A3B8"/>
      <w:insideH w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
      <w:insideV w:val="single" w:sz="4" w:space="0" w:color="CBD5E1"/>
    </w:tblBorders>
    <w:tblLook w:val="04A0" w:firstRow="1" w:lastRow="0" w:firstColumn="1" w:lastColumn="0" w:noHBand="0" w:noVBand="1"/>
  </w:tblPr>`;

  const tblGrid = `<w:tblGrid>${colWidths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;

  const headerRow = `<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${headers
    .map((h, i) => tableCell(h, { widthDxa: colWidths[i], shading: 'E8EFF7', header: true }))
    .join('')}</w:tr>`;

  const bodyRows = rows
    .map((cells, rIdx) => {
      const shade = rIdx % 2 === 1 ? 'F8FAFC' : '';
      return `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells
        .map((cell, cIdx) => {
          const xml =
            typeof cell === 'string'
              ? paragraph(cell, { spaceAfter: 0 })
              : cell;
          return tableCell(xml, { widthDxa: colWidths[cIdx], shading: shade });
        })
        .join('')}</w:tr>`;
    })
    .join('');

  return `<w:tbl>${tblPr}${tblGrid}${headerRow}${bodyRows}</w:tbl>`;
}

function buildStylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:sz w:val="22"/>
        <w:szCs w:val="22"/>
        <w:color w:val="1E293B"/>
        <w:lang w:val="en-US"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
    <w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="0" w:after="80"/><w:keepNext/></w:pPr>
    <w:rPr><w:b/><w:color w:val="1B365D"/><w:sz w:val="44"/><w:szCs w:val="44"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Subtitle">
    <w:name w:val="Subtitle"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="0" w:after="180"/><w:keepNext/></w:pPr>
    <w:rPr><w:color w:val="334155"/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="280" w:after="120"/><w:keepNext/><w:outlineLvl w:val="0"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="1B365D"/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="220" w:after="80"/><w:keepNext/><w:outlineLvl w:val="1"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="1E40AF"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading3">
    <w:name w:val="heading 3"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr><w:spacing w:before="160" w:after="60"/><w:keepNext/><w:outlineLvl w:val="2"/></w:pPr>
    <w:rPr><w:b/><w:color w:val="0F172A"/><w:sz w:val="23"/><w:szCs w:val="23"/></w:rPr>
  </w:style>
</w:styles>`;
}

/**
 * Generate an accessible OOXML Word (.docx) Uint8Array for either a draft or completed assessment.
 */
export function generateDocxBytes(assessment) {
  const progress = computeProgress(assessment);
  const unitName = getAssessmentDisplayName(assessment);
  const isCompleted = assessment.status === 'completed';
  const statusBanner = isCompleted
    ? `STATUS: COMPLETED SELF-ASSESSMENT${assessment.completedAt ? ` (Completed ${assessment.completedAt.slice(0, 10)})` : ''}`
    : `STATUS: DRAFT FOR REVIEW — IN PROGRESS (${progress.areasComplete} of ${progress.totalAreas} core areas and ${progress.audiencesComplete} of ${progress.totalAudiences} audiences answered)`;

  const body = [];

  body.push(paragraph(FRAMEWORK_META.title, { style: 'Title' }));
  body.push(
    paragraph(`${unitName} — ${isCompleted ? 'Completed Profile Report' : 'Draft Review Report'}`, {
      style: 'Subtitle',
    })
  );
  body.push(
    paragraph(statusBanner, {
      bold: true,
      color: isCompleted ? '14532D' : '7C2D12',
      shading: isCompleted ? 'DCFCE7' : 'FEF3C7',
      spaceAfter: 180,
    })
  );

  // 1. Assessment Details
  body.push(paragraph('1. Assessment Details', { style: 'Heading1' }));
  body.push(
    buildTable(
      ['Field', 'Details'],
      [
        ['Country, region or community', unitName],
        ['Unit of assessment', formatUnitType(assessment.meta.unitType)],
        ['Document status', isCompleted ? 'Completed' : 'Draft (in progress)'],
        ['Assessment date', assessment.meta.assessmentDate || 'Not specified'],
        ['Target horizon', assessment.meta.targetHorizon || '3 years'],
        ['Participating organizations and readers', assessment.meta.participants || 'Not specified'],
        ['Facilitator / contact', assessment.meta.facilitator || 'Not specified'],
        ['Context notes', assessment.meta.contextNotes || 'None recorded'],
        [
          'Completion overview',
          `${progress.areasComplete} of ${progress.totalAreas} core areas answered; ${progress.audiencesComplete} of ${progress.totalAudiences} audiences rated (${progress.percent}%).`,
        ],
      ],
      [3000, 6600]
    )
  );
  body.push(
    paragraph(
      'Note: This framework produces a profile, not a score. There is no overall total and no ranking between countries. Gaps between current stages and target stages are the starting point for discussing priorities.',
      { italic: true, spaceBefore: 120, spaceAfter: 160 }
    )
  );

  // Draft pending checklist
  if (!isCompleted && (progress.incompleteAreas.length > 0 || progress.incompleteAudiences.length > 0)) {
    body.push(paragraph('Items Still Pending Review (Draft Checklist)', { style: 'Heading2' }));
    if (progress.incompleteAreas.length > 0) {
      const pendingRows = progress.incompleteAreas.map(({ area, missing }) => [
        `${area.code}. ${area.title}`,
        area.groupFullTitle,
        `Missing: ${missing}`,
      ]);
      body.push(buildTable(['Area', 'Group', 'Remaining'], pendingRows, [3600, 2600, 3400]));
    }
    if (progress.incompleteAudiences.length > 0) {
      body.push(
        labelledParagraph(
          'Unrated audiences',
          progress.incompleteAudiences.map((a) => a.name).join('; '),
          { spaceAfter: 140 }
        )
      );
    }
  }

  // 2. Profile Summary & Priority Gaps
  body.push(paragraph('2. Profile Summary and Priority Gaps', { style: 'Heading1' }));

  if (progress.priorityGaps.length > 0) {
    body.push(paragraph('Areas with Gaps Between Current and Target Stage', { style: 'Heading2' }));
    const gapRows = progress.priorityGaps.map((g) => [
      `${g.area.code}. ${g.area.title}`,
      formatStageLabel(String(g.current)),
      formatStageLabel(String(g.target)),
      `+${g.gap} stage${g.gap === 1 ? '' : 's'}`,
      g.notes || '—',
    ]);
    body.push(
      buildTable(['Area', 'Current stage', 'Target stage', 'Gap', 'Notes'], gapRows, [
        2300, 1600, 1600, 1100, 3000,
      ])
    );
  } else {
    body.push(
      paragraph('No positive numeric gaps between current and target stages have been recorded yet.')
    );
  }

  if (progress.dontKnowAreas.length > 0) {
    body.push(paragraph("Areas Marked 'Don't know' (Needs Follow-Up Evidence)", { style: 'Heading2' }));
    for (const item of progress.dontKnowAreas) {
      body.push(
        labelledParagraph(
          `${item.area.code}. ${item.area.title}`,
          `Current: ${formatStageLabel(item.entry.current)} | Target: ${formatStageLabel(item.entry.target)}${item.entry.notes ? ` — ${item.entry.notes}` : ''}`
        )
      );
    }
  }

  // 3. Detailed Group-by-Group Profile
  body.push(paragraph('3. Detailed Self-Assessment by Group', { style: 'Heading1' }));

  for (const group of GROUPS) {
    body.push(paragraph(group.fullTitle, { style: 'Heading2' }));
    const groupRows = group.areas.map((area) => {
      const entry = assessment.areas[area.id] || { current: '', target: '', notes: '' };
      const gap = computeAreaGap(entry);
      const gapText = gap === null ? '—' : gap > 0 ? `+${gap}` : String(gap);
      const curDesc = area.stages[entry.current] ? `\n${area.stages[entry.current]}` : '';
      const tgtDesc = area.stages[entry.target] ? `\n${area.stages[entry.target]}` : '';

      const currentCell =
        paragraph(formatStageLabel(entry.current), { bold: true, spaceAfter: curDesc ? 40 : 0 }) +
        (curDesc ? paragraph(area.stages[entry.current], { spaceAfter: 0 }) : '');
      const targetCell =
        paragraph(formatStageLabel(entry.target), { bold: true, spaceAfter: tgtDesc ? 40 : 0 }) +
        (tgtDesc ? paragraph(area.stages[entry.target], { spaceAfter: 0 }) : '');

      return [
        paragraph(`${area.code}. ${area.title}`, { bold: true, spaceAfter: 0 }),
        currentCell,
        targetCell,
        gapText,
        entry.notes || '—',
      ];
    });

    body.push(
      buildTable(['Area', 'Current stage', 'Target stage', 'Gap', 'Evidence and notes'], groupRows, [
        1800, 2500, 2500, 800, 2000,
      ])
    );
  }

  // 4. Audiences Served
  body.push(paragraph('4. Audiences Served', { style: 'Heading1' }));
  const audienceRows = AUDIENCES.map((aud) => {
    const entry = assessment.audiences[aud.id] || { rating: '', notes: '' };
    return [aud.name, formatAudienceRating(entry.rating), entry.notes || '—'];
  });
  body.push(buildTable(['Audience', 'How well served', 'Notes'], audienceRows, [3200, 1800, 4600]));

  // 5. Agreed Priorities and Next Steps
  body.push(paragraph('5. Agreed Priorities and Next Steps', { style: 'Heading1' }));
  body.push(
    labelledParagraph(
      'Priority discussion summary',
      assessment.priorities.summary || 'Not yet recorded.'
    )
  );
  body.push(
    labelledParagraph(
      'Agreed next actions and responsibilities',
      assessment.priorities.topActions || 'Not yet recorded.'
    )
  );
  body.push(
    labelledParagraph(
      'Planned review date',
      assessment.priorities.nextReviewDate || 'Not specified.'
    )
  );

  // 6. Optional Framework Wording Feedback (from draft testing)
  const feedbackItems = ALL_AREAS.filter((a) => assessment.areas[a.id]?.wordingFeedback?.trim());
  if (feedbackItems.length > 0) {
    body.push(paragraph('6. Suggested Wording Changes to the Draft Framework', { style: 'Heading1' }));
    const fbRows = feedbackItems.map((area) => [
      `${area.code}. ${area.title}`,
      assessment.areas[area.id].wordingFeedback.trim(),
    ]);
    body.push(buildTable(['Area', 'Suggested rewording or comment'], fbRows, [3200, 6400]));
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${body.join('\n    ')}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1080" w:right="1080" w:bottom="1080" w:left="1080" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>`;

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>`;

  const wordRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:dcterms="http://purl.org/dc/terms/"
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>${escapeXml(`${FRAMEWORK_META.title} — ${unitName}`)}</dc:title>
  <dc:subject>${escapeXml(isCompleted ? 'Completed Self-Assessment Profile' : 'Draft Self-Assessment for Review')}</dc:subject>
  <dc:creator>${escapeXml(assessment.meta.facilitator || 'Accessible Reading Self-Assessment Tool')}</dc:creator>
  <dcterms:created xsi:type="dcterms:W3CDTF">${escapeXml(assessment.createdAt || new Date().toISOString())}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">${escapeXml(assessment.updatedAt || new Date().toISOString())}</dcterms:modified>
</cp:coreProperties>`;

  return createZip([
    { name: '[Content_Types].xml', content: contentTypesXml },
    { name: '_rels/.rels', content: relsXml },
    { name: 'word/document.xml', content: documentXml },
    { name: 'word/styles.xml', content: buildStylesXml() },
    { name: 'word/_rels/document.xml.rels', content: wordRelsXml },
    { name: 'docProps/core.xml', content: coreXml },
  ]);
}
