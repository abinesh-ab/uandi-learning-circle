-- ============================================================================
-- THE X FACTORS — DREAMSCAPE 2.0 PHASE 1
-- Adds: Format/Size, Word of Year, Life Areas, Commitment, Percentage coords,
--       and Separate View Password vs Edit Key enforcement.
-- Safe, idempotent migration.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Extend vision_boards for Dreamscape 2.0
ALTER TABLE public.vision_boards ADD COLUMN IF NOT EXISTS format TEXT NOT NULL DEFAULT 'a4';
ALTER TABLE public.vision_boards ADD COLUMN IF NOT EXISTS word_of_year TEXT DEFAULT '';
ALTER TABLE public.vision_boards ADD COLUMN IF NOT EXISTS life_areas JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.vision_boards ADD COLUMN IF NOT EXISTS commitment JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.vision_boards ADD COLUMN IF NOT EXISTS has_edit_key BOOLEAN NOT NULL DEFAULT false;

-- 2. Extend vision_board_secrets to support SEPARATE view password & edit key
ALTER TABLE public.vision_board_secrets ADD COLUMN IF NOT EXISTS edit_key_hash TEXT;
ALTER TABLE public.vision_board_secrets ALTER COLUMN password_hash DROP NOT NULL;

-- 3. Update list_dreamscape_board_summaries to include format & has_edit_key
CREATE OR REPLACE FUNCTION public.list_dreamscape_board_summaries(p_lc_slug TEXT)
RETURNS TABLE (
    id UUID,
    member_key TEXT,
    member_name TEXT,
    title TEXT,
    is_protected BOOLEAN,
    has_edit_key BOOLEAN,
    visibility TEXT,
    format TEXT,
    word_of_year TEXT,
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
        b.has_edit_key,
        b.visibility,
        b.format,
        CASE WHEN b.is_protected THEN '' ELSE COALESCE(b.word_of_year, '') END AS word_of_year,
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

-- 4. Unlock board with view password AND/OR edit key (returns can_edit flag!)
CREATE OR REPLACE FUNCTION public.unlock_protected_vision_board(
    p_board_id UUID,
    p_password TEXT DEFAULT '',
    p_edit_key TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_board public.vision_boards%ROWTYPE;
    v_secret public.vision_board_secrets%ROWTYPE;
    v_elements JSONB;
    v_can_view BOOLEAN := false;
    v_can_edit BOOLEAN := false;
BEGIN
    SELECT * INTO v_board FROM public.vision_boards WHERE id = p_board_id AND board_type = 'personal';
    IF NOT FOUND THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Board not found');
    END IF;

    SELECT * INTO v_secret FROM public.vision_board_secrets WHERE board_id = p_board_id;

    IF NOT v_board.is_protected THEN
        v_can_view := true;
    ELSE
        IF v_secret.password_hash IS NOT NULL AND crypt(COALESCE(p_password, ''), v_secret.password_hash) = v_secret.password_hash THEN
            v_can_view := true;
        END IF;
    END IF;

    -- Edit key also grants view + edit access
    IF v_board.has_edit_key AND v_secret.edit_key_hash IS NOT NULL THEN
        IF crypt(COALESCE(p_edit_key, ''), v_secret.edit_key_hash) = v_secret.edit_key_hash THEN
            v_can_view := true;
            v_can_edit := true;
        END IF;
    ELSIF NOT v_board.has_edit_key AND v_can_view THEN
        v_can_edit := true;
    END IF;

    IF NOT v_can_view THEN
        RETURN jsonb_build_object('ok', false, 'error', 'Incorrect password');
    END IF;

    SELECT COALESCE(jsonb_agg(e ORDER BY e.z_index ASC), '[]'::jsonb)
    INTO v_elements
    FROM public.vision_board_elements e
    WHERE e.board_id = p_board_id;

    RETURN jsonb_build_object(
        'ok', true,
        'can_edit', v_can_edit,
        'board', to_jsonb(v_board),
        'elements', v_elements
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.unlock_protected_vision_board(UUID, TEXT, TEXT) TO anon, authenticated;

-- 5. Save personal board with separate view password & edit key enforcement
CREATE OR REPLACE FUNCTION public.save_personal_vision_board_v2(
    p_board_id UUID,
    p_member_key TEXT,
    p_member_name TEXT,
    p_lc_slug TEXT,
    p_title TEXT,
    p_format TEXT,
    p_word_of_year TEXT,
    p_life_areas JSONB,
    p_commitment JSONB,
    p_background_config JSONB,
    p_thumbnail_url TEXT,
    p_reflection JSONB,
    p_elements JSONB,
    p_protect BOOLEAN,
    p_new_password TEXT,
    p_new_edit_key TEXT,
    p_current_edit_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_existing public.vision_boards%ROWTYPE;
    v_secret public.vision_board_secrets%ROWTYPE;
    v_board_id UUID;
    v_is_protected BOOLEAN;
    v_has_edit_key BOOLEAN;
    v_visibility TEXT;
    v_elem JSONB;
    v_idx INTEGER := 0;
BEGIN
    SELECT * INTO v_existing FROM public.vision_boards WHERE id = p_board_id;

    IF FOUND THEN
        SELECT * INTO v_secret FROM public.vision_board_secrets WHERE board_id = p_board_id;
        IF v_existing.has_edit_key AND v_secret.edit_key_hash IS NOT NULL THEN
            IF crypt(COALESCE(p_current_edit_key, ''), v_secret.edit_key_hash) <> v_secret.edit_key_hash THEN
                RETURN jsonb_build_object('ok', false, 'error', 'Valid edit key is required to save changes.');
            END IF;
        END IF;

        v_board_id := p_board_id;
        v_is_protected := COALESCE(p_protect, v_existing.is_protected);
        v_has_edit_key := CASE WHEN p_new_edit_key IS NOT NULL AND LENGTH(p_new_edit_key) >= 4 THEN true ELSE v_existing.has_edit_key END;
        v_visibility := CASE WHEN v_is_protected THEN 'protected' ELSE 'open' END;

        UPDATE public.vision_boards
        SET
            title = COALESCE(NULLIF(TRIM(p_title), ''), v_existing.title),
            format = COALESCE(NULLIF(TRIM(p_format), ''), v_existing.format),
            word_of_year = COALESCE(p_word_of_year, v_existing.word_of_year),
            life_areas = COALESCE(p_life_areas, v_existing.life_areas),
            commitment = COALESCE(p_commitment, v_existing.commitment),
            background_config = COALESCE(p_background_config, v_existing.background_config),
            thumbnail_url = CASE WHEN v_is_protected THEN '' ELSE COALESCE(p_thumbnail_url, v_existing.thumbnail_url) END,
            reflection = COALESCE(p_reflection, v_existing.reflection),
            is_protected = v_is_protected,
            has_edit_key = v_has_edit_key,
            visibility = v_visibility,
            version = v_existing.version + 1,
            updated_at = NOW()
        WHERE id = v_board_id;
    ELSE
        v_board_id := COALESCE(p_board_id, gen_random_uuid());
        v_is_protected := COALESCE(p_protect, false);
        v_has_edit_key := (p_new_edit_key IS NOT NULL AND LENGTH(p_new_edit_key) >= 4);
        v_visibility := CASE WHEN v_is_protected THEN 'protected' ELSE 'open' END;

        INSERT INTO public.vision_boards (
            id, member_key, member_name, lc_slug, title, format, word_of_year,
            life_areas, commitment, board_type, visibility, is_protected, has_edit_key,
            background_config, thumbnail_url, reflection, version
        )
        VALUES (
            v_board_id, p_member_key, p_member_name, COALESCE(p_lc_slug, 'the-x-factors'),
            COALESCE(NULLIF(TRIM(p_title), ''), 'My Vision'),
            COALESCE(NULLIF(TRIM(p_format), ''), 'a4'),
            COALESCE(p_word_of_year, ''),
            COALESCE(p_life_areas, '[]'::jsonb),
            COALESCE(p_commitment, '{}'::jsonb),
            'personal', v_visibility, v_is_protected, v_has_edit_key,
            COALESCE(p_background_config, '{"type":"paper","color":"#F8F5ED","pattern":"dots"}'::jsonb),
            CASE WHEN v_is_protected THEN '' ELSE COALESCE(p_thumbnail_url, '') END,
            COALESCE(p_reflection, '{}'::jsonb), 1
        );
    END IF;

    -- Store/update hashes
    IF v_is_protected OR v_has_edit_key THEN
        INSERT INTO public.vision_board_secrets (board_id, password_hash, edit_key_hash, updated_at)
        VALUES (
            v_board_id,
            CASE WHEN v_is_protected AND p_new_password IS NOT NULL AND LENGTH(p_new_password) >= 4 THEN crypt(p_new_password, gen_salt('bf', 10)) ELSE v_secret.password_hash END,
            CASE WHEN p_new_edit_key IS NOT NULL AND LENGTH(p_new_edit_key) >= 4 THEN crypt(p_new_edit_key, gen_salt('bf', 10)) ELSE v_secret.edit_key_hash END,
            NOW()
        )
        ON CONFLICT (board_id) DO UPDATE
        SET
            password_hash = CASE WHEN NOT v_is_protected THEN NULL WHEN p_new_password IS NOT NULL AND LENGTH(p_new_password) >= 4 THEN crypt(p_new_password, gen_salt('bf', 10)) ELSE public.vision_board_secrets.password_hash END,
            edit_key_hash = CASE WHEN p_new_edit_key IS NOT NULL AND LENGTH(p_new_edit_key) >= 4 THEN crypt(p_new_edit_key, gen_salt('bf', 10)) ELSE public.vision_board_secrets.edit_key_hash END,
            updated_at = NOW();
    ELSE
        DELETE FROM public.vision_board_secrets WHERE board_id = v_board_id;
    END IF;

    -- Replace elements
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
                COALESCE((v_elem->>'position_x')::numeric, 10),
                COALESCE((v_elem->>'position_y')::numeric, 10),
                COALESCE((v_elem->>'width')::numeric, 24),
                COALESCE((v_elem->>'height')::numeric, 24),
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
        'has_edit_key', v_has_edit_key,
        'visibility', v_visibility
    );
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_personal_vision_board_v2(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, JSONB, JSONB, TEXT, JSONB, JSONB, BOOLEAN, TEXT, TEXT, TEXT) TO anon, authenticated;
