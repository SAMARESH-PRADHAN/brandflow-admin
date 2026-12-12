-- 021_sales_agent_qr.sql
ALTER TABLE sales_agents
  ADD COLUMN IF NOT EXISTS qr_code_url TEXT NOT NULL DEFAULT '';