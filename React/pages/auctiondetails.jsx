// React Imports (Stuff we didn't make)
import { useEffect, useState } from "react";

// React components (Custom stuff we made)
import { Link, useParams } from "react-router-dom";
import Header from "../components/header.jsx";
import Footer from "../components/footer.jsx";
import QuickBid from "../components/quickbid.jsx";

// convert the saved image path into a URL the frontend can open
function getImageUrl(imageUrl) {
    if (!imageUrl) return "";
    if (imageUrl.startsWith("/uploads/")) {
        return `/BAWAdb${imageUrl}`;
    }

    return imageUrl;
}

// convert mariadb datetime into local time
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

function AuctionDetails() {
    const { auctionId } = useParams();

    const [details, setDetails] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [selectedImage, setSelectedImage] = useState(0);
    const [now, setNow] = useState(Date.now());

    // load the full auction information when this page opens
    useEffect(() => {
        let cancelled = false;

        async function getAuctionDetails() {
            setLoading(true);
            setError("");
            try {
                const response = await fetch(`/BAWAdb/auctions/${auctionId}`);
                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        data.error || "Could not load this auction.",
                    );
                }
                if (!cancelled) {
                    setDetails(data);
                    setSelectedImage(0);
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
        getAuctionDetails();

        return () => {
            cancelled = true;
        };
    }, [auctionId]);

    // update the current time
    useEffect(() => {
        const timer = setInterval(() => {
            setNow(Date.now());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    // reload auction information after a successful bid
    function refreshAuction() {
        fetch(`/BAWAdb/auctions/${auctionId}`)
            .then((response) => response.json())
            .then((data) => {
                if (data.auction) {
                    setDetails(data);
                }
            })
            .catch((requestError) => {
                console.error("Could not refresh auction:", requestError);
            });
    }

    if (loading) {
        return (
            <main>
                <Header />

                <section id="firstsection">
                    <p>Loading auction...</p>
                </section>

                <Footer />
            </main>
        );
    }

    if (error || !details) {
        return (
            <main>
                <Header />

                <section id="firstsection">
                    <p role="alert">{error || "Auction not found."}</p>

                    <Link to="/home">Back to auctions</Link>
                </section>

                <Footer />
            </main>
        );
    }

    const { auction, images, bids } = details;

    const selected = images[selectedImage] || images[0];

    const startTime = parseDatabaseDate(auction.start_time).getTime();
    const endTime = parseDatabaseDate(auction.end_time).getTime();

    const canBid = now >= startTime && now < endTime;

    return (
        <main>
            <Header />

            <section id="firstsection" className="auction-detail-page">
                <Link to="/home" className="auction-back-link">
                    ← Back to auctions
                </Link>

                <div className="auction-detail-layout">
                    <div className="auction-detail-gallery">
                        <div className="auction-detail-main-image">
                            {selected && selected.image_url ? (
                                <img
                                    src={getImageUrl(selected.image_url)}
                                    alt={auction.title}
                                    onError={(event) => {
                                        event.currentTarget.remove();
                                    }}
                                />
                            ) : (
                                <div className="auction-no-image">
                                    Image unavailable
                                </div>
                            )}
                        </div>

                        {images.length > 1 && (
                            <div className="auction-detail-thumbnails">
                                {images.map((image, index) => (
                                    <button
                                        type="button"
                                        key={image.image_id}
                                        className={
                                            index === selectedImage
                                                ? "selected"
                                                : ""
                                        }
                                        onClick={() => setSelectedImage(index)}
                                    >
                                        <img
                                            src={getImageUrl(image.image_url)}
                                            alt={`${auction.title} ${index + 1}`}
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="auction-detail-information">
                        <p className="auction-category">
                            {auction.category_name}
                        </p>

                        <h1>{auction.title}</h1>

                        <p className="auction-detail-seller">
                            Listed by {auction.seller_username}
                        </p>

                        <div className="auction-detail-price">
                            <span>Current price</span>

                            <strong>
                                {Number(auction.current_price).toFixed(2)} €
                            </strong>
                        </div>

                        <p>
                            <strong>Minimum increment:</strong>{" "}
                            {Number(auction.minimum_increment).toFixed(2)} €
                        </p>

                        <p>
                            <strong>Starting price:</strong>{" "}
                            {Number(auction.starting_price).toFixed(2)} €
                        </p>

                        <p>
                            <strong>Number of bids:</strong>{" "}
                            {Number(auction.bid_count)}
                        </p>

                        <p>
                            <strong>Condition:</strong> {auction.item_condition}
                        </p>

                        <p>
                            <strong>Location:</strong>{" "}
                            {auction.pickup_location ||
                                (auction.shipping_type === "Shipping"
                                    ? "Shipping available"
                                    : "Not specified")}
                        </p>

                        <p>
                            <strong>Shipping:</strong> {auction.shipping_type}
                        </p>

                        <p>
                            <strong>Time compensation:</strong>{" "}
                            {Number(auction.compensate_for_downtime) === 1
                                ? "Yes"
                                : "No"}
                        </p>

                        <p>
                            <strong>Auction starts:</strong>{" "}
                            {parseDatabaseDate(
                                auction.start_time,
                            ).toLocaleString()}
                        </p>

                        <p>
                            <strong>Auction ends:</strong>{" "}
                            {parseDatabaseDate(
                                auction.end_time,
                            ).toLocaleString()}
                        </p>

                        <QuickBid
                            auctionId={auction.auction_id}
                            currentPrice={auction.current_price}
                            minimumIncrement={auction.minimum_increment}
                            canBid={canBid}
                            onBidSuccess={refreshAuction}
                        />
                    </div>
                </div>

                <section className="auction-full-description">
                    <h2>Description</h2>

                    <p>{auction.description}</p>

                    {(auction.brand !== "Unknown" ||
                        auction.model !== "Unknown") && (
                        <div>
                            {auction.brand !== "Unknown" && (
                                <p>
                                    <strong>Brand:</strong> {auction.brand}
                                </p>
                            )}

                            {auction.model !== "Unknown" && (
                                <p>
                                    <strong>Model:</strong> {auction.model}
                                </p>
                            )}
                        </div>
                    )}
                </section>

                <section className="auction-bid-history">
                    <h2>Bid history</h2>

                    {bids.length === 0 ? (
                        <p>No bids have been placed yet.</p>
                    ) : (
                        <div className="auction-bid-history-list">
                            {bids.map((bid) => (
                                <div
                                    className="auction-bid-history-row"
                                    key={bid.bid_id}
                                >
                                    <span>{bid.username}</span>

                                    <strong>
                                        {Number(bid.bid_amount).toFixed(2)} €
                                    </strong>

                                    <span>
                                        {parseDatabaseDate(
                                            bid.bid_time,
                                        ).toLocaleString()}
                                    </span>

                                    <span>{bid.status}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </section>

            <Footer />
        </main>
    );
}

export default AuctionDetails;
