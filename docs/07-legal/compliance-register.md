# Compliance obligations register (initial)

This register identifies applicability questions; it does not certify compliance. “Owner” means the operating entity's accountable person, still to be named.

| Area | Applicability signal | Product/control action | Evidence needed / owner |
|---|---|---|---|
| POPIA lawful processing, notices and rights | Likely: accounts, customer orders, phone numbers | Data map, purpose/basis, minimization, notice, access/correction/objection/deletion workflow | Entity and merchant role mapping; Information Officer/counsel |
| POPIA operator/security and breach response | Likely if processing for merchants; source handles personal information | Written operator agreements, security measures, incident escalation, regulator/data-subject process | Contracts, controls, contacts; owner + counsel |
| PAIA manual | Potential for private body; exemptions/entity facts matter | Determine duty/exemption, records list and access process | Entity profile/current regulation; Information Officer |
| ECTA | Likely for web ordering/online agreement/records | Merchant/supplier disclosure, order acceptance evidence, electronic records and terms | Customer contracting model; counsel |
| CPA | Potential for consumer food orders and platform representations | Accurate prices, availability, supplier identity, cancellation/refund disclosures | Merchant/platform responsibilities; counsel |
| VAT Act/SARS invoice and retention | Depends on merchant VAT registration and transaction | Keep order/receipt data exportable; tax invoice only with configured required fields; retention rules | Merchant VAT status and tax adviser |
| POPIA s69/direct marketing | If promotional electronic messages sent | Separate transactional vs promotional messages, consent/preferences/suppression list | Message use cases and consent evidence; counsel |
| Payments/provider requirements | Not evidenced currently; triggered by gateway/funds role | Provider contract, webhook integrity, refunds/reconciliation, no card storage | Selected provider and role; payment counsel/provider |
| Cross-border transfer | Depends on cloud region/providers | Document regions/subprocessors and transfer safeguards | Firebase/Render/Twilio account configuration; owner/privacy lead |
| Software/content IP | Source uses npm deps, remote images/GIF and user/business media | License and rights inventory, permissions, attribution, contractor assignment | Asset provenance/dependency scan; product owner |
| Cookie/electronic tracking disclosures | Storage and third-party embeds exist; analytics configuration unknown | Inventory deployed cookies/SDKs/embeds and provide relevant disclosure/choice | Browser/network inspection; privacy lead |

## Review cadence

Reassess before pilot, when a new provider/data use/payment feature is added, after a security incident, and at least annually. Re-check legislation and official guidance before publication because legal rules and regulator notices may change.
