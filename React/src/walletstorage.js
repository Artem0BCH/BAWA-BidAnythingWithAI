
const WALLET_URL = "/BAWAdb/wallet";
const DEMO_TOP_UP_AMOUNTS = [100, 500, 1000];

// shared requests
async function sendWalletRequest(endpoint, token, options = {}) {
    let response;
    try {
        response = await fetch(`${WALLET_URL}${endpoint}`, {...options, headers: {"Content-Type": "application/json", Authorization: `Bearer ${token}`, ...options.headers}
        });
    } catch (error) {
        throw new Error("Could not connect to the BAWA server.");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Wallet request failed.");
    }
    return data;
}

// get wallet from backend
export async function getWallet(token) {
    if (!token) {
        throw new Error("Please log in to view your wallet.");
    }
    return await sendWalletRequest("", token, {
        method: "GET"
    });
}

// adds credits threw backend
export async function addDemoCredits(token, amount) {
    if (!token) {
        throw new Error("Please log in to add credits.");
    }
    if (!DEMO_TOP_UP_AMOUNTS.includes(amount)) {
        throw new Error("Invalid credit amount.");
    }

    return await sendWalletRequest("/top-up", token, {
        method: "POST",
        body: JSON.stringify({amount})
    });
}
 