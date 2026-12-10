// React components (Custom stuff we made)
import Index from "../pages/index.jsx";
import Home from "../pages/home.jsx";
import UploadingPage from "../pages/uploading.jsx";
import AdminPage from "../pages/admin.jsx";
import WalletPage from "../pages/wallet.jsx";
import ContactPage from "../pages/contact.jsx";
import LegalPage from "../pages/legal.jsx";
import HelpPage from "../pages/help.jsx";
import AuctionDetails from "../pages/auctiondetails.jsx";
import MessagesPage from "../pages/messages.jsx";
import InventoryPage from "../pages/inventory.jsx";
import ChatPage from "../pages/chat.jsx";

import AiChat from "../components/aichat.jsx";

// React Imports (Stuff we didn't make)
import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./authcontext.jsx";

import "../components/marketplace.css";

// deleted admin check system cuz it didn't work and possibly broke everything last time so i don't wanna try anything hours before devday

function App() {
    // const isLoggedIn = localStorage.getItem("token");
    // USE THIS LATER

    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/home" element={<Home />} />
                    <Route path="/uploading" element={<UploadingPage />} />
                    <Route path="/admin" element={<AdminPage />} />
                    <Route path="/wallet" element={<WalletPage />} />
                    <Route path="/inventory" element={<InventoryPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/legal" element={<LegalPage />} />
                    <Route path="/help" element={<HelpPage />} />
                    <Route path="/messages" element={<MessagesPage />} />
                    <Route
                        path="/auction/:auctionId"
                        element={<AuctionDetails />}
                    />
                    <Route
                        path="/messages/:conversationId"
                        element={<ChatPage />}
                    />
                </Routes>

                <AiChat />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
