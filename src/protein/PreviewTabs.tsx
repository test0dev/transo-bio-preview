import type { KeyboardEvent } from 'react'
import styles from '../Viewer.module.css'

/**
 * Render a compact tab list for a shared panel whose contents follow the selected tab.
 * @param props - list ID, localized name and options, selected value, and selection callback.
 * @returns tabs controlling the caller's panel with ID `${id}-panel`.
 */
export function PreviewTabs<Value extends string>({ id, label, items, value, onChange }: {
  id: string
  label: string
  items: readonly { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
}) {
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number
    switch (event.key) {
      case 'ArrowLeft': next = (index + items.length - 1) % items.length; break
      case 'ArrowRight': next = (index + 1) % items.length; break
      case 'Home': next = 0; break
      case 'End': next = items.length - 1; break
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
    const item = items[next]
    if (item === undefined) return
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]').item(next).focus()
    onChange(item.value)
  }

  return (
    <div id={id} className={styles.previewTabs} role="tablist" aria-label={label}>
      {items.map((item, index) => (
        <button type="button" role="tab" key={item.value} id={`${id}-${item.value}`}
          aria-controls={`${id}-panel`} aria-selected={item.value === value} tabIndex={item.value === value ? 0 : -1}
          onClick={() => onChange(item.value)} onKeyDown={event => onKeyDown(event, index)}>
          {item.label}
        </button>
      ))}
    </div>
  )
}
