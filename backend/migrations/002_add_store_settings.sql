-- Additive migration: stores non-secret admin preferences in a singleton row.
-- Provider credentials remain in backend environment configuration.
CREATE TABLE IF NOT EXISTS store_settings (
  id INT NOT NULL DEFAULT 1,
  settings_json JSON NOT NULL,
  updated_by_id INT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_store_settings_updated_by
    FOREIGN KEY (updated_by_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
