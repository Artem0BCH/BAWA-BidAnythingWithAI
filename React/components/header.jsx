import { useState } from "react";

import AuthModal from "./authmodal.jsx";
import { useAuth } from "../src/authcontext.jsx";

import "./auth.css";

export default function Header({ query, onQueryChange }) {
    const [open, setOpen] = useState(false);

    const [authModalMode, setAuthModalMode] = useState(null);

    const [localQuery, setLocalQuery] = useState("");

    const { user, isLoading, logout } = useAuth();

    // Allow the search bar to work with or without search props
    const searchValue = query ?? localQuery;

    function handleSearchChange(event) {
        const newValue = event.target.value;

        if (typeof onQueryChange === "function") {
            onQueryChange(newValue);
        } else {
            setLocalQuery(newValue);
        }
    }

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

                <input
                    type="search"
                    placeholder="Search..."
                    value={searchValue}
                    onChange={handleSearchChange}
                    className="search-bar"
                />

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
                    Frontpage
                </a>

                <a href="/home" onClick={() => setOpen(false)}>
                    Auctions
                </a>

                <a href="/help" onClick={() => setOpen(false)}>
                    Help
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
