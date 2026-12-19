-- EduManage — initial schema, RLS policies, helpers and RPCs
-- Multi-tenant school management: schools → profiles (auth users) → students / classes / fees / ...

create extension if not exists pgcrypto with schema extensions;

-- ─────────────────────────────────────────────────────────────
-- Enums
-- ─────────────────────────────────────────────────────────────

create type public.user_role as enum ('admin', 'teacher', 'student', 'parent');
create type public.attendance_status as enum ('present', 'absent', 'tardy');
create type public.fee_status as enum ('pending', 'paid');
create type public.announcement_priority as enum ('normal', 'high', 'urgent');

-- ─────────────────────────────────────────────────────────────
-- Tables
-- ─────────────────────────────────────────────────────────────

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 100),
  subdomain text not null unique check (subdomain ~ '^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$'),
  email text,
  phone text,
  address text,
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  school_id uuid not null references public.schools (id) on delete cascade,
  email text not null,
  first_name text not null check (char_length(trim(first_name)) between 1 and 80),
  last_name text not null check (char_length(trim(last_name)) between 1 and 80),
  role public.user_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, email)
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  profile_id uuid not null unique references public.profiles (id) on delete cascade,
  student_number text not null,
  grade_level text not null,
  date_of_birth date,
  address text,
  created_at timestamptz not null default now(),
  unique (school_id, student_number)
);

create table public.student_parents (
  student_id uuid not null references public.students (id) on delete cascade,
  parent_id uuid not null references public.profiles (id) on delete cascade,
  relationship text,
  created_at timestamptz not null default now(),
  primary key (student_id, parent_id)
);

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  name text not null,
  subject text not null,
  grade_level text not null,
  teacher_id uuid references public.profiles (id) on delete set null,
  room text,
  schedule jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.class_students (
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  primary key (class_id, student_id)
);

create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  title text not null,
  description text not null default '',
  due_date timestamptz not null,
  total_points integer not null check (total_points between 1 and 1000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  date date not null,
  status public.attendance_status not null,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (class_id, student_id, date)
);

create table public.fees (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  title text not null,
  amount numeric(10, 2) not null check (amount > 0),
  due_date date not null,
  status public.fee_status not null default 'pending',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  subject text not null,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  title text not null,
  body text not null,
  priority public.announcement_priority not null default 'normal',
  audience public.user_role[] not null default '{}',
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (cardinality(audience) > 0)
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text not null,
  entity_id text,
  summary text not null,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────

create index profiles_school_role_idx on public.profiles (school_id, role);
create index students_school_idx on public.students (school_id);
create index students_school_grade_idx on public.students (school_id, grade_level);
create index student_parents_parent_idx on public.student_parents (parent_id);
create index classes_school_idx on public.classes (school_id);
create index classes_teacher_idx on public.classes (teacher_id);
create index class_students_student_idx on public.class_students (student_id);
create index assignments_school_idx on public.assignments (school_id);
create index assignments_class_idx on public.assignments (class_id);
create index assignments_due_idx on public.assignments (due_date);
create index attendance_school_idx on public.attendance (school_id);
create index attendance_student_idx on public.attendance (student_id);
create index attendance_class_date_idx on public.attendance (class_id, date);
create index fees_school_idx on public.fees (school_id);
create index fees_student_idx on public.fees (student_id);
create index fees_school_status_due_idx on public.fees (school_id, status, due_date);
create index messages_school_idx on public.messages (school_id);
create index messages_sender_idx on public.messages (sender_id);
create index messages_recipient_idx on public.messages (recipient_id, read_at);
create index announcements_school_created_idx on public.announcements (school_id, created_at desc);
create index activity_logs_school_created_idx on public.activity_logs (school_id, created_at desc);

-- ─────────────────────────────────────────────────────────────
-- Triggers / column guards
-- ─────────────────────────────────────────────────────────────

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger schools_set_updated_at before update on public.schools
  for each row execute function public.set_updated_at();
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger classes_set_updated_at before update on public.classes
  for each row execute function public.set_updated_at();
create trigger assignments_set_updated_at before update on public.assignments
  for each row execute function public.set_updated_at();
create trigger announcements_set_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();

-- Non-admins may only edit their own name. Role / school / email / id are immutable
-- for them at the database layer (defence in depth on top of the RLS policies).
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new; -- service role / SQL admin
  end if;
  if public.is_admin() then
    return new;
  end if;
  if new.id <> old.id
     or new.school_id <> old.school_id
     or new.email <> old.email
     or new.role <> old.role
     or new.created_at <> old.created_at then
    raise exception 'Only administrators can change role, school, email or identity';
  end if;
  if old.id <> auth.uid() then
    raise exception 'You can only update your own profile';
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_privilege_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

-- ─────────────────────────────────────────────────────────────
-- Helper functions (SECURITY DEFINER, empty search_path)
-- They bypass RLS internally so policies never recurse.
-- ─────────────────────────────────────────────────────────────

create or replace function public.current_school_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.school_id from public.profiles p where p.id = auth.uid() limit 1;
$$;

create or replace function public.current_role_name()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.profiles p where p.id = auth.uid() limit 1;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role in ('admin', 'teacher')
  );
$$;

create or replace function public.is_own_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.id = p_student_id
      and s.profile_id = auth.uid()
      and s.school_id = public.current_school_id()
  );
$$;

create or replace function public.is_parent_of(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.student_parents sp
    join public.students s on s.id = sp.student_id
    where sp.student_id = p_student_id
      and sp.parent_id = auth.uid()
      and s.school_id = public.current_school_id()
  );
$$;

create or replace function public.can_view_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.students s
    where s.id = p_student_id
      and s.school_id = public.current_school_id()
      and (
        public.current_role_name() in ('admin', 'teacher')
        or s.profile_id = auth.uid()
        or exists (
          select 1 from public.student_parents sp
          where sp.student_id = s.id and sp.parent_id = auth.uid()
        )
      )
  );
$$;

create or replace function public.can_manage_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.classes c
    where c.id = p_class_id
      and c.school_id = public.current_school_id()
      and (
        public.current_role_name() = 'admin'
        or (public.current_role_name() = 'teacher' and c.teacher_id = auth.uid())
      )
  );
$$;

create or replace function public.can_view_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.classes c
    where c.id = p_class_id
      and c.school_id = public.current_school_id()
      and (
        public.current_role_name() = 'admin'
        or (public.current_role_name() = 'teacher' and c.teacher_id = auth.uid())
        or (
          public.current_role_name() in ('student', 'parent')
          and exists (
            select 1 from public.class_students cs
            where cs.class_id = c.id and public.can_view_student(cs.student_id)
          )
        )
      )
  );
$$;

create or replace function public.can_message(p_recipient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles r
    where r.id = p_recipient_id
      and r.id <> auth.uid()
      and r.school_id = public.current_school_id()
      and (
        public.current_role_name() in ('admin', 'teacher')
        or r.role in ('admin', 'teacher')
      )
  );
$$;

-- ─────────────────────────────────────────────────────────────
-- Row Level Security
-- ─────────────────────────────────────────────────────────────

alter table public.schools enable row level security;
alter table public.profiles enable row level security;
alter table public.students enable row level security;
alter table public.student_parents enable row level security;
alter table public.classes enable row level security;
alter table public.class_students enable row level security;
alter table public.assignments enable row level security;
alter table public.attendance enable row level security;
alter table public.fees enable row level security;
alter table public.messages enable row level security;
alter table public.announcements enable row level security;
alter table public.activity_logs enable row level security;

-- schools: members read their own school; admins update it (created via register_school RPC)
create policy schools_select_own on public.schools
  for select to authenticated
  using (id = public.current_school_id());
create policy schools_update_admin on public.schools
  for update to authenticated
  using (id = public.current_school_id() and public.is_admin())
  with check (id = public.current_school_id() and public.is_admin());

-- profiles: staff see the whole school; students/parents see staff, themselves,
-- their own children and their children's other guardians.
create policy profiles_select on public.profiles
  for select to authenticated
  using (
    school_id = public.current_school_id()
    and (
      public.is_staff()
      or id = auth.uid()
      or role in ('admin', 'teacher')
      or exists (
        select 1 from public.students s
        where s.profile_id = profiles.id and public.can_view_student(s.id)
      )
      or exists (
        select 1 from public.student_parents sp
        where sp.parent_id = profiles.id and public.can_view_student(sp.student_id)
      )
    )
  );
create policy profiles_update_own_or_admin on public.profiles
  for update to authenticated
  using (school_id = public.current_school_id() and (id = auth.uid() or public.is_admin()))
  with check (school_id = public.current_school_id() and (id = auth.uid() or public.is_admin()));
-- No INSERT/DELETE policies: profiles are created by register_school() or the service role.

-- students: admins/teachers see every student in their school; students see their own
-- record and parents see their children. The policy is written against the row's own
-- columns (instead of calling can_view_student(id)) so INSERT/UPDATE ... RETURNING
-- works — a STABLE helper that queries students cannot see the row being written.
create policy students_select on public.students
  for select to authenticated
  using (
    school_id = public.current_school_id()
    and (
      public.is_staff()
      or profile_id = auth.uid()
      or public.is_parent_of(id)
    )
  );
create policy students_insert_admin on public.students
  for insert to authenticated
  with check (school_id = public.current_school_id() and public.is_admin());
create policy students_update_admin on public.students
  for update to authenticated
  using (school_id = public.current_school_id() and public.is_admin())
  with check (school_id = public.current_school_id() and public.is_admin());
create policy students_delete_admin on public.students
  for delete to authenticated
  using (school_id = public.current_school_id() and public.is_admin());

-- student_parents
create policy student_parents_select on public.student_parents
  for select to authenticated
  using (public.can_view_student(student_id));
create policy student_parents_insert_admin on public.student_parents
  for insert to authenticated
  with check (
    public.is_admin()
    and exists (
      select 1 from public.students s
      where s.id = student_id and s.school_id = public.current_school_id()
    )
    and exists (
      select 1 from public.profiles p
      where p.id = parent_id and p.school_id = public.current_school_id() and p.role = 'parent'
    )
  );
create policy student_parents_update_admin on public.student_parents
  for update to authenticated
  using (public.is_admin() and public.can_view_student(student_id))
  with check (public.is_admin() and public.can_view_student(student_id));
create policy student_parents_delete_admin on public.student_parents
  for delete to authenticated
  using (public.is_admin() and public.can_view_student(student_id));

-- classes: everyone in the school may view classes they belong to; only admins manage them
-- classes: admins see all; teachers see classes they teach; students/parents see classes
-- in which one of their students is enrolled. Inlined for the same RETURNING reason.
create policy classes_select on public.classes
  for select to authenticated
  using (
    school_id = public.current_school_id()
    and (
      public.is_admin()
      or (public.current_role_name() = 'teacher' and teacher_id = auth.uid())
      or (
        public.current_role_name() in ('student', 'parent')
        and exists (
          select 1 from public.class_students cs
          where cs.class_id = classes.id
            and public.can_view_student(cs.student_id)
        )
      )
    )
  );
create policy classes_insert_admin on public.classes
  for insert to authenticated
  with check (school_id = public.current_school_id() and public.is_admin());
create policy classes_update_admin on public.classes
  for update to authenticated
  using (school_id = public.current_school_id() and public.is_admin())
  with check (school_id = public.current_school_id() and public.is_admin());
create policy classes_delete_admin on public.classes
  for delete to authenticated
  using (school_id = public.current_school_id() and public.is_admin());

-- class_students: visible with the class; only admins edit enrolments
create policy class_students_select on public.class_students
  for select to authenticated
  using (public.can_view_class(class_id));
create policy class_students_insert_admin on public.class_students
  for insert to authenticated
  with check (public.is_admin() and public.can_manage_class(class_id));
create policy class_students_update_admin on public.class_students
  for update to authenticated
  using (public.is_admin() and public.can_manage_class(class_id))
  with check (public.is_admin() and public.can_manage_class(class_id));
create policy class_students_delete_admin on public.class_students
  for delete to authenticated
  using (public.is_admin() and public.can_manage_class(class_id));

-- assignments: visible with the class; admins or the class's own teacher manage them
create policy assignments_select on public.assignments
  for select to authenticated
  using (school_id = public.current_school_id() and public.can_view_class(class_id));
create policy assignments_insert on public.assignments
  for insert to authenticated
  with check (school_id = public.current_school_id() and public.can_manage_class(class_id));
create policy assignments_update on public.assignments
  for update to authenticated
  using (school_id = public.current_school_id() and public.can_manage_class(class_id))
  with check (school_id = public.current_school_id() and public.can_manage_class(class_id));
create policy assignments_delete on public.assignments
  for delete to authenticated
  using (school_id = public.current_school_id() and public.can_manage_class(class_id));

-- attendance: admins + class teacher for the class; students/parents only their own rows
create policy attendance_select on public.attendance
  for select to authenticated
  using (
    school_id = public.current_school_id()
    and (
      public.is_admin()
      or (public.current_role_name() = 'teacher' and public.can_manage_class(class_id))
      or (
        public.current_role_name() in ('student', 'parent')
        and public.can_view_student(student_id)
      )
    )
  );
create policy attendance_insert on public.attendance
  for insert to authenticated
  with check (school_id = public.current_school_id() and public.can_manage_class(class_id));
create policy attendance_update on public.attendance
  for update to authenticated
  using (school_id = public.current_school_id() and public.can_manage_class(class_id))
  with check (school_id = public.current_school_id() and public.can_manage_class(class_id));
create policy attendance_delete on public.attendance
  for delete to authenticated
  using (school_id = public.current_school_id() and public.can_manage_class(class_id));

-- fees: admins manage; students see their own; parents see their children's; teachers see none
create policy fees_select on public.fees
  for select to authenticated
  using (
    school_id = public.current_school_id()
    and (
      public.is_admin()
      or (public.current_role_name() = 'student' and public.is_own_student(student_id))
      or (public.current_role_name() = 'parent' and public.is_parent_of(student_id))
    )
  );
create policy fees_insert_admin on public.fees
  for insert to authenticated
  with check (school_id = public.current_school_id() and public.is_admin());
create policy fees_update_admin on public.fees
  for update to authenticated
  using (school_id = public.current_school_id() and public.is_admin())
  with check (school_id = public.current_school_id() and public.is_admin());
create policy fees_delete_admin on public.fees
  for delete to authenticated
  using (school_id = public.current_school_id() and public.is_admin());

-- messages: participants only; sender must be the caller and recipient must be allowed by role
create policy messages_select on public.messages
  for select to authenticated
  using (
    school_id = public.current_school_id()
    and (sender_id = auth.uid() or recipient_id = auth.uid())
  );
create policy messages_insert on public.messages
  for insert to authenticated
  with check (
    school_id = public.current_school_id()
    and sender_id = auth.uid()
    and public.can_message(recipient_id)
  );
create policy messages_update_read on public.messages
  for update to authenticated
  using (school_id = public.current_school_id() and recipient_id = auth.uid())
  with check (school_id = public.current_school_id() and recipient_id = auth.uid());

-- announcements: audience roles + authors + admins read; staff post
create policy announcements_select on public.announcements
  for select to authenticated
  using (
    school_id = public.current_school_id()
    and (
      public.is_admin()
      or public.current_role_name() = any (audience)
      or author_id = auth.uid()
    )
  );
create policy announcements_insert on public.announcements
  for insert to authenticated
  with check (
    school_id = public.current_school_id()
    and author_id = auth.uid()
    and (
      public.is_admin()
      or (
        public.current_role_name() = 'teacher'
        and audience <@ array['student', 'parent']::public.user_role[]
      )
    )
  );
create policy announcements_delete on public.announcements
  for delete to authenticated
  using (
    school_id = public.current_school_id()
    and (public.is_admin() or author_id = auth.uid())
  );

-- activity_logs: admins see the school feed; everyone sees their own entries; append via own actor id
create policy activity_logs_select on public.activity_logs
  for select to authenticated
  using (
    school_id = public.current_school_id()
    and (public.is_admin() or actor_id = auth.uid())
  );
create policy activity_logs_insert on public.activity_logs
  for insert to authenticated
  with check (school_id = public.current_school_id() and actor_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- Privileges (least privilege: anon gets nothing; authenticated uses RLS)
-- ─────────────────────────────────────────────────────────────

revoke all on all tables in schema public from anon;
revoke all on all tables in schema public from authenticated;

grant select, insert, update, delete on public.schools to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.students to authenticated;
grant select, insert, update, delete on public.student_parents to authenticated;
grant select, insert, update, delete on public.classes to authenticated;
grant select, insert, update, delete on public.class_students to authenticated;
grant select, insert, update, delete on public.assignments to authenticated;
grant select, insert, update, delete on public.attendance to authenticated;
grant select, insert, update, delete on public.fees to authenticated;
grant select, insert, update, delete on public.messages to authenticated;
grant select, insert, update, delete on public.announcements to authenticated;
grant select, insert, update, delete on public.activity_logs to authenticated;

-- Message bodies are immutable for recipients: only read_at can be updated.
revoke update on public.messages from authenticated;
grant update (read_at) on public.messages to authenticated;

grant select, insert, update, delete on public.schools to service_role;
grant select, insert, update, delete on public.profiles to service_role;
grant select, insert, update, delete on public.students to service_role;
grant select, insert, update, delete on public.student_parents to service_role;
grant select, insert, update, delete on public.classes to service_role;
grant select, insert, update, delete on public.class_students to service_role;
grant select, insert, update, delete on public.assignments to service_role;
grant select, insert, update, delete on public.attendance to service_role;
grant select, insert, update, delete on public.fees to service_role;
grant select, insert, update, delete on public.messages to service_role;
grant select, insert, update, delete on public.announcements to service_role;
grant select, insert, update, delete on public.activity_logs to service_role;
grant all on all tables in schema public to postgres;

revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.prevent_profile_privilege_escalation() from public, anon, authenticated;

revoke execute on function public.current_school_id() from public, anon;
revoke execute on function public.current_role_name() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_staff() from public, anon;
revoke execute on function public.is_own_student(uuid) from public, anon;
revoke execute on function public.is_parent_of(uuid) from public, anon;
revoke execute on function public.can_view_student(uuid) from public, anon;
revoke execute on function public.can_manage_class(uuid) from public, anon;
revoke execute on function public.can_view_class(uuid) from public, anon;
revoke execute on function public.can_message(uuid) from public, anon;

grant execute on function public.current_school_id() to authenticated;
grant execute on function public.current_role_name() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_own_student(uuid) to authenticated;
grant execute on function public.is_parent_of(uuid) to authenticated;
grant execute on function public.can_view_student(uuid) to authenticated;
grant execute on function public.can_manage_class(uuid) to authenticated;
grant execute on function public.can_view_class(uuid) to authenticated;
grant execute on function public.can_message(uuid) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- RPC: register_school — creates a school + admin profile for the caller atomically
-- ─────────────────────────────────────────────────────────────

create or replace function public.register_school(
  p_name text,
  p_subdomain text,
  p_email text default null,
  p_phone text default null,
  p_address text default null,
  p_currency text default 'USD'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_subdomain text := lower(trim(coalesce(p_subdomain, '')));
  v_name text := trim(coalesce(p_name, ''));
  v_currency text := upper(trim(coalesce(nullif(p_currency, ''), 'USD')));
  v_email text;
  v_first text;
  v_last text;
  v_school_id uuid;
begin
  if v_uid is null then
    raise exception 'You must be signed in to register a school.' using errcode = '28000';
  end if;
  if exists (select 1 from public.profiles p where p.id = v_uid) then
    raise exception 'This account already belongs to a school.' using errcode = '23505';
  end if;
  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'School name must be between 2 and 100 characters.' using errcode = '22023';
  end if;
  if v_subdomain !~ '^[a-z0-9][a-z0-9-]{1,30}[a-z0-9]$' then
    raise exception 'Subdomain must be 3–32 lowercase letters, numbers or hyphens.' using errcode = '22023';
  end if;
  if v_currency !~ '^[A-Z]{3}$' then
    raise exception 'Currency must be a 3-letter code.' using errcode = '22023';
  end if;
  if exists (select 1 from public.schools s where s.subdomain = v_subdomain) then
    raise exception 'That school subdomain is already taken.' using errcode = '23505';
  end if;

  select u.email,
         coalesce(nullif(trim(u.raw_user_meta_data ->> 'first_name'), ''), 'School'),
         coalesce(nullif(trim(u.raw_user_meta_data ->> 'last_name'), ''), 'Admin')
    into v_email, v_first, v_last
  from auth.users u
  where u.id = v_uid;

  insert into public.schools (name, subdomain, email, phone, address, currency)
  values (
    v_name,
    v_subdomain,
    nullif(trim(coalesce(p_email, '')), ''),
    nullif(trim(coalesce(p_phone, '')), ''),
    nullif(trim(coalesce(p_address, '')), ''),
    v_currency
  )
  returning id into v_school_id;

  insert into public.profiles (id, school_id, email, first_name, last_name, role)
  values (v_uid, v_school_id, coalesce(v_email, ''), left(v_first, 80), left(v_last, 80), 'admin');

  insert into public.activity_logs (school_id, actor_id, action, entity, entity_id, summary)
  values (v_school_id, v_uid, 'school.registered', 'school', v_school_id::text, 'Registered ' || v_name);

  return v_school_id;
end;
$$;

revoke execute on function public.register_school(text, text, text, text, text, text) from public, anon;
grant execute on function public.register_school(text, text, text, text, text, text) to authenticated;

-- ─────────────────────────────────────────────────────────────
-- RPC: get_school_stats — aggregate stats for the caller's own school only
-- ─────────────────────────────────────────────────────────────

create or replace function public.get_school_stats()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when public.current_school_id() is null then null
    else (
      select jsonb_build_object(
        'school_id', s.id,
        'students', (select count(*) from public.students st where st.school_id = s.id),
        'teachers', (select count(*) from public.profiles p where p.school_id = s.id and p.role = 'teacher'),
        'parents', (select count(*) from public.profiles p where p.school_id = s.id and p.role = 'parent'),
        'classes', (select count(*) from public.classes c where c.school_id = s.id),
        'attendance_rate', coalesce((
          select round(count(*) filter (where a.status <> 'absent') * 100.0 / nullif(count(*), 0), 1)
          from public.attendance a
          where a.school_id = s.id and a.date >= current_date - 30
        ), 0),
        'pending_fees_amount', coalesce((
          select sum(f.amount) from public.fees f
          where f.school_id = s.id and f.status = 'pending' and f.due_date >= current_date
        ), 0),
        'overdue_fees_amount', coalesce((
          select sum(f.amount) from public.fees f
          where f.school_id = s.id and f.status = 'pending' and f.due_date < current_date
        ), 0),
        'collected_fees_amount', coalesce((
          select sum(f.amount) from public.fees f
          where f.school_id = s.id and f.status = 'paid'
        ), 0),
        'upcoming_assignments', (
          select count(*) from public.assignments a where a.school_id = s.id and a.due_date >= now()
        ),
        'overdue_assignments', (
          select count(*) from public.assignments a where a.school_id = s.id and a.due_date < now()
        ),
        'unread_messages', (
          select count(*) from public.messages m
          where m.school_id = s.id and m.recipient_id = auth.uid() and m.read_at is null
        )
      )
      from public.schools s
      where s.id = public.current_school_id()
    )
  end;
$$;

revoke execute on function public.get_school_stats() from public, anon;
grant execute on function public.get_school_stats() to authenticated;
