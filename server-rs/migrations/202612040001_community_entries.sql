ALTER TABLE users ADD COLUMN display_name TEXT
    CHECK (char_length(display_name) BETWEEN 2 AND 32);

CREATE TABLE community_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    resource TEXT NOT NULL,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id UUID,
    anchor JSONB,
    body TEXT NOT NULL CHECK (char_length(body) <= 2000),
    is_public BOOLEAN NOT NULL DEFAULT false,
    legacy_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (resource, id),
    UNIQUE (user_id, resource, legacy_id),
    FOREIGN KEY (resource, parent_id) REFERENCES community_entries(resource, id) ON DELETE CASCADE,
    CHECK (anchor IS NOT NULL OR char_length(body) > 0),
    CHECK (parent_id IS NULL OR (anchor IS NULL AND is_public)),
    CHECK (anchor IS NOT NULL OR is_public)
);

CREATE INDEX community_entries_page_idx
    ON community_entries (resource, parent_id, created_at DESC, id DESC);
CREATE INDEX community_entries_owner_idx
    ON community_entries (user_id, created_at DESC, id DESC);
