"use client";

import { useState } from "react";
import { COURSE_YEARS, formatClassGroups, PROGRAMS } from "../../_lib/programs";
import { CheckIcon } from "../icons";
import { cx } from "../ui";

/**
 * Хичээл ордог ангиудыг сонгоно. Нэг хичээлд олон анги хамт сууж болно
 * (жишээ нь Монголын түүх — 1-р курсийн бүх хөтөлбөр).
 */
export function ClassGroupPicker({
  initial,
  error,
  name = "classGroups",
  label = "Ангиуд",
  hint = "Хичээлд суух ангиудаа сонгоно уу. Сонгосон ангийн оюутнууд автоматаар бүртгэгдэнэ.",
}: {
  initial: string[];
  error?: string;
  /** Илгээх талбарын нэр. */
  name?: string;
  label?: string;
  /** Юу ч сонгоогүй үед харуулах тайлбар. */
  hint?: string;
}) {
  const [selected, setSelected] = useState(() => new Set(initial));

  const toggle = (groups: string[]) =>
    setSelected((current) => {
      const next = new Set(current);
      const allOn = groups.every((group) => next.has(group));
      for (const group of groups) {
        if (allOn) next.delete(group);
        else next.add(group);
      }
      return next;
    });

  const yearGroups = (year: number) =>
    PROGRAMS.map((program) => `${program.code}-${year}`);

  return (
    <fieldset>
      <legend className="mb-1.5 flex w-full items-baseline justify-between gap-2 text-sm font-medium text-slate-700">
        {label}
        {selected.size > 0 && (
          <span className="text-[13px] font-normal text-slate-500">
            {selected.size} анги сонгосон
          </span>
        )}
      </legend>
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-300">
        {COURSE_YEARS.map((year) => {
          const groups = yearGroups(year);
          const count = groups.filter((group) => selected.has(group)).length;
          const allOn = count === groups.length;
          return (
            <div key={year} className="px-3 py-2.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-slate-600">
                  {year}-р курс
                </span>
                <button
                  type="button"
                  onClick={() => toggle(groups)}
                  className="rounded-md px-2 py-0.5 text-[13px] font-medium text-emerald-700 hover:bg-slate-100"
                >
                  {allOn ? "Бүгдийг болих" : "Бүгдийг сонгох"}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {PROGRAMS.map((program) => {
                  const group = `${program.code}-${year}`;
                  const on = selected.has(group);
                  return (
                    <label
                      key={group}
                      title={`${program.name}, ${year}-р курс`}
                      className="relative cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        name={name}
                        value={group}
                        checked={on}
                        onChange={() => toggle([group])}
                        className="peer sr-only"
                      />
                      <span
                        className={cx(
                          "flex h-9 items-center justify-center gap-1 rounded-full border px-1 text-[13px] font-medium transition peer-focus-visible:ring-4 peer-focus-visible:ring-emerald-100 sm:text-sm",
                          on
                            ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                            : "border-slate-200 text-slate-600 hover:border-slate-400",
                        )}
                      >
                        {on && (
                          <CheckIcon className="hidden size-3.5 shrink-0 min-[400px]:block" />
                        )}
                        {group}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {(selected.size > 0 || hint) && (
        <p className="mt-1.5 text-[13px] text-slate-500">
          {selected.size ? formatClassGroups([...selected]) : hint}
        </p>
      )}
      {error && <p className="mt-1 text-[13px] text-rose-700">{error}</p>}
    </fieldset>
  );
}
