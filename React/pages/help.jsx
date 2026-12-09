// React components (Custom stuff we made)
import Footer from "../components/footer.jsx";
import Header from "../components/header.jsx";

// React Imports (Stuff we didn't make)

function HelpPage() {
    return (
        <>
            <main>
                <Header />
                <section id="firstsection">
                    <div>
                        <h1>Guides and Useful Resources</h1>
                        <div>
                            <div id="GuidesandUsefulResources">
                                <h2>Guides</h2>
                                <div className="listInfo" id="guidesList">
                                    <h3>Guide on how to get started</h3>
                                    <h3>Guide A</h3>
                                    <h3>Guide B</h3>
                                </div>
                                <h2>Useful resources</h2>
                                <div className="listInfo" id="usefulResourcesList">
                                    <a href="https://en.wikipedia.org/wiki/Bidding">
                                        Wikipedia article on Bidding
                                    </a>
                                    <a href="https://en.wikipedia.org/wiki/Auction">
                                        Wikipedia article on Auctions
                                    </a>
                                    <a href="https://www.luvn.fi/en/help-gambling-problems">
                                        Help for gambling problems in Finland
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
                <Footer />
            </main>
        </>
    );
}
export default HelpPage;
