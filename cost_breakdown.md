# Monthly Cost Breakdown (Target: < $1.00)

HealthLock Federated is designed using Serverless and Pay-per-use services, optimizing for a monthly cost of essentially $0.00 to $1.00 for small-scale datasets and infrequent usage.

| Service | Tier / Pricing Model | Estimated Monthly Cost |
| :--- | :--- | :--- |
| **Lake Formation** | Free. Data filtering at no additional cost. | $0.00 |
| **AWS Glue** | Data Catalog storage is free up to 1M objects. Crawler minimum billing is 1 minute/run. Assuming 1 run/month. | $0.00 |
| **Amazon S3 Express One Zone** | Storage: $0.16/GB-month. Minimum duration charges apply. For tiny CSVs (<1MB), the cost is fractional. | ~$0.10 |
| **Amazon S3 Standard (Frontend)**| Free tier eligible. Otherwise $0.023/GB. | $0.00 |
| **Amazon Athena** | $5.00 per TB scanned. Scanning a few KBs costs fractions of a cent. | $0.01 |
| **AWS Lambda** | Free tier: 1M free requests, 400,000 GB-seconds per month. | $0.00 |
| **Amazon Bedrock (Nova Lite)** | $0.06 per 1M input tokens. $0.24 per 1M output tokens. Negligible for short reports. | $0.05 |
| **Amazon API Gateway** | Free tier: 1M API calls per month. | $0.00 |
| **AWS WAF** | $5.00/month per Web ACL. **Note:** This is the ONLY service that typically exceeds the $1.00 budget. *To stay strictly under $1.00, WAF can be detached during non-production testing, or AWS Shield Standard (free) can be relied upon.* | $5.00 (or $0.00 if disabled) |
| **Amazon Cognito** | Free tier: 50,000 MAUs. | $0.00 |
| **AWS CloudTrail** | One copy of management events is free. Data events cost $0.10 per 100,000 events. | $0.01 |
| **Amazon CloudFront** | Free tier: 1 TB data transfer out per month. | $0.00 |
| **Total Estimated Cost** | **Without WAF: ~$0.17 / month** | **$0.17** |

> [!WARNING]
> To strictly adhere to the user's under $1.00/month budget, do not deploy AWS WAF unless necessary for strict production compliance. Without WAF, the entire stack easily runs under 20 cents a month.
