-- Publish the approved company-wide licensing terms.
-- Historical versions remain stored for existing acceptance records.
UPDATE public.terms_documents
   SET published = FALSE
 WHERE code IN ('ova-eula', 'service-terms')
   AND version <> '2026-12-15'
   AND published = TRUE;

INSERT INTO public.terms_documents (code, version, title, body, published, published_at)
VALUES
(
  'ova-eula',
  '2026-12-15',
  'ANERP OVA End User Licence Agreement',
  $terms$The ANERP OVA licence is issued to one named company and one registered on-premises OVA installation. One company-wide subscription covers all operating branches recorded for that company in the ANERP licensing record. Branches are ERP operating units and are not separate licensing units. The licence is time limited to the purchased quarterly, half-year or annual plan and may not be copied, resold, shared with another company or moved to another installation without written approval. The appliance must contact the ANERP licensing service for first activation and periodic validation. A valid subscription enables the modules assigned to the company role across all of the company operating branches. When a licence is suspended, revoked or expires, operational ERP modules are locked until the subscription is restored. Customers remain responsible for their ESXi host, network, power, backups, endpoint security and access to the appliance. ANERP does not warrant that the OVA is compatible with every ESXi release or hardware profile. The customer must test restore procedures and maintain secure off-host backups. Payment does not grant ownership of the ANERP software or source code. The licence is non-transferable to another company or OVA installation unless ANERP approves the transfer and resets the activation. Continued use after renewal confirms acceptance of the then-current licence terms.$terms$,
  TRUE,
  NOW()
),
(
  'service-terms',
  '2026-12-15',
  'ANERP Subscription and Service Terms',
  $terms$Subscription periods are three months, six months or twelve months from the licence start date. Each subscription is issued to one company and covers all operating branches recorded for that company in the ANERP licensing record. One company subscription covers the whole business. Branches are ERP operating units and do not require separate subscriptions or separate branch licence fees. The company subscription is bound to one registered OVA installation. Replacing or moving that installation requires ANERP approval and an activation reset. The plan and current company-wide price are shown before payment. Bank deposit payments require a readable receipt and remain pending until verified by ANERP. PayPal and Stripe payments are activated only after the provider confirms successful payment through a verified server webhook. A browser redirect alone is not proof of payment. ANERP may suspend a licence for overdue payment, chargeback, fraud, misuse or a material breach of these terms. When the subscription expires, the on-premises operational modules are locked. The customer may still access the renewal and support channels. Licence reactivation requires payment approval and successful online validation. Fees, taxes, foreign exchange charges and provider fees are displayed or disclosed before checkout where applicable.$terms$,
  TRUE,
  NOW()
)
ON CONFLICT (code, version) DO UPDATE
   SET title = EXCLUDED.title,
       body = EXCLUDED.body,
       published = TRUE,
       published_at = NOW();
