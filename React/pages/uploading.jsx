// React imports (we didn't make this)
import { useState } from "react";

// React components (Custom stuff we made)
import Footer from "../components/footer.jsx";
import Header from "../components/header.jsx";
import ProductInformation from "../components/productinformation.jsx";
import ImageUploader from "../components/imageuploader.jsx";
import AuctionSettings from "../components/auctionsettings.jsx";
import ShippingOptions from "../components/shippingoptions.jsx";
import AdditionalInformation from "../components/additionalinformation.jsx";
import UploadTerms from "../components/uploadterms.jsx";
import ListGood from "../components/listgood.jsx";

// authentication
import { useAuth } from "../src/authcontext.jsx";

function UploadingPage() {
    const [images, setImages] = useState([]); // saving info
    const [message, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { token, isLoading } = useAuth();

    // Send the product information and images to the dataserver
    async function handleSubmit(event) {
        event.preventDefault();

        if (isLoading) {
            setMessage("Authentication is still loading. Please try again.");
            return;
        }

        if (!token) {
            setMessage("Please log in before creating an auction.");
            return;
        }

        // At least one image is required
        if (images.length === 0) {
            setMessage("Please add at least one image.");
            return;
        }

        const formElement = event.currentTarget;
        const fields = new FormData(formElement);

        // Collecting info from the existing form fields
        const title = String(fields.get("title") || "").trim();
        const description = String(fields.get("description") || "").trim();
        const category = String(fields.get("category") || "");
        const condition = String(fields.get("condition") || "");

        const startingPrice = Number(fields.get("starting_price"));
        const minimumIncrement = Number(fields.get("minimum_increment"));

        const reservePriceField = fields.get("reserve_price");

        const reservePrice =
            reservePriceField === null || reservePriceField === ""
                ? 0
                : Number(reservePriceField);

        const startTime = String(fields.get("start_time") || "");
        const endTime = String(fields.get("end_time") || "");

        const shippingType = String(fields.get("shipping_type") || "");
        const pickupLocation = String(
            fields.get("pickup_location") || "",
        ).trim();

        const compensateForDowntime =
            fields.get("compensate_for_downtime") === "true";

        // Check the required information
        if (!title || !description || !category || !condition) {
            setMessage("Please complete all product information.");
            return;
        }

        // Check the auction prices
        if (
            !Number.isFinite(startingPrice) ||
            startingPrice <= 0 ||
            !Number.isFinite(minimumIncrement) ||
            minimumIncrement <= 0 ||
            !Number.isFinite(reservePrice) ||
            reservePrice < 0
        ) {
            setMessage("Please enter valid auction prices.");
            return;
        }

        if (reservePrice > 0 && reservePrice < startingPrice) {
            setMessage(
                "The reserve price cannot be lower than the starting price.",
            );
            return;
        }

        // Check the auction dates
        const startDate = new Date(startTime);
        const endDate = new Date(endTime);

        if (
            Number.isNaN(startDate.getTime()) ||
            Number.isNaN(endDate.getTime())
        ) {
            setMessage("Please enter valid auction start and end times.");
            return;
        }

        if (endDate <= startDate || endDate <= new Date()) {
            setMessage("The auction must have a valid future end time.");
            return;
        }

        if (
            (shippingType === "Pick Up" || shippingType === "Both") &&
            !pickupLocation
        ) {
            setMessage("Please enter a pickup location.");
            return;
        }

        // FormData is used because the request includes image files
        const uploadData = new FormData();

        uploadData.append("title", title);
        uploadData.append("description", description);
        uploadData.append("category", category);
        uploadData.append("condition", condition);

        uploadData.append("startingPrice", String(startingPrice));
        uploadData.append("minimumIncrement", String(minimumIncrement));
        uploadData.append("reservePrice", String(reservePrice));

        uploadData.append("startTime", startTime);
        uploadData.append("endTime", endTime);

        uploadData.append("shippingType", shippingType);
        uploadData.append("pickupLocation", pickupLocation);

        uploadData.append(
            "compensateForDowntime",
            String(compensateForDowntime),
        );

        // Add all selected images to the same request
        images.forEach((image) => {
            uploadData.append("images", image);
        });

        setIsSubmitting(true);
        setMessage("");

        try {
            // Send the listing to Express
            const response = await fetch("/BAWAdb/listings", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: uploadData,
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    result.error ||
                        `Listing upload failed (HTTP ${response.status}).`,
                );
            }

            setMessage(
                `Your product was listed successfully. Auction ID: ${result.auctionId}.`,
            );

            // Clear the form after successful upload
            setImages([]);
            formElement.reset();
        } catch (error) {
            setMessage(error.message || "Could not upload your listing.");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main>
            <Header />

            <section id="firstsection">
                <div>
                    <h1>Uploading</h1>

                    <div id="NoticeBeforeUploading">
                        <p>
                            An <abbr title="Asterisk = *">asterisk</abbr> means
                            the field is mandatory.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <ProductInformation />

                        <ImageUploader images={images} setImages={setImages} />

                        <AuctionSettings />
                        <ShippingOptions />
                        <AdditionalInformation />
                        <UploadTerms />

                        <ListGood disabled={isSubmitting || isLoading} />

                        {isSubmitting && (
                            <p role="status">Uploading product...</p>
                        )}

                        {message && <p role="status">{message}</p>}
                    </form>
                </div>
            </section>

            <Footer />
        </main>
    );
}

export default UploadingPage;
