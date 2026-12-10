import React from "react";
import type { ProductSearch } from "@/schemas/product";
import { cn } from "@/utils/cn";
import { Badge } from "@/components/ui/badge";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { Check, Maximize2, Plus } from "lucide-react";
import { getPriceInfo, productOptions } from "@/lib/variant";
import LazyImage from "@/components/LazyImage";
import { PriceLabel } from "../price-label";
import { useProductAttributes } from "@/hooks/useProductAttributes";
import { Link, useNavigate } from "@tanstack/react-router";

interface ProductCardProps {
    product: ProductSearch;
    className?: string;
    onClick?: (product: ProductSearch) => void;
    selected?: boolean;
    onSelect?: (product: ProductSearch) => void;
    onChoose?: (product: ProductSearch) => void;
    priority?: boolean;
}

/** Image-first card. Real <a href> for SEO; plain tap adds to cart; long press / Details / modified click open the page. */
const ProductCard: React.FC<ProductCardProps> = ({ product, className, onClick, selected = false, onSelect, onChoose, priority = false }) => {
    const { attributes } = useProductAttributes(product?.variants);
    const navigate = useNavigate();
    const pressTimer = useRef<number | null>(null);
    const pressStart = useRef<{ x: number; y: number } | null>(null);
    const suppressClick = useRef(false);
    const lastPointerType = useRef<string>("mouse");
    const priceInfo = useMemo(() => getPriceInfo(product), [product]);
    const { hasDiscount, discountLabel } = priceInfo;
    const outOfStock = !product.in_stock;
    const showDiscountBadge = !outOfStock && hasDiscount;
    const hasChoices = productOptions(product).length > 0 && (product.variants?.length ?? 0) > 1;

    const activate = useCallback(() => {
        if (hasChoices) onChoose?.(product);
        else onSelect?.(product);
    }, [hasChoices, onChoose, onSelect, product]);

    const cancelLongPress = useCallback(() => {
        if (pressTimer.current !== null) {
            window.clearTimeout(pressTimer.current);
            pressTimer.current = null;
        }
    }, []);
    const startLongPress = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
        lastPointerType.current = event.pointerType;
        if (event.pointerType !== "touch" || outOfStock) return;
        if (event.target instanceof Element && event.target.closest("button")) return;
        pressStart.current = { x: event.clientX, y: event.clientY };
        suppressClick.current = false;
        cancelLongPress();
        pressTimer.current = window.setTimeout(() => {
            suppressClick.current = true;
            navigate({ to: "/products/$slug", params: { slug: product.slug } });
        }, 520);
    }, [cancelLongPress, navigate, outOfStock, product.slug]);
    const moveLongPress = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
        if (!pressStart.current) return;
        if (Math.hypot(event.clientX - pressStart.current.x, event.clientY - pressStart.current.y) > 10) cancelLongPress();
    }, [cancelLongPress]);
    const endLongPress = useCallback(() => {
        cancelLongPress();
        pressStart.current = null;
    }, [cancelLongPress]);
    useEffect(() => endLongPress, [endLongPress]);

    /** Plain pointer tap = add to cart. Everything else behaves like a normal link. */
    const handleLinkClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
        if (suppressClick.current) {
            suppressClick.current = false;
            event.preventDefault();
            return;
        }
        const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
        const keyboardOrAT = event.detail === 0; // Enter on a focused link / screen reader activation
        if (modified || keyboardOrAT || outOfStock) return; // let the router navigate
        event.preventDefault();
        activate();
    };

    return (
        <div
            id={`product-${product.id}`}
            onPointerDown={startLongPress}
            onPointerMove={moveLongPress}
            onPointerUp={endLongPress}
            onPointerCancel={endLongPress}
            // Only block the native touch menu; keep right-click "open in new tab" on desktop
            onContextMenu={(event) => { if (lastPointerType.current === "touch") event.preventDefault(); }}
            className={cn(
                "relative overflow-hidden bg-muted touch-pan-y select-none",
                "[content-visibility:auto] [contain-intrinsic-size:auto_280px]",
                "transition-[box-shadow,transform] duration-200 active:scale-[0.985]",
                outOfStock && "opacity-65 grayscale",
                className,
            )}
        >
            <LazyImage src={product.image} alt={product.name} aspect="4/5.6" priority={priority} />

            {/* Crawlable stretched link covering the card */}
            <Link
                to="/products/$slug"
                params={{ slug: product.slug }}
                preload={false}
                draggable={false}
                onClick={handleLinkClick}
                className={cn("absolute inset-0 z-[5] [-webkit-touch-callout:none]", !outOfStock && "cursor-pointer")}
            >
                <span className="sr-only">{product.name}</span>
            </Link>

            {outOfStock && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                    <span className="rounded-full bg-foreground px-3.5 py-1.5 text-xs font-medium tracking-wide text-background">Sold out</span>
                </div>
            )}

            {!outOfStock && (
                <button
                    type="button"
                    aria-label={`${selected ? "Remove" : "Add"} ${product.name} ${selected ? "from cart" : "to cart"}`}
                    aria-pressed={selected}
                    onClick={activate}
                    className={cn("absolute right-2.5 top-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full border shadow-sm transition-all",
                        selected ? "border-emerald-700 bg-emerald-700 text-white" : "border-white/50 bg-black/50 text-white")}
                >
                    {selected ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </button>
            )}

            {!outOfStock && onClick && (
                <button type="button" aria-label={`View photos of ${product.name}`} onClick={() => onClick(product)}
                    className="absolute right-2 bottom-2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white">
                    <Maximize2 className="h-4 w-4" />
                </button>
            )}

            <div className={cn("pointer-events-none absolute inset-x-0 bottom-0 z-10 px-2 pb-2 pt-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent", outOfStock && "from-black/50")}>
                {product.is_new && <Badge variant="success" className="mt-1 w-fit uppercase tracking-wider" type="sm">New</Badge>}
                <div className="mt-1 flex flex-wrap gap-1">
                    {attributes.slice(0, 3).map((attr: string, index: number) => <span key={index} className="rounded-xs bg-white/15 px-1.5 py-0.5 text-[9px] font-medium text-white/90">{attr}</span>)}
                    {attributes.length > 3 && <span className="px-1 text-[9px] font-medium text-white/70">+{attributes.length - 3}</span>}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <PriceLabel info={priceInfo} tone="light" size="lg" />
                    {showDiscountBadge && <span className="rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-medium text-destructive-foreground">{discountLabel}</span>}
                </div>
            </div>
        </div>
    );
};

export default React.memo(ProductCard);