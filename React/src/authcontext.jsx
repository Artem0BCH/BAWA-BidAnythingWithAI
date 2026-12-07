// imports

import { createContext, useContext, useEffect, useState } from "react";

import {
    getCurrentUser,
    logoutAccount,
} from "./authapi.js";

const AuthContext = createContext(null);

const TOKEN_KEY = "bawa_auth_token";

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // check whether the user already has a saved session
    useEffect(() => {
        let cancelled = false;

        async function restoreSession() {
            const savedToken = localStorage.getItem(TOKEN_KEY);

            if (!savedToken) {
                setIsLoading(false);
                return;
            }

            try {
                const result = await getCurrentUser(savedToken);

                if (!cancelled) {
                    setToken(savedToken);
                    setUser(result.user);
                }
            } catch (error) {
                // Remove an invalid or expired session
                localStorage.removeItem(TOKEN_KEY);

                if (!cancelled) {
                    setToken(null);
                    setUser(null);
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }

        restoreSession();

        return () => {
            cancelled = true;
        };
    }, []);

    // save the login information after registration or login
    function setSession(newToken, newUser) {
        localStorage.setItem(TOKEN_KEY, newToken);

        setToken(newToken);
        setUser(newUser);
    }

    // log out
    async function logout() {
        try {
            if (token) {
                await logoutAccount(token);
            }
        } catch (error) {
            console.error("Logout request failed:", error);
        } finally {
            localStorage.removeItem(TOKEN_KEY);

            setToken(null);
            setUser(null);
        }
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isLoading,
                setSession,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}


// access authentication information from components
export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider.");
    }

    return context;
}