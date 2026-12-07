import { jsx as _jsx } from "react/jsx-runtime";
import { forwardRef } from "react";
import { Separator } from "../separator";
import "./toolbar.css";
import { cn } from "../../../lib/tiptap-utils";
function navigateToolbar(event) {
    const { currentTarget, target, key } = event;
    if (event.defaultPrevented || !(target instanceof HTMLButtonElement) || !currentTarget.contains(target))
        return;
    if (key !== "ArrowLeft" && key !== "ArrowRight" && key !== "Home" && key !== "End")
        return;
    const buttons = Array.from(currentTarget.querySelectorAll("button:not(:disabled)"));
    const current = buttons.indexOf(target);
    if (current === -1)
        return;
    const next = key === "Home" ? 0
        : key === "End" ? buttons.length - 1
            : (current + (key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    event.preventDefault();
    buttons[next]?.focus();
}
export const Toolbar = forwardRef(({ children, className, onKeyDown, variant = "fixed", ...props }, ref) => {
    return (_jsx("div", { ref: ref, role: "toolbar", onKeyDown: event => {
            onKeyDown?.(event);
            navigateToolbar(event);
        }, "aria-label": "toolbar", "data-variant": variant, className: cn("tiptap-toolbar", className), ...props, children: children }));
});
Toolbar.displayName = "Toolbar";
export const ToolbarGroup = forwardRef(({ children, className, ...props }, ref) => (_jsx("div", { ref: ref, role: "group", className: cn("tiptap-toolbar-group", className), ...props, children: children })));
ToolbarGroup.displayName = "ToolbarGroup";
export const ToolbarSeparator = forwardRef(({ ...props }, ref) => (_jsx(Separator, { ref: ref, orientation: "vertical", decorative: true, ...props })));
ToolbarSeparator.displayName = "ToolbarSeparator";
//# sourceMappingURL=toolbar.js.map