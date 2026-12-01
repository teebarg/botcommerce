import type React from "react";
import { useEffect, useRef } from "react";
import { Plus } from "lucide-react";
import { RadioGroup } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import type { Address, Cart } from "@/schemas";
import { useUserAddresses } from "@/hooks/useAddress";
import SheetDrawer from "@/components/sheet-drawer";
import { useOverlayTriggerState } from "react-stately";
import CheckoutAddressForm from "../checkout-address-form";
import { PageLoader } from "@/components/generic/page-loader";
import { AddressCard } from "./address-card";
import { omit } from "@/utils";
import { useCheckoutSelection } from "@/hooks/useCart";

interface AddressStepProps {
    cart: Cart;
}

const AddressStep: React.FC<AddressStepProps> = ({ cart }) => {
    const state = useOverlayTriggerState({});
    const { data, isLoading } = useUserAddresses();
    const addresses = data?.addresses ?? [];
    const { mutate: saveSelection } = useCheckoutSelection();
    const didAutoSelect = useRef(false);

    const selected = cart.shipping_address;
    const selectedId = selected?.id?.toString() ?? "";

    const selectAddress = (addr: Address) => {
        // The cart needs a contact number too. If it doesn't have one yet, reuse the one on the
        // address so the customer isn't asked for the same thing twice on the next screen.
        const adoptPhone = !cart.phone && addr.phone ? addr.phone : undefined;
        saveSelection({
            update: {
                shipping_address: omit(addr, ["created_at"]) as any,
                ...(adoptPhone ? { phone: adoptPhone } : {}),
            },
            patch: {
                shipping_address: addr,
                shipping_address_id: addr.id,
                ...(adoptPhone ? { phone: adoptPhone } : {}),
            },
        });
    };

    // Returning customers: addresses come back newest first, so the most recently added one
    // is the best guess. Pre-select it; they can switch with one tap.
    useEffect(() => {
        if (didAutoSelect.current || isLoading || selected || addresses.length === 0) return;
        didAutoSelect.current = true;
        selectAddress(addresses[0]);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoading, selected, addresses.length]);

    if (isLoading) {
        return <PageLoader variant="radio" rows={3} className="px-0" />;
    }

    return (
        <section className="space-y-3">
            <h2 className="text-lg font-bold">Deliver to</h2>

            {addresses.length === 0 ? (
                // First order: no saved addresses yet, so show the form right here instead of
                // hiding it behind a button.
                <div className="rounded-2xl border border-border bg-card p-4">
                    <CheckoutAddressForm inline cart={cart} />
                </div>
            ) : (
                <>
                    <RadioGroup
                        variant="address"
                        value={selectedId}
                        onValueChange={(id: string) => {
                            const addr = addresses.find((a) => a.id.toString() === id);
                            if (addr) selectAddress(addr);
                        }}
                    >
                        {addresses.map((addr: Address) => (
                            <AddressCard key={addr.id} address={addr} />
                        ))}
                    </RadioGroup>
                    <SheetDrawer
                        open={state.isOpen}
                        title="New address"
                        trigger={
                            <Button variant="outline" className="w-full h-auto p-4 rounded-2xl border border-dashed text-accent">
                                <Plus className="w-5 h-5" />
                                <span className="font-medium">Add new address</span>
                            </Button>
                        }
                        onOpenChange={state.setOpen}
                    >
                        <CheckoutAddressForm cart={cart} onClose={state.close} />
                    </SheetDrawer>
                </>
            )}
        </section>
    );
};

export default AddressStep;
