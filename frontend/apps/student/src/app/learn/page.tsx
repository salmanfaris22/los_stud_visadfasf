"use client";
import * as React from "react";
import { BookOpen } from "lucide-react";
import { PortalService, SiteService, useRpcQuery } from "@lms/api-client";
import { EmptyState, Skeleton, asDate, cn } from "@lms/ui";

import { CourseCard, LockedCourseCard } from "@/features/learn/course-card";

/** A course counts as free when its price label says so (or is zero). */
const isFree = (label?: string) => !!label && /^(free|0|₹\s*0|\$\s*0)$/i.test(label.trim());

/** Home: every course. Enrolled ones show progress; the rest show only the thumbnail with a lock. */
export default function LearnHome() {
  const mine = useRpcQuery(PortalService.method.listMyCourses, {});
  const catalog = useRpcQuery(SiteService.method.listPublicCourses, { limit: 200 });

  const owned = [...(mine.data?.items ?? [])].sort((a, b) => +asDate(b.enrolledAt) - +asDate(a.enrolledAt));
  const ownedIds = new Set(owned.map((c) => c.courseId));
  const all = catalog.data?.items ?? [];
  const locked = all.filter((c) => !ownedIds.has(c.id));
  const priceOf = new Map(all.map((c) => [c.id, c.priceLabel]));

  // Filter chips: All, Free (when any course is free), then each category.
  const [filter, setFilter] = React.useState("all");
  const categories = [...new Set([...owned.map((c) => c.category), ...locked.map((c) => c.category)].filter(Boolean))].sort();
  const hasFree = [...priceOf.values()].some(isFree);
  const chips = [{ id: "all", label: "All" }, ...(hasFree ? [{ id: "free", label: "Free" }] : []), ...categories.map((c) => ({ id: `cat:${c}`, label: c }))];
  const match = (category: string, price?: string) =>
    filter === "all" || (filter === "free" ? isFree(price) : filter === `cat:${category}`);
  const shownOwned = owned.filter((c) => match(c.category, priceOf.get(c.courseId)));
  const shownLocked = locked.filter((c) => match(c.category, c.priceLabel));

  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="mb-5 font-display text-[26px] leading-tight font-extrabold sm:text-[32px]">All courses</h1>
      {chips.length > 1 && (
        <div role="tablist" aria-label="Filter courses" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {chips.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={filter === c.id} onClick={() => setFilter(c.id)}
              className={cn("h-10 shrink-0 rounded-lg px-4 text-[15px] font-semibold whitespace-nowrap transition",
                filter === c.id ? "bg-white text-black" : "bg-muted text-foreground hover:bg-muted/70")}>
              {c.label}
            </button>
          ))}
        </div>
      )}
      {mine.isLoading || catalog.isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="aspect-video rounded-2xl" />)}</div>
      ) : owned.length + locked.length === 0 ? (
        <EmptyState icon={<BookOpen />} title="No courses yet" description="Courses will show up here." />
      ) : shownOwned.length + shownLocked.length === 0 ? (
        <EmptyState icon={<BookOpen />} title="No courses here" description="Try another filter." />
      ) : (
        <div className="grid items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shownOwned.map((c) => <CourseCard key={c.enrollmentId} c={c} />)}
          {shownLocked.map((c) => <LockedCourseCard key={c.id} c={c} />)}
        </div>
      )}
    </div>
  );
}
