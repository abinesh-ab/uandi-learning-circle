-- ============================================================================
-- THE X FACTORS — DREAMSCAPE UPDATE 01
-- Open Access + Optional Server-Side Password Protection + Shared LC Vision Board
-- + Goals & Checklists + Action Space
-- Safe, idempotent migration (run AFTER or INSTEAD OF dreamscape_schema.sql)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Ensure base tables exist with member-based ownership (no auth.users required)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_boards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID,                                        -- legacy nullable
    member_key TEXT,                                      -- existing team member unique id (e.g. 'aravinth', 'mr-aatmika')
    member_name TEXT,                                     -- display name snapshot from existing roster
    title TEXT NOT NULL DEFAULT 'My Vision',
    description TEXT DEFAULT '',
    board_type TEXT NOT NULL DEFAULT 'personal' CHECK (board_type IN ('personal', 'collective')),
    visibility TEXT NOT NULL DEFAULT 'open' CHECK (visibility IN ('open', 'protected', 'private', 'team', 'link')),
    is_protected BOOLEAN NOT NULL DEFAULT false,
    share_token TEXT UNIQUE,
    year INTEGER DEFAULT EXTRACT(YEAR FROM NOW())::INTEGER,
    theme TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft', 'active', 'archived')),
    thumbnail_url TEXT DEFAULT '',
    canvas_width INTEGER NOT NULL DEFAULT 1200,
    canvas_height INTEGER NOT NULL DEFAULT 800,
    background_config JSONB NOT NULL DEFAULT '{"type":"paper","color":"#F8F5ED","pattern":"dots"}'::jsonb,
    reflection JSONB NOT NULL DEFAULT '{}'::jsonb,
    lc_slug TEXT NOT NULL DEFAULT 'the-x-factors',
    version INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safely add new columns if vision_boards already existed from Phase 1
ALTER TABLE public.vision_boards ADD COLUMN IF NOT EXISTS member_key TEXT;
ALTER TABLE public.vision_boards ADD COLUMN IF NOT EXISTS member_name TEXT;
ALTER TABLE public.vision_boards ADD COLUMN IF NOT EXISTS is_protected BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.vision_boards ADD COLUMN IF NOT EXISTS version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE public.vision_boards ALTER COLUMN owner_id DROP NOT NULL;

-- Relax visibility CHECK constraint to include 'open' and 'protected'
DO $$
BEGIN
    ALTER TABLE public.vision_boards DROP CONSTRAINT IF EXISTS vision_boards_visibility_check;
    ALTER TABLE public.vision_boards ADD CONSTRAINT vision_boards_visibility_check
        CHECK (visibility IN ('open', 'protected', 'private', 'team', 'link'));
    ALTER TABLE public.vision_boards DROP CONSTRAINT IF EXISTS personal_board_requires_owner;
EXCEPTION WHEN others THEN
    NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_vision_boards_member ON public.vision_boards(lc_slug, member_key);
CREATE INDEX IF NOT EXISTS idx_vision_boards_collective ON public.vision_boards(lc_slug, board_type);

-- ----------------------------------------------------------------------------
-- 2. PASSWORD SECRETS TABLE (NO public SELECT/INSERT/UPDATE/DELETE policies!)
--    Only SECURITY DEFINER RPCs can read/write bcrypt hashes.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_board_secrets (
    board_id UUID PRIMARY KEY REFERENCES public.vision_boards(id) ON DELETE CASCADE,
    password_hash TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.vision_board_secrets ENABLE ROW LEVEL SECURITY;
-- Intentionally NO policies created -> blocks ALL direct REST API access!

-- ----------------------------------------------------------------------------
-- 3. ELEMENTS TABLE (supports 'checklist' too!)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_board_elements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id UUID NOT NULL REFERENCES public.vision_boards(id) ON DELETE CASCADE,
    element_type TEXT NOT NULL,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    position_x NUMERIC NOT NULL DEFAULT 100,
    position_y NUMERIC NOT NULL DEFAULT 100,
    width NUMERIC NOT NULL DEFAULT 220,
    height NUMERIC NOT NULL DEFAULT 220,
    rotation NUMERIC NOT NULL DEFAULT 0,
    z_index INTEGER NOT NULL DEFAULT 0,
    author_name TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.vision_board_elements ADD COLUMN IF NOT EXISTS author_name TEXT DEFAULT '';
DO $$
BEGIN
    ALTER TABLE public.vision_board_elements DROP CONSTRAINT IF EXISTS vision_board_elements_element_type_check;
    ALTER TABLE public.vision_board_elements ADD CONSTRAINT vision_board_elements_element_type_check
        CHECK (element_type IN ('image', 'text', 'sticker', 'frame', 'note', 'tape', 'checklist'));
EXCEPTION WHEN others THEN
    NULL;
END $$;

CREATE INDEX IF NOT EXISTS idx_vision_elements_board ON public.vision_board_elements(board_id, z_index);

-- ----------------------------------------------------------------------------
-- 4. ACTION SPACE GOALS (member-keyed for open-access mode)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vision_goals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID,
    member_key TEXT,
    lc_slug TEXT NOT NULL DEFAULT 'the-x-factors',
    board_id UUID REFERENCES public.vision_boards(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    category TEXT DEFAULT 'Learning & Growth',
    target_date TEXT,
    progress NUMERIC NOT NULL DEFAULT 0,
    progress_target NUMERIC NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('not_started', 'in_progress', 'completed', 'archived')),
    reflection TEXT DEFAULT '',
    steps JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.vision_goals ADD COLUMN IF NOT EXISTS member_key TEXT;
ALTER TABLE public.vision_goals ADD COLUMN IF NOT EXISTS lc_slug TEXT NOT NULL DEFAULT 'the-x-factors';
ALTER TABLE public.vision_goals ADD COLUMN IF NOT EXISTS steps JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.vision_goals ALTER COLUMN owner_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_vision_goals_member ON public.vision_goals(lc_slug, member_key);

-- ----------------------------------------------------------------------------
-- 5. RLS: Protected personal boards are NEVER directly readable via REST API!
--    Open personal boards & Collective LC Vision Boards are readable directly.
--    All protected board reads/writes MUST pass password verification inside RPCs.
-- ----------------------------------------------------------------------------
ALTER TABLE public.vision_boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_board_elements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vision_goals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "vision_boards_select" ON public.vision_boards;
DROP POLICY IF EXISTS "vision_boards_insert" ON public.vision_boards;
DROP POLICY IF EXISTS "vision_boards_update" ON public.vision_boards;
DROP POLICY IF EXISTS "vision_boards_delete" ON public.vision_boards;
DROP POLICY IF EXISTS "vb_open_select" ON public.vision_boards;
DROP POLICY IF EXISTS "vb_open_insert" ON public.vision_boards;
DROP POLICY IF EXISTS "vb_open_update" ON public.vision_boards;
DROP POLICY IF EXISTS "vb_open_delete" ON public.vision_boards;

-- Direct SELECT only returns non-protected boards (open or collective)
CREATE POLICY "vb_open_select" ON public.vision_boards
    FOR SELECT USING (
        is_protected = false
        AND visibility IN ('open', 'team')
        OR board_type = 'collective'
    );

-- Anyone can create a non-protected board directly (protected boards go through RPC)
CREATE POLICY "vb_open_insert" ON public.vision_boards
    FOR INSERT WITH CHECK (
        is_protected = false
        AND visibility IN ('open', 'team')
        OR board_type = 'collective'
    );

CREATE POLICY "vb_open_update" ON public.vision_boards
    FOR UPDATE USING (
        (is_protected = false AND visibility IN ('open', 'team'))
        OR board_type = 'collective'
    )
    WITH CHECK (
        (is_protected = false AND visibility IN ('open', 'team'))
        OR board_type = 'collective'
    );

CREATE POLICY "vb_open_delete" ON public.vision_boards
    FOR DELETE USING (
        is_protected = false
        AND board_type = 'personal'
    );

-- Elements: direct access ONLY for open/collective boards (never protected!)
DROP POLICY IF EXISTS "vision_elements_select" ON public.vision_board_elements;
DROP POLICY IF EXISTS "vision_elements_write" ON public.vision_board_elements;
DROP POLICY IF EXISTS "vbe_open_select" ON public.vision_board_elements;
DROP POLICY IF EXISTS "vbe_open_write" ON public.vision_board_elements;

CREATE POLICY "vbe_open_select" ON public.vision_board_elements
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.vision_boards b
            WHERE b.id = vision_board_elements.board_id
              AND ((b.is_protected = false AND b.visibility IN ('open', 'team')) OR b.board_type = 'collective')
        )
    );

CREATE POLICY "vbe_open_write" ON public.vision_board_elements
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public.vision_boards b
            WHERE b.id = vision_board_elements.board_id
              AND ((b.is_protected = false AND b.visibility IN ('open', 'team')) OR b.board_type = 'collective')
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.vision_boards b
            WHERE b.id = vision_board_elements.board_id
              AND ((b.is_protected = false AND b.visibility IN ('open', 'team')) OR b.board_type = 'collective')
        )
    );

-- Goals: member-keyed open access for Action Space (optional; personal boards protected via password)
DROP POLICY IF EXISTS "vision_goals_owner" ON public.vision_goals;
DROP POLICY IF EXISTS "vg_open_access" ON public.vision_goals;
CREATE POLICY "vg_open_access" ON public.vision_goals FOR ALL USING (true) WITH CHECK (true);

-- ----------------------------------------------------------------------------
-- 6. SECURITY DEFINER RPCs (Safe summaries, bcrypt password protection, collective sync)
-- ----------------------------------------------------------------------------

-- A. Safe board summary list for My Vision member cards (NO content, NO thumbnail if protected, NO hash)
CREATE OR REPLACE FUNCTION public.list_dreamscape_board_summaries(p_lc_slug TEXT)
RETURNS TABLE (
    id UUID,
    member_key TEXT,
    member_name TEXT,
    title TEXT,
    is_protected BOOLEAN,
    visibility TEXT,
    thumbnail_url TEXT,
    updated_at TIMESTAMPTZ,
    year INTEGER
)
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT
        b.id,
        b.member_key,
        b.member_name,
        CASE WHEN b.is_protected THEN 'Protected Vision' ELSE b.title END AS title,
        b.is_protected,
        b.visibility,
        CASE WHEN b.is_protected THEN '' ELSE COALESCE(b.thumbnail_url, '') END AS thumbnail_url,
        b.updated_at,
        b.year
    FROM public.vision_boards b
    WHERE b.lc_slug = p_lc_slug
      AND b.board_type = 'personal'
      AND b.status <> 'archived'
    ORDER BY b.updated_at DESC;
$$;

GRANT EXECUTE ON FUNCTION public.list_dreamscape_board_summaries(TEXT) TO anon, authenticated;

-- B. Unlock a protected board using server-side bcrypt verification (returns board + elements ONLY on match)
CREATE OR REPLACE FUNCTION public.unlock_protected_vision_board(p_board_id UUID, p_password TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_board public.vision_boards%ROWTYPE;
    v_hash TEXT;
    v_elements JSONB;
BEGIN
    SELECT * INTO v_board FROM public.vision_boards WHERE id = p_board_id AND board_type = 'personal';
    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Board not found');
    END IF;

    IF v_board.is_protected THEN
        SELECT password_hash INTO v_hash FROM public.vision_board_secrets WHERE board_id = p_board_id;
        IF v_hash IS NULL OR crypt(COALESCE(p_password, ''), v_hash) <> v_hash THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Incorrect password');
        END IF;
    END IF;

    SELECT COALESCE(jsonb_agg(e ORDER BY e.z_index ASC), '[]'::jsonb)
    INTO v_elements
    FROM public.vision_board_elements e
    WHERE e.board_id = p_board_id;

    RETURN jsonb_build_object('ok', true, 'board', to_jsonb(v_board), 'elements', v_elements);
END;
$$;

GRANT EXECUTE ON FUNCTION public.unlock_protected_vision_board(UUID, TEXT) TO anon, authenticated;

-- C. Save / create a personal board (supports open OR bcrypt password-protected!)
CREATE OR REPLACE FUNCTION public.save_personal_vision_board(
    p_board_id UUID,
    p_member_key TEXT,
    p_member_name TEXT,
    p_lc_slug TEXT,
    p_title TEXT,
    p_background_config JSONB,
    p_thumbnail_url TEXT,
    p_reflection JSONB,
    p_elements JSONB,
    p_protect BOOLEAN,
    p_new_password TEXT,
    p_current_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_existing public.vision_boards%ROWTYPE;
    v_hash TEXT;
    v_board_id UUID;
    v_is_protected BOOLEAN;
    v_visibility TEXT;
    v_elem JSONB;
    v_idx INTEGER := 0;
BEGIN
    SELECT * INTO v_existing FROM public.vision_boards WHERE id = p_board_id;

    IF FOUND THEN
        -- Existing protected board requires valid current password!
        IF v_existing.is_protected THEN
            SELECT password_hash INTO v_hash FROM public.vision_board_secrets WHERE board_id = p_board_id;
            IF v_hash IS NULL OR crypt(COALESCE(p_current_password, ''), v_hash) <> v_hash THEN
                RETURN jsonb_build_object('ok', false, 'error', 'Current password is required to save changes.');
            END IF;
        END IF;

        v_board_id := p_board_id;
        v_is_protected := COALESCE(p_protect, v_existing.is_protected);
        v_visibility := CASE WHEN v_is_protected THEN 'protected' ELSE 'open' END;

        UPDATE public.vision_boards
        SET
            title = COALESCE(NULLIF(TRIM(p_title), ''), v_existing.title),
            background_config = COALESCE(p_background_config, v_existing.background_config),
            thumbnail_url = CASE WHEN v_is_protected THEN '' ELSE COALESCE(p_thumbnail_url, v_existing.thumbnail_url) END,
            reflection = COALESCE(p_reflection, v_existing.reflection),
            is_protected = v_is_protected,
            visibility = v_visibility,
            version = v_existing.version + 1,
            updated_at = NOW()
        WHERE id = v_board_id;
    ELSE
        v_board_id := COALESCE(p_board_id, gen_random_uuid());
        v_is_protected := COALESCE(p_protect, false);
        IF v_is_protected AND (p_new_password IS NULL OR LENGTH(p_new_password) < 4) THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Password must be at least 4 characters.');
        END IF;
        v_visibility := CASE WHEN v_is_protected THEN 'protected' ELSE 'open' END;

        INSERT INTO public.vision_boards (
            id, member_key, member_name, lc_slug, title, board_type, visibility,
            is_protected, background_config, thumbnail_url, reflection, version
        )
        VALUES (
            v_board_id, p_member_key, p_member_name, COALESCE(p_lc_slug, 'the-x-factors'),
            COALESCE(NULLIF(TRIM(p_title), ''), 'My Vision'), 'personal', v_visibility,
            v_is_protected,
            COALESCE(p_background_config, '{"type":"paper","color":"#F8F5ED","pattern":"dots"}'::jsonb),
            CASE WHEN v_is_protected THEN '' ELSE COALESCE(p_thumbnail_url, '') END,
            COALESCE(p_reflection, '{}'::jsonb),
            1
        );
    END IF;

    -- Update password secret
    IF v_is_protected THEN
        IF p_new_password IS NOT NULL AND LENGTH(p_new_password) >= 4 THEN
            INSERT INTO public.vision_board_secrets (board_id, password_hash, updated_at)
            VALUES (v_board_id, crypt(p_new_password, gen_salt('bf', 10)), NOW())
            ON CONFLICT (board_id) DO UPDATE
            SET password_hash = EXCLUDED.password_hash, updated_at = NOW();
        END IF;
    ELSE
        DELETE FROM public.vision_board_secrets WHERE board_id = v_board_id;
    END IF;

    -- Replace elements atomically
    DELETE FROM public.vision_board_elements WHERE board_id = v_board_id;
    IF p_elements IS NOT NULL AND jsonb_typeof(p_elements) = 'array' THEN
        FOR v_elem IN SELECT * FROM jsonb_array_elements(p_elements)
        LOOP
            INSERT INTO public.vision_board_elements (
                id, board_id, element_type, content,
                position_x, position_y, width, height, rotation, z_index, author_name
            )
            VALUES (
                COALESCE((v_elem->>'id')::uuid, gen_random_uuid()),
                v_board_id,
                COALESCE(v_elem->>'element_type', 'note'),
                COALESCE(v_elem->'content', '{}'::jsonb),
                COALESCE((v_elem->>'position_x')::numeric, 100),
                COALESCE((v_elem->>'position_y')::numeric, 100),
                COALESCE((v_elem->>'width')::numeric, 220),
                COALESCE((v_elem->>'height')::numeric, 180),
                COALESCE((v_elem->>'rotation')::numeric, 0),
                COALESCE((v_elem->>'z_index')::int, v_idx),
                COALESCE(v_elem->>'author_name', p_member_name)
            );
            v_idx := v_idx + 1;
        END LOOP;
    END IF;

    RETURN jsonb_build_object(
        'ok', true,
        'board_id', v_board_id,
        'is_protected', v_is_protected,
        'visibility', v_visibility
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_personal_vision_board(UUID, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, JSONB, JSONB, BOOLEAN, TEXT, TEXT) TO anon, authenticated;

-- D. Delete a protected personal board (requires password verification)
CREATE OR REPLACE FUNCTION public.delete_personal_vision_board(p_board_id UUID, p_password TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_board public.vision_boards%ROWTYPE;
    v_hash TEXT;
BEGIN
    SELECT * INTO v_board FROM public.vision_boards WHERE id = p_board_id AND board_type = 'personal';
    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Board not found');
    END IF;
    IF v_board.is_protected THEN
        SELECT password_hash INTO v_hash FROM public.vision_board_secrets WHERE board_id = p_board_id;
        IF v_hash IS NULL OR crypt(COALESCE(p_password, ''), v_hash) <> v_hash THEN
            RETURN jsonb_build_object('ok', false, 'error', 'Incorrect password');
        END IF;
    END IF;
    DELETE FROM public.vision_boards WHERE id = p_board_id;
    RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_personal_vision_board(UUID, TEXT) TO anon, authenticated;

-- E. Get or create the ONE shared LC Vision Board for an LC
CREATE OR REPLACE FUNCTION public.get_or_create_collective_board(p_lc_slug TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_board public.vision_boards%ROWTYPE;
    v_elements JSONB;
BEGIN
    SELECT * INTO v_board
    FROM public.vision_boards
    WHERE lc_slug = p_lc_slug AND board_type = 'collective'
    ORDER BY created_at ASC
    LIMIT 1;

    IF NOT FOUND THEN
        INSERT INTO public.vision_boards (
            title, description, board_type, visibility, is_protected, lc_slug,
            background_config, version
        )
        VALUES (
            'LC Vision Board 💙',
            'One team. Many dreams. One shared vision.',
            'collective', 'open', false, COALESCE(p_lc_slug, 'the-x-factors'),
            '{"type":"paper","color":"#F8F5ED","pattern":"dots"}'::jsonb,
            1
        )
        RETURNING * INTO v_board;
    END IF;

    SELECT COALESCE(jsonb_agg(e ORDER BY e.z_index ASC), '[]'::jsonb)
    INTO v_elements
    FROM public.vision_board_elements e
    WHERE e.board_id = v_board.id;

    RETURN jsonb_build_object('board', to_jsonb(v_board), 'elements', v_elements);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_or_create_collective_board(TEXT) TO anon, authenticated;

-- Enable Realtime on collective elements so multiple members see updates cleanly
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'vision_board_elements') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.vision_board_elements;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'vision_boards') THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.vision_boards;
    END IF;
END $$;

-- Ensure storage bucket exists for public/shared uploads (protected boards keep images inline/encrypted or private)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('dreamscape-public-assets', 'dreamscape-public-assets', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "dreamscape_public_upload" ON storage.objects;
DROP POLICY IF EXISTS "dreamscape_public_read" ON storage.objects;
CREATE POLICY "dreamscape_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'dreamscape-public-assets');
CREATE POLICY "dreamscape_public_upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'dreamscape-public-assets');

-- ============================================================================
-- PASSWORD RECOVERY NOTE (No-login model):
-- If a member forgets their board password, an admin with Supabase SQL access
-- can reset protection safely by running:
--
--   DELETE FROM public.vision_board_secrets WHERE board_id = '<board-uuid>';
--   UPDATE public.vision_boards SET is_protected = false, visibility = 'open' WHERE id = '<board-uuid>';
-- ============================================================================
