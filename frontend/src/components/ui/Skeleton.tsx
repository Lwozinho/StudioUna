import { classMerge } from "../../utils/class-merge";
import { Card } from "./Card";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={classMerge(
        "animate-pulse rounded-lg bg-studio-border/60",
        className,
      )}
    />
  );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Carregando conteúdo">
      {Array.from({ length: count }).map((_, index) => (
        <Card key={index} className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-3.5 w-40" />
        </Card>
      ))}
    </div>
  );
}
