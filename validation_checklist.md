# HealthLock Federated - End-to-End Validation Checklist

Run through these 10 tests to validate compliance and functionality before production release.

## 1. Zero-PHI Output Guarantee
- [ ] Run `POST /analyze` via Postman or the frontend.
- [ ] Verify the JSON response contains `phi_in_output: "NONE"`.
- [ ] Inspect the `data` array in the JSON response to ensure absolutely no patient names, IDs, SSNs, or other identifiers are present.

## 2. Infrastructure-Layer Blocking (Lake Formation)
- [ ] In the Athena console, temporarily assume the `HealthLockLambdaRole`.
- [ ] Attempt to run `SELECT patient_id FROM healthlock_db.hospital_a;`.
- [ ] **Expected Result:** Query fails with an access denied or column not found error due to Lake Formation data filters.

## 3. Bedrock Clinical Report Generation
- [ ] Run `POST /analyze`.
- [ ] Verify the `clinical_report` field in the JSON contains a well-structured, 3-paragraph summary referencing the specific medications and treatments from the CSVs.

## 4. WAF Rate Limiting
- [ ] Use a script or Apache JMeter to send 105 requests to `POST /analyze` within a 1-minute window.
- [ ] **Expected Result:** Requests 1-100 succeed. Requests 101-105 fail with HTTP 429 Too Many Requests.

## 5. CloudFront HTTPS Enforcement
- [ ] Attempt to access the frontend application using `http://[cloudfront-id].cloudfront.net`.
- [ ] **Expected Result:** The browser automatically redirects to `https://`.

## 6. S3 Bucket Public Access Block
- [ ] In an Incognito window without AWS credentials, attempt to directly curl the URL of `patient_data.csv` in the Hospital A bucket.
- [ ] **Expected Result:** HTTP 403 Access Denied.

## 7. Cognito TOTP MFA
- [ ] Sign up a new user via the Cognito hosted UI or frontend.
- [ ] Attempt to log in.
- [ ] **Expected Result:** You are forced to scan a QR code with an Authenticator app (like Google Authenticator) and enter a 6-digit code before receiving JWT tokens.

## 8. Role-Based Dashboard Logic
- [ ] Log in with a user assigned to the `Researcher` Cognito group.
- [ ] Attempt to navigate to the Admin configuration panels in the UI.
- [ ] **Expected Result:** The UI blocks access and hides administrative elements.

## 9. Session Inactivity Timeout
- [ ] Log in to the frontend application. Let the mouse sit perfectly still for exactly 9 minutes.
- [ ] **Expected Result:** At exactly 9 minutes, a 60-second countdown modal appears. At 10 minutes, the session is cleared, and you are redirected to the login screen.

## 10. Audit Log (CloudTrail) Verification
- [ ] Run an analysis via the UI.
- [ ] Wait 5-10 minutes, then check AWS CloudTrail.
- [ ] **Expected Result:** The trail contains an `GetObject` event for `hospital_a`, `hospital_b`, and `PutObject` for `healthlock-output`. The events are KMS-encrypted.
