# Security policy

Clearcutt processes selected images in the visitor's browser. Its account, membership, payment, review and security-report APIs are separate services and must be treated as sensitive.

## Reporting a vulnerability

Please do not publish suspected vulnerabilities, exploit details, credentials, personal data, payment information or customer records in a public issue or pull request.

Use GitHub's **Report a vulnerability** option on this repository to send a private vulnerability report when that feature is available. If private vulnerability reporting is not enabled, contact the repository maintainer privately through the maintainer's GitHub profile and ask for a secure reporting channel before sending technical details.

Include the affected component, impact, a minimal reproduction, and any suggested mitigation. Do not include real user images, live tokens, API keys, passwords, recovery codes, or payment credentials. Redact request IDs and account identifiers unless the maintainer specifically asks for them through a secure channel.

## Response and disclosure

Reports will be triaged based on impact and reproducibility. Please allow the maintainer a reasonable opportunity to investigate and release a fix before public disclosure. A report does not authorize access to other people's accounts, production data, or infrastructure.

## Scope and known boundaries

- Image decoding and background removal are performed in the browser; do not upload private photos as proof.
- Firebase identity, Cloudflare Worker/D1, Razorpay, GitHub Actions and hosting configuration are in scope.
- A successful repository test suite is not a penetration test and does not prove that production infrastructure is correctly configured.
