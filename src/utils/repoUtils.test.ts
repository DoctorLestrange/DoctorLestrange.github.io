import test from 'node:test';
import assert from 'node:assert/strict';
import { SNAPSHOT_PROFILE, SNAPSHOT_REPOS } from '../data/githubSnapshot';
import type { RawGitHubRepo } from '../types/portfolio';
import {
  buildAppFamilies,
  buildStructuredDataJsonLd,
  computePortfolioStats,
  enrichRepo,
  filterAndSortApps,
  getCompanionApps,
  mergeGitHubRepos,
  normalizeHomepage,
  parseMarkdownBlocks,
} from './repoUtils';

test('mergeGitHubRepos enriches all 19 snapshot repositories and ranks featured apps first', () => {
  const apps = mergeGitHubRepos(SNAPSHOT_REPOS, SNAPSHOT_REPOS);
  assert.equal(apps.length, 19);
  assert.equal(apps[0].name, 'Billuminati');
  assert.equal(apps[1].name, 'SerpentisAndroid');
  assert.equal(apps[2].name, 'SvagView');
  assert.equal(apps[3].name, 'CrypteaseWeb');
});

test('enrichRepo gracefully infers platform and category for brand-new unseen repositories', () => {
  const futureRepo: RawGitHubRepo = {
    id: 99999999,
    name: 'RustAudioTrim',
    description: 'Fast desktop audio trimmer written in Rust',
    language: 'Rust',
    stargazers_count: 11,
    forks_count: 1,
    homepage: 'example.com/rustaudiotrim',
    license: { spdx_id: 'MIT', name: 'MIT License' },
    created_at: '2026-12-07T00:00:00Z',
    updated_at: '2026-12-07T01:00:00Z',
    pushed_at: '2026-12-07T01:00:00Z',
    fork: false,
    archived: false,
    size: 512,
    default_branch: 'main',
    html_url: 'https://github.com/DoctorLestrange/RustAudioTrim',
  };

  const enriched = enrichRepo(futureRepo);
  assert.equal(enriched.platform, 'Desktop');
  assert.equal(enriched.category, 'Media & Vector');
  assert.equal(enriched.homepage, 'https://example.com/rustaudiotrim');
  assert.equal(enriched.license, 'MIT');
});

test('normalizeHomepage rejects javascript: URLs and preserves valid https URLs', () => {
  assert.equal(normalizeHomepage('javascript:alert(1)'), null);
  assert.equal(normalizeHomepage('   '), null);
  assert.equal(
    normalizeHomepage('https://doctorlestrange.github.io/Serpentis/'),
    'https://doctorlestrange.github.io/Serpentis/',
  );
});

test('filterAndSortApps filters by platform, category, live demo, language, and search query', () => {
  const apps = mergeGitHubRepos(SNAPSHOT_REPOS, SNAPSHOT_REPOS);

  const androidApps = filterAndSortApps(apps, {
    filter: 'Android',
    language: 'All',
    query: '',
    sort: 'featured',
  });
  assert.equal(androidApps.length, 4);
  assert.ok(androidApps.every((a) => a.platform === 'Android'));

  const liveDemos = filterAndSortApps(apps, {
    filter: 'Live Demo',
    language: 'All',
    query: '',
    sort: 'name',
  });
  assert.equal(liveDemos.length, 7);
  assert.equal(liveDemos[0].displayName, 'Billuminati');

  const gstSearch = filterAndSortApps(apps, {
    filter: 'All',
    language: 'All',
    query: 'GST invoice',
    sort: 'stars',
  });
  assert.equal(gstSearch.length, 2);
  assert.equal(gstSearch[0].name, 'Billuminati');

  const rustApps = filterAndSortApps(apps, {
    filter: 'All',
    language: 'Rust',
    query: '',
    sort: 'name',
  });
  assert.deepEqual(
    rustApps.map((a) => a.name),
    ['FFsake', 'SvagView'],
  );
});

test('computePortfolioStats calculates exact aggregate metrics across all 19 apps', () => {
  const apps = mergeGitHubRepos(SNAPSHOT_REPOS, SNAPSHOT_REPOS);
  const stats = computePortfolioStats(apps);

  assert.equal(stats.totalApps, 19);
  assert.equal(stats.liveWebDemos, 7);
  assert.equal(stats.languagesCount, 7);
  assert.equal(stats.platformBreakdown.Web, 8);
  assert.equal(stats.platformBreakdown.Android, 4);
  assert.equal(stats.platformBreakdown.Desktop, 7);
  assert.ok(stats.totalStars >= 40);
});

test('buildAppFamilies pairs all 6 cross-platform companion ecosystems cleanly', () => {
  const apps = mergeGitHubRepos(SNAPSHOT_REPOS, SNAPSHOT_REPOS);
  const families = buildAppFamilies(apps);

  assert.equal(families.length, 6);
  assert.equal(families[0].id, 'billuminati');
  assert.equal(families[0].apps.length, 2);

  const serpentis = apps.find((a) => a.name === 'Serpentis')!;
  const companions = getCompanionApps(serpentis, apps);
  assert.equal(companions.length, 1);
  assert.equal(companions[0].name, 'SerpentisAndroid');
});

test('buildStructuredDataJsonLd outputs valid Schema.org ProfilePage and SoftwareApplication ItemList', () => {
  const apps = mergeGitHubRepos(SNAPSHOT_REPOS, SNAPSHOT_REPOS);
  const rawJson = buildStructuredDataJsonLd(SNAPSHOT_PROFILE, apps, 'https://doctorlestrange.dev/');
  const parsed = JSON.parse(rawJson);

  assert.equal(parsed['@context'], 'https://schema.org');
  assert.equal(parsed['@graph'][0]['@type'], 'ProfilePage');
  assert.equal(parsed['@graph'][1]['@type'], 'ItemList');
  assert.equal(parsed['@graph'][1].numberOfItems, 19);
  assert.equal(parsed['@graph'][1].itemListElement[0].item['@type'], 'SoftwareApplication');
});

test('parseMarkdownBlocks strips HTML/badges safely and extracts structured blocks', () => {
  const sample = `
# Billuminati
[![MIT](https://img.shields.io/badge/license-MIT-blue)](https://example.com)
<script>alert('xss')</script>

Offline Indian GST **billing studio** built in [React](https://react.dev).

## Key Features
- Zero cloud dependency
- Bidirectional GST calculation

\`\`\`bash
git clone https://github.com/DoctorLestrange/Billuminati.git
\`\`\`
`;

  const blocks = parseMarkdownBlocks(sample);
  assert.equal(blocks[0].type, 'h1');
  assert.equal(blocks[0].content, 'Billuminati');
  assert.ok(!blocks.some((b) => b.content.includes('<script>')));
  assert.ok(blocks.some((b) => b.type === 'paragraph' && b.content.includes('billing studio')));
  assert.ok(blocks.some((b) => b.type === 'list' && b.items?.length === 2));
  assert.ok(blocks.some((b) => b.type === 'code' && b.content.includes('git clone')));
});

test('enrichRepo neutralizes unsafe html_url schemes and clamps negative star counts', () => {
  const maliciousRepo: RawGitHubRepo = {
    id: 42,
    name: 'TestApp',
    description: 'Safe description </script><script>alert(1)</script>',
    language: 'TypeScript',
    stargazers_count: -5,
    forks_count: -1,
    homepage: 'data:text/html,<script>alert(1)</script>',
    license: null,
    created_at: 'invalid-date',
    updated_at: 'invalid-date',
    pushed_at: 'invalid-date',
    fork: false,
    archived: false,
    size: 10,
    default_branch: 'main',
    html_url: 'javascript:alert(1)',
  };

  const enriched = enrichRepo(maliciousRepo);
  assert.equal(enriched.htmlUrl, 'https://github.com/DoctorLestrange/TestApp');
  assert.equal(enriched.homepage, null);
  assert.equal(enriched.stars, 0);
  assert.equal(enriched.forks, 0);

  const jsonLd = buildStructuredDataJsonLd(SNAPSHOT_PROFILE, [enriched], 'https://example.com/');
  assert.ok(!jsonLd.includes('</script>'));
  assert.ok(jsonLd.includes('\\u003c/script>'));
  assert.equal(JSON.parse(jsonLd)['@graph'][1].numberOfItems, 1);
});

test('mergeGitHubRepos falls back cleanly to snapshot when live API returns empty or null', () => {
  const fromEmpty = mergeGitHubRepos([], SNAPSHOT_REPOS);
  const fromNull = mergeGitHubRepos(null, SNAPSHOT_REPOS);
  assert.equal(fromEmpty.length, 19);
  assert.equal(fromNull.length, 19);
});

