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
import ChatPage from "../pages/chat.jsx";

import AiChat from "../components/aichat.jsx";

// React Imports (Stuff we didn't make)
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider, useAuth } from "./authcontext.jsx";

import "../components/marketplace.css";

// check if the logged in user is the temporary admin
function AdminRoute() {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <p>Checking admin access...</p>;
    }

    // only user id 1 can access the admin page
    if (!user || Number(user.userId) !== 1) {
        return <Navigate to="/home" replace />;
    }

    return <AdminPage />;
}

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
                    <Route path="/admin" element={<AdminRoute />} />
                    <Route path="/wallet" element={<WalletPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/legal" element={<LegalPage />} />
                    <Route path="/help" element={<HelpPage />} />
                    <Route path="/auction/:auctionId" element={<AuctionDetails />} />
                    <Route path="/messages" element={<MessagesPage />} />
                    <Route path="/messages/:conversationId" element={<ChatPage />} />
                </Routes>

                <AiChat />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
