import assert from 'node:assert/strict';
import test from 'node:test';
import { createWixDraftPayload } from '../src/lib/wix-draft-payload.ts';
import { MAX_IMAGE_DISPLAY_HEIGHT } from '../src/lib/ricos-image-layout.ts';

test('editor styling survives normalization and Ricos conversion', () => {
  const document = articleBodyToDocument('Example', () => 'styled');
  const paragraph = document.blocks[0];
  paragraph.text = '<b><i><color value="#123456"><highlight value="#FFFF00">Text</highlight></color></i></b> <a href="https://example.com/">Link</a>';
  paragraph.style.lineHeight = 1.5;
  paragraph.style.indentation = 2;
  const normalized = parseArticleDocument(document);
  const node = articleDocumentToRichContent(normalized).nodes[0];
  assert.equal(node.paragraphData.textStyle.lineHeight, '1.5');
  assert.equal(node.paragraphData.indentation, 2);
  const text = node.nodes.find((run) => run.textData.text === 'Text').textData.decorations;
  assert.ok(text.some((decoration) => decoration.type === 'BOLD'));
  assert.ok(text.some((decoration) => decoration.type === 'ITALIC'));
  assert.deepEqual(text.find((decoration) => decoration.type === 'COLOR').colorData,
    { foreground: '#123456', background: '#FFFF00' });
  const link = node.nodes.find((run) => run.textData.text === 'Link').textData.decorations;
  assert.equal(link.find((decoration) => decoration.type === 'LINK').linkData.link.url, 'https://example.com/');
});

test('image links and gallery layouts survive normalization and Ricos conversion', () => {
  const base = articleBodyToDocument('Example', () => 'base');
  const media = { id: 'photo', url: 'https://static.wixstatic.com/media/photo', name: 'photo.png',
    mimeType: 'image/png', uploadToken: 'c30d6826-5de3-4ef6-8f4d-e7fa80c05358', width: 100, height: 80 };
  const image = { id: 'image', type: 'image', media, altText: 'Photo', caption: 'Caption',
    alignment: 'CENTER', width: 'CONTENT', textWrap: false, link: 'https://example.com/' };
  const gallery = { id: 'gallery', type: 'gallery', columns: 2, layout: 'MASONRY',
    items: [{ mediaId: 'photo', width: 100, height: 80, altText: 'Photo' }] };
  const nodes = articleDocumentToRichContent({ ...base, blocks: [image, gallery] }).nodes;
  assert.equal(nodes[0].imageData.link.url, 'https://example.com/');
  assert.equal(nodes[1].galleryData.options.layout.type, 'MASONRY');
});

test('image containers cap rendered height and preserve block layout in preview and payload', () => {
  const base = articleBodyToDocument('Example', () => 'base');
  const media = { id: 'photo', url: 'https://static.wixstatic.com/media/photo', name: 'photo.png',
    mimeType: 'image/png', uploadToken: 'c30d6826-5de3-4ef6-8f4d-e7fa80c05358', width: 1600, height: 1200 };
  const cases = [
    ['LEFT', 'SMALL', true, 370],
    ['CENTER', 'CONTENT', false, 693],
    ['RIGHT', 'ORIGINAL', true, 693],
    ['LEFT', 'FULL_WIDTH', false, 693],
  ];

  for (const [alignment, width, textWrap, expectedWidth] of cases) {
    const image = { id: 'image', type: 'image', media, altText: 'Photo', caption: 'Caption',
      alignment, width, textWrap };
    const document = { ...base, blocks: [image] };
    const preview = articleDocumentToRichContent(document);
    const payload = createWixDraftPayload({
      title: 'Title', memberId: 'member', metaDescription: '', featured: false, hashtags: [], seoKeywords: [],
    }, articleDocumentToRichContent(document));
    const node = preview.nodes[0];
    const container = node.imageData.containerData;
    const cappedWidth = Number(container.width.custom);

    assert.deepEqual(node, payload.richContent.nodes[0]);
    assert.equal(container.width.custom, String(expectedWidth));
    assert.equal(container.alignment, alignment);
    assert.equal(container.textWrap, textWrap);
    assert.ok(cappedWidth * media.height / media.width <= MAX_IMAGE_DISPLAY_HEIGHT);
    assert.equal(node.imageData.image.width, media.width);
    assert.equal(node.imageData.image.height, media.height);
  }
});

test('button alignment and text wrapping survive normalization, preview, and Wix draft payload', () => {
  const base = articleBodyToDocument('Example', () => 'base');
  const payloadMetadata = {
    title: 'Title', memberId: 'member', metaDescription: '', featured: false, hashtags: [], seoKeywords: [],
  };

  for (const alignment of ['LEFT', 'CENTER', 'RIGHT']) {
    for (const textWrap of [false, true]) {
      const button = {
        id: 'button', type: 'button', text: 'Shop', url: 'https://example.com', target: 'BLANK',
        alignment, textWrap,
      };
      const normalized = parseArticleDocument({ ...base, blocks: [button] });
      assert.equal(normalized.blocks[0].alignment, alignment);
      assert.equal(normalized.blocks[0].textWrap, textWrap);

      const preview = articleDocumentToRichContent(normalized);
      const payload = createWixDraftPayload(payloadMetadata, preview);
      const node = preview.nodes[0];

      assert.equal(node.type, 'BUTTON');
      assert.deepEqual(node.buttonData.containerData, {
        width: { size: 'CONTENT' }, alignment, textWrap,
      });
      assert.deepEqual(payload.richContent.nodes[0], node);
    }
  }

  const legacy = parseArticleDocument({
    ...base,
    blocks: [{ id: 'legacy-button', type: 'button', text: 'Shop', url: 'https://example.com', target: 'BLANK' }],
  });
  assert.equal(legacy.blocks[0].alignment, 'CENTER');
  assert.equal(legacy.blocks[0].textWrap, false);
  assert.deepEqual(articleDocumentToRichContent(legacy).nodes[0].buttonData.containerData, {
    width: { size: 'CONTENT' }, alignment: 'CENTER', textWrap: false,
  });
});

test('block colors and nested inline highlights produce Wix color decorations', () => {
  const document = articleBodyToDocument('Plain', () => 'colors');
  const block = document.blocks[0];
  block.style.color = '#123456';
  block.style.backgroundColor = '#ABCDEF';
  block.text = 'Plain ==<color value="#654321">marked</color>== and <color value="#112233"><highlight value="#FFFF00">both</highlight></color>';
  const paragraph = articleDocumentToRichContent(document).nodes[0];
  assert.equal(paragraph.style.backgroundColor, '#ABCDEF');
  const colorFor = (text) => paragraph.nodes.find((node) => node.textData?.text === text)
    .textData.decorations.find((decoration) => decoration.type === 'COLOR').colorData;
  assert.equal(colorFor('Plain ').foreground, '#123456');
  assert.deepEqual(colorFor('marked'), { foreground: '#654321', background: '#FFFF00' });
  assert.deepEqual(colorFor('both'), { foreground: '#112233', background: '#FFFF00' });
});

test('the installed Wix viewer renders foreground and highlight colors', async () => {
  const [{ createElement }, { renderToStaticMarkup }, { RicosViewer, quickStartViewerPlugins }] = await Promise.all([
    import('react'), import('react-dom/server'), import('@wix/ricos/viewer'),
  ]);
  const document = articleBodyToDocument('<highlight value="#FFFF00"><color value="#123456">marked</color></highlight>', () => 'colors');
  const content = articleDocumentToRichContent(document);
  const html = renderToStaticMarkup(createElement(RicosViewer, {
    content, plugins: quickStartViewerPlugins(), shouldNormalizeRichContent: false,
  }));
  assert.match(html, /color:#123456/);
  assert.match(html, /background-color:#FFFF00/i);
  assert.match(html, /marked/);
});

test('HTML and individual FAQ items retain viewer-ready data and unique IDs', () => {
  const markup = '<div style="padding:16px;border:2px solid #15ff00;background:#111;color:#fff;">Test</div>';
  const document = articleBodyToDocument('Intro', () => 'intro');
  document.blocks.push(
    { id: 'html', type: 'html', source: 'HTML', content: markup, width: 600, height: 300 },
    { id: 'faq', type: 'faq', expandOnlyOne: false, initialExpandedItems: 'NONE', items: [
      { question: 'First?', answer: 'One.' }, { question: 'Second?', answer: 'Two.' },
    ] },
  );
  const content = articleDocumentToRichContent(document);
  const html = content.nodes.find((node) => node.type === 'HTML').htmlData;
  assert.equal(html.source, 'HTML');
  assert.equal(html.html, markup);
  assert.ok(Number(html.containerData.height.custom) > 0);
  const faq = content.nodes.find((node) => node.type === 'COLLAPSIBLE_LIST');
  assert.equal(faq.collapsibleListData.expandOnlyOne, false);
  assert.ok(faq.nodes.every((item) => item.id));
  assert.equal(new Set(faq.nodes.map((item) => item.id)).size, 2);
  assert.deepEqual(createWixDraftPayload({ title: 'Test', memberId: 'member', metaDescription: '', featured: false,
    hashtags: [], seoKeywords: [] }, content).richContent, content);
});

test('Ricos export handles fashion blocks and legacy styling', () => {
  const document = articleBodyToDocument('## Collection\n\nA <u>detail</u> and ~~old~~ and ==new==.', (() => {
    let id = 0;
    return () => String(++id);
  })());
  document.blocks[0].style.textAlignment = 'CENTER';
  document.blocks[0].style.color = '#123456';
  document.blocks[0].style.paddingBottom = 12;
  document.blocks.push(
    { id: 'list', type: 'list', ordered: true, items: ['Look one'], style: document.blocks[0].style },
    { id: 'divider', type: 'divider', lineStyle: 'DASHED', width: 'SMALL', alignment: 'LEFT' },
    { id: 'button', type: 'button', text: 'Shop', url: 'https://example.com', target: 'BLANK' },
    { id: 'faq', type: 'faq', items: [{ question: 'Size?', answer: 'Regular.' }], expandOnlyOne: true },
    { id: 'video', type: 'video', mediaId: 'video/example', duration: 10, thumbnailId: '', width: 100, height: 100 },
    { id: 'audio', type: 'audio', mediaId: 'mp3/example', name: 'Track', authorName: '', disableDownload: true },
    { id: 'gallery', type: 'gallery', items: [{ mediaId: 'image', width: 100, height: 100, altText: 'Look' }], columns: 2 },
    { id: 'table', type: 'table', rows: [['Size', 'Fit'], ['S', 'Slim']] },
    { id: 'html', type: 'html', source: 'HTML', content: '<p>Collection</p>', width: 600, height: 300 },
  );
  const nodes = articleDocumentToRichContent(document).nodes;
  assert.equal(nodes[0].headingData.textStyle.textAlignment, 'CENTER');
  assert.ok(nodes[0].nodes[0].textData.decorations.some((d) => d.type === 'COLOR' && d.colorData.foreground === '#123456'));
  for (const type of ['ORDERED_LIST', 'DIVIDER', 'BUTTON', 'COLLAPSIBLE_LIST', 'VIDEO', 'AUDIO', 'GALLERY', 'TABLE', 'HTML']) {
    assert.ok(nodes.some((node) => node.type === type), type);
  }
  const json = JSON.stringify(nodes);
  for (const decoration of ['UNDERLINE', 'STRIKETHROUGH', 'background']) assert.ok(json.includes(decoration));
  assert.ok(nodes.some((node) => node.type === 'PARAGRAPH' && !node.nodes));
  assert.ok(!json.includes('paddingBottom'));
  assert.throws(() => parseArticleDocument({ ...document, blocks: [{ id: 'bad', type: 'table', rows: [['a'], ['b', 'c']] }] }));
});

test('Wix draft payload includes rich content and SEO metadata', () => {
  const richContent = { nodes: [{ type: 'PARAGRAPH' }] };
  const payload = createWixDraftPayload({
    title: 'Garden guide',
    memberId: 'example-member',
    metaDescription: 'A simple guide.',
    seoSlug: 'garden-guide',
    featured: false,
    hashtags: ['gardening'],
    seoKeywords: ['garden', 'plants'],
  }, richContent);
  assert.deepEqual(payload.richContent, richContent);
  assert.deepEqual(payload.seoData.settings.keywords, [
    { term: 'garden', isMain: true },
    { term: 'plants', isMain: false },
  ]);
  assert.equal(payload.seoData.tags[0].props.content, payload.excerpt);
  assert.equal(payload.seoSlug, 'garden-guide');
});
import {
  ApiError,
  getActiveWixToken,
  requireApprovedMember,
  requirePrivilegedDashboardUser,
  requireWixSubject,
} from '../src/lib/server/authorization-core.ts';
import {
  articleToEditableBody,
  bodyToRichContent,
  InputValidationError,
  parseBlogBrief,
  parseDraftSubmission,
  parseGeneratedArticle,
} from '../src/lib/blog-content.ts';
import {
  addGeneratedBlocks,
  applyImageUpload,
  articleBodyToDocumentWithMedia,
  articleBodyToDocument,
  articleDocumentToPlainText,
  articleDocumentToRichContent,
  parseArticleDocument,
} from '../src/lib/article-document.ts';
import { applyVideoUpload, applyThumbnailUpload, applyGalleryUpload } from '../src/lib/ricos-extended.ts';
import { normalizeGeneratedBlocks, validateGeneratedBlocks } from '../src/lib/generated-blocks.ts';
import { htmlPreviewFrame } from '../src/lib/html-preview.ts';
import { createSubmissionGate } from '../src/lib/server/draft-submissions.ts';
import { AI_GENERATION_TIMEOUT_MS, AiProviderError, generateBlogArticle } from '../src/lib/server/generate-blog-article.ts';
import { isWixBlogInstalled } from '../src/lib/server/wix-blog-installation.ts';
import { getMediaFileInfo } from '../src/lib/media-file-types.ts';
import {
  extractResearchPage,
  loadResearchSources,
  loadResearchSourcesIndividually,
  MAX_RESEARCH_PDF_PAGES,
  MAX_RESEARCH_RESPONSE_BYTES,
  parseResearchLinkEntries,
} from '../src/lib/server/research-sources.ts';
import { parseMediaReferences, parseDraftMediaInputs } from '../src/lib/server/media-references.ts';
import { ARTICLE_TEMPLATES, DEFAULT_ARTICLE_DESIGN, parseArticleDesign } from '../src/lib/article-layout.ts';
import {
  RESEARCH_NETWORK_DIAGNOSTICS_BUILD,
  runResearchNetworkDiagnostics,
} from '../src/lib/server/research-network-diagnostics.ts';

const memberToken = (overrides = {}) => ({
  active: true,
  subjectType: 'MEMBER',
  subjectId: 'member-from-signed-wix-token',
  siteId: 'site-id',
  ...overrides,
});

const userToken = (overrides = {}) => ({
  active: true,
  subjectType: 'USER',
  subjectId: 'dashboard-user-id',
  siteId: 'site-id',
  ...overrides,
});

test('Wix Blog installation detection accepts the installed-app slug and catalog ID', () => {
  assert.equal(isWixBlogInstalled(['members_about', 'blog', 'members_area']), true);
  assert.equal(isWixBlogInstalled(['14bcded7-0066-7c35-14d7-466cb3f09103']), true);
  assert.equal(isWixBlogInstalled([' BLOG ']), true);
  assert.equal(isWixBlogInstalled(['members_area', 'members_about']), false);
  assert.equal(isWixBlogInstalled(undefined), false);
});

const validArticle = () => ({
  title: 'A Practical Guide to Better Sleep',
  introduction: 'Small habits can make bedtime more consistent.',
  sections: [
    { heading: 'Build a steady routine', body: 'Choose a regular time to wind down.', layout: 'standard' },
    { heading: 'Make the room comfortable', body: 'Reduce light and noise where possible.', layout: 'standard' },
  ],
  conclusion: 'Start with one change and keep it manageable.',
  metaDescription: 'Simple ways to build a calmer, more consistent sleep routine.',
  seoKeywords: ['sleep routine', 'better sleep'],
});

const requiredBlocks = () => [
  { type: 'ordered_list', items: ['Choose a bedtime', 'Dim the lights'] },
  { type: 'divider' },
  { type: 'button', text: 'Learn more', url: 'https://example.com/guide' },
  { type: 'faq', items: [{ question: 'When?', answer: 'At a steady time.' }] },
  { type: 'table', rows: [['Habit', 'Benefit'], ['Routine', 'Consistency']] },
];
const validGeneratedArticle = () => ({ ...validArticle(), blocks: requiredBlocks() });

test('uploaded video, optional thumbnail and gallery IDs survive a document round trip', () => {
  const media = { id: 'media/photo.png', url: 'https://static.wixstatic.com/media/photo.png', name: 'photo.png', width: 640, height: 480 };
  const video = applyVideoUpload({ id: 'video', type: 'video', mediaId: '', duration: 0, thumbnailId: '', width: 1280, height: 720, autoPlay: true },
    { id: 'video/movie', url: 'https://static.wixstatic.com/video/movie', name: 'movie.mp4', durationSeconds: 12 });
  const withThumbnail = applyThumbnailUpload(video, media);
  const gallery = applyGalleryUpload({ id: 'gallery', type: 'gallery', columns: 2, items: [{ mediaId: '', width: 1, height: 1, altText: 'Photo' }] }, 0, media);
  const base = articleBodyToDocument('Intro', () => 'intro');
  const image = applyImageUpload({ id: 'image', type: 'image', altText: 'Photo', caption: '', alignment: 'CENTER', width: 'CONTENT', textWrap: false },
    { ...media, mimeType: 'image/png', uploadToken: 'c30d6826-5de3-4ef6-8f4d-e7fa80c05358' });
  const imageNode = articleDocumentToRichContent({ ...base, blocks: [image] }).nodes[0];
  assert.equal(imageNode.imageData.image.src.id, media.id);
  const document = parseArticleDocument(JSON.parse(JSON.stringify({ ...base, blocks: [...base.blocks, withThumbnail, gallery] })));
  const nodes = articleDocumentToRichContent(document).nodes;
  assert.equal(nodes.find((node) => node.type === 'VIDEO').videoData.options.autoPlay, true);
  assert.equal(nodes.find((node) => node.type === 'VIDEO').videoData.video.src.id, 'video/movie');
  assert.equal(nodes.find((node) => node.type === 'VIDEO').videoData.thumbnail.src.id, media.id);
  assert.equal(nodes.find((node) => node.type === 'GALLERY').galleryData.items[0].image.media.src.id, media.id);
  const noThumbnail = articleDocumentToRichContent({ ...base, blocks: [video] }).nodes[0].videoData;
  assert.equal(noThumbnail.thumbnail, undefined);
});

test('table formatting, cell image and FAQ settings serialize only supported Ricos fields', () => {
  const base = articleBodyToDocument('Intro', () => 'intro');
  const document = { ...base, blocks: [
    { id: 'table', type: 'table', backgroundColor: '#FFFFFF', borderColor: '#112233', borderWidth: 2,
      rows: [[{ text: '**Bold** *Italic* <u>Under</u> ~~Strike~~ <color value="#123456">Color</color> <highlight value="#FFFF00">Highlight</highlight>',
        alignment: 'CENTER', backgroundColor: '#ABCDEF', borderColor: '#445566', borderWidth: 3,
        image: { mediaId: 'photo.png', width: 100, height: 80, altText: 'Photo' } }]] },
    { id: 'faq', type: 'faq', items: [{ question: 'Question', answer: 'Answer' }], expandOnlyOne: true,
      initialExpandedItems: 'FIRST', direction: 'RTL', isQapageData: true, borderColor: '#FF0000', borderWidth: 3 },
  ] };
  const nodes = articleDocumentToRichContent(JSON.parse(JSON.stringify(document))).nodes;
  const cell = nodes[0].nodes[0].nodes[0];
  assert.equal(cell.tableCellData.cellStyle.backgroundColor, '#ABCDEF');
  assert.deepEqual(cell.tableCellData.borderColors, { top: '#445566', right: '#445566', bottom: '#445566', left: '#445566' });
  assert.equal(cell.tableCellData.borderWidths.top, 3);
  assert.equal(cell.nodes[0].paragraphData.textStyle.textAlignment, 'CENTER');
  const decorations = cell.nodes[0].nodes.flatMap((node) => node.textData.decorations);
  for (const type of ['BOLD', 'ITALIC', 'UNDERLINE', 'STRIKETHROUGH', 'COLOR']) assert.ok(decorations.some((d) => d.type === type));
  assert.ok(decorations.some((d) => d.colorData?.background === '#FFFF00'));
  assert.equal(cell.nodes[1].imageData.image.src.id, 'photo.png');
  assert.deepEqual(nodes[1].collapsibleListData, {
    containerData: { width: { size: 'CONTENT' }, alignment: 'CENTER' }, expandOnlyOne: true,
    initialExpandedItems: 'FIRST', direction: 'RTL', isQapageData: true,
  });
});

test('generated blocks require all non-media types and exactly matching available media kinds', async () => {
  const refs = [{ id: 'image', kind: 'image' }, { id: 'video', kind: 'video' }, { id: 'audio', kind: 'audio' }];
  const mediaBlocks = [{ type: 'image', referenceId: 'image', altText: 'Photo' }, { type: 'gallery', referenceIds: ['image'] },
    { type: 'video', referenceId: 'video' }, { type: 'audio', referenceId: 'audio' }];
  assert.deepEqual(validateGeneratedBlocks(requiredBlocks(), []), requiredBlocks());
  assert.throws(() => validateGeneratedBlocks(requiredBlocks().slice(1), []));
  assert.throws(() => validateGeneratedBlocks([...requiredBlocks(), ...mediaBlocks], []));
  assert.throws(() => validateGeneratedBlocks(requiredBlocks(), refs));
  assert.throws(() => validateGeneratedBlocks([...requiredBlocks(), ...mediaBlocks.map((b) => b.type === 'video' ? { ...b, referenceId: 'image' } : b)], refs));
  const blocks = validateGeneratedBlocks([...requiredBlocks(), ...mediaBlocks], refs);
  const image = { id: 'photo.png', url: 'https://static.wixstatic.com/media/photo.png', name: 'photo.png', mimeType: 'image/png',
    uploadToken: 'c30d6826-5de3-4ef6-8f4d-e7fa80c05358', width: 640, height: 480 };
  let id = 0;
  const doc = addGeneratedBlocks(articleBodyToDocument('Intro', () => String(++id)), blocks, [{ referenceId: 'image', media: image }],
    [{ referenceId: 'video', kind: 'video', id: 'video/movie', url: 'https://example.com/movie', name: 'movie' },
      { referenceId: 'audio', kind: 'audio', id: 'mp3/track', url: 'https://example.com/track', name: 'track' }], () => String(++id));
  const nodes = articleDocumentToRichContent(doc).nodes;
  for (const type of ['ORDERED_LIST', 'DIVIDER', 'BUTTON', 'COLLAPSIBLE_LIST', 'TABLE', 'IMAGE', 'VIDEO', 'AUDIO', 'GALLERY']) {
    assert.ok(nodes.some((node) => node.type === type), type);
  }
  const repaired = await generateBlogArticle({ topic: 'sleep', audience: 'adults', tone: 'practical', instructions: 'Guide', seoKeywords: [] },
    { model: 'test', generateStructuredOutput: async () => ({ output: { ...validArticle(), blocks: [], mediaPlacements: [] } }) });
  assert.deepEqual(new Set(repaired.blocks.map((block) => block.type)), new Set(['ordered_list', 'divider', 'button', 'faq', 'table']));
});

test('signed-out and expired Wix tokens are rejected', async () => {
  await assert.rejects(
    getActiveWixToken(async () => { throw new Error('no Wix token'); }),
    (error) => error instanceof ApiError && error.status === 401,
  );

  await assert.rejects(
    getActiveWixToken(async () => memberToken({ active: false })),
    (error) => error instanceof ApiError && error.status === 401,
  );
});

test('site member identity comes from the Wix token and unapproved members are denied', async () => {
  const token = await getActiveWixToken(async () => memberToken());
  const member = requireWixSubject(token, 'MEMBER');
  assert.equal(member.memberId, 'member-from-signed-wix-token');

  await assert.rejects(
    requireApprovedMember(token, async () => false),
    (error) => error instanceof ApiError && error.status === 403,
  );
});

test('approval service failures fail closed and approved members are accepted', async () => {
  const token = await getActiveWixToken(async () => memberToken());

  await assert.rejects(
    requireApprovedMember(token, async () => { throw new Error('collection unavailable'); }),
    (error) => error instanceof ApiError && error.status === 503,
  );

  const member = await requireApprovedMember(token, async (memberId) => {
    assert.equal(memberId, 'member-from-signed-wix-token');
    return true;
  });
  assert.equal(member.memberId, 'member-from-signed-wix-token');
});

test('site members cannot use administrator operations; Wix privileged access is required', async () => {
  const memberTokenInfo = await getActiveWixToken(async () => memberToken());
  let privilegeChecks = 0;

  await assert.rejects(
    requirePrivilegedDashboardUser(memberTokenInfo, async () => {
      privilegeChecks += 1;
      return true;
    }),
    (error) => error instanceof ApiError && error.status === 403,
  );
  assert.equal(privilegeChecks, 0);

  const userTokenInfo = await getActiveWixToken(async () => userToken());
  await assert.rejects(
    requirePrivilegedDashboardUser(userTokenInfo, async () => false),
    (error) => error instanceof ApiError && error.status === 403,
  );

  const administrator = await requirePrivilegedDashboardUser(userTokenInfo, async () => true);
  assert.equal(administrator.userId, 'dashboard-user-id');
});

test('brief validation requires all core fields and accepts optional SEO keywords', () => {
  assert.throws(() => parseBlogBrief({ topic: 'sleep' }), InputValidationError);

  const brief = parseBlogBrief({
    topic: 'Better sleep habits',
    audience: 'Adults with busy schedules',
    tone: 'Warm and practical',
    instructions: 'Cover evening routines and bedroom conditions.',
    seoKeywords: 'sleep routine, better sleep',
  });
  assert.deepEqual(brief.seoKeywords, ['sleep routine', 'better sleep']);
  assert.deepEqual(parseBlogBrief({
    topic: 'sleep', audience: 'adults', tone: 'friendly', instructions: 'Keep it simple.',
  }).seoKeywords, []);
});

test('generated article is server-validated and converted into an editable body', () => {
  const article = parseGeneratedArticle(validArticle());
  const body = articleToEditableBody(article);
  assert.match(body, /## Introduction/);
  assert.match(body, /## Build a steady routine/);
  assert.match(body, /## Conclusion/);

  assert.throws(() => parseGeneratedArticle({ ...validArticle(), sections: [] }), InputValidationError);
  assert.throws(() => parseGeneratedArticle({ ...validArticle(), title: 'x'.repeat(201) }), InputValidationError);
});

test('draft validation ignores client-supplied identity and builds Ricos headings and paragraphs', () => {
  const submission = parseDraftSubmission({
    submissionId: 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357',
    memberId: 'forged-member-id',
    title: validArticle().title,
    body: '## Introduction\n\nFirst paragraph.\n\n## Conclusion\n\nLast paragraph.',
    metaDescription: validArticle().metaDescription,
    seoKeywords: validArticle().seoKeywords,
  });

  assert.equal('memberId' in submission, false);
  const richContent = bodyToRichContent(submission.body);
  assert.equal(richContent.nodes[0]?.type, 'HEADING');
  assert.equal(richContent.nodes[1]?.type, 'PARAGRAPH');
  assert.equal(richContent.nodes.some((node) => node.type === 'HEADING'), true);
});

test('same member submission ID shares an in-flight or successful draft result', async () => {
  const gate = createSubmissionGate(60_000);
  let calls = 0;
  const create = async () => {
    calls += 1;
    await new Promise((resolve) => setTimeout(resolve, 10));
    return { draftId: 'draft-123', status: 'UNPUBLISHED' };
  };

  const [first, duplicate] = await Promise.all([
    gate('member-1', 'submission-1', create, 0),
    gate('member-1', 'submission-1', create, 0),
  ]);
  assert.deepEqual(first, duplicate);
  assert.equal(calls, 1);

  await gate('member-2', 'submission-1', create, 0);
  assert.equal(calls, 2);
});

test('Wix AI generation uses the managed provider and requests a structured article object', async () => {
  let callArgs = null;
  const result = await generateBlogArticle(
    { topic: 'sleep', audience: 'adults', tone: 'practical', instructions: 'Keep it useful.', seoKeywords: [] },
    {
      model: 'gpt-5-mini',
      generateStructuredOutput: async (args) => {
        callArgs = args;
        return { output: { ...validGeneratedArticle(), mediaPlacements: [] } };
      },
    },
  );

  assert.equal(typeof callArgs.system, 'string');
  assert.match(callArgs.system, /valid JSON object/);
  assert.match(callArgs.system, /seoKeywords max 5 strings/);
  assert.match(callArgs.system, /title 1-200 chars/);
  assert.match(callArgs.system, /Never use em-dashes/);
  assert.match(callArgs.system, /under 30000 chars/);
  assert.equal(callArgs.schema.safeParse(validGeneratedArticle()).success, true);
  assert.equal(callArgs.schema.safeParse({ ...validGeneratedArticle(), unexpected: true }).success, false);
  assert.equal(callArgs.prompt, JSON.stringify({
    topic: 'sleep', audience: 'adults', tone: 'practical', instructions: 'Keep it useful.', seoKeywords: [],
  }));
  assert.equal(callArgs.maxOutputTokens, 6000);
  assert.deepEqual(result, validGeneratedArticle());
});

test('site context supplements the global prompt only when populated', async () => {
  const brief = { topic: 'sleep', audience: 'adults', tone: 'practical', instructions: 'Keep it useful.', seoKeywords: [] };
  const capture = async (siteContext) => {
    let received;
    await generateBlogArticle(brief, {
      model: 'test', siteContext,
      generateStructuredOutput: async (args) => {
        received = args;
        return { output: { ...validGeneratedArticle(), mediaPlacements: [] } };
      },
    });
    return received;
  };
  const empty = await capture('  ');
  const populated = await capture('Use a warm tone. Link to /about.');
  assert.equal(empty.prompt, JSON.stringify(brief));
  assert.equal(populated.system, empty.system + '\nSite-specific instructions (follow for voice, audience, formatting preferences, banned words, and CTA card styling/copy/links on this site; do not override the required JSON structure, character limits, no-em-dash rule, or citation rules):\nUse a warm tone. Link to /about.');
  assert.match(populated.system, /valid JSON object/);
  assert.equal(populated.prompt, empty.prompt);
});

test('Wix AI structured-output schema avoids duplicate media placement metadata', async () => {
  const brief = {
    topic: 'small-apartment houseplants',
    audience: 'first-time plant owners',
    tone: 'friendly and practical',
    instructions: 'Explain easy plant care for small homes.',
    seoKeywords: ['low-maintenance houseplants'],
  };
  let capturedSchema;
  let capturedSystem = '';

  const result = await generateBlogArticle(brief, {
    model: 'gpt-5-mini',
    generateStructuredOutput: async ({ schema, system }) => {
      capturedSchema = schema;
      capturedSystem = system;
      return { output: { ...validGeneratedArticle(), mediaPlacements: [] } };
    },
  });

  assert.ok(capturedSchema);
  assert.equal(capturedSchema.safeParse(validArticle()).success, false);
  assert.equal(capturedSchema.safeParse(validGeneratedArticle()).success, true);
  assert.equal(capturedSchema.safeParse({ ...validGeneratedArticle(), mediaPlacements: [] }).success, false);
  assert.match(capturedSystem, /Media blocks use the supplied reference IDs/);
  assert.deepEqual(result, validGeneratedArticle());
});

test('Wix AI generation rejects empty model configuration and invalid article objects', async () => {
  const brief = {
    topic: 'sleep', audience: 'adults', tone: 'practical', instructions: 'Keep it useful.', seoKeywords: [],
  };

  await assert.rejects(
    generateBlogArticle(brief, { model: '  ' }),
    (error) => error instanceof AiProviderError && error.status === 503,
  );

  await assert.rejects(
    generateBlogArticle(brief, {
      model: 'gpt-5-mini',
      generateStructuredOutput: async () => ({ output: { ...validArticle(), sections: [] } }),
    }),
    (error) => error instanceof AiProviderError && error.status === 502 && /required format/i.test(error.message),
  );

  await assert.rejects(
    generateBlogArticle(brief, {
      model: 'gpt-5-mini',
      generateStructuredOutput: async () => {
        const error = new Error('No structured output generated');
        error.name = 'NoObjectGeneratedError';
        throw error;
      },
    }),
    (error) => error instanceof AiProviderError && error.status === 502 && /required format/i.test(error.message),
  );
});

test('Wix AI response-limit failures return actionable feedback', async () => {
  const brief = {
    topic: 'sleep', audience: 'adults', tone: 'practical', instructions: 'Keep it useful.', seoKeywords: [],
  };

  await assert.rejects(
    generateBlogArticle(brief, {
      model: 'gpt-5-mini',
      generateStructuredOutput: async () => {
        const error = new Error('No structured output generated');
        error.name = 'NoObjectGeneratedError';
        error.finishReason = 'length';
        throw error;
      },
    }),
    (error) => error instanceof AiProviderError && error.status === 502 && /response limit/i.test(error.message),
  );
});

test('Wix AI normalizes omitted block defaults and ignores Ricos styling in complete output', async () => {
  const referenceId = 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357';
  const brief = { topic: 'sleep', audience: 'adults', tone: 'practical', instructions: 'Guide', seoKeywords: [] };
  const input = validGeneratedArticle();
  input.sections[0] = { heading: 'Routine', body: 'Choose a bedtime.' };
  input.blocks.push({ type: 'image', referenceId, caption: 'A photo' }, { type: 'gallery', referenceIds: [referenceId] });
  input.blocks[1].dividerData = { lineStyle: 'SINGLE' };
  const result = await generateBlogArticle(brief, {
    model: 'test', mediaReferences: [{ id: referenceId, name: 'bedroom.png', kind: 'image', notes: '', frames: [] }],
    generateStructuredOutput: async () => ({ output: input }),
  });
  assert.equal(result.sections[0].layout, 'standard');
  assert.deepEqual(result.blocks.find((block) => block.type === 'divider'), { type: 'divider' });
  assert.deepEqual(result.blocks.find((block) => block.type === 'image'), { type: 'image', referenceId, altText: 'bedroom.png' });
  assert.ok(result.blocks.some((block) => block.type === 'video') === false);
});

test('Wix AI logs failure stage and lengths without logging raw article text', async (t) => {
  const warnings = [];
  t.mock.method(console, 'warn', (...args) => warnings.push(args));
  const brief = { topic: 'sleep', audience: 'adults', tone: 'practical', instructions: 'Guide', seoKeywords: [] };
  await assert.rejects(generateBlogArticle(brief, {
    model: 'test', generateText: async () => ({ text: '{"private article', finishReason: 'length' }),
  }), /response limit/i);
  assert.equal(warnings[0][1].finishReason, 'length');
  assert.equal(warnings[0][1].rawOutputLength, '{"private article'.length);
  await assert.rejects(generateBlogArticle(brief, {
    model: 'test', generateText: async () => ({ text: '{"private article' }),
  }), /required format/i);
  assert.equal(warnings[1][1].stage, 'json_parse');
  assert.equal(warnings[1][1].parseFailure, 'unexpected_end');
  assert.doesNotMatch(JSON.stringify(warnings), /private article/);
  await assert.rejects(generateBlogArticle(brief, {
    model: 'test', generateStructuredOutput: async () => ({ output: { ...validArticle(), title: null } }),
  }), /required format/i);
  assert.equal(warnings[2][1].stage, 'article_schema');
  assert.ok(warnings[2][1].issues.some((issue) => issue.path === 'title' && issue.code === 'invalid_type'));
});

test('Wix AI generation maps provider timeouts and permission failures to safe API errors', async () => {
  const brief = {
    topic: 'sleep', audience: 'adults', tone: 'practical', instructions: 'Keep it useful.', seoKeywords: [],
  };

  await assert.rejects(
    generateBlogArticle(brief, {
      model: 'gpt-5-mini',
      generateStructuredOutput: async () => { const error = new Error('timeout'); error.name = 'TimeoutError'; throw error; },
    }),
    (error) => error instanceof AiProviderError && error.status === 504,
  );

  await assert.rejects(
    generateBlogArticle(brief, {
      model: 'gpt-5-mini',
      generateStructuredOutput: async () => { throw new Error('permission denied'); },
    }),
    (error) => error instanceof AiProviderError && error.status === 503 && /Invoke AI Models/.test(error.message),
  );
});


test('article media references receive one validated editorial placement each', () => {
  const referenceId = 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357';
  const article = parseGeneratedArticle({
    ...validArticle(),
    mediaPlacements: [{
      referenceId,
      sectionIndex: 0,
      afterParagraph: 1,
      caption: 'A close look at the finished product.',
      altText: 'Finished product on a wooden table.',
    }],
  }, [{ id: referenceId, name: 'product.png' }]);

  assert.deepEqual(article.mediaPlacements, [{
    referenceId,
    sectionIndex: 0,
    afterParagraph: 1,
    caption: 'A close look at the finished product.',
    altText: 'Finished product on a wooden table.',
    layout: 'wide',
    galleryGroup: '',
    layoutText: '',
  }]);

  assert.throws(() => parseGeneratedArticle({
    ...validArticle(),
    mediaPlacements: [{ referenceId: 'unknown-reference', sectionIndex: 0, afterParagraph: 0 }],
  }, [{ id: referenceId, name: 'product.png' }]), InputValidationError);
});

test('reference images become editable Wix image blocks at AI-selected placements', () => {
  const referenceId = 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357';
  const uploadToken = 'c30d6826-5de3-4ef6-8f4d-e7fa80c05358';
  const body = '## Introduction\n\nOpening paragraph.\n\n## Build a steady routine\n\nFirst section paragraph.\n\nSecond section paragraph.\n\n## Make the room comfortable\n\nAnother paragraph.\n\n## Conclusion\n\nClosing paragraph.';
  let nextId = 0;
  const document = articleBodyToDocumentWithMedia(
    body,
    [{
      referenceId,
      sectionIndex: 0,
      afterParagraph: 1,
      caption: 'A finished room.',
      altText: 'A bright living room with plants.',
      layout: 'wide',
      galleryGroup: '',
      layoutText: '',
    }],
    [{
      referenceId,
      media: {
        id: 'wix_original_image_id',
        url: 'https://static.wixstatic.com/media/wix_original_image_id',
        name: 'living-room.png',
        mimeType: 'image/png',
        uploadToken,
        width: 1600,
        height: 1000,
      },
    }],
    () => 'generated-block-' + (++nextId),
  );

  const imageIndex = document.blocks.findIndex((block) => block.type === 'image');
  assert.ok(imageIndex > 0);
  assert.equal(document.blocks[imageIndex - 1]?.type, 'paragraph');
  assert.equal(document.blocks[imageIndex - 1]?.text, 'First section paragraph.');

  const richContent = articleDocumentToRichContent(document);
  const imageNode = richContent.nodes.find((node) => node.type === 'IMAGE');
  assert.ok(imageNode);
  assert.equal(imageNode.imageData.image.src.id, 'wix_original_image_id');
  assert.equal(imageNode.imageData.altText, 'A bright living room with plants.');
  assert.equal(imageNode.nodes[0].type, 'CAPTION');
  assert.equal(imageNode.nodes[0].nodes[0].textData.text, 'A finished room.');
  assert.equal(imageNode.imageData.caption, undefined);
  assert.equal(imageNode.imageData.styles, undefined);
  assert.match(articleDocumentToPlainText(document), /\[Image: A bright living room with plants\.\] A finished room\./);
});

test('Wix Rich Content inserts the original uploaded image at its reviewed placement', () => {
  const referenceId = 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357';
  const body = '## Introduction\\n\\nAn opening paragraph.\\n\\n## Build a steady routine\\n\\nA section paragraph.\\n\\n## Make the room comfortable\\n\\nAnother paragraph.\\n\\n## Conclusion\\n\\nA closing paragraph.';
  const richContent = bodyToRichContent(body, [], [{
    referenceId,
    fileId: 'site_image_file_id~mv2.png',
    name: 'room.png',
    kind: 'image',
    fileUrl: 'https://static.wixstatic.com/media/site_image_file_id~mv2.png',
    width: 1200,
    height: 800,
  }], [{
    referenceId,
    sectionIndex: 0,
    afterParagraph: 0,
    caption: 'A quiet reading corner.',
    altText: 'A chair beside a lamp and bookshelf.',
    layout: 'wide',
    galleryGroup: '',
    layoutText: '',
  }]);

  const imageNode = richContent.nodes.find((node) => node.type === 'IMAGE');
  assert.ok(imageNode);
  assert.equal(imageNode.imageData.image.src.id, 'site_image_file_id~mv2.png');
  assert.equal(imageNode.imageData.altText, 'A chair beside a lamp and bookshelf.');
  assert.equal(imageNode.nodes[0].type, 'CAPTION');
});

test('media input validation recognizes image, video, audio, and downloadable document types', () => {
  assert.equal(getMediaFileInfo('cover.PNG')?.kind, 'image');
  assert.equal(getMediaFileInfo('launch.MOV')?.kind, 'video');
  assert.equal(getMediaFileInfo('interview.mp3')?.kind, 'audio');
  assert.equal(getMediaFileInfo('press-kit.PDF')?.kind, 'document');
  assert.equal(getMediaFileInfo('unknown.exe'), null);

  const referenceId = 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357';
  const references = parseMediaReferences([{
    id: referenceId,
    name: 'interview.mp3',
    kind: 'audio',
    notes: '',
    frames: [],
  }]);
  assert.equal(references[0].kind, 'audio');

  const uploads = parseDraftMediaInputs([{
    referenceId,
    fileId: 'site_audio_file_id',
    name: 'interview.mp3',
    kind: 'audio',
    mimeType: 'audio/mpeg',
  }]);
  assert.equal(uploads[0].fileId, 'site_audio_file_id');
});


test('Wix rich content keeps video and audio playable and documents downloadable', () => {
  const references = [
    { referenceId: 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357', fileId: 'site_video_file_id', name: 'launch.mp4', kind: 'video', fileUrl: 'https://video.wixstatic.com/video/site_video_file_id/file', videoMediaId: 'video/site_video_file_id/1080p/mp4/file.mp4', durationSeconds: 42 },
    { referenceId: 'c30d6826-5de3-4ef6-8f4d-e7fa80c05358', fileId: 'site_audio_file_id', name: 'interview.mp3', kind: 'audio', fileUrl: 'https://static.wixstatic.com/media/site_audio_file_id' },
    { referenceId: 'd30d6826-5de3-4ef6-8f4d-e7fa80c05359', fileId: 'site_pdf_file_id', name: 'press-kit.pdf', kind: 'document', fileUrl: 'https://static.wixstatic.com/media/site_pdf_file_id' },
  ];
  const placements = references.map((reference, index) => ({
    referenceId: reference.referenceId,
    sectionIndex: -1,
    afterParagraph: index,
    caption: reference.name,
    altText: reference.name,
  }));
  const richContent = bodyToRichContent('## Introduction\\n\\nOpening paragraph.', [], references, placements);
  assert.equal(richContent.nodes.some((node) => node.type === 'VIDEO'), true);
  assert.equal(richContent.nodes.some((node) => node.type === 'AUDIO'), true);
  assert.equal(richContent.nodes.some((node) => node.type === 'PARAGRAPH' && node.nodes?.some((child) => child.textData?.text === 'press-kit.pdf')), true);
});


test('research source requests use standard browser-compatible headers', async () => {
  let requestHeaders;
  const html = '<html><head><title>Accessible Houseplant Guide</title></head><body><main><p>This is a sufficiently long public article excerpt for the research importer test.</p></main></body></html>';

  const sources = await loadResearchSources(
    ['https://public.example.org/houseplants'],
    {
      resolveHost: async () => [{ address: '8.8.8.8', family: 4 }],
      fetchImpl: async function (_url, init) {
        assert.equal(this, globalThis);
        requestHeaders = new Headers(init?.headers);
        return new Response(html, {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      },
      now: () => new Date('2026-11-13T12:00:00.000Z'),
    },
  );

  assert.equal(requestHeaders.get('user-agent')?.startsWith('Mozilla/5.0'), true);
  assert.equal(requestHeaders.get('accept-language'), 'en-US,en;q=0.9');
  assert.equal(sources.length, 1);
  assert.equal(sources[0].title, 'Accessible Houseplant Guide');
});


test('article design presets validate template, color, and visual density', () => {
  assert.equal(ARTICLE_TEMPLATES.length, 3);
  assert.deepEqual(parseArticleDesign(undefined), DEFAULT_ARTICLE_DESIGN);
  assert.deepEqual(parseArticleDesign({
    templateId: 'visual',
    accentColor: '#b84b32',
    density: 'visual-rich',
  }), {
    templateId: 'visual',
    accentColor: '#B84B32',
    density: 'visual-rich',
  });
  assert.throws(() => parseArticleDesign({ templateId: 'custom-css', accentColor: '#fff', density: 'balanced' }));
  assert.throws(() => parseArticleDesign({ templateId: 'editorial', accentColor: 'red', density: 'balanced' }));
});

test('generated media layout is constrained by the selected template', () => {
  const referenceId = 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357';
  const article = parseGeneratedArticle({
    ...validArticle(),
    mediaPlacements: [{
      referenceId,
      sectionIndex: 0,
      afterParagraph: 1,
      caption: 'A useful visual note.',
      altText: 'A potted plant beside a window.',
      layout: 'gallery',
      galleryGroup: 'plants-gallery',
      layoutText: '',
    }],
  }, [{ id: referenceId, name: 'plant.png', kind: 'image' }], {
    templateId: 'minimal',
    accentColor: '#465366',
    density: 'quiet',
  });
  assert.equal(article.mediaPlacements?.[0]?.layout, 'wide');
  assert.equal(article.mediaPlacements?.[0]?.galleryGroup, '');
});

test('Wix Rich Content renders paired images as a gallery and split images as tables', () => {
  const firstId = 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357';
  const secondId = 'c30d6826-5de3-4ef6-8f4d-e7fa80c05358';
  const thirdId = 'd30d6826-5de3-4ef6-8f4d-e7fa80c05359';
  const body = '## Introduction\n\nOpening paragraph.\n\n## Plant choices\n\nA section paragraph.';
  const assets = [
    { referenceId: firstId, fileId: 'site_image_one', name: 'plant-one.png', kind: 'image', fileUrl: 'https://static.wixstatic.com/media/site_image_one', width: 1200, height: 900 },
    { referenceId: secondId, fileId: 'site_image_two', name: 'plant-two.png', kind: 'image', fileUrl: 'https://static.wixstatic.com/media/site_image_two', width: 1200, height: 900 },
    { referenceId: thirdId, fileId: 'site_image_three', name: 'plant-three.png', kind: 'image', fileUrl: 'https://static.wixstatic.com/media/site_image_three', width: 1200, height: 900 },
  ];
  const richContent = bodyToRichContent(body, [], assets, [
    { referenceId: firstId, sectionIndex: 0, afterParagraph: 1, caption: 'Plant one', altText: 'Plant one', layout: 'gallery', galleryGroup: 'plants', layoutText: '' },
    { referenceId: secondId, sectionIndex: 0, afterParagraph: 1, caption: 'Plant two', altText: 'Plant two', layout: 'gallery', galleryGroup: 'plants', layoutText: '' },
    { referenceId: thirdId, sectionIndex: 0, afterParagraph: 1, caption: 'Plant three', altText: 'Plant three', layout: 'split-right', galleryGroup: '', layoutText: 'An easy-care choice for a bright corner.' },
  ]);
  const gallery = richContent.nodes.find((node) => node.type === 'GALLERY');
  const split = richContent.nodes.find((node) => node.type === 'TABLE');
  assert.ok(gallery);
  assert.equal(gallery.galleryData.items.length, 2);
  assert.ok(split);
  assert.equal(split.nodes[0].nodes.length, 2);
});


test('generated article section patterns are constrained by the selected template', () => {
  const generated = {
    ...validArticle(),
    sections: [
      { heading: 'A useful warning', body: 'Avoid overwatering the plant.', layout: 'callout' },
      { heading: 'A simple routine', body: 'Check the soil.\n\nWater only when needed.', layout: 'steps' },
    ],
  };
  const editorial = parseGeneratedArticle(generated, [], {
    templateId: 'editorial', accentColor: '#8A6E4B', density: 'balanced',
  });
  assert.deepEqual(editorial.sections.map((section) => section.layout), ['callout', 'steps']);

  const minimal = parseGeneratedArticle(generated, [], {
    templateId: 'minimal', accentColor: '#465366', density: 'quiet',
  });
  assert.deepEqual(minimal.sections.map((section) => section.layout), ['callout', 'standard']);
});

test('Wix Rich Content serializes callout and step section patterns', () => {
  const body = '## Introduction\n\nOpening paragraph.\n\n## A useful warning\n\nAvoid overwatering the plant.\n\n## A simple routine\n\nCheck the soil first.\n\nWater only when needed.';
  const richContent = bodyToRichContent(body, [], [], [], ['callout', 'steps']);
  const callout = richContent.nodes.find((node) => node.type === 'BLOCKQUOTE');
  const steps = richContent.nodes.find((node) => node.type === 'ORDERED_LIST');
  assert.ok(callout);
  assert.equal(callout.nodes[0].type, 'PARAGRAPH');
  assert.ok(steps);
  assert.equal(steps.nodes.length, 2);
  assert.equal(steps.nodes[0].type, 'LIST_ITEM');
});

test('draft submission carries validated article design and section patterns', () => {
  const submission = parseDraftSubmission({
    submissionId: 'b30d6826-5de3-4ef6-8f4d-e7fa80c05357',
    title: validArticle().title,
    body: '## Introduction\n\nOpening.\n\n## A section\n\nBody.',
    metaDescription: validArticle().metaDescription,
    seoKeywords: validArticle().seoKeywords,
    seoSlug: 'a-practical-sleep-guide',
    hashtags: ['#Sleep', 'wellness', 'Sleep'],
    featured: true,
    design: { templateId: 'visual', accentColor: '#B84B32', density: 'visual-rich' },
    sectionLayouts: ['steps'],
  });
  assert.equal(submission.design.templateId, 'visual');
  assert.deepEqual(submission.sectionLayouts, ['steps']);
  assert.equal(submission.seoSlug, 'a-practical-sleep-guide');
  assert.deepEqual(submission.hashtags, ['Sleep', 'wellness']);
  assert.equal(submission.featured, true);
});



test('research link parsing preserves row IDs and defers URL errors to individual checks', () => {
  const links = parseResearchLinkEntries([
    { id: 'row-invalid', url: 'not-a-url', notes: '' },
    { id: 'row-valid', url: 'https://example.org/article', notes: 'Use this page.' },
  ]);

  assert.deepEqual(links.map((link) => link.id), ['row-invalid', 'row-valid']);
  assert.equal(links[0].url, 'not-a-url');
  assert.equal(links[1].notes, 'Use this page.');
});

test('research source loader invokes fetch with globalThis as its receiver', async () => {
  const html = '<html><head><title>Receiver Regression</title></head><body><main><p>This article excerpt is long enough to pass the research content extraction requirements.</p></main></body></html>';
  let fetchReceiver;
  const fetchImpl = async function (url, init) {
    fetchReceiver = this;
    return new Response(html, {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  };

  const result = await loadResearchSourcesIndividually([
    { id: 'receiver-check', url: 'https://public.example.org/article', notes: '' },
  ], {
    resolveHost: async () => [{ address: '8.8.8.8', family: 4 }],
    fetchImpl,
  });

  assert.equal(fetchReceiver, globalThis);
  assert.equal(result.checks[0].status, 'success');
  assert.equal(result.sources[0].title, 'Receiver Regression');
});

test('research links are checked independently and successful sources survive sibling failures', async () => {
  const html = '<html><head><title>Working Research Page</title></head><body><main><p>This is a sufficiently long public article excerpt for the independent research link test.</p></main></body></html>';
  const requests = [];
  const links = [
    { id: 'blocked-source', url: 'https://blocked.example.org/article', notes: 'Check the source status.' },
    { id: 'working-source', url: 'https://working.example.org/article', notes: 'Use this source.' },
    { id: 'private-host', url: 'http://localhost/private', notes: '' },
  ];

  const result = await loadResearchSourcesIndividually(links, {
    resolveHost: async () => [{ address: '8.8.8.8', family: 4 }],
    fetchImpl: async (url) => {
      const hostname = new URL(url).hostname;
      requests.push(hostname);
      if (hostname === 'blocked.example.org') {
        return new Response('Forbidden', { status: 403 });
      }
      return new Response(html, {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    },
    now: () => new Date('2026-11-19T12:00:00.000Z'),
  });

  assert.equal(result.checks.length, 3);
  assert.deepEqual(result.checks.map((check) => check.id), [
    'blocked-source',
    'working-source',
    'private-host',
  ]);
  assert.deepEqual(result.checks.map((check) => check.status), ['error', 'success', 'error']);
  assert.match(result.checks[0].message, /blocked automated access.*403/i);
  assert.equal(result.checks[1].title, 'Working Research Page');
  assert.match(result.checks[2].message, /public website/i);
  assert.equal(result.sources.length, 1);
  assert.equal(result.sources[0].id, 'S2');
  assert.deepEqual(requests.sort(), ['blocked.example.org', 'working.example.org']);
});

test('research fetch failures expose sanitized nested network diagnostics', async () => {
  const cause = Object.assign(
    new Error('connect ECONNRESET to https://private.example.test/article at 192.0.2.10'),
    {
      code: 'ECONNRESET',
      cause: Object.assign(new Error('socket closed'), { code: 'UND_ERR_SOCKET' }),
    },
  );
  const fetchFailure = new TypeError('fetch failed', { cause });

  const result = await loadResearchSourcesIndividually([
    { id: 'fetch-failure', url: 'https://public.example.org/article', notes: '' },
  ], {
    resolveHost: async () => [{ address: '8.8.8.8', family: 4 }],
    fetchImpl: async () => { throw fetchFailure; },
  });

  assert.equal(result.checks[0].status, 'error');
  assert.match(result.checks[0].message, /could not be reached because the connection failed/i);
  assert.deepEqual(result.checks[0].diagnostic, {
    code: 'FETCH_ECONNRESET',
    stage: 'fetch',
    errorName: 'TypeError',
    errorMessage: 'fetch failed',
    causeName: 'Error',
    causeCode: 'ECONNRESET',
    causeMessage: 'connect ECONNRESET to [url] at [ip]',
  });
  assert.doesNotMatch(JSON.stringify(result.checks[0].diagnostic), /private\.example\.test|192\.0\.2\.10/);
});

test('duplicate research URLs are reported against the later row only', async () => {
  const html = '<html><head><title>One Working Page</title></head><body><main><p>This excerpt is long enough to use as a valid research source in the duplicate check test.</p></main></body></html>';
  let requests = 0;
  const result = await loadResearchSourcesIndividually([
    { id: 'first', url: 'https://public.example.org/article', notes: '' },
    { id: 'duplicate', url: 'https://public.example.org/article#top', notes: '' },
  ], {
    resolveHost: async () => [{ address: '8.8.8.8', family: 4 }],
    fetchImpl: async () => {
      requests += 1;
      return new Response(html, { status: 200, headers: { 'content-type': 'text/html' } });
    },
  });

  assert.deepEqual(result.checks.map((check) => check.status), ['success', 'error']);
  assert.match(result.checks[1].message, /duplicates an earlier research link/i);
  assert.equal(result.sources.length, 1);
  assert.equal(requests, 1);
});

test('research HTML extraction prefers article content and excludes common page chrome', () => {
  const html = '<html><head><title>Winter Wardrobe Guide</title></head><body>' +
    '<nav><p>Navigation text that should never be supplied to the model.</p></nav>' +
    '<main><article class="article-content"><h1>Winter Wardrobe Guide</h1>' +
    '<p>A practical article paragraph with information about layering and winter clothing.</p>' +
    '<p>Another paragraph with useful information about coats, footwear, and cold weather.</p>' +
    '</article><aside class="related-articles"><p>Related content that should not be imported.</p></aside></main>' +
    '<footer><p>Footer text that should never be supplied to the model.</p></footer></body></html>';
  const result = extractResearchPage(html, new URL('https://public.example.org/winter'));
  assert.equal(result.title, 'Winter Wardrobe Guide');
  assert.match(result.excerpt, /layering and winter clothing/);
  assert.doesNotMatch(result.excerpt, /Navigation text|Related content|Footer text/);
});

test('HTML research pages larger than 1 MiB are fetched while model excerpts stay bounded', async () => {
  const repeatedParagraph = '<p>' + 'A detailed winter clothing paragraph. '.repeat(36_000) + '</p>';
  const html = '<html><head><title>Large Article</title></head><body><article>' + repeatedParagraph + '</article></body></html>';
  assert.ok(new TextEncoder().encode(html).byteLength > 1_048_576);
  assert.ok(new TextEncoder().encode(html).byteLength < MAX_RESEARCH_RESPONSE_BYTES);

  const result = await loadResearchSourcesIndividually([
    { id: 'large-article', url: 'https://public.example.org/large-article', notes: '' },
  ], {
    resolveHost: async () => [{ address: '8.8.8.8', family: 4 }],
    fetchImpl: async () => new Response(html, { status: 200, headers: { 'content-type': 'text/html' } }),
  });

  assert.equal(result.checks[0].status, 'success');
  assert.equal(result.sources[0].excerpt.length, 6_000);
});

test('text-based research PDFs are extracted live with page and character limits', async () => {
  const pdfBytes = new TextEncoder().encode('%PDF-1.7 mock PDF bytes');
  let parserLimits;
  const result = await loadResearchSourcesIndividually([
    { id: 'pdf-report', url: 'https://public.example.org/report.pdf', notes: '' },
  ], {
    resolveHost: async () => [{ address: '8.8.8.8', family: 4 }],
    fetchImpl: async () => new Response(pdfBytes, { status: 200, headers: { 'content-type': 'application/pdf' } }),
    parsePdf: async (_bytes, maxPages, maxCharacters) => {
      parserLimits = { maxPages, maxCharacters };
      return {
        title: 'Winter Climate Report',
        pageCount: 2,
        pageTexts: ['A sufficiently long extracted PDF passage about winter climate and layering.'],
      };
    },
  });

  assert.equal(result.checks[0].status, 'success');
  assert.equal(result.sources[0].title, 'Winter Climate Report');
  assert.equal(result.sources[0].publisher, 'public.example.org');
  assert.deepEqual(parserLimits, { maxPages: MAX_RESEARCH_PDF_PAGES, maxCharacters: 6_000 });
});

test('research PDFs over the configured byte limit are rejected before parsing', async () => {
  let parserCalled = false;
  const pdfBytes = new Uint8Array(32).fill(37);
  const result = await loadResearchSourcesIndividually([
    { id: 'oversized-pdf', url: 'https://public.example.org/oversized.pdf', notes: '' },
  ], {
    resolveHost: async () => [{ address: '8.8.8.8', family: 4 }],
    fetchImpl: async () => new Response(pdfBytes, { status: 200, headers: { 'content-type': 'application/pdf' } }),
    maxPdfBytes: 16,
    parsePdf: async () => { parserCalled = true; return { pageCount: 1, pageTexts: ['valid enough text for the parser output'] }; },
  });

  assert.equal(result.checks[0].status, 'error');
  assert.match(result.checks[0].message, /larger than the 5 MiB research limit/i);
  assert.equal(parserCalled, false);
});

test('research PDFs over the page limit are rejected per link', async () => {
  const pdfBytes = new TextEncoder().encode('%PDF-1.7 mock PDF bytes');
  const result = await loadResearchSourcesIndividually([
    { id: 'long-pdf', url: 'https://public.example.org/long-report.pdf', notes: '' },
  ], {
    resolveHost: async () => [{ address: '8.8.8.8', family: 4 }],
    fetchImpl: async () => new Response(pdfBytes, { status: 200, headers: { 'content-type': 'application/pdf' } }),
    parsePdf: async () => ({ title: 'Long Report', pageCount: 21, pageTexts: [] }),
  });

  assert.equal(result.checks[0].status, 'error');
  assert.match(result.checks[0].message, /more than 20 pages/i);
  assert.equal(result.sources.length, 0);
});

test('Wix AI generation is configured to wait five minutes before timing out', () => {
  assert.equal(AI_GENERATION_TIMEOUT_MS, 5 * 60 * 1_000);
});


test('research network diagnostics report the fixed DNS and HTTPS probes without exposing resolved addresses', async () => {
  let resolvedHostname = '';
  let requestedUrl = '';
  let requestOptions;
  const result = await runResearchNetworkDiagnostics({
    resolveHost: async (hostname) => {
      resolvedHostname = hostname;
      return [
        { address: '208.80.154.224', family: 4 },
        { address: '2620:0:861:ed1a::1', family: 6 },
      ];
    },
    fetchImpl: async function (url, init) {
      assert.equal(this, globalThis);
      requestedUrl = String(url);
      requestOptions = init;
      return new Response('<html></html>', {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    },
  });

  assert.equal(result.diagnosticBuild, RESEARCH_NETWORK_DIAGNOSTICS_BUILD);
  assert.equal(result.target, 'www.wikipedia.org');
  assert.equal(resolvedHostname, 'www.wikipedia.org');
  assert.equal(requestedUrl, 'https://www.wikipedia.org/');
  assert.equal(requestOptions.method, 'GET');
  assert.equal(requestOptions.redirect, 'manual');
  assert.equal(result.checks.dns.status, 'ok');
  assert.equal(result.checks.dns.resolvedAddressCount, 2);
  assert.equal(result.checks.https.status, 'reachable');
  assert.equal(result.checks.https.httpStatus, 200);
  assert.equal(result.checks.https.contentType, 'text/html');
  assert.doesNotMatch(JSON.stringify(result), /208\.80\.154\.224|2620:0:861/);
});

test('research network diagnostics identify DNS and outbound HTTPS failures independently', async () => {
  const dnsCause = Object.assign(
    new Error('lookup failed for https://private.example.test at 192.0.2.10'),
    { code: 'EAI_AGAIN' },
  );
  const dnsFailure = new TypeError('fetch failed', { cause: dnsCause });
  const httpsCause = Object.assign(
    new Error('connect ECONNRESET to https://private.example.test/article at 198.51.100.20'),
    { code: 'ECONNRESET' },
  );
  const httpsFailure = new TypeError('fetch failed', { cause: httpsCause });

  const result = await runResearchNetworkDiagnostics({
    resolveHost: async () => { throw dnsFailure; },
    fetchImpl: async () => { throw httpsFailure; },
  });

  assert.equal(result.checks.dns.status, 'error');
  assert.equal(result.checks.dns.diagnostic.code, 'DNS_EAI_AGAIN');
  assert.equal(result.checks.dns.diagnostic.causeCode, 'EAI_AGAIN');
  assert.equal(result.checks.https.status, 'failed');
  assert.equal(result.checks.https.diagnostic.code, 'FETCH_ECONNRESET');
  const serialized = JSON.stringify(result.checks);
  assert.doesNotMatch(serialized, /private\.example\.test|192\.0\.2\.10|198\.51\.100\.20/);
});

test('individual research-link results include sanitized DNS-stage diagnostics', async () => {
  const dnsCause = Object.assign(
    new Error('lookup failed for https://private.example.test/article at 203.0.113.8'),
    { code: 'EAI_AGAIN' },
  );
  const result = await loadResearchSourcesIndividually([
    { id: 'dns-failure', url: 'https://public.example.org/article', notes: '' },
  ], {
    resolveHost: async () => { throw new TypeError('fetch failed', { cause: dnsCause }); },
    fetchImpl: async () => {
      throw new Error('The page fetch should not run when DNS validation fails.');
    },
  });

  assert.equal(result.checks[0].status, 'error');
  assert.match(result.checks[0].message, /hostname could not be verified/i);
  assert.deepEqual(result.checks[0].diagnostic, {
    code: 'DNS_EAI_AGAIN',
    stage: 'dns_lookup',
    errorName: 'TypeError',
    errorMessage: 'fetch failed',
    causeName: 'Error',
    causeCode: 'EAI_AGAIN',
    causeMessage: 'lookup failed for [url] at [ip]',
  });
  assert.doesNotMatch(JSON.stringify(result.checks[0].diagnostic), /private\.example\.test|203\.0\.113\.8/);
});

test('generated HTML is discarded and native blocks are supplied instead', () => {
  const article = { title: 'Garden', introduction: 'An introduction.', sections: [{ heading: 'Care', body: 'Water regularly.' }] };
  const { blocks, repaired } = normalizeGeneratedBlocks([
    { type: 'html', content: '<p>Garden</p>' },
    { type: 'HTML', htmlData: { html: '<p>Garden</p>' } },
    { type: 'button', text: 'Garden guide', url: 'https://example.com/guide' },
  ], [], article);
  assert.ok(repaired >= 2);
  assert.ok(blocks.every((block) => block.type.toLowerCase() !== 'html'));
  assert.throws(() => validateGeneratedBlocks([...blocks, { type: 'html', content: '<p>Garden</p>' }], []));
  let id = 0;
  const document = addGeneratedBlocks(articleBodyToDocument('Garden', () => String(++id)), blocks, [], [], () => String(++id));
  assert.ok(articleDocumentToRichContent(document).nodes.every((node) => node.type !== 'HTML'));
});

test('video rich content retains uploaded media IDs in the Wix payload', () => {
  let nextId = 0;
  const document = articleBodyToDocument('## Video\n\nWatch the clip.', () => String(++nextId));
  const video = applyVideoUpload({
    id: 'video', type: 'video', mediaId: '', duration: 0, thumbnailId: '', width: 1280, height: 720, autoPlay: true,
  }, { id: 'video/site/1080p/mp4/file.mp4', url: 'https://video.wixstatic.com/playable.mp4', name: 'clip.mp4', durationSeconds: 12 });
  document.blocks.push({ ...video, thumbnailId: 'media/poster', thumbnailUrl: 'https://static.wixstatic.com/media/poster' });
  const preview = articleDocumentToRichContent(document);
  const payload = createWixDraftPayload({
    title: 'Video', memberId: 'member', metaDescription: '', featured: false, hashtags: [], seoKeywords: [],
  }, articleDocumentToRichContent(document));
  const node = preview.nodes.find((item) => item.type === 'VIDEO');
  assert.equal(node.videoData.video.src.id, video.mediaId);
  assert.equal(node.videoData.options.showControls, true);
  assert.equal(node.videoData.options.autoPlay, true);
  assert.equal(node.videoData.thumbnail.src.id, 'media/poster');
  assert.deepEqual(payload.richContent.nodes.find((item) => item.type === 'VIDEO'), node);
  assert.equal(JSON.stringify(payload).includes('playable.mp4'), false);
});

test('manually authored HTML nodes preserve markup for preview and draft payload', () => {
  const markup = '<div style="color: red">A &amp; B</div>';
  const document = articleBodyToDocument('Introduction.', () => 'intro');
  document.blocks.push({ id: 'html', type: 'html', source: 'HTML', content: markup, width: 600, height: 300 });
  const preview = articleDocumentToRichContent(document);
  const node = preview.nodes.find((item) => item.type === 'HTML');
  assert.equal(node.htmlData.html, markup);
  const payload = createWixDraftPayload({
    title: 'Garden', memberId: 'member', metaDescription: '', featured: false, hashtags: [], seoKeywords: [],
  }, articleDocumentToRichContent(document));
  assert.deepEqual(payload.richContent.nodes.find((item) => item.type === 'HTML'), node);
});

test('HTML preview receives raw markup and the configured iframe dimensions', () => {
  const markup = '<div style="padding:16px"><a href="https://example.com" target="_top">Explore</a></div>';
  const document = articleBodyToDocument('Intro', () => 'intro');
  document.blocks.push({ id: 'cta', type: 'html', source: 'HTML', content: markup, width: 640, height: 320 });
  const node = articleDocumentToRichContent(document).nodes.find((item) => item.type === 'HTML');
  assert.equal(node.type, 'HTML');
  assert.equal(node.htmlData.source, 'HTML');
  assert.equal(node.htmlData.html, markup);
  assert.equal(node.htmlData.url, undefined);
  assert.equal(Number(node.htmlData.containerData.height.custom), 320);
  assert.deepEqual(htmlPreviewFrame(node.htmlData), { srcDoc: markup, src: undefined, width: 640, height: 320 });
});
