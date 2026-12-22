---
title: "UK PSTN Switch-Off 2027: What Breaks and What to Check"
slug: uk-pstn-switch-off
excerpt: "BT retires the UK's copper phone network on 31 January 2027, and Openreach says there's no extension. Phones are the easy part: alarms, lifts, card terminals and door entry are what get missed. Here's what to check and what replaces it."
inShort: "BT retires the UK's analogue PSTN on the Openreach network on 31 January 2027, with no extension. Alarms, lift lines, card terminals, telecare and phone systems on analogue or ISDN lines must move to a digital service first. Single lines that miss the date may get a limited emergency service; ISDN can't. List every line, test each device and plan battery backup."
category: networking
tags: [networking, compliance, high-availability]
seoTitle: "UK PSTN Switch-Off 2027: What Breaks | Techies Help"
metaDescription: "The UK PSTN switch-off on 31 January 2027: which devices break (alarms, lifts, card terminals, door entry), a business checklist, and what replaces it."
relatedApp: whats-my-ip
keyTakeaways:
  - "BT retires the Openreach PSTN on 31 January 2027, and Openreach says there's no extension."
  - "Phones are the easy part. Alarms, lift lines, payment terminals, door entry and telecare are the usual surprises."
  - "ISDN goes too, so older phone systems on ISDN30 or ISDN2 lines need replacing."
  - "Single lines not moved in time may go onto a temporary emergency voice service (EVAc). ISDN and multi-line services can't use it."
  - "Digital lines need power: plan battery backup for anything that must work in a power cut."
  - "Openreach raised prices on legacy line rental several times during 2026, so moving early also saves money."
faqs:
  - question: "When is the UK PSTN switch-off?"
    answer: "BT retires its PSTN, which carries most UK analogue landlines over the Openreach network, by 31 January 2027. Openreach has said the deadline won't be extended. Other networks, such as Virgin Media O2 and KCOM, run their own timetables."
  - question: "Will my business phones stop working?"
    answer: "ISDN and multi-line services that haven't moved are at risk of being cut off, because Openreach's emergency fallback doesn't support them. A single analogue line may be moved to that fallback, which is limited and temporary. Ask your provider now when each line moves and what replaces it."
  - question: "What happens if my line hasn't moved by 31 January 2027?"
    answer: "Openreach may move an eligible single analogue line to Emergency Voice Access (EVAc), a limited last-resort phone service, starting on 1 February 2027. Alarms, card terminals and telecare may stop working, and linked broadband is kept only where technically possible. ISDN and multi-line services can't use it."
  - question: "What devices are affected by the PSTN switch-off?"
    answer: "Anything that dials out or answers over an analogue or ISDN line. The government lists alarm systems, telecare, door entry, payment terminals, lifts, intercoms and analogue phones. Fax and franking machines, and remote-access modems, often use the same lines."
  - question: "Do digital landlines work in a power cut?"
    answer: "Not without help. A copper line was powered from the exchange; a digital line depends on your router and the equipment at your site. Providers offer battery backup for telecare and vulnerable customers, and businesses should plan their own for alarms and lifts."
  - question: "What replaces the PSTN?"
    answer: "Phone calls carried over an internet connection: a digital landline from your broadband provider (often called Digital Voice), a hosted or cloud phone system, or SIP trunks for an on-site phone system. Many lines will also move to data-only broadband such as SoGEA or full fibre."
---

# UK PSTN Switch-Off 2027: What Breaks and What to Check

The UK's copper phone network is closing. BT retires the Public Switched Telephone Network (PSTN) that runs over Openreach by [31 January 2027](https://www.gov.uk/guidance/telecommunications-modernisation-connectivity-timeline), and Openreach [has made clear](https://www.openreach.com/news/time-for-a-big-switch-up-as-pstn-switch-off-looms/) the date is fixed. Ofcom says other providers that use BT's network [have to follow the same timetable](https://www.ofcom.org.uk/phones-and-broadband/landline-phones/future-of-landline-calls).

For most office phones the change is routine: your provider moves you to a digital service and the phones keep working. The problems come from everything else that quietly uses a phone line.

## What happens on 31 January 2027

- The analogue PSTN and the products sold over it (Openreach calls them Wholesale Line Rental, or WLR) are withdrawn. ISDN, which many older phone systems use, goes too.
- Anything still relying on those lines is at risk of losing service. There's no further extension.
- Openreach raised the price of legacy line rental in three steps during 2026 (April, July and October), so lines that haven't moved are already costing more.

In December 2026, [Openreach's switch-off report](https://www.openreach.com/news-and-opinion/2026/pstn-switch-off-report) counted just under 800,000 lines still to move, about 280,000 of them serving businesses.

## If a line hasn't moved in time

It depends on the kind of line:

- **A single analogue line** may be moved to Emergency Voice Access (EVAc), which Openreach calls [a limited last-resort phone service](https://www.openreach.com/news/openreach-to-protect-broadband--connections-as-pstn-closure---approaches/) for essential calls. Moves start on 1 February 2027. It's temporary, you can't order it in advance and space on it is limited, so don't plan around it.
- **ISDN and multi-line services** [can't use EVAc](https://www.itpro.com/business/openreach-issues-last-ditch-warning-over-legacy-business-lines). If your phone system or switchboard is on one, there's no safety net.
- **Alarms, card terminals and telecare** may stop working even on a line that EVAc keeps alive.
- **Broadband on the same line** (ADSL or fibre to the cabinet) is kept only where that's technically possible.

If you're starting late, begin with anything to do with safety, such as lift lines, alarms and telecare, along with ISDN and multi-line services. Ordinary phones can follow. Ask your provider for a confirmed date for each line.

## What breaks: the devices people forget

The [government's guidance](https://www.gov.uk/guidance/moving-landlines-to-digital-technologies) lists the usual business devices: analogue phones, fire and other alarms, payment terminals, lifts, intercoms and some broadband services. In practice, look for:

| Device | Why it's at risk | What to ask |
|---|---|---|
| **Intruder and fire alarm panels** | They dial an alarm-receiving centre over an analogue line | Does the installer offer an IP or 4G signalling path? |
| **Lift emergency phones** | The lift car's emergency call usually runs over a phone line | Has the lift maintainer tested it on a digital line? |
| **Card payment terminals** | Older terminals dial out over the phone line | Can it switch to broadband, Wi-Fi or mobile data? |
| **Door entry and intercoms** | Many call a phone number when the button is pressed | Does the system have an IP or GSM option? |
| **Telecare and personal alarms** | Analogue tones may not pass cleanly over digital voice | Has the telecare provider confirmed the device is compatible? |
| **Fax and franking machines** | Both need an analogue modem connection | Can you move to email or a newer franking machine? |
| **Phone systems on ISDN30 or ISDN2** | ISDN closes with the PSTN | SIP trunks or a hosted phone system? |
| **Remote-access modems, BMS and site monitoring** | Dial-up links on old plant and building systems | Can it use the site's internet connection or a 4G router? |

Openreach said in February 2026 that over 12,000 lift lines and around 500 CCTV lines still needed upgrading, so these aren't edge cases.

## A checklist for businesses

1. **List every line.** Pull the line list from your provider's portal or bills, including lines nobody answers. Each one exists for a reason.
2. **Find the device behind each line.** Walk the site: lift motor rooms, alarm panels, comms cabinets, reception, plant rooms, the franking machine.
3. **Ask your provider** when each line migrates and what it becomes: a digital voice line, SIP, or data only.
4. **Ask each device's supplier** (alarm company, lift maintainer, payment provider) whether the device works on a digital line, or what replaces it. Openreach also offers free testing at its test labs.
5. **Plan for power cuts.** A digital line needs your router and the provider's equipment to be powered. Put alarm panels, lift lines and the broadband equipment they depend on behind a UPS, sized to your needs. The free [UPS Runtime & Power Load Estimator](https://techieshelp.com/apps/ups-runtime-estimator) works out how long a battery lasts.
6. **Test after each migration.** Trigger a test alarm, press the lift button, take a card payment and ring the door entry, and get each supplier to confirm it arrived.
7. **Cancel the lines you no longer need.** A line found in step 1 with no device behind it is cost for nothing.

## What replaces the PSTN

Calls now travel over a data connection. What you'll end up with depends on what you had:

- **A digital landline from your broadband provider** (BT calls it Digital Voice). The phone plugs into the router instead of the wall socket.
- **A hosted or cloud phone system**, with desk phones and softphones registered over the internet: common for offices that are replacing an old phone system anyway.
- **SIP trunks** for an on-site phone system that's still in good shape, replacing ISDN30 channels.
- **Data-only broadband**, such as SoGEA or full fibre, for lines that only ever carried broadband.

For customers with no broadband, the government says providers can offer an interim dedicated landline service until a digital option is available, or until 2030, whichever comes first.

## Telecare and vulnerable users

If you look after staff or residents who use telecare, ask the telecare provider directly. Providers are working with local authorities to identify telecare users, and offer free engineer visits and battery backup. Openreach also says the technical barriers for telecare have been resolved, but each device still needs confirming.

## Sources

- GOV.UK, [Moving landlines to digital technologies](https://www.gov.uk/guidance/moving-landlines-to-digital-technologies) and [Telecommunications modernisation connectivity timeline](https://www.gov.uk/guidance/telecommunications-modernisation-connectivity-timeline)
- Ofcom, [Future of landline calls](https://www.ofcom.org.uk/phones-and-broadband/landline-phones/future-of-landline-calls)
- Openreach, [Time for a "big switch-up" as PSTN switch-off looms](https://www.openreach.com/news/time-for-a-big-switch-up-as-pstn-switch-off-looms/) (5 February 2026), [Openreach to protect broadband connections as PSTN closure approaches](https://www.openreach.com/news/openreach-to-protect-broadband--connections-as-pstn-closure---approaches/) and [The Final Countdown: PSTN Switch-Off Report](https://www.openreach.com/news-and-opinion/2026/pstn-switch-off-report) (December 2026)
- ITPro, [Openreach issues last-ditch warning over legacy business lines](https://www.itpro.com/business/openreach-issues-last-ditch-warning-over-legacy-business-lines) (25 November 2026)
