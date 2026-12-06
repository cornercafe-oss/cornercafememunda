import { CircleCheck, CircleAlert } from 'lucide-react';

export function Toast({ message, error = false }: { message: string; error?: boolean }) {
  if (!message) return null;
  const Icon = error ? CircleAlert : CircleCheck;
  return (
    <div className={`toast${error ? ' toast-error' : ''}`} role="status">
      <Icon size={17} aria-hidden="true" />
      {message}
    </div>
  );
}
