// client.js (UPDATED for Multilingual Speech)
document.addEventListener('DOMContentLoaded', () => {
  const socket = io();
  const recordBtn = document.getElementById('recordBtn');
  const statusDiv = document.getElementById('status');
  const responseTextP = document.getElementById('responseText');

  let isRecording = false;
  let mediaRecorder;
  let audioChunks = [];
  let audioContext;
  let mediaStreamSource;
  let analyser;
  let silenceTimer;
  let isSpeaking = false;
  const SILENCE_DURATION = 1500;
  const VOLUME_THRESHOLD = 0.01;

  // --- UPDATED: Function to speak in different languages ---
  function speakText(text, lang = 'en-US') {
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang; // Set the language for the utterance

    // Let the browser find a suitable voice for the specified language
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang === lang);
    if (voice) {
        utterance.voice = voice;
    }
    
    window.speechSynthesis.speak(utterance);
  }
  
  // --- SOCKET.IO Handlers ---
  socket.on('connect', () => {
    statusDiv.textContent = 'Ready. Click the mic to speak.';
    recordBtn.disabled = false;
  });

  // UPDATED: Now receives an object with text and language
  socket.on('text-response', ({ text, lang }) => {
    statusDiv.textContent = 'Ready. Click the mic to speak.';
    recordBtn.classList.remove('processing');
    responseTextP.textContent = `🤖 ${text}`;
    speakText(text, lang);
  });
  
  // --- Main Recording and VAD Logic ---
  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
        mediaRecorder.stop();
        if (mediaStreamSource) mediaStreamSource.disconnect();
        if (audioContext && audioContext.state !== 'closed') audioContext.close();
    }
  };

  const detectVoice = () => {
      if (!analyser) return;
      const dataArray = new Float32Array(analyser.fftSize);
      analyser.getFloatTimeDomainData(dataArray);
      let sumSquares = 0.0;
      for (const amplitude of dataArray) { sumSquares += amplitude * amplitude; }
      const volume = Math.sqrt(sumSquares / dataArray.length);
      if (volume > VOLUME_THRESHOLD) {
          isSpeaking = true;
          clearTimeout(silenceTimer);
      } else if (isSpeaking) {
          silenceTimer = setTimeout(stopRecording, SILENCE_DURATION);
          isSpeaking = false;
      }
      if (isRecording) {
        requestAnimationFrame(detectVoice);
      }
  };

  recordBtn.addEventListener('click', async () => {
    window.speechSynthesis.cancel();
    if (isRecording) {
      stopRecording();
    } else {
      responseTextP.textContent = '';
      audioChunks = [];
      isSpeaking = false;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        mediaRecorder.ondataavailable = (event) => audioChunks.push(event.data);
        mediaRecorder.onstop = () => {
          if (audioChunks.length === 0) return;
          const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
          socket.emit('audio-message', audioBlob);
          isRecording = false;
          recordBtn.classList.remove('listening');
          recordBtn.classList.add('processing');
          statusDiv.textContent = 'Thinking...';
        };
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        mediaStreamSource = audioContext.createMediaStreamSource(stream);
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        mediaStreamSource.connect(analyser);
        mediaRecorder.start();
        isRecording = true;
        recordBtn.classList.add('listening');
        statusDiv.textContent = 'Listening...';
        detectVoice();
      } catch (error) {
        statusDiv.textContent = 'Error: Could not access microphone.';
      }
    }
  });

  recordBtn.disabled = true;
});