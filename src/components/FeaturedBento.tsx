import { useState, type MouseEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Download, ExternalLink } from 'lucide-react';
import type { PortfolioApp } from '../types/portfolio';

interface FeaturedBentoProps {
  apps: PortfolioApp[];
  onSelectApp: (app: PortfolioApp) => void;
  onOpenDownloads: (app: PortfolioApp) => void;
}

function handleSpotlightMove(e: MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function FeaturedBento({ apps, onSelectApp, onOpenDownloads }: FeaturedBentoProps) {
  const featured = apps
    .filter((app) => typeof app.featuredRank === 'number')
    .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99))
    .slice(0, 4);

  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  if (featured.length === 0) return null;

  const spanClasses = [
    'lg:col-span-7 min-h-[360px] sm:min-h-[410px]',
    'lg:col-span-5 min-h-[360px] sm:min-h-[410px]',
    'lg:col-span-5 min-h-[340px] sm:min-h-[380px]',
    'lg:col-span-7 min-h-[340px] sm:min-h-[380px]',
  ];

  return (
    <section
      id="featured"
      aria-labelledby="featured-heading"
      className="scroll-mt-20 py-16 sm:py-24 max-w-[1240px] mx-auto px-5 sm:px-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-medium text-[#F2B705] tracking-wide">Selected Works</p>
          <h2
            id="featured-heading"
            className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F7]"
          >
            Flagship releases
          </h2>
        </div>
        <p className="text-sm text-[#A1A1AA] max-w-[44ch]">
          Four standout builds spanning browser-local GST invoicing, native Rust SVG viewing,
          one-click Windows network switching, and encrypted Android cloud sync.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6">
        {featured.map((app, index) => {
          const imgBroken = failedImages[app.name];
          return (
            <motion.article
              key={app.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.45,
                delay: index * 0.06,
                ease: [0.16, 1, 0.3, 1],
              }}
              onMouseMove={handleSpotlightMove}
              className={`spotlight-surface group relative rounded-2xl overflow-hidden border border-white/[0.09] hover:border-white/[0.2] bg-[#0E0E12] transition-colors duration-200 flex flex-col justify-end ${spanClasses[index] ?? 'lg:col-span-6 min-h-[360px]'}`}
            >
              {/* Background editorial photograph */}
              {app.featuredImage && !imgBroken ? (
                <img
                  src={app.featuredImage}
                  alt={app.featuredImageAlt ?? `${app.displayName} showcase artwork`}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  onError={() => setFailedImages((prev) => ({ ...prev, [app.name]: true }))}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-[#16161E] via-[#0E0E12] to-[#070709]"
                />
              )}

              {/* Measured readability scrim */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#070709] via-[#070709]/65 to-[#070709]/15 transition-opacity duration-300"
              />

              {/* Card foreground content */}
              <div className="relative z-10 p-6 sm:p-8 flex flex-col justify-end h-full">
                {/* Clean unboxed inline metadata — zero pills */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#D4D4D8]">
                  <span className="text-[#F2B705]">{app.platform}</span>
                  <span className="text-white/30" aria-hidden="true">
                    ·
                  </span>
                  <span>{app.language}</span>
                  <span className="text-white/30" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums">{app.stars} stars</span>
                  {app.homepage && (
                    <>
                      <span className="text-white/30" aria-hidden="true">
                        ·
                      </span>
                      <span>Live Web App</span>
                    </>
                  )}
                </div>

                <h3 className="mt-2.5 font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#F5F5F7]">
                  {app.displayName}
                </h3>

                <p className="mt-2 text-sm sm:text-[15px] text-[#D4D4D8] leading-relaxed max-w-[52ch] line-clamp-2">
                  {app.description}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectApp(app)}
                    aria-label={`Inspect ${app.displayName} details`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#070709] bg-[#F5F5F7] hover:bg-[#F2B705] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
                  >
                    <span>Inspect Release</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenDownloads(app)}
                    aria-label={`View downloads for ${app.displayName}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#F5F5F7] bg-[#14141A]/90 hover:bg-[#1E1E28] border border-white/[0.14] hover:border-[#F2B705]/60 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
                  >
                    <Download className="w-3.5 h-3.5 text-[#F2B705]" aria-hidden="true" />
                    <span>View Downloads</span>
                  </button>

                  {app.homepage && (
                    <a
                      href={app.homepage}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open live web demo for ${app.displayName}`}
                      className="inline-flex items-center gap-1.5 px-1 py-2 text-xs font-medium text-[#E4E4E7] hover:text-[#F2B705] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] rounded-sm"
                    >
                      <span>Launch Live App</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
