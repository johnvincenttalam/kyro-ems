import { Avatar, AvatarFallback } from "@/shared/ui/avatar";
import { cn, initials } from "@/shared/lib/utils";

/** Minimal shape AvatarStack needs — any entity with an id + name satisfies it. */
interface AvatarStackPerson {
  id: string;
  name: string;
}

interface AvatarStackProps {
  students: AvatarStackPerson[];
  max?: number;
  size?: "sm" | "md";
}

const tints = [
  "bg-indigo-100 text-indigo-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-rose-100 text-rose-700",
  "bg-sky-100 text-sky-700",
  "bg-violet-100 text-violet-700",
  "bg-teal-100 text-teal-700",
  "bg-fuchsia-100 text-fuchsia-700",
];

function tint(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 997;
  return tints[h % tints.length];
}

export function AvatarStack({ students, max = 6, size = "md" }: AvatarStackProps) {
  const shown = students.slice(0, max);
  const rest = students.length - shown.length;
  const dim = size === "sm" ? "h-7 w-7 text-[10px]" : "h-8 w-8 text-[11px]";
  const overlap = size === "sm" ? "-ml-2" : "-ml-2.5";

  return (
    <div className="flex items-center">
      <div className="flex">
        {shown.map((s, i) => (
          <Avatar
            key={s.id}
            className={cn(
              dim,
              i !== 0 && overlap,
              "ring-2 ring-card",
            )}
            style={{ zIndex: shown.length - i }}
          >
            <AvatarFallback className={cn("font-semibold", dim, tint(s.name))}>
              {initials(s.name)}
            </AvatarFallback>
          </Avatar>
        ))}
      </div>
      {rest > 0 ? (
        <span
          className={cn(
            "ml-2 inline-flex items-center rounded-full bg-muted px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground",
          )}
        >
          +{rest}
        </span>
      ) : null}
    </div>
  );
}
