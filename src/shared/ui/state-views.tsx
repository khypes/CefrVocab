import type { ReactNode } from "react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { IosCard } from "./ios-card";
import { IosButton } from "./ios-button";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <IosCard className="flex flex-col items-center px-6 py-8 text-center">
      <div
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
        style={{ backgroundColor: "var(--bg-primary)", color: "var(--accent)" }}
      >
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1.5 max-w-xs text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        {description}
      </p>
      {action ? <div className="mt-4 w-full max-w-xs">{action}</div> : null}
    </IosCard>
  );
}

export interface ErrorStateProps {
  title?: string;
  message: string;
  retryLabel?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Xatolik yuz berdi",
  message,
  retryLabel = "Qayta urinish",
  onRetry,
}: ErrorStateProps) {
  return (
    <IosCard role="alert" className="flex flex-col items-center px-6 py-7 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--danger)]/12 text-[var(--danger)]">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-1.5 max-w-xs text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        {message}
      </p>
      {onRetry ? (
        <div className="mt-4">
          <IosButton onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {retryLabel}
          </IosButton>
        </div>
      ) : null}
    </IosCard>
  );
}
