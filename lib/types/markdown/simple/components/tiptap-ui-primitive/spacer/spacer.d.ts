import type { HTMLAttributes } from "react";
export type SpacerOrientation = "horizontal" | "vertical";
export interface SpacerProps extends HTMLAttributes<HTMLDivElement> {
    orientation?: SpacerOrientation;
    size?: string | number;
}
export declare function Spacer({ orientation, size, style, ...props }: SpacerProps): import("react").JSX.Element;
//# sourceMappingURL=spacer.d.ts.map