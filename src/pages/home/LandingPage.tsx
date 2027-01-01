import React from 'react';
import { motion } from 'framer-motion';
import { useKineticRouter } from '../../router/KineticRouter';
import { useAuthModal } from '../../components/auth/AuthModalContext';
import { KineticRoutePath } from '../../tokens/routes';
import './landing.css';
import {
  PulseWaveIcon,
  StackedLayersIcon,
  AscendingBarsIcon,
  InfinityLoopIcon,
  ArrowUpRightThin,
} from '../../components/FeatureIcons';
import { TelemetryPerspectiveGrid } from './TelemetryPerspectiveGrid';
import { MotionTelemetryCard } from './MotionTelemetryCard';
import { KineticLoadCard } from './KineticLoadCard';
import { MobileAuthEntry } from './MobileAuthEntry';

// Strong architectural ease-out curve (smooth settle without bounce)
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const NAV_LINKS: ReadonlyArray<{ label: string; to: KineticRoutePath }> = [
  { label: 'Programs', to: '/app/workout' },
  { label: 'Technology', to: '/app/exercises' },
  { label: 'Coaching', to: '/app/calendar' },
  { label: 'About', to: '/app/analytics' },
];

const FEATURES = [
  { id: 'personalized', label: 'Personalized Training', Icon: PulseWaveIcon },
  { id: 'adaptive', label: 'Adaptive Programs', Icon: StackedLayersIcon },
  { id: 'realtime', label: 'Real-Time Progress', Icon: AscendingBarsIcon },
  { id: 'lifetime', label: 'Built for Life', Icon: InfinityLoopIcon },
] as const;

export const LandingPage: React.FC = () => {
  const { navigate } = useKineticRouter();
  const { openAuthModal } = useAuthModal();

  return (
    <>
      <MobileAuthEntry />
      <div className="hidden md:flex source-home relative min-h-screen lg:h-screen w-full overflow-hidden bg-[#040404] text-[#f0efeb] flex-col justify-between select-none">
        {/* Global Atmospheric Charcoal Ground + Crisp Diagonal Catchlight Facet */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.1, ease: 'easeOut' }}
        >
          {/* Three-tier studio background: Level 1 Deep Obsidian outer perimeter -> Level 2 Warm Graphite behind hero copy */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(56% 64% at 22% 44%, #1e1e1c 0%, #121211 45%, #070706 82%, #040404 100%)',
            }}
          />

          {/* Continuous vertical architectural column seam running cleanly from top edge past left slab */}
          <div
            className="hidden md:block absolute inset-y-0 left-[3.95%] w-px z-[32]"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.065) 18%, rgba(255,255,255,0.04) 58%, rgba(255,255,255,0.015) 100%)',
            }}
          />

          {/* Sculpted polygonal chamfered facet aligned from hero footer (496, 622) up-right into Back Tile shadow (744, 444) */}
          <motion.svg
            viewBox="0 0 1672 630"
            preserveAspectRatio="none"
            className="hidden md:block absolute top-[15.2%] left-0 w-full h-[65.9%]"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, delay: 0.22, ease: EASE_OUT }}
          >
            <defs>
              {/* Broad perpendicular studio ramp fading smoothly from 0 opacity up-left to subtle chamfer light at bevel edge */}
              <linearGradient
                id="kinetic-facet-lit-wall"
                x1="440"
                y1="380"
                x2="624"
                y2="532"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                <stop offset="56%" stopColor="#ffffff" stopOpacity="0.025" />
                <stop offset="92%" stopColor="#ffffff" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#ffffff" stopOpacity="0.085" />
              </linearGradient>

              {/* Recessed obsidian plane below-right of the bevel */}
              <linearGradient id="kinetic-facet-fill" x1="0.32" y1="0.62" x2="0.48" y2="1">
                <stop offset="0%" stopColor="#040404" stopOpacity="0.99" />
                <stop offset="52%" stopColor="#070707" stopOpacity="0.99" />
                <stop offset="100%" stopColor="#0a0a09" stopOpacity="1" />
              </linearGradient>

              <linearGradient
                id="kinetic-facet-edge"
                x1="496"
                y1="622"
                x2="744"
                y2="444"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#f8f6f0" stopOpacity="0" />
                <stop offset="32%" stopColor="#f8f6f0" stopOpacity="0.14" />
                <stop offset="68%" stopColor="#fffefa" stopOpacity="0.46" />
                <stop offset="88%" stopColor="#f8f6f0" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#f8f6f0" stopOpacity="0" />
              </linearGradient>

              <filter id="kinetic-facet-glow" x="-10%" y="-10%" width="120%" height="120%">
                <feGaussianBlur stdDeviation="2.4" />
              </filter>
            </defs>

            {/* Broad illuminated studio wall ramp fading seamlessly into the bevel */}
            <polygon points="150,622 496,622 744,444 744,210" fill="url(#kinetic-facet-lit-wall)" />

            {/* Recessed obsidian right facet triangle */}
            <polygon points="496,622 744,444 950,622" fill="url(#kinetic-facet-fill)" />

            {/* Restrained diffused specular bevel halo */}
            <line
              x1="496"
              y1="622"
              x2="744"
              y2="444"
              stroke="url(#kinetic-facet-edge)"
              strokeWidth="4.2"
              strokeOpacity="0.28"
              filter="url(#kinetic-facet-glow)"
            />

            {/* Crisp architectural silver bevel crest */}
            <line
              x1="496"
              y1="622"
              x2="744"
              y2="444"
              stroke="url(#kinetic-facet-edge)"
              strokeWidth="1.05"
            />
          </motion.svg>

          {/* Subtle anodized film grain patina across ground */}
          <div className="home-grain-patina absolute inset-0 opacity-[0.06] mix-blend-soft-light" />
          <div className="home-grain absolute inset-0 opacity-[0.09] mix-blend-overlay" />
        </motion.div>

        {/* Far-Left Bleed Matte Slab — whisper-quiet dark charcoal plane with soft curved edge */}
        <motion.div
          aria-hidden="true"
          data-slab-id="home.left-bleed"
          className="hidden md:block pointer-events-none absolute top-[17.5%] -left-[0.65%] w-[4.6%] h-[44.0%] rounded-br-[14px] z-[12] overflow-hidden home-rim"
          style={{
            background:
              'linear-gradient(176deg, #060606 0%, #090908 48%, #10100f 82%, #151513 100%)',
            boxShadow: '10px 16px 42px rgba(0, 0, 0, 0.94)',
            ['--rim-gradient' as string]:
              'linear-gradient(180deg, transparent 0%, transparent 54%, rgba(248,246,240,0.06) 76%, rgba(248,246,240,0.14) 90%, rgba(248,246,240,0.03) 100%)',
          }}
          initial={{ opacity: 0, x: -28 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 1.05, delay: 0.3, ease: EASE_OUT }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(85% 38% at 96% 94%, rgba(248,246,240,0.04) 0%, transparent 75%)',
            }}
          />
          <div className="home-brushed pointer-events-none absolute inset-0 opacity-35" />
          <div className="home-grain pointer-events-none absolute inset-0 opacity-[0.11] mix-blend-overlay" />
        </motion.div>

        {/* ===================================================================
            TOP NAVIGATION BAR — Exact 3 Asymmetric Matte Compartments (15.0% height)
        =================================================================== */}
        <motion.header
          className="relative z-30 w-full h-[76px] md:h-[17.5%] md:min-h-[76px] shrink-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <div className="relative h-full w-full flex items-center justify-between md:grid md:grid-cols-[28.65%_43.18%_28.17%]">
            {/* Left Compartment: K I N E T I C Wordmark (obsidian top -> warm graphite lip along lower seam) */}
            <motion.div
              className="relative h-full flex items-center md:items-start md:pt-[42px] pl-6 sm:pl-10 md:pl-[26.2%] overflow-hidden"
              style={{
                background:
                  'radial-gradient(115% 120% at 98% 98%, #1d1d1b 0%, #111110 44%, #090908 82%, #070706 100%)',
              }}
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.35, ease: EASE_OUT }}
            >
              <div className="home-brushed pointer-events-none absolute inset-0 opacity-30" />
              <div className="home-grain-patina pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-soft-light" />
              <div className="home-grain pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-overlay" />
              <a
                href="/"
                onClick={e => { e.preventDefault(); navigate('/'); }}
                className="relative z-10 text-[16px] md:text-[clamp(1.06rem,1.34vw,1.68rem)] font-medium uppercase tracking-[0.58em] text-[#f2f1ed] whitespace-nowrap leading-none"
              >
                KINETIC
              </a>
            </motion.div>

            {/* Center Compartment: Obsidian top fading smoothly down into warm graphite sheen at lower lip */}
            <motion.nav
              aria-label="Primary"
              className="hidden md:flex relative h-full items-start pt-[43px] justify-center px-6 overflow-hidden"
              style={{
                background:
                  'radial-gradient(100% 105% at 50% 98%, #1f1f1d 0%, #141413 46%, #0c0c0b 84%, #080807 100%)',
              }}
              initial={{ opacity: 0, y: -16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.44, ease: EASE_OUT }}
            >
              <div className="home-brushed pointer-events-none absolute inset-0 opacity-45" />
              <div className="home-grain-patina pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-soft-light" />
              <div className="home-grain pointer-events-none absolute inset-0 opacity-[0.14] mix-blend-overlay" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 inset-y-0 w-px"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(248,246,240,0.03) 0%, rgba(248,246,240,0.12) 70%, rgba(248,246,240,0.18) 100%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 inset-y-0 w-px"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(248,246,240,0.03) 0%, rgba(248,246,240,0.12) 70%, rgba(248,246,240,0.18) 100%)',
                }}
              />
              <ul className="relative z-10 flex items-center justify-center gap-[clamp(1.75rem,4.6vw,5.2rem)]">
                {NAV_LINKS.map(item => (
                  <li key={item.label}>
                    <a
                      href={item.to}
                      onClick={e => { e.preventDefault(); navigate(item.to); }}
                      className="home-nav-link text-[clamp(0.84rem,1.0vw,1.22rem)] font-normal tracking-[0.01em] text-[#cfceca] leading-none"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </motion.nav>

            {/* Right Compartment: Log in + Get started pill */}
            <motion.div
              className="relative h-full flex items-center md:items-start md:pt-[31px] justify-end gap-4 sm:gap-[clamp(1.4rem,2.75vw,3.1rem)] pr-6 sm:pr-10 md:pr-[17.4%] overflow-hidden shrink-0"
              style={{
                background:
                  'radial-gradient(95% 130% at 15% 85%, #151513 0%, #0b0b0a 54%, #070706 100%)',
              }}
              initial={{ opacity: 0, y: -14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.52, ease: EASE_OUT }}
            >
              <div className="home-grain pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" />
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="home-nav-link relative z-10 md:mt-[12px] text-[13.5px] md:text-[clamp(0.84rem,1.0vw,1.22rem)] font-normal text-[#cfceca] cursor-pointer whitespace-nowrap leading-none"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('get-started')}
                className="home-cta-bezel-secondary group relative z-10 inline-flex rounded-full p-[3.5px] cursor-pointer whitespace-nowrap"
              >
                <span className="home-cta-bezel-secondary-inner relative z-10 inline-flex items-center gap-2 rounded-full px-4 md:px-[clamp(1.1rem,1.52vw,1.95rem)] py-1.5 md:py-[clamp(0.48rem,0.58vw,0.74rem)] text-[13px] md:text-[clamp(0.84rem,0.98vw,1.18rem)] font-normal text-[#F2F2F2] leading-none">
                  <span>Get started</span>
                  <ArrowUpRightThin className="home-arrow w-3.5 h-3.5 text-[#F2F2F2]" />
                </span>
              </button>
            </motion.div>
          </div>

          {/* Specular silver bottom ridge focused cleanly across Left->Center lip (20%..54%) + hero overhang shadow */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 h-px"
            style={{
              background:
                'linear-gradient(90deg, rgba(248,246,240,0.03) 0%, rgba(248,246,240,0.22) 22%, rgba(255,254,250,0.52) 38%, rgba(248,246,240,0.34) 53%, rgba(248,246,240,0.12) 78%, rgba(248,246,240,0.04) 100%)',
            }}
            initial={{ scaleX: 0.4, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 1.0, delay: 0.45, ease: EASE_OUT }}
          />
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute top-full inset-x-0 h-8"
            style={{
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.24) 52%, transparent 100%)',
            }}
          />
        </motion.header>

        {/* ===================================================================
            HERO STAGE — Asymmetric Typography (Left) & Overlapping Contoured Tiles
        =================================================================== */}
        <main className="relative z-10 flex-1 w-full flex flex-col justify-start">
          <div className="relative w-full md:static flex-1 flex flex-col justify-center md:flex-row md:justify-start md:items-start">
            {/* Hero Left Copy Column (locked to exact 7.48% X and 103px below navbar seam) */}
            <div className="relative z-20 w-full px-6 sm:px-10 md:px-0 md:pl-[7.48%] md:max-w-[46%] pt-8 pb-6 md:pb-0 md:pt-[clamp(3.25rem,4.72vw,7.5rem)]">
              {/* Eyebrow Row */}
              <motion.div
                className="flex items-center gap-5 mb-[clamp(1rem,1.9vw,2.2rem)]"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.62, ease: EASE_OUT }}
              >
                <span className="text-[10.5px] sm:text-[11px] md:text-[clamp(0.68rem,0.84vw,1rem)] font-normal uppercase tracking-[0.28em] text-[#aaa9a4] whitespace-nowrap leading-none">
                  Performance Fitness Platform
                </span>
                <motion.span
                  aria-hidden="true"
                  className="h-px w-16 sm:w-20 md:w-[clamp(5rem,7.8vw,9.5rem)] origin-left"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(248,246,240,0.42) 0%, rgba(248,246,240,0.05) 100%)',
                  }}
                  initial={{ scaleX: 0, opacity: 0 }}
                  animate={{ scaleX: 1, opacity: 1 }}
                  transition={{ duration: 0.85, delay: 0.76, ease: EASE_OUT }}
                />
              </motion.div>

              {/* Editorial Display Title matching exact 7.6vw scale & tight 0.89 leading */}
              <h1 className="text-[clamp(3rem,7.6vw,9.3rem)] font-light leading-[0.87] tracking-[-0.024em] text-[#f3f2ee]">
                <motion.span
                  className="block"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.85, delay: 0.72, ease: EASE_OUT }}
                >
                  Strength
                </motion.span>
                <motion.span
                  className="block"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.85, delay: 0.82, ease: EASE_OUT }}
                >
                  in <em className="italic font-light text-[#e7e6e1] tracking-[-0.012em]">Motion</em>
                </motion.span>
              </h1>

              {/* Supporting Copy (strictly 2 crisp lines matching reference y=541..592) */}
              <motion.p
                className="mt-[clamp(0.95rem,1.3vw,1.85rem)] max-w-[42ch] text-[15px] md:text-[clamp(0.95rem,1.2vw,1.38rem)] font-light leading-[1.46] text-[#a6a5a1]"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.94, ease: EASE_OUT }}
              >
                Adaptive training, real-time guidance and
                <br className="hidden md:inline" /> measurable progress — built for your next level.
              </motion.p>

              {/* Primary Hero CTA — Top-Lit Machined Double-Bezel Matte-Pearl Pill */}
              <motion.div
                className="mt-[clamp(1.45rem,3.25vw,3.25rem)]"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 1.04, ease: EASE_OUT }}
              >
                <button
                  type="button"
                  onClick={() => openAuthModal('get-started')}
                  className="home-cta-bezel-primary group relative inline-flex rounded-full p-[3.5px] cursor-pointer whitespace-nowrap"
                >
                  <span className="home-cta-bezel-primary-inner relative z-10 inline-flex items-center gap-3.5 rounded-full px-6 md:px-[clamp(2.1rem,2.65vw,3.2rem)] py-2.5 md:py-[clamp(0.66rem,0.74vw,0.94rem)] text-[13.5px] md:text-[clamp(0.88rem,1.04vw,1.24rem)] font-medium text-[#0B0B0D] leading-none">
                    <span>Start your journey</span>
                    <ArrowUpRightThin className="home-arrow w-4 h-4 text-[#0B0B0D]" />
                  </span>
                </button>
              </motion.div>
            </div>

            {/* Mobile Responsive Contoured Tile Showcase */}
            <motion.div
              className="md:hidden relative w-[calc(100%-3rem)] mx-auto mb-6 h-[225px] sm:h-[255px] rounded-[14px] overflow-hidden home-rim"
              style={{
                background:
                  'radial-gradient(64% 52% at 0% 0%, #52504c 0%, #2c2b28 22%, #171715 48%, #0e0e0d 82%, #0a0a09 100%)',
                boxShadow: '-16px 22px 48px rgba(0, 0, 0, 0.94), inset 0 1px 0 rgba(255,255,255,0.34)',
                ['--rim-gradient' as string]:
                  'linear-gradient(135deg, rgba(255,255,255,0.82) 0%, rgba(248,246,240,0.24) 22%, rgba(248,246,240,0.06) 60%, rgba(255,255,255,0.02) 100%)',
              }}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.05, delay: 0.55, ease: EASE_OUT }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(42% 28% at 4% 2%, rgba(248,246,240,0.20) 0%, rgba(248,246,240,0.05) 55%, transparent 80%)',
                }}
              />
              <div className="home-brushed pointer-events-none absolute inset-0 opacity-85" />
              <div className="home-grain-patina pointer-events-none absolute inset-0 opacity-[0.14] mix-blend-soft-light" />
              <div className="home-grain pointer-events-none absolute inset-0 opacity-[0.26] mix-blend-overlay" />
              <MotionTelemetryCard compact />
            </motion.div>
          </div>
        </main>

        {/* ===================================================================
            ASYMMETRIC OVERLAPPING TILES (Exact 16:9 Reference Coordinates)
        =================================================================== */}

        {/* 1. Back / Secondary Offset Matte Charcoal Tile (selective upper-left silver catch -> dark recessed shadow) */}
        <motion.div
          aria-hidden="true"
          data-tile-id="home.contour-secondary"
          className="hidden md:block pointer-events-none absolute left-[44.3%] top-[27.3%] w-[57.5%] h-[50.4%] rounded-[15px] z-[15] overflow-hidden home-rim"
          style={{
            background:
              'radial-gradient(64% 58% at 0% 0%, #242321 0%, #161614 34%, #0e0e0d 68%, #090908 100%)',
            boxShadow:
              '-34px 30px 84px rgba(0, 0, 0, 0.98), -10px 8px 26px rgba(0, 0, 0, 0.88)',
            ['--rim-gradient' as string]:
              'linear-gradient(135deg, rgba(255,254,250,0.62) 0%, rgba(248,246,240,0.16) 15%, rgba(248,246,240,0.025) 36%, transparent 62%)',
          }}
          initial={{ opacity: 0, x: 46, y: 28, scale: 0.965 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          transition={{ duration: 1.15, delay: 0.22, ease: EASE_OUT }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(34% 24% at 0% 0%, rgba(248,246,240,0.075), transparent 72%)',
            }}
          />
          <div className="home-brushed pointer-events-none absolute inset-0 opacity-60" />
          <div className="home-grain-patina pointer-events-none absolute inset-0 opacity-[0.09] mix-blend-soft-light" />
          <div className="home-grain pointer-events-none absolute inset-0 z-[3] opacity-[0.16] mix-blend-overlay" />
          <TelemetryPerspectiveGrid />
        </motion.div>

        {/* 2. Front / Primary Hero Contoured Tile (broad silky anodized shoulder + selective corner rim + restrained grain) */}
        <motion.div
          data-tile-id="home.contour-primary"
          className="hidden md:block absolute left-[53.47%] top-[15.2%] w-[48.5%] h-[62.6%] rounded-[15px] z-[35] overflow-hidden home-rim"
          style={{
            background:
              'radial-gradient(66% 52% at 6% 4%, #4b4a46 0%, #2a2926 22%, #181816 44%, #10100f 70%, #0b0b0a 92%, #080807 100%)',
            boxShadow:
              '-36px 32px 88px rgba(0, 0, 0, 0.99), -12px 10px 30px rgba(0, 0, 0, 0.92)',
            ['--rim-gradient' as string]:
              'linear-gradient(135deg, rgba(255,254,250,0.88) 0%, rgba(248,246,240,0.28) 13%, rgba(248,246,240,0.045) 34%, transparent 64%)',
          }}
          initial={{ opacity: 0, x: 64, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          transition={{ duration: 1.2, delay: 0.34, ease: EASE_OUT }}
        >
          {/* Broad natural upper-left anodized sheen without harsh white spot */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(46% 30% at 8% 4%, rgba(248,246,240,0.16) 0%, rgba(248,246,240,0.045) 54%, transparent 82%)',
            }}
          />
          {/* Deep bottom & right shadow vignette */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.02) 0%, transparent 18%, transparent 78%, rgba(0,0,0,0.36) 100%)',
            }}
          />
          <div className="home-brushed pointer-events-none absolute inset-0 opacity-65" />
          <div className="home-grain-patina pointer-events-none absolute inset-0 opacity-[0.11] mix-blend-soft-light" />
          {/* Bead-blasted silver titanium micro-sparkle focused on the upper-left lit shoulder */}
          <div
            className="home-grain-specular pointer-events-none absolute inset-0 z-[3] opacity-[0.26] mix-blend-overlay"
            style={{
              maskImage:
                'radial-gradient(54% 42% at 6% 4%, #000 0%, rgba(0,0,0,0.45) 48%, transparent 82%)',
              WebkitMaskImage:
                'radial-gradient(54% 42% at 6% 4%, #000 0%, rgba(0,0,0,0.45) 48%, transparent 82%)',
            }}
          />
          <div className="home-grain pointer-events-none absolute inset-0 z-[3] opacity-[0.14] mix-blend-overlay" />
          <MotionTelemetryCard />
        </motion.div>

        {/* 3. Bottom-Right Tilted Floating Matte Slab (selective corner rim catchlight overlapping footer seam) */}
        <motion.div
          data-slab-id="home.right-tilt"
          className="hidden md:block pointer-events-none absolute left-[77.8%] top-[71.1%] w-[29%] h-[36%] z-[38]"
          initial={{ opacity: 0, x: 32, y: 52 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 1.05, delay: 0.48, ease: EASE_OUT }}
        >
          <div
            className="w-full h-full rounded-tl-[18px] overflow-hidden home-rim"
            style={{
              transform: 'skewX(-20.6deg) rotate(1.1deg)',
              transformOrigin: 'top left',
              background:
                'radial-gradient(56% 42% at 2% 2%, #393834 0%, #1b1a18 28%, #10100f 62%, #090908 100%)',
              boxShadow:
                '-30px -14px 66px rgba(0, 0, 0, 0.96), -8px -4px 20px rgba(0, 0, 0, 0.88)',
              ['--rim-gradient' as string]:
                'linear-gradient(135deg, rgba(255,254,250,0.72) 0%, rgba(248,246,240,0.18) 16%, rgba(248,246,240,0.03) 40%, transparent 66%)',
            }}
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(38% 26% at 4% 4%, rgba(248,246,240,0.14), transparent 72%)',
              }}
            />
            <div className="home-brushed pointer-events-none absolute inset-0 opacity-65" />
            <div className="home-grain-patina pointer-events-none absolute inset-0 opacity-[0.09] mix-blend-soft-light" />
            <div className="home-grain pointer-events-none absolute inset-0 opacity-[0.16] mix-blend-overlay" />
            <KineticLoadCard />
          </div>
        </motion.div>

        {/* ===================================================================
            BOTTOM FEATURE STRIP — Exact 18.07% height (border passes cleanly under lower-right slab)
        =================================================================== */}
        <footer className="relative z-[40] w-full md:h-[19%] md:min-h-[82px] shrink-0">
          {/* Top border line running beneath hero and dissolving smoothly behind the tilted lower-right slab */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 inset-x-0 h-px"
            style={{
              background:
                'linear-gradient(90deg, rgba(248,246,240,0.04) 0%, rgba(248,246,240,0.16) 35%, rgba(248,246,240,0.10) 66%, rgba(248,246,240,0) 76%)',
            }}
            initial={{ scaleX: 0.4, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.95, delay: 1.05, ease: EASE_OUT }}
          />

          <div className="relative z-[42] h-full w-full px-6 sm:px-10 md:px-0 py-6 md:py-0 grid grid-cols-2 lg:block">
            {/* Desktop vertical dividers matched to reference seams */}
            <span
              aria-hidden="true"
              className="hidden lg:block absolute top-[45%] -translate-y-1/2 left-[27.2%] h-6 w-px bg-[#f8f6f0]/[0.11]"
            />
            <span
              aria-hidden="true"
              className="hidden lg:block absolute top-[45%] -translate-y-1/2 left-[50.7%] h-6 w-px bg-[#f8f6f0]/[0.11]"
            />
            <span
              aria-hidden="true"
              className="hidden lg:block absolute top-[45%] -translate-y-1/2 left-[76.2%] h-6 w-px bg-[#f8f6f0]/[0.11]"
            />

            {FEATURES.map(({ id, label, Icon }, idx) => {
              const desktopLeft =
                idx === 0
                  ? 'lg:left-[8.2%]'
                  : idx === 1
                  ? 'lg:left-[32.54%]'
                  : idx === 2
                  ? 'lg:left-[56.04%]'
                  : 'lg:left-[82.00%]';

              return (
                <motion.div
                  key={id}
                  className={`flex items-center gap-3 md:gap-4 lg:gap-7 lg:absolute lg:top-[35%] lg:-translate-y-1/2 ${desktopLeft}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.72, delay: 1.18 + idx * 0.09, ease: EASE_OUT }}
                >
                  <Icon className="w-[18px] h-[18px] md:w-[clamp(1.1rem,1.45vw,1.6rem)] md:h-[clamp(1.1rem,1.45vw,1.6rem)] text-[#dcdbd6] shrink-0" />
                  <span className="text-[13px] md:text-[clamp(0.86rem,1.06vw,1.25rem)] font-normal tracking-[0.005em] text-[#e0dfda] whitespace-nowrap">
                    {label}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </footer>
      </div>
    </>
  );
};

export default LandingPage;
