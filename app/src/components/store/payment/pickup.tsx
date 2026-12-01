import { usePlaceOrder } from "@/hooks/useCart";
import { currency } from "@/utils";
import { PayFooter } from "./pay-footer";

interface PickupProps {
    amount: number;
    canContinue: boolean;
    hint?: string | null;
    onSuccess?: () => void;
}

const Pickup: React.FC<PickupProps> = ({ amount, canContinue, hint }) => {
    const placeOrder = usePlaceOrder();

    return (
        <>
            <div className="flex-1" />
            <PayFooter
                label={`Place order · pay ${currency(amount)} at pickup`}
                isLoading={placeOrder.isPending}
                disabled={!canContinue}
                hint={hint}
                onClick={() => placeOrder.mutate()}
            />
        </>
    );
};

export default Pickup;
