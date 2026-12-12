import { useCallback, useEffect, useRef, useState } from 'react';

export function useTypewriterInput() {
  const timersRef = useRef<Record<string, number>>({});
  const [typingFields, setTypingFields] = useState<Record<string, boolean>>({});

  const cancelTyping = useCallback((fieldKey: string) => {
    const existing = timersRef.current[fieldKey];
    if (existing !== undefined) {
      window.clearInterval(existing);
      delete timersRef.current[fieldKey];
      setTypingFields((prev) => {
        if (!prev[fieldKey]) return prev;
        const next = { ...prev };
        delete next[fieldKey];
        return next;
      });
    }
  }, []);

  const typeAppend = useCallback(
    (
      fieldKey: string,
      baseText: string,
      suffix: string,
      setValue: (val: string) => void,
      stepMs = 24
    ) => {
      cancelTyping(fieldKey);
      if (!suffix) return;

      let idx = 0;
      setTypingFields((prev) => ({ ...prev, [fieldKey]: true }));

      idx = 1;
      setValue(baseText + suffix.slice(0, idx));

      if (suffix.length <= 1) {
        setTypingFields((prev) => {
          const next = { ...prev };
          delete next[fieldKey];
          return next;
        });
        return;
      }

      timersRef.current[fieldKey] = window.setInterval(() => {
        idx += 1;
        setValue(baseText + suffix.slice(0, idx));
        if (idx >= suffix.length) {
          cancelTyping(fieldKey);
        }
      }, stepMs);
    },
    [cancelTyping]
  );

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach((id) => window.clearInterval(id));
      timersRef.current = {};
    };
  }, []);

  return {
    typeAppend,
    cancelTyping,
    isTyping: (fieldKey: string) => Boolean(typingFields[fieldKey]),
  };
}

export function TypedDropdownValue({
  value,
  placeholder,
  caretColor,
  className = '',
  animateOnMount = false,
}: {
  value: string;
  placeholder: string;
  caretColor?: string;
  className?: string;
  animateOnMount?: boolean;
}) {
  const prevValueRef = useRef<string>(animateOnMount ? '' : value);
  const [displayed, setDisplayed] = useState<string>(animateOnMount ? '' : value);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  useEffect(() => {
    const prev = prevValueRef.current;
    prevValueRef.current = value;

    if (!value) {
      setDisplayed('');
      setIsAnimating(false);
      return undefined;
    }

    if (value === prev) {
      setDisplayed(value);
      setIsAnimating(false);
      return undefined;
    }

    let idx = 1;
    setDisplayed(value.slice(0, idx));
    setIsAnimating(true);

    if (value.length <= 1) {
      setIsAnimating(false);
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      idx += 1;
      setDisplayed(value.slice(0, idx));
      if (idx >= value.length) {
        window.clearInterval(intervalId);
        setIsAnimating(false);
      }
    }, 24);

    return () => window.clearInterval(intervalId);
  }, [value]);

  if (!value) {
    return <span className={`text-zinc-500 ${className}`}>{placeholder}</span>;
  }

  return (
    <span className={`text-white inline-flex items-center ${className}`}>
      <span>{displayed}</span>
      {isAnimating && (
        <span
          aria-hidden="true"
          className="inline-block w-[1.5px] h-[1em] ml-0.5 align-middle animate-type-caret"
          style={{ backgroundColor: caretColor || 'currentColor' }}
        />
      )}
    </span>
  );
}
