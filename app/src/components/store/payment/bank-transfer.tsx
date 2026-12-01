import { currency } from "@/utils";
import { usePlaceOrder } from "@/hooks/useCart";
import BankDetails from "../checkout/components/bank-details";
import { PayFooter } from "./pay-footer";

interface BankTransferProps {
    amount: number;
    canContinue: boolean;
    hint?: string | null;
    onSuccess?: () => void;
}

const BankTransfer: React.FC<BankTransferProps> = ({ amount, canContinue, hint }) => {
    const placeOrder = usePlaceOrder();

    return (
        <>
            <div className="mx-4 flex-1">
                <BankDetails amount={amount} />
            </div>
            {/* This button places the order; the transfer itself happens in the customer's bank app. */}
            <PayFooter
                label={`Place order · ${currency(amount)}`}
                isLoading={placeOrder.isPending}
                disabled={!canContinue}
                hint={hint}
                onClick={() => placeOrder.mutate()}
            />
        </>
    );
};

export default BankTransfer;
