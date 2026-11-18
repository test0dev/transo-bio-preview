"use client"

import { useRef, useState } from "react"
import type { ChangeEvent } from "react"
import { useHotkeys } from "react-hotkeys-hook"
import type { Editor } from "@tiptap/react"
import type { BioExplorerLabels } from "../../../../../locale.ts"
import { useTiptapEditor } from "../../../hooks/use-tiptap-editor"
import { useIsMobile } from "../../../hooks/use-mobile"
import {
  handleImageUpload,
  isExtensionAvailable,
  isNodeTypeSelected,
  MAX_FILE_SIZE,
  MAX_IMAGE_UPLOAD_FILES,
} from "../../../lib/tiptap-utils"
import { ImagePlusIcon } from "../../tiptap-icons/image-plus-icon"

export const IMAGE_UPLOAD_SHORTCUT_KEY = "mod+shift+i"

export interface UseImageUploadConfig {
  labels: Pick<BioExplorerLabels, "markdownImage" | "markdownImageCount" | "markdownImageType" | "markdownImageSize" | "markdownImageFailed">
  editor?: Editor | null | undefined
  hideWhenUnavailable?: boolean
  onInserted?: (() => void) | undefined
}

export function useImageUpload({
  labels,
  editor: providedEditor,
  hideWhenUnavailable = false,
  onInserted,
}: UseImageUploadConfig) {
  const { editor } = useTiptapEditor(providedEditor)
  const isMobile = useIsMobile()
  const inputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string>()
  const hasImage = editor?.isEditable === true && isExtensionAvailable(editor, "image")
  const canInsert = hasImage && !isNodeTypeSelected(editor, ["image"])
    && editor.can().setImage({ src: "" })
  const isVisible = hasImage && (!hideWhenUnavailable || canInsert)

  function openFilePicker() {
    if (!canInsert || isUploading) return
    setError(undefined)
    inputRef.current?.click()
  }

  async function insertFiles(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const files = Array.from(input.files ?? [])
    input.value = ""
    if (!editor || !canInsert || isUploading || files.length === 0) return
    if (files.length > MAX_IMAGE_UPLOAD_FILES) {
      setError(labels.markdownImageCount.replace("{count}", String(MAX_IMAGE_UPLOAD_FILES)))
      return
    }
    if (files.some(file => !file.type.startsWith("image/"))) {
      setError(labels.markdownImageType)
      return
    }
    if (files.some(file => file.size > MAX_FILE_SIZE)) {
      setError(labels.markdownImageSize.replace("{size}", String(MAX_FILE_SIZE / (1024 * 1024))))
      return
    }

    const { doc, selection: { from, to } } = editor.state
    setIsUploading(true)
    try {
      const images = await Promise.all(files.map(async file => {
        const src = await handleImageUpload(file)
        const alt = file.name.replace(/\.[^/.]+$/, "")
          .replace(/[\\[\]]/g, "\\$&").replace(/[\r\n]/g, " ")
        return { type: "image", attrs: { src, alt } }
      }))

      if (editor.isDestroyed || !editor.isEditable) return
      if (editor.state.doc !== doc || !editor.chain().focus().insertContentAt({ from, to }, images).run()) {
        setError(labels.markdownImageFailed)
        return
      }
      onInserted?.()
    } catch {
      setError(labels.markdownImageFailed)
    } finally {
      setIsUploading(false)
    }
  }

  useHotkeys(
    IMAGE_UPLOAD_SHORTCUT_KEY,
    event => {
      event.preventDefault()
      openFilePicker()
    },
    {
      enabled: isVisible && canInsert && !isUploading,
      enableOnContentEditable: !isMobile,
      enableOnFormTags: true,
    }
  )

  return {
    isVisible,
    disabled: !canInsert || isUploading,
    inputRef,
    openFilePicker,
    insertFiles,
    error,
    shortcutKeys: IMAGE_UPLOAD_SHORTCUT_KEY,
    Icon: ImagePlusIcon,
  }
}
