/** Local export never sends a draft to a model or uploads the resulting document. */
export function saveLocalFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function textWordBlob(text: string) {
  const {Document, Packer, Paragraph} = await import("docx");
  const paragraphs = text.split(/\r?\n/u).map(line => new Paragraph({text: line}));
  return Packer.toBlob(new Document({sections: [{children: paragraphs}]}));
}

export async function saveTextWord(text: string, title: string) {
  saveLocalFile(await textWordBlob(text), title + ".docx");
}
