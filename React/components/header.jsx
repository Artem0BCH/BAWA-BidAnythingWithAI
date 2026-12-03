// React Imports (Stuff we didn't make)
import { useState } from "react";

import { Link } from "react-router-dom";

export default function Header({ query, onQueryChange }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <header className="header">
                <button className="menu-btn" onClick={() => setOpen(true)}>
                    ☰
                </button>
                <h1 className="logo">BAWA</h1>
                <input
                    type="search"
                    placeholder="Search..."
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    className="search-bar"
                />
                <a href="default.asp">
                    <img src="placeholder.img" alt="Profile link" />
                    {/* Profile image pulls from database user */}
                </a>
                {/* Whishlist */}
            </header>

            {open && <div className="overlay" onClick={() => setOpen(false)} />}
            <nav className={`sidebar ${open ? "open" : ""}`}>
                <button className="close-btn" onClick={() => setOpen(false)}>
                    x
                </button>
                <Link to="/" onClick={() => setOpen(false)}>
                    Frontpage
                </Link>
                <Link to="/home" onClick={() => setOpen(false)}>
                    Homepage
                </Link>
                <Link to="/uploading" onClick={() => setOpen(false)}>
                    Sell a good
                </Link>
                <Link to="/contact" onClick={() => setOpen(false)}>
                    Contact
                </Link>
                <Link to="/wallet" onClick={() => setOpen(false)}>
                    Wallet
                </Link>
            </nav>
        </>
    );
}
