"use client";
import * as React from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronDown, Download, ExternalLink, FileQuestion, FileText, Info, Link2, Maximize, MessagesSquare, Play, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { Badge, Button, Card, EmptyState, LineBadge, Markdown, Skeleton, Tabs, TabsContent, TabsList, TabsTrigger, VideoPlayer, cn, formatDuration, lineColor } from "@lms/ui";
import { PortalService, useRpcQuery, type MyTask, type PlaylistItem, type VideoResource } from "@lms/api-client";
import { imageUrl } from "@lms/api-client/image";

import { TaskPanel } from "@/features/learn/task-panel";
import { VideoQA } from "@/features/learn/video-qa";

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

/** YouTube only takes speed changes through its iframe API, which needs enablejsapi=1. */
function withJsApi(url: string, provider: string) {
  if (provider !== "youtube" || !url || url.includes("enablejsapi")) return url;
  return url + (url.includes("?") ? "&" : "?") + "enablejsapi=1";
}

/** Like / dislike, kept on this device until the API stores reactions. */
function useReaction(videoId: string) {
  const key = `lms:reaction:${videoId}`;
  const [value, setValue] = React.useState<"" | "up" | "down">("");
  React.useEffect(() => setValue((localStorage.getItem(key) as "up" | "down" | null) ?? ""), [key]);
  const toggle = (v: "up" | "down") => {
    const next = value === v ? "" : v;
    setValue(next);
    if (next) localStorage.setItem(key, next);
    else localStorage.removeItem(key);
  };
  return [value, toggle] as const;
}

const pill = "inline-flex h-11 items-center justify-center gap-2 rounded-full bg-muted px-4 text-sm font-bold transition hover:bg-muted/70 disabled:pointer-events-none disabled:opacity-40";

function Watch() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const stage = React.useRef<HTMLDivElement>(null);
  const [speed, setSpeed] = React.useState(1);
  const [reaction, react] = useReaction(id);
  const q = useRpcQuery(PortalService.method.getWatchPage, { videoId: id });

  if (q.isLoading) return <div className="grid gap-6 xl:grid-cols-[1fr_400px]"><Skeleton className="aspect-video" /><Skeleton className="h-96" /></div>;
  const page = q.data?.page;
  if (!page?.video) return <EmptyState title="Video not available" description="You may not be enrolled in this course." />;
  const { video: v, playlist, tasks, quizzes } = page;
  const stop = playlist.findIndex((p) => p.id === v.id) + 1;
  const doneCount = playlist.filter((p) => p.done).length;
  const isYouTube = v.provider === "youtube";

  const changeSpeed = (s: number) => {
    setSpeed(s);
    stage.current?.querySelector("iframe")?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "setPlaybackRate", args: [s] }), "*");
  };
  const fullScreen = () => {
    const box = stage.current?.firstElementChild as HTMLElement | null;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box?.requestFullscreen?.();
  };

  return (
    <div className="mx-auto grid max-w-[1700px] grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px] xl:grid-rows-[auto_1fr]">
      <div className="min-w-0 xl:col-start-1">
        <div ref={stage} className="overflow-hidden rounded-2xl bg-black shadow-xl">
          <VideoPlayer embedUrl={withJsApi(v.embedUrl, v.provider)} title={v.title} className="rounded-2xl" />
        </div>

        <h1 className="mt-4 font-display text-xl sm:mt-5 sm:text-2xl leading-tight font-extrabold lg:text-3xl">{v.title}</h1>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <Link href={`/learn/courses/${page.courseId}`} className="group flex min-w-0 flex-1 basis-56 items-center gap-3">
            <LineBadge id={page.courseId} name={page.courseTitle} />
            <span className="min-w-0">
              <span className="block truncate text-base font-bold group-hover:underline">{page.courseTitle}</span>
              <span className="block text-sm text-muted-foreground">{stop > 0 ? `Lesson ${stop} of ${playlist.length}` : "Lesson"}</span>
            </span>
          </Link>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="inline-flex h-11 items-center overflow-hidden rounded-full bg-muted">
              <button type="button" onClick={() => react("up")} aria-pressed={reaction === "up"} className="inline-flex h-full items-center gap-2 px-4 text-sm font-bold transition hover:bg-foreground/10">
                <ThumbsUp className={cn("size-4", reaction === "up" && "fill-current")} />Like
              </button>
              <span className="h-6 w-px bg-foreground/15" />
              <button type="button" onClick={() => react("down")} aria-pressed={reaction === "down"} aria-label="Dislike" className="inline-flex h-full items-center px-4 transition hover:bg-foreground/10">
                <ThumbsDown className={cn("size-4", reaction === "down" && "fill-current")} />
              </button>
            </div>

            {isYouTube && (
              <label className={cn(pill, "relative pr-9")}>
                <span className="sr-only">Playback speed</span>
                {speed}×
                <ChevronDown className="pointer-events-none absolute right-3 size-4 text-muted-foreground" />
                <select value={speed} onChange={(e) => changeSpeed(Number(e.target.value))} className="absolute inset-0 cursor-pointer opacity-0">
                  {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
                </select>
              </label>
            )}

            <button type="button" onClick={fullScreen} className={pill} aria-label="Full screen"><Maximize className="size-4" /><span className="hidden sm:inline">Full screen</span></button>

            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">

            {page.prevId
              ? <Link href={`/learn/watch/${page.prevId}`} className={pill}><ArrowLeft className="size-4" />Prev</Link>
              : <button type="button" disabled className={pill}><ArrowLeft className="size-4" />Prev</button>}
            {page.nextId
              ? <Link href={`/learn/watch/${page.nextId}`} className={pill}>Next<ArrowRight className="size-4" /></Link>
              : <button type="button" disabled className={pill}>Next<ArrowRight className="size-4" /></button>}
            </div>
          </div>
        </div>

        {tasks.length > 0 && (
          <section className="mt-6 rounded-2xl bg-muted/60 p-4 sm:p-5">
            <h2 className="text-sm font-bold tracking-[0.12em] uppercase">Your task{tasks.length > 1 ? "s" : ""}</h2>
            <div className="mt-3 divide-y divide-foreground/10">
              {tasks.map((t) => <TaskLine key={t.id} t={t} />)}
            </div>
          </section>
        )}

        {v.resources.length > 0 && (
          <section className="mt-4 rounded-2xl bg-muted/60 p-4 sm:p-5">
            <h2 className="text-sm font-bold tracking-[0.12em] uppercase">Resources <span className="ml-1 text-muted-foreground tabular-nums">{v.resources.length}</span></h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {v.resources.map((r, i) => <ResourceLink key={i} r={r} />)}
            </ul>
          </section>
        )}
      </div>

      <div className="min-w-0 xl:col-start-1 xl:row-start-2">
        <Tabs defaultValue={params.get("tab") ?? "qa"}>
          <TabsList>
            <TabsTrigger value="qa"><MessagesSquare /> Q&A</TabsTrigger>
            {quizzes.length > 0 && <TabsTrigger value="quizzes"><FileQuestion /> Quizzes</TabsTrigger>}
            <TabsTrigger value="about"><Info /> About</TabsTrigger>
          </TabsList>
          <TabsContent value="qa"><VideoQA videoId={v.id} /></TabsContent>
          <TabsContent value="quizzes">
            <div className="grid gap-3 sm:grid-cols-2">
              {quizzes.map((z) => (
                <Card key={z.id} className="p-5">
                  <div className="flex items-center gap-2 font-semibold"><FileQuestion className="size-4 text-info" />{z.title}</div>
                  <p className="mt-1 text-xs text-muted-foreground">{z.questionCount} questions · pass {z.passPct}%{z.timeLimitMinutes ? ` · ${z.timeLimitMinutes} min` : ""}{z.maxAttempts ? ` · ${z.attemptsUsed}/${z.maxAttempts} attempts` : ""}</p>
                  {z.attemptsUsed > 0 && <p className="mt-2 text-sm">Best: <b>{z.bestScore}/{z.bestMax}</b> {z.passed ? <Badge variant="success">Passed</Badge> : <Badge variant="warning">Not passed</Badge>}</p>}
                  {z.canStart ? <Button size="sm" className="mt-3" asChild><Link href={`/learn/quiz/${z.id}`}>{z.attemptsUsed ? "Try again" : "Start quiz"}</Link></Button> : <Button size="sm" className="mt-3" disabled>No attempts left</Button>}
                </Card>
              ))}
            </div>
          </TabsContent>
          <TabsContent value="about">{v.description ? <Markdown>{v.description}</Markdown> : <p className="text-sm text-muted-foreground">No description.</p>}</TabsContent>
        </Tabs>
      </div>


      <aside className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:sticky xl:top-20 xl:h-fit xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto">
        <div className="overflow-hidden rounded-2xl border bg-card">
          <div className="border-b px-5 py-4">
            <h2 className="truncate text-xl font-bold">{page.courseTitle}</h2>
            <p className="mt-1 text-sm text-muted-foreground tabular-nums">{doneCount} of {playlist.length} done · {stop}/{playlist.length}</p>
          </div>
          <ol className="py-1">
            {playlist.map((p, i) => <LessonRow key={p.id} p={p} n={i + 1} current={p.id === v.id} courseId={page.courseId} />)}
          </ol>
        </div>
      </aside>
    </div>
  );
}

/** Where a resource lives, for the second line: the site name for links, "File" for uploads. */
function resourceSource(r: VideoResource) {
  if (r.kind === "file") return "File";
  try {
    return new URL(r.url).hostname.replace(/^www\./, "");
  } catch {
    return "Link";
  }
}

/** Our own uploads download; outside links open in a new tab. */
function resourceHref(r: VideoResource) {
  if (r.kind === "file" && r.url.startsWith("/api/v1/files/")) return `${r.url}${r.url.includes("?") ? "&" : "?"}download=1`;
  return r.url;
}

function ResourceLink({ r }: { r: VideoResource }) {
  const file = r.kind === "file";
  return (
    <li>
      <a href={resourceHref(r)} target="_blank" rel="noopener noreferrer"
        className="group flex items-center gap-3 rounded-xl bg-background/60 p-3 transition hover:bg-background">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted">{file ? <FileText className="size-5" /> : <Link2 className="size-5" />}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold group-hover:underline">{r.title}</span>
          <span className="block truncate text-sm text-muted-foreground">{resourceSource(r)}</span>
        </span>
        {file ? <Download className="size-4 shrink-0 text-muted-foreground" /> : <ExternalLink className="size-4 shrink-0 text-muted-foreground" />}
      </a>
    </li>
  );
}

/** One task under the video: title + a button that opens the submit form. */
function TaskLine({ t }: { t: MyTask }) {
  const [open, setOpen] = React.useState(false);
  const approved = t.status === "approved";
  const label = approved ? "Completed" : t.status === "pending" ? "In review" : open ? "Close" : "Mark as complete";
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <p className="min-w-0 flex-1 text-base sm:text-lg">{t.title}</p>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
          className={cn("inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-full px-5 sm:w-auto text-sm font-bold transition",
            approved ? "bg-emerald-500/15 text-emerald-500" : "bg-white text-black hover:bg-white/90")}>
          {open && !approved && t.status !== "pending" ? <X className="size-4" /> : <Check className="size-4" />}{label}
        </button>
      </div>
      {open && <div className="mt-4 rounded-xl border bg-background/60 p-3 sm:p-4"><TaskPanel taskId={t.id} inline /></div>}
    </div>
  );
}

function LessonRow({ p, n, current, courseId }: { p: PlaylistItem; n: number; current: boolean; courseId: string }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <li>
      <Link href={`/learn/watch/${p.id}`} aria-current={current ? "true" : undefined}
        className={cn("flex items-center gap-3 px-3 py-2.5 transition sm:px-4", current ? "bg-muted" : "hover:bg-muted/50")}>
        <span className="grid w-5 shrink-0 place-items-center text-sm text-muted-foreground tabular-nums">
          {current ? <Play className="size-3 fill-foreground text-foreground" /> : p.done ? <Check className="size-4 text-emerald-500" /> : n}
        </span>
        <span className="relative aspect-video w-32 shrink-0 sm:w-36 overflow-hidden rounded-lg bg-muted">
          {p.thumbnailUrl && !failed
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={imageUrl(p.thumbnailUrl, 320)} onError={() => setFailed(true)} loading="lazy" decoding="async" alt="" className="size-full object-cover" />
            : <span className="block size-full" style={{ background: `linear-gradient(135deg, ${lineColor(courseId)}, color-mix(in oklab, ${lineColor(courseId)} 40%, #0b0d14))` }} />}
          {p.durationSeconds > 0 && <span className="absolute right-1.5 bottom-1.5 rounded bg-black/80 px-1.5 text-xs font-bold text-white tabular-nums">{formatDuration(p.durationSeconds)}</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("line-clamp-2 text-[15px] leading-snug", current ? "font-bold" : "font-semibold")}>{p.title}</span>
          <span className="mt-1 block text-sm text-muted-foreground">
            {p.done ? "Done" : p.taskCount > 0 ? `${p.approvedCount}/${p.taskCount} task${p.taskCount === 1 ? "" : "s"}` : "No tasks"}
          </span>
        </span>
      </Link>
    </li>
  );
}

export default function WatchPage() {
  return <React.Suspense><Watch /></React.Suspense>;
}
