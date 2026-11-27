-- =============================================================================
-- SPLD SAFETY - Migration 003: Dynamic Dropdown Options & Enhancements
-- Forward-only, idempotent, non-destructive migration
-- Preserves all existing finding, evidence, history, and admin records.
-- =============================================================================

BEGIN;

-- -----------------------------------------------------------------------------
-- 1. LOOKUP TABLE: finding_category_options
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS finding_category_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    label VARCHAR(100) NOT NULL,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 100,
    created_by_admin_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finding_category_options_code_lower
    ON finding_category_options (LOWER(code));
CREATE UNIQUE INDEX IF NOT EXISTS idx_finding_category_options_label_lower
    ON finding_category_options (LOWER(label));

-- -----------------------------------------------------------------------------
-- 2. LOOKUP TABLE: hazard_category_options
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS hazard_category_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    label VARCHAR(100) NOT NULL,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 100,
    created_by_admin_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_hazard_category_options_code_lower
    ON hazard_category_options (LOWER(code));
CREATE UNIQUE INDEX IF NOT EXISTS idx_hazard_category_options_label_lower
    ON hazard_category_options (LOWER(label));

-- -----------------------------------------------------------------------------
-- 3. LOOKUP TABLE: risk_level_options (with severity_band mapping)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS risk_level_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) NOT NULL UNIQUE,
    label VARCHAR(100) NOT NULL,
    severity_band VARCHAR(20) NOT NULL,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 100,
    created_by_admin_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_risk_level_options_severity_band CHECK (
        severity_band IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_risk_level_options_code_lower
    ON risk_level_options (LOWER(code));
CREATE UNIQUE INDEX IF NOT EXISTS idx_risk_level_options_label_lower
    ON risk_level_options (LOWER(label));

-- -----------------------------------------------------------------------------
-- 4. SEED CANONICAL INITIAL OPTIONS (idempotent)
-- -----------------------------------------------------------------------------
INSERT INTO finding_category_options (code, label, is_system, is_active, sort_order)
VALUES
    ('UNSAFE_CONDITION', 'Unsafe Condition', TRUE, TRUE, 1),
    ('UNSAFE_ACTION', 'Unsafe Action', TRUE, TRUE, 2),
    ('IMPROVEMENT_OPPORTUNITY', 'Improvement Opportunity', TRUE, TRUE, 3)
ON CONFLICT (code) DO NOTHING;

INSERT INTO hazard_category_options (code, label, is_system, is_active, sort_order)
VALUES
    ('PHYSICAL', 'Physical', TRUE, TRUE, 1),
    ('CHEMICAL', 'Chemical', TRUE, TRUE, 2),
    ('BIOLOGICAL', 'Biological', TRUE, TRUE, 3),
    ('ERGONOMIC', 'Ergonomic', TRUE, TRUE, 4),
    ('ENVIRONMENTAL', 'Environmental', TRUE, TRUE, 5)
ON CONFLICT (code) DO NOTHING;

INSERT INTO risk_level_options (code, label, severity_band, is_system, is_active, sort_order)
VALUES
    ('LOW', 'Low', 'LOW', TRUE, TRUE, 1),
    ('MEDIUM', 'Medium', 'MEDIUM', TRUE, TRUE, 2),
    ('HIGH', 'High', 'HIGH', TRUE, TRUE, 3),
    ('CRITICAL', 'Critical', 'CRITICAL', TRUE, TRUE, 4)
ON CONFLICT (code) DO NOTHING;

-- -----------------------------------------------------------------------------
-- 5. BACKFILL ANY LEGACY VALUES PRESENT IN findings TABLE (zero data loss)
-- -----------------------------------------------------------------------------
DO $$
BEGIN
    -- Backfill finding_category values if any unexpected historical value exists
    INSERT INTO finding_category_options (code, label, is_system, is_active, sort_order)
    SELECT DISTINCT f.finding_category, INITCAP(REPLACE(f.finding_category, '_', ' ')), FALSE, TRUE, 50
    FROM findings f
    WHERE f.finding_category IS NOT NULL
      AND NOT EXISTS (
          SELECT 1 FROM finding_category_options o WHERE LOWER(o.code) = LOWER(f.finding_category)
      )
    ON CONFLICT (code) DO NOTHING;

    -- Backfill hazard_category values if any unexpected historical value exists
    INSERT INTO hazard_category_options (code, label, is_system, is_active, sort_order)
    SELECT DISTINCT f.hazard_category, INITCAP(REPLACE(f.hazard_category, '_', ' ')), FALSE, TRUE, 50
    FROM findings f
    WHERE f.hazard_category IS NOT NULL
      AND NOT EXISTS (
          SELECT 1 FROM hazard_category_options o WHERE LOWER(o.code) = LOWER(f.hazard_category)
      )
    ON CONFLICT (code) DO NOTHING;

    -- Backfill risk_level values if any unexpected historical value exists
    INSERT INTO risk_level_options (code, label, severity_band, is_system, is_active, sort_order)
    SELECT DISTINCT
        f.risk_level,
        INITCAP(REPLACE(f.risk_level, '_', ' ')),
        CASE
            WHEN UPPER(f.risk_level) IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') THEN UPPER(f.risk_level)
            ELSE 'MEDIUM'
        END,
        FALSE,
        TRUE,
        50
    FROM findings f
    WHERE f.risk_level IS NOT NULL
      AND NOT EXISTS (
          SELECT 1 FROM risk_level_options o WHERE LOWER(o.code) = LOWER(f.risk_level)
      )
    ON CONFLICT (code) DO NOTHING;
END $$;

-- -----------------------------------------------------------------------------
-- 6. MIGRATE findings COLUMNS FROM HARDCODED CHECK CONSTRAINTS TO LOOKUP FKs
-- -----------------------------------------------------------------------------
DO $$
BEGIN
    -- Expand risk_level column length from VARCHAR(20) to VARCHAR(50) for custom options
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'findings' AND column_name = 'risk_level'
          AND character_maximum_length < 50
    ) THEN
        ALTER TABLE findings ALTER COLUMN risk_level TYPE VARCHAR(50);
    END IF;

    -- Drop static CHECK constraints on dynamic dropdown columns
    ALTER TABLE findings DROP CONSTRAINT IF EXISTS chk_findings_category;
    ALTER TABLE findings DROP CONSTRAINT IF EXISTS chk_findings_hazard;
    ALTER TABLE findings DROP CONSTRAINT IF EXISTS chk_findings_risk_level;

    -- Add Foreign Key references enforcing referential integrity without deleting history
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = 'public' AND table_name = 'findings' AND constraint_name = 'fk_findings_finding_category'
    ) THEN
        ALTER TABLE findings
            ADD CONSTRAINT fk_findings_finding_category
            FOREIGN KEY (finding_category) REFERENCES finding_category_options(code)
            ON UPDATE CASCADE ON DELETE RESTRICT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = 'public' AND table_name = 'findings' AND constraint_name = 'fk_findings_hazard_category'
    ) THEN
        ALTER TABLE findings
            ADD CONSTRAINT fk_findings_hazard_category
            FOREIGN KEY (hazard_category) REFERENCES hazard_category_options(code)
            ON UPDATE CASCADE ON DELETE RESTRICT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints
        WHERE table_schema = 'public' AND table_name = 'findings' AND constraint_name = 'fk_findings_risk_level'
    ) THEN
        ALTER TABLE findings
            ADD CONSTRAINT fk_findings_risk_level
            FOREIGN KEY (risk_level) REFERENCES risk_level_options(code)
            ON UPDATE CASCADE ON DELETE RESTRICT;
    END IF;
END $$;

COMMIT;
