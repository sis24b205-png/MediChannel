BEGIN;

ALTER TABLE public.users
ADD COLUMN token_version BIGINT NOT NULL DEFAULT 0;

ALTER TABLE public.users
ADD CONSTRAINT chk_users_token_version
CHECK (token_version >= 0);

COMMIT;
