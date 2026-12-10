---
title: "Teams Meeting Policies: The Settings That Matter for Security"
slug: teams-meeting-policy-security-settings
excerpt: "Teams has over 80 meeting policy settings, and a handful decide whether strangers can walk into your meetings, take control of a screen or keep recordings forever. Here's what to check and how to compare policies quickly."
inShort: "The most important Teams meeting setting is who can bypass the lobby, because Everyone lets anyone with the link straight in. Stop external participants taking control of shared screens and anonymous users starting meetings, and set recording expiry to match your retention policy."
category: microsoft-365
tags: [microsoft-365, powershell]
seoTitle: "Teams Meeting Policy Security | Techies Help"
metaDescription: "The Teams meeting, messaging and calling policy settings that matter for security and privacy, sensible values, and how to compare policies."
relatedApp: teams-policy-comparer
keyTakeaways:
  - "Who can bypass the lobby is the most important setting: Everyone lets anyone with the link straight in."
  - "Stop external participants requesting control of a shared screen, and anonymous users starting meetings."
  - "Set recording expiry to match your retention policy: recordings are often personal data."
faqs:
  - question: "How do I see all my Teams meeting policies?"
    answer: "Connect with the MicrosoftTeams PowerShell module and run Get-CsTeamsMeetingPolicy | Format-List. Use Get-CsOnlineUser to see which policy a particular user gets."
  - question: "Which policy wins if a user has several?"
    answer: "A policy assigned directly to the user wins. Otherwise the user gets the highest-ranked policy assigned to a group they're in, and if there's none, the Global (org-wide default) policy."
  - question: "Can I turn off anonymous join for some users only?"
    answer: "Yes. AllowAnonymousUsersToJoinMeeting in the meeting policy applies to meetings organised by users with that policy, as long as anonymous join isn't turned off for the whole organisation."
---

# Teams Meeting Policies: The Settings That Matter for Security

Teams meeting policies are easy to set up once and forget. Over time the Global policy is tweaked, a few custom policies are created for executives or sales, and nobody quite remembers which settings differ or why. Meanwhile a few of those settings decide whether an uninvited guest can join a board meeting or take control of a finance director's screen.

> **Compare your policies:** The free [Teams policy comparer](https://techieshelp.com/apps/teams-policy-comparer) shows your meeting, messaging or calling policies side by side, explains every setting, flags risky values and writes the PowerShell to fix them.

## Get your policies out

```powershell
Connect-MicrosoftTeams
Get-CsTeamsMeetingPolicy | Format-List
```

The same works for `Get-CsTeamsMessagingPolicy` and `Get-CsTeamsCallingPolicy`. Paste the output into the comparer, or keep it as a record before you make changes.

## The meeting settings that matter most

### Who can bypass the lobby

`AutoAdmittedUsers` decides who joins straight in. **Everyone** means anyone with the link, including anonymous users, and meeting links get forwarded, pasted into tickets and posted in chats. **People in my organisation, excluding guests** (`EveryoneInCompanyExcludingGuests`) is a sensible default; **invited users only** suits sensitive meetings.

Pair it with `AllowPSTNUsersToBypassLobby`: callers dialling in can't be identified, so keeping them in the lobby is safer.

### Anonymous users

`AllowAnonymousUsersToStartMeeting` lets anonymous users start and use a meeting before anyone from your organisation arrives. Combined with lobby bypass for everyone, that's an open meeting room on your tenant. Turn it off. `AllowAnonymousUsersToDialOut` lets anonymous participants call phone numbers at your expense; turn that off too.

### Screen control

`AllowExternalParticipantGiveRequestControl` lets external people request control of a shared screen. Social engineers use exactly this: "can I just take control and show you?" Keep it off.

### Who can present

`DesignatedPresenterRoleMode` sets the default for "Who can present". **Everyone** means external attendees can share by default. **People in my organisation** is a better default, and organisers can change it per meeting.

### Recording and transcription

- `NewMeetingRecordingExpirationDays` of **-1** means recordings never expire. Recordings contain people's faces and voices, so set an expiry that matches your retention policy.
- `AllowRecordingStorageOutsideRegion` can put recordings outside your data residency region.
- `ExplicitRecordingConsent` requires participants to agree before they're included in a recording, which some countries and works councils expect.

## Messaging and calling settings worth a look

- **GiphyRatingType** set to `NoRestriction` allows adult content in work chats; **Moderate** or **Strict** is safer.
- **AllowSecurityEndUserReporting** lets users report suspicious Teams messages, useful now that phishing arrives through external chats as well as email.
- **AllowCallForwardingToPhone** sends calls to external numbers at your cost, which is attractive to fraudsters who take over an account.
- **SpamFilteringEnabledType** should normally stay on.

## A sensible structure

Most organisations need only a few meeting policies:

1. **Global (org-wide default):** safe defaults for everyone.
2. **External-facing:** for sales and support teams who meet customers, with anonymous join allowed but lobby and screen-control protections kept.
3. **Restricted:** for executives, HR and legal, with invited users only, no recording or tight expiry, and organisers presenting.

Assign the custom policies to groups with a rank rather than to individuals, so they follow people as they move roles. When policies drift, compare them against the Global policy and align them with a script rather than clicking through the admin centre one setting at a time.
