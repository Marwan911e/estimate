-- The "Product Manager" role is now called "Product" (Goal.ROLES), so rename it in stored rows.
UPDATE app_user SET goal_role = 'Product' WHERE goal_role = 'Product Manager';
UPDATE interview_session SET goal_role = 'Product' WHERE goal_role = 'Product Manager';
UPDATE evaluation SET goal_role = 'Product' WHERE goal_role = 'Product Manager';
