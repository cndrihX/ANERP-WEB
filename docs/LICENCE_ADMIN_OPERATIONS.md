# Licence administration and first-boot controls

## One company, one licence

A company receives one company-wide subscription bound to one ANERP OVA installation. Its registered operating locations are covered by that subscription. Do not issue a second licence merely because the company buys another term.

## Separate operations

- **Issue new licence** creates the first licence record and activation key. A second issue request for an already-licensed company is rejected with HTTP 409.
- **Renew subscription** adds the selected three-, six- or twelve-month term to the later of the current expiry or the current time. Renewal is a separate, audited operation.
- **Correct original term** changes the selected plan and recalculates the expiry from the original licence start date. It does not add time and does not silently clear a suspended or revoked status.
- **Undo last term change** is available only for the latest renewal/correction while the current plan, status and expiry still match the event's recorded result. It restores the immediately previous plan, status and expiry. It never deletes audit history.
- Every renewal, correction and rollback requires a reason of at least ten characters and a unique idempotency key. Retries with the same key do not apply the operation twice.

Suspended and revoked licences cannot be renewed directly. Review the status first. A suspended licence may be corrected and then explicitly reactivated after review; a revoked licence requires a separately authorised replacement decision. Do not treat the UI's Renew action as evidence that payment was received.

## QA record currently retained

The staging QA company has one licence record. Its recorded history is an annual issue followed by a quarterly renewal, leaving the expiry at 15 March 2028. No OVA installation activation or legal acceptance was recorded at the last verification. The record is deliberately preserved as a historical QA scenario; do not modify it merely to test rollback.

## First OVA activation

The authorised installer or company representative must be acting on the company's instructions. The current activation command is:

~~~bash
php artisan anerp:license-activate
~~~

Before activation:
1. Confirm the licence is the intended company and subscription term.
2. Confirm the issuer URL, staging key ID and trusted public key belong to the staging environment.
3. Connect the OVA to the internet and retrieve the current EULA, Service Terms and Privacy Policy.
4. The authorised contact reads and accepts each current document. Automatic acceptance is restricted to automated tests only.
5. Enter the company activation key and record the authorised contact name. The issuer records the accepted document versions and binds the key to the installation fingerprint.
6. Run the licence status/online validation check before continuing with appliance setup.

The activation command validates and stores a signed entitlement; it is not permission to skip the remaining installation checks. Do not run OVA database migrations or start ERP services until the authorised activation has succeeded and the approved installation checklist is complete.

## Remaining rollout gates

- Preview build and licensing route verification.
- Controlled QA activation with authorised legal acceptance and verification of the resulting license_activations and terms_acceptances records.
- ESXi import, boot, and recovery drill on the target Lenovo SR530 environment; confirm guest networking, storage, time sync and VM restart.
- Verified encrypted off-host backup plus restore test and recorded RPO/RTO.
- PNG PAYE, GST and Section 65A statutory review before customer payroll/tax use.
- EFTPOS and SMTP/SMS integration tests using customer/provider-approved credentials.
- Independent security test, final UAT, opening-balance reconciliation and customer handover.

Do not represent a first boot, licence activation, legal acceptance, external backup or statutory approval as completed until it has been observed and recorded.
