import React from "react";
import { Check } from "lucide-react";
import type { CheckoutStep } from "./checkout-flow";
import { cn } from "@/utils/cn";

interface CheckoutStepIndicatorProps {
    currentStep: CheckoutStep;
    /** Steps that are finished (shown with a tick). */
    completedSteps: CheckoutStep[];
    /** Steps the customer is allowed to jump to. */
    reachableSteps: CheckoutStep[];
    onStepClick: (step: CheckoutStep) => void;
}

const stepLabels: Record<CheckoutStep, string> = {
    delivery: "Delivery",
    payment: "Payment",
};

const CheckoutStepIndicator: React.FC<CheckoutStepIndicatorProps> = ({ currentStep, completedSteps, reachableSteps, onStepClick }) => {
    const steps: CheckoutStep[] = ["delivery", "payment"];
    const currentIndex = steps.indexOf(currentStep);

    return (
        <nav aria-label="Checkout progress" className="px-4 py-3 bg-background/60">
            <ol className="flex items-center">
                {steps.map((step, idx) => {
                    const isCompleted = completedSteps.includes(step);
                    const isActive = currentStep === step;
                    const isClickable = reachableSteps.includes(step) && !isActive;
                    const isFilled = isCompleted || isActive;

                    return (
                        <React.Fragment key={step}>
                            <li className="flex items-center gap-2">
                                <button
                                    type="button"
                                    aria-current={isActive ? "step" : undefined}
                                    disabled={!isClickable}
                                    onClick={() => onStepClick(step)}
                                    className={cn(
                                        "relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold font-display transition-all duration-300",
                                        isFilled
                                            ? "bg-gradient-primary text-accent-foreground shadow-[0_0_16px_hsl(var(--accent)/0.3)]"
                                            : "bg-secondary text-muted-foreground",
                                        isClickable ? "cursor-pointer" : "cursor-default"
                                    )}
                                >
                                    {isCompleted && !isActive ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : idx + 1}
                                </button>
                                <span
                                    className={cn(
                                        "text-xs transition-colors duration-300",
                                        isActive ? "text-foreground font-semibold" : "text-muted-foreground"
                                    )}
                                >
                                    {stepLabels[step]}
                                </span>
                            </li>

                            {idx < steps.length - 1 && (
                                <div aria-hidden className="mx-3 h-[3px] flex-1 rounded-full bg-secondary overflow-hidden">
                                    <div
                                        className={cn(
                                            "h-full bg-gradient-primary transition-all duration-500 ease-out",
                                            idx < currentIndex || isCompleted ? "w-full" : "w-0"
                                        )}
                                    />
                                </div>
                            )}
                        </React.Fragment>
                    );
                })}
            </ol>
        </nav>
    );
};

export default CheckoutStepIndicator;
