export type Role = 'owner' | 'admin' | 'analyst' | 'viewer';

export type Profile = {
  id: string;
  orgId: string;
  name: string;
  email: string;
  role: Role;
  status: 'active' | 'invited';
};

export type Client = {
  id: string;
  name: string;
  industry: string;
  contactName: string;
  contactEmail: string;
  status: 'active' | 'paused';
};

export type Workspace = {
  id: string;
  clientId: string;
  name: string;
  color: string;
};

export type SourceKind =
  | 'ga4'
  | 'google_ads'
  | 'meta_ads'
  | 'shopify'
  | 'sql'
  | 'csv'
  | 'rest'
  | 'webhook';

export type Source = {
  id: string;
  workspaceId: string;
  kind: SourceKind;
  name: string;
  status: 'connected' | 'syncing' | 'error' | 'paused';
  authMethod: string;
  tokenHint: string;
  schedule: string;
  lastSyncAt: number | null;
  nextSyncAt: number | null;
  rows: number;
  error: string | null;
  config: Record<string, unknown>;
};

export type Fact = {
  id: string;
  workspaceId: string;
  sourceId: string;
  metric: string;
  day: string;
  value: number;
  dim: string;
};

export type WidgetKind = 'kpi' | 'bar' | 'line' | 'pie' | 'table';

export type Widget = {
  id: string;
  dashboardId: string;
  kind: WidgetKind;
  metric: string;
  title: string;
  position: number;
  span: number;
  compare: boolean;
  dimension: string;
  config: Record<string, unknown>;
};

export type Dashboard = {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  shareToken: string;
  shareEnabled: boolean;
  updatedAt: number;
};

export type Layout = {
  id: string;
  dashboardId: string;
  name: string;
  isDefault: boolean;
  order: { widgetId: string; span: number }[];
};

export type Report = {
  id: string;
  workspaceId: string;
  name: string;
  period: 'daily' | 'weekly' | 'monthly';
  format: 'pdf' | 'csv';
  compare: 'none' | 'period' | 'campaign' | 'client';
  sections: string[];
  createdAt: number;
};

export type ReportSchedule = {
  id: string;
  reportId: string;
  recipients: string[];
  cadence: 'daily' | 'weekly' | 'monthly';
  sendAt: string;
  nextRunAt: number;
  lastRunAt: number | null;
  enabled: boolean;
  deliveryStatus: 'scheduled' | 'due' | 'delivered' | 'failed';
  deliveries: number;
};

export type AlertRule =
  | 'sales_drop'
  | 'ad_cost_rise'
  | 'conversion_drop'
  | 'budget_exceeded'
  | 'source_outage'
  | 'anomaly';

export type Alert = {
  id: string;
  workspaceId: string;
  name: string;
  rule: AlertRule;
  metric: string;
  comparison: 'above' | 'below';
  threshold: number;
  windowDays: number;
  channel: string;
  active: boolean;
  lastFiredAt: number | null;
};

export type AlertEvent = {
  id: string;
  alertId: string;
  firedAt: number;
  value: number;
  baseline: number;
  message: string;
  acknowledged: boolean;
};

export type MetricDefinition = {
  id: string;
  metric: string;
  label: string;
  formula: string;
  unit: string;
  description: string;
};

export type AuditEntry = {
  id: string;
  at: number;
  actor: string;
  action: string;
  target: string;
  detail: string;
};

export type OrgSettings = {
  name: string;
  plan: 'Free' | 'Pro' | 'Business';
  currency: string;
  timezone: string;
  whiteLabel: boolean;
  brandColor: string;
  logoText: string;
  alertEmail: string;
  anomalyDetection: boolean;
};

export const SOURCE_META: Record<SourceKind, { label: string; auth: string; blurb: string }> = {
  ga4: { label: 'Google Analytics 4', auth: 'OAuth 2.0', blurb: 'Sessions, users, conversions and revenue by channel.' },
  google_ads: { label: 'Google Ads', auth: 'OAuth 2.0', blurb: 'Spend, clicks, conversions and campaign cost.' },
  meta_ads: { label: 'Meta Ads', auth: 'OAuth 2.0', blurb: 'Spend, reach, clicks and purchase conversions.' },
  shopify: { label: 'Shopify', auth: 'Private app token', blurb: 'Orders, revenue, refunds and product performance.' },
  sql: { label: 'SQL database', auth: 'Read-only connection', blurb: 'Postgres, MySQL or SQL Server with a read-only user.' },
  csv: { label: 'CSV / Excel', auth: 'File upload', blurb: 'Upload a sheet and map its columns to metrics.' },
  rest: { label: 'REST API', auth: 'Bearer token or API key', blurb: 'Pull JSON from any endpoint on a schedule.' },
  webhook: { label: 'Webhook', auth: 'Signed secret', blurb: 'Push events from your app or automation tool.' },
};

export const METRICS: Record<string, { label: string; unit: string; tone: 'primary' | 'secondary' | 'positive' }> = {
  revenue: { label: 'Revenue', unit: 'currency', tone: 'positive' },
  ad_spend: { label: 'Ad spend', unit: 'currency', tone: 'primary' },
  sessions: { label: 'Sessions', unit: 'count', tone: 'primary' },
  orders: { label: 'Orders', unit: 'count', tone: 'positive' },
  conversions: { label: 'Conversions', unit: 'count', tone: 'secondary' },
  conversion_rate: { label: 'Conversion rate', unit: 'percent', tone: 'secondary' },
  clicks: { label: 'Clicks', unit: 'count', tone: 'primary' },
  roas: { label: 'ROAS', unit: 'ratio', tone: 'positive' },
};

export const RULES: Record<AlertRule, { label: string; metric: string; comparison: 'above' | 'below'; help: string }> = {
  sales_drop: { label: 'Sales drop', metric: 'revenue', comparison: 'below', help: 'Revenue falls below the threshold for the window.' },
  ad_cost_rise: { label: 'Ad cost rise', metric: 'ad_spend', comparison: 'above', help: 'Ad spend rises above the threshold for the window.' },
  conversion_drop: { label: 'Conversion rate drop', metric: 'conversion_rate', comparison: 'below', help: 'Conversion rate falls below the threshold.' },
  budget_exceeded: { label: 'Budget exceeded', metric: 'ad_spend', comparison: 'above', help: 'Spend in the window passes the monthly budget.' },
  source_outage: { label: 'Data source outage', metric: '', comparison: 'above', help: 'A connector stops syncing or returns an error.' },
  anomaly: { label: 'Abnormal change', metric: 'revenue', comparison: 'below', help: 'A metric moves outside its normal daily range.' },
};
