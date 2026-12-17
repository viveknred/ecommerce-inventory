/** Message sent by the backend's GlobalExceptionHandler, or the fallback. */
export function readHttpError(error: unknown, fallback: string): string {
  return (error as { error?: { message?: string } })?.error?.message || fallback;
}
