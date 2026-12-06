/** A fictional retailer, the same scale and shape as a real landscape (8 groups over 2 rows). */
export const SAMPLE_TEXT = `title Contoso Retail – key system integrations
subtitle Business → Application (grouped by capability) → Technology. Flows carry the information exchanged.

group sales "Online Sales" row=1 order=1 per-row=2
  component web "Web Shop" colour=#1E6FD9 columns=2
    function web_cat "Product Catalogue"
    function web_bask "Basket & Checkout"
    function web_acc "Customer Accounts"
    service web_api "Orders API"
  component app "Mobile App" colour=#3A8DDE
    function app_browse "Browse & Search"
    function app_loy "Loyalty Wallet"
  component cms "Content Platform" colour=#6FA8DC
    function cms_pub "Publish Content"

group stores "Stores" row=1 order=2 per-row=2
  component pos "Store POS" colour=#2E9E5B columns=2
    function pos_sale "Ring Up Sales"
    function pos_ret "Returns & Refunds"
  component sim "Store Inventory" colour=#43B36F
    function sim_count "Stock Counts"
    function sim_recv "Receive Deliveries"
  component clk "Click & Collect" colour=#6CC08B
    function clk_pick "Pick Orders"
    function clk_hand "Customer Handover"

group pay "Payments" row=1 order=3 per-row=2
  component psp "Payment Gateway" colour=#8E44AD
    function psp_auth "Authorise Cards"
    service psp_tok "Tokenisation"
  component fraud "Fraud Screening" colour=#A569BD
    function fraud_score "Score Transactions"
  component gift "Gift Cards" colour=#BB8FCE
    function gift_bal "Manage Balances"

group cs "Customer Service" row=1 order=4 per-row=2
  component crm "CRM" colour=#D35400 columns=2
    function crm_case "Case Management"
    function crm_360 "Customer 360"
  component chat "Contact Centre" colour=#E67E22
    function chat_route "Route Calls & Chats"
  component loy "Loyalty Platform" colour=#F0A04B
    function loy_pts "Points & Rewards"

group supply "Supply Chain" row=2 order=1 per-row=2
  component erp "ERP" colour=#1A7F8E columns=2
    function erp_po "Purchase Orders"
    function erp_item "Item Master"
    function erp_inv "Inventory Ledger"
  component wms "Warehouse Management" colour=#239AAB
    function wms_pick "Pick & Pack"
    function wms_ship "Despatch"
  component tms "Transport Planning" colour=#48B5C4
    function tms_route "Route Planning"
  component spp "Supplier Portal" colour=#76C7D2
    function spp_asn "Advance Shipping Notices"
    function spp_cat "Supplier Catalogue"

group fin "Finance" row=2 order=2 per-row=1
  component gl "Finance System" colour=#7D6608
    function gl_ledger "General Ledger"
    function gl_ap "Accounts Payable"
    function gl_ar "Accounts Receivable"
  component payroll "Payroll" colour=#9A7D0A
    function pr_run "Payroll Runs"
  component rec "Reconciliation" colour=#B7950B
    function rec_match "Match Settlements"

group data "Data & Analytics" row=2 order=3 per-row=2
  component dwh "Data Warehouse" colour=#1B2631 columns=2
    function dwh_ing "Ingest & Model"
    function dwh_sales "Sales Mart"
    function dwh_stock "Stock Mart"
  component bi "Reporting" colour=#34495E
    function bi_dash "Dashboards"
  component ml "Demand Forecasting" colour=#566573
    function ml_fc "Forecast Demand"

group int "Identity & Integration" row=2 order=4 per-row=1
  component idp "Identity Provider" colour=#C0392B
    function idp_sso "Colleague Single Sign-On"
    function idp_ciam "Customer Sign-In"
  component esb "Integration Hub" colour=#CD6155
    function esb_route "Route Messages"
    interface esb_api "Partner API"

actor customer "Customer" near=sales
actor colleague "Store Colleague" near=stores
actor supplier "Supplier" near=supply
actor finteam "Finance Team" near=fin

tech-group cloud "Azure UK South" near=sales
  node aks "Kubernetes Cluster"
  node sqldb "Azure SQL Database"
  network vnet "Hub Virtual Network"
node storesrv "Store Server" near=stores
  system-software winsrv "Windows Server 2022"
  artifact posbuild "POS Release 24.2"
device till "Tills" near=stores
device handheld "Handheld Scanners" near=stores
node dc "Warehouse Data Centre" near=supply
  system-software linux "Linux Hosts"

web_bask -> psp_auth "Card payment"
web_api -> esb_route "Online orders"
esb_route -> wms_pick "Orders to pick"
esb_route -> clk_pick "Click & collect orders"
erp_item -> web_cat "Product data"
cms_pub -> web_cat "Product content"
app_loy -> loy_pts "Points balance"
idp_ciam -> web_acc "Customer sign-in"
idp_ciam -> app_browse "Customer sign-in"
erp_item -> pos_sale "Prices"
pos_sale -> psp_auth "Card payment"
pos_ret -> psp_auth "Refunds"
pos_sale -> erp_inv "Store sales"
idp_sso -> pos_sale "Colleague sign-in"
sim_recv -> erp_inv "Goods received"
sim_count -> erp_inv "Stock counts"
clk_hand -> crm_360 "Collection status"
psp_auth -> fraud_score "Transaction risk"
psp_auth -> rec_match "Settlement files"
psp_tok -> web_acc "Saved cards"
gift_bal -> pos_sale "Gift card balance"
gift_bal -> gl_ledger "Gift card liability"
chat_route -> crm_case "Contacts"
loy_pts -> crm_360 "Loyalty activity"
web_acc -> crm_360 "Customer profile"
erp_po -> spp_asn "Purchase orders"
spp_asn -> esb_api "Shipping notices"
spp_cat -> erp_item "New lines"
wms_ship -> tms_route "Despatch plan"
tms_route -> sim_recv "Delivery schedule"
erp_po -> gl_ap "Invoices to pay"
erp_inv -> gl_ledger "Stock valuation"
pr_run -> gl_ledger "Payroll journals"
rec_match -> gl_ar "Settled payments"
erp_inv -> dwh_ing "Stock positions"
pos_sale -> dwh_ing "Store sales"
web_api -> dwh_ing "Online orders"
crm_360 -> dwh_ing "Customer data"
gl_ledger -> dwh_ing "Actuals"
dwh_sales -> bi_dash "Sales KPIs"
dwh_stock -> bi_dash "Stock KPIs"
dwh_sales -> ml_fc "Sales history"
ml_fc -> erp_po "Replenishment proposals"
esb_api -> erp_inv "Supplier stock"

web serving customer
app serving customer
crm serving customer
pos serving colleague
clk serving colleague
spp serving supplier
gl serving finteam
bi serving finteam
aks serving web
aks serving app
sqldb serving erp
winsrv serving pos
posbuild realization pos
till serving pos_sale
handheld serving sim_count
linux serving wms
`
