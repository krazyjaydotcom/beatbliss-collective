import { useEffect, useId, useRef, useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { fetchAudioFile, saveAudioFile, type AudioFileFormat } from "@/lib/audio-file-download";

// Receives only the URLs already resolved by the authorized purchase loader.
// Never looks up a beat or expands the purchase's allowed formats.
export function AudioDownloadButton({
  url,
  title,
  format,
}: {
  url: string;
  title: string;
  format: AudioFileFormat;
}) {
  const label = format.toUpperCase();
  const statusId = useId();
  const controller = useRef<AbortController | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [canShare, setCanShare] = useState(false);
  useEffect(() => () => controller.current?.abort(), []);

  const download = async () => {
    if (file) {
      saveAudioFile(file);
      setMessage(
        "Download requested. If it does not save, use Open file or Share / Save to Files below.",
      );
      return;
    }
    if (controller.current) return;
    const request = new AbortController();
    controller.current = request;
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const prepared = await fetchAudioFile(url, title, format, request.signal);
      if (request.signal.aborted) return;
      setFile(prepared);
      setCanShare(Boolean(navigator.canShare?.({ files: [prepared] })));
      if (window.matchMedia("(pointer: coarse)").matches) {
        setMessage(`File ready. Tap Save ${label} to device, or Share / Save to Files.`);
      } else {
        saveAudioFile(prepared);
        setMessage(
          "Download requested. If it does not save, tap Save to device again or use Open file below.",
        );
      }
    } catch {
      if (!request.signal.aborted)
        setError(
          "Unable to prepare the download. Try again, or use Open file and your browser’s Save or Share menu.",
        );
    } finally {
      if (!request.signal.aborted) setLoading(false);
      controller.current = null;
    }
  };
  const share = async () => {
    if (!file) return;
    setError("");
    try {
      await navigator.share({ files: [file], title: file.name });
      setMessage("Share menu closed. Check Files for your saved audio.");
    } catch (failure) {
      if (failure instanceof Error && failure.name === "AbortError") return;
      setError(
        "Sharing is unavailable. Use Save to device or Open file and your browser’s Save menu.",
      );
    }
  };

  return (
    <div className="space-y-1">
      <button
        type="button"
        disabled={loading}
        aria-busy={loading}
        aria-describedby={statusId}
        onClick={() => void download()}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
      >
        {loading ? (
          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
        ) : (
          <Download aria-hidden="true" className="h-4 w-4" />
        )}
        {loading ? `Preparing ${label}…` : file ? `Save ${label} to device` : `Download ${label}`}
      </button>
      <div id={statusId} className="text-xs leading-5 text-muted-foreground">
        <p role="status">{message}</p>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-3">
        {file && canShare && (
          <button
            type="button"
            onClick={() => void share()}
            className="min-h-11 text-xs font-semibold text-primary underline focus-visible:outline-2 focus-visible:outline-ring"
          >
            Share / Save {label} to Files
          </button>
        )}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center text-xs text-primary underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          Open {label} file
        </a>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        On a phone, use Share → Save to Files if downloading is unavailable. Keep saved files
        private.
      </p>
    </div>
  );
}
