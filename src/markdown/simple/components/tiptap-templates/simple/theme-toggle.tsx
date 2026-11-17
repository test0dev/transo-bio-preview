import { useEffect, useState } from "react"

// --- UI Primitives ---
import { Button } from "../../tiptap-ui-primitive/button"

// --- Icons ---
import { MoonStarIcon } from "../../tiptap-icons/moon-star-icon"
import { SunIcon } from "../../tiptap-icons/sun-icon"

export function useEditorTheme() {
  const [dark, setDark] = useState(false)

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-color-scheme: dark)")
    const explicitDark = document.querySelector('meta[name="color-scheme"][content="dark"]') !== null
    setDark(explicitDark || query?.matches === true)
    const handleChange = (event: MediaQueryListEvent) => setDark(event.matches)
    query?.addEventListener("change", handleChange)
    return () => query?.removeEventListener("change", handleChange)
  }, [])

  return [dark, setDark] as const
}

export function ThemeToggle({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  return (
    <Button
      type="button"
      onClick={onToggle}
      aria-label={`Switch to ${dark ? "light" : "dark"} mode`}
      data-style="ghost"
    >
      {dark ? (
        <MoonStarIcon className="tiptap-button-icon" />
      ) : (
        <SunIcon className="tiptap-button-icon" />
      )}
    </Button>
  )
}
