import { AlertTriangle, Inbox } from "lucide-react";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`shimmer rounded-xl ${className}`} />;
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-sage/60 bg-white/60 px-6 py-14 text-center">
      <Inbox className="size-6 text-sage" />
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-md text-sm text-charcoal/60">{description}</p>}
    </div>
  );
}

export function ErrorState({ title = "بارگذاری انجام نشد", description }: { title?: string; description?: string }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-2 rounded-2xl border border-red-200 bg-red-50/60 px-6 py-14 text-center">
      <AlertTriangle className="size-6 text-red-700" />
      <p className="font-medium text-red-900">{title}</p>
      {description && <p className="max-w-md text-sm text-red-900/70">{description}</p>}
    </div>
  );
}
