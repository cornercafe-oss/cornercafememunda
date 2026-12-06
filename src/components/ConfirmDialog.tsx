import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { toSafeAdminError } from '../lib/security';

type ConfirmAction = {
  label: string;
  tone: 'secondary' | 'danger' | 'primary';
  run: () => Promise<void>;
};

type Props = {
  title: string;
  description: string;
  actions: ConfirmAction[];
  onClose: () => void;
};

export function ConfirmDialog({ title, description, actions, onClose }: Props) {
  const [busyLabel, setBusyLabel] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busyLabel) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [busyLabel, onClose]);

  const execute = async (action: ConfirmAction) => {
    setError('');
    setBusyLabel(action.label);
    try {
      await action.run();
      onClose();
    } catch (reason) {
      setError(toSafeAdminError(reason, 'Action failed. Try again.'));
      setBusyLabel(null);
    }
  };

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busyLabel) onClose();
      }}
    >
      <section
        className="item-dialog confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
      >
        <div className="dialog-heading">
          <div>
            <span className="eyebrow confirm-eyebrow">
              <AlertTriangle size={12} /> CONFIRM ACTION
            </span>
            <h2 id="confirm-dialog-title">{title}</h2>
            <p>{description}</p>
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close confirmation dialog"
            disabled={Boolean(busyLabel)}
          >
            <X size={19} />
          </button>
        </div>

        {error && (
          <p className="category-error" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions confirm-actions">
          <button
            className="button-secondary"
            type="button"
            onClick={onClose}
            disabled={Boolean(busyLabel)}
          >
            Cancel
          </button>
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              className={
                action.tone === 'danger'
                  ? 'button-danger'
                  : action.tone === 'primary'
                    ? 'button-primary'
                    : 'button-secondary'
              }
              onClick={() => execute(action)}
              disabled={Boolean(busyLabel)}
            >
              {busyLabel === action.label ? 'Working…' : action.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
