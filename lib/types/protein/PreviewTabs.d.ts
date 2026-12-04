/**
 * Render a compact tab list for a shared panel whose contents follow the selected tab.
 * @param props - list ID, localized name and options, selected value, and selection callback.
 * @returns tabs controlling the caller's panel with ID `${id}-panel`.
 */
export declare function PreviewTabs<Value extends string>({ id, label, items, value, onChange }: {
    id: string;
    label: string;
    items: readonly {
        value: Value;
        label: string;
    }[];
    value: Value;
    onChange: (value: Value) => void;
}): import("react").JSX.Element;
//# sourceMappingURL=PreviewTabs.d.ts.map