import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { advisorMonths, summarizeAdvisorGroup } from "../app/_lib/advisor";
import type { AdvisorOverview } from "../app/_lib/dto";

const rec = (
  studentId: string,
  status: "present" | "absent" | "excused",
  courseCode: string,
  date: string,
  period = 1,
) => ({
  studentId,
  status,
  courseCode,
  courseTitle: `Хичээл ${courseCode}`,
  date,
  period,
});

const overview: AdvisorOverview = {
  groups: [
    {
      group: "МТ-1",
      students: [
        { id: "a", name: "Анар", code: "A1" },
        { id: "b", name: "Болд", code: "B1" },
        { id: "c", name: "Цэцэг", code: "C1" },
      ],
    },
    { group: "МТ-2", students: [{ id: "d", name: "Дорж", code: "D1" }] },
  ],
  records: [
    rec("a", "present", "X", "2026-11-02"),
    rec("a", "present", "X", "2026-11-02", 2),
    rec("a", "present", "Y", "2026-11-03"),
    rec("a", "absent", "Y", "2026-11-04"),
    rec("b", "absent", "X", "2026-11-02"),
    rec("b", "excused", "X", "2026-11-02", 2),
    rec("b", "present", "Y", "2026-11-03"),
    rec("b", "absent", "X", "2026-10-28"),
    rec("d", "present", "X", "2026-11-02"),
  ],
};

describe("Зөвлөх багшийн нэгтгэл", () => {
  it("зөвхөн сонгосон ангийн оюутнууд, ирц багатай нь эхэндээ", () => {
    const s = summarizeAdvisorGroup(overview, "МТ-1", "2026-11");
    assert.deepEqual(
      s.students.map((x) => x.id),
      ["b", "a", "c"],
    );
    const [b, a, c] = s.students;
    assert.equal(a.rate, 75);
    assert.equal(b.rate, 33);
    assert.equal(c.rate, null);
    assert.equal(s.totals.atRisk, 2);
  });

  it("хичээл тус бүр, тасалсан пар", () => {
    const b = summarizeAdvisorGroup(overview, "МТ-1", "2026-11").students[0];
    assert.deepEqual(
      b.courses.map((x) => [x.code, x.present, x.absent, x.excused]),
      [
        ["X", 0, 1, 1],
        ["Y", 1, 0, 0],
      ],
    );
    assert.deepEqual(
      b.misses.map((x) => [x.date, x.period, x.status]),
      [
        ["2026-11-02", 2, "excused"],
        ["2026-11-02", 1, "absent"],
      ],
    );
  });

  it("бүх хугацаа ба хичээлийн нэгтгэл", () => {
    const s = summarizeAdvisorGroup(overview, "МТ-1", null);
    assert.equal(s.students[0].absent, 2);
    const x = s.courses.find((course) => course.code === "X")!;
    assert.equal(x.sessions, 3);
    assert.equal(x.present, 2);
  });

  it("сарын жагсаалт", () => {
    assert.deepEqual(advisorMonths(overview, "2026-11"), [
      "2026-11",
      "2026-10",
    ]);
  });
});
