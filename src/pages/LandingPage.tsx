import React from 'react';
import { motion } from 'framer-motion';
import {
  PulseWaveIcon,
  StackedLayersIcon,
  AscendingBarsIcon,
  InfinityLoopIcon,
  ArrowUpRightThin,
} from '../components/FeatureIcons';
import { useKineticRouter } from '../router/KineticRouter';
import { useAuthModal } from '../components/auth/AuthModalContext';
import { KineticRoutePath } from '../tokens/routes';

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

/**
 * Approved KINETIC Landing Experience (`/`).
 * Visual geometry, typography, material layers, contour field, and opening animations
 * are preserved verbatim; interactive controls route into the authenticated workspace.
 */
export const LandingPage: React.FC = () => {
  const { navigate } = useKineticRouter();
  const { openAuthModal } = useAuthModal();

  return (
    <div className="relative min-h-screen lg:h-screen w-full overflow-hidden bg-[#040404] text-[#f0efeb] flex flex-col justify-between select-none">
      {/* Global Atmospheric Charcoal Ground + Crisp Diagonal Catchlight Facet */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, delay: 0.1, ease: 'easeOut' }}
      >
        {/* Multi-stop neutral charcoal-to-obsidian studio falloff */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(64% 72% at 24% 48%, #1a1a1a 0%, #101010 44%, #090909 78%, #060606 100%)',
          }}
        />

        {/* Subtle left vertical column seam extending cleanly from top edge down past floating slab */}
        <div
          className="hidden md:block absolute inset-y-0 left-[3.95%] w-px z-[32]"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.035) 0%, rgba(255,255,255,0.07) 18%, rgba(255,255,255,0.05) 58%, rgba(255,255,255,0.02) 100%)',
          }}
        />

        {/* Sculpted polygonal chamfered facet aligned from footer (522, 630) up-right into Back Tile shadow (754, 412) */}
        <motion.svg
          viewBox="0 0 1672 630"
          preserveAspectRatio="none"
          className="hidden md:block absolute top-[15%] left-0 w-full h-[66.93%]"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 0.22, ease: EASE_OUT }}
        >
          <defs>
            {/* Lit left studio ramp intensifying slightly before hitting the diagonal bevel edge */}
            <linearGradient
              id="kinetic-facet-lit-wall"
              x1="440"
              y1="520"
              x2="650"
              y2="520"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="72%" stopColor="#ffffff" stopOpacity="0.025" />
              <stop offset="96%" stopColor="#ffffff" stopOpacity="0.07" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.11" />
            </linearGradient>

            {/* Recessed obsidian plane to the right/below the bevel ridge */}
            <linearGradient
              id="kinetic-facet-recess"
              x1="560"
              y1="490"
              x2="780"
              y2="630"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#040404" stopOpacity="0.98" />
              <stop offset="48%" stopColor="#080808" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#0b0b0a" stopOpacity="1" />
            </linearGradient>

            <linearGradient
              id="kinetic-facet-edge"
              x1="522"
              y1="630"
              x2="754"
              y2="412"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#f5f4ef" stopOpacity="0" />
              <stop offset="32%" stopColor="#f5f4ef" stopOpacity="0.14" />
              <stop offset="68%" stopColor="#fffefa" stopOpacity="0.68" />
              <stop offset="88%" stopColor="#f5f4ef" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#f5f4ef" stopOpacity="0" />
            </linearGradient>

            <filter id="kinetic-facet-glow" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="2.8" />
            </filter>
          </defs>

          {/* Upper-left illuminated chamfer ramp meeting the ridge */}
          <polygon points="370,630 522,630 754,412 754,360" fill="url(#kinetic-facet-lit-wall)" />

          {/* Lower-right recessed dark triangle behind Back Tile shadow */}
          <polygon points="522,630 754,412 960,630" fill="url(#kinetic-facet-recess)" />

          {/* Soft diffused specular bevel halo */}
          <line
            x1="522"
            y1="630"
            x2="754"
            y2="412"
            stroke="url(#kinetic-facet-edge)"
            strokeWidth="5.5"
            strokeOpacity="0.45"
            filter="url(#kinetic-facet-glow)"
          />

          {/* Crisp architectural silver bevel crest */}
          <line
            x1="522"
            y1="630"
            x2="754"
            y2="412"
            stroke="url(#kinetic-facet-edge)"
            strokeWidth="1.35"
          />
        </motion.svg>

        {/* Fine anodized film grain + macro patina across studio ground */}
        <div className="kinetic-grain-patina absolute inset-0 opacity-[0.09] mix-blend-soft-light" />
        <div className="kinetic-grain absolute inset-0 opacity-[0.14] mix-blend-overlay" />
      </motion.div>

      {/* Far-Left Bleed Matte Slab — emerges organically from deep obsidian near bottom-right curved shoulder */}
      <motion.div
        aria-hidden="true"
        data-slab-id="landing.left-bleed"
        className="hidden md:block pointer-events-none absolute top-[15.2%] -left-[0.65%] w-[4.6%] h-[46.2%] rounded-br-[14px] z-[12] overflow-hidden kinetic-rim"
        style={{
          background:
            'linear-gradient(176deg, #070707 0%, #090909 42%, #131312 78%, #1d1d1c 100%)',
          boxShadow: '12px 18px 46px rgba(0, 0, 0, 0.92)',
          ['--rim-gradient' as string]:
            'linear-gradient(180deg, transparent 0%, transparent 44%, rgba(255,255,255,0.12) 68%, rgba(255,255,255,0.34) 88%, rgba(255,255,255,0.06) 100%)',
        }}
        initial={{ opacity: 0, x: -28 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 1.05, delay: 0.3, ease: EASE_OUT }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(85% 38% at 96% 94%, rgba(248,246,240,0.08) 0%, rgba(248,246,240,0.02) 52%, transparent 82%)',
          }}
        />
        <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-45" />
        <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.18] mix-blend-overlay" />
      </motion.div>

      {/* ===================================================================
          TOP NAVIGATION BAR — Exact 3 Asymmetric Matte Compartments (15.0% height)
      =================================================================== */}
      <motion.header
        className="relative z-30 w-full h-[76px] md:h-[15.0%] md:min-h-[76px] shrink-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.15 }}
      >
        <div className="relative h-full w-full flex items-center justify-between md:grid md:grid-cols-[28.47%_43.36%_28.17%]">
          {/* Left Compartment: K I N E T I C Wordmark (continuous dark-to-warm-graphite bridge across 28.47% seam) */}
          <motion.div
            className="relative h-full flex items-center md:items-start md:pt-[42px] pl-6 sm:pl-10 md:pl-[26.2%] overflow-hidden"
            style={{
              background:
                'radial-gradient(108% 145% at 96% 96%, #1a1a19 0%, #131312 46%, #0b0b0b 84%, #090909 100%)',
            }}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.35, ease: EASE_OUT }}
          >
            <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-45" />
            <div className="kinetic-grain-patina pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-soft-light" />
            <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.18] mix-blend-overlay" />
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="relative z-10 text-[16px] md:text-[clamp(1.06rem,1.34vw,1.68rem)] font-medium uppercase tracking-[0.58em] text-[#f2f1ed] whitespace-nowrap leading-none"
            >
              KINETIC
            </a>
          </motion.div>

          {/* Center Compartment: Bead-blasted Matte Graphite Brushed Panel */}
          <motion.nav
            aria-label="Primary"
            className="hidden md:flex relative h-full items-start pt-[43px] justify-center px-6 overflow-hidden"
            style={{
              background:
                'radial-gradient(88% 130% at 50% 98%, #1d1d1c 0%, #141413 52%, #0c0c0c 100%)',
            }}
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.44, ease: EASE_OUT }}
          >
            <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-65" />
            <div className="kinetic-grain-patina pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-soft-light" />
            <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.2] mix-blend-overlay" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-0 inset-y-0 w-px"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.025) 0%, rgba(255,255,255,0.10) 68%, rgba(255,255,255,0.16) 100%)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 inset-y-0 w-px"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.025) 0%, rgba(255,255,255,0.10) 68%, rgba(255,255,255,0.16) 100%)',
              }}
            />
            <ul className="relative z-10 flex items-center justify-center gap-[clamp(1.75rem,4.6vw,5.2rem)]">
              {NAV_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.to}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.to);
                    }}
                    className="kinetic-nav-link text-[clamp(0.84rem,1.0vw,1.22rem)] font-normal tracking-[0.01em] text-[#cfceca] leading-none"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.nav>

          {/* Right Compartment: Dark Anodized Right Segment (#0f0f0f -> #131313) */}
          <motion.div
            className="relative h-full flex items-center md:items-start md:pt-[31px] justify-end gap-4 sm:gap-[clamp(1.4rem,2.75vw,3.1rem)] pr-6 sm:pr-10 md:pr-[17.4%] overflow-hidden shrink-0"
            style={{
              background:
                'radial-gradient(95% 130% at 15% 85%, #131313 0%, #0d0d0d 54%, #090909 100%)',
            }}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.52, ease: EASE_OUT }}
          >
            <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-35" />
            <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.095] mix-blend-soft-light" />
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="kinetic-nav-link relative z-10 md:mt-[12px] text-[13.5px] md:text-[clamp(0.84rem,1.0vw,1.22rem)] font-normal text-[#cfceca] cursor-pointer whitespace-nowrap leading-none"
            >
              Log in
            </button>
            <button
              type="button"
              onClick={() => openAuthModal('get-started')}
              className="kinetic-cta-solid relative z-10 inline-flex items-center gap-2 rounded-full bg-[#eae8e1] px-4 md:px-[clamp(1.25rem,1.72vw,2.2rem)] py-2 md:py-[clamp(0.65rem,0.8vw,0.98rem)] text-[13px] md:text-[clamp(0.84rem,0.98vw,1.18rem)] font-medium text-[#0a0a09] cursor-pointer whitespace-nowrap shadow-[0_2px_18px_rgba(246,244,238,0.1)]"
            >
              <span>Get started</span>
              <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
            </button>
          </motion.div>
        </div>

        {/* Crisp specular bottom ridge under navbar compartments + subtle overhanging cast shadow */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, rgba(248,246,240,0.04) 0%, rgba(248,246,240,0.22) 26%, rgba(248,246,240,0.38) 51%, rgba(248,246,240,0.16) 82%, rgba(248,246,240,0.05) 100%)',
          }}
          initial={{ scaleX: 0.4, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 1.0, delay: 0.45, ease: EASE_OUT }}
        />
        <div
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute top-full inset-x-0 h-7"
          style={{
            background:
              'linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.24) 48%, transparent 100%)',
          }}
        />
      </motion.header>

      {/* ===================================================================
          HERO STAGE — Asymmetric Typography (Left) & Overlapping Contoured Tiles
      =================================================================== */}
      <main data-stage-id="stage.landing" className="relative z-10 flex-1 w-full flex flex-col justify-start">
        <div className="relative w-full md:static flex-1 flex flex-col justify-center md:flex-row md:justify-start md:items-start">
          {/* Hero Left Copy Column (locked to exact 7.48% X and 103px below navbar seam) */}
          <div className="relative z-20 w-full px-6 sm:px-10 md:px-0 md:pl-[7.48%] md:max-w-[46%] pt-8 pb-6 md:pb-0 md:pt-[clamp(3.25rem,6.15vw,7.5rem)]">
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
            <h1 className="text-[clamp(3rem,7.6vw,9.3rem)] font-light leading-[0.89] tracking-[-0.024em] text-[#f3f2ee]">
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
              className="mt-[clamp(0.95rem,1.55vw,1.85rem)] max-w-[42ch] text-[15px] md:text-[clamp(0.95rem,1.16vw,1.38rem)] font-light leading-[1.38] text-[#a6a5a1]"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.94, ease: EASE_OUT }}
            >
              Adaptive training, real-time guidance and
              <br className="hidden md:inline" /> measurable progress — built for your next level.
            </motion.p>

            {/* Ghost Pill CTA — calibrated to exact reference y=644..697 & 267x53 */}
            <motion.div
              className="mt-[clamp(1.45rem,2.5vw,2.75rem)]"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1.04, ease: EASE_OUT }}
            >
              <button
                type="button"
                onClick={() => openAuthModal('get-started')}
                className="kinetic-cta-ghost inline-flex items-center gap-3.5 rounded-full border-[1.25px] border-[#eceae4]/60 bg-[#0a0a09]/55 px-6 md:px-[clamp(1.95rem,2.55vw,3.15rem)] py-2.5 md:py-[clamp(0.74rem,0.9vw,1.1rem)] text-[13.5px] md:text-[clamp(0.88rem,1.06vw,1.26rem)] font-normal text-[#f2f1ed] cursor-pointer whitespace-nowrap"
              >
                <span>Start your journey</span>
                <ArrowUpRightThin className="kinetic-arrow w-4 h-4 text-[#f2f1ed]" />
              </button>
            </motion.div>
          </div>

          {/* Mobile Responsive Contoured Tile Showcase */}
          <motion.div
            data-tile-id="landing.mobile-contour"
            className="md:hidden relative w-[calc(100%-3rem)] mx-auto mb-6 h-[225px] sm:h-[255px] rounded-[14px] overflow-hidden kinetic-rim"
            style={{
              background:
                'radial-gradient(125% 110% at 10% 6%, #454440 0%, #242320 28%, #161614 60%, #0b0b0a 100%)',
              boxShadow: '-16px 22px 48px rgba(0, 0, 0, 0.9)',
              ['--rim-gradient' as string]:
                'linear-gradient(135deg, rgba(248,246,240,0.62) 0%, rgba(248,246,240,0.20) 24%, rgba(248,246,240,0.06) 60%, rgba(255,255,255,0.02) 100%)',
            }}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.05, delay: 0.55, ease: EASE_OUT }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -left-10 w-52 h-44 rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(248,246,240,0.22) 0%, rgba(248,246,240,0.05) 55%, transparent 78%)',
              }}
            />
            <div className="kinetic-brushed pointer-events-none absolute inset-0" />
            <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay" />
          </motion.div>
        </div>
      </main>

      {/* ===================================================================
          ASYMMETRIC OVERLAPPING TILES (Exact 16:9 Reference Coordinates)
      =================================================================== */}

      {/* 1. Back / Secondary Offset Deep Charcoal Tile (crisp upper-left anodized rim catchlight & granular charcoal finish) */}
      <motion.div
        aria-hidden="true"
        data-tile-id="landing.contour-secondary"
        className="hidden md:block pointer-events-none absolute left-[44.2%] top-[27.1%] w-[57.5%] h-[50.8%] rounded-[15px] z-[15] overflow-hidden kinetic-rim"
        style={{
          background:
            'radial-gradient(66% 62% at 0% 0%, #262523 0%, #171716 32%, #10100f 68%, #0b0b0b 100%)',
          boxShadow:
            '-30px 28px 76px rgba(0, 0, 0, 0.97), -8px 8px 22px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
          ['--rim-gradient' as string]:
            'linear-gradient(135deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.16) 20%, rgba(255,255,255,0.04) 58%, transparent 100%)',
        }}
        initial={{ opacity: 0, x: 46, y: 28, scale: 0.965 }}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        transition={{ duration: 1.15, delay: 0.22, ease: EASE_OUT }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(32% 24% at 0% 0%, rgba(248,246,240,0.085), transparent 72%)',
          }}
        />
        <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-70" />
        <div className="kinetic-grain-patina pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-soft-light" />
        <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.24] mix-blend-overlay" />
      </motion.div>

      {/* 2. Front / Primary Hero Contoured Tile (bead-blasted titanium corner bloom + textured deep graphite body) */}
      <motion.div
        aria-hidden="true"
        data-tile-id="landing.contour-primary"
        className="hidden md:block pointer-events-none absolute left-[53.35%] top-[15.0%] w-[48.5%] h-[62.9%] rounded-[15px] z-[35] overflow-hidden kinetic-rim"
        style={{
          background:
            'radial-gradient(58% 42% at 0% 0%, #4d4c49 0%, #2b2a28 19%, #191918 39%, #111110 66%, #0d0d0c 90%, #0a0a0a 100%)',
          boxShadow:
            '-34px 30px 84px rgba(0, 0, 0, 0.98), -12px 10px 28px rgba(0, 0, 0, 0.92), inset 0 1px 0 rgba(255, 255, 255, 0.42), inset 1px 0 0 rgba(255, 255, 255, 0.16)',
          ['--rim-gradient' as string]:
            'linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.34) 15%, rgba(255,255,255,0.08) 42%, rgba(255,255,255,0.02) 100%)',
        }}
        initial={{ opacity: 0, x: 64, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
        transition={{ duration: 1.2, delay: 0.34, ease: EASE_OUT }}
      >
        {/* Concentrated upper-left anodized metallic shoulder bloom */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(38% 22% at 4% 2%, rgba(248,246,240,0.22) 0%, rgba(248,246,240,0.06) 52%, transparent 80%)',
          }}
        />
        {/* Soft inner top-edge & bottom contact vignette anchoring depth */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.025) 0%, transparent 18%, transparent 82%, rgba(0,0,0,0.32) 100%)',
          }}
        />
        <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-85" />
        <div className="kinetic-grain-patina pointer-events-none absolute inset-0 opacity-[0.14] mix-blend-soft-light" />
        <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.28] mix-blend-overlay" />
      </motion.div>

      {/* 3. Bottom-Right Tilted Floating Matte Slab (bead-blasted titanium corner catchlight + clean raised shadow) */}
      <motion.div
        aria-hidden="true"
        data-slab-id="landing.right-tilt"
        className="hidden md:block pointer-events-none absolute left-[77.5%] top-[71.0%] w-[29%] h-[36%] z-[38]"
        initial={{ opacity: 0, x: 32, y: 52 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 1.05, delay: 0.48, ease: EASE_OUT }}
      >
        <div
          className="w-full h-full rounded-tl-[18px] overflow-hidden kinetic-rim"
          style={{
            transform: 'skewX(-20.6deg) rotate(1.1deg)',
            transformOrigin: 'top left',
            background:
              'radial-gradient(52% 38% at 0% 0%, #3d3c39 0%, #1d1c1b 28%, #111110 64%, #0b0b0b 100%)',
            boxShadow:
              '-28px -14px 62px rgba(0, 0, 0, 0.96), -8px -4px 18px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.34)',
            ['--rim-gradient' as string]:
              'linear-gradient(135deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.22) 22%, rgba(255,255,255,0.04) 65%, transparent 100%)',
          }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(36% 24% at 2% 2%, rgba(248,246,240,0.16), transparent 72%)',
            }}
          />
          <div className="kinetic-brushed pointer-events-none absolute inset-0 opacity-85" />
          <div className="kinetic-grain-patina pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-soft-light" />
          <div className="kinetic-grain pointer-events-none absolute inset-0 opacity-[0.26] mix-blend-overlay" />
        </div>
      </motion.div>

      {/* ===================================================================
          BOTTOM FEATURE STRIP — Exact 18.07% height (y=771..941 at 941h)
      =================================================================== */}
      <footer className="relative z-[40] w-full md:h-[18.07%] md:min-h-[82px] shrink-0">
        {/* Top border line running smoothly beneath hero */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-px"
          style={{
            background:
              'linear-gradient(90deg, rgba(248,246,240,0.04) 0%, rgba(248,246,240,0.16) 35%, rgba(248,246,240,0.10) 68%, rgba(248,246,240,0.03) 100%)',
          }}
          initial={{ scaleX: 0.4, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.95, delay: 1.05, ease: EASE_OUT }}
        />

        <div className="relative h-full w-full px-6 sm:px-10 md:px-0 py-6 md:py-0 grid grid-cols-2 lg:block">
          {/* Desktop vertical dividers matched to reference seams */}
          <span
            aria-hidden="true"
            className="hidden lg:block absolute top-1/2 -translate-y-1/2 left-[27.2%] h-6 w-px bg-[#f8f6f0]/[0.11]"
          />
          <span
            aria-hidden="true"
            className="hidden lg:block absolute top-1/2 -translate-y-1/2 left-[50.5%] h-6 w-px bg-[#f8f6f0]/[0.11]"
          />
          <span
            aria-hidden="true"
            className="hidden lg:block absolute top-1/2 -translate-y-1/2 left-[76.2%] h-6 w-px bg-[#f8f6f0]/[0.11]"
          />

          {FEATURES.map(({ id, label, Icon }, idx) => {
            const desktopLeft =
              idx === 0
                ? 'lg:left-[8.67%]'
                : idx === 1
                ? 'lg:left-[32.54%]'
                : idx === 2
                ? 'lg:left-[56.04%]'
                : 'lg:left-[82.00%]';

            return (
              <motion.div
                key={id}
                className={`flex items-center gap-3 md:gap-4 lg:absolute lg:top-[38.5%] lg:-translate-y-1/2 ${desktopLeft}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.72, delay: 1.18 + idx * 0.09, ease: EASE_OUT }}
              >
                <Icon className="w-[18px] h-[18px] md:w-[clamp(1.1rem,1.32vw,1.6rem)] md:h-[clamp(1.1rem,1.32vw,1.6rem)] text-[#dcdbd6] shrink-0" />
                <span className="text-[13px] md:text-[clamp(0.86rem,1.02vw,1.25rem)] font-normal tracking-[0.005em] text-[#e0dfda] whitespace-nowrap">
                  {label}
                </span>
              </motion.div>
            );
          })}
        </div>
      </footer>
    </div>
  );
};
