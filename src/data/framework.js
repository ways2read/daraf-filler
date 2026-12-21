/**
 * Accessible Reading Self-Assessment Framework
 * Framework specification reflecting feedback received at the Tokyo workshop and conference, November 2026.
 */

export const FRAMEWORK_META = {
  title: 'Accessible Reading Self-Assessment Framework',
  subtitle: 'Reflects feedback received at the Tokyo workshop and conference, November 2026',
  version: 'tokyo-nov-2026',
  intro:
    'This framework is intended to help a country or region agree where it stands on access to reading and learning materials for people with print disabilities and related access needs. It also helps the group identify what to prioritize next. It grew out of discussions in the DAISY Regional Networks and reflects feedback received at the Tokyo workshop and conference, November 2026.',
  purpose: [
    {
      label: 'What it measures',
      text: 'whether people who cannot read standard print can get the books, textbooks and information they need. That means at the same time, price and quality as everyone else, in their own language and in a format that works for them.',
    },
    {
      label: 'Unit of assessment',
      text: 'a country, or a region within a country (for example a state, or a language community).',
    },
    {
      label: 'Who takes part',
      text: "a mixed group reaching shared answers by consensus. This should include disabled people's organizations and print disabled readers, together with authorized entities, libraries and producers, the education ministry, publishers and anyone who funds the work.",
    },
    {
      label: 'What it produces',
      text: 'a profile, not a score. Each area gets a current stage and a target stage for three years from now. The gaps between the two are the starting point for discussing priorities. There is no overall total and no ranking between countries.',
    },
    {
      label: 'Scope and direction of travel',
      text: 'the core is the people covered by the Marrakesh Treaty. Areas and audiences for Deaf and hard of hearing readers and people with intellectual disabilities are included, because accessible publications increasingly carry sign language video, captions and easy-to-read versions. Any area can be marked N/A.',
    },
    {
      label: 'How the framework is structured',
      text: 'there are 16 core areas in five groups. Each area has a draft statement for every stage, for the group to test and reword.',
    },
  ],
  relatedFrameworks: [
    {
      name: 'G3ict DARE Index',
      assesses: "Countries' digital accessibility under the CRPD, in 137 countries",
      borrowed: 'Its split into commitments, capacity and outcomes, and its 0 to 5 implementation scale',
    },
    {
      name: 'W3C Accessibility Maturity Model',
      assesses: "Organizations' accessibility practice, at four levels",
      borrowed: 'Cumulative stages, evidence for each stage, a profile instead of a score',
    },
    {
      name: 'World Bank SABER',
      assesses: 'Education policy in countries at all income levels',
      borrowed: 'Stages that work across income levels',
    },
    {
      name: 'WHO assistive technology capacity assessment',
      assesses: 'National assistive technology systems, assessed with stakeholders',
      borrowed: 'Checking that people, policy, products, personnel and provision are all covered',
    },
    {
      name: 'UN Disability Inclusion Strategy',
      assesses: "UN entities' disability inclusion",
      borrowed: 'Plain-language ratings agreed through self-assessment',
    },
    {
      name: 'IFLA KPI Handbook',
      assesses: 'Libraries serving print-disabled people',
      borrowed: 'Possible evidence for the reach and distribution areas',
    },
  ],
};

export const STAGE_OPTIONS = [
  { value: '1', number: 1, shortLabel: '1. Absent or ad hoc', label: 'Stage 1: Absent or ad hoc' },
  { value: '2', number: 2, shortLabel: '2. Emerging', label: 'Stage 2: Emerging' },
  { value: '3', number: 3, shortLabel: '3. Established', label: 'Stage 3: Established' },
  { value: '4', number: 4, shortLabel: '4. Integrated', label: 'Stage 4: Integrated' },
  { value: '5', number: 5, shortLabel: '5. Leading', label: 'Stage 5: Leading' },
  { value: 'na', number: null, shortLabel: 'N/A', label: 'N/A (Not applicable)' },
  { value: 'dont_know', number: null, shortLabel: "Don't know", label: "Don't know" },
];

export const STAGE_BY_VALUE = Object.fromEntries(STAGE_OPTIONS.map((s) => [s.value, s]));

export const AUDIENCE_RATINGS = [
  { value: 'not_served', label: 'Not served' },
  { value: 'partly_served', label: 'Partly served' },
  { value: 'well_served', label: 'Well served' },
  { value: 'na', label: 'N/A' },
  { value: 'dont_know', label: "Don't know" },
];

export const AUDIENCE_RATING_BY_VALUE = Object.fromEntries(
  AUDIENCE_RATINGS.map((r) => [r.value, r])
);

export const UNIT_TYPES = [
  { value: 'country', label: 'Country' },
  { value: 'region', label: 'Region or state within a country' },
  { value: 'language_community', label: 'Language community' },
  { value: 'other', label: 'Other' },
];

export const GROUPS = [
  {
    id: 'group-a',
    letter: 'A',
    title: 'Foundations',
    fullTitle: 'A. Foundations',
    areas: [
      {
        id: 'area-1',
        code: '1',
        title: 'Copyright and the Marrakesh Treaty',
        stages: {
          '1': 'No copyright exception for people with print disabilities; rightsholders decide case by case.',
          '2': 'A narrow exception exists (for example braille only, or blind people only), or the Treaty is ratified but not yet in national law.',
          '3': 'The Marrakesh Treaty is ratified and in national law; authorized entities can make and share accessible copies, including across borders.',
          '4': 'Authorized entities use the exception routinely without legal doubt; no extra conditions such as commercial-availability checks or compensation get in the way.',
          '5': 'The exception goes beyond the Treaty minimum (for example all disabilities that affect reading, audiovisual works, sign language and easy-to-read versions); the law is reviewed with users.',
        },
      },
      {
        id: 'area-2',
        code: '2',
        title: 'Accessibility and education law',
        stages: {
          '1': 'Absence of laws or policies that require books, learning materials or digital content to be accessible.',
          '2': 'General disability rights law exists (for example the CRPD is ratified), but no specific duty for publishing, education or procurement.',
          '3': 'Specific duties exist: education authorities must provide accessible learning materials, and public bodies buy accessible content.',
          '4': 'Accessibility requirements apply to commercial e-books and reading software and are enforced, as under the European Accessibility Act.',
          '5': "The law is monitored and updated with disabled people's organizations, keeping up with new formats and AI.",
        },
      },
      {
        id: 'area-3',
        code: '3',
        title: 'Coordination and user involvement',
        stages: {
          '1': 'Organizations work separately; nobody has a shared picture of who does what.',
          '2': 'Informal contacts or a network exist, mostly among specialist organizations.',
          '3': "A recognized national body or forum coordinates producers, libraries and authorized entities and avoids duplication; disabled people's organizations take part.",
          '4': 'Coordination includes publishers, the education ministry and public libraries; a national plan with targets exists; readers shape priorities.',
          '5': 'The plan is reviewed against evidence, and the country shares its model with others in the region.',
        },
      },
    ],
  },
  {
    id: 'group-b',
    letter: 'B',
    title: 'Content',
    fullTitle: 'B. Content',
    areas: [
      {
        id: 'area-4',
        code: '4',
        title: 'Born accessible publishing',
        stages: {
          '1': 'Publishers are unaware of accessibility; e-books, where they exist, are not accessible.',
          '2': 'A few publishers produce accessible EPUB, usually through a pilot or a champion.',
          '3': 'Many major publishers produce accessible EPUB with accessibility metadata; DRM is accessible where used; training and support is available locally.',
          '4': 'Accessible publishing is normal practice in trade, education and government publishing; files are checked (for example with Ace by DAISY); specialist producers get publisher files routinely.',
          '5': 'Nearly all new titles are accessible at launch, including complex content; local publishers take part in standards work.',
        },
      },
      {
        id: 'area-5',
        code: '5',
        title: 'Production of converted accessible formats',
        stages: {
          '1': 'Little or no production; volunteers occasionally record or transcribe on request.',
          '2': 'One or a few organizations produce audio, braille or text formats in small volumes, slowly and in few languages.',
          '3': 'Production is planned against reader demand, uses international standards (DAISY, EPUB), and quality and turnaround are measured.',
          '4': 'Producers work from publisher files and use automation, including AI and synthetic speech, to raise volume and cut turnaround; skilled staff focus on complex content.',
          '5': 'Any requested title can be made accessible in a time readers find acceptable; producers share tools and files internationally.',
        },
      },
      {
        id: 'area-6',
        code: '6',
        title: 'Braille production',
        stages: {
          '1': 'Braille is produced in small volume; there is no agreed braille code for national languages.',
          '2': 'A braille code exists for the main language but is not fully documented; embossing capacity is limited, often in one place.',
          '3': 'A recognized authority maintains documented codes and formatting guidelines; national languages work in braille translation software such as Liblouis and Duxbury; core materials meet demand.',
          '4': 'Braille is produced from digital files, including electronic braille for refreshable displays; textbooks are available in braille whenever needed.',
          '5': 'Paper and electronic braille are available on demand, including math and science codes; braille literacy is actively promoted.',
        },
      },
      {
        id: 'area-7a',
        code: '7a',
        title: 'School learning materials',
        stages: {
          '1': 'Learners with print disabilities rarely have their textbooks; teachers or families adapt materials themselves.',
          '2': 'Some textbooks for some grades are converted, sometimes late, mostly for special schools.',
          '3': 'Education authorities plan and fund accessible textbooks at all school levels; most arrive by the start of term, including in inclusive schools.',
          '4': 'Textbooks are bought accessible from publishers, so learners get the same book at the same time; exams are accessible.',
          '5': 'All curriculum materials and digital learning platforms are accessible from the start, and learner outcomes are monitored.',
        },
      },
      {
        id: 'area-7b',
        code: '7b',
        title: 'Higher education materials',
        stages: {
          '1': 'Students with print disabilities in colleges and universities find, convert or pay for accessible copies of course materials themselves.',
          '2': 'Some universities have a disability service that converts reading lists on request, often late and only for some courses.',
          '3': 'Most universities have a disability service that provides accessible course materials on time; a shared national service or repository avoids each institution converting the same title.',
          '4': 'University libraries buy accessible e-books and journals with accessibility metadata; course materials and learning platforms are accessible from the start.',
          '5': 'Students with print disabilities enter and complete higher education at the same rate as their peers; accessibility is built into licences with academic publishers and monitored.',
        },
      },
      {
        id: 'area-8',
        code: '8',
        title: 'STEM content',
        stages: {
          '1': 'Math, science and technical content is not provided accessibly, or only as spoken descriptions from teachers.',
          '2': 'A few specialists produce some STEM materials, such as braille math or tactile diagrams; digital math is not supported.',
          '3': 'Math is produced in accessible digital form and read with speech and braille; images are described; tactile graphics are made for the core curriculum.',
          '4': 'Publishers deliver STEM content with accessible math, chemistry and described images; learners read and write math with mainstream tools.',
          '5': 'Learners with print disabilities take STEM subjects at the same rate as their peers; the country contributes to STEM accessibility tools and practice.',
        },
      },
    ],
  },
  {
    id: 'group-c',
    letter: 'C',
    title: 'Getting content to readers',
    fullTitle: 'C. Getting content to readers',
    areas: [
      {
        id: 'area-9',
        code: '9',
        title: 'Distribution and discovery',
        stages: {
          '1': 'Readers have no way to find out which accessible titles exist; supply depends on personal contact.',
          '2': 'A library or producer offers a catalogue and lending, mostly of physical formats, to readers in main cities.',
          '3': 'An online library lets registered readers search, download or stream titles; physical formats also reach rural readers.',
          '4': 'Accessible titles can be found in mainstream libraries and education platforms through accessibility metadata; registering is simple.',
          '5': 'Readers get what they need through the channel they choose, from a shared national catalogue, with personal support when needed.',
        },
      },
      {
        id: 'area-10',
        code: '10',
        title: 'International cooperation and exchange',
        stages: {
          '1': 'Readers cannot get titles from other countries.',
          '2': 'An authorized entity exists but is not yet connected to international exchange or not connected to readers. Some users use Bookshare International.',
          '3': 'The authorized entity has joined the ABC Global Book Service or otherwise imports titles from other countries.',
          '4': 'The country exports its own titles; readers use the ABC Beneficiary Application or similar directly; exchange with neighbors is routine.',
          '5': 'The country leads regional cooperation and shares tools, standards and training with others.',
        },
      },
      {
        id: 'area-11',
        code: '11',
        title: 'Reach',
        stages: {
          '1': 'Nobody knows how many people need accessible reading or how many are served.',
          '2': 'Estimates of need exist; mainly people already known to blindness organizations are served.',
          '3': 'Registered readers are counted and compared with estimated need; reach is growing, including outside the capital.',
          '4': 'At least half of the people who need the service are connected to it, across ages and disabilities.',
          '5': 'Reach is measured routinely for each audience group, and gaps are closed through targeted outreach.',
        },
      },
      {
        id: 'area-12',
        code: '12',
        title: 'Reading equity',
        stages: {
          '1': 'Print disabled readers are not asked whether titles arrive on time or at a fair price.',
          '2': "Readers' complaints and feedback about delays and cost are collected informally.",
          '3': 'Delivery times, cost to readers and satisfaction are measured regularly.',
          '4': 'Readers can buy accessible e-books commercially at the same price as print; most titles reach them at the same time as print.',
          '5': 'Parity in time, price and quality is monitored and maintained for every audience group.',
        },
      },
    ],
  },
  {
    id: 'group-d',
    letter: 'D',
    title: 'Reading',
    fullTitle: 'D. Reading',
    areas: [
      {
        id: 'area-13',
        code: '13',
        title: 'Reading solutions',
        stages: {
          '1': 'Few readers have devices or software that read accessible formats, and none support national languages.',
          '2': 'Some devices (audio players, laptops, braille displays) come through projects; costs are high and language support is limited.',
          '3': 'Affordable reading apps and devices work in national languages, including synthetic voices; a scheme provides or subsidizes devices.',
          '4': 'Mainstream phones, computers and reading apps handle accessible publications well in national languages; specialist devices are funded where needed.',
          '5': 'Readers choose freely among affordable solutions; local languages have high-quality voices and braille support.',
        },
      },
      {
        id: 'area-14',
        code: '14',
        title: 'Skills and support',
        stages: {
          '1': 'No training is available for readers, families, teachers or librarians.',
          '2': 'Training happens through occasional workshops or individual specialists.',
          '3': 'Readers get regular training in braille and digital reading skills; teachers and librarians are trained; help is available when things go wrong.',
          '4': 'Accessibility is part of teacher training, library qualifications and publishing courses.',
          '5': 'Readers themselves train others; professional development keeps pace with new technology.',
        },
      },
    ],
  },
  {
    id: 'group-e',
    letter: 'E',
    title: 'Sustaining',
    fullTitle: 'E. Sustaining',
    areas: [
      {
        id: 'area-15',
        code: '15',
        title: 'Funding and workforce',
        stages: {
          '1': 'Services depend on volunteers and one-off donations.',
          '2': 'Some short-term funding comes from donors or government; a few skilled staff carry the work.',
          '3': 'Government provides multi-year funding; there are enough trained staff for core services.',
          '4': 'Costs are shared with mainstream bodies such as publishers and education authorities, reducing dependence on specialist budgets; career paths exist.',
          '5': 'Funding is secure and linked to measured outcomes; the country invests in innovation.',
        },
      },
      {
        id: 'area-16',
        code: '16',
        title: 'Language coverage',
        stages: {
          '1': 'Accessible materials exist only in a dominant international language, not in the languages people learn and read in.',
          '2': 'Accessible materials exist in the main national language. It has a braille code and synthetic voice; other local languages may have neither.',
          '3': 'All official languages have regular production of accessible materials, a documented braille code and at least one synthetic voice.',
          '4': 'Local languages used in schools also have accessible materials, braille tables and synthetic voices, and mainstream reading tools support them.',
          '5': 'Readers can get accessible content in every language they learn and read in, with good-quality voices and braille; the country shares language resources such as voices and braille tables openly.',
        },
      },
    ],
  },
];

export const ALL_AREAS = GROUPS.flatMap((group) =>
  group.areas.map((area) => ({
    ...area,
    groupId: group.id,
    groupLetter: group.letter,
    groupTitle: group.title,
    groupFullTitle: group.fullTitle,
  }))
);

export const AUDIENCES_INTRO =
  "This grid shows who the system works for and who it leaves out. Many countries serve blind readers well and barely reach dyslexic readers or people with intellectual disabilities. The group picks a rating for each audience (not served, partly served, well served, N/A, don't know), and the gaps feed into the priority discussion.";

export const AUDIENCES = [
  { id: 'aud-blind', name: 'Blind' },
  { id: 'aud-low-vision', name: 'Low vision' },
  { id: 'aud-deafblind', name: 'Deafblind' },
  { id: 'aud-dyslexia', name: 'Dyslexia and other specific learning disabilities' },
  {
    id: 'aud-physical',
    name: 'Physical disabilities that prevent holding a book or turning pages',
  },
  { id: 'aud-intellectual', name: 'Intellectual disabilities' },
  { id: 'aud-deaf-sign', name: 'Deaf sign language users' },
  { id: 'aud-hard-of-hearing', name: 'Hard of hearing' },
  { id: 'aud-older', name: 'Older people with age-related sight loss' },
];

export const NAV_SECTIONS = [
  { id: 'setup', label: 'Setup & Context', shortLabel: 'Setup', kind: 'setup' },
  ...GROUPS.map((g) => ({
    id: g.id,
    label: g.fullTitle,
    shortLabel: `${g.letter}. ${g.title}`,
    kind: 'group',
  })),
  { id: 'audiences', label: 'Audiences Served', shortLabel: 'Audiences', kind: 'audiences' },
  { id: 'profile', label: 'Profile & Priorities', shortLabel: 'Profile', kind: 'profile' },
  { id: 'export', label: 'Save & Export', shortLabel: 'Export', kind: 'export' },
  { id: 'guide', label: 'Framework Guide', shortLabel: 'Guide', kind: 'guide' },
];
