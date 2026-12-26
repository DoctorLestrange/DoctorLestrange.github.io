import { motion } from 'motion/react';
import { ArrowUpRight, Download, ShieldCheck, Smartphone } from 'lucide-react';
import type { CompanionAppDownloadInfo, PortfolioApp } from '../types/portfolio';
import { formatFileSize } from '../utils/repoUtils';

interface CompanionAppSectionProps {
  downloadInfo: CompanionAppDownloadInfo;
  companionApp: PortfolioApp | null;
  onOpenDownloads: (app: PortfolioApp) => void;
}

export function CompanionAppSection({
  downloadInfo,
  companionApp,
  onOpenDownloads,
}: CompanionAppSectionProps) {
  return (
    <section
      id="android-app"
      aria-labelledby="android-app-heading"
      className="scroll-mt-20 py-14 sm:py-20 border-t border-white/[0.08] max-w-[1240px] mx-auto px-5 sm:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="rounded-2xl border border-white/[0.1] bg-[#0E0E12] p-6 sm:p-9 flex flex-col lg:flex-row lg:items-center justify-between gap-8"
      >
        <div className="max-w-[60ch]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#A1A1AA]">
            <span className="inline-flex items-center gap-1.5 text-[#F2B705]">
              <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Companion Android App</span>
            </span>
            {downloadInfo.tagName && (
              <>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-[#E4E4E7]">{downloadInfo.tagName}</span>
              </>
            )}
            {downloadInfo.sizeBytes !== null && (
              <>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  {formatFileSize(downloadInfo.sizeBytes)}
                </span>
              </>
            )}
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <span>Android 7.0+</span>
          </div>

          <h2
            id="android-app-heading"
            className="mt-2.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F7]"
          >
            DoctorLestrange on your phone
          </h2>

          <p className="mt-3 text-sm sm:text-[15px] text-[#A1A1AA] leading-relaxed">
            Install and update every Android release from one offline-first hub with automatic
            ABI selection, SHA-256 checksum verification before install, and a full-screen launcher
            for all live web apps.
          </p>

          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#71717A]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F2B705] shrink-0" aria-hidden="true" />
            <span>
              Signed APK served directly from GitHub Releases
              {downloadInfo.apkName ? ` (${downloadInfo.apkName})` : ''}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={downloadInfo.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-semibold text-[#070709] bg-[#F2B705] hover:bg-[#FFCA28] rounded-xl transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0E12]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{downloadInfo.isDirectApk ? 'Download APK' : 'Open Latest Release'}</span>
          </a>

          {companionApp && (
            <button
              type="button"
              onClick={() => onOpenDownloads(companionApp)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 text-xs font-semibold text-[#F5F5F7] bg-[#14141A] hover:bg-[#1C1C24] border border-white/[0.12] rounded-xl transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
            >
              <span>Checksums &amp; Details</span>
            </button>
          )}

          <a
            href={downloadInfo.releaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-1 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F2B705] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] rounded-sm"
          >
            <span>Release Notes</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </motion.div>
    </section>
  );
}
