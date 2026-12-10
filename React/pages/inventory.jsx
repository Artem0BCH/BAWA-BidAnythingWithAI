import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Header from "../components/header.jsx";
import Footer from "../components/footer.jsx";
import { useAuth } from "../src/authcontext.jsx";
import "../components/inventory.css";

function getImageUrl(imageUrl) {
    if (!imageUrl) return "";

    if (imageUrl.startsWith("/uploads/")) {
        return `/BAWAdb${imageUrl}`;
    }
    return imageUrl;
}

function InventoryPage() {
    const { token, isLoading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [chatError, setChatError] = useState("");
    const [openingChat, setOpeningChat] = useState(null);

    // load purchased items from backend
    useEffect(() => {
        if (authLoading) return;

        let cancelled = false;

        async function loadInventory() {
            if (!token) {
                setError("Please log in to view your inventory.");
                setLoading(false);
                return;
            }
            try {
                setLoading(true);
                setError("");
                const response = await fetch("/BAWAdb/inventory", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });
                const data = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw new Error(data.error || "Could not load inventory.");
                }
                if (!cancelled) {
                    setItems(Array.isArray(data) ? data : []);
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
        loadInventory();
        return () => {
            cancelled = true;
        };
    }, [token, authLoading]);
    // open or create a conversation with the seller
    async function handleMessageSeller(transactionId) {
        try {
            setOpeningChat(String(transactionId));
            setChatError("");
            const response = await fetch(
                `/BAWAdb/chat/transactions/${transactionId}/conversation`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                },
            );
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.error || "Could not open conversation.");
            }
            navigate(`/messages/${data.conversationId}`);
        } catch (requestError) {
            setChatError(requestError.message);
        } finally {
            setOpeningChat(null);
        }
    }
    return (
        <main className="inventory-page">
            <Header />
            <section className="inventory-container">
                <div className="inventory-heading">
                    <div>
                        <h1>My Inventory</h1>
                        <p>
                            All the items you have successfully won and
                            purchased on BAWA.
                        </p>
                    </div>
                    <span className="inventory-count">
                        {items.length} {items.length === 1 ? "item" : "items"}
                    </span>
                </div>
                {loading && <p>Loading your inventory...</p>}
                {error && (
                    <div className="inventory-error" role="alert">
                        {error}
                    </div>
                )}
                {chatError && (
                    <div className="inventory-error" role="alert">
                        {chatError}
                    </div>
                )}
                {!loading && !error && items.length === 0 && (
                    <div className="inventory-empty">
                        <h2>Your inventory is empty</h2>
                        <p>
                            Items you successfully win and purchase at auction
                            will appear here.
                        </p>
                        <Link to="/home">Browse auctions</Link>
                    </div>
                )}
                {!loading && !error && items.length > 0 && (
                    <div className="inventory-grid">
                        {items.map((item) => (
                            <article
                                className="inventory-card"
                                key={item.transaction_id}
                            >
                                <div className="inventory-image">
                                    {item.image_url ? (
                                        <img
                                            src={getImageUrl(item.image_url)}
                                            alt={item.title}
                                            onError={(event) => {
                                                event.currentTarget.remove();
                                            }}
                                        />
                                    ) : (
                                        <span>No image available</span>
                                    )}
                                </div>
                                <div className="inventory-card-content">
                                    <span className="inventory-status">
                                        Successfully purchased
                                    </span>
                                    <h2>{item.title}</h2>
                                    <p className="inventory-description">
                                        {item.description}
                                    </p>
                                    <div className="inventory-details">
                                        <p>
                                            <strong>Purchase price:</strong>{" "}
                                            {Number(
                                                item.purchase_price,
                                            ).toFixed(2)}{" "}
                                            €
                                        </p>
                                        <p>
                                            <strong>Condition:</strong>{" "}
                                            {item.item_condition}
                                        </p>
                                        <p>
                                            <strong>Seller:</strong>{" "}
                                            {item.seller_username}
                                        </p>
                                        <p>
                                            <strong>Shipping:</strong>{" "}
                                            {item.shipping_type}
                                        </p>
                                        {item.pickup_location && (
                                            <p>
                                                <strong>
                                                    Pickup location:
                                                </strong>{" "}
                                                {item.pickup_location}
                                            </p>
                                        )}
                                        <p>
                                            <strong>Purchased:</strong>{" "}
                                            {new Date(
                                                item.purchased_at,
                                            ).toLocaleString()}
                                        </p>
                                    </div>
                                    <Link
                                        to={`/auction/${item.auction_id}`}
                                        className="inventory-auction-link"
                                    >
                                        View auction details
                                    </Link>
                                    <button
                                        type="button"
                                        className="inventory-message-button"
                                        disabled={
                                            openingChat ===
                                            String(item.transaction_id)
                                        }
                                        onClick={() =>
                                            handleMessageSeller(
                                                item.transaction_id,
                                            )
                                        }
                                    >
                                        {openingChat ===
                                        String(item.transaction_id)
                                            ? "Opening chat..."
                                            : "Message seller"}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
            <Footer />
        </main>
    );
}

export default InventoryPage;
