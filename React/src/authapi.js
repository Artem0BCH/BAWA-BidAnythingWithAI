const AUTH_URL = "/BAWAdb/auth";

// send a request to the authentication backend
async function sendAuthRequest(endpoint, options) {
    let response;

    try {
        response = await fetch(`${AUTH_URL}${endpoint}`, options);
    } catch (error) {
        throw new Error("Could not connect to the BAWA server.");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Authentication request failed.");
    }

    return data;
}


// create an account
export async function registerAccount(username, email, password) {
    const result = await sendAuthRequest("/register", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            username,
            email,
            password,
        }),
    });

    return result;
}


// log in
export async function loginAccount(email, password) {
    const result = await sendAuthRequest("/login", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            email,
            password,
        }),
    });

    return result;
}


// check the current login session
export async function getCurrentUser(token) {
    const result = await sendAuthRequest("/me", {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return result;
}


// log out
export async function logoutAccount(token) {
    const result = await sendAuthRequest("/logout", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return result;
}