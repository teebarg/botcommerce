import { useInfiniteQuery } from "@tanstack/react-query";
import { useMemo } from "react";

interface InfiniteResourceOptions<TData, TItem> {
    queryKey: unknown[];
    queryFn: (cursor?: string) => Promise<TData>;
    getItems: (data: TData) => TItem[];
    getNextCursor: (data: TData) => string | undefined | null;
    staleTime?: number;
}

export function useInfiniteResource<TData, TItem>({
    queryKey,
    queryFn,
    getItems,
    getNextCursor,
    staleTime = 1000 * 60 * 30,
}: InfiniteResourceOptions<TData, TItem>) {
    const query = useInfiniteQuery<TData>({
        queryKey,
        queryFn: ({ pageParam }) => queryFn(pageParam as string | undefined),
        initialPageParam: undefined,
        getNextPageParam: (lastPage) => getNextCursor(lastPage) ?? undefined,
        staleTime,
        refetchOnMount: false,
    });

    // Memoized: a fresh array every render would defeat every useMemo/memo downstream.
    // getItems is expected to be a pure selector, so it is intentionally not a dependency.
    // biome-ignore lint/correctness/useExhaustiveDependencies: see above
    const items = useMemo(() => query.data?.pages.flatMap((page) => getItems(page)) ?? [], [query.data]);

    return {
        ...query,
        items,
    };
}