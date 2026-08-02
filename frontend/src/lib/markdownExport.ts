export function downloadAsMarkdown(filename: string, content: string): void {
  const element = document.createElement('a');
  const file = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  element.href = URL.createObjectURL(file);
  element.download = filename.endsWith('.md') ? filename : `${filename}.md`;
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
}

export function downloadAsPlainText(filename: string, content: string): void {
  const element = document.createElement('a');
  // Strip simple markdown formatting for TXT export
  const plainText = content
    .replace(/^#+\s+/gm, '')
    .replace(/[*_~`]/g, '')
    .replace(/\[(\d+)\]/g, '[$1]');
  const file = new Blob([plainText], { type: 'text/plain;charset=utf-8' });
  element.href = URL.createObjectURL(file);
  element.download = filename.endsWith('.txt') ? filename : `${filename}.txt`;
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
}
