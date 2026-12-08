const WALLET_STORAGE_KEY = "bawa_demo_wallet";

const INITIAL_BALANCE = 1000;

const DEMO_TOP_UP_AMOUNTS = [100, 500, 1000];


// generate an id for each transaction
function createTransactionId() {
    if (window.crypto && window.crypto.randomUUID) {
        return window.crypto.randomUUID();
    }

    return `transaction-${Date.now()}`;
}


// create a new wallet for first time users
function createInitialWallet() {

    const initialWallet = {
        availableBalance: INITIAL_BALANCE,
        reservedBalance: 0,

        transactions: [
            {
                id: createTransactionId(),
                type: "initial_credit",
                description: "Initial demo wallet balance",
                amount: INITIAL_BALANCE,
                status: "Completed",
                createdAt: new Date().toISOString(),
            },
        ],
    };

    return initialWallet;
}


// save the wallet in browser storage
function saveWallet(wallet) {
    localStorage.setItem(
        WALLET_STORAGE_KEY,
        JSON.stringify(wallet)
    );
}


// retrieve the wallet
export function getWallet() {

    const savedWallet = localStorage.getItem(WALLET_STORAGE_KEY);

    // create an initial wallet if one does not exist
    if (!savedWallet) {

        const newWallet = createInitialWallet();

        saveWallet(newWallet);

        return newWallet;
    }

    let wallet;

    try {
        wallet = JSON.parse(savedWallet);
    } catch (error) {
        throw new Error("Could not read your saved demo wallet.");
    }

    // check whether the saved wallet contains the required data
    if (
        !wallet ||
        !Number.isFinite(wallet.availableBalance) ||
        !Number.isFinite(wallet.reservedBalance) ||
        !Array.isArray(wallet.transactions)
    ) {
        throw new Error("Your saved demo wallet data is invalid.");
    }

    return wallet;
}


// add demo credits to the wallet
export function addDemoCredits(wallet, amount) {

    // only allow the predefined demo amounts of credits
    if (!DEMO_TOP_UP_AMOUNTS.includes(amount)) {
        throw new Error("Invalid demo credit amount.");
    }

    if (!wallet) {
        throw new Error("Wallet could not be found.");
    }

    const updatedBalance = wallet.availableBalance + amount;

    // create a transaction for the demo
    const newTransaction = {
        id: createTransactionId(),
        type: "demo_top_up",
        description: "Demo credits added",
        amount: amount,
        status: "Completed",
        createdAt: new Date().toISOString(),
    };

    // create the updated wallet
    const updatedWallet = {
        ...wallet,

        availableBalance: updatedBalance,

        transactions: [
            newTransaction,
            ...wallet.transactions,
        ],
    };

    // save the updated wallet
    saveWallet(updatedWallet);

    return updatedWallet;
}