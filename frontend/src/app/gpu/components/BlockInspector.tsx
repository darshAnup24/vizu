"use client";

import { useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";
import {
    WARP_SIZE,
    WORKLOAD_SIZE,
    type Derived,
    blockColor,
    blockHasWork,
    blockThreadState,
    clamp,
    formatNumber,
    fragmentCountForBlock,
    fragmentsForThread,
    placementFor,
    rgba,
    warpForThread,
    warpState,
} from "../model";
import { Panel } from "./Panel";

interface BlockInspectorProps {
    derived: Derived;
    step: number;
    selectedBlock: number;
    activeTid: number | null;
    pinnedTid: number | null;
    onHoverThread: (tid: number | null) => void;
    onPinThread: (tid: number | null) => void;
    onTrace: (tid: number) => void;
}

const STATE_TEXT = {
    queued: "queued",
    active: "executing",
    done: "complete",
} as const;

export function BlockInspector({
    derived,
    step,
    selectedBlock,
    activeTid,
    pinnedTid,
    onHoverThread,
    onPinThread,
    onTrace,
}: BlockInspectorProps) {
    const [traceValue, setTraceValue] = useState("");

    const placement = placementFor(selectedBlock, derived.capacity);
    const blockState = blockThreadState(selectedBlock, step, derived);
    const blockWork = blockHasWork(selectedBlock, derived);
    const blockFragments = fragmentCountForBlock(selectedBlock, derived);
    const color = blockColor(selectedBlock);
    const visibleActive =
        activeTid !== null &&
        Math.floor(activeTid / derived.threadsPerBlock) === selectedBlock
            ? activeTid
            : null;
    const activeWarp =
        visibleActive !== null ? warpForThread(visibleActive, derived) : null;
    const activeLane =
        visibleActive !== null
            ? visibleActive % derived.threadsPerBlock
            : null;
    const activeFragments =
        visibleActive !== null
            ? fragmentsForThread(visibleActive, derived)
            : [];
    const activeIsPinned =
        visibleActive !== null && pinnedTid === visibleActive;

    function submitTrace(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const parsed = Number(traceValue);
        if (!Number.isFinite(parsed)) return;
        onTrace(clamp(Math.round(parsed), 0, derived.totalThreads - 1));
    }

    return (
        <Panel
            title="Block inspector"
            meta={`blockIdx.x ${selectedBlock} / SM ${
                placement.sm + 1
            } / wave ${placement.wave + 1}`}
            action={
                <span
                    className="font-mono text-[9px]"
                    style={{
                        color: !blockWork
                            ? "#f4b26a"
                            : blockState === "queued"
                            ? "#6f9298"
                            : blockState === "active"
                            ? color
                            : "#7f9ea3",
                    }}
                >
                    {!blockWork ? "no fragments" : STATE_TEXT[blockState]}
                </span>
            }
            bodyClassName="p-3"
        >
            <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                    <span
                        className="size-2 rounded-[2px]"
                        style={{ backgroundColor: color }}
                    />
                    <span className="font-mono text-[13px] text-gpu-text">
                        B{selectedBlock}
                    </span>
                </span>
                <span className="font-mono text-[9px] text-gpu-dim">
                    {derived.threadsPerBlock} threads /{" "}
                    {derived.warpsPerBlock}{" "}
                    {derived.warpsPerBlock === 1 ? "warp" : "warps"} /{" "}
                    <span
                        style={{
                            color:
                                blockFragments === 0 ? "#f4b26a" : undefined,
                        }}
                    >
                        {formatNumber(blockFragments)} fragments
                    </span>
                </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-y border-gpu-line-soft py-1.5 text-[10px] text-gpu-dim">
                <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-[1px] bg-white/15" />
                    queued
                </span>
                <span className="flex items-center gap-1">
                    <span
                        className="size-1.5 rounded-[1px]"
                        style={{ backgroundColor: rgba(color, 0.55) }}
                    />
                    live warp
                </span>
                <span className="flex items-center gap-1">
                    <span
                        className="size-1.5 rounded-[1px]"
                        style={{ backgroundColor: color }}
                    />
                    retired
                </span>
                <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-gpu-amber/70" />
                    idle lane
                </span>
                <span className="ml-auto font-mono">
                    warp {WARP_SIZE} lanes
                </span>
            </div>

            <div className="mt-2 max-h-[286px] overflow-y-auto pr-1">
                {Array.from(
                    { length: derived.warpsPerBlock },
                    (_, warp) => {
                        const status = warpState(
                            selectedBlock,
                            warp,
                            step,
                            derived
                        );
                        const lanes = Math.min(
                            WARP_SIZE,
                            derived.threadsPerBlock - warp * WARP_SIZE
                        );
                        return (
                            <div
                                key={warp}
                                className="flex items-center gap-1.5 py-[2px]"
                            >
                                <span
                                    className={cn(
                                        "w-4 shrink-0 font-mono text-[8px] leading-none",
                                        status === "active"
                                            ? "text-gpu-teal"
                                            : "text-gpu-dim"
                                    )}
                                >
                                    w{warp}
                                </span>
                                <div
                                    className="grid flex-1 gap-[2px]"
                                    style={{
                                        gridTemplateColumns: `repeat(${WARP_SIZE}, minmax(0, 1fr))`,
                                    }}
                                >
                                    {Array.from(
                                        { length: lanes },
                                        (_, lane) => {
                                            const local = warp * WARP_SIZE + lane;
                                            const global =
                                                selectedBlock *
                                                    derived.threadsPerBlock +
                                                local;
                                            const highlighted =
                                                visibleActive === global;
                                            const isPinned =
                                                pinnedTid === global;
                                            const hasWork =
                                                global < WORKLOAD_SIZE;
                                            return (
                                                <button
                                                    key={lane}
                                                    type="button"
                                                    tabIndex={-1}
                                                    onMouseEnter={() =>
                                                        onHoverThread(global)
                                                    }
                                                    onMouseLeave={() =>
                                                        onHoverThread(null)
                                                    }
                                                    onClick={() =>
                                                        onPinThread(
                                                            isPinned
                                                                ? null
                                                                : global
                                                        )
                                                    }
                                                    aria-label={`Thread ${global}, lane ${lane}, warp ${warp}, ${
                                                        hasWork
                                                            ? status
                                                            : "idle with no fragment"
                                                    }`}
                                                    title={`thread ${global}, lane ${lane}, w${warp}${
                                                        hasWork
                                                            ? ""
                                                            : ", idle"
                                                    }`}
                                                    className={cn(
                                                        "relative aspect-square min-h-[5px] rounded-[1px] transition-[box-shadow,transform] duration-100 focus-visible:outline-none",
                                                        highlighted && "z-10"
                                                    )}
                                                    style={{
                                                        backgroundColor: !hasWork
                                                            ? "rgba(244,178,106,0.08)"
                                                            : status === "done"
                                                            ? rgba(
                                                                  color,
                                                                  0.88
                                                              )
                                                            : status ===
                                                              "active"
                                                            ? rgba(
                                                                  color,
                                                                  0.48
                                                              )
                                                            : "rgba(255,255,255,0.06)",
                                                        backgroundImage: !hasWork
                                                            ? "radial-gradient(circle at center, rgba(244,178,106,0.8) 0 1px, transparent 1.3px)"
                                                            : undefined,
                                                        boxShadow:
                                                            highlighted ||
                                                            isPinned
                                                                ? "0 0 0 1.5px #ffffff"
                                                                : undefined,
                                                        transform:
                                                            highlighted
                                                                ? "scale(1.18)"
                                                                : undefined,
                                                    }}
                                                />
                                            );
                                        }
                                    )}
                                </div>
                            </div>
                        );
                    }
                )}
            </div>

            <div className="mt-2.5 min-h-[92px] rounded-md border border-gpu-line-soft bg-gpu-inset p-2.5">
                {visibleActive !== null ? (
                    <>
                        <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] text-gpu-text">
                                thread {formatNumber(visibleActive)}
                            </span>
                            <span
                                className={cn(
                                    "rounded border px-1 py-0.5 text-[8px]",
                                    activeIsPinned
                                        ? "border-gpu-teal/30 bg-gpu-teal/10 text-gpu-teal"
                                        : "border-gpu-line-soft text-gpu-dim"
                                )}
                            >
                                {activeIsPinned ? "pinned" : "preview"}
                            </span>
                        </div>
                        <div className="mt-1.5 grid grid-cols-3 gap-1.5 font-mono text-[9px]">
                            <span className="text-gpu-dim">
                                lane{" "}
                                <span className="text-gpu-text">
                                    {activeLane}
                                </span>
                            </span>
                            <span className="text-gpu-dim">
                                warp{" "}
                                <span className="text-gpu-text">
                                    w{activeWarp}
                                </span>
                            </span>
                            <span className="text-gpu-dim">
                                SM{" "}
                                <span className="text-gpu-text">
                                    {placement.sm + 1}
                                </span>
                            </span>
                        </div>
                        {activeFragments.length === 0 ? (
                            <p className="mt-1.5 text-[9px] leading-4 text-gpu-amber">
                                This thread is idle: no fragment falls to it, so
                                it exits immediately.
                            </p>
                        ) : (
                            <p className="mt-1.5 font-mono text-[9px] leading-4 text-gpu-muted">
                                fragments{" "}
                                <span className="text-gpu-text">
                                    {activeFragments
                                        .slice(0, 6)
                                        .map((value) => formatNumber(value))
                                        .join(", ")}
                                </span>
                                {activeFragments.length > 6
                                    ? ` +${activeFragments.length - 6} more`
                                    : ""}
                            </p>
                        )}
                        {activeIsPinned ? (
                            <button
                                type="button"
                                onClick={() => onPinThread(null)}
                                className="mt-1 text-[9px] text-gpu-teal underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60"
                            >
                                Clear pin
                            </button>
                        ) : null}
                    </>
                ) : (
                    <>
                        {!blockWork ? (
                            <p className="mb-1 text-[10px] leading-4 text-gpu-amber">
                                This block launches but finds no fragments, so
                                every lane exits immediately.
                            </p>
                        ) : null}
                        <p className="text-[10px] leading-4 text-gpu-muted">
                            Hover a lane to trace its global thread and the
                            fragments it computes. Click to pin it.
                        </p>
                        <p className="mt-1 font-mono text-[9px] leading-4 text-gpu-dim">
                            globalId = B{selectedBlock} ×{" "}
                            {derived.threadsPerBlock} + lane
                        </p>
                    </>
                )}
            </div>

            <form onSubmit={submitTrace} className="mt-2.5">
                <label
                    htmlFor="trace-thread"
                    className="block text-[9px] text-gpu-dim"
                >
                    Trace a global thread ID
                </label>
                <div className="mt-1 flex gap-1.5">
                    <input
                        id="trace-thread"
                        type="number"
                        min={0}
                        max={derived.totalThreads - 1}
                        value={traceValue}
                        onChange={(event) =>
                            setTraceValue(event.target.value)
                        }
                        placeholder={`0–${formatNumber(
                            derived.totalThreads - 1
                        )}`}
                        className="h-7 min-w-0 flex-1 rounded border border-gpu-line-soft bg-gpu-inset px-2 font-mono text-[10px] text-gpu-text placeholder:text-gpu-dim/70 focus:border-gpu-teal/60 focus:outline-none focus:ring-1 focus:ring-gpu-teal/30"
                    />
                    <button
                        type="submit"
                        className="h-7 rounded border border-gpu-line bg-gpu-panel-2 px-2 text-[10px] text-gpu-muted transition-colors hover:border-gpu-teal/40 hover:text-gpu-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60"
                    >
                        Trace
                    </button>
                </div>
            </form>
        </Panel>
    );
}
