---
title: "Weighted Decision Matrix: Build vs Buy and Vendor Selection"
slug: weighted-decision-matrix-guide
excerpt: "A weighted decision matrix turns a messy choice into scores you can explain. Here's how to pick criteria, set weights, score honestly, and check whether the result would survive a small change of opinion."
inShort: "Agree criteria and weights before anyone scores the options, or the weights get bent to fit a favourite, and use a short scale with written definitions so scorers mean the same thing. Then check sensitivity: if changing one weight flips the winner, the decision is closer than the numbers suggest."
category: architecture
tags: [governance]
seoTitle: "Weighted Decision Matrix Guide | Techies Help"
metaDescription: "How to use a weighted decision matrix for build vs buy or vendor selection: choosing criteria, setting weights, scoring fairly and checking sensitivity."
relatedApp: decision-matrix
keyTakeaways:
  - "Agree criteria and weights before anyone scores the options, or the weights get bent to fit a favourite."
  - "Use a short scoring scale with written definitions so different scorers mean the same thing."
  - "Check sensitivity: if one weight change flips the winner, the decision is closer than the numbers suggest."
faqs:
  - question: "How many criteria should I use?"
    answer: "Five to ten. Fewer misses things that matter; more spreads the weight so thinly that nothing decides the result."
  - question: "Should cost be a criterion?"
    answer: "Usually, yes, scored on total cost over the period you care about. Some teams score everything else first and compare cost separately, so value isn't hidden inside the total."
  - question: "What if two options are nearly tied?"
    answer: "Then the matrix has done its job: it's told you either is defensible. Decide on the criteria you weighted highest, or run a proof of concept on the deciding factor."
---

# Weighted Decision Matrix: Build vs Buy and Vendor Selection

Choosing between three monitoring tools, or whether to build or buy an internal portal, tends to end with whoever argues loudest. A weighted decision matrix doesn't make the decision for you, but it makes the reasoning visible and much harder to bend.

> **Score your options:** The free [Weighted Decision Matrix](https://techieshelp.com/apps/decision-matrix) calculates weighted scores, explains why the winner wins, and checks how sensitive the result is to the weights.

## Step 1: choose the criteria

Criteria are the things that would make one option better than another for *you*. For a typical IT product choice:

- fit to requirements
- total cost over three or five years
- security and compliance
- integration with what you already run
- skills and supportability
- vendor viability and roadmap
- time to deliver

Each criterion should be independent. "Ease of use" and "user experience" are the same thing counted twice.

## Step 2: weight them before you score

Give each criterion a weight that reflects how much it matters, for example out of 100 or on a 1–5 scale. Do this **with stakeholders, before anyone looks at the options**. Weights set afterwards tend to drift towards the option someone already likes.

## Step 3: score with definitions

Use a short scale such as 0–5 and write down what each number means for each criterion. For security, 5 might mean "meets all our controls out of the box", 3 "meets them with configuration", 1 "significant gaps". Without definitions, one person's 4 is another's 2.

Score each option against each criterion, ideally with evidence: a demo, a reference call, a pricing quote.

## Step 4: calculate and read the result

Weighted score = sum of (weight × score) across criteria, often shown as a percentage of the maximum possible. Look beyond the top line:

- **Which criteria drove the winner?** If it wins only on cost, say so.
- **Any near ties?** A two-point gap out of 100 isn't a clear win.
- **Any deal-breakers?** A must-have that an option fails should rule it out, whatever its score.

## Step 5: test the sensitivity

Change each weight in turn: remove it, double it. If the winner stays the same, the decision is robust. If one change flips it, that criterion is the real decision, and it deserves a proper discussion.

## Build vs buy specifics

For build vs buy, include criteria buying often wins on (time to deliver, ongoing maintenance, support) and ones building often wins on (fit, integration, data control). Score the true cost of building, including the team that maintains it for years.

## Record the decision

Export the matrix into an Architecture Decision Record so the next person knows why the choice was made, not just what it was.

**[Open the Weighted Decision Matrix →](https://techieshelp.com/apps/decision-matrix)**

Then write it up with the [ADR Generator](https://techieshelp.com/apps/adr-generator), or assess the vendor's security with the [Vendor Security Questionnaire Builder](https://techieshelp.com/apps/vendor-security-questionnaire).
