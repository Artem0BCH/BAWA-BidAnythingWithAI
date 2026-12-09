// React imports (we didn't make this)
import { useState } from "react";

// React components (Custom stuff we made)
import Footer from "../components/footer.jsx";
import Header from "../components/header.jsx";
import Auctions from "../components/auctions.jsx";

function Home() {
    const [query, setQuery] = useState("");

    return (
        <main>
            <Header />

            {/* Search bar for auctions */}
            <section className="home-search-section">
                <input
                    type="search"
                    className="search-bar"
                    placeholder="Search auctions..."
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label="Search auctions"
                />
            </section>

            <Auctions query={query} />

            <Footer />
        </main>
    );
}

export default Home;
