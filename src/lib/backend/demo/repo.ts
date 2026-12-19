import {
  assignmentState,
  attendanceRate,
  buildAttendanceTrend,
  computeFeeEffectiveStatus,
  paginate,
  round1,
  summarizeFees,
} from "../../analytics";
import { Errors } from "../../errors";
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
  ClassView,
  Contact,
  CreatePersonInput,
  CreateStudentInput,
  CreateStudentResult,
  DashboardData,
  EduRepo,
  FeeInput,
  FeeView,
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
import { hashPassword } from "./passwords";
import type {
  AnnouncementRow,
  AssignmentRow,
  AttendanceRow,
  ClassRow,
  DemoDb,
  FeeRow,
  MessageRow,
  ProfileRow,
  StudentRow,
} from "./seed";
import { mutateDb, readDb } from "./store";

/* ── Row-level helpers (operate on a DemoDb snapshot) ───────── */

function schoolOf(db: DemoDb, session: SessionUser) {
  const actor = db.profiles.find((p) => p.id === session.id);
  if (!actor) throw Errors.unauthorized("Your session is no longer valid. Please sign in again.");
  const school = db.schools.find((s) => s.id === actor.schoolId);
  if (!school) throw Errors.notFound("School not found.");
  return { actor, school };
}

function nameOf(db: DemoDb, profileId: string | null | undefined): string {
  if (!profileId) return "Unknown";
  const p = db.profiles.find((x) => x.id === profileId);
  return p ? fullName(p.firstName, p.lastName) : "Former member";
}

function profileMap(db: DemoDb): Map<string, ProfileRow> {
  return new Map(db.profiles.map((p) => [p.id, p]));
}

function logActivity(
  db: DemoDb,
  actorId: string,
  action: string,
  entity: string,
  entityId: string | null,
  summary: string
): void {
  db.activityLogs.push({
    id: crypto.randomUUID(),
    schoolId: db.profiles.find((p) => p.id === actorId)?.schoolId ?? "",
    actorId,
    action,
    entity,
    entityId,
    summary,
    createdAt: new Date().toISOString(),
  });
}

function childStudentIds(db: DemoDb, parentId: string): Set<string> {
  return new Set(db.studentParents.filter((sp) => sp.parentId === parentId).map((sp) => sp.studentId));
}

function visibleStudentIdSet(db: DemoDb, actor: ProfileRow): Set<string> | null {
  // null = every student in the school (admin & teachers).
  if (actor.role === "admin" || actor.role === "teacher") return null;
  if (actor.role === "student") {
    return new Set(db.students.filter((s) => s.profileId === actor.id).map((s) => s.id));
  }
  return childStudentIds(db, actor.id);
}

function visibleStudentIds(db: DemoDb, actor: ProfileRow): Set<string> {
  const schoolStudents = db.students.filter((s) => s.schoolId === actor.schoolId);
  const scope = visibleStudentIdSet(db, actor);
  if (scope === null) return new Set(schoolStudents.map((s) => s.id));
  return scope;
}

function visibleClassIds(db: DemoDb, actor: ProfileRow): Set<string> {
  const classes = db.classes.filter((c) => c.schoolId === actor.schoolId);
  if (actor.role === "admin") return new Set(classes.map((c) => c.id));
  if (actor.role === "teacher") {
    return new Set(classes.filter((c) => c.teacherId === actor.id).map((c) => c.id));
  }
  const studentIds = visibleStudentIds(db, actor);
  return new Set(
    db.classStudents.filter((cs) => studentIds.has(cs.studentId)).map((cs) => cs.classId)
  );
}

function canViewStudent(db: DemoDb, actor: ProfileRow, student: StudentRow): boolean {
  if (student.schoolId !== actor.schoolId) return false;
  if (actor.role === "admin" || actor.role === "teacher") return true;
  const scope = visibleStudentIdSet(db, actor);
  return scope !== null && scope.has(student.id);
}

function canViewClass(db: DemoDb, actor: ProfileRow, cls: ClassRow): boolean {
  if (cls.schoolId !== actor.schoolId) return false;
  return visibleClassIds(db, actor).has(cls.id);
}

function canManageClass(db: DemoDb, actor: ProfileRow, cls: ClassRow): boolean {
  if (cls.schoolId !== actor.schoolId) return false;
  if (actor.role === "admin") return true;
  return actor.role === "teacher" && cls.teacherId === actor.id;
}

function requireAdmin(db: DemoDb, session: SessionUser) {
  const { actor, school } = schoolOf(db, session);
  if (actor.role !== "admin") throw Errors.forbidden("Only school administrators can do that.");
  return { actor, school };
}

/* ── View builders ──────────────────────────────────────────── */

function buildStudentView(db: DemoDb, student: StudentRow): StudentView {
  const profile = db.profiles.find((p) => p.id === student.profileId);
  const guardians = db.studentParents
    .filter((sp) => sp.studentId === student.id)
    .map((sp) => {
      const parent = db.profiles.find((p) => p.id === sp.parentId);
      return {
        id: sp.parentId,
        name: parent ? fullName(parent.firstName, parent.lastName) : "Unknown",
        email: parent?.email ?? "",
        relationship: sp.relationship,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  return {
    id: student.id,
    profileId: student.profileId,
    firstName: profile?.firstName ?? "Unknown",
    lastName: profile?.lastName ?? "",
    email: profile?.email ?? "",
    studentNumber: student.studentNumber,
    gradeLevel: student.gradeLevel,
    dateOfBirth: student.dateOfBirth,
    address: student.address,
    createdAt: student.createdAt,
    guardians,
    classCount: db.classStudents.filter((cs) => cs.studentId === student.id).length,
  };
}

function buildClassView(db: DemoDb, cls: ClassRow): ClassView {
  return {
    id: cls.id,
    name: cls.name,
    subject: cls.subject,
    gradeLevel: cls.gradeLevel,
    room: cls.room,
    schedule: cls.schedule,
    teacherId: cls.teacherId,
    teacherName: cls.teacherId ? nameOf(db, cls.teacherId) : null,
    studentCount: db.classStudents.filter((cs) => cs.classId === cls.id).length,
    assignmentCount: db.assignments.filter((a) => a.classId === cls.id).length,
    createdAt: cls.createdAt,
  };
}

function buildAssignmentView(db: DemoDb, assignment: AssignmentRow, now = Date.now()): AssignmentView {
  const cls = db.classes.find((c) => c.id === assignment.classId);
  return {
    id: assignment.id,
    classId: assignment.classId,
    className: cls?.name ?? "Unknown class",
    title: assignment.title,
    description: assignment.description,
    dueDate: assignment.dueDate,
    totalPoints: assignment.totalPoints,
    createdByName: nameOf(db, assignment.createdBy),
    createdAt: assignment.createdAt,
    status: assignmentState(assignment.dueDate, now),
  };
}

function buildFeeView(db: DemoDb, fee: FeeRow, today = todayISO()): FeeView {
  const student = db.students.find((s) => s.id === fee.studentId);
  const profile = student ? db.profiles.find((p) => p.id === student.profileId) : undefined;
  return {
    id: fee.id,
    studentId: fee.studentId,
    studentName: profile ? fullName(profile.firstName, profile.lastName) : "Unknown student",
    title: fee.title,
    amount: fee.amount,
    dueDate: fee.dueDate,
    status: computeFeeEffectiveStatus(fee, today),
    rawStatus: fee.status,
    paidAt: fee.paidAt,
    createdAt: fee.createdAt,
  };
}

function buildMessageView(db: DemoDb, message: MessageRow): MessageView {
  const sender = db.profiles.find((p) => p.id === message.senderId);
  const recipient = db.profiles.find((p) => p.id === message.recipientId);
  return {
    id: message.id,
    senderId: message.senderId,
    senderName: sender ? fullName(sender.firstName, sender.lastName) : "Former member",
    senderEmail: sender?.email ?? "",
    senderRole: sender?.role ?? "student",
    recipientId: message.recipientId,
    recipientName: recipient ? fullName(recipient.firstName, recipient.lastName) : "Former member",
    recipientEmail: recipient?.email ?? "",
    recipientRole: recipient?.role ?? "student",
    subject: message.subject,
    body: message.body,
    readAt: message.readAt,
    createdAt: message.createdAt,
  };
}

function buildAnnouncementView(db: DemoDb, a: AnnouncementRow): AnnouncementView {
  return {
    id: a.id,
    title: a.title,
    body: a.body,
    priority: a.priority,
    audience: a.audience,
    pinned: a.pinned,
    authorId: a.authorId,
    authorName: nameOf(db, a.authorId),
    createdAt: a.createdAt,
  };
}

function buildAttendanceView(db: DemoDb, record: AttendanceRow): AttendanceRecordView {
  const cls = db.classes.find((c) => c.id === record.classId);
  const student = db.students.find((s) => s.id === record.studentId);
  const profile = student ? db.profiles.find((p) => p.id === student.profileId) : undefined;
  return {
    id: record.id,
    date: record.date,
    status: record.status,
    studentId: record.studentId,
    studentName: profile ? fullName(profile.firstName, profile.lastName) : "Unknown student",
    classId: record.classId,
    className: cls?.name ?? "Unknown class",
  };
}

function studentOption(db: DemoDb, s: StudentRow): StudentOption {
  const p = db.profiles.find((x) => x.id === s.profileId);
  return {
    id: s.id,
    name: p ? fullName(p.firstName, p.lastName) : "Unknown",
    gradeLevel: s.gradeLevel,
    email: p?.email ?? "",
  };
}

function sortStudents(db: DemoDb, rows: StudentRow[]): StudentRow[] {
  const order = new Map(db.students.map((s, i) => [s.id, i]));
  return [...rows].sort((a, b) => {
    const pa = db.profiles.find((p) => p.id === a.profileId);
    const pb = db.profiles.find((p) => p.id === b.profileId);
    const na = pa ? fullName(pa.firstName, pa.lastName) : "";
    const nb = pb ? fullName(pb.firstName, pb.lastName) : "";
    const grade = a.gradeLevel.localeCompare(b.gradeLevel, undefined, { numeric: true });
    if (grade !== 0) return grade;
    const result = na.localeCompare(nb);
    return result !== 0 ? result : (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0);
  });
}

/* ── Repository factory ─────────────────────────────────────── */

export function createDemoRepo(session: SessionUser): EduRepo {
  return {
    async getUnreadCounts() {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      return {
        messages: db.messages.filter((m) => m.recipientId === actor.id && !m.readAt).length,
      };
    },

    async getDashboard(): Promise<DashboardData> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const now = new Date();
      const today = todayISO(now);
      const nowMs = now.getTime();
      const scopedStudents = visibleStudentIds(db, actor);
      const scopedClasses = visibleClassIds(db, actor);

      const scopedFees =
        actor.role === "teacher"
          ? []
          : db.fees.filter((f) => f.schoolId === actor.schoolId && scopedStudents.has(f.studentId));
      const feeSummary = summarizeFees(scopedFees, today);

      const scopedAssignments = db.assignments.filter(
        (a) => a.schoolId === actor.schoolId && scopedClasses.has(a.classId)
      );
      const upcoming = scopedAssignments
        .filter((a) => new Date(a.dueDate).getTime() >= nowMs)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
      const overdueCount = scopedAssignments.filter((a) => new Date(a.dueDate).getTime() < nowMs).length;

      let attendanceRows: AttendanceRow[];
      if (actor.role === "admin") {
        attendanceRows = db.attendance.filter((r) => r.schoolId === actor.schoolId);
      } else if (actor.role === "teacher") {
        attendanceRows = db.attendance.filter((r) => scopedClasses.has(r.classId));
      } else {
        attendanceRows = db.attendance.filter((r) => scopedStudents.has(r.studentId));
      }

      let studentsCount: number;
      if (actor.role === "admin") {
        studentsCount = db.students.filter((s) => s.schoolId === actor.schoolId).length;
      } else if (actor.role === "teacher") {
        const inMyClasses = new Set(
          db.classStudents.filter((cs) => scopedClasses.has(cs.classId)).map((cs) => cs.studentId)
        );
        studentsCount = inMyClasses.size;
      } else {
        studentsCount = scopedStudents.size;
      }

      const teachersCount =
        actor.role === "admin"
          ? db.profiles.filter((p) => p.schoolId === actor.schoolId && p.role === "teacher").length
          : 0;

      const unread = db.messages.filter((m) => m.recipientId === actor.id && !m.readAt).length;
      const visibleLogs = db.activityLogs
        .filter((l) => l.schoolId === actor.schoolId && (actor.role === "admin" || l.actorId === actor.id))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 8)
        .map((l) => ({
          id: l.id,
          actorName: nameOf(db, l.actorId),
          action: l.action,
          entity: l.entity,
          summary: l.summary,
          createdAt: l.createdAt,
        }));

      return {
        stats: {
          students: studentsCount,
          teachers: teachersCount,
          classes: scopedClasses.size,
          attendanceRate: attendanceRate(attendanceRows),
          pendingFeesAmount: feeSummary.pending,
          overdueFeesAmount: feeSummary.overdue,
          collectedFeesAmount: feeSummary.collected,
          upcomingAssignments: upcoming.length,
          overdueAssignments: overdueCount,
          unreadMessages: unread,
        },
        attendanceTrend: buildAttendanceTrend(attendanceRows, 14, now),
        upcomingAssignments: upcoming.slice(0, 5).map((a) => buildAssignmentView(db, a, nowMs)),
        recentActivity: visibleLogs,
        feeSummary,
      };
    },

    async getReportData(): Promise<ReportData> {
      const db = readDb();
      const { actor } = requireAdmin(db, session);
      const now = new Date();
      const today = todayISO(now);
      const schoolStudents = db.students.filter((s) => s.schoolId === actor.schoolId);
      const schoolClasses = db.classes.filter((c) => c.schoolId === actor.schoolId);
      const schoolAttendance = db.attendance.filter((a) => a.schoolId === actor.schoolId);
      const schoolFees = db.fees.filter((f) => f.schoolId === actor.schoolId);
      const schoolAssignments = db.assignments.filter((a) => a.schoolId === actor.schoolId);

      const byGrade = new Map<string, number>();
      for (const s of schoolStudents) byGrade.set(s.gradeLevel, (byGrade.get(s.gradeLevel) ?? 0) + 1);
      const studentsByGrade = [...byGrade.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));

      const bySubject = new Map<string, number>();
      for (const c of schoolClasses) bySubject.set(c.subject, (bySubject.get(c.subject) ?? 0) + 1);
      const classesBySubject = [...bySubject.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

      const attendanceByClass = schoolClasses
        .map((cls) => {
          const rows = schoolAttendance.filter((r) => r.classId === cls.id);
          const attended = rows.filter((r) => r.status !== "absent").length;
          return {
            className: cls.name,
            rate: attendanceRate(rows),
            attended,
            total: rows.length,
          };
        })
        .sort((a, b) => a.className.localeCompare(b.className));

      const upcoming = schoolAssignments.filter((a) => assignmentState(a.dueDate, now.getTime()) === "upcoming").length;
      const overdue = schoolAssignments.length - upcoming;

      return {
        totals: {
          students: schoolStudents.length,
          teachers: db.profiles.filter((p) => p.schoolId === actor.schoolId && p.role === "teacher").length,
          parents: db.profiles.filter((p) => p.schoolId === actor.schoolId && p.role === "parent").length,
          classes: schoolClasses.length,
          attendanceRate: attendanceRate(schoolAttendance),
        },
        studentsByGrade,
        classesBySubject,
        attendanceByClass,
        feeSummary: summarizeFees(schoolFees, today),
        assignmentStats: { upcoming, overdue, total: schoolAssignments.length },
        attendanceTrend: buildAttendanceTrend(schoolAttendance, 14, now),
      };
    },

    async getStudents(params: StudentListParams = {}): Promise<Paginated<StudentView>> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const scope = visibleStudentIdSet(db, actor);
      let rows = db.students.filter(
        (s) => s.schoolId === actor.schoolId && (scope === null || scope.has(s.id))
      );
      const search = params.search?.trim().toLowerCase();
      if (search) {
        rows = rows.filter((s) => {
          const p = db.profiles.find((x) => x.id === s.profileId);
          return (
            (p && `${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(search)) ||
            s.studentNumber.toLowerCase().includes(search)
          );
        });
      }
      if (params.grade) rows = rows.filter((s) => s.gradeLevel === params.grade);
      const sorted = sortStudents(db, rows).map((s) => buildStudentView(db, s));
      return paginate(sorted, params.page ?? 1, params.pageSize ?? 8);
    },

    async getStudentOptions(): Promise<StudentOption[]> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const scope = visibleStudentIds(db, actor);
      return sortStudents(
        db,
        db.students.filter((s) => s.schoolId === actor.schoolId && scope.has(s.id))
      ).map((s) => studentOption(db, s));
    },

    async getStudent(id: string): Promise<StudentDetail | null> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const student = db.students.find((s) => s.id === id && s.schoolId === actor.schoolId);
      if (!student) return null;
      if (!canViewStudent(db, actor, student)) throw Errors.forbidden();

      const classIds = db.classStudents.filter((cs) => cs.studentId === student.id).map((cs) => cs.classId);
      const classes = db.classes
        .filter((c) => classIds.includes(c.id))
        .map((c) => ({
          id: c.id,
          name: c.name,
          subject: c.subject,
          teacherName: c.teacherId ? nameOf(db, c.teacherId) : null,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));

      const showFees = actor.role === "admin" || actor.role === "student" || actor.role === "parent";
      const today = todayISO();
      const fees = showFees
        ? db.fees
            .filter((f) => f.studentId === student.id)
            .map((f) => buildFeeView(db, f, today))
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        : [];

      const attendanceRows = db.attendance
        .filter((r) => r.studentId === student.id)
        .sort((a, b) => b.date.localeCompare(a.date));
      const present = attendanceRows.filter((r) => r.status === "present").length;
      const absent = attendanceRows.filter((r) => r.status === "absent").length;
      const tardy = attendanceRows.filter((r) => r.status === "tardy").length;

      const assignments = db.assignments
        .filter((a) => classIds.includes(a.classId))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .map((a) => buildAssignmentView(db, a));

      return {
        student: buildStudentView(db, student),
        classes,
        fees,
        attendance: {
          total: attendanceRows.length,
          present,
          absent,
          tardy,
          rate: attendanceRate(attendanceRows),
          recent: attendanceRows.slice(0, 10).map((r) => buildAttendanceView(db, r)),
        },
        assignments,
      };
    },

    async createStudent(input: CreateStudentInput): Promise<CreateStudentResult> {
      const result = await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const email = input.email.toLowerCase();
        if (db.profiles.some((p) => p.email.toLowerCase() === email)) {
          throw Errors.conflict("An account with this email already exists.");
        }
        let studentNumber = input.studentNumber.trim();
        if (!studentNumber) {
          do {
            studentNumber = `S-${new Date().getFullYear()}-${randomDigits(4)}`;
          } while (
            db.students.some(
              (s) => s.schoolId === actor.schoolId && s.studentNumber.toLowerCase() === studentNumber.toLowerCase()
            )
          );
        } else if (
          db.students.some(
            (s) => s.schoolId === actor.schoolId && s.studentNumber.toLowerCase() === studentNumber.toLowerCase()
          )
        ) {
          throw Errors.conflict("That student number is already in use.");
        }

        const now = new Date().toISOString();
        const tempPassword = generateTempPassword();
        const profileId = crypto.randomUUID();
        db.profiles.push({
          id: profileId,
          schoolId: actor.schoolId,
          email,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          role: "student",
          passwordHash: hashPassword(tempPassword),
          createdAt: now,
        });
        const studentId = crypto.randomUUID();
        const row: StudentRow = {
          id: studentId,
          schoolId: actor.schoolId,
          profileId,
          studentNumber,
          gradeLevel: input.gradeLevel,
          dateOfBirth: input.dateOfBirth || null,
          address: input.address?.trim() || null,
          createdAt: now,
        };
        db.students.push(row);

        let guardianTempPassword: string | undefined;
        if (input.guardian) {
          let parentId = input.guardian.existingParentId;
          if (input.guardian.newParent) {
            const gp = input.guardian.newParent;
            const gEmail = gp.email.toLowerCase();
            if (db.profiles.some((p) => p.email.toLowerCase() === gEmail)) {
              throw Errors.conflict("A parent account with that email already exists. Choose them from the list instead.");
            }
            parentId = crypto.randomUUID();
            guardianTempPassword = generateTempPassword();
            db.profiles.push({
              id: parentId,
              schoolId: actor.schoolId,
              email: gEmail,
              firstName: gp.firstName.trim(),
              lastName: gp.lastName.trim(),
              role: "parent",
              passwordHash: hashPassword(guardianTempPassword),
              createdAt: now,
            });
          }
          if (parentId) {
            const parent = db.profiles.find(
              (p) => p.id === parentId && p.schoolId === actor.schoolId && p.role === "parent"
            );
            if (!parent) throw Errors.validation("Selected guardian was not found.");
            db.studentParents.push({
              studentId,
              parentId,
              relationship: input.guardian.relationship?.trim() || null,
            });
          }
        }

        logActivity(
          db,
          actor.id,
          "student.created",
          "student",
          studentId,
          `Added ${input.firstName.trim()} ${input.lastName.trim()} (${input.gradeLevel})`
        );
        return {
          student: buildStudentView(db, row),
          tempPassword,
          guardianTempPassword,
        };
      });
      return result;
    },

    async updateStudent(id: string, input: UpdateStudentInput): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const student = db.students.find((s) => s.id === id && s.schoolId === actor.schoolId);
        if (!student) throw Errors.notFound("Student not found.");
        if (
          db.students.some(
            (s) =>
              s.id !== id &&
              s.schoolId === actor.schoolId &&
              s.studentNumber.toLowerCase() === input.studentNumber.toLowerCase()
          )
        ) {
          throw Errors.conflict("That student number is already in use.");
        }
        const profile = db.profiles.find((p) => p.id === student.profileId);
        if (!profile) throw Errors.notFound("Student profile not found.");
        profile.firstName = input.firstName.trim();
        profile.lastName = input.lastName.trim();
        student.studentNumber = input.studentNumber.trim();
        student.gradeLevel = input.gradeLevel;
        student.dateOfBirth = input.dateOfBirth || null;
        student.address = input.address?.trim() || null;
        logActivity(
          db,
          actor.id,
          "student.updated",
          "student",
          student.id,
          `Updated ${profile.firstName} ${profile.lastName}`
        );
      });
    },

    async deleteStudent(id: string): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const student = db.students.find((s) => s.id === id && s.schoolId === actor.schoolId);
        if (!student) throw Errors.notFound("Student not found.");
        const label = nameOf(db, student.profileId);
        const profileId = student.profileId;
        db.students = db.students.filter((s) => s.id !== id);
        db.profiles = db.profiles.filter((p) => p.id !== profileId);
        db.studentParents = db.studentParents.filter((sp) => sp.studentId !== id);
        db.classStudents = db.classStudents.filter((cs) => cs.studentId !== id);
        db.attendance = db.attendance.filter((a) => a.studentId !== id);
        db.fees = db.fees.filter((f) => f.studentId !== id);
        db.messages = db.messages.filter((m) => m.senderId !== profileId && m.recipientId !== profileId);
        logActivity(db, actor.id, "student.deleted", "student", id, `Removed student ${label}`);
      });
    },

    async attachGuardian(studentId: string, parentId: string, relationship: string | null): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const student = db.students.find((s) => s.id === studentId && s.schoolId === actor.schoolId);
        if (!student) throw Errors.notFound("Student not found.");
        const parent = db.profiles.find(
          (p) => p.id === parentId && p.schoolId === actor.schoolId && p.role === "parent"
        );
        if (!parent) throw Errors.validation("Choose a parent or guardian account from this school.");
        if (db.studentParents.some((sp) => sp.studentId === studentId && sp.parentId === parentId)) {
          throw Errors.conflict("That guardian is already linked to this student.");
        }
        db.studentParents.push({ studentId, parentId, relationship: relationship?.trim() || null });
        logActivity(
          db,
          actor.id,
          "student.guardian_attached",
          "student",
          studentId,
          `Linked ${nameOf(db, parentId)} to ${nameOf(db, student.profileId)}`
        );
      });
    },

    async detachGuardian(studentId: string, parentId: string): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const student = db.students.find((s) => s.id === studentId && s.schoolId === actor.schoolId);
        if (!student) throw Errors.notFound("Student not found.");
        const before = db.studentParents.length;
        db.studentParents = db.studentParents.filter(
          (sp) => !(sp.studentId === studentId && sp.parentId === parentId)
        );
        if (db.studentParents.length === before) throw Errors.notFound("Guardian link not found.");
        logActivity(
          db,
          actor.id,
          "student.guardian_detached",
          "student",
          studentId,
          `Unlinked ${nameOf(db, parentId)} from ${nameOf(db, student.profileId)}`
        );
      });
    },

    async getPeople(params = {}): Promise<PersonView[]> {
      const db = readDb();
      const { actor } = requireAdmin(db, session);
      const roleOrder: Record<Role, number> = { admin: 0, teacher: 1, parent: 2, student: 3 };
      const search = params.search?.trim().toLowerCase();
      const people = db.profiles
        .filter((p) => p.schoolId === actor.schoolId && p.role !== "student")
        .filter((p) => (params.role && params.role !== "all" ? p.role === params.role : true))
        .filter((p) =>
          search ? `${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(search) : true
        )
        .sort((a, b) => roleOrder[a.role] - roleOrder[b.role] || fullName(a.firstName, a.lastName).localeCompare(fullName(b.firstName, b.lastName)))
        .map((p) => {
          const linkedStudents = db.studentParents
            .filter((sp) => sp.parentId === p.id)
            .map((sp) => {
              const st = db.students.find((s) => s.id === sp.studentId);
              return st ? nameOf(db, st.profileId) : "";
            })
            .filter(Boolean);
          const classesTaught = db.classes
            .filter((c) => c.teacherId === p.id)
            .map((c) => c.name);
          return {
            id: p.id,
            firstName: p.firstName,
            lastName: p.lastName,
            email: p.email,
            role: p.role,
            createdAt: p.createdAt,
            linkedStudents,
            classesTaught,
          };
        });
      return people;
    },

    async createPerson(input: CreatePersonInput): Promise<{ person: PersonView; tempPassword: string }> {
      return mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const email = input.email.toLowerCase();
        if (db.profiles.some((p) => p.email.toLowerCase() === email)) {
          throw Errors.conflict("An account with this email already exists.");
        }
        const tempPassword = generateTempPassword();
        const row: ProfileRow = {
          id: crypto.randomUUID(),
          schoolId: actor.schoolId,
          email,
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          role: input.role,
          passwordHash: hashPassword(tempPassword),
          createdAt: new Date().toISOString(),
        };
        db.profiles.push(row);
        logActivity(
          db,
          actor.id,
          "person.created",
          "profile",
          row.id,
          `Added ${input.role} ${row.firstName} ${row.lastName}`
        );
        return {
          person: {
            id: row.id,
            firstName: row.firstName,
            lastName: row.lastName,
            email: row.email,
            role: row.role,
            createdAt: row.createdAt,
            linkedStudents: [],
            classesTaught: [],
          },
          tempPassword,
        };
      });
    },

    async deletePerson(id: string): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const target = db.profiles.find((p) => p.id === id && p.schoolId === actor.schoolId);
        if (!target) throw Errors.notFound("Person not found.");
        if (target.id === actor.id) throw Errors.validation("You cannot remove your own account.");
        if (target.role === "student") {
          throw Errors.validation("Remove students from the Students page instead.");
        }
        if (
          target.role === "admin" &&
          db.profiles.filter((p) => p.schoolId === actor.schoolId && p.role === "admin").length <= 1
        ) {
          throw Errors.validation("A school needs at least one administrator.");
        }
        const label = fullName(target.firstName, target.lastName);
        db.profiles = db.profiles.filter((p) => p.id !== id);
        db.studentParents = db.studentParents.filter((sp) => sp.parentId !== id);
        db.classes = db.classes.map((c) => (c.teacherId === id ? { ...c, teacherId: null } : c));
        db.assignments = db.assignments.map((a) => (a.createdBy === id ? { ...a, createdBy: null } : a));
        db.announcements = db.announcements.map((a) => (a.authorId === id ? { ...a, authorId: null } : a));
        db.attendance = db.attendance.map((a) => (a.recordedBy === id ? { ...a, recordedBy: null } : a));
        db.messages = db.messages.filter((m) => m.senderId !== id && m.recipientId !== id);
        logActivity(db, actor.id, "person.deleted", "profile", id, `Removed ${label}`);
      });
    },

    async getContacts(): Promise<Contact[]> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const roleOrder: Record<Role, number> = { admin: 0, teacher: 1, parent: 2, student: 3 };
      const staffOnly = actor.role === "student" || actor.role === "parent";
      return db.profiles
        .filter((p) => p.schoolId === actor.schoolId && p.id !== actor.id)
        .filter((p) => (staffOnly ? p.role === "admin" || p.role === "teacher" : true))
        .sort((a, b) => roleOrder[a.role] - roleOrder[b.role] || fullName(a.firstName, a.lastName).localeCompare(fullName(b.firstName, b.lastName)))
        .map((p) => ({
          id: p.id,
          name: fullName(p.firstName, p.lastName),
          email: p.email,
          role: p.role,
        }));
    },

    async getClasses(params = {}): Promise<ClassView[]> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const ids = visibleClassIds(db, actor);
      const search = params.search?.trim().toLowerCase();
      return db.classes
        .filter((c) => c.schoolId === actor.schoolId && ids.has(c.id))
        .filter((c) => (params.grade ? c.gradeLevel === params.grade : true))
        .filter((c) =>
          search
            ? `${c.name} ${c.subject} ${c.gradeLevel} ${c.room ?? ""} ${nameOf(db, c.teacherId)}`
                .toLowerCase()
                .includes(search)
            : true
        )
        .sort(
          (a, b) =>
            a.gradeLevel.localeCompare(b.gradeLevel, undefined, { numeric: true }) ||
            a.name.localeCompare(b.name)
        )
        .map((c) => buildClassView(db, c));
    },

    async getClass(id: string): Promise<ClassDetail | null> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const cls = db.classes.find((c) => c.id === id && c.schoolId === actor.schoolId);
      if (!cls) return null;
      if (!canViewClass(db, actor, cls)) throw Errors.forbidden();
      const studentIds = new Set(
        db.classStudents.filter((cs) => cs.classId === id).map((cs) => cs.studentId)
      );
      const students = sortStudents(
        db,
        db.students.filter((s) => studentIds.has(s.id))
      ).map((s) => studentOption(db, s));
      const assignments = db.assignments
        .filter((a) => a.classId === id)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .map((a) => buildAssignmentView(db, a));
      return { class: buildClassView(db, cls), students, assignments };
    },

    async createClass(input: ClassInput): Promise<{ id: string }> {
      return mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        let teacherId = input.teacherId || null;
        if (teacherId) {
          const teacher = db.profiles.find(
            (p) => p.id === teacherId && p.schoolId === actor.schoolId && p.role === "teacher"
          );
          if (!teacher) throw Errors.validation("Choose a teacher from this school.");
        } else {
          teacherId = null;
        }
        const row: ClassRow = {
          id: crypto.randomUUID(),
          schoolId: actor.schoolId,
          name: input.name.trim(),
          subject: input.subject.trim(),
          gradeLevel: input.gradeLevel,
          room: input.room?.trim() || null,
          schedule: input.schedule,
          teacherId,
          createdAt: new Date().toISOString(),
        };
        db.classes.push(row);
        logActivity(db, actor.id, "class.created", "class", row.id, `Created class ${row.name}`);
        return { id: row.id };
      });
    },

    async updateClass(id: string, input: ClassInput): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const cls = db.classes.find((c) => c.id === id && c.schoolId === actor.schoolId);
        if (!cls) throw Errors.notFound("Class not found.");
        let teacherId = input.teacherId || null;
        if (teacherId) {
          const teacher = db.profiles.find(
            (p) => p.id === teacherId && p.schoolId === actor.schoolId && p.role === "teacher"
          );
          if (!teacher) throw Errors.validation("Choose a teacher from this school.");
        } else {
          teacherId = null;
        }
        cls.name = input.name.trim();
        cls.subject = input.subject.trim();
        cls.gradeLevel = input.gradeLevel;
        cls.room = input.room?.trim() || null;
        cls.schedule = input.schedule;
        cls.teacherId = teacherId;
        logActivity(db, actor.id, "class.updated", "class", cls.id, `Updated class ${cls.name}`);
      });
    },

    async deleteClass(id: string): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const cls = db.classes.find((c) => c.id === id && c.schoolId === actor.schoolId);
        if (!cls) throw Errors.notFound("Class not found.");
        db.classes = db.classes.filter((c) => c.id !== id);
        db.classStudents = db.classStudents.filter((cs) => cs.classId !== id);
        db.assignments = db.assignments.filter((a) => a.classId !== id);
        db.attendance = db.attendance.filter((a) => a.classId !== id);
        logActivity(db, actor.id, "class.deleted", "class", id, `Deleted class ${cls.name}`);
      });
    },

    async setClassStudents(classId: string, studentIds: string[]): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const cls = db.classes.find((c) => c.id === classId && c.schoolId === actor.schoolId);
        if (!cls) throw Errors.notFound("Class not found.");
        const unique = [...new Set(studentIds)];
        for (const sid of unique) {
          if (!db.students.some((s) => s.id === sid && s.schoolId === actor.schoolId)) {
            throw Errors.validation("One of the selected students was not found.");
          }
        }
        const now = new Date().toISOString();
        db.classStudents = db.classStudents.filter((cs) => cs.classId !== classId);
        for (const sid of unique) {
          db.classStudents.push({ classId, studentId: sid, enrolledAt: now });
        }
        logActivity(
          db,
          actor.id,
          "class.enrolment_updated",
          "class",
          classId,
          `Updated enrolment for ${cls.name} (${unique.length} students)`
        );
      });
    },

    async getAttendanceSheet(classId: string, date: string): Promise<AttendanceSheet | null> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const cls = db.classes.find((c) => c.id === classId && c.schoolId === actor.schoolId);
      if (!cls) return null;
      if (!canManageClass(db, actor, cls)) {
        throw Errors.forbidden("Only administrators and the class teacher can take attendance.");
      }
      const rosterIds = new Set(db.classStudents.filter((cs) => cs.classId === classId).map((cs) => cs.studentId));
      const byStudent = new Map(
        db.attendance
          .filter((a) => a.classId === classId && a.date === date)
          .map((a) => [a.studentId, a.status])
      );
      const rows = sortStudents(
        db,
        db.students.filter((s) => rosterIds.has(s.id))
      ).map((s) => {
        const p = db.profiles.find((x) => x.id === s.profileId);
        return {
          studentId: s.id,
          name: p ? fullName(p.firstName, p.lastName) : "Unknown",
          studentNumber: s.studentNumber,
          status: byStudent.get(s.id) ?? null,
        };
      });
      return { classId, className: cls.name, date, rows };
    },

    async saveAttendance(
      classId: string,
      date: string,
      records: { studentId: string; status: AttendanceStatus }[]
    ): Promise<void> {
      await mutateDb((db) => {
        const { actor } = schoolOf(db, session);
        const cls = db.classes.find((c) => c.id === classId && c.schoolId === actor.schoolId);
        if (!cls) throw Errors.notFound("Class not found.");
        if (!canManageClass(db, actor, cls)) {
          throw Errors.forbidden("Only administrators and the class teacher can take attendance.");
        }
        const roster = new Set(db.classStudents.filter((cs) => cs.classId === classId).map((cs) => cs.studentId));
        for (const r of records) {
          if (!roster.has(r.studentId)) {
            throw Errors.validation("Attendance included a student who is not enrolled in this class.");
          }
        }
        const now = new Date().toISOString();
        for (const r of records) {
          const existing = db.attendance.find(
            (a) => a.classId === classId && a.studentId === r.studentId && a.date === date
          );
          if (existing) {
            existing.status = r.status;
            existing.recordedBy = actor.id;
          } else {
            db.attendance.push({
              id: crypto.randomUUID(),
              schoolId: actor.schoolId,
              classId,
              studentId: r.studentId,
              date,
              status: r.status,
              recordedBy: actor.id,
              createdAt: now,
            });
          }
        }
        logActivity(db, actor.id, "attendance.saved", "attendance", classId, `Recorded attendance for ${cls.name} (${date})`);
      });
    },

    async listAttendance(params = {}): Promise<AttendanceRecordView[]> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const scopeStudents = visibleStudentIds(db, actor);
      const scopeClasses = visibleClassIds(db, actor);
      let rows: AttendanceRow[];
      if (actor.role === "admin") {
        rows = db.attendance.filter((a) => a.schoolId === actor.schoolId);
      } else if (actor.role === "teacher") {
        rows = db.attendance.filter((a) => scopeClasses.has(a.classId));
      } else {
        rows = db.attendance.filter((a) => scopeStudents.has(a.studentId));
      }
      if (params.classId) rows = rows.filter((a) => a.classId === params.classId);
      if (params.from) rows = rows.filter((a) => a.date >= params.from!);
      if (params.to) rows = rows.filter((a) => a.date <= params.to!);
      rows.sort((a, b) => b.date.localeCompare(a.date) || a.classId.localeCompare(b.classId));
      const limit = Math.min(Math.max(params.limit ?? 200, 1), 1000);
      return rows.slice(0, limit).map((r) => buildAttendanceView(db, r));
    },

    async getAssignments(params = {}): Promise<AssignmentView[]> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      const classIds = visibleClassIds(db, actor);
      const now = Date.now();
      const search = params.search?.trim().toLowerCase();
      const views = db.assignments
        .filter((a) => a.schoolId === actor.schoolId && classIds.has(a.classId))
        .map((a) => buildAssignmentView(db, a, now))
        .filter((a) =>
          search
            ? `${a.title} ${a.description} ${a.className}`.toLowerCase().includes(search)
            : true
        )
        .filter((a) => (params.status && params.status !== "all" ? a.status === params.status : true));
      return views.sort((a, b) => {
        if (a.status !== b.status) return a.status === "upcoming" ? -1 : 1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    },

    async createAssignment(input: AssignmentInput): Promise<{ id: string }> {
      return mutateDb((db) => {
        const { actor } = schoolOf(db, session);
        const cls = db.classes.find((c) => c.id === input.classId && c.schoolId === actor.schoolId);
        if (!cls) throw Errors.notFound("Class not found.");
        if (!canManageClass(db, actor, cls)) {
          throw Errors.forbidden("You can only create assignments for classes you teach.");
        }
        const row: AssignmentRow = {
          id: crypto.randomUUID(),
          schoolId: actor.schoolId,
          classId: input.classId,
          title: input.title.trim(),
          description: input.description.trim(),
          dueDate: new Date(input.dueDate).toISOString(),
          totalPoints: input.totalPoints,
          createdBy: actor.id,
          createdAt: new Date().toISOString(),
        };
        db.assignments.push(row);
        logActivity(db, actor.id, "assignment.created", "assignment", row.id, `Created “${row.title}” for ${cls.name}`);
        return { id: row.id };
      });
    },

    async updateAssignment(id: string, input: AssignmentInput): Promise<void> {
      await mutateDb((db) => {
        const { actor } = schoolOf(db, session);
        const assignment = db.assignments.find((a) => a.id === id && a.schoolId === actor.schoolId);
        if (!assignment) throw Errors.notFound("Assignment not found.");
        const targetClass = db.classes.find((c) => c.id === input.classId && c.schoolId === actor.schoolId);
        if (!targetClass) throw Errors.notFound("Class not found.");
        if (!canManageClass(db, actor, targetClass)) {
          throw Errors.forbidden("You can only manage assignments for classes you teach.");
        }
        const currentClass = db.classes.find((c) => c.id === assignment.classId);
        if (currentClass && !canManageClass(db, actor, currentClass)) {
          throw Errors.forbidden("You can only manage assignments for classes you teach.");
        }
        assignment.classId = input.classId;
        assignment.title = input.title.trim();
        assignment.description = input.description.trim();
        assignment.dueDate = new Date(input.dueDate).toISOString();
        assignment.totalPoints = input.totalPoints;
        logActivity(db, actor.id, "assignment.updated", "assignment", id, `Updated “${assignment.title}”`);
      });
    },

    async deleteAssignment(id: string): Promise<void> {
      await mutateDb((db) => {
        const { actor } = schoolOf(db, session);
        const assignment = db.assignments.find((a) => a.id === id && a.schoolId === actor.schoolId);
        if (!assignment) throw Errors.notFound("Assignment not found.");
        const cls = db.classes.find((c) => c.id === assignment.classId);
        if (!cls || !canManageClass(db, actor, cls)) {
          throw Errors.forbidden("You can only manage assignments for classes you teach.");
        }
        db.assignments = db.assignments.filter((a) => a.id !== id);
        logActivity(db, actor.id, "assignment.deleted", "assignment", id, `Deleted “${assignment.title}”`);
      });
    },

    async getFees(params = {}): Promise<FeeView[]> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      if (actor.role === "teacher") {
        throw Errors.forbidden("Fees are managed by school administrators.");
      }
      const scope = visibleStudentIdSet(db, actor);
      const today = todayISO();
      const search = params.search?.trim().toLowerCase();
      const views = db.fees
        .filter((f) => f.schoolId === actor.schoolId && (scope === null || scope.has(f.studentId)))
        .map((f) => buildFeeView(db, f, today))
        .filter((f) =>
          search ? `${f.studentName} ${f.title}`.toLowerCase().includes(search) : true
        )
        .filter((f) => (params.status && params.status !== "all" ? f.status === params.status : true));
      const order = { overdue: 0, pending: 1, paid: 2 } as const;
      return views.sort(
        (a, b) => order[a.status] - order[b.status] || a.dueDate.localeCompare(b.dueDate)
      );
    },

    async createFee(input: FeeInput): Promise<{ id: string }> {
      return mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const student = db.students.find((s) => s.id === input.studentId && s.schoolId === actor.schoolId);
        if (!student) throw Errors.notFound("Student not found.");
        const row: FeeRow = {
          id: crypto.randomUUID(),
          schoolId: actor.schoolId,
          studentId: input.studentId,
          title: input.title.trim(),
          amount: Math.round(input.amount * 100) / 100,
          dueDate: input.dueDate,
          status: "pending",
          paidAt: null,
          createdAt: new Date().toISOString(),
        };
        db.fees.push(row);
        logActivity(
          db,
          actor.id,
          "fee.created",
          "fee",
          row.id,
          `Assigned “${row.title}” to ${nameOf(db, student.profileId)}`
        );
        return { id: row.id };
      });
    },

    async setFeeStatus(id: string, status: "pending" | "paid"): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const fee = db.fees.find((f) => f.id === id && f.schoolId === actor.schoolId);
        if (!fee) throw Errors.notFound("Fee not found.");
        fee.status = status;
        fee.paidAt = status === "paid" ? new Date().toISOString() : null;
        logActivity(
          db,
          actor.id,
          "fee.status_updated",
          "fee",
          fee.id,
          `Marked “${fee.title}” as ${status}`
        );
      });
    },

    async deleteFee(id: string): Promise<void> {
      await mutateDb((db) => {
        const { actor } = requireAdmin(db, session);
        const fee = db.fees.find((f) => f.id === id && f.schoolId === actor.schoolId);
        if (!fee) throw Errors.notFound("Fee not found.");
        db.fees = db.fees.filter((f) => f.id !== id);
        logActivity(db, actor.id, "fee.deleted", "fee", id, `Deleted fee “${fee.title}”`);
      });
    },

    async getMessages(box: "inbox" | "sent"): Promise<MessageView[]> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      return db.messages
        .filter(
          (m) =>
            m.schoolId === actor.schoolId &&
            (box === "inbox" ? m.recipientId === actor.id : m.senderId === actor.id)
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((m) => buildMessageView(db, m));
    },

    async sendMessage(input: MessageInput): Promise<{ id: string }> {
      return mutateDb((db) => {
        const { actor } = schoolOf(db, session);
        const recipient = db.profiles.find(
          (p) => p.id === input.recipientId && p.schoolId === actor.schoolId
        );
        if (!recipient) throw Errors.validation("Choose a recipient from your school.");
        if (recipient.id === actor.id) throw Errors.validation("You cannot send a message to yourself.");
        if (
          (actor.role === "student" || actor.role === "parent") &&
          recipient.role !== "admin" &&
          recipient.role !== "teacher"
        ) {
          throw Errors.forbidden("Students and parents can message teachers and administrators.");
        }
        const row: MessageRow = {
          id: crypto.randomUUID(),
          schoolId: actor.schoolId,
          senderId: actor.id,
          recipientId: recipient.id,
          subject: input.subject.trim(),
          body: input.body.trim(),
          readAt: null,
          createdAt: new Date().toISOString(),
        };
        db.messages.push(row);
        logActivity(
          db,
          actor.id,
          "message.sent",
          "message",
          row.id,
          `Sent “${row.subject}” to ${nameOf(db, recipient.id)}`
        );
        return { id: row.id };
      });
    },

    async markMessageRead(id: string): Promise<void> {
      await mutateDb((db) => {
        const { actor } = schoolOf(db, session);
        const message = db.messages.find((m) => m.id === id && m.schoolId === actor.schoolId);
        if (!message) throw Errors.notFound("Message not found.");
        if (message.recipientId !== actor.id) throw Errors.forbidden();
        if (!message.readAt) message.readAt = new Date().toISOString();
      });
    },

    async getAnnouncements(): Promise<AnnouncementView[]> {
      const db = readDb();
      const { actor } = schoolOf(db, session);
      return db.announcements
        .filter(
          (a) =>
            a.schoolId === actor.schoolId &&
            (actor.role === "admin" || a.audience.includes(actor.role) || a.authorId === actor.id)
        )
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.createdAt.localeCompare(a.createdAt))
        .map((a) => buildAnnouncementView(db, a));
    },

    async createAnnouncement(input: AnnouncementInput): Promise<{ id: string }> {
      return mutateDb((db) => {
        const { actor } = schoolOf(db, session);
        if (actor.role !== "admin" && actor.role !== "teacher") {
          throw Errors.forbidden("Only staff can post announcements.");
        }
        const audience = ROLES.filter((r) => input.audience.includes(r));
        if (audience.length === 0) throw Errors.validation("Choose at least one audience.");
        if (actor.role === "teacher" && audience.some((r) => r !== "student" && r !== "parent")) {
          throw Errors.forbidden("Teachers can post announcements to students and parents.");
        }
        const row: AnnouncementRow = {
          id: crypto.randomUUID(),
          schoolId: actor.schoolId,
          authorId: actor.id,
          title: input.title.trim(),
          body: input.body.trim(),
          priority: input.priority,
          audience,
          pinned: input.pinned,
          createdAt: new Date().toISOString(),
        };
        db.announcements.push(row);
        logActivity(db, actor.id, "announcement.created", "announcement", row.id, `Posted announcement “${row.title}”`);
        return { id: row.id };
      });
    },

    async deleteAnnouncement(id: string): Promise<void> {
      await mutateDb((db) => {
        const { actor } = schoolOf(db, session);
        const row = db.announcements.find((a) => a.id === id && a.schoolId === actor.schoolId);
        if (!row) throw Errors.notFound("Announcement not found.");
        if (actor.role !== "admin" && row.authorId !== actor.id) {
          throw Errors.forbidden("You can only delete announcements you posted.");
        }
        db.announcements = db.announcements.filter((a) => a.id !== id);
        logActivity(db, actor.id, "announcement.deleted", "announcement", id, `Deleted announcement “${row.title}”`);
      });
    },

    async getSchool(): Promise<School> {
      const db = readDb();
      const { school } = schoolOf(db, session);
      return { ...school };
    },

    async updateSchool(input: SchoolUpdateInput): Promise<void> {
      await mutateDb((db) => {
        const { actor, school } = requireAdmin(db, session);
        const subdomain = input.subdomain.trim().toLowerCase();
        if (db.schools.some((s) => s.id !== school.id && s.subdomain === subdomain)) {
          throw Errors.conflict("That school subdomain is already taken.");
        }
        school.name = input.name.trim();
        school.subdomain = subdomain;
        school.email = input.email?.trim() || null;
        school.phone = input.phone?.trim() || null;
        school.address = input.address?.trim() || null;
        school.currency = input.currency.toUpperCase();
        logActivity(db, actor.id, "school.updated", "school", school.id, "Updated school profile");
      });
    },

    async updateOwnName(input: { firstName: string; lastName: string }): Promise<void> {
      await mutateDb((db) => {
        const { actor } = schoolOf(db, session);
        actor.firstName = input.firstName.trim();
        actor.lastName = input.lastName.trim();
        logActivity(db, actor.id, "account.updated", "profile", actor.id, "Updated display name");
      });
    },
  };
}

/* Re-export helper for unit tests that verify pure calculations on seed rows. */
export function demoHelpersForTests() {
  return {
    attendanceRate,
    round1,
    nameOf,
    profileMap,
  };
}
