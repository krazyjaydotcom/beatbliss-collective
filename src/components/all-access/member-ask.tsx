import { useState } from "react";
import { ExternalLink, MessageCircleQuestion, Send } from "lucide-react";
import { toast } from "sonner";
import { easternMonthKey, monthlyQuestionAvailable, nextMonthlyResetLabel } from "@/lib/all-access";
import { useAllAccess, type MemberReply } from "@/lib/all-access-provider";
import { cn } from "@/lib/utils";

const categories = [
  "Release strategy",
  "Creative direction",
  "Marketing",
  "Career guidance",
  "Studio & production",
];

function VoiceReply({ reply }: { reply: MemberReply }) {
  const { loadVoiceReply } = useAllAccess();
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  if (url) return <audio controls autoPlay preload="none" src={url} className="mt-2 h-9 w-full" />;
  return (
    <button
      type="button"
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        try {
          setUrl(await loadVoiceReply(reply.id));
        } catch (error) {
          toast.error(error instanceof Error ? error.message : "Voice reply could not be loaded");
        } finally {
          setLoading(false);
        }
      }}
      className="mt-2 min-h-11 rounded-lg border border-primary/30 px-3 text-[11px] font-semibold text-primary"
    >
      {loading ? "Opening private audio…" : "Play private voice reply"}
    </button>
  );
}

export function MemberAsk() {
  const { state, activeBenefits, now, askQuestion } = useAllAccess();
  const [category, setCategory] = useState(categories[0]!);
  const [question, setQuestion] = useState("");
  const [musicLink, setMusicLink] = useState("");
  const [busy, setBusy] = useState(false);
  const current = now ?? new Date();
  const usedPeriods = state.questions
    .filter((item) => !item.creditRestored)
    .map((item) => item.period);
  const questionAvailable = monthlyQuestionAvailable(usedPeriods, current);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const result = await askQuestion({ category, body: question, musicLink });
    setBusy(false);
    if (result.ok) {
      setQuestion("");
      setMusicLink("");
      toast.success(result.message);
    } else toast.error(result.message);
  };

  return (
    <section
      aria-labelledby="ask-heading"
      className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-4 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <MessageCircleQuestion className="mt-1 h-6 w-6 shrink-0 text-primary" />
        <div>
          <h1 id="ask-heading" className="text-2xl font-black tracking-tight sm:text-3xl">
            Ask Jay
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            One private career question per calendar month. No rollover.
          </p>
        </div>
      </div>
      <div
        className={cn(
          "mt-5 rounded-xl border px-3 py-2 text-xs",
          questionAvailable
            ? "border-primary/25 bg-primary/[0.06] text-primary"
            : "border-border bg-secondary/50 text-muted-foreground",
        )}
      >
        {questionAvailable
          ? "This month’s question is available."
          : "This month’s question credit is used."}{" "}
        Reset: {nextMonthlyResetLabel(current)}.
      </div>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <label className="block text-xs font-semibold">
          Category
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal"
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-semibold">
          Your private question
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={2000}
            rows={5}
            placeholder="What are you working through? Add context so the answer can be useful."
            className="mt-1.5 w-full resize-none rounded-xl border border-input bg-background p-3 text-sm font-normal leading-6 outline-hidden focus:border-primary"
          />
          <span className="block text-right text-[10px] font-normal text-muted-foreground">
            {question.length}/2,000
          </span>
        </label>
        <label className="block text-xs font-semibold">
          Optional music link
          <input
            type="url"
            value={musicLink}
            onChange={(event) => setMusicLink(event.target.value)}
            placeholder="https://soundcloud.com/…"
            className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-hidden focus:border-primary"
          />
        </label>
        <button
          type="submit"
          disabled={busy || !activeBenefits || !questionAvailable}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-action text-sm font-bold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-4 w-4" /> {busy ? "Sending privately…" : "Send private question"}
        </button>
      </form>
      <div className="mt-6 border-t border-border pt-5">
        <h2 className="text-sm font-semibold">Question &amp; response history</h2>
        {state.questions.length === 0 ? (
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            No questions yet. Replies remain visible here after membership expiry.
          </p>
        ) : (
          <ol className="mt-3 space-y-3">
            {state.questions.map((item) => (
              <li key={item.id} className="rounded-xl border border-border bg-background/50 p-3">
                <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <span className="text-primary">{item.category}</span>
                  <span>·</span>
                  <time>{new Date(item.createdAt).toLocaleDateString()}</time>
                  <span className="normal-case">
                    Period {item.period || easternMonthKey(new Date(item.createdAt))}
                  </span>
                  {item.creditRestored ? (
                    <span className="rounded-full bg-secondary px-2 py-0.5">Credit restored</span>
                  ) : null}
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.body}</p>
                {item.musicLink ? (
                  <a
                    href={item.musicLink}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs text-foreground underline underline-offset-4"
                  >
                    Open music link <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
                {item.replies.length ? (
                  <div className="mt-3 space-y-2 border-l-2 border-primary/40 pl-3">
                    {item.replies.map((reply) => (
                      <div key={reply.id} className="text-xs leading-5">
                        <p className="font-semibold text-primary">
                          KRAZYJAY · {reply.kind === "voice" ? "Voice reply" : "Written reply"}
                        </p>
                        {reply.body ? (
                          <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                            {reply.body}
                          </p>
                        ) : null}
                        {reply.kind === "voice" ? <VoiceReply reply={reply} /> : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs italic text-muted-foreground">Awaiting Jay’s reply.</p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
