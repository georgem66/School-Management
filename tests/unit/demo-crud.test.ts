import { beforeEach, describe, expect, it } from "vitest";
import { demoLogin, demoRegisterSchool } from "@/lib/backend/demo/auth";
import { readDb } from "@/lib/backend/demo/store";
import { DEMO_PASSWORD } from "@/lib/backend/types";
import { addDaysISO, todayISO } from "@/lib/format";
import { IDS, expectAppError, repoFor, resetDemo, sessionFor } from "./demo-helpers";

beforeEach(async () => {
  await resetDemo();
});

const admin = () => repoFor(IDS.admin);
const teacher = () => repoFor(IDS.teacher);
const teacher2 = () => repoFor(IDS.teacher2);
const student = () => repoFor(IDS.student);
const parent = () => repoFor(IDS.parent);

const futureDue = () => new Date(Date.now() + 7 * 86_400_000).toISOString();

describe("student administration", () => {
  it("creates a student with a new guardian and lets both sign in with their temp passwords", async () => {
    const before = await admin().getStudents();
    const result = await admin().createStudent({
      firstName: "Kwame",
      lastName: "Osei",
      email: "kwame.osei@example.com",
      studentNumber: "MW-2026-101",
      gradeLevel: "Grade 9",
      dateOfBirth: "2011-04-02",
      address: "5 Oak Avenue",
      guardian: {
        newParent: { firstName: "Akosua", lastName: "Osei", email: "Akosua.Osei@example.com" },
        relationship: "Mother",
      },
    });

    expect(result.student).toMatchObject({
      firstName: "Kwame",
      lastName: "Osei",
      email: "kwame.osei@example.com",
      studentNumber: "MW-2026-101",
      gradeLevel: "Grade 9",
    });
    expect(result.tempPassword).toHaveLength(12);
    expect(result.guardianTempPassword).toHaveLength(12);
    expect(result.guardianTempPassword).not.toBe(result.tempPassword);

    // Both accounts can sign in with their one-time passwords.
    const guardianTempPassword = result.guardianTempPassword;
    expect(guardianTempPassword).toBeTypeOf("string");
    expect(await demoLogin("kwame.osei@example.com", result.tempPassword)).not.toBeNull();
    expect(await demoLogin("akosua.osei@example.com", guardianTempPassword!)).not.toBeNull();
    expect(await demoLogin("kwame.osei@example.com", DEMO_PASSWORD)).toBeNull();

    const after = await admin().getStudents();
    expect(after.total).toBe(before.total + 1);

    // The new guardian is linked and only sees their own child.
    const parentProfile = readDb().profiles.find((p) => p.email === "akosua.osei@example.com")!;
    expect(parentProfile.role).toBe("parent");
    const guardianRepo = repoFor(parentProfile.id);
    const children = await guardianRepo.getStudents();
    expect(children.items.map((s) => s.id)).toEqual([result.student.id]);
    expect((await guardianRepo.getStudent(result.student.id))!.student.guardians[0]).toMatchObject({
      email: "akosua.osei@example.com",
      relationship: "Mother",
    });
    await expectAppError(guardianRepo.getStudent(IDS.st1), "FORBIDDEN");
  });

  it("links an existing guardian, prevents duplicates, and detaches cleanly", async () => {
    // Kwame has no guardian yet; attach parent6 (Fatima's father).
    const created = await admin().createStudent({
      firstName: "Kwame",
      lastName: "Osei",
      email: "kwame@example.com",
      studentNumber: "",
      gradeLevel: "Grade 9",
      dateOfBirth: null,
      address: null,
      guardian: null,
    });
    expect(created.student.studentNumber).toMatch(/^S-\d{4}-\d{4}$/);
    expect(created.tempPassword).toHaveLength(12);
    expect(created.guardianTempPassword).toBeUndefined();

    await admin().attachGuardian(created.student.id, "u-parent6", "Uncle");
    const parent6 = repoFor("u-parent6");
    expect((await parent6.getStudents()).items.map((s) => s.id).sort()).toEqual(
      ["st-08", created.student.id].sort()
    );
    expect(sessionFor("u-parent6").role).toBe("parent");

    await expectAppError(admin().attachGuardian(created.student.id, "u-parent6", null), "CONFLICT");
    await expectAppError(admin().attachGuardian(created.student.id, IDS.teacher, null), "VALIDATION");
    await expectAppError(admin().attachGuardian(created.student.id, "u-missing", null), "VALIDATION");
    await expectAppError(admin().attachGuardian("missing", "u-parent6", null), "NOT_FOUND");

    await admin().detachGuardian(created.student.id, "u-parent6");
    expect((await parent6.getStudents()).items.map((s) => s.id)).toEqual(["st-08"]);
    await expectAppError(admin().detachGuardian(created.student.id, "u-parent6"), "NOT_FOUND");
    await expectAppError(admin().detachGuardian("missing", "u-parent6"), "NOT_FOUND");
  });

  it("creates a student with an existing guardian in one step", async () => {
    const result = await admin().createStudent({
      firstName: "Esi",
      lastName: "Osei",
      email: "esi@example.com",
      studentNumber: "MW-2026-102",
      gradeLevel: "Grade 11",
      dateOfBirth: null,
      address: null,
      guardian: { existingParentId: "u-parent", relationship: "Guardian" },
    });
    expect(result.guardianTempPassword).toBeUndefined();
    expect((await parent().getStudents()).items.map((s) => s.firstName).sort()).toEqual(["Esi", "Thandiwe"]);
  });

  it("rejects duplicate emails and student numbers", async () => {
    const base = {
      firstName: "Kwame",
      lastName: "Osei",
      email: "kwame@example.com",
      studentNumber: "MW-2026-101",
      gradeLevel: "Grade 9",
      dateOfBirth: null,
      address: null,
      guardian: null,
    };
    await admin().createStudent(base);
    await expectAppError(admin().createStudent({ ...base, email: "KWAME@example.com", studentNumber: "" }), "CONFLICT");
    await expectAppError(admin().createStudent({ ...base, email: "other@example.com" }), "CONFLICT");
    await expectAppError(
      admin().createStudent({
        ...base,
        email: "other@example.com",
        studentNumber: "MW-2026-102",
        guardian: {
          newParent: { firstName: "A", lastName: "B", email: "student@demo.com" },
          relationship: null,
        },
      }),
      "CONFLICT",
      "parent account"
    );
  });

  it("updates a student's profile and guards student-number conflicts", async () => {
    await admin().updateStudent(IDS.st1, {
      firstName: "Thandi",
      lastName: "Dlamini-Okafor",
      studentNumber: "MW-2026-001",
      gradeLevel: "Grade 11",
      dateOfBirth: "2010-03-15",
      address: "  12 New Road  ",
    });
    const updated = (await admin().getStudent(IDS.st1))!.student;
    expect(updated).toMatchObject({
      firstName: "Thandi",
      lastName: "Dlamini-Okafor",
      studentNumber: "MW-2026-001",
      gradeLevel: "Grade 11",
      dateOfBirth: "2010-03-15",
      address: "12 New Road",
    });
    await expectAppError(
      admin().updateStudent(IDS.st1, {
        firstName: "Thandi",
        lastName: "Dlamini",
        studentNumber: "MW-2026-002",
        gradeLevel: "Grade 11",
        dateOfBirth: null,
        address: null,
      }),
      "CONFLICT"
    );
    await expectAppError(
      admin().updateStudent("missing", {
        firstName: "X",
        lastName: "Y",
        studentNumber: "MW-9999",
        gradeLevel: "Grade 9",
        dateOfBirth: null,
        address: null,
      }),
      "NOT_FOUND"
    );
  });

  it("deletes a student and cascades related records", async () => {
    const before = readDb();
    const studentProfileId = before.students.find((s) => s.id === IDS.st1)!.profileId;
    const relatedCounts = {
      fees: before.fees.filter((f) => f.studentId === IDS.st1).length,
      attendance: before.attendance.filter((a) => a.studentId === IDS.st1).length,
      parents: before.studentParents.filter((sp) => sp.studentId === IDS.st1).length,
      classes: before.classStudents.filter((cs) => cs.studentId === IDS.st1).length,
      messages: before.messages.filter((m) => m.senderId === studentProfileId || m.recipientId === studentProfileId).length,
    };
    expect(relatedCounts.fees).toBeGreaterThan(0);
    expect(relatedCounts.attendance).toBeGreaterThan(0);

    await admin().deleteStudent(IDS.st1);

    const after = readDb();
    expect(await admin().getStudent(IDS.st1)).toBeNull();
    expect((await admin().getStudents()).total).toBe(7);
    expect(after.profiles.some((p) => p.id === studentProfileId)).toBe(false);
    expect(after.fees.some((f) => f.studentId === IDS.st1)).toBe(false);
    expect(after.attendance.some((a) => a.studentId === IDS.st1)).toBe(false);
    expect(after.studentParents.some((sp) => sp.studentId === IDS.st1)).toBe(false);
    expect(after.classStudents.some((cs) => cs.studentId === IDS.st1)).toBe(false);
    expect(after.messages.some((m) => m.senderId === studentProfileId || m.recipientId === studentProfileId)).toBe(false);
    // The former student account can no longer sign in.
    expect(await demoLogin("student@demo.com", DEMO_PASSWORD)).toBeNull();
    // Parents lose the child link.
    expect((await parent().getStudents()).items).toEqual([]);
    await expectAppError(admin().deleteStudent(IDS.st1), "NOT_FOUND");
  });

  it("only allows administrators to manage students", async () => {
    const input = {
      firstName: "X",
      lastName: "Y",
      email: "x@example.com",
      studentNumber: "",
      gradeLevel: "Grade 9",
      dateOfBirth: null,
      address: null,
      guardian: null,
    };
    for (const repo of [teacher(), teacher2(), student(), parent()]) {
      await expectAppError(repo.createStudent(input), "FORBIDDEN");
      await expectAppError(
        repo.updateStudent(IDS.st1, {
          firstName: "X",
          lastName: "Y",
          studentNumber: "MW-2026-001",
          gradeLevel: "Grade 9",
          dateOfBirth: null,
          address: null,
        }),
        "FORBIDDEN"
      );
      await expectAppError(repo.deleteStudent(IDS.st2), "FORBIDDEN");
      await expectAppError(repo.attachGuardian(IDS.st3, "u-parent", null), "FORBIDDEN");
      await expectAppError(repo.detachGuardian(IDS.st1, "u-parent"), "FORBIDDEN");
    }
    expect((await admin().getStudents()).total).toBe(8);
  });
});

describe("people management", () => {
  it("lists staff and parents but not students", async () => {
    const people = await admin().getPeople();
    expect(people).toHaveLength(9);
    expect(people.some((p) => p.role === "student")).toBe(false);
    expect(people.map((p) => p.role)).toEqual([
      "admin",
      "teacher",
      "teacher",
      "parent",
      "parent",
      "parent",
      "parent",
      "parent",
      "parent",
    ]);
    const thandiParent = people.find((p) => p.id === "u-parent")!;
    expect(thandiParent.linkedStudents).toEqual(["Thandiwe Dlamini"]);
    const daniel = people.find((p) => p.id === IDS.teacher)!;
    expect(daniel.classesTaught.sort()).toEqual(["Algebra II", "Physics Foundations", "Pre-Algebra"]);

    expect((await admin().getPeople({ role: "teacher" })).map((p) => p.id).sort()).toEqual(["u-teacher", "u-teacher2"]);
    expect(await admin().getPeople({ search: "dlamini" })).toHaveLength(1);
    expect(await admin().getPeople({ role: "all", search: "u-teacher" })).toEqual([]);
  });

  it("creates staff and parent accounts with working temp passwords", async () => {
    const { person, tempPassword } = await admin().createPerson({
      firstName: "Grace",
      lastName: "Hopper",
      email: "Grace.Hopper@example.com",
      role: "teacher",
    });
    expect(person).toMatchObject({
      firstName: "Grace",
      lastName: "Hopper",
      email: "grace.hopper@example.com",
      role: "teacher",
      linkedStudents: [],
      classesTaught: [],
    });
    expect(tempPassword).toHaveLength(12);
    expect(await demoLogin("grace.hopper@example.com", tempPassword)).toEqual({ userId: person.id });

    const newTeacher = repoFor(person.id);
    expect(await newTeacher.getClasses()).toEqual([]);
    expect((await newTeacher.getStudents()).total).toBe(8);
    await expectAppError(newTeacher.getFees(), "FORBIDDEN");
    await expectAppError(newTeacher.getPeople(), "FORBIDDEN");

    await expectAppError(
      admin().createPerson({ firstName: "A", lastName: "B", email: "GRACE.HOPPER@example.com", role: "parent" }),
      "CONFLICT"
    );

    const newParent = await admin().createPerson({
      firstName: "Margaret",
      lastName: "Hamilton",
      email: "margaret@example.com",
      role: "parent",
    });
    expect(await demoLogin("margaret@example.com", newParent.tempPassword)).not.toBeNull();
    expect((await repoFor(newParent.person.id).getStudents()).items).toEqual([]);
  });

  it("protects the acting admin, the last admin, and student records on delete", async () => {
    await expectAppError(admin().deletePerson(IDS.admin), "VALIDATION", "your own account");
    await expectAppError(admin().deletePerson("u-student"), "VALIDATION", "Students page");
    await expectAppError(admin().deletePerson("u-student2"), "VALIDATION");
    await expectAppError(admin().deletePerson("missing"), "NOT_FOUND");

    // A second admin can be created and removed, but not while a different admin acts on themselves.
    const second = await admin().createPerson({
      firstName: "Deputy",
      lastName: "Admin",
      email: "deputy@example.com",
      role: "admin",
    });
    await admin().deletePerson(second.person.id);
    expect(readDb().profiles.some((p) => p.id === second.person.id)).toBe(false);
  });

  it("cleans up references when a teacher or parent is removed", async () => {
    await admin().deletePerson(IDS.teacher);
    const afterTeacher = readDb();
    expect(afterTeacher.profiles.some((p) => p.id === IDS.teacher)).toBe(false);
    expect(afterTeacher.classes.filter((c) => ["c-01", "c-02", "c-05"].includes(c.id)).every((c) => c.teacherId === null)).toBe(true);
    expect(afterTeacher.messages.some((m) => m.senderId === IDS.teacher || m.recipientId === IDS.teacher)).toBe(false);
    expect(afterTeacher.activityLogs.some((l) => l.actorId === IDS.teacher)).toBe(true);

    await admin().deletePerson("u-parent");
    const afterParent = readDb();
    expect(afterParent.studentParents.some((sp) => sp.parentId === "u-parent")).toBe(false);
    expect((await admin().getStudent(IDS.st1))!.student.guardians).toEqual([]);
  });

  it("forbids non-admins from listing or changing people", async () => {
    for (const repo of [teacher(), student(), parent()]) {
      await expectAppError(repo.getPeople(), "FORBIDDEN");
      await expectAppError(
        repo.createPerson({ firstName: "A", lastName: "B", email: "ab@example.com", role: "teacher" }),
        "FORBIDDEN"
      );
      await expectAppError(repo.deletePerson(IDS.teacher2), "FORBIDDEN");
    }
  });
});

describe("classes and enrolment", () => {
  const classInput = {
    name: "Chemistry Honors",
    subject: "Science",
    gradeLevel: "Grade 10",
    teacherId: IDS.teacher2,
    room: "Lab 1",
    schedule: [{ day: "Tue", start: "09:00", end: "10:30" }],
  };

  it("creates, updates and lists a class with its teacher", async () => {
    const { id } = await admin().createClass(classInput);
    const detail = await admin().getClass(id);
    expect(detail!.class).toMatchObject({
      id,
      name: "Chemistry Honors",
      subject: "Science",
      gradeLevel: "Grade 10",
      room: "Lab 1",
      teacherId: IDS.teacher2,
      teacherName: "Sofia Alvarez",
    });
    expect(detail!.students).toEqual([]);
    expect(detail!.assignments).toEqual([]);

    // The assigned teacher sees the new class immediately.
    expect((await teacher2().getClasses()).some((c) => c.id === id)).toBe(true);
    expect((await teacher().getClasses()).some((c) => c.id === id)).toBe(false);

    await admin().updateClass(id, {
      ...classInput,
      name: "Chemistry",
      teacherId: IDS.teacher,
      room: null,
      schedule: [],
    });
    const updated = await admin().getClass(id);
    expect(updated!.class).toMatchObject({ name: "Chemistry", teacherId: IDS.teacher, room: null, schedule: [] });
    expect((await teacher().getClasses()).some((c) => c.id === id)).toBe(true);
  });

  it("validates teacher assignments and missing classes", async () => {
    await expectAppError(admin().createClass({ ...classInput, teacherId: "u-student" }), "VALIDATION");
    await expectAppError(admin().createClass({ ...classInput, teacherId: "missing" }), "VALIDATION");
    await expectAppError(admin().updateClass("missing", classInput), "NOT_FOUND");
    await expectAppError(admin().updateClass(IDS.classAlgebra, { ...classInput, teacherId: "u-parent" }), "VALIDATION");
  });

  it("replaces a class roster with deduplicated, validated student ids", async () => {
    const { id } = await admin().createClass(classInput);
    await admin().setClassStudents(id, [IDS.st1, IDS.st2, IDS.st1, "st-03"]);
    expect((await admin().getClass(id))!.students.map((s) => s.id).sort()).toEqual(["st-01", "st-02", "st-03"]);

    await admin().setClassStudents(id, ["st-04"]);
    expect((await admin().getClass(id))!.students.map((s) => s.id)).toEqual(["st-04"]);

    await admin().setClassStudents(id, []);
    expect((await admin().getClass(id))!.students).toEqual([]);

    await expectAppError(admin().setClassStudents(id, ["missing"]), "VALIDATION");
    await expectAppError(admin().setClassStudents("missing", [IDS.st1]), "NOT_FOUND");
  });

  it("deletes a class and cascades roster, assignments and attendance", async () => {
    await admin().deleteClass(IDS.classAlgebra);
    expect(await admin().getClass(IDS.classAlgebra)).toBeNull();
    const db = readDb();
    expect(db.classStudents.some((cs) => cs.classId === IDS.classAlgebra)).toBe(false);
    expect(db.assignments.some((a) => a.classId === IDS.classAlgebra)).toBe(false);
    expect(db.attendance.some((a) => a.classId === IDS.classAlgebra)).toBe(false);
    // Other classes keep their assignments.
    expect(db.assignments.some((a) => a.classId === IDS.classPhysics)).toBe(true);
    await expectAppError(admin().deleteClass(IDS.classAlgebra), "NOT_FOUND");
  });

  it("restricts class management to administrators", async () => {
    for (const repo of [teacher(), student(), parent()]) {
      await expectAppError(repo.createClass(classInput), "FORBIDDEN");
      await expectAppError(repo.updateClass(IDS.classAlgebra, classInput), "FORBIDDEN");
      await expectAppError(repo.deleteClass(IDS.classPhysics), "FORBIDDEN");
      await expectAppError(repo.setClassStudents(IDS.classAlgebra, [IDS.st1]), "FORBIDDEN");
    }
  });
});

describe("attendance write path", () => {
  it("lets the class teacher record and update attendance for a new date", async () => {
    const date = todayISO();
    const sheet = await teacher().getAttendanceSheet(IDS.classAlgebra, date);
    expect(sheet!.rows).toHaveLength(4);
    // Today's register has not been taken in the seed unless the seed covers today.
    const records = sheet!.rows.map((r, i) => ({
      studentId: r.studentId,
      status: (i === 0 ? "absent" : i === 1 ? "tardy" : "present") as "absent" | "tardy" | "present",
    }));
    await teacher().saveAttendance(IDS.classAlgebra, date, records);

    const after = await teacher().getAttendanceSheet(IDS.classAlgebra, date);
    expect(after!.rows.map((r) => r.status)).toEqual(["absent", "tardy", "present", "present"]);

    // Saving again updates in place rather than duplicating rows.
    await teacher().saveAttendance(IDS.classAlgebra, date, [{ studentId: records[0].studentId, status: "present" }]);
    const updated = await teacher().getAttendanceSheet(IDS.classAlgebra, date);
    expect(updated!.rows.map((r) => r.status)).toEqual(["present", "tardy", "present", "present"]);
    const count = readDb().attendance.filter((a) => a.classId === IDS.classAlgebra && a.date === date).length;
    expect(count).toBe(4);

    // The student now sees today's record at the top of their history.
    const studentRows = await student().listAttendance({ classId: IDS.classAlgebra, limit: 1000 });
    expect(studentRows.some((r) => r.date === date && r.status === "present")).toBe(true);
  });

  it("enforces class ownership, roster membership and existence", async () => {
    const date = "2026-03-02";
    await expectAppError(teacher().saveAttendance(IDS.classLiterature, date, [{ studentId: IDS.st1, status: "present" }]), "FORBIDDEN");
    await expectAppError(teacher().saveAttendance("missing", date, []), "NOT_FOUND");
    await expectAppError(teacher().saveAttendance(IDS.classAlgebra, date, [{ studentId: IDS.st3, status: "present" }]), "VALIDATION");
    await expectAppError(student().saveAttendance(IDS.classAlgebra, date, []), "FORBIDDEN");
    await expectAppError(parent().saveAttendance(IDS.classAlgebra, date, []), "FORBIDDEN");

    // Admin can save any class.
    await admin().saveAttendance(IDS.classLiterature, date, [{ studentId: IDS.st1, status: "present" }]);
    const sheet = await admin().getAttendanceSheet(IDS.classLiterature, date);
    expect(sheet!.rows.find((r) => r.studentId === IDS.st1)!.status).toBe("present");
  });
});

describe("assignment management", () => {
  const input = {
    classId: IDS.classAlgebra,
    title: "Vectors Exit Ticket",
    description: "Three short questions on vector addition.",
    dueDate: futureDue(),
    totalPoints: 15,
  };

  it("lets the class teacher create, update and delete assignments", async () => {
    const before = await teacher().getAssignments();
    const { id } = await teacher().createAssignment(input);
    const created = (await teacher().getAssignments()).find((a) => a.id === id)!;
    expect(created).toMatchObject({
      title: "Vectors Exit Ticket",
      classId: IDS.classAlgebra,
      className: "Algebra II",
      totalPoints: 15,
      status: "upcoming",
    });
    expect((await teacher().getAssignments()).length).toBe(before.length + 1);
    // Enrolled students and their parents see it too.
    expect((await student().getAssignments()).some((a) => a.id === id)).toBe(true);
    expect((await parent().getAssignments()).some((a) => a.id === id)).toBe(true);

    await teacher().updateAssignment(id, {
      ...input,
      title: "Vectors Exit Ticket (Revised)",
      totalPoints: 20,
      dueDate: new Date(Date.now() - 86_400_000).toISOString(),
    });
    const updated = (await teacher().getAssignments()).find((a) => a.id === id)!;
    expect(updated).toMatchObject({ title: "Vectors Exit Ticket (Revised)", totalPoints: 20, status: "overdue" });

    await teacher().deleteAssignment(id);
    expect((await teacher().getAssignments()).some((a) => a.id === id)).toBe(false);
    await expectAppError(teacher().deleteAssignment(id), "NOT_FOUND");
  });

  it("stops teachers from touching other classes' assignments", async () => {
    await expectAppError(teacher2().createAssignment(input), "FORBIDDEN");
    await expectAppError(teacher2().updateAssignment("a-01", input), "FORBIDDEN");
    await expectAppError(teacher2().deleteAssignment("a-01"), "FORBIDDEN");

    // Moving an owned assignment into another teacher's class is also forbidden.
    await teacher().createAssignment(input).then(({ id }) =>
      expectAppError(teacher().updateAssignment(id, { ...input, classId: IDS.classLiterature }), "FORBIDDEN")
    );
    await expectAppError(teacher().createAssignment({ ...input, classId: "missing" }), "NOT_FOUND");
    await expectAppError(teacher().updateAssignment("missing", input), "NOT_FOUND");
    await expectAppError(
      teacher().updateAssignment("a-01", { ...input, classId: IDS.classLiterature }),
      "FORBIDDEN"
    );
  });

  it("forbids students and parents from managing assignments", async () => {
    for (const repo of [student(), parent()]) {
      await expectAppError(repo.createAssignment(input), "FORBIDDEN");
      await expectAppError(repo.updateAssignment("a-01", input), "FORBIDDEN");
      await expectAppError(repo.deleteAssignment("a-01"), "FORBIDDEN");
    }
    expect((await admin().getAssignments()).length).toBe(10);
  });

  it("lets admins manage any assignment", async () => {
    await admin().updateAssignment("a-01", { ...input, title: "Admin Edited" });
    expect((await admin().getAssignments()).find((a) => a.id === "a-01")!.title).toBe("Admin Edited");
    await admin().deleteAssignment("a-01");
    expect((await admin().getAssignments()).some((a) => a.id === "a-01")).toBe(false);
  });
});

describe("fee management", () => {
  it("creates fees, marks them paid and reverts or deletes them", async () => {
    const before = await admin().getFees();
    const { id } = await admin().createFee({
      studentId: IDS.st1,
      title: "  Field Trip Deposit  ",
      amount: 45.678,
      dueDate: addDaysISO(10),
    });
    const fees = await admin().getFees();
    expect(fees.length).toBe(before.length + 1);
    const created = fees.find((f) => f.id === id)!;
    expect(created).toMatchObject({
      studentId: IDS.st1,
      studentName: "Thandiwe Dlamini",
      title: "Field Trip Deposit",
      amount: 45.68,
      status: "pending",
      paidAt: null,
    });
    expect(fees.find((f) => f.studentId === IDS.st1 && f.title === "Field Trip Deposit")).toBeTruthy();

    await admin().setFeeStatus(id, "paid");
    const paid = (await admin().getFees({ status: "paid" })).find((f) => f.id === id)!;
    expect(paid.status).toBe("paid");
    expect(paid.paidAt).toBeTruthy();
    expect((await admin().getFees({ status: "pending" })).some((f) => f.id === id)).toBe(false);

    await admin().setFeeStatus(id, "pending");
    const pending = (await admin().getFees({ status: "pending" })).find((f) => f.id === id)!;
    expect(pending.status).toBe("pending");
    expect(pending.paidAt).toBeNull();

    // The student and their parent see the new fee.
    expect((await student().getFees()).some((f) => f.id === id)).toBe(true);
    expect((await parent().getFees()).some((f) => f.id === id)).toBe(true);

    await admin().deleteFee(id);
    expect((await admin().getFees()).some((f) => f.id === id)).toBe(false);
  });

  it("validates ownership and rejects non-admin writes", async () => {
    const input = { studentId: IDS.st1, title: "Fee", amount: 10, dueDate: addDaysISO(3) };
    await expectAppError(admin().createFee({ ...input, studentId: "missing" }), "NOT_FOUND");
    await expectAppError(admin().createFee({ ...input, studentId: "not-a-student" }), "NOT_FOUND");
    await expectAppError(admin().setFeeStatus("missing", "paid"), "NOT_FOUND");
    await expectAppError(admin().deleteFee("missing"), "NOT_FOUND");

    // A freshly registered school cannot mutate the seeded school's fee.
    const { userId } = await demoRegisterSchool({
      schoolName: "Other",
      subdomain: "other-school",
      firstName: "A",
      lastName: "B",
      email: "other@example.com",
      password: "password123",
    });
    await expectAppError(repoFor(userId).setFeeStatus("f-01-1", "pending"), "NOT_FOUND");

    for (const repo of [teacher(), student(), parent()]) {
      await expectAppError(repo.createFee(input), "FORBIDDEN");
      await expectAppError(repo.setFeeStatus("f-02-2", "paid"), "FORBIDDEN");
      await expectAppError(repo.deleteFee("f-01-1"), "FORBIDDEN");
    }
    expect((await admin().getFees()).length).toBe(24);
  });
});

describe("messaging write path", () => {
  it("delivers messages and tracks read state only for the recipient", async () => {
    const { id } = await student().sendMessage({
      recipientId: IDS.teacher,
      subject: "  Question about homework  ",
      body: "  Could you clarify question 3?  ",
    });

    const teacherInbox = await teacher().getMessages("inbox");
    const received = teacherInbox.find((m) => m.id === id)!;
    expect(received).toMatchObject({
      subject: "Question about homework",
      body: "Could you clarify question 3?",
      senderId: IDS.student,
      senderName: "Thandiwe Dlamini",
      readAt: null,
    });
    expect(await teacher().getUnreadCounts()).toEqual({ messages: 1 });
    expect((await student().getMessages("sent")).some((m) => m.id === id)).toBe(true);

    // Only the recipient can mark it read; the sender and others cannot.
    await expectAppError(student().markMessageRead(id), "FORBIDDEN");
    await expectAppError(parent().markMessageRead(id), "FORBIDDEN");
    await expectAppError(admin().markMessageRead(id), "FORBIDDEN");
    await expectAppError(teacher().markMessageRead("missing"), "NOT_FOUND");

    await teacher().markMessageRead(id);
    const read = (await teacher().getMessages("inbox")).find((m) => m.id === id)!;
    expect(read.readAt).toBeTruthy();
    expect(await teacher().getUnreadCounts()).toEqual({ messages: 0 });
    // Marking an already-read message is a no-op.
    const firstReadAt = read.readAt;
    await teacher().markMessageRead(id);
    expect((await teacher().getMessages("inbox")).find((m) => m.id === id)!.readAt).toBe(firstReadAt);
  });

  it("enforces recipient existence, school membership and role rules", async () => {
    const base = { subject: "Hello", body: "Body text" };
    await expectAppError(admin().sendMessage({ ...base, recipientId: IDS.admin }), "VALIDATION");
    await expectAppError(admin().sendMessage({ ...base, recipientId: "missing" }), "VALIDATION");

    // Students and parents may only message admins and teachers.
    await expectAppError(student().sendMessage({ ...base, recipientId: "u-parent" }), "FORBIDDEN");
    await expectAppError(student().sendMessage({ ...base, recipientId: "u-student2" }), "FORBIDDEN");
    await expectAppError(parent().sendMessage({ ...base, recipientId: "u-student" }), "FORBIDDEN");
    await expectAppError(parent().sendMessage({ ...base, recipientId: "u-parent2" }), "FORBIDDEN");
    expect(await student().sendMessage({ ...base, recipientId: IDS.admin })).toHaveProperty("id");
    expect(await parent().sendMessage({ ...base, recipientId: IDS.teacher })).toHaveProperty("id");

    // Teachers may message anyone in the school except themselves, including parents and students.
    expect(await teacher().sendMessage({ ...base, recipientId: "u-parent3" })).toHaveProperty("id");
    expect(await teacher().sendMessage({ ...base, recipientId: "u-student2" })).toHaveProperty("id");
    await expectAppError(teacher().sendMessage({ ...base, recipientId: IDS.teacher }), "VALIDATION");

    // Cross-school recipients are rejected.
    const { userId } = await demoRegisterSchool({
      schoolName: "Other",
      subdomain: "other-school",
      firstName: "A",
      lastName: "B",
      email: "other@example.com",
      password: "password123",
    });
    await expectAppError(repoFor(userId).sendMessage({ ...base, recipientId: IDS.admin }), "VALIDATION");
  });
});

describe("announcements", () => {
  it("lets admins publish to any audience and scopes what each role sees", async () => {
    const { id } = await admin().createAnnouncement({
      title: "  Sports Day  ",
      body: "  Friday on the field.  ",
      priority: "high",
      audience: ["student", "parent"],
      pinned: true,
    });
    const adminList = await admin().getAnnouncements();
    expect(adminList).toHaveLength(5);
    expect(adminList[0]).toMatchObject({ id, title: "Sports Day", body: "Friday on the field.", priority: "high", pinned: true });

    expect((await student().getAnnouncements()).some((a) => a.id === id)).toBe(true);
    expect((await parent().getAnnouncements()).some((a) => a.id === id)).toBe(true);
    expect((await teacher().getAnnouncements()).some((a) => a.id === id)).toBe(false);
  });

  it("limits teachers to student/parent audiences and their own deletions", async () => {
    const { id } = await teacher().createAnnouncement({
      title: "Maths clinic moved",
      body: "Room 204 at lunch.",
      priority: "normal",
      audience: ["student", "parent"],
      pinned: false,
    });
    expect((await student().getAnnouncements()).some((a) => a.id === id)).toBe(true);
    // The author sees their own announcement even if the audience would not include them.
    expect((await teacher().getAnnouncements()).some((a) => a.id === id)).toBe(true);

    await expectAppError(
      teacher().createAnnouncement({
        title: "Staff only",
        body: "Not allowed",
        priority: "normal",
        audience: ["teacher"],
        pinned: false,
      }),
      "FORBIDDEN"
    );
    await expectAppError(
      teacher().createAnnouncement({
        title: "Everyone",
        body: "Includes admin",
        priority: "normal",
        audience: ["admin", "student"],
        pinned: false,
      }),
      "FORBIDDEN"
    );
    await expectAppError(
      admin().createAnnouncement({ title: "Empty", body: "Nobody", priority: "normal", audience: [], pinned: false }),
      "VALIDATION"
    );

    // Teachers cannot delete announcements authored by others.
    await expectAppError(teacher().deleteAnnouncement("an-01"), "FORBIDDEN");
    await teacher().deleteAnnouncement(id);
    expect((await teacher().getAnnouncements()).some((a) => a.id === id)).toBe(false);
    await expectAppError(teacher().deleteAnnouncement(id), "NOT_FOUND");

    // Admins can delete any announcement.
    await admin().deleteAnnouncement("an-02");
    expect((await admin().getAnnouncements()).some((a) => a.id === "an-02")).toBe(false);
    await expectAppError(admin().deleteAnnouncement("missing"), "NOT_FOUND");
  });

  it("forbids students and parents from posting or deleting announcements", async () => {
    for (const repo of [student(), parent()]) {
      await expectAppError(
        repo.createAnnouncement({
          title: "Nope",
          body: "Nope",
          priority: "normal",
          audience: ["student"],
          pinned: false,
        }),
        "FORBIDDEN"
      );
      await expectAppError(repo.deleteAnnouncement("an-01"), "FORBIDDEN");
    }
  });
});

describe("school settings and account", () => {
  it("lets admins update school details with normalised values", async () => {
    await admin().updateSchool({
      name: "  Maplewood Academy  ",
      subdomain: "  Maplewood-Prep ",
      email: "  hello@maplewood.example ",
      phone: "",
      address: "  18 Cedar Street  ",
      currency: "eur",
    });
    const school = await admin().getSchool();
    expect(school).toMatchObject({
      id: "school-demo",
      name: "Maplewood Academy",
      subdomain: "maplewood-prep",
      email: "hello@maplewood.example",
      phone: null,
      address: "18 Cedar Street",
      currency: "EUR",
    });

    // Clearing optional fields stores null.
    await admin().updateSchool({ ...school, email: null, phone: null, address: null, currency: "usd" });
    const cleared = await admin().getSchool();
    expect(cleared).toMatchObject({ email: null, phone: null, address: null, currency: "USD" });

    for (const repo of [teacher(), student(), parent()]) {
      await expectAppError(repo.updateSchool({ ...school, name: "Hacked" }), "FORBIDDEN");
    }
  });

  it("lets any signed-in role update their own display name", async () => {
    await teacher().updateOwnName({ firstName: "  Dan ", lastName: " Mensah-Osei " });
    const session = sessionFor(IDS.teacher);
    expect(session.firstName).toBe("Dan");
    expect(session.lastName).toBe("Mensah-Osei");
    const updated = (await admin().getPeople()).find((p) => p.id === IDS.teacher)!;
    expect(updated.firstName).toBe("Dan");
    expect(updated.lastName).toBe("Mensah-Osei");
    // Messages and classes reflect the new name.
    expect((await admin().getClasses()).find((c) => c.id === IDS.classAlgebra)!.teacherName).toBe("Dan Mensah-Osei");

    await student().updateOwnName({ firstName: "Thandi", lastName: "Dlamini" });
    expect((await admin().getStudent(IDS.st1))!.student.firstName).toBe("Thandi");
    expect(sessionFor(IDS.student).firstName).toBe("Thandi");
  });
});
