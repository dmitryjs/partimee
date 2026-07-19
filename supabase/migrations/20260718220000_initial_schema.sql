-- Initial schema for Partimee
-- Manual publish only: no triggers that auto-set job status or published_at.

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

CREATE TYPE public.employment_type AS ENUM (
  'part_time',
  'project',
  'freelance',
  'contract',
  'internship'
);

CREATE TYPE public.work_format AS ENUM (
  'remote',
  'hybrid',
  'office',
  'unknown'
);

CREATE TYPE public.job_level AS ENUM (
  'intern',
  'junior',
  'middle',
  'senior',
  'lead',
  'any'
);

CREATE TYPE public.job_status AS ENUM (
  'draft',
  'published',
  'archived'
);

CREATE TYPE public.job_source_type AS ENUM (
  'telegram',
  'rss',
  'website',
  'email',
  'manual'
);

CREATE TYPE public.radar_post_status AS ENUM (
  'new',
  'skipped',
  'converted',
  'duplicate'
);

CREATE TYPE public.admin_role AS ENUM (
  'owner',
  'admin',
  'editor'
);

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

CREATE TABLE public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL,
  company text NOT NULL,
  description text NOT NULL,
  employment_type public.employment_type NOT NULL,
  work_format public.work_format NOT NULL DEFAULT 'unknown'::public.work_format,
  location text,
  budget_min numeric,
  budget_max numeric,
  budget_currency text,
  skills text[] NOT NULL DEFAULT '{}'::text[],
  level public.job_level NOT NULL DEFAULT 'any'::public.job_level,
  apply_url text,
  source_url text,
  source_name text,
  status public.job_status NOT NULL DEFAULT 'draft'::public.job_status,
  published_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT jobs_slug_key UNIQUE (slug),
  CONSTRAINT jobs_title_not_blank CHECK (length(trim(title)) > 0),
  CONSTRAINT jobs_slug_not_blank CHECK (length(trim(slug)) > 0),
  CONSTRAINT jobs_company_not_blank CHECK (length(trim(company)) > 0),
  CONSTRAINT jobs_budget_min_nonneg CHECK (budget_min IS NULL OR budget_min >= 0),
  CONSTRAINT jobs_budget_max_nonneg CHECK (budget_max IS NULL OR budget_max >= 0),
  CONSTRAINT jobs_budget_range CHECK (
    budget_min IS NULL
    OR budget_max IS NULL
    OR budget_max >= budget_min
  ),
  CONSTRAINT jobs_published_requires_published_at CHECK (
    status <> 'published'::public.job_status
    OR published_at IS NOT NULL
  )
);

CREATE TABLE public.job_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type public.job_source_type NOT NULL,
  title text NOT NULL,
  url text,
  handle text,
  is_active boolean NOT NULL DEFAULT true,
  last_checked_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT job_sources_title_not_blank CHECK (length(trim(title)) > 0)
);

CREATE TABLE public.radar_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id uuid REFERENCES public.job_sources (id) ON DELETE SET NULL,
  external_id text,
  source_url text,
  raw_text text NOT NULL,
  content_hash text NOT NULL,
  detected_keywords text[] NOT NULL DEFAULT '{}'::text[],
  detected_role text,
  detected_employment_type public.employment_type,
  detected_budget text,
  detected_company text,
  confidence numeric,
  status public.radar_post_status NOT NULL DEFAULT 'new'::public.radar_post_status,
  converted_job_id uuid REFERENCES public.jobs (id) ON DELETE SET NULL,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT radar_posts_raw_text_not_blank CHECK (length(trim(raw_text)) > 0),
  CONSTRAINT radar_posts_content_hash_not_blank CHECK (length(trim(content_hash)) > 0),
  CONSTRAINT radar_posts_confidence_range CHECK (
    confidence IS NULL
    OR (confidence >= 0 AND confidence <= 1)
  ),
  CONSTRAINT radar_posts_converted_requires_job CHECK (
    status <> 'converted'::public.radar_post_status
    OR converted_job_id IS NOT NULL
  )
);

CREATE TABLE public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users (id) ON DELETE CASCADE,
  role public.admin_role NOT NULL DEFAULT 'editor'::public.admin_role,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

CREATE INDEX jobs_status_published_at_idx
  ON public.jobs (status, published_at DESC);

CREATE INDEX jobs_employment_type_idx
  ON public.jobs (employment_type);

CREATE INDEX jobs_work_format_idx
  ON public.jobs (work_format);

CREATE INDEX jobs_level_idx
  ON public.jobs (level);

CREATE INDEX jobs_expires_at_idx
  ON public.jobs (expires_at);

CREATE INDEX jobs_skills_gin_idx
  ON public.jobs USING gin (skills);

CREATE INDEX job_sources_is_active_idx
  ON public.job_sources (is_active);

CREATE INDEX job_sources_type_idx
  ON public.job_sources (type);

CREATE INDEX radar_posts_status_created_at_idx
  ON public.radar_posts (status, created_at DESC);

CREATE INDEX radar_posts_source_id_created_at_idx
  ON public.radar_posts (source_id, created_at DESC);

CREATE INDEX radar_posts_converted_job_id_idx
  ON public.radar_posts (converted_job_id);

CREATE INDEX radar_posts_content_hash_idx
  ON public.radar_posts (content_hash);

CREATE INDEX admin_users_role_idx
  ON public.admin_users (role);

-- Dedup: same external_id within a source
CREATE UNIQUE INDEX radar_posts_source_external_id_uidx
  ON public.radar_posts (source_id, external_id)
  WHERE source_id IS NOT NULL AND external_id IS NOT NULL;

-- Dedup: same content_hash within a source when no external_id
CREATE UNIQUE INDEX radar_posts_source_content_hash_uidx
  ON public.radar_posts (source_id, content_hash)
  WHERE source_id IS NOT NULL AND external_id IS NULL;

-- One radar post per converted job
CREATE UNIQUE INDEX radar_posts_converted_job_id_uidx
  ON public.radar_posts (converted_job_id)
  WHERE converted_job_id IS NOT NULL;

-- ---------------------------------------------------------------------------
-- updated_at trigger (does not touch status / published_at)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER jobs_set_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER job_sources_set_updated_at
  BEFORE UPDATE ON public.job_sources
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER radar_posts_set_updated_at
  BEFORE UPDATE ON public.radar_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS helper functions (SECURITY DEFINER — avoid recursive policies)
-- ---------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_admin_role()
RETURNS public.admin_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT au.role
  FROM public.admin_users AS au
  WHERE au.user_id = (SELECT auth.uid())
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users AS au
    WHERE au.user_id = (SELECT auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users AS au
    WHERE au.user_id = (SELECT auth.uid())
      AND au.role IN (
        'owner'::public.admin_role,
        'admin'::public.admin_role
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users AS au
    WHERE au.user_id = (SELECT auth.uid())
      AND au.role = 'owner'::public.admin_role
  );
$$;

REVOKE ALL ON FUNCTION public.current_admin_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_owner_or_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_owner() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_admin_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_owner_or_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radar_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- jobs -------------------------------------------------------------------

CREATE POLICY jobs_select_published
  ON public.jobs
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published'::public.job_status);

CREATE POLICY jobs_select_staff
  ON public.jobs
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY jobs_insert_staff
  ON public.jobs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY jobs_update_staff
  ON public.jobs
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY jobs_delete_owner_admin
  ON public.jobs
  FOR DELETE
  TO authenticated
  USING (public.is_owner_or_admin());

-- radar_posts ------------------------------------------------------------

CREATE POLICY radar_posts_select_staff
  ON public.radar_posts
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY radar_posts_update_staff
  ON public.radar_posts
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY radar_posts_insert_owner_admin
  ON public.radar_posts
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner_or_admin());

CREATE POLICY radar_posts_delete_owner_admin
  ON public.radar_posts
  FOR DELETE
  TO authenticated
  USING (public.is_owner_or_admin());

-- job_sources ------------------------------------------------------------

CREATE POLICY job_sources_select_staff
  ON public.job_sources
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY job_sources_insert_owner_admin
  ON public.job_sources
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner_or_admin());

CREATE POLICY job_sources_update_owner_admin
  ON public.job_sources
  FOR UPDATE
  TO authenticated
  USING (public.is_owner_or_admin())
  WITH CHECK (public.is_owner_or_admin());

CREATE POLICY job_sources_delete_owner_admin
  ON public.job_sources
  FOR DELETE
  TO authenticated
  USING (public.is_owner_or_admin());

-- admin_users (helpers are SECURITY DEFINER — no recursive policy reads)

CREATE POLICY admin_users_select_own
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY admin_users_select_owner
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (public.is_owner());

CREATE POLICY admin_users_insert_owner
  ON public.admin_users
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_owner());

CREATE POLICY admin_users_update_owner
  ON public.admin_users
  FOR UPDATE
  TO authenticated
  USING (public.is_owner())
  WITH CHECK (public.is_owner());

CREATE POLICY admin_users_delete_owner
  ON public.admin_users
  FOR DELETE
  TO authenticated
  USING (public.is_owner());

-- ---------------------------------------------------------------------------
-- Grants (minimal)
-- ---------------------------------------------------------------------------

REVOKE ALL ON TABLE public.jobs FROM PUBLIC;
REVOKE ALL ON TABLE public.job_sources FROM PUBLIC;
REVOKE ALL ON TABLE public.radar_posts FROM PUBLIC;
REVOKE ALL ON TABLE public.admin_users FROM PUBLIC;

GRANT SELECT ON TABLE public.jobs TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.jobs TO authenticated;

GRANT SELECT ON TABLE public.job_sources TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.job_sources TO authenticated;

GRANT SELECT ON TABLE public.radar_posts TO authenticated;
GRANT INSERT, DELETE ON TABLE public.radar_posts TO authenticated;
GRANT UPDATE (status, converted_job_id, updated_at) ON TABLE public.radar_posts TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.admin_users TO authenticated;

-- Collectors and privileged server ops use the Service Role (bypasses RLS).
GRANT ALL ON TABLE public.jobs TO service_role;
GRANT ALL ON TABLE public.job_sources TO service_role;
GRANT ALL ON TABLE public.radar_posts TO service_role;
GRANT ALL ON TABLE public.admin_users TO service_role;
