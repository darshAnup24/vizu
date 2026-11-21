"use client";

import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    MAX_BLOCKS,
    MIN_BLOCKS,
    PRESETS,
    THREAD_OPTIONS,
    type Derived,
    type Preset,
    formatNumber,
} from "../model";
import { Panel, StateDot } from "./Panel";

interface LaunchPanelProps {
    blocks: number;
    threadsPerBlock: number;
    derived: Derived;
    step: number;
    running: boolean;
    speed: number;
    onBlocksChange: (value: number) => void;
    onThreadsChange: (value: number) => void;
    onPreset: (preset: Preset) => void;
    onRun: () => void;
    onStepForward: () => void;
    onReset: () => void;
    onSpeedChange: (value: number) => void;
}

const SPEEDS = [0.5, 1, 2, 4];

export function LaunchPanel({
    blocks,
    threadsPerBlock,
    derived,
    step,
    running,
    speed,
    onBlocksChange,
    onThreadsChange,
    onPreset,
    onRun,
    onStepForward,
    onReset,
    onSpeedChange,
}: LaunchPanelProps) {
    const complete = step >= derived.totalSteps;
    const progress = derived.totalSteps
        ? Math.min(100, Math.round((step / derived.totalSteps) * 100))
        : 0;
    const blockPct =
        ((blocks - MIN_BLOCKS) / (MAX_BLOCKS - MIN_BLOCKS)) * 100;

    const status = running
        ? "Executing"
        : complete
        ? "Complete"
        : step === 0
        ? "Ready"
        : "Paused";

    const runLabel = running
        ? "Pause"
        : complete
        ? "Replay kernel"
        : step === 0
        ? "Run kernel"
        : "Resume";

    return (
        <Panel
            title="Launch configuration"
            meta={`gridDim.x ${blocks} / blockDim.x ${threadsPerBlock}`}
            bodyClassName="p-4"
        >
            <div className="flex items-end justify-between">
                <label
                    htmlFor="block-count"
                    className="text-[11px] font-medium text-gpu-muted"
                >
                    Blocks
                </label>
                <span className="font-mono text-xl leading-none text-gpu-text tabular-nums">
                    {blocks}
                </span>
            </div>
            <input
                id="block-count"
                type="range"
                min={MIN_BLOCKS}
                max={MAX_BLOCKS}
                step={1}
                value={blocks}
                onChange={(event) => onBlocksChange(Number(event.target.value))}
                className="gpu-range mt-3"
                style={{
                    background: `linear-gradient(to right, #f4b26a ${blockPct}%, #1b3a42 ${blockPct}%)`,
                }}
                aria-valuetext={`${blocks} blocks`}
            />
            <div className="mt-1.5 flex justify-between font-mono text-[9px] text-gpu-dim">
                <span>{MIN_BLOCKS} block</span>
                <span>{MAX_BLOCKS} blocks</span>
            </div>

            <div className="mt-5 flex items-end justify-between">
                <span className="text-[11px] font-medium text-gpu-muted">
                    Threads per block
                </span>
                <span className="font-mono text-xl leading-none text-gpu-text tabular-nums">
                    {threadsPerBlock}
                </span>
            </div>
            <div
                role="group"
                aria-label="Threads per block"
                className="mt-2.5 grid grid-cols-3 gap-1.5"
            >
                {THREAD_OPTIONS.map((option) => {
                    const selected = threadsPerBlock === option;
                    const warps = Math.ceil(option / 32);
                    return (
                        <button
                            key={option}
                            type="button"
                            onClick={() => onThreadsChange(option)}
                            aria-pressed={selected}
                            className={cn(
                                "rounded-md border px-2 py-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60",
                                selected
                                    ? "border-gpu-amber/70 bg-gpu-amber/10"
                                    : "border-gpu-line-soft bg-gpu-inset hover:border-gpu-line hover:bg-gpu-panel-2"
                            )}
                        >
                            <span
                                className={cn(
                                    "block font-mono text-[11px] leading-none tabular-nums",
                                    selected
                                        ? "text-gpu-amber"
                                        : "text-gpu-text"
                                )}
                            >
                                {option}
                            </span>
                            <span className="mt-1 block text-[9px] leading-none text-gpu-dim">
                                {warps} {warps === 1 ? "warp" : "warps"}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="mt-5 border-t border-gpu-line-soft pt-4">
                <p className="text-[11px] font-medium text-gpu-muted">
                    Presets
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {PRESETS.map((preset) => {
                        const selected =
                            preset.blocks === blocks &&
                            preset.threadsPerBlock === threadsPerBlock;
                        return (
                            <button
                                key={preset.name}
                                type="button"
                                onClick={() => onPreset(preset)}
                                aria-pressed={selected}
                                title={preset.note}
                                className={cn(
                                    "rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60",
                                    selected
                                        ? "border-gpu-teal/50 bg-gpu-teal/10"
                                        : "border-gpu-line-soft bg-gpu-inset hover:border-gpu-line hover:bg-gpu-panel-2"
                                )}
                            >
                                <span
                                    className={cn(
                                        "block text-[10px] leading-none",
                                        selected
                                            ? "text-gpu-teal"
                                            : "text-gpu-text"
                                    )}
                                >
                                    {preset.name}
                                </span>
                                <span className="mt-1 block font-mono text-[9px] leading-none text-gpu-dim">
                                    {preset.blocks} × {preset.threadsPerBlock}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="mt-5 border-t border-gpu-line-soft pt-4">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <StateDot
                            state={
                                running
                                    ? "active"
                                    : complete
                                    ? "done"
                                    : "idle"
                            }
                        />
                        <span className="text-[11px] text-gpu-text">
                            {status}
                        </span>
                    </div>
                    <span className="font-mono text-[10px] text-gpu-dim tabular-nums">
                        {step} / {derived.totalSteps}
                    </span>
                </div>

                <div
                    className="mt-2 h-1 overflow-hidden rounded-full bg-gpu-line-soft"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={derived.totalSteps}
                    aria-valuenow={step}
                    aria-label="Execution progress"
                >
                    <div
                        className="h-full rounded-full bg-gpu-teal transition-[width] duration-150 ease-out"
                        style={{ width: `${progress}%` }}
                    />
                </div>
                <p className="mt-1.5 text-[9px] text-gpu-dim">
                    {derived.totalSteps} warp rounds across {derived.waves}{" "}
                    {derived.waves === 1 ? "wave" : "waves"} of blocks
                </p>

                <div className="mt-3 flex gap-1.5">
                    <button
                        type="button"
                        onClick={onRun}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md bg-gpu-amber px-3 text-[12px] font-medium text-[#1b1105] transition-colors hover:bg-[#ffc98a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-amber/60"
                    >
                        {running ? (
                            <Pause className="size-3.5" aria-hidden="true" />
                        ) : (
                            <Play className="size-3.5" aria-hidden="true" />
                        )}
                        {runLabel}
                    </button>
                    <button
                        type="button"
                        onClick={onStepForward}
                        aria-label="Step forward one warp round"
                        title="Step one warp round"
                        className="inline-flex size-9 items-center justify-center rounded-md border border-gpu-line bg-gpu-inset text-gpu-muted transition-colors hover:border-gpu-teal/40 hover:text-gpu-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60"
                    >
                        <StepForward className="size-4" aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        onClick={onReset}
                        aria-label="Reset execution"
                        title="Reset execution"
                        className="inline-flex size-9 items-center justify-center rounded-md border border-gpu-line bg-gpu-inset text-gpu-muted transition-colors hover:border-gpu-teal/40 hover:text-gpu-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60"
                    >
                        <RotateCcw className="size-4" aria-hidden="true" />
                    </button>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-gpu-dim">Speed</span>
                    <div
                        className="flex rounded-md border border-gpu-line-soft bg-gpu-inset p-0.5"
                        role="group"
                        aria-label="Animation speed"
                    >
                        {SPEEDS.map((option) => (
                            <button
                                key={option}
                                type="button"
                                onClick={() => onSpeedChange(option)}
                                aria-pressed={speed === option}
                                className={cn(
                                    "rounded px-1.5 py-0.5 font-mono text-[9px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60",
                                    speed === option
                                        ? "bg-gpu-panel-2 text-gpu-teal"
                                        : "text-gpu-dim hover:text-gpu-text"
                                )}
                            >
                                {option}×
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <p className="mt-4 border-t border-gpu-line-soft pt-3 text-[10px] leading-4 text-gpu-dim">
                {formatNumber(derived.totalThreads)} threads launch as{" "}
                {formatNumber(derived.totalWarps)} warps. The render target is
                2,048 fragments, so each thread covers {derived.passes}{" "}
                {derived.passes === 1 ? "fragment" : "fragments"} at most.
            </p>
        </Panel>
    );
}
