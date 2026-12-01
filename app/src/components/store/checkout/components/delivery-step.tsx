import React from "react";
import { Truck, Store, ChevronRight, Zap } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { useDeliveryOptions } from "@/hooks/useApi";
import { currency } from "@/utils";
import { type Cart, type DeliveryOption } from "@/schemas";
import { useCheckoutSelection } from "@/hooks/useCart";
import { PageLoader } from "@/components/generic/page-loader";
import PickupCard from "./pickup-card";
import AddressStep from "./address-step";
import { isDeliveryReady } from "./checkout-utils";

interface DeliveryStepProps {
    cart: Cart;
    onComplete?: () => void;
}

const DeliveryStep: React.FC<DeliveryStepProps> = ({ cart, onComplete }) => {
    const { data, isPending } = useDeliveryOptions();
    const deliveryOptions = data?.filter((item: DeliveryOption) => item.is_active);
    const { mutate: saveSelection } = useCheckoutSelection();
    const didAutoSelect = React.useRef(false);

    const selectOption = React.useCallback(
        (item: DeliveryOption) => {
            // Shipping is the only thing that changes the total here, so we can show the new total
            // instantly. When wallet credit is applied the server recalculates it, so we wait for that.
            const total = cart.wallet_used > 0 ? cart.total : Math.max(0, cart.total - (cart.shipping_fee ?? 0) + item.amount);
            saveSelection({
                update: { shipping_method: item.id },
                patch: { shipping_method: item.method, shipping_fee: item.amount, total },
            });
        },
        [cart.total, cart.shipping_fee, cart.wallet_used, saveSelection]
    );

    // Start the customer with a sensible choice already made: home delivery if it's offered,
    // otherwise whatever is available. They can still change it, but most people just continue.
    React.useEffect(() => {
        if (didAutoSelect.current || !deliveryOptions?.length || cart.shipping_method) return;
        didAutoSelect.current = true;
        selectOption(deliveryOptions.find((o: DeliveryOption) => o.method !== "PICKUP") ?? deliveryOptions[0]);
    }, [deliveryOptions, cart.shipping_method, selectOption]);

    const handleChange = (value: string) => {
        const item = deliveryOptions?.find((o: DeliveryOption) => o.method === value);
        if (item) selectOption(item);
    };

    const canContinue = isDeliveryReady(cart);

    let hint: string | null = null;
    if (!cart.shipping_method) hint = "Choose how you'd like to receive your order";
    else if (!canContinue) hint = "Add or choose a delivery address to continue";

    if (isPending) {
        return <PageLoader variant="radio" rows={4} className="px-4" />;
    }

    return (
        <>
            <div className="space-y-5 px-4 flex-1 slide-in overflow-auto pb-4">
                <section className="space-y-3">
                    <h2 className="text-lg font-bold">How should we get it to you?</h2>
                    <RadioGroup value={cart.shipping_method ?? ""} variant="delivery" onValueChange={handleChange}>
                        {deliveryOptions?.map((option: DeliveryOption) => (
                            <RadioGroupItem key={option.id} value={option.method} variant="delivery">
                                <div className="flex items-center space-x-3 w-full">
                                    {option.method === "PICKUP" ? (
                                        <Store className="h-5 w-5" />
                                    ) : option.method === "EXPRESS" ? (
                                        <Zap className="h-5 w-5" />
                                    ) : (
                                        <Truck className="h-5 w-5" />
                                    )}
                                    <div className="flex-1 text-left">
                                        <h3 className="font-semibold text-md">{option.name}</h3>
                                        <p className="text-muted-foreground text-xs">{option.duration}</p>
                                    </div>
                                    <p className="font-semibold">{option.amount === 0 ? "Free" : currency(option.amount)}</p>
                                </div>
                            </RadioGroupItem>
                        ))}
                    </RadioGroup>
                </section>

                {cart.shipping_method === "PICKUP" && <PickupCard />}
                {(cart.shipping_method === "STANDARD" || cart.shipping_method === "EXPRESS") && <AddressStep cart={cart} />}
            </div>

            <div className="sheet-footer sticky bottom-0 !pb-[calc(var(--sab)+1rem)] flex-col md:flex-row md:items-center">
                {hint && <p className="text-xs text-muted-foreground text-center md:text-right md:flex-1">{hint}</p>}
                <Button
                    size="lg"
                    onClick={() => canContinue && onComplete?.()}
                    disabled={!canContinue}
                    className="rounded-full text-sm font-semibold w-full md:w-auto md:px-10"
                >
                    Continue to payment
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
        </>
    );
};

export default DeliveryStep;
