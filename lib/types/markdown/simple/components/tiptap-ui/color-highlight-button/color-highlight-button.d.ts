import type { UseColorHighlightConfig } from "./";
import type { ButtonProps } from "../../tiptap-ui-primitive/button";
import "./color-highlight-button.css";
export interface ColorHighlightButtonProps extends Omit<ButtonProps, "type">, UseColorHighlightConfig {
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
export declare function ColorHighlightShortcutBadge({ shortcutKeys, }: {
    shortcutKeys?: string;
}): import("react").JSX.Element;
/**
 * Button component for applying color highlights in a Tiptap editor.
 *
 * For custom button implementations, use the `useColorHighlight` hook instead.
 */
export declare const ColorHighlightButton: import("react").ForwardRefExoticComponent<ColorHighlightButtonProps & import("react").RefAttributes<HTMLButtonElement>>;
//# sourceMappingURL=color-highlight-button.d.ts.map