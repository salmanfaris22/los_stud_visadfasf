import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import imgDesign from "./programs/design.webp";
import imgMarketing from "./programs/digital-marketing.webp";
import imgReels from "./programs/reel-automation.webp";
import imgEditing from "./programs/video-editing.webp";
import imgProduction from "./programs/video-production.webp";
import imgVoice from "./programs/voice-audio.webp";
import {
  ArrowUpRight, AudioLines, CalendarCheck, Film, Megaphone, Palette, Play, Rocket, Smartphone, Sparkles, type LucideIcon,
} from "lucide-react";
import { cn } from "@lms/ui";
import { TOOLS, ToolTile, toolByName, type Tool } from "./tools";
import { SWIPE_ITEM, SWIPE_ROW, SwipeHint } from "./swipe";

/* ───────────────────────── Shared heading ───────────────────────── */

/** Serif section heading: `title` with the `italic` words set in italics. */
export function CreativeHeading({ eyebrow, title, italic, subtitle, center, light }: {
  eyebrow?: string; title: string; italic?: string; subtitle?: string; center?: boolean; light?: boolean;
}) {
  return (
    <div className={cn("max-w-3xl", center && "mx-auto text-center")}>
      {eyebrow && (
        <span className={cn("inline-flex items-center gap-2 text-[13px] font-semibold tracking-[0.14em] uppercase", light ? "text-[#9ec2ff]" : "text-[var(--site-violet)]")}>
          <Sparkles className="size-3.5" />{eyebrow}
        </span>
      )}
      <h2 className="site-serif mt-3 text-[40px] leading-[1.02] sm:text-[56px] lg:text-[64px]">
        {title}{italic && <> <span className={cn("italic", light ? "text-[#9ec2ff]" : "text-[var(--site-blue-brand)] dark:text-[var(--site-violet)]")}>{italic}</span></>}
      </h2>
      {subtitle && <p className={cn("mt-4 text-[17px] leading-8 sm:text-lg", light ? "text-white/70" : "text-muted-foreground", center && "mx-auto max-w-2xl")}>{subtitle}</p>}
    </div>
  );
}

/* ───────────────────────── Tools marquee ───────────────────────── */

/** An endless strip of the AI tools taught. */
export function ToolMarquee() {
  const row = [...TOOLS, ...TOOLS];
  return (
    <section aria-label="AI tools you will learn" className="py-10 sm:py-14">
      <p className="text-center text-[13px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">Tools you’ll master</p>
      <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <ul className="site-marquee flex w-max gap-3">
          {row.map((t, i) => (
            <li key={`${t.name}-${i}`} aria-hidden={i >= TOOLS.length} className="site-glass flex items-center gap-3 rounded-2xl py-2.5 pr-5 pl-2.5">
              <ToolTile t={t} className="size-10" iconClassName="size-5" />
              <span className="text-left leading-tight">
                <span className="block text-[15px] font-semibold">{t.name}</span>
                <span className="block text-[12px] text-muted-foreground">{t.job}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── Course tracks (bento) ───────────────────────── */

type Track = { title: string; category: string; blurb: string; make: string; tools: string[]; image: StaticImageData; wide?: boolean };

/** The creative tracks. `category` must match the course category used in admin, so the card opens those courses. */
const TRACKS: Track[] = [
  { title: "AI Video Production", category: "AI Video Production", wide: true, image: imgProduction,
    blurb: "Go from an idea to a finished ad, music video or short film with AI scripts, visuals and voice.",
    make: "A 30-second product ad", tools: ["Claude", "Gemini", "ElevenLabs"] },
  { title: "AI Video Editing", category: "AI Video Editing", wide: true, image: imgEditing,
    blurb: "Edit faster and better with AI: captions, b-roll, clean audio, colour and hooks that hold attention.",
    make: "A polished YouTube video", tools: ["ChatGPT", "Canva"] },
  { title: "AI Digital Marketing", category: "AI Digital Marketing", image: imgMarketing,
    blurb: "Plan campaigns, write ads and grow brands with AI research and content systems.",
    make: "A full campaign plan", tools: ["Perplexity", "ChatGPT", "Notion"] },
  { title: "AI Design & Thumbnails", category: "AI Design", image: imgDesign,
    blurb: "Design posters, thumbnails and brand kits with AI image tools.",
    make: "A brand kit and thumbnail pack", tools: ["Gemini", "Canva"] },
  { title: "AI Voice & Audio", category: "AI Voice & Audio", image: imgVoice,
    blurb: "Clone your voice, dub in any language and design sound for every video.",
    make: "A Malayalam + English voiceover", tools: ["ElevenLabs"] },
  { title: "AI Reel Automation", category: "AI Reel Automation", image: imgReels,
    blurb: "Script, edit and schedule reels, then let automations post and reply for you.",
    make: "A month of reels on autopilot", tools: ["Claude", "ElevenLabs", "n8n"] },
];

export function Tracks() {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-16 pb-6 sm:px-6 sm:py-28">
      <CreativeHeading eyebrow="Our programs" title="One academy, every" italic="creative skill." center
        subtitle="Six programs taught by working creators. Each one is hands-on: you make a real project in every lesson, and a mentor reviews it." />
      <SwipeHint />
      <div className={cn("mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-6", SWIPE_ROW)}>
        {TRACKS.map((t) => (
          <Link key={t.title} href={`/courses?category=${encodeURIComponent(t.category)}`}
            className={cn(SWIPE_ITEM, "group relative flex flex-col overflow-hidden rounded-[28px] border bg-card transition duration-300 hover:-translate-y-1 hover:border-[var(--site-violet-line)] hover:shadow-[0_30px_60px_-30px_rgb(var(--site-shadow)/0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-violet)]",
              t.wide ? "lg:col-span-3" : "lg:col-span-2")}>
            <div className={cn("relative m-2 mb-0 overflow-hidden rounded-[22px] bg-gradient-to-br from-[#eaf1ff] to-[#d6e4ff] dark:from-[#14203c] dark:to-[#0f1830]", t.wide ? "h-[180px] sm:h-[220px]" : "h-[180px]")}>
              {/* Program image (made with ChatGPT). Next serves a resized WebP per screen, lazy, with a blur placeholder. */}
              <Image src={t.image} alt="" placeholder="blur" fill sizes={t.wide ? "(min-width: 1024px) 600px, (min-width: 768px) 50vw, 84vw" : "(min-width: 1024px) 400px, (min-width: 768px) 50vw, 84vw"}
                className="object-cover transition duration-500 group-hover:scale-[1.04]" />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className="site-serif text-[30px] leading-[1.05]">{t.title}</h3>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--site-violet-soft)] text-[var(--site-violet)] transition group-hover:bg-[var(--site-blue-brand)] group-hover:text-white">
                  <ArrowUpRight className="size-[18px]" />
                </span>
              </div>
              <p className="mt-2 text-[15px] leading-7 text-muted-foreground">{t.blurb}</p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
                <span className="text-[13px] font-semibold"><span className="text-muted-foreground">You’ll make: </span>{t.make}</span>
                <span className="flex -space-x-1.5">
                  {t.tools.map((n) => toolByName(n)).filter((x): x is Tool => !!x).map((tool) => (
                    <ToolTile key={tool.name} t={tool} className="size-8 rounded-lg ring-2 ring-card" iconClassName="size-4" />
                  ))}
                </span>
              </div>
            </div>
          </Link>
        ))}
        <Link href="/courses"
          className="group relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#0b1f4d] p-8 max-md:w-[84%] max-md:shrink-0 max-md:snap-start max-md:p-6 text-white transition duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-violet)] md:col-span-2 lg:col-span-4">
          <span aria-hidden className="absolute -top-20 -right-10 size-72 rounded-full bg-[#3b6ff0]/40 blur-3xl" />
          <span aria-hidden className="absolute -bottom-24 left-10 size-64 rounded-full bg-[#5b8cff]/25 blur-3xl" />
          <span className="relative text-[13px] font-semibold tracking-[0.14em] text-[#9ec2ff] uppercase">All tracks, one school</span>
          <span className="relative flex flex-wrap items-end justify-between gap-6">
            <span className="site-serif max-w-md text-[40px] leading-[1.02] sm:text-[52px]">Explore every <span className="italic text-[#9ec2ff]">course.</span></span>
            <span className="flex items-center gap-3">
              <span className="flex -space-x-2">{TOOLS.slice(0, 5).map((t) => <ToolTile key={t.name} t={t} className="size-10 rounded-xl ring-2 ring-[#0b1f4d]" iconClassName="size-5" />)}</span>
              <span className="grid size-14 place-items-center rounded-full bg-white text-[#0b1f4d] transition group-hover:scale-105"><ArrowUpRight className="size-6" /></span>
            </span>
          </span>
        </Link>
      </div>
    </section>
  );
}

/* ───────────────────────── Prompt → Post pipeline ───────────────────────── */

const PIPELINE: { step: string; body: string; tool?: string; icon?: LucideIcon }[] = [
  { step: "Research", body: "Find trends and topics", tool: "Perplexity" },
  { step: "Script", body: "Hooks, scripts, captions", tool: "Claude" },
  { step: "Voice", body: "Your cloned AI voice", tool: "ElevenLabs" },
  { step: "Visuals", body: "Images, b-roll, scenes", tool: "Gemini" },
  { step: "Edit", body: "Cut, caption, thumbnail", tool: "Canva" },
  { step: "Auto-post", body: "Schedule and reply", tool: "n8n" },
];

/** The workflow taught across the tracks, drawn as a chain of steps on a deep-blue band. */
export function Pipeline() {
  return (
    <section className="px-4 sm:px-6">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[32px] bg-[#0b1f4d] px-5 py-14 text-white sm:rounded-[36px] sm:px-12 sm:py-20">
        <div aria-hidden className="absolute -top-32 -left-20 size-[420px] rounded-full bg-[#3b6ff0]/30 blur-3xl" />
        <div aria-hidden className="absolute -right-24 -bottom-40 size-[460px] rounded-full bg-[#5b8cff]/20 blur-3xl" />
        <div className="relative">
          <CreativeHeading light eyebrow="How AI creators work" title="From idea to" italic="finished work." center
            subtitle="Across every program you learn the full chain, from research and scripting to visuals, editing and publishing." />
          <ol className="relative mt-10 grid gap-3 sm:mt-14 sm:grid-cols-2 sm:gap-4 lg:grid-cols-6 lg:gap-3">
            {/* the line that runs through the steps on wide screens */}
            <span aria-hidden className="site-dash absolute top-[38px] right-[8%] left-[8%] hidden h-px lg:block" />
            {PIPELINE.map((p, i) => {
              const tool = p.tool ? toolByName(p.tool) : undefined;
              return (
                <li key={p.step} className="relative flex items-center gap-4 rounded-2xl bg-white/[0.06] p-3 ring-1 sm:p-4 ring-white/10 lg:flex-col lg:bg-transparent lg:p-0 lg:text-center lg:ring-0">
                  <span className="relative grid size-[60px] shrink-0 place-items-center rounded-[20px] bg-white/[0.08] ring-1 ring-white/15 backdrop-blur sm:size-[76px] sm:rounded-[24px]">
                    {tool ? <ToolTile t={tool} className="size-10 rounded-xl sm:size-12 sm:rounded-2xl" iconClassName="size-5 sm:size-6" /> : <Rocket className="size-6" />}
                    <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-[#5b8cff] text-[11px] font-bold">{i + 1}</span>
                  </span>
                  <span>
                    <span className="block text-[17px] font-semibold">{p.step}</span>
                    <span className="block text-[13px] text-white/60">{p.body}</span>
                    {tool && <span className="mt-1 block text-[12px] font-semibold text-[#9ec2ff]">{tool.name}</span>}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── What you'll make (reel-shaped cards) ───────────────────────── */

const PROJECTS: { title: string; track: string; length: string; icon: LucideIcon; bg: string }[] = [
  { title: "30-second product ad", track: "AI Video Production", length: "0:30", icon: Film, bg: "from-[#12367c] via-[#2f6ae6] to-[#9ec2ff]" },
  { title: "Talking-head reel with your AI voice", track: "AI Voice & Audio", length: "0:45", icon: AudioLines, bg: "from-[#0b1f4d] via-[#12367c] to-[#5b8cff]" },
  { title: "Faceless YouTube short", track: "AI Video Editing", length: "0:58", icon: Smartphone, bg: "from-[#1f56d6] via-[#5b8cff] to-[#c9dcff]" },
  { title: "Month of reels, auto-posted", track: "AI Reel Automation", length: "30×", icon: CalendarCheck, bg: "from-[#061436] via-[#1f56d6] to-[#7fa8f5]" },
  { title: "Ad campaign creative set", track: "AI Digital Marketing", length: "5 ads", icon: Megaphone, bg: "from-[#12367c] via-[#3b6ff0] to-[#bcd4ff]" },
  { title: "Thumbnail & poster pack", track: "AI Design", length: "10 designs", icon: Palette, bg: "from-[#0d1b3d] via-[#2f6ae6] to-[#9ec2ff]" },
];

/** Example projects students build: phone-shaped cards in a staggered grid (swipeable row on phones). */
export function MakeShowcase() {
  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <CreativeHeading eyebrow="What you’ll make" title="Real projects, not just" italic="theory." center
          subtitle="Every program ends in work you can post, sell or show to clients. These are the kinds of projects you’ll build." />
      </div>
      <ul className="mx-auto mt-12 flex max-w-7xl snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-10 [scrollbar-width:none] sm:scroll-px-6 sm:px-6 lg:grid lg:grid-cols-6 lg:gap-5 lg:overflow-visible lg:pb-12">
        {PROJECTS.map((p, i) => (
          <li key={p.title} className={cn("shrink-0 snap-start", i % 2 === 1 && "lg:translate-y-10")}>
            <div className={cn("relative flex aspect-[9/16] w-[200px] flex-col overflow-hidden rounded-[24px] bg-gradient-to-br p-4 text-white shadow-[0_24px_50px_-24px_rgb(18_40_100/0.55)] transition duration-300 hover:-translate-y-1 lg:w-full", p.bg)}>
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase backdrop-blur">Example</span>
                <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur"><p.icon className="size-[18px]" /></span>
              </div>
              <span aria-hidden className="m-auto grid size-14 place-items-center rounded-full bg-white/20 ring-1 ring-white/40 backdrop-blur">
                <Play className="ml-0.5 size-6 fill-white" />
              </span>
              <div>
                <span className="text-[10px] font-semibold tracking-[0.12em] text-white/70 uppercase">{p.track}</span>
                <h3 className="mt-1 text-[16px] leading-snug font-semibold">{p.title}</h3>
                <div className="mt-3 flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/30"><span className="block h-full w-1/3 rounded-full bg-white" /></span>
                  <span className="text-[11px] font-semibold tabular-nums">{p.length}</span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
