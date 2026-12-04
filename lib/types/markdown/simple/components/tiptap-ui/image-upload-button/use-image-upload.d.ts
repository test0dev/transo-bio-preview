import type { ChangeEvent } from "react";
import type { Editor } from "@tiptap/react";
import type { BioExplorerLabels } from "../../../../../locale.ts";
export declare const IMAGE_UPLOAD_SHORTCUT_KEY = "mod+shift+i";
export interface UseImageUploadConfig {
    labels: Pick<BioExplorerLabels, "markdownImage" | "markdownImageCount" | "markdownImageType" | "markdownImageSize" | "markdownImageFailed">;
    editor?: Editor | null | undefined;
    hideWhenUnavailable?: boolean;
    onInserted?: (() => void) | undefined;
}
export declare function useImageUpload({ labels, editor: providedEditor, hideWhenUnavailable, onInserted, }: UseImageUploadConfig): {
    isVisible: boolean;
    disabled: boolean;
    inputRef: import("react").RefObject<HTMLInputElement>;
    openFilePicker: () => void;
    insertFiles: (event: ChangeEvent<HTMLInputElement>) => Promise<void>;
    error: string | undefined;
    shortcutKeys: string;
    Icon: import("react").MemoExoticComponent<({ className, ...props }: import("react").SVGProps<SVGSVGElement>) => import("react").JSX.Element>;
};
//# sourceMappingURL=use-image-upload.d.ts.map