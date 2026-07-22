/**
 * Trigger a browser download of a generated text file (CSV, fixed-width, etc.).
 *
 * Uses a temporary object URL and a synthetic anchor click, so it must be
 * called from an event handler — never during render. A real backend would
 * stream the file from an endpoint instead.
 */
export function downloadTextFile(
  fileName: string,
  content: string,
  mime = "text/csv;charset=utf-8;",
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
