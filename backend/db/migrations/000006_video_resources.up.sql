-- Lesson resources: links and uploaded files shown under a video, as [{title, url, kind}].
ALTER TABLE videos ADD COLUMN resources jsonb NOT NULL DEFAULT '[]';
