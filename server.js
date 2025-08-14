// server.js (UPDATED for Multilingual Responses)
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import { GoogleGenerativeAI } from '@google/generative-ai';
import path from 'path';
import { fileURLToPath } from 'url';

const PORT = 3000;
const API_KEY = 'AIzaSyCp3Jok10kOZnM_Mb5ZcMMZvksi6L9pZvU'; // Make sure your key is here
const MODEL_NAME = 'gemini-1.5-flash-latest';

if (API_KEY === 'YOUR_API_KEY_HERE') {
  console.error("\n!!! FATAL ERROR: Add your Google AI API key to server.js !!!\n");
  process.exit(1);
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e8 });
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(__dirname));

const genAI = new GoogleGenerativeAI(API_KEY);
const model = genAI.getGenerativeModel({ model: MODEL_NAME });

io.on('connection', (socket) => {
  console.log('✅ User connected.');

  socket.on('audio-message', async (audioData) => {
    try {
      console.log('--- [1/2] Received audio file. Converting...');
      const audioBase64 = Buffer.from(audioData).toString('base64');

      console.log('--- [2/2] Sending audio to Gemini...');
      
      // NEW: Updated instructions for the AI
      const result = await model.generateContent([
        `You are a multilingual assistant for Revolt Motors. Your primary languages are English, Hindi, and Telugu.
         Detect the language from the user's audio and respond ONLY in that language.
         IMPORTANT: Your entire response must start with the language code followed by a colon, and then your answer.
         For English, start with "en-US:". For Hindi, start with "hi-IN:". For Telugu, start with "te-IN:".
         Example for a Hindi response: "hi-IN: नमस्ते! मैं आपकी कैसे मदद कर सकता हूँ?"`,
        { inlineData: { mimeType: 'audio/webm', data: audioBase64 } },
      ]);

      const fullResponse = await result.response.text();
      
      // NEW: Logic to separate the language code from the text
      let lang = 'en-US';
      let text = fullResponse;
      if (fullResponse.includes(':')) {
        const parts = fullResponse.split(':', 2);
        const code = parts[0];
        if (['en-US', 'hi-IN', 'te-IN'].includes(code)) {
            lang = code;
            text = parts[1].trim();
        }
      }

      console.log(`✅ AI Response (Lang: ${lang}):`, text);
      // Send both text and language to the client
      socket.emit('text-response', { text, lang });
    } catch (error) {
      console.error('❌ ERROR processing audio:', error);
      socket.emit('text-response', { text: `Error from AI: ${error.message}`, lang: 'en-US' });
    }
  });

  socket.on('disconnect', () => {
    console.log('❌ User disconnected.');
  });
});

server.listen(PORT, () => {
  console.log(`\n🤖 Server is running. Open your browser to http://localhost:${PORT}\n`);
});