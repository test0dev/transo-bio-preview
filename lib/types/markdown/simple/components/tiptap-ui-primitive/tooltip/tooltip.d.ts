import type { ComponentProps, HTMLProps, ReactNode } from "react";
import { FloatingPortal, type Placement } from "@floating-ui/react";
import "./tooltip.css";
interface TooltipProviderProps {
    children: ReactNode;
    initialOpen?: boolean;
    placement?: Placement;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    delay?: number;
    closeDelay?: number;
    timeout?: number;
    useDelayGroup?: boolean;
}
interface TooltipTriggerProps extends Omit<HTMLProps<HTMLElement>, "ref"> {
    asChild?: boolean;
    children: ReactNode;
}
interface TooltipContentProps extends Omit<HTMLProps<HTMLDivElement>, "ref"> {
    children?: ReactNode;
    portal?: boolean;
    portalProps?: Omit<ComponentProps<typeof FloatingPortal>, "children">;
}
export declare function Tooltip({ children, ...props }: TooltipProviderProps): import("react").JSX.Element;
export declare namespace Tooltip {
    var displayName: string;
}
export declare const TooltipTrigger: import("react").ForwardRefExoticComponent<TooltipTriggerProps & import("react").RefAttributes<HTMLElement>>;
export declare const TooltipContent: import("react").ForwardRefExoticComponent<TooltipContentProps & import("react").RefAttributes<HTMLDivElement>>;
export {};
//# sourceMappingURL=tooltip.d.ts.map