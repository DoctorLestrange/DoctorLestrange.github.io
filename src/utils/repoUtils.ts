import {
  COMPANION_APP_FALLBACK_APK_NAME,
  COMPANION_APP_FALLBACK_APK_URL,
  COMPANION_APP_FALLBACK_SIZE_BYTES,
  COMPANION_APP_FALLBACK_TAG,
  COMPANION_APP_RELEASES_URL,
  CURATED_APP_METADATA,
  FAMILY_DESCRIPTIONS,
  GITHUB_USERNAME,
} from '../data/githubSnapshot';
import type {
  AppCategory,
  AppFamily,
  CompanionAppDownloadInfo,
  FilterState,
  GitHubProfile,
  GitHubReleaseAsset,
  GitHubReleaseInfo,
  MarkdownBlock,
  MarkdownTableAlign,
  PlatformTarget,
  PortfolioApp,
  PortfolioStats,
  RawGitHubRepo,
  ReleaseAssetKind,
  RepoReleaseResult,
} from '../types/portfolio';

export function inferPlatform(raw: RawGitHubRepo): PlatformTarget {
  const lang = (raw.language ?? '').toLowerCase();
  const lowerName = raw.name.toLowerCase();
  const lowerDesc = (raw.description ?? '').toLowerCase();

  if (lang === 'kotlin' || lowerName.includes('android') || lowerDesc.includes('android')) {
    return 'Android';
  }
  if (
    lang === 'rust' ||
    lang === 'java' ||
    lang === 'c#' ||
    lang === 'python' ||
    lang === 'c++' ||
    lowerDesc.includes('desktop') ||
    lowerDesc.includes('windows')
  ) {
    return 'Desktop';
  }
  return 'Web';
}

export function inferCategory(raw: RawGitHubRepo): AppCategory {
  const text = `${raw.name} ${raw.description ?? ''}`.toLowerCase();
  if (/(encrypt|crypt|hash|tor|privacy|security|checksum)/.test(text)) {
    return 'Security & Privacy';
  }
  if (/(video|ffmpeg|ffprobe|svg|media|image|audio)/.test(text)) {
    return 'Media & Vector';
  }
  if (/(snake|game|arcade|simulator|exam|cbt|quiz|math)/.test(text)) {
    return 'Games & Education';
  }
  if (/(network|wifi|taskbar|windows|system|launcher|cli)/.test(text)) {
    return 'System Utilities';
  }
  return 'Productivity';
}

export function normalizeSafeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeHomepage(homepage: string | null | undefined): string | null {
  return normalizeSafeUrl(homepage);
}

export function normalizeLicense(
  license: { spdx_id?: string | null; name?: string | null } | null | undefined,
): string {
  if (!license) return 'Open Source';
  if (license.spdx_id && license.spdx_id !== 'NOASSERTION') {
    return license.spdx_id;
  }
  if (license.name && license.name !== 'Other') {
    return license.name;
  }
  return 'Open Source';
}

export function enrichRepo(raw: RawGitHubRepo): PortfolioApp {
  const curated = CURATED_APP_METADATA[raw.name];
  const platform = curated?.platform ?? inferPlatform(raw);
  const category = curated?.category ?? inferCategory(raw);
  const description =
    raw.description?.trim() ||
    curated?.tagline ||
    `Open-source ${platform.toLowerCase()} application by ${GITHUB_USERNAME}.`;

  const displayName =
    curated?.displayName ?? raw.name.replace(/[-_]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');

  const safeRepoSlug = encodeURIComponent(raw.name);
  const fallbackHtmlUrl = `https://github.com/${GITHUB_USERNAME}/${safeRepoSlug}`;
  const validatedHtmlUrl = normalizeSafeUrl(raw.html_url);

  const detectedLicense = normalizeLicense(raw.license);
  const license =
    detectedLicense === 'Open Source' && curated?.license ? curated.license : detectedLicense;

  return {
    id: raw.id,
    name: raw.name,
    displayName,
    tagline: curated?.tagline ?? description,
    description,
    language: raw.language?.trim() || 'Multi-language',
    stars: Number.isFinite(raw.stargazers_count) ? Math.max(0, raw.stargazers_count) : 0,
    forks: Number.isFinite(raw.forks_count) ? Math.max(0, raw.forks_count) : 0,
    homepage: normalizeHomepage(raw.homepage),
    htmlUrl: validatedHtmlUrl ?? fallbackHtmlUrl,
    cloneUrl: `https://github.com/${GITHUB_USERNAME}/${safeRepoSlug}.git`,
    license,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    pushedAt: raw.pushed_at || raw.updated_at,
    defaultBranch: raw.default_branch || 'main',
    sizeKb: raw.size ?? 0,
    platform,
    category,
    familyId: curated?.familyId,
    featuredRank: curated?.featuredRank,
    featuredImage: curated?.featuredImage,
    featuredImageAlt: curated?.featuredImageAlt,
    highlights:
      curated?.highlights ?? [
        `Built with ${raw.language || 'modern open-source tooling'} for ${platform}`,
        'Zero-telemetry open-source release hosted on GitHub',
      ],
    schemaCategory: curated?.schemaCategory ?? 'SoftwareApplication',
    operatingSystem:
      curated?.operatingSystem ??
      (platform === 'Android'
        ? 'Android'
        : platform === 'Desktop'
          ? 'Windows, macOS, Linux'
          : 'Web Browser'),
  };
}

export function isExcludedRepo(repo: RawGitHubRepo): boolean {
  if (repo.fork || repo.archived || repo.private === true) {
    return true;
  }
  const userSiteRepo = `${GITHUB_USERNAME.toLowerCase()}.github.io`;
  return repo.name.trim().toLowerCase() === userSiteRepo;
}

export function mergeGitHubRepos(
  liveRepos: RawGitHubRepo[] | null | undefined,
  fallbackRepos: RawGitHubRepo[],
): PortfolioApp[] {
  const filteredLive = Array.isArray(liveRepos)
    ? liveRepos.filter((repo) => !isExcludedRepo(repo))
    : [];
  const source =
    filteredLive.length > 0
      ? filteredLive
      : fallbackRepos.filter((repo) => !isExcludedRepo(repo));

  const uniqueMap = new Map<string, PortfolioApp>();
  for (const raw of source) {
    const enriched = enrichRepo(raw);
    uniqueMap.set(enriched.name.toLowerCase(), enriched);
  }

  return Array.from(uniqueMap.values()).sort((a, b) => {
    const rankA = a.featuredRank ?? 999;
    const rankB = b.featuredRank ?? 999;
    if (rankA !== rankB) return rankA - rankB;
    if (b.stars !== a.stars) return b.stars - a.stars;
    return Date.parse(b.pushedAt) - Date.parse(a.pushedAt);
  });
}

export function filterAndSortApps(apps: PortfolioApp[], state: FilterState): PortfolioApp[] {
  const query = state.query.trim().toLowerCase();

  const filtered = apps.filter((app) => {
    if (state.filter === 'Live Demo') {
      if (!app.homepage) return false;
    } else if (state.filter === 'Web' || state.filter === 'Android' || state.filter === 'Desktop') {
      if (app.platform !== state.filter) return false;
    } else if (state.filter !== 'All') {
      if (app.category !== state.filter) return false;
    }

    if (state.language !== 'All' && app.language !== state.language) {
      return false;
    }

    if (query) {
      const searchable = [
        app.name,
        app.displayName,
        app.tagline,
        app.description,
        app.language,
        app.platform,
        app.category,
        ...app.highlights,
      ]
        .join(' ')
        .toLowerCase();
      const tokens = query.split(/\s+/).filter(Boolean);
      if (!tokens.every((token) => searchable.includes(token))) return false;
    }

    return true;
  });

  const sorted = [...filtered];
  switch (state.sort) {
    case 'stars':
      sorted.sort((a, b) => b.stars - a.stars || a.displayName.localeCompare(b.displayName));
      break;
    case 'updated':
      sorted.sort((a, b) => Date.parse(b.pushedAt) - Date.parse(a.pushedAt));
      break;
    case 'name':
      sorted.sort((a, b) => a.displayName.localeCompare(b.displayName));
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => {
        const rankA = a.featuredRank ?? 999;
        const rankB = b.featuredRank ?? 999;
        if (rankA !== rankB) return rankA - rankB;
        if (b.stars !== a.stars) return b.stars - a.stars;
        return Date.parse(b.pushedAt) - Date.parse(a.pushedAt);
      });
      break;
  }

  return sorted;
}

export function computePortfolioStats(apps: PortfolioApp[]): PortfolioStats {
  const languageCounts = new Map<string, number>();
  const platformBreakdown: Record<PlatformTarget, number> = {
    Web: 0,
    Android: 0,
    Desktop: 0,
  };

  let totalStars = 0;
  let liveWebDemos = 0;

  for (const app of apps) {
    totalStars += app.stars;
    if (app.homepage) liveWebDemos += 1;
    platformBreakdown[app.platform] += 1;
    languageCounts.set(app.language, (languageCounts.get(app.language) ?? 0) + 1);
  }

  const totalApps = apps.length;
  const languageBreakdown = Array.from(languageCounts.entries())
    .map(([language, count]) => ({
      language,
      count,
      percentage: totalApps > 0 ? Math.round((count / totalApps) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.language.localeCompare(b.language));

  return {
    totalApps,
    totalStars,
    liveWebDemos,
    languagesCount: languageBreakdown.length,
    languageBreakdown,
    platformBreakdown,
  };
}

export function buildAppFamilies(apps: PortfolioApp[]): AppFamily[] {
  const grouped = new Map<string, PortfolioApp[]>();
  for (const app of apps) {
    if (!app.familyId) continue;
    const list = grouped.get(app.familyId) ?? [];
    list.push(app);
    grouped.set(app.familyId, list);
  }

  const order = ['billuminati', 'serpentis', 'videobrowser', 'cryptease', 'hexy', 'marksheet'];
  const families: AppFamily[] = [];

  for (const familyId of order) {
    const members = grouped.get(familyId);
    if (!members || members.length < 2) continue;
    const info = FAMILY_DESCRIPTIONS[familyId];
    const sortedMembers = [...members].sort((a, b) => {
      const platformOrder: Record<PlatformTarget, number> = { Web: 0, Android: 1, Desktop: 2 };
      return platformOrder[a.platform] - platformOrder[b.platform];
    });
    families.push({
      id: familyId,
      title: info?.title ?? familyId,
      summary: info?.summary ?? '',
      apps: sortedMembers,
    });
  }

  return families;
}

export function getCompanionApps(app: PortfolioApp, allApps: PortfolioApp[]): PortfolioApp[] {
  if (!app.familyId) return [];
  return allApps.filter((candidate) => candidate.familyId === app.familyId && candidate.name !== app.name);
}

export function formatShortDate(isoDate: string): string {
  const timestamp = Date.parse(isoDate);
  if (Number.isNaN(timestamp)) return 'Recent';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(timestamp));
}

export function buildStructuredDataJsonLd(
  profile: GitHubProfile,
  apps: PortfolioApp[],
  canonicalUrl: string,
): string {
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        url: canonicalUrl,
        name: `${profile.name} — Offline-First Apps & Software Studio`,
        description: profile.bio,
        mainEntity: {
          '@type': 'Person',
          name: profile.name,
          description: profile.bio,
          url: profile.htmlUrl,
          image: profile.avatarUrl,
          sameAs: [profile.htmlUrl, profile.repositoriesUrl],
        },
      },
      {
        '@type': 'ItemList',
        name: `${profile.name} Open-Source Applications`,
        numberOfItems: apps.length,
        itemListElement: apps.map((app, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'SoftwareApplication',
            name: app.displayName,
            applicationCategory: app.schemaCategory,
            operatingSystem: app.operatingSystem,
            url: app.homepage ?? app.htmlUrl,
            codeRepository: app.htmlUrl,
            programmingLanguage: app.language,
            description: app.description,
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'USD',
            },
          },
        })),
      },
    ],
  };
  return JSON.stringify(graph).replace(/</g, '\\u003c');
}

/**
 * Strips raw HTML tags while preserving angle brackets inside fenced code blocks
 * and inline backtick code spans (e.g. `Vec<String>`, `%TEMP%\app_<pid>`).
 */
function stripHtmlOutsideCode(markdown: string): string {
  const withoutComments = markdown.replace(/<!--[\s\S]*?-->/g, '');
  const segments = withoutComments.split(/(```[\s\S]*?```|`[^`\n]*`)/g);
  return segments
    .map((segment, idx) => (idx % 2 === 1 ? segment : segment.replace(/<\/?[a-zA-Z][^>]*>/g, '')))
    .join('');
}

function splitTableRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith('|')) {
    trimmed = trimmed.slice(1);
  }
  if (trimmed.endsWith('|') && !isEscapedChar(trimmed, trimmed.length - 1)) {
    trimmed = trimmed.slice(0, -1);
  }

  const cells: string[] = [];
  let current = '';
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === '\\' && i + 1 < trimmed.length && trimmed[i + 1] === '|') {
      current += '|';
      i += 1;
      continue;
    }
    if (ch === '|') {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  cells.push(current.trim());
  return cells;
}

function isEscapedChar(input: string, index: number): boolean {
  let backslashes = 0;
  for (let i = index - 1; i >= 0 && input[i] === '\\'; i -= 1) {
    backslashes += 1;
  }
  return backslashes % 2 === 1;
}

function parseTableDelimiterRow(
  line: string,
  expectedCols: number,
): MarkdownTableAlign[] | null {
  if (!line.includes('|') || expectedCols === 0) return null;
  const cells = splitTableRow(line);
  if (cells.length !== expectedCols) return null;

  const alignments: MarkdownTableAlign[] = [];
  for (const cell of cells) {
    if (!/^:?-+:?$/.test(cell)) return null;
    if (cell.startsWith(':') && cell.endsWith(':')) {
      alignments.push('center');
    } else if (cell.endsWith(':')) {
      alignments.push('right');
    } else {
      alignments.push('left');
    }
  }
  return alignments;
}

function isTableStart(lines: string[], index: number): boolean {
  if (index + 1 >= lines.length) return false;
  const headerLine = lines[index].trim();
  const delimiterLine = lines[index + 1].trim();
  if (!headerLine.includes('|') || !delimiterLine.includes('|')) return false;
  const headers = splitTableRow(headerLine);
  return headers.length > 0 && parseTableDelimiterRow(delimiterLine, headers.length) !== null;
}

function isHorizontalRule(line: string): boolean {
  return /^(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/.test(line.trim());
}

const MAX_TABLE_ROWS = 20;

/**
 * Pure, safe markdown-to-block parser for README previews (no raw HTML injection).
 */
export function parseMarkdownBlocks(markdown: string, maxBlocks = 14): MarkdownBlock[] {
  const cleaned = stripHtmlOutsideCode(markdown.replace(/\r\n/g, '\n')).trim();

  if (!cleaned) return [];

  const lines = cleaned.split('\n');
  const blocks: MarkdownBlock[] = [];
  let contentBlockCount = 0;
  let i = 0;

  while (i < lines.length && contentBlockCount < maxBlocks) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
      continue;
    }

    // Skip badge-only image lines
    if (/^(\[!\[.*?\]\(.*?\)\]\(.*?\)\s*)+$/.test(line) || /^!\[.*?\]\(.*?\)$/.test(line)) {
      i += 1;
      continue;
    }

    if (isHorizontalRule(line)) {
      if (blocks.length > 0 && blocks[blocks.length - 1].type !== 'hr') {
        blocks.push({ type: 'hr', content: '' });
      }
      i += 1;
      continue;
    }

    if (line.startsWith('```')) {
      const language = line.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      if (codeLines.length > 0) {
        blocks.push({ type: 'code', content: codeLines.join('\n').trim(), language });
        contentBlockCount += 1;
      }
      continue;
    }

    if (line.startsWith('### ')) {
      blocks.push({ type: 'h3', content: stripInlineMarkdown(line.slice(4)) });
      contentBlockCount += 1;
      i += 1;
      continue;
    }

    if (line.startsWith('## ')) {
      blocks.push({ type: 'h2', content: stripInlineMarkdown(line.slice(3)) });
      contentBlockCount += 1;
      i += 1;
      continue;
    }

    if (line.startsWith('# ')) {
      blocks.push({ type: 'h1', content: stripInlineMarkdown(line.slice(2)) });
      contentBlockCount += 1;
      i += 1;
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(stripInlineMarkdown(lines[i].trim().replace(/^[-*+]\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'list', content: '', items: items.slice(0, 8) });
      contentBlockCount += 1;
      continue;
    }

    if (isTableStart(lines, i)) {
      const headers = splitTableRow(line).map(stripInlineMarkdown);
      const alignments = parseTableDelimiterRow(lines[i + 1].trim(), headers.length) ?? [];
      i += 2;

      const rows: string[][] = [];
      while (i < lines.length && rows.length < MAX_TABLE_ROWS) {
        const rowLine = lines[i].trim();
        if (
          !rowLine ||
          !rowLine.includes('|') ||
          rowLine.startsWith('#') ||
          rowLine.startsWith('```') ||
          /^[-*+]\s+/.test(rowLine) ||
          isHorizontalRule(rowLine)
        ) {
          break;
        }
        const rawCells = splitTableRow(rowLine);
        const normalizedRow = headers.map((_, colIdx) =>
          stripInlineMarkdown(rawCells[colIdx] ?? ''),
        );
        rows.push(normalizedRow);
        i += 1;
      }

      // Skip any remaining rows of the same table so they aren't parsed as a paragraph
      while (i < lines.length) {
        const extraLine = lines[i].trim();
        if (
          !extraLine ||
          !extraLine.includes('|') ||
          extraLine.startsWith('#') ||
          extraLine.startsWith('```') ||
          /^[-*+]\s+/.test(extraLine) ||
          isHorizontalRule(extraLine)
        ) {
          break;
        }
        i += 1;
      }

      blocks.push({ type: 'table', content: '', headers, rows, alignments });
      contentBlockCount += 1;
      continue;
    }

    // Collect contiguous paragraph lines
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !isHorizontalRule(lines[i].trim()) &&
      !isTableStart(lines, i)
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    const text = stripInlineMarkdown(paraLines.join(' '));
    if (text) {
      blocks.push({ type: 'paragraph', content: text });
      contentBlockCount += 1;
    }
  }

  while (blocks.length > 0 && blocks[blocks.length - 1].type === 'hr') {
    blocks.pop();
  }

  return blocks;
}

function decodeBasicHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function stripInlineMarkdown(input: string): string {
  return decodeBasicHtmlEntities(
    input
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/__([^_]+)__/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/^\s*>\s*/, '')
      .trim(),
  );
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function classifyReleaseAsset(fileName: string): {
  kind: ReleaseAssetKind;
  platformLabel: string;
} {
  const lower = fileName.trim().toLowerCase();

  if (
    /(sha256|sha512|checksum|checksums|md5sum|shasum)/.test(lower) ||
    lower.endsWith('.sha256') ||
    lower.endsWith('.sha512') ||
    lower.endsWith('.sig') ||
    lower.endsWith('.asc')
  ) {
    return { kind: 'checksum', platformLabel: 'SHA-256 Checksum' };
  }

  if (/(^|[-_.])mapping([-_.v0-9]|$)/.test(lower) || lower.endsWith('.map')) {
    return { kind: 'mapping', platformLabel: 'R8 / ProGuard Mapping' };
  }

  if (lower.endsWith('.apk')) {
    if (/(?:^|[^a-z0-9])(arm64[-_]?v8a|arm64|aarch64)(?:$|[^a-z0-9])/.test(lower)) {
      return { kind: 'package', platformLabel: 'Android APK (arm64-v8a)' };
    }
    if (/(?:^|[^a-z0-9])(armeabi[-_]?v7a|armv7)(?:$|[^a-z0-9])/.test(lower)) {
      return { kind: 'package', platformLabel: 'Android APK (armeabi-v7a)' };
    }
    if (/(?:^|[^a-z0-9])(x86[-_]?64|amd64)(?:$|[^a-z0-9])/.test(lower)) {
      return { kind: 'package', platformLabel: 'Android APK (x86_64)' };
    }
    if (/(?:^|[^a-z0-9])x86(?:$|[^a-z0-9])/.test(lower)) {
      return { kind: 'package', platformLabel: 'Android APK (x86)' };
    }
    if (/(?:^|[^a-z0-9])universal(?:$|[^a-z0-9])/.test(lower)) {
      return { kind: 'package', platformLabel: 'Android APK (universal)' };
    }
    return { kind: 'package', platformLabel: 'Android APK' };
  }
  if (lower.endsWith('.aab')) {
    return { kind: 'package', platformLabel: 'Android App Bundle' };
  }
  if (lower.endsWith('.deb')) {
    return { kind: 'package', platformLabel: 'Linux (.deb)' };
  }
  if (lower.endsWith('.rpm')) {
    return { kind: 'package', platformLabel: 'Linux (.rpm)' };
  }
  if (lower.endsWith('.appimage')) {
    return { kind: 'portable', platformLabel: 'Linux AppImage' };
  }
  if (lower.endsWith('.dmg')) {
    return { kind: 'installer', platformLabel: 'macOS (.dmg)' };
  }
  if (lower.endsWith('.msi')) {
    return { kind: 'installer', platformLabel: 'Windows Installer (.msi)' };
  }
  if (lower.endsWith('.whl')) {
    return { kind: 'package', platformLabel: 'Python Wheel' };
  }
  if (lower.endsWith('.jar')) {
    return { kind: 'portable', platformLabel: 'Java JAR' };
  }
  if (lower.endsWith('.exe')) {
    if (/(setup|install|installer)/.test(lower)) {
      return { kind: 'installer', platformLabel: 'Windows Installer' };
    }
    if (/portable/.test(lower)) {
      return { kind: 'portable', platformLabel: 'Windows Portable' };
    }
    return { kind: 'portable', platformLabel: 'Windows Executable' };
  }
  if (lower.endsWith('.zip')) {
    if (/(win|windows)/.test(lower)) {
      return { kind: 'archive', platformLabel: 'Windows Archive (.zip)' };
    }
    if (/(?:^|[^a-z0-9])web(?:$|[^a-z0-9])/.test(lower)) {
      return { kind: 'archive', platformLabel: 'Web Bundle (.zip)' };
    }
    if (/cli/.test(lower)) {
      return { kind: 'archive', platformLabel: 'CLI Archive (.zip)' };
    }
    return { kind: 'archive', platformLabel: 'Archive (.zip)' };
  }
  if (lower.endsWith('.tar.gz') || lower.endsWith('.tgz') || lower.endsWith('.tar.xz')) {
    if (/linux/.test(lower)) {
      return { kind: 'archive', platformLabel: 'Linux Archive (.tar.gz)' };
    }
    if (/(?:^|[^a-z0-9])web(?:$|[^a-z0-9])/.test(lower)) {
      return { kind: 'archive', platformLabel: 'Web Bundle (.tar.gz)' };
    }
    return { kind: 'archive', platformLabel: 'Archive (.tar.gz)' };
  }
  if (/linux/.test(lower) && !/\.(txt|md|json)$/.test(lower)) {
    return { kind: 'portable', platformLabel: 'Linux Binary' };
  }

  return { kind: 'other', platformLabel: 'Download' };
}

const ASSET_KIND_ORDER: Record<ReleaseAssetKind, number> = {
  installer: 0,
  package: 1,
  portable: 2,
  archive: 3,
  other: 4,
  mapping: 5,
  checksum: 6,
};

export function normalizeGitHubRelease(
  raw: unknown,
  repoName: string,
): GitHubReleaseInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const tagName = typeof candidate.tag_name === 'string' ? candidate.tag_name.trim() : '';
  if (!tagName) return null;

  const fallbackReleaseUrl = `https://github.com/${GITHUB_USERNAME}/${encodeURIComponent(repoName)}/releases/tag/${encodeURIComponent(tagName)}`;
  const htmlUrl =
    normalizeSafeUrl(typeof candidate.html_url === 'string' ? candidate.html_url : null) ??
    fallbackReleaseUrl;

  const rawAssets = Array.isArray(candidate.assets) ? candidate.assets : [];
  const assets: GitHubReleaseAsset[] = [];

  for (const item of rawAssets) {
    if (!item || typeof item !== 'object') continue;
    const asset = item as Record<string, unknown>;
    const name = typeof asset.name === 'string' ? asset.name.trim() : '';
    const downloadUrl = normalizeSafeUrl(
      typeof asset.browser_download_url === 'string' ? asset.browser_download_url : null,
    );
    if (!name || !downloadUrl) continue;

    const { kind, platformLabel } = classifyReleaseAsset(name);
    assets.push({
      id: typeof asset.id === 'number' ? asset.id : assets.length + 1,
      name,
      sizeBytes: typeof asset.size === 'number' && Number.isFinite(asset.size) ? Math.max(0, asset.size) : 0,
      downloadCount:
        typeof asset.download_count === 'number' && Number.isFinite(asset.download_count)
          ? Math.max(0, asset.download_count)
          : 0,
      contentType: typeof asset.content_type === 'string' ? asset.content_type : 'application/octet-stream',
      downloadUrl,
      kind,
      platformLabel,
    });
  }

  assets.sort((a, b) => {
    const orderDiff = ASSET_KIND_ORDER[a.kind] - ASSET_KIND_ORDER[b.kind];
    if (orderDiff !== 0) return orderDiff;
    return a.name.localeCompare(b.name);
  });

  const name =
    typeof candidate.name === 'string' && candidate.name.trim()
      ? candidate.name.trim()
      : tagName;
  const publishedAt =
    typeof candidate.published_at === 'string' && candidate.published_at.trim()
      ? candidate.published_at.trim()
      : null;

  return {
    tagName,
    name,
    publishedAt,
    htmlUrl,
    prerelease: candidate.prerelease === true,
    body: typeof candidate.body === 'string' ? candidate.body.slice(0, 12_000) : '',
    assets,
  };
}

export function getSnapshotCompanionAppDownload(): CompanionAppDownloadInfo {
  return {
    tagName: COMPANION_APP_FALLBACK_TAG,
    apkName: COMPANION_APP_FALLBACK_APK_NAME,
    downloadUrl: COMPANION_APP_FALLBACK_APK_URL,
    sizeBytes: COMPANION_APP_FALLBACK_SIZE_BYTES,
    releaseUrl: COMPANION_APP_RELEASES_URL,
    isDirectApk: true,
    source: 'snapshot',
  };
}

export function pickPrimaryApkAsset(release: GitHubReleaseInfo): GitHubReleaseAsset | null {
  const apks = release.assets.filter((asset) => asset.name.toLowerCase().endsWith('.apk'));
  if (apks.length === 0) return null;

  const universal = apks.find((asset) => /universal/i.test(asset.name));
  if (universal) return universal;

  const arm64 = apks.find((asset) => /(arm64[-_]?v8a|arm64|aarch64)/i.test(asset.name));
  if (arm64) return arm64;

  return apks[0];
}

export function resolveCompanionAppDownload(
  result: RepoReleaseResult | null | undefined,
): CompanionAppDownloadInfo {
  if (result?.status === 'available') {
    const apk = pickPrimaryApkAsset(result.release);
    if (apk) {
      return {
        tagName: result.release.tagName,
        apkName: apk.name,
        downloadUrl: apk.downloadUrl,
        sizeBytes: apk.sizeBytes,
        releaseUrl: result.release.htmlUrl,
        isDirectApk: true,
        source: result.source,
      };
    }
    return {
      tagName: result.release.tagName,
      apkName: null,
      downloadUrl: result.release.htmlUrl,
      sizeBytes: null,
      releaseUrl: result.release.htmlUrl,
      isDirectApk: false,
      source: result.source,
    };
  }

  return getSnapshotCompanionAppDownload();
}
