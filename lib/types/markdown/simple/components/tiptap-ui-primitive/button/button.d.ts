import type { ButtonHTMLAttributes, FC, ReactNode } from "react";
import "./button-colors.css";
import "./button-group.css";
import "./button.css";
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    showTooltip?: boolean;
    tooltip?: ReactNode;
    shortcutKeys?: string;
}
export declare const ShortcutDisplay: FC<{
    shortcuts: string[];
}>;
export declare const Button: import("react").ForwardRefExoticComponent<ButtonProps & import("react").RefAttributes<HTMLButtonElement>>;
export declare const ButtonGroup: import("react").ForwardRefExoticComponent<Omit<import("react").ClassAttributes<HTMLDivElement> & import("react").HTMLAttributes<HTMLDivElement> & {
    orientation?: "horizontal" | "vertical";
}, "ref"> & import("react").RefAttributes<HTMLDivElement>>;
export default Button;
//# sourceMappingURL=button.d.ts.map