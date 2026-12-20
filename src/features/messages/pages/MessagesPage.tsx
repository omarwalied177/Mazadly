import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { useAuth } from "../../../shared/context/AuthContext";
import { fetchThread, fetchThreads, postMessage, type Thread, type ThreadSummary } from "../../../shared/api/messages";
import { formatDateTime, timeAgo } from "../../../shared/lib/format";

export function MessagesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const token = user?.token;

  const [threads, setThreads] = useState<ThreadSummary[]>([]);
  const [thread, setThread] = useState<Thread | null>(null);
  const [draft, setDraft] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const loadList = useCallback(async () => {
    if (!token) return;
    setLoadingList(true);
    try {
      const { threads: list } = await fetchThreads(token);
      setThreads(list);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your messages");
    } finally {
      setLoadingList(false);
    }
  }, [token]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!token || !id) {
        setThread(null);
        return;
      }
      setLoadingThread(true);
      try {
        const data = await fetchThread(id, token);
        if (!cancelled) {
          setThread(data);
          setError("");
          loadList();
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not open that conversation");
      } finally {
        if (!cancelled) setLoadingThread(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id, token, loadList]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length, id]);

  async function handleSend(event: React.FormEvent) {
    event.preventDefault();
    if (!token || !id || !draft.trim() || sending) return;
    setSending(true);
    try {
      const message = await postMessage(id, draft.trim(), token);
      setThread((current) =>
        current ? { ...current, messages: [...current.messages, message] } : current
      );
      setDraft("");
      setError("");
      loadList();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send that message");
    } finally {
      setSending(false);
    }
  }

  const active = thread?.id === id ? thread : null;

  return (
    <div className="mz-section">
      <div className="mz-container">
        <div className="mz-pagehead">
          <div>
            <div className="mz-eyebrow">Messages</div>
            <h1 className="mz-h1">Your conversations</h1>
          </div>
        </div>

        {error && <div className="mz-error" style={{ marginBottom: "var(--s4)" }}>{error}</div>}

        <div className="mz-threads">
          <aside className="mz-threads__list" aria-label="Conversations">
            {loadingList && threads.length === 0 && <p className="mz-small">Loading…</p>}
            {!loadingList && threads.length === 0 && (
              <div className="mz-empty mz-empty--tight">
                <p className="mz-small">No conversations yet.</p>
                <p className="mz-micro">
                  Open a listing and use “Message the seller”, or reply to a request.
                </p>
                <Link to="/marketplace" className="mz-btn mz-btn--secondary mz-btn--sm">
                  Browse listings
                </Link>
              </div>
            )}
            {threads.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/messages/${item.id}`)}
                className={`mz-thread${item.id === id ? " is-active" : ""}`}
                aria-current={item.id === id ? "true" : undefined}
              >
                <div className="mz-row">
                  <span className="mz-strong">{item.with?.name || "Mazadly member"}</span>
                  {item.unread > 0 && <span className="mz-count">{item.unread}</span>}
                </div>
                <div className="mz-micro">{item.about ? item.about.title : "General"}</div>
                <div className="mz-small mz-thread__preview">{item.lastMessagePreview || "No messages yet"}</div>
                <div className="mz-micro">{item.lastMessageAt ? timeAgo(item.lastMessageAt) : ""}</div>
              </button>
            ))}
          </aside>

          <section className="mz-threads__pane" aria-label="Conversation">
            {!id && (
              <div className="mz-empty">
                <MessageSquare size={18} />
                <p className="mz-small">Pick a conversation to read it.</p>
              </div>
            )}
            {id && loadingThread && !active && <p className="mz-small">Loading…</p>}
            {id && active && (
              <>
                <div className="mz-threads__head">
                  <div>
                    <div className="mz-strong">{active.with?.name || "Mazadly member"}</div>
                    {active.about && (
                      <div className="mz-micro">
                        {active.about.type === "listing" ? "Listing" : "Request"}: {active.about.title}
                      </div>
                    )}
                  </div>
                  {active.about && (
                    <Link
                      className="mz-btn mz-btn--ghost mz-btn--sm"
                      to={active.about.type === "listing" ? `/listing/${active.about.id}` : "/requests"}
                    >
                      <ArrowLeft size={14} /> Open
                    </Link>
                  )}
                </div>

                <div className="mz-threads__body">
                  {active.messages.length === 0 && (
                    <p className="mz-small">No messages yet. Say hello.</p>
                  )}
                  {active.messages.map((message) => (
                    <div key={message.id} className={`mz-msg${message.mine ? " is-mine" : ""}`}>
                      <div className="mz-msg__body">{message.body}</div>
                      <div className="mz-micro">{formatDateTime(message.createdAt)}</div>
                    </div>
                  ))}
                  <div ref={endRef} />
                </div>

                <form className="mz-threads__compose" onSubmit={handleSend}>
                  <label className="mz-visually-hidden" htmlFor="reply">
                    Reply
                  </label>
                  <input
                    id="reply"
                    className="mz-input"
                    placeholder="Write a reply"
                    value={draft}
                    maxLength={2000}
                    onChange={(event) => setDraft(event.target.value)}
                  />
                  <button type="submit" className="mz-btn mz-btn--primary" disabled={sending || !draft.trim()}>
                    {sending ? "Sending…" : "Send"}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
