/**
 * AWS starter templates 1–5 (claude/decision-studio-multi-notation.md). Official AWS Architecture Icons, each
 * labelled with its product name; group frames in AWS's group colours. Fictional names (Contoso, Fabrikam) and
 * RFC 1918 address ranges only.
 */
import { diagram, type StudioTemplate } from './build'

const I = (type: string, technology: string, name: string, at: [number, number]) => ({ type, technology, name, at })
const G = (type: string, name: string, at: [number, number, number, number]) => ({ type, name, at, container: true })

export const AWS_TEMPLATES: StudioTemplate[] = [
  {
    id: 'aws-three-tier', notation: 'aws', name: 'Three-tier web app', level: 'starter',
    description: 'A load balancer in public subnets, web servers in an Auto Scaling group and a Multi-AZ database.',
    tags: ['web', 'ec2', 'rds', 'vpc'],
    build: () => diagram('aws', 'Contoso shop: three-tier web app', {
      users: I('res-users', 'Users', 'Customers', [440, 0]),
      dns: I('amazon-route-53', 'Amazon Route 53', 'Amazon Route 53', [120, 0]),
      cloud: G('group-aws-cloud', 'AWS Cloud', [40, 140, 920, 720]),
      region: G('group-region', 'Region', [60, 180, 880, 660]),
      vpc: G('group-virtual-private-cloud-vpc', 'VPC 10.0.0.0/16', [80, 220, 840, 600]),
      pub: G('group-public-subnet', 'Public subnets', [100, 260, 800, 140]),
      alb: I('res-elastic-load-balancing-application-load-balancer', 'Application Load Balancer', 'Application Load Balancer', [440, 290]),
      app: G('group-private-subnet', 'Private subnets: web', [100, 420, 800, 200]),
      asg: G('group-auto-scaling-group', 'Auto Scaling group', [260, 450, 480, 150]),
      web1: I('amazon-ec2', 'Amazon EC2', 'Web server (zone A)', [320, 485]),
      web2: I('amazon-ec2', 'Amazon EC2', 'Web server (zone B)', [560, 485]),
      data: G('group-private-subnet', 'Private subnets: data', [100, 640, 800, 160]),
      db1: I('amazon-rds', 'Amazon RDS', 'Orders database (primary)', [320, 670]),
      db2: I('amazon-rds', 'Amazon RDS', 'Orders database (standby)', [560, 670]),
    }, [
      ['users', 'dns', 'rel', 'Looks up shop.contoso.example'],
      ['users', 'alb', 'rel', 'HTTPS'],
      ['alb', 'web1'], ['alb', 'web2'],
      ['web1', 'db1', 'rel', 'SQL'], ['web2', 'db1'],
      ['db1', 'db2', 'rel', 'Synchronous replication'],
    ]),
  },
  {
    id: 'aws-static-website', notation: 'aws', name: 'Static website', level: 'starter',
    description: 'A static site in S3 served worldwide by CloudFront, with DNS in Route 53 and a certificate from ACM.',
    tags: ['web', 's3', 'cloudfront', 'dns'],
    build: () => diagram('aws', 'Fabrikam brochure site: static website', {
      users: I('res-users', 'Users', 'Visitors', [0, 200]),
      cloud: G('group-aws-cloud', 'AWS Cloud', [200, 40, 780, 440]),
      dns: I('amazon-route-53', 'Amazon Route 53', 'www.fabrikam.example', [260, 100]),
      acm: I('aws-certificate-manager', 'AWS Certificate Manager', 'TLS certificate', [260, 320]),
      cdn: I('amazon-cloudfront', 'Amazon CloudFront', 'Amazon CloudFront', [500, 210]),
      region: G('group-region', 'Region', [720, 160, 220, 200]),
      s3: I('amazon-simple-storage-service', 'Amazon S3', 'Site files bucket', [770, 210]),
    }, [
      ['users', 'dns', 'rel', 'DNS lookup'],
      ['users', 'cdn', 'rel', 'HTTPS'],
      ['acm', 'cdn', 'rel', 'Certificate'],
      ['cdn', 's3', 'rel', 'Origin access control'],
    ]),
  },
  {
    id: 'aws-serverless-api', notation: 'aws', name: 'Serverless API', level: 'starter',
    description: 'API Gateway in front of Lambda functions and a DynamoDB table, with Cognito sign-in and CloudWatch logs.',
    tags: ['serverless', 'api', 'lambda', 'dynamodb'],
    build: () => diagram('aws', 'Contoso bookings: serverless API', {
      client: I('res-mobile-client', 'Mobile client', 'Bookings app', [0, 260]),
      cloud: G('group-aws-cloud', 'AWS Cloud', [180, 60, 900, 440]),
      region: G('group-region', 'Region', [200, 100, 860, 380]),
      cognito: I('amazon-cognito', 'Amazon Cognito', 'User pool', [260, 140]),
      api: I('amazon-api-gateway', 'Amazon API Gateway', 'Bookings API', [260, 330]),
      fn: I('aws-lambda', 'AWS Lambda', 'Bookings functions', [540, 330]),
      table: I('amazon-dynamodb', 'Amazon DynamoDB', 'Bookings table', [820, 330]),
      logs: I('amazon-cloudwatch', 'Amazon CloudWatch', 'Logs and metrics', [540, 140]),
    }, [
      ['client', 'cognito', 'rel', 'Sign in'],
      ['client', 'api', 'rel', 'HTTPS + token'],
      ['api', 'cognito', 'rel', 'Validate token'],
      ['api', 'fn', 'rel', 'Invoke'],
      ['fn', 'table', 'rel', 'Read and write'],
      ['fn', 'logs', 'rel', 'Logs'],
    ]),
  },
  {
    id: 'aws-ecs-fargate', notation: 'aws', name: 'Containers on ECS with Fargate', level: 'intermediate',
    description: 'A load balancer in front of an ECS service on Fargate in private subnets, with images from ECR and secrets from Secrets Manager.',
    tags: ['containers', 'ecs', 'fargate', 'vpc'],
    build: () => diagram('aws', 'Fabrikam orders: ECS on Fargate', {
      users: I('res-users', 'Users', 'Customers', [300, 0]),
      cloud: G('group-aws-cloud', 'AWS Cloud', [40, 140, 1020, 640]),
      region: G('group-region', 'Region', [60, 180, 980, 580]),
      vpc: G('group-virtual-private-cloud-vpc', 'VPC 10.20.0.0/16', [80, 220, 680, 520]),
      pub: G('group-public-subnet', 'Public subnets', [100, 260, 640, 140]),
      alb: I('res-elastic-load-balancing-application-load-balancer', 'Application Load Balancer', 'Application Load Balancer', [180, 290]),
      nat: I('res-amazon-vpc-nat-gateway', 'NAT gateway', 'NAT gateway', [500, 290]),
      priv: G('group-private-subnet', 'Private subnets', [100, 420, 640, 300]),
      cluster: G('group-generic', 'Amazon ECS cluster', [130, 460, 580, 230]),
      svc: I('amazon-elastic-container-service', 'Amazon ECS', 'Orders service', [180, 510]),
      task1: I('aws-fargate', 'AWS Fargate', 'Orders task (zone A)', [380, 510]),
      task2: I('aws-fargate', 'AWS Fargate', 'Orders task (zone B)', [560, 510]),
      ecr: I('amazon-elastic-container-registry', 'Amazon ECR', 'Container images', [860, 260]),
      secrets: I('aws-secrets-manager', 'AWS Secrets Manager', 'Database password', [860, 420]),
      logs: I('amazon-cloudwatch', 'Amazon CloudWatch', 'Container logs', [860, 580]),
    }, [
      ['users', 'alb', 'rel', 'HTTPS'],
      ['alb', 'task1'], ['alb', 'task2'],
      ['svc', 'task1', 'rel', 'Runs'],
      ['task2', 'nat', 'rel', 'Outbound'],
      ['ecr', 'task2', 'rel', 'Pull image'],
      ['secrets', 'task2', 'rel', 'Secrets'],
      ['task2', 'logs', 'rel', 'Logs'],
    ]),
  },
  {
    id: 'aws-eks', notation: 'aws', name: 'Kubernetes on EKS', level: 'intermediate',
    description: 'An EKS cluster with a managed node group across two zones, a load balancer for ingress and images from ECR.',
    tags: ['containers', 'kubernetes', 'eks', 'vpc'],
    build: () => diagram('aws', 'Contoso platform: Kubernetes on EKS', {
      users: I('res-users', 'Users', 'Customers', [300, 0]),
      admins: I('res-user', 'User', 'Platform team', [860, 0]),
      cloud: G('group-aws-cloud', 'AWS Cloud', [40, 140, 1020, 620]),
      region: G('group-region', 'Region', [60, 180, 980, 560]),
      vpc: G('group-virtual-private-cloud-vpc', 'VPC 10.30.0.0/16', [80, 220, 680, 500]),
      pub: G('group-public-subnet', 'Public subnets', [100, 260, 640, 140]),
      alb: I('res-elastic-load-balancing-application-load-balancer', 'Application Load Balancer', 'Ingress load balancer', [300, 290]),
      priv: G('group-private-subnet', 'Private subnets', [100, 420, 640, 280]),
      nodes: G('group-auto-scaling-group', 'Managed node group', [160, 460, 520, 200]),
      node1: I('amazon-ec2', 'Amazon EC2', 'Worker node (zone A)', [220, 520]),
      node2: I('amazon-ec2', 'Amazon EC2', 'Worker node (zone B)', [480, 520]),
      eks: I('amazon-elastic-kubernetes-service', 'Amazon EKS', 'Cluster control plane', [860, 300]),
      ecr: I('amazon-elastic-container-registry', 'Amazon ECR', 'Container images', [860, 520]),
    }, [
      ['users', 'alb', 'rel', 'HTTPS'],
      ['alb', 'node1'], ['alb', 'node2'],
      ['admins', 'eks', 'rel', 'kubectl'],
      ['eks', 'node2', 'rel', 'Manages'],
      ['ecr', 'node2', 'rel', 'Pull image'],
    ]),
  },
]
