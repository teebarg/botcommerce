import type React from "react";
import { useState } from "react";
import DeliveryStep from "./delivery-step";
import PaymentStep from "./payment-step";
import CheckoutStepIndicator from "./checkout-step-indicator";
import { isDeliveryReady } from "./checkout-utils";
import type { Cart } from "@/schemas";

export type CheckoutStep = "delivery" | "payment";

interface CheckoutFlowProps {
    cart: Omit<Cart, "refundable_amount" | "refunded_total">;
}

const CheckoutFlow: React.FC<CheckoutFlowProps> = ({ cart }) => {
    const deliveryReady = isDeliveryReady(cart);

    // Returning customers whose cart already has a delivery method + address land straight on
    // payment. Delivery stays one tap away (step indicator or "Change" on the payment step).
    const [currentStep, setCurrentStep] = useState<CheckoutStep>(() => (deliveryReady ? "payment" : "delivery"));

    // If delivery stops being valid while on payment (e.g. the address was removed), go back.
    const activeStep: CheckoutStep = currentStep === "payment" && !deliveryReady ? "delivery" : currentStep;

    const completedSteps: CheckoutStep[] = deliveryReady ? ["delivery"] : [];
    const reachableSteps: CheckoutStep[] = deliveryReady ? ["delivery", "payment"] : ["delivery"];

    return (
        <div className="w-full flex-1 flex flex-col overflow-hidden">
            <CheckoutStepIndicator
                completedSteps={completedSteps}
                reachableSteps={reachableSteps}
                currentStep={activeStep}
                onStepClick={setCurrentStep}
            />
            {activeStep === "delivery" ? (
                <DeliveryStep cart={cart} onComplete={() => setCurrentStep("payment")} />
            ) : (
                <PaymentStep cart={cart} onBack={() => setCurrentStep("delivery")} />
            )}
        </div>
    );
};

export default CheckoutFlow;
