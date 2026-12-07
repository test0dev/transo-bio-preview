import type { UseImageUploadConfig } from "./";
import type { ButtonProps } from "../../tiptap-ui-primitive/button";
export interface ImageUploadButtonProps extends Omit<ButtonProps, "type">, UseImageUploadConfig {
    /**
     * Optional text to display alongside the icon.
     */
    text?: string;
    /**
     * Optional show shortcut keys in the button.
     * @default false
     */
    showShortcut?: boolean;
}
export declare function ImageShortcutBadge({ shortcutKeys, }: {
    shortcutKeys?: string;
}): import("react").JSX.Element;
/**
 * Button component for uploading/inserting images in a Tiptap editor.
 *
 * Opens the file picker and inserts the selected images.
 */
export declare const ImageUploadButton: import("react").ForwardRefExoticComponent<ImageUploadButtonProps & import("react").RefAttributes<HTMLButtonElement>>;
//# sourceMappingURL=image-upload-button.d.ts.map