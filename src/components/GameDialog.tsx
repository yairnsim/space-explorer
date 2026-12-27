import { useEffect, useRef, useState } from "react";
import { KeyRound, Rocket, TriangleAlert, X } from "lucide-react";

export type GameDialogState =
  | {
      kind: "pin" | "text";
      title: string;
      placeholder?: string;
      submitLabel: string;
      onSubmit: (value: string) => void;
    }
  | {
      kind: "confirm";
      title: string;
      message: string;
      confirmLabel: string;
      danger?: boolean;
      onConfirm: () => void;
    };

export function GameToast({ message }: { message: string }) {
  return (
    <div className="gameToast" role="status">
      <Rocket size={18} color="#fb923c" />
      <span>{message}</span>
    </div>
  );
}

export default function GameDialog({
  dialog,
  onClose,
}: {
  dialog: GameDialogState;
  onClose: () => void;
}) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const submit = () => {
    if (dialog.kind === "confirm") {
      onClose();
      dialog.onConfirm();
      return;
    }
    const submitted = value;
    onClose();
    dialog.onSubmit(submitted);
  };

  return (
    <div className="gameDialogOverlay" onClick={onClose}>
      <div
        className="gameDialog"
        role="dialog"
        aria-modal="true"
        aria-label={dialog.title}
        onClick={(event) => event.stopPropagation()}
      >
        <button className="gameDialogClose" onClick={onClose} aria-label="סגור">
          <X size={20} />
        </button>
        <div className="gameDialogIcon">
          {dialog.kind === "confirm" ? (
            <TriangleAlert size={30} color="#fbbf24" />
          ) : (
            <KeyRound size={30} color="#fb923c" />
          )}
        </div>
        <h3>{dialog.title}</h3>

        {dialog.kind === "confirm" && <p>{dialog.message}</p>}

        {dialog.kind === "pin" && (
          <input
            ref={inputRef as React.RefObject<HTMLInputElement>}
            className="gameDialogInput gameDialogPin"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            placeholder={dialog.placeholder || "הכנס קוד"}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
            }}
          />
        )}

        {dialog.kind === "text" && (
          <textarea
            ref={inputRef as React.RefObject<HTMLTextAreaElement>}
            className="gameDialogInput"
            dir="ltr"
            rows={5}
            placeholder={dialog.placeholder}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        )}

        <div className="gameDialogActions">
          <button
            className={
              dialog.kind === "confirm" && dialog.danger
                ? "gameDialogBtn danger"
                : "gameDialogBtn primary"
            }
            onClick={submit}
          >
            {dialog.kind === "confirm" ? dialog.confirmLabel : dialog.submitLabel}
          </button>
          <button className="gameDialogBtn cancel" onClick={onClose}>
            ביטול
          </button>
        </div>
      </div>
    </div>
  );
}
