"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { SM_COUNT, WORKLOAD_SIZE, type Derived, formatNumber } from "../model";
import { Panel } from "./Panel";

function Cmt({ children }: { children: ReactNode }) {
    return <span className="text-gpu-dim">{children}</span>;
}

function Kw({ children }: { children: ReactNode }) {
    return <span className="text-gpu-teal">{children}</span>;
}

function Id({ children }: { children: ReactNode }) {
    return <span className="text-gpu-blue">{children}</span>;
}

function Num({ children }: { children: ReactNode }) {
    return <span className="text-gpu-amber">{children}</span>;
}

function CodeRow({ n, children }: { n: number; children: ReactNode }) {
    return (
        <div className="flex gap-3">
            <span className="w-5 shrink-0 select-none text-right font-mono text-[10px] leading-5 text-gpu-dim/50">
                {n}
            </span>
            <span className="whitespace-pre font-mono text-[11px] leading-5 text-[#cfe7e2]">
                {children}
            </span>
        </div>
    );
}

interface KernelPanelProps {
    derived: Derived;
}

export function KernelPanel({ derived }: KernelPanelProps) {
    const [tab, setTab] = useState<"cuda" | "numba">("cuda");
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 1600);
        return () => clearTimeout(timer);
    }, [copied]);

    const cudaCode = `// launch: ${derived.blocks} blocks x ${derived.threadsPerBlock} threads = ${derived.totalThreads} threads
__global__ void renderFragments(float* out) {
    int tid = blockIdx.x * blockDim.x + threadIdx.x;
    int stride = gridDim.x * blockDim.x;

    for (int i = tid; i < ${WORKLOAD_SIZE}; i += stride) {
        out[i] = shade(i);
    }
}

renderFragments<<<${derived.blocks}, ${derived.threadsPerBlock}>>>(framebuffer);`;

    const numbaCode = `from numba import cuda

@cuda.jit
def render_fragments(out):
    tid = cuda.blockIdx.x * cuda.blockDim.x + cuda.threadIdx.x
    stride = cuda.gridDim.x * cuda.blockDim.x

    for i in range(tid, out.size, stride):
        out[i] = shade(i)

render_fragments[${derived.blocks}, ${derived.threadsPerBlock}](framebuffer)`;

    async function copyCode() {
        try {
            await navigator.clipboard.writeText(
                tab === "cuda" ? cudaCode : numbaCode
            );
            setCopied(true);
        } catch {
            setCopied(false);
        }
    }

    return (
        <Panel
            title="The kernel behind the picture"
            meta="one launch, one grid-stride loop"
            bodyClassName="p-0"
        >
            <div className="grid lg:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.6fr)]">
                <div className="min-w-0 border-b border-gpu-line-soft lg:border-b-0 lg:border-r">
                    <div className="flex items-center justify-between gap-3 border-b border-gpu-line-soft px-3 py-2">
                        <div
                            className="flex rounded border border-gpu-line-soft bg-gpu-inset p-0.5"
                            role="tablist"
                            aria-label="Kernel language"
                        >
                            {(
                                [
                                    { id: "cuda", label: "CUDA C" },
                                    { id: "numba", label: "Numba" },
                                ] as const
                            ).map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={tab === item.id}
                                    onClick={() => setTab(item.id)}
                                    className={cn(
                                        "rounded px-2 py-0.5 text-[10px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60",
                                        tab === item.id
                                            ? "bg-gpu-panel-2 text-gpu-teal"
                                            : "text-gpu-dim hover:text-gpu-text"
                                    )}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={copyCode}
                            className="inline-flex items-center gap-1 rounded border border-gpu-line-soft bg-gpu-inset px-1.5 py-1 text-[9px] text-gpu-muted transition-colors hover:border-gpu-teal/40 hover:text-gpu-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60"
                        >
                            {copied ? (
                                <Check
                                    className="size-3 text-gpu-teal"
                                    aria-hidden="true"
                                />
                            ) : (
                                <Copy
                                    className="size-3"
                                    aria-hidden="true"
                                />
                            )}
                            {copied ? "Copied" : "Copy"}
                        </button>
                    </div>

                    <div className="overflow-x-auto p-3">
                        {tab === "cuda" ? (
                            <div className="min-w-max">
                                <CodeRow n={1}>
                                    <Cmt>{`// launch: ${derived.blocks} blocks x ${derived.threadsPerBlock} threads = ${derived.totalThreads} threads`}</Cmt>
                                </CodeRow>
                                <CodeRow n={2}>
                                    <Kw>__global__</Kw>
                                    {" void renderFragments("}
                                    <Kw>float</Kw>
                                    {"* out) {"}
                                </CodeRow>
                                <CodeRow n={3}>
                                    {"    "}
                                    <Kw>int</Kw>
                                    {" tid = "}
                                    <Id>blockIdx.x</Id>
                                    {" * "}
                                    <Id>blockDim.x</Id>
                                    {" + "}
                                    <Id>threadIdx.x</Id>
                                    {";"}
                                </CodeRow>
                                <CodeRow n={4}>
                                    {"    "}
                                    <Kw>int</Kw>
                                    {" stride = "}
                                    <Id>gridDim.x</Id>
                                    {" * "}
                                    <Id>blockDim.x</Id>
                                    {";"}
                                </CodeRow>
                                <CodeRow n={5}> </CodeRow>
                                <CodeRow n={6}>
                                    {"    "}
                                    <Kw>for</Kw>
                                    {" ("}
                                    <Kw>int</Kw>
                                    {" i = tid; i < "}
                                    <Num>{WORKLOAD_SIZE}</Num>
                                    {"; i += stride) {"}
                                </CodeRow>
                                <CodeRow n={7}>
                                    {"        out[i] = shade(i);"}
                                </CodeRow>
                                <CodeRow n={8}>{"    }"}</CodeRow>
                                <CodeRow n={9}>{"}"}</CodeRow>
                                <CodeRow n={10}> </CodeRow>
                                <CodeRow n={11}>
                                    {"renderFragments<"}
                                    <Num>{derived.blocks}</Num>
                                    {", "}
                                    <Num>{derived.threadsPerBlock}</Num>
                                    {">>>(framebuffer);"}
                                </CodeRow>
                            </div>
                        ) : (
                            <div className="min-w-max">
                                <CodeRow n={1}>
                                    <Kw>from</Kw>
                                    {" numba "}
                                    <Kw>import</Kw>
                                    {" cuda"}
                                </CodeRow>
                                <CodeRow n={2}> </CodeRow>
                                <CodeRow n={3}>
                                    <Num>@cuda.jit</Num>
                                </CodeRow>
                                <CodeRow n={4}>
                                    <Kw>def</Kw>
                                    {" render_fragments(out):"}
                                </CodeRow>
                                <CodeRow n={5}>
                                    {"    tid = "}
                                    <Id>cuda.blockIdx.x</Id>
                                    {" * "}
                                    <Id>cuda.blockDim.x</Id>
                                    {" + "}
                                    <Id>cuda.threadIdx.x</Id>
                                </CodeRow>
                                <CodeRow n={6}>
                                    {"    stride = "}
                                    <Id>cuda.gridDim.x</Id>
                                    {" * "}
                                    <Id>cuda.blockDim.x</Id>
                                </CodeRow>
                                <CodeRow n={7}> </CodeRow>
                                <CodeRow n={8}>
                                    {"    "}
                                    <Kw>for</Kw>
                                    {" i "}
                                    <Kw>in</Kw>
                                    {" range(tid, out.size, stride):"}
                                </CodeRow>
                                <CodeRow n={9}>
                                    {"        out[i] = shade(i)"}
                                </CodeRow>
                                <CodeRow n={10}> </CodeRow>
                                <CodeRow n={11}>
                                    {"render_fragments["}
                                    <Num>{derived.blocks}</Num>
                                    {", "}
                                    <Num>{derived.threadsPerBlock}</Num>
                                    {"](" + "framebuffer)"}
                                </CodeRow>
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-3 p-4">
                    <div className="rounded-md border border-gpu-line-soft bg-gpu-inset p-3">
                        <p className="text-[10px] text-gpu-muted">
                            Address math
                        </p>
                        <p className="mt-2 whitespace-pre-wrap font-mono text-[10px] leading-5 text-gpu-text">
                            {"globalId = "}
                            <span className="text-gpu-blue">
                                blockIdx.x
                            </span>
                            {" × "}
                            <span className="text-gpu-amber">
                                {derived.threadsPerBlock}
                            </span>
                            {" + "}
                            <span className="text-gpu-blue">
                                threadIdx.x
                            </span>
                        </p>
                        <p className="whitespace-pre-wrap font-mono text-[10px] leading-5 text-gpu-text">
                            {"fragment = globalId + pass × "}
                            <span className="text-gpu-amber">
                                {formatNumber(derived.totalThreads)}
                            </span>
                        </p>
                    </div>

                    <div>
                        <p className="text-[10px] text-gpu-muted">
                            What to notice
                        </p>
                        <ul className="mt-2 space-y-2 text-[10px] leading-4 text-gpu-dim">
                            <li className="flex gap-2">
                                <span
                                    aria-hidden="true"
                                    className="mt-1.5 size-1 shrink-0 rounded-full bg-gpu-teal"
                                />
                                <span>
                                    A warp is 32 lanes. This launch retires{" "}
                                    <span className="text-gpu-text">
                                        {derived.warpsPerBlock}{" "}
                                        {derived.warpsPerBlock === 1
                                            ? "warp"
                                            : "warps"}
                                    </span>{" "}
                                    per block.
                                </span>
                            </li>
                            <li className="flex gap-2">
                                <span
                                    aria-hidden="true"
                                    className="mt-1.5 size-1 shrink-0 rounded-full bg-gpu-blue"
                                />
                                <span>
                                    {derived.blocks} blocks spread over{" "}
                                    {SM_COUNT} SMs. With{" "}
                                    {derived.residentBlocksPerSM} resident per
                                    SM, the grid runs in{" "}
                                    <span className="text-gpu-text">
                                        {derived.waves}{" "}
                                        {derived.waves === 1
                                            ? "wave"
                                            : "waves"}
                                    </span>
                                    .
                                </span>
                            </li>
                            <li className="flex gap-2">
                                <span
                                    aria-hidden="true"
                                    className="mt-1.5 size-1 shrink-0 rounded-full bg-gpu-amber"
                                />
                                <span>
                                    The stride equals the whole grid, so every
                                    thread reaches{" "}
                                    <span className="text-gpu-text">
                                        {derived.passes}{" "}
                                        {derived.passes === 1
                                            ? "fragment"
                                            : "fragments"}
                                    </span>{" "}
                                    of the target.
                                </span>
                            </li>
                        </ul>
                    </div>

                    <p className="border-t border-gpu-line-soft pt-3 text-[9px] leading-4 text-gpu-dim">
                        Warps issue in lockstep. When lanes inside one warp take
                        different branches, the warp serializes both paths. The
                        Numba tab is the same launch written for CUDA Python.
                    </p>
                </div>
            </div>
        </Panel>
    );
}
