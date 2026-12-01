import type React from "react";
import { MapPin, Store, Truck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDeliveryOptions } from "@/hooks/useApi";
import { useConfig } from "@/providers/store-provider";
import { currency } from "@/utils";
import type { Cart, DeliveryOption } from "@/schemas";

interface DeliverySummaryProps {
    cart: Cart;
    /** Takes the customer back to the delivery step. */
    onChange?: () => void;
}

const FALLBACK_NAME: Record<string, string> = {
    STANDARD: "Standard delivery",
    EXPRESS: "Express delivery",
    PICKUP: "Store pickup",
};

/**
 * Read-only recap of what was chosen on the delivery step, shown on the payment step so the
 * customer can confirm where it's going (and what it costs) at the moment they pay.
 */
const DeliverySummary: React.FC<DeliverySummaryProps> = ({ cart, onChange }) => {
    const { data } = useDeliveryOptions();
    const { address: storeAddress } = useConfig();
    const method = cart.shipping_method;
    if (!method) return null;

    const option = data?.find((o: DeliveryOption) => o.method === method);
    const Icon = method === "PICKUP" ? Store : method === "EXPRESS" ? Zap : Truck;
    const addr = cart.shipping_address;
    const recipient = addr ? [addr.first_name, addr.last_name].filter(Boolean).join(" ") : "";
    const fee = cart.shipping_fee ?? 0;

    return (
        <div className="rounded-xl border border-border bg-card p-3 flex items-start gap-3">
            <Icon className="h-5 w-5 mt-0.5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold">{option?.name ?? FALLBACK_NAME[method] ?? "Delivery"}</p>
                    <p className="text-sm font-medium shrink-0">{fee === 0 ? "Free" : currency(fee)}</p>
                </div>
                {option?.duration && <p className="text-xs text-muted-foreground">{option.duration}</p>}
                {method === "PICKUP" ? (
                    storeAddress && (
                        <p className="flex items-start gap-1.5 text-xs text-muted-foreground mt-1.5">
                            <MapPin className="h-3.5 w-3.5 mt-px shrink-0" />
                            <span className="break-words">{storeAddress}</span>
                        </p>
                    )
                ) : (
                    addr && (
                        <p className="flex items-start gap-1.5 text-xs text-muted-foreground mt-1.5">
                            <MapPin className="h-3.5 w-3.5 mt-px shrink-0" />
                            <span className="break-words">
                                {[recipient, addr.address_1, addr.state].filter(Boolean).join(", ")}
                            </span>
                        </p>
                    )
                )}
            </div>
            {onChange && (
                <Button type="button" variant="ghost" size="sm" className="bg-transparent text-accent -mr-1.5 shrink-0" onClick={onChange}>
                    Change
                </Button>
            )}
        </div>
    );
};

export default DeliverySummary;
