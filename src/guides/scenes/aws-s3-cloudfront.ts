import type { Scene } from '../../walkthroughs/types'

/** G3 core: a static site on a private S3 bucket behind CloudFront with Origin Access Control and a custom domain. AWS icons. */
const N = { w: 170, h: 104 }
export const awsS3CloudfrontScene: Scene = {
  slug: 'guide-aws-s3-cloudfront',
  title: 'A private S3 bucket behind CloudFront',
  summary: 'Visitors reach the site over HTTPS through CloudFront, which signs its requests to a private S3 bucket with Origin Access Control. The bucket policy only accepts that distribution, so direct requests to the bucket are refused.',
  category: 'cloud-infrastructure',
  notation: 'aws',
  canvas: { w: 1150, h: 470 },
  groups: [{ id: 'region', kind: 'aws:grp-region', label: '{{region}}', x: 790, y: 30, w: 330, h: 410 }],
  nodes: [
    { id: 'visitor', kind: 'aws:users', label: 'Visitors', x: 30, y: 60, ...N },
    { id: 'dns', kind: 'aws:route53', label: 'DNS', sublabel: '{{domain}} → CloudFront', x: 30, y: 300, ...N, hidden: true },
    { id: 'cloudfront', kind: 'aws:cloudfront', label: 'CloudFront', sublabel: 'HTTPS, index.html', x: 330, y: 60, ...N, hidden: true },
    { id: 'acm', kind: 'aws:acm', label: 'Certificate', sublabel: 'ACM, us-east-1', x: 580, y: 300, ...N, hidden: true },
    { id: 'oac', kind: 'aws:permissions', label: 'Origin Access Control', sublabel: 'signs every request', x: 580, y: 60, w: 180, h: 104, hidden: true },
    { id: 's3', kind: 'aws:s3', label: '{{bucket}}', sublabel: 'private, no website hosting', x: 870, y: 60, ...N },
  ],
  edges: [
    { id: 'v-cf', from: 'visitor', to: 'cloudfront', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'HTTPS', hidden: true },
    { id: 'cf-oac', from: 'cloudfront', to: 'oac', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'oac-s3', from: 'oac', to: 's3', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'SigV4', hidden: true },
    { id: 'v-s3', from: 'visitor', to: 's3', kind: 'net:flow', fromSide: 'top', toSide: 'top', route: [[115, 20], [955, 20]], text: 'direct: 403', hidden: true },
    { id: 'dns-cf', from: 'dns', to: 'cloudfront', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', hidden: true },
  ],
  steps: [
    { id: 'bucket', title: 'A private bucket', caption: 'The site files sit in an S3 bucket with Block Public Access on and website hosting off. Nothing on the internet can read it yet.', actions: [{ do: 'badge', target: 's3', text: 'Public: blocked', tone: 'ok', sticky: true }] },
    { id: 'cf', title: 'CloudFront in front', caption: 'A CloudFront distribution serves the site over HTTPS from edge locations, redirecting HTTP and returning index.html for the bare domain.', actions: [{ do: 'show', target: ['cloudfront', 'v-cf'] }, { do: 'packet', edge: 'v-cf', label: 'GET /', at: 500 }] },
    { id: 'oac', title: 'Signed requests to S3', caption: 'Origin Access Control signs each request CloudFront makes to the bucket, and the bucket policy accepts only this distribution.', actions: [{ do: 'show', target: ['oac', 'cf-oac', 'oac-s3'] }, { do: 'packet', edge: 'oac-s3', label: 'signed', colour: 'lime', at: 500 }] },
    { id: 'direct', title: 'Direct access refused', caption: 'Someone who finds the bucket’s own address gets 403 Forbidden: only CloudFront can read it.', actions: [{ do: 'show', target: 'v-s3' }, { do: 'packet', edge: 'v-s3', label: 'GET', colour: 'rose', at: 300 }] },
    { id: 'domain', title: 'Your own domain', caption: 'An ACM certificate from us-east-1 covers {{domain}}, and a DNS record points the domain at the distribution.', actions: [{ do: 'hide', target: 'v-s3' }, { do: 'show', target: ['acm', 'dns', 'dns-cf'] }] },
  ],
  related: {},
}
