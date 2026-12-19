import type { SupabaseClient } from "@supabase/supabase-js";
import {
  assignmentState,
  attendanceRate,
  buildAttendanceTrend,
  computeFeeEffectiveStatus,
  paginate,
  summarizeFees,
} from "../../analytics";
import { AppError, Errors } from "../../errors";
import { fullName, todayISO } from "../../format";
import { generateTempPassword, randomDigits } from "../../password";
import type {
  AnnouncementInput,
  AnnouncementView,
  AssignmentInput,
  AssignmentView,
  AttendanceRecordView,
  AttendanceSheet,
  AttendanceStatus,
  ClassDetail,
  ClassInput,
  ClassScheduleSlot,
  ClassView,
  Contact,
  CreatePersonInput,
  CreateStudentInput,
  CreateStudentResult,
  DashboardData,
  EduRepo,
  FeeInput,
  FeeView,
  FeeStatus,
  GuardianView,
  MessageInput,
  MessageView,
  Paginated,
  PersonView,
  ReportData,
  Role,
  School,
  SchoolUpdateInput,
  SessionUser,
  StudentDetail,
  StudentListParams,
  StudentOption,
  StudentView,
  UpdateStudentInput,
} from "../types";
import { ROLES } from "../types";
import { createSupabaseAdminClient, createSupabaseServerClient } from "./clients";

/* ── Row shapes (snake_case mirrors Postgres) ───────────────── */

interface ProfileRow {
  id: string;
  school_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  created_at: string;
}
interface StudentRow {
  id: string;
  school_id: string;
  profile_id: string;
  student_number: string;
  grade_level: string;
  date_of_birth: string | null;
  address: string | null;
  created_at: string;
}
interface StudentParentRow {
  student_id: string;
  parent_id: string;
  relationship: string | null;
}
interface ClassRow {
  id: string;
  school_id: string;
  name: string;
  subject: string;
  grade_level: string;
  teacher_id: string | null;
  room: string | null;
  schedule: ClassScheduleSlot[];
  created_at: string;
}
interface ClassStudentRow {
  class_id: string;
  student_id: string;
  enrolled_at: string;
}
interface AssignmentRow {
  id: string;
  school_id: string;
  class_id: string;
  title: string;
  description: string;
  due_date: string;
  total_points: number;
  created_by: string | null;
  created_at: string;
}
interface AttendanceRow {
  id: string;
  school_id: string;
  class_id: string;
  student_id: string;
  date: string;
  status: AttendanceStatus;
}
interface FeeRow {
  id: string;
  school_id: string;
  student_id: string;
  title: string;
  amount: number | string;
  due_date: string;
  status: FeeStatus;
  paid_at: string | null;
  created_at: string;
}
interface MessageRow {
  id: string;
  school_id: string;
  sender_id: string;
  recipient_id: string;
  subject: string;
  body: string;
  read_at: string | null;
  created_at: string;
}
interface AnnouncementRow {
  id: string;
  school_id: string;
  author_id: string | null;
  title: string;
  body: string;
  priority: AnnouncementView["priority"];
  audience: Role[];
  pinned: boolean;
  created_at: string;
}
interface ActivityRow {
  id: string;
  school_id: string;
  actor_id: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  summary: string;
  created_at: string;
}
interface SchoolRow {
  id: string;
  name: string;
  subdomain: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  currency: string;
  timezone: string;
  created_at: string;
}

/* ── Low-level helpers ──────────────────────────────────────── */

type QueryResult<T> = PromiseLike<{ data: T | null; error: { message?: string; code?: string } | null }>;

function mapError(error: { message?: string; code?: string } | null, fallback: string): AppError {
  if (!error) return Errors.internal(fallback);
  const message = error.message ?? "";
  const code = error.code ?? "";
  if (code === "23505" || /duplicate key/i.test(message)) {
    return Errors.conflict("That record already exists.");
  }
  if (code === "42501" || /row-level security|permission denied/i.test(message)) {
    return Errors.forbidden();
  }
  if (code === "PGRST116") return Errors.notFound();
  return Errors.internal(fallback);
}

async function rows<T>(query: QueryResult<T[]>, fallback: string): Promise<T[]> {
  const { data, error } = await query;
  if (error) throw mapError(error, fallback);
  return data ?? [];
}

async function maybeOne<T>(query: QueryResult<T>, fallback: string): Promise<T | null> {
  const { data, error } = await query;
  if (error) throw mapError(error, fallback);
  return data;
}

async function one<T>(query: QueryResult<T>, fallback: string): Promise<T> {
  const result = await maybeOne(query, fallback);
  if (!result) throw Errors.notFound(fallback);
  return result;
}

function requireAdmin(role: Role): void {
  if (role !== "admin") throw Errors.forbidden("Only school administrators can do that.");
}

function requireAdminClient(): SupabaseClient {
  const admin = createSupabaseAdminClient();
  if (!admin) {
    throw Errors.internal(
      "SUPABASE_SERVICE_ROLE_KEY is required in Supabase Mode to create or remove accounts."
    );
  }
  return admin;
}

async function createAuthUser(
  admin: SupabaseClient,
  input: { email: string; password: string; firstName: string; lastName: string; role: Role }
): Promise<string> {
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: true,
    user_metadata: {
      first_name: input.firstName,
      last_name: input.lastName,
      role: input.role,
    },
  });
  if (error || !data.user) {
    if (/already|registered|exists/i.test(error?.message ?? "")) {
      throw Errors.conflict("An account with this email already exists.");
    }
    throw Errors.internal(error?.message ?? "Could not create the account.");
  }
  return data.user.id;
}

async function logActivity(
  supabase: SupabaseClient,
  session: SessionUser,
  action: string,
  entity: string,
  entityId: string | null,
  summary: string
): Promise<void> {
  const { error } = await supabase.from("activity_logs").insert({
    school_id: session.schoolId,
    actor_id: session.id,
    action,
    entity,
    entity_id: entityId,
    summary,
  });
  if (error) console.warn("[supabase] activity log failed:", error.message);
}

/* ── Pure view builders ─────────────────────────────────────── */

type ProfileMap = Map<string, ProfileRow>;

function profileMap(profiles: ProfileRow[]): ProfileMap {
  return new Map(profiles.map((p) => [p.id, p]));
}

function nameOf(profiles: ProfileMap, id: string | null | undefined): string {
  if (!id) return "Unknown";
  const p = profiles.get(id);
  return p ? fullName(p.first_name, p.last_name) : "Former member";
}

function studentName(profiles: ProfileMap, students: Map<string, StudentRow>, studentId: string): string {
  const s = students.get(studentId);
  const p = s ? profiles.get(s.profile_id) : undefined;
  return p ? fullName(p.first_name, p.last_name) : "Unknown student";
}

function compareStudents(profiles: ProfileMap) {
  return (a: StudentRow, b: StudentRow): number => {
    const pa = profiles.get(a.profile_id);
    const pb = profiles.get(b.profile_id);
    const na = pa ? fullName(pa.first_name, pa.last_name) : "";
    const nb = pb ? fullName(pb.first_name, pb.last_name) : "";
    const grade = a.grade_level.localeCompare(b.grade_level, undefined, { numeric: true });
    if (grade !== 0) return grade;
    const byName = na.localeCompare(nb);
    return byName !== 0 ? byName : a.id.localeCompare(b.id);
  };
}

function buildStudentView(
  student: StudentRow,
  profiles: ProfileMap,
  studentParents: StudentParentRow[],
  classStudents: ClassStudentRow[]
): StudentView {
  const profile = profiles.get(student.profile_id);
  const guardians: GuardianView[] = studentParents
    .filter((sp) => sp.student_id === student.id)
    .map((sp) => {
      const parent = profiles.get(sp.parent_id);
      return {
        id: sp.parent_id,
        name: parent ? fullName(parent.first_name, parent.last_name) : "Unknown",
        email: parent?.email ?? "",
        relationship: sp.relationship,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    id: student.id,
    profileId: student.profile_id,
    firstName: profile?.first_name ?? "Unknown",
    lastName: profile?.last_name ?? "",
    email: profile?.email ?? "",
    studentNumber: student.student_number,
    gradeLevel: student.grade_level,
    dateOfBirth: student.date_of_birth,
    address: student.address,
    createdAt: student.created_at,
    guardians,
    classCount: classStudents.filter((cs) => cs.student_id === student.id).length,
  };
}

function buildClassView(
  cls: ClassRow,
  profiles: ProfileMap,
  classStudents: ClassStudentRow[],
  assignments: AssignmentRow[]
): ClassView {
  return {
    id: cls.id,
    name: cls.name,
    subject: cls.subject,
    gradeLevel: cls.grade_level,
    room: cls.room,
    schedule: Array.isArray(cls.schedule) ? cls.schedule : [],
    teacherId: cls.teacher_id,
    teacherName: cls.teacher_id ? nameOf(profiles, cls.teacher_id) : null,
    studentCount: classStudents.filter((cs) => cs.class_id === cls.id).length,
    assignmentCount: assignments.filter((a) => a.class_id === cls.id).length,
    createdAt: cls.created_at,
  };
}

function buildAssignmentView(
  profiles: ProfileMap,
  classes: Map<string, ClassRow>,
  assignment: AssignmentRow,
  now = Date.now()
): AssignmentView {
  const cls = classes.get(assignment.class_id);
  return {
    id: assignment.id,
    classId: assignment.class_id,
    className: cls?.name ?? "Unknown class",
    title: assignment.title,
    description: assignment.description,
    dueDate: assignment.due_date,
    totalPoints: assignment.total_points,
    createdByName: nameOf(profiles, assignment.created_by),
    createdAt: assignment.created_at,
    status: assignmentState(assignment.due_date, now),
  };
}

function buildFeeView(
  profiles: ProfileMap,
  studentMap: Map<string, StudentRow>,
  fee: FeeRow,
  today = todayISO()
): FeeView {
  return {
    id: fee.id,
    studentId: fee.student_id,
    studentName: studentName(profiles, studentMap, fee.student_id),
    title: fee.title,
    amount: Number(fee.amount),
    dueDate: fee.due_date,
    status: computeFeeEffectiveStatus(
      { status: fee.status, dueDate: fee.due_date },
      today
    ),
    rawStatus: fee.status,
    paidAt: fee.paid_at,
    createdAt: fee.created_at,
  };
}

function buildMessageView(profiles: ProfileMap, message: MessageRow): MessageView {
  const sender = profiles.get(message.sender_id);
  const recipient = profiles.get(message.recipient_id);
  return {
    id: message.id,
    senderId: message.sender_id,
    senderName: sender ? fullName(sender.first_name, sender.last_name) : "Former member",
    senderEmail: sender?.email ?? "",
    senderRole: sender?.role ?? "student",
    recipientId: message.recipient_id,
    recipientName: recipient ? fullName(recipient.first_name, recipient.last_name) : "Former member",
    recipientEmail: recipient?.email ?? "",
    recipientRole: recipient?.role ?? "student",
    subject: message.subject,
    body: message.body,
    readAt: message.read_at,
    createdAt: message.created_at,
  };
}

function buildAnnouncementView(profiles: ProfileMap, row: AnnouncementRow): AnnouncementView {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    priority: row.priority,
    audience: row.audience,
    pinned: row.pinned,
    authorId: row.author_id,
    authorName: nameOf(profiles, row.author_id),
    createdAt: row.created_at,
  };
}

/* ── Repository factory ─────────────────────────────────────── */

export function createSupabaseRepo(session: SessionUser): EduRepo {
  const client = () => createSupabaseServerClient();
  const schoolId = session.schoolId;

  async function fetchProfiles(supabase: SupabaseClient): Promise<ProfileRow[]> {
    return rows<ProfileRow>(
      supabase.from("profiles").select("*").eq("school_id", schoolId),
      "Could not load people."
    );
  }

  return {
    async getUnreadCounts() {
      const supabase = await client();
      const { count, error } = await supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("school_id", schoolId)
        .eq("recipient_id", session.id)
        .is("read_at", null);
      if (error) throw mapError(error, "Could not count unread messages.");
      return { messages: count ?? 0 };
    },

    async getDashboard(): Promise<DashboardData> {
      const supabase = await client();
      const now = new Date();
      const today = todayISO(now);
      const nowMs = now.getTime();
      const [profiles, students, classes, classStudents, fees, assignments, attendance, activity, unread] =
        await Promise.all([
          fetchProfiles(supabase),
          rows<StudentRow>(supabase.from("students").select("*").eq("school_id", schoolId), "Could not load students."),
          rows<ClassRow>(supabase.from("classes").select("*").eq("school_id", schoolId), "Could not load classes."),
          rows<ClassStudentRow>(supabase.from("class_students").select("*"), "Could not load enrolments."),
          rows<FeeRow>(supabase.from("fees").select("*").eq("school_id", schoolId), "Could not load fees."),
          rows<AssignmentRow>(supabase.from("assignments").select("*").eq("school_id", schoolId), "Could not load assignments."),
          rows<AttendanceRow>(supabase.from("attendance").select("*").eq("school_id", schoolId), "Could not load attendance."),
          rows<ActivityRow>(
            supabase.from("activity_logs").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }).limit(8),
            "Could not load activity."
          ),
          (async () => {
            const { count } = await supabase
              .from("messages")
              .select("id", { count: "exact", head: true })
              .eq("school_id", schoolId)
              .eq("recipient_id", session.id)
              .is("read_at", null);
            return count ?? 0;
          })(),
        ]);

      const pMap = profileMap(profiles);
      const classMap = new Map(classes.map((c) => [c.id, c]));
      const classIds = new Set(classes.map((c) => c.id));

      let studentsCount = students.length;
      if (session.role === "admin") {
        studentsCount = students.length;
      } else if (session.role === "teacher") {
        studentsCount = new Set(
          classStudents.filter((cs) => classIds.has(cs.class_id)).map((cs) => cs.student_id)
        ).size;
      }

      const feeSummary = summarizeFees(
        fees.map((f) => ({ amount: Number(f.amount), status: f.status, dueDate: f.due_date })),
        today
      );

      const scopedAssignments = assignments.filter((a) => classIds.has(a.class_id));
      const upcoming = scopedAssignments
        .filter((a) => new Date(a.due_date).getTime() >= nowMs)
        .sort((a, b) => a.due_date.localeCompare(b.due_date));
      const overdueCount = scopedAssignments.filter((a) => new Date(a.due_date).getTime() < nowMs).length;

      const teachersCount =
        session.role === "admin" ? profiles.filter((p) => p.role === "teacher").length : 0;

      const recentActivity = activity.map((l) => ({
        id: l.id,
        actorName: nameOf(pMap, l.actor_id),
        action: l.action,
        entity: l.entity,
        summary: l.summary,
        createdAt: l.created_at,
      }));

      return {
        stats: {
          students: studentsCount,
          teachers: teachersCount,
          classes: classes.length,
          attendanceRate: attendanceRate(attendance),
          pendingFeesAmount: feeSummary.pending,
          overdueFeesAmount: feeSummary.overdue,
          collectedFeesAmount: feeSummary.collected,
          upcomingAssignments: upcoming.length,
          overdueAssignments: overdueCount,
          unreadMessages: unread,
        },
        attendanceTrend: buildAttendanceTrend(attendance, 14, now),
        upcomingAssignments: upcoming
          .slice(0, 5)
          .map((a) => buildAssignmentView(pMap, classMap, a, nowMs)),
        recentActivity,
        feeSummary,
      };
    },

    async getReportData(): Promise<ReportData> {
      requireAdmin(session.role);
      const supabase = await client();
      const now = new Date();
      const today = todayISO(now);
      const [profiles, students, classes, attendance, fees, assignments] = await Promise.all([
        fetchProfiles(supabase),
        rows<StudentRow>(supabase.from("students").select("*").eq("school_id", schoolId), "Could not load students."),
        rows<ClassRow>(supabase.from("classes").select("*").eq("school_id", schoolId), "Could not load classes."),
        rows<AttendanceRow>(supabase.from("attendance").select("*").eq("school_id", schoolId), "Could not load attendance."),
        rows<FeeRow>(supabase.from("fees").select("*").eq("school_id", schoolId), "Could not load fees."),
        rows<AssignmentRow>(supabase.from("assignments").select("*").eq("school_id", schoolId), "Could not load assignments."),
      ]);

      const byGrade = new Map<string, number>();
      for (const s of students) byGrade.set(s.grade_level, (byGrade.get(s.grade_level) ?? 0) + 1);
      const studentsByGrade = [...byGrade.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));

      const bySubject = new Map<string, number>();
      for (const c of classes) bySubject.set(c.subject, (bySubject.get(c.subject) ?? 0) + 1);
      const classesBySubject = [...bySubject.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

      const attendanceByClass = classes
        .map((cls) => {
          const classRows = attendance.filter((r) => r.class_id === cls.id);
          const attended = classRows.filter((r) => r.status !== "absent").length;
          return {
            className: cls.name,
            rate: attendanceRate(classRows),
            attended,
            total: classRows.length,
          };
        })
        .sort((a, b) => a.className.localeCompare(b.className));

      const upcoming = assignments.filter((a) => assignmentState(a.due_date, now.getTime()) === "upcoming").length;

      return {
        totals: {
          students: students.length,
          teachers: profiles.filter((p) => p.role === "teacher").length,
          parents: profiles.filter((p) => p.role === "parent").length,
          classes: classes.length,
          attendanceRate: attendanceRate(attendance),
        },
        studentsByGrade,
        classesBySubject,
        attendanceByClass,
        feeSummary: summarizeFees(
          fees.map((f) => ({ amount: Number(f.amount), status: f.status, dueDate: f.due_date })),
          today
        ),
        assignmentStats: { upcoming, overdue: assignments.length - upcoming, total: assignments.length },
        attendanceTrend: buildAttendanceTrend(attendance, 14, now),
      };
    },

    async getStudents(params: StudentListParams = {}): Promise<Paginated<StudentView>> {
      const supabase = await client();
      const [profiles, studentRows, studentParents, classStudents] = await Promise.all([
        fetchProfiles(supabase),
        rows<StudentRow>(supabase.from("students").select("*").eq("school_id", schoolId), "Could not load students."),
        rows<StudentParentRow>(supabase.from("student_parents").select("*"), "Could not load guardians."),
        rows<ClassStudentRow>(supabase.from("class_students").select("*"), "Could not load enrolments."),
      ]);
      const pMap = profileMap(profiles);
      const search = params.search?.trim().toLowerCase();
      let filtered = studentRows;
      if (search) {
        filtered = filtered.filter((s) => {
          const p = pMap.get(s.profile_id);
          return (
            (p && `${p.first_name} ${p.last_name} ${p.email}`.toLowerCase().includes(search)) ||
            s.student_number.toLowerCase().includes(search)
          );
        });
      }
      if (params.grade) filtered = filtered.filter((s) => s.grade_level === params.grade);
      const sorted = [...filtered].sort(compareStudents(pMap));
      const views = sorted.map((s) => buildStudentView(s, pMap, studentParents, classStudents));
      return paginate(views, params.page ?? 1, params.pageSize ?? 8);
    },

    async getStudentOptions(): Promise<StudentOption[]> {
      const supabase = await client();
      const [profiles, studentRows] = await Promise.all([
        fetchProfiles(supabase),
        rows<StudentRow>(supabase.from("students").select("*").eq("school_id", schoolId), "Could not load students."),
      ]);
      const pMap = profileMap(profiles);
      return [...studentRows].sort(compareStudents(pMap)).map((s) => {
        const p = pMap.get(s.profile_id);
        return {
          id: s.id,
          name: p ? fullName(p.first_name, p.last_name) : "Unknown",
          gradeLevel: s.grade_level,
          email: p?.email ?? "",
        };
      });
    },

    async getStudent(id: string): Promise<StudentDetail | null> {
      const supabase = await client();
      const student = await maybeOne<StudentRow>(
        supabase.from("students").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the student."
      );
      if (!student) return null;

      const [profiles, studentParents, classStudents, allClasses, fees, attendance, allAssignments] =
        await Promise.all([
          fetchProfiles(supabase),
          rows<StudentParentRow>(supabase.from("student_parents").select("*").eq("student_id", id), "Could not load guardians."),
          rows<ClassStudentRow>(supabase.from("class_students").select("*").eq("student_id", id), "Could not load enrolment."),
          rows<ClassRow>(supabase.from("classes").select("*").eq("school_id", schoolId), "Could not load classes."),
          rows<FeeRow>(supabase.from("fees").select("*").eq("student_id", id), "Could not load fees."),
          rows<AttendanceRow>(
            supabase.from("attendance").select("*").eq("student_id", id).order("date", { ascending: false }),
            "Could not load attendance."
          ),
          rows<AssignmentRow>(supabase.from("assignments").select("*").eq("school_id", schoolId), "Could not load assignments."),
        ]);

      const pMap = profileMap(profiles);
      const classMap = new Map(allClasses.map((c) => [c.id, c]));
      const enrolledClassIds = new Set(classStudents.map((cs) => cs.class_id));
      const enrolledClasses = allClasses
        .filter((c) => enrolledClassIds.has(c.id))
        .sort((a, b) => a.name.localeCompare(b.name));

      const showFees = session.role !== "teacher";
      const today = todayISO();
      const studentMap = new Map([[student.id, student]]);

      const feeViews = showFees
        ? fees
            .map((f) => buildFeeView(pMap, studentMap, f, today))
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        : [];

      const present = attendance.filter((r) => r.status === "present").length;
      const absent = attendance.filter((r) => r.status === "absent").length;
      const tardy = attendance.filter((r) => r.status === "tardy").length;

      const assignments = allAssignments
        .filter((a) => enrolledClassIds.has(a.class_id))
        .sort((a, b) => a.due_date.localeCompare(b.due_date))
        .map((a) => buildAssignmentView(pMap, classMap, a));

      const studentView = buildStudentView(student, pMap, studentParents, classStudents);

      return {
        student: studentView,
        classes: enrolledClasses.map((c) => ({
          id: c.id,
          name: c.name,
          subject: c.subject,
          teacherName: c.teacher_id ? nameOf(pMap, c.teacher_id) : null,
        })),
        fees: feeViews,
        attendance: {
          total: attendance.length,
          present,
          absent,
          tardy,
          rate: attendanceRate(attendance),
          recent: attendance.slice(0, 10).map((r) => {
            const cls = classMap.get(r.class_id);
            return {
              id: r.id,
              date: r.date,
              status: r.status,
              studentId: r.student_id,
              studentName: fullName(studentView.firstName, studentView.lastName),
              classId: r.class_id,
              className: cls?.name ?? "Unknown class",
            };
          }),
        },
        assignments,
      };
    },

    async createStudent(input: CreateStudentInput): Promise<CreateStudentResult> {
      requireAdmin(session.role);
      const supabase = await client();
      const admin = requireAdminClient();
      const email = input.email.trim().toLowerCase();

      const { data: existing } = await admin
        .from("profiles")
        .select("id")
        .eq("email", email)
        .eq("school_id", schoolId)
        .maybeSingle();
      if (existing) throw Errors.conflict("An account with this email already exists.");

      if (input.guardian?.existingParentId) {
        const { data: parent } = await admin
          .from("profiles")
          .select("id")
          .eq("id", input.guardian.existingParentId)
          .eq("school_id", schoolId)
          .eq("role", "parent")
          .maybeSingle();
        if (!parent) throw Errors.validation("Selected guardian was not found.");
      } else if (input.guardian?.newParent) {
        const { data: parent } = await admin
          .from("profiles")
          .select("id")
          .eq("email", input.guardian.newParent.email.trim().toLowerCase())
          .eq("school_id", schoolId)
          .maybeSingle();
        if (parent) {
          throw Errors.conflict(
            "A parent account with that email already exists. Choose them from the list instead."
          );
        }
      }

      let studentNumber = input.studentNumber.trim();
      if (studentNumber) {
        const { data: clash } = await admin
          .from("students")
          .select("id")
          .eq("school_id", schoolId)
          .eq("student_number", studentNumber)
          .maybeSingle();
        if (clash) throw Errors.conflict("That student number is already in use.");
      } else {
        for (let i = 0; i < 10 && !studentNumber; i++) {
          const candidate = `S-${new Date().getFullYear()}-${randomDigits(4)}`;
          const { data: clash } = await admin
            .from("students")
            .select("id")
            .eq("school_id", schoolId)
            .eq("student_number", candidate)
            .maybeSingle();
          if (!clash) studentNumber = candidate;
        }
        if (!studentNumber) throw Errors.internal("Could not allocate a student number.");
      }

      const createdAuthIds: string[] = [];
      try {
        const tempPassword = generateTempPassword();
        const studentUserId = await createAuthUser(admin, {
          email,
          password: tempPassword,
          firstName: input.firstName,
          lastName: input.lastName,
          role: "student",
        });
        createdAuthIds.push(studentUserId);

        const { error: profileError } = await admin.from("profiles").insert({
          id: studentUserId,
          school_id: schoolId,
          email,
          first_name: input.firstName,
          last_name: input.lastName,
          role: "student",
        });
        if (profileError) throw mapError(profileError, "Could not create the student profile.");

        const studentRow = await one<StudentRow>(
          supabase
            .from("students")
            .insert({
              school_id: schoolId,
              profile_id: studentUserId,
              student_number: studentNumber,
              grade_level: input.gradeLevel,
              date_of_birth: input.dateOfBirth || null,
              address: input.address?.trim() || null,
            })
            .select("*")
            .single(),
          "Could not create the student record."
        );

        let guardianTempPassword: string | undefined;
        const guardians: GuardianView[] = [];
        if (input.guardian) {
          const g = input.guardian;
          let parentId = g.existingParentId;
          if (g.newParent) {
            const gp = g.newParent;
            guardianTempPassword = generateTempPassword();
            parentId = await createAuthUser(admin, {
              email: gp.email.trim().toLowerCase(),
              password: guardianTempPassword,
              firstName: gp.firstName,
              lastName: gp.lastName,
              role: "parent",
            });
            createdAuthIds.push(parentId);
            const { error: gpError } = await admin.from("profiles").insert({
              id: parentId,
              school_id: schoolId,
              email: gp.email.trim().toLowerCase(),
              first_name: gp.firstName,
              last_name: gp.lastName,
              role: "parent",
            });
            if (gpError) throw mapError(gpError, "Could not create the guardian profile.");
          }
          if (parentId) {
            const { error: linkError } = await supabase.from("student_parents").insert({
              student_id: studentRow.id,
              parent_id: parentId,
              relationship: g.relationship?.trim() || null,
            });
            if (linkError) throw mapError(linkError, "Could not link the guardian.");
            const { data: parent } = await admin
              .from("profiles")
              .select("id, first_name, last_name, email")
              .eq("id", parentId)
              .maybeSingle();
            if (parent) {
              guardians.push({
                id: parent.id,
                name: fullName(parent.first_name, parent.last_name),
                email: parent.email,
                relationship: g.relationship?.trim() || null,
              });
            }
          }
        }

        await logActivity(
          supabase,
          session,
          "student.created",
          "student",
          studentRow.id,
          `Added ${input.firstName} ${input.lastName} (${input.gradeLevel})`
        );

        return {
          student: {
            id: studentRow.id,
            profileId: studentRow.profile_id,
            firstName: input.firstName,
            lastName: input.lastName,
            email,
            studentNumber: studentRow.student_number,
            gradeLevel: studentRow.grade_level,
            dateOfBirth: studentRow.date_of_birth,
            address: studentRow.address,
            createdAt: studentRow.created_at,
            guardians,
            classCount: 0,
          },
          tempPassword,
          guardianTempPassword,
        };
      } catch (error) {
        for (const userId of createdAuthIds.reverse()) {
          try {
            await admin.auth.admin.deleteUser(userId);
          } catch {
            // best-effort rollback
          }
        }
        throw error;
      }
    },

    async updateStudent(id: string, input: UpdateStudentInput): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const student = await maybeOne<StudentRow>(
        supabase.from("students").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the student."
      );
      if (!student) throw Errors.notFound("Student not found.");

      const { data: clash } = await supabase
        .from("students")
        .select("id")
        .eq("school_id", schoolId)
        .eq("student_number", input.studentNumber)
        .neq("id", id)
        .maybeSingle();
      if (clash) throw Errors.conflict("That student number is already in use.");

      const { error: profileError } = await supabase
        .from("profiles")
        .update({ first_name: input.firstName, last_name: input.lastName })
        .eq("id", student.profile_id)
        .eq("school_id", schoolId);
      if (profileError) throw mapError(profileError, "Could not update the student profile.");

      const { error } = await supabase
        .from("students")
        .update({
          student_number: input.studentNumber,
          grade_level: input.gradeLevel,
          date_of_birth: input.dateOfBirth || null,
          address: input.address?.trim() || null,
        })
        .eq("id", id)
        .eq("school_id", schoolId);
      if (error) throw mapError(error, "Could not update the student.");

      await logActivity(supabase, session, "student.updated", "student", id, `Updated ${input.firstName} ${input.lastName}`);
    },

    async deleteStudent(id: string): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const admin = requireAdminClient();
      const student = await maybeOne<StudentRow>(
        supabase.from("students").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the student."
      );
      if (!student) throw Errors.notFound("Student not found.");
      const { data: profile } = await admin
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", student.profile_id)
        .maybeSingle();
      const label = profile ? fullName(profile.first_name, profile.last_name) : "student";

      const { error: authError } = await admin.auth.admin.deleteUser(student.profile_id);
      if (authError && !/not found/i.test(authError.message)) {
        throw Errors.internal("Could not remove the student's login.");
      }
      // Ensure the profile and student are gone even if the auth user had already been removed.
      await admin.from("students").delete().eq("id", id).eq("school_id", schoolId);
      await admin.from("profiles").delete().eq("id", student.profile_id).eq("school_id", schoolId);

      await logActivity(supabase, session, "student.deleted", "student", id, `Removed student ${label}`);
    },

    async attachGuardian(studentId: string, parentId: string, relationship: string | null): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const student = await maybeOne<StudentRow>(
        supabase.from("students").select("id").eq("id", studentId).eq("school_id", schoolId).maybeSingle(),
        "Could not load the student."
      );
      if (!student) throw Errors.notFound("Student not found.");
      const parent = await maybeOne<ProfileRow>(
        supabase.from("profiles").select("*").eq("id", parentId).eq("school_id", schoolId).eq("role", "parent").maybeSingle(),
        "Could not load the guardian."
      );
      if (!parent) throw Errors.validation("Choose a parent or guardian account from this school.");

      const existing = await maybeOne<StudentParentRow>(
        supabase.from("student_parents").select("*").eq("student_id", studentId).eq("parent_id", parentId).maybeSingle(),
        "Could not check existing guardians."
      );
      if (existing) throw Errors.conflict("That guardian is already linked to this student.");

      const { error } = await supabase
        .from("student_parents")
        .insert({ student_id: studentId, parent_id: parentId, relationship: relationship?.trim() || null });
      if (error) throw mapError(error, "Could not link the guardian.");

      await logActivity(
        supabase,
        session,
        "student.guardian_attached",
        "student",
        studentId,
        `Linked ${fullName(parent.first_name, parent.last_name)} to student`
      );
    },

    async detachGuardian(studentId: string, parentId: string): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const student = await maybeOne<StudentRow>(
        supabase.from("students").select("id").eq("id", studentId).eq("school_id", schoolId).maybeSingle(),
        "Could not load the student."
      );
      if (!student) throw Errors.notFound("Student not found.");
      const { data, error } = await supabase
        .from("student_parents")
        .delete()
        .eq("student_id", studentId)
        .eq("parent_id", parentId)
        .select("parent_id");
      if (error) throw mapError(error, "Could not unlink the guardian.");
      if (!data || data.length === 0) throw Errors.notFound("Guardian link not found.");
      await logActivity(supabase, session, "student.guardian_detached", "student", studentId, "Unlinked a guardian");
    },

    async getPeople(params = {}): Promise<PersonView[]> {
      requireAdmin(session.role);
      const supabase = await client();
      const [profiles, studentParents, students, classes] = await Promise.all([
        fetchProfiles(supabase),
        rows<StudentParentRow>(supabase.from("student_parents").select("*"), "Could not load guardians."),
        rows<StudentRow>(supabase.from("students").select("*").eq("school_id", schoolId), "Could not load students."),
        rows<ClassRow>(supabase.from("classes").select("*").eq("school_id", schoolId), "Could not load classes."),
      ]);
      const pMap = profileMap(profiles);
      const studentMap = new Map(students.map((s) => [s.id, s]));
      const roleOrder: Record<Role, number> = { admin: 0, teacher: 1, parent: 2, student: 3 };
      const search = params.search?.trim().toLowerCase();
      return profiles
        .filter((p) => p.role !== "student")
        .filter((p) => (params.role && params.role !== "all" ? p.role === params.role : true))
        .filter((p) =>
          search ? `${p.first_name} ${p.last_name} ${p.email}`.toLowerCase().includes(search) : true
        )
        .sort(
          (a, b) =>
            roleOrder[a.role] - roleOrder[b.role] ||
            fullName(a.first_name, a.last_name).localeCompare(fullName(b.first_name, b.last_name))
        )
        .map((p) => ({
          id: p.id,
          firstName: p.first_name,
          lastName: p.last_name,
          email: p.email,
          role: p.role,
          createdAt: p.created_at,
          linkedStudents: studentParents
            .filter((sp) => sp.parent_id === p.id)
            .map((sp) => studentName(pMap, studentMap, sp.student_id))
            .filter(Boolean),
          classesTaught: classes.filter((c) => c.teacher_id === p.id).map((c) => c.name),
        }));
    },

    async createPerson(input: CreatePersonInput): Promise<{ person: PersonView; tempPassword: string }> {
      requireAdmin(session.role);
      const supabase = await client();
      const admin = requireAdminClient();
      const email = input.email.trim().toLowerCase();
      const { data: existing } = await admin
        .from("profiles")
        .select("id")
        .eq("email", email)
        .eq("school_id", schoolId)
        .maybeSingle();
      if (existing) throw Errors.conflict("An account with this email already exists.");

      const tempPassword = generateTempPassword();
      const userId = await createAuthUser(admin, {
        email,
        password: tempPassword,
        firstName: input.firstName,
        lastName: input.lastName,
        role: input.role,
      });
      const { error } = await admin.from("profiles").insert({
        id: userId,
        school_id: schoolId,
        email,
        first_name: input.firstName,
        last_name: input.lastName,
        role: input.role,
      });
      if (error) {
        await admin.auth.admin.deleteUser(userId).catch(() => undefined);
        throw mapError(error, "Could not create the profile.");
      }
      const { data: created } = await admin
        .from("profiles")
        .select("created_at")
        .eq("id", userId)
        .maybeSingle();

      await logActivity(
        supabase,
        session,
        "person.created",
        "profile",
        userId,
        `Added ${input.role} ${input.firstName} ${input.lastName}`
      );

      return {
        person: {
          id: userId,
          firstName: input.firstName,
          lastName: input.lastName,
          email,
          role: input.role,
          createdAt: created?.created_at ?? new Date().toISOString(),
          linkedStudents: [],
          classesTaught: [],
        },
        tempPassword,
      };
    },

    async deletePerson(id: string): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const admin = requireAdminClient();
      const target = await maybeOne<ProfileRow>(
        supabase.from("profiles").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the person."
      );
      if (!target) throw Errors.notFound("Person not found.");
      if (target.id === session.id) throw Errors.validation("You cannot remove your own account.");
      if (target.role === "student") throw Errors.validation("Remove students from the Students page instead.");
      if (target.role === "admin") {
        const { count } = await supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("school_id", schoolId)
          .eq("role", "admin");
        if ((count ?? 0) <= 1) throw Errors.validation("A school needs at least one administrator.");
      }
      const { error: authError } = await admin.auth.admin.deleteUser(id);
      if (authError && !/not found/i.test(authError.message)) {
        throw Errors.internal("Could not remove this person's login.");
      }
      await admin.from("profiles").delete().eq("id", id).eq("school_id", schoolId);
      await logActivity(
        supabase,
        session,
        "person.deleted",
        "profile",
        id,
        `Removed ${fullName(target.first_name, target.last_name)}`
      );
    },

    async getContacts(): Promise<Contact[]> {
      const supabase = await client();
      const profiles = await fetchProfiles(supabase);
      const roleOrder: Record<Role, number> = { admin: 0, teacher: 1, parent: 2, student: 3 };
      const staffOnly = session.role === "student" || session.role === "parent";
      return profiles
        .filter((p) => p.id !== session.id)
        .filter((p) => (staffOnly ? p.role === "admin" || p.role === "teacher" : true))
        .sort(
          (a, b) =>
            roleOrder[a.role] - roleOrder[b.role] ||
            fullName(a.first_name, a.last_name).localeCompare(fullName(b.first_name, b.last_name))
        )
        .map((p) => ({
          id: p.id,
          name: fullName(p.first_name, p.last_name),
          email: p.email,
          role: p.role,
        }));
    },

    async getClasses(params = {}): Promise<ClassView[]> {
      const supabase = await client();
      const [profiles, classRows, classStudents, assignments] = await Promise.all([
        fetchProfiles(supabase),
        rows<ClassRow>(supabase.from("classes").select("*").eq("school_id", schoolId), "Could not load classes."),
        rows<ClassStudentRow>(supabase.from("class_students").select("*"), "Could not load enrolments."),
        rows<AssignmentRow>(supabase.from("assignments").select("*").eq("school_id", schoolId), "Could not load assignments."),
      ]);
      const pMap = profileMap(profiles);
      const search = params.search?.trim().toLowerCase();
      return classRows
        .filter((c) => (params.grade ? c.grade_level === params.grade : true))
        .filter((c) =>
          search
            ? `${c.name} ${c.subject} ${c.grade_level} ${c.room ?? ""} ${nameOf(pMap, c.teacher_id)}`
                .toLowerCase()
                .includes(search)
            : true
        )
        .sort(
          (a, b) =>
            a.grade_level.localeCompare(b.grade_level, undefined, { numeric: true }) ||
            a.name.localeCompare(b.name)
        )
        .map((c) => buildClassView(c, pMap, classStudents, assignments));
    },

    async getClass(id: string): Promise<ClassDetail | null> {
      const supabase = await client();
      const cls = await maybeOne<ClassRow>(
        supabase.from("classes").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the class."
      );
      if (!cls) return null;

      const [profiles, classStudents, assignments] = await Promise.all([
        fetchProfiles(supabase),
        rows<ClassStudentRow>(supabase.from("class_students").select("*").eq("class_id", id), "Could not load enrolment."),
        rows<AssignmentRow>(
          supabase.from("assignments").select("*").eq("class_id", id).order("due_date", { ascending: true }),
          "Could not load assignments."
        ),
      ]);
      const studentIds = classStudents.map((cs) => cs.student_id);
      const enrolled = studentIds.length
        ? await rows<StudentRow>(supabase.from("students").select("*").in("id", studentIds), "Could not load students.")
        : [];
      const allClassStudentsForCount = classStudents;
      const pMap = profileMap(profiles);
      const students: StudentOption[] = [...enrolled].sort(compareStudents(pMap)).map((s) => {
        const p = pMap.get(s.profile_id);
        return {
          id: s.id,
          name: p ? fullName(p.first_name, p.last_name) : "Unknown",
          gradeLevel: s.grade_level,
          email: p?.email ?? "",
        };
      });
      const classMap = new Map([[cls.id, cls]]);
      return {
        class: buildClassView(cls, pMap, allClassStudentsForCount, assignments),
        students,
        assignments: assignments.map((a) => buildAssignmentView(pMap, classMap, a)),
      };
    },

    async createClass(input: ClassInput): Promise<{ id: string }> {
      requireAdmin(session.role);
      const supabase = await client();
      if (input.teacherId) {
        const teacher = await maybeOne<ProfileRow>(
          supabase.from("profiles").select("id").eq("id", input.teacherId).eq("school_id", schoolId).eq("role", "teacher").maybeSingle(),
          "Could not load the teacher."
        );
        if (!teacher) throw Errors.validation("Choose a teacher from this school.");
      }
      const row = await one<ClassRow>(
        supabase
          .from("classes")
          .insert({
            school_id: schoolId,
            name: input.name,
            subject: input.subject,
            grade_level: input.gradeLevel,
            teacher_id: input.teacherId || null,
            room: input.room?.trim() || null,
            schedule: input.schedule,
          })
          .select("*")
          .single(),
        "Could not create the class."
      );
      await logActivity(supabase, session, "class.created", "class", row.id, `Created class ${row.name}`);
      return { id: row.id };
    },

    async updateClass(id: string, input: ClassInput): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const cls = await maybeOne<ClassRow>(
        supabase.from("classes").select("id").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the class."
      );
      if (!cls) throw Errors.notFound("Class not found.");
      if (input.teacherId) {
        const teacher = await maybeOne<ProfileRow>(
          supabase.from("profiles").select("id").eq("id", input.teacherId).eq("school_id", schoolId).eq("role", "teacher").maybeSingle(),
          "Could not load the teacher."
        );
        if (!teacher) throw Errors.validation("Choose a teacher from this school.");
      }
      const { error } = await supabase
        .from("classes")
        .update({
          name: input.name,
          subject: input.subject,
          grade_level: input.gradeLevel,
          teacher_id: input.teacherId || null,
          room: input.room?.trim() || null,
          schedule: input.schedule,
        })
        .eq("id", id)
        .eq("school_id", schoolId);
      if (error) throw mapError(error, "Could not update the class.");
      await logActivity(supabase, session, "class.updated", "class", id, `Updated class ${input.name}`);
    },

    async deleteClass(id: string): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const cls = await maybeOne<ClassRow>(
        supabase.from("classes").select("id, name").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the class."
      );
      if (!cls) throw Errors.notFound("Class not found.");
      const { error } = await supabase.from("classes").delete().eq("id", id).eq("school_id", schoolId);
      if (error) throw mapError(error, "Could not delete the class.");
      await logActivity(supabase, session, "class.deleted", "class", id, `Deleted class ${cls.name}`);
    },

    async setClassStudents(classId: string, studentIds: string[]): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const cls = await maybeOne<ClassRow>(
        supabase.from("classes").select("id, name").eq("id", classId).eq("school_id", schoolId).maybeSingle(),
        "Could not load the class."
      );
      if (!cls) throw Errors.notFound("Class not found.");
      const unique = [...new Set(studentIds)];
      if (unique.length) {
        const found = await rows<{ id: string }>(
          supabase.from("students").select("id").eq("school_id", schoolId).in("id", unique),
          "Could not verify students."
        );
        if (found.length !== unique.length) {
          throw Errors.validation("One of the selected students was not found.");
        }
      }
      const { error: deleteError } = await supabase.from("class_students").delete().eq("class_id", classId);
      if (deleteError) throw mapError(deleteError, "Could not update enrolment.");
      if (unique.length) {
        const { error: insertError } = await supabase
          .from("class_students")
          .insert(unique.map((studentId) => ({ class_id: classId, student_id: studentId })));
        if (insertError) throw mapError(insertError, "Could not update enrolment.");
      }
      await logActivity(
        supabase,
        session,
        "class.enrolment_updated",
        "class",
        classId,
        `Updated enrolment for ${cls.name} (${unique.length} students)`
      );
    },

    async getAttendanceSheet(classId: string, date: string): Promise<AttendanceSheet | null> {
      const supabase = await client();
      const cls = await maybeOne<ClassRow>(
        supabase.from("classes").select("*").eq("id", classId).eq("school_id", schoolId).maybeSingle(),
        "Could not load the class."
      );
      if (!cls) return null;
      if (!(session.role === "admin" || (session.role === "teacher" && cls.teacher_id === session.id))) {
        throw Errors.forbidden("Only administrators and the class teacher can take attendance.");
      }
      const [profiles, classStudents, existing] = await Promise.all([
        fetchProfiles(supabase),
        rows<ClassStudentRow>(supabase.from("class_students").select("*").eq("class_id", classId), "Could not load enrolment."),
        rows<AttendanceRow>(
          supabase.from("attendance").select("*").eq("class_id", classId).eq("date", date),
          "Could not load attendance."
        ),
      ]);
      const rosterIds = classStudents.map((cs) => cs.student_id);
      const enrolled = rosterIds.length
        ? await rows<StudentRow>(supabase.from("students").select("*").in("id", rosterIds), "Could not load students.")
        : [];
      const pMap = profileMap(profiles);
      const byStudent = new Map(existing.map((a) => [a.student_id, a.status]));
      return {
        classId,
        className: cls.name,
        date,
        rows: [...enrolled].sort(compareStudents(pMap)).map((s) => {
          const p = pMap.get(s.profile_id);
          return {
            studentId: s.id,
            name: p ? fullName(p.first_name, p.last_name) : "Unknown",
            studentNumber: s.student_number,
            status: byStudent.get(s.id) ?? null,
          };
        }),
      };
    },

    async saveAttendance(
      classId: string,
      date: string,
      records: { studentId: string; status: AttendanceStatus }[]
    ): Promise<void> {
      const supabase = await client();
      const cls = await maybeOne<ClassRow>(
        supabase.from("classes").select("*").eq("id", classId).eq("school_id", schoolId).maybeSingle(),
        "Could not load the class."
      );
      if (!cls) throw Errors.notFound("Class not found.");
      if (!(session.role === "admin" || (session.role === "teacher" && cls.teacher_id === session.id))) {
        throw Errors.forbidden("Only administrators and the class teacher can take attendance.");
      }
      const roster = await rows<ClassStudentRow>(
        supabase.from("class_students").select("*").eq("class_id", classId),
        "Could not load enrolment."
      );
      const rosterIds = new Set(roster.map((cs) => cs.student_id));
      for (const record of records) {
        if (!rosterIds.has(record.studentId)) {
          throw Errors.validation("Attendance included a student who is not enrolled in this class.");
        }
      }
      if (records.length) {
        const { error } = await supabase.from("attendance").upsert(
          records.map((r) => ({
            school_id: schoolId,
            class_id: classId,
            student_id: r.studentId,
            date,
            status: r.status,
            recorded_by: session.id,
          })),
          { onConflict: "class_id,student_id,date" }
        );
        if (error) throw mapError(error, "Could not save attendance.");
      }
      await logActivity(
        supabase,
        session,
        "attendance.saved",
        "attendance",
        classId,
        `Recorded attendance for ${cls.name} (${date})`
      );
    },

    async listAttendance(params = {}): Promise<AttendanceRecordView[]> {
      const supabase = await client();
      let query = supabase.from("attendance").select("*").eq("school_id", schoolId);
      if (params.classId) query = query.eq("class_id", params.classId);
      if (params.from) query = query.gte("date", params.from);
      if (params.to) query = query.lte("date", params.to);
      const limit = Math.min(Math.max(params.limit ?? 200, 1), 1000);
      const attendanceRows = await rows<AttendanceRow>(
        query.order("date", { ascending: false }).limit(limit),
        "Could not load attendance."
      );
      if (attendanceRows.length === 0) return [];

      const [profiles, classes] = await Promise.all([
        fetchProfiles(supabase),
        rows<ClassRow>(supabase.from("classes").select("*").eq("school_id", schoolId), "Could not load classes."),
      ]);
      const studentIds = [...new Set(attendanceRows.map((a) => a.student_id))];
      const students = await rows<StudentRow>(
        supabase.from("students").select("*").in("id", studentIds),
        "Could not load students."
      );
      const pMap = profileMap(profiles);
      const classMap = new Map(classes.map((c) => [c.id, c]));
      const studentMap = new Map(students.map((s) => [s.id, s]));
      return [...attendanceRows]
        .sort((a, b) => b.date.localeCompare(a.date) || a.class_id.localeCompare(b.class_id))
        .map((r) => {
          const cls = classMap.get(r.class_id);
          return {
            id: r.id,
            date: r.date,
            status: r.status,
            studentId: r.student_id,
            studentName: studentName(pMap, studentMap, r.student_id),
            classId: r.class_id,
            className: cls?.name ?? "Unknown class",
          };
        });
    },

    async getAssignments(params = {}): Promise<AssignmentView[]> {
      const supabase = await client();
      const [profiles, classes, assignments] = await Promise.all([
        fetchProfiles(supabase),
        rows<ClassRow>(supabase.from("classes").select("*").eq("school_id", schoolId), "Could not load classes."),
        rows<AssignmentRow>(supabase.from("assignments").select("*").eq("school_id", schoolId), "Could not load assignments."),
      ]);
      const pMap = profileMap(profiles);
      const classMap = new Map(classes.map((c) => [c.id, c]));
      const now = Date.now();
      const search = params.search?.trim().toLowerCase();
      return assignments
        .map((a) => buildAssignmentView(pMap, classMap, a, now))
        .filter((a) =>
          search ? `${a.title} ${a.description} ${a.className}`.toLowerCase().includes(search) : true
        )
        .filter((a) => (params.status && params.status !== "all" ? a.status === params.status : true))
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === "upcoming" ? -1 : 1;
          return a.dueDate.localeCompare(b.dueDate);
        });
    },

    async createAssignment(input: AssignmentInput): Promise<{ id: string }> {
      const supabase = await client();
      const cls = await maybeOne<ClassRow>(
        supabase.from("classes").select("*").eq("id", input.classId).eq("school_id", schoolId).maybeSingle(),
        "Could not load the class."
      );
      if (!cls) throw Errors.notFound("Class not found.");
      if (!(session.role === "admin" || (session.role === "teacher" && cls.teacher_id === session.id))) {
        throw Errors.forbidden("You can only create assignments for classes you teach.");
      }
      const row = await one<AssignmentRow>(
        supabase
          .from("assignments")
          .insert({
            school_id: schoolId,
            class_id: input.classId,
            title: input.title,
            description: input.description,
            due_date: new Date(input.dueDate).toISOString(),
            total_points: input.totalPoints,
            created_by: session.id,
          })
          .select("*")
          .single(),
        "Could not create the assignment."
      );
      await logActivity(
        supabase,
        session,
        "assignment.created",
        "assignment",
        row.id,
        `Created “${row.title}” for ${cls.name}`
      );
      return { id: row.id };
    },

    async updateAssignment(id: string, input: AssignmentInput): Promise<void> {
      const supabase = await client();
      const assignment = await maybeOne<AssignmentRow>(
        supabase.from("assignments").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the assignment."
      );
      if (!assignment) throw Errors.notFound("Assignment not found.");
      const classes = await rows<ClassRow>(
        supabase.from("classes").select("*").eq("school_id", schoolId).in("id", [assignment.class_id, input.classId].filter((v, i, arr) => arr.indexOf(v) === i)),
        "Could not load the class."
      );
      const classMap = new Map(classes.map((c) => [c.id, c]));
      const targetClass = classMap.get(input.classId);
      const currentClass = classMap.get(assignment.class_id);
      const canManage = (c: ClassRow | undefined) =>
        Boolean(c && (session.role === "admin" || (session.role === "teacher" && c.teacher_id === session.id)));
      if (!targetClass) throw Errors.notFound("Class not found.");
      if (!canManage(targetClass) || !canManage(currentClass)) {
        throw Errors.forbidden("You can only manage assignments for classes you teach.");
      }
      const { error } = await supabase
        .from("assignments")
        .update({
          class_id: input.classId,
          title: input.title,
          description: input.description,
          due_date: new Date(input.dueDate).toISOString(),
          total_points: input.totalPoints,
        })
        .eq("id", id)
        .eq("school_id", schoolId);
      if (error) throw mapError(error, "Could not update the assignment.");
      await logActivity(supabase, session, "assignment.updated", "assignment", id, `Updated “${input.title}”`);
    },

    async deleteAssignment(id: string): Promise<void> {
      const supabase = await client();
      const assignment = await maybeOne<AssignmentRow>(
        supabase.from("assignments").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the assignment."
      );
      if (!assignment) throw Errors.notFound("Assignment not found.");
      const cls = await maybeOne<ClassRow>(
        supabase.from("classes").select("id, teacher_id").eq("id", assignment.class_id).maybeSingle(),
        "Could not load the class."
      );
      if (!(cls && (session.role === "admin" || (session.role === "teacher" && cls.teacher_id === session.id)))) {
        throw Errors.forbidden("You can only manage assignments for classes you teach.");
      }
      const { error } = await supabase.from("assignments").delete().eq("id", id).eq("school_id", schoolId);
      if (error) throw mapError(error, "Could not delete the assignment.");
      await logActivity(supabase, session, "assignment.deleted", "assignment", id, `Deleted “${assignment.title}”`);
    },

    async getFees(params = {}): Promise<FeeView[]> {
      if (session.role === "teacher") throw Errors.forbidden("Fees are managed by school administrators.");
      const supabase = await client();
      const [profiles, students, fees] = await Promise.all([
        fetchProfiles(supabase),
        rows<StudentRow>(supabase.from("students").select("*").eq("school_id", schoolId), "Could not load students."),
        rows<FeeRow>(supabase.from("fees").select("*").eq("school_id", schoolId), "Could not load fees."),
      ]);
      const pMap = profileMap(profiles);
      const studentMap = new Map(students.map((s) => [s.id, s]));
      const today = todayISO();
      const search = params.search?.trim().toLowerCase();
      const order = { overdue: 0, pending: 1, paid: 2 } as const;
      return fees
        .map((f) => buildFeeView(pMap, studentMap, f, today))
        .filter((f) => (search ? `${f.studentName} ${f.title}`.toLowerCase().includes(search) : true))
        .filter((f) => (params.status && params.status !== "all" ? f.status === params.status : true))
        .sort((a, b) => order[a.status] - order[b.status] || a.dueDate.localeCompare(b.dueDate));
    },

    async createFee(input: FeeInput): Promise<{ id: string }> {
      requireAdmin(session.role);
      const supabase = await client();
      const student = await maybeOne<StudentRow>(
        supabase.from("students").select("*").eq("id", input.studentId).eq("school_id", schoolId).maybeSingle(),
        "Could not load the student."
      );
      if (!student) throw Errors.notFound("Student not found.");
      const row = await one<FeeRow>(
        supabase
          .from("fees")
          .insert({
            school_id: schoolId,
            student_id: input.studentId,
            title: input.title,
            amount: Math.round(input.amount * 100) / 100,
            due_date: input.dueDate,
            status: "pending",
          })
          .select("*")
          .single(),
        "Could not create the fee."
      );
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, last_name")
        .eq("id", student.profile_id)
        .maybeSingle();
      await logActivity(
        supabase,
        session,
        "fee.created",
        "fee",
        row.id,
        `Assigned “${row.title}” to ${profile ? fullName(profile.first_name, profile.last_name) : "student"}`
      );
      return { id: row.id };
    },

    async setFeeStatus(id: string, status: FeeStatus): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const fee = await maybeOne<FeeRow>(
        supabase.from("fees").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the fee."
      );
      if (!fee) throw Errors.notFound("Fee not found.");
      const { error } = await supabase
        .from("fees")
        .update({ status, paid_at: status === "paid" ? new Date().toISOString() : null })
        .eq("id", id)
        .eq("school_id", schoolId);
      if (error) throw mapError(error, "Could not update the fee.");
      await logActivity(supabase, session, "fee.status_updated", "fee", fee.id, `Marked “${fee.title}” as ${status}`);
    },

    async deleteFee(id: string): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const fee = await maybeOne<FeeRow>(
        supabase.from("fees").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the fee."
      );
      if (!fee) throw Errors.notFound("Fee not found.");
      const { error } = await supabase.from("fees").delete().eq("id", id).eq("school_id", schoolId);
      if (error) throw mapError(error, "Could not delete the fee.");
      await logActivity(supabase, session, "fee.deleted", "fee", id, `Deleted fee “${fee.title}”`);
    },

    async getMessages(box: "inbox" | "sent"): Promise<MessageView[]> {
      const supabase = await client();
      const [profiles, messages] = await Promise.all([
        fetchProfiles(supabase),
        rows<MessageRow>(
          supabase
            .from("messages")
            .select("*")
            .eq("school_id", schoolId)
            .eq(box === "inbox" ? "recipient_id" : "sender_id", session.id)
            .order("created_at", { ascending: false }),
          "Could not load messages."
        ),
      ]);
      const pMap = profileMap(profiles);
      return messages.map((m) => buildMessageView(pMap, m));
    },

    async sendMessage(input: MessageInput): Promise<{ id: string }> {
      const supabase = await client();
      const recipient = await maybeOne<ProfileRow>(
        supabase.from("profiles").select("*").eq("id", input.recipientId).eq("school_id", schoolId).maybeSingle(),
        "Could not load the recipient."
      );
      if (!recipient) throw Errors.validation("Choose a recipient from your school.");
      if (recipient.id === session.id) throw Errors.validation("You cannot send a message to yourself.");
      if (
        (session.role === "student" || session.role === "parent") &&
        recipient.role !== "admin" &&
        recipient.role !== "teacher"
      ) {
        throw Errors.forbidden("Students and parents can message teachers and administrators.");
      }
      const row = await one<MessageRow>(
        supabase
          .from("messages")
          .insert({
            school_id: schoolId,
            sender_id: session.id,
            recipient_id: recipient.id,
            subject: input.subject,
            body: input.body,
          })
          .select("*")
          .single(),
        "Could not send the message."
      );
      await logActivity(
        supabase,
        session,
        "message.sent",
        "message",
        row.id,
        `Sent “${row.subject}” to ${fullName(recipient.first_name, recipient.last_name)}`
      );
      return { id: row.id };
    },

    async markMessageRead(id: string): Promise<void> {
      const supabase = await client();
      const message = await maybeOne<MessageRow>(
        supabase.from("messages").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the message."
      );
      if (!message) throw Errors.notFound("Message not found.");
      if (message.recipient_id !== session.id) throw Errors.forbidden();
      if (message.read_at) return;
      const { error } = await supabase
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("id", id)
        .eq("recipient_id", session.id);
      if (error) throw mapError(error, "Could not mark the message as read.");
    },

    async getAnnouncements(): Promise<AnnouncementView[]> {
      const supabase = await client();
      const [profiles, announcements] = await Promise.all([
        fetchProfiles(supabase),
        rows<AnnouncementRow>(
          supabase.from("announcements").select("*").eq("school_id", schoolId).order("created_at", { ascending: false }),
          "Could not load announcements."
        ),
      ]);
      const pMap = profileMap(profiles);
      return announcements
        .map((a) => buildAnnouncementView(pMap, a))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt));
    },

    async createAnnouncement(input: AnnouncementInput): Promise<{ id: string }> {
      if (session.role !== "admin" && session.role !== "teacher") {
        throw Errors.forbidden("Only staff can post announcements.");
      }
      const audience = ROLES.filter((r) => input.audience.includes(r));
      if (audience.length === 0) throw Errors.validation("Choose at least one audience.");
      if (session.role === "teacher" && audience.some((r) => r !== "student" && r !== "parent")) {
        throw Errors.forbidden("Teachers can post announcements to students and parents.");
      }
      const supabase = await client();
      const row = await one<AnnouncementRow>(
        supabase
          .from("announcements")
          .insert({
            school_id: schoolId,
            author_id: session.id,
            title: input.title,
            body: input.body,
            priority: input.priority,
            audience,
            pinned: input.pinned,
          })
          .select("*")
          .single(),
        "Could not post the announcement."
      );
      await logActivity(
        supabase,
        session,
        "announcement.created",
        "announcement",
        row.id,
        `Posted announcement “${row.title}”`
      );
      return { id: row.id };
    },

    async deleteAnnouncement(id: string): Promise<void> {
      const supabase = await client();
      const row = await maybeOne<AnnouncementRow>(
        supabase.from("announcements").select("*").eq("id", id).eq("school_id", schoolId).maybeSingle(),
        "Could not load the announcement."
      );
      if (!row) throw Errors.notFound("Announcement not found.");
      if (session.role !== "admin" && row.author_id !== session.id) {
        throw Errors.forbidden("You can only delete announcements you posted.");
      }
      const { error } = await supabase.from("announcements").delete().eq("id", id).eq("school_id", schoolId);
      if (error) throw mapError(error, "Could not delete the announcement.");
      await logActivity(supabase, session, "announcement.deleted", "announcement", id, `Deleted announcement “${row.title}”`);
    },

    async getSchool(): Promise<School> {
      const supabase = await client();
      const row = await one<SchoolRow>(
        supabase.from("schools").select("*").eq("id", schoolId).single(),
        "Could not load the school."
      );
      return {
        id: row.id,
        name: row.name,
        subdomain: row.subdomain,
        email: row.email,
        phone: row.phone,
        address: row.address,
        currency: row.currency,
        timezone: row.timezone,
        createdAt: row.created_at,
      };
    },

    async updateSchool(input: SchoolUpdateInput): Promise<void> {
      requireAdmin(session.role);
      const supabase = await client();
      const { error } = await supabase
        .from("schools")
        .update({
          name: input.name,
          subdomain: input.subdomain,
          email: input.email?.trim() || null,
          phone: input.phone?.trim() || null,
          address: input.address?.trim() || null,
          currency: input.currency.toUpperCase(),
        })
        .eq("id", schoolId);
      if (error) {
        if (error.code === "23505") throw Errors.conflict("That school subdomain is already taken.");
        throw mapError(error, "Could not update the school.");
      }
      await logActivity(supabase, session, "school.updated", "school", schoolId, "Updated school profile");
    },

    async updateOwnName(input: { firstName: string; lastName: string }): Promise<void> {
      const supabase = await client();
      const { error } = await supabase
        .from("profiles")
        .update({ first_name: input.firstName, last_name: input.lastName })
        .eq("id", session.id)
        .eq("school_id", schoolId);
      if (error) throw mapError(error, "Could not update your name.");
      await logActivity(supabase, session, "account.updated", "profile", session.id, "Updated display name");
    },
  };
}
