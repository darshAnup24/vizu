export const WARP_SIZE = 32;
export const WORKLOAD_COLS = 64;
export const WORKLOAD_ROWS = 32;
export const WORKLOAD_SIZE = WORKLOAD_COLS * WORKLOAD_ROWS;

export const MIN_BLOCKS = 1;
export const MAX_BLOCKS = 24;
export const THREAD_OPTIONS = [32, 64, 128, 256, 512, 1024] as const;

export const SM_COUNT = 4;
export const MAX_BLOCKS_PER_SM = 4;
export const MAX_THREADS_PER_SM = 2048;

export type ThreadState = "queued" | "active" | "done";
export type ColorMode = "block" | "warp";

export interface Derived {
    blocks: number;
    threadsPerBlock: number;
    totalThreads: number;
    warpsPerBlock: number;
    totalWarps: number;
    passes: number;
    activeThreads: number;
    utilization: number;
    residentBlocksPerSM: number;
    occupancy: number;
    capacity: number;
    waves: number;
    totalSteps: number;
}

export interface Placement {
    wave: number;
    sm: number;
    slot: number;
}

export interface Preset {
    name: string;
    blocks: number;
    threadsPerBlock: number;
    note: string;
}

export const PRESETS: Preset[] = [
    {
        name: "Lone warp",
        blocks: 1,
        threadsPerBlock: 32,
        note: "One warp, one block",
    },
    {
        name: "Small tile",
        blocks: 4,
        threadsPerBlock: 64,
        note: "Two warps per block",
    },
    {
        name: "Balanced",
        blocks: 8,
        threadsPerBlock: 128,
        note: "Four warps per block",
    },
    {
        name: "Wide grid",
        blocks: 24,
        threadsPerBlock: 64,
        note: "Every block gets work",
    },
];

/**
 * Palette used to distinguish blocks (and warps) in the grid, inspector and
 * workload canvas. Ordered warm-to-cool so neighbouring blocks stay legible.
 */
export const BLOCK_COLORS = [
    "#ff9a8a",
    "#ffb86b",
    "#f4d35e",
    "#b8e986",
    "#7ee0a3",
    "#5fe3cf",
    "#59d8d8",
    "#6cc6ff",
    "#8ea6ff",
    "#b79bff",
    "#e59bff",
    "#ff94c2",
];

export function blockColor(index: number): string {
    return BLOCK_COLORS[((index % BLOCK_COLORS.length) + BLOCK_COLORS.length) % BLOCK_COLORS.length];
}

export function warpColor(globalWarp: number): string {
    // Spread consecutive warps further around the wheel so stripes stay visible.
    return BLOCK_COLORS[(globalWarp * 5) % BLOCK_COLORS.length];
}

export function derive(blocks: number, threadsPerBlock: number): Derived {
    const totalThreads = blocks * threadsPerBlock;
    const warpsPerBlock = Math.ceil(threadsPerBlock / WARP_SIZE);
    const totalWarps = blocks * warpsPerBlock;
    const passes = Math.ceil(WORKLOAD_SIZE / totalThreads);
    const activeThreads = Math.min(totalThreads, WORKLOAD_SIZE);
    const utilization = activeThreads / totalThreads;

    // A deliberately small, legible model of an SM: four block slots and
    // 2,048 resident threads, whichever limit is hit first.
    const residentBlocksPerSM = Math.max(
        1,
        Math.min(
            MAX_BLOCKS_PER_SM,
            Math.floor(MAX_THREADS_PER_SM / threadsPerBlock)
        )
    );
    const occupancy = Math.min(
        1,
        (residentBlocksPerSM * threadsPerBlock) / MAX_THREADS_PER_SM
    );
    const capacity = SM_COUNT * residentBlocksPerSM;
    const waves = Math.ceil(blocks / capacity);
    const totalSteps = waves * warpsPerBlock;

    return {
        blocks,
        threadsPerBlock,
        totalThreads,
        warpsPerBlock,
        totalWarps,
        passes,
        activeThreads,
        utilization,
        residentBlocksPerSM,
        occupancy,
        capacity,
        waves,
        totalSteps,
    };
}

export function placementFor(block: number, capacity: number): Placement {
    const wave = Math.floor(block / capacity);
    const index = block % capacity;
    return {
        wave,
        sm: index % SM_COUNT,
        slot: Math.floor(index / SM_COUNT),
    };
}

export function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

/** How many warps in this block have retired at a given simulation step. */
export function warpsRetired(block: number, step: number, derived: Derived): number {
    const { wave } = placementFor(block, derived.capacity);
    const waveStart = wave * derived.warpsPerBlock;
    return clamp(step - waveStart, 0, derived.warpsPerBlock);
}

export function blockThreadState(
    block: number,
    step: number,
    derived: Derived
): ThreadState {
    const { wave } = placementFor(block, derived.capacity);
    const waveStart = wave * derived.warpsPerBlock;
    if (step >= waveStart + derived.warpsPerBlock) return "done";
    if (step < waveStart) return "queued";
    return "active";
}

export function warpState(
    block: number,
    warp: number,
    step: number,
    derived: Derived
): ThreadState {
    const { wave } = placementFor(block, derived.capacity);
    const waveStart = wave * derived.warpsPerBlock;
    if (step >= waveStart + derived.warpsPerBlock) return "done";
    if (step < waveStart) return "queued";
    const retired = step - waveStart;
    if (warp < retired) return "done";
    if (warp === retired) return "active";
    return "queued";
}

export function threadIsDone(
    block: number,
    warp: number,
    step: number,
    derived: Derived
): boolean {
    return warpState(block, warp, step, derived) === "done";
}

export function fragmentsForThread(tid: number, derived: Derived): number[] {
    const fragments: number[] = [];
    for (let i = tid; i < WORKLOAD_SIZE; i += derived.totalThreads) {
        fragments.push(i);
    }
    return fragments;
}

/** True when this block's first thread still lands inside the target. */
export function blockHasWork(block: number, derived: Derived): boolean {
    return block * derived.threadsPerBlock < WORKLOAD_SIZE;
}

/** Total fragments computed by all lanes of one block across every pass. */
export function fragmentCountForBlock(
    block: number,
    derived: Derived
): number {
    const start = block * derived.threadsPerBlock;
    const end = Math.min(
        start + derived.threadsPerBlock,
        derived.totalThreads
    );
    let count = 0;
    for (let pass = 0; pass < derived.passes; pass++) {
        const low = start + pass * derived.totalThreads;
        if (low >= WORKLOAD_SIZE) break;
        const high = Math.min(
            end + pass * derived.totalThreads,
            WORKLOAD_SIZE
        );
        count += high - low;
    }
    return count;
}

/** The block that computes a given workload fragment. */
export function blockForFragment(fragment: number, derived: Derived): number {
    const tid = fragment % derived.totalThreads;
    return Math.floor(tid / derived.threadsPerBlock);
}

export function warpForThread(tid: number, derived: Derived): number {
    const lane = tid % derived.threadsPerBlock;
    return Math.floor(lane / WARP_SIZE);
}

export function globalWarpForThread(tid: number, derived: Derived): number {
    const block = Math.floor(tid / derived.threadsPerBlock);
    return block * derived.warpsPerBlock + warpForThread(tid, derived);
}

export function currentWave(step: number, derived: Derived): number {
    if (derived.totalSteps === 0) return 0;
    return Math.min(
        derived.waves - 1,
        Math.floor(step / Math.max(1, derived.warpsPerBlock))
    );
}

export function formatNumber(value: number): string {
    return value.toLocaleString("en-US");
}

export function hexToRgb(hex: string): [number, number, number] {
    const normalized = hex.replace("#", "");
    const full =
        normalized.length === 3
            ? normalized
                  .split("")
                  .map((c) => c + c)
                  .join("")
            : normalized;
    return [
        parseInt(full.slice(0, 2), 16),
        parseInt(full.slice(2, 4), 16),
        parseInt(full.slice(4, 6), 16),
    ];
}

export function rgba(hex: string, alpha: number): string {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function shade(hex: string, factor: number): string {
    const [r, g, b] = hexToRgb(hex);
    return `rgb(${Math.round(r * factor)}, ${Math.round(
        g * factor
    )}, ${Math.round(b * factor)})`;
}
