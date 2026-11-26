import { useState } from 'react'
import { EyeIcon, EyeOffIcon } from './Icons.jsx'

// A password field with an eye button that shows or hides what was typed. Other props go to the <input>.
export default function PasswordInput({ id, className = 'input', ...props }) {
  const [shown, setShown] = useState(false)
  return (
    <div className="pw-field">
      <input {...props} id={id} className={`${className} pw-field__input`} type={shown ? 'text' : 'password'} />
      <button
        type="button"
        className="pw-field__toggle"
        aria-controls={id}
        aria-pressed={shown}
        aria-label={shown ? 'Hide password' : 'Show password'}
        onClick={() => setShown((s) => !s)}
      >
        {shown ? <EyeOffIcon /> : <EyeIcon />}
      </button>
    </div>
  )
}
