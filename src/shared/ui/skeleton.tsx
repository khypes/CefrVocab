import { cn } from "@/shared/lib/cn";
import { IosCard } from "./ios-card";

export function IosSkeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-pulse rounded-xl bg-neutral-400/20 dark:bg-neutral-500/25", className)}
    />
  );
}

export function CardSkeleton() {
  return (
    <IosCard className="space-y-3">
      <IosSkeleton className="h-5 w-1/2" />
      <IosSkeleton className="h-4 w-4/5" />
      <IosSkeleton className="h-11 w-full rounded-2xl" />
    </IosCard>
  );
}

export function ScreenSkeleton() {
  return (
    <div className="space-y-4" aria-label="Yuklanmoqda">
      <CardSkeleton />
      <div className="grid grid-cols-2 gap-3">
        <IosCard className="space-y-2">
          <IosSkeleton className="h-3 w-1/2" />
          <IosSkeleton className="h-7 w-2/3" />
        </IosCard>
        <IosCard className="space-y-2">
          <IosSkeleton className="h-3 w-1/2" />
          <IosSkeleton className="h-7 w-2/3" />
        </IosCard>
      </div>
      <CardSkeleton />
    </div>
  );
}
