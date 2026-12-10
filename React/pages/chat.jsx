import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/header.jsx";
import Footer from "../components/footer.jsx";
import { useAuth } from "../src/authcontext.jsx";
import "../components/chat.css";

function formatTime(value) {
    if (!value) return "";
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString([], {
        dateStyle: "short",
        timeStyle: "short"
    });
}

function ChatPage() {
    const { conversationId } = useParams();
    const { token, user, isLoading: authLoading } = useAuth();
    const [conversation, setConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [draft, setDraft] = useState("");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const bottomRef = useRef(null);

    // load the conv info from inbox
    useEffect(() => {
        if (authLoading) return;

        let cancelled = false;
        async function loadConversation() {
            if (!token) {
                setError("Please log in to access this conversation.");
                setLoading(false);
                return;
            }
            try {
                const response = await fetch("/BAWAdb/chat", {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });

                const data = await response.json().catch(() => []);

                if (!response.ok) {
                    throw new Error(
                        data.error || "Could not load conversation"
                    );
                }

                const found = Array.isArray(data)
                    ? data.find(
                        item => String(item.conversation_id) === String(conversationId))
                    : null;
                if (!found) {
                    throw new Error(
                        "Conversation not found"
                    );
                }

                if (!cancelled) {
                    setConversation(found);
                    setError("");
                }

            } catch (requestError) {
                if (!cancelled) {
                    setError(requestError.message);
                }

            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadConversation();
        return () => {cancelled = true;
        };
    }, [token, authLoading, conversationId]);

    // loads messages and refreshes them sometimes
    useEffect(() => {
        if (!token || authLoading || !conversation) return;

        let cancelled = false;
        async function loadMessages() {
            try {
                const response = await fetch(
                    `/BAWAdb/chat/${conversationId}/messages?limit=100`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        data.error || "Could not load messages!"
                    );
                }

                if (!cancelled) {
                    setMessages(data.messages || []);
                }
            } catch (requestError) {
                if (!cancelled) {
                    setError(requestError.message);
                }
            }
        }

        loadMessages();
        const timer = setInterval(loadMessages, 4000);
        return () => {cancelled = true;
            clearInterval(timer);
        };
    }, [token, authLoading, conversationId, conversation]);

    // scrolls to the newest msg when it arrives
    useEffect(() => {
        bottomRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    async function handleSendMessage(event) {
        event.preventDefault();
        const message = draft.trim();

        if (!message || sending) return;
        try {
            setSending(true);
            setError("");

            const response = await fetch(`/BAWAdb/chat/${conversationId}/messages`,{
                    method: "POST", headers: {"Content-Type": "application/json",
                        Authorization: `Bearer ${token}`},
                    body: JSON.stringify({ message })
                }
            );

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {throw new Error(data.error || "Could not send message.");
            }
            setDraft("");

            // new msg loads instantly
            const messagesResponse = await fetch(`/BAWAdb/chat/${conversationId}/messages?limit=100`,
                {headers: {Authorization: `Bearer ${token}`}}
            );
            const messagesData = await messagesResponse
                .json()
                .catch(() => ({}));
            if (!messagesResponse.ok) {
                throw new Error(
                    messagesData.error || "Message sent but refresh failed"
                );
            }

            setMessages(messagesData.messages || []);

        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setSending(false);
        }
    }

    if (authLoading || loading) {
        return (
            <main className="chat-page">
                <Header />
                <section className="chat-container">
                    <p>Loading conversation.......</p>
                </section>
                <Footer />
            </main>
        );
    }

    if (error && !conversation) {
        return (
            <main className="chat-page">
                <Header />
                <section className="chat-container">
                    <div className="chat-error" role="alert">{error}</div>
                    <Link to="/messages">Back to messages</Link>
                </section>
                <Footer />
            </main>
        );
    }
    return (
        <main className="chat-page">
            <Header />
            <section className="chat-container">
                <Link to="/messages" className="chat-back-link"> ← Back to messages </Link>

                <div className="chat-window">
                    <header className="chat-window-header">
                        <div className="conversation-avatar">
                            {conversation?.other_profile_picture ? (
                                <img src={conversation.other_profile_picture} alt=""/>
                            ) : (
                                <span>{(conversation?.other_username || "?").charAt(0).toUpperCase()}</span>
                            )}
                        </div>

                        <div>
                            <h1>{conversation?.other_username}</h1>
                            <p>{conversation?.item_title}</p>
                        </div>
                    </header>

                    {error && (
                        <div className="chat-error" role="alert"> {error}</div>
                    )}
                    <div className="chat-message-list" aria-live="polite">
                        {messages.length === 0 && (
                            <div className="chat-first-message">
                                <p>This is the beginning of your conversation</p>
                                <span>Send a message to get started</span>
                            </div>
                        )}

                        {messages.map(message => {const isMine = Number(message.sender_id) === Number(user?.userId);
                            return (
                                <div
                                    key={message.message_id}
                                    className={`chat-message-row ${
                                        isMine ? "mine" : "theirs"
                                    }`}
                                >
                                    <div className="chat-message-bubble">
                                        {!isMine && (<strong>{message.sender_username}</strong>)}

                                        <p>{message.message_text}</p>
                                        <div className="chat-message-meta">
                                            <time>{formatTime(message.sent_at)}</time>

                                            {isMine && message.read_at && (
                                                <span>Read</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={bottomRef} />
                    </div>

                    <form className="chat-compose" onSubmit={handleSendMessage}
                    >
                        <textarea
                            value={draft}
                            onChange={event => setDraft(event.target.value)}
                            placeholder="Write a message..."
                            maxLength={5000}
                            rows={2}
                            aria-label="Message"
                            disabled={sending}
                        />

                        <div className="chat-compose-bottom">
                            <span>{draft.length}/5000</span>

                            <button type="submit" disabled={!draft.trim() || sending}> {sending ? "Sending..." : "Send message"}</button>
                        </div>
                    </form>
                </div>
            </section>
            <Footer />
        </main>
    );
}
export default ChatPage;
