# Cloud Cost Explorer: column mappings (version 1)

How each supported export becomes the studio's `costs` table (FOCUS column names). Code: `mappings.ts`. **Every source column used in the code is named here** (`mappings.test.ts` checks), with the provider's documentation and the date it was last checked. Change both together, bump the version, and re-check the links.

Version 2, 14 Dec 2026 (adds x_CommitmentEndDate). Version 1, 14 Dec 2026. Checked by build chat 1 on 14 Dec 2026.

## Rules for every format

- Files are read with every column as text. Money is cast to `DECIMAL(38,10)` (exact; scientific notation such as `1.23E-5` is accepted). A value that can't be read stays NULL and is counted as an unreadable row in the reconciliation line.
- Dates: ISO 8601 with or without seconds (`2024-01-01T00:00Z` and `2024-01-01T00:00:00Z`), `YYYY-MM-DD`, and Azure's `MM/DD/YYYY`. All are treated as UTC.
- **Reconciliation:** the file's own total of the column the provider invoices on must equal the imported total to the penny, or nothing is imported. Rows without a readable date are kept and counted in totals, and the reconciliation line says how many and what they're worth.
- `x_ChargeKind` (usage, purchase, tax, credit, refund, adjustment) drives the "include credits, refunds and tax" switches.
- `x_CommitmentEndDate` comes from AWS CUR 2.0 only. Azure cost details don't carry commitment end dates, and FOCUS has no standard column for them; a FOCUS file with our own custom column `x_CommitmentEndDate` (custom columns start `x_` in FOCUS; our sample has one) is read. Otherwise the reader enters end dates in the commitments view.

## FOCUS (1.0 to 1.5)

Source: FOCUS specification and column library, https://focus.finops.org/docs/specification/v1-5/ and https://focus.finops.org/docs/column-library/ (checked 14 Dec 2026; 1.5 ratified 3 Dec 2026).

Columns are taken by their FOCUS names: BillingAccountId, BillingAccountName, SubAccountId, SubAccountName, BillingCurrency, BillingPeriodStart, ChargePeriodStart, ChargePeriodEnd, ChargeCategory, ChargeClass, ChargeDescription, ServiceName, RegionId (or RegionName), ResourceId, ResourceName, Tags, CommitmentDiscountId, CommitmentDiscountName, CommitmentDiscountType, CommitmentDiscountStatus, ConsumedQuantity, ConsumedUnit, BilledCost, EffectiveCost, ListCost, InvoiceId.

- **ProviderName:** ServiceProviderName (1.3 and later), else ProviderName (1.0–1.2).
- **Reconciles on** BilledCost.
- **x_ChargeKind:** ChargeClass "Correction" → refund; otherwise from ChargeCategory.
- Version shown to the reader: "1.3 or later" when ServiceProviderName is present, "1.0–1.2" when ChargeClass is, else "1.0 preview".

## AWS Cost and Usage Report 2.0 (Data Exports)

Sources (checked 14 Dec 2026):
- Line item columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-line-item.html
- Bill columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-bill.html
- Product columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-product.html
- Reservation columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-reservation.html
- Savings plan columns: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-savings-plan.html
- Amortized cost definition: https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur-dashboard.html (amortized_cost)

| FOCUS column | CUR 2.0 source |
|---|---|
| ProviderName | "AWS" |
| BillingAccountId, BillingAccountName | bill_payer_account_id, bill_payer_account_name |
| SubAccountId, SubAccountName | line_item_usage_account_id, line_item_usage_account_name |
| BillingCurrency | line_item_currency_code |
| BillingPeriodStart | bill_billing_period_start_date |
| ChargePeriodStart, ChargePeriodEnd | line_item_usage_start_date, line_item_usage_end_date (end exclusive) |
| ChargeCategory | from line_item_line_item_type: Usage, DiscountedUsage, SavingsPlanCoveredUsage, SavingsPlanNegation → Usage; Fee, RIFee, SavingsPlanUpfrontFee, SavingsPlanRecurringFee, FlateRateSubscription → Purchase; Tax → Tax; Credit, Discount, BundledDiscount, Refund → Credit; anything else → Adjustment |
| ChargeClass | "Correction" for Refund |
| ChargeDescription | line_item_line_item_description |
| ServiceName | the `product_name` key of the product map (written as `{"key":"value"}` or `{key=value}`), else product_servicecode, else line_item_product_code |
| RegionId | product_region_code |
| ResourceId | line_item_resource_id; ResourceName is its last segment |
| Tags | resource_tags (else tags), as written |
| CommitmentDiscountId | reservation_reservation_a_r_n for DiscountedUsage, RIFee and a reservation's Fee; savings_plan_savings_plan_a_r_n for the Savings Plan line types |
| CommitmentDiscountType, Status | Reservation or Savings Plan from the line type; Status "Used" on covered usage |
| ConsumedQuantity, ConsumedUnit | line_item_usage_amount (usage lines only), pricing_unit |
| **BilledCost** (reconciles) | line_item_unblended_cost: what the invoice totals, including discount, credit, refund and tax lines |
| **EffectiveCost** | SavingsPlanCoveredUsage → savings_plan_savings_plan_effective_cost; SavingsPlanRecurringFee → savings_plan_total_commitment_to_date − savings_plan_used_commitment; SavingsPlanNegation and SavingsPlanUpfrontFee → 0; DiscountedUsage → reservation_effective_cost; RIFee → reservation_unused_amortized_upfront_fee_for_billing_period + reservation_unused_recurring_fee (the unused part; the used part is on DiscountedUsage); Fee for a reservation → 0; everything else → line_item_unblended_cost |
| ListCost | pricing_public_on_demand_cost |
| InvoiceId | bill_invoice_id (blank until the bill is final) |
| x_CommitmentEndDate | reservation_end_time, else savings_plan_end_time (when the commitment ends; shown in the commitments view) |

Known limits: AWS doesn't provide the amortized upfront fields for Dedicated Host reservations, so their amortized cost is understated. Net (after-discount) columns are not used: discounts appear as their own lines in unblended cost. Legacy CUR (`lineItem/UnblendedCost` style) is refused with a message to export CUR 2.0 or FOCUS.

## Azure cost details (EA and MCA; actual and amortized)

Sources (checked 14 Dec 2026):
- Fields: https://learn.microsoft.com/en-us/azure/cost-management-billing/automate/understand-usage-details-fields
- Microsoft's conversion to FOCUS (rules followed here): https://learn.microsoft.com/cloud-computing/finops/focus/convert

| FOCUS column | Azure source |
|---|---|
| ProviderName | "Microsoft" |
| BillingAccountId, BillingAccountName | EA: BillingAccountId, BillingAccountName. MCA (detected by CostInPricingCurrency, ProductId or costInUsd): BillingProfileId, BillingProfileName |
| SubAccountId, SubAccountName | SubscriptionId (or SubscriptionGuid), SubscriptionName |
| BillingCurrency | BillingCurrency, else BillingCurrencyCode, else Currency |
| BillingPeriodStart | BillingPeriodStartDate |
| ChargePeriodStart, ChargePeriodEnd | Date (or UsageDateTime); end = start + 1 day |
| ChargeCategory | ChargeType: Usage, Purchase, Credit, Tax as is; UnusedReservation, UnusedSavingsPlan → Usage; Refund → Purchase; else Adjustment |
| ChargeClass | "Correction" for Refund |
| ChargeDescription | ProductName, else MeterName |
| ServiceName | ServiceName, else MeterCategory, else ConsumedService. **Deviation:** Microsoft maps ConsumedService and ResourceType through its services data file; we don't ship that file yet |
| RegionId | ResourceLocationNormalized, else ResourceLocation, else Location; lower case, spaces removed |
| ResourceId, ResourceName | ResourceId (or InstanceId); ResourceName, else the last segment of ResourceId |
| Tags | Tags, wrapped in `{ }` when the export leaves them off |
| CommitmentDiscountId, Name | BenefitId (or ReservationId), BenefitName (or ReservationName) |
| CommitmentDiscountType | `/microsoft.capacity/` in the id → Reservation; `/microsoft.billingbenefits/` → Savings Plan; else from PricingModel |
| CommitmentDiscountStatus | UnusedReservation, UnusedSavingsPlan → Unused; PricingModel Reservation or SavingsPlan → Used |
| ConsumedQuantity, ConsumedUnit | Quantity (or UsageQuantity) on Usage rows, UnitOfMeasure |
| Cost | CostInBillingCurrency, else Cost, else PreTaxCost |
| **BilledCost** | Cost, except 0 for Usage with PricingModel Reservation or SavingsPlan (Microsoft's rule) and **0 for UnusedReservation and UnusedSavingsPlan** (our addition: those rows spread a purchase that the actual dataset already bills, so counting them would double the invoice) |
| **EffectiveCost** | Cost, except 0 for Purchase and Refund with PricingModel Reservation or SavingsPlan (Microsoft's rule) |
| ListCost | PaygCostInBillingCurrency (MCA only) |
| InvoiceId | InvoiceId (MCA and pay-as-you-go) |

**Actual or amortized:** the reader can say which; otherwise we guess. Only the amortized dataset has UnusedReservation or UnusedSavingsPlan rows, or a cost on reservation-covered usage. With no reservations or savings plans the two datasets are the same, so "actual" is right either way. An actual file reconciles on BilledCost; an amortized file reconciles on EffectiveCost.

**Both datasets for the same billing account and period:** keep every amortized row, and from the actual rows keep only reservation and savings plan purchases and refunds (Microsoft's rule). Together, BilledCost equals the actual invoice and EffectiveCost equals the amortized total (tested). Rows set aside come back if the amortized file is removed.
