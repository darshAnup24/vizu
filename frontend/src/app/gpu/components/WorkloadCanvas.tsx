"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import {
    WORKLOAD_COLS,
    WORKLOAD_ROWS,
    WORKLOAD_SIZE,
    type ColorMode,
    type Derived,
    blockColor,
    blockHasWork,
    rgba,
    threadIsDone,
    warpColor,
    warpForThread,
} from "../model";

const CELL = 20;
const WIDTH = WORKLOAD_COLS * CELL;
const HEIGHT = WORKLOAD_ROWS * CELL;

interface WorkloadCanvasProps {
    derived: Derived;
    step: number;
    colorMode: ColorMode;
    hoveredBlock: number | null;
    activeTid: number | null;
    hoveredFragment: number | null;
    onHoverFragment: (fragment: number | null) => void;
}

function noise(index: number): number {
    const value = Math.sin(index * 12.9898 + 4.1414) * 43758.5453;
    return value - Math.floor(value);
}

export function WorkloadCanvas({
    derived,
    step,
    colorMode,
    hoveredBlock,
    activeTid,
    hoveredFragment,
    onHoverFragment,
}: WorkloadCanvasProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext("2d");
        if (!context) return;

        context.fillStyle = "#08151a";
        context.fillRect(0, 0, WIDTH, HEIGHT);

        // An idle thread has no fragment to point at. Keep the target visible
        // instead of dimming everything with nothing to highlight.
        const highlightTid =
            activeTid !== null && activeTid < WORKLOAD_SIZE ? activeTid : null;
        const isolatedBlock =
            hoveredBlock !== null && blockHasWork(hoveredBlock, derived)
                ? hoveredBlock
                : null;

        for (let fragment = 0; fragment < WORKLOAD_COLS * WORKLOAD_ROWS; fragment++) {
            const column = fragment % WORKLOAD_COLS;
            const row = Math.floor(fragment / WORKLOAD_COLS);
            const tid = fragment % derived.totalThreads;
            const block = Math.floor(tid / derived.threadsPerBlock);
            const warp = warpForThread(tid, derived);
            const done = threadIsDone(block, warp, step, derived);

            const color =
                colorMode === "block"
                    ? blockColor(block)
                    : warpColor(block * derived.warpsPerBlock + warp);

            let alpha = done ? 0.68 + noise(fragment) * 0.3 : 0.07;
            if (isolatedBlock !== null && block !== isolatedBlock) {
                alpha *= done ? 0.13 : 0.45;
            }
            if (highlightTid !== null && tid !== highlightTid) {
                alpha *= done ? 0.3 : 0.55;
            }

            const x = column * CELL + 1;
            const y = row * CELL + 1;
            const size = CELL - 2;

            if (done) {
                context.fillStyle = rgba(color, alpha);
            } else {
                context.fillStyle =
                    isolatedBlock !== null && block === isolatedBlock
                        ? rgba(color, 0.16)
                        : "rgba(255,255,255,0.028)";
            }
            context.fillRect(x, y, size, size);

            if (highlightTid !== null && tid === highlightTid) {
                context.strokeStyle = "rgba(255,255,255,0.95)";
                context.lineWidth = 1.5;
                context.strokeRect(x + 0.75, y + 0.75, size - 1.5, size - 1.5);
            }
        }

        if (hoveredFragment !== null) {
            const column = hoveredFragment % WORKLOAD_COLS;
            const row = Math.floor(hoveredFragment / WORKLOAD_COLS);
            context.strokeStyle = "#ffffff";
            context.lineWidth = 2;
            context.strokeRect(
                column * CELL + 1.5,
                row * CELL + 1.5,
                CELL - 3,
                CELL - 3
            );
        }
    }, [derived, step, colorMode, hoveredBlock, activeTid, hoveredFragment]);

    function handlePointerMove(event: PointerEvent<HTMLCanvasElement>) {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
        const y = ((event.clientY - rect.top) / rect.height) * HEIGHT;
        const column = Math.floor(x / CELL);
        const row = Math.floor(y / CELL);
        if (
            column < 0 ||
            column >= WORKLOAD_COLS ||
            row < 0 ||
            row >= WORKLOAD_ROWS
        ) {
            onHoverFragment(null);
            return;
        }
        onHoverFragment(row * WORKLOAD_COLS + column);
    }

    return (
        <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            onPointerMove={handlePointerMove}
            onPointerLeave={() => onHoverFragment(null)}
            className="block h-auto w-full cursor-crosshair rounded-sm border border-gpu-line-soft bg-gpu-inset touch-none"
            role="img"
            aria-label={`Render target of ${WORKLOAD_COLS * WORKLOAD_ROWS} fragments, colored by ${colorMode}. ${derived.totalThreads} threads cover it in ${derived.passes} ${derived.passes === 1 ? "pass" : "passes"}.`}
        />
    );
}
