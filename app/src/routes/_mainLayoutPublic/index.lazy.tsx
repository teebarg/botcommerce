import { PageLoader } from "@/components/generic/page-loader";
import HeroSection from "@/components/hero-section";
import { LazyInView } from "@/components/LazyInView";
import PromotionalBanner from "@/components/promotion";
import { ChristmasBanner } from "@/components/season/christmas-banner";
import { ProductFeed } from "@/components/store/collections/product-feed";
import NewArrivals from "@/components/store/home/arrival";
import CategoriesWithProductsSection from "@/components/store/home/categories-products";
import Featured from "@/components/store/home/featured";
import SizesGrid from "@/components/store/home/sizes-grid";
import Trending from "@/components/store/home/trending";
import CategoriesSection from "@/components/store/landing/category-section";
import ContactSection from "@/components/store/landing/contact-section";
import NewsletterSection from "@/components/store/landing/newsletter-section";
import SaleBanner from "@/components/store/sale-banner";
import { isChristmasSeason } from "@/lib/season";
import { createLazyFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";

export const Route = createLazyFileRoute("/_mainLayoutPublic/")({
    component: Home,
});

function Home() {
    const { heroImage } = Route.useLoaderData();

    return (
        <div className="animate-in fade-in-50 duration-300">
            {isChristmasSeason() ? <ChristmasBanner className="rounded-none py-3" cta={{ to: "/collections", label: "Shop" }} /> : <SaleBanner />}
            <CategoriesSection />
            <Suspense fallback={<PageLoader variant="product-section" />}>
                <NewArrivals />
            </Suspense>
            <HeroSection image={heroImage} />
            <Suspense fallback={<PageLoader variant="product-section" />}>
                <Trending />
            </Suspense>
            <PromotionalBanner subtitle="Get up to 50% OFF on select products." title="Big Sale on Top Brands!" href="/collections" />
            <SizesGrid />
            <Suspense fallback={<PageLoader variant="product-section" />}>
                <Featured />
            </Suspense>
            <PromotionalBanner subtitle="Get free deliveries on order above ₦50,000." title="Big Sale on Top Brands!" />
            <LazyInView rootMargin="400px">
                <Suspense fallback={<PageLoader variant="grid" rows={2} />}>
                    <CategoriesWithProductsSection />
                </Suspense>
            </LazyInView>

            <LazyInView rootMargin="400px">
                <div className="max-w-sxl mx-auto">
                    <div className="px-1 mb-4">
                        <h2 className="font-display text-xl font-semibold">For You</h2>
                        <p className="text-xs text-muted-foreground">Personalized picks based on your style</p>
                    </div>
                    <Suspense fallback={<PageLoader variant="grid" containerClassName="gap-0" itemClassName="rounded-none" />}>
                        <ProductFeed />
                    </Suspense>
                </div>
            </LazyInView>

            <LazyInView rootMargin="600px">
                <ContactSection />
                <NewsletterSection />
            </LazyInView>
        </div>
    );
}
