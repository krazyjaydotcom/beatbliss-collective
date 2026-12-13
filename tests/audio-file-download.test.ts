import assert from "node:assert/strict";
import { test } from "node:test";
import { audioFilename, fetchAudioFile } from "../src/lib/audio-file-download.ts";

test("device filenames use beat title and format, not URL or buyer identity", () => {
  assert.equal(audioFilename("Power Surge", "mp3"), "MYBEATCATALOG - Power Surge.mp3");
  assert.equal(audioFilename("Power Surge", "wav"), "MYBEATCATALOG - Power Surge.wav");
  assert.equal(audioFilename("../ : / \\", "wav"), "MYBEATCATALOG - Beat.wav");
});

test("prepared file preserves bytes and MIME; failed or non-audio responses cannot be saved", async () => {
  const original = globalThis.fetch;
  const signal = new AbortController().signal;
  try {
    for (const [format, bytes, mime] of [
      ["mp3", "ID3real-fixture", "audio/mpeg"],
      ["wav", "RIFF1234WAVEdata", "audio/wav"],
    ] as const) {
      globalThis.fetch = async () => new Response(bytes);
      const file = await fetchAudioFile(
        "https://example.invalid/authorized-file",
        "Power Surge",
        format,
        signal,
      );
      assert.equal(await file.text(), bytes);
      assert.equal(file.type, mime);
      assert.equal(file.name, audioFilename("Power Surge", format));
    }
    globalThis.fetch = async () => new Response("denied", { status: 403 });
    await assert.rejects(
      fetchAudioFile("https://example.invalid/file", "Power Surge", "mp3", signal),
    );
    globalThis.fetch = async () => new Response("<html>sign in</html>");
    await assert.rejects(
      fetchAudioFile("https://example.invalid/file", "Power Surge", "mp3", signal),
    );
  } finally {
    globalThis.fetch = original;
  }
});
