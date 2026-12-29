import { useId, useState } from 'react'

type Props = {
  label: string
  value: number
  min: number
  max: number
  onCommit: (value: number) => string | undefined
  disabled?: boolean
}

export function NumberField({ label, value, min, max, onCommit, disabled }: Props) {
  const id = useId()
  const [draft, setDraft] = useState<string>()
  const [error, setError] = useState('')

  return (
    <label className="number-field" htmlFor={id}>
      {label}
      <span className="number-input">
        <input id={id} type="number" inputMode="numeric" min={min} max={max}
          value={draft ?? value} disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? id + '-error' : undefined}
          onChange={event => {
            setDraft(event.currentTarget.value)
            setError('')
          }}
          onBlur={() => {
            if (draft === undefined) return
            setDraft(undefined)
            setError(draft.trim() ? onCommit(Number(draft)) ?? '' : 'Введите размер в миллиметрах.')
          }}
          onKeyDown={event => {
            if (event.key === 'Enter') event.currentTarget.blur()
            if (event.key === 'Escape') {
              setDraft(undefined)
              setError('')
            }
          }}
        />
        <span aria-hidden="true">мм</span>
      </span>
      {error && <span id={id + '-error'} className="error" role="alert">{error}</span>}
    </label>
  )
}
