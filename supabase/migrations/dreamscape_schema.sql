-- ============================================================================
-- THE X FACTORS — DREAMSCAPE (VISION BOARD BUILDER)
-- Idempotent Supabase Migration: Tables, Indexes, RLS, Storage & RPCs
-- Privacy-First Architecture: Private boards & goals are NEVER visible to
-- other members or admins at the database level.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (1:1 with auth.users; never stores passwords)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dreamscape_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT NOT NULL DEFAULT 'Dreamer',
    avatar_url TEXT DEFAULT '',
    role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
    lc_slug TEXT NOT NULL DEFAULT 'the-x-factors',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helper function: is current authenticated user a Dreamscape admin?
CREATE OR REPLACE FUNCTION public.is_dreamscape_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.dreamscape_profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
$$;

-- Trigger to auto-create profile when a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_dreamscape_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.dreamscape_profiles (id, display_name, lc_slug)
    VALUES (
        NEW.id,
        COALESCE(
            NULLIF(TRIM(NEW.raw_user_meta_data->>'display_name'), ''),
            SPLIT_PART(NEW.email, '@', 1),
            'Dreamer'
        ),
        COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'lc_slug'), ''), 'the-x-factors')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_dreamscape ON auth.users;
CREATE TRIGGER on_auth_user_created_dreamscape
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_dreamscape_user();

-- Generic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_dreamscape_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. VISION BOARDS (Personal & Collective)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_boards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL CHECK (char_length(TRIM(title)) > 0),
    description TEXT DEFAULT '',
    board_type TEXT NOT NULL DEFAULT 'personal' CHECK (board_type IN ('personal', 'collective')),
    visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'team', 'link')),
    share_token TEXT UNIQUE,
    year INTEGER DEFAULT EXTRACT(YEAR FROM NOW())::INTEGER,
    theme TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'archived')),
    thumbnail_url TEXT DEFAULT '',
    canvas_width INTEGER NOT NULL DEFAULT 1200 CHECK (canvas_width BETWEEN 400 AND 3000),
    canvas_height INTEGER NOT NULL DEFAULT 800 CHECK (canvas_height BETWEEN 400 AND 3000),
    background_config JSONB NOT NULL DEFAULT '{"type":"paper","color":"#FFFDF7","pattern":"dots"}'::jsonb,
    reflection JSONB NOT NULL DEFAULT '{}'::jsonb,
    lc_slug TEXT NOT NULL DEFAULT 'the-x-factors',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT personal_board_requires_owner CHECK (
        board_type = 'collective' OR owner_id IS NOT NULL
    )
);

CREATE INDEX IF NOT EXISTS idx_vision_boards_owner ON public.vision_boards(owner_id);
CREATE INDEX IF NOT EXISTS idx_vision_boards_visibility ON public.vision_boards(board_type, visibility, status);
CREATE INDEX IF NOT EXISTS idx_vision_boards_share_token ON public.vision_boards(share_token) WHERE share_token IS NOT NULL;

DROP TRIGGER IF EXISTS trg_vision_boards_updated ON public.vision_boards;
CREATE TRIGGER trg_vision_boards_updated
    BEFORE UPDATE ON public.vision_boards
    FOR EACH ROW EXECUTE FUNCTION public.set_dreamscape_updated_at();

-- ----------------------------------------------------------------------------
-- 3. VISION BOARD ELEMENTS (Editable canvas objects)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_board_elements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id UUID NOT NULL REFERENCES public.vision_boards(id) ON DELETE CASCADE,
    element_type TEXT NOT NULL CHECK (element_type IN ('image', 'text', 'sticker', 'frame', 'note', 'tape')),
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    position_x NUMERIC NOT NULL DEFAULT 100,
    position_y NUMERIC NOT NULL DEFAULT 100,
    width NUMERIC NOT NULL DEFAULT 220,
    height NUMERIC NOT NULL DEFAULT 220,
    rotation NUMERIC NOT NULL DEFAULT 0,
    z_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vision_elements_board ON public.vision_board_elements(board_id, z_index);

DROP TRIGGER IF EXISTS trg_vision_elements_updated ON public.vision_board_elements;
CREATE TRIGGER trg_vision_elements_updated
    BEFORE UPDATE ON public.vision_board_elements
    FOR EACH ROW EXECUTE FUNCTION public.set_dreamscape_updated_at();

-- ----------------------------------------------------------------------------
-- 4. COLLECTIVE CONTRIBUTIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_board_contributions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id UUID NOT NULL REFERENCES public.vision_boards(id) ON DELETE CASCADE,
    contributor_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    contribution_type TEXT NOT NULL CHECK (contribution_type IN ('note', 'image', 'quote', 'idea', 'experience')),
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vision_contributions_board ON public.vision_board_contributions(board_id, status);
CREATE INDEX IF NOT EXISTS idx_vision_contributions_user ON public.vision_board_contributions(contributor_id);

DROP TRIGGER IF EXISTS trg_vision_contributions_updated ON public.vision_board_contributions;
CREATE TRIGGER trg_vision_contributions_updated
    BEFORE UPDATE ON public.vision_board_contributions
    FOR EACH ROW EXECUTE FUNCTION public.set_dreamscape_updated_at();

-- ----------------------------------------------------------------------------
-- 5. TEMPLATES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT 'General',
    thumbnail_url TEXT DEFAULT '',
    canvas_config JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. CHALLENGES & BOARD CHALLENGES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT 'Try Something New',
    difficulty TEXT DEFAULT 'Gentle',
    estimated_duration TEXT DEFAULT '1 week',
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.vision_board_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id UUID NOT NULL REFERENCES public.vision_boards(id) ON DELETE CASCADE,
    challenge_id UUID NOT NULL REFERENCES public.vision_challenges(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'saved' CHECK (status IN ('saved', 'added', 'completed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (board_id, challenge_id)
);

-- ----------------------------------------------------------------------------
-- 7. GOALS & ACTION STEPS (Strictly owner-only privacy)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    board_id UUID REFERENCES public.vision_boards(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT 'Learning & Growth',
    image_url TEXT DEFAULT '',
    target_date DATE,
    progress NUMERIC NOT NULL DEFAULT 0,
    progress_target NUMERIC NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('not_started', 'in_progress', 'completed', 'archived')),
    reflection TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vision_goals_owner ON public.vision_goals(owner_id);

DROP TRIGGER IF EXISTS trg_vision_goals_updated ON public.vision_goals;
CREATE TRIGGER trg_vision_goals_updated
    BEFORE UPDATE ON public.vision_goals
    FOR EACH ROW EXECUTE FUNCTION public.set_dreamscape_updated_at();

CREATE TABLE IF NOT EXISTS public.vision_goal_steps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    goal_id UUID NOT NULL REFERENCES public.vision_goals(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT false,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vision_goal_steps_goal ON public.vision_goal_steps(goal_id, sort_order);

DROP TRIGGER IF EXISTS trg_vision_goal_steps_updated ON public.vision_goal_steps;
CREATE TRIGGER trg_vision_goal_steps_updated
    BEFORE UPDATE ON public.vision_goal_steps
    FOR EACH ROW EXECUTE FUNCTION public.set_dreamscape_updated_at();

-- ----------------------------------------------------------------------------
-- 8. COMMUNITY COMMENTS (Only on team-visible or collective boards)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_board_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id UUID NOT NULL REFERENCES public.vision_boards(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    comment TEXT NOT NULL CHECK (char_length(TRIM(comment)) BETWEEN 1 AND 500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vision_comments_board ON public.vision_board_comments(board_id, created_at);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.dreamscape_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_board_elements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_board_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_board_challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_goal_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_board_comments ENABLE ROW LEVEL SECURITY;

-- Profiles
DROP POLICY IF EXISTS "dreamscape_profiles_select" ON public.dreamscape_profiles;
DROP POLICY IF EXISTS "dreamscape_profiles_update_own" ON public.dreamscape_profiles;
DROP POLICY IF EXISTS "dreamscape_profiles_insert_own" ON public.dreamscape_profiles;

CREATE POLICY "dreamscape_profiles_select" ON public.dreamscape_profiles
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "dreamscape_profiles_insert_own" ON public.dreamscape_profiles
    FOR INSERT TO authenticated WITH CHECK (id = auth.uid() AND role = 'member');

CREATE POLICY "dreamscape_profiles_update_own" ON public.dreamscape_profiles
    FOR UPDATE TO authenticated
    USING (id = auth.uid())
    WITH CHECK (
        id = auth.uid()
        AND role = (SELECT role FROM public.dreamscape_profiles WHERE id = auth.uid())
    );

-- Vision Boards (Private boards are STRICTLY owner-only; even admins cannot read them)
DROP POLICY IF EXISTS "vision_boards_select" ON public.vision_boards;
DROP POLICY IF EXISTS "vision_boards_insert" ON public.vision_boards;
DROP POLICY IF EXISTS "vision_boards_update" ON public.vision_boards;
DROP POLICY IF EXISTS "vision_boards_delete" ON public.vision_boards;

CREATE POLICY "vision_boards_select" ON public.vision_boards
    FOR SELECT TO authenticated
    USING (
        (board_type = 'personal' AND owner_id = auth.uid())
        OR (board_type = 'personal' AND visibility = 'team')
        OR (board_type = 'collective' AND (status IN ('active', 'archived') OR public.is_dreamscape_admin()))
    );

CREATE POLICY "vision_boards_insert" ON public.vision_boards
    FOR INSERT TO authenticated
    WITH CHECK (
        (board_type = 'personal' AND owner_id = auth.uid())
        OR (board_type = 'collective' AND public.is_dreamscape_admin())
    );

CREATE POLICY "vision_boards_update" ON public.vision_boards
    FOR UPDATE TO authenticated
    USING (
        (board_type = 'personal' AND owner_id = auth.uid())
        OR (board_type = 'collective' AND public.is_dreamscape_admin())
    )
    WITH CHECK (
        (board_type = 'personal' AND owner_id = auth.uid())
        OR (board_type = 'collective' AND public.is_dreamscape_admin())
    );

CREATE POLICY "vision_boards_delete" ON public.vision_boards
    FOR DELETE TO authenticated
    USING (
        (board_type = 'personal' AND owner_id = auth.uid())
        OR (board_type = 'collective' AND public.is_dreamscape_admin())
    );

-- Vision Board Elements (inherit parent board access)
DROP POLICY IF EXISTS "vision_elements_select" ON public.vision_board_elements;
DROP POLICY IF EXISTS "vision_elements_write" ON public.vision_board_elements;

CREATE POLICY "vision_elements_select" ON public.vision_board_elements
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.vision_boards b
            WHERE b.id = vision_board_elements.board_id
            AND (
                (b.board_type = 'personal' AND b.owner_id = auth.uid())
                OR (b.board_type = 'personal' AND b.visibility = 'team')
                OR (b.board_type = 'collective' AND (b.status IN ('active', 'archived') OR public.is_dreamscape_admin()))
            )
        )
    );

CREATE POLICY "vision_elements_write" ON public.vision_board_elements
    FOR ALL TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.vision_boards b
            WHERE b.id = vision_board_elements.board_id
            AND (
                (b.board_type = 'personal' AND b.owner_id = auth.uid())
                OR (b.board_type = 'collective' AND public.is_dreamscape_admin())
            )
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.vision_boards b
            WHERE b.id = vision_board_elements.board_id
            AND (
                (b.board_type = 'personal' AND b.owner_id = auth.uid())
                OR (b.board_type = 'collective' AND public.is_dreamscape_admin())
            )
        )
    );

-- Collective Contributions
DROP POLICY IF EXISTS "vision_contributions_select" ON public.vision_board_contributions;
DROP POLICY IF EXISTS "vision_contributions_insert" ON public.vision_board_contributions;
DROP POLICY IF EXISTS "vision_contributions_update" ON public.vision_board_contributions;
DROP POLICY IF EXISTS "vision_contributions_delete" ON public.vision_board_contributions;

CREATE POLICY "vision_contributions_select" ON public.vision_board_contributions
    FOR SELECT TO authenticated
    USING (status = 'approved' OR contributor_id = auth.uid() OR public.is_dreamscape_admin());

CREATE POLICY "vision_contributions_insert" ON public.vision_board_contributions
    FOR INSERT TO authenticated
    WITH CHECK (
        contributor_id = auth.uid()
        AND EXISTS (SELECT 1 FROM public.vision_boards b WHERE b.id = board_id AND b.board_type = 'collective')
    );

CREATE POLICY "vision_contributions_update" ON public.vision_board_contributions
    FOR UPDATE TO authenticated
    USING (contributor_id = auth.uid() OR public.is_dreamscape_admin())
    WITH CHECK (contributor_id = auth.uid() OR public.is_dreamscape_admin());

CREATE POLICY "vision_contributions_delete" ON public.vision_board_contributions
    FOR DELETE TO authenticated
    USING (contributor_id = auth.uid() OR public.is_dreamscape_admin());

-- Templates
DROP POLICY IF EXISTS "vision_templates_select" ON public.vision_templates;
DROP POLICY IF EXISTS "vision_templates_admin" ON public.vision_templates;
CREATE POLICY "vision_templates_select" ON public.vision_templates FOR SELECT USING (is_active = true OR public.is_dreamscape_admin());
CREATE POLICY "vision_templates_admin" ON public.vision_templates FOR ALL TO authenticated USING (public.is_dreamscape_admin()) WITH CHECK (public.is_dreamscape_admin());

-- Challenges
DROP POLICY IF EXISTS "vision_challenges_select" ON public.vision_challenges;
DROP POLICY IF EXISTS "vision_challenges_insert" ON public.vision_challenges;
DROP POLICY IF EXISTS "vision_challenges_admin" ON public.vision_challenges;
CREATE POLICY "vision_challenges_select" ON public.vision_challenges FOR SELECT TO authenticated USING (is_active = true OR created_by = auth.uid() OR public.is_dreamscape_admin());
CREATE POLICY "vision_challenges_insert" ON public.vision_challenges FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid() OR public.is_dreamscape_admin());
CREATE POLICY "vision_challenges_admin" ON public.vision_challenges FOR ALL TO authenticated USING (public.is_dreamscape_admin()) WITH CHECK (public.is_dreamscape_admin());

-- Board Challenges
DROP POLICY IF EXISTS "vision_board_challenges_owner" ON public.vision_board_challenges;
CREATE POLICY "vision_board_challenges_owner" ON public.vision_board_challenges
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.vision_boards b WHERE b.id = board_id AND b.owner_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM public.vision_boards b WHERE b.id = board_id AND b.owner_id = auth.uid()));

-- Goals & Goal Steps (STRICTLY owner-only; admins cannot inspect private goals)
DROP POLICY IF EXISTS "vision_goals_owner" ON public.vision_goals;
CREATE POLICY "vision_goals_owner" ON public.vision_goals
    FOR ALL TO authenticated
    USING (owner_id = auth.uid())
    WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "vision_goal_steps_owner" ON public.vision_goal_steps;
CREATE POLICY "vision_goal_steps_owner" ON public.vision_goal_steps
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.vision_goals g WHERE g.id = goal_id AND g.owner_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM public.vision_goals g WHERE g.id = goal_id AND g.owner_id = auth.uid()));

-- Comments (only on team-visible or collective boards)
DROP POLICY IF EXISTS "vision_comments_select" ON public.vision_board_comments;
DROP POLICY IF EXISTS "vision_comments_insert" ON public.vision_board_comments;
DROP POLICY IF EXISTS "vision_comments_delete" ON public.vision_board_comments;

CREATE POLICY "vision_comments_select" ON public.vision_board_comments
    FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.vision_boards b
            WHERE b.id = vision_board_comments.board_id
            AND ((b.board_type = 'personal' AND b.visibility = 'team') OR b.board_type = 'collective')
        )
    );

CREATE POLICY "vision_comments_insert" ON public.vision_board_comments
    FOR INSERT TO authenticated
    WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
            SELECT 1 FROM public.vision_boards b
            WHERE b.id = board_id
            AND ((b.board_type = 'personal' AND b.visibility = 'team') OR b.board_type = 'collective')
        )
    );

CREATE POLICY "vision_comments_delete" ON public.vision_board_comments
    FOR DELETE TO authenticated
    USING (user_id = auth.uid() OR public.is_dreamscape_admin());

-- ============================================================================
-- SECURE RPCs
-- ============================================================================

-- 1. Controlled shared-link board access (never exposes private boards)
CREATE OR REPLACE FUNCTION public.get_shared_vision_board(p_token TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_board public.vision_boards%ROWTYPE;
    v_owner_name TEXT;
    v_elements JSONB;
BEGIN
    IF p_token IS NULL OR LENGTH(TRIM(p_token)) < 16 THEN
        RETURN NULL;
    END IF;

    SELECT * INTO v_board
    FROM public.vision_boards
    WHERE share_token = p_token
      AND visibility = 'link'
      AND board_type = 'personal'
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    SELECT display_name INTO v_owner_name
    FROM public.dreamscape_profiles
    WHERE id = v_board.owner_id;

    SELECT COALESCE(jsonb_agg(e ORDER BY e.z_index ASC), '[]'::jsonb) INTO v_elements
    FROM public.vision_board_elements e
    WHERE e.board_id = v_board.id;

    RETURN jsonb_build_object(
        'board', jsonb_build_object(
            'id', v_board.id,
            'title', v_board.title,
            'description', v_board.description,
            'year', v_board.year,
            'theme', v_board.theme,
            'canvas_width', v_board.canvas_width,
            'canvas_height', v_board.canvas_height,
            'background_config', v_board.background_config,
            'owner_display_name', COALESCE(v_owner_name, 'An X Factors Dreamer')
        ),
        'elements', v_elements
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_shared_vision_board(TEXT) TO anon, authenticated;

-- 2. Aggregate-only admin statistics (never leaks private board/goal contents)
CREATE OR REPLACE FUNCTION public.get_dreamscape_admin_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF NOT public.is_dreamscape_admin() THEN
        RAISE EXCEPTION 'Forbidden: admin access required';
    END IF;

    RETURN jsonb_build_object(
        'members_with_boards', (SELECT COUNT(DISTINCT owner_id) FROM public.vision_boards WHERE board_type = 'personal'),
        'shared_boards', (SELECT COUNT(*) FROM public.vision_boards WHERE board_type = 'personal' AND visibility = 'team'),
        'pending_contributions', (SELECT COUNT(*) FROM public.vision_board_contributions WHERE status = 'pending'),
        'approved_contributions', (SELECT COUNT(*) FROM public.vision_board_contributions WHERE status = 'approved'),
        'active_goals', (SELECT COUNT(*) FROM public.vision_goals WHERE status = 'in_progress'),
        'completed_goals', (SELECT COUNT(*) FROM public.vision_goals WHERE status = 'completed')
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_dreamscape_admin_stats() TO authenticated;

-- ============================================================================
-- STORAGE BUCKET: vision-board-assets (PRIVATE)
-- Path structure: {auth.uid()}/{board_id}/{filename}
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'vision-board-assets',
    'vision-board-assets',
    false,
    5242880,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "dreamscape_assets_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "dreamscape_assets_select" ON storage.objects;
DROP POLICY IF EXISTS "dreamscape_assets_delete_own" ON storage.objects;

CREATE POLICY "dreamscape_assets_insert_own" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'vision-board-assets'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "dreamscape_assets_select" ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'vision-board-assets'
        AND (
            (storage.foldername(name))[1] = auth.uid()::text
            OR EXISTS (
                SELECT 1 FROM public.vision_boards b
                WHERE b.id::text = (storage.foldername(name))[2]
                  AND (b.visibility = 'team' OR b.board_type = 'collective')
            )
        )
    );

CREATE POLICY "dreamscape_assets_delete_own" ON storage.objects
    FOR DELETE TO authenticated
    USING (
        bucket_id = 'vision-board-assets'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

-- ============================================================================
-- ADMIN PROMOTION HELPER (Run manually once after you sign up)
-- Replace with your email address:
--
-- UPDATE public.dreamscape_profiles
-- SET role = 'admin'
-- WHERE id = (SELECT id FROM auth.users WHERE email = 'you@example.com');
-- ============================================================================
