# Fruit Quality Detector

IoT for Beginners – Manufacturing chapter (assignment 16 *Respond to classification results*, used again in 17 and 18).

The web page works as the IoT device: it captures an image from the camera, classifies it with an image
classifier trained in **Google Teachable Machine** (instead of Azure Custom Vision), sends the prediction values to a
**Vercel serverless function**, and controls an **LED (actuator)** with the command it gets back.

## Repository structure

```
src/index.html   The "IoT device": camera -> 224x224 image -> Teachable Machine model (TensorFlow.js)
                 -> POST predictions to /api/fruit -> executes the command on the LED
api/fruit.js     GET  -> model URL + threshold (from environment variables)
                 POST {"predictions": [{className, probability}]} -> {state, command}
vercel.json      Serves the static page from src/
.env.example     Names of the environment variables (no real values)
```

## Decision rules (api/fruit.js)

| Top prediction | State | Command |
|---|---|---|
| `unripe`, probability >= threshold | unripe | `LED_ON` |
| `ripe`, probability >= threshold | ripe | `LED_OFF` |
| `background`, probability >= threshold | no fruit | `LED_OFF` |
| any class, probability < threshold | uncertain | `LED_BLINK` |

The rule only depends on the top class and the threshold, so the same prediction always gives the same command.

## Model

Teachable Machine → Image Project → classes `ripe`, `unripe`, `background` → Train →
Export Model → Tensorflow.js → Upload (shareable link).

## Deploy

1. Push this repository to GitHub.
2. vercel.com → **Add New → Project** → import the repo. Framework Preset: **Other**, Output Directory: `src`.
3. Environment Variables: `TM_MODEL_URL` = model link (with `/` at the end), optional `FRUIT_THRESHOLD` (default 0.7).
4. **Deploy**, then open the project link and allow the camera.

## Assignment 17 – Run other services on the edge

The decision function `api/fruit.js` (the "serverless trigger" of assignment 16) also runs on the **edge device**
(my laptop) inside a **Docker container**, without any change to its code.

```
edge/server.js    small Node HTTP server: serves src/index.html and calls api/fruit.js for /api/fruit
                  (adds the res.status() / res.json() helpers that Vercel normally provides)
edge/Dockerfile   node:20-alpine image with api/, src/ and server.js, RUNS_ON="edge (Docker container)"
```

```
docker build -f edge/Dockerfile -t fruit-edge .
docker run -d --name fruit-edge -p 8080:8080 -e TM_MODEL_URL=<model link> fruit-edge
docker logs -f fruit-edge          # shows every prediction handled on the edge
```

Open `http://localhost:8080` (edge) and the Vercel link (cloud): the log of the page shows where the function
ran (`runsOn`) and the round-trip time in ms.

Without Docker: `node edge/server.js` (Node 18+) runs the same edge module.

## Run locally

```
npm install -g vercel
cp .env.example .env      # fill in the model link
vercel dev
```
