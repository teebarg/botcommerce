import { Link } from "@tanstack/react-router";
import { useConfig } from "@/providers/store-provider";
import { isChristmasSeason } from "@/lib/season";

type ChristmasBannerProps = {
    title?: string;
    text?: string;
    /** Optional link shown on the right, e.g. { to: "/collections", label: "Shop" } */
    cta?: { to: string; label: string };
    className?: string;
};

const BULB_COLORS = ["#F2B84B", "#FBF6EA", "#7BD3A0", "#FF8FA3"];
const BULBS = Array.from({ length: 14 }, (_, i) => ({
    color: BULB_COLORS[i % BULB_COLORS.length],
    delay: (i * 230) % 1600,
    drop: i % 2 === 0 ? 0 : 3,
}));

/** String of twinkling lights hanging along the top edge. */
function Lights() {
    return (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-5">
            <span className="absolute inset-x-0 top-[3px] h-px bg-black/35" />
            <div className="relative flex justify-between px-2">
                {BULBS.map((b, i) => (
                    <span
                        key={i}
                        className="mt-[3px] block h-2.5 w-1.5 rounded-full motion-safe:animate-bulb"
                        style={{
                            backgroundColor: b.color,
                            boxShadow: `0 0 7px 1px ${b.color}`,
                            animationDelay: `${b.delay}ms`,
                            transform: `translateY(${b.drop}px)`,
                        }}
                    />
                ))}
            </div>
        </div>
    );
}

function Tree() {
    return (
        <svg viewBox="0 0 32 36" aria-hidden="true" className="relative h-9 w-8 flex-none">
            <rect x="14" y="31" width="4" height="4" rx="1" fill="#8B5E3C" />
            <path d="M16 19L27 31H5z" fill="#5FBF86" />
            <path d="M16 12L25 24H7z" fill="#7BD3A0" />
            <path d="M16 6L23 16H9z" fill="#9BE3B8" />
            <circle cx="12" cy="28" r="1.4" fill="#F2B84B" />
            <circle cx="20" cy="27" r="1.4" fill="#FBF6EA" />
            <circle cx="16" cy="21" r="1.3" fill="#D7263D" />
            <circle cx="13.500" cy="15" r="1.1" fill="#F2B84B" />
            <path
                d="M16 0.500C16.300 3 17.500 4.200 20 4.500C17.500 4.800 16.300 6 16 8.500C15.700 6 14.500 4.800 12 4.500C14.500 4.200 15.700 3 16 0.500z"
                fill="#F2B84B"
                className="origin-center [transform-box:fill-box] motion-safe:animate-twinkle"
            />
        </svg>
    );
}

/** Festive strip: twinkling lights, a tree, and a candy-cane edge. Renders nothing outside the season. */
export function ChristmasBanner({ title, text = "Order early so it arrives in time.", cta, className = "mb-3 rounded-xl" }: ChristmasBannerProps) {
    const { shop_name } = useConfig();
    if (!isChristmasSeason()) return null;
    return (
        <div
            role="note"
            className={`relative flex items-center gap-3 overflow-hidden bg-gradient-to-r from-[#8F1A2F] via-[#B3213B] to-[#8F1A2F] px-3.5 pb-4 pt-6 text-white ${className}`}
        >
            <Lights />
            <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/20 to-transparent motion-safe:animate-shine-sweep motion-reduce:hidden"
            />
            <Tree />
            <p className="relative flex-1 text-[12.5px] leading-snug text-white/90">
                <span className="block font-display text-[15px] font-bold leading-tight text-white">
                    {title ?? `Season Greetings from ${shop_name}`}
                </span>
                {text}
            </p>
            {cta && (
                <Link
                    to={cta.to}
                    className="relative flex-none rounded-full bg-[#F2B84B] px-3.5 py-1.5 text-xs font-semibold text-[#2A1A05] active:scale-95"
                >
                    {cta.label}
                </Link>
            )}
            <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-1"
                style={{ backgroundImage: "repeating-linear-gradient(135deg, #FFFFFF 0 6px, #D7263D 6px 12px)" }}
            />
        </div>
    );
}
