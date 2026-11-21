import Image from "next/image";
import Link from "next/link";

export function GpuHeader() {
    return (
        <header className="sticky top-0 z-40 border-b border-gpu-line bg-gpu-bg/90 backdrop-blur-md">
            <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-4 px-4 lg:px-6">
                <Link
                    href="/"
                    className="flex shrink-0 items-center gap-2.5 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60"
                >
                    <Image
                        src="/logo.png"
                        alt=""
                        width={80}
                        height={80}
                        className="h-8 w-auto"
                    />
                    <span className="text-[15px] font-semibold tracking-tight text-gpu-text">
                        VisuWorld
                    </span>
                </Link>

                <nav
                    aria-label="Primary"
                    className="flex items-center gap-1 text-[12px]"
                >
                    <Link
                        href="/"
                        className="rounded-md px-2.5 py-1.5 text-gpu-muted transition-colors hover:bg-gpu-panel-2 hover:text-gpu-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60"
                    >
                        Studio
                    </Link>
                    <Link
                        href="/gallery"
                        className="rounded-md px-2.5 py-1.5 text-gpu-muted transition-colors hover:bg-gpu-panel-2 hover:text-gpu-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gpu-teal/60"
                    >
                        Gallery
                    </Link>
                    <span
                        aria-current="page"
                        className="rounded-md border border-gpu-line bg-gpu-panel-2 px-2.5 py-1.5 font-medium text-gpu-teal"
                    >
                        GPU lab
                    </span>
                </nav>
            </div>
        </header>
    );
}
