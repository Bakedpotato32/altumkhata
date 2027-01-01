import { useEffect, useRef } from 'react';

/**
 * Global LIFO stack for Android hardware Back button handling.
 * Every open sheet, dialog, picker, or cancellable overlay pushes a handler;
 * pressing Back invokes only the topmost handler so nested overlays dismiss
 * in exact visual order.
 */
const backStack = [];

export const registerBackHandler = (id, handler) => {
  const existingIdx = backStack.findIndex((item) => item.id === id);
  if (existingIdx !== -1) {
    backStack.splice(existingIdx, 1);
  }
  backStack.push({ id, handler });

  return () => {
    const idx = backStack.findIndex((item) => item.id === id);
    if (idx !== -1) {
      backStack.splice(idx, 1);
    }
  };
};

export const handleTopBackPress = () => {
  if (backStack.length === 0) return false;
  const top = backStack[backStack.length - 1];
  if (top && typeof top.handler === 'function') {
    top.handler();
    return true;
  }
  return false;
};

let seq = 0;

export const useBackHandler = (isActive, onBack) => {
  const callbackRef = useRef(onBack);
  callbackRef.current = onBack;

  useEffect(() => {
    if (!isActive || typeof callbackRef.current !== 'function') return;
    const id = `bh-${++seq}`;
    return registerBackHandler(id, () => callbackRef.current?.());
  }, [isActive]);
};
