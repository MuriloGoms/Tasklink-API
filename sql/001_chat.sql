ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'text',
  ADD COLUMN IF NOT EXISTS mission_id integer REFERENCES missions(mission_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS attachment_url text,
  ADD COLUMN IF NOT EXISTS attachment_name text;

CREATE INDEX IF NOT EXISTS messages_pair_idx ON messages (sender_id, receiver_id, message_id);
CREATE INDEX IF NOT EXISTS messages_receiver_idx ON messages (receiver_id, sender_id, message_id);
