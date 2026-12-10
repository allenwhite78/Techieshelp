/** Copy for the two seeded launch articles, shared by the seed and update-seed-articles.ts. */
export const SEED_ARTICLE_COPY: Record<string, { inShort: string; meta: { title?: string; description: string }; extraFaqs?: { question: string; answer: string }[] }> = {
  'techies-help-is-back': {
    inShort:
      'Techies Help is back as a free toolkit for IT engineers, sysadmins and architects: browser-based tools for real jobs, each with a practitioner-written guide and answers to the questions people ask. Sponsorship and a little advertising keep it free, and sponsored content is always labelled.',
    meta: {
      description: 'Techies Help is back as free, browser-based tools for IT engineers, sysadmins and architects, with practical guides and clearly labelled sponsorship.',
    },
    extraFaqs: [
      {
        question: 'Do the tools upload what I type?',
        answer: 'Most tools run entirely in your browser, so what you type or paste stays on your device. Where a tool needs to look something up, such as a DNS check, its page says so.',
      },
    ],
  },
  'azure-aws-subnet-planning-reserved-ips': {
    inShort:
      'Azure and AWS both reserve five addresses in every subnet, so a /28 gives 11 usable addresses rather than 14, and Azure’s smallest subnet is a /29 while AWS’s is a /28. Size subnets for growth, because re-addressing one that’s in use usually means redeploying everything in it.',
    meta: {
      title: 'Azure and AWS Subnets: The 5 Reserved IPs | Techies Help',
      description: 'Azure and AWS reserve five IP addresses in every subnet, so a /28 gives 11 usable, not 14. How to size cloud subnets so you never have to rebuild them.',
    },
  },
}
