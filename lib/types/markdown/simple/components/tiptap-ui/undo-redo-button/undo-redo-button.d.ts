import type { UndoRedoAction, UseUndoRedoConfig } from "./";
import type { ButtonProps } from "../../tiptap-ui-primitive/button";
export interface UndoRedoButtonProps extends Omit<ButtonProps, "type">, UseUndoRedoConfig {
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
export declare function HistoryShortcutBadge({ action, shortcutKeys, }: {
    action: UndoRedoAction;
    shortcutKeys?: string;
}): import("react").JSX.Element;
/**
 * Button component for triggering undo/redo actions in a Tiptap editor.
 *
 * For custom button implementations, use the `useHistory` hook instead.
 */
export declare const UndoRedoButton: import("react").ForwardRefExoticComponent<UndoRedoButtonProps & import("react").RefAttributes<HTMLButtonElement>>;
//# sourceMappingURL=undo-redo-button.d.ts.map