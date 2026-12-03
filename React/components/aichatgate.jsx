// imports

import { useEffect, useRef, useState } from "react";

const PROVIDERS = {
    openrouter: "OpenRouter",
    anthropic: "Anthropic",
    openai: "OpenAI",
};

// detect the provider based on our detections below
function detectProvider(apiKey) {
    if (!apiKey) {
        return { state: "empty" };
    }

    if (apiKey.length < 6) {
        return { state: "typing" };
    }

    if (apiKey.startsWith("sk-or-")) {
        return {
            state: "ok",
            id: "openrouter",
        };
    }

    if (apiKey.startsWith("sk-ant")) {
        return {
            state: "known",
            id: "anthropic",
        };
    }

    if (apiKey.startsWith("sk-")) {
        return {
            state: "known",
            id: "openai",
        };
    }

    return { state: "unknown" };
}

function AiChatGate(props) {
    const [neverShowAgain, setNeverShowAgain] = useState(false);
    const [apiKey, setApiKey] = useState("");
    const [showKey, setShowKey] = useState(false);

    const keyInput = useRef(null);

    const detection = detectProvider(apiKey);

    useEffect(() => {
        keyInput.current?.focus();
    }, []);

    function handleDismiss() {
        props.onSkip(neverShowAgain);
    }

    function handleKeyChange(event) {
        setApiKey(event.target.value);
    }

    function toggleKeyVisibility() {
        setShowKey(!showKey);
    }

    function startChat() {
        if (detection.state !== "ok") {
            return;
        }

        props.onStart(apiKey.trim(), detection.id);

        // clear input after connecting
        setApiKey("");
    }
    // checks of the user's input
    let detectionMessage = "Waiting for a key";

    if (detection.state === "typing") {
        detectionMessage = "Keep typing...";
    }

    if (detection.state === "ok") {
        detectionMessage = "Provider: OpenRouter";
    }

    if (detection.state === "known") {
        const providerName = PROVIDERS[detection.id];

        detectionMessage = `Provider: ${providerName}. This version currently only supports OpenRouter.`;
    }

    if (detection.state === "unknown") {
        detectionMessage = "Unknown provider";
    }

    return (
        <div
            className="bawa-aichat-gate"
            role="dialog"
            aria-modal="true"
            aria-labelledby="aichatGateTitle"
        >
            <div className="bawa-aichat-gate-card">
                <div className="bawa-aichat-gate-heading">
                    <h2 id="aichatGateTitle">Connect your AI</h2>

                    <button
                        type="button"
                        className="bawa-aichat-gate-close"
                        onClick={handleDismiss}
                        aria-label="Close popup"
                        title="Close"
                    >
                        &times;
                    </button>
                </div>

                <p>
                    Paste an API key. Our system will automatically select the
                    correct provider for you.
                </p>

                <label htmlFor="aichatApiKey">API key</label>

                <div className="d-flex gap-2">
                    <input
                        ref={keyInput}
                        className="form-control"
                        id="aichatApiKey"
                        type={showKey ? "text" : "password"}
                        value={apiKey}
                        onChange={handleKeyChange}
                        autoComplete="off"
                        spellCheck="false"
                        placeholder="sk-or-..."
                    />

                    <button
                        type="button"
                        className="btn btn-outline-light"
                        onClick={toggleKeyVisibility}
                    >
                        {showKey ? "Hide" : "Show"}
                    </button>
                </div>

                <div className={`bawa-aichat-detect ${detection.state}`}>
                    <span className="bawa-aichat-dot"></span>

                    <span role="status" aria-live="polite">
                        {detectionMessage}
                    </span>
                </div>

                {detection.state === "ok" && (
                    <div className="mt-3">
                        <label className="bawa-aichat-option">
                            <input
                                type="radio"
                                name="model"
                                value="free"
                                defaultChecked
                            />

                            <span>
                                <strong>Free</strong>

                                <small>
                                    Uses a <b>free</b> OpenRouter model.
                                </small>
                            </span>
                        </label>
                    </div>
                )}

                <div className="bawa-aichat-never-show">
                    <label>
                        <input
                            type="checkbox"
                            checked={neverShowAgain}
                            onChange={(event) =>
                                setNeverShowAgain(event.target.checked)
                            }
                        />
                        Don't show this again on this browser
                    </label>
                </div>

                <p className="bawa-aichat-gate-notice">
                    You can connect later by clicking the chatbot button in the
                    bottom-right corner.
                </p>

                <div className="d-flex justify-content-between gap-2 mt-4">
                    <button
                        type="button"
                        className="btn btn-outline-light"
                        onClick={handleDismiss}
                    >
                        Browse without AI
                    </button>

                    <button
                        type="button"
                        className="btn btn-warning"
                        onClick={startChat}
                        disabled={detection.state !== "ok"}
                    >
                        Start chatting
                    </button>
                </div>

                <p className="bawa-aichat-fine">
                    {/* idk why the link isn't working idc rn
                    <Link to="/privacy">
                        Your key stays in this tab's memory and is never stored
                        for your privacy.
                    </Link>*/}
                    Your key stays in this tab's memory and is never stored for
                    your privacy.
                </p>
            </div>
        </div>
    );
}

export default AiChatGate;
