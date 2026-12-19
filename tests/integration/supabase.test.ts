import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * Integration tests against a live Supabase stack (`supabase start` + `supabase db reset`).
 * Run with: npm run test:db
 * Requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
const HAS_ENV = Boolean(SUPABASE_URL && ANON_KEY && SERVICE_KEY);

const SEED = {
  password: "demo1234",
  schoolId: "11111111-1111-4111-8111-111111111111",
  admin: { id: "10000000-0000-4000-8000-000000000001", email: "admin@demo.com" },
  teacher: { id: "10000000-0000-4000-8000-000000000002", email: "teacher@demo.com" },
  teacher2: { id: "10000000-0000-4000-8000-000000000003", email: "teacher2@demo.com" },
  parent: { id: "10000000-0000-4000-8000-000000000004", email: "parent@demo.com" },
  parent2: { id: "10000000-0000-4000-8000-000000000005", email: "parent2@demo.com" },
  student: { id: "20000000-0000-4000-8000-000000000001", email: "student@demo.com" },
  student2: { id: "20000000-0000-4000-8000-000000000002", email: "student2@demo.com" },
  st1: "30000000-0000-4000-8000-000000000001",
  st2: "30000000-0000-4000-8000-000000000002",
  st3: "30000000-0000-4000-8000-000000000003",
  classAlgebra: "40000000-0000-4000-8000-000000000001",
  classPhysics: "40000000-0000-4000-8000-000000000002",
  classLiterature: "40000000-0000-4000-8000-000000000003",
  classPreAlgebra: "40000000-0000-4000-8000-000000000005",
  assignmentAlgebra: "50000000-0000-4000-8000-000000000001",
  assignmentLiterature: "50000000-0000-4000-8000-000000000004",
  messageParentToTeacher: "60000000-0000-4000-8000-000000000001",
  messageAdminToTeacher: "60000000-0000-4000-8000-000000000003",
  messageStudentToTeacher: "60000000-0000-4000-8000-000000000007",
  announcementAll: "70000000-0000-4000-8000-000000000001",
  announcementParents: "70000000-0000-4000-8000-000000000004",
} as const;

type Client = SupabaseClient;

function anonClient(): Client {
  return createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

function serviceClient(): Client {
  return createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function signIn(email: string, password: string): Promise<Client> {
  const client = anonClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) throw new Error(`Sign-in failed for ${email}: ${error?.message ?? "no session"}`);
  return client;
}

async function count(client: Client, table: string, filters: Record<string, string | boolean> = {}): Promise<number> {
  let query = client.from(table).select("*", { count: "exact", head: true });
  for (const [column, value] of Object.entries(filters)) query = query.eq(column, value);
  const { count: total, error } = await query;
  if (error) throw new Error(`${table} count failed: ${error.message}`);
  return total ?? 0;
}

const createdUserIds: string[] = [];
const createdSchoolIds: string[] = [];

describe.skipIf(!HAS_ENV)("Supabase backend integration", () => {
  let service: Client;
  let admin: Client;
  let teacher: Client;
  let teacher2: Client;
  let student: Client;
  let parent: Client;
  let parent2: Client;

  beforeAll(async () => {
    service = serviceClient();
    [admin, teacher, teacher2, student, parent, parent2] = await Promise.all([
      signIn(SEED.admin.email, SEED.password),
      signIn(SEED.teacher.email, SEED.password),
      signIn(SEED.teacher2.email, SEED.password),
      signIn(SEED.student.email, SEED.password),
      signIn(SEED.parent.email, SEED.password),
      signIn(SEED.parent2.email, SEED.password),
    ]);
  });

  afterAll(async () => {
    if (!service) return;
    for (const id of createdUserIds) {
      await service.auth.admin.deleteUser(id);
    }
    if (createdSchoolIds.length > 0) {
      await service.from("schools").delete().in("id", createdSchoolIds);
    }
  });

  describe("authentication and seeded profiles", () => {
    it("signs in seeded accounts and loads their profiles", async () => {
      const { data: profile, error } = await admin
        .from("profiles")
        .select("id, school_id, first_name, last_name, role, email")
        .eq("id", SEED.admin.id)
        .single();
      expect(error).toBeNull();
      expect(profile).toMatchObject({
        id: SEED.admin.id,
        school_id: SEED.schoolId,
        first_name: "Amara",
        last_name: "Okafor",
        role: "admin",
        email: "admin@demo.com",
      });

      const wrong = await anonClient().auth.signInWithPassword({
        email: SEED.admin.email,
        password: "not-the-password",
      });
      expect(wrong.error).not.toBeNull();
      expect(wrong.data.session).toBeNull();
    });

    it("blocks anonymous access to tables and RPCs", async () => {
      const anon = anonClient();
      const students = await anon.from("students").select("id");
      expect(students.error).not.toBeNull();
      expect(students.error?.code).toBe("42501");

      const stats = await anon.rpc("get_school_stats");
      expect(stats.error).not.toBeNull();

      const register = await anon.rpc("register_school", { p_name: "Anon School", p_subdomain: "anon-school" });
      expect(register.error).not.toBeNull();
    });
  });

  describe("row-level security for the seeded school", () => {
    it("scopes reads by role for students, classes, fees and assignments", async () => {
      // Admin sees everything in the school.
      expect(await count(admin, "students")).toBe(8);
      expect(await count(admin, "classes")).toBe(6);
      expect(await count(admin, "student_parents")).toBe(6);
      expect(await count(admin, "fees")).toBe(24);
      expect(await count(admin, "assignments")).toBe(10);

      // Teachers see every student, but only the classes they teach and no fees.
      expect(await count(teacher, "students")).toBe(8);
      expect(await count(teacher, "profiles")).toBe(17);
      const { data: teacherClasses } = await teacher.from("classes").select("id, teacher_id");
      expect(teacherClasses).toHaveLength(3);
      expect(teacherClasses!.every((c) => c.teacher_id === SEED.teacher.id)).toBe(true);
      expect(await count(teacher, "fees")).toBe(0);
      expect(await count(teacher, "assignments")).toBe(6);
      const { data: teacherAssignments } = await teacher.from("assignments").select("class_id");
      expect(
        teacherAssignments!.every((a) =>
          [SEED.classAlgebra, SEED.classPhysics, SEED.classPreAlgebra].includes(a.class_id)
        )
      ).toBe(true);
      expect(await count(teacher, "attendance")).toBe(130);

      // Students see only their own record and classes they are enrolled in.
      expect(await count(student, "students")).toBe(1);
      const { data: ownStudent } = await student.from("students").select("id");
      expect(ownStudent!.map((s) => s.id)).toEqual([SEED.st1]);
      const { data: studentClasses } = await student.from("classes").select("id");
      expect(studentClasses).toHaveLength(4);
      expect(await count(student, "fees")).toBe(3);
      expect(await count(student, "attendance")).toBe(52);
      expect(await count(student, "assignments")).toBe(7);
      const { data: studentProfiles } = await student.from("profiles").select("id");
      expect(studentProfiles!.map((p) => p.id).sort()).toEqual(
        [SEED.admin.id, SEED.teacher.id, SEED.teacher2.id, SEED.parent.id, SEED.student.id].sort()
      );

      // Parents see only their own child's records.
      expect((await parent.from("students").select("id")).data!.map((s) => s.id)).toEqual([SEED.st1]);
      expect((await parent2.from("students").select("id")).data!.map((s) => s.id)).toEqual([SEED.st2]);
      expect(await count(parent, "fees")).toBe(3);
      expect(await count(parent2, "fees")).toBe(3);
      const { data: parent2Fees } = await parent2.from("fees").select("student_id");
      expect(parent2Fees!.every((f) => f.student_id === SEED.st2)).toBe(true);
      expect((await parent.from("fees").select("student_id")).data!.every((f) => f.student_id === SEED.st1)).toBe(true);
      expect(await count(parent, "attendance")).toBe(52);
      expect((await parent.from("classes").select("id")).data).toHaveLength(4);
      // Other families are invisible.
      expect(await count(parent, "fees", { student_id: SEED.st2 })).toBe(0);
      expect(await count(parent, "students", { id: SEED.st3 })).toBe(0);
      expect(await count(parent, "classes", { id: "40000000-0000-4000-8000-000000000006" })).toBe(0);
      // Parents see staff, themselves, their child, and their child's other guardians (none here).
      expect((await parent.from("profiles").select("id")).data).toHaveLength(5);
    });

    it("scopes messages, announcements and activity logs by participation, audience and role", async () => {
      expect(await count(admin, "messages")).toBe(4);
      expect(await count(teacher, "messages")).toBe(5);
      expect(await count(student, "messages")).toBe(2);
      expect(await count(parent, "messages")).toBe(3);
      expect(await count(parent2, "messages")).toBe(1); // James sent the address-update message

      const { data: teacherMessages } = await teacher.from("messages").select("sender_id, recipient_id");
      expect(
        teacherMessages!.every((m) => m.sender_id === SEED.teacher.id || m.recipient_id === SEED.teacher.id)
      ).toBe(true);

      // Announcements: all roles + author + admins.
      expect(await count(admin, "announcements")).toBe(4);
      expect(await count(student, "announcements")).toBe(2);
      expect(await count(parent, "announcements")).toBe(3);
      expect(await count(teacher, "announcements")).toBe(2);
      expect(await count(teacher2, "announcements")).toBe(2);

      // Activity logs: admins see the whole feed, everyone else only their own entries.
      expect(await count(admin, "activity_logs")).toBe(6);
      expect(await count(teacher, "activity_logs")).toBe(1);
      expect(await count(student, "activity_logs")).toBe(0);
      const { data: teacherLogs } = await teacher.from("activity_logs").select("actor_id");
      expect(teacherLogs!.every((l) => l.actor_id === SEED.teacher.id)).toBe(true);
    });

    it("returns school-scoped stats from get_school_stats for every role", async () => {
      const { data: adminStats, error } = await admin.rpc("get_school_stats");
      expect(error).toBeNull();
      expect(adminStats).toMatchObject({
        school_id: SEED.schoolId,
        students: 8,
        teachers: 2,
        parents: 6,
        classes: 6,
        unread_messages: 2,
      });

      const { data: studentStats } = await student.rpc("get_school_stats");
      expect(studentStats).toMatchObject({ school_id: SEED.schoolId, students: 8, unread_messages: 1 });
      const { data: teacherStats } = await teacher.rpc("get_school_stats");
      expect(teacherStats).toMatchObject({ school_id: SEED.schoolId, unread_messages: 0 });
    });

    it("lets admins create classes, while teachers and students cannot", async () => {
      const badInsert = await teacher.from("classes").insert({
        school_id: SEED.schoolId,
        name: "Unauthorised Class",
        subject: "Maths",
        grade_level: "Grade 9",
      });
      expect(badInsert.error?.code).toBe("42501");

      const { data: created, error } = await admin
        .from("classes")
        .insert({
          school_id: SEED.schoolId,
          name: "Integration Test Class",
          subject: "Science",
          grade_level: "Grade 10",
          teacher_id: SEED.teacher.id,
          schedule: [],
        })
        .select("id")
        .single();
      expect(error).toBeNull();
      try {
        // The assigned teacher can see the class but cannot edit it (admin-managed).
        expect(await count(teacher, "classes", { id: created!.id })).toBe(1);
        const update = await teacher.from("classes").update({ name: "Renamed" }).eq("id", created!.id).select("id");
        expect(update.error).toBeNull();
        expect(update.data).toEqual([]);
        const del = await teacher2.from("classes").delete().eq("id", created!.id).select("id");
        expect(del.data).toEqual([]);
      } finally {
        await admin.from("classes").delete().eq("id", created!.id);
      }
    });

    it("stops non-admins from reading or mutating the school row", async () => {
      const { data: school } = await student.from("schools").select("id, name");
      expect(school).toEqual([{ id: SEED.schoolId, name: "Maplewood Academy" }]);
      const update = await student
        .from("schools")
        .update({ name: "Hacked Academy" })
        .eq("id", SEED.schoolId)
        .select("id");
      expect(update.data).toEqual([]);
      await teacher.from("schools").delete().eq("id", SEED.schoolId);
      expect(await count(admin, "schools")).toBe(1);
    });
  });

  describe("profile and activity log protections", () => {
    it("lets users update their own name but blocks privilege escalation", async () => {
      const rename = await student
        .from("profiles")
        .update({ first_name: "Thandi" })
        .eq("id", SEED.student.id)
        .select("first_name");
      expect(rename.error).toBeNull();
      expect(rename.data).toEqual([{ first_name: "Thandi" }]);

      // Trying to change their own role is rejected by the guard trigger.
      const escalate = await student
        .from("profiles")
        .update({ role: "admin" })
        .eq("id", SEED.student.id)
        .select("role");
      expect(escalate.error).not.toBeNull();
      expect(escalate.error?.message).toMatch(/Only administrators/i);

      // Editing someone else's profile affects no rows.
      const other = await student
        .from("profiles")
        .update({ first_name: "Changed" })
        .eq("id", SEED.parent.id)
        .select("id");
      expect(other.data).toEqual([]);

      // Teachers can edit their own name too, but not another user's.
      const teacherEdit = await teacher
        .from("profiles")
        .update({ last_name: "Mensah-Test" })
        .eq("id", SEED.teacher.id)
        .select("last_name");
      expect(teacherEdit.data).toEqual([{ last_name: "Mensah-Test" }]);
      const teacherEditOther = await teacher
        .from("profiles")
        .update({ first_name: "Hacked" })
        .eq("id", SEED.admin.id)
        .select("id");
      expect(teacherEditOther.data).toEqual([]);

      // Restore seeded names.
      await student.from("profiles").update({ first_name: "Thandiwe" }).eq("id", SEED.student.id);
      await teacher.from("profiles").update({ last_name: "Mensah" }).eq("id", SEED.teacher.id);
      expect((await student.from("profiles").select("first_name").eq("id", SEED.student.id).single()).data).toEqual({
        first_name: "Thandiwe",
      });
    });

    it("only allows activity log entries attributed to the caller", async () => {
      const spoofed = await student.from("activity_logs").insert({
        school_id: SEED.schoolId,
        actor_id: SEED.admin.id,
        action: "test.spoof",
        entity: "test",
        summary: "Spoofed entry",
      });
      expect(spoofed.error?.code).toBe("42501");

      const own = await student
        .from("activity_logs")
        .insert({
          school_id: SEED.schoolId,
          actor_id: SEED.student.id,
          action: "test.own",
          entity: "test",
          summary: "Student own entry",
        })
        .select("id")
        .single();
      expect(own.error).toBeNull();
      try {
        expect(await count(student, "activity_logs", { id: own.data!.id })).toBe(1);
        expect(await count(parent, "activity_logs", { id: own.data!.id })).toBe(0);
      } finally {
        await service.from("activity_logs").delete().eq("id", own.data!.id);
      }
    });
  });

  describe("attendance and assignment write rules", () => {
    it("lets only the class teacher (or an admin) manage attendance", async () => {
      const date = "2000-01-03";
      // teacher2 does not teach Algebra II.
      const otherTeacher = await teacher2.from("attendance").insert({
        school_id: SEED.schoolId,
        class_id: SEED.classAlgebra,
        student_id: SEED.st1,
        date,
        status: "present",
        recorded_by: SEED.teacher2.id,
      });
      expect(otherTeacher.error?.code).toBe("42501");

      const own = await teacher
        .from("attendance")
        .insert({
          school_id: SEED.schoolId,
          class_id: SEED.classAlgebra,
          student_id: SEED.st1,
          date,
          status: "tardy",
          recorded_by: SEED.teacher.id,
        })
        .select("id, status")
        .single();
      expect(own.error).toBeNull();
      expect(own.data!.status).toBe("tardy");
      try {
        // teacher2 cannot see or change the record.
        expect(await count(teacher2, "attendance", { id: own.data!.id })).toBe(0);
        const updateOther = await teacher2
          .from("attendance")
          .update({ status: "present" })
          .eq("id", own.data!.id)
          .select("id");
        expect(updateOther.data).toEqual([]);

        // The class teacher can update it; students only see their own row.
        const updateOwn = await teacher
          .from("attendance")
          .update({ status: "present" })
          .eq("id", own.data!.id)
          .select("status");
        expect(updateOwn.data).toEqual([{ status: "present" }]);
        expect(await count(student, "attendance", { id: own.data!.id })).toBe(1);
        expect(await count(parent2, "attendance", { id: own.data!.id })).toBe(0);

        // Students cannot write attendance.
        const studentWrite = await student.from("attendance").insert({
          school_id: SEED.schoolId,
          class_id: SEED.classAlgebra,
          student_id: SEED.st1,
          date: "2000-01-04",
          status: "present",
        });
        expect(studentWrite.error?.code).toBe("42501");
      } finally {
        await teacher.from("attendance").delete().eq("id", own.data!.id);
      }
      expect(await count(admin, "attendance", { id: own.data!.id })).toBe(0);
    });

    it("lets admins and the class teacher manage assignments while blocking others", async () => {
      const due = new Date(Date.now() + 86_400_000).toISOString();
      const input = {
        school_id: SEED.schoolId,
        class_id: SEED.classAlgebra,
        title: "RLS Test Assignment",
        description: "Created by the integration test.",
        due_date: due,
        total_points: 10,
        created_by: SEED.teacher.id,
      };
      // teacher2 teaches another class.
      const wrongClass = await teacher2.from("assignments").insert(input);
      expect(wrongClass.error?.code).toBe("42501");

      // Students cannot create assignments even in their own class.
      const studentInsert = await student.from("assignments").insert({ ...input, created_by: SEED.student.id });
      expect(studentInsert.error?.code).toBe("42501");

      const created = await teacher.from("assignments").insert(input).select("id").single();
      expect(created.error).toBeNull();
      try {
        // Enrolled student sees it; teacher2 cannot see or delete it.
        expect(await count(student, "assignments", { id: created.data!.id })).toBe(1);
        expect(await count(teacher2, "assignments", { id: created.data!.id })).toBe(0);
        const deleteByOther = await teacher2
          .from("assignments")
          .delete()
          .eq("id", created.data!.id)
          .select("id");
        expect(deleteByOther.data).toEqual([]);

        const updateByOther = await teacher2
          .from("assignments")
          .update({ title: "Hijacked" })
          .eq("id", created.data!.id)
          .select("id");
        expect(updateByOther.data).toEqual([]);

        // A student cannot update or delete it either.
        const updateByStudent = await student
          .from("assignments")
          .update({ title: "Hijacked" })
          .eq("id", created.data!.id)
          .select("id");
        expect(updateByStudent.data).toEqual([]);

        // The admin can update any assignment in the school.
        const updateByAdmin = await admin
          .from("assignments")
          .update({ title: "Admin Updated" })
          .eq("id", created.data!.id)
          .select("title");
        expect(updateByAdmin.data).toEqual([{ title: "Admin Updated" }]);
      } finally {
        await teacher.from("assignments").delete().eq("id", created.data!.id);
      }
      expect(await count(admin, "assignments", { id: created.data!.id })).toBe(0);
    });

    it("lets only admins manage fees", async () => {
      const input = {
        school_id: SEED.schoolId,
        student_id: SEED.st1,
        title: "RLS Test Fee",
        amount: 10,
        due_date: "2030-01-01",
      };
      const teacherInsert = await teacher.from("fees").insert(input);
      expect(teacherInsert.error?.code).toBe("42501");
      const studentInsert = await student.from("fees").insert(input);
      expect(studentInsert.error?.code).toBe("42501");

      const created = await admin.from("fees").insert(input).select("id").single();
      expect(created.error).toBeNull();
      try {
        expect(await count(student, "fees", { id: created.data!.id })).toBe(1);
        expect(await count(parent, "fees", { id: created.data!.id })).toBe(1);
        expect(await count(parent2, "fees", { id: created.data!.id })).toBe(0);

        const studentUpdate = await student
          .from("fees")
          .update({ status: "paid" })
          .eq("id", created.data!.id)
          .select("id");
        expect(studentUpdate.data).toEqual([]);
        const studentDelete = await student.from("fees").delete().eq("id", created.data!.id).select("id");
        expect(studentDelete.data).toEqual([]);

        const adminUpdate = await admin
          .from("fees")
          .update({ status: "paid", paid_at: new Date().toISOString() })
          .eq("id", created.data!.id)
          .select("status");
        expect(adminUpdate.data).toEqual([{ status: "paid" }]);
      } finally {
        await admin.from("fees").delete().eq("id", created.data!.id);
      }
      expect(await count(admin, "fees", { id: created.data!.id })).toBe(0);
    });
  });

  describe("messaging and announcements", () => {
    it("enforces recipient rules and read-only receipts on messages", async () => {
      const base = {
        school_id: SEED.schoolId,
        sender_id: SEED.student.id,
        subject: "RLS test message",
        body: "Hello from the integration test.",
      };

      // Students may only message staff.
      const toParent = await student.from("messages").insert({ ...base, recipient_id: SEED.parent.id });
      expect(toParent.error?.code).toBe("42501");
      const toOtherStudent = await student.from("messages").insert({ ...base, recipient_id: SEED.student2.id });
      expect(toOtherStudent.error?.code).toBe("42501");

      // Spoofing the sender is rejected.
      const spoofedSender = await student
        .from("messages")
        .insert({ ...base, sender_id: SEED.admin.id, recipient_id: SEED.teacher.id });
      expect(spoofedSender.error?.code).toBe("42501");

      // A valid message to a teacher succeeds.
      const sent = await student
        .from("messages")
        .insert({ ...base, recipient_id: SEED.teacher.id })
        .select("id, read_at")
        .single();
      expect(sent.error).toBeNull();
      expect(sent.data!.read_at).toBeNull();
      try {
        // Participants see it, other users do not.
        expect(await count(student, "messages", { id: sent.data!.id })).toBe(1);
        expect(await count(teacher, "messages", { id: sent.data!.id })).toBe(1);
        expect(await count(admin, "messages", { id: sent.data!.id })).toBe(0);
        expect(await count(parent, "messages", { id: sent.data!.id })).toBe(0);

        // Senders cannot mark their own message read, and recipients cannot edit other columns.
        const senderReceipt = await student
          .from("messages")
          .update({ read_at: new Date().toISOString() })
          .eq("id", sent.data!.id)
          .select("id");
        expect(senderReceipt.data).toEqual([]);
        const editSubject = await teacher
          .from("messages")
          .update({ subject: "Tampered" })
          .eq("id", sent.data!.id);
        expect(editSubject.error).not.toBeNull();

        // The recipient can set read_at — and only read_at.
        const receipt = await teacher
          .from("messages")
          .update({ read_at: new Date().toISOString() })
          .eq("id", sent.data!.id)
          .select("read_at");
        expect(receipt.error).toBeNull();
        expect(receipt.data).toHaveLength(1);
        expect(receipt.data![0].read_at).not.toBeNull();
      } finally {
        await service.from("messages").delete().eq("id", sent.data!.id);
      }
    });

    it("restricts announcement inserts and deletes by role and authorship", async () => {
      const notice = {
        school_id: SEED.schoolId,
        title: "RLS test notice",
        body: "Integration test announcement.",
        priority: "normal",
        audience: ["student", "parent"],
        pinned: false,
      };

      // Students and parents cannot post.
      const byStudent = await student.from("announcements").insert({ ...notice, author_id: SEED.student.id });
      expect(byStudent.error?.code).toBe("42501");
      const byParent = await parent.from("announcements").insert({ ...notice, author_id: SEED.parent.id });
      expect(byParent.error?.code).toBe("42501");

      // Teachers can post only to students/parents.
      const toStaff = await teacher
        .from("announcements")
        .insert({ ...notice, author_id: SEED.teacher.id, audience: ["admin", "teacher"] });
      expect(toStaff.error?.code).toBe("42501");

      const byTeacher = await teacher
        .from("announcements")
        .insert({ ...notice, author_id: SEED.teacher.id })
        .select("id")
        .single();
      expect(byTeacher.error).toBeNull();
      try {
        // Audience filtering works on read, while the author always sees it.
        expect(await count(student, "announcements", { id: byTeacher.data!.id })).toBe(1);
        expect(await count(parent, "announcements", { id: byTeacher.data!.id })).toBe(1);
        expect(await count(admin, "announcements", { id: byTeacher.data!.id })).toBe(1);

        // teacher2 is not in the audience and not the author.
        expect(await count(teacher2, "announcements", { id: byTeacher.data!.id })).toBe(0);
        const deleteByOther = await teacher2
          .from("announcements")
          .delete()
          .eq("id", byTeacher.data!.id)
          .select("id");
        expect(deleteByOther.data).toEqual([]);

        // No one can delete seeded announcements except the admin or original author.
        const teacherDeletesAdmin = await teacher
          .from("announcements")
          .delete()
          .eq("id", SEED.announcementAll)
          .select("id");
        expect(teacherDeletesAdmin.data).toEqual([]);
        expect(await count(admin, "announcements", { id: SEED.announcementAll })).toBe(1);

        // Admin can delete the teacher's announcement.
        const adminDeletes = await admin
          .from("announcements")
          .delete()
          .eq("id", byTeacher.data!.id)
          .select("id");
        expect(adminDeletes.data).toEqual([{ id: byTeacher.data!.id }]);
      } finally {
        await service.from("announcements").delete().eq("id", byTeacher.data!.id);
      }
    });
  });

  describe("signup, register_school and tenant isolation", () => {
    it("registers a new school atomically and isolates it from other tenants", async () => {
      const suffix = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
      const password = "integration-test-pass-1";

      const signUp = async (email: string, firstName: string, lastName: string) => {
        const client = anonClient();
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: { data: { first_name: firstName, last_name: lastName, role: "admin" } },
        });
        if (error || !data.user) throw new Error(`signUp failed: ${error?.message ?? "no user"}`);
        createdUserIds.push(data.user.id);
        if (!data.session) {
          await service.auth.admin.updateUserById(data.user.id, { email_confirm: true });
          const retry = await client.auth.signInWithPassword({ email, password });
          if (retry.error) throw retry.error;
        }
        return { client, userId: data.user.id };
      };

      const a = await signUp(`new-admin-a-${suffix}@example.com`, "Ada", "Lovelace");
      const b = await signUp(`new-admin-b-${suffix}@example.com`, "Grace", "Hopper");

      // Before registering, a new user has no profile and no school data.
      expect(await count(a.client, "profiles")).toBe(0);
      expect((await a.client.rpc("get_school_stats")).data).toBeNull();

      // User A registers a school.
      const subdomainA = `riverside-${suffix}`;
      const regA = await a.client.rpc("register_school", {
        p_name: "Riverside College",
        p_subdomain: subdomainA,
        p_email: "office@riverside.example",
        p_phone: "+1 555 0100",
        p_address: "1 River Road",
        p_currency: "eur",
      });
      expect(regA.error).toBeNull();
      const schoolA = regA.data as string;
      createdSchoolIds.push(schoolA);

      // Profile and school are created atomically.
      const { data: profileA } = await a.client
        .from("profiles")
        .select("id, school_id, role, first_name, last_name, email")
        .single();
      expect(profileA).toMatchObject({
        id: a.userId,
        school_id: schoolA,
        role: "admin",
        first_name: "Ada",
        last_name: "Lovelace",
      });
      expect((await a.client.from("schools").select("id, name, subdomain, currency")).data).toEqual([
        { id: schoolA, name: "Riverside College", subdomain: subdomainA, currency: "EUR" },
      ]);

      // A second registration by the same user is rejected.
      const again = await a.client.rpc("register_school", {
        p_name: "Second School",
        p_subdomain: `second-${suffix}`,
      });
      expect(again.error?.code).toBe("23505");

      // User B cannot claim the same subdomain, and invalid subdomains are rejected.
      const taken = await b.client.rpc("register_school", {
        p_name: "Copycat College",
        p_subdomain: subdomainA,
      });
      expect(taken.error?.code).toBe("23505");
      const invalid = await b.client.rpc("register_school", { p_name: "Bad", p_subdomain: "Bad Sub!" });
      expect(invalid.error?.code).toBe("22023");

      // User B registers their own school.
      const subdomainB = `oakwood-${suffix}`;
      const regB = await b.client.rpc("register_school", {
        p_name: "Oakwood School",
        p_subdomain: subdomainB,
      });
      expect(regB.error).toBeNull();
      const schoolB = regB.data as string;
      createdSchoolIds.push(schoolB);
      expect(schoolB).not.toBe(schoolA);

      // New schools start empty and only see themselves.
      expect((await a.client.from("schools").select("id")).data).toEqual([{ id: schoolA }]);
      expect(await count(a.client, "students")).toBe(0);
      expect(await count(a.client, "classes")).toBe(0);
      expect(await count(a.client, "fees")).toBe(0);
      expect(await count(a.client, "assignments")).toBe(0);
      expect(await count(a.client, "attendance")).toBe(0);
      expect(await count(a.client, "messages")).toBe(0);
      expect(await count(a.client, "announcements")).toBe(0);
      expect(await count(a.client, "profiles")).toBe(1);
      expect(await count(a.client, "activity_logs", { action: "school.registered" })).toBe(1);

      const { data: statsA } = await a.client.rpc("get_school_stats");
      expect(statsA).toMatchObject({
        school_id: schoolA,
        students: 0,
        teachers: 0,
        parents: 0,
        classes: 0,
        unread_messages: 0,
      });
      const { data: statsB } = await b.client.rpc("get_school_stats");
      expect(statsB.school_id).toBe(schoolB);

      // Tenant A cannot see tenant B or the seeded school.
      expect(await count(a.client, "schools", { id: schoolB })).toBe(0);
      expect(await count(a.client, "schools", { id: SEED.schoolId })).toBe(0);
      expect(await count(a.client, "profiles", { id: b.userId })).toBe(0);
      expect(await count(a.client, "profiles", { id: SEED.admin.id })).toBe(0);
      expect(await count(a.client, "students", { id: SEED.st1 })).toBe(0);
      expect(await count(a.client, "classes", { id: SEED.classAlgebra })).toBe(0);
      expect(await count(a.client, "fees", { student_id: SEED.st1 })).toBe(0);
      expect(await count(a.client, "messages", { id: SEED.messageAdminToTeacher })).toBe(0);
      expect(await count(a.client, "announcements", { id: SEED.announcementAll })).toBe(0);

      // Tenant A cannot mutate the seeded school or tenant B.
      const updateSeedStudent = await a.client
        .from("students")
        .update({ student_number: "HACK-999" })
        .eq("id", SEED.st1)
        .select("id");
      expect(updateSeedStudent.error).toBeNull();
      expect(updateSeedStudent.data).toEqual([]);
      const deleteSeedStudent = await a.client.from("students").delete().eq("id", SEED.st1).select("id");
      expect(deleteSeedStudent.data).toEqual([]);
      const updateSeedSchool = await a.client
        .from("schools")
        .update({ name: "Hijacked" })
        .eq("id", SEED.schoolId)
        .select("id");
      expect(updateSeedSchool.data).toEqual([]);
      const updateOtherSchool = await a.client
        .from("schools")
        .update({ name: "Hijacked" })
        .eq("id", schoolB)
        .select("id");
      expect(updateOtherSchool.data).toEqual([]);
      expect(await count(b.client, "schools", { id: schoolA })).toBe(0);
      expect((await admin.from("students").select("student_number").eq("id", SEED.st1).single()).data).toEqual({
        student_number: "MW-2026-001",
      });

      // Seeded admin cannot see the new tenants.
      expect(await count(admin, "schools", { id: schoolA })).toBe(0);
      expect(await count(admin, "profiles", { id: a.userId })).toBe(0);
      expect(await count(admin, "students")).toBe(8);

      // Messages cannot cross tenants: A cannot message B or the seeded admin.
      const crossTenant = await a.client.from("messages").insert({
        school_id: schoolA,
        sender_id: a.userId,
        recipient_id: b.userId,
        subject: "Cross tenant",
        body: "Should fail",
      });
      expect(crossTenant.error?.code).toBe("42501");

      // New admin can start building their own school.
      const newClass = await a.client
        .from("classes")
        .insert({
          school_id: schoolA,
          name: "First Class",
          subject: "Mathematics",
          grade_level: "Grade 9",
        })
        .select("id")
        .single();
      expect(newClass.error).toBeNull();
      expect(await count(b.client, "classes", { id: newClass.data!.id })).toBe(0);
    });
  });
});
