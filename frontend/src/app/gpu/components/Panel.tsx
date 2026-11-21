import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface PanelProps {
    title: string;
    meta?: ReactNode;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
    bodyClassName?: string;
}

export function Panel({
    title,
    meta,
    action,
    children,
    className,
    bodyClassName,
}: PanelProps) {
    return (
        <section
            className={cn(
                "overflow-hidden rounded-lg border border-gpu-line bg-gpu-panel shadow-[inset_0_1px_0_0_rgba(255,255,255,0.025)]",
                className
            )}
        >
            <header className="flex items-center justify-between gap-3 border-b border-gpu-line-soft px-4 py-3">
                <div className="min-w-0">
                    <h2 className="truncate text-[13px] font-medium tracking-tight text-gpu-text">
                        {title}
                    </h2>
                    {meta ? (
                        <div className="mt-0.5 truncate font-mono text-[10px] text-gpu-dim">
                            {meta}
                        </div>
                    ) : null}
                </div>
                {action ? <div className="shrink-0">{action}</div> : null}
            </header>
            <div className={cn("p-4", bodyClassName)}>{children}</div>
        </section>
    );
}

export function StateDot({
    state,
    className,
}: {
    state: "queued" | "active" | "done" | "idle";
    className?: string;
}) {
    return (
        <span
            aria-hidden="true"
            className={cn(
                "inline-block size-1.5 shrink-0 rounded-full",
                state === "active" && "bg-gpu-teal gpu-breathe",
                state === "done" && "bg-gpu-teal",
                state === "queued" && "bg-gpu-dim/60",
                state === "idle" && "bg-gpu-line",
                className
            )}
        />
    );
}
