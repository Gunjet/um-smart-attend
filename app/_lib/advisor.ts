import type { AdvisorOverview } from "./dto";

type Status = AdvisorOverview["records"][number]["status"];
type Counts = { present: number; absent: number; excused: number };

export type AdvisorStudentSummary = Counts & {
  id: string;
  name: string;
  code: string;
  /** Ирсэн / (ирсэн + тасалсан + чөлөөтэй), бүртгэлгүй бол null. */
  rate: number | null;
  courses: (Counts & { code: string; title: string; rate: number | null })[];
  /** Тасалсан ба чөлөөтэй пар (сүүлийнх нь эхэндээ). */
  misses: {
    date: string;
    period: number | null;
    courseTitle: string;
    status: Exclude<Status, "present">;
  }[];
};

export type AdvisorSummary = {
  students: AdvisorStudentSummary[];
  courses: (Counts & {
    code: string;
    title: string;
    sessions: number;
    rate: number | null;
  })[];
  totals: Counts & { rate: number | null; atRisk: number };
};

/** Энэ хувиас доош ирцтэй оюутныг «анхаарах» гэж тэмдэглэнэ. */
export const AT_RISK_RATE = 80;

const empty = (): Counts => ({ present: 0, absent: 0, excused: 0 });
const rateOf = ({ present, absent, excused }: Counts) => {
  const total = present + absent + excused;
  return total ? Math.round((present / total) * 100) : null;
};

/** Тухайн ангийн (сонгосон сарын, эсвэл бүх хугацааны) ирцийн нэгтгэл. */
export function summarizeAdvisorGroup(
  overview: AdvisorOverview,
  group: string,
  month: string | null,
): AdvisorSummary {
  const students =
    overview.groups.find((item) => item.group === group)?.students ?? [];
  const ids = new Set(students.map((student) => student.id));
  const records = overview.records.filter(
    (record) =>
      ids.has(record.studentId) && (!month || record.date.startsWith(month)),
  );

  const byStudent = new Map<string, Map<string, Counts & { title: string }>>();
  const misses = new Map<string, AdvisorStudentSummary["misses"]>();
  const courseTotals = new Map<
    string,
    Counts & { title: string; sessions: Set<string> }
  >();

  for (const record of records) {
    const courses = byStudent.get(record.studentId) ?? new Map();
    byStudent.set(record.studentId, courses);
    const counts = courses.get(record.courseCode) ?? {
      ...empty(),
      title: record.courseTitle,
    };
    courses.set(record.courseCode, counts);
    counts[record.status] += 1;

    const course = courseTotals.get(record.courseCode) ?? {
      ...empty(),
      title: record.courseTitle,
      sessions: new Set<string>(),
    };
    courseTotals.set(record.courseCode, course);
    course[record.status] += 1;
    course.sessions.add(`${record.date}#${record.period ?? ""}`);

    if (record.status !== "present") {
      const list = misses.get(record.studentId) ?? [];
      misses.set(record.studentId, list);
      list.push({
        date: record.date,
        period: record.period,
        courseTitle: record.courseTitle,
        status: record.status,
      });
    }
  }

  const summaries: AdvisorStudentSummary[] = students.map((student) => {
    const courses = [
      ...(
        byStudent.get(student.id) ??
        new Map<string, Counts & { title: string }>()
      ).entries(),
    ]
      .map(([code, counts]) => ({ code, ...counts, rate: rateOf(counts) }))
      .sort((a, b) => a.title.localeCompare(b.title));
    const counts = courses.reduce(
      (sum, course) => ({
        present: sum.present + course.present,
        absent: sum.absent + course.absent,
        excused: sum.excused + course.excused,
      }),
      empty(),
    );
    return {
      ...student,
      ...counts,
      rate: rateOf(counts),
      courses,
      misses: (misses.get(student.id) ?? []).sort((a, b) =>
        `${b.date}#${b.period ?? 0}`.localeCompare(
          `${a.date}#${a.period ?? 0}`,
        ),
      ),
    };
  });

  // Анхаарах шаардлагатай (ирц бага) оюутнууд эхэндээ.
  summaries.sort(
    (a, b) => (a.rate ?? 101) - (b.rate ?? 101) || a.name.localeCompare(b.name),
  );

  const totals = summaries.reduce(
    (sum, student) => ({
      present: sum.present + student.present,
      absent: sum.absent + student.absent,
      excused: sum.excused + student.excused,
    }),
    empty(),
  );

  return {
    students: summaries,
    courses: [...courseTotals.entries()]
      .map(([code, course]) => ({
        code,
        title: course.title,
        present: course.present,
        absent: course.absent,
        excused: course.excused,
        sessions: course.sessions.size,
        rate: rateOf(course),
      }))
      .sort((a, b) => a.title.localeCompare(b.title)),
    totals: {
      ...totals,
      rate: rateOf(totals),
      atRisk: summaries.filter(
        (student) => student.rate !== null && student.rate < AT_RISK_RATE,
      ).length,
    },
  };
}

/** Сонгох боломжтой сарууд (шинэ нь эхэндээ). */
export function advisorMonths(overview: AdvisorOverview, current: string) {
  return [
    ...new Set(
      [
        ...overview.records.map((record) => record.date.slice(0, 7)),
        current,
      ].filter(Boolean),
    ),
  ]
    .sort()
    .reverse();
}
