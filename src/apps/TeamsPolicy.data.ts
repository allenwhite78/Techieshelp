/**
 * Microsoft Teams policy settings: meeting, messaging and calling policies, as returned by
 * Get-CsTeamsMeetingPolicy, Get-CsTeamsMessagingPolicy and Get-CsTeamsCallingPolicy.
 * Explanations and baseline notes last checked December 2026.
 */

export type PolicyType = 'meeting' | 'messaging' | 'calling'
export type Level = 'risk' | 'review' | 'info'
export type Advice = { level: Level; when: (v: string) => boolean; msg: string; better?: string }
export type Setting = { name: string; label: string; help: string; values?: Record<string, string>; advice?: Advice[] }

export const TYPE_LABEL: Record<PolicyType, string> = { meeting: 'Meeting policy', messaging: 'Messaging policy', calling: 'Calling policy' }
export const CMDLET: Record<PolicyType, string> = { meeting: 'CsTeamsMeetingPolicy', messaging: 'CsTeamsMessagingPolicy', calling: 'CsTeamsCallingPolicy' }

export const IGNORE = new Set(['identity', 'description', 'key', 'scopeclass', 'anchor', 'xsanyelements', 'element', 'pscomputername', 'runspaceid', 'psshowcomputername', 'datasource', 'configid', 'configmetadata'])

const t = (v: string) => /^(true|\$true)$/i.test(v)
const f = (v: string) => /^(false|\$false)$/i.test(v)
const yes = (help: string, label: string, name: string, advice?: Advice[]): Setting => ({ name, label, help, values: { True: 'Allowed', False: 'Not allowed' }, advice })

export const SETTINGS: Record<PolicyType, Setting[]> = {
  meeting: [
    { name: 'AutoAdmittedUsers', label: 'Who can bypass the lobby', help: 'Who joins straight into the meeting; everyone else waits in the lobby until admitted.', values: { EveryoneInCompanyExcludingGuests: 'People in the organisation (not guests)', EveryoneInCompany: 'People in the organisation, including guests', EveryoneInSameAndFederatedCompany: 'People in the organisation and trusted (federated) organisations', InvitedUsers: 'People who were invited', OrganizerOnly: 'Only organisers and co-organisers', Everyone: 'Everyone, including anonymous users' }, advice: [{ level: 'risk', when: (v) => v === 'Everyone', msg: 'Anyone with the link, including anonymous users, skips the lobby. Meeting links get forwarded and posted.', better: 'EveryoneInCompanyExcludingGuests' }] },
    { name: 'AllowPSTNUsersToBypassLobby', label: 'Dial-in users can bypass the lobby', help: 'Whether people joining by phone go straight in.', values: { True: 'Yes', False: 'No, they wait in the lobby' }, advice: [{ level: 'review', when: t, msg: 'Phone callers can’t be identified, but skip the lobby.', better: 'False' }] },
    { name: 'AllowAnonymousUsersToJoinMeeting', label: 'Anonymous users can join', help: 'Whether people who aren’t signed in can join meetings organised by users with this policy. Also controlled tenant-wide in Meeting settings.', values: { True: 'Yes', False: 'No' }, advice: [{ level: 'info', when: t, msg: 'Anonymous join is allowed. Fine for customer-facing staff; consider a stricter policy for sensitive roles.' }] },
    { name: 'AllowAnonymousUsersToStartMeeting', label: 'Anonymous users can start meetings', help: 'Whether anonymous users and dial-in callers can start a meeting before anyone from the organisation joins.', values: { True: 'Yes', False: 'No' }, advice: [{ level: 'risk', when: t, msg: 'Anonymous users can start and use meetings without anyone from your organisation present.', better: 'False' }] },
    { name: 'AnonymousUserAuthenticationMethod', label: 'Verify anonymous users', help: 'Whether anonymous users must verify their email with a one-time code before joining.', values: { OneTimePasscode: 'Email one-time passcode', None: 'No verification' } },
    { name: 'AllowAnonymousUsersToDialOut', label: 'Anonymous users can dial out', help: 'Whether anonymous participants can call a phone number into the meeting.', values: { True: 'Yes', False: 'No' }, advice: [{ level: 'risk', when: t, msg: 'Anonymous users can dial out from your meetings at your cost (toll fraud).', better: 'False' }] },
    { name: 'DesignatedPresenterRoleMode', label: 'Who can present (default)', help: 'The default for “Who can present” in new meetings; organisers can change it per meeting.', values: { EveryoneUserOverride: 'Everyone', EveryoneInSameAndFederatedCompanyUserOverride: 'People in my organisation and trusted organisations', EveryoneInCompanyUserOverride: 'People in my organisation', OrganizerOnlyUserOverride: 'Only organisers and co-organisers' }, advice: [{ level: 'review', when: (v) => v === 'EveryoneUserOverride', msg: 'External and anonymous attendees can present and share their screen by default.', better: 'EveryoneInCompanyUserOverride' }] },
    { name: 'ScreenSharingMode', label: 'Screen sharing', help: 'Whether people can share their whole screen, one application, or nothing.', values: { EntireScreen: 'Entire screen', SingleApplication: 'Single application', Disabled: 'Not allowed' } },
    { name: 'AllowParticipantGiveRequestControl', label: 'Give or request control', help: 'Whether presenters can give control of their shared screen, and participants can request it.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowExternalParticipantGiveRequestControl', label: 'External participants can give or request control', help: 'Whether external and anonymous participants can take control of a shared screen.', values: { True: 'Yes', False: 'No' }, advice: [{ level: 'risk', when: t, msg: 'External participants can request control of an internal user’s screen, a known social engineering route.', better: 'False' }] },
    { name: 'AllowPowerPointSharing', label: 'PowerPoint Live', help: 'Whether presenters can share slides with PowerPoint Live.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowWhiteboard', label: 'Whiteboard', help: 'Whether Whiteboard can be used in meetings.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowSharedNotes', label: 'Shared meeting notes', help: 'Whether attendees can take shared notes.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowAnnotations', label: 'Annotations', help: 'Whether participants can draw on shared content with Microsoft Whiteboard annotations.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowCloudRecording', label: 'Meeting recording', help: 'Whether meetings can be recorded to OneDrive or SharePoint.', values: { True: 'Yes', False: 'No' } },
    { name: 'NewMeetingRecordingExpirationDays', label: 'Recordings expire after (days)', help: 'Days before new recordings are deleted automatically; -1 means they never expire.', advice: [{ level: 'info', when: (v) => v === '-1', msg: 'Recordings never expire. They’re often personal data; set an expiry that matches your retention policy.', better: '120' }] },
    { name: 'AllowRecordingStorageOutsideRegion', label: 'Store recordings outside your region', help: 'Whether recordings can be stored outside your tenant’s data location when OneDrive isn’t available there.', values: { True: 'Yes', False: 'No' }, advice: [{ level: 'review', when: t, msg: 'Recordings may be stored outside your data residency region.', better: 'False' }] },
    { name: 'ExplicitRecordingConsent', label: 'Explicit recording consent', help: 'Whether participants must agree before their audio, video and screen share are included in a recording.', values: { Enabled: 'Required', Disabled: 'Not required' } },
    { name: 'AllowTranscription', label: 'Transcription', help: 'Whether meetings can be transcribed. Needed for intelligent recap and for Copilot after the meeting.', values: { True: 'Yes', False: 'No' } },
    { name: 'LiveCaptionsEnabledType', label: 'Live captions', help: 'Whether participants can turn on live captions.', values: { DisabledUserOverride: 'Off, but users can turn them on', Disabled: 'Not allowed' } },
    { name: 'AllowCartCaptionsScheduling', label: 'CART captions', help: 'Whether organisers can set up human-generated captions (CART).', values: { EnabledUserOverride: 'On by default', DisabledUserOverride: 'Off, organisers can turn on', Disabled: 'Not allowed' } },
    { name: 'Copilot', label: 'Copilot in meetings', help: 'Whether Copilot can be used, and whether it needs a transcript.', values: { Enabled: 'On, without keeping a transcript', EnabledWithTranscript: 'On, only with transcription', EnabledWithTranscriptDefaultOn: 'On with transcription, on by default' } },
    { name: 'AutomaticallyStartCopilot', label: 'Start Copilot automatically', help: 'Whether Copilot starts automatically in meetings.', values: { Enabled: 'Yes', Disabled: 'No' } },
    { name: 'MeetingChatEnabledType', label: 'Meeting chat', help: 'Whether meeting chat is on, and for whom.', values: { Enabled: 'On for everyone', EnabledExceptAnonymous: 'On, except anonymous users', Disabled: 'Off' }, advice: [{ level: 'info', when: (v) => v === 'Enabled', msg: 'Anonymous users can chat in meetings: links and files posted by them aren’t from a known identity.', better: 'EnabledExceptAnonymous' }] },
    { name: 'AllowExternalNonTrustedMeetingChat', label: 'Chat in meetings of untrusted organisations', help: 'Whether users can chat in meetings hosted by organisations you don’t federate with.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowMeetNow', label: 'Meet now in channels', help: 'Whether users can start instant meetings in channels.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowPrivateMeetNow', label: 'Meet now in chats', help: 'Whether users can start instant private meetings.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowPrivateMeetingScheduling', label: 'Schedule private meetings', help: 'Whether users can schedule private meetings in Teams.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowChannelMeetingScheduling', label: 'Schedule channel meetings', help: 'Whether users can schedule meetings in channels.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowOutlookAddIn', label: 'Outlook add-in', help: 'Whether users can schedule Teams meetings from Outlook.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowIPAudio', label: 'Audio', help: 'Whether audio can be used in meetings.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowIPVideo', label: 'Video', help: 'Whether video can be used in meetings.', values: { True: 'Yes', False: 'No' } },
    { name: 'IPAudioMode', label: 'Audio mode', help: 'Whether audio is allowed in and out.', values: { EnabledOutgoingIncoming: 'On', Disabled: 'Off' } },
    { name: 'IPVideoMode', label: 'Video mode', help: 'Whether video is allowed in and out.', values: { EnabledOutgoingIncoming: 'On', Disabled: 'Off' } },
    { name: 'MediaBitRateKb', label: 'Media bit rate (Kbps)', help: 'Maximum media bandwidth per user in meetings; 50000 is the default.' },
    { name: 'VideoFiltersMode', label: 'Video backgrounds', help: 'Which background effects users can choose.', values: { NoFilters: 'None', BlurOnly: 'Blur only', BlurAndDefaultBackgrounds: 'Blur and default images', AllFilters: 'All, including custom images' } },
    { name: 'AllowBreakoutRooms', label: 'Breakout rooms', help: 'Whether organisers can create breakout rooms.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowMeetingReactions', label: 'Reactions', help: 'Whether participants can use live reactions.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowMeetingRegistration', label: 'Meeting registration', help: 'Whether organisers can require registration for webinars.', values: { True: 'Yes', False: 'No' } },
    { name: 'WhoCanRegister', label: 'Who can register', help: 'Who can register for webinars and meetings that need registration.', values: { Everyone: 'Everyone, including anonymous', EveryoneInCompany: 'People in the organisation' } },
    { name: 'AllowEngagementReport', label: 'Attendance report', help: 'Whether organisers can download attendance reports.', values: { Enabled: 'On', Disabled: 'Off', ForceEnabled: 'Always on' } },
    { name: 'InfoShownInReportMode', label: 'Information in attendance reports', help: 'How much personal information attendance reports show.', values: { FullInformation: 'Full', LimitedInformation: 'Limited' } },
    { name: 'AllowNDIStreaming', label: 'NDI streaming', help: 'Whether meeting audio and video can be broadcast over the local network with NDI.', values: { True: 'Yes', False: 'No' }, advice: [{ level: 'info', when: t, msg: 'NDI streams are unencrypted on the local network.' }] },
    { name: 'AllowedStreamingMediaInput', label: 'RTMP-In', help: 'Whether organisers can stream into meetings with RTMP.', values: { RTMP: 'Allowed', '': 'Not allowed' } },
    { name: 'AllowWatermarkForScreenSharing', label: 'Watermark shared screens', help: 'Whether organisers can add a watermark of each attendee’s email to shared content (Teams Premium).', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowWatermarkForCameraVideo', label: 'Watermark video', help: 'Whether organisers can watermark camera video (Teams Premium).', values: { True: 'Yes', False: 'No' } },
    { name: 'CopyRestriction', label: 'Restrict copying from captions and chat', help: 'Whether attendees can copy from meeting chat, captions and transcripts.', values: { True: 'Copying restricted', False: 'Copying allowed' } },
    { name: 'TeamsCameraFarEndPTZMode', label: 'Far-end camera control', help: 'Whether others can pan, tilt and zoom a meeting room camera remotely.', values: { Disabled: 'Off', AutoAcceptInTenant: 'Automatically from your organisation', AutoAcceptAll: 'Automatically from anyone' } },
    { name: 'AllowAvatarsInGallery', label: 'Avatars in meetings', help: 'Whether users can appear as an avatar.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowNetworkConfigurationSettingsLookup', label: 'Network roaming policy lookup', help: 'Whether the client looks up network-specific settings such as bandwidth policies by location.', values: { True: 'Yes', False: 'No' } },
    { name: 'RoomAttributeUserOverride', label: 'Attribute speakers in rooms', help: 'Whether voices in Teams Rooms are identified for the transcript.', values: { Off: 'Off', Distinguish: 'Distinguish voices', Attribute: 'Attribute to people' } },
    { name: 'AllowTrackingInReport', label: 'Tracking in reports', help: 'Legacy setting for usage tracking in meeting reports.', values: { True: 'Yes', False: 'No' } },
    { name: 'AllowUserToJoinExternalMeeting', label: 'Join external meetings', help: 'Legacy setting; external meeting join is controlled by external access.', values: { Enabled: 'On', Disabled: 'Off' } },
    { name: 'ConnectToMeetingControls', label: 'Third-party meeting controls', help: 'Whether third-party apps can connect to meeting controls.', values: { Enabled: 'On', Disabled: 'Off' } },
  ],
  messaging: [
    yes('Whether users can chat one-to-one and in group chats.', 'Chat', 'AllowUserChat'),
    yes('Whether users can edit messages they’ve sent.', 'Edit sent messages', 'AllowUserEditMessage'),
    yes('Whether users can delete messages they’ve sent. Retention policies still keep a copy for eDiscovery.', 'Delete sent messages', 'AllowUserDeleteMessage'),
    yes('Whether team owners can delete anyone’s messages in their channels.', 'Owners can delete messages', 'AllowOwnerDeleteMessage'),
    yes('Whether users can delete whole chats.', 'Delete chats', 'AllowUserDeleteChat'),
    yes('Whether users can remove people from group chats.', 'Remove users from group chats', 'AllowRemoveUser'),
    yes('Whether users can add animated GIFs from Giphy.', 'Giphy', 'AllowGiphy'),
    { name: 'GiphyRatingType', label: 'Giphy content rating', help: 'Which Giphy content is allowed.', values: { Strict: 'Strict', Moderate: 'Moderate', NoRestriction: 'No restriction' }, advice: [{ level: 'risk', when: (v) => v === 'NoRestriction', msg: 'Unrestricted GIFs can include adult content in work chats.', better: 'Moderate' }] },
    yes('Whether users can add memes.', 'Memes', 'AllowMemes'),
    yes('Whether users can add stickers.', 'Stickers', 'AllowStickers'),
    yes('Whether links show a preview.', 'URL previews', 'AllowUrlPreviews'),
    yes('Whether users can paste images from the internet into chats.', 'Paste internet images', 'AllowPasteInternetImage'),
    { name: 'ReadReceiptsEnabledType', label: 'Read receipts', help: 'Whether senders can see when messages are read.', values: { UserPreference: 'Users choose', Everyone: 'On for everyone', None: 'Off for everyone' } },
    yes('Whether users can send urgent messages that notify the recipient every two minutes for 20 minutes.', 'Priority notifications', 'AllowPriorityMessages'),
    yes('Whether Immersive Reader is available.', 'Immersive Reader', 'AllowImmersiveReader'),
    yes('Whether suggested replies are shown.', 'Suggested replies', 'AllowSmartReply'),
    yes('Whether text predictions are shown while typing.', 'Text predictions', 'AllowSmartCompose'),
    yes('Whether users can translate messages.', 'Translation', 'AllowUserTranslation'),
    { name: 'ChannelsInChatListEnabledType', label: 'Channels in the chat list', help: 'Whether channels can appear in the chat list.', values: { DisabledUserOverride: 'Off, users can turn on', EnabledUserOverride: 'On, users can turn off' } },
    { name: 'AudioMessageEnabledType', label: 'Voice messages', help: 'Where users can send recorded voice messages.', values: { ChatsAndChannels: 'Chats and channels', ChatsOnly: 'Chats only', Disabled: 'Off' } },
    yes('Whether users can send short video clips.', 'Video clips', 'AllowVideoMessages'),
    yes('Whether people with full chat permissions can delete any message in group chats.', 'Delete any message in group chats', 'AllowFullChatPermissionUserToDeleteAnyMessage'),
    yes('Whether users can report inappropriate messages to Communication Compliance.', 'Report inappropriate content', 'AllowCommunicationComplianceEndUserReporting'),
    yes('Whether users can report suspicious messages as a security concern.', 'Report security concerns', 'AllowSecurityEndUserReporting', [{ level: 'review', when: f, msg: 'Users can’t report suspicious Teams messages, such as phishing from external chats.', better: 'True' }]),
    yes('Whether Loop components can be shared in chats.', 'Loop components', 'AllowFluidCollaborate'),
    { name: 'InOrganizationChatControl', label: 'Users can block people in the organisation', help: 'Whether users can block others in the organisation from chatting with them.', values: { BlockingAllowed: 'Allowed', BlockingDisallowed: 'Not allowed' } },
    yes('Whether users can share links that let people join a group chat.', 'Group chat join links', 'AllowGroupChatJoinLinks'),
    yes('Whether users can create custom emojis.', 'Create custom emojis', 'CreateCustomEmojis'),
    yes('Whether users can delete custom emojis.', 'Delete custom emojis', 'DeleteCustomEmojis'),
    yes('Whether users can chat with distribution groups and mail-enabled security groups.', 'Chat with groups', 'AllowChatWithGroup'),
    { name: 'DesignerForBackgroundsAndImages', label: 'Designer for images', help: 'Whether Designer can create images in Teams.', values: { Enabled: 'On', Disabled: 'Off' } },
    yes('Whether adding an external user to a chat sends a B2B invitation, making them a guest.', 'Add externals as guests', 'UseB2BInvitesToAddExternalUsers'),
    { name: 'AutoShareFilesInExternalChats', label: 'Share files in external chats automatically', help: 'Whether files posted in chats with external users are shared with them automatically.', values: { Enabled: 'On', Disabled: 'Off' }, advice: [{ level: 'info', when: (v) => v === 'Enabled', msg: 'Files posted in external chats are shared with the external people automatically.' }] },
  ],
  calling: [
    yes('Whether users can make and receive Teams calls (one-to-one, and to and from phone numbers with a calling plan).', 'Private calls', 'AllowPrivateCalling', [{ level: 'info', when: f, msg: 'Calling is turned off for users with this policy.' }]),
    { name: 'AllowVoicemail', label: 'Voicemail', help: 'Whether unanswered calls go to voicemail.', values: { AlwaysEnabled: 'Always on', AlwaysDisabled: 'Off', UserOverride: 'Users choose' } },
    yes('Whether users can forward calls to another user.', 'Forward to users', 'AllowCallForwardingToUser'),
    yes('Whether users can forward calls to an external phone number.', 'Forward to phone numbers', 'AllowCallForwardingToPhone', [{ level: 'info', when: t, msg: 'Forwarding to external numbers costs money and is used in toll fraud if an account is compromised.' }]),
    yes('Whether users can set up call groups.', 'Call groups', 'AllowCallGroups'),
    yes('Whether users can set up delegates to make and take calls for them.', 'Delegation', 'AllowDelegation'),
    yes('Whether calls must use the PSTN rather than Teams media where toll bypass is illegal (some countries).', 'Prevent toll bypass', 'PreventTollBypass'),
    { name: 'BusyOnBusyEnabledType', label: 'Busy on busy', help: 'What happens to a new call when the user is already on a call.', values: { Enabled: 'Busy signal', Disabled: 'Ring as normal', Unanswered: 'Treat as unanswered (voicemail or forwarding)', UserOverride: 'Users choose' } },
    yes('Whether one-to-one and group calls can be recorded.', 'Call recording', 'AllowCloudRecordingForCalls'),
    yes('Whether calls can be transcribed.', 'Call transcription', 'AllowTranscriptionForCalling'),
    { name: 'LiveCaptionsEnabledTypeForCalling', label: 'Live captions in calls', help: 'Whether live captions can be used in calls.', values: { DisabledUserOverride: 'Off, users can turn on', Disabled: 'Not allowed' } },
    { name: 'CallRecordingExpirationDays', label: 'Call recordings expire after (days)', help: 'Days before call recordings are deleted automatically.' },
    { name: 'AutoAnswerEnabledType', label: 'Auto-answer meeting invites', help: 'Whether incoming meeting invitations are answered automatically (for devices).', values: { Enabled: 'On', Disabled: 'Off' } },
    { name: 'SpamFilteringEnabledType', label: 'Spam call filtering', help: 'Whether incoming PSTN calls are checked for spam.', values: { Enabled: 'On', EnabledWithoutIVR: 'On, without the caller challenge', Disabled: 'Off' }, advice: [{ level: 'review', when: (v) => v === 'Disabled', msg: 'Spam call filtering is off.', better: 'Enabled' }] },
    { name: 'MusicOnHoldEnabledType', label: 'Music on hold', help: 'Whether callers on hold hear music.', values: { Enabled: 'On', Disabled: 'Off', UserOverride: 'Users choose' } },
    { name: 'AllowCallRedirect', label: 'Call redirect (SIP devices)', help: 'Whether calls can be redirected from Teams to another device.', values: { Enabled: 'On', Disabled: 'Off', UserOverride: 'Users choose' } },
    { name: 'InboundPstnCallRoutingTreatment', label: 'Incoming phone calls', help: 'How incoming PSTN calls are handled.', values: { RegularIncoming: 'Ring as normal', Unanswered: 'Treat as unanswered', Voicemail: 'Send to voicemail', UserOverride: 'Users choose' } },
    { name: 'InboundFederatedCallRoutingTreatment', label: 'Incoming federated calls', help: 'How calls from other organisations’ Teams users are handled.', values: { RegularIncoming: 'Ring as normal', Unanswered: 'Treat as unanswered', Voicemail: 'Send to voicemail' } },
    yes('Whether users can make PSTN calls from Teams on the web.', 'PSTN calling in the browser', 'AllowWebPSTNCalling'),
    yes('Whether users can use SIP desk phones with Teams.', 'SIP devices', 'AllowSIPDevicesCalling'),
    { name: 'Copilot', label: 'Copilot in calls', help: 'Whether Copilot can be used in calls, and whether it needs a transcript.', values: { Enabled: 'On, without keeping a transcript', EnabledWithTranscript: 'On, only with transcription', EnabledWithTranscriptDefaultOn: 'On with transcription, on by default' } },
    { name: 'PopoutForIncomingPstnCalls', label: 'Open a URL for incoming calls', help: 'Whether a URL or app opens for incoming PSTN calls, for CRM integration.', values: { Enabled: 'On', Disabled: 'Off' } },
    yes('Whether media for web PSTN calls can bypass the Microsoft network (Direct Routing).', 'Media bypass for web PSTN calls', 'EnableWebPstnMediaBypass'),
  ],
}

export const SAMPLE = `Identity                                   : Global
Description                                :
AllowChannelMeetingScheduling              : True
AllowMeetNow                               : True
AllowPrivateMeetNow                        : True
AllowOutlookAddIn                          : True
AllowPrivateMeetingScheduling              : True
AllowIPAudio                               : True
AllowIPVideo                               : True
AllowAnonymousUsersToDialOut               : False
AllowAnonymousUsersToStartMeeting          : False
AllowAnonymousUsersToJoinMeeting           : True
AllowPSTNUsersToBypassLobby                : False
AutoAdmittedUsers                          : EveryoneInCompanyExcludingGuests
DesignatedPresenterRoleMode                : EveryoneUserOverride
ScreenSharingMode                          : EntireScreen
AllowParticipantGiveRequestControl         : True
AllowExternalParticipantGiveRequestControl : False
AllowPowerPointSharing                     : True
AllowWhiteboard                            : True
AllowSharedNotes                           : True
AllowCloudRecording                        : True
NewMeetingRecordingExpirationDays          : 120
AllowRecordingStorageOutsideRegion         : False
AllowTranscription                         : True
LiveCaptionsEnabledType                    : DisabledUserOverride
MeetingChatEnabledType                     : Enabled
AllowExternalNonTrustedMeetingChat         : True
AllowBreakoutRooms                         : True
AllowMeetingReactions                      : True
VideoFiltersMode                           : AllFilters
MediaBitRateKb                             : 50000
AllowNDIStreaming                          : False
AllowEngagementReport                      : Enabled
Copilot                                    : EnabledWithTranscript
ExplicitRecordingConsent                   : Disabled

Identity                                   : Tag:Contoso-Sales
Description                                : Customer-facing staff
AllowChannelMeetingScheduling              : True
AllowMeetNow                               : True
AllowPrivateMeetNow                        : True
AllowOutlookAddIn                          : True
AllowPrivateMeetingScheduling              : True
AllowIPAudio                               : True
AllowIPVideo                               : True
AllowAnonymousUsersToDialOut               : True
AllowAnonymousUsersToStartMeeting          : True
AllowAnonymousUsersToJoinMeeting           : True
AllowPSTNUsersToBypassLobby                : True
AutoAdmittedUsers                          : Everyone
DesignatedPresenterRoleMode                : EveryoneUserOverride
ScreenSharingMode                          : EntireScreen
AllowParticipantGiveRequestControl         : True
AllowExternalParticipantGiveRequestControl : True
AllowPowerPointSharing                     : True
AllowWhiteboard                            : True
AllowSharedNotes                           : True
AllowCloudRecording                        : True
NewMeetingRecordingExpirationDays          : -1
AllowRecordingStorageOutsideRegion         : False
AllowTranscription                         : True
LiveCaptionsEnabledType                    : DisabledUserOverride
MeetingChatEnabledType                     : Enabled
AllowExternalNonTrustedMeetingChat         : True
AllowBreakoutRooms                         : True
AllowMeetingReactions                      : True
VideoFiltersMode                           : AllFilters
MediaBitRateKb                             : 50000
AllowNDIStreaming                          : False
AllowEngagementReport                      : Enabled
Copilot                                    : EnabledWithTranscript
ExplicitRecordingConsent                   : Disabled

Identity                                   : Tag:Contoso-Board
Description                                : Board and executive meetings
AllowChannelMeetingScheduling              : False
AllowMeetNow                               : False
AllowPrivateMeetNow                        : True
AllowOutlookAddIn                          : True
AllowPrivateMeetingScheduling              : True
AllowIPAudio                               : True
AllowIPVideo                               : True
AllowAnonymousUsersToDialOut               : False
AllowAnonymousUsersToStartMeeting          : False
AllowAnonymousUsersToJoinMeeting           : False
AllowPSTNUsersToBypassLobby                : False
AutoAdmittedUsers                          : InvitedUsers
DesignatedPresenterRoleMode                : OrganizerOnlyUserOverride
ScreenSharingMode                          : SingleApplication
AllowParticipantGiveRequestControl         : False
AllowExternalParticipantGiveRequestControl : False
AllowPowerPointSharing                     : True
AllowWhiteboard                            : False
AllowSharedNotes                           : False
AllowCloudRecording                        : False
NewMeetingRecordingExpirationDays          : 30
AllowRecordingStorageOutsideRegion         : False
AllowTranscription                         : False
LiveCaptionsEnabledType                    : DisabledUserOverride
MeetingChatEnabledType                     : EnabledExceptAnonymous
AllowExternalNonTrustedMeetingChat         : False
AllowBreakoutRooms                         : False
AllowMeetingReactions                      : True
VideoFiltersMode                           : BlurOnly
MediaBitRateKb                             : 50000
AllowNDIStreaming                          : False
AllowEngagementReport                      : Disabled
Copilot                                    : EnabledWithTranscript
ExplicitRecordingConsent                   : Enabled
`
