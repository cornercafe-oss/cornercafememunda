import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, LockKeyhole, X } from 'lucide-react';

type Props = {
  onClose: () => void;
  onLogin: (email: string, password: string) => Promise<void>;
};

export function AdminLoginDialog({ onClose, onLogin }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await onLogin(email, password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign in. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="dialog-backdrop admin-login-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        className="item-dialog admin-login-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-login-title"
      >
        <div className="dialog-heading">
          <div>
            <span className="eyebrow">CORNER CAFE WORKSPACE</span>
            <h2 id="admin-login-title">Admin sign in</h2>
            <p>Sign in with the authorized restaurant owner account.</p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            disabled={busy}
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={submit}>
          <label className="field-label">
            Username
            <span className="login-input">
              <KeyRound size={16} />
              <input
                autoFocus
                type="text"
                autoComplete="username"
                required
                placeholder="cornercafe"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={busy}
              />
            </span>
          </label>
          <label className="field-label">
            Password
            <span className="login-input">
              <LockKeyhole size={16} />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={busy}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                disabled={busy}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>
          {error && (
            <p className="category-error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button className="button-secondary" type="button" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button className="button-primary" type="submit" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
