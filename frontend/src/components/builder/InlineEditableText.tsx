import React, { useEffect, useRef, useState } from "react";

interface InlineEditableTextProps {
  value: string;
  placeholder?: string;
  isEditor?: boolean;
  multiline?: boolean;
  as?: keyof React.JSX.IntrinsicElements;
  className?: string;
  style?: React.CSSProperties;
  onChange?: (nextValue: string) => void;
  onCommit?: (nextValue: string) => void;
  onEditingChange?: (editing: boolean) => void;
  /** Incrementing counter to programmatically enter edit mode (e.g. from toolbar button) */
  triggerEditCount?: number;
}

export default function InlineEditableText({
  value,
  placeholder = "",
  isEditor = false,
  multiline = false,
  as: Tag = "span",
  className = "",
  style,
  onChange,
  onCommit,
  onEditingChange,
  triggerEditCount = 0,
}: InlineEditableTextProps) {
  const [isEditing, setIsEditing] = useState(false);
  const editRef = useRef<HTMLElement | null>(null);
  const initialValueRef = useRef<string>(value);
  const cancelledRef = useRef(false);
  const lastTriggerRef = useRef(triggerEditCount);

  useEffect(() => {
    onEditingChange?.(isEditing);
  }, [isEditing, onEditingChange]);

  const startEditing = () => {
    if (!isEditor || !onChange) return;
    initialValueRef.current = value;
    cancelledRef.current = false;
    setIsEditing(true);
  };

  useEffect(() => {
    if (triggerEditCount > lastTriggerRef.current) {
      lastTriggerRef.current = triggerEditCount;
      startEditing();
    }
  }, [triggerEditCount]);

  useEffect(() => {
    if (!isEditing) return;
    const el = editRef.current;
    if (!el) return;

    el.textContent = initialValueRef.current ?? "";
    el.focus();

    // Place caret at end when entering edit mode
    try {
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch {
      // Ignore selection errors in detached nodes
    }
  }, [isEditing]);

  if (!isEditor || !onChange) {
    const Comp = Tag as any;
    return (
      <Comp style={style} className={className}>
        {value || placeholder}
      </Comp>
    );
  }

  const finishEditing = () => {
    if (!isEditing) return;
    const el = editRef.current;
    const raw = el ? el.innerText : initialValueRef.current;
    const finalText = multiline ? raw.replace(/\r\n/g, "\n") : raw.replace(/\r?\n/g, " ");

    setIsEditing(false);

    if (cancelledRef.current) {
      cancelledRef.current = false;
      onChange(initialValueRef.current);
      return;
    }

    if (finalText !== initialValueRef.current) {
      if (onCommit) {
        onCommit(finalText);
      } else {
        onChange(finalText);
      }
    }
  };

  const handleInput = (e: React.FormEvent<HTMLElement>) => {
    const raw = (e.currentTarget as HTMLElement).innerText;
    const nextVal = multiline ? raw.replace(/\r\n/g, "\n") : raw.replace(/\r?\n/g, " ");
    onChange(nextVal);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancelledRef.current = true;
      editRef.current?.blur();
      return;
    }

    if (!multiline && e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      editRef.current?.blur();
      return;
    }

    if (multiline && e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      e.stopPropagation();
      editRef.current?.blur();
      return;
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLElement>) => {
    e.preventDefault();
    const text = e.clipboardData.getData("text/plain");
    const clean = multiline ? text : text.replace(/\r?\n/g, " ");
    document.execCommand("insertText", false, clean);
  };

  const Comp = Tag as any;

  if (isEditing) {
    return (
      <Comp
        ref={editRef}
        contentEditable
        suppressContentEditableWarning
        style={style}
        onInput={handleInput}
        onBlur={finishEditing}
        onKeyDown={handleKeyDown}
        onPaste={handlePaste}
        onMouseDown={(e: React.MouseEvent) => e.stopPropagation()}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        onDoubleClick={(e: React.MouseEvent) => e.stopPropagation()}
        className={`${className} outline-2 outline-indigo-400 bg-slate-950/60 rounded px-1 -mx-1 cursor-text selection:bg-indigo-500 selection:text-white min-w-[24px]`}
      />
    );
  }

  return (
    <Comp
      style={style}
      onDoubleClick={(e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        startEditing();
      }}
      title="Nhấp đúp để sửa chữ trực tiếp"
      className={`${className} hover:outline hover:outline-1 hover:outline-dashed hover:outline-indigo-300/60 rounded-[3px] transition-[outline] duration-100`}
    >
      {value || placeholder}
    </Comp>
  );
}
