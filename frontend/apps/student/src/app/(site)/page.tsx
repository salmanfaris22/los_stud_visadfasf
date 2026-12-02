import { Hero } from "@/features/landing/hero";
import { CTA, FAQ, Features, HowItWorks, Stats } from "@/features/landing/sections";
import { LearningProcess, ToolMarquee, Tracks } from "@/features/landing/creative";
import { Reels } from "@/features/landing/reels";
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
      <Tracks courses={courses} />
      <Features data={b.features} />
      <LearningProcess />
      <Reels />
      <HowItWorks data={b.how} />
      <FAQ data={b.faqs} />
      <CTA data={b.cta} />
    </>
  );
}
