import { Hero } from "@/features/landing/hero";
import { CTA, CoursesShowcase, FAQ, Features, HowItWorks, Stats, Testimonials } from "@/features/landing/sections";
import { MakeShowcase, Pipeline, ToolMarquee, Tracks } from "@/features/landing/creative";
import { getCourses, getSite } from "@/lib/server-api";

export const revalidate = 60;

export default async function HomePage() {
  const [site, courses] = await Promise.all([getSite(), getCourses({ limit: 6 })]);
  const b = site.blocks;
  return (
    <>
      <Hero data={b.hero} />
      <Stats data={b.stats} />
      <ToolMarquee />
      <Tracks />
      <Features data={b.features} />
      <CoursesShowcase courses={courses} />
      <Pipeline />
      <MakeShowcase />
      <HowItWorks data={b.how} />
      <Testimonials data={b.testimonials} />
      <FAQ data={b.faqs} />
      <CTA data={b.cta} />
    </>
  );
}
