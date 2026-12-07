import Index from "../pages/index.jsx";
import Home from "../pages/home.jsx";
import UploadingPage from "../pages/uploading.jsx";
import AdminPage from "../pages/admin.jsx";
import WalletPage from "../pages/wallet.jsx";

import AiChat from "../components/aichat.jsx";

import { BrowserRouter, Routes, Route } from "react-router-dom";

import { AuthProvider } from "./authcontext.jsx";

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
                </Routes>

                <AiChat />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
