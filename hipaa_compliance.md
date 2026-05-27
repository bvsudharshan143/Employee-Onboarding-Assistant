# HIPAA Compliance Mapping

HealthLock Federated maps directly to the strict requirements of the HIPAA Security Rule.

| HIPAA Regulation | Description | AWS Implementation |
| :--- | :--- | :--- |
| **§164.514(b)** | Safe Harbor De-identification (Removal of 18 identifiers) | AWS Lake Formation column-level Data Filters explicitly block `patient_id` and all PII columns. The data never reaches Lambda or Bedrock. |
| **§164.312(e)(1)** | Transmission Security (Encryption in Transit) | TLS 1.3 enforced via Amazon CloudFront viewer protocols. S3 bucket policy denies all non-HTTPS (`aws:SecureTransport: false`) requests. |
| **§164.312(a)(2)(iv)** | Encryption and Decryption (At Rest) | Amazon S3 Express One Zone uses AES-256 server-side encryption by default. Output buckets and CloudTrail logs are KMS-encrypted. |
| **§164.312(b)** | Audit Controls | AWS CloudTrail captures all S3 data events, API Gateway invocations, and Lake Formation access denials. |
| **§164.312(d)** | Person or Entity Authentication | Amazon Cognito enforces mandatory TOTP-based Multi-Factor Authentication (MFA) before granting API access. |
| **§164.312(a)(2)(iii)** | Automatic Logoff | The Frontend implements a strict 10-minute inactivity timer with a 60-second warning modal, automatically purging JWT tokens upon expiration. |
| **§164.312(a)(1)** | Access Control (Least Privilege) | IAM Roles (`HealthLockLambdaRole`) are scoped to exact ARNs. Cognito User Groups (`Admin`, `Researcher`) restrict UI access. |
