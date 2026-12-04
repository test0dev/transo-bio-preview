import { jsx as _jsx } from "react/jsx-runtime";
import { forwardRef } from "react";
import "./badge-colors.css";
import "./badge-group.css";
import "./badge.css";
export const Badge = forwardRef(({ variant, size = "default", appearance = "default", trimText = false, className, children, ...props }, ref) => {
    return (_jsx("div", { ref: ref, className: `tiptap-badge ${className || ""}`, "data-style": variant, "data-size": size, "data-appearance": appearance, "data-text-trim": trimText ? "on" : "off", ...props, children: children }));
});
Badge.displayName = "Badge";
export default Badge;
//# sourceMappingURL=badge.js.map