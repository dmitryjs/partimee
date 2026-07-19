-- Atomic conversion: radar_post (new) → jobs (draft) + radar_posts (converted).
-- No BEGIN/COMMIT inside: a single function call runs in one transaction.

CREATE OR REPLACE FUNCTION public.convert_radar_post_to_job(
  p_radar_post_id uuid,
  p_title text,
  p_slug text,
  p_company text,
  p_description text,
  p_employment_type public.employment_type,
  p_work_format public.work_format,
  p_location text,
  p_budget_min numeric,
  p_budget_max numeric,
  p_budget_currency text,
  p_skills text[],
  p_level public.job_level,
  p_apply_url text,
  p_source_url text,
  p_source_name text,
  p_expires_at timestamptz
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role public.admin_role;
  v_radar_id uuid;
  v_radar_status public.radar_post_status;
  v_radar_converted_job_id uuid;
  v_job_id uuid;
  v_updated integer;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  v_role := public.current_admin_role();

  IF v_role IS NULL
    OR v_role NOT IN (
      'owner'::public.admin_role,
      'admin'::public.admin_role,
      'editor'::public.admin_role
    )
  THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT
    rp.id,
    rp.status,
    rp.converted_job_id
  INTO
    v_radar_id,
    v_radar_status,
    v_radar_converted_job_id
  FROM public.radar_posts AS rp
  WHERE rp.id = p_radar_post_id
  FOR UPDATE;

  IF v_radar_id IS NULL THEN
    RAISE EXCEPTION 'Radar post not found';
  END IF;

  IF v_radar_status <> 'new'::public.radar_post_status
    OR v_radar_converted_job_id IS NOT NULL
  THEN
    RAISE EXCEPTION 'Radar post already processed';
  END IF;

  BEGIN
    INSERT INTO public.jobs (
      title,
      slug,
      company,
      description,
      employment_type,
      work_format,
      location,
      budget_min,
      budget_max,
      budget_currency,
      skills,
      level,
      apply_url,
      source_url,
      source_name,
      expires_at,
      status,
      published_at
    )
    VALUES (
      p_title,
      p_slug,
      p_company,
      p_description,
      p_employment_type,
      p_work_format,
      p_location,
      p_budget_min,
      p_budget_max,
      p_budget_currency,
      COALESCE(p_skills, '{}'::text[]),
      p_level,
      p_apply_url,
      p_source_url,
      p_source_name,
      p_expires_at,
      'draft'::public.job_status,
      NULL
    )
    RETURNING public.jobs.id INTO v_job_id;
  EXCEPTION
    WHEN unique_violation THEN
      RAISE EXCEPTION 'Slug already taken';
  END;

  UPDATE public.radar_posts AS rp
  SET
    status = 'converted'::public.radar_post_status,
    converted_job_id = v_job_id
  WHERE rp.id = p_radar_post_id
    AND rp.status = 'new'::public.radar_post_status
    AND rp.converted_job_id IS NULL;

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  IF v_updated <> 1 THEN
    RAISE EXCEPTION 'Radar post already processed';
  END IF;

  RETURN v_job_id;
END;
$$;

REVOKE ALL ON FUNCTION public.convert_radar_post_to_job(
  uuid,
  text,
  text,
  text,
  text,
  public.employment_type,
  public.work_format,
  text,
  numeric,
  numeric,
  text,
  text[],
  public.job_level,
  text,
  text,
  text,
  timestamptz
) FROM PUBLIC;

REVOKE EXECUTE ON FUNCTION public.convert_radar_post_to_job(
  uuid,
  text,
  text,
  text,
  text,
  public.employment_type,
  public.work_format,
  text,
  numeric,
  numeric,
  text,
  text[],
  public.job_level,
  text,
  text,
  text,
  timestamptz
) FROM anon;

GRANT EXECUTE ON FUNCTION public.convert_radar_post_to_job(
  uuid,
  text,
  text,
  text,
  text,
  public.employment_type,
  public.work_format,
  text,
  numeric,
  numeric,
  text,
  text[],
  public.job_level,
  text,
  text,
  text,
  timestamptz
) TO authenticated;
