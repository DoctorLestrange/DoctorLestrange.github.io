import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Check, Copy, ExternalLink, Star, Terminal, X } from 'lucide-react';
import type { MarkdownBlock, PortfolioApp } from '../types/portfolio';
import { copyTextToClipboard } from '../utils/clipboard';
import { fetchRepoReadme } from '../utils/githubService';
import { formatShortDate, parseMarkdownBlocks } from '../utils/repoUtils';
import { CategoryEmblem } from './CategoryEmblem';

interface ProjectModalProps {
  app: PortfolioApp | null;
  companions: PortfolioApp[];
  onClose: () => void;
  onSelectApp: (app: PortfolioApp) => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ProjectModal({ app, companions, onClose, onSelectApp }: ProjectModalProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const [readmeBlocks, setReadmeBlocks] = useState<MarkdownBlock[]>([]);
  const [readmeState, setReadmeState] = useState<'idle' | 'loading' | 'loaded' | 'empty'>('idle');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const isOpen = app !== null;

  // Capture and restore focus + lock body scroll across the full modal open lifecycle
  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
      if (previousFocusRef.current && document.contains(previousFocusRef.current)) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  // Reset per-app state and fetch README whenever active project changes
  useEffect(() => {
    if (!app) return;
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopyStatus('idle');
    setHeroImgFailed(false);
    if (dialogRef.current) {
      dialogRef.current.scrollTop = 0;
    }
    closeButtonRef.current?.focus();

    const controller = new AbortController();
    setReadmeState('loading');
    setReadmeBlocks([]);

    fetchRepoReadme(app.name, app.defaultBranch, controller.signal)
      .then((raw) => {
        if (controller.signal.aborted) return;
        if (!raw) {
          setReadmeState('empty');
          return;
        }
        const parsed = parseMarkdownBlocks(raw, 12);
        setReadmeBlocks(parsed);
        setReadmeState(parsed.length > 0 ? 'loaded' : 'empty');
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setReadmeState('empty');
        }
      });

    return () => {
      controller.abort();
    };
  }, [app]);

  const handleCopyClone = async () => {
    if (!app) return;
    const command = `git clone ${app.cloneUrl}`;
    const ok = await copyTextToClipboard(command);
    setCopyStatus(ok ? 'copied' : 'failed');
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyStatus('idle');
      copyTimerRef.current = null;
    }, 2200);
  };

  return (
    <AnimatePresence>
      {app && (
        <motion.div
          key="project-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
        >
          <motion.div
            ref={dialogRef}
            key={app.name}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-project-title"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#0B0B0F] shadow-2xl"
          >
            {/* Sticky Modal Header Bar */}
            <div className="sticky top-0 z-20 flex items-center justify-between gap-4 px-6 py-4 bg-[#0B0B0F]/95 backdrop-blur-md border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5 min-w-0 text-xs text-[#A1A1AA]">
                <CategoryEmblem
                  category={app.category}
                  className="w-4 h-4 text-[#F2B705] shrink-0"
                />
                <span className="truncate">{app.category}</span>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span className="truncate">{app.platform}</span>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close project details"
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#D4D4D8] hover:text-[#F5F5F7] hover:bg-white/[0.08] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* Optional Featured Banner */}
            {app.featuredImage && !heroImgFailed && (
              <div className="relative h-44 sm:h-52 w-full overflow-hidden border-b border-white/[0.08] bg-[#0E0E12]">
                <img
                  src={app.featuredImage}
                  alt={app.featuredImageAlt ?? `${app.displayName} banner`}
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/30 to-transparent"
                />
              </div>
            )}

            {/* Main Content */}
            <div className="p-6 sm:p-8">
              {/* Title & Metadata */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A1A1AA]">
                <span className="text-[#F2B705] font-medium">{app.language}</span>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span>{app.operatingSystem}</span>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span>{app.license}</span>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#E4E4E7]">
                  <Star className="w-3 h-3 text-[#F2B705]" aria-hidden="true" />
                  {app.stars}
                </span>
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  Updated {formatShortDate(app.pushedAt)}
                </span>
              </div>

              <h2
                id="modal-project-title"
                className="mt-3 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F5F7]"
              >
                {app.displayName}
              </h2>

              <p className="mt-3 text-sm sm:text-base text-[#D4D4D8] leading-relaxed">
                {app.description}
              </p>

              {/* Primary Action Row */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {app.homepage && (
                  <a
                    href={app.homepage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#070709] bg-[#F2B705] hover:bg-[#FFCA28] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
                  >
                    <span>Launch Live App</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}

                <a
                  href={app.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] ${
                    app.homepage
                      ? 'text-[#F5F5F7] bg-[#14141A] hover:bg-[#1C1C24] border border-white/[0.12]'
                      : 'text-[#070709] bg-[#F2B705] hover:bg-[#FFCA28]'
                  }`}
                >
                  <span>View Source on GitHub</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>

              {/* Key Highlights */}
              <div className="mt-8 pt-6 border-t border-white/[0.08]">
                <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
                  Architectural highlights
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm text-[#A1A1AA]">
                  {app.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 w-1.5 h-1.5 rounded-full bg-[#F2B705] shrink-0"
                      />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Companion Editions Switcher */}
              {companions.length > 0 && (
                <div className="mt-7 pt-6 border-t border-white/[0.08]">
                  <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
                    Companion platform edition
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {companions.map((companion) => (
                      <button
                        key={companion.name}
                        type="button"
                        onClick={() => onSelectApp(companion)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#E4E4E7] hover:text-[#070709] bg-[#121218] hover:bg-[#F2B705] border border-white/[0.1] hover:border-[#F2B705] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
                      >
                        <span>Switch to {companion.displayName}</span>
                        <span className="opacity-60" aria-hidden="true">
                          ·
                        </span>
                        <span>{companion.platform}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Clone Command */}
              <div className="mt-7 pt-6 border-t border-white/[0.08]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A1A1AA]">
                    <Terminal className="w-3.5 h-3.5 text-[#F2B705]" aria-hidden="true" />
                    <span>Clone repository</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyClone}
                    aria-label={`Copy git clone command for ${app.name}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4D4D8] hover:text-[#F2B705] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705] rounded-sm"
                  >
                    {copyStatus === 'copied' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#F2B705]" aria-hidden="true" />
                        <span className="text-[#F2B705]">Copied</span>
                      </>
                    ) : copyStatus === 'failed' ? (
                      <span className="text-[#A1A1AA]">Select &amp; copy below</span>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <pre className="p-3.5 rounded-xl bg-[#070709] border border-white/[0.08] font-mono text-xs text-[#D4D4D8] overflow-x-auto">
                  <code>git clone {app.cloneUrl}</code>
                </pre>
              </div>

              {/* Live README Preview */}
              <div className="mt-7 pt-6 border-t border-white/[0.08]">
                <div className="flex items-center justify-between gap-4 mb-3">
                  <h3 className="font-display text-base font-semibold text-[#F5F5F7]">
                    Repository README excerpt
                  </h3>
                  <a
                    href={`${app.htmlUrl}#readme`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-medium text-[#A1A1AA] hover:text-[#F2B705] transition-colors whitespace-nowrap shrink-0"
                  >
                    Read full README
                  </a>
                </div>

                {readmeState === 'loading' && (
                  <div className="space-y-2.5 py-2" aria-label="Loading repository README">
                    <div className="h-3.5 w-3/4 rounded bg-white/[0.06] animate-pulse" />
                    <div className="h-3.5 w-full rounded bg-white/[0.05] animate-pulse" />
                    <div className="h-3.5 w-5/6 rounded bg-white/[0.04] animate-pulse" />
                  </div>
                )}

                {readmeState === 'loaded' && (
                  <div className="space-y-3 text-sm text-[#A1A1AA] leading-relaxed">
                    {readmeBlocks.map((block, index) => {
                      if (block.type === 'h1' || block.type === 'h2') {
                        return (
                          <h4
                            key={index}
                            className="font-display text-base font-semibold text-[#F5F5F7] pt-2"
                          >
                            {block.content}
                          </h4>
                        );
                      }
                      if (block.type === 'h3') {
                        return (
                          <h5
                            key={index}
                            className="font-display text-sm font-semibold text-[#E4E4E7] pt-1"
                          >
                            {block.content}
                          </h5>
                        );
                      }
                      if (block.type === 'list' && block.items) {
                        return (
                          <ul key={index} className="space-y-1.5 pl-4 list-disc marker:text-[#F2B705]">
                            {block.items.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        );
                      }
                      if (block.type === 'hr') {
                        return (
                          <hr
                            key={index}
                            className="my-4 border-0 border-t border-white/[0.1]"
                          />
                        );
                      }
                      if (block.type === 'code') {
                        return (
                          <pre
                            key={index}
                            className="p-3 rounded-lg bg-[#070709] border border-white/[0.07] font-mono text-xs text-[#D4D4D8] overflow-x-auto"
                          >
                            <code>{block.content}</code>
                          </pre>
                        );
                      }
                      if (block.type === 'table' && block.headers && block.rows) {
                        const alignClass = (colIdx: number) => {
                          const align = block.alignments?.[colIdx];
                          if (align === 'center') return 'text-center';
                          if (align === 'right') return 'text-right';
                          return 'text-left';
                        };
                        return (
                          <div
                            key={index}
                            className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#070709]"
                          >
                            <table className="w-full border-collapse text-xs">
                              <thead className="bg-white/[0.04] border-b border-white/[0.08]">
                                <tr>
                                  {block.headers.map((header, colIdx) => (
                                    <th
                                      key={colIdx}
                                      scope="col"
                                      className={`px-3.5 py-2.5 font-semibold text-[#F5F5F7] whitespace-nowrap ${alignClass(colIdx)}`}
                                    >
                                      {header}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-white/[0.06]">
                                {block.rows.map((row, rowIdx) => (
                                  <tr key={rowIdx}>
                                    {row.map((cell, colIdx) => (
                                      <td
                                        key={colIdx}
                                        className={`px-3.5 py-2.5 align-top leading-relaxed ${
                                          colIdx === 0
                                            ? 'text-[#E4E4E7] font-medium'
                                            : 'text-[#A1A1AA]'
                                        } ${alignClass(colIdx)}`}
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        );
                      }
                      return <p key={index}>{block.content}</p>;
                    })}
                  </div>
                )}

                {readmeState === 'empty' && (
                  <p className="text-xs text-[#71717A]">
                    Open the repository on GitHub to view full documentation, releases, and build
                    instructions.
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
