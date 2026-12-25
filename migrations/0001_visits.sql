-- One row per page per day. WITHOUT ROWID keeps each count to a single row write.
CREATE TABLE page_days (
  day TEXT NOT NULL,
  page TEXT NOT NULL,
  views INTEGER NOT NULL DEFAULT 0,
  visits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, page)
) WITHOUT ROWID;
