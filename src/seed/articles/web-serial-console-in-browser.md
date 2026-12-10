---
title: "Using a Serial Console in the Browser with Web Serial"
slug: web-serial-console-in-browser
excerpt: "You no longer need PuTTY or a terminal app to talk to an ESP32, Arduino or switch console port. Chrome and Edge can open serial ports directly. Here's how it works, which settings to use and how to fix garbled output."
inShort: "Chrome, Edge and Opera on desktop can open USB serial ports with the Web Serial API, so you can talk to an ESP32, Arduino or switch console without PuTTY; Firefox and Safari can’t. Garbled output almost always means the wrong baud rate, so try 115200 then 9600, and close other programs holding the port."
category: iot
tags: [troubleshooting]
seoTitle: "Serial Console in the Browser with Web Serial | Techies Help"
metaDescription: "How to use a serial console in Chrome or Edge with Web Serial: connecting to ESP32, Arduino and console ports, baud rates and fixing garbled output."
relatedApp: web-serial-terminal
keyTakeaways:
  - "Chrome, Edge and Opera on desktop can open USB serial ports with the Web Serial API; Firefox and Safari can't."
  - "Garbled output almost always means the wrong baud rate: try 115200, then 9600."
  - "Only one program can hold a serial port at a time, so close the Arduino IDE or PuTTY first."
faqs:
  - question: "Do I need a driver?"
    answer: "Sometimes. Boards with CP210x, CH340 or FTDI USB-serial chips may need the manufacturer's driver on Windows or older macOS. Boards with native USB, like the ESP32-S3 and Raspberry Pi Pico, usually don't."
  - question: "Can a website read my serial ports without asking?"
    answer: "No. The browser shows a chooser and the page only gets the port you pick, and only while the page is open."
  - question: "What settings does a Cisco console use?"
    answer: "Usually 9600 baud, 8 data bits, no parity, 1 stop bit and no flow control (often written 9600 8N1). Newer devices may also accept 115200."
---

# Using a Serial Console in the Browser with Web Serial

Serial consoles are how you watch a microcontroller boot, recover a network switch or debug firmware. Traditionally that meant installing PuTTY, screen or the Arduino IDE. Chromium-based browsers can now do it directly.

> **Try it:** The free [Web Serial Terminal](https://techieshelp.com/apps/web-serial-terminal) connects to USB serial devices from Chrome or Edge, with timestamps, a hex view, send history, board reset and hints about what the output means.

## What Web Serial is

The Web Serial API lets a web page open a serial port after you choose it in a browser prompt. Data goes straight between the page and the device; nothing passes through a server. It works in Chrome, Edge and Opera on Windows, macOS, Linux and ChromeOS, on secure (https) pages. Firefox and Safari don't support it.

## Choosing the settings

- **Baud rate:** must match the device. Most microcontroller sketches use 115200; network device consoles usually 9600. ESP8266 boot messages appear at 74880.
- **Data bits, parity, stop bits:** almost always 8, none, 1 ("8N1").
- **Flow control:** usually none. Some industrial devices need hardware (RTS/CTS).
- **Line ending:** what's sent when you press Enter. Many devices expect CR LF; some only CR or LF.

## Fixing common problems

**Garbled characters.** The baud rate is wrong. Try the common rates in turn.

**"Failed to open serial port".** Another program has it. Close the Arduino IDE serial monitor, PuTTY, or a flashing tool.

**Nothing appears.** Some devices only print on boot: press reset, or use the terminal's RTS reset pulse for ESP32 boards. Check the cable is a data cable, not charge-only.

**The board keeps restarting.** Watch for "Brownout detector was triggered" (power supply too weak, often when Wi-Fi starts) or watchdog resets (code blocking for too long).

## Control lines

DTR and RTS are extra signals on the USB-serial adapter. On most ESP32 and ESP8266 development boards they're wired to the reset (EN) and boot (GPIO0) pins, which is how flashing tools reset the board automatically. A short pulse on RTS restarts the board without pressing a button.

## Keep logs tidy

Save the log with timestamps when you're reporting a problem; it makes the sequence of events clear. And be careful when typing passwords into a console: what you send is shown and saved like everything else.
