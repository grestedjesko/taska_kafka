SELECT 'CREATE DATABASE auth_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'auth_db')\gexec
SELECT 'CREATE DATABASE listing_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'listing_db')\gexec
SELECT 'CREATE DATABASE moderation_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'moderation_db')\gexec
SELECT 'CREATE DATABASE promotion_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'promotion_db')\gexec
SELECT 'CREATE DATABASE review_db' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'review_db')\gexec
