import { ArrowUp, ArrowUpRight, Download } from 'lucide-react';
import { GITHUB_PROFILE_URL, GITHUB_REPOS_URL } from '../data/githubSnapshot';
import type { CompanionAppDownloadInfo } from '../types/portfolio';

interface FooterProps {
  companionDownload: CompanionAppDownloadInfo;
}

export function Footer({ companionDownload }: FooterProps) {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-white/[0.08] mt-12">
      <div className="max-w-[1240px] mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="font-display text-base font-bold text-[#F5F5F7]">DoctorLestrange</p>
          <p className="mt-1 text-xs text-[#71717A]">
            Open-source offline-first applications · MIT, Apache &amp; GPLv3 licensed
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-[#A1A1AA]">
          <a
            href={companionDownload.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[#F2B705] hover:text-[#FFCA28] font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Android App{companionDownload.isDirectApk ? ' (APK)' : ''}
            </span>
          </a>

          <a
            href={GITHUB_PROFILE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#F5F5F7] transition-colors whitespace-nowrap shrink-0"
          >
            <span>GitHub Profile</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <a
            href={GITHUB_REPOS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-[#F5F5F7] transition-colors whitespace-nowrap shrink-0"
          >
            <span>All Repositories</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="inline-flex items-center gap-1.5 text-[#D4D4D8] hover:text-[#F2B705] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] rounded-sm"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
