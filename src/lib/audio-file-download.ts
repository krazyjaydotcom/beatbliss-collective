export type AudioFileFormat = "mp3" | "wav";

// No buyer information or URL tokens in device filenames.
export function audioFilename(title: string, format: AudioFileFormat): string {
  const safeTitle =
    title
      .normalize("NFKC")
      .replace(/[\p{Cc}<>:"/\\|?*]/gu, "-")
      .replace(/\s+/g, " ")
      .replace(/^[.\s-]+|[.\s-]+$/g, "")
      .slice(0, 100)
      .trim() || "Beat";
  return `MYBEATCATALOG - ${safeTitle}.${format}`;
}

export async function fetchAudioFile(
  url: string,
  title: string,
  format: AudioFileFormat,
  signal: AbortSignal,
): Promise<File> {
  const response = await fetch(url, { signal, cache: "no-store", credentials: "same-origin" });
  if (!response.ok)
    throw new Error("The file could not be loaded. Try again or use Open file below.");
  const blob = await response.blob();
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
  const text = new TextDecoder().decode(header);
  const valid =
    format === "wav"
      ? text.startsWith("RIFF") && text.slice(8, 12) === "WAVE"
      : text.startsWith("ID3") || (header[0] === 0xff && ((header[1] ?? 0) & 0xe0) === 0xe0);
  if (!valid)
    throw new Error("This response is not a valid audio file. Try again or use Open file below.");
  return new File([blob], audioFilename(title, format), {
    type: format === "mp3" ? "audio/mpeg" : "audio/wav",
  });
}

// Called synchronously from the ready-state button on phones; no awaited work
// before activating the anchor, so Safari retains the user's save gesture.
export function saveAudioFile(file: File) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
