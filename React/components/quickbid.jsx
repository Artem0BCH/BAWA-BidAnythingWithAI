// React Imports (Stuff we didn't make)
import { useState } from "react";

// React components (Custom stuff we made)
import { useAuth } from "../src/authcontext.jsx";

function QuickBid({
    auctionId,
    currentPrice,
    minimumIncrement,
    canBid = true,
    onBidSuccess,
}) {
    const { token } = useAuth();

    const [isOpen, setIsOpen] = useState(false);
    const [amount, setAmount] = useState("");
    const [message, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    // calculate the smallest allowed bid
    const minimumBid = (
        Number(currentPrice) + Number(minimumIncrement)
    ).toFixed(2);

    // send the bid to the backend
    async function handleSubmit(event) {
        event.preventDefault();
        setMessage("");

        if (!token) {
            setMessage("Please log in before placing a bid.");
            return;
        }

        if (!canBid) {
            setMessage("This auction is not accepting bids right now.");
            return;
        }

        if (
            !Number.isFinite(Number(amount)) ||
            Number(amount) < Number(minimumBid)
        ) {
            setMessage(`The minimum next bid is ${minimumBid} €.`);
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(`/BAWAdb/auctions/${auctionId}/bids`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    amount: Number(amount),
                }),
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    result.error || `Bid failed (HTTP ${response.status}).`,
                );
            }

            setMessage("Your bid was placed successfully.");
            // update the wallet balance in the header after reserving credits
            window.dispatchEvent(new Event("bawa-wallet-updated"));
            setAmount("");

            // update the auction card or details page
            if (onBidSuccess) {
                onBidSuccess(result);
            }
        } catch (error) {
            setMessage(error.message || "Could not place your bid.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="quick-bid">
            {!isOpen ? (
                <button
                    type="button"
                    className="quick-bid-button"
                    disabled={!canBid}
                    onClick={() => setIsOpen(true)}
                    title={
                        !canBid
                            ? "Bidding is not currently open"
                            : "Place a bid"
                    }
                >
                    Bid
                </button>
            ) : (
                <form onSubmit={handleSubmit} className="quick-bid-form">
                    <label htmlFor={`bid-${auctionId}`}>
                        Your bid (minimum {minimumBid} €)
                    </label>

                    <input
                        id={`bid-${auctionId}`}
                        type="number"
                        min={minimumBid}
                        step="0.01"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        required
                    />

                    <div className="quick-bid-actions">
                        <button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? "Submitting..." : "Place bid"}
                        </button>

                        <button
                            type="button"
                            className="quick-bid-cancel"
                            onClick={() => {
                                setIsOpen(false);
                                setMessage("");
                            }}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {message && (
                <p className="quick-bid-message" role="status">
                    {message}
                </p>
            )}
        </div>
    );
}

export default QuickBid;
