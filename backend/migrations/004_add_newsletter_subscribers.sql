-- Additive migration: newsletter sign-up records. Email delivery is configured separately.
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id INT NOT NULL AUTO_INCREMENT,
  email VARCHAR(254) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  subscribed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_newsletter_subscribers_email (email)
) ENGINE=InnoDB;
