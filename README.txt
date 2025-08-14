# Gemini AI Voice Assistant: Development Journey & Setup

This document outlines the complete process of building this conversational AI, from the initial concept to the final, feature-rich application. It serves as a log of the technical challenges encountered, the architectural decisions made, and the iterative refinements that led to the final product.

---

## 1. Initial Goal & Architecture

The project began with a clear objective: to replicate the real-time, conversational functionality of the Revolt Motors voice assistant using the Google Gemini Live API.

The initial architecture was designed for real-time streaming:
* **Frontend:** Capture microphone audio and stream it in small chunks to the backend via Socket.IO.
* **Backend:** Receive the audio chunks and stream them directly to a `live` Gemini model (e.g., `gemini-2.0-flash-live-001`).
* **Response:** The Gemini API would stream audio back, which would be relayed to the frontend and played instantly.

This architecture was intended to provide low-latency responses and allow for natural interruptions.

---

## 2. The First Major Hurdle: The Regional Block

Immediately after implementing the initial streaming architecture, the application failed to connect to the AI. The server logs revealed a critical error from the Google API:

**`[404 Not Found] models/gemini-2.0-flash-live-001 is not found`**

After extensive debugging, it was determined that this was not a code or configuration error. This was a **regional access restriction**. The advanced, real-time `live` models required for the project are not available in certain geographical regions (including India as of August 2025).

This discovery was a major turning point, as the core premise of the initial architecture was no longer viable.

---

## 3. Pivoting to a Request-Response Model

To overcome the regional block, I made the decision to switch to a globally available model: **`gemini-1.5-flash-latest`**.

This required a complete architectural pivot from a real-time "phone call" model to a "request-response" model:
1.  The browser would now record the user's **entire** question.
2.  The complete audio file would be sent to the server.
3.  The server would send the file to the Gemini API.
4.  The API would return a **text-only** response.

While this solved the connection issue, it introduced new challenges: the application was no longer real-time and had no voice output. The subsequent development focused on rebuilding the desired features on top of this new architecture.

---

## 4. Iterative Feature Development

With a stable connection, I began building the core features layer by layer.

### a. Voice Input and Text Response
The first step was to get the basic loop working. I used the browser's `MediaRecorder` API to capture audio and sent it as a single `Blob` to the server. The server then forwarded this to the Gemini API and successfully received a text response, which was displayed on the page.

### b. Adding the AI's Voice (Text-to-Speech)
Since the new model did not provide audio, I used the browser's built-in **Web Speech API** (`window.speechSynthesis`) to convert the AI's text response into speech on the client-side. This brought the "voice" back to the voice bot.

### c. Automatic Stop (Voice Activity Detection)
The user experience was still clunky, requiring a second button press to stop recording. To fix this, I implemented an "auto-stop" feature.
* **First Attempt (Failed):** A simple silence timer that reset every time new audio data was received proved unreliable, as the microphone constantly sends micro-data even in silence.
* **Successful Solution:** I integrated the **Web Audio API** to perform real-time volume analysis. By setting a volume threshold, the application could now accurately detect when a user stopped speaking for a set duration (1.5 seconds) and stop the recording automatically.

### d. Multilingual Support
To add support for Hindi and Telugu, I updated the prompt sent to the Gemini API, instructing it to detect the user's language and preface its response with a language code (e.g., `hi-IN:`). The client-side code was then modified to parse this code and set the `lang` property on the `SpeechSynthesisUtterance`, allowing the browser to select the correct voice.

### e. Simulating Interruptions
The final core feature was interruption handling. Since a true AI interruption wasn't possible, I simulated it on the client side. By adding `window.speechSynthesis.cancel()` to the beginning of the microphone's click event, the bot's voice is immediately silenced the moment the user decides to interrupt, creating a seamless user experience.

---

## 5. Final Setup Instructions

To run the final, working application, follow these steps.

### Prerequisites
* Node.js (v18.x or later)
* npm (included with Node.js)
* A Google AI API Key with an associated Google Cloud project that has **Billing enabled**.

### Installation
1.  Clone the repository and navigate into the project directory.
2.  Install the required dependencies:
    ```bash
    npm install
    ```
3.  Open `server.js` and replace `'YOUR_API_KEY_HERE'` with your actual Google AI API key.

### Running the App
1.  Start the server from your terminal:
    ```bash
    node server.js
    ```
2.  Open your browser and go to `http://localhost:3000`.
