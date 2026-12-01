import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AlertCircle } from "lucide-react";
import z from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import PaymentLoading from "@/components/store/payment/payment-loading";
import EmptyState from "@/components/generic/empty";
import { Button } from "@/components/ui/button";
import { api } from "@/utils/api";
import { Order } from "@/schemas";

export const Route = createFileRoute("/payment/verify")({
    validateSearch: z.object({
        reference: z.string(),
    }),
    component: RouteComponent,
});

function RouteComponent() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { reference } = Route.useSearch();

    const { data, error, isPending, isFetching, refetch } = useQuery({
        queryKey: ["payment", "verify", reference],
        queryFn: () => api.get<Order>(`/payment/verify/${reference}`),
        enabled: !!reference,
        retry: 2,
    });

    // Side effects belong in an effect, not in render.
    useEffect(() => {
        if (!data) return;
        queryClient.invalidateQueries({ queryKey: ["cart"] });
        navigate({ to: `/order/confirmed/${data.order_number}` });
    }, [data, navigate, queryClient]);

    if (isPending || data || isFetching) {
        return <PaymentLoading />;
    }

    // We only land here when we couldn't confirm the payment. That is not the same as "declined":
    // it can also be a network drop or Paystack being slow, and the customer may already have been
    // debited. So we don't blame their card, and we tell them not to pay twice.
    if (error) {
        return (
            <EmptyState
                icon={AlertCircle}
                title="We couldn't confirm your payment yet"
                description="If money has left your account, please don't pay again. We'll confirm it automatically and email you. Otherwise, you can check again or go back and try another way to pay."
                action={
                    <div className="flex flex-col sm:flex-row gap-2 justify-center items-center">
                        <Button className="rounded-full" onClick={() => refetch()}>
                            Check again
                        </Button>
                        <Button variant="outline" className="rounded-full" onClick={() => navigate({ to: "/checkout" })}>
                            Back to checkout
                        </Button>
                    </div>
                }
            >
                <p className="text-xs text-muted-foreground mt-4">
                    Already paid? Check{" "}
                    <Link to="/account/orders" className="underline">
                        your orders
                    </Link>
                    .
                </p>
            </EmptyState>
        );
    }

    return <PaymentLoading />;
}
