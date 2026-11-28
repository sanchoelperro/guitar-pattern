// Opens the browser's print dialog ("Save as PDF") with a suggested file name.
// Browsers use document.title as the default PDF file name, so we swap it in
// for the duration of the print and restore it afterwards.
// Browser-only (uses window/document); call it from an event handler.

export function printDocument(fileName: string): void {
  const originalTitle = document.title;
  document.title = fileName;
  window.addEventListener("afterprint", () => (document.title = originalTitle), { once: true });
  window.print();
}
