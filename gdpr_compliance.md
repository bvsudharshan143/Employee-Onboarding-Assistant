# GDPR Compliance Mapping

HealthLock Federated complies with the General Data Protection Regulation (GDPR) for handling European citizen health data.

| GDPR Article | Principle | System Implementation |
| :--- | :--- | :--- |
| **Article 5(1)(c)** | Data Minimization | Athena federated view strictly aggregates data using `GROUP BY` and `AVG()`. Zero individual patient records are ever returned to the end-user. |
| **Article 25** | Data Protection by Design and by Default | PHI blocking is handled at the infrastructure layer via AWS Lake Formation. It cannot be bypassed by a developer modifying the application codebase (Lambda). |
| **Article 32** | Security of Processing | Implemented via TLS 1.3 in transit, AES-256 at rest, API Gateway WAF (Rate limiting, SQLi blocking), and mandatory Cognito MFA. |
| **Article 17** | Right to Erasure (Right to be Forgotten) | Because the architecture relies on Zero-Copy federation, deleting the raw patient record in the source bucket (`healthlock-hospital-a`) immediately drops it from all future analytical queries. No duplicate databases exist. |
| **Article 30** | Records of Processing Activities | AWS CloudTrail maintains an immutable, KMS-encrypted log of exactly which user (via Cognito identity) accessed which dataset at what time. |
| **Article 5(1)(f)** | Integrity and Confidentiality | Output JSON payloads are explicitly tagged and validated to contain `phi_in_output: "NONE"` before being sent to the LLM (Bedrock) or the client. |
