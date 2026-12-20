import type { MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Download, ExternalLink, RefreshCw, Search, Star, X } from 'lucide-react';
import type { FilterCategory, FilterState, PortfolioApp, SortOption } from '../types/portfolio';
import { formatShortDate } from '../utils/repoUtils';
import { CategoryEmblem } from './CategoryEmblem';

interface AppCatalogProps {
  apps: PortfolioApp[];
  filteredApps: PortfolioApp[];
  filters: FilterState;
  availableLanguages: string[];
  syncSource: 'live' | 'cache' | 'snapshot';
  isSyncing: boolean;
  syncError: string | null;
  onUpdateFilters: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onSelectApp: (app: PortfolioApp) => void;
  onOpenDownloads: (app: PortfolioApp) => void;
  onSyncGitHub: () => void;
}

const FILTER_TABS: Array<{ value: FilterCategory; label: string }> = [
  { value: 'All', label: 'All Apps' },
  { value: 'Live Demo', label: 'Live Demos' },
  { value: 'Web', label: 'Web' },
  { value: 'Android', label: 'Android' },
  { value: 'Desktop', label: 'Desktop' },
  { value: 'Security & Privacy', label: 'Security' },
  { value: 'Productivity', label: 'Productivity' },
  { value: 'Media & Vector', label: 'Media & Vector' },
  { value: 'Games & Education', label: 'Games & Math' },
  { value: 'System Utilities', label: 'System' },
];

function handleSpotlightMove(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function AppCatalog({
  apps,
  filteredApps,
  filters,
  availableLanguages,
  syncSource,
  isSyncing,
  syncError,
  onUpdateFilters,
  onResetFilters,
  onSelectApp,
  onOpenDownloads,
  onSyncGitHub,
}: AppCatalogProps) {
  const hasActiveFilter =
    filters.filter !== 'All' || filters.language !== 'All' || filters.query.trim().length > 0;

  return (
    <section
      id="apps"
      aria-labelledby="catalog-heading"
      className="scroll-mt-20 py-16 sm:py-24 border-t border-white/[0.08] max-w-[1240px] mx-auto px-5 sm:px-8"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#F2B705] tracking-wide">Complete Catalog</p>
          <h2
            id="catalog-heading"
            className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F7]"
          >
            Every repository, ready to inspect
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <p
            aria-live="polite"
            className="text-xs text-[#A1A1AA] font-mono tabular-nums"
            data-testid="catalog-count"
          >
            Showing {filteredApps.length} of {apps.length} apps
            <span className="mx-1.5 text-white/25" aria-hidden="true">
              {' · '}
            </span>
            <span>
              {syncSource === 'live'
                ? 'Live GitHub data'
                : syncSource === 'cache'
                  ? 'Synced recently'
                  : 'Verified archive'}
            </span>
          </p>

          <button
            type="button"
            onClick={onSyncGitHub}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#E4E4E7] hover:text-[#F5F5F7] bg-[#0E0E12] hover:bg-[#16161D] border border-white/[0.1] rounded-lg transition-colors duration-150 disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-[#F2B705]' : ''}`}
              aria-hidden="true"
            />
            <span>{isSyncing ? 'Syncing…' : 'Sync GitHub'}</span>
          </button>
        </div>
      </div>

      {syncError && (
        <p role="status" className="mt-3 text-xs text-[#D4D4D8]">
          {syncError}
        </p>
      )}

      {/* Interactive Filter Tabs + Search & Sort Controls */}
      <div className="mt-8 space-y-4">
        {/* Segmented Filter Bar */}
        <div
          role="group"
          aria-label="Filter applications by platform or category"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {FILTER_TABS.map((tab) => {
            const active = filters.filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdateFilters({ filter: tab.value })}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] ${
                  active
                    ? 'bg-[#F2B705] text-[#070709] font-semibold'
                    : 'bg-[#0E0E12] text-[#A1A1AA] hover:text-[#F5F5F7] hover:bg-[#15151C] border border-white/[0.07]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search, Language Filter & Sort Row */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <label htmlFor="app-search" className="sr-only">
              Search applications by name, technology, or feature
            </label>
            <Search
              className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="app-search"
              type="text"
              role="searchbox"
              autoComplete="off"
              spellCheck={false}
              value={filters.query}
              onChange={(e) => onUpdateFilters({ query: e.target.value })}
              placeholder="Search apps, languages, or capabilities (e.g. Rust, GST, Snake)…"
              className="w-full h-11 pl-10 pr-10 text-sm text-[#F5F5F7] placeholder:text-[#71717A] bg-[#0E0E12] border border-white/[0.09] hover:border-white/[0.16] focus:border-[#F2B705] rounded-xl transition-colors focus:outline-none"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => onUpdateFilters({ query: '' })}
                aria-label="Clear search query"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center rounded-md text-[#A1A1AA] hover:text-[#F5F5F7] hover:bg-white/[0.08]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <label htmlFor="language-filter" className="sr-only">
              Filter by programming language
            </label>
            <select
              id="language-filter"
              value={filters.language}
              onChange={(e) => onUpdateFilters({ language: e.target.value })}
              className="w-full h-11 px-3.5 text-sm text-[#F5F5F7] bg-[#0E0E12] border border-white/[0.09] hover:border-white/[0.16] focus:border-[#F2B705] rounded-xl transition-colors focus:outline-none"
            >
              <option value="All" className="bg-[#0E0E12] text-[#F5F5F7]">
                All Languages
              </option>
              {availableLanguages.map((lang) => (
                <option key={lang} value={lang} className="bg-[#0E0E12] text-[#F5F5F7]">
                  {lang}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="sort-order" className="sr-only">
              Sort applications
            </label>
            <select
              id="sort-order"
              value={filters.sort}
              onChange={(e) => onUpdateFilters({ sort: e.target.value as SortOption })}
              className="w-full h-11 px-3.5 text-sm text-[#F5F5F7] bg-[#0E0E12] border border-white/[0.09] hover:border-white/[0.16] focus:border-[#F2B705] rounded-xl transition-colors focus:outline-none"
            >
              <option value="featured" className="bg-[#0E0E12] text-[#F5F5F7]">
                Sort: Featured
              </option>
              <option value="stars" className="bg-[#0E0E12] text-[#F5F5F7]">
                Sort: Most Stars
              </option>
              <option value="updated" className="bg-[#0E0E12] text-[#F5F5F7]">
                Sort: Recently Updated
              </option>
              <option value="name" className="bg-[#0E0E12] text-[#F5F5F7]">
                Sort: Name (A–Z)
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Grid or Empty State */}
      {filteredApps.length === 0 ? (
        <div className="mt-10 py-16 px-6 rounded-2xl border border-white/[0.08] bg-[#0E0E12] text-center">
          <p className="font-display text-xl font-semibold text-[#F5F5F7]">
            No applications match that filter
          </p>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            Try clearing your search query or switching back to all platforms.
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-6 inline-flex items-center justify-center px-5 py-2.5 text-xs font-semibold text-[#070709] bg-[#F2B705] hover:bg-[#FFCA28] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
            >
              Reset all filters
            </button>
          )}
        </div>
      ) : (
        <div
          data-testid="apps-grid"
          className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          <AnimatePresence mode="popLayout">
            {filteredApps.map((app) => (
              <motion.article
                key={app.name}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                onMouseMove={handleSpotlightMove}
                className="spotlight-surface group rounded-2xl border border-white/[0.08] hover:border-white/[0.18] bg-[#0E0E12] p-6 flex flex-col justify-between transition-colors duration-200"
              >
                <div className="relative z-10">
                  {/* Top unboxed metadata row — zero pills */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0 text-xs text-[#A1A1AA]">
                      <CategoryEmblem
                        category={app.category}
                        className="w-4 h-4 text-[#F2B705] shrink-0"
                      />
                      <span className="truncate">{app.platform}</span>
                      <span className="text-white/25" aria-hidden="true">
                        ·
                      </span>
                      <span className="truncate">{app.language}</span>
                    </div>

                    <div
                      className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[#D4D4D8] shrink-0"
                      aria-label={`${app.stars} GitHub stars`}
                    >
                      <Star className="w-3.5 h-3.5 text-[#F2B705]" aria-hidden="true" />
                      <span>{app.stars}</span>
                    </div>
                  </div>

                  {/* Primary Title */}
                  <h3 className="mt-4 font-display text-xl font-bold tracking-tight text-[#F5F5F7] group-hover:text-[#F2B705] transition-colors duration-150">
                    <button
                      type="button"
                      onClick={() => onSelectApp(app)}
                      className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] rounded-sm"
                    >
                      {app.displayName}
                    </button>
                  </h3>

                  {/* Description */}
                  <p className="mt-2.5 text-sm text-[#A1A1AA] leading-[1.6] line-clamp-3">
                    {app.description}
                  </p>
                </div>

                {/* Bottom Unboxed Metadata & Action Bar */}
                <div className="relative z-10 mt-6 pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <div className="text-xs text-[#71717A] truncate">
                    <span>{app.license}</span>
                    <span className="mx-1 text-white/20" aria-hidden="true">
                      {' · '}
                    </span>
                    <span className="font-mono tabular-nums">{formatShortDate(app.pushedAt)}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {app.homepage && (
                      <a
                        href={app.homepage}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open live demo for ${app.displayName}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#F2B705] hover:text-[#FFCA28] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] rounded-sm"
                      >
                        <span>Demo</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => onOpenDownloads(app)}
                      aria-label={`View downloads for ${app.displayName}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#D4D4D8] hover:text-[#F2B705] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] rounded-sm"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>Downloads</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectApp(app)}
                      aria-label={`View details for ${app.displayName}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#E4E4E7] hover:text-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] rounded-sm"
                    >
                      <span>Details</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </motion.article>
            ))}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
