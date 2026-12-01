import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, MessageCircle, Search } from "lucide-react";
import { EmptyState, cn } from "@lms/ui";
import { CourseCard, FeaturedCourse } from "@/features/landing/sections";
import { getCategories, getCourses } from "@/lib/server-api";

export const metadata: Metadata = { title: "Courses", description: "Browse all courses: video lessons with mentor-reviewed tasks." };

const chip = "inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition";

export default async function CatalogPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const { q, category } = await searchParams;
  const [courses, categories] = await Promise.all([getCourses({ q, category, limit: 100 }), getCategories()]);
  // With no search or filter, the first course is shown big on top.
  const filtering = !!(q || category);
  const featured = !filtering ? courses[0] : undefined;
  const rest = featured ? courses.slice(1) : courses;
  const link = (cat?: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (cat) p.set("category", cat);
    const qs = p.toString();
    return qs ? `/courses?${qs}` : "/courses";
  };

  return (
    <div className="relative isolate overflow-hidden">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(55%_55%_at_50%_0%,rgb(214_228_255/0.85),transparent_72%)] dark:bg-[radial-gradient(55%_55%_at_50%_0%,rgb(91_140_255/0.16),transparent_72%)]" />

      <div className="mx-auto max-w-7xl px-4 pt-32 pb-24 sm:px-6 sm:pt-40">
        {/* Header */}
        <div className="mx-auto max-w-3xl text-center">
          <span className="site-glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] font-semibold">
            <span className="size-2 rounded-full bg-[var(--site-violet)]" />
            {courses.length} {courses.length === 1 ? "course" : "courses"}{filtering ? " found" : " · new batches every month"}
          </span>
          <h1 className="site-serif mt-6 text-[48px] leading-[0.98] sm:text-[72px] lg:text-[84px]">
            Explore our <span className="italic text-[var(--site-blue-brand)] dark:text-[var(--site-violet)]">courses</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-[17px] leading-8 text-muted-foreground sm:text-lg">
            Short video lessons, a hands-on task after each one, and mentors who review your work.
          </p>

          <form className="site-glass mx-auto mt-8 flex max-w-xl items-center gap-2 rounded-full p-1.5 pl-5" action="/courses" role="search">
            <Search className="size-5 shrink-0 text-muted-foreground" />
            <label htmlFor="course-search" className="sr-only">Search courses</label>
            <input id="course-search" name="q" defaultValue={q} placeholder="Search courses, tools, topics…"
              className="h-11 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
            {category && <input type="hidden" name="category" value={category} />}
            <button type="submit" className="site-btn site-btn-sm site-btn-brand">Search</button>
          </form>

          {categories.length > 0 && (
            <nav aria-label="Categories" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
              <Link href={link()} aria-current={!category ? "page" : undefined}
                className={cn(chip, "shrink-0", !category ? "bg-[var(--site-blue-brand)] text-white" : "site-glass hover:text-[var(--site-violet)]")}>All courses</Link>
              {categories.map((c) => (
                <Link key={c} href={link(c)} aria-current={category === c ? "page" : undefined}
                  className={cn(chip, "shrink-0", category === c ? "bg-[var(--site-blue-brand)] text-white" : "site-glass hover:text-[var(--site-violet)]")}>{c}</Link>
              ))}
            </nav>
          )}
          {q && (
            <p className="mt-5 text-sm text-muted-foreground">
              Results for <b className="text-foreground">“{q}”</b> · <Link href={link(category)} className="font-semibold text-[var(--site-violet)] hover:underline">Clear search</Link>
            </p>
          )}
        </div>

        {/* Courses */}
        <div className="mt-14">
          {courses.length === 0 ? (
            <EmptyState icon={<BookOpen />} title="No courses found" description="Try another search or category." />
          ) : (
            <div className="grid gap-6">
              {featured && <FeaturedCourse c={featured} />}
              {rest.length > 0 && (
                <>
                  {featured && <h2 className="mt-8 text-[22px] font-bold tracking-tight">All courses</h2>}
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{rest.map((c) => <CourseCard key={c.id} c={c} />)}</div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Help band */}
        <section className="relative mt-20 overflow-hidden rounded-[32px] bg-[var(--site-blue-brand)] px-6 py-12 text-white sm:px-12 sm:py-14">
          <div aria-hidden className="absolute -top-24 -right-16 size-72 rounded-full bg-white/10 blur-2xl" />
          <div aria-hidden className="absolute -bottom-28 left-1/3 size-72 rounded-full bg-[#5b8cff]/30 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <h2 className="site-serif text-[34px] leading-tight sm:text-[44px]">Not sure where to <span className="italic">start?</span></h2>
              <p className="mt-2 text-[16px] leading-7 text-white/75">Tell us what you want to build. We’ll suggest the right course and batch.</p>
            </div>
            <Link href="/contact" className="site-btn site-btn-md shrink-0 bg-white text-[#0d1b3d] hover:bg-white/90">
              <MessageCircle />Talk to us<ArrowRight />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
