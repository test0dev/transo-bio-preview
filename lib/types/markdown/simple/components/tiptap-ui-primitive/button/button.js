import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Fragment, forwardRef, useMemo } from "react";
// --- Tiptap UI Primitive ---
import { Tooltip, TooltipContent, TooltipTrigger, } from "../tooltip";
// --- Lib ---
import { cn, parseShortcutKeys } from "../../../lib/tiptap-utils";
import "./button-colors.css";
import "./button-group.css";
import "./button.css";
export const ShortcutDisplay = ({ shortcuts, }) => {
    if (shortcuts.length === 0)
        return null;
    return (_jsx("div", { children: shortcuts.map((key, index) => (_jsxs(Fragment, { children: [index > 0 && _jsx("kbd", { children: "+" }), _jsx("kbd", { children: key })] }, index))) }));
};
export const Button = forwardRef(({ className, children, tooltip, showTooltip = true, shortcutKeys, "aria-label": ariaLabel, ...props }, ref) => {
    const shortcuts = useMemo(() => parseShortcutKeys({ shortcutKeys }), [shortcutKeys]);
    if (!tooltip || !showTooltip) {
        return (_jsx("button", { className: cn("tiptap-button", className), ref: ref, "aria-label": ariaLabel, ...props, children: children }));
    }
    return (_jsxs(Tooltip, { delay: 200, children: [_jsx(TooltipTrigger, { className: cn("tiptap-button", className), ref: ref, "aria-label": ariaLabel, ...props, children: children }), _jsxs(TooltipContent, { children: [tooltip, _jsx(ShortcutDisplay, { shortcuts: shortcuts })] })] }));
});
Button.displayName = "Button";
export const ButtonGroup = forwardRef(({ className, children, orientation = "vertical", ...props }, ref) => {
    return (_jsx("div", { ref: ref, className: cn("tiptap-button-group", className), "data-orientation": orientation, role: "group", ...props, children: children }));
});
ButtonGroup.displayName = "ButtonGroup";
export default Button;
//# sourceMappingURL=button.js.map