"use client";
import * as React from "react";
import { ArrowUpRight, Play, X } from "lucide-react";
import { cn } from "@lms/ui";
import { CreativeHeading } from "./creative";

const PROFILE = "https://www.instagram.com/ms.aischool/";

/** Reels shown on the home page. `id` is the part after /reel/ in the Instagram link. Edit here to change them. */
const REELS: { id: string; title: string; bg: string }[] = [
  { id: "DfKkPSdzKDq", title: "K.G.F Part 1", bg: "from-[#12367c] via-[#2f6ae6] to-[#9ec2ff]" },
  { id: "DfMnXw2zPly", title: "K.G.F Part 2", bg: "from-[#0b1f4d] via-[#12367c] to-[#5b8cff]" },
  { id: "DfhOqjoTaK6", title: "Breaking Bad, Episode 1", bg: "from-[#1f56d6] via-[#5b8cff] to-[#c9dcff]" },
  { id: "DgXaRMcTv8k", title: "Bilal", bg: "from-[#061436] via-[#1f56d6] to-[#7fa8f5]" },
  { id: "DeO6r7ES5-s", title: "Podcast with Charlie Chaplin", bg: "from-[#12367c] via-[#3b6ff0] to-[#bcd4ff]" },
  { id: "DeHOSIdT3xH", title: "Hamsa M.B.B.S", bg: "from-[#0d1b3d] via-[#2f6ae6] to-[#9ec2ff]" },
];

/** Our Instagram reels. Nothing loads from Instagram until a visitor presses play, so the page stays fast. */
export function Reels() {
  const [open, setOpen] = React.useState<(typeof REELS)[number] | null>(null);
  const dialog = React.useRef<HTMLDialogElement>(null);
  React.useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  const close = () => dialog.current?.close();

  return (
    <section className="py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <CreativeHeading eyebrow="From our Instagram" title="Made with AI, by" italic="MS Ai School." center
          subtitle="Watch what AI video production looks like. Tap a reel to play it." />
      </div>
      <ul className="mx-auto mt-12 flex max-w-7xl snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-10 [scrollbar-width:none] sm:scroll-px-6 sm:px-6 lg:grid lg:grid-cols-6 lg:gap-5 lg:overflow-visible lg:pb-12">
        {REELS.map((r, i) => (
          <li key={r.id} className={cn("shrink-0 snap-start", i % 2 === 1 && "lg:translate-y-10")}>
            <button type="button" onClick={() => setOpen(r)} aria-label={`Play reel: ${r.title}`}
              className={cn("group relative flex aspect-[9/16] w-[200px] cursor-pointer flex-col overflow-hidden rounded-[24px] bg-gradient-to-br p-4 text-left text-white shadow-[0_24px_50px_-24px_rgb(18_40_100/0.55)] transition duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--site-violet)] lg:w-full", r.bg)}>
              <span className="self-start rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase">Reel</span>
              <span className="m-auto grid size-14 place-items-center rounded-full bg-white/20 ring-1 ring-white/40 transition group-hover:scale-110">
                <Play className="ml-0.5 size-6 fill-white" />
              </span>
              <span className="text-[17px] leading-snug font-semibold">{r.title}</span>
              <span className="mt-1 text-[12px] text-white/80">@ms.aischool</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-4 text-center">
        <a href={PROFILE} target="_blank" rel="noopener noreferrer" className="site-btn site-btn-md site-btn-light">Follow on Instagram<ArrowUpRight /></a>
      </div>

      <dialog ref={dialog} onClose={() => setOpen(null)} onClick={(e) => e.target === e.currentTarget && close()}
        aria-label={open?.title} className="m-auto w-[min(420px,92vw)] overflow-visible rounded-3xl bg-transparent p-0 backdrop:bg-[#061436]/80">
        {open && (
          <div className="overflow-hidden rounded-3xl bg-white">
            <div className="flex h-14 items-center justify-between gap-3 pr-2 pl-5 text-[#0d1b3d]">
              <span className="truncate font-semibold">{open.title}</span>
              <button type="button" onClick={close} aria-label="Close" className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-[#eef3ff]"><X className="size-5" /></button>
            </div>
            <iframe src={`https://www.instagram.com/reel/${open.id}/embed/`} title={open.title} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowFullScreen className="h-[min(720px,74vh)] w-full border-0" />
            <a href={`https://www.instagram.com/reel/${open.id}/`} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-1.5 text-sm font-semibold text-[#1f56d6]">Open in Instagram<ArrowUpRight className="size-4" /></a>
          </div>
        )}
      </dialog>
    </section>
  );
}
