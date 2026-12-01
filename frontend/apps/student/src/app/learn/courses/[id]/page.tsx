"use client";
import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Award, Check, Play } from "lucide-react";
import { Avatar, Button, EmptyState, Markdown, Skeleton, cn, formatDuration, formatHours } from "@lms/ui";

import { CourseCover, accent } from "@/features/learn/course-card";
import { PortalService, useRpcQuery } from "@lms/api-client";

export default function MyCoursePage() {
  const { id } = useParams<{ id: string }>();
  const q = useRpcQuery(PortalService.method.getMyCourse, { id });
  const [more, setMore] = React.useState(false);

  if (q.isLoading) return <Skeleton className="h-96" />;
  const detail = q.data?.course;
  if (!detail?.course) return <EmptyState title="Course not available" description="You may not be enrolled in this course." />;

  const { course: c, playlist, mentors, whatYouLearn, description } = detail;
  const next = playlist.find((v) => !v.done) ?? playlist[0];
  const doneCount = playlist.filter((v) => v.done).length;
  const totalSec = playlist.reduce((s, v) => s + (v.durationSeconds || 0), 0);
  const taskCount = playlist.reduce((s, v) => s + v.taskCount, 0);
  const finished = c.progressPct >= 100;
  const cta = finished ? "Watch again" : c.progressPct > 0 ? "Continue course" : "Start course";
  const longText = description.length > 600;

  const videoTotal = playlist.length;
  const ring = 2 * Math.PI * 34;

  return (
    <div className="mx-auto max-w-7xl">
      <Link href="/learn/courses" className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground transition hover:text-foreground">
        <ArrowLeft className="size-4" />My learning
      </Link>

      {/* Hero: cover on the left, title + progress + CTA on the right */}
      <div className="mt-6 grid items-center gap-8 lg:grid-cols-[minmax(0,520px)_1fr]">
        <Link href={next ? `/learn/watch/${next.id}` : "#"} className="group relative block aspect-video overflow-hidden rounded-2xl bg-muted shadow-xl">
          <CourseCover id={id} title={c.title} label={c.category} src={c.thumbnailUrl || next?.thumbnailUrl} className="transition duration-300 group-hover:scale-[1.03]" />
          {c.level && (
            <span className="absolute top-3 right-3 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white capitalize backdrop-blur">{c.level}</span>
          )}
        </Link>

        <div className="min-w-0">
          <h1 className="font-display text-[22px] leading-snug font-extrabold sm:text-3xl lg:text-4xl lg:leading-tight">{c.title}</h1>
          <p className="mt-3 text-base text-muted-foreground">
            {[c.category, `${videoTotal} lesson${videoTotal === 1 ? "" : "s"}`, formatHours(totalSec), c.batchName && `Batch ${c.batchName}`].filter(Boolean).join(" · ")}
          </p>
          {c.subtitle && <p className="mt-3 max-w-2xl text-base">{c.subtitle}</p>}

          <div className="mt-6 flex items-center gap-5">
            <div className="relative size-20 shrink-0">
              <svg viewBox="0 0 80 80" className="size-20 -rotate-90">
                <circle cx="40" cy="40" r="34" fill="none" strokeWidth="6" className="stroke-muted" />
                <circle cx="40" cy="40" r="34" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-blue-500 transition-all"
                  strokeDasharray={ring} strokeDashoffset={ring * (1 - Math.min(100, c.progressPct) / 100)} />
              </svg>
              <span className="absolute inset-0 grid place-items-center text-sm font-bold tabular-nums">{c.progressPct}%</span>
            </div>
            <div>
              <p className="text-xl font-bold">{doneCount} of {videoTotal} lessons done</p>
              <p className="mt-0.5 text-sm text-muted-foreground">Lifetime access</p>
            </div>
          </div>

          {next ? (
            <Button size="lg" asChild className="mt-6 h-12 w-full rounded-full bg-white px-7 sm:w-auto text-base font-bold text-black hover:bg-white/90">
              <Link href={`/learn/watch/${next.id}`}><Play className="mr-1 size-4 fill-current" />{cta}</Link>
            </Button>
          ) : <p className="mt-6 text-sm text-muted-foreground">Lessons will appear here soon.</p>}
          {next && !finished && <p className="mt-3 truncate text-sm text-muted-foreground">Up next: <b className="text-foreground">{next.title}</b></p>}
          {mentors.length > 0 && (
            <p className="mt-3 text-sm text-muted-foreground">Mentors {mentors.map((m, i) => <React.Fragment key={m.id}>{i > 0 && ", "}<b className="text-foreground">{m.name}</b></React.Fragment>)}</p>
          )}
        </div>
      </div>

      {/* Certificate */}
      <section className="mt-8 flex items-start gap-4 rounded-2xl border p-4 sm:mt-10 sm:gap-5 sm:p-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted sm:size-14"><Award className="size-6" /></span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold">{finished ? "Certificate unlocked" : "Earn your certificate"}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Finish every video and task to unlock a certificate with your name and an ID anyone can verify.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="rounded-full border px-3 py-1 text-sm font-semibold tabular-nums">Videos {doneCount}/{videoTotal}</span>
            <span className="rounded-full border px-3 py-1 text-sm font-semibold tabular-nums">Tasks {c.approvedTasks}/{c.totalTasks}</span>
          </div>
        </div>
      </section>

      <div className="mt-10 space-y-10">
          <section>
            <h2 className="flex items-baseline gap-3 font-display text-2xl font-extrabold">Lessons <span className="text-sm font-semibold text-muted-foreground">{doneCount} of {videoTotal} done</span></h2>
            {playlist.length === 0 ? (
              <p className="mt-4 rounded-lg border p-5 text-sm text-muted-foreground">No lessons yet.</p>
            ) : (
              <ol className="mt-5 grid gap-x-5 gap-y-4 sm:grid-cols-2 sm:gap-y-8 lg:grid-cols-3 xl:grid-cols-4">
                {playlist.map((v, i) => {
                  const isNext = v.id === next?.id && !finished;
                  return (
                    <li key={v.id}>
                      <Link href={`/learn/watch/${v.id}`} className="group flex items-start gap-3 rounded-xl outline-offset-4 sm:block">
                        <div className={cn("relative aspect-video w-40 shrink-0 overflow-hidden rounded-xl bg-muted ring-2 sm:w-auto ring-transparent transition", isNext && "ring-white/80")}>
                          <CourseCover id={id} title={v.title} label={`Lesson ${i + 1}`} src={v.thumbnailUrl} className="transition duration-300 group-hover:scale-105 max-sm:[&>span]:hidden" />
                          <span className="absolute inset-0 grid place-items-center bg-black/30 opacity-0 transition group-hover:opacity-100">
                            <Play className="size-9 fill-white text-white drop-shadow" />
                          </span>
                          {v.durationSeconds > 0 && <span className="absolute right-1.5 bottom-1.5 rounded-md bg-black/80 px-1.5 py-0.5 text-xs font-bold sm:right-2 sm:bottom-2 sm:px-2 sm:text-sm text-white tabular-nums">{formatDuration(v.durationSeconds)}</span>}
                        </div>
                        <div className="flex min-w-0 gap-3 sm:mt-3">
                          <span className={cn("hidden size-9 shrink-0 place-items-center sm:grid rounded-full text-sm font-bold tabular-nums",
                            v.done ? "bg-emerald-500 text-white" : isNext ? "bg-white text-black" : "bg-muted text-muted-foreground")}>
                            {v.done ? <Check className="size-4" /> : i + 1}
                          </span>
                          <div className="min-w-0">
                            <span className="line-clamp-2 text-sm leading-snug font-bold sm:text-base group-hover:underline"><span className="sm:hidden">{i + 1}. </span>{v.title}</span>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                              {isNext && <span className="rounded-full bg-muted px-2.5 py-1 font-bold">Up next</span>}
                              {v.done && <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-500">Done</span>}
                              {v.taskCount > 0 && <span className="rounded-full bg-muted px-2.5 py-1 font-bold">{v.approvedCount}/{v.taskCount} Task{v.taskCount === 1 ? "" : "s"}</span>}
                            </div>
                          </div>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {whatYouLearn.length > 0 && (
            <section className="rounded-lg border p-6">
              <h2 className="font-display text-xl font-extrabold">What you'll learn</h2>
              <ul className="mt-4 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
                {whatYouLearn.map((w) => <li key={w} className="flex gap-3"><Check className="mt-0.5 size-4 shrink-0" />{w}</li>)}
              </ul>
            </section>
          )}

          {description && (
            <section>
              <h2 className="font-display text-xl font-extrabold">Description</h2>
              <div className={cn("relative mt-3", longText && !more && "max-h-56 overflow-hidden")}>
                <Markdown>{description}</Markdown>
                {longText && !more && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background" />}
              </div>
              {longText && <button type="button" onClick={() => setMore(!more)} className={cn("mt-2 text-sm font-bold", accent.text)}>{more ? "Show less" : "Show more"}</button>}
            </section>
          )}

          {mentors.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-extrabold">{mentors.length === 1 ? "Mentor" : "Mentors"}</h2>
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                {mentors.map((m) => (
                  <div key={m.id} className="flex items-center gap-4">
                    <Avatar src={m.avatarUrl} name={m.name} className="size-16 text-lg" />
                    <span className="min-w-0">
                      <b className={cn("block underline-offset-2", accent.text)}>{m.name}</b>
                      <span className="block truncate text-sm text-muted-foreground">{m.email}</span>
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
      </div>
    </div>
  );
}
