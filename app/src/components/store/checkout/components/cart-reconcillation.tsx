import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Package, AlertTriangle } from "lucide-react";
import type { Cart, CartItem } from "@/schemas";
import { currency } from "@/utils";
import CartSummary from "../../cart/cart-summary";
import CartItemComponent from "../../cart/cart-item";
import { cn } from "@/utils/cn";

interface OrderReconciliationProps {
    cart: Cart;
}

/**
 * Mobile order summary (on larger screens the sidebar does this job).
 * Collapsed by default so the payment choice stays near the top of the screen, but the total is always
 * visible, and it opens itself when something needs attention (an item went out of stock).
 */
export function OrderReconciliation({ cart }: OrderReconciliationProps) {
    const items = cart.items ?? [];
    const outOfStockItems = items.filter((item: CartItem) => item.variant?.status === "OUT_OF_STOCK");
    const isBlocked = outOfStockItems.length > 0;
    const [expanded, setExpanded] = useState(isBlocked);

    useEffect(() => {
        if (isBlocked) setExpanded(true);
    }, [isBlocked]);

    return (
        <div className="space-y-2 md:hidden">
            {isBlocked && (
                <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-destructive">Action required</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {outOfStockItems.length === 1
                                ? "1 item in your cart is out of stock."
                                : `${outOfStockItems.length} items in your cart are out of stock.`}{" "}
                            Remove {outOfStockItems.length === 1 ? "it" : "them"} to continue.
                        </p>
                    </div>
                </div>
            )}

            <div className="rounded-xl border border-border bg-card overflow-hidden">
                <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpanded((p) => !p)}
                    className="w-full flex items-center justify-between px-4 py-3 text-left"
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <Package className="w-4 h-4 text-muted-foreground shrink-0" />
                        <span className="text-sm font-medium">Order summary</span>
                        <span className="text-xs text-muted-foreground">
                            ({items.length} {items.length === 1 ? "item" : "items"})
                        </span>
                        {isBlocked && (
                            <span className="text-xs bg-destructive/10 text-destructive px-1.5 py-0.5 rounded-md font-medium">
                                {outOfStockItems.length} unavailable
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-semibold">{currency(cart.total)}</span>
                        {expanded ? (
                            <ChevronUp className="w-4 h-4 text-muted-foreground" />
                        ) : (
                            <ChevronDown className="w-4 h-4 text-muted-foreground" />
                        )}
                    </div>
                </button>

                <div className={cn("border-t border-border", !expanded && "hidden")}>
                    <div className="max-h-[45vh] overflow-y-auto bg-card">
                        {items.map((item: CartItem) => (
                            <CartItemComponent key={item.variant_id} item={item} />
                        ))}
                    </div>
                    <CartSummary className="rounded-none border-0 border-t" />
                </div>
            </div>
        </div>
    );
}
