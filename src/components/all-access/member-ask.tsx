import { useState } from "react";
import { ExternalLink, MessageCircleQuestion, Send } from "lucide-react";
import { toast } from "sonner";
import { easternMonthKey, monthlyQuestionAvailable, nextMonthlyResetLabel } from "@/lib/all-access";
import { useAllAccessDemo } from "@/lib/all-access-demo";
import { cn } from "@/lib/utils";

const categories = [
  "Release strategy",
  "Creative direction",
  "Marketing",
  "Career guidance",
  "Studio & production",
];

export function MemberAsk() {
  const { state, activeBenefits, demoNow, askDemoQuestion } = useAllAccessDemo();
  const [category, setCategory] = useState(categories[0]!);
  const [question, setQuestion] = useState("");
  const [musicLink, setMusicLink] = useState("");
  const now = demoNow ?? new Date(0);
  const usedPeriods = state.questions
    .filter((item) => !item.creditRestored)
    .map((item) => item.period);
  const questionAvailable = monthlyQuestionAvailable(usedPeriods, now);

  const submitQuestion = (event: React.FormEvent) => {
    event.preventDefault();
    const result = askDemoQuestion({ category, body: question, musicLink });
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
        <MessageCircleQuestion className="mt-1 h-6 w-6 shrink-0 text-gold" />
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
            ? "border-gold/25 bg-gold/[0.06] text-gold"
            : "border-border bg-secondary/50 text-muted-foreground",
        )}
      >
        {questionAvailable
          ? "This month’s demo question is available."
          : "This month’s question credit is used."}{" "}
        Reset: {nextMonthlyResetLabel(now)}.
      </div>
      <form onSubmit={submitQuestion} className="mt-4 space-y-3">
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
            className="mt-1.5 w-full resize-none rounded-xl border border-input bg-background p-3 text-sm font-normal leading-6 outline-none focus:border-gold"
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
            className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-normal outline-none focus:border-gold"
          />
        </label>
        <button
          type="submit"
          disabled={!activeBenefits || !questionAvailable}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gold text-sm font-bold text-gold-foreground disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send className="h-4 w-4" /> Add to private demo inbox
        </button>
      </form>
      <div className="mt-6 border-t border-border pt-5">
        <h2 className="text-sm font-semibold">Question &amp; response history</h2>
        {state.questions.length === 0 ? (
          <p className="mt-3 text-xs leading-5 text-muted-foreground">
            No demo questions yet. Replies remain visible here after membership expiry.
          </p>
        ) : (
          <ol className="mt-3 space-y-3">
            {state.questions.map((item) => (
              <li key={item.id} className="rounded-xl border border-border bg-background/50 p-3">
                <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <span className="text-gold">{item.category}</span>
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
                    className="mt-2 inline-flex items-center gap-1 text-xs text-gold underline underline-offset-4"
                  >
                    Open music link <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
                {item.replies.length ? (
                  <div className="mt-3 space-y-2 border-l-2 border-gold/40 pl-3">
                    {item.replies.map((reply) => (
                      <div key={reply.id} className="text-xs leading-5">
                        <p className="font-semibold text-gold">
                          KRAZYJAY · {reply.kind === "voice" ? "Voice reply" : "Written reply"}
                        </p>
                        {reply.body ? (
                          <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                            {reply.body}
                          </p>
                        ) : null}
                        {reply.audioDataUrl ? (
                          <audio
                            controls
                            preload="none"
                            src={reply.audioDataUrl}
                            className="mt-2 h-9 w-full"
                          />
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs italic text-muted-foreground">
                    Awaiting a demo admin reply.
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
