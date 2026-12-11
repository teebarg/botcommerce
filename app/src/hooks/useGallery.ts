import { type InfiniteData, type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Message, PaginatedGalleryImages } from "@/schemas";
import { api } from "@/utils/api";

type ImageMetadataInput = { imageId: number; input: any };
type BulkUpdateInput = { imageIds: number[]; input: any; variantStructure?: { options: unknown[]; variants: unknown[] } };
type BulkUploadInput = { urls: string[] };

type GalleryCache = InfiniteData<PaginatedGalleryImages>;
type GallerySnapshot = [QueryKey, GalleryCache | undefined][];

const GALLERY_KEY = ["gallery"];

function useRefreshCatalog() {
    const qc = useQueryClient();
    return () =>
        Promise.all([
            qc.invalidateQueries({ queryKey: GALLERY_KEY }),
            qc.invalidateQueries({ queryKey: ["products"] }),
        ]);
}

export const useCreateImageMetadata = () => {
    const refresh = useRefreshCatalog();
    return useMutation({
        mutationFn: async ({ imageId, input }: ImageMetadataInput) => await api.post<Message>(`/gallery/${imageId}/metadata`, input),
        onSuccess: () => {
            toast.success("Image metadata created");
            return refresh();
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to create image metadata");
        },
    });
};

export const useUpdateImageMetadata = () => {
    const refresh = useRefreshCatalog();
    return useMutation({
        mutationFn: async ({ imageId, input }: ImageMetadataInput) => await api.patch<Message>(`/gallery/${imageId}/metadata`, input),
        onSuccess: () => {
            toast.success("Image metadata updated");
            return refresh();
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to update image metadata");
        },
    });
};

export const useBulkDeleteGalleryImages = () => {
    const qc = useQueryClient();
    return useMutation<Message, any, { imageIds: number[] }, { snapshot: GallerySnapshot }>({
        mutationFn: async ({ imageIds }) => await api.post<Message>(`/gallery/bulk-delete`, { files: imageIds }),
        onMutate: async ({ imageIds }) => {
            // Stop any in-flight gallery fetch from overwriting the optimistic state.
            await qc.cancelQueries({ queryKey: GALLERY_KEY });
            const snapshot = qc.getQueriesData<GalleryCache>({ queryKey: GALLERY_KEY });
            const ids = new Set(imageIds);
            qc.setQueriesData<GalleryCache>({ queryKey: GALLERY_KEY }, (old) =>
                old
                    ? {
                        ...old,
                        pages: old.pages.map((page) => ({
                            ...page,
                            items: page.items.filter((img) => !ids.has(img.id)),
                        })),
                    }
                    : old
            );
            return { snapshot };
        },
        onError: (error, _vars, context) => {
            context?.snapshot.forEach(([key, data]) => qc.setQueryData(key, data));
            toast.error("Failed to delete images", { description: error?.message || "Failed to delete images, contact support" });
        },
    });
};

export const useBulkProductUpdate = () => {
    return useMutation({
        mutationFn: async ({ imageIds, input, variantStructure }: BulkUpdateInput) =>
            await api.patch<Message>("/gallery/bulk-update", { image_ids: imageIds, data: input, variant_structure: variantStructure }),
        onError: (error: any) => {
            toast.error(error.message || "Failed to start bulk metadata");
        },
    });
};

export const useBulkUploadImages = () => {
    const refresh = useRefreshCatalog();
    return useMutation({
        mutationFn: async (payload: BulkUploadInput) => await api.post<Message>("/gallery/bulk-upload", { urls: payload.urls }),
        onSuccess: () => {
            toast.success("images saved");
            return refresh();
        },
        onError: (error: any) => {
            toast.error(error.message || "Failed to save bulk image URLs");
        },
    });
};