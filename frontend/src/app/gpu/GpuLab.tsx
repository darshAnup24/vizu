"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Anatomy } from "./components/Anatomy";
import { BlockGrid } from "./components/BlockGrid";
import { BlockInspector } from "./components/BlockInspector";
import { GpuHeader } from "./components/GpuHeader";
import { KernelPanel } from "./components/KernelPanel";
import { LaunchPanel } from "./components/LaunchPanel";
import { SmPanel } from "./components/SmPanel";
import { StatsPanel } from "./components/StatsPanel";
import { WorkloadPanel } from "./components/WorkloadPanel";
import {
    SM_COUNT,
    WORKLOAD_SIZE,
    type ColorMode,
    type Preset,
    derive,
    formatNumber,
} from "./model";

const DEFAULT_BLOCKS = 8;
const DEFAULT_THREADS = 128;

export default function GpuLab() {
    const [blocks, setBlocks] = useState(DEFAULT_BLOCKS);
    const [threadsPerBlock, setThreadsPerBlock] = useState(DEFAULT_THREADS);
    const [step, setStep] = useState(
        derive(DEFAULT_BLOCKS, DEFAULT_THREADS).totalSteps
    );
    const [running, setRunning] = useState(false);
    const [speed, setSpeed] = useState(1);
    const [selectedBlock, setSelectedBlock] = useState(0);
    const [hoveredBlock, setHoveredBlock] = useState<number | null>(null);
    const [hoveredTid, setHoveredTid] = useState<number | null>(null);
    const [pinnedTid, setPinnedTid] = useState<number | null>(null);
    const [hoveredFragment, setHoveredFragment] = useState<number | null>(null);
    const [colorMode, setColorMode] = useState<ColorMode>("block");

    const derived = useMemo(
        () => derive(blocks, threadsPerBlock),
        [blocks, threadsPerBlock]
    );

    // A new launch starts in its finished state so the workload immediately
    // shows how the new grid divides the target.
    useEffect(() => {
        setRunning(false);
        setStep(derived.totalSteps);
        setSelectedBlock((current) =>
            Math.min(current, Math.max(0, blocks - 1))
        );
        setHoveredBlock(null);
        setHoveredTid(null);
        setPinnedTid(null);
        setHoveredFragment(null);
    }, [blocks, threadsPerBlock, derived.totalSteps]);

    useEffect(() => {
        if (!running) return;
        const interval =
            Math.max(40, 5200 / Math.max(1, derived.totalSteps)) / speed;
        const timer = setInterval(() => {
            setStep((current) =>
                Math.min(derived.totalSteps, current + 1)
            );
        }, interval);
        return () => clearInterval(timer);
    }, [running, speed, derived.totalSteps]);

    useEffect(() => {
        if (running && step >= derived.totalSteps) setRunning(false);
    }, [running, step, derived.totalSteps]);

    const activeTid = hoveredTid ?? pinnedTid;

    function handleRun() {
        if (running) {
            setRunning(false);
            return;
        }
        if (step >= derived.totalSteps) setStep(0);
        setRunning(true);
    }

    function handleStepForward() {
        setRunning(false);
        setStep((current) => Math.min(derived.totalSteps, current + 1));
    }

    function handleReset() {
        setRunning(false);
        setStep(0);
    }

    function handlePreset(preset: Preset) {
        setRunning(false);
        setBlocks(preset.blocks);
        setThreadsPerBlock(preset.threadsPerBlock);
    }

    function handleSelectBlock(block: number) {
        setSelectedBlock(block);
        setHoveredTid(null);
        if (
            pinnedTid !== null &&
            Math.floor(pinnedTid / threadsPerBlock) !== block
        ) {
            setPinnedTid(null);
        }
    }

    function handlePinThread(tid: number | null) {
        setPinnedTid(tid);
        if (tid !== null) {
            setSelectedBlock(Math.floor(tid / threadsPerBlock));
        }
    }

    function handleTraceThread(tid: number) {
        setPinnedTid(tid);
        setHoveredTid(null);
        setSelectedBlock(Math.floor(tid / threadsPerBlock));
    }

    return (
        <div className="min-h-screen bg-gpu-bg text-gpu-text selection:bg-gpu-teal/25 selection:text-white">
            <GpuHeader />

            <main>
                <section className="relative overflow-hidden border-b border-gpu-line-soft">
                    <div className="gpu-grid-field pointer-events-none absolute inset-0" />
                    <div className="relative mx-auto max-w-[1600px] px-4 py-8 sm:py-10 lg:px-6">
                        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
                            <div className="max-w-2xl">
                                <h1 className="text-balance text-4xl font-medium leading-[0.98] tracking-[-0.04em] text-gpu-text sm:text-5xl">
                                    Inside the GPU,{" "}
                                    <span className="text-gpu-muted">
                                        one warp at a time.
                                    </span>
                                </h1>
                                <p className="mt-4 max-w-xl text-[13px] leading-6 text-gpu-muted sm:text-sm">
                                    Change a launch and watch the grid fan out
                                    over four streaming multiprocessors. This
                                    one sends{" "}
                                    <span className="text-gpu-text">
                                        {formatNumber(derived.totalThreads)}{" "}
                                        threads
                                    </span>{" "}
                                    through{" "}
                                    {formatNumber(derived.totalWarps)} warps to
                                    cover{" "}
                                    {formatNumber(WORKLOAD_SIZE)} fragments of a
                                    render target.
                                </p>
                            </div>

                            <div className="w-full max-w-[570px] shrink-0">
                                <Anatomy
                                    blocks={blocks}
                                    threadsPerBlock={threadsPerBlock}
                                    warpsPerBlock={derived.warpsPerBlock}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <div className="mx-auto max-w-[1600px] px-4 pb-10 pt-4 lg:px-6">
                    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_350px]">
                        <div className="flex flex-col gap-4">
                            <LaunchPanel
                                blocks={blocks}
                                threadsPerBlock={threadsPerBlock}
                                derived={derived}
                                step={step}
                                running={running}
                                speed={speed}
                                onBlocksChange={setBlocks}
                                onThreadsChange={setThreadsPerBlock}
                                onPreset={handlePreset}
                                onRun={handleRun}
                                onStepForward={handleStepForward}
                                onReset={handleReset}
                                onSpeedChange={setSpeed}
                            />
                            <StatsPanel derived={derived} />
                        </div>

                        <div className="flex min-w-0 flex-col gap-4">
                            <WorkloadPanel
                                derived={derived}
                                step={step}
                                colorMode={colorMode}
                                hoveredBlock={hoveredBlock}
                                activeTid={activeTid}
                                hoveredFragment={hoveredFragment}
                                onHoverFragment={setHoveredFragment}
                                onColorModeChange={setColorMode}
                            />
                            <BlockGrid
                                derived={derived}
                                step={step}
                                selectedBlock={selectedBlock}
                                hoveredBlock={hoveredBlock}
                                onSelect={handleSelectBlock}
                                onHover={setHoveredBlock}
                            />
                        </div>

                        <div className="flex flex-col gap-4 lg:col-span-2 xl:col-span-1">
                            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
                                <SmPanel
                                    derived={derived}
                                    step={step}
                                    selectedBlock={selectedBlock}
                                    hoveredBlock={hoveredBlock}
                                />
                                <BlockInspector
                                    derived={derived}
                                    step={step}
                                    selectedBlock={selectedBlock}
                                    activeTid={activeTid}
                                    pinnedTid={pinnedTid}
                                    onHoverThread={setHoveredTid}
                                    onPinThread={handlePinThread}
                                    onTrace={handleTraceThread}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="mt-4">
                        <KernelPanel derived={derived} />
                    </div>

                    <footer className="mt-5 flex flex-col gap-1 border-t border-gpu-line-soft pt-4 text-[10px] leading-4 text-gpu-dim sm:flex-row sm:items-center sm:justify-between">
                        <p>
                            Model assumptions: {SM_COUNT} SMs, 2,048 threads and
                            four resident block slots per SM, warp size 32. This
                            visualizes the execution model, not measured
                            hardware cycles.
                        </p>
                        <Link
                            href="/"
                            className="shrink-0 text-gpu-muted underline-offset-2 transition-colors hover:text-gpu-teal hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60"
                        >
                            Open the shader studio
                        </Link>
                    </footer>
                </div>
            </main>
        </div>
    );
}
