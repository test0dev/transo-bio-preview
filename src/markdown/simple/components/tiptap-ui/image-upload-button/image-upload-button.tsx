import { forwardRef } from "react"
import type { MouseEvent } from "react"

// --- Lib ---
import { parseShortcutKeys } from "../../../lib/tiptap-utils"

// --- Tiptap UI ---
import type { UseImageUploadConfig } from "./"
import {
  IMAGE_UPLOAD_SHORTCUT_KEY,
  useImageUpload,
} from "./"

// --- UI Primitives ---
import type { ButtonProps } from "../../tiptap-ui-primitive/button"
import { Button } from "../../tiptap-ui-primitive/button"
import { Badge } from "../../tiptap-ui-primitive/badge"

export interface ImageUploadButtonProps
  extends Omit<ButtonProps, "type">,
    UseImageUploadConfig {
  /**
   * Optional text to display alongside the icon.
   */
  text?: string
  /**
   * Optional show shortcut keys in the button.
   * @default false
   */
  showShortcut?: boolean
}

export function ImageShortcutBadge({
  shortcutKeys = IMAGE_UPLOAD_SHORTCUT_KEY,
}: {
  shortcutKeys?: string
}) {
  return <Badge>{parseShortcutKeys({ shortcutKeys })}</Badge>
}

/**
 * Button component for uploading/inserting images in a Tiptap editor.
 *
 * Opens the file picker and inserts the selected images.
 */
export const ImageUploadButton = forwardRef<
  HTMLButtonElement,
  ImageUploadButtonProps
>(
  (
    {
      labels,
      editor: providedEditor,
      text,
      hideWhenUnavailable = false,
      onInserted,
      showShortcut = false,
      onClick,
      children,
      ...buttonProps
    },
    ref
  ) => {
    const {
      isVisible,
      disabled,
      inputRef,
      openFilePicker,
      insertFiles,
      error,
      shortcutKeys,
      Icon,
    } = useImageUpload({
      editor: providedEditor,
      labels,
      hideWhenUnavailable,
      onInserted,
    })

    function handleClick(event: MouseEvent<HTMLButtonElement>) {
      onClick?.(event)
      if (!event.defaultPrevented) openFilePicker()
    }

    if (!isVisible) {
      return null
    }

    return (
      <>
        <Button
          type="button"
          data-style="ghost"
          tabIndex={-1}
          aria-label={labels.markdownImage}
          tooltip={labels.markdownImage}
          onMouseDown={event => event.preventDefault()}
          onClick={handleClick}
          {...buttonProps}
          disabled={disabled || buttonProps.disabled}
          ref={ref}
        >
          {children ?? (
            <>
              <Icon className="tiptap-button-icon" />
              {text && <span className="tiptap-button-text">{text}</span>}
              {showShortcut && <ImageShortcutBadge shortcutKeys={shortcutKeys} />}
            </>
          )}
        </Button>
        <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={insertFiles} />
        {error && <span role="alert">{error}</span>}
      </>
    )
  }
)

ImageUploadButton.displayName = "ImageUploadButton"
