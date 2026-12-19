import { NextResponse, type NextRequest } from "next/server";
import { getRepo } from "@/lib/backend";
import { MAX_PAGE_SIZE } from "@/lib/backend/types";
import { getSession } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { formatDate, todayISO } from "@/lib/format";

export const dynamic = "force-dynamic";

const EXPORTS = new Set(["students", "fees", "attendance"]);

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function csvResponse(type: string, csv: string) {
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${type}-${todayISO()}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(_request: NextRequest, context: { params: Promise<{ type: string }> }) {
  const { type } = await context.params;
  if (!EXPORTS.has(type)) return jsonError("Unknown export type.", 404);

  const session = await getSession();
  if (!session) return jsonError("You need to sign in to continue.", 401);
  if (session.role !== "admin") {
    return jsonError("Only school administrators can export school data.", 403);
  }

  const repo = getRepo(session);

  if (type === "students") {
    const all: Awaited<ReturnType<typeof repo.getStudents>>["items"] = [];
    let page = 1;
    let totalPages = 1;
    do {
      const result = await repo.getStudents({ page, pageSize: MAX_PAGE_SIZE });
      all.push(...result.items);
      totalPages = result.totalPages;
      page += 1;
    } while (page <= totalPages && page <= 200);

    const csv = toCsv(
      [
        "Student Number",
        "First Name",
        "Last Name",
        "Email",
        "Grade Level",
        "Date of Birth",
        "Address",
        "Guardians",
        "Enrolled",
      ],
      all.map((s) => [
        s.studentNumber,
        s.firstName,
        s.lastName,
        s.email,
        s.gradeLevel,
        s.dateOfBirth ?? "",
        s.address ?? "",
        s.guardians.map((g) => `${g.name}${g.relationship ? ` (${g.relationship})` : ""} <${g.email}>`).join("; "),
        formatDate(s.createdAt),
      ])
    );
    return csvResponse("students", csv);
  }

  if (type === "fees") {
    const fees = await repo.getFees();
    const csv = toCsv(
      ["Student", "Fee", "Amount", "Currency", "Due Date", "Status", "Paid On", "Assigned On"],
      fees.map((f) => [
        f.studentName,
        f.title,
        f.amount.toFixed(2),
        session.schoolCurrency,
        f.dueDate,
        f.status,
        f.paidAt ? formatDate(f.paidAt) : "",
        formatDate(f.createdAt),
      ])
    );
    return csvResponse("fees", csv);
  }

  const records = await repo.listAttendance({ limit: 1000 });
  const csv = toCsv(
    ["Date", "Student", "Class", "Status"],
    records.map((r) => [r.date, r.studentName, r.className, r.status])
  );
  return csvResponse("attendance", csv);
}
