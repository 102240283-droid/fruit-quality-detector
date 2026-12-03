// /api/fruit  (Vercel Serverless Function) - Assignment 16
//
// GET  -> settings for the device: Teachable Machine model URL + confidence threshold
// POST -> receives the prediction values from the device:
//         {"predictions": [{"className": "ripe", "probability": 0.93}, ...]}
//         decides if the fruit is ripe / unripe and sends back a COMMAND
//         for the actuator (LED). Same prediction -> always the same command.
//
// Settings come from Environment Variables:
// TM_MODEL_URL     e.g. https://teachablemachine.withgoogle.com/models/xxxxxxx/
// FRUIT_THRESHOLD  minimum confidence to act (default 0.7)

const THRESHOLD = parseFloat(process.env.FRUIT_THRESHOLD || "0.7");

// Where this function is running: Vercel sets VERCEL=1, the edge container sets RUNS_ON
const RUNS_ON = process.env.RUNS_ON || (process.env.VERCEL ? "cloud (Vercel)" : "local");

// Map a class name of the model to a fruit state
function stateOf(className) {
    const name = className.toLowerCase();
    if (/(background|nothing|none|empty|no fruit)/.test(name)) return "no fruit";
    if (/(unripe|green|xanh)/.test(name)) return "unripe";
    return "ripe";
}

// Decision rules (the "serverless code that determines if the fruit is ripe")
//   unripe   -> LED_ON    (warn the worker: take this fruit out)
//   ripe     -> LED_OFF
//   no fruit -> LED_OFF
//   top probability below the threshold -> LED_BLINK (not sure, check by hand)
function decide(predictions) {
    const top = predictions.reduce((a, b) => (b.probability > a.probability ? b : a));
    if (top.probability < THRESHOLD) {
        return { top, state: "uncertain", command: "LED_BLINK" };
    }
    const state = stateOf(top.className);
    return { top, state, command: state === "unripe" ? "LED_ON" : "LED_OFF" };
}

module.exports = (req, res) => {
    res.setHeader("Cache-Control", "no-store");

    if (req.method === "GET") {
        return res.status(200).json({
            modelUrl: process.env.TM_MODEL_URL || "",
            threshold: THRESHOLD,
            runsOn: RUNS_ON
        });
    }
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Use GET or POST" });
    }

    const predictions = (req.body || {}).predictions;
    const valid = Array.isArray(predictions) && predictions.length > 0 &&
        predictions.every(p => typeof p.className === "string" && typeof p.probability === "number");
    if (!valid) {
        return res.status(400).json({ error: "Send {\"predictions\": [{\"className\": \"ripe\", \"probability\": 0.9}]}" });
    }

    const result = decide(predictions);
    console.log(`top = ${result.top.className} (${result.top.probability.toFixed(2)}) -> ` +
                `${result.state} -> ${result.command}`);

    return res.status(200).json({
        top: { className: result.top.className, probability: result.top.probability },
        state: result.state,
        command: result.command,
        threshold: THRESHOLD,
        runsOn: RUNS_ON
    });
};

module.exports.decide = decide;   // exported for testing
