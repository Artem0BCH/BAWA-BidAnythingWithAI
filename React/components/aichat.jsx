// imports

import { useRef, useState } from "react";

import AiChatGate from "./aichatgate.jsx";
import AiChatWidget from "./aichatwidget.jsx";

import { askOpenRouter } from "./aichatapi.jsx";

import "./aichat.css";

const NEVER_SHOW_GATE_KEY = "bawa_aichat_never_show_gate";

// check if the popup was disabled
function shouldShowGate() {
    try {
        const preference = localStorage.getItem(NEVER_SHOW_GATE_KEY);

        return preference !== "true";
    } catch (error) {
        console.error("Could not read popup preference:", error);
        return true;
    }
}

function getPageContext() {
    // grab the content off the page
    const page = document.querySelector("main");

    let pageText = "";

    if (page) {
        pageText = page.innerText;
    } else {
        pageText = document.body.innerText;
    }

    // remove excessive whitespace and limit the amount of page content
    pageText = pageText.replace(/\s+/g, " ").trim();

    return pageText.slice(0, 6000);
}

function AiChat() {
    // react state stuff so we save and use info
    const [apiKey, setApiKey] = useState("");
    const [provider, setProvider] = useState(null);

    const [gateOpen, setGateOpen] = useState(shouldShowGate);

    const [isMinimized, setIsMinimized] = useState(true);
    const [hasUnread, setHasUnread] = useState(false);

    const [messages, setMessages] = useState([]);
    const [history, setHistory] = useState([]);

    const [isSending, setIsSending] = useState(false);

    // used to check whether the widget was minimized while a request was running
    const widgetMinimized = useRef(true);

    function connectAi(newApiKey, newProvider) {
        setApiKey(newApiKey);
        setProvider(newProvider);

        // start a new conversation after connecting
        setHistory([]);

        setMessages([
            {
                role: "bot",
                content:
                    "Hi! I am your tailored personal advisor, ask me anything and I'll help!",
            },
        ]);

        setGateOpen(false);

        // open the chat after connecting
        setIsMinimized(false);
        widgetMinimized.current = false;

        setHasUnread(false);
    }

    function skipAi(neverShowAgain) {
    // save the preference if the user doesn't want it there
    if (neverShowAgain) {
        try {
            localStorage.setItem(NEVER_SHOW_GATE_KEY, "true");
        } catch (error) {
            console.error("Could not save popup preference:", error);
        }
    }

    setGateOpen(false);
}

    function openWidget() {
        if (!apiKey) {
            setGateOpen(true);
            return;
        }

        setIsMinimized(false);
        widgetMinimized.current = false;

        setHasUnread(false);
    }

    function minimizeWidget() {
        setIsMinimized(true);
        widgetMinimized.current = true;
    }

    function changeAPIKey() {
        // remove the current key from memory
        setApiKey("");
        setProvider(null);

        minimizeWidget();

        // ask the user to enter another key
        setGateOpen(true);
    }

    async function sendMessage(userMessage) {
        if (!apiKey || isSending) {
            return;
        }

        const newHistory = [
            ...history,
            {
                role: "user",
                content: userMessage,
            },
        ];

        // keep only the latest 20 messages cuz it would be too long otherwise
        const limitedHistory = newHistory.slice(-20);

        setHistory(limitedHistory);

        setMessages((currentMessages) => [
            ...currentMessages,
            {
                role: "user",
                content: userMessage,
            },
        ]);

        setIsSending(true);

        try {
            // read the current page's content
            const pageText = getPageContext();

            // send the msg and page content to openrouter
            const result = await askOpenRouter(
                apiKey,
                limitedHistory,
                pageText,
            );

            // save ai response in convo history
            const assistantMessage = {
                role: "assistant",
                content: result.reply,
            };

            setHistory([...limitedHistory, assistantMessage].slice(-20));

            // display the response of the ai
            setMessages((currentMessages) => [
                ...currentMessages,
                {
                    role: "bot",
                    content: result.reply,
                    meta: `via ${result.model}`,
                },
            ]);

            // show a notification if the widget is minimzed
            if (widgetMinimized.current) {
                setHasUnread(true);
            }
        } catch (error) {
            // remove unanswered user msg from history (if it bugs out or something)
            setHistory(history);

            setMessages((currentMessages) => [
                ...currentMessages,
                {
                    role: "err",
                    content: error.message,
                },
            ]);
        } finally {
            setIsSending(false);
        }
    }

    return (
        <>
            {gateOpen && <AiChatGate onStart={connectAi} onSkip={skipAi} />}

            <AiChatWidget
                provider={provider}
                messages={messages}
                isSending={isSending}
                isMinimized={isMinimized}
                hasUnread={hasUnread}
                onOpen={openWidget}
                onMinimize={minimizeWidget}
                onChangeKey={changeAPIKey}
                onSend={sendMessage}
            />
        </>
    );
}

export default AiChat;
