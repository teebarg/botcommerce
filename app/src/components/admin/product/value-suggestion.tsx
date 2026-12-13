import { Plus } from "lucide-react";

const COMMON_VALUES: Record<string, string[]> = {
    Size: ["10", "12", "14", "16", "18", "XS", "S", "M", "L", "XL", "XXL"],
    Color: ["Black", "White", "Blue", "Red", "Green", "Brown", "Grey", "Pink", "Beige", "Multicolor"],
    Width: ["28", "30", "32", "34", "36", "38", "40"],
    Age: ["0-3 months", "3-6 months", "6-12 months", "1-2 years", "3-4 years", "5-6 years", "7-8 years"],
    Length: ["40", "42", "44", "46", "48", "50"],
    Waist: ["28", "30", "32", "34", "36", "38", "40"],
};
interface Props {
    name: string;
    selected: string[];
    onPick: (value: string) => void;
}

export function ValueSuggestions({ name, selected, onPick }: Props) {
    const key = Object.keys(COMMON_VALUES).find((item) => item.toLowerCase() === name.trim().toLowerCase());
    const taken = new Set(selected.map((value) => value.trim().toLowerCase()));
    const suggestions = key ? COMMON_VALUES[key].filter((value) => !taken.has(value.toLowerCase())) : [];
    if (!suggestions.length) return null;

    return (
        <div className="flex flex-wrap gap-1.5">
            {suggestions.map((value) => (
                <button
                    key={value}
                    type="button"
                    onClick={() => onPick(value)}
                    aria-label={`Add ${value}`}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted"
                >
                    <Plus className="h-3 w-3" />
                    {value}
                </button>
            ))}
        </div>
    );
}
