import { useState } from "react";
import { Phone } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useCart } from "@/providers/cart-provider";
import { useUpdateCartDetails } from "@/hooks/useCart";
import { Button } from "@/components/ui/button";
import { formatPhone } from "@/lib/validation";
import { phoneSchema } from "@/schemas";
import { prettyPhone } from "./components/checkout-utils";

const ContactFormSchema = z.object({
    phone: phoneSchema,
});

type ContactFormValues = z.infer<typeof ContactFormSchema>;

/**
 * Contact number for the order.
 * - Already saved (usually carried over from the address or the account): a compact row with "Change".
 * - Not saved yet (e.g. store pickup, where there's no address form): the input, with a short reason why we ask.
 */
const CartContactForm = () => {
    const { cart } = useCart();
    const updateCartDetails = useUpdateCartDetails();
    const [editing, setEditing] = useState(false);

    const form = useForm<ContactFormValues>({
        resolver: zodResolver(ContactFormSchema),
        mode: "onChange",
        defaultValues: {
            phone: cart?.phone || "",
        },
    });

    const hasPhone = Boolean(cart?.phone);
    const showForm = editing || !hasPhone;

    const onSubmit = async (data: ContactFormValues) => {
        await updateCartDetails.mutateAsync({ phone: data.phone });
        setEditing(false);
    };

    if (!showForm) {
        return (
            <div className="rounded-xl border border-border bg-card p-3 flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">We'll contact you on</p>
                    <p className="text-sm font-semibold">{prettyPhone(cart?.phone)}</p>
                </div>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="bg-transparent text-accent -mr-1.5"
                    onClick={() => {
                        form.reset({ phone: cart?.phone || "" });
                        setEditing(true);
                    }}
                >
                    Change
                </Button>
            </div>
        );
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
                <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                        <FormItem>
                            <FormControl>
                                <div>
                                    <div className="text-xs text-muted-foreground mb-1 ml-0.5">
                                        Phone number — we'll use it to coordinate your order
                                    </div>
                                    <div className="relative flex gap-2 items-center rounded-xl border border-border py-2 px-4">
                                        <Phone className="w-5 h-5" />
                                        <div className="flex-1">
                                            <Input
                                                inputMode="tel"
                                                autoComplete="tel"
                                                autoFocus={editing}
                                                className="border-0 shadow-none focus-visible:ring-0 rounded-none"
                                                placeholder="0803 123 4567"
                                                value={formatPhone(field.value)}
                                                onChange={(e) => {
                                                    const raw = e.target.value;
                                                    const digitsOnly = raw.replace(/\D/g, "");
                                                    field.onChange(digitsOnly);
                                                }}
                                            />
                                        </div>
                                        {editing && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="bg-transparent text-muted-foreground"
                                                type="button"
                                                onClick={() => setEditing(false)}
                                            >
                                                Cancel
                                            </Button>
                                        )}
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="bg-transparent text-accent"
                                            type="submit"
                                            disabled={updateCartDetails.isPending || !form.formState.isValid}
                                        >
                                            {updateCartDetails.isPending ? "Saving..." : "Save"}
                                        </Button>
                                    </div>
                                </div>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </form>
        </Form>
    );
};

export default CartContactForm;
