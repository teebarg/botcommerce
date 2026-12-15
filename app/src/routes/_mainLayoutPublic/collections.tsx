import { createFileRoute } from "@tanstack/react-router";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FilterSidebarLogic, FilterSidebarRef } from "@/components/store/filter-sidebar-logic";
import FilterChips from "@/components/store/collections/filter-chips";
import { FeedQuerySchema } from "@/schemas";
import { PageLoader } from "@/components/generic/page-loader";
import { ProductFeed } from "@/components/store/collections/product-feed";
import { Suspense } from "react";
import { productFeedInfiniteQuery } from "@/queries/user.queries";
import { useAutoHideChrome } from "@/hooks/useAutoHideChrome";
import { APP_URL } from "@/utils";
import { seo } from "@/utils/seo";
import { ChristmasBanner } from "@/components/season/christmas-banner";

export const Route = createFileRoute("/_mainLayoutPublic/collections")({
    validateSearch: FeedQuerySchema,
    beforeLoad: ({ search }) => ({ search }),
    loader: ({ context: { queryClient, search } }) => {
        return queryClient.fetchInfiniteQuery(productFeedInfiniteQuery(search));
    },
    head: ({ loaderData, match }) => {
        const shopName = match.context.config.shop_name;
        const firstPage = loaderData?.pages?.[0];
        const firstProduct = firstPage?.products?.[0];
        const rawImage = firstProduct?.image || firstProduct?.images?.[0];
        return {
            meta: [
                ...seo({
                    title: `Product Collections | ${shopName}`,
                    description: "Browse our full product collection.",
                    url: `${APP_URL}/collections`,
                    image: rawImage,
                }),
            ],
        };
    },
    component: RouteComponent,
});

function RouteComponent() {
    const search = Route.useSearch();
    const sidebarRef = useRef<FilterSidebarRef>(null);
    useAutoHideChrome({ enabled: true });

    return (
        <div className="max-w-8xl mx-auto w-full">
            <div className="flex gap-6">
                <aside className="h-[calc(100vh-6rem)] w-80 hidden md:flex flex-col overflow-hidden sticky top-24">
                    <div className="w-full pb-2">
                        <h2 className="font-semibold">FILTER & SORT</h2>
                    </div>
                    <ScrollArea className="flex-1 px-2 py-2">
                        <FilterSidebarLogic ref={sidebarRef} />
                    </ScrollArea>
                    <div className="p-4 border-t border-border space-y-2">
                        <Button className="w-full rounded-full" onClick={() => sidebarRef.current?.apply()}>
                            Apply filters
                        </Button>
                        <Button className="w-full rounded-full" variant="ghost" onClick={() => sidebarRef.current?.clear()}>
                            Clear all
                        </Button>
                    </div>
                </aside>
                <main className="w-full flex-1 relative rounded-xl">
                    <ChristmasBanner />
                    <FilterChips />
                    <Suspense fallback={<PageLoader variant="grid" containerClassName="gap-0" itemClassName="rounded-none" />}>
                        <ProductFeed params={{ ...search }} />
                    </Suspense>
                </main>
            </div>
        </div>
    );
}
