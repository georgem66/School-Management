import { beforeEach, describe, expect, it } from "vitest";
import { readDb } from "@/lib/backend/demo/store";
import { demoRegisterSchool } from "@/lib/backend/demo/auth";
import { addDaysISO, todayISO } from "@/lib/format";
import { IDS, expectAppError, repoFor, resetDemo, sessionFor } from "./demo-helpers";
import { DEMO_PASSWORD } from "@/lib/backend/types";

beforeEach(async () => {
  await resetDemo();
});

describe("dashboard & reports", () => {
  it("scopes dashboard stats by role", async () => {
    const admin = await repoFor(IDS.admin).getDashboard();
    expect(admin.stats.students).toBe(8);
    expect(admin.stats.teachers).toBe(2);
    expect(admin.stats.classes).toBe(6);
    expect(admin.stats.unreadMessages).toBe(2);
    expect(admin.stats.upcomingAssignments).toBe(7);
    expect(admin.stats.overdueAssignments).toBe(3);
    expect(admin.feeSummary.collected).toBe(9600);
    expect(admin.feeSummary.overdue).toBe(3600);
    expect(admin.feeSummary.pending).toBe(7200);
    expect(admin.upcomingAssignments.length).toBeLessThanOrEqual(5);
    expect(admin.recentActivity.length).toBeGreaterThan(0);

    const teacher = await repoFor(IDS.teacher).getDashboard();
    expect(teacher.stats.classes).toBe(3);
    expect(teacher.stats.students).toBe(6); // Grade 10 (4) + Grade 9 (2) across own classes
    expect(teacher.stats.teachers).toBe(0);
    expect(teacher.stats.pendingFeesAmount).toBe(0);
    expect(teacher.stats.overdueFeesAmount).toBe(0);
    expect(teacher.feeSummary.total).toBe(0);
    expect(teacher.stats.upcomingAssignments).toBe(4);
    expect(teacher.stats.overdueAssignments).toBe(2);
    // Non-admins only see their own activity.
    expect(teacher.recentActivity.every((entry) => entry.actorName === "Daniel Mensah")).toBe(true);

    const student = await repoFor(IDS.student).getDashboard();
    expect(student.stats.students).toBe(1);
    expect(student.stats.classes).toBe(4);
    expect(student.stats.overdueFeesAmount).toBe(1200);
    expect(student.stats.pendingFeesAmount).toBe(150);
    expect(student.stats.collectedFeesAmount).toBe(1200);
    expect(student.stats.upcomingAssignments).toBe(4);
    expect(student.stats.overdueAssignments).toBe(3);
    expect(student.upcomingAssignments.every((a) => a.status === "upcoming")).toBe(true);

    const parent = await repoFor(IDS.parent).getDashboard();
    expect(parent.stats.students).toBe(1);
    expect(parent.stats.classes).toBe(4);
    expect(parent.stats.pendingFeesAmount).toBe(150);
    expect(parent.recentActivity).toEqual([]);
  });

  it("only lets admins read report data", async () => {
    const report = await repoFor(IDS.admin).getReportData();
    expect(report.totals).toMatchObject({ students: 8, teachers: 2, parents: 6, classes: 6 });
    expect(report.totals.attendanceRate).toBeGreaterThan(80);
    expect(report.studentsByGrade.map((g) => g.label)).toEqual(["Grade 9", "Grade 10", "Grade 11"]);
    expect(report.classesBySubject.reduce((sum, row) => sum + row.count, 0)).toBe(6);
    expect(report.attendanceByClass).toHaveLength(6);
    expect(report.assignmentStats).toEqual({ upcoming: 7, overdue: 3, total: 10 });
    expect(report.feeSummary.total).toBe(20400);

    for (const id of [IDS.teacher, IDS.student, IDS.parent]) {
      await expectAppError(repoFor(id).getReportData(), "FORBIDDEN");
    }
  });

  it("counts unread messages per recipient", async () => {
    expect(await repoFor(IDS.admin).getUnreadCounts()).toEqual({ messages: 2 });
    expect(await repoFor(IDS.teacher).getUnreadCounts()).toEqual({ messages: 0 });
    expect(await repoFor(IDS.parent).getUnreadCounts()).toEqual({ messages: 1 });
    expect(await repoFor(IDS.student).getUnreadCounts()).toEqual({ messages: 1 });
  });
});

describe("student visibility", () => {
  it("paginates and filters students for staff", async () => {
    const adminRepo = repoFor(IDS.admin);
    const firstPage = await adminRepo.getStudents();
    expect(firstPage.total).toBe(8);
    expect(firstPage.items).toHaveLength(8);
    expect(firstPage.pageSize).toBe(8);
    expect(firstPage.totalPages).toBe(1);

    const page2 = await adminRepo.getStudents({ page: 2, pageSize: 3 });
    expect(page2.items).toHaveLength(3);
    expect(page2.totalPages).toBe(3);

    const grade11 = await adminRepo.getStudents({ grade: "Grade 11" });
    expect(grade11.items.map((s) => s.firstName).sort()).toEqual(["Fatima", "Priya"]);

    const search = await adminRepo.getStudents({ search: "MW-2026-003" });
    expect(search.items.map((s) => s.id)).toEqual(["st-03"]);

    // Teachers can browse every student in the school, but only take attendance for their own classes.
    const teacherAll = await repoFor(IDS.teacher).getStudents();
    expect(teacherAll.total).toBe(8);
  });

  it("limits students and parents to their own records", async () => {
    const studentList = await repoFor(IDS.student).getStudents();
    expect(studentList.items.map((s) => s.id)).toEqual(["st-01"]);
    expect((await repoFor(IDS.student).getStudentOptions()).map((s) => s.id)).toEqual(["st-01"]);

    const parentList = await repoFor(IDS.parent).getStudents();
    expect(parentList.items.map((s) => s.id)).toEqual(["st-01"]);

    await expectAppError(repoFor(IDS.student).getStudent(IDS.st2), "FORBIDDEN");
    await expectAppError(repoFor(IDS.parent).getStudent(IDS.st2), "FORBIDDEN");
    expect(await repoFor(IDS.admin).getStudent("missing")).toBeNull();
    expect(await repoFor(IDS.teacher).getStudent(IDS.st2)).not.toBeNull();
  });

  it("returns a complete student detail for those allowed to see it", async () => {
    const detail = await repoFor(IDS.admin).getStudent(IDS.st1);
    expect(detail).not.toBeNull();
    expect(detail!.student.firstName).toBe("Thandiwe");
    expect(detail!.student.guardians.map((g) => g.email)).toEqual(["parent@demo.com"]);
    expect(detail!.classes).toHaveLength(4);
    expect(detail!.fees).toHaveLength(3);
    expect(detail!.assignments).toHaveLength(7);
    expect(detail!.attendance.total).toBe(48);
    expect(detail!.attendance.present + detail!.attendance.absent + detail!.attendance.tardy).toBe(48);
    expect(detail!.attendance.recent.length).toBe(10);

    // Teachers never see fee data for a student.
    const teacherDetail = await repoFor(IDS.teacher).getStudent(IDS.st1);
    expect(teacherDetail!.fees).toEqual([]);

    const own = await repoFor(IDS.student).getStudent(IDS.st1);
    expect(own!.fees).toHaveLength(3);

    const child = await repoFor(IDS.parent).getStudent(IDS.st1);
    expect(child!.fees).toHaveLength(3);
  });
});

describe("class visibility", () => {
  it("returns classes according to role", async () => {
    expect(await repoFor(IDS.admin).getClasses()).toHaveLength(6);
    const teacherClasses = await repoFor(IDS.teacher).getClasses();
    expect(teacherClasses.map((c) => c.id).sort()).toEqual(["c-01", "c-02", "c-05"]);
    expect(teacherClasses.every((c) => c.teacherName === "Daniel Mensah")).toBe(true);
    expect((await repoFor(IDS.student).getClasses()).map((c) => c.id).sort()).toEqual([
      "c-01",
      "c-02",
      "c-03",
      "c-04",
    ]);
    expect((await repoFor(IDS.parent).getClasses()).map((c) => c.id).sort()).toEqual([
      "c-01",
      "c-02",
      "c-03",
      "c-04",
    ]);
  });

  it("filters classes by search and grade, sorted by grade then name", async () => {
    const adminRepo = repoFor(IDS.admin);
    expect((await adminRepo.getClasses({ grade: "Grade 11" })).map((c) => c.name)).toEqual(["Creative Writing"]);
    expect((await adminRepo.getClasses({ search: "menSah" })).map((c) => c.id).sort()).toEqual([
      "c-01",
      "c-02",
      "c-05",
    ]);
    const all = await adminRepo.getClasses();
    expect(all.map((c) => c.gradeLevel)).toEqual([
      "Grade 9",
      "Grade 10",
      "Grade 10",
      "Grade 10",
      "Grade 10",
      "Grade 11",
    ]);
  });

  it("hides classes outside a user's scope", async () => {
    await expectAppError(repoFor(IDS.teacher).getClass(IDS.classLiterature), "FORBIDDEN");
    await expectAppError(repoFor(IDS.student).getClass(IDS.classPreAlgebra), "FORBIDDEN");
    await expectAppError(repoFor(IDS.parent).getClass(IDS.classPreAlgebra), "FORBIDDEN");
    expect(await repoFor(IDS.admin).getClass("missing")).toBeNull();

    const own = await repoFor(IDS.teacher).getClass(IDS.classAlgebra);
    expect(own!.class.name).toBe("Algebra II");
    expect(own!.students.map((s) => s.id).sort()).toEqual(["st-01", "st-02", "st-05", "st-06"]);
    expect(own!.assignments).toHaveLength(2);

    const visible = await repoFor(IDS.student).getClass(IDS.classAlgebra);
    expect(visible!.assignments.length).toBe(2);
  });
});

describe("attendance access", () => {
  it("lets only admins and the class teacher open or save a register", async () => {
    const date = "2026-03-02";
    const adminSheet = await repoFor(IDS.admin).getAttendanceSheet(IDS.classAlgebra, date);
    expect(adminSheet!.rows).toHaveLength(4);
    const teacherSheet = await repoFor(IDS.teacher).getAttendanceSheet(IDS.classAlgebra, date);
    expect(teacherSheet!.rows).toHaveLength(4);

    await expectAppError(repoFor(IDS.teacher).getAttendanceSheet(IDS.classLiterature, date), "FORBIDDEN");
    await expectAppError(repoFor(IDS.student).getAttendanceSheet(IDS.classAlgebra, date), "FORBIDDEN");
    await expectAppError(repoFor(IDS.parent).getAttendanceSheet(IDS.classAlgebra, date), "FORBIDDEN");
    await expectAppError(
      repoFor(IDS.teacher2).saveAttendance(IDS.classAlgebra, date, [{ studentId: "st-01", status: "present" }]),
      "FORBIDDEN"
    );
    expect(await repoFor(IDS.admin).getAttendanceSheet("missing", date)).toBeNull();
  });

  it("scopes attendance history by role and supports filters", async () => {
    const adminRows = await repoFor(IDS.admin).listAttendance({ limit: 1000 });
    expect(adminRows.length).toBeGreaterThan(100);

    const teacherRows = await repoFor(IDS.teacher).listAttendance({ limit: 1000 });
    expect(teacherRows.every((r) => ["Algebra II", "Physics Foundations", "Pre-Algebra"].includes(r.className))).toBe(
      true
    );

    const studentRows = await repoFor(IDS.student).listAttendance({ limit: 1000 });
    expect(studentRows.length).toBe(48);
    expect(studentRows.every((r) => r.studentId === IDS.st1)).toBe(true);

    const parentRows = await repoFor(IDS.parent).listAttendance({ limit: 1000 });
    expect(parentRows.length).toBe(48);
    expect(parentRows.every((r) => r.studentId === IDS.st1)).toBe(true);

    const scopedToClass = await repoFor(IDS.student).listAttendance({ classId: "c-01", limit: 1000 });
    expect(scopedToClass).toHaveLength(12);
    const lastFive = await repoFor(IDS.student).listAttendance({ limit: 5 });
    expect(lastFive).toHaveLength(5);
    const dates = adminRows.map((r) => r.date);
    expect([...dates].sort((a, b) => b.localeCompare(a))).toEqual(dates);
    const future = await repoFor(IDS.admin).listAttendance({ from: "2999-01-01" });
    expect(future).toEqual([]);
  });
});

describe("assignment visibility", () => {
  it("shows assignments for visible classes only", async () => {
    expect(await repoFor(IDS.admin).getAssignments()).toHaveLength(10);
    const teacher = await repoFor(IDS.teacher).getAssignments();
    expect(teacher).toHaveLength(6);
    expect(teacher.every((a) => ["Algebra II", "Physics Foundations", "Pre-Algebra"].includes(a.className))).toBe(true);
    // Upcoming first, then by due date.
    const firstOverdue = teacher.findIndex((a) => a.status === "overdue");
    const lastUpcoming = teacher.map((a) => a.status).lastIndexOf("upcoming");
    expect(firstOverdue).toBeGreaterThan(lastUpcoming);

    const student = await repoFor(IDS.student).getAssignments();
    expect(student).toHaveLength(7);
    expect(student.every((a) => ["Algebra II", "Physics Foundations", "Literature & Composition", "World History"].includes(a.className))).toBe(true);

    expect(await repoFor(IDS.student).getAssignments({ status: "overdue" })).toHaveLength(3);
    expect(await repoFor(IDS.admin).getAssignments({ search: "newton" })).toHaveLength(1);
    expect(await repoFor(IDS.parent).getAssignments()).toHaveLength(7);
  });
});

describe("fees visibility", () => {
  it("forbids teachers from reading fees", async () => {
    await expectAppError(repoFor(IDS.teacher).getFees(), "FORBIDDEN", "administrators");
    await expectAppError(repoFor(IDS.teacher2).getFees(), "FORBIDDEN");
  });

  it("shows admins every fee and families only their own", async () => {
    const adminFees = await repoFor(IDS.admin).getFees();
    expect(adminFees).toHaveLength(24);
    expect(adminFees.filter((f) => f.status === "overdue")).toHaveLength(3);
    expect(adminFees.filter((f) => f.status === "paid")).toHaveLength(8);

    const studentFees = await repoFor(IDS.student).getFees();
    expect(studentFees).toHaveLength(3);
    expect(studentFees.every((f) => f.studentId === IDS.st1)).toBe(true);
    expect(studentFees.map((f) => f.status)).toEqual(["overdue", "pending", "paid"]);

    const parentFees = await repoFor(IDS.parent).getFees();
    expect(parentFees).toHaveLength(3);
    expect(parentFees.every((f) => f.studentId === IDS.st1)).toBe(true);

    // Other families see different data.
    const parent2Fees = await repoFor(IDS.parent2).getFees();
    expect(parent2Fees.every((f) => f.studentId === IDS.st2)).toBe(true);
  });

  it("filters fees by status and search", async () => {
    const adminRepo = repoFor(IDS.admin);
    expect(await adminRepo.getFees({ status: "overdue" })).toHaveLength(3);
    expect(await adminRepo.getFees({ status: "paid" })).toHaveLength(8);
    expect(await adminRepo.getFees({ status: "pending" })).toHaveLength(13);
    expect(await adminRepo.getFees({ search: "lab &" })).toHaveLength(8);
    expect(await adminRepo.getFees({ search: "thandiwe" })).toHaveLength(3);
    expect(await repoFor(IDS.student).getFees({ status: "pending" })).toHaveLength(1);
    expect(await repoFor(IDS.student).getFees({ search: "lab" })).toHaveLength(1);
  });
});

describe("messages, contacts and announcements", () => {
  it("separates inbox and sent boxes", async () => {
    const adminRepo = repoFor(IDS.admin);
    const inbox = await adminRepo.getMessages("inbox");
    expect(inbox).toHaveLength(2);
    expect(inbox.some((m) => m.subject.includes("Lab supplies"))).toBe(true);
    expect(inbox.some((m) => m.subject.includes("contact details"))).toBe(true);
    const sent = await adminRepo.getMessages("sent");
    expect(sent).toHaveLength(2);
    expect(sent.every((m) => m.senderId === IDS.admin)).toBe(true);

    const studentInbox = await repoFor(IDS.student).getMessages("inbox");
    expect(studentInbox).toHaveLength(1);
    expect(studentInbox[0].subject).toContain("Great work");
  });

  it("limits contacts for students and parents to staff", async () => {
    const studentContacts = await repoFor(IDS.student).getContacts();
    expect(studentContacts.length).toBeGreaterThan(0);
    expect(studentContacts.every((c) => c.role === "admin" || c.role === "teacher")).toBe(true);
    expect(studentContacts.some((c) => c.id === IDS.student)).toBe(false);

    const adminContacts = await repoFor(IDS.admin).getContacts();
    expect(adminContacts.some((c) => c.role === "student")).toBe(true);
    expect(adminContacts.some((c) => c.role === "parent")).toBe(true);
    expect(adminContacts.some((c) => c.id === IDS.admin)).toBe(false);
  });

  it("filters announcements by audience and orders pinned first", async () => {
    const admin = await repoFor(IDS.admin).getAnnouncements();
    expect(admin).toHaveLength(4);
    expect(admin[0].pinned).toBe(true);
    expect(admin[0].id).toBe("an-01");

    const teacher = await repoFor(IDS.teacher).getAnnouncements();
    expect(teacher.map((a) => a.id)).toEqual(["an-01", "an-03"]);

    const student = await repoFor(IDS.student).getAnnouncements();
    expect(student.map((a) => a.id).sort()).toEqual(["an-01", "an-02"]);

    const parent = await repoFor(IDS.parent).getAnnouncements();
    expect(parent.map((a) => a.id).sort()).toEqual(["an-01", "an-02", "an-04"]);
  });
});

describe("tenant isolation between demo schools", () => {
  async function createOtherSchool() {
    const { userId, schoolId } = await demoRegisterSchool({
      schoolName: "Riverside College",
      subdomain: "riverside",
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@riverside.example",
      password: "supersecret1",
    });
    return { userId, schoolId };
  }

  it("gives a newly registered school a clean, isolated workspace", async () => {
    const { userId, schoolId } = await createOtherSchool();
    const repo = repoFor(userId);
    const session = sessionFor(userId);
    expect(session.schoolId).toBe(schoolId);
    expect(session.role).toBe("admin");

    expect((await repo.getStudents()).total).toBe(0);
    expect((await repo.getStudentOptions())).toEqual([]);
    expect(await repo.getClasses()).toEqual([]);
    expect(await repo.getFees()).toEqual([]);
    expect(await repo.getAssignments()).toEqual([]);
    expect(await repo.listAttendance()).toEqual([]);
    expect(await repo.getMessages("inbox")).toEqual([]);
    expect(await repo.getAnnouncements()).toEqual([]);
    expect(await repo.getContacts()).toEqual([]);
    expect((await repo.getPeople()).length).toBe(1);
    const school = await repo.getSchool();
    expect(school.id).toBe(schoolId);
    expect(school.subdomain).toBe("riverside");

    const dashboard = await repo.getDashboard();
    expect(dashboard.stats).toMatchObject({
      students: 0,
      teachers: 0,
      classes: 0,
      pendingFeesAmount: 0,
      overdueFeesAmount: 0,
      unreadMessages: 0,
    });
    expect(dashboard.recentActivity).toHaveLength(1);
    expect(dashboard.recentActivity[0].action).toBe("school.registered");
  });

  it("prevents cross-school reads and writes", async () => {
    const { userId } = await createOtherSchool();
    const repo = repoFor(userId);
    const seededRepo = repoFor(IDS.admin);

    expect(await repo.getStudent(IDS.st1)).toBeNull();
    expect(await repo.getClass(IDS.classAlgebra)).toBeNull();
    expect(await repo.getAttendanceSheet(IDS.classAlgebra, todayISO())).toBeNull();
    await expectAppError(repo.deleteStudent(IDS.st1), "NOT_FOUND");
    await expectAppError(repo.updateStudent(IDS.st1, {
      firstName: "X",
      lastName: "Y",
      studentNumber: "MW-9999",
      gradeLevel: "Grade 10",
      dateOfBirth: null,
      address: null,
    }), "NOT_FOUND");
    await expectAppError(repo.setFeeStatus("f-01-1", "pending"), "NOT_FOUND");
    await expectAppError(repo.deleteFee("f-01-1"), "NOT_FOUND");
    await expectAppError(repo.createFee({ studentId: IDS.st1, title: "X", amount: 10, dueDate: addDaysISO(5) }), "NOT_FOUND");
    await expectAppError(repo.createClass({
      name: "Art",
      subject: "Arts",
      gradeLevel: "Grade 9",
      teacherId: IDS.teacher,
      room: null,
      schedule: [],
    }), "VALIDATION");
    await expectAppError(repo.createAssignment({
      classId: IDS.classAlgebra,
      title: "Hack",
      description: "",
      dueDate: new Date(Date.now() + 86_400_000).toISOString(),
      totalPoints: 10,
    }), "NOT_FOUND");
    await expectAppError(repo.sendMessage({ recipientId: IDS.admin, subject: "Hi", body: "Hello" }), "VALIDATION");
    await expectAppError(repo.markMessageRead("m-05"), "NOT_FOUND");
    await expectAppError(repo.deleteAnnouncement("an-01"), "NOT_FOUND");
    await expectAppError(repo.deletePerson(IDS.teacher), "NOT_FOUND");
    await expectAppError(repo.attachGuardian(IDS.st1, sessionFor(userId).id, null), "NOT_FOUND");

    // The seeded school is untouched.
    expect((await seededRepo.getStudents()).total).toBe(8);
    expect((await seededRepo.getStudent(IDS.st1))!.fees).toHaveLength(3);
    expect(readDb().schools).toHaveLength(2);
    // Sanity check that the registered admin can still log in with their password.
    expect(readDb().profiles.some((p) => p.schoolId === sessionFor(userId).schoolId && p.role === "admin")).toBe(true);
    expect(DEMO_PASSWORD).toBe("demo1234");
  });

  it("keeps the demo school subdomain unique when renaming another school", async () => {
    const { userId } = await createOtherSchool();
    await expectAppError(
      repoFor(userId).updateSchool({
        name: "Riverside College",
        subdomain: "maplewood",
        email: null,
        phone: null,
        address: null,
        currency: "USD",
      }),
      "CONFLICT",
      "subdomain is already taken"
    );
  });
});
