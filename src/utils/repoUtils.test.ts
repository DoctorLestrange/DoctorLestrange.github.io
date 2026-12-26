import test from 'node:test';
import assert from 'node:assert/strict';
import { SNAPSHOT_PROFILE, SNAPSHOT_REPOS } from '../data/githubSnapshot';
import type { RawGitHubRepo } from '../types/portfolio';
import {
  buildAppFamilies,
  buildStructuredDataJsonLd,
  classifyReleaseAsset,
  computePortfolioStats,
  enrichRepo,
  filterAndSortApps,
  formatFileSize,
  getCompanionApps,
  isExcludedRepo,
  mergeGitHubRepos,
  normalizeGitHubRelease,
  normalizeHomepage,
  parseMarkdownBlocks,
  pickPrimaryApkAsset,
  resolveCompanionAppDownload,
} from './repoUtils';

test('mergeGitHubRepos enriches all 24 snapshot repositories and ranks flagship apps first', () => {
  const apps = mergeGitHubRepos(SNAPSHOT_REPOS, SNAPSHOT_REPOS);
  assert.equal(apps.length, 24);
  assert.equal(apps[0].name, 'Billuminati');
  assert.equal(apps[1].name, 'SvagView');
  assert.equal(apps[2].name, 'Netorious');
  assert.equal(apps[3].name, 'Syncubus');
  assert.equal(apps[1].license, 'MIT / Apache-2.0');
  assert.equal(apps[3].license, 'GPL-3.0');
  assert.ok(apps.slice(0, 4).every((app) => Boolean(app.featuredImage)));
  assert.ok(apps.some((app) => app.name === 'DoctorLestrange' && app.displayName === 'DoctorLestrange App'));
  assert.ok(apps.some((app) => app.name === 'TurnDevOn'));
});

test('mergeGitHubRepos excludes user site repo, private repos, forks, and archived repos', () => {
  const makeRepo = (overrides: Partial<RawGitHubRepo>): RawGitHubRepo => ({
    id: 1000,
    name: 'Example',
    description: 'Example repo',
    language: 'TypeScript',
    stargazers_count: 1,
    forks_count: 0,
    homepage: null,
    license: { spdx_id: 'MIT', name: 'MIT License' },
    created_at: '2026-12-01T00:00:00Z',
    updated_at: '2026-12-01T00:00:00Z',
    pushed_at: '2026-12-01T00:00:00Z',
    fork: false,
    archived: false,
    private: false,
    size: 10,
    default_branch: 'main',
    html_url: 'https://github.com/DoctorLestrange/Example',
    ...overrides,
  });

  const userSite = makeRepo({ id: 1, name: 'DoctorLestrange.github.io' });
  const privateRepo = makeRepo({ id: 2, name: 'SecretApp', private: true });
  const forkRepo = makeRepo({ id: 3, name: 'ForkedApp', fork: true });
  const archivedRepo = makeRepo({ id: 4, name: 'OldApp', archived: true });
  const validRepo = makeRepo({ id: 5, name: 'ValidApp' });

  assert.equal(isExcludedRepo(userSite), true);
  assert.equal(isExcludedRepo(privateRepo), true);
  assert.equal(isExcludedRepo(forkRepo), true);
  assert.equal(isExcludedRepo(archivedRepo), true);
  assert.equal(isExcludedRepo(validRepo), false);

  const merged = mergeGitHubRepos(
    [userSite, privateRepo, forkRepo, archivedRepo, validRepo],
    SNAPSHOT_REPOS,
  );
  assert.deepEqual(
    merged.map((a) => a.name),
    ['ValidApp'],
  );

  const fallbackWhenOnlyExcluded = mergeGitHubRepos([userSite, privateRepo], SNAPSHOT_REPOS);
  assert.equal(fallbackWhenOnlyExcluded.length, 24);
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
  assert.equal(androidApps.length, 7);
  assert.ok(androidApps.every((a) => a.platform === 'Android'));

  const liveDemos = filterAndSortApps(apps, {
    filter: 'Live Demo',
    language: 'All',
    query: '',
    sort: 'name',
  });
  assert.equal(liveDemos.length, 9);
  assert.equal(liveDemos[0].displayName, 'BharatCBT');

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
    ['BatShift', 'FFsake', 'SvagView'],
  );
});

test('computePortfolioStats calculates exact aggregate metrics across all 24 apps', () => {
  const apps = mergeGitHubRepos(SNAPSHOT_REPOS, SNAPSHOT_REPOS);
  const stats = computePortfolioStats(apps);

  assert.equal(stats.totalApps, 24);
  assert.equal(stats.liveWebDemos, 9);
  assert.equal(stats.languagesCount, 7);
  assert.equal(stats.platformBreakdown.Web, 9);
  assert.equal(stats.platformBreakdown.Android, 7);
  assert.equal(stats.platformBreakdown.Desktop, 8);
  assert.equal(stats.totalStars, 53);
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
  assert.equal(parsed['@graph'][1].numberOfItems, 24);
  assert.equal(parsed['@graph'][1].itemListElement[0].item['@type'], 'SoftwareApplication');
});

test('parseMarkdownBlocks preserves angle brackets inside inline and fenced code', () => {
  const sample = `
# BatShift
- Extracts to \`%TEMP%\\batshift_<pid>_<hex>\` safely.

\`\`\`rust
fn wrap(v: Vec<String>) -> Option<usize> { Some(v.len()) }
\`\`\`
`;

  const blocks = parseMarkdownBlocks(sample);
  assert.ok(blocks.some((b) => b.type === 'list' && b.items?.[0].includes('<pid>_<hex>')));
  assert.ok(blocks.some((b) => b.type === 'code' && b.content.includes('Vec<String>')));
});

test('parseMarkdownBlocks parses GFM tables with alignments, inline markdown, and escaped pipes', () => {
  const sample = `
## Downloads
| Platform | Download | Size |
| :--- | :---: | ---: |
| **Windows Installer** | \`FFsake-setup.exe\` | 12 MB |
| [Linux](https://example.com) | \`a \\| b\` | 9 MB |
| ShortRow |

Next paragraph after table.
`;

  const blocks = parseMarkdownBlocks(sample);
  assert.equal(blocks[0].type, 'h2');
  assert.equal(blocks[1].type, 'table');
  assert.deepEqual(blocks[1].headers, ['Platform', 'Download', 'Size']);
  assert.deepEqual(blocks[1].alignments, ['left', 'center', 'right']);
  assert.deepEqual(blocks[1].rows, [
    ['Windows Installer', 'FFsake-setup.exe', '12 MB'],
    ['Linux', 'a | b', '9 MB'],
    ['ShortRow', '', ''],
  ]);
  assert.equal(blocks[2].type, 'paragraph');
  assert.equal(blocks[2].content, 'Next paragraph after table.');
});

test('parseMarkdownBlocks does not swallow tables following a paragraph with no blank line', () => {
  const sample = `
Summary line
| Key | Value |
| --- | --- |
| A | 1 |
`;

  const blocks = parseMarkdownBlocks(sample);
  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(blocks[0].content, 'Summary line');
  assert.equal(blocks[1].type, 'table');
  assert.deepEqual(blocks[1].rows, [['A', '1']]);
});

test('parseMarkdownBlocks skips overflow rows past table cap without leaking raw markdown', () => {
  const header = '| Col | Val |\n| --- | --- |\n';
  const rows = Array.from({ length: 25 }, (_, i) => `| R${i} | V${i} |`).join('\n');
  const sample = `${header}${rows}\n\nAfter table.`;

  const blocks = parseMarkdownBlocks(sample);
  assert.equal(blocks[0].type, 'table');
  assert.equal(blocks[0].rows?.length, 20);
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[1].content, 'After table.');
});

test('parseMarkdownBlocks converts horizontal rules into hr blocks without swallowing paragraphs', () => {
  const sample = `
---
Intro text
---
***
___
- - -
Section two
---
`;

  const blocks = parseMarkdownBlocks(sample, 2);
  assert.deepEqual(
    blocks.map((b) => b.type),
    ['paragraph', 'hr', 'paragraph'],
  );
  assert.equal(blocks[0].content, 'Intro text');
  assert.equal(blocks[2].content, 'Section two');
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

test('parseMarkdownBlocks decodes basic HTML entities outside code blocks', () => {
  const sample = `
**Native Rust &amp; Slint** with &quot;zero&quot; bloat &amp; fast &#39;startup&#39;.
`;

  const blocks = parseMarkdownBlocks(sample);
  assert.equal(blocks[0].type, 'paragraph');
  assert.equal(blocks[0].content, `Native Rust & Slint with "zero" bloat & fast 'startup'.`);
});

test('mergeGitHubRepos falls back cleanly to snapshot when live API returns empty or null', () => {
  const fromEmpty = mergeGitHubRepos([], SNAPSHOT_REPOS);
  const fromNull = mergeGitHubRepos(null, SNAPSHOT_REPOS);
  assert.equal(fromEmpty.length, 24);
  assert.equal(fromNull.length, 24);
});

test('formatFileSize formats bytes, KB, MB, and GB cleanly', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(13_725_860), '13.09 MB');
  assert.equal(formatFileSize(2 * 1024 * 1024 * 1024), '2.00 GB');
  assert.equal(formatFileSize(-1), '—');
});

test('classifyReleaseAsset categorizes real build and checksum filenames accurately', () => {
  assert.deepEqual(classifyReleaseAsset('FFsake-v0.4.1-windows-x64-setup.exe'), {
    kind: 'installer',
    platformLabel: 'Windows Installer',
  });
  assert.deepEqual(classifyReleaseAsset('BatShift-v0.1.0-x64-portable.exe'), {
    kind: 'portable',
    platformLabel: 'Windows Portable',
  });
  assert.deepEqual(classifyReleaseAsset('Netorious.exe'), {
    kind: 'portable',
    platformLabel: 'Windows Executable',
  });
  assert.deepEqual(classifyReleaseAsset('Billuminati-v0.2.1.apk'), {
    kind: 'package',
    platformLabel: 'Android APK',
  });
  assert.deepEqual(classifyReleaseAsset('syncubus_v0.2.2-oss-arm64-v8a-release.apk'), {
    kind: 'package',
    platformLabel: 'Android APK (arm64-v8a)',
  });
  assert.deepEqual(classifyReleaseAsset('syncubus_v0.2.2-oss-armeabi-v7a-release.apk'), {
    kind: 'package',
    platformLabel: 'Android APK (armeabi-v7a)',
  });
  assert.deepEqual(classifyReleaseAsset('syncubus_v0.2.2-oss-x86_64-release.apk'), {
    kind: 'package',
    platformLabel: 'Android APK (x86_64)',
  });
  assert.deepEqual(classifyReleaseAsset('syncubus_v0.2.2-oss-x86-release.apk'), {
    kind: 'package',
    platformLabel: 'Android APK (x86)',
  });
  assert.deepEqual(classifyReleaseAsset('syncubus_v0.2.2-oss-universal-release.apk'), {
    kind: 'package',
    platformLabel: 'Android APK (universal)',
  });
  assert.deepEqual(classifyReleaseAsset('ClockBlock-v0.1.aab'), {
    kind: 'package',
    platformLabel: 'Android App Bundle',
  });
  assert.deepEqual(classifyReleaseAsset('svagview_0.1.4_amd64.deb'), {
    kind: 'package',
    platformLabel: 'Linux (.deb)',
  });
  assert.deepEqual(classifyReleaseAsset('Hexy-0.2.1.jar'), {
    kind: 'portable',
    platformLabel: 'Java JAR',
  });
  assert.deepEqual(classifyReleaseAsset('tor_fetcher-0.1.0-py3-none-any.whl'), {
    kind: 'package',
    platformLabel: 'Python Wheel',
  });
  assert.deepEqual(classifyReleaseAsset('SHA256SUMS.txt'), {
    kind: 'checksum',
    platformLabel: 'SHA-256 Checksum',
  });
  assert.deepEqual(classifyReleaseAsset('checksums.sha256'), {
    kind: 'checksum',
    platformLabel: 'SHA-256 Checksum',
  });
  assert.deepEqual(classifyReleaseAsset('BSDM-v1.0-web.zip'), {
    kind: 'archive',
    platformLabel: 'Web Bundle (.zip)',
  });
  assert.deepEqual(classifyReleaseAsset('BSDM-v1.0-web.tar.gz'), {
    kind: 'archive',
    platformLabel: 'Web Bundle (.tar.gz)',
  });
  assert.deepEqual(classifyReleaseAsset('mapping-v0.1.0.txt'), {
    kind: 'mapping',
    platformLabel: 'R8 / ProGuard Mapping',
  });
  assert.deepEqual(classifyReleaseAsset('DoctorLestrange-v0.1.0.apk.sha256'), {
    kind: 'checksum',
    platformLabel: 'SHA-256 Checksum',
  });
});

test('pickPrimaryApkAsset and resolveCompanionAppDownload handle live APK, no-APK, and fallback states', () => {
  const multiAbiRelease = normalizeGitHubRelease(
    {
      tag_name: 'v0.2.0',
      name: 'DoctorLestrange v0.2.0',
      published_at: '2026-12-27T00:00:00Z',
      html_url: 'https://github.com/DoctorLestrange/DoctorLestrange/releases/tag/v0.2.0',
      assets: [
        {
          id: 1,
          name: 'app-armeabi-v7a.apk',
          size: 3_000_000,
          download_count: 1,
          browser_download_url: 'https://github.com/DoctorLestrange/DoctorLestrange/releases/download/v0.2.0/app-armeabi-v7a.apk',
        },
        {
          id: 2,
          name: 'app-arm64-v8a.apk',
          size: 3_500_000,
          download_count: 2,
          browser_download_url: 'https://github.com/DoctorLestrange/DoctorLestrange/releases/download/v0.2.0/app-arm64-v8a.apk',
        },
        {
          id: 3,
          name: 'app-universal.apk',
          size: 5_000_000,
          download_count: 3,
          browser_download_url: 'https://github.com/DoctorLestrange/DoctorLestrange/releases/download/v0.2.0/app-universal.apk',
        },
      ],
    },
    'DoctorLestrange',
  )!;

  assert.equal(pickPrimaryApkAsset(multiAbiRelease)?.name, 'app-universal.apk');

  const resolvedLive = resolveCompanionAppDownload({
    status: 'available',
    release: multiAbiRelease,
    fetchedAt: Date.now(),
    source: 'live',
  });
  assert.equal(resolvedLive.isDirectApk, true);
  assert.equal(resolvedLive.tagName, 'v0.2.0');
  assert.equal(resolvedLive.apkName, 'app-universal.apk');

  const releaseWithoutApk = normalizeGitHubRelease(
    {
      tag_name: 'v0.3.0',
      html_url: 'https://github.com/DoctorLestrange/DoctorLestrange/releases/tag/v0.3.0',
      assets: [],
    },
    'DoctorLestrange',
  )!;
  const resolvedNoApk = resolveCompanionAppDownload({
    status: 'available',
    release: releaseWithoutApk,
    fetchedAt: Date.now(),
    source: 'live',
  });
  assert.equal(resolvedNoApk.isDirectApk, false);
  assert.equal(resolvedNoApk.downloadUrl, releaseWithoutApk.htmlUrl);

  const resolvedFallback = resolveCompanionAppDownload(null);
  assert.equal(resolvedFallback.isDirectApk, true);
  assert.equal(resolvedFallback.source, 'snapshot');
  assert.equal(resolvedFallback.tagName, 'v0.1.0');
});

test('normalizeGitHubRelease sorts builds before checksums and filters unsafe download URLs', () => {
  const normalized = normalizeGitHubRelease(
    {
      tag_name: 'v0.4.1',
      name: 'FFsake v0.4.1',
      published_at: '2026-12-16T06:15:03Z',
      html_url: 'javascript:alert(1)',
      prerelease: false,
      body: 'Release notes',
      assets: [
        {
          id: 1,
          name: 'SHA256SUMS.txt',
          size: 256,
          download_count: 1,
          content_type: 'text/plain',
          browser_download_url: 'https://github.com/DoctorLestrange/FFsake/releases/download/v0.4.1/SHA256SUMS.txt',
        },
        {
          id: 2,
          name: 'evil.exe',
          size: 99,
          download_count: 0,
          browser_download_url: 'javascript:alert(1)',
        },
        {
          id: 3,
          name: 'FFsake-v0.4.1-windows-x64.zip',
          size: 16_000_000,
          download_count: -4,
          browser_download_url: 'https://github.com/DoctorLestrange/FFsake/releases/download/v0.4.1/FFsake-v0.4.1-windows-x64.zip',
        },
        {
          id: 4,
          name: 'FFsake-v0.4.1-windows-x64-setup.exe',
          size: 13_000_000,
          download_count: 5,
          browser_download_url: 'https://github.com/DoctorLestrange/FFsake/releases/download/v0.4.1/FFsake-v0.4.1-windows-x64-setup.exe',
        },
      ],
    },
    'FFsake',
  );

  assert.ok(normalized);
  assert.equal(normalized.htmlUrl, 'https://github.com/DoctorLestrange/FFsake/releases/tag/v0.4.1');
  assert.deepEqual(
    normalized.assets.map((a) => a.name),
    [
      'FFsake-v0.4.1-windows-x64-setup.exe',
      'FFsake-v0.4.1-windows-x64.zip',
      'SHA256SUMS.txt',
    ],
  );
  assert.equal(normalized.assets[1].downloadCount, 0);
  assert.equal(normalizeGitHubRelease({}, 'FFsake'), null);
});

