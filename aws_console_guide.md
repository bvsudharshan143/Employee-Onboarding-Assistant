# AWS Console Guide: HealthLock Federated Deployment

This guide walks you through deploying the HealthLock Federated architecture using the AWS Management Console on Windows.

## Phase 1: Foundation (S3 & Glue)
**Step 1: Create S3 Express One Zone Buckets**
1. Navigate to **S3** > **Create bucket**.
2. Select **Directory - new (Express One Zone)**.
3. Create three buckets (suffix MUST be `--x-s3`):
   - `healthlock-hospital-a--use1-az1--x-s3`
   - `healthlock-hospital-b--use1-az1--x-s3`
   - `healthlock-output--use1-az1--x-s3`
4. Ensure **Block all public access** is ON. Upload `patient_data.csv` to bucket A and `pharmacy_data.csv` to bucket B.

**Step 2: Create AWS Glue Database**
1. Navigate to **AWS Glue** > **Data Catalog** > **Databases**.
2. Click **Add database**, name it `healthlock_db`, and click **Create database**.

**Step 3: Configure Glue Crawlers**
1. Navigate to **Crawlers** > **Create crawler**.
2. Name it `healthlock-crawler-a`.
3. Add data source: S3 bucket `healthlock-hospital-a--use1-az1--x-s3`.
4. Create new IAM role: `AWSGlueServiceRole-healthlock`.
5. Target database: `healthlock_db`. Run the crawler. Repeat for `healthlock-crawler-b`.

## Phase 2: Privacy (Lake Formation)
**Step 4: Lake Formation Admin Setup**
1. Navigate to **Lake Formation**.
2. Under **Permissions** > **Administrative roles and tasks**, add your IAM user as an administrator.

**Step 5: Register S3 Locations**
1. Navigate to **Register and ingest** > **Data lake locations**.
2. Register the Hospital A and Hospital B Express One Zone buckets.

**Step 6: Configure Column-Level PHI Filters**
1. Go to **Data Catalog** > **Data filters** > **Create new filter**.
2. Select `healthlock_db` and table `hospital_a`. 
3. Choose **Column-level access** -> **Include columns**: select `treatment` and `recovery_days` (excluding `patient_id` and all other PHI).
4. Create another filter for `hospital_b`, including only `medication` and `side_effects_reported`.

**Step 7: Grant Permissions**
1. Go to **Data lake permissions** > **Grant**.
2. Select the Lambda execution role (created later in Step 10) or your user for testing.
3. Select the Data Filters created in Step 6 to ensure the role can only see the allowed columns.

## Phase 3: SQL (Athena)
**Step 8: Athena Output Configuration**
1. Navigate to **Athena** > **Query editor** > **Settings** > **Manage**.
2. Set the Query result location to `s3://healthlock-output--use1-az1--x-s3/athena-results/`.

**Step 9: Create Federated View & Test**
1. In the Query editor, run the SQL from `queries/safe_federated_view.sql`.
2. Run `SELECT * FROM safe_federated_view LIMIT 10;`. Verify absolutely zero PHI columns are returned.

## Phase 4: Backend (Lambda, API Gateway, Bedrock)
**Step 10: Enable Bedrock Access & Create IAM Role**
1. Navigate to **Amazon Bedrock** > **Model access**. Enable `Amazon Nova Lite`.
2. Navigate to **IAM** > **Roles** > **Create role**. Select Lambda. Name it `HealthLockLambdaRole`.
3. Attach the custom inline policy from `config/lambda_role_policy.json`.

**Step 11: Deploy Lambda Function**
1. Navigate to **Lambda** > **Create function**.
2. Name: `healthlock-pipeline`, Runtime: `Python 3.12`, Execution role: `HealthLockLambdaRole`.
3. Set Timeout to 5 minutes.
4. Copy the code from `backend/lambda_function.py` and deploy.

**Step 12: Setup API Gateway & WAF**
1. Navigate to **API Gateway** > **Create API** > **HTTP API**.
2. Add Integrations: select the `healthlock-pipeline` Lambda.
3. Add Routes: `POST /analyze` and `GET /health` pointing to the integration.
4. Navigate to **WAF** > Create Web ACL. Add managed rules: SQLi, Common Rule Set, and Rate limit (100 req / 5 min). Attach to the API.

## Phase 5: Security (Cognito & CloudTrail)
**Step 13: Configure Amazon Cognito**
1. Navigate to **Cognito** > **Create user pool**.
2. Select Email sign-in. Set **MFA** to **Required** (Authenticator app - TOTP).
3. Do NOT generate a client secret for the App Client.
4. Create two Groups: `Admin` and `Researcher`.

**Step 14: Enable Audit Logging**
1. Navigate to **CloudTrail** > **Create trail**.
2. Enable data events for S3 (all Express One Zone buckets).
3. Ensure KMS encryption is enabled for the trail logs.

## Phase 6: Frontend Deployment
**Step 15: S3 Static Host & CloudFront**
1. Create a standard S3 bucket `healthlock-frontend-bucket`.
2. Upload the frontend files (`index.html`, `script.js`, etc.).
3. Navigate to **CloudFront** > **Create Distribution**.
4. Set Origin Domain to the frontend S3 bucket.
5. Under Origin Access, choose **Origin access control settings (recommended)** and create an OAC.
6. Set Viewer Protocol Policy to **Redirect HTTP to HTTPS**.
7. Update the S3 bucket policy with the provided `config/s3_frontend_policy.json` (replacing with your distribution ID).
8. Finally, go to **AWS Budgets** and set a Zero Spend or $5.00 monthly cost alert.
