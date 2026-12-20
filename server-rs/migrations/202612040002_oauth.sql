CREATE TABLE oauth_identities (
    provider TEXT NOT NULL CHECK (provider IN ('google', 'x', 'telegram')),
    subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 255),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (provider, subject)
);

CREATE INDEX oauth_identities_user_idx ON oauth_identities (user_id);

CREATE TABLE oauth_attempts (
    state_hash TEXT PRIMARY KEY,
    provider TEXT NOT NULL CHECK (provider IN ('google', 'x', 'telegram')),
    browser_hash TEXT NOT NULL,
    verifier TEXT NOT NULL,
    nonce TEXT NOT NULL,
    return_to TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX oauth_attempts_expiry_idx ON oauth_attempts (expires_at);
