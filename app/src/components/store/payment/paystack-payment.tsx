import { ShieldCheck } from "lucide-react";
import { currency } from "@/utils";
import { usePlaceOrder } from "@/hooks/useCart";
import { PayFooter } from "./pay-footer";

interface PaystackPaymentProps {
    amount: number;
    canContinue: boolean;
    hint?: string | null;
}

export function PaystackPayment({ amount, canContinue, hint }: PaystackPaymentProps) {
    const placeOrder = usePlaceOrder();

    return (
        <>
            <div className="px-4 mt-4 flex-1">
                <div className="rounded-xl bg-card p-4">
                    <div className="flex items-center gap-2 mb-1.5">
                        <ShieldCheck className="h-4 w-4 text-primary" />
                        <h4 className="text-sm font-medium">Secure payment with Paystack</h4>
                    </div>
                    <p className="text-sm text-muted-foreground">
                        {`You'll pay on Paystack's secure page, then come straight back here. Your card details never touch our servers.`}
                    </p>
                </div>
            </div>
            <PayFooter
                label={`Pay ${currency(amount)}`}
                // isPending stays true while the payment page is being prepared, so the button can't be
                // double-tapped, and it resets on failure (a manual "loading" flag would get stuck).
                isLoading={placeOrder.isPending}
                disabled={!canContinue}
                hint={hint}
                onClick={() => placeOrder.mutate()}
            />
        </>
    );
}
