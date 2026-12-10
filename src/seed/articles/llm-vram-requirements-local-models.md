---
title: "How Much VRAM Do You Need to Run an LLM Locally?"
slug: llm-vram-requirements-local-models
excerpt: "Running a language model on your own GPU comes down to three numbers: the size of the weights, the KV cache for your context, and a little runtime overhead. Here's how to work each one out, and how quantisation changes the answer."
inShort: "A local LLM needs memory for its weights (parameters times bits per weight divided by 8), its KV cache and some runtime overhead: an 8B model is about 16 GB at FP16 and about 5 GB at 4-bit. The KV cache grows with context and concurrent users, and generation speed depends on memory bandwidth more than capacity."
category: ai
tags: [llm, local-ai]
seoTitle: "How Much VRAM Do You Need for a Local LLM? | Techies Help"
metaDescription: "Work out the GPU memory a local LLM needs from its weights, quantisation, KV cache and context length, with worked examples for 8B and 70B models."
relatedApp: llm-vram-calculator
keyTakeaways:
  - "Weights need parameters × bits per weight ÷ 8 bytes: an 8B model is about 16 GB at FP16 and about 5 GB at 4-bit."
  - "The KV cache grows with context length and concurrent users, and at long contexts it can be bigger than the model."
  - "Generation speed is limited by memory bandwidth, so a fast GPU with less memory can beat a slower one with more."
faqs:
  - question: "Can I run a model that doesn't fit in VRAM?"
    answer: "llama.cpp and Ollama can put some layers in system RAM, but every token then waits on the slower memory, so speed drops sharply. It's fine for occasional use, not for a chat that feels responsive."
  - question: "Is 4-bit quantisation good enough?"
    answer: "For most uses, yes. Q4_K_M and similar 4-bit formats lose a little quality compared with FP16, and a larger model at 4-bit usually beats a smaller model at 8-bit. Below 4 bits, quality drops noticeably."
  - question: "Why does a Mac with 64 GB only fit a 48 GB model?"
    answer: "macOS lets the GPU use about three quarters of unified memory by default, keeping the rest for the system. You can raise the limit, but leave room for the operating system."
---

# How Much VRAM Do You Need to Run an LLM Locally?

Whether a model runs on your graphics card isn't a mystery. It comes down to three numbers you can work out before downloading anything: the model weights, the KV cache, and some runtime overhead. Add them up and compare with the memory your GPU can actually use.

> **Work it out:** The free [LLM VRAM & GPU Calculator](https://techieshelp.com/apps/llm-vram-calculator) does the sums for common models and GPUs, compares every quantisation and estimates tokens per second.

## 1. The weights

Every parameter is stored as a number. At FP16 (the precision most models are published in) each one takes 2 bytes, so:

- an 8-billion-parameter model needs about **16 GB**;
- a 70-billion-parameter model needs about **140 GB**.

That's why quantisation matters. It stores weights with fewer bits: 8 bits halves the size, and 4-bit formats such as GGUF Q4_K_M (about 4.85 bits per weight once scales are included) cut it to under a third. An 8B model at Q4_K_M is just under 5 GB.

Mixture-of-experts models such as Mixtral need memory for every expert, even though only a few are used for each token.

## 2. The KV cache

While generating, the model keeps the attention keys and values for every token in the context so it doesn't recompute them. The size is:

**2 × layers × KV heads × head dimension × bytes per value × context length × concurrent sequences**

For Llama 3.1 8B (32 layers, 8 KV heads, head dimension 128) at FP16, that's 128 KB per token, so an 8K context needs about 1 GB and a 128K context about 16 GB: more than the weights. Serving four users at once multiplies it by four.

Models with grouped-query attention share keys and values across heads, which shrinks the cache a lot; older designs without it need several times more. Runtimes can also quantise the cache to 8 bits, halving it with little quality loss.

## 3. Overhead

The runtime needs working memory for activations, the CUDA context and buffers. Allow a few hundred megabytes to a couple of gigabytes, more for large batches. On a discrete GPU, the display and driver also take some memory.

## Worked examples

- **Llama 3.1 8B, Q4_K_M, 8K context:** about 4.9 GB weights + 1.1 GB cache + overhead ≈ **6.5 GB**. Comfortable on a 12 GB card.
- **Llama 3.1 70B, Q4_K_M, 4K context:** about 43 GB weights + 1.3 GB cache + overhead ≈ **45 GB**. Two 24 GB cards, a 48 GB workstation card, or a Mac with 64 GB or more.
- **Same 70B model at FP16:** about 141 GB of weights alone, so data centre GPUs only.

## What about speed?

Generating each token means reading every active weight from memory once, so **memory bandwidth sets the ceiling**. A card with 1,000 GB/s reading a 5 GB model tops out around 200 tokens per second; real runtimes reach roughly half to two thirds of that. That's why an RTX 4090 is much faster than an Apple M4 Pro for models that fit both, even though the Mac can hold bigger models. Prompt processing is compute-bound and much faster.

## Choosing a setup

1. Pick the smallest model that does the job well, then the largest quantisation that fits (Q4_K_M to Q6_K is the usual sweet spot).
2. Size the context for what you'll actually use. A 128K window you never fill only wastes memory.
3. If several people will use it, multiply the cache by the number of concurrent requests.
4. Leave 10–15% headroom, because runtimes, drivers and longer prompts all add a little.
