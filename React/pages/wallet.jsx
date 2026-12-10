// React imports (we didn't make this) <--- fuck does he mean?
import { useEffect, useState } from "react";

// React components (Custom stuff we made) <--- sherlock over here
import Header from "../components/header.jsx";
import Footer from "../components/footer.jsx";
import WalletTransactions from "../components/wallettransactions.jsx";
import { useAuth } from "../src/authcontext.jsx";

// wallet functions (scripts n stuff)
import { getWallet, addDemoCredits } from "../src/walletstorage.js";

// css
import "../components/wallet.css";

function WalletPage() {
    const { token, isLoading: authLoading } = useAuth();
    const [wallet, setWallet] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // load the wallet when the page opens
    useEffect(() => {
        if (authLoading) return;

        if (!token) {
            setError("Please log in to view your wallet.");
            setLoading(false);
            return;
        }

        async function loadWallet() {
            try {
                setLoading(true);

                const walletData = await getWallet(token);

                // Convert database values into numbers
                setWallet({
                    ...walletData,
                    availableBalance: Number(walletData.availableBalance),
                    reservedBalance: Number(walletData.reservedBalance),
                    transactions: walletData.transactions.map(
                        (transaction) => ({
                            ...transaction,
                            amount: Number(transaction.amount),
                        }),
                    ),
                });
                setError("");
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        }
        loadWallet();
    }, [token, authLoading]);

    // format the numbers so it's clear and easy to read
    function formatCredits(amount) {
        return new Intl.NumberFormat("en-US").format(amount);
    }

    // add demo credits to wallet
    async function handleAddCredits(amount) {
        try {
            setError("");
            setMessage("");
            await addDemoCredits(token, amount);
            // update the wallet balance in the Header
            window.dispatchEvent(new Event("bawa-wallet-updated"));

            // Reload wallet and transaction history
            const walletData = await getWallet(token);
            setWallet({
                ...walletData,
                availableBalance: Number(walletData.availableBalance),
                reservedBalance: Number(walletData.reservedBalance),
                transactions: walletData.transactions.map((transaction) => ({
                    ...transaction,
                    amount: Number(transaction.amount),
                })),
            });

            setMessage(
                `${formatCredits(amount)} BAWA Credits were added to your wallet.`,
            );
        } catch (error) {
            setError(error.message);
        }
    }

    return (
        <main className="wallet-page">
            <Header />
            <section id="firstsection" className="wallet-container">
                <h1>My Wallet</h1>
                <p className="wallet-description">
                    Manage your BAWA Credits and view your transaction history.
                </p>

                {loading && <p>Loading wallet...</p>}
                {error && (
                    <div className="alert alert-danger" role="alert">
                        {error}
                    </div>
                )}
                {wallet && !loading && (
                    <>
                        <div className="row g-3 mb-4">
                            <div className="col-md-4">
                                <div className="card wallet-balance-card wallet-available-card h-100">
                                    <div className="card-body">
                                        <p className="wallet-balance-label">
                                            Available balance
                                        </p>
                                        <h2 className="wallet-balance-number">
                                            {formatCredits(
                                                wallet.availableBalance,
                                            )}
                                        </h2>
                                        <span>BAWA Credits</span>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="card wallet-balance-card h-100">
                                    <div className="card-body">
                                        <p className="wallet-balance-label">
                                            Reserved balance
                                        </p>
                                        <h2 className="wallet-balance-number">
                                            {formatCredits(
                                                wallet.reservedBalance,
                                            )}
                                        </h2>
                                        <span>BAWA Credits</span>
                                    </div>
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="card wallet-balance-card h-100">
                                    <div className="card-body">
                                        <p className="wallet-balance-label">
                                            Total balance
                                        </p>

                                        <h2 className="wallet-balance-number">
                                            {formatCredits(
                                                wallet.availableBalance +
                                                    wallet.reservedBalance,
                                            )}
                                        </h2>
                                        <span>BAWA Credits</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="card wallet-section-card mb-4">
                            <div className="card-body">
                                <h2>Add demo credits</h2>
                                <p>
                                    Choose an amount to add to your demo wallet.
                                </p>
                                <div className="d-flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        className="btn wallet-credit-button"
                                        onClick={() => handleAddCredits(100)}
                                    >
                                        +100 Credits
                                    </button>

                                    <button
                                        type="button"
                                        className="btn wallet-credit-button"
                                        onClick={() => handleAddCredits(500)}
                                    >
                                        +500 Credits
                                    </button>
                                    <button
                                        type="button"
                                        className="btn wallet-credit-button"
                                        onClick={() => handleAddCredits(1000)}
                                    >
                                        +1,000 Credits
                                    </button>
                                </div>

                                {message && (
                                    <div
                                        className="alert alert-success mt-3 mb-0"
                                        role="status"
                                    >
                                        {message}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="wallet-information mb-4">
                            <strong>About reserved credits</strong>
                            <p>
                                When you place a bid, the necessary credits will
                                eventually be reserved in your wallet. These
                                credits will not be available for other bids
                                until they are released or used to complete an
                                auction.
                            </p>
                        </div>

                        <WalletTransactions
                            transactions={wallet.transactions}
                        />
                    </>
                )}
            </section>
            <Footer />
        </main>
    );
}

export default WalletPage;
