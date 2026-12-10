import type React from "react";
import { useRef } from "react";
import { SlidersHorizontal } from "lucide-react";
import Overlay from "@/components/overlay";
import { useOverlayTriggerState } from "react-stately";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useRouterState } from "@tanstack/react-router";
import { FilterSidebarLogic, FilterSidebarRef } from "./filter-sidebar-logic";
import { useSearch } from "@tanstack/react-router";
import { cn } from "@/utils/cn";

interface MobileFilterProps {}

type Filters = {
    ages: string;
    sizes: string;
    colors: string;
    cat_ids: string;
    collections: string;
    sort: "min_price:asc" | "min_price:desc" | "id:desc";
    width: string | undefined;
    length: string | undefined;
    max_price: string | undefined;
    min_price: string | undefined;
    attribute_filters: string | undefined;
};

const DEFAULTS: Filters = {
    ages: "",
    sizes: "",
    colors: "",
    cat_ids: "",
    collections: "",
    sort: "id:desc",
    width: undefined,
    length: undefined,
    max_price: "50000",
    min_price: "1",
    attribute_filters: undefined,
};

function parseFilters(search: Record<string, unknown>): Filters {
    return {
        ages: search.ages as string,
        sizes: search.sizes as string,
        colors: search.colors as string,
        cat_ids: search.cat_ids as string,
        collections: search.collections as string,
        sort: (search.sort as "min_price:asc" | "min_price:desc" | "id:desc") || "id:desc",
        width: search.width as string,
        length: search.length as string,
        max_price: search.max_price as string,
        min_price: search.min_price as string,
        attribute_filters: search.attribute_filters as string,
    };
}

function countActiveFilters(filters: Filters): number {
    let count = 0;
    if (filters.ages && filters.ages !== DEFAULTS.ages) count++;
    if (filters.sizes && filters.sizes !== DEFAULTS.sizes) count++;
    if (filters.colors && filters.colors !== DEFAULTS.colors) count++;
    if (filters.cat_ids && filters.cat_ids !== DEFAULTS.cat_ids) count++;
    if (filters.collections && filters.collections !== DEFAULTS.collections) count++;
    if (filters.sort && filters.sort !== DEFAULTS.sort) count++;
    if (filters.width && filters.width !== DEFAULTS.width) count++;
    if (filters.length && filters.length !== DEFAULTS.length) count++;
    if (filters.max_price && filters.max_price !== DEFAULTS.max_price) count++;
    if (filters.min_price && filters.min_price !== DEFAULTS.min_price) count++;
    if (filters.attribute_filters) {
        try {
            const selected = JSON.parse(filters.attribute_filters) as Record<string, unknown>;
            count += Object.values(selected).filter((values) => Array.isArray(values) && values.length > 0).length;
        } catch {
            // Ignore malformed legacy query values.
        }
    }
    return count;
}

const MobileFilter: React.FC<MobileFilterProps> = ({}) => {
    const { location } = useRouterState();
    const filterState = useOverlayTriggerState({});
    const sidebarRef = useRef<FilterSidebarRef>(null);
    const search = useSearch({ strict: false }) as Record<string, unknown>;
    const activeCount = countActiveFilters(parseFilters(search));

    const filterRoutes = ["/collections", "/search"];

    const showFilter = filterRoutes.some((route) => location.pathname.startsWith(route));

    if (!showFilter) {
        return null;
    }

    return (
        <Overlay
            open={filterState.isOpen}
            title={
                <div className="flex items-center justify-between w-full">
                    <h2 className="font-semibold">FILTER & SORT</h2>
                </div>
            }
            trigger={
                <button
                    className={cn(
                        "relative flex h-11 w-11 items-center justify-center rounded-full border shadow-lg backdrop-blur transition-transform active:scale-95",
                        activeCount > 0 ? "border-foreground bg-foreground text-background" : "border-border/80 bg-background/95 text-foreground"
                    )}
                    aria-label="Open filters"
                >
                    <SlidersHorizontal className="h-[18px] w-[18px]" strokeWidth={1.9} />
                    {activeCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 px-1 items-center justify-center rounded-full bg-primary text-[9px] font-black text-primary-foreground border-2 border-background">
                            {activeCount}
                        </span>
                    )}
                </button>
            }
            onOpenChange={filterState.setOpen}
            side="left"
        >
            <div className="flex-1 flex flex-col overflow-hidden">
                <ScrollArea className="flex-1 px-6">
                    <FilterSidebarLogic ref={sidebarRef} onClose={filterState.close} />
                </ScrollArea>
                <div className="flex justify-center gap-2 p-4 border-t border-border">
                    <Button className="w-full rounded-full py-6" onClick={() => sidebarRef.current?.apply()}>
                        Apply
                    </Button>
                    <Button className="w-full rounded-full py-6" variant="destructive" onClick={() => sidebarRef.current?.clear()}>
                        Clear
                    </Button>
                </div>
            </div>
        </Overlay>
    );
};

export default MobileFilter;
