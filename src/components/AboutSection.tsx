import { motion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import type { GitHubProfile, PortfolioStats } from '../types/portfolio';

interface AboutSectionProps {
  profile: GitHubProfile;
  stats: PortfolioStats;
}

const PRINCIPLES = [
  {
    index: '01.',
    title: 'Local-First by Default',
    body: 'Whether generating GST invoices, hashing archives, or encrypting notes, data stays strictly on your hardware with zero accounts or cloud telemetry.',
  },
  {
    index: '02.',
    title: 'Right Runtime for the Job',
    body: 'Rust and Slint for instant desktop rendering, Kotlin and Jetpack Compose for zero-permission Android apps, and TypeScript for portable browser studios.',
  },
  {
    index: '03.',
    title: 'Open Source Without Friction',
    body: 'Built first to solve real personal workflows cleanly, then published openly under permissive licenses so anyone can inspect, fork, or use them freely.',
  },
];

export function AboutSection({ profile, stats }: AboutSectionProps) {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-20 py-16 sm:py-24 border-t border-white/[0.08] max-w-[1240px] mx-auto px-5 sm:px-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        {/* Left: Philosophy & Principles */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7"
        >
          <p className="text-xs font-medium text-[#F2B705] tracking-wide">Engineering Philosophy</p>
          <h2
            id="about-heading"
            className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F5F5F7]"
          >
            Personal software built to endure
          </h2>
          <p className="mt-4 text-base text-[#A1A1AA] leading-relaxed max-w-[58ch]">
            {profile.bio}
          </p>

          <div className="mt-10 divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {PRINCIPLES.map((item) => (
              <div key={item.index} className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6">
                <h3 className="sm:col-span-5 font-display text-lg font-semibold text-[#F5F5F7]">
                  <span className="font-mono text-[#F2B705] mr-2 tabular-nums">{item.index}</span>{' '}
                  {item.title}
                </h3>
                <p className="sm:col-span-7 text-sm text-[#A1A1AA] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right: Language Distribution & Direct Contact */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 rounded-2xl border border-white/[0.09] bg-[#0E0E12] p-6 sm:p-8"
        >
          <h3 className="font-display text-xl font-bold text-[#F5F5F7]">
            Stack across {stats.totalApps} repositories
          </h3>
          <p className="mt-1.5 text-sm text-[#A1A1AA]">
            Calculated directly from primary repository languages on GitHub.
          </p>

          <div className="mt-6 space-y-4">
            {stats.languageBreakdown.map((item) => (
              <div key={item.language}>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#E4E4E7]">{item.language}</span>
                  <span className="font-mono tabular-nums text-[#A1A1AA]">
                    {item.count} {item.count === 1 ? 'repo' : 'repos'} · {item.percentage}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#F2B705]"
                    style={{ width: `${Math.max(item.percentage, 6)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-[#A1A1AA]">
              <span className="text-[#F5F5F7] font-medium block">@{profile.login}</span>
              <span>Feedback &amp; pull requests welcome</span>
            </div>

            <a
              href={profile.repositoriesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#070709] bg-[#F2B705] hover:bg-[#FFCA28] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F2B705]"
            >
              <span>Follow on GitHub</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
