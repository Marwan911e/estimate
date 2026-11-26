import { useEffect, useRef, useState } from 'react'
import { disableShare, enableShare, getShare, getSharedCard, saveCardJson, shareUrl } from '../api/client.js'
import { CloseIcon } from './Icons.jsx'

// Share Skill Card: one public link per user. Turning it off breaks the link; turning it on again makes a new one.
export default function ShareDialog({ onClose }) {
  const dialog = useRef(null)
  const [token, setToken] = useState(undefined) // undefined = loading, null = off
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    dialog.current?.showModal()
    getShare()
      .then((s) => setToken(s.token))
      .catch((e) => {
        setToken(null)
        setError(e.message)
      })
  }, [])

  const close = () => dialog.current?.close() // fires onClose, as Escape does

  const toggle = async (on) => {
    setBusy(true)
    setError(null)
    setCopied(false)
    try {
      if (on) setToken((await enableShare()).token)
      else {
        await disableShare()
        setToken(null)
      }
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl(token))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Copying did not work. Select the link and copy it yourself.')
    }
  }

  const downloadJson = async () => {
    try {
      saveCardJson(await getSharedCard(token))
    } catch (e) {
      setError(e.message)
    }
  }

  const on = !!token

  return (
    <dialog ref={dialog} className="gh-dialog share-dialog" onClose={onClose} aria-labelledby="share-title">
      <div className="gh-dialog__body">
        <div className="gh-dialog__head">
          <h2 className="h2" id="share-title">
            Share Skill Card
          </h2>
          <button type="button" className="icon-btn" onClick={close} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <label className="share-switch">
          <span>Share my Skill Card</span>
          <button
            type="button"
            role="switch"
            aria-checked={on}
            className="share-switch__track"
            disabled={busy || token === undefined}
            onClick={() => toggle(!on)}
          >
            <span className="share-switch__thumb" />
          </button>
        </label>

        <p className="small muted">Anyone with the link can see your levels and nothing else.</p>

        {on && (
          <>
            <div className="share-link">
              <input className="input" readOnly value={shareUrl(token)} aria-label="Share link" onFocus={(e) => e.target.select()} />
              <button type="button" className="btn btn--primary btn--sm" onClick={copy}>
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="sc__sr" aria-live="polite">
              {copied ? 'Link copied' : ''}
            </p>
            <div className="share-actions">
              <button type="button" className="btn btn--secondary btn--sm" onClick={downloadJson}>
                Download JSON
              </button>
              <a className="btn btn--secondary btn--sm" href={`#/s/${token}?print`} target="_blank" rel="noopener">
                Download PDF
              </a>
              <button type="button" className="btn btn--secondary btn--sm share-actions__off" disabled={busy} onClick={() => toggle(false)}>
                Turn off sharing
              </button>
            </div>
          </>
        )}

        {error && (
          <p className="callout callout--goal" role="alert">
            {error}
          </p>
        )}
      </div>
    </dialog>
  )
}
