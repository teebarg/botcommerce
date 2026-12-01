import type React from "react";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PayFooterProps {
    label: React.ReactNode;
    onClick: () => void;
    isLoading?: boolean;
    disabled?: boolean;
    /** Tells the customer why the button is disabled, so it never feels broken. */
    hint?: string | null;
}

/** The pinned call-to-action shared by every payment method. */
export const PayFooter: React.FC<PayFooterProps> = ({ label, onClick, isLoading = false, disabled = false, hint }) => (
    <div className="checkout-footer flex-col items-stretch gap-2 md:flex-row md:items-center md:justify-end">
        {hint && (
            <p role="status" className="text-xs text-muted-foreground text-center md:text-right md:flex-1">
                {hint}
            </p>
        )}
        <Button
            size="lg"
            disabled={disabled || isLoading}
            isLoading={isLoading}
            onClick={onClick}
            className="rounded-full text-md font-semibold w-full md:w-auto md:px-10"
        >
            {label}
            <ChevronRight className="h-4 w-4" />
        </Button>
    </div>
);
