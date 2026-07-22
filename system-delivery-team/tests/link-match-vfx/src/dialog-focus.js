export function trappedFocusIndex(key, shiftKey, currentIndex, count) {
  if (key !== 'Tab' || count < 1) return null;
  if (currentIndex < 0) return 0;
  if (shiftKey && currentIndex === 0) return count - 1;
  if (!shiftKey && currentIndex === count - 1) return 0;
  return null;
}
