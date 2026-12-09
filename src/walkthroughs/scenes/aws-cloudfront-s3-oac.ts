import type { Scene } from '../types'

/**
 * No. 79 (handoff part 2 §3.3): Amazon CloudFront with an S3 origin and Origin Access Control. Block Public Access on
 * the bucket, HTTPS at the edge with an ACM certificate, cache misses signed with SigV4, a bucket policy that only
 * trusts this distribution, cache hits, direct S3 access denied, and AWS WAF. Official AWS Architecture Icons; the
 * site is fictional.
 */
const N = { w: 150, h: 104 }
export const awsCloudfrontS3Oac: Scene = {
  slug: 'aws-cloudfront-s3-oac',
  title: 'CloudFront and S3 with Origin Access Control',
  summary: 'How to serve a website from a private S3 bucket through Amazon CloudFront: Block Public Access, HTTPS at the edge, Origin Access Control signing requests, a bucket policy that trusts one distribution, and caching.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1200, h: 660 },
  groups: [
    { id: 'edge', kind: 'zone', label: 'CloudFront edge location', x: 250, y: 30, w: 330, h: 560 },
    { id: 'region', kind: 'aws:grp-region', label: 'eu-west-2', x: 760, y: 170, w: 400, h: 280 },
  ],
  nodes: [
    { id: 'user', kind: 'aws:users', label: 'Visitors', x: 30, y: 250, ...N },
    { id: 'acm', kind: 'aws:acm', label: 'www.contoso.com certificate', sublabel: 'us-east-1', x: 340, y: 60, w: 160, h: 120, hidden: true },
    { id: 'cf', kind: 'aws:cloudfront', label: 'Distribution', x: 340, y: 250, ...N },
    { id: 'waf', kind: 'aws:waf', label: 'Web ACL', x: 340, y: 450, ...N, hidden: true },
    { id: 's3', kind: 'aws:s3', label: 'contoso-site bucket', sublabel: 'Block Public Access on', x: 880, y: 250, w: 170, h: 110 },
  ],
  edges: [
    { id: 'u-cf', from: 'user', to: 'cf', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'cf-s3', from: 'cf', to: 's3', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'SigV4 signed', hidden: true },
    { id: 'acm-cf', from: 'acm', to: 'cf', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'waf-cf', from: 'waf', to: 'cf', kind: 'net:link', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'u-s3', from: 'user', to: 's3', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[105, 630], [965, 630]], text: 'direct S3 URL', hidden: true },
  ],
  steps: [
    {
      id: 'goal', title: 'A private bucket, served worldwide',
      caption: 'Contoso’s website files sit in an S3 bucket. The bucket should stay private, while visitors everywhere get fast HTTPS from Amazon CloudFront’s edge locations.',
      actions: [{ do: 'highlight', target: 's3', colour: 'violet' }],
    },
    {
      id: 'block', title: 'Block Public Access stays on',
      caption: 'S3 Block Public Access is on and the bucket has no public website endpoint. Nothing on the internet can read it directly; only CloudFront will be allowed in.',
      actions: [{ do: 'badge', target: 's3', text: 'Private', tone: 'ok', sticky: true }],
    },
    {
      id: 'https', title: 'HTTPS at the edge',
      caption: 'A visitor’s request reaches the nearest edge location. CloudFront presents a certificate for www.contoso.com from AWS Certificate Manager, which for CloudFront must be issued in us-east-1.',
      actions: [{ do: 'show', target: 'acm' }, { do: 'draw', edge: 'acm-cf', at: 300 }, { do: 'packet', edge: 'u-cf', label: 'GET /index.html', at: 600 }],
    },
    {
      id: 'miss', title: 'A cache miss goes to the origin',
      caption: 'The file isn’t cached at this edge yet. With Origin Access Control, CloudFront signs its request to S3 with AWS Signature Version 4, as the CloudFront service on behalf of this distribution.',
      actions: [{ do: 'badge', target: 'cf', text: 'Cache miss', tone: 'warn' }, { do: 'draw', edge: 'cf-s3', at: 400 }, { do: 'packet', edge: 'cf-s3', label: 'signed GET', colour: 'violet', at: 700 }],
    },
    {
      id: 'policy', title: 'The bucket trusts one distribution',
      caption: 'The bucket policy allows s3:GetObject for the service principal cloudfront.amazonaws.com, only when the request’s AWS:SourceArn is this distribution. Another CloudFront distribution can’t read it.',
      actions: [{ do: 'highlight', target: 's3', colour: 'lime', pulse: true }, { do: 'badge', target: 's3', text: 'SourceArn matches', tone: 'ok', at: 700 }, { do: 'packet', edge: 'cf-s3', label: 'index.html', reverse: true, colour: 'lime', at: 1200 }],
    },
    {
      id: 'hit', title: 'The next visitor gets a cache hit',
      caption: 'CloudFront keeps the file at the edge for as long as its cache policy and the file’s headers allow. Later visitors nearby get it straight from the edge. After a release, an invalidation clears old copies.',
      actions: [{ do: 'packet', edge: 'u-cf', label: 'GET', at: 0 }, { do: 'badge', target: 'cf', text: 'Cache hit', tone: 'ok', at: 700 }, { do: 'packet', edge: 'u-cf', label: 'from edge', reverse: true, colour: 'lime', at: 1100 }],
    },
    {
      id: 'direct', title: 'Going around CloudFront fails',
      caption: 'Someone tries the bucket’s own S3 URL. The request isn’t signed by this distribution and the bucket isn’t public, so S3 returns 403 Access Denied.',
      actions: [{ do: 'draw', edge: 'u-s3' }, { do: 'packet', edge: 'u-s3', label: 'GET', colour: 'rose', at: 300 }, { do: 'badge', target: 's3', text: '403 Access Denied', tone: 'fail', at: 1500 }],
    },
    {
      id: 'waf', title: 'Protect the edge',
      caption: 'An AWS WAF web ACL on the distribution filters bad requests before they reach the cache or the origin. OAC replaces the older origin access identity (OAI) and also supports buckets encrypted with SSE-KMS.',
      actions: [{ do: 'show', target: 'waf' }, { do: 'draw', edge: 'waf-cf', at: 300 }, { do: 'highlight', target: 'waf', colour: 'cyan', at: 600 }],
    },
  ],
  transcript: 'Amazon CloudFront with an Amazon S3 origin and Origin Access Control as documented by AWS: S3 Block Public Access, ACM certificates in us-east-1 for CloudFront, SigV4-signed origin requests, a bucket policy for the cloudfront.amazonaws.com service principal with an AWS:SourceArn condition, caching and invalidations, AWS WAF, and OAC in place of the legacy OAI. Explained in our own words with official AWS Architecture Icons; Contoso is fictional.',
  related: { tools: ['security-header-builder', 'ssl-certificate-csr-toolkit', 'egress-cost-estimator'], articles: ['http-status-codes-troubleshooting-502-504', 'cloud-egress-costs-aws-azure'], walkthroughs: ['what-happens-when-you-type-a-url', 'aws-route53-routing-policies', 'ddos-mitigation-layers'] },
}
