import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const COLORS: Record<string, string> = {
  EE: "border-green-600 text-green-600 dark:border-green-400 dark:text-green-400",
  ME: "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400",
  AE: "border-yellow-600 text-yellow-600 dark:border-yellow-400 dark:text-yellow-400",
  BE: "border-red-600 text-red-600 dark:border-red-400 dark:text-red-400",
};

export function CompetencyBadge({ level }: { level: string | null }) {
  if (!level) {
    return (
      <Badge variant="outline" className="text-muted-foreground">
        &mdash;
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className={cn(COLORS[level])}>
      {level}
    </Badge>
  );
}
