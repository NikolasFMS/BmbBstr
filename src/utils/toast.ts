export type ToastVariant = 'info' | 'success' | 'warning' | 'danger';

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

type Listener = (toast: ToastItem) => void;

const listeners = new Set<Listener>();
let nextId = 1;

export function showToast(message: string, variant: ToastVariant = 'info') {
  const item: ToastItem = { id: nextId++, message, variant };
  listeners.forEach((fn) => fn(item));
}

export function subscribeToasts(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
