import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDownRight, ArrowUpRight, Download } from 'lucide-react';
import { GITHUB_REPOS_URL, HERO_ARTWORK_PATH } from '../data/githubSnapshot';
import type { CompanionAppDownloadInfo, GitHubProfile, PortfolioStats } from '../types/portfolio';
import { formatFileSize } from '../utils/repoUtils';

interface HeroSectionProps {
  profile: GitHubProfile;
  stats: PortfolioStats;
  companionDownload: CompanionAppDownloadInfo;
}

const MARQUEE_ITEMS = [
  'Offline-first utilities',
  'Web & Android studios',
  'Native Rust & Slint tools',
  'Zero-telemetry cryptography',
  'Tactile 60 FPS arcade games',
  'Open-source craftsmanship',
];

export function HeroSection({ profile, stats, companionDownload }: HeroSectionProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <section id="top" className="relative overflow-x-clip pt-10 sm:pt-14 lg:pt-20 pb-8">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8">
        {/* Split-Screen Hero with matched vertical stretch */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch gap-8 lg:gap-12">
          {/* Left Column: Editorial Typographic Hierarchy */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex flex-col justify-between py-2 lg:py-4"
          >
            <div>
              <p className="text-xs sm:text-[13px] font-medium text-[#A1A1AA] tracking-wide mb-5">
                <span>Open-Source Software Studio</span>
                <span className="mx-2 text-white/25" aria-hidden="true">
                  {' · '}
                </span>
                <span>Web, Android &amp; Desktop</span>
              </p>

              <h1 className="font-display font-bold tracking-[-0.03em] text-[#F5F5F7] text-[clamp(2.35rem,4.5vw,4.15rem)] leading-[1.04] max-w-[16ch]">
                Precision tools built to live on your device.
              </h1>

              <p className="mt-6 text-[15px] sm:text-base text-[#A1A1AA] leading-[1.65] max-w-[54ch]">
                I am <span className="text-[#F5F5F7] font-medium">{profile.name}</span>. I craft
                fast, offline-first personal applications and share every line openly on GitHub —
                spanning Indian GST billing studios, Rust vector viewers, cryptographic utilities,
                and 60 FPS arcade games.
              </p>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href="#apps"
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#070709] bg-[#F2B705] hover:bg-[#FFCA28] rounded-xl transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070709]"
              >
                <span>Explore All {stats.totalApps} Apps</span>
                <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href={companionDownload.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={
                  companionDownload.isDirectApk
                    ? `Download DoctorLestrange Android App ${companionDownload.tagName ?? ''} APK`.trim()
                    : 'Open latest DoctorLestrange Android App release'
                }
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-[#F5F5F7] bg-[#14141A] hover:bg-[#1C1C24] border border-white/[0.12] hover:border-[#F2B705]/60 rounded-xl transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070709]"
              >
                <Download className="w-4 h-4 text-[#F2B705]" aria-hidden="true" />
                <span>Download Android App</span>
                {companionDownload.tagName && companionDownload.sizeBytes !== null && (
                  <span className="hidden sm:inline font-mono text-xs font-normal text-[#A1A1AA]">
                    {companionDownload.tagName} · {formatFileSize(companionDownload.sizeBytes)}
                  </span>
                )}
              </a>

              <a
                href={GITHUB_REPOS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 py-2 text-sm font-medium text-[#E4E4E7] hover:text-[#F2B705] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] rounded-sm"
              >
                <span>Browse GitHub</span>
                <ArrowUpRight
                  className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
            </div>
          </motion.div>

          {/* Right Column: High-Impact Framed Visual Anchor */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-6 flex"
          >
            <div className="relative w-full min-h-[280px] sm:min-h-[360px] lg:h-full rounded-2xl overflow-hidden border border-white/[0.1] bg-[#0E0E12] group">
              {!heroImgFailed ? (
                <img
                  src={HERO_ARTWORK_PATH}
                  alt="Machined matte obsidian aluminum monoliths and smoked glass optical lens with burnished amber rim light"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full min-h-[320px] flex flex-col items-center justify-center bg-gradient-to-br from-[#14141A] via-[#0E0E12] to-[#070709] p-8 text-center">
                  <span className="font-display text-2xl font-semibold text-[#F5F5F7]">
                    {profile.name}
                  </span>
                  <span className="mt-2 text-sm text-[#A1A1AA]">
                    Offline-First Software Monograph
                  </span>
                </div>
              )}

              {/* Measured bottom contrast scrim */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#070709]/95 via-[#070709]/55 to-transparent pointer-events-none"
              />

              <div className="absolute inset-x-0 bottom-0 px-5 py-4 sm:px-6 sm:py-5 flex items-end justify-between gap-4">
                <p className="text-xs sm:text-[13px] font-medium text-[#E4E4E7]">
                  Offline-first · Zero telemetry · Open Source (MIT, Apache &amp; GPLv3)
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column Quantitative Proof Row Below Hero Split */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="mt-12 lg:mt-16 border-y border-white/[0.08] py-7 grid grid-cols-2 lg:grid-cols-4 gap-y-6 gap-x-8"
        >
          <div className="lg:pr-6 lg:border-r lg:border-white/[0.08]">
            <p className="font-mono tabular-nums text-3xl sm:text-4xl font-medium text-[#F5F5F7] tracking-tight">
              {stats.totalApps}
            </p>
            <p className="mt-1.5 text-xs sm:text-sm text-[#A1A1AA]">Public GitHub Repositories</p>
          </div>

          <div className="lg:pr-6 lg:border-r lg:border-white/[0.08]">
            <p className="font-mono tabular-nums text-3xl sm:text-4xl font-medium text-[#F5F5F7] tracking-tight">
              {stats.liveWebDemos}
            </p>
            <p className="mt-1.5 text-xs sm:text-sm text-[#A1A1AA]">Live Browser Applications</p>
          </div>

          <div className="lg:pr-6 lg:border-r lg:border-white/[0.08]">
            <p className="font-mono tabular-nums text-3xl sm:text-4xl font-medium text-[#F5F5F7] tracking-tight">
              {stats.languagesCount}
            </p>
            <p className="mt-1.5 text-xs sm:text-sm text-[#A1A1AA]">
              Core Languages &amp; Toolchains
            </p>
          </div>

          <div>
            <p className="font-mono tabular-nums text-3xl sm:text-4xl font-medium text-[#F2B705] tracking-tight">
              {stats.totalStars}
            </p>
            <p className="mt-1.5 text-xs sm:text-sm text-[#A1A1AA]">Total Community Stars</p>
          </div>
        </motion.div>
      </div>

      {/* Subtle Animated Editorial Marquee Divider */}
      <div
        aria-hidden="true"
        className="mt-8 border-b border-white/[0.06] py-3.5 overflow-hidden select-none"
      >
        <div className="animate-editorial-marquee text-xs sm:text-[13px] text-[#71717A] tracking-wide">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center shrink-0">
              {MARQUEE_ITEMS.map((item) => (
                <span key={`${dup}-${item}`} className="flex items-center shrink-0">
                  <span className="px-5">{item}</span>
                  <span className="text-[#F2B705]/60">·</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
