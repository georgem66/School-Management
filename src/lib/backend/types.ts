export const ROLES = ["admin", "teacher", "student", "parent"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrator",
  teacher: "Teacher",
  student: "Student",
  parent: "Parent / Guardian",
};

export const STAFF_ROLES: Role[] = ["admin", "teacher"];
export const BILLING_ROLES: Role[] = ["admin", "student", "parent"];

export const DEMO_PASSWORD = "demo1234";

export const DEMO_ACCOUNTS: {
  role: Role;
  email: string;
  name: string;
  blurb: string;
}[] = [
  {
    role: "admin",
    email: "admin@demo.com",
    name: "Amara Okafor",
    blurb: "Runs Maplewood Academy — people, classes, fees and reports",
  },
  {
    role: "teacher",
    email: "teacher@demo.com",
    name: "Daniel Mensah",
    blurb: "Teaches Algebra II, Physics Foundations and Pre-Algebra",
  },
  {
    role: "student",
    email: "student@demo.com",
    name: "Thandiwe Dlamini",
    blurb: "Grade 10 student — classes, assignments, attendance and fees",
  },
  {
    role: "parent",
    email: "parent@demo.com",
    name: "Naledi Dlamini",
    blurb: "Parent of Thandiwe — progress, fees and messages",
  },
];

export const GRADE_LEVELS = [
  "Kindergarten",
  "Grade 1",
  "Grade 2",
  "Grade 3",
  "Grade 4",
  "Grade 5",
  "Grade 6",
  "Grade 7",
  "Grade 8",
  "Grade 9",
  "Grade 10",
  "Grade 11",
  "Grade 12",
] as const;

export const SCHEDULE_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"] as const;
export type ScheduleDay = (typeof SCHEDULE_DAYS)[number];

export const CURRENCIES = [
  { code: "USD", label: "US Dollar (USD)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "GBP", label: "British Pound (GBP)" },
  { code: "ZAR", label: "South African Rand (ZAR)" },
  { code: "KES", label: "Kenyan Shilling (KES)" },
  { code: "NGN", label: "Nigerian Naira (NGN)" },
  { code: "GHS", label: "Ghanaian Cedi (GHS)" },
  { code: "CAD", label: "Canadian Dollar (CAD)" },
  { code: "AUD", label: "Australian Dollar (AUD)" },
  { code: "INR", label: "Indian Rupee (INR)" },
] as const;

export type AttendanceStatus = "present" | "absent" | "tardy";
export const ATTENDANCE_STATUSES: AttendanceStatus[] = ["present", "absent", "tardy"];

export type FeeStatus = "pending" | "paid";
export type FeeEffectiveStatus = "paid" | "pending" | "overdue";
export type AssignmentState = "upcoming" | "overdue";
export type AnnouncementPriority = "normal" | "high" | "urgent";
export type BackendMode = "demo" | "supabase";

export interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  schoolId: string;
  schoolName: string;
  schoolSubdomain: string;
  schoolCurrency: string;
  mode: BackendMode;
}

export interface School {
  id: string;
  name: string;
  subdomain: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  currency: string;
  timezone: string;
  createdAt: string;
}

export interface ProfileSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
}

export interface PersonView extends ProfileSummary {
  createdAt: string;
  linkedStudents: string[];
  classesTaught: string[];
}

export interface GuardianView {
  id: string;
  name: string;
  email: string;
  relationship: string | null;
}

export interface StudentView {
  id: string;
  profileId: string;
  firstName: string;
  lastName: string;
  email: string;
  studentNumber: string;
  gradeLevel: string;
  dateOfBirth: string | null;
  address: string | null;
  createdAt: string;
  guardians: GuardianView[];
  classCount: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface StudentOption {
  id: string;
  name: string;
  gradeLevel: string;
  email: string;
}

export interface ClassScheduleSlot {
  day: string;
  start: string;
  end: string;
}

export interface ClassView {
  id: string;
  name: string;
  subject: string;
  gradeLevel: string;
  room: string | null;
  schedule: ClassScheduleSlot[];
  teacherId: string | null;
  teacherName: string | null;
  studentCount: number;
  assignmentCount: number;
  createdAt: string;
}

export interface ClassDetail {
  class: ClassView;
  students: StudentOption[];
  assignments: AssignmentView[];
}

export interface AssignmentView {
  id: string;
  classId: string;
  className: string;
  title: string;
  description: string;
  dueDate: string;
  totalPoints: number;
  createdByName: string;
  createdAt: string;
  status: AssignmentState;
}

export interface FeeView {
  id: string;
  studentId: string;
  studentName: string;
  title: string;
  amount: number;
  dueDate: string;
  status: FeeEffectiveStatus;
  rawStatus: FeeStatus;
  paidAt: string | null;
  createdAt: string;
}

export interface AttendanceSheetRow {
  studentId: string;
  name: string;
  studentNumber: string;
  status: AttendanceStatus | null;
}

export interface AttendanceSheet {
  classId: string;
  className: string;
  date: string;
  rows: AttendanceSheetRow[];
}

export interface AttendanceRecordView {
  id: string;
  date: string;
  status: AttendanceStatus;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
}

export interface MessageView {
  id: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  senderRole: Role;
  recipientId: string;
  recipientName: string;
  recipientEmail: string;
  recipientRole: Role;
  subject: string;
  body: string;
  readAt: string | null;
  createdAt: string;
}

export interface Contact {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AnnouncementView {
  id: string;
  title: string;
  body: string;
  priority: AnnouncementPriority;
  audience: Role[];
  pinned: boolean;
  authorId: string | null;
  authorName: string;
  createdAt: string;
}

export interface ActivityView {
  id: string;
  actorName: string;
  action: string;
  entity: string;
  summary: string;
  createdAt: string;
}

export interface AttendanceTrendPoint {
  date: string;
  rate: number;
  attended: number;
  total: number;
}

export interface FeeSummary {
  total: number;
  collected: number;
  pending: number;
  overdue: number;
  counts: { paid: number; pending: number; overdue: number };
}

export interface DashboardStats {
  students: number;
  teachers: number;
  classes: number;
  attendanceRate: number;
  pendingFeesAmount: number;
  overdueFeesAmount: number;
  collectedFeesAmount: number;
  upcomingAssignments: number;
  overdueAssignments: number;
  unreadMessages: number;
}

export interface DashboardData {
  stats: DashboardStats;
  attendanceTrend: AttendanceTrendPoint[];
  upcomingAssignments: AssignmentView[];
  recentActivity: ActivityView[];
  feeSummary: FeeSummary;
}

export interface ReportData {
  totals: {
    students: number;
    teachers: number;
    parents: number;
    classes: number;
    attendanceRate: number;
  };
  studentsByGrade: { label: string; count: number }[];
  classesBySubject: { label: string; count: number }[];
  attendanceByClass: { className: string; rate: number; attended: number; total: number }[];
  feeSummary: FeeSummary;
  assignmentStats: { upcoming: number; overdue: number; total: number };
  attendanceTrend: AttendanceTrendPoint[];
}

export interface StudentDetail {
  student: StudentView;
  classes: { id: string; name: string; subject: string; teacherName: string | null }[];
  fees: FeeView[];
  attendance: {
    total: number;
    present: number;
    absent: number;
    tardy: number;
    rate: number;
    recent: AttendanceRecordView[];
  };
  assignments: AssignmentView[];
}

/* ── Inputs ─────────────────────────────────────────────────── */

export interface GuardianInput {
  existingParentId?: string;
  newParent?: { firstName: string; lastName: string; email: string };
  relationship: string | null;
}

export interface CreateStudentInput {
  firstName: string;
  lastName: string;
  email: string;
  studentNumber: string;
  gradeLevel: string;
  dateOfBirth: string | null;
  address: string | null;
  guardian: GuardianInput | null;
}

export interface CreateStudentResult {
  student: StudentView;
  tempPassword: string;
  guardianTempPassword?: string;
}

export interface UpdateStudentInput {
  firstName: string;
  lastName: string;
  studentNumber: string;
  gradeLevel: string;
  dateOfBirth: string | null;
  address: string | null;
}

export type StaffRole = "admin" | "teacher" | "parent";
export interface CreatePersonInput {
  firstName: string;
  lastName: string;
  email: string;
  role: StaffRole;
}

export interface ClassInput {
  name: string;
  subject: string;
  gradeLevel: string;
  teacherId: string | null;
  room: string | null;
  schedule: ClassScheduleSlot[];
}

export interface AssignmentInput {
  classId: string;
  title: string;
  description: string;
  dueDate: string; // ISO timestamp
  totalPoints: number;
}

export interface FeeInput {
  studentId: string;
  title: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
}

export interface MessageInput {
  recipientId: string;
  subject: string;
  body: string;
}

export interface AnnouncementInput {
  title: string;
  body: string;
  priority: AnnouncementPriority;
  audience: Role[];
  pinned: boolean;
}

export interface SchoolUpdateInput {
  name: string;
  subdomain: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  currency: string;
}

export interface StudentListParams {
  search?: string;
  grade?: string;
  page?: number;
  pageSize?: number;
}

export interface AttendanceFilterParams {
  classId?: string;
  from?: string;
  to?: string;
  limit?: number;
}

export interface EduRepo {
  /* Dashboard & reports */
  getDashboard(): Promise<DashboardData>;
  getReportData(): Promise<ReportData>;
  getUnreadCounts(): Promise<{ messages: number }>;

  /* Students */
  getStudents(params?: StudentListParams): Promise<Paginated<StudentView>>;
  getStudentOptions(): Promise<StudentOption[]>;
  getStudent(id: string): Promise<StudentDetail | null>;
  createStudent(input: CreateStudentInput): Promise<CreateStudentResult>;
  updateStudent(id: string, input: UpdateStudentInput): Promise<void>;
  deleteStudent(id: string): Promise<void>;
  attachGuardian(studentId: string, parentId: string, relationship: string | null): Promise<void>;
  detachGuardian(studentId: string, parentId: string): Promise<void>;

  /* People */
  getPeople(params?: { search?: string; role?: Role | "all" }): Promise<PersonView[]>;
  createPerson(input: CreatePersonInput): Promise<{ person: PersonView; tempPassword: string }>;
  deletePerson(id: string): Promise<void>;
  getContacts(): Promise<Contact[]>;

  /* Classes */
  getClasses(params?: { search?: string; grade?: string }): Promise<ClassView[]>;
  getClass(id: string): Promise<ClassDetail | null>;
  createClass(input: ClassInput): Promise<{ id: string }>;
  updateClass(id: string, input: ClassInput): Promise<void>;
  deleteClass(id: string): Promise<void>;
  setClassStudents(classId: string, studentIds: string[]): Promise<void>;

  /* Attendance */
  getAttendanceSheet(classId: string, date: string): Promise<AttendanceSheet | null>;
  saveAttendance(
    classId: string,
    date: string,
    records: { studentId: string; status: AttendanceStatus }[]
  ): Promise<void>;
  listAttendance(params?: AttendanceFilterParams): Promise<AttendanceRecordView[]>;

  /* Assignments */
  getAssignments(params?: {
    search?: string;
    status?: "all" | AssignmentState;
  }): Promise<AssignmentView[]>;
  createAssignment(input: AssignmentInput): Promise<{ id: string }>;
  updateAssignment(id: string, input: AssignmentInput): Promise<void>;
  deleteAssignment(id: string): Promise<void>;

  /* Fees */
  getFees(params?: {
    search?: string;
    status?: "all" | FeeEffectiveStatus;
  }): Promise<FeeView[]>;
  createFee(input: FeeInput): Promise<{ id: string }>;
  setFeeStatus(id: string, status: FeeStatus): Promise<void>;
  deleteFee(id: string): Promise<void>;

  /* Messages & announcements */
  getMessages(box: "inbox" | "sent"): Promise<MessageView[]>;
  sendMessage(input: MessageInput): Promise<{ id: string }>;
  markMessageRead(id: string): Promise<void>;
  getAnnouncements(): Promise<AnnouncementView[]>;
  createAnnouncement(input: AnnouncementInput): Promise<{ id: string }>;
  deleteAnnouncement(id: string): Promise<void>;

  /* School & account */
  getSchool(): Promise<School>;
  updateSchool(input: SchoolUpdateInput): Promise<void>;
  updateOwnName(input: { firstName: string; lastName: string }): Promise<void>;
}

export const MAX_PAGE_SIZE = 100;
