

import { useEffect, useState } from "react";

import { useAuth } from "../src/authcontext.jsx";

import { registerAccount, loginAccount } from "../src/authapi.js";

function AuthModal({ initialMode, onClose }) {
    // states
    const [mode, setMode] = useState(initialMode);

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { setSession } = useAuth();

    // allow closing the modal with escape button
    useEffect(() => {
        function handleEscape(event) {
            if (event.key === "Escape") {
                onClose();
            }
        }

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
        };
    }, [onClose]);

    // switch between login and registration
    function switchMode(newMode) {
        setMode(newMode);
        setError("");
        setPassword("");
        setConfirmPassword("");
    }

    async function handleSubmit(event) {
        event.preventDefault();

        setError("");

        if (mode === "register" && password !== confirmPassword) {
            setError("Your passwords do not match.");
            return;
        }

        setIsSubmitting(true);

        try {
            let result;

            if (mode === "register") {
                result = await registerAccount(
                    username.trim(),
                    email.trim(),
                    password,
                );
            } else {
                result = await loginAccount(email.trim(), password);
            }

            // the backend returns a token and user information
            setSession(result.token, result.user);

            // close the modal after successful authentication
            onClose();
        } catch (error) {
            setError(error.message);
        } finally {
            setIsSubmitting(false);
        }
    }

    function handleBackgroundClick(event) {
        if (event.target === event.currentTarget) {
            onClose();
        }
    }

    return (
        <div className="bawa-auth-overlay" onMouseDown={handleBackgroundClick}>
            <section
                className="bawa-auth-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="authModalTitle"
            >
                <button
                    type="button"
                    className="bawa-auth-close"
                    onClick={onClose}
                    aria-label="Close"
                >
                    &times;
                </button>

                <div className="bawa-auth-logo">BAWA</div>

                <h2 id="authModalTitle">
                    {mode === "register"
                        ? "Create your account"
                        : "Welcome back"}
                </h2>

                <p className="bawa-auth-description">
                    {mode === "register"
                        ? "Create an account to start bidding."
                        : "Log in to continue to BAWA."}
                </p>

                <form onSubmit={handleSubmit}>
                    {mode === "register" && (
                        <div className="bawa-auth-field">
                            <label htmlFor="authUsername">Username</label>

                            <input
                                type="text"
                                id="authUsername"
                                className="form-control"
                                value={username}
                                onChange={(event) =>
                                    setUsername(event.target.value)
                                }
                                maxLength={20}
                                autoComplete="username"
                                required
                            />
                        </div>
                    )}

                    <div className="bawa-auth-field">
                        <label htmlFor="authEmail">Email address</label>

                        <input
                            type="email"
                            id="authEmail"
                            className="form-control"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            maxLength={50}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div className="bawa-auth-field">
                        <label htmlFor="authPassword">Password</label>

                        <input
                            type="password"
                            id="authPassword"
                            className="form-control"
                            value={password}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                            minLength={8}
                            maxLength={72}
                            autoComplete={
                                mode === "register"
                                    ? "new-password"
                                    : "current-password"
                            }
                            required
                        />
                    </div>

                    {mode === "register" && (
                        <div className="bawa-auth-field">
                            <label htmlFor="authConfirmPassword">
                                Confirm password
                            </label>

                            <input
                                type="password"
                                id="authConfirmPassword"
                                className="form-control"
                                value={confirmPassword}
                                onChange={(event) =>
                                    setConfirmPassword(event.target.value)
                                }
                                autoComplete="new-password"
                                required
                            />
                        </div>
                    )}

                    {error && (
                        <div className="alert alert-danger" role="alert">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="bawa-auth-submit"
                        disabled={isSubmitting}
                    >
                        {isSubmitting
                            ? "Please wait..."
                            : mode === "register"
                              ? "Create account"
                              : "Log in"}
                    </button>
                </form>

                <div className="bawa-auth-switch">
                    {mode === "register" ? (
                        <>
                            Already have an account?
                            <button
                                type="button"
                                onClick={() => switchMode("login")}
                            >
                                Log in
                            </button>
                        </>
                    ) : (
                        <>
                            Don't have an account?
                            <button
                                type="button"
                                onClick={() => switchMode("register")}
                            >
                                Create account
                            </button>
                        </>
                    )}
                </div>
            </section>
        </div>
    );
}

export default AuthModal;
