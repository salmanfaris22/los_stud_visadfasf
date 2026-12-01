import { ArrowRight } from "lucide-react";

/**
 * Phones only (below md): turn a grid into a swipeable row, one card plus a peek of the next.
 * Put SWIPE_ROW on the grid and SWIPE_ITEM on each card; tablets and desktops keep the grid.
 */
export const SWIPE_ROW =
  "max-md:-mx-4 max-md:flex max-md:snap-x max-md:snap-mandatory max-md:scroll-px-4 max-md:overflow-x-auto max-md:px-4 max-md:pb-4 max-md:[scrollbar-width:none]";
export const SWIPE_ITEM = "max-md:w-[84%] max-md:shrink-0 max-md:snap-start";

/** Small "Swipe" hint shown above a swipeable row on phones. */
export function SwipeHint() {
  return (
    <p aria-hidden className="mt-8 -mb-6 flex items-center justify-end gap-1.5 text-[12px] font-semibold text-muted-foreground md:hidden">
      Swipe<ArrowRight className="size-3.5" />
    </p>
  );
}
