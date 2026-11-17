import * as React from "react"

// --- UI Primitives ---
import { Button } from "../../tiptap-ui-primitive/button"

// --- Icons ---
import { MoonStarIcon } from "../../tiptap-icons/moon-star-icon"
import { SunIcon } from "../../tiptap-icons/sun-icon"

export function ThemeToggle() {
  const [isDarkMode, setIsDarkMode] = React.useState<boolean>(false)

  React.useEffect(() => {
    if (typeof window.matchMedia !== "function") return
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const handleChange = () => setIsDarkMode(mediaQuery.matches)
    mediaQuery.addEventListener("change", handleChange)
    return () => mediaQuery.removeEventListener("change", handleChange)
  }, [])

  React.useEffect(() => {
    const initialDarkMode =
      !!document.querySelector('meta[name="color-scheme"][content="dark"]') ||
      (typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: dark)").matches)
    setIsDarkMode(initialDarkMode)
  }, [])

  const buttonRef = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    buttonRef.current?.closest(".simple-editor-wrapper")?.classList.toggle("dark", isDarkMode)
  }, [isDarkMode])

  const toggleDarkMode = () => setIsDarkMode((isDark) => !isDark)

  return (
    <Button
      ref={buttonRef}
      onClick={toggleDarkMode}
      aria-label={`Switch to ${isDarkMode ? "light" : "dark"} mode`}
      data-style="ghost"
    >
      {isDarkMode ? (
        <MoonStarIcon className="tiptap-button-icon" />
      ) : (
        <SunIcon className="tiptap-button-icon" />
      )}
    </Button>
  )
}
