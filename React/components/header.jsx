// React imports (we didn't make this)
import { useState } from "react";

// React components (Custom stuff we made)
import AuthModal from "./authmodal.jsx";
import { useAuth } from "../src/authcontext.jsx";

import "./auth.css";

export default function Header() {
    const [open, setOpen] = useState(false);
    const [authModalMode, setAuthModalMode] = useState(null);

    const { user, isLoading, logout } = useAuth();

    // close the authentication popup
    function closeAuthModal() {
        setAuthModalMode(null);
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

                <h1 className="logo">BAWA</h1>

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
