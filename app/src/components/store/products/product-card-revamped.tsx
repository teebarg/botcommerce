import type React from "react";
import type { ProductSearch } from "@/schemas/product";
import { Link } from "@tanstack/react-router";
import { cn } from "@/utils/cn";
import { Badge } from "@/components/ui/badge";
import { useMemo } from "react";
import { AddToCartButton } from "./AddToCartButton";
import { defaultVariant, getPriceInfo } from "@/lib/variant";
import { WishlistButton } from "./WishlistButton";
import { PriceLabel } from "../price-label";
import { useProductAttributes } from "@/hooks/useProductAttributes";
import LazyImage from "@/components/LazyImage";

interface ProductCardProps {
    product: ProductSearch;
    className?: string;
    onClick?: () => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, className, onClick }) => {
    const { attributes } = useProductAttributes(product?.variants);
    const priceInfo = useMemo(() => getPriceInfo(product), [product]);
    const { hasDiscount, discountLabel } = priceInfo;
    const outOfStock = !product.in_stock;
    const showDiscountBadge = !outOfStock && hasDiscount;

    const variant = useMemo(() => defaultVariant(product), [product]);

    return (
        <Link
            to="/products/$slug"
            params={{ slug: product.slug }}
            className={cn("block w-full rounded-xl overflow-hidden border border-border group", className)}
            preload={false}
        >
            <div className="relative aspect-gallery">
                <div
                    onClick={(e) => {
                        if (outOfStock) return;
                        e.stopPropagation();
                        e.preventDefault();
                        onClick?.();
                    }}
                    className="relative w-full h-full overflow-hidden bg-muted"
                >
                    <LazyImage src={product.image} alt={product.name} aspect="4/5.6" priority={false} />
                </div>

                {showDiscountBadge && (
                    <span className="absolute top-2 left-2 bg-destructive text-destructive-foreground text-2xs font-medium px-2 py-1 rounded-full">
                        {discountLabel}
                    </span>
                )}
                {product?.is_new && (
                    <Badge
                        variant="success"
                        className={cn("absolute left-2 w-fit uppercase tracking-wider", showDiscountBadge ? "top-10" : "top-2")}
                        type="sm"
                    >
                        New
                    </Badge>
                )}

                {product.in_stock && <WishlistButton productId={product.id} className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3" />}

                {outOfStock && (
                    <>
                        <div className="absolute inset-0 bg-black/55" />
                        <div className="absolute inset-0 flex items-center justify-center">
                            <span className="bg-foreground text-background text-2xs font-medium px-3.5 py-1.5 rounded-full tracking-wide">
                                Sold out
                            </span>
                        </div>
                    </>
                )}

                <div
                    className={cn(
                        "absolute bottom-0 inset-x-0 pt-4 pb-2 px-2 bg-gradient-to-t",
                        outOfStock ? "from-black/40 to-transparent" : "from-black/80 via-black/40 to-transparent"
                    )}
                >
                    <div className="sr-only">{product.name}</div>
                    {attributes.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                            {attributes.slice(0, 3).map((attr: string, index: number) => (
                                <span key={index} className="rounded-xs bg-black/40 px-1.5 py-0.5 text-[9px] font-medium text-white">
                                    {attr}
                                </span>
                            ))}
                            {attributes.length > 3 && <span className="px-1 text-[9px] font-medium text-white/70">+{attributes.length - 3}</span>}
                        </div>
                    )}
                    <div className="flex items-start gap-1.5">
                        <PriceLabel info={priceInfo} tone="light" />
                    </div>
                </div>
            </div>
            <AddToCartButton product={product} productVariant={variant} />
        </Link>
    );
};

export default ProductCard;
