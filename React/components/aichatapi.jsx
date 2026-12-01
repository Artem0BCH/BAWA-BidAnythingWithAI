let freeModels = null;

async function getFreeModels() {
    // Use the cached model list if it has already been downloaded.
    if (freeModels !== null) {
        return freeModels;
    }

    try {
        const response = await fetch("https://openrouter.ai/api/v1/models");

        if (!response.ok) {
            throw new Error("Could not retrieve OpenRouter models.");
        }

        const data = await response.json();

        // keep only models that support free text input and output
        freeModels = (data.data || [])
            .filter((model) => {
                const inputModalities = model.architecture
                    ?.input_modalities || ["text"];

                const outputModalities = model.architecture
                    ?.output_modalities || ["text"];

                const isFreeModel = model.id.endsWith(":free");

                const hasFreeInput = Number(model.pricing?.prompt) === 0;

                const hasFreeOutput = Number(model.pricing?.completion) === 0;

                const acceptsText = inputModalities.includes("text");
                const returnsText = outputModalities.includes("text");

                return (
                    isFreeModel &&
                    hasFreeInput &&
                    hasFreeOutput &&
                    acceptsText &&
                    returnsText
                );
            })
            .sort((firstModel, secondModel) => {
                return secondModel.context_length - firstModel.context_length;
            })
            .map((model) => model.id);
    } catch (error) {
        console.error("Could not retrieve free models:", error);

        freeModels = [];
    }

    // openrouter can automatically select a free model
    if (freeModels.length === 0) {
        freeModels = ["openrouter/free"];
    }

    return freeModels;
}

export async function askOpenRouter(apiKey, messages, pageContext) {
    const systemMessage = {
        role: "system",
        content:
            "You are the assistant embedded in BAWA. Be concise and friendly. " +
            "Help users understand BAWA and its features. " +
            "In your responses do not use text formatting like bold letters or etc. " +
            "Here is the text of the page the visitor is currently viewing: " +
            pageContext,
    };

    const models = await getFreeModels();

    let lastError = "";

    // try up to four different free models
    for (const model of models.slice(0, 4)) {
        let response;

        try {
            response = await fetch(
                "https://openrouter.ai/api/v1/chat/completions",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${apiKey}`,
                        "X-Title": "BAWA AiChat",
                    },

                    body: JSON.stringify({
                        model: model,
                        messages: [systemMessage, ...messages],
                    }),
                },
            );
        } catch (error) {
            throw new Error(
                "Network error. Check your connection and try again.",
            );
        }

        const data = await response.json().catch(() => ({}));

        // api key was rejected
        if (response.status === 401) {
            throw new Error(
                "OpenRouter rejected this key. Use the key button to enter a new one.",
            );
        }

        // openrouter account has no available credits, this happens cuz like u set the limit at 0 and even if it's free it won't work yeah
        if (response.status === 402) {
            throw new Error(
                "This OpenRouter account has no credits. Check your account and privacy settings.",
            );
        }
        // here is the reply so if any modification needs to be done to the ai response!!!!!!!!!
        const reply = data?.choices?.[0]?.message?.content;

        if (response.ok && reply) {
            return {
                reply: reply,
                model: model,
            };
        }

        lastError = data?.error?.message || `Status ${response.status}`;
    }
    // this better not happen at devday
    throw new Error(
        `No free model answered right now (${lastError}). Free models can be busy, so try again in a moment.`,
    );
}
