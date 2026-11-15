import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { AdvisorOverview } from "../../_lib/dto";
import { sortClassGroups } from "../../_lib/programs";
import { getDb, schema } from "../db";

const { classAdvisors, users, attendanceRecords, attendanceSessions, courses } =
  schema;

/**
 * Зөвлөх багшийн ангиуд, тэдгээрийн оюутнууд ба бүх хичээлийн ирцийн бичлэг.
 * Зөвлөх анги байхгүй бол null.
 */
export async function getAdvisorOverview(
  teacherId: string,
): Promise<AdvisorOverview | null> {
  const db = getDb();
  const groups = sortClassGroups(
    (
      await db
        .select({ classGroup: classAdvisors.classGroup })
        .from(classAdvisors)
        .where(eq(classAdvisors.teacherId, teacherId))
    ).map((row) => row.classGroup),
  );
  if (!groups.length) return null;

  const students = await db
    .select({
      id: users.id,
      name: users.fullName,
      code: users.studentCode,
      classGroup: users.classGroup,
    })
    .from(users)
    .where(and(eq(users.role, "student"), inArray(users.classGroup, groups)))
    .orderBy(asc(users.fullName));

  const records = students.length
    ? await db
        .select({
          studentId: attendanceRecords.studentId,
          status: attendanceRecords.status,
          courseCode: courses.code,
          courseTitle: courses.title,
          period: attendanceSessions.period,
          date: sql<string>`to_char(${attendanceSessions.openedAt} at time zone 'Asia/Ulaanbaatar', 'YYYY-MM-DD')`,
        })
        .from(attendanceRecords)
        .innerJoin(
          attendanceSessions,
          eq(attendanceSessions.id, attendanceRecords.sessionId),
        )
        .innerJoin(courses, eq(courses.id, attendanceSessions.courseId))
        .where(
          inArray(
            attendanceRecords.studentId,
            students.map((student) => student.id),
          ),
        )
        .orderBy(asc(attendanceSessions.openedAt))
    : [];

  return {
    groups: groups.map((group) => ({
      group,
      students: students
        .filter((student) => student.classGroup === group)
        .map(({ id, name, code }) => ({ id, name, code: code ?? "" })),
    })),
    records: records.map((record) => ({
      ...record,
      period: record.period ?? null,
    })),
  };
}
