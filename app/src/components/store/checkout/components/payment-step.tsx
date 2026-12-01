import React from "react";
import { paymentInfoMap } from "@/utils/constants";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Cart, PaymentMethod } from "@/schemas";
import { useCheckoutSelection } from "@/hooks/useCart";
import { PaystackPayment } from "@/components/store/payment/paystack-payment";
import BankTransfer from "@/components/store/payment/bank-transfer";
import Pickup from "@/components/store/payment/pickup";
import { useConfig } from "@/providers/store-provider";
import DiscountCode from "./discount-code";
import CartContactForm from "../contact";
import { ZeroPayment } from "../../payment/zero-payment";
import WalletDeduction from "./wallet-deduction";
import DeliverySummary from "./delivery-summary";
import { OrderReconciliation } from "./cart-reconcillation";
import { ShoppingBag } from "lucide-react";
import { Link } from "@tanstack/react-router";

interface PaymentStepProps {
    cart: Cart | null;
    onBack?: () => void;
}

// Shown in this order; the first available one is pre-selected.
const METHOD_ORDER: PaymentMethod[] = [PaymentMethod.PAYSTACK, PaymentMethod.BANK_TRANSFER, PaymentMethod.CASH_ON_DELIVERY];

const METHOD_DESCRIPTION: Partial<Record<PaymentMethod, string>> = {
    [PaymentMethod.PAYSTACK]: "Card, bank transfer or USSD · confirmed instantly",
    [PaymentMethod.BANK_TRANSFER]: "Transfer from your bank app · we confirm it manually",
};

const PaymentStep: React.FC<PaymentStepProps> = ({ cart, onBack }) => {
    const { payment_paystack, payment_bank, payment_cash } = useConfig();
    const { mutate: saveSelection } = useCheckoutSelection();

    const hasOutOfStock = cart?.items?.some((item) => item.variant?.status === "OUT_OF_STOCK") ?? false;
    const isCartEmpty = (cart?.items?.length ?? 0) === 0;
    const isFree = (cart?.total ?? 0) < 1;

    // Pay-at-pickup only makes sense when the customer is collecting in store.
    const available = React.useMemo(
        () =>
            METHOD_ORDER.filter((method) => {
                if (method === PaymentMethod.PAYSTACK) return payment_paystack === "true";
                if (method === PaymentMethod.BANK_TRANSFER) return payment_bank === "true";
                return payment_cash === "true" && cart?.shipping_method === "PICKUP";
            }),
        [payment_paystack, payment_bank, payment_cash, cart?.shipping_method]
    );

    const selectMethod = React.useCallback(
        (method: PaymentMethod) => saveSelection({ update: { payment_method: method }, patch: { payment_method: method } }),
        [saveSelection]
    );

    // Pre-select a valid payment method so the pay button is ready as soon as the screen opens.
    // This also corrects a stale choice (e.g. "pay at pickup" left over after switching to home delivery).
    // It runs once per set of available methods, so a failed save can't trigger a retry loop.
    const lastAutoKey = React.useRef("");
    const current = cart?.payment_method;
    React.useEffect(() => {
        if (isCartEmpty || isFree || available.length === 0) return;
        const key = available.join(",");
        if (lastAutoKey.current === key) return;
        lastAutoKey.current = key;
        if (!current || !available.includes(current)) selectMethod(available[0]);
    }, [available, current, isCartEmpty, isFree, selectMethod]);

    // Only ever show the pay button for a method that's actually valid right now.
    const activeMethod = cart?.payment_method && available.includes(cart.payment_method) ? cart.payment_method : undefined;
    const showPay = Boolean(cart) && !isCartEmpty && !hasOutOfStock && !isFree;

    // Why the pay button is disabled (if it is), in plain words.
    const blockReason = hasOutOfStock
        ? "Remove out-of-stock items to continue"
        : !cart?.phone
          ? "Add your phone number to continue"
          : !activeMethod
            ? "Choose a payment method"
            : null;
    const canContinue = blockReason === null;

    return (
        <div className="flex-1 flex flex-col overflow-y-auto slide-in">
            <div className="space-y-4 px-4 pb-2">
                <h2 className="text-lg font-bold">Review & pay</h2>

                {isCartEmpty && (
                    <div className="rounded-xl border border-border bg-card px-4 py-6 flex flex-col items-center text-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                            <ShoppingBag className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <div>
                            <p className="text-sm font-medium">Your cart is empty</p>
                            <p className="text-xs text-muted-foreground mt-1">Add items to your cart before continuing to payment.</p>
                        </div>
                        <Link
                            to="/collections"
                            className="mt-1 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium px-5 py-2 transition-opacity hover:opacity-90"
                        >
                            Continue shopping
                        </Link>
                    </div>
                )}

                {!isCartEmpty && cart && (
                    <>
                        <OrderReconciliation cart={cart} />
                        <DeliverySummary cart={cart} onChange={onBack} />
                        <CartContactForm />
                        <DiscountCode />
                        <WalletDeduction cart={cart} />

                        {!hasOutOfStock &&
                            (isFree ? (
                                <ZeroPayment />
                            ) : (
                                <section className="slide-in space-y-2">
                                    <h3 className="text-sm font-semibold">Pay with</h3>
                                    <RadioGroup
                                        className="grid grid-cols-1 md:grid-cols-3 gap-2"
                                        value={activeMethod ?? ""}
                                        onValueChange={(value: string) => selectMethod(value as PaymentMethod)}
                                    >
                                        {available.map((method) => (
                                            <RadioGroupItem key={method} value={method} variant="payment">
                                                <div className="flex items-center gap-3">
                                                    <div className="shrink-0">{paymentInfoMap[method]?.icon}</div>
                                                    <div className="text-left">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <span className="font-semibold text-md">{paymentInfoMap[method]?.title}</span>
                                                            {method === PaymentMethod.PAYSTACK && available.length > 1 && (
                                                                <span className="text-2xs font-medium uppercase tracking-wide bg-accent/10 text-accent px-1.5 py-0.5 rounded">
                                                                    Fastest
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="text-sm text-muted-foreground">
                                                            {METHOD_DESCRIPTION[method] ?? paymentInfoMap[method]?.description}
                                                        </div>
                                                    </div>
                                                </div>
                                            </RadioGroupItem>
                                        ))}
                                    </RadioGroup>
                                </section>
                            ))}
                    </>
                )}
            </div>

            {showPay && cart && activeMethod === PaymentMethod.PAYSTACK && (
                <PaystackPayment amount={cart.total} canContinue={canContinue} hint={blockReason} />
            )}
            {showPay && cart && activeMethod === PaymentMethod.BANK_TRANSFER && (
                <BankTransfer amount={cart.total} canContinue={canContinue} hint={blockReason} />
            )}
            {showPay && cart && activeMethod === PaymentMethod.CASH_ON_DELIVERY && (
                <Pickup amount={cart.total} canContinue={canContinue} hint={blockReason} />
            )}
        </div>
    );
};

export default PaymentStep;
