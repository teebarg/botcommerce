import type { Cart } from "@/schemas";

/**
 * Delivery is "ready" when the customer has everything we need to move on:
 * either they're collecting in store, or they chose a delivery method AND an address.
 */
export const isDeliveryReady = (cart: Pick<Cart, "shipping_method" | "shipping_address">): boolean =>
    cart.shipping_method === "PICKUP" || (Boolean(cart.shipping_method) && Boolean(cart.shipping_address));

/** "2348012345678" or "+2348012345678" -> "+234 801 234 5678" (easier to double-check by eye). */
export const prettyPhone = (value?: string | null): string => {
    const digits = (value ?? "").replace(/\D/g, "");
    if (digits.startsWith("234") && digits.length === 13) {
        return `+234 ${digits.slice(3, 6)} ${digits.slice(6, 9)} ${digits.slice(9)}`;
    }
    return digits ? `+${digits}` : "";
};
