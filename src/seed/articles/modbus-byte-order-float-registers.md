---
title: "Modbus Byte Order: Why Your Float Reads as Nonsense"
slug: modbus-byte-order-float-registers
excerpt: "Two Modbus registers that should read 230.5 volts come back as 1.8 × 10⁻³⁸. The data is fine; the byte order isn't. Here's how Modbus stores 32-bit values, the four common orders, and how to work out which one a device uses."
inShort: "Modbus registers are 16 bits, so a 32-bit float spans two registers in an order the standard doesn’t fix. Try big-endian (ABCD) and word-swapped (CDAB) first, as they cover most devices, and remember that register 40001 in documentation is wire address 0 read with function code 3."
category: iot
tags: [ot, encoding]
seoTitle: "Modbus Byte Order and Float Registers | Techies Help"
metaDescription: "Why Modbus floats read wrong: the four byte orders (ABCD, CDAB, BADC and DCBA), zero- versus one-based addresses, CRC-16 and how to decode raw frames."
relatedApp: modbus-decoder
keyTakeaways:
  - "Modbus registers are 16 bits; 32- and 64-bit values span two or four registers in an order the standard doesn't fix."
  - "Big-endian (ABCD) and word-swapped (CDAB) cover most devices; try those first."
  - "Register 40001 in documentation is wire address 0 with function code 3."
faqs:
  - question: "How do I know which byte order a device uses?"
    answer: "Read a register whose value you know (a voltage, a temperature, a serial number) and decode it every way. The order that gives a sensible number is the device's, and it's almost always the same for every register on that device."
  - question: "What's the difference between Modbus RTU and Modbus TCP?"
    answer: "RTU runs over serial (RS-485 or RS-232) and ends each frame with a CRC-16. TCP runs over Ethernet on port 502 and replaces the CRC with a 7-byte MBAP header carrying a transaction ID and length."
  - question: "Why does my device return exception 2?"
    answer: "Illegal data address: the register doesn't exist. Check for an off-by-one between one-based documentation and zero-based wire addresses, and that you're reading the right table (holding vs input registers)."
---

# Modbus Byte Order: Why Your Float Reads as Nonsense

Modbus is 45 years old and still everywhere: meters, inverters, PLCs, HVAC controllers. It's simple, but it leaves one important thing undefined, which causes more confusion than anything else in the protocol: how values bigger than 16 bits are stored.

> **Decode it:** The free [Modbus Register Decoder](https://techieshelp.com/apps/modbus-decoder) shows registers as integers and floats in every byte and word order, encodes values, and builds and decodes RTU and TCP frames with CRC.

## Registers are 16 bits

A Modbus register holds 16 bits, sent high byte first (big-endian). That's defined. A 32-bit float such as 230.5 volts (hex `43 66 80 00`) needs two registers, and a 64-bit value needs four, but the standard doesn't say which register holds the high half. So manufacturers chose, and they didn't all choose the same.

## The four orders

Label the four bytes of the value A B C D, most significant first:

- **ABCD (big-endian):** registers `4366 8000`. The most common, and the most natural reading of the standard.
- **CDAB (word swap):** registers `8000 4366`. Common on some energy meters and older PLCs.
- **BADC (byte swap):** registers `6643 0080`. Rare.
- **DCBA (little-endian):** registers `0080 6643`. Some PC-based and gateway devices.

Decode the wrong way and 230.5 becomes an absurd number like 1.8 × 10⁻³⁸ or 4.6 × 10¹⁸. The fix is to decode the same registers all four ways and pick the one that makes sense. That order then applies to every 32-bit value on the device.

## Addresses: 40001 or 0?

Documentation often uses one-based references where the first digit names the table: **0xxxx** coils, **1xxxx** discrete inputs, **3xxxx** input registers and **4xxxx** holding registers. On the wire, addresses are zero-based and the table is chosen by the function code. So "register 40001" is address 0 with function 3 (read holding registers), and "30010" is address 9 with function 4.

Off-by-one errors here are the most common cause of exception 2 (illegal data address) or of values that are almost, but not quite, right.

## Frames and CRC

A Modbus RTU request to read ten holding registers from unit 1 starting at address 0 is:

`01 03 00 00 00 0A C5 CD`

That's the unit ID, function code, start address, quantity, and a CRC-16 sent low byte first. A wrong CRC means the device silently ignores the frame, so check it when nothing comes back. Over Modbus TCP the same request has no CRC; instead a 7-byte header carries a transaction ID, protocol ID and length.

## A short checklist

1. Confirm the table (holding or input) and convert the address to zero-based.
2. Read a known value and find the byte order.
3. Check scaling: many devices send integers multiplied by 10 or 100 rather than floats.
4. Respect the limits: at most 125 registers per read.
5. When a frame gets no answer, check the CRC, baud rate, parity and unit ID.
