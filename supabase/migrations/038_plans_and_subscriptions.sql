-- 038: Canonical plan catalog and subscription state.
--
-- `businesses.plan` remains temporarily for backwards compatibility with existing
-- installs; new application code reads `plan_id`. The legacy 'agency' value is
-- migrated to 'business'. `-1` in a numeric plan feature means unlimited.
-- The truncated source directive named only "grace_..."; this migration adopts
-- `grace_period_ends_at` as the end of the payment-failure grace period.

CREATE TABLE IF NOT EXISTS public.plans (
  id text PRIMARY KEY,
  name text NOT NULL,
  price_brl_cents integer NOT NULL CHECK (price_brl_cents >= 0),
  ls_variant_id text,
  features jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(features) = 'object'),
  trial_days integer NOT NULL DEFAULT 0 CHECK (trial_days >= 0),
  sort_order integer NOT NULL DEFAULT 0
);

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

-- Plans are a public catalog: no business-owned data is exposed by this policy.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'plans'
      AND policyname = 'plans_public_read'
  ) THEN
    CREATE POLICY plans_public_read ON public.plans
      FOR SELECT TO anon, authenticated, service_role USING (true);
  END IF;
END $$;

-- Existing installs may still have automatic ALL grants on newly created tables.
REVOKE ALL ON TABLE public.plans FROM anon, authenticated, service_role;
-- anon: the public landing page may read the plan catalog.
GRANT SELECT ON TABLE public.plans TO anon, authenticated, service_role;

INSERT INTO public.plans
  (id, name, price_brl_cents, ls_variant_id, features, trial_days, sort_order)
VALUES
  ('free', 'Free', 0, NULL,
   '{"max_employees":1,"max_services":3,"max_bookings_per_month":20,"has_signage":false,"has_whatsapp":false,"has_stock":false}'::jsonb,
   0, 1),
  ('starter', 'Starter', 9900, NULL,
   '{"max_employees":5,"max_services":20,"max_bookings_per_month":200,"has_signage":false,"has_whatsapp":true,"has_stock":false}'::jsonb,
   14, 2),
  ('pro', 'Pro', 19900, NULL,
   '{"max_employees":15,"max_services":50,"max_bookings_per_month":1000,"has_signage":true,"has_whatsapp":true,"has_stock":true}'::jsonb,
   14, 3),
  ('business', 'Business', 34900, NULL,
   '{"max_employees":-1,"max_services":-1,"max_bookings_per_month":-1,"has_signage":true,"has_whatsapp":true,"has_stock":true}'::jsonb,
   14, 4)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  price_brl_cents = EXCLUDED.price_brl_cents,
  ls_variant_id = EXCLUDED.ls_variant_id,
  features = EXCLUDED.features,
  trial_days = EXCLUDED.trial_days,
  sort_order = EXCLUDED.sort_order;

ALTER TABLE public.businesses DROP CONSTRAINT IF EXISTS businesses_plan_check;
UPDATE public.businesses SET plan = 'business' WHERE plan = 'agency';
ALTER TABLE public.businesses
  ADD CONSTRAINT businesses_plan_check CHECK (plan IN ('free', 'starter', 'pro', 'business'));

-- Add without a default first so existing rows can be backfilled from the legacy
-- column exactly once; rerunning the migration never overwrites a newer plan_id.
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS plan_id text REFERENCES public.plans(id);
UPDATE public.businesses SET plan_id = plan WHERE plan_id IS NULL;
ALTER TABLE public.businesses
  ALTER COLUMN plan_id SET DEFAULT 'free',
  ALTER COLUMN plan_id SET NOT NULL;

ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS subscription_status text DEFAULT 'trialing',
  ADD COLUMN IF NOT EXISTS trial_ends_at timestamptz,
  ADD COLUMN IF NOT EXISTS current_period_end timestamptz,
  ADD COLUMN IF NOT EXISTS grace_period_ends_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.businesses'::regclass
      AND conname = 'businesses_subscription_status_check'
  ) THEN
    ALTER TABLE public.businesses
      ADD CONSTRAINT businesses_subscription_status_check
      CHECK (subscription_status IN ('trialing', 'active', 'past_due', 'suspended', 'canceled'));
  END IF;
END $$;

-- Restate table-level privileges explicitly for the new subscription columns.
GRANT SELECT, UPDATE ON TABLE public.businesses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.businesses TO service_role;
