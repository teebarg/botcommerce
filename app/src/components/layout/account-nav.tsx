import LocalizedClientLink from "@/components/ui/link";

const AccountNav = () => {
    const navLinks = [
        {
            href: "/account",
            label: "Overview",
            dataTestid: "overview-link",
        },
        {
            href: "/account/profile",
            label: "Profile",
            dataTestid: "addresses-link",
        },
        {
            href: "/account/addresses",
            label: "Addresses",
            dataTestid: "addresses-link",
        },
        {
            href: "/account/orders",
            label: "Orders",
            dataTestid: "orders-link",
        },
        {
            href: "/account/referrals",
            label: "Referrals",
            dataTestid: "referrals-link",
        },
    ];

    return (
        <div>
            <div className="pb-4">
                <h3 className="text-sm">Account</h3>
            </div>
            <ul className="flex flex-col justify-start items-start gap-y-2 text-base">
                {navLinks?.map((link, index: number) => (
                    <li key={`account-${index}`}>
                        <AccountNavLink data-testid={link.dataTestid} href={link.href}>
                            {link.label}
                        </AccountNavLink>
                    </li>
                ))}
            </ul>
        </div>
    );
};

type AccountNavLinkProps = {
    href: string;
    children: React.ReactNode;
    "data-testid"?: string;
};

const AccountNavLink = ({ href, children, "data-testid": dataTestId }: AccountNavLinkProps) => {
    return (
        <LocalizedClientLink active="!text-foreground font-semibold" className="text-muted-foreground" data-testid={dataTestId} href={href}>
            {children}
        </LocalizedClientLink>
    );
};

export default AccountNav;
