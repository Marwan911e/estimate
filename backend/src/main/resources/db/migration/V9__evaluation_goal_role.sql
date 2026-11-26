-- The Goal role a Drill was taken under, so the Skill Card can place a custom technology (one that is
-- not in the catalog) on that role's card. Null for older rows; catalog technologies use their area.
ALTER TABLE evaluation ADD COLUMN goal_role VARCHAR(20);
