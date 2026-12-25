export async function start() {
  if (!orca.document) throw new Error('Open this editor from a Markdown tab in Orca.')
  // Leave conflict handling to Orca. A merge by concatenation could duplicate a file.
  return orca.document.session<string>({ debounceMs: 120 })
}

export function applyText(text: string, previous: string) {
  return previous.includes('\r\n') ? text.replace(/\r?\n/g, '\r\n') : text
}
