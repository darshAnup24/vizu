"use client";

import { cn } from "@/lib/utils";
import {
    type Derived,
    type ThreadState,
    blockColor,
    blockHasWork,
    blockThreadState,
    formatNumber,
    fragmentCountForBlock,
    placementFor,
    rgba,
    warpsRetired,
    warpState,
} from "../model";
import { Panel } from "./Panel";

interface BlockGridProps {
    derived: Derived;
    step: number;
    selectedBlock: number;
    hoveredBlock: number | null;
    onSelect: (block: number) => void;
    onHover: (block: number | null) => void;
}

const STATE_LABEL: Record<ThreadState, string> = {
    queued: "queued",
    active: "live",
    done: "done",
};

export function BlockGrid({
    derived,
    step,
    selectedBlock,
    hoveredBlock,
    onSelect,
    onHover,
}: BlockGridProps) {
    return (
        <Panel
            title="Block grid"
            meta={`gridDim.x ${derived.blocks} / ${derived.warpsPerBlock} warps per block`}
            action={
                <span className="font-mono text-[9px] text-gpu-dim">
                    click to inspect
                </span>
            }
            bodyClassName="p-3"
        >
            <div className="grid max-h-[330px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3 2xl:grid-cols-4">
                {Array.from({ length: derived.blocks }, (_, block) => {
                    const placement = placementFor(block, derived.capacity);
                    const state = blockThreadState(block, step, derived);
                    const retired = warpsRetired(block, step, derived);
                    const color = blockColor(block);
                    const selected = selectedBlock === block;
                    const isolated = hoveredBlock === block;
                    const hasWork = blockHasWork(block, derived);
                    const fragments = fragmentCountForBlock(block, derived);
                    const label = hasWork ? STATE_LABEL[state] : "idle";

                    return (
                        <button
                            key={block}
                            type="button"
                            onClick={() => onSelect(block)}
                            onPointerEnter={(event) => {
                                if (event.pointerType === "mouse") {
                                    onHover(block);
                                }
                            }}
                            onPointerLeave={(event) => {
                                if (event.pointerType === "mouse") {
                                    onHover(null);
                                }
                            }}
                            aria-pressed={selected}
                            aria-label={`Block ${block} on SM ${
                                placement.sm + 1
                            }, wave ${placement.wave + 1}, ${
                                hasWork
                                    ? STATE_LABEL[state]
                                    : "no fragments to compute"
                            }, ${retired} of ${
                                derived.warpsPerBlock
                            } warps retired, ${formatNumber(
                                fragments
                            )} fragments total`}
                            className={cn(
                                "group rounded-md border bg-gpu-inset p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60",
                                selected
                                    ? "ring-1 ring-inset"
                                    : "border-gpu-line-soft hover:border-gpu-line"
                            )}
                            style={{
                                borderColor: selected
                                    ? rgba(color, 0.8)
                                    : isolated
                                    ? rgba(color, 0.45)
                                    : undefined,
                                backgroundColor: selected
                                    ? rgba(color, 0.08)
                                    : isolated
                                    ? rgba(color, 0.045)
                                    : undefined,
                                boxShadow: selected
                                    ? `inset 0 0 0 1px ${rgba(color, 0.55)}`
                                    : undefined,
                            }}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="flex min-w-0 items-center gap-1.5">
                                    <span
                                        className="size-1.5 shrink-0 rounded-[1px]"
                                        style={{ backgroundColor: color }}
                                    />
                                    <span className="font-mono text-[11px] leading-none text-gpu-text">
                                        B{block}
                                    </span>
                                </span>
                                <span className="font-mono text-[9px] leading-none text-gpu-dim">
                                    SM {placement.sm + 1}
                                </span>
                            </div>

                            <div
                                className="mt-2 flex h-[5px] gap-[2px] overflow-hidden"
                                aria-hidden="true"
                            >
                                {Array.from(
                                    { length: derived.warpsPerBlock },
                                    (_, warp) => {
                                        const warpStatus = warpState(
                                            block,
                                            warp,
                                            step,
                                            derived
                                        );
                                        return (
                                            <span
                                                key={warp}
                                                className={cn(
                                                    "min-w-[2px] flex-1 rounded-[1px] transition-colors",
                                                    warpStatus === "active" &&
                                                        state === "active" &&
                                                        "gpu-breathe"
                                                )}
                                                style={{
                                                    backgroundColor:
                                                        !hasWork
                                                            ? warpStatus ===
                                                              "queued"
                                                                ? "rgba(255,255,255,0.07)"
                                                                : rgba(
                                                                      "#f4b26a",
                                                                       warpStatus ===
                                                                           "done"
                                                                           ? 0.34
                                                                           : 0.55
                                                                  )
                                                            : warpStatus ===
                                                              "done"
                                                            ? color
                                                            : warpStatus ===
                                                              "active"
                                                            ? rgba(color, 0.55)
                                                            : "rgba(255,255,255,0.07)",
                                                }}
                                            />
                                        );
                                    }
                                )}
                            </div>

                            <div className="mt-1.5 flex items-center justify-between gap-1">
                                <span className="font-mono text-[10px] leading-none text-gpu-dim">
                                    {derived.warpsPerBlock}{" "}
                                    {derived.warpsPerBlock === 1
                                        ? "warp"
                                        : "warps"}
                                </span>
                                <span
                                    className="text-[10px] leading-none"
                                    style={{
                                        color: !hasWork
                                            ? "#f4b26a"
                                            : state === "active"
                                            ? color
                                            : state === "done"
                                            ? "#7f9ea3"
                                            : "#6f9298",
                                    }}
                                >
                                    {label}
                                </span>
                            </div>
                            <div
                                className="mt-0.5 font-mono text-[9px] leading-none"
                                style={{
                                    color:
                                        fragments === 0
                                            ? "#f4b26a"
                                            : "#6f9298",
                                }}
                            >
                                {formatNumber(fragments)}{" "}
                                {fragments === 1
                                    ? "fragment"
                                    : "fragments"}
                            </div>
                        </button>
                    );
                })}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-gpu-line-soft pt-2.5 text-[10px] text-gpu-dim">
                <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-[1px] bg-gpu-teal" />
                    warp retired
                </span>
                <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-[1px] bg-gpu-teal/50" />
                    warp live
                </span>
                <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-[1px] bg-white/10" />
                    warp queued
                </span>
                <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-[1px] bg-gpu-amber/40" />
                    no fragments
                </span>
                <span className="ml-auto hidden sm:inline">
                    hover isolates a block on the target
                </span>
            </div>
        </Panel>
    );
}
