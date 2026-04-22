import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Radio, Speech, SlidersHorizontal, Upload, Download, Image as ImageIcon } from 'lucide-react';

const MAX_HISTORY = 180;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const decodeAudioDataCompat = (audioContext, arrayBuffer) => {
  return new Promise((resolve, reject) => {
    const done = (buffer) => resolve(buffer);
    const fail = (err) => reject(err || new Error('Failed to decode audio data.'));

    try {
      const maybePromise = audioContext.decodeAudioData(arrayBuffer, done, fail);
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise.then(done).catch(fail);
      }
    } catch (err) {
      fail(err);
    }
  });
};

const audioBufferToWavBlob = (buffer) => {
  const numberOfChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numberOfChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuffer);

  let offset = 0;
  const writeString = (value) => {
    for (let i = 0; i < value.length; i += 1) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
    offset += value.length;
  };

  writeString('RIFF');
  view.setUint32(offset, 36 + length, true);
  offset += 4;
  writeString('WAVE');
  writeString('fmt ');
  view.setUint32(offset, 16, true);
  offset += 4;
  view.setUint16(offset, 1, true);
  offset += 2;
  view.setUint16(offset, numberOfChannels, true);
  offset += 2;
  view.setUint32(offset, sampleRate, true);
  offset += 4;
  view.setUint32(offset, sampleRate * numberOfChannels * 2, true);
  offset += 4;
  view.setUint16(offset, numberOfChannels * 2, true);
  offset += 2;
  view.setUint16(offset, 16, true);
  offset += 2;
  writeString('data');
  view.setUint32(offset, length, true);
  offset += 4;

  const channels = [];
  for (let channel = 0; channel < numberOfChannels; channel += 1) {
    channels.push(buffer.getChannelData(channel));
  }

  for (let i = 0; i < buffer.length; i += 1) {
    for (let channel = 0; channel < numberOfChannels; channel += 1) {
      const sample = clamp(channels[channel][i], -1, 1);
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([view], { type: 'audio/wav' });
};

export const RealLifeSignalsLab = () => {
  const [activeSubTab, setActiveSubTab] = useState('live');
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');
  const [dominantFrequency, setDominantFrequency] = useState(0);
  const [voiceCommandText, setVoiceCommandText] = useState('Voice command text will appear here.');
  const [speechSupported, setSpeechSupported] = useState(true);
  const [noiseFile, setNoiseFile] = useState(null);
  const [originalAudioUrl, setOriginalAudioUrl] = useState('');
  const [processedAudioUrl, setProcessedAudioUrl] = useState('');
  const [isProcessingNoise, setIsProcessingNoise] = useState(false);
  const [noiseProcessStatus, setNoiseProcessStatus] = useState('');
  const [noiseToolError, setNoiseToolError] = useState('');
  const [highPassCutoff, setHighPassCutoff] = useState(90);
  const [lowPassCutoff, setLowPassCutoff] = useState(7000);
  const [reductionStrength, setReductionStrength] = useState(50);
  const [edgeImageUrl, setEdgeImageUrl] = useState('');
  const [edgeOutputUrl, setEdgeOutputUrl] = useState('');
  const [edgeThreshold, setEdgeThreshold] = useState(90);
  const [isProcessingEdge, setIsProcessingEdge] = useState(false);
  const [edgeStatus, setEdgeStatus] = useState('');
  const [edgeError, setEdgeError] = useState('');

  const spectrumCanvasRef = useRef(null);
  const voiceCanvasRef = useRef(null);
  const edgeOriginalCanvasRef = useRef(null);
  const edgeOutputCanvasRef = useRef(null);

  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);
  const sourceRef = useRef(null);
  const animationFrameRef = useRef(null);
  const lastSetTimeRef = useRef(0);

  const frequencyHistoryRef = useRef([]);
  const recognitionRef = useRef(null);

  const setupCanvas = (canvas) => {
    if (!canvas) {
      return null;
    }

    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    return ctx;
  };

  const drawSpectrum = (ctx, bins) => {
    if (!ctx || !ctx.canvas) {
      return;
    }

    const width = ctx.canvas.width / (window.devicePixelRatio || 1);
    const height = ctx.canvas.height / (window.devicePixelRatio || 1);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, width, height);

    const barCount = 64;
    const step = Math.max(1, Math.floor(bins.length / barCount));
    const barWidth = width / barCount;

    for (let i = 0; i < barCount; i += 1) {
      const idx = i * step;
      const magnitude = (bins[idx] || 0) / 255;
      const barHeight = magnitude * (height - 8);

      const hue = 185 - i * 1.2;
      ctx.fillStyle = `hsl(${hue}, 88%, 58%)`;
      ctx.fillRect(i * barWidth + 1, height - barHeight, barWidth - 2, barHeight);
    }
  };

  const drawVoiceFrequencyTrend = (ctx, values) => {
    if (!ctx || !ctx.canvas) {
      return;
    }

    const width = ctx.canvas.width / (window.devicePixelRatio || 1);
    const height = ctx.canvas.height / (window.devicePixelRatio || 1);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i += 1) {
      const y = (height / 5) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    if (!values.length) {
      return;
    }

    const minF = 80;
    const maxF = 2000;

    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.beginPath();

    values.forEach((freq, index) => {
      const x = (index / Math.max(1, values.length - 1)) * width;
      const normalized = clamp((freq - minF) / (maxF - minF), 0, 1);
      const y = height - normalized * height;

      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });

    ctx.stroke();
  };

  const stopVoiceRecognition = () => {
    const recognizer = recognitionRef.current;
    if (recognizer) {
      recognizer.onresult = null;
      recognizer.onerror = null;
      recognizer.onend = null;
      recognizer.stop();
      recognitionRef.current = null;
    }
  };

  const startVoiceRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }

    const recognizer = new SpeechRecognition();
    recognizer.continuous = true;
    recognizer.interimResults = true;
    recognizer.lang = 'en-US';

    recognizer.onresult = (event) => {
      const result = event.results[event.results.length - 1];
      if (!result || !result[0]) {
        return;
      }

      const transcript = result[0].transcript.trim();
      if (transcript) {
        setVoiceCommandText(transcript);
      }
    };

    recognizer.onerror = () => {
      setVoiceCommandText('Voice recognition error. Keep speaking or restart the visualizer.');
    };

    recognizer.onend = () => {
      if (isRunning) {
        try {
          recognizer.start();
        } catch {
          setVoiceCommandText('Voice recognition restarted.');
        }
      }
    };

    recognitionRef.current = recognizer;

    try {
      recognizer.start();
    } catch {
      setVoiceCommandText('Voice recognition is already active.');
    }
  };

  const stopAudioPipeline = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    stopVoiceRecognition();

    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
      }
      sourceRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    frequencyHistoryRef.current = [];
    setDominantFrequency(0);
  };

  const startAudioPipeline = async () => {
    setError('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const context = new AudioContextClass();
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.85;

      const source = context.createMediaStreamSource(stream);
      source.connect(analyser);

      streamRef.current = stream;
      audioContextRef.current = context;
      analyserRef.current = analyser;
      sourceRef.current = source;

      const spectrumCtx = setupCanvas(spectrumCanvasRef.current);
      const voiceCtx = setupCanvas(voiceCanvasRef.current);

      const bins = new Uint8Array(analyser.frequencyBinCount);

      const tick = (timestamp) => {
        analyser.getByteFrequencyData(bins);

        let maxIndex = 1;
        for (let i = 2; i < bins.length; i += 1) {
          if (bins[i] > bins[maxIndex]) {
            maxIndex = i;
          }
        }

        const dominant = (maxIndex * context.sampleRate) / analyser.fftSize;

        drawSpectrum(spectrumCtx, bins);

        frequencyHistoryRef.current.push(dominant);
        if (frequencyHistoryRef.current.length > MAX_HISTORY) {
          frequencyHistoryRef.current.shift();
        }

        drawVoiceFrequencyTrend(voiceCtx, frequencyHistoryRef.current);

        if (timestamp - lastSetTimeRef.current > 120) {
          setDominantFrequency(dominant);
          lastSetTimeRef.current = timestamp;
        }

        animationFrameRef.current = requestAnimationFrame(tick);
      };

      animationFrameRef.current = requestAnimationFrame(tick);
      startVoiceRecognition();
    } catch (err) {
      const message = err?.message || 'Microphone permission is required for real-time visualizers.';
      setError(message);
      stopAudioPipeline();
      setIsRunning(false);
    }
  };

  const toggleRun = async () => {
    if (isRunning) {
      setIsRunning(false);
      stopAudioPipeline();
      return;
    }

    setIsRunning(true);
    await startAudioPipeline();
  };

  const processNoiseRemoval = async () => {
    if (!noiseFile) {
      setNoiseToolError('Upload an audio file first.');
      return;
    }

    setNoiseToolError('');
    setIsProcessingNoise(true);
    setNoiseProcessStatus('Decoding audio...');

    const startTime = performance.now();

    try {
      if (highPassCutoff >= lowPassCutoff) {
        setNoiseToolError('Low-pass cutoff must be higher than high-pass cutoff.');
        setNoiseProcessStatus('');
        return;
      }

      const rawArrayBuffer = await noiseFile.arrayBuffer();
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error('Web Audio API is not available in this browser.');
      }

      const decodeContext = new AudioContextClass();
      const audioBuffer = await decodeAudioDataCompat(decodeContext, rawArrayBuffer.slice(0));
      await decodeContext.close();

      setNoiseProcessStatus('Applying filters...');

      const OfflineAudioContextClass = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OfflineAudioContextClass) {
        throw new Error('Offline audio processing is not supported in this browser.');
      }

      const offlineContext = new OfflineAudioContextClass(
        audioBuffer.numberOfChannels,
        audioBuffer.length,
        audioBuffer.sampleRate
      );

      const source = offlineContext.createBufferSource();
      source.buffer = audioBuffer;

      const highPass = offlineContext.createBiquadFilter();
      highPass.type = 'highpass';
      highPass.frequency.value = highPassCutoff;
      highPass.Q.value = 0.707;

      const lowPass = offlineContext.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = lowPassCutoff;
      lowPass.Q.value = 0.707;

      const compressor = offlineContext.createDynamicsCompressor();
      compressor.threshold.value = -20 - reductionStrength * 0.3;
      compressor.knee.value = 20;
      compressor.ratio.value = 2 + reductionStrength / 20;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.2;

      source.connect(highPass);
      highPass.connect(lowPass);
      lowPass.connect(compressor);
      compressor.connect(offlineContext.destination);
      source.start(0);

      const rendered = await offlineContext.startRendering();

      const gateThreshold = 0.004 + (reductionStrength / 100) * 0.02;
      const belowThresholdGain = 1 - (reductionStrength / 100) * 0.92;
      for (let channel = 0; channel < rendered.numberOfChannels; channel += 1) {
        const data = rendered.getChannelData(channel);
        for (let i = 0; i < data.length; i += 1) {
          const sample = data[i];
          if (Math.abs(sample) < gateThreshold) {
            data[i] = sample * belowThresholdGain;
          }
        }
      }

      setNoiseProcessStatus('Exporting processed WAV...');
      const processedBlob = audioBufferToWavBlob(rendered);
      const nextProcessedUrl = URL.createObjectURL(processedBlob);

      if (processedAudioUrl) {
        URL.revokeObjectURL(processedAudioUrl);
      }
      setProcessedAudioUrl(nextProcessedUrl);

      const elapsed = performance.now() - startTime;
      if (elapsed < 900) {
        await sleep(900 - elapsed);
      }

      setNoiseProcessStatus(`Done in ${Math.round(performance.now() - startTime)} ms.`);
    } catch (err) {
      setNoiseToolError(err?.message || 'Could not process audio. Try another file format.');
      setNoiseProcessStatus('');
    } finally {
      setIsProcessingNoise(false);
    }
  };

  const handleNoiseFileSelect = (event) => {
    const file = event.target.files?.[0] || null;
    setNoiseFile(file);
    setNoiseToolError('');
    setNoiseProcessStatus('');

    if (processedAudioUrl) {
      URL.revokeObjectURL(processedAudioUrl);
      setProcessedAudioUrl('');
    }

    if (originalAudioUrl) {
      URL.revokeObjectURL(originalAudioUrl);
      setOriginalAudioUrl('');
    }

    if (file) {
      setOriginalAudioUrl(URL.createObjectURL(file));
    }
  };

  const handleEdgeImageSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (edgeImageUrl) {
      URL.revokeObjectURL(edgeImageUrl);
    }
    if (edgeOutputUrl) {
      URL.revokeObjectURL(edgeOutputUrl);
      setEdgeOutputUrl('');
    }

    setEdgeError('');
    setEdgeStatus('Image loaded. Click Detect Edges.');
    setEdgeImageUrl(URL.createObjectURL(file));
  };

  const runEdgeDetection = async () => {
    if (!edgeImageUrl) {
      setEdgeError('Upload an image first.');
      return;
    }

    setEdgeError('');
    setEdgeStatus('Running Sobel edge detection...');
    setIsProcessingEdge(true);

    try {
      const image = new window.Image();
      image.src = edgeImageUrl;

      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
      });

      const maxSize = 900;
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const width = Math.max(1, Math.floor(image.width * scale));
      const height = Math.max(1, Math.floor(image.height * scale));

      const originalCanvas = edgeOriginalCanvasRef.current;
      const edgeCanvas = edgeOutputCanvasRef.current;
      if (!originalCanvas || !edgeCanvas) {
        throw new Error('Canvas is not ready.');
      }

      originalCanvas.width = width;
      originalCanvas.height = height;
      edgeCanvas.width = width;
      edgeCanvas.height = height;

      const originalCtx = originalCanvas.getContext('2d');
      const edgeCtx = edgeCanvas.getContext('2d');
      if (!originalCtx || !edgeCtx) {
        throw new Error('Could not initialize drawing contexts.');
      }

      originalCtx.clearRect(0, 0, width, height);
      originalCtx.drawImage(image, 0, 0, width, height);

      const imageData = originalCtx.getImageData(0, 0, width, height);
      const src = imageData.data;
      const gray = new Float32Array(width * height);

      for (let i = 0; i < width * height; i += 1) {
        const idx = i * 4;
        gray[i] = src[idx] * 0.299 + src[idx + 1] * 0.587 + src[idx + 2] * 0.114;
      }

      const out = edgeCtx.createImageData(width, height);
      const dst = out.data;

      const gxKernel = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
      const gyKernel = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

      for (let y = 1; y < height - 1; y += 1) {
        for (let x = 1; x < width - 1; x += 1) {
          let gx = 0;
          let gy = 0;
          let k = 0;

          for (let ky = -1; ky <= 1; ky += 1) {
            for (let kx = -1; kx <= 1; kx += 1) {
              const pixel = gray[(y + ky) * width + (x + kx)];
              gx += pixel * gxKernel[k];
              gy += pixel * gyKernel[k];
              k += 1;
            }
          }

          const magnitude = Math.sqrt(gx * gx + gy * gy);
          const edge = magnitude > edgeThreshold ? 255 : 0;
          const idx = (y * width + x) * 4;
          dst[idx] = edge;
          dst[idx + 1] = edge;
          dst[idx + 2] = edge;
          dst[idx + 3] = 255;
        }
      }

      edgeCtx.putImageData(out, 0, 0);

      if (edgeOutputUrl) {
        URL.revokeObjectURL(edgeOutputUrl);
      }

      const blob = await new Promise((resolve) => edgeCanvas.toBlob(resolve, 'image/png'));
      if (!blob) {
        throw new Error('Could not export edge image.');
      }

      setEdgeOutputUrl(URL.createObjectURL(blob));
      setEdgeStatus('Edge detection complete.');
    } catch (err) {
      setEdgeError(err?.message || 'Edge detection failed.');
      setEdgeStatus('');
    } finally {
      setIsProcessingEdge(false);
    }
  };

  useEffect(() => {
    const handleResize = () => {
      setupCanvas(spectrumCanvasRef.current);
      setupCanvas(voiceCanvasRef.current);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      stopAudioPipeline();
      if (originalAudioUrl) {
        URL.revokeObjectURL(originalAudioUrl);
      }
      if (processedAudioUrl) {
        URL.revokeObjectURL(processedAudioUrl);
      }
      if (edgeImageUrl) {
        URL.revokeObjectURL(edgeImageUrl);
      }
      if (edgeOutputUrl) {
        URL.revokeObjectURL(edgeOutputUrl);
      }
    };
  }, [originalAudioUrl, processedAudioUrl, edgeImageUrl, edgeOutputUrl]);

  useEffect(() => {
    if (activeSubTab !== 'live' && isRunning) {
      setIsRunning(false);
      stopAudioPipeline();
    }
  }, [activeSubTab, isRunning]);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-2">Real-Life Signals Lab</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Experience real signals from your microphone and use a quick practical denoise tool.
        </p>

        <div className="flex flex-wrap gap-2 mt-4">
          <button
            onClick={() => setActiveSubTab('live')}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              activeSubTab === 'live'
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Live Audio Visualizers
          </button>
          <button
            onClick={() => setActiveSubTab('noise')}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              activeSubTab === 'noise'
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Noise Removal Tool
          </button>
          <button
            onClick={() => setActiveSubTab('edge')}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              activeSubTab === 'edge'
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Image Edge Detection
          </button>
        </div>

        {activeSubTab === 'live' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-4">
          <div className="rounded-xl border border-cyan-200 dark:border-cyan-900 bg-cyan-50 dark:bg-cyan-950/30 p-3">
            <p className="text-xs uppercase tracking-wider text-cyan-700 dark:text-cyan-300 font-semibold">Dominant Frequency</p>
            <p className="text-xl font-bold text-cyan-800 dark:text-cyan-200">{Math.round(dominantFrequency)} Hz</p>
          </div>
          <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-3">
            <p className="text-xs uppercase tracking-wider text-amber-700 dark:text-amber-300 font-semibold">Voice Command Capture</p>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200 truncate">{speechSupported ? 'Active while running' : 'Not supported in this browser'}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 p-3">
            <p className="text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300 font-semibold">Status</p>
            <p className="text-sm font-medium text-emerald-800 dark:text-emerald-200">{isRunning ? 'Listening to microphone' : 'Stopped'}</p>
          </div>
          </div>
        )}

        {activeSubTab === 'live' && (
          <div className="flex items-center gap-3 mt-4">
          <button
            onClick={toggleRun}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-colors ${
              isRunning ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-cyan-600 hover:bg-cyan-500 text-white'
            }`}
          >
            {isRunning ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {isRunning ? 'Stop Visualizers' : 'Start Visualizers'}
          </button>
          {error && <p className="text-sm text-rose-600 dark:text-rose-300">{error}</p>}
          </div>
        )}
      </div>

      {activeSubTab === 'live' ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Radio className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Instant Audio Spectrum Visualizer</h4>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Live FFT bars from the microphone input.</p>
            <canvas ref={spectrumCanvasRef} className="w-full h-72 rounded-xl border border-slate-200 dark:border-slate-800" />
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Speech className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Fast Voice Command Frequency Visualizer</h4>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">Tracks dominant voice frequency while showing transcribed command text.</p>
            <canvas ref={voiceCanvasRef} className="w-full h-56 rounded-xl border border-slate-200 dark:border-slate-800 mb-3" />
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3 bg-slate-50 dark:bg-slate-950/60">
              <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mb-1">Detected Voice Command</p>
              <p className="text-sm text-slate-700 dark:text-slate-200 break-words">{voiceCommandText}</p>
            </div>
          </div>
        </div>
      ) : activeSubTab === 'noise' ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Simple Noise Removal Tool</h4>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload audio and apply quick denoise using high-pass and low-pass filters with dynamic compression.
          </p>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950/40 space-y-3">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <Upload className="w-4 h-4" />
              Upload Audio File
            </label>
            <input
              type="file"
              accept="audio/*"
              onChange={handleNoiseFileSelect}
              className="block w-full text-sm text-slate-600 dark:text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-cyan-600 file:text-white file:px-3 file:py-1.5 hover:file:bg-cyan-500"
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                High-Pass Cutoff ({highPassCutoff} Hz)
                <input
                  type="range"
                  min="40"
                  max="300"
                  value={highPassCutoff}
                  onChange={(event) => setHighPassCutoff(parseInt(event.target.value, 10))}
                  className="w-full mt-1 accent-cyan-600"
                />
              </label>
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Low-Pass Cutoff ({lowPassCutoff} Hz)
                <input
                  type="range"
                  min="2500"
                  max="12000"
                  step="100"
                  value={lowPassCutoff}
                  onChange={(event) => setLowPassCutoff(parseInt(event.target.value, 10))}
                  className="w-full mt-1 accent-cyan-600"
                />
              </label>
              <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Reduction Strength ({reductionStrength}%)
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={reductionStrength}
                  onChange={(event) => setReductionStrength(parseInt(event.target.value, 10))}
                  className="w-full mt-1 accent-cyan-600"
                />
              </label>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={processNoiseRemoval}
                disabled={isProcessingNoise || !noiseFile}
                className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-400 text-white text-sm font-semibold transition-colors"
              >
                {isProcessingNoise ? 'Processing...' : 'Remove Noise Fast'}
              </button>
              {noiseToolError && <p className="text-sm text-rose-600 dark:text-rose-300">{noiseToolError}</p>}
              {!noiseToolError && noiseProcessStatus && (
                <p className="text-sm text-cyan-700 dark:text-cyan-300">{noiseProcessStatus}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950/40">
              <p className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mb-2">Original Audio</p>
              {originalAudioUrl ? (
                <audio controls src={originalAudioUrl} className="w-full" />
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">Upload audio to preview.</p>
              )}
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950/40">
              <p className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mb-2">Noise-Reduced Audio</p>
              {processedAudioUrl ? (
                <div className="space-y-2">
                  <audio controls src={processedAudioUrl} className="w-full" />
                  <a
                    href={processedAudioUrl}
                    download="noise-reduced.wav"
                    className="inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download Processed Audio
                  </a>
                </div>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">Run noise removal to generate output.</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Fast Image Edge Detection</h4>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload an image and run a quick Sobel edge detector. Useful for basic vision and feature extraction demos.
          </p>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950/40 space-y-3">
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <Upload className="w-4 h-4" />
              Upload Image
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handleEdgeImageSelect}
              className="block w-full text-sm text-slate-600 dark:text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-cyan-600 file:text-white file:px-3 file:py-1.5 hover:file:bg-cyan-500"
            />

            <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Edge Threshold ({edgeThreshold})
              <input
                type="range"
                min="20"
                max="220"
                value={edgeThreshold}
                onChange={(event) => setEdgeThreshold(parseInt(event.target.value, 10))}
                className="w-full mt-1 accent-cyan-600"
              />
            </label>

            <div className="flex items-center gap-3">
              <button
                onClick={runEdgeDetection}
                disabled={isProcessingEdge || !edgeImageUrl}
                className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-400 text-white text-sm font-semibold transition-colors"
              >
                {isProcessingEdge ? 'Detecting...' : 'Detect Edges'}
              </button>
              {edgeError && <p className="text-sm text-rose-600 dark:text-rose-300">{edgeError}</p>}
              {!edgeError && edgeStatus && <p className="text-sm text-cyan-700 dark:text-cyan-300">{edgeStatus}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950/40">
              <p className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mb-2">Original Image</p>
              <canvas ref={edgeOriginalCanvasRef} className="w-full rounded-lg border border-slate-200 dark:border-slate-700" />
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950/40">
              <p className="text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mb-2">Edge Map</p>
              <canvas ref={edgeOutputCanvasRef} className="w-full rounded-lg border border-slate-200 dark:border-slate-700" />
              {edgeOutputUrl && (
                <a
                  href={edgeOutputUrl}
                  download="edge-map.png"
                  className="mt-3 inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Edge Image
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3">Real-Life Use Cases of Signals</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div className="rounded-xl p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
            Voice assistants and smart speakers use frequency-domain features to detect and classify spoken commands.
          </div>
          <div className="rounded-xl p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
            Hospitals monitor ECG and EEG signals, then filter noise to detect abnormal rhythms in real time.
          </div>
          <div className="rounded-xl p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
            Music apps visualize spectrum energy to drive beat detection, equalizers, and audio effects.
          </div>
        </div>
      </div>
    </div>
  );
};
