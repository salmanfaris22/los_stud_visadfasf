import * as React from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Play, Sparkles } from "lucide-react";
import type { PublicCourse } from "@lms/api-client";
import { cn } from "@lms/ui";
import { CourseImage } from "./sections";
import { TOOLS, ToolTile } from "./tools";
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
    <section aria-label="AI tools you will learn" className="py-16 sm:py-24">
      <p className="text-center text-[13px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">Tools you’ll master</p>
      <div className="relative mt-4 overflow-hidden py-8 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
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

/* ───────────────────────── Our courses (bento) ───────────────────────── */

/** The published courses with their own thumbnails: two large cards, then rows of three. */
export function Tracks({ courses }: { courses: PublicCourse[] }) {
  const shown = courses.slice(0, 6);
  // "Explore every course" fills whatever is left of the last row.
  const n = shown.length;
  const exploreSpan = n === 1 ? "lg:col-span-3" : n >= 2 && (n - 2) % 3 === 1 ? "lg:col-span-4" : n >= 2 && (n - 2) % 3 === 2 ? "lg:col-span-2" : "lg:col-span-6";
  return (
    <section id="courses" className="mx-auto max-w-7xl px-4 pt-16 pb-6 sm:px-6 sm:py-28">
      <CreativeHeading eyebrow="Our courses" title="One academy, every" italic="creative skill." center
        subtitle="Each course is hands-on: you make a real project as you learn, and a mentor reviews it." />
      {n > 0 && <SwipeHint />}
      <div className={cn("mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-6", SWIPE_ROW)}>
        {shown.map((c, i) => (
          <Link key={c.id} href={`/courses/${c.slug}`}
            className={cn(SWIPE_ITEM, "group relative flex flex-col overflow-hidden rounded-[28px] border bg-card transition duration-300 hover:-translate-y-1 hover:border-[var(--site-violet-line)] hover:shadow-[0_30px_60px_-30px_rgb(var(--site-shadow)/0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-violet)]",
              i < 2 ? "lg:col-span-3" : "lg:col-span-2")}>
            <div className="relative m-2 mb-0 aspect-video overflow-hidden rounded-[22px] bg-muted">
              <CourseImage c={c} width={i < 2 ? 1100 : 640} />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <div className="flex items-start justify-between gap-4">
                <h3 className="site-serif line-clamp-2 pb-1 text-[30px] leading-[1.05]">{c.title}</h3>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--site-violet-soft)] text-[var(--site-violet)] transition group-hover:bg-[var(--site-blue-brand)] group-hover:text-white">
                  <ArrowUpRight className="size-[18px]" />
                </span>
              </div>
              {c.subtitle && <p className="mt-2 line-clamp-2 text-[15px] leading-7 text-muted-foreground">{c.subtitle}</p>}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5 text-[13px] font-semibold">
                <span className="text-muted-foreground">{c.category}</span>
                <span>{c.priceLabel}</span>
              </div>
            </div>
          </Link>
        ))}
        <Link href="/courses"
          className={cn("group relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#0b1f4d] p-8 max-md:w-[84%] max-md:shrink-0 max-md:snap-start max-md:p-6 text-white transition duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-violet)]", n % 2 === 0 && "md:col-span-2", exploreSpan)}>
          <span aria-hidden className="absolute -top-20 -right-10 size-72 rounded-full bg-[#3b6ff0]/40 blur-3xl" />
          <span aria-hidden className="absolute -bottom-24 left-10 size-64 rounded-full bg-[#5b8cff]/25 blur-3xl" />
          <span className="relative text-[13px] font-semibold tracking-[0.14em] text-[#9ec2ff] uppercase">All courses, one school</span>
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

/* ───────────────────────── Learning process ───────────────────────── */

const card = "flex flex-col rounded-[28px] border bg-card p-3";
const art = "flex h-[190px] flex-col justify-center overflow-hidden rounded-[20px] bg-[var(--site-violet-soft)] px-6";

/** How learning works inside a course, with a small drawing of each step. */
export function LearningProcess() {
  const steps: { title: string; body: string; art: React.ReactNode }[] = [
    { title: "Learn", body: "Watch a short lesson, with the files and links you need beside it.", art: (
      <div className="rounded-2xl bg-card p-3 shadow-sm">
        <div className="grid h-[86px] place-items-center rounded-xl bg-[var(--site-blue-brand)]"><span className="grid size-10 place-items-center rounded-full bg-white"><Play className="ml-0.5 size-4 fill-[#12367c] text-[#12367c]" /></span></div>
        <div className="mt-3 h-1.5 rounded-full bg-muted"><div className="h-full w-2/5 rounded-full bg-[var(--site-violet)]" /></div>
      </div>) },
    { title: "Practise", body: "Make something of your own with a hands-on task for the lesson.", art: (
      <ul className="grid gap-2">
        {["Write the script", "Create the visuals", "Edit the video"].map((t, i) => (
          <li key={t} className="flex items-center gap-2.5 rounded-xl bg-card px-3 py-2.5 text-[13px] font-medium shadow-sm">
            <span className={cn("grid size-5 place-items-center rounded-full", i < 2 ? "bg-[var(--site-violet)] text-white" : "border")}>{i < 2 && <Check className="size-3" />}</span>{t}
          </li>
        ))}
      </ul>) },
    { title: "Get feedback", body: "A mentor looks at your work and tells you what to improve.", art: (
      <div className="grid gap-2.5 text-[13px]">
        <span className="max-w-[85%] self-start rounded-2xl rounded-bl-sm bg-card px-3.5 py-2.5 shadow-sm">Nice pacing. Try a stronger first shot.</span>
        <span className="max-w-[80%] justify-self-end rounded-2xl rounded-br-sm bg-[var(--site-blue-brand)] px-3.5 py-2.5 text-white">Thanks, I’ll change it!</span>
      </div>) },
    { title: "Improve", body: "Refine it, get it approved and move on with a finished project.", art: (
      <div className="grid gap-2 text-[13px] font-semibold">
        <span className="rounded-xl bg-card/60 px-4 py-3 text-muted-foreground">Version 1</span>
        <span className="ml-4 flex items-center justify-between rounded-xl bg-card px-4 py-3.5 shadow-md">Version 2<span className="inline-flex items-center gap-1 text-[var(--site-violet)]"><Check className="size-4" />Approved</span></span>
      </div>) },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <CreativeHeading eyebrow="The learning process" title="You learn by" italic="making." center
        subtitle="Every lesson follows the same simple loop, so each new skill becomes real work." />
      <SwipeHint />
      <ol className={cn("mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4", SWIPE_ROW)}>
        {steps.map((s) => (
          <li key={s.title} className={cn(card, SWIPE_ITEM)}>
            <div aria-hidden className={art}>{s.art}</div>
            <div className="px-3 pt-5 pb-4 text-center">
              <h3 className="site-serif text-[30px] leading-none">{s.title}</h3>
              <p className="mt-2.5 text-[15px] leading-6 text-muted-foreground">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
