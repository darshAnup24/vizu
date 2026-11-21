"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import {
    BLOCK_COLORS,
    WORKLOAD_COLS,
    WORKLOAD_ROWS,
    WORKLOAD_SIZE,
    type ColorMode,
    type Derived,
    blockForFragment,
    blockHasWork,
    formatNumber,
    fragmentsForThread,
    threadIsDone,
    warpForThread,
} from "../model";
import { Panel } from "./Panel";
import { WorkloadCanvas } from "./WorkloadCanvas";

interface WorkloadPanelProps {
    derived: Derived;
    step: number;
    colorMode: ColorMode;
    hoveredBlock: number | null;
    activeTid: number | null;
    hoveredFragment: number | null;
    onHoverFragment: (fragment: number | null) => void;
    onColorModeChange: (mode: ColorMode) => void;
}

export function WorkloadPanel({
    derived,
    step,
    colorMode,
    hoveredBlock,
    activeTid,
    hoveredFragment,
    onHoverFragment,
    onColorModeChange,
}: WorkloadPanelProps) {
    let status: ReactNode;

    if (hoveredFragment !== null) {
        const tid = hoveredFragment % derived.totalThreads;
        const block = blockForFragment(hoveredFragment, derived);
        const warp = warpForThread(tid, derived);
        const done = threadIsDone(block, warp, step, derived);
        const pass = Math.floor(hoveredFragment / derived.totalThreads) + 1;
        status = (
            <>
                <span className="text-gpu-text">
                    fragment {formatNumber(hoveredFragment)}
                </span>{" "}
                → thread {formatNumber(tid)} → block B{block} → warp{" "}
                {warp}
                <span className="text-gpu-dim">
                    {" "}
                    (pass {pass}, {done ? "computed" : "pending"})
                </span>
            </>
        );
    } else if (activeTid !== null) {
        const fragments = fragmentsForThread(activeTid, derived);
        if (fragments.length === 0) {
            status = (
                <>
                    <span className="text-gpu-text">
                        thread {formatNumber(activeTid)}
                    </span>{" "}
                    is idle in this launch
                    <span className="text-gpu-dim">
                        : there are more threads than the{" "}
                        {formatNumber(WORKLOAD_SIZE)} fragments in the target,
                        so it has no work and exits.
                    </span>
                </>
            );
        } else {
            const preview = fragments
                .slice(0, 4)
                .map((value) => formatNumber(value))
                .join(", ");
            status = (
                <>
                    <span className="text-gpu-text">
                        thread {formatNumber(activeTid)}
                    </span>{" "}
                    covers {fragments.length}{" "}
                    {fragments.length === 1 ? "fragment" : "fragments"}
                    <span className="text-gpu-dim">
                        {fragments.length > 0 ? `: ${preview}` : ""}
                        {fragments.length > 4
                            ? ` +${fragments.length - 4} more`
                            : ""}
                    </span>
                </>
            );
        }
    } else {
        status = (
            <>
                {colorMode === "block"
                    ? "Each square is a fragment. Its color is the block that computes it."
                    : "Each square is a fragment. Its color is the warp that computes it."}{" "}
                <span className="text-gpu-dim">
                    Hover the target to trace ownership.
                </span>
            </>
        );
    }

    const passPreview = Array.from(
        { length: Math.min(derived.passes, 4) },
        (_, pass) => {
            const start = pass * derived.totalThreads;
            const end = Math.min(
                WORKLOAD_SIZE - 1,
                start + derived.totalThreads - 1
            );
            return `P${pass + 1} ${formatNumber(start)}–${formatNumber(end)}`;
        }
    );

    return (
        <Panel
            title="Render target"
            meta={`${WORKLOAD_COLS} × ${WORKLOAD_ROWS} / ${formatNumber(
                WORKLOAD_SIZE
            )} fragments`}
            action={
                <div
                    className="flex rounded-md border border-gpu-line-soft bg-gpu-inset p-0.5"
                    role="group"
                    aria-label="Color workload by"
                >
                    {(["block", "warp"] as ColorMode[]).map((mode) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => onColorModeChange(mode)}
                            aria-pressed={colorMode === mode}
                            className={cn(
                                "rounded px-2 py-0.5 text-[10px] capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60",
                                colorMode === mode
                                    ? "bg-gpu-panel-2 text-gpu-teal"
                                    : "text-gpu-dim hover:text-gpu-text"
                            )}
                        >
                            {mode === "block" ? "Blocks" : "Warps"}
                        </button>
                    ))}
                </div>
            }
        >
            <div className="relative">
                <WorkloadCanvas
                    derived={derived}
                    step={step}
                    colorMode={colorMode}
                    hoveredBlock={hoveredBlock}
                    activeTid={activeTid}
                    hoveredFragment={hoveredFragment}
                    onHoverFragment={onHoverFragment}
                />
                {hoveredBlock !== null ? (
                    <div className="pointer-events-none absolute left-2 top-2 rounded border border-gpu-line bg-gpu-bg/85 px-2 py-1 font-mono text-[9px] text-gpu-text backdrop-blur-sm">
                        {blockHasWork(hoveredBlock, derived)
                            ? `B${hoveredBlock} isolated`
                            : `B${hoveredBlock} has no fragments`}
                    </div>
                ) : null}
            </div>

            <div className="mt-3 flex flex-col gap-2 border-t border-gpu-line-soft pt-3">
                <p className="min-h-8 font-mono text-[10px] leading-4 text-gpu-muted">
                    {status}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap gap-1">
                        {passPreview.map((label) => (
                            <span
                                key={label}
                                className="rounded border border-gpu-line-soft bg-gpu-inset px-1.5 py-0.5 font-mono text-[10px] text-gpu-dim"
                            >
                                {label}
                            </span>
                        ))}
                        {derived.passes > 4 ? (
                            <span className="px-1 py-0.5 font-mono text-[10px] text-gpu-dim">
                                +{derived.passes - 4} more
                            </span>
                        ) : null}
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="flex h-1 w-16 overflow-hidden rounded-full">
                            {BLOCK_COLORS.slice(0, 8).map((color) => (
                                <span
                                    key={color}
                                    className="h-full flex-1"
                                    style={{ backgroundColor: color }}
                                />
                            ))}
                        </span>
                        <span className="font-mono text-[10px] text-gpu-dim">
                            {colorMode === "block"
                                ? `${derived.blocks} blocks`
                                : `${derived.totalWarps} warps`}
                        </span>
                    </div>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-gpu-dim">
                    <span>tid = B × {derived.threadsPerBlock} + lane</span>
                    <span>
                        fragment = tid + pass ×{" "}
                        {formatNumber(derived.totalThreads)}
                    </span>
                    <span>warp = lane ÷ 32</span>
                </div>
            </div>
        </Panel>
    );
}
