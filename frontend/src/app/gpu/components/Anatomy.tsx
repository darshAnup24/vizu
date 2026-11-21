import { blockColor } from "../model";

interface AnatomyProps {
    blocks: number;
    threadsPerBlock: number;
    warpsPerBlock: number;
}

function GlyphBlocks({ count, color }: { count: number; color: string }) {
    return (
        <div
            aria-hidden="true"
            className="grid grid-cols-4 gap-[3px]"
            style={{ width: 39 }}
        >
            {Array.from({ length: Math.min(12, Math.max(4, count)) }).map(
                (_, i) => (
                    <span
                        key={i}
                        className="block size-[8px] rounded-[1px]"
                        style={{
                            backgroundColor:
                                i === 0 ? color : "rgba(255,255,255,0.14)",
                        }}
                    />
                )
            )}
        </div>
    );
}

export function Anatomy({
    blocks,
    threadsPerBlock,
    warpsPerBlock,
}: AnatomyProps) {
    return (
        <div className="rounded-lg border border-gpu-line bg-gpu-panel/75 p-4 backdrop-blur-sm sm:p-5">
            <div className="flex flex-wrap items-start gap-x-4 gap-y-5 sm:flex-nowrap sm:gap-x-5">
                <div className="flex min-w-[78px] flex-col gap-2">
                    <div className="flex h-9 items-center">
                        <span
                            aria-hidden="true"
                            className="block size-[10px] rounded-[2px] bg-gpu-amber shadow-[0_0_12px_rgba(244,178,106,0.55)]"
                        />
                    </div>
                    <div>
                        <p className="text-[12px] font-medium text-gpu-text">
                            Thread
                        </p>
                        <p className="font-mono text-[10px] text-gpu-muted">
                            one lane
                        </p>
                    </div>
                </div>

                <Arrow />

                <div className="flex min-w-[92px] flex-col gap-2">
                    <div
                        aria-hidden="true"
                        className="flex h-9 items-center gap-[3px]"
                    >
                        {Array.from({ length: 8 }).map((_, i) => (
                            <span
                                key={i}
                                className="block h-[10px] w-[4px] rounded-[1px]"
                                style={{
                                    backgroundColor:
                                        i === 0
                                            ? "#5fe3cf"
                                            : "rgba(95,227,207,0.35)",
                                }}
                            />
                        ))}
                    </div>
                    <div>
                        <p className="text-[12px] font-medium text-gpu-text">
                            Warp
                        </p>
                        <p className="font-mono text-[10px] text-gpu-muted">
                            32 lanes
                        </p>
                    </div>
                </div>

                <Arrow />

                <div className="flex min-w-[118px] flex-col gap-2">
                    <div
                        aria-hidden="true"
                        className="grid h-9 grid-cols-4 gap-[3px]"
                        style={{ width: 71 }}
                    >
                        {Array.from({
                            length: Math.min(8, warpsPerBlock),
                        }).map((_, i) => (
                            <span
                                key={i}
                                className="flex h-[15px] items-center justify-center gap-[2px] rounded-[2px] border"
                                style={{
                                    borderColor: "rgba(108,198,255,0.4)",
                                    backgroundColor:
                                        i === 0
                                            ? "rgba(108,198,255,0.22)"
                                            : "rgba(108,198,255,0.07)",
                                }}
                            >
                                <span className="block size-[2px] rounded-full bg-gpu-blue" />
                                <span className="block size-[2px] rounded-full bg-gpu-blue/50" />
                                <span className="block size-[2px] rounded-full bg-gpu-blue/50" />
                            </span>
                        ))}
                    </div>
                    <div>
                        <p className="text-[12px] font-medium text-gpu-text">
                            Block
                        </p>
                        <p className="font-mono text-[10px] text-gpu-muted">
                            {threadsPerBlock} threads
                        </p>
                    </div>
                </div>

                <Arrow />

                <div className="flex min-w-[94px] flex-col gap-2">
                    <div className="flex h-9 items-center">
                        <GlyphBlocks
                            count={blocks}
                            color={blockColor(0)}
                        />
                    </div>
                    <div>
                        <p className="text-[12px] font-medium text-gpu-text">
                            Grid
                        </p>
                        <p className="font-mono text-[10px] text-gpu-muted">
                            {blocks} {blocks === 1 ? "block" : "blocks"}
                        </p>
                    </div>
                </div>
            </div>

            <p className="mt-4 border-t border-gpu-line-soft pt-3 text-[11px] leading-4 text-gpu-dim">
                Each block contains {warpsPerBlock}{" "}
                {warpsPerBlock === 1 ? "warp" : "warps"}, and each warp is 32
                lanes moving through the same instruction stream.
            </p>
        </div>
    );
}

function Arrow() {
    return (
        <div
            aria-hidden="true"
            className="mt-4 hidden items-center gap-1 sm:flex"
        >
            <span className="h-px w-4 bg-gpu-line" />
            <span className="text-[10px] leading-none text-gpu-dim">›</span>
        </div>
    );
}
