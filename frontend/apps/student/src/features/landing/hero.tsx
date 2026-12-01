"use client";
import * as React from "react";
import Link from "next/link";
import { MotionConfig, motion } from "motion/react";
import { ArrowRight, Award, BarChart3, Check, GraduationCap, MessageCircle, PlayCircle, Sparkles, Video } from "lucide-react";
import { MsLetters, cn } from "@lms/ui";
import { TOOLS, ToolMark, ToolTile, toolByName, type Tool } from "./tools";

type Block = Record<string, unknown>;
const str = (b: Block | undefined, k: string, d = "") => (typeof b?.[k] === "string" && b[k] ? (b[k] as string) : d);
const EASE = [0.21, 0.6, 0.35, 1] as const;
const rise = (delay: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.8, ease: EASE } });

/** Splits the headline in two: the second half is set in italics. */
function splitTitle(title: string) {
  const words = title.trim().split(/\s+/);
  if (words.length < 3) return [title, ""] as const;
  const cut = Math.floor(words.length / 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")] as const;
}

/**
 * The landing hero: a serif headline, two actions, then an "AI core" orb circled by a slowly turning ring of
 * the AI tools students learn, with a few floating cards around it.
 */
export function Hero({ data }: { data?: Block }) {
  const ctaLink = str(data, "cta_link", "/courses");
  const secondary = str(data, "secondary_text", "Talk to us");
  const badge = str(data, "badge");
  const [first, second] = splitTitle(str(data, "title", "The academy for AI creators"));

  return (
    <MotionConfig reducedMotion="user">
      <section className="relative isolate overflow-hidden bg-white pt-28 dark:bg-background sm:pt-32">
        {/* soft light from above, fading into the white page below */}
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(55%_40%_at_50%_8%,rgb(219_232_255/0.75),transparent_70%)] dark:bg-[radial-gradient(60%_45%_at_50%_0%,rgb(91_140_255/0.16),transparent_70%)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-b from-transparent to-background" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
          <SpinningBadge />
          <HeadlineFloaters />
          {badge && (
            <motion.div {...rise(0)} className="mb-6 flex justify-center">
              <Link href={str(data, "badge_link", ctaLink)} className="site-glass group inline-flex max-w-full items-center gap-2 rounded-full py-1.5 pr-2 pl-4 text-[14px] font-medium">
                <span className="truncate">{badge}</span>
                <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-[var(--site-blue-brand)] text-white"><ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" /></span>
              </Link>
            </motion.div>
          )}
          <motion.h1 {...rise(0.08)} className="site-serif mx-auto max-w-[16ch] text-[46px] leading-[0.98] min-[400px]:text-[54px] sm:text-[72px] lg:text-[84px]">
            <span className="block">{first}</span>
            {second && <span className="block italic">{second}</span>}
          </motion.h1>
          <motion.p {...rise(0.16)} className="mx-auto mt-6 max-w-[34rem] text-[16px] leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {str(data, "subtitle", "Master AI video production, editing, digital marketing, design and automation with structured courses, live classes, mentor-reviewed projects and certificates.")}
          </motion.p>
          <motion.div {...rise(0.24)} className="mx-auto mt-8 flex max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:items-center sm:justify-center">
            <Link href={ctaLink} className="site-btn site-btn-md site-btn-brand">{str(data, "cta_text", "Explore courses")}<ArrowRight /></Link>
            <Link href={str(data, "secondary_link", "/contact")} className="site-btn site-btn-md site-btn-light">
              <MessageCircle className="text-muted-foreground" />
              {secondary}
            </Link>
          </motion.div>
        </div>

        <ToolStage />
      </section>
    </MotionConfig>
  );
}

/* ───────────────────────── Orb + turning tool ring ───────────────────────── */

function ToolStage() {
  return (
    // Decorative picture of the tools taught (screen readers skip it).
    <div aria-hidden className="relative mx-auto mt-4 h-[430px] max-w-6xl sm:mt-6 sm:h-[600px]">
      <Connectors />

      {/* 3D scene: a flat orb at the centre and a ring of cards turning around it */}
      <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35, duration: 1.1, ease: EASE }}
        className="absolute inset-x-0 top-[30px] flex justify-center [perspective:1400px] sm:top-[40px]">
        <div className="relative size-[210px] [--ring-r:185px] [transform-style:preserve-3d] [transform:rotateX(-16deg)] sm:size-[300px] sm:[--ring-r:300px]">
          <div className="absolute inset-0 [transform-style:preserve-3d] [transform:translateY(22%)]">
          <div className="site-ring-spin absolute inset-0 [transform-style:preserve-3d]">
            {TOOLS.map((t, i) => (
              <div key={t.name} className="absolute top-1/2 left-1/2 -mt-[34px] -ml-[78px] [transform-style:preserve-3d] sm:-mt-[42px] sm:-ml-[100px]"
                style={{ transform: `rotateY(${(360 / TOOLS.length) * i}deg) translateZ(var(--ring-r))` }}>
                <div className="[backface-visibility:hidden]"><ToolCard t={t} /></div>
                {/* back of the card: seen on the far side of the ring, behind the orb */}
                <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]"><CardBack t={t} /></div>
              </div>
            ))}
          </div>
          </div>
          <Orb />
        </div>
      </motion.div>

      {/* floating side cards (wide screens) */}
      <div className="site-bob absolute top-[30px] left-[2%] hidden w-[220px] lg:block xl:left-0">
        <motion.div {...rise(0.9)} className="site-glass rounded-[22px] p-5 text-left">
          <GraduationCap className="size-5 text-[var(--site-violet)]" />
          <p className="mt-6 text-[17px] leading-snug font-semibold">Structured courses, start to finish.</p>
          <p className="mt-2 text-[13px] text-muted-foreground">From your first prompt to a portfolio of real projects.</p>
        </motion.div>
      </div>
      <div className="site-bob-late absolute top-[110px] right-[2%] hidden w-[220px] lg:block xl:right-0">
        <motion.div {...rise(1)} className="site-glass rounded-[22px] p-5 text-left">
          <Avatars />
          <p className="mt-5 text-[17px] leading-snug font-semibold">Mentors review every project.</p>
          <p className="mt-2 text-[13px] text-muted-foreground">Real feedback on your work, plus live classes every week.</p>
        </motion.div>
      </div>
      <motion.div {...rise(1.1)} className="absolute bottom-[150px] left-[3%] hidden text-left lg:block">
        <span className="mb-3 block h-px w-10 bg-foreground/30" />
        <p className="text-[13px] leading-snug text-muted-foreground">Online & classroom<br />batches.</p>
      </motion.div>
      <motion.div {...rise(1.2)} className="absolute right-[3%] bottom-[150px] hidden items-start gap-3 text-left lg:flex">
        <Sparkles className="mt-0.5 size-4" />
        <p className="text-[13px] leading-snug text-muted-foreground">Learn it. Make it.<br />Get certified.</p>
      </motion.div>
    </div>
  );
}

function ToolCard({ t }: { t: Tool }) {
  return (
    <div className="site-glass flex h-[68px] w-[156px] items-center gap-2.5 rounded-2xl px-3 sm:h-[84px] sm:w-[200px] sm:gap-3 sm:px-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white shadow-[0_0_0_1px_rgb(15_30_70/0.08),0_4px_10px_-4px_rgb(15_30_70/0.25)] sm:size-11" style={{ color: t.tint }}>
        <ToolMark t={t} className="size-[18px] sm:size-[22px]" />
      </span>
      <span className="min-w-0 text-left">
        <span className="block truncate text-[14px] font-semibold sm:text-[16px]">{t.name}</span>
        <span className="block truncate text-[11px] text-muted-foreground sm:text-[12px]">{t.job}</span>
      </span>
    </div>
  );
}

/** Back face of a ring card: same glass, just the tool's colour dot, so the far side of the ring stays visible. */
function CardBack({ t }: { t: Tool }) {
  return (
    <div className="site-glass flex h-[68px] w-[156px] items-center justify-center rounded-2xl opacity-70 sm:h-[84px] sm:w-[200px]">
      <span className="size-3 rounded-full" style={{ background: t.tint }} />
    </div>
  );
}

/** The "AI core": a dark glassy sphere with the MS letters. */
function Orb() {
  return (
    <div className="absolute inset-[18%] [transform:translateZ(0)]">
      <div className="absolute inset-[-30%] rounded-full bg-[radial-gradient(circle,rgb(40_100_255/0.32),transparent_65%)] blur-2xl" />
      <div className="relative grid size-full place-items-center overflow-hidden rounded-full shadow-[0_30px_60px_-20px_rgb(18_54_124/0.65)]"
        style={{ background: "radial-gradient(circle at 32% 28%, #8db8ff 0%, #2f6ae6 26%, #12367c 60%, #061436 100%)" }}>
        <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_70%_80%,rgb(80_200_255/0.35),transparent_45%)]" />
        <span className="absolute top-[10%] left-[18%] h-[22%] w-[40%] rotate-[-25deg] rounded-full bg-white/25 blur-md" />
        <MsLetters className="relative h-[24%] text-white drop-shadow-[0_4px_12px_rgb(0_0_0/0.4)]" />
      </div>
    </div>
  );
}

/** Thin curved lines from the side cards towards the orb. */
function Connectors() {
  return (
    <svg className="pointer-events-none absolute inset-0 hidden size-full text-foreground/15 lg:block" viewBox="0 0 1000 540" preserveAspectRatio="none" fill="none">
      <path d="M200 150 C 300 160, 360 230, 420 260" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      <path d="M800 230 C 700 230, 650 260, 590 280" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      <circle cx="420" cy="260" r="3" fill="currentColor" />
      <circle cx="590" cy="280" r="3" fill="currentColor" />
    </svg>
  );
}

function Avatars() {
  const people = [["AS", "from-[#9ec2ff] to-[#3b6ff0]"], ["PN", "from-[#7fa8f5] to-[#1f56d6]"], ["RM", "from-[#5b8cff] to-[#12367c]"]] as const;
  return (
    <div className="flex items-center">
      {people.map(([n, g], i) => (
        <span key={n} className={cn("grid size-8 place-items-center rounded-full bg-gradient-to-br text-[11px] font-bold text-white ring-2 ring-card", g, i > 0 && "-ml-2")}>{n}</span>
      ))}
      <span className="-ml-2 grid size-8 place-items-center rounded-full bg-card text-[14px] ring-2 ring-card">+</span>
    </div>
  );
}

/**
 * Academy moments floating around the headline (wide screens only): course progress and a live class on
 * the left; a mentor review and a certificate on the right.
 */
function HeadlineFloaters() {
  return (
    <div aria-hidden className="pointer-events-none hidden xl:block">
      {/* left: course progress card */}
      <motion.div {...rise(0.5)} className="absolute top-[80px] -left-[90px] 2xl:-left-[150px]">
        <div className="site-bob site-glass w-[230px] -rotate-[5deg] rounded-[22px] p-3 text-left">
          <div className="relative flex aspect-video items-center justify-center overflow-hidden rounded-[14px] bg-gradient-to-br from-[#5b8cff] via-[#1f56d6] to-[#12367c]">
            <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-bold text-[#12367c]">Module 3 of 8</span>
            <PlayCircle className="size-9 text-white/90" />
          </div>
          <p className="mt-2.5 px-1 text-[13px] font-semibold">AI Video Production</p>
          <div className="mt-1.5 flex items-center gap-2 px-1">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><span className="block h-full w-[38%] rounded-full bg-[var(--site-violet)]" /></span>
            <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">38%</span>
          </div>
        </div>
      </motion.div>
      {/* left: live class */}
      <motion.div {...rise(0.65)} className="absolute top-[320px] -left-[10px] 2xl:-left-[40px]">
        <div className="site-bob-late site-glass flex items-center gap-2.5 rounded-2xl py-2 pr-4 pl-2 rotate-[3deg]">
          <span className="relative grid size-8 place-items-center rounded-lg bg-[var(--site-blue-brand)] text-white"><Video className="size-4" />
            <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-red-500 ring-2 ring-white" />
          </span>
          <span className="text-left leading-tight">
            <span className="block text-[13px] font-semibold">Live class · Today 7 PM</span>
            <span className="block text-[11px] text-muted-foreground">AI Video Editing</span>
          </span>
        </div>
      </motion.div>
      {/* right: mentor review */}
      <motion.div {...rise(0.75)} className="absolute top-[200px] -right-[60px] 2xl:-right-[120px]">
        <div className="site-bob site-glass w-[220px] -rotate-[4deg] rounded-2xl p-3 text-left">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-full bg-gradient-to-br from-[#7fa8f5] to-[#1f56d6] text-[10px] font-bold text-white">MM</span>
            <span className="text-[12px] font-semibold">Mentor review</span>
            <span className="ml-auto rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-600">9/10</span>
          </div>
          <p className="mt-2 text-[12px] leading-snug text-muted-foreground">“Great storytelling. Tighten the first 3 seconds.”</p>
          <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600"><Check className="size-3.5" />Approved</span>
        </div>
      </motion.div>
      {/* right: certificate */}
      <motion.div {...rise(0.9)} className="absolute top-[350px] right-0 2xl:-right-[40px]">
        <div className="site-bob-late flex items-center gap-2.5 rounded-full bg-[var(--site-blue-brand)] py-2 pr-4 pl-2 text-white shadow-[0_14px_30px_-12px_rgb(18_54_124/0.7)] rotate-[2deg]">
          <span className="grid size-7 place-items-center rounded-full bg-white/15"><Award className="size-4" /></span>
          <span className="text-[13px] font-semibold">Certificate earned</span>
          <BarChart3 className="size-4 opacity-70" />
        </div>
      </motion.div>
    </div>
  );
}

/** Circular text badge that slowly turns, top right of the headline. */
function SpinningBadge() {
  const text = "LEARN • CREATE • GET CERTIFIED • ";
  return (
    <div aria-hidden className="absolute top-2 right-6 hidden size-[104px] lg:block xl:-right-4">
      <svg viewBox="0 0 100 100" className="site-spin-slow size-full text-foreground/70">
        <defs><path id="hero-badge-circle" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" /></defs>
        <text className="fill-current text-[9.5px] font-semibold tracking-[0.18em]"><textPath href="#hero-badge-circle" textLength="236" lengthAdjust="spacing">{text}</textPath></text>
      </svg>
      <Sparkles className="absolute top-1/2 left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 text-[var(--site-violet)]" />
    </div>
  );
}
