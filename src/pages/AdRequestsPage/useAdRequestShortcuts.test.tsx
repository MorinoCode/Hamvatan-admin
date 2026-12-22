import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useAdRequestShortcuts } from './useAdRequestShortcuts'

function Harness({ disabled = false, rows }: { disabled?: boolean; rows: Array<{ label: string; disabled?: boolean; onClick: () => void }[]> }) {
  useAdRequestShortcuts(disabled)
  return (
    <table className="ad-requests-table">
      <tbody>
        {rows.map((buttons, i) => (
          <tr key={i} data-testid={`row-${i}`}>
            <td className="table__actions">
              {buttons.map((b) => (
                <button key={b.label} className="btn" disabled={b.disabled} onClick={b.onClick}>
                  {b.label}
                </button>
              ))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

describe('useAdRequestShortcuts', () => {
  it('does nothing when there are no table rows', () => {
    const event = new KeyboardEvent('keydown', { key: 'j', cancelable: true, bubbles: true })
    render(<Harness rows={[]} />)
    document.body.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('does not click a disabled action button nor prevent the key', () => {
    const onClick = vi.fn()
    render(<Harness rows={[[{ label: 'تأیید', disabled: true, onClick }]]} />)
    const notPrevented = fireEvent.keyDown(document.body, { key: 'a' })
    expect(onClick).not.toHaveBeenCalled()
    expect(notPrevented).toBe(true)
  })

  it('ignores an action key when the row has no matching button', () => {
    const onClick = vi.fn()
    render(<Harness rows={[[{ label: 'ویرایش', onClick }]]} />)
    const notPrevented = fireEvent.keyDown(document.body, { key: 'r' })
    expect(onClick).not.toHaveBeenCalled()
    expect(notPrevented).toBe(true)
  })

  it('clicks the matching button of the first row by default and ignores keys when disabled', () => {
    const onClick = vi.fn()
    const { rerender } = render(<Harness rows={[[{ label: 'تأیید', onClick }]]} />)
    fireEvent.keyDown(document.body, { key: 'a' })
    expect(onClick).toHaveBeenCalledTimes(1)

    rerender(<Harness disabled rows={[[{ label: 'تأیید', onClick }]]} />)
    fireEvent.keyDown(document.body, { key: 'a' })
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
