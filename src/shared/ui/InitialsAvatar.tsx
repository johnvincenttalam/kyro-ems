import { cn } from "@/shared/lib/utils";

interface InitialsAvatarProps {
  initials: string;
  hue: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = {
  sm: "h-8 w-8 text-[11px]",
  md: "h-10 w-10 text-xs",
  lg: "h-14 w-14 text-base",
};

/**
 * Deterministic coloured initials chip for an employee.
 *
 * Only the HUE is set inline; both lightnesses live in CSS (`.avatar-chip`) so
 * the chip can invert with the theme. It used to bake the light-mode values into
 * the style attribute, which meant a 92%-lightness pastel disc kept glowing on
 * the near-black dark card — and at the old text lightness the yellow-green
 * hues measured 4.0:1, under AA.
 */
export function InitialsAvatar({
  initials,
  hue,
  size = "md",
  className,
}: InitialsAvatarProps) {
  return (
    <span
      className={cn(
        "avatar-chip grid shrink-0 place-items-center rounded-full font-semibold",
        sizes[size],
        className,
      )}
      style={{ ["--av-h" as string]: String(hue) }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
