import type {
  AnnouncementPriority,
  AttendanceStatus,
  ClassScheduleSlot,
  FeeStatus,
  Role,
  School,
} from "../types";
import { DEMO_PASSWORD, ROLES } from "../types";
import { hashPassword } from "./passwords";

export interface ProfileRow {
  id: string;
  schoolId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
}

export interface StudentRow {
  id: string;
  schoolId: string;
  profileId: string;
  studentNumber: string;
  gradeLevel: string;
  dateOfBirth: string | null;
  address: string | null;
  createdAt: string;
}

export interface StudentParentRow {
  studentId: string;
  parentId: string;
  relationship: string | null;
}

export interface ClassRow {
  id: string;
  schoolId: string;
  name: string;
  subject: string;
  gradeLevel: string;
  room: string | null;
  schedule: ClassScheduleSlot[];
  teacherId: string | null;
  createdAt: string;
}

export interface ClassStudentRow {
  classId: string;
  studentId: string;
  enrolledAt: string;
}

export interface AssignmentRow {
  id: string;
  schoolId: string;
  classId: string;
  title: string;
  description: string;
  dueDate: string;
  totalPoints: number;
  createdBy: string | null;
  createdAt: string;
}

export interface AttendanceRow {
  id: string;
  schoolId: string;
  classId: string;
  studentId: string;
  date: string;
  status: AttendanceStatus;
  recordedBy: string | null;
  createdAt: string;
}

export interface FeeRow {
  id: string;
  schoolId: string;
  studentId: string;
  title: string;
  amount: number;
  dueDate: string;
  status: FeeStatus;
  paidAt: string | null;
  createdAt: string;
}

export interface MessageRow {
  id: string;
  schoolId: string;
  senderId: string;
  recipientId: string;
  subject: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface AnnouncementRow {
  id: string;
  schoolId: string;
  authorId: string | null;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  audience: Role[];
  pinned: boolean;
  createdAt: string;
}

export interface ActivityRow {
  id: string;
  schoolId: string;
  actorId: string | null;
  action: string;
  entity: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}

export interface DemoDb {
  version: number;
  schools: School[];
  profiles: ProfileRow[];
  students: StudentRow[];
  studentParents: StudentParentRow[];
  classes: ClassRow[];
  classStudents: ClassStudentRow[];
  assignments: AssignmentRow[];
  attendance: AttendanceRow[];
  fees: FeeRow[];
  messages: MessageRow[];
  announcements: AnnouncementRow[];
  activityLogs: ActivityRow[];
}

const DAY = 24 * 60 * 60 * 1000;

function iso(now: Date, offsetMs: number): string {
  return new Date(now.getTime() + offsetMs).toISOString();
}

function dateOnly(now: Date, offsetDays: number): string {
  return new Date(now.getTime() + offsetDays * DAY).toISOString().slice(0, 10);
}

function seededStatus(key: string): AttendanceStatus {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bucket = (hash >>> 0) % 100;
  if (bucket < 8) return "absent";
  if (bucket < 19) return "tardy";
  return "present";
}

function schoolDaysBack(now: Date, count: number): string[] {
  const days: string[] = [];
  const cursor = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  while (days.length < count) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) days.push(cursor.toISOString().slice(0, 10));
  }
  return days;
}

export const DEMO_SCHOOL_ID = "school-demo";

export function createSeedData(now: Date = new Date()): DemoDb {
  const createdAt = iso(now, -60 * DAY);
  const passwordHash = hashPassword(DEMO_PASSWORD, "edumanage-demo-salt-v1");

  const school: School = {
    id: DEMO_SCHOOL_ID,
    name: "Maplewood Academy",
    subdomain: "maplewood",
    email: "office@maplewood.example",
    phone: "+1 (555) 014-2200",
    address: "18 Cedar Street, Maplewood",
    currency: "USD",
    timezone: "UTC",
    createdAt,
  };

  const staff: Array<[string, string, string, string, Role]> = [
    ["u-admin", "admin@demo.com", "Amara", "Okafor", "admin"],
    ["u-teacher", "teacher@demo.com", "Daniel", "Mensah", "teacher"],
    ["u-teacher2", "teacher2@demo.com", "Sofia", "Alvarez", "teacher"],
    ["u-parent", "parent@demo.com", "Naledi", "Dlamini", "parent"],
    ["u-parent2", "parent2@demo.com", "James", "Whitfield", "parent"],
    ["u-parent3", "parent3@demo.com", "Rosa", "Rossi", "parent"],
    ["u-parent4", "parent4@demo.com", "Yusuf", "Bello", "parent"],
    ["u-parent5", "parent5@demo.com", "Anika", "Nair", "parent"],
    ["u-parent6", "parent6@demo.com", "Omar", "Al-Sayed", "parent"],
  ];

  const studentSeeds: Array<{
    studentId: string;
    userId: string;
    email: string;
    first: string;
    last: string;
    grade: string;
    dob: string;
  }> = [
    { studentId: "st-01", userId: "u-student", email: "student@demo.com", first: "Thandiwe", last: "Dlamini", grade: "Grade 10", dob: "2010-03-14" },
    { studentId: "st-02", userId: "u-student2", email: "student2@demo.com", first: "Liam", last: "Whitfield", grade: "Grade 10", dob: "2010-07-22" },
    { studentId: "st-03", userId: "u-student3", email: "student3@demo.com", first: "Aisha", last: "Bello", grade: "Grade 9", dob: "2011-01-09" },
    { studentId: "st-04", userId: "u-student4", email: "student4@demo.com", first: "Noah", last: "Kim", grade: "Grade 9", dob: "2011-05-30" },
    { studentId: "st-05", userId: "u-student5", email: "student5@demo.com", first: "Mateo", last: "Rossi", grade: "Grade 10", dob: "2010-11-02" },
    { studentId: "st-06", userId: "u-student6", email: "student6@demo.com", first: "Zanele", last: "Ndlovu", grade: "Grade 10", dob: "2010-09-18" },
    { studentId: "st-07", userId: "u-student7", email: "student7@demo.com", first: "Priya", last: "Nair", grade: "Grade 11", dob: "2009-12-05" },
    { studentId: "st-08", userId: "u-student8", email: "student8@demo.com", first: "Fatima", last: "Al-Sayed", grade: "Grade 11", dob: "2009-06-27" },
  ];

  const profiles: ProfileRow[] = [
    ...staff.map(([id, email, firstName, lastName, role], index) => ({
      id,
      schoolId: school.id,
      email,
      firstName,
      lastName,
      role,
      passwordHash,
      createdAt: iso(now, (-60 + index) * DAY),
    })),
    ...studentSeeds.map((s, index) => ({
      id: s.userId,
      schoolId: school.id,
      email: s.email,
      firstName: s.first,
      lastName: s.last,
      role: "student" as Role,
      passwordHash,
      createdAt: iso(now, (-55 + index) * DAY),
    })),
  ];

  const students: StudentRow[] = studentSeeds.map((s, index) => ({
    id: s.studentId,
    schoolId: school.id,
    profileId: s.userId,
    studentNumber: `MW-2026-${String(index + 1).padStart(3, "0")}`,
    gradeLevel: s.grade,
    dateOfBirth: s.dob,
    address: index < 2 ? "18 Cedar Street, Maplewood" : null,
    createdAt: iso(now, (-55 + index) * DAY),
  }));

  const studentParents: StudentParentRow[] = [
    { studentId: "st-01", parentId: "u-parent", relationship: "Mother" },
    { studentId: "st-02", parentId: "u-parent2", relationship: "Father" },
    { studentId: "st-05", parentId: "u-parent3", relationship: "Mother" },
    { studentId: "st-03", parentId: "u-parent4", relationship: "Father" },
    { studentId: "st-07", parentId: "u-parent5", relationship: "Mother" },
    { studentId: "st-08", parentId: "u-parent6", relationship: "Father" },
  ];

  const classes: ClassRow[] = [
    {
      id: "c-01",
      schoolId: school.id,
      name: "Algebra II",
      subject: "Mathematics",
      gradeLevel: "Grade 10",
      room: "Room 204",
      schedule: [
        { day: "Mon", start: "09:00", end: "10:00" },
        { day: "Wed", start: "09:00", end: "10:00" },
        { day: "Fri", start: "09:00", end: "10:00" },
      ],
      teacherId: "u-teacher",
      createdAt: iso(now, -50 * DAY),
    },
    {
      id: "c-02",
      schoolId: school.id,
      name: "Physics Foundations",
      subject: "Science",
      gradeLevel: "Grade 10",
      room: "Lab 2",
      schedule: [
        { day: "Tue", start: "10:15", end: "11:30" },
        { day: "Thu", start: "10:15", end: "11:30" },
      ],
      teacherId: "u-teacher",
      createdAt: iso(now, -50 * DAY),
    },
    {
      id: "c-03",
      schoolId: school.id,
      name: "Literature & Composition",
      subject: "English",
      gradeLevel: "Grade 10",
      room: "Room 112",
      schedule: [
        { day: "Mon", start: "11:00", end: "12:15" },
        { day: "Wed", start: "11:00", end: "12:15" },
      ],
      teacherId: "u-teacher2",
      createdAt: iso(now, -50 * DAY),
    },
    {
      id: "c-04",
      schoolId: school.id,
      name: "World History",
      subject: "Humanities",
      gradeLevel: "Grade 10",
      room: "Room 108",
      schedule: [
        { day: "Tue", start: "13:00", end: "14:15" },
        { day: "Thu", start: "13:00", end: "14:15" },
      ],
      teacherId: "u-teacher2",
      createdAt: iso(now, -50 * DAY),
    },
    {
      id: "c-05",
      schoolId: school.id,
      name: "Pre-Algebra",
      subject: "Mathematics",
      gradeLevel: "Grade 9",
      room: "Room 204",
      schedule: [
        { day: "Mon", start: "08:00", end: "09:00" },
        { day: "Wed", start: "08:00", end: "09:00" },
        { day: "Fri", start: "08:00", end: "09:00" },
      ],
      teacherId: "u-teacher",
      createdAt: iso(now, -50 * DAY),
    },
    {
      id: "c-06",
      schoolId: school.id,
      name: "Creative Writing",
      subject: "English",
      gradeLevel: "Grade 11",
      room: "Room 112",
      schedule: [{ day: "Fri", start: "10:15", end: "12:00" }],
      teacherId: "u-teacher2",
      createdAt: iso(now, -45 * DAY),
    },
  ];

  const grade10 = ["st-01", "st-02", "st-05", "st-06"];
  const grade9 = ["st-03", "st-04"];
  const grade11 = ["st-07", "st-08"];
  const enrolmentMap: Record<string, string[]> = {
    "c-01": grade10,
    "c-02": grade10,
    "c-03": grade10,
    "c-04": grade10,
    "c-05": grade9,
    "c-06": grade11,
  };
  const classStudents: ClassStudentRow[] = [];
  for (const [classId, studentIds] of Object.entries(enrolmentMap)) {
    for (const studentId of studentIds) {
      classStudents.push({ classId, studentId, enrolledAt: iso(now, -45 * DAY) });
    }
  }

  const assignmentSeeds: Array<[string, string, string, string, number, number, string]> = [
    ["a-01", "c-01", "Quadratic Functions Problem Set", "Complete exercises 4.2–4.5 in the workbook. Show your working for each graph.", 3, 50, "u-teacher"],
    ["a-02", "c-01", "Unit 2 Quiz Corrections", "Rework every question you missed on the Unit 2 quiz and write a short reflection.", -3, 20, "u-teacher"],
    ["a-03", "c-02", "Newton's Laws Lab Report", "Write up the trolley experiment: aim, method, results table and a conclusion linking to Newton's second law.", 5, 100, "u-teacher"],
    ["a-04", "c-03", "Comparative Essay — First Draft", "Draft a 900-word comparison of two texts studied this term. Bring a printed copy to workshop.", 7, 80, "u-teacher2"],
    ["a-05", "c-04", "Primary Source Analysis", "Analyse the 1919 treaty excerpt in 500 words: origin, purpose, value and limitation.", -2, 40, "u-teacher2"],
    ["a-06", "c-05", "Fraction Operations Worksheet", "Complete sections A and B on adding and subtracting fractions with unlike denominators.", 2, 25, "u-teacher"],
    ["a-07", "c-05", "Patterns & Sequences Mini-Project", "Find a real-world pattern, represent it as a sequence and explain the rule in a one-page poster.", 9, 60, "u-teacher"],
    ["a-08", "c-06", "Short Story Workshop Draft", "Bring a 1,200-word short story with a strong opening and a clear turning point for peer review.", 6, 100, "u-teacher2"],
    ["a-09", "c-02", "Motion Graphing Lab", "Plot the distance–time data from the hallway experiment and annotate two gradients.", -6, 50, "u-teacher"],
    ["a-10", "c-03", "Poetry Close Reading", "Choose one poem from the anthology and write a close reading focusing on imagery and tone.", 12, 30, "u-teacher2"],
  ];
  const assignments: AssignmentRow[] = assignmentSeeds.map(
    ([id, classId, title, description, days, totalPoints, createdBy], index) => ({
      id,
      schoolId: school.id,
      classId,
      title,
      description,
      dueDate: iso(now, days * DAY),
      totalPoints,
      createdBy,
      createdAt: iso(now, (-14 + index) * DAY),
    })
  );

  const days = schoolDaysBack(now, 12);
  const attendance: AttendanceRow[] = [];
  for (const cls of classes) {
    const roster = enrolmentMap[cls.id] ?? [];
    for (const date of days) {
      for (const studentId of roster) {
        attendance.push({
          id: `att-${cls.id}-${date}-${studentId}`,
          schoolId: school.id,
          classId: cls.id,
          studentId,
          date,
          status: seededStatus(`${cls.id}|${date}|${studentId}`),
          recordedBy: cls.teacherId,
          createdAt: `${date}T12:00:00.000Z`,
        });
      }
    }
  }

  const fees: FeeRow[] = [];
  students.forEach((student, index) => {
    const prefix = `f-${String(index + 1).padStart(2, "0")}`;
    fees.push(
      {
        id: `${prefix}-1`,
        schoolId: school.id,
        studentId: student.id,
        title: "Term 1 Tuition",
        amount: 1200,
        dueDate: dateOnly(now, -35),
        status: "paid",
        paidAt: iso(now, -38 * DAY),
        createdAt: iso(now, -50 * DAY),
      },
      {
        id: `${prefix}-2`,
        schoolId: school.id,
        studentId: student.id,
        title: "Term 2 Tuition",
        amount: 1200,
        dueDate: dateOnly(now, index < 3 ? -4 : 12),
        status: "pending",
        paidAt: null,
        createdAt: iso(now, -20 * DAY),
      },
      {
        id: `${prefix}-3`,
        schoolId: school.id,
        studentId: student.id,
        title: "Lab & Activities Fee",
        amount: 150,
        dueDate: dateOnly(now, 20),
        status: "pending",
        paidAt: null,
        createdAt: iso(now, -20 * DAY),
      }
    );
  });

  const messages: MessageRow[] = [
    {
      id: "m-01",
      schoolId: school.id,
      senderId: "u-parent",
      recipientId: "u-teacher",
      subject: "Question about Thandiwe's math progress",
      body: "Hi Mr. Mensah,\n\nI noticed Thandiwe found the last quadratics quiz challenging. Is there anything she should focus on at home before the problem set is due?\n\nThank you,\nNaledi",
      readAt: iso(now, -1.5 * DAY),
      createdAt: iso(now, -2 * DAY),
    },
    {
      id: "m-02",
      schoolId: school.id,
      senderId: "u-teacher",
      recipientId: "u-parent",
      subject: "Re: Question about Thandiwe's math progress",
      body: "Hi Naledi,\n\nThanks for reaching out. Thandiwe's understanding of factoring is solid — the quiz slipped mostly on graphing signs. The problem set due this week targets exactly that. Fifteen minutes of practice a night will help.\n\nBest,\nDaniel Mensah",
      readAt: null,
      createdAt: iso(now, -1 * DAY),
    },
    {
      id: "m-03",
      schoolId: school.id,
      senderId: "u-admin",
      recipientId: "u-teacher",
      subject: "Term 2 department check-in",
      body: "Hello Daniel,\n\nCould you send a short update on the Grade 10 maths scheme of work before Friday? I'd like to include it in the board summary.\n\nAmara",
      readAt: iso(now, -2.8 * DAY),
      createdAt: iso(now, -3 * DAY),
    },
    {
      id: "m-04",
      schoolId: school.id,
      senderId: "u-teacher",
      recipientId: "u-admin",
      subject: "Lab supplies request for Physics",
      body: "Hi Amara,\n\nWe are running low on dynamics trolleys and timers before the Newton's laws practical. Could we order two replacement sets?\n\nDaniel",
      readAt: null,
      createdAt: iso(now, -0.5 * DAY),
    },
    {
      id: "m-05",
      schoolId: school.id,
      senderId: "u-parent2",
      recipientId: "u-admin",
      subject: "Update to Liam's contact details",
      body: "Good afternoon,\n\nWe have moved house. Our new address is 42 Willow Lane, Maplewood. Please update Liam's record when you have a moment.\n\nJames Whitfield",
      readAt: null,
      createdAt: iso(now, -0.2 * DAY),
    },
    {
      id: "m-06",
      schoolId: school.id,
      senderId: "u-teacher2",
      recipientId: "u-student",
      subject: "Great work on your essay draft",
      body: "Thandiwe — your opening paragraph in the comparative essay draft is excellent. Keep that clarity in the next section.\n\nMs. Alvarez",
      readAt: null,
      createdAt: iso(now, -0.35 * DAY),
    },
    {
      id: "m-07",
      schoolId: school.id,
      senderId: "u-student",
      recipientId: "u-teacher",
      subject: "Extra help with quadratics",
      body: "Hi Mr. Mensah,\n\nCould I come to the Wednesday lunchtime clinic to go over graphing quadratics before the problem set is due?\n\nThandiwe",
      readAt: iso(now, -0.6 * DAY),
      createdAt: iso(now, -0.7 * DAY),
    },
    {
      id: "m-08",
      schoolId: school.id,
      senderId: "u-admin",
      recipientId: "u-parent",
      subject: "Term 2 fee schedule",
      body: "Dear parents,\n\nTerm 2 tuition statements are now available on your parent portal. The payment window closes in two weeks.\n\nMaplewood Academy Office",
      readAt: iso(now, -3.8 * DAY),
      createdAt: iso(now, -4 * DAY),
    },
  ];

  const announcements: AnnouncementRow[] = [
    {
      id: "an-01",
      schoolId: school.id,
      authorId: "u-admin",
      title: "Welcome back — Term 2 key dates",
      body: "Term 2 begins on Monday. Parent–teacher conferences are in week four, and the mid-term break starts at the end of week six. Please check the calendar on your portal for class-specific deadlines.",
      priority: "normal",
      audience: [...ROLES],
      pinned: true,
      createdAt: iso(now, -7 * DAY),
    },
    {
      id: "an-02",
      schoolId: school.id,
      authorId: "u-admin",
      title: "Science Fair registration is open",
      body: "Students in Grades 9–11 can now register a project for this year's Maplewood Science Fair. Projects can be individual or in pairs. Talk to your science teacher before the end of next week.",
      priority: "high",
      audience: ["student", "parent"],
      pinned: false,
      createdAt: iso(now, -3 * DAY),
    },
    {
      id: "an-03",
      schoolId: school.id,
      authorId: "u-teacher2",
      title: "Staff meeting — Friday 15:00",
      body: "Short staff meeting in the library on Friday afternoon to review Term 2 assessments and moderation plans.",
      priority: "normal",
      audience: ["admin", "teacher"],
      pinned: false,
      createdAt: iso(now, -2 * DAY),
    },
    {
      id: "an-04",
      schoolId: school.id,
      authorId: "u-admin",
      title: "Term 2 fee reminders",
      body: "A reminder that Term 2 tuition balances are due this month. Statements can be viewed under Fees in the parent portal. Please contact the school office if you need a payment plan.",
      priority: "normal",
      audience: ["parent"],
      pinned: false,
      createdAt: iso(now, -1 * DAY),
    },
  ];

  const activityLogs: ActivityRow[] = [
    {
      id: "al-01",
      schoolId: school.id,
      actorId: "u-admin",
      action: "announcement.created",
      entity: "announcement",
      entityId: "an-01",
      summary: "Posted announcement “Welcome back — Term 2 key dates”",
      createdAt: iso(now, -7 * DAY),
    },
    {
      id: "al-02",
      schoolId: school.id,
      actorId: "u-admin",
      action: "student.created",
      entity: "student",
      entityId: "st-08",
      summary: "Added Fatima Al-Sayed (Grade 11)",
      createdAt: iso(now, -6 * DAY),
    },
    {
      id: "al-03",
      schoolId: school.id,
      actorId: "u-teacher2",
      action: "assignment.created",
      entity: "assignment",
      entityId: "a-08",
      summary: "Created “Short Story Workshop Draft” for Creative Writing",
      createdAt: iso(now, -5 * DAY),
    },
    {
      id: "al-04",
      schoolId: school.id,
      actorId: "u-teacher",
      action: "attendance.saved",
      entity: "attendance",
      entityId: "c-01",
      summary: "Recorded attendance for Algebra II",
      createdAt: iso(now, -1 * DAY),
    },
    {
      id: "al-05",
      schoolId: school.id,
      actorId: "u-admin",
      action: "fee.created",
      entity: "fee",
      entityId: "f-01-3",
      summary: "Assigned Lab & Activities Fee to the Grade 10 cohort",
      createdAt: iso(now, -20 * DAY),
    },
    {
      id: "al-06",
      schoolId: school.id,
      actorId: "u-admin",
      action: "message.sent",
      entity: "message",
      entityId: "m-08",
      summary: "Sent Term 2 fee schedule to parents",
      createdAt: iso(now, -4 * DAY),
    },
  ];

  return {
    version: 1,
    schools: [school],
    profiles,
    students,
    studentParents,
    classes,
    classStudents,
    assignments,
    attendance,
    fees,
    messages,
    announcements,
    activityLogs,
  };
}
