import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef } from "react";
// --- Lib ---
import { parseShortcutKeys } from "../../../lib/tiptap-utils";
import { IMAGE_UPLOAD_SHORTCUT_KEY, useImageUpload, } from "./";
import { Button } from "../../tiptap-ui-primitive/button";
import { Badge } from "../../tiptap-ui-primitive/badge";
export function ImageShortcutBadge({ shortcutKeys = IMAGE_UPLOAD_SHORTCUT_KEY, }) {
    return _jsx(Badge, { children: parseShortcutKeys({ shortcutKeys }) });
}
/**
 * Button component for uploading/inserting images in a Tiptap editor.
 *
 * Opens the file picker and inserts the selected images.
 */
export const ImageUploadButton = forwardRef(({ labels, editor: providedEditor, text, hideWhenUnavailable = false, onInserted, showShortcut = false, onClick, children, ...buttonProps }, ref) => {
    const { isVisible, disabled, inputRef, openFilePicker, insertFiles, error, shortcutKeys, Icon, } = useImageUpload({
        editor: providedEditor,
        labels,
        hideWhenUnavailable,
        onInserted,
    });
    function handleClick(event) {
        onClick?.(event);
        if (!event.defaultPrevented)
            openFilePicker();
    }
    if (!isVisible) {
        return null;
    }
    return (_jsxs(_Fragment, { children: [_jsx(Button, { type: "button", "data-style": "ghost", tabIndex: -1, "aria-label": labels.markdownImage, tooltip: labels.markdownImage, onMouseDown: event => event.preventDefault(), onClick: handleClick, ...buttonProps, disabled: disabled || buttonProps.disabled, ref: ref, children: children ?? (_jsxs(_Fragment, { children: [_jsx(Icon, { className: "tiptap-button-icon" }), text && _jsx("span", { className: "tiptap-button-text", children: text }), showShortcut && _jsx(ImageShortcutBadge, { shortcutKeys: shortcutKeys })] })) }), _jsx("input", { ref: inputRef, type: "file", accept: "image/*", multiple: true, hidden: true, onChange: insertFiles }), error && _jsx("span", { role: "alert", children: error })] }));
});
ImageUploadButton.displayName = "ImageUploadButton";
//# sourceMappingURL=image-upload-button.js.map