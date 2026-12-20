import {
  GITHUB_PROFILE_URL,
  GITHUB_REPOS_URL,
  GITHUB_USERNAME,
  SNAPSHOT_PROFILE,
  SNAPSHOT_REPOS,
} from '../data/githubSnapshot';
import type {
  GitHubProfile,
  GitHubReleaseInfo,
  PortfolioApp,
  RawGitHubRepo,
  RepoReleaseResult,
} from '../types/portfolio';
import {
  isExcludedRepo,
  mergeGitHubRepos,
  normalizeGitHubRelease,
  normalizeSafeUrl,
} from './repoUtils';

const CACHE_KEY = `gh_portfolio_cache_v3_${GITHUB_USERNAME}`;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes to stay well within GitHub's 60 req/hr unauthenticated rate limit
const API_TIMEOUT_MS = 8000;
const README_TIMEOUT_MS = 6000;
const MAX_README_CHARS = 32_000;

interface CachedGitHubPayload {
  fetchedAt: number;
  profile: GitHubProfile;
  repos: RawGitHubRepo[];
}

export interface GitHubSyncResult {
  profile: GitHubProfile;
  apps: PortfolioApp[];
  source: 'live' | 'cache' | 'snapshot';
  syncedAt: number;
  errorMessage?: string;
}

function isValidRawRepo(value: unknown): value is RawGitHubRepo {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<RawGitHubRepo>;
  return (
    typeof candidate.id === 'number' &&
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    typeof candidate.html_url === 'string'
  );
}

function isValidProfile(value: unknown): value is GitHubProfile {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GitHubProfile>;
  return (
    typeof candidate.login === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.bio === 'string' &&
    typeof candidate.htmlUrl === 'string'
  );
}

function readCache(allowStale = false): CachedGitHubPayload | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedGitHubPayload>;
    if (
      typeof parsed?.fetchedAt !== 'number' ||
      !isValidProfile(parsed?.profile) ||
      !Array.isArray(parsed?.repos) ||
      parsed.repos.length === 0 ||
      !parsed.repos.every(isValidRawRepo)
    ) {
      window.localStorage.removeItem(CACHE_KEY);
      return null;
    }
    if (!allowStale && Date.now() - parsed.fetchedAt > CACHE_TTL_MS) {
      return null;
    }
    return parsed as CachedGitHubPayload;
  } catch {
    try {
      window.localStorage?.removeItem(CACHE_KEY);
    } catch {
      // Ignore storage errors
    }
    return null;
  }
}

function writeCache(payload: CachedGitHubPayload): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

async function fetchWithTimeout(
  url: string,
  options: { headers?: HeadersInit; signal?: AbortSignal; timeoutMs: number },
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = globalThis.setTimeout(() => controller.abort(), options.timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (options.signal) {
    if (options.signal.aborted) {
      globalThis.clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    return await fetch(url, {
      headers: options.headers,
      signal: controller.signal,
    });
  } finally {
    globalThis.clearTimeout(timeoutId);
    options.signal?.removeEventListener('abort', onExternalAbort);
  }
}

export function getInitialSnapshotData(): GitHubSyncResult {
  const cached = readCache();
  if (cached) {
    return {
      profile: cached.profile,
      apps: mergeGitHubRepos(cached.repos, SNAPSHOT_REPOS),
      source: 'cache',
      syncedAt: cached.fetchedAt,
    };
  }
  return {
    profile: SNAPSHOT_PROFILE,
    apps: mergeGitHubRepos(SNAPSHOT_REPOS, SNAPSHOT_REPOS),
    source: 'snapshot',
    syncedAt: Date.now(),
  };
}

function buildFallbackResult(errorMessage: string): GitHubSyncResult {
  const staleCache = readCache(true);
  if (staleCache) {
    return {
      profile: staleCache.profile,
      apps: mergeGitHubRepos(staleCache.repos, SNAPSHOT_REPOS),
      source: 'cache',
      syncedAt: staleCache.fetchedAt,
      errorMessage,
    };
  }
  return {
    profile: SNAPSHOT_PROFILE,
    apps: mergeGitHubRepos(SNAPSHOT_REPOS, SNAPSHOT_REPOS),
    source: 'snapshot',
    syncedAt: Date.now(),
    errorMessage,
  };
}

export async function syncGitHubPortfolio(
  options: { forceRefresh?: boolean; signal?: AbortSignal } = {},
): Promise<GitHubSyncResult> {
  if (!options.forceRefresh) {
    const cached = readCache();
    if (cached) {
      return {
        profile: cached.profile,
        apps: mergeGitHubRepos(cached.repos, SNAPSHOT_REPOS),
        source: 'cache',
        syncedAt: cached.fetchedAt,
      };
    }
  }

  try {
    const headers: HeadersInit = {
      Accept: 'application/vnd.github+json',
    };

    const fetchReposPages = async (): Promise<Response> => {
      const firstPage = await fetchWithTimeout(
        `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated&page=1`,
        {
          headers,
          signal: options.signal,
          timeoutMs: API_TIMEOUT_MS,
        },
      );
      return firstPage;
    };

    const [userRes, reposRes] = await Promise.all([
      fetchWithTimeout(`https://api.github.com/users/${GITHUB_USERNAME}`, {
        headers,
        signal: options.signal,
        timeoutMs: API_TIMEOUT_MS,
      }),
      fetchReposPages(),
    ]);

    if (userRes.status === 403 || reposRes.status === 403) {
      return buildFallbackResult(
        'GitHub API rate limit reached — displaying verified portfolio data.',
      );
    }

    if (!userRes.ok || !reposRes.ok) {
      throw new Error(`GitHub responded with ${userRes.status}/${reposRes.status}`);
    }

    const rawUser = await userRes.json();
    const rawReposPayload = await reposRes.json();
    if (!Array.isArray(rawReposPayload)) {
      throw new Error('Unexpected GitHub repositories payload');
    }

    let combinedReposPayload = rawReposPayload;
    if (rawReposPayload.length === 100) {
      let page = 2;
      while (page <= 10) {
        const nextRes = await fetchWithTimeout(
          `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated&page=${page}`,
          {
            headers,
            signal: options.signal,
            timeoutMs: API_TIMEOUT_MS,
          },
        );
        if (!nextRes.ok) break;
        const nextPage = await nextRes.json();
        if (!Array.isArray(nextPage) || nextPage.length === 0) break;
        combinedReposPayload = combinedReposPayload.concat(nextPage);
        if (nextPage.length < 100) break;
        page += 1;
      }
    }

    const validRepos = combinedReposPayload.filter(isValidRawRepo).filter((repo) => !isExcludedRepo(repo));
    if (validRepos.length === 0) {
      return buildFallbackResult(
        'No public repositories returned — displaying verified portfolio snapshot.',
      );
    }

    const profile: GitHubProfile = {
      login: typeof rawUser?.login === 'string' ? rawUser.login : SNAPSHOT_PROFILE.login,
      name:
        typeof rawUser?.name === 'string' && rawUser.name.trim()
          ? rawUser.name
          : typeof rawUser?.login === 'string'
            ? rawUser.login
            : SNAPSHOT_PROFILE.name,
      bio:
        typeof rawUser?.bio === 'string' && rawUser.bio.trim()
          ? rawUser.bio
          : SNAPSHOT_PROFILE.bio,
      avatarUrl: normalizeSafeUrl(rawUser?.avatar_url) ?? SNAPSHOT_PROFILE.avatarUrl,
      htmlUrl: normalizeSafeUrl(rawUser?.html_url) ?? GITHUB_PROFILE_URL,
      repositoriesUrl: GITHUB_REPOS_URL,
      publicRepos:
        typeof rawUser?.public_repos === 'number' ? rawUser.public_repos : validRepos.length,
      followers:
        typeof rawUser?.followers === 'number' ? rawUser.followers : SNAPSHOT_PROFILE.followers,
      following:
        typeof rawUser?.following === 'number' ? rawUser.following : SNAPSHOT_PROFILE.following,
    };

    const fetchedAt = Date.now();
    writeCache({ fetchedAt, profile, repos: validRepos });

    return {
      profile,
      apps: mergeGitHubRepos(validRepos, SNAPSHOT_REPOS),
      source: 'live',
      syncedAt: fetchedAt,
    };
  } catch (err) {
    if (options.signal?.aborted) {
      throw err;
    }
    return buildFallbackResult(
      'Could not reach GitHub right now — displaying verified portfolio data.',
    );
  }
}

const readmeMemoryCache = new Map<string, string>();

export async function fetchRepoReadme(
  repoName: string,
  defaultBranch: string,
  signal?: AbortSignal,
): Promise<string | null> {
  const key = `${repoName}:${defaultBranch}`;
  if (readmeMemoryCache.has(key)) {
    return readmeMemoryCache.get(key) ?? null;
  }

  try {
    const encodedBranch = defaultBranch
      .split('/')
      .map((segment) => encodeURIComponent(segment))
      .join('/');
    const res = await fetchWithTimeout(
      `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${encodeURIComponent(repoName)}/${encodedBranch}/README.md`,
      { signal, timeoutMs: README_TIMEOUT_MS },
    );
    if (!res.ok) return null;
    const text = (await res.text()).slice(0, MAX_README_CHARS);
    readmeMemoryCache.set(key, text);
    return text;
  } catch {
    return null;
  }
}

interface CachedReleasePayload {
  fetchedAt: number;
  status: 'available' | 'none';
  release?: GitHubReleaseInfo;
}

const RELEASE_CACHE_PREFIX = `gh_release_cache_v1_${GITHUB_USERNAME}_`;
const releaseMemoryCache = new Map<string, CachedReleasePayload>();

function readReleaseCache(repoName: string): CachedReleasePayload | null {
  const key = repoName.toLowerCase();
  const mem = releaseMemoryCache.get(key);
  if (mem && Date.now() - mem.fetchedAt <= CACHE_TTL_MS) {
    return mem;
  }

  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const storageKey = `${RELEASE_CACHE_PREFIX}${key}`;
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedReleasePayload>;
    if (
      typeof parsed?.fetchedAt !== 'number' ||
      (parsed.status !== 'available' && parsed.status !== 'none') ||
      (parsed.status === 'available' && !parsed.release?.tagName)
    ) {
      window.localStorage.removeItem(storageKey);
      return null;
    }
    if (Date.now() - parsed.fetchedAt > CACHE_TTL_MS) {
      return null;
    }
    const valid = parsed as CachedReleasePayload;
    releaseMemoryCache.set(key, valid);
    return valid;
  } catch {
    return null;
  }
}

function writeReleaseCache(repoName: string, payload: CachedReleasePayload): void {
  const key = repoName.toLowerCase();
  releaseMemoryCache.set(key, payload);
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(`${RELEASE_CACHE_PREFIX}${key}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function getRepoReleasesPageUrl(repoName: string): string {
  return `https://github.com/${GITHUB_USERNAME}/${encodeURIComponent(repoName)}/releases`;
}

export async function fetchLatestRepoRelease(
  repoName: string,
  options: { isWebApp?: boolean; forceRefresh?: boolean; signal?: AbortSignal } = {},
): Promise<RepoReleaseResult> {
  const isWebApp = options.isWebApp === true;
  const fallbackUrl = getRepoReleasesPageUrl(repoName);

  if (!options.forceRefresh) {
    const cached = readReleaseCache(repoName);
    if (cached) {
      if (cached.status === 'available' && cached.release) {
        return {
          status: 'available',
          release: cached.release,
          fetchedAt: cached.fetchedAt,
          source: 'cache',
        };
      }
      return {
        status: 'none',
        isWebApp,
        fetchedAt: cached.fetchedAt,
        source: 'cache',
      };
    }
  }

  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
  };
  const encodedRepo = encodeURIComponent(repoName);

  try {
    const latestRes = await fetchWithTimeout(
      `https://api.github.com/repos/${GITHUB_USERNAME}/${encodedRepo}/releases/latest`,
      { headers, signal: options.signal, timeoutMs: API_TIMEOUT_MS },
    );

    if (latestRes.status === 403 || latestRes.status === 429) {
      return {
        status: 'rate_limited',
        message: 'GitHub API rate limit reached. Open the GitHub Releases page directly to download.',
        fallbackUrl,
      };
    }

    if (latestRes.ok) {
      const payload = await latestRes.json();
      const release = normalizeGitHubRelease(payload, repoName);
      if (release) {
        const fetchedAt = Date.now();
        writeReleaseCache(repoName, { fetchedAt, status: 'available', release });
        return { status: 'available', release, fetchedAt, source: 'live' };
      }
    }

    if (latestRes.status === 404) {
      // For web apps, avoid spending a second API call checking for prereleases.
      if (!isWebApp) {
        const listRes = await fetchWithTimeout(
          `https://api.github.com/repos/${GITHUB_USERNAME}/${encodedRepo}/releases?per_page=1`,
          { headers, signal: options.signal, timeoutMs: API_TIMEOUT_MS },
        );
        if (listRes.status === 403 || listRes.status === 429) {
          return {
            status: 'rate_limited',
            message:
              'GitHub API rate limit reached. Open the GitHub Releases page directly to download.',
            fallbackUrl,
          };
        }
        if (listRes.ok) {
          const listPayload = await listRes.json();
          if (Array.isArray(listPayload) && listPayload.length > 0) {
            const first = listPayload[0];
            if (!first?.draft) {
              const release = normalizeGitHubRelease(first, repoName);
              if (release) {
                const fetchedAt = Date.now();
                writeReleaseCache(repoName, { fetchedAt, status: 'available', release });
                return { status: 'available', release, fetchedAt, source: 'live' };
              }
            }
          }
        }
      }

      const fetchedAt = Date.now();
      writeReleaseCache(repoName, { fetchedAt, status: 'none' });
      return { status: 'none', isWebApp, fetchedAt, source: 'live' };
    }

    throw new Error(`GitHub releases responded with ${latestRes.status}`);
  } catch (err) {
    if (options.signal?.aborted) {
      throw err;
    }
    return {
      status: 'error',
      message: 'Could not reach GitHub Releases right now. Try again or open GitHub directly.',
      fallbackUrl,
    };
  }
}
