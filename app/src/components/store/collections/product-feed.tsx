import { InfiniteList } from "@/components/InfiniteList";
import { FeedQuery, ProductSearch } from "@/schemas";
import ProductCard from "@/components/store/products/product-card-revamped-dynamic";
import { useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { productFeedInfiniteQuery } from "@/queries/user.queries";
import NoProductsFound from "@/components/store/products/no-products";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ImageLightbox, useLightbox } from "@/components/image-lightbox-revamp";
import { useFeedUi } from "@/hooks/useFeedUi";
import { QuickOrderBar } from "@/components/store/quick-order-bar";
import { OptionsSheet } from "@/components/store/products/options-sheet";
import { cn } from "@/utils/cn";
import { toSelectedItem, useQuickOrderSelection } from "@/hooks/useQuickOrderSelection";
import FloatingActionDeck from "./floating-deck";
import { trackCollections } from "@/lib/analytics";

interface Props {
    params?: FeedQuery;
}

export function ProductFeed({ params }: Props) {
    const { data, fetchNextPage, hasNextPage, isFetchingNextPage } = useSuspenseInfiniteQuery(productFeedInfiniteQuery(params));
    const { open, setOpen } = useLightbox();
    const [selectedProduct, setSelectedProduct] = useState<ProductSearch | null>(null);
    const { view, setView } = useFeedUi({
        defaultView: "grid",
    });

    const { items, variantIds, toggle, remove, updateQuantity, clear, isSyncing } = useQuickOrderSelection();
    const [choosingProduct, setChoosingProduct] = useState<ProductSearch | null>(null);

    const products: ProductSearch[] = useMemo(() => data.pages.flatMap((page) => page.products), [data.pages]);

    const selectedItems = useMemo(() => {
        const liveById = new Map(products.map((p) => [p.slug, p]));
        return items.flatMap((item) => {
            const live = liveById.get(item.slug);
            if (!live) return [item];
            // Keep cart price/quantity/variant authoritative; enrich only the product image/id.
            return [{ ...item, id: live.id, image: live.image || item.image }];
        });
    }, [items, products]);

    useEffect(() => {
        trackCollections("col_viewed");
    }, []);

    const pageCount = data.pages.length;
    useEffect(() => {
        if (pageCount > 1) trackCollections("col_scrolled_more");
    }, [pageCount]);

    const hideNav = selectedItems.length > 0;
    useEffect(() => {
        if (!hideNav) return;
        const root = document.documentElement;
        root.dataset.quickOrder = "selecting";
        // Reveal the mobile navigation immediately if selection begins while chrome is hidden.
        root.removeAttribute("data-chrome-hidden");
        root.style.removeProperty("--chrome-visible");
        return () => {
            delete root.dataset.quickOrder;
        };
    }, [hideNav]);

    // Stable handlers: React.memo on ProductCard only helps if these keep the same identity across renders.
    const toggleRef = useRef(toggle);
    toggleRef.current = toggle;
    const handleProductClick = useCallback(
        (product: ProductSearch) => {
            trackCollections("col_photos_opened");
            setSelectedProduct(product);
            setOpen(true);
        },
        [setOpen]
    );
    const handleSelect = useCallback((product: ProductSearch) => {
        trackCollections("col_add_clicked");
        void toggleRef.current(toSelectedItem(product));
    }, []);
    const handleChoose = useCallback((product: ProductSearch) => {
        trackCollections("col_options_opened");
        setChoosingProduct(product);
    }, []);

    if (products.length === 0) {
        return <NoProductsFound />;
    }

    return (
        <>
            <FloatingActionDeck view={view} onViewChange={setView} />
            <div className={cn(selectedItems.length > 0 && "pb-[calc(var(--bottom-nav-h,0px)_+_var(--quick-bar-h,0px)_+_1rem)]")}>
                <InfiniteList hasMore={!!hasNextPage} isLoading={isFetchingNextPage} onLoadMore={fetchNextPage}>
                    <div
                        className={cn(
                            "grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-1 px-0.5",
                            view === "list" ? "grid-cols-1" : "grid-cols-2"
                        )}
                    >
                        {products.map((product: ProductSearch, index: number) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                priority={index < 4}
                                onClick={handleProductClick}
                                selected={product.variants?.some((variant) => variantIds.has(variant.id)) ?? false}
                                onSelect={handleSelect}
                                onChoose={handleChoose}
                            />
                        ))}
                    </div>
                </InfiniteList>
            </div>
            <QuickOrderBar items={selectedItems} onRemove={remove} onQuantityChange={updateQuantity} onClear={clear} isSyncing={isSyncing} />
            <OptionsSheet
                product={choosingProduct}
                open={!!choosingProduct}
                onOpenChange={(next) => !next && setChoosingProduct(null)}
                confirmLabel="Add to cart"
                showWhatsApp={false}
                selectedIds={variantIds}
                onConfirm={(variant) => {
                    if (!choosingProduct) return;
                    trackCollections("col_add_clicked");
                    void toggle(toSelectedItem(choosingProduct, variant));
                }}
            />
            <ImageLightbox
                images={selectedProduct?.images?.map((i: string, idx: number) => ({ id: idx, image: i })) || []}
                open={open}
                onOpenChange={setOpen}
                size={selectedProduct?.variants?.[0]?.size}
            />
        </>
    );
}
