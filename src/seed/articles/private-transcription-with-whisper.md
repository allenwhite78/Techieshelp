---
title: "Private Transcription with Whisper: No Upload Needed"
slug: private-transcription-with-whisper
excerpt: "Most transcription services upload your audio to someone else's servers. Whisper, OpenAI's open speech recognition model, is small enough to run in a browser. Here's how it works, how accurate it is, and what to watch for."
inShort: "Whisper is an open speech recognition model whose smallest versions are tens of megabytes and run in a browser, keeping recordings off third-party servers. Accuracy drops with noise, crosstalk and unusual names, so read transcripts before relying on them, and tell people before you record."
category: ai
tags: [local-ai, privacy]
seoTitle: "Private Transcription with Whisper | Techies Help"
metaDescription: "How to transcribe audio privately with Whisper running on your own device: model sizes, accuracy, speed, subtitles and the GDPR points to remember."
relatedApp: local-speech-to-text
keyTakeaways:
  - "Whisper is an open speech recognition model; its smallest versions are tens of megabytes and run in a browser."
  - "Running it locally keeps recordings off third-party servers, which matters for calls with customer or staff details."
  - "Accuracy drops with noise, crosstalk and unusual names, so read transcripts before you rely on them, and tell people before you record."
faqs:
  - question: "Which Whisper model should I use?"
    answer: "Tiny English for quick English transcripts on modest hardware, base for better accuracy or other languages. Larger models are more accurate but too big to run comfortably in a browser."
  - question: "Does Whisper identify who is speaking?"
    answer: "No. Whisper transcribes words and timings but doesn't label speakers. Speaker diarisation needs a separate model."
  - question: "What file formats work?"
    answer: "Anything the browser can decode: usually MP3, WAV, M4A, OGG, WebM and the audio track of MP4 video."
---

# Private Transcription with Whisper: No Upload Needed

Transcribing a bridge call, an interview or a voice note normally means sending the audio to a cloud service. For a recording full of customer names, account details or an incident still under investigation, that's a real data protection question.

Whisper changes that. It's an open speech recognition model from OpenAI (the code is MIT-licensed and the model weights Apache-2.0), and its smaller versions run happily in a web browser.

> **Try it:** The free [Local Speech-to-Text](https://techieshelp.com/apps/local-speech-to-text) tool runs Whisper on your device, with timestamps, subtitles and optional notes.

## How it works in a browser

1. The browser decodes your file (or microphone recording) and resamples it to 16 kHz mono, which is what Whisper expects.
2. Whisper processes the audio in 30-second windows, overlapping slightly so words at the edges aren't lost.
3. Each window produces text with start and end times, which become timestamps and subtitles.

The model runs with Transformers.js, using WebGPU on the graphics card where available, or WebAssembly on the CPU.

## Which model?

| Model | Download | Languages | Best for |
|---|---|---|---|
| Whisper tiny (English) | about 40 MB on CPU | English | Quick notes on any laptop |
| Whisper base | about 80 MB on CPU | 99 languages | Better accuracy, non-English audio |

Bigger Whisper models (small, medium, large) are noticeably more accurate but hundreds of megabytes to gigabytes, which is too much for most browsers.

## How accurate is it?

On a clear recording with one speaker at a time, tiny and base produce very usable transcripts. Expect mistakes with:

- background noise and people talking over each other
- strong accents and fast speech
- names, product names and acronyms ("Entra" may come out as "enter")
- long silences, where Whisper can sometimes invent a phrase

Click a timestamp to listen to anything that looks wrong.

## Speed

On a CPU, tiny takes roughly half the length of the audio; base takes longer. With WebGPU in Chrome or Edge it's several times faster. Long recordings are best split into parts of under an hour.

## Turning transcripts into notes

A transcript is long. A small local language model can turn it into a summary, a list of decisions and actions, or incident notes, still without anything leaving the device. Treat these as drafts: small models can miss or invent details.

## Recording people: the rules still apply

A recording of someone's voice is personal data under UK GDPR, wherever it's processed. Tell people before you record, record only what you need, keep it only as long as you need it, and follow your organisation's policy. If you share a transcript, check it for personal details first; the [Local PII Detector](https://techieshelp.com/apps/local-pii-detector) can help.
