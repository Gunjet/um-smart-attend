"use client";

import { useMemo, useState } from "react";
import { useNow } from "../../_hooks/use-now";
import {
  type AdvisorStudentSummary,
  advisorMonths,
  AT_RISK_RATE,
  summarizeAdvisorGroup,
} from "../../_lib/advisor";
import { csvRow, downloadCsv } from "../../_lib/csv";
import { formatMonthKey, formatShortDate, toMonthKey } from "../../_lib/date";
import type { AdvisorOverview } from "../../_lib/dto";
import { formatClassGroups } from "../../_lib/programs";
import { ChevronRightIcon, DownloadIcon, SearchIcon } from "../icons";
import { cx } from "../ui";

const ALL = "all";

const rateTone = (rate: number | null) =>
  rate === null
    ? "text-slate-400"
    : rate >= AT_RISK_RATE
      ? "text-emerald-800"
      : rate >= 60
        ? "text-amber-800"
        : "text-rose-700";

const selectClass =
  "h-10 min-w-0 rounded-lg border border-slate-200 bg-surface px-3 text-sm text-slate-700";

/**
 * Зөвлөх багш: ангийнхаа оюутнуудын бүх хичээлийн ирц — сараар эсвэл бүх
 * хугацаагаар, ирц багатай оюутан эхэндээ.
 */
export function AdvisorView({ overview }: { overview: AdvisorOverview }) {
  const now = useNow();
  const currentMonth = now ? toMonthKey(now) : "";
  const [group, setGroup] = useState(overview.groups[0]?.group ?? "");
  const [pickedMonth, setPickedMonth] = useState("");
  const [search, setSearch] = useState("");

  const months = useMemo(
    () => advisorMonths(overview, currentMonth),
    [overview, currentMonth],
  );
  const month = pickedMonth || currentMonth || months[0] || ALL;
  const summary = useMemo(
    () => summarizeAdvisorGroup(overview, group, month === ALL ? null : month),
    [overview, group, month],
  );
  const periodLabel = month === ALL ? "Бүх хугацаа" : formatMonthKey(month);

  const query = search.trim().toLowerCase();
  const students = summary.students.filter(
    (student) =>
      !query || `${student.name} ${student.code}`.toLowerCase().includes(query),
  );

  const exportCsv = () => {
    const lines = [
      csvRow([`${group} ангийн ирц`, periodLabel]),
      csvRow([
        "Оюутан",
        "Оюутны код",
        "Хичээл",
        "Ирсэн",
        "Тасалсан",
        "Чөлөөтэй",
        "Ирц (%)",
      ]),
    ];
    for (const student of summary.students) {
      lines.push(
        csvRow([
          student.name,
          student.code,
          "Бүх хичээл",
          student.present,
          student.absent,
          student.excused,
          student.rate ?? "",
        ]),
      );
      for (const course of student.courses) {
        lines.push(
          csvRow([
            student.name,
            student.code,
            course.title,
            course.present,
            course.absent,
            course.excused,
            course.rate ?? "",
          ]),
        );
      }
    }
    downloadCsv(
      lines.join("\n"),
      `angi-irts-${group}-${month === ALL ? "buh" : month}.csv`,
    );
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-6 sm:px-6 md:ml-60 md:px-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Миний анги
          </h1>
          <p className="mt-1 text-[15px] text-slate-500">
            Зөвлөх багш ·{" "}
            {formatClassGroups(overview.groups.map((g) => g.group))} ангийн
            оюутнуудын бүх хичээлийн ирц
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {overview.groups.length > 1 && (
            <select
              aria-label="Анги сонгох"
              className={cx(selectClass, "flex-1 sm:flex-none")}
              value={group}
              onChange={(event) => setGroup(event.target.value)}
            >
              {overview.groups.map((item) => (
                <option key={item.group} value={item.group}>
                  {item.group} · {item.students.length} оюутан
                </option>
              ))}
            </select>
          )}
          <select
            aria-label="Хугацаа сонгох"
            className={cx(selectClass, "flex-1 sm:flex-none")}
            value={month}
            onChange={(event) => setPickedMonth(event.target.value)}
          >
            {months.map((option) => (
              <option key={option} value={option}>
                {formatMonthKey(option)}
              </option>
            ))}
            <option value={ALL}>Бүх хугацаа</option>
          </select>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-slate-200 bg-surface px-4 text-sm font-medium text-slate-700 hover:border-emerald-300 hover:bg-slate-50"
          >
            <DownloadIcon />
            CSV татах
          </button>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Оюутан"
          value={String(summary.students.length)}
          hint={group}
        />
        <Stat
          label="Дундаж ирц"
          value={summary.totals.rate === null ? "—" : `${summary.totals.rate}%`}
          hint={periodLabel}
          tone={rateTone(summary.totals.rate)}
        />
        <Stat
          label="Тасалсан пар"
          value={String(summary.totals.absent)}
          hint={`Чөлөөтэй ${summary.totals.excused}`}
        />
        <Stat
          label="Анхаарах оюутан"
          value={String(summary.totals.atRisk)}
          hint={`Ирц ${AT_RISK_RATE}%-иас бага`}
          tone={summary.totals.atRisk ? "text-rose-700" : undefined}
        />
      </div>

      {summary.courses.length > 0 && (
        <section className="mb-5 rounded-xl border border-slate-200 bg-surface">
          <h2 className="border-b border-slate-100 px-4 py-3 text-base font-semibold text-slate-900 sm:px-5">
            Хичээлээр
          </h2>
          <ul className="divide-y divide-slate-100">
            {summary.courses.map((course) => (
              <li
                key={course.code}
                className="flex items-center gap-3 px-4 py-2.5 sm:px-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium text-slate-800">
                    {course.title}
                  </span>
                  <span className="text-[13px] text-slate-500">
                    {course.code} · {course.sessions} пар · тасалсан{" "}
                    {course.absent}
                  </span>
                </span>
                <span
                  className={cx(
                    "shrink-0 text-[15px] font-semibold tabular-nums",
                    rateTone(course.rate),
                  )}
                >
                  {course.rate === null ? "—" : `${course.rate}%`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-xl border border-slate-200 bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
          <h2 className="text-base font-semibold text-slate-900">
            Оюутнууд{" "}
            <span className="font-normal text-slate-500">
              · ирц багатай нь эхэндээ
            </span>
          </h2>
          <label className="flex w-full items-center gap-2 rounded-lg border border-slate-200 px-3 text-[15px] sm:w-auto">
            <span className="text-slate-400" aria-hidden="true">
              <SearchIcon />
            </span>
            <input
              className="w-full min-w-0 bg-transparent py-2 text-[15px] outline-none placeholder:text-slate-400 sm:w-56"
              aria-label="Оюутан хайх"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Нэр эсвэл код"
            />
          </label>
        </div>
        {summary.students.length === 0 ? (
          <p className="p-10 text-center text-[15px] text-slate-500">
            {group} ангид бүртгэлтэй оюутан алга.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {students.map((student) => (
              <StudentRow key={student.id} student={student} />
            ))}
            {students.length === 0 && (
              <li className="py-8 text-center text-[15px] text-slate-500">
                Оюутан олдсонгүй.
              </li>
            )}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-surface p-4">
      <p className="text-[13px] text-slate-500">{label}</p>
      <p
        className={cx(
          "mt-1 text-2xl font-semibold tabular-nums text-slate-900",
          tone,
        )}
      >
        {value}
      </p>
      <p className="mt-0.5 truncate text-[12px] text-slate-400">{hint}</p>
    </div>
  );
}

function StudentRow({ student }: { student: AdvisorStudentSummary }) {
  const [open, setOpen] = useState(false);
  const risky = student.rate !== null && student.rate < AT_RISK_RATE;

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 sm:px-5"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium text-slate-800">
              {student.name}
            </span>
            {risky && (
              <span className="shrink-0 rounded-md bg-rose-50 px-1.5 py-0.5 text-[12px] font-semibold text-rose-800">
                Анхаарах
              </span>
            )}
          </span>
          <span className="mt-0.5 flex flex-wrap gap-x-2.5 text-[13px] text-slate-500">
            <span>{student.code}</span>
            <span className="text-emerald-800">Ирсэн {student.present}</span>
            {student.absent > 0 && (
              <span className="text-rose-700">Тасалсан {student.absent}</span>
            )}
            {student.excused > 0 && (
              <span className="text-amber-800">Чөлөөтэй {student.excused}</span>
            )}
          </span>
        </span>
        <span
          className={cx(
            "shrink-0 text-[15px] font-semibold tabular-nums",
            rateTone(student.rate),
          )}
        >
          {student.rate === null ? "—" : `${student.rate}%`}
        </span>
        <ChevronRightIcon
          className={cx(
            "size-4 shrink-0 text-slate-400 transition",
            open && "rotate-90",
          )}
        />
      </button>

      {open && (
        <div className="grid gap-4 px-4 pb-4 sm:px-5 lg:grid-cols-2">
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-slate-500">
              Хичээлээр
            </p>
            {student.courses.length === 0 ? (
              <p className="text-sm text-slate-400">Ирцийн бүртгэл алга.</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                {student.courses.map((course) => (
                  <li
                    key={course.code}
                    className="flex items-center gap-3 px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-slate-800">
                        {course.title}
                      </span>
                      <span className="text-[12px] text-slate-500">
                        Ирсэн {course.present} · Тасалсан {course.absent}
                        {course.excused ? ` · Чөлөөтэй ${course.excused}` : ""}
                      </span>
                    </span>
                    <span
                      className={cx(
                        "shrink-0 font-semibold tabular-nums",
                        rateTone(course.rate),
                      )}
                    >
                      {course.rate === null ? "—" : `${course.rate}%`}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="mb-1.5 text-[13px] font-medium text-slate-500">
              Тасалсан, чөлөөтэй пар
            </p>
            {student.misses.length === 0 ? (
              <p className="text-sm text-slate-400">Тасалсан пар алга.</p>
            ) : (
              <ul className="max-h-56 space-y-1 overflow-y-auto">
                {student.misses.map((miss, index) => (
                  <li
                    key={index}
                    className="flex items-center gap-2 text-sm text-slate-700"
                  >
                    <span
                      className={cx(
                        "size-1.5 shrink-0 rounded-full",
                        miss.status === "absent"
                          ? "bg-rose-600"
                          : "bg-amber-500",
                      )}
                    />
                    <span className="w-24 shrink-0 tabular-nums text-slate-500">
                      {formatShortDate(miss.date).day}
                      {miss.period ? ` · ${miss.period}-р` : ""}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {miss.courseTitle}
                    </span>
                    <span
                      className={cx(
                        "shrink-0 text-[13px] font-medium",
                        miss.status === "absent"
                          ? "text-rose-700"
                          : "text-amber-800",
                      )}
                    >
                      {miss.status === "absent" ? "Тасалсан" : "Чөлөөтэй"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
