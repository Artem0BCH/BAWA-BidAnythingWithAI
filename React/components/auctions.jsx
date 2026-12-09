// React Imports (Stuff we didn't make)
import { useEffect, useState } from "react";

// React components (Custom stuff we made)
import { Link } from "react-router-dom";
import QuickBid from "./quickbid.jsx";

// convert the saved image path into a URL the frontend can open
function getImageUrl(imageUrl) {
    if (!imageUrl) return "";
    if (imageUrl.startsWith("/uploads/")) {
        return `/BAWAdb${imageUrl}`;
    }
    return imageUrl;
}

// convert a mariadb datetime into the users local time
function parseDatabaseDate(value) {
    if (!value) return new Date(NaN);
    const [datePart, timePart = "00:00:00"] = String(value)
        .replace("T", " ")
        .split(" ");
    const [year, month, day] = datePart.split("-").map(Number);
    const [hours = 0, minutes = 0, seconds = 0] = timePart
        .split(":")
        .map(Number);
    return new Date(year, month - 1, day, hours, minutes, seconds);
}

// calculate how much time is left before the auction starts or ends
function formatTimeLeft(auction, now) {
    const startTime = parseDatabaseDate(auction.start_time).getTime();
    const endTime = parseDatabaseDate(auction.end_time).getTime();
    const hasStarted = startTime <= now;
    const targetTime = hasStarted ? endTime : startTime;
    const difference = targetTime - now;

    if (!Number.isFinite(difference) || difference <= 0) {
        return hasStarted ? "Auction ended" : "Starting soon";
    }

    const totalSeconds = Math.floor(difference / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const time =
        days > 0
            ? `${days}d ${hours}h ${minutes}m`
            : `${hours}h ${minutes}m ${seconds}s`;

    return hasStarted ? `${time} left` : `Starts in ${time}`;
}

function Auctions({ query = "" }) {
    const [auctions, setAuctions] = useState([]); // these are explained in showusers, but this one basically keeps data
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [now, setNow] = useState(Date.now());

    useEffect(() => {
        async function getAuctions() {
            try {
                // fetches auctions from the dataserver path
                const response = await fetch("/BAWAdb/auctions");

                if (!response.ok) {
                    // if the response is opposite of ok throw an error
                    throw new Error("Failed to retrieve auctions");
                }

                const data = await response.json(); // web request into usable json

                setAuctions(data); // useState saves the web request
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        }

        getAuctions();
    }, []);

    // update the countdown once every second
    useEffect(() => {
        const timer = setInterval(() => {
            setNow(Date.now());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // update the card after a bid is accepted
    function updateAuction(auctionId, result) {
        setAuctions((currentAuctions) =>
            currentAuctions.map((auction) =>
                String(auction.auction_id) === String(auctionId)
                    ? {
                          ...auction,
                          current_price: result.currentPrice,
                          winner_id: result.winnerId,
                          bid_count: result.bidCount,
                          status: "active",
                      }
                    : auction,
            ),
        );
    }

    if (loading) {
        return <p>Loading auctions...</p>;
    }

    if (error) {
        return <p role="alert">{error}</p>;
    }

    // filter auctions using the search bar
    const filteredAuctions = auctions.filter((auction) => {
        const searchableText = [
            auction.title,
            auction.description,
            auction.category_name,
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        return searchableText.includes(query.trim().toLowerCase());
    });

    return (
        <section className="auctions-section">
            <h1>Active auctions</h1>

            {filteredAuctions.length === 0 ? (
                <p>No active auctions right now.</p>
            ) : (
                <div className="auctions-grid">
                    {filteredAuctions.map((auction) => {
                        const startTime = parseDatabaseDate(
                            auction.start_time,
                        ).getTime();

                        const endTime = parseDatabaseDate(
                            auction.end_time,
                        ).getTime();

                        const canBid = now >= startTime && now < endTime;

                        return (
                            <article
                                className="auction-card"
                                key={auction.auction_id}
                            >
                                <Link
                                    to={`/auction/${auction.auction_id}`}
                                    className="auction-card-link"
                                >
                                    <div className="auction-card-image-wrap">
                                        <div className="auction-no-image">
                                            Image unavailable
                                        </div>

                                        {auction.image_url && (
                                            <img
                                                className="auction-card-image"
                                                src={getImageUrl(
                                                    auction.image_url,
                                                )}
                                                alt={auction.title}
                                                onError={(event) => {
                                                    event.currentTarget.remove();
                                                }}
                                            />
                                        )}
                                    </div>

                                    <div className="auction-card-content">
                                        <h2>{auction.title}</h2>

                                        <p className="auction-card-description">
                                            {auction.description}
                                        </p>

                                        <p>
                                            <strong>Current price:</strong>{" "}
                                            {Number(
                                                auction.current_price,
                                            ).toFixed(2)}{" "}
                                            €
                                        </p>

                                        <p>
                                            <strong>Minimum increment:</strong>{" "}
                                            {Number(
                                                auction.minimum_increment,
                                            ).toFixed(2)}{" "}
                                            €
                                        </p>

                                        <p>
                                            <strong>Location:</strong>{" "}
                                            {auction.pickup_location ||
                                                (auction.shipping_type ===
                                                "Shipping"
                                                    ? "Shipping available"
                                                    : "Not specified")}
                                        </p>

                                        <p>
                                            <strong>Time left:</strong>{" "}
                                            {formatTimeLeft(auction, now)}
                                        </p>

                                        <p>
                                            <strong>Time compensation:</strong>{" "}
                                            {Number(
                                                auction.compensate_for_downtime,
                                            ) === 1
                                                ? "Yes"
                                                : "No"}
                                        </p>
                                    </div>
                                </Link>

                                <div className="auction-card-actions">
                                    <span>
                                        {Number(auction.bid_count)} bids
                                    </span>

                                    <QuickBid
                                        auctionId={auction.auction_id}
                                        currentPrice={auction.current_price}
                                        minimumIncrement={
                                            auction.minimum_increment
                                        }
                                        canBid={canBid}
                                        onBidSuccess={(result) =>
                                            updateAuction(
                                                auction.auction_id,
                                                result,
                                            )
                                        }
                                    />
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

export default Auctions;
