"use client";

import { useState } from "react";
import { formatMonthKey, formatShortDate } from "../../_lib/date";
import { formatClassGroups } from "../../_lib/programs";
import { CheckIcon, ChevronRightIcon, CloseIcon, StatusDot } from "../icons";
import { sum } from "../../_lib/attendance";
import type { StudentCourse } from "../../_lib/dto";
import { cx } from "../ui";

export function AttendanceOverview({ courses }: { courses: StudentCourse[] }) {
  const summary = [
    {
      label: "Ирсэн",
      icon: <CheckIcon className="size-5" />,
      iconClass: "bg-emerald-50 text-emerald-700",
      value: sum(courses, (course) => course.attended),
    },
    {
      label: "Тасалсан",
      icon: <CloseIcon className="size-5" />,
      iconClass: "bg-rose-50 text-rose-600",
      value: sum(courses, (course) => course.absent),
    },
  ];

  return (
    <>
      <div className="mb-3 mt-8">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Миний ирцийн тойм
        </h2>
        <p className="mt-1 text-[15px] text-slate-500">Нийт хичээлүүдээр</p>
      </div>
      <div className="mb-8 grid grid-cols-2 gap-3">
        {summary.map((item) => (
          <article
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-surface p-4 sm:p-5"
          >
            <span
              className={cx(
                "grid size-9 place-items-center rounded-xl text-lg",
                item.iconClass,
              )}
              aria-hidden="true"
            >
              {item.icon}
            </span>
            <p className="mt-3 text-sm text-slate-500">{item.label}</p>
            <strong className="mt-1 block text-2xl font-bold text-slate-900 sm:text-3xl">
              {item.value}
            </strong>
            <small className="text-sm text-slate-400">хичээл</small>
          </article>
        ))}
      </div>

      <section className="mb-6 rounded-2xl border border-slate-200 bg-surface p-4 sm:p-6">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          Миний хичээлүүд
        </h2>
        {courses.length === 0 ? (
          <p className="mt-3 text-[15px] text-slate-500">
            Та одоогоор ямар ч хичээлд бүртгэлгүй байна.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-100">
            {courses.map((course) => (
              <CourseRow key={course.id} course={course} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

const STATUS_LABEL = {
  present: "Ирсэн",
  absent: "Тасалсан",
  excused: "Чөлөөтэй",
} as const;

const STATUS_STYLE = {
  present: { dot: "bg-emerald-600", text: "text-emerald-800" },
  absent: { dot: "bg-rose-600", text: "text-rose-700" },
  excused: { dot: "bg-amber-500", text: "text-amber-800" },
} as const;

/** Хичээл: дарвал ирцийн хувь ба пар бүрийн түүх нээгдэнэ. */
function CourseRow({ course }: { course: StudentCourse }) {
  const [open, setOpen] = useState(false);
  const total = course.attended + course.absent + course.excused;
  const rate = total ? Math.round((course.attended / total) * 100) : null;

  // Сараар бүлэглэнэ (шинэ нь эхэндээ).
  const months = new Map<string, StudentCourse["history"]>();
  for (const item of course.history) {
    const key = item.date.slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), item]);
  }

  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 py-4 text-left"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-lg font-bold text-emerald-800">
          {course.title.charAt(0)}
        </span>
        <div className="min-w-0 flex-1">
          <strong className="block truncate text-[15px] font-semibold text-slate-900">
            {course.title}
          </strong>
          <small className="mt-0.5 block truncate text-sm text-slate-500">
            {[
              course.teacherName,
              course.time,
              formatClassGroups(course.classGroups),
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
          <small className="block truncate text-[13px] text-slate-400">
            {course.schedule}
          </small>
          {course.openSessionId && (
            <span
              className={cx(
                "mt-1 inline-block rounded-md px-2 py-0.5 text-[13px] font-medium",
                course.checkedIn
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-amber-50 text-amber-800",
              )}
            >
              <span className="inline-flex items-center gap-1">
                {course.checkedIn ? (
                  <CheckIcon className="size-3.5" />
                ) : (
                  <StatusDot pulse />
                )}
                {course.checkedIn ? "Бүртгүүлсэн" : "Ирц нээлттэй"}
              </span>
            </span>
          )}
        </div>
        <div className="shrink-0 text-right text-sm">
          <span className="block text-emerald-700">
            {course.attended} ирсэн
          </span>
          <span
            className={cx(
              "mt-0.5 block",
              course.absent ? "text-rose-600" : "text-slate-400",
            )}
          >
            {course.absent} тасалсан
          </span>
          {course.excused > 0 && (
            <span className="mt-0.5 block text-amber-700">
              {course.excused} чөлөөтэй
            </span>
          )}
        </div>
        <ChevronRightIcon
          className={cx(
            "size-4 shrink-0 text-slate-400 transition",
            open && "rotate-90",
          )}
        />
      </button>

      {open && (
        <div className="mb-4 rounded-xl bg-slate-50 p-3 sm:p-4">
          {total === 0 ? (
            <p className="text-sm text-slate-500">
              Энэ хичээлийн ирц хараахан бүртгэгдээгүй байна.
            </p>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm text-slate-600">Ирцийн хувь</span>
                <span className="text-lg font-semibold tabular-nums text-slate-900">
                  {rate}%
                </span>
              </div>
              <div
                className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-200"
                aria-hidden="true"
              >
                <span
                  className="bg-emerald-600"
                  style={{ width: `${(course.attended / total) * 100}%` }}
                />
                <span
                  className="bg-amber-500"
                  style={{ width: `${(course.excused / total) * 100}%` }}
                />
                <span
                  className="bg-rose-600"
                  style={{ width: `${(course.absent / total) * 100}%` }}
                />
              </div>
              <p className="mt-1.5 text-[12px] text-slate-500">
                Нийт {total} пар
              </p>

              {[...months.entries()].map(([month, items]) => (
                <div key={month} className="mt-3">
                  <p className="mb-1 text-[13px] font-semibold text-slate-600">
                    {formatMonthKey(month)}
                  </p>
                  <ul className="divide-y divide-slate-200/70 rounded-lg bg-surface">
                    {items.map((item, index) => {
                      const { day, weekday } = formatShortDate(item.date);
                      return (
                        <li
                          key={`${item.date}-${item.period}-${index}`}
                          className="flex items-center gap-3 px-3 py-2 text-sm"
                        >
                          <span className="w-24 shrink-0 tabular-nums text-slate-700">
                            {day}{" "}
                            <span className="text-slate-400">{weekday}</span>
                          </span>
                          <span className="flex-1 text-slate-500">
                            {item.period ? `${item.period}-р пар` : ""}
                          </span>
                          <span
                            className={cx(
                              "inline-flex items-center gap-1.5 font-medium",
                              STATUS_STYLE[item.status].text,
                            )}
                          >
                            <span
                              className={cx(
                                "size-1.5 rounded-full",
                                STATUS_STYLE[item.status].dot,
                              )}
                            />
                            {STATUS_LABEL[item.status]}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </li>
  );
}
