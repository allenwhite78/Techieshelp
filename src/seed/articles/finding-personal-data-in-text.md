---
title: "Finding Personal Data in Text: Patterns vs Named-Entity Models"
slug: finding-personal-data-in-text
excerpt: "Regular expressions find emails, phone numbers and IP addresses reliably, but not names. Here's how named-entity recognition fills that gap, how accurate it is, and how to combine the two before you share text."
inShort: "Patterns reliably find identifiers with a fixed shape, such as emails, phone numbers, postcodes, IPs and keys, but miss names. A named-entity recognition model finds people, organisations and places from context, so combine both, tune the confidence, keep allow and deny lists, and have a person check the result."
category: security
tags: [privacy, local-ai, compliance]
seoTitle: "Finding Personal Data in Text: Regex vs NER | Techies Help"
metaDescription: "How to find personal data in emails, tickets and logs: what regular expressions catch, what named-entity models add, accuracy limits and redaction tips."
relatedApp: local-pii-detector
keyTakeaways:
  - "Patterns are best for identifiers with a fixed shape: emails, phone numbers, postcodes, IPs, card numbers and keys."
  - "Names, organisations and places have no fixed shape; a named-entity recognition (NER) model finds them from context."
  - "Neither is perfect. Combine both, tune the confidence, keep allow and deny lists, and have a person read the result."
faqs:
  - question: "What is named-entity recognition?"
    answer: "A language task where a model labels words in text as people, organisations, locations or other named things. Models like BERT base NER do this from the surrounding words, not from a list of names."
  - question: "Is redacted text anonymous?"
    answer: "Usually not. Swapping names for placeholders is pseudonymisation under UK GDPR: with enough context someone can often re-identify people, so the text is still personal data."
  - question: "Can I run NER without sending data to a cloud service?"
    answer: "Yes. Small NER models run in the browser or on a laptop. The Local PII Detector downloads one once and runs it on your device."
---

# Finding Personal Data in Text: Patterns vs Named-Entity Models

Before you paste a ticket into an AI assistant, attach an export to a supplier case or publish an incident review, you need to know what personal data is in it. There are two ways to look, and they find different things.

> **Try it:** The free [Local PII Detector](https://techieshelp.com/apps/local-pii-detector) runs both: tested patterns as you type, and a named-entity model on your own device for names, organisations and places.

## What patterns are good at

A regular expression matches text with a predictable shape. That covers a lot of personal data:

- email addresses
- UK phone numbers and postcodes
- IPv4, IPv6 and MAC addresses
- card numbers (checked with the Luhn algorithm) and National Insurance numbers
- API keys, tokens, connection strings and private keys

Patterns are fast, predictable and explainable: you can say exactly why something matched. They're what the [AI paste redactor](https://techieshelp.com/apps/ai-paste-redactor) uses.

## What patterns miss

Names don't have a shape. "Megan Okafor", "Wellington Street" and "Northwind Traders" are just capitalised words, and so are "Saturday", "Service Desk" and "Teams". A list of known names helps for your own staff but not for customers, suppliers or anyone new.

## How named-entity models help

A named-entity recognition (NER) model reads the words around each token and labels it as a person (PER), organisation (ORG), location (LOC) or miscellaneous name (MISC). It knows that the word after "Hi" is probably a person and that "from Fabrikam" is probably an organisation.

BERT base NER, the model the Local PII Detector uses, scores about 91% F1 on the CoNLL-2003 English news benchmark. That's good, but it's measured on tidy news articles. On emails, chat and tickets expect more misses, especially for lowercase names, unusual spellings and non-English text, and some false alarms on product names.

Models split words into pieces ("Okafor" might become "Ok", "##af", "##or"), so the output needs stitching back into whole names with their positions. Good tools do that for you.

## Combining the two

1. **Run patterns first.** They're certain about the shape-based identifiers.
2. **Add the model for names.** Use a confidence threshold of around 70% and adjust: lower finds more and flags more noise.
3. **Keep an allow list** of product, team and system names that aren't personal data.
4. **Keep a deny list** of code names, nicknames and internal terms the model can't know.
5. **Replace consistently.** The same person should always become the same placeholder, so the text still makes sense.
6. **Read it.** Automated detection reduces risk; it doesn't remove it.

Those steps are for text. For a whole file, such as a PDF, a Word or Excel document or a screenshot, [Redact documents](https://techieshelp.com/apps/redact-documents) in Document Studio finds identifiers with rules and your own lists, shows every match for you to review, removes the text for good and then checks the new file. It doesn't use an AI model, so add the names you need to hide to your list.

## Redaction isn't anonymisation

Under UK GDPR, data is anonymous only if nobody can reasonably re-identify the person. Replacing "Megan Okafor" with "[PERSON_1]" in an email about the Leeds office move, sent by her manager, usually doesn't meet that bar. Treat redacted text as pseudonymised personal data: still covered by data protection law, but lower risk to share. If you're planning regular processing of personal data, check whether you need a DPIA with the [DPIA screening wizard](https://techieshelp.com/apps/dpia-screening).

## Keep the mapping safe

If you keep a file that maps placeholders back to real values, that file is the most sensitive thing you've produced. Store it like the original data, or don't keep it.
