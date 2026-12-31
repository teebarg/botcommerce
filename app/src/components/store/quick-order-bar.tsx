import { ChevronUp, ShoppingBag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { currency } from "@/utils";
import { SelectedItem } from "@/hooks/useQuickOrderSelection";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { useNavigate } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { WhatsAppIcon } from "../card/icons";
import { useConfig } from "@/providers/store-provider";
import { trackCollections } from "@/lib/analytics";

interface QuickOrderBarProps {
    items: SelectedItem[];
    onRemove: (variantId: number) => void;
    onQuantityChange: (variantId: number, quantity: number) => void;
    onClear: () => void;
    isSyncing?: boolean;
}

function buildMessage(items: SelectedItem[], origin: string): string {
    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const lines = items.map((item, index) => {
        const name = item.label ? `${item.name} (${item.label})` : item.name;
        return `${index + 1}. ${name} × ${item.quantity} — ${currency(item.price * item.quantity)}\n   ${origin}/products/${item.slug}`;
    });
    return `Hello! I'd like to order the following items:\n\n${lines.join("\n\n")}\n\nSubtotal: ${currency(
        total
    )}\n\nPlease confirm availability and delivery fee. Thank you!`;
}

export function QuickOrderBar({ items, onRemove, onQuantityChange, onClear, isSyncing = false }: QuickOrderBarProps) {
    const { whatsapp } = useConfig();
    const navigate = useNavigate();
    const [expanded, setExpanded] = useState(false);
    const [visible, setVisible] = useState(items.length > 0);
    const [exiting, setExiting] = useState(false);
    const [checkingOut, setCheckingOut] = useState(false);
    const barRef = useRef<HTMLDivElement>(null);
    const hasItems = items.length > 0;

    useEffect(() => {
        if (hasItems) {
            setVisible(true);
            setExiting(false);
            return;
        }
        setExpanded(false);
        if (!visible) return;
        setExiting(true);
        const timeout = window.setTimeout(() => {
            setVisible(false);
            setExiting(false);
        }, 220);
        return () => window.clearTimeout(timeout);
    }, [hasItems, visible]);

    useEffect(() => {
        const element = barRef.current;
        if (!visible || !element) return;
        const root = document.documentElement;
        const update = () => root.style.setProperty("--quick-bar-h", `${element.offsetHeight}px`);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);
        return () => {
            observer.disconnect();
            root.style.removeProperty("--quick-bar-h");
        };
    }, [visible]);

    if (!visible) return null;

    const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const unitCount = items.reduce((sum, item) => sum + item.quantity, 0);

    const sendToWhatsApp = () => {
        if (!items.length) return;
        trackCollections("col_whatsapp_clicked");
        const base = whatsapp ? `https://wa.me/${whatsapp}` : "https://wa.me/";
        const url = `${base}?text=${encodeURIComponent(buildMessage(items, window.location.origin))}`;
        window.open(url, "_blank", "noopener,noreferrer");
    };

    const checkoutOnWebsite = async () => {
        if (!items.length || checkingOut || isSyncing) return;
        trackCollections("col_checkout_clicked");
        setCheckingOut(true);
        try {
            setExpanded(false);
            await navigate({ to: "/checkout" });
        } finally {
            setCheckingOut(false);
        }
    };

    return (
        <>
            <div
                ref={barRef}
                className={cn(
                    "fixed inset-x-0 bottom-[calc(var(--bottom-nav-h,0px))] z-30 border-t border-border/70 bg-background/95 px-3 py-2.5 shadow-[0_-8px_28px_rgba(0,0,0,0.07)] backdrop-blur-xl supports-[backdrop-filter]:bg-background/85 transition-[bottom] duration-300 md:hidden",
                    exiting ? "animate-quick-order-exit pointer-events-none" : "animate-quick-order-enter",
                    "[html[data-chrome-hidden]_&]:-bottom-[var(--sab)]"
                )}
            >
                <div className="mx-auto flex max-w-6xl items-center gap-3">
                    <button
                        type="button"
                        onClick={() => setExpanded(true)}
                        aria-label={`Review ${items.length} selected products, subtotal ${currency(total)}`}
                        className="group min-w-0 flex-1 rounded-lg py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                        <span className="flex items-center gap-1.5 text-sm font-semibold leading-5">
                            <span className="truncate">
                                {items.length} {items.length === 1 ? "item" : "items"} in your order
                            </span>
                            <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                        </span>
                        <span className="block text-xs font-medium tabular-nums text-muted-foreground">{currency(total)} · Review order</span>
                    </button>
                    <div className="flex gap-1 items-center">
                        <Button
                            type="button"
                            size="md"
                            aria-label="Order via WhatsApp"
                            disabled={!whatsapp || !items.length || checkingOut || isSyncing}
                            onClick={sendToWhatsApp}
                            className="h-11 rounded-xl hover:bg-emerald-900 bg-emerald-800 text-white"
                        >
                            <WhatsAppIcon className="h-4 w-4" />
                            <span className="inline">WhatsApp</span>
                        </Button>
                        <Button
                            type="button"
                            size="md"
                            className="h-11 rounded-xl"
                            disabled={!items.length || checkingOut || isSyncing}
                            onClick={checkoutOnWebsite}
                        >
                            <ShoppingBag className="h-4 w-4" />
                            {checkingOut ? "Preparing checkout…" : isSyncing ? "Syncing order…" : "checkout"}
                        </Button>
                    </div>
                </div>
            </div>

            <Sheet open={expanded} onOpenChange={setExpanded}>
                <SheetContent
                    side="bottom"
                    aria-describedby="quick-order-description"
                    className="flex max-h-[70dvh] flex-col gap-0 rounded-t-2xl border-border px-0 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 md:hidden"
                >
                    <SheetHeader className="shrink-0 px-4 pb-3 pr-12 text-left">
                        <SheetTitle className="text-base">Review your order ({unitCount})</SheetTitle>
                        <SheetDescription id="quick-order-description">Check your selected products and quantities before checkout.</SheetDescription>
                    </SheetHeader>
                    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-y border-border px-4">
                        {items.map((item) => (
                            <div key={item.variantId} className="flex items-center gap-3 border-b border-border py-3 last:border-b-0">
                                {item.image ? (
                                    <img src={item.image} alt="" loading="lazy" className="h-16 w-14 shrink-0 rounded-lg bg-muted object-cover" />
                                ) : (
                                    <div className="h-16 w-14 shrink-0 rounded-lg bg-muted" />
                                )}
                                <div className="min-w-0 flex-1">
                                    <p className="line-clamp-2 text-sm font-medium">{item.name}</p>
                                    <p className="mt-0.5 text-xs text-muted-foreground">
                                        {item.label ? `${item.label} · ` : ""}
                                        {currency(item.price)} each
                                    </p>
                                    <div className="mt-2 inline-flex h-8 items-center rounded-full border bg-background">
                                        <button
                                            type="button"
                                            aria-label={`Decrease ${item.name} quantity`}
                                            disabled={item.quantity <= 1}
                                            onClick={() => onQuantityChange(item.variantId, item.quantity - 1)}
                                            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground disabled:opacity-30"
                                        >
                                            −
                                        </button>
                                        <span className="min-w-6 text-center text-xs font-semibold tabular-nums">{item.quantity}</span>
                                        <button
                                            type="button"
                                            aria-label={`Increase ${item.name} quantity`}
                                            onClick={() => onQuantityChange(item.variantId, item.quantity + 1)}
                                            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onRemove(item.variantId)}
                                    aria-label={`Remove ${item.name}`}
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className="shrink-0 space-y-3 px-4 pt-3">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-xs text-muted-foreground">Subtotal</p>
                                <p className="text-lg font-bold tabular-nums">{currency(total)}</p>
                            </div>
                            <button
                                type="button"
                                onClick={onClear}
                                className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                            >
                                Clear order
                            </button>
                        </div>
                        <div className="flex gap-2 items-center">
                            <Button
                                type="button"
                                size="lg"
                                aria-label="Order via WhatsApp"
                                disabled={!whatsapp || !items.length || checkingOut || isSyncing}
                                onClick={sendToWhatsApp}
                                className="h-12 w-full rounded-xl hover:bg-emerald-900 bg-emerald-800 text-white"
                            >
                                <WhatsAppIcon className="mr-2 h-4 w-4" />
                                <span className="inline">WhatsApp</span>
                            </Button>
                            <Button
                                type="button"
                                size="lg"
                                className="h-12 w-full rounded-xl"
                                disabled={!items.length || checkingOut || isSyncing}
                                onClick={checkoutOnWebsite}
                            >
                                <ShoppingBag className="mr-2 h-4 w-4" />
                                {checkingOut ? "Preparing checkout…" : isSyncing ? "Syncing order…" : "Continue to checkout"}
                            </Button>
                        </div>
                    </div>
                </SheetContent>
            </Sheet>
        </>
    );
}
