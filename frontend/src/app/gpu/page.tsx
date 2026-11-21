import type { Metadata } from "next";
import GpuLab from "./GpuLab";

export const metadata: Metadata = {
    title: "GPU Execution Lab – VisuWorld",
    description:
        "Change a CUDA-style launch and watch threads, warps, blocks and SMs divide a rendering workload.",
};

export default function GpuPage() {
    return <GpuLab />;
}
