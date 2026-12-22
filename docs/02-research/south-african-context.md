# South African operational and legal context

## Product implications

- Model currency as integer cents, display ZAR, and store an explicit timezone per business. Do not assume a payment received, order accepted and revenue recognized are the same event.
- South African food businesses may vary from home kitchens and stalls to restaurants; onboarding and order entry should not assume tables, staff count, card acceptance or a dedicated printer.
- The current code contains phone numbers, names and customer order records; POPIA purposes, retention, access, operator agreements and breach handling must be designed before onboarding real merchants.
- SMS is a variable cost. Use OTP only when it solves an agreed authentication job; operational order notices must be distinct from marketing messages.
- Receipts and tax invoices are not interchangeable labels. Merchant VAT status, sale value and required invoice contents determine compliance. Use “receipt” by default unless merchant configuration and legal review support a tax invoice.
- Network resilience matters, but an offline indicator does not constitute reliable offline ordering. The system must not represent unsynced work as accepted.

## Legal applicability is conditional

POPIA likely applies to personal information held by the BitePilot operator and merchants, but the operator's actual role depends on purposes and control. A merchant may decide purposes of customer data processing; BitePilot may act as operator for some activities and responsible party for its own accounts/telemetry. This needs a data-flow map and legal review. PAIA manual duties and exemptions depend on entity facts and current regulations. ECTA, CPA, VAT/Tax Administration requirements, electronic marketing, cross-border transfers and payment rules depend on the final contract, processor role and service model. See [legal research](../07-legal/legal-research.md).

## Sources

Official legislation and regulator/SARS links are listed in the [research register](research-register.md) and [legal research](../07-legal/legal-research.md). Accessed 25 October 2026. This document is an engineering discovery note, not legal advice.
