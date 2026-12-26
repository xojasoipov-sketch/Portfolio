-- Lessons can carry a PDF guide; a newcomer's answers to the welcome questions
-- are kept with their course row (one option index per question, in order).
alter table public.xbot_course_lessons add column if not exists pdf text;
alter table public.xbot_course_members add column if not exists answers int[] not null default '{}';
