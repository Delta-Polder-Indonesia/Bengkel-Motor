import styles from "./TabelbaseToast.module.css";

interface TabelbaseToastProps {
  toast: { id: number; message: string } | null;
}

export function TabelbaseToast({ toast }: TabelbaseToastProps) {
  if (!toast) return null;
  return (
    <div key={toast.id} className={styles.toastMsg} role="status" aria-live="polite">
      {toast.message}
    </div>
  );
}
