"use client";
import * as React from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowLeft, Award, BookOpen, CheckCircle2, MessageSquareText, Video } from "lucide-react";
import { BrandLockup, MsLetters, cn } from "@lms/ui";
import { WhatsAppFloat } from "@/components/site/whatsapp";
import { TOOLS, ToolTile } from "@/features/landing/tools";

/** What every learner gets: kept to facts, no numbers we can't back up. */
const POINTS = [
  { icon: BookOpen, text: "Structured AI creative courses" },
  { icon: Video, text: "Live classes every week" },
  { icon: MessageSquareText, text: "Mentor-reviewed projects" },
  { icon: Award, text: "QR-verified certificates" },
];

/**
 * Sign in, register and password pages: a blue brand panel (left on desktop, a short header on phones)
 * and the form on the right. Headings and the main button are styled here for every auth page.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <BrandPanel />

      <main className="relative flex flex-col px-5 pt-6 pb-10 sm:px-10 lg:px-16">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-72 bg-[radial-gradient(60%_80%_at_50%_0%,rgb(214_228_255/0.6),transparent_70%)] dark:bg-[radial-gradient(60%_80%_at_50%_0%,rgb(91_140_255/0.12),transparent_70%)]" />
        <div className="relative flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-muted-foreground transition hover:text-foreground">
            <ArrowLeft className="size-4" />Back to website
          </Link>
          <Link href="/" aria-label="MS Ai School home" className="lg:hidden"><BrandLockup className="text-[#12367c] dark:text-white" /></Link>
        </div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}
          className={cn(
            "relative mx-auto my-auto w-full max-w-[420px] py-10",
            // shared look for every auth page: serif headline, brand-blue main button
            "[&_h1]:!font-[family-name:var(--font-serif-family)] [&_h1]:!text-[40px] [&_h1]:!leading-[1.05] [&_h1]:!font-normal [&_h1]:![font-stretch:normal] [&_h1]:!tracking-[-0.02em] sm:[&_h1]:!text-[46px]",
            "[&_button[type=submit]]:!h-12 [&_button[type=submit]]:!rounded-full [&_button[type=submit]]:!bg-[#12367c] [&_button[type=submit]]:!text-white [&_button[type=submit]]:shadow-[0_12px_26px_-12px_rgb(18_54_124/0.8)] [&_button[type=submit]:hover]:!bg-[#1f56d6]",
            "[&_input]:!h-11 [&_input]:!rounded-xl",
          )}>
          {children}
        </motion.div>

        <p className="relative text-center text-xs text-muted-foreground">© {new Date().getFullYear()} MS Ai School</p>
      </main>
      <WhatsAppFloat />
    </div>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden bg-[#0b1f4d] text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-14">
      <div aria-hidden className="absolute -top-32 -left-24 size-[460px] rounded-full bg-[#3b6ff0]/35 blur-3xl" />
      <div aria-hidden className="absolute -right-32 -bottom-40 size-[520px] rounded-full bg-[#5b8cff]/20 blur-3xl" />
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(70%_60%_at_60%_45%,#000,transparent)]" />

      <Link href="/" aria-label="MS Ai School home" className="relative self-start"><BrandLockup className="text-white" /></Link>

      <div className="relative">
        <OrbitArt />
        <h2 className="mt-10 font-[family-name:var(--font-serif-family)] text-[52px] leading-[1.02] tracking-[-0.02em] xl:text-[60px]">
          Learn. Create.<br /><span className="italic text-[#9ec2ff]">Get certified.</span>
        </h2>
        <p className="mt-4 max-w-md text-[16px] leading-7 text-white/70">
          The academy for AI creators: video production, editing, digital marketing, design and automation.
        </p>
        <ul className="mt-8 grid max-w-md gap-3 sm:grid-cols-2">
          {POINTS.map((p) => (
            <li key={p.text} className="flex items-center gap-2.5 rounded-2xl bg-white/[0.06] px-3.5 py-3 text-[14px] ring-1 ring-white/10">
              <p.icon className="size-4 shrink-0 text-[#9ec2ff]" />{p.text}
            </li>
          ))}
        </ul>
      </div>

      <p className="relative flex items-center gap-2 text-[13px] text-white/60"><CheckCircle2 className="size-4 text-[#9ec2ff]" />Online and classroom batches</p>
    </aside>
  );
}

/** The MS orb with the AI tools circling it (decorative). */
function OrbitArt() {
  const tools = TOOLS.slice(0, 6);
  return (
    <div aria-hidden className="relative size-[230px] xl:size-[260px]">
      <div className="absolute inset-0 rounded-full border border-dashed border-white/15 motion-safe:animate-[spin_40s_linear_infinite]">
        {tools.map((t, i) => {
          const a = (i / tools.length) * Math.PI * 2;
          return (
            <span key={t.name} className="absolute" style={{ left: `${(50 + Math.cos(a) * 50).toFixed(2)}%`, top: `${(50 + Math.sin(a) * 50).toFixed(2)}%`, transform: "translate(-50%, -50%)" }}>
              <span className="block motion-safe:animate-[spin_40s_linear_infinite_reverse]">
                <ToolTile t={t} className="size-11 rounded-xl" iconClassName="size-5" />
              </span>
            </span>
          );
        })}
      </div>
      <div className="absolute inset-[26%] grid place-items-center rounded-full shadow-[0_20px_50px_-15px_rgb(0_0_0/0.6)]"
        style={{ background: "radial-gradient(circle at 32% 28%, #8db8ff 0%, #2f6ae6 26%, #12367c 60%, #061436 100%)" }}>
        <span className="absolute top-[12%] left-[20%] h-[20%] w-[38%] rotate-[-25deg] rounded-full bg-white/25 blur-md" />
        <MsLetters className="relative h-[24%] text-white" />
      </div>
    </div>
  );
}
