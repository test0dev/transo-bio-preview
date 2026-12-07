import type { HTMLAttributes } from "react";
import "./badge-colors.css";
import "./badge-group.css";
import "./badge.css";
export interface BadgeProps extends HTMLAttributes<HTMLDivElement> {
    variant?: "ghost" | "white" | "gray" | "green" | "default";
    size?: "default" | "small";
    appearance?: "default" | "subdued" | "emphasized";
    trimText?: boolean;
}
export declare const Badge: import("react").ForwardRefExoticComponent<BadgeProps & import("react").RefAttributes<HTMLDivElement>>;
export default Badge;
//# sourceMappingURL=badge.d.ts.map