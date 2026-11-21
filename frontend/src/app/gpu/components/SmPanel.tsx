"use client";

import { cn } from "@/lib/utils";
import {
    SM_COUNT,
    type Derived,
    blockColor,
    blockHasWork,
    blockThreadState,
    currentWave,
    placementFor,
    rgba,
    warpsRetired,
} from "../model";
import { Panel } from "./Panel";

interface SmPanelProps {
    derived: Derived;
    step: number;
    selectedBlock: number;
    hoveredBlock: number | null;
}

export function SmPanel({
    derived,
    step,
    selectedBlock,
    hoveredBlock,
}: SmPanelProps) {
    const wave = currentWave(step, derived);
    const complete = step >= derived.totalSteps;
    const queued = Math.max(
        0,
        derived.blocks - (wave + 1) * derived.capacity
    );
    const focusBlock = hoveredBlock ?? selectedBlock;

    return (
        <Panel
            title="Streaming multiprocessors"
            meta={`${SM_COUNT} SMs / ${derived.residentBlocksPerSM} block slots each`}
            action={
                <span className="rounded border border-gpu-line-soft bg-gpu-inset px-1.5 py-0.5 font-mono text-[9px] text-gpu-muted">
                    {complete
                        ? "complete"
                        : `wave ${wave + 1} of ${derived.waves}`}
                </span>
            }
        >
            <div className="grid grid-cols-2 gap-2">
                {Array.from({ length: SM_COUNT }, (_, sm) => {
                    const blocksOnSm: number[] = [];
                    for (let slot = 0; slot < derived.residentBlocksPerSM; slot++) {
                        const block =
                            wave * derived.capacity +
                            slot * SM_COUNT +
                            sm;
                        if (block < derived.blocks) blocksOnSm.push(block);
                    }

                    const highlighted =
                        focusBlock !== null &&
                        placementFor(focusBlock, derived.capacity).sm === sm &&
                        focusBlock < derived.blocks;
                    const focusColor =
                        focusBlock !== null && focusBlock < derived.blocks
                            ? blockColor(focusBlock)
                            : null;

                    return (
                        <div
                            key={sm}
                            className="rounded-md border border-gpu-line-soft bg-gpu-inset p-2 transition-colors"
                            style={
                                highlighted && focusColor
                                    ? {
                                          borderColor: rgba(focusColor, 0.5),
                                          backgroundColor: rgba(
                                              focusColor,
                                              0.045
                                          ),
                                      }
                                    : undefined
                            }
                        >
                            <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-[10px] leading-none text-gpu-text">
                                    SM {sm + 1}
                                </span>
                                <span className="font-mono text-[8px] leading-none text-gpu-dim">
                                    {blocksOnSm.length}/
                                    {derived.residentBlocksPerSM}
                                </span>
                            </div>

                            <div className="mt-1.5 space-y-1">
                                {Array.from(
                                    { length: derived.residentBlocksPerSM },
                                    (_, slot) => {
                                        const block =
                                            wave * derived.capacity +
                                            slot * SM_COUNT +
                                            sm;
                                        const occupied =
                                            block < derived.blocks;
                                        if (!occupied) {
                                            return (
                                                <div
                                                    key={slot}
                                                    className="flex h-[26px] items-center justify-center rounded border border-dashed border-gpu-line-soft text-[8px] leading-none text-gpu-dim/60"
                                                >
                                                    free
                                                </div>
                                            );
                                        }

                                        const color = blockColor(block);
                                        const state = blockThreadState(
                                            block,
                                            step,
                                            derived
                                        );
                                        const retired = warpsRetired(
                                            block,
                                            step,
                                            derived
                                        );
                                        const selected =
                                            focusBlock === block;
                                        const work = blockHasWork(
                                            block,
                                            derived
                                        );

                                        return (
                                            <div
                                                key={slot}
                                                className={cn(
                                                    "rounded border px-1.5 py-1",
                                                    selected && "ring-1 ring-inset"
                                                )}
                                                style={{
                                                    borderColor: rgba(
                                                        color,
                                                        selected ? 0.65 : 0.28
                                                    ),
                                                    backgroundColor: rgba(
                                                        color,
                                                        selected ? 0.12 : 0.055
                                                    ),
                                                }}
                                            >
                                                <div className="flex items-center gap-1">
                                                    <span
                                                        className={cn(
                                                            "size-1 rounded-[1px]",
                                                            state ===
                                                                "active" &&
                                                                "gpu-breathe"
                                                        )}
                                                        style={{
                                                            backgroundColor:
                                                                color,
                                                        }}
                                                    />
                                                    <span className="font-mono text-[9px] leading-none text-gpu-text">
                                                        B{block}
                                                    </span>
                                                    <span
                                                        className={cn(
                                                            "ml-auto font-mono text-[8px] leading-none",
                                                            work
                                                                ? "text-gpu-dim"
                                                                : "text-gpu-amber"
                                                        )}
                                                    >
                                                        {work
                                                            ? `${retired}/${derived.warpsPerBlock}`
                                                            : "idle"}
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex h-[2px] gap-[1px]">
                                                    {Array.from(
                                                        {
                                                            length: derived.warpsPerBlock,
                                                        },
                                                        (_, warp) => (
                                                            <span
                                                                key={warp}
                                                                className="min-w-[1px] flex-1 rounded-full"
                                                                style={{
                                                                    backgroundColor:
                                                                        !work
                                                                            ? "rgba(244,178,106,0.28)"
                                                                            : warp <
                                                                              retired
                                                                            ? rgba(
                                                                                  color,
                                                                                  0.9
                                                                              )
                                                                            : "rgba(255,255,255,0.08)",
                                                                }}
                                                            />
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    }
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-3 border-t border-gpu-line-soft pt-2.5">
                <div className="flex items-center justify-between text-[10px]">
                    <span className="text-gpu-muted">
                        {complete
                            ? "Grid complete"
                            : `Wave ${wave + 1} of ${derived.waves}`}
                    </span>
                    <span className="font-mono text-gpu-dim">
                        {queued > 0
                            ? `${queued} queued`
                            : "no blocks queued"}
                    </span>
                </div>
                <div className="mt-2 flex gap-1">
                    {Array.from({ length: derived.waves }, (_, index) => {
                        const done = complete || index < wave;
                        const active = !complete && index === wave;
                        return (
                            <span
                                key={index}
                                title={`Wave ${index + 1}`}
                                className={cn(
                                    "h-1 flex-1 rounded-full",
                                    done
                                        ? "bg-gpu-teal"
                                        : active
                                        ? "bg-gpu-amber"
                                        : "bg-gpu-line-soft"
                                )}
                            />
                        );
                    })}
                </div>
                <p className="mt-2 text-[10px] leading-4 text-gpu-dim">
                    A block lands on one SM and stays there. Each SM keeps{" "}
                    {derived.residentBlocksPerSM}{" "}
                    {derived.residentBlocksPerSM === 1 ? "block" : "blocks"}{" "}
                    resident, or 2,048 threads, whichever limit is hit first.
                </p>
            </div>
        </Panel>
    );
}
