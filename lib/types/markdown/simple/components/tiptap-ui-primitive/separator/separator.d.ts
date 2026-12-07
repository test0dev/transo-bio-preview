import type { HTMLAttributes } from "react";
import "./separator.css";
export type Orientation = "horizontal" | "vertical";
export interface SeparatorProps extends HTMLAttributes<HTMLDivElement> {
    orientation?: Orientation;
    decorative?: boolean;
}
export declare const Separator: import("react").ForwardRefExoticComponent<SeparatorProps & import("react").RefAttributes<HTMLDivElement>>;
//# sourceMappingURL=separator.d.ts.map