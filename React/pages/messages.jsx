// I-i.i imp.orts
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../components/header.jsx";
import Footer from "../components/footer.jsx";
import { useAuth } from "../src/authcontext.jsx";
import "../components/chat.css";

function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString();
}

function MessagesPage() {
    const { token, isLoading: authLoading } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
        if (authLoading) return;
        let cancelled = false;

        async function loadConversations() {if (!token) {setError("Please log in to view messages");
            setLoading(false);
            return;
            }
            try {
                const response = await fetch("/BAWAdb/chat", {
                    headers: {Authorization: `Bearer ${token}`
                    }
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw new Error(
                        data.error || "Could not load messages :("
                    );
                }

                if (!cancelled) {
                    setConversations(Array.isArray(data) ? data : []);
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
        loadConversations();
        
        const timer = setInterval(loadConversations, 10000);
        return () => {
            cancelled = true;
            clearInterval(timer);
        };
    }, [token, authLoading]);
    return (
        <main className="chat-page">
            <Header />
            <section className="chat-container">
                <div className="chat-page-heading">
                    <div>
                        <h1>Messages</h1>
                        <p>Conversations with buyers and sellers about your purchases</p>
                    </div>
                </div>
                {loading && <p>Loading conversations...</p>}
                {error && (
                    <div className="chat-error" role="alert">
                        {error}
                    </div>
                )}

                {!loading && !error && conversations.length === 0 && (
                    <div className="chat-empty">
                        <div className="chat-empty-icon">
                            <span aria-hidden="true">✉</span>
                        </div>
                        <h2>No conversations yet!</h2>
                        <p>When purchase is compleated you can text the seller throught inventory</p>
                        <Link to="/home" className="chat-primary-link">Browse auctions</Link>
                    </div>
                )}

                {!loading && !error && conversations.length > 0 && (
                    <div className="conversation-list">
                        {conversations.map(conversation => (
                            <Link
                                to={`/messages/${conversation.conversation_id}`}
                                className="conversation-card"
                                key={conversation.conversation_id}>
                                <div className="conversation-avatar">
                                    {conversation.other_profile_picture ? (
                                        <img src={conversation.other_profile_picture}alt=" "/>) 
                                        : (
                                        <span>{(conversation.other_username || "?").charAt(0).toUpperCase()}</span>
                                    )}
                                </div>

                                <div className="conversation-main">
                                    <div className="conversation-top-row">
                                        <h2>
                                            {conversation.other_username}
                                        </h2>
                                        <time>{formatDate(conversation.last_message_at || conversation.created_at)}</time>
                                    </div>
                                    <p className="conversation-item-title">{conversation.item_title}</p>
                                    <p className="conversation-last-message">{conversation.last_message || "Conversation created. Send the first message!"}</p>
                                </div>

                                {Number(conversation.unread_count) > 0 && (
                                    <span className="conversation-unread">
                                        {Number(conversation.unread_count)}
                                    </span>
                                )}
                            </Link>
                        ))}
                    </div>
                )}
            </section>
            <Footer />
        </main>
    );
}
export default MessagesPage;
