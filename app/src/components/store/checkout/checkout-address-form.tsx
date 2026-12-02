import type React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { states } from "@/components/store/collections/data";
import { useCheckoutSelection } from "@/hooks/useCart";
import { meQuery } from "@/queries/user.queries";
import { addressSchema, type Cart, type CartUpdate } from "@/schemas";
import { formatPhone } from "@/lib/validation";

type FormValues = z.infer<typeof addressSchema>;

type Props = {
    cart?: Pick<Cart, "phone">;
    onClose?: () => void;
    /** Rendered directly on the page (first order) rather than inside a sheet. */
    inline?: boolean;
};

const CheckoutAddressForm: React.FC<Props> = ({ cart, onClose, inline = false }) => {
    const { mutateAsync, isPending } = useCheckoutSelection();
    const { data: me } = useSuspenseQuery(meQuery());

    const knownPhone = cart?.phone || me?.phone || "";

    const form = useForm<FormValues>({
        resolver: zodResolver(addressSchema),
        defaultValues: {
            first_name: me?.first_name ?? "",
            last_name: me?.last_name ?? "",
            address_1: "",
            state: "Lagos",
            phone: knownPhone ? formatPhone(knownPhone) : "",
        },
    });

    const onSubmit = async (values: FormValues) => {
        const payload: CartUpdate = {
            shipping_address: { ...values },
            ...(cart?.phone ? {} : { phone: values.phone }),
        };

        try {
            await mutateAsync({ update: payload });
            onClose?.();
        } catch {
        }
    };

    return (
        <Form {...form}>
            <form className={inline ? "space-y-4" : "flex-1 flex flex-col overflow-hidden"} onSubmit={form.handleSubmit(onSubmit)}>
                <div className={inline ? "space-y-4" : "space-y-4 px-3 flex-1 overflow-y-auto pb-4"}>
                    <div className="grid grid-cols-2 gap-3">
                        <FormField
                            control={form.control}
                            name="first_name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>First name</FormLabel>
                                    <FormControl>
                                        <Input {...field} autoComplete="given-name" placeholder="John" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="last_name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Last name</FormLabel>
                                    <FormControl>
                                        <Input {...field} autoComplete="family-name" placeholder="Doe" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <FormField
                        control={form.control}
                        name="address_1"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Address</FormLabel>
                                <FormControl>
                                    <Input {...field} autoComplete="address-line1" placeholder="12, moore street, lekki" />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="state"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>State</FormLabel>
                                <Select value={field.value} onValueChange={field.onChange}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select state" />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {states.map((item) => (
                                            <SelectItem key={item.id} value={item.id}>
                                                {item.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>Phone number</FormLabel>
                                <FormControl>
                                    <Input
                                        {...field}
                                        inputMode="tel"
                                        autoComplete="tel"
                                        placeholder="0803 123 4567"
                                        onChange={(e) => field.onChange(formatPhone(e.target.value))}
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                {inline ? (
                    <Button type="submit" className="w-full rounded-full" disabled={isPending} isLoading={isPending}>
                        Save address
                    </Button>
                ) : (
                    <div className="sheet-footer">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={isPending} isLoading={isPending}>
                            Save address
                        </Button>
                    </div>
                )}
            </form>
        </Form>
    );
};

export default CheckoutAddressForm;
