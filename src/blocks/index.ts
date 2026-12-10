import type { Block } from 'payload'

export const CodeBlock: Block = {
  slug: 'code',
  labels: { singular: 'Code', plural: 'Code' },
  fields: [
    {
      name: 'language',
      type: 'select',
      defaultValue: 'powershell',
      options: ['powershell', 'bash', 'json', 'yaml', 'typescript', 'python', 'sql', 'hcl', 'text'].map((v) => ({
        label: v,
        value: v,
      })),
    },
    { name: 'filename', type: 'text', admin: { description: 'Optional caption, e.g. "Get-MailboxPermission.ps1"' } },
    { name: 'code', type: 'code', required: true },
  ],
}

export const CalloutBlock: Block = {
  slug: 'callout',
  labels: { singular: 'Callout', plural: 'Callouts' },
  fields: [
    {
      name: 'tone',
      type: 'select',
      defaultValue: 'info',
      options: [
        { label: 'Info', value: 'info' },
        { label: 'Tip', value: 'tip' },
        { label: 'Warning', value: 'warning' },
        { label: 'From the field (experience)', value: 'field' },
      ],
    },
    { name: 'title', type: 'text' },
    { name: 'body', type: 'textarea', required: true },
  ],
}

export const AdBreakBlock: Block = {
  slug: 'adBreak',
  labels: { singular: 'Ad break', plural: 'Ad breaks' },
  admin: {
    // shown as a small marker in the editor
  },
  fields: [
    {
      name: 'note',
      type: 'text',
      admin: {
        description:
          'Places the "In-article" ad slot here. Whatever is scheduled for that slot in Monetisation → Ad placements will show.',
      },
    },
  ],
}

export const WalkthroughStepBlock: Block = {
  slug: 'walkthroughStep',
  labels: { singular: 'Walkthrough step', plural: 'Walkthrough steps' },
  fields: [
    { name: 'walkthrough', type: 'text', required: true, admin: { description: 'The walkthrough slug, e.g. "tls-13-handshake".' } },
    { name: 'step', type: 'number', required: true, min: 1, defaultValue: 1, admin: { description: 'Which step to show (1 is the first).' } },
    { name: 'note', type: 'text', admin: { description: 'Optional caption. Leave empty to use the step’s own caption.' } },
  ],
}

export const contentBlocks = [CodeBlock, CalloutBlock, AdBreakBlock, WalkthroughStepBlock]
