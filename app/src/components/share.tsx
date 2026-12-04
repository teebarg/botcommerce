import { toast } from "sonner";
import { Share2 } from "lucide-react";
import { ShareUI } from "@/utils/reuseable";
import { useLocation } from "@tanstack/react-router";

interface ShareButtonProps {
    text?: string;
}

export default function ShareButton({ text = "Check out these products in our collection" }: ShareButtonProps) {
    const location = useLocation();
    const handleNativeShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: "Product",
                    text: "Check out these products",
                    url: location.url,
                });
            } catch (error: any) {
                if (error.name !== "AbortError") {
                    toast.error("Share Failed", {
                        description: "Unable to share via native sharing.",
                    });
                }
            }
        }
    };

    return (
        <ShareUI
            handleNativeShare={handleNativeShare}
            targetUrl={location.url}
            text={text}
            trigger={
                <button
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-border/80 bg-background/95 text-muted-foreground shadow-md backdrop-blur transition-transform active:scale-95"
                    aria-label="Share this page"
                >
                    <Share2 className="h-[17px] w-[17px]" strokeWidth={1.9} />
                </button>
            }
        />
    );
}
