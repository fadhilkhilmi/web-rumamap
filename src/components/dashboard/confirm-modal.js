"use client";

import { useEffect, useRef } from "react";
import Icon from "../icon";

export default function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  tone = "danger",
  confirmDisabled = false,
  onConfirm,
  onCancel,
  children,
}) {
  const dialogRef = useRef(null);
  const onCancelRef = useRef(onCancel);

  // Selalu gunakan callback terbaru tanpa mengulang efek fokus.
  useEffect(() => {
    onCancelRef.current = onCancel;
  }, [onCancel]);

  useEffect(() => {
    if (!open) return undefined;

    const previousFocus = document.activeElement;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCancelRef.current?.();
      }
    };

    dialogRef.current?.focus();
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="dashboard-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onCancelRef.current?.();
        }
      }}
    >
      <section
        className="dashboard-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-modal-title"
        tabIndex={-1}
        ref={dialogRef}
      >
        <button
          className="dashboard-modal-close"
          type="button"
          aria-label="Tutup dialog"
          onClick={() => onCancelRef.current?.()}
        >
          <Icon name="x" size={19} />
        </button>

        <span className={`modal-icon modal-icon-${tone}`}>
          <Icon name={tone === "success" ? "circle-check" : "info"} size={22} />
        </span>

        <h2 id="dashboard-modal-title">{title}</h2>

        {description && <p className="modal-description">{description}</p>}

        {children}

        <div className="dashboard-modal-actions">
          <button
            className="dashboard-button dashboard-button-secondary"
            type="button"
            onClick={() => onCancelRef.current?.()}
          >
            {cancelLabel}
          </button>

          <button
            className={`dashboard-button ${
              tone === "success"
                ? "dashboard-button-primary"
                : "dashboard-button-danger"
            }`}
            type="button"
            disabled={confirmDisabled}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
