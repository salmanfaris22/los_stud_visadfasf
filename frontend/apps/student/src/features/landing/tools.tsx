import { MessageSquare, Palette, Sparkles, type LucideIcon } from "lucide-react";
import { TOOL_LOGOS } from "./tool-logos";

/** An AI tool taught in the courses. `logo` is a key of TOOL_LOGOS (real brand mark); others use the generic `icon`. */
export type Tool = { name: string; job: string; tint: string; logo?: keyof typeof TOOL_LOGOS; icon?: LucideIcon };

/** The AI tools shown across the website (hero ring, marquee, pipeline). Edit here to change them everywhere. */
export const TOOLS: Tool[] = [
  { name: "Claude", job: "Scripts & ideas", logo: "claude", tint: "#d97757" },
  { name: "ChatGPT", job: "Hooks & captions", icon: MessageSquare, tint: "#10a37f" },
  { name: "ElevenLabs", job: "AI voiceovers", logo: "elevenlabs", tint: "#000000" },
  { name: "Gemini", job: "Images & research", logo: "gemini", tint: "#8e75b2" },
  { name: "Perplexity", job: "Trend research", logo: "perplexity", tint: "#1fb8cd" },
  { name: "Canva", job: "Thumbnails & posts", icon: Palette, tint: "#00c4cc" },
  { name: "n8n", job: "Auto-posting", logo: "n8n", tint: "#ea4b71" },
  { name: "Notion", job: "Content calendar", logo: "notion", tint: "#000000" },
];

export const toolByName = (name: string) => TOOLS.find((t) => t.name === name);

/** The tool's logo (from Simple Icons) in its brand colour, or the generic icon. */
export function ToolMark({ t, className }: { t: Tool; className?: string }) {
  if (t.logo) {
    return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d={TOOL_LOGOS[t.logo]} /></svg>;
  }
  const Icon = t.icon ?? Sparkles;
  return <Icon className={className} aria-hidden />;
}

/** A white rounded tile with the tool's coloured logo. */
export function ToolTile({ t, className, iconClassName }: { t: Tool; className?: string; iconClassName?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl bg-white shadow-[0_0_0_1px_rgb(15_30_70/0.08),0_4px_10px_-4px_rgb(15_30_70/0.25)] ${className ?? "size-10"}`} style={{ color: t.tint }}>
      <ToolMark t={t} className={iconClassName ?? "size-5"} />
    </span>
  );
}
