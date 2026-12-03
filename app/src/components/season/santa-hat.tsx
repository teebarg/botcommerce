import { isChristmasSeason } from "@/lib/season";

/** Small Santa hat that sits on the corner of the logo tile. Renders nothing outside the season. */
export function SantaHat({ className = "" }: { className?: string }) {
    if (!isChristmasSeason()) return null;
    return (
        <svg
            viewBox="0 0 32 28"
            aria-hidden="true"
            className={`pointer-events-none absolute -top-2.5 -left-2 z-10 h-5 w-6 -rotate-[14deg] drop-shadow-sm origin-bottom-left motion-safe:animate-hat-sway ${className}`}
        >
            <path d="M4 20C5 9 13 3 24 6.500L21.500 20z" fill="#D7263D" />
            <rect x="2" y="17.500" width="22" height="7" rx="3.500" fill="#FFFFFF" stroke="#D9D9D9" strokeWidth="1" />
            <circle cx="25" cy="6.500" r="3.800" fill="#FFFFFF" stroke="#D9D9D9" strokeWidth="1" />
        </svg>
    );
}
