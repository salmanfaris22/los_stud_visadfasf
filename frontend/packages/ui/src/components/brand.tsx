import { cn } from "../lib/utils";

/** MS Ai School brand blue, taken from the logo. */
export const BRAND_BLUE = "#12367c";

/** The white "MS" letters of the logo, traced from the original artwork. */
const MS_MARK_VIEWBOX = "10.2 10 487.7 296.1";
const MS_MARK_PATH =
  "M 373 11.502 C 346.969 16.765, 325.845 32.354, 314.726 54.507 C 311.065 61.801, 307.260 75.186, 305.915 85.500 C 304.543 96.017, 305.219 110.980, 307.449 119.500 C 311.503 134.984, 323.298 152.445, 336.857 163.033 C 346.689 170.710, 355.352 175.231, 366.537 178.523 C 374.412 180.840, 378.353 181.282, 399 182.168 C 421.141 183.119, 422.818 183.327, 428 185.778 C 435.034 189.104, 443.498 197.091, 446.780 203.498 C 448.703 207.254, 449.450 210.493, 449.777 216.500 C 450.703 233.479, 443.173 246.471, 428.312 253.534 L 423.124 256 357.062 256 L 291 256 291 133.500 C 291 66.125, 290.657 11, 290.238 11 C 289.819 11, 271.962 28.887, 250.555 50.750 C 229.148 72.613, 199.116 103.161, 183.817 118.636 L 156 146.771 155.997 161.136 C 155.996 169.036, 155.697 183.999, 155.334 194.388 C 154.870 207.679, 154.992 213.160, 155.748 212.888 C 156.339 212.674, 175.985 193.668, 199.405 170.652 L 241.989 128.803 242.245 217.152 L 242.500 305.500 335 305.500 L 427.500 305.500 435.986 303.238 C 450.101 299.477, 459.943 293.938, 470.576 283.773 C 488.776 266.374, 496.558 248.637, 497.690 221.977 C 498.144 211.259, 497.911 206.902, 496.564 200.977 C 492.574 183.425, 485.039 170.080, 472.184 157.798 C 459.987 146.145, 446.399 138.992, 429.615 135.388 C 425.372 134.477, 413.621 133.564, 400.500 133.126 C 381.297 132.485, 377.909 132.126, 373.851 130.297 C 360.565 124.310, 351.803 106.288, 354.067 89.605 C 355.636 78.042, 363.353 67.430, 373.993 62.205 L 379.500 59.500 413 58.962 C 448.413 58.394, 448.592 58.371, 458.597 53.166 C 472.313 46.030, 483.846 29.926, 486.465 14.250 L 487.176 10 433.338 10.094 C 393.148 10.164, 377.852 10.521, 373 11.502 M 10.223 138.750 L 10.505 266.500 12.672 272.172 C 19.832 290.914, 34.726 302.846, 54.250 305.481 L 59 306.123 59 217.978 C 59 165.629, 59.369 129.969, 59.907 130.167 C 60.407 130.350, 79.869 149.141, 103.157 171.926 L 145.500 213.351 145.750 202.426 C 145.888 196.416, 145.663 181.323, 145.250 168.885 L 144.500 146.270 78.136 78.635 C 41.636 41.436, 11.361 11, 10.857 11 C 10.307 11, 10.054 61.904, 10.223 138.750";

/** Just the white "MS" letters, sized by the parent (use on a blue background). */
export function MsLetters({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox={MS_MARK_VIEWBOX} className={cn("h-full w-auto", className)}>
      <path fill="currentColor" d={MS_MARK_PATH} />
    </svg>
  );
}

/**
 * Brand mark: the "MS" letters on their own, no tile. They take the text colour
 * (white on dark pages, near-black on light ones). The favicon keeps the blue tile.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox={MS_MARK_VIEWBOX} className={cn("h-6 w-auto shrink-0 text-foreground", className)}>
      <path fill="currentColor" d={MS_MARK_PATH} />
    </svg>
  );
}

/**
 * Full logo lockup: the "MS" letters with "Ai school" spaced out underneath, like the brand artwork.
 * Takes the text colour, so it works on light and dark backgrounds.
 */
export function BrandLockup({ className }: { className?: string }) {
  return (
    <span role="img" aria-label="MS Ai school" className={cn("inline-flex shrink-0 flex-col items-center text-foreground", className)}>
      <MsLetters className="h-[26px] w-[43px]" />
      <span aria-hidden className="mt-[4px] pl-[0.42em] text-[11px] leading-none font-normal tracking-[0.42em] whitespace-nowrap">Ai school</span>
    </span>
  );
}

/** App icon (neon sound-wave bars) as a small rounded tile. Served from each app's /logo-mark.png. */
export function LogoIcon({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/logo-mark.png" alt="" aria-hidden className={cn("size-8 shrink-0 rounded-[10px] bg-black object-cover", className)} />
  );
}
