import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { AboutSection } from './components/AboutSection';
import { AppCatalog } from './components/AppCatalog';
import { CompanionAppSection } from './components/CompanionAppSection';
import { EcosystemsSection } from './components/EcosystemsSection';
import { FeaturedBento } from './components/FeaturedBento';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { ProjectModal } from './components/ProjectModal';
import { COMPANION_APP_REPO, HERO_ARTWORK_PATH } from './data/githubSnapshot';
import type { CompanionAppDownloadInfo, FilterState, PortfolioApp } from './types/portfolio';
import {
  fetchLatestRepoRelease,
  getInitialSnapshotData,
  syncGitHubPortfolio,
} from './utils/githubService';
import {
  buildAppFamilies,
  buildStructuredDataJsonLd,
  computePortfolioStats,
  filterAndSortApps,
  getCompanionApps,
  getSnapshotCompanionAppDownload,
  resolveCompanionAppDownload,
} from './utils/repoUtils';

const DEFAULT_TITLE = 'DoctorLestrange — Offline-First Apps & Software Studio';

const INITIAL_FILTERS: FilterState = {
  filter: 'All',
  language: 'All',
  query: '',
  sort: 'featured',
};

function upsertHeadMeta(selector: string, createTag: () => HTMLElement, update: (el: HTMLElement) => void) {
  let el = document.head.querySelector<HTMLElement>(selector);
  if (!el) {
    el = createTag();
    document.head.appendChild(el);
  }
  update(el);
}

export default function App() {
  const initial = useMemo(() => getInitialSnapshotData(), []);

  const [profile, setProfile] = useState(initial.profile);
  const [apps, setApps] = useState<PortfolioApp[]>(initial.apps);
  const [syncSource, setSyncSource] = useState<'live' | 'cache' | 'snapshot'>(initial.source);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [selectedAppName, setSelectedAppName] = useState<string | null>(null);
  const [autoOpenDownloads, setAutoOpenDownloads] = useState(false);
  const [companionDownload, setCompanionDownload] = useState<CompanionAppDownloadInfo>(() =>
    getSnapshotCompanionAppDownload(),
  );
  const manualSyncControllerRef = useRef<AbortController | null>(null);

  // Sync live GitHub repositories and companion app APK release on mount (10-min TTL cache)
  useEffect(() => {
    const controller = new AbortController();
    setIsSyncing(true);

    syncGitHubPortfolio({ signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        setProfile(result.profile);
        setApps(result.apps);
        setSyncSource(result.source);
      })
      .catch(() => {
        // Ignore abort errors
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsSyncing(false);
        }
      });

    fetchLatestRepoRelease(COMPANION_APP_REPO, {
      isWebApp: false,
      signal: controller.signal,
    })
      .then((releaseResult) => {
        if (controller.signal.aborted) return;
        setCompanionDownload(resolveCompanionAppDownload(releaseResult));
      })
      .catch(() => {
        // Keep verified fallback APK download link
      });

    return () => {
      controller.abort();
      manualSyncControllerRef.current?.abort();
    };
  }, []);

  // Support deep-link URL hash (#project/Billuminati) and close modal when navigating away
  useEffect(() => {
    const syncFromHash = (clearIfAbsent: boolean) => {
      const match = window.location.hash.match(/^#project\/(.+)$/i);
      if (match) {
        try {
          const target = decodeURIComponent(match[1]).toLowerCase();
          const found = apps.find((a) => a.name.toLowerCase() === target);
          if (found) {
            setSelectedAppName(found.name);
          } else if (clearIfAbsent) {
            setSelectedAppName(null);
          }
        } catch {
          if (clearIfAbsent) setSelectedAppName(null);
        }
      } else if (clearIfAbsent) {
        setSelectedAppName(null);
      }
    };

    syncFromHash(false);
    const onHashChange = () => syncFromHash(true);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [apps]);

  const selectedApp = useMemo(
    () => (selectedAppName ? apps.find((a) => a.name === selectedAppName) ?? null : null),
    [apps, selectedAppName],
  );

  // Keep canonical link, OpenGraph/Twitter absolute URLs, and JSON-LD Schema.org synced for SEO
  useEffect(() => {
    const canonicalUrl = window.location.origin + window.location.pathname;
    const absoluteHeroImage = `${window.location.origin}${HERO_ARTWORK_PATH}`;

    upsertHeadMeta(
      'link[rel="canonical"]',
      () => {
        const link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        return link;
      },
      (el) => el.setAttribute('href', canonicalUrl),
    );

    upsertHeadMeta(
      'meta[property="og:url"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:url');
        return meta;
      },
      (el) => el.setAttribute('content', canonicalUrl),
    );

    upsertHeadMeta(
      'meta[property="og:image"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('property', 'og:image');
        return meta;
      },
      (el) => el.setAttribute('content', absoluteHeroImage),
    );

    upsertHeadMeta(
      'meta[name="twitter:image"]',
      () => {
        const meta = document.createElement('meta');
        meta.setAttribute('name', 'twitter:image');
        return meta;
      },
      (el) => el.setAttribute('content', absoluteHeroImage),
    );

    const jsonLd = buildStructuredDataJsonLd(profile, apps, canonicalUrl);
    upsertHeadMeta(
      'script#portfolio-structured-data',
      () => {
        const script = document.createElement('script');
        script.id = 'portfolio-structured-data';
        script.setAttribute('type', 'application/ld+json');
        return script;
      },
      (el) => {
        el.textContent = jsonLd;
      },
    );
  }, [profile, apps]);

  useEffect(() => {
    document.title = selectedApp
      ? `${selectedApp.displayName} — DoctorLestrange Open-Source Apps`
      : DEFAULT_TITLE;
  }, [selectedApp]);

  const stats = useMemo(() => computePortfolioStats(apps), [apps]);
  const families = useMemo(() => buildAppFamilies(apps), [apps]);
  const filteredApps = useMemo(() => filterAndSortApps(apps, filters), [apps, filters]);
  const availableLanguages = useMemo(
    () => stats.languageBreakdown.map((item) => item.language),
    [stats],
  );
  const companions = useMemo(
    () => (selectedApp ? getCompanionApps(selectedApp, apps) : []),
    [selectedApp, apps],
  );
  const companionAndroidApp = useMemo(
    () => apps.find((a) => a.name.toLowerCase() === COMPANION_APP_REPO.toLowerCase()) ?? null,
    [apps],
  );

  const handleUpdateFilters = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleSelectApp = useCallback((app: PortfolioApp) => {
    setAutoOpenDownloads(false);
    setSelectedAppName(app.name);
    try {
      window.history?.replaceState?.(null, '', `#project/${encodeURIComponent(app.name)}`);
    } catch {
      // Ignore History API restrictions in sandboxed iframes
    }
  }, []);

  const handleOpenDownloads = useCallback((app: PortfolioApp) => {
    setAutoOpenDownloads(true);
    setSelectedAppName(app.name);
    try {
      window.history?.replaceState?.(null, '', `#project/${encodeURIComponent(app.name)}`);
    } catch {
      // Ignore History API restrictions in sandboxed iframes
    }
  }, []);

  const handleCloseModal = useCallback(() => {
    setSelectedAppName(null);
    setAutoOpenDownloads(false);
    try {
      if (window.location.hash.startsWith('#project/')) {
        window.history?.replaceState?.(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // Ignore History API restrictions in sandboxed iframes
    }
  }, []);

  const handleManualSync = useCallback(async () => {
    manualSyncControllerRef.current?.abort();
    const controller = new AbortController();
    manualSyncControllerRef.current = controller;

    setIsSyncing(true);
    setSyncError(null);
    try {
      const [result, releaseResult] = await Promise.all([
        syncGitHubPortfolio({
          forceRefresh: true,
          signal: controller.signal,
        }),
        fetchLatestRepoRelease(COMPANION_APP_REPO, {
          isWebApp: false,
          forceRefresh: true,
          signal: controller.signal,
        }).catch(() => null),
      ]);
      if (controller.signal.aborted) return;
      setProfile(result.profile);
      setApps(result.apps);
      setSyncSource(result.source);
      setSyncError(result.errorMessage ?? null);
      if (releaseResult && releaseResult.status === 'available') {
        setCompanionDownload(resolveCompanionAppDownload(releaseResult));
      }
    } catch {
      if (!controller.signal.aborted) {
        setSyncError('Could not refresh from GitHub right now — displaying verified archive.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setIsSyncing(false);
      }
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#070709] text-[#F5F5F7] flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#F2B705] focus:text-[#070709] focus:rounded-lg focus:font-semibold"
        >
          Skip to main content
        </a>

        <Navbar companionDownload={companionDownload} />

        <main id="main-content" className="flex-1">
          <HeroSection
            profile={profile}
            stats={stats}
            companionDownload={companionDownload}
          />
          <FeaturedBento
            apps={apps}
            onSelectApp={handleSelectApp}
            onOpenDownloads={handleOpenDownloads}
          />
          <AppCatalog
            apps={apps}
            filteredApps={filteredApps}
            filters={filters}
            availableLanguages={availableLanguages}
            syncSource={syncSource}
            isSyncing={isSyncing}
            syncError={syncError}
            onUpdateFilters={handleUpdateFilters}
            onResetFilters={handleResetFilters}
            onSelectApp={handleSelectApp}
            onOpenDownloads={handleOpenDownloads}
            onSyncGitHub={handleManualSync}
          />
          <EcosystemsSection families={families} onSelectApp={handleSelectApp} />
          <CompanionAppSection
            downloadInfo={companionDownload}
            companionApp={companionAndroidApp}
            onOpenDownloads={handleOpenDownloads}
          />
          <AboutSection profile={profile} stats={stats} />
        </main>

        <Footer companionDownload={companionDownload} />

        <ProjectModal
          app={selectedApp}
          companions={companions}
          autoOpenDownloads={autoOpenDownloads}
          onClose={handleCloseModal}
          onSelectApp={handleSelectApp}
        />
      </div>
    </MotionConfig>
  );
}
