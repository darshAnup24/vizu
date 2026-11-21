import { cn } from "@/lib/utils";
import { WORKLOAD_SIZE, type Derived, formatNumber } from "../model";
import { Panel } from "./Panel";

interface StatsPanelProps {
    derived: Derived;
}

function Meter({ value, tone }: { value: number; tone: "teal" | "amber" }) {
    return (
        <div className="mt-2 h-0.5 overflow-hidden rounded-full bg-gpu-line-soft">
            <div
                className={cn(
                    "h-full rounded-full transition-[width] duration-300",
                    tone === "teal" ? "bg-gpu-teal" : "bg-gpu-amber"
                )}
                style={{ width: `${Math.max(2, Math.round(value * 100))}%` }}
            />
        </div>
    );
}

export function StatsPanel({ derived }: StatsPanelProps) {
    const idleThreads = Math.max(0, derived.totalThreads - derived.activeThreads);

    const metrics = [
        {
            label: "Total threads",
            value: formatNumber(derived.totalThreads),
            note: `${derived.blocks} × ${derived.threadsPerBlock}`,
        },
        {
            label: "Warps",
            value: formatNumber(derived.totalWarps),
            note: `${derived.warpsPerBlock} per block`,
        },
        {
            label: "Max fragments",
            value: derived.passes.toString(),
            note:
                derived.passes === 1
                    ? "per thread, one pass"
                    : "per thread, grid stride",
        },
        {
            label: "Waves",
            value: derived.waves.toString(),
            note: `${derived.capacity} blocks resident`,
        },
        {
            label: "SM occupancy",
            value: `${Math.round(derived.occupancy * 100)}%`,
            note: `${derived.residentBlocksPerSM} blocks per SM`,
            meter: derived.occupancy,
            tone: "teal" as const,
        },
        {
            label: "Thread use",
            value: `${Math.round(derived.utilization * 100)}%`,
            note: `${formatNumber(derived.activeThreads)} active`,
            meter: derived.utilization,
            tone: "amber" as const,
        },
    ];

    return (
        <Panel
            title="Execution readout"
            meta={`target ${formatNumber(WORKLOAD_SIZE)} fragments`}
            bodyClassName="p-0"
        >
            <div className="grid grid-cols-2 gap-px bg-gpu-line-soft">
                {metrics.map((metric) => (
                    <div
                        key={metric.label}
                        className="bg-gpu-panel px-3 py-3"
                    >
                        <p className="text-[10px] leading-none text-gpu-dim">
                            {metric.label}
                        </p>
                        <p className="mt-1.5 font-mono text-[17px] leading-none text-gpu-text tabular-nums">
                            {metric.value}
                        </p>
                        {metric.meter !== undefined ? (
                            <Meter
                                value={metric.meter}
                                tone={metric.tone ?? "teal"}
                            />
                        ) : null}
                        <p className="mt-1.5 truncate text-[10px] leading-none text-gpu-dim">
                            {metric.note}
                        </p>
                    </div>
                ))}
            </div>

            <div className="border-t border-gpu-line-soft px-3 py-3">
                <p className="text-[10px] leading-4 text-gpu-muted">
                    {idleThreads > 0 ? (
                        <>
                            <span className="text-gpu-amber">
                                {formatNumber(idleThreads)} threads
                            </span>{" "}
                            find no fragment in this launch and exit
                            immediately. Add blocks or use fewer threads per
                            block to raise thread use.
                        </>
                    ) : derived.passes > 1 ? (
                        <>
                            Every thread finds work. With{" "}
                            {formatNumber(derived.totalThreads)} threads and{" "}
                            {formatNumber(WORKLOAD_SIZE)} fragments, each thread
                            loops {derived.passes} times with a grid stride.
                        </>
                    ) : (
                        <>
                            Threads and fragments line up one-to-one. Every
                            thread computes exactly one fragment.
                        </>
                    )}
                </p>
            </div>
        </Panel>
    );
}
