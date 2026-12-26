export type PlatformTarget = 'Web' | 'Android' | 'Desktop';

export type AppCategory =
  | 'Productivity'
  | 'Security & Privacy'
  | 'Media & Vector'
  | 'System Utilities'
  | 'Games & Education';

export type SortOption = 'featured' | 'stars' | 'updated' | 'name';

export type FilterCategory = 'All' | PlatformTarget | AppCategory | 'Live Demo';

export interface GitHubProfile {
  login: string;
  name: string;
  bio: string;
  avatarUrl: string;
  htmlUrl: string;
  repositoriesUrl: string;
  publicRepos: number;
  followers: number;
  following: number;
}

export interface RawGitHubRepo {
  id: number;
  name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  homepage: string | null;
  topics?: string[];
  license: { spdx_id?: string | null; name?: string | null } | null;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  fork: boolean;
  archived: boolean;
  private?: boolean;
  size: number;
  default_branch: string;
  html_url: string;
}

export interface CuratedAppMetadata {
  displayName?: string;
  tagline: string;
  platform: PlatformTarget;
  category: AppCategory;
  familyId?: string;
  featuredRank?: number;
  featuredImage?: string;
  featuredImageAlt?: string;
  highlights: string[];
  license?: string;
  schemaCategory: string;
  operatingSystem: string;
}

export interface PortfolioApp {
  id: number;
  name: string;
  displayName: string;
  tagline: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  homepage: string | null;
  htmlUrl: string;
  cloneUrl: string;
  license: string;
  createdAt: string;
  updatedAt: string;
  pushedAt: string;
  defaultBranch: string;
  sizeKb: number;
  platform: PlatformTarget;
  category: AppCategory;
  familyId?: string;
  featuredRank?: number;
  featuredImage?: string;
  featuredImageAlt?: string;
  highlights: string[];
  schemaCategory: string;
  operatingSystem: string;
}

export interface AppFamily {
  id: string;
  title: string;
  summary: string;
  apps: PortfolioApp[];
}

export interface PortfolioStats {
  totalApps: number;
  totalStars: number;
  liveWebDemos: number;
  languagesCount: number;
  languageBreakdown: Array<{ language: string; count: number; percentage: number }>;
  platformBreakdown: Record<PlatformTarget, number>;
}

export interface FilterState {
  filter: FilterCategory;
  language: string;
  query: string;
  sort: SortOption;
}

export type MarkdownTableAlign = 'left' | 'center' | 'right';

export interface MarkdownBlock {
  type: 'h1' | 'h2' | 'h3' | 'paragraph' | 'list' | 'code' | 'table' | 'hr';
  content: string;
  items?: string[];
  language?: string;
  headers?: string[];
  rows?: string[][];
  alignments?: MarkdownTableAlign[];
}

export type ReleaseAssetKind =
  | 'installer'
  | 'package'
  | 'portable'
  | 'archive'
  | 'mapping'
  | 'checksum'
  | 'other';

export interface GitHubReleaseAsset {
  id: number;
  name: string;
  sizeBytes: number;
  downloadCount: number;
  contentType: string;
  downloadUrl: string;
  kind: ReleaseAssetKind;
  platformLabel: string;
}

export interface GitHubReleaseInfo {
  tagName: string;
  name: string;
  publishedAt: string | null;
  htmlUrl: string;
  prerelease: boolean;
  body: string;
  assets: GitHubReleaseAsset[];
}

export type RepoReleaseResult =
  | {
      status: 'available';
      release: GitHubReleaseInfo;
      fetchedAt: number;
      source: 'live' | 'cache';
    }
  | {
      status: 'none';
      isWebApp: boolean;
      fetchedAt: number;
      source: 'live' | 'cache';
    }
  | {
      status: 'rate_limited';
      message: string;
      fallbackUrl: string;
    }
  | {
      status: 'error';
      message: string;
      fallbackUrl: string;
    };

export interface CompanionAppDownloadInfo {
  tagName: string | null;
  apkName: string | null;
  downloadUrl: string;
  sizeBytes: number | null;
  releaseUrl: string;
  isDirectApk: boolean;
  source: 'snapshot' | 'live' | 'cache';
}
