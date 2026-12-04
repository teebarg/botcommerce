import type React from "react";
import { LayoutGrid, Square } from "lucide-react";
import MobileFilter from "@/components/store/mobile-filter";
import ShareButton from "@/components/share";
import { useLocation } from "@tanstack/react-router";
import { cn } from "@/utils/cn";
import { type FeedView } from "@/hooks/useFeedUi";

interface FloatingActionDeckProps {
    view: FeedView;
    onViewChange: (view: FeedView) => void;
}

export const FloatingActionDeck: React.FC<FloatingActionDeckProps> = ({ view, onViewChange }) => {
    const location = useLocation();
    const show = location.pathname.startsWith("/collections");
    if (!show) return null;

    const next: FeedView = view === "list" ? "grid" : "list";
    const ViewIcon = next === "grid" ? LayoutGrid : Square;

    return (
        <div
            aria-label="Collection actions"
            role="group"
            className={cn(
                "fixed right-3.5 z-40 flex flex-col items-center gap-2.5 md:hidden",
                "transition-all duration-300 motion-reduce:transition-none",
                "[html[data-chrome-hidden]_&]:pointer-events-none [html[data-chrome-hidden]_&]:translate-y-3 [html[data-chrome-hidden]_&]:opacity-0"
            )}
            style={{ bottom: "calc(var(--bottom-nav-h, 0px) + var(--quick-bar-h, 0px) + 1rem)" }}
        >
            <ShareButton />
            <button
                type="button"
                onClick={() => onViewChange(next)}
                aria-label={next === "grid" ? "Switch to grid view" : "Switch to single-column view"}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-border/80 bg-background/95 text-foreground shadow-lg backdrop-blur transition-transform active:scale-95"
            >
                <ViewIcon className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </button>
            <MobileFilter />
        </div>
    );
};

export default FloatingActionDeck;
