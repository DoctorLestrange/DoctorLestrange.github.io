import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import type { AppFamily, PortfolioApp } from '../types/portfolio';

interface EcosystemsSectionProps {
  families: AppFamily[];
  onSelectApp: (app: PortfolioApp) => void;
}

export function EcosystemsSection({ families, onSelectApp }: EcosystemsSectionProps) {
  if (families.length === 0) return null;

  return (
    <section
      id="ecosystems"
      aria-labelledby="ecosystems-heading"
      className="scroll-mt-20 pt-16 sm:pt-24 pb-0 border-t border-white/[0.08] max-w-[1240px] mx-auto px-5 sm:px-8"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
        <div>
          <p className="text-xs font-medium text-[#F2B705] tracking-wide">
            Cross-Platform Architecture
          </p>
          <h2
            id="ecosystems-heading"
            className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F7]"
          >
            One idea, crafted natively per platform
          </h2>
        </div>
        <p className="text-sm text-[#A1A1AA] max-w-[46ch]">
          Instead of wrapping a single webview everywhere, six cross-platform tools are engineered
          natively for both browser and mobile or desktop runtimes.
        </p>
      </div>

      {/* Editorial 2-column hairline matrix — no nested card-within-card boxes */}
      <div className="grid grid-cols-1 md:grid-cols-2 border-t border-white/[0.08]">
        {families.map((family, idx) => (
          <motion.div
            key={family.id}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.35, delay: (idx % 2) * 0.06, ease: [0.16, 1, 0.3, 1] }}
            className={`py-8 border-b border-white/[0.08] ${
              idx % 2 === 0 ? 'md:pr-10 md:border-r md:border-white/[0.08]' : 'md:pl-10'
            }`}
          >
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#F5F5F7] tracking-tight">
                {String(idx + 1).padStart(2, '0')}. {family.title}
              </h3>
              <span className="text-xs font-mono tabular-nums text-[#71717A] shrink-0">
                {family.apps.length} editions
              </span>
            </div>

            <p className="mt-2.5 text-sm text-[#A1A1AA] leading-relaxed">{family.summary}</p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              {family.apps.map((edition) => (
                <button
                  key={edition.name}
                  type="button"
                  onClick={() => onSelectApp(edition)}
                  className="group inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#E4E4E7] hover:text-[#070709] bg-[#0E0E12] hover:bg-[#F2B705] border border-white/[0.1] hover:border-[#F2B705] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
                >
                  <span>{edition.platform}</span>
                  <span className="opacity-50" aria-hidden="true">
                    ·
                  </span>
                  <span>{edition.language}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
