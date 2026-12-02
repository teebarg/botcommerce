import { useCallback, useState } from "react";
import { Tag, Settings } from "lucide-react";

import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCollections } from "@/hooks/useCollection";
import { useCategories } from "@/hooks/useCategories";
import MultiSelect, { type SelectOption } from "@/components/ui/multi-select";
import { Button } from "@/components/ui/button";
import { useBulkProductUpdate } from "@/hooks/useGallery";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { VariantStructureEditor, type VariantStructureInput } from "./variant-structure-editor";

type FormProduct = {
    categories: { value: number; label: string }[];
    collections: { value: number; label: string }[];
    active: boolean;
    is_new: boolean;
    inventory: number;
    price: number;
    old_price: number;
};

type FieldKey = keyof FormProduct | "variants";

/** What the current selection contains, so the sheet can say what will happen. */
export type SelectionSummary = {
    newCount: number;
    existingCount: number;
    withVariantsCount: number;
    multiVariantCount: number;
};

const FIELD_CONFIG = {
    active: { label: "Show in Store", type: "boolean" },
    is_new: { label: "Is New", type: "boolean" },
    categories: { label: "Categories", type: "multiselect" },
    collections: { label: "Collections", type: "multiselect" },
    inventory: { label: "Inventory", type: "number" },
    price: { label: "Price(₦)", type: "number" },
    old_price: { label: "Old Price(₦)", type: "number" },
    variants: { label: "Variants", type: "variants" },
} as const;

// Price and stock are either one value for the product, or set per combination when Variants is on.
const PER_VARIANT_FIELDS: FieldKey[] = ["price", "old_price", "inventory"];
const SIMPLE_FIELDS = (Object.keys(FIELD_CONFIG) as FieldKey[]).filter((field) => field !== "variants");

interface BulkImageSheetFormProps {
    imageIds: number[];
    summary: SelectionSummary;
    onClose: () => void;
}

export function BulkImageSheetForm({ onClose, imageIds, summary }: BulkImageSheetFormProps) {
    const { mutateAsync: bulkProductUpdate, isPending } = useBulkProductUpdate();

    const [errors, setErrors] = useState<Partial<FormProduct>>({});
    const [selectedFields, setSelectedFields] = useState<Set<FieldKey>>(new Set());
    const [variantStructure, setVariantStructure] = useState<VariantStructureInput | null>(null);
    const handleVariantStructure = useCallback((value: VariantStructureInput | null) => setVariantStructure(value), []);
    const { data: collections } = useCollections();
    const { data: categories } = useCategories();
    const [product, setProduct] = useState<FormProduct>({
        categories: [],
        collections: [],
        active: true,
        is_new: false,
        price: 0,
        old_price: 0,
        inventory: 1,
    });

    const updateField = (field: keyof FormProduct, value: string | number | SelectOption[] | boolean) => {
        const updatedDetails = { ...product, [field]: value };

        setProduct((prev) => ({ ...prev, ...updatedDetails }));

        if (errors[field]) {
            setErrors((prev) => ({ ...prev, [field]: undefined }));
        }
    };

    const toggleFieldSelection = (field: FieldKey) => {
        setSelectedFields((prev) => {
            const newSet = new Set(prev);

            if (newSet.has(field)) {
                newSet.delete(field);
            } else {
                newSet.add(field);
                if (field === "variants") PER_VARIANT_FIELDS.forEach((item) => newSet.delete(item));
            }

            return newSet;
        });
    };

    const selectAllFields = () => {
        setSelectedFields(new Set(SIMPLE_FIELDS));
    };

    const deselectAllFields = () => {
        setSelectedFields(new Set());
    };

    const variantsOn = selectedFields.has("variants");
    const variantsIncomplete = variantsOn && !variantStructure;

    const handleSubmit = () => {
        const input: any = {};

        if (selectedFields.has("categories")) {
            input.category_ids = product.categories?.map((c) => c.value) || [];
        }
        if (selectedFields.has("collections")) {
            input.collection_ids = product.collections?.map((c) => c.value) || [];
        }
        if (selectedFields.has("active")) {
            input.active = product.active;
        }
        if (selectedFields.has("is_new")) {
            input.is_new = product.is_new;
        }
        if (selectedFields.has("price")) {
            input.price = product.price;
        }
        if (selectedFields.has("old_price")) {
            input.old_price = product.old_price;
        }
        if (selectedFields.has("inventory")) {
            input.inventory = product.inventory;
        }

        bulkProductUpdate({ imageIds, input, variantStructure: variantsOn ? (variantStructure ?? undefined) : undefined })
            .then(() => onClose())
            .catch(() => { });
    };

    return (
        <div className="flex-1 flex flex-col overflow-hidden">
            <div className="space-y-4 px-2 pb-4 flex-1 overflow-y-auto">
                <Card className="p-4 bg-muted/50">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Settings className="w-4 h-4 text-primary" />
                            <Label className="text-sm font-medium">Select Fields</Label>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                disabled={SIMPLE_FIELDS.every((field) => selectedFields.has(field)) && !variantsOn}
                                size="sm"
                                variant="outline"
                                onClick={selectAllFields}
                            >
                                Select All
                            </Button>
                            <Button disabled={selectedFields.size === 0} size="sm" variant="outline" onClick={deselectAllFields}>
                                Deselect All
                            </Button>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {Object.entries(FIELD_CONFIG).map(([field, config]) => {
                            const isActive = selectedFields.has(field as FieldKey);
                            const isLocked = variantsOn && PER_VARIANT_FIELDS.includes(field as FieldKey);
                            return (
                                <button
                                    type="button"
                                    key={field}
                                    disabled={isLocked}
                                    onClick={() => toggleFieldSelection(field as FieldKey)}
                                    className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium ${isLocked ? "cursor-not-allowed opacity-50" : "cursor-pointer"} ${isActive
                                        ? "bg-primary/15 text-primary border border-primary/30 shadow-md"
                                        : "bg-secondary text-secondary-foreground"
                                        }`}
                                >
                                    {config.label}
                                </button>
                            );
                        })}
                    </div>
                    {variantsOn && <p className="mt-3 text-xs text-muted-foreground">Price, old price and stock are set for each combination below.</p>}
                </Card>

                <div className="space-y-1 px-1 text-xs text-muted-foreground">
                    <p>
                        {[
                            summary.newCount > 0 && `${summary.newCount} new product${summary.newCount === 1 ? "" : "s"} will be created`,
                            summary.existingCount > 0 && `${summary.existingCount} existing product${summary.existingCount === 1 ? "" : "s"} will be updated`,
                        ].filter(Boolean).join(" · ")}
                    </p>
                    {variantsOn && summary.withVariantsCount > 0 && (
                        <p>{summary.withVariantsCount} selected product{summary.withVariantsCount === 1 ? " already has" : "s already have"} variants. Matching combinations keep their price and stock; the rest are set to out of stock.</p>
                    )}
                    {!variantsOn && summary.multiVariantCount > 0 && (selectedFields.has("price") || selectedFields.has("old_price")) && (
                        <p>Price applies to every variant of the {summary.multiVariantCount} selected product{summary.multiVariantCount === 1 ? "" : "s"} with several variants.</p>
                    )}
                    {!variantsOn && summary.multiVariantCount > 0 && selectedFields.has("inventory") && (
                        <p>Stock is skipped for {summary.multiVariantCount} product{summary.multiVariantCount === 1 ? "" : "s"} with several variants. Set it per variant instead.</p>
                    )}
                </div>

                <Separator />

                <div className="grid gap-6">
                    {(selectedFields.has("active") || selectedFields.has("is_new")) && (
                        <div className="grid sm:grid-cols-2 gap-4">
                            {selectedFields.has("active") && (
                                <div className="flex items-center gap-2">
                                    <Checkbox checked={product.active} id="active" onCheckedChange={(checked) => updateField("active", checked)} />
                                    <Label className="text-sm font-medium" htmlFor="active">
                                        Show in Store
                                    </Label>
                                </div>
                            )}

                            {selectedFields.has("is_new") && (
                                <div className="flex items-center gap-2">
                                    <Checkbox checked={product.is_new} id="is_new" onCheckedChange={(checked) => updateField("is_new", checked)} />
                                    <Label className="text-sm font-medium" htmlFor="is_new">
                                        Is New
                                    </Label>
                                </div>
                            )}
                        </div>
                    )}

                    {(selectedFields.has("categories") || selectedFields.has("collections")) && (
                        <div className="grid sm:grid-cols-2 gap-4">
                            {selectedFields.has("categories") && (
                                <Card className="p-4 bg-card shadow-sm">
                                    <div className="space-y-2">
                                        <Label className="text-sm font-medium flex items-center gap-2">
                                            <Tag className="w-4 h-4 text-primary" />
                                            Categories
                                        </Label>
                                        <MultiSelect
                                            name="categories"
                                            options={categories?.map((category) => ({ value: category.id, label: category.name }))}
                                            value={product.categories}
                                            onChange={(value) => updateField("categories", value)}
                                        />
                                    </div>
                                </Card>
                            )}

                            {selectedFields.has("collections") && (
                                <Card className="p-4 bg-card shadow-sm">
                                    <div className="space-y-2">
                                        <Label className="text-sm font-medium flex items-center gap-2">
                                            <Tag className="w-4 h-4 text-primary" />
                                            Collection
                                        </Label>
                                        <MultiSelect
                                            name="collections"
                                            options={collections?.map((collection) => ({ value: collection.id, label: collection.name }))}
                                            value={product.collections}
                                            onChange={(value) => updateField("collections", value)}
                                        />
                                    </div>
                                </Card>
                            )}
                        </div>
                    )}
                </div>

                {(
                    selectedFields.has("price") ||
                    selectedFields.has("old_price") ||
                    selectedFields.has("inventory")) && (
                        <Card className="p-4">
                            <div className="grid grid-cols-2 gap-4">
                                {selectedFields.has("price") && (
                                    <div className="space-y-2">
                                        <Label className="text-sm" htmlFor="price">
                                            Price(₦)
                                        </Label>
                                        <Input
                                            id="price"
                                            placeholder="1200"
                                            step="1"
                                            type="number"
                                            value={product.price || ""}
                                            onChange={(e) => updateField("price", parseFloat(e.target.value) || 0)}
                                        />
                                    </div>
                                )}

                                {selectedFields.has("old_price") && (
                                    <div className="space-y-2">
                                        <Label className="text-sm" htmlFor="old_price">
                                            Old Price(₦)
                                        </Label>
                                        <Input
                                            id="old_price"
                                            placeholder="0"
                                            step="1"
                                            type="number"
                                            value={product.old_price || ""}
                                            onChange={(e) => updateField("old_price", parseFloat(e.target.value) || 0)}
                                        />
                                    </div>
                                )}

                                {selectedFields.has("inventory") && (
                                    <div className="space-y-2">
                                        <Label className="text-sm" htmlFor="inventory">
                                            Inventory
                                        </Label>
                                        <Input
                                            id="inventory"
                                            min="0"
                                            placeholder="0"
                                            type="number"
                                            value={product.inventory}
                                            onChange={(e) => updateField("inventory", parseInt(e.target.value) || 0)}
                                        />
                                    </div>
                                )}
                            </div>
                        </Card>
                    )}

                <div className={variantsOn ? "" : "hidden"}>
                    <VariantStructureEditor productCount={summary.newCount + summary.existingCount} onChange={handleVariantStructure} />
                </div>
            </div>
            <div className="sheet-footer">
                <Button variant="destructive" onClick={onClose}>
                    Close
                </Button>
                <Button disabled={isPending || selectedFields.size === 0 || variantsIncomplete} isLoading={isPending} onClick={handleSubmit}>
                    {selectedFields.size === 0
                        ? "Select Fields First"
                        : variantsIncomplete
                            ? "Finish Variants First"
                            : `Update ${selectedFields.size} Field${selectedFields.size !== 1 ? "s" : ""}`}
                </Button>
            </div>
        </div>
    );
}
