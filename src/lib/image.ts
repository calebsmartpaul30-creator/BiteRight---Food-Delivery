const PLACEHOLDER = "/placeholder.svg";

/**
 * Returns a safe image src — falls back to placeholder for empty/missing URLs.
 */
export function getImageSrc(url: string | null | undefined): string {
  if (!url || url.trim() === "") return PLACEHOLDER;
  return url;
}

/**
 * onError handler for <img> tags — swaps to placeholder on load failure.
 */
export function handleImageError(e: React.SyntheticEvent<HTMLImageElement>) {
  const target = e.currentTarget;
  if (target.src !== window.location.origin + PLACEHOLDER) {
    target.onerror = null;
    target.src = PLACEHOLDER;
  }
}
