// React imports (we didn't make this)
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// React components (Custom stuff we made)
import AuthModal from "./authmodal.jsx";
import { useAuth } from "../src/authcontext.jsx";

// wallet functions (scripts n stuff)
import { getWallet } from "../src/walletstorage.js";

import "./auth.css";

export default function Header() {
    const [open, setOpen] = useState(false);
    const [authModalMode, setAuthModalMode] = useState(null);
    const [availableBalance, setAvailableBalance] = useState(null);

    const { user, token, isLoading, logout } = useAuth();

    // get the current wallet balance
    useEffect(() => {
        if (isLoading) return;

        if (!user || !token) {
            setAvailableBalance(null);
            return;
        }

        let cancelled = false;

        async function loadWallet() {
            try {
                const wallet = await getWallet(token);

                if (!cancelled) {
                    setAvailableBalance(Number(wallet.availableBalance));
                }
            } catch (error) {
                console.error("Could not load wallet balance:", error);

                if (!cancelled) {
                    setAvailableBalance(null);
                }
            }
        }

        loadWallet();

        // update the balance when something changes in the wallet
        window.addEventListener("bawa-wallet-updated", loadWallet);
        window.addEventListener("focus", loadWallet);

        return () => {
            cancelled = true;
            window.removeEventListener("bawa-wallet-updated", loadWallet);
            window.removeEventListener("focus", loadWallet);
        };
    }, [user, token, isLoading]);

    // close the authentication popup
    function closeAuthModal() {
        setAuthModalMode(null);
    }

    // format wallet credits
    function formatCredits(amount) {
        return new Intl.NumberFormat("en-US", {
            maximumFractionDigits: 2,
        }).format(amount);
    }

    return (
        <>
            <header className="header">
                <button
                    className="menu-btn"
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label="Open navigation menu"
                >
                    ☰
                </button>

                <Link to="/home" className="logo">
                    BAWA
                </Link>

                <div className="header-account-actions">
                    {!isLoading && !user && (
                        <>
                            <button
                                type="button"
                                className="header-login-button"
                                onClick={() => setAuthModalMode("login")}
                            >
                                Log in
                            </button>

                            <button
                                type="button"
                                className="header-create-button"
                                onClick={() => setAuthModalMode("register")}
                            >
                                Create account
                            </button>
                        </>
                    )}

                    {isLoading && (
                        <span className="header-auth-loading">Loading...</span>
                    )}

                    {user && (
                        <div className="header-user">
                            <Link
                                to="/wallet"
                                className="header-wallet-balance"
                                title="Open your wallet"
                            >
                                {availableBalance === null
                                    ? "Wallet"
                                    : `${formatCredits(availableBalance)} Credits`}
                            </Link>

                            <img
                                className="header-user-picture"
                                src={
                                    user.profilePicture ||
                                    "/default-profile.svg"
                                }
                                alt=""
                                onError={(event) => {
                                    event.currentTarget.onerror = null;
                                    event.currentTarget.src =
                                        "/default-profile.svg";
                                }}
                            />

                            <span className="header-user-name">
                                {user.username}
                            </span>

                            <button
                                type="button"
                                className="header-logout-button"
                                onClick={logout}
                            >
                                Log out
                            </button>
                        </div>
                    )}
                </div>
            </header>

            {/* Navigation sidebar */}
            {open && <div className="overlay" onClick={() => setOpen(false)} />}

            <nav className={`sidebar ${open ? "open" : ""}`}>
                <button
                    className="close-btn"
                    type="button"
                    onClick={() => setOpen(false)}
                >
                    x
                </button>

                <a href="/" onClick={() => setOpen(false)}>
                    Home
                </a>

                <a href="/home" onClick={() => setOpen(false)}>
                    Auctions
                </a>

                <a href="/uploading" onClick={() => setOpen(false)}>
                    Upload a product
                </a>

                <a href="/wallet" onClick={() => setOpen(false)}>
                    Wallet
                </a>

                <a href="/contact" onClick={() => setOpen(false)}>
                    Contact
                </a>
            </nav>

            {authModalMode && (
                <AuthModal
                    initialMode={authModalMode}
                    onClose={closeAuthModal}
                />
            )}
        </>
    );
}
