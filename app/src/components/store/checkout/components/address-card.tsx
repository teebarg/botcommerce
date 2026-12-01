import { RadioGroupItem } from "@/components/ui/radio-group";
import { Edit3, Phone } from "lucide-react";
import { useOverlayTriggerState } from "react-stately";
import type { Address } from "@/schemas";
import { Button } from "@/components/ui/button";
import SheetDrawer from "@/components/sheet-drawer";
import AddressForm from "../../account/address-form";
import { prettyPhone } from "./checkout-utils";

interface AddressItemProp {
    address: Address;
}

/**
 * A selectable address in checkout. Editing is available (a typo found at the last minute is
 * common), but deleting is intentionally not: it lives in Account > Addresses, so it can't be
 * hit by accident right next to the thing the customer is trying to select.
 */
export const AddressCard: React.FC<AddressItemProp> = ({ address }) => {
    const state = useOverlayTriggerState({});
    const fullName = [address.first_name, address.last_name].filter(Boolean).join(" ");

    return (
        <RadioGroupItem value={String(address.id)} variant="address">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-foreground">{fullName}</span>
                        {address.label && (
                            <span className="text-xs font-medium px-1.5 py-0.5 rounded-md bg-secondary text-muted-foreground">{address.label}</span>
                        )}
                    </div>
                    <p className="text-muted-foreground text-xs mt-0.5 break-words">
                        {address.address_1}
                        {address.state ? `, ${address.state}` : ""}
                    </p>
                    {address.phone && (
                        <p className="flex items-center gap-1.5 text-muted-foreground text-xs mt-0.5">
                            <Phone className="w-3 h-3" />
                            <span>{prettyPhone(address.phone)}</span>
                        </p>
                    )}
                </div>
                <SheetDrawer
                    open={state.isOpen}
                    title="Edit address"
                    trigger={
                        <Button
                            size="iconOnly"
                            variant="ghost"
                            aria-label="Edit address"
                            className="text-muted-foreground shrink-0"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <Edit3 />
                        </Button>
                    }
                    onOpenChange={state.setOpen}
                >
                    <AddressForm mode="edit" address={address} onClose={state.close} />
                </SheetDrawer>
            </div>
        </RadioGroupItem>
    );
};
