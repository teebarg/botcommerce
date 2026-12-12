import type React from "react";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import type { Product, ProductImage, ProductVariant } from "@/schemas";
import { Button } from "@/components/ui/button";
import { useUpdateVariant } from "@/hooks/useProduct";
import { ClientOnly, useRouteContext } from "@tanstack/react-router";
import { ProductVariantActions } from "@/components/products/product-variant-actions";
import ShareButton from "@/components/share";
import { ConfirmDrawer } from "@/components/generic/confirm-drawer";
import { useOverlayTriggerState } from "react-stately";
import { WishlistButton } from "./WishlistButton";
import { ProductImage as ProductImageComponent } from "./ProductImage";
import { cn } from "@/utils/cn";
import { variantLabel } from "@/lib/variant";

interface Props {
    product: Product;
}

const ProductView: React.FC<Props> = ({ product }) => {
    const confirmState = useOverlayTriggerState({});
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);

    const images = product.images ?? [];
    const currentImage = images[currentImageIndex]?.image;
    const outOfStock = !product.in_stock;

    const { isAdmin } = useRouteContext({ strict: false });
    const updateVariant = useUpdateVariant(false);

    const changeImage = (index: number) => {
        setImageLoaded(false);
        setImageError(false);
        setCurrentImageIndex(index);
    };

    const handleMarkVariantOutOfStock = async (variant: ProductVariant) => {
        if (!variant?.id) return;

        const previousInventory = typeof variant.inventory === "number" ? variant.inventory : 0;

        updateVariant
            .mutateAsync({ id: variant.id, inventory: 0 })
            .then(() => {
                toast.success(`Variant ${variant.sku} marked out of stock`, {
                    action: {
                        label: "Undo",
                        onClick: async () => {
                            await updateVariant.mutateAsync({
                                id: variant.id,
                                inventory: previousInventory,
                            });
                        },
                    },
                    duration: 10000,
                    onAutoClose: () => window.location.reload(),
                    onDismiss: () => window.location.reload(),
                });
            })
            .finally(() => confirmState.close());
    };

    return (
        <div className="max-w-6xl mx-auto w-full md:py-8 md:px-4 md:grid md:grid-cols-2 md:gap-12 md:items-start">
            <div>
                <div className="relative aspect-square md:aspect-gallery md:rounded-xl md:overflow-hidden md:sticky md:top-16 max-h-[50rem] bg-muted">
                    {!imageLoaded && <img src="/placeholder.jpg" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover" />}

                    {currentImage && !imageError && (
                        <img
                            key={currentImage}
                            src={currentImage}
                            alt={product.name}
                            decoding="async"
                            loading="eager"
                            fetchPriority="high"
                            onLoad={() => setImageLoaded(true)}
                            onError={() => {
                                setImageError(true);
                                setImageLoaded(true);
                            }}
                            className={cn(
                                "absolute inset-0 w-full h-full object-cover transition-opacity duration-300",
                                imageLoaded ? "opacity-100" : "opacity-0",
                                outOfStock && "opacity-60 grayscale"
                            )}
                        />
                    )}

                    {product.in_stock && <WishlistButton productId={product.id} className="absolute right-3 top-3" />}

                    {product.is_new && (
                        <span className="absolute top-4 left-4 md:top-6 md:left-6 px-3 py-1 bg-foreground text-background text-xs font-semibold rounded-full">
                            New
                        </span>
                    )}

                    {images.length > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={() => changeImage((currentImageIndex - 1 + images.length) % images.length)}
                                aria-label="Previous image"
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/90 border border-border flex items-center justify-center hover:bg-background transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>

                            <button
                                type="button"
                                onClick={() => changeImage((currentImageIndex + 1) % images.length)}
                                aria-label="Next image"
                                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-background/90 border border-border flex items-center justify-center hover:bg-background transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </>
                    )}
                </div>

                {images.length > 1 && (
                    <div className="mt-1 flex gap-1.5 overflow-x-auto">
                        {images.map((image: ProductImage, index: number) => (
                            <button
                                key={index}
                                type="button"
                                onClick={() => changeImage(index)}
                                aria-label={`View image ${index + 1}`}
                                aria-pressed={index === currentImageIndex}
                                className={cn("shrink-0 border", index === currentImageIndex ? "border-foreground" : "border-border")}
                            >
                                <ProductImageComponent src={image.image} alt="" className="h-20 w-16 md:h-36 md:w-28" />
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="py-6 px-4 md:px-0 space-y-5">
                <div>
                    <div className="flex items-center justify-between gap-2">
                        <h1 className="text-lg font-display font-semibold text-foreground">{product.name}</h1>

                        <div className="shrink-0">
                            <ShareButton text="Check out this product!" />
                        </div>
                    </div>
                </div>

                <ClientOnly>
                    {isAdmin && product.in_stock ? (
                        <div className="rounded-xl border border-border overflow-hidden">
                            {product.variants?.map((v) => (
                                <div
                                    key={v.id}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-b border-border last:border-0"
                                >
                                    {v.inventory > 0 && (
                                        <ConfirmDrawer
                                            open={confirmState.isOpen}
                                            onOpenChange={confirmState.setOpen}
                                            trigger={
                                                <Button size="sm" variant="destructive" className="rounded-full">
                                                    Mark out of stock ({variantLabel(v)})
                                                </Button>
                                            }
                                            onClose={confirmState.close}
                                            onConfirm={() => handleMarkVariantOutOfStock(v)}
                                            title="Mark out of stock"
                                            description="Are you sure you want to mark this variant as out of stock?"
                                            confirmText="Confirm"
                                            isLoading={updateVariant.isPending}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : null}
                </ClientOnly>

                <ProductVariantActions key={product.id} product={product} />

                <div className="pt-4 border-t border-border">
                    <p className="text-xs font-medium tracking-widest uppercase text-muted-foreground mb-2">Description</p>
                    <p className="text-sm text-muted-foreground leading-relaxed">{product.description}</p>
                </div>
            </div>
        </div>
    );
};

export default ProductView;
