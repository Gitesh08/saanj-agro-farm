"use client";

import { useState } from "react";
import { getSlotCategory } from "@/lib/store";
import { CATEGORY_LIMITS } from "@/lib/types";
import type { GallerySlot } from "@/lib/types";
import Sheet from "./Sheet";

interface Row {
  key: string;
  /** The saved name, or null for a category added in this sheet. */
  from: string | null;
  name: string;
  removed: boolean;
  /** Key of the category that takes this one's items when it is removed. */
  moveTo: string;
}

interface CategoriesSheetProps {
  categories: string[];
  items: GallerySlot[];
  onClose: () => void;
  onSave: (categories: string[], items: GallerySlot[]) => void;
}

const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** Rename, add, reorder and remove the gallery categories. */
export default function CategoriesSheet({ categories, items, onClose, onSave }: CategoriesSheetProps) {
  const [rows, setRows] = useState<Row[]>(() =>
    categories.map((c, i) => ({ key: `c${i}`, from: c, name: c, removed: false, moveTo: "" }))
  );
  const [newName, setNewName] = useState("");
  const [nextKey, setNextKey] = useState(categories.length);
  const [tried, setTried] = useState(false);

  const count = (from: string | null) =>
    from === null ? 0 : items.filter((i) => getSlotCategory(i) === from).length;
  const kept = rows.filter((r) => !r.removed);
  const full = kept.length >= CATEGORY_LIMITS.max;

  const patch = (key: string, p: Partial<Row>) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...p } : r)));

  const move = (key: string, dir: -1 | 1) =>
    setRows((prev) => {
      const i = prev.findIndex((r) => r.key === key);
      // Step over removed rows so the visible order changes.
      let j = i + dir;
      while (prev[j]?.removed) j += dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  /** Error for one row's name, checked against the other kept rows. */
  const nameError = (row: Row) => {
    const name = tidy(row.name);
    if (!name) return "Give it a name.";
    if (name.length > CATEGORY_LIMITS.maxName) return `Keep it to ${CATEGORY_LIMITS.maxName} characters.`;
    if (/[<>]/.test(name)) return "Leave out < and >.";
    if (name.toLowerCase() === "all") return "“All” is already the gallery's first filter.";
    if (kept.some((r) => r.key !== row.key && tidy(r.name).toLowerCase() === name.toLowerCase()))
      return "Another category has this name.";
    return "";
  };
  const moveError = (row: Row) =>
    row.removed && count(row.from) > 0 && !kept.some((r) => r.key === row.moveTo)
      ? "Choose where its items go."
      : "";

  const problems = rows.some((r) => (r.removed ? moveError(r) : nameError(r))) || kept.length === 0;

  const add = () => {
    const name = tidy(newName);
    if (!name || full) return;
    setRows((prev) => [...prev, { key: `c${nextKey}`, from: null, name, removed: false, moveTo: "" }]);
    setNextKey((n) => n + 1);
    setNewName("");
  };

  const save = () => {
    setTried(true);
    if (problems) return;
    const finalName = new Map(kept.map((r) => [r.key, tidy(r.name)]));
    const mapping = new Map<string, string>();
    for (const r of rows) {
      if (r.from === null) continue;
      const to = r.removed ? finalName.get(r.moveTo) : finalName.get(r.key);
      if (to) mapping.set(r.from, to);
    }
    const nextItems = items.map((i) => {
      const to = mapping.get(getSlotCategory(i));
      return to && to !== i.category ? { ...i, category: to } : i;
    });
    onSave(kept.map((r) => tidy(r.name)), nextItems);
  };

  const changed =
    rows.length !== categories.length ||
    rows.some((r, i) => r.removed || r.from !== categories[i] || tidy(r.name) !== r.from);

  return (
    <Sheet
      title="Photo categories"
      subtitle="Guests filter the gallery by these, in this order."
      onClose={onClose}
      footer={
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3 sm:py-2.5 rounded-lg border border-earthy-teak/25 text-[13px] font-medium hover:bg-warm-khadi-ivory transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={!changed}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-3 sm:py-2.5 rounded-lg bg-terracotta-ink text-white text-[13px] font-semibold hover:bg-terracotta-deep transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[18px] leading-none">check</span>
            Save categories
          </button>
        </div>
      }
    >
      <ul className="space-y-2.5">
        {rows.map((row) => {
          const n = count(row.from);
          const err = tried ? (row.removed ? moveError(row) : nameError(row)) : "";
          const firstKept = kept[0]?.key === row.key;
          const lastKept = kept.at(-1)?.key === row.key;
          const errId = `cat-err-${row.key}`;

          if (row.removed) {
            const targets = kept;
            return (
              <li key={row.key} className="rounded-xl bg-sandstone-courtyard/60 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[14px] min-w-0">
                    <span className="line-through text-earthy-teak break-words">{row.from ?? tidy(row.name)}</span>
                    <span className="text-earthy-teak"> will be removed</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => patch(row.key, { removed: false, moveTo: "" })}
                    className="shrink-0 px-3 py-2 rounded-lg text-[13px] font-semibold text-roasted-tamarind underline underline-offset-2 hover:bg-warm-khadi-ivory cursor-pointer"
                  >
                    Undo
                  </button>
                </div>
                {n > 0 && (
                  <label className="mt-2.5 block">
                    <span className="block text-[13px] mb-1.5">
                      Move its {n} {n === 1 ? "item" : "items"} to
                    </span>
                    <span className="relative block">
                      <select
                        value={row.moveTo}
                        onChange={(e) => patch(row.key, { moveTo: e.target.value })}
                        aria-invalid={Boolean(err)}
                        aria-describedby={err ? errId : undefined}
                        className={`w-full appearance-none pl-3 pr-9 py-2.5 rounded-lg bg-warm-khadi-ivory border text-[14px] focus:outline-none focus:border-sunset-terracotta cursor-pointer ${
                          err ? "border-error" : "border-earthy-teak/25"
                        }`}
                      >
                        <option value="" disabled>
                          Choose a category
                        </option>
                        {targets.map((t) => (
                          <option key={t.key} value={t.key}>
                            {tidy(t.name) || "(no name yet)"}
                          </option>
                        ))}
                      </select>
                      <span className="material-symbols-outlined text-[18px] text-earthy-teak pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 leading-none">
                        expand_more
                      </span>
                    </span>
                  </label>
                )}
                {err && (
                  <p id={errId} className="mt-1.5 text-[12px] font-medium text-error">
                    {err}
                  </p>
                )}
              </li>
            );
          }

          return (
            <li key={row.key} className="rounded-xl bg-white/80 border border-earthy-teak/15 p-2.5 sm:p-3">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="flex flex-col shrink-0">
                  <button
                    type="button"
                    onClick={() => move(row.key, -1)}
                    disabled={firstKept}
                    aria-label={`Move ${tidy(row.name) || "category"} up`}
                    className="w-8 h-7 inline-flex items-center justify-center rounded-md text-earthy-teak hover:bg-sandstone-courtyard hover:text-roasted-tamarind cursor-pointer disabled:opacity-25 disabled:cursor-default disabled:hover:bg-transparent"
                  >
                    <span className="material-symbols-outlined text-[20px] leading-none">keyboard_arrow_up</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => move(row.key, 1)}
                    disabled={lastKept}
                    aria-label={`Move ${tidy(row.name) || "category"} down`}
                    className="w-8 h-7 inline-flex items-center justify-center rounded-md text-earthy-teak hover:bg-sandstone-courtyard hover:text-roasted-tamarind cursor-pointer disabled:opacity-25 disabled:cursor-default disabled:hover:bg-transparent"
                  >
                    <span className="material-symbols-outlined text-[20px] leading-none">keyboard_arrow_down</span>
                  </button>
                </div>
                <div className="flex-1 min-w-0">
                  <label htmlFor={`cat-${row.key}`} className="sr-only">
                    Category name
                  </label>
                  <input
                    id={`cat-${row.key}`}
                    value={row.name}
                    maxLength={CATEGORY_LIMITS.maxName + 10}
                    onChange={(e) => patch(row.key, { name: e.target.value })}
                    aria-invalid={Boolean(err)}
                    aria-describedby={err ? errId : `cat-count-${row.key}`}
                    className={`w-full px-3 py-2.5 rounded-lg bg-warm-khadi-ivory border text-[15px] font-medium focus:outline-none focus:border-sunset-terracotta ${
                      err ? "border-error" : "border-earthy-teak/20"
                    }`}
                  />
                  <p id={`cat-count-${row.key}`} className="mt-1 px-0.5 text-[12px] text-earthy-teak">
                    {row.from === null ? "New" : n === 0 ? "No items yet" : `${n} ${n === 1 ? "item" : "items"}`}
                    {row.from !== null && tidy(row.name) && tidy(row.name) !== row.from && (
                      <> · renamed from {row.from}</>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    row.from === null
                      ? setRows((prev) => prev.filter((r) => r.key !== row.key))
                      : patch(row.key, { removed: true, moveTo: "" })
                  }
                  disabled={kept.length <= 1}
                  aria-label={`Remove ${tidy(row.name) || "category"}`}
                  className="shrink-0 self-start w-10 h-10 inline-flex items-center justify-center rounded-lg text-earthy-teak hover:bg-error-container hover:text-error transition-colors cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                >
                  <span className="material-symbols-outlined text-[20px] leading-none">delete</span>
                </button>
              </div>
              {err && (
                <p id={errId} className="mt-1.5 pl-10 sm:pl-11 text-[12px] font-medium text-error">
                  {err}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
        className="mt-4 rounded-xl bg-sandstone-courtyard/60 p-3.5"
      >
        <label htmlFor="cat-new" className="block text-[13px] font-semibold mb-1.5">
          Add a category
        </label>
        <div className="flex gap-2">
          <input
            id="cat-new"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            maxLength={CATEGORY_LIMITS.maxName}
            disabled={full}
            placeholder={full ? "" : "e.g. Weddings"}
            className="flex-1 min-w-0 px-3 py-2.5 rounded-lg bg-warm-khadi-ivory border border-earthy-teak/20 text-[15px] focus:outline-none focus:border-sunset-terracotta disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={full || !tidy(newName)}
            className="shrink-0 inline-flex items-center gap-1 px-4 py-2.5 rounded-lg bg-roasted-tamarind text-warm-khadi-ivory text-[13px] font-semibold hover:bg-starlit-banyan-night transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-[18px] leading-none">add</span>
            Add
          </button>
        </div>
        <p className="mt-1.5 text-[12px] text-earthy-teak">
          {full
            ? `You have the most categories (${CATEGORY_LIMITS.max}). Remove one to add another.`
            : `Up to ${CATEGORY_LIMITS.max} categories. Changes go live when you save.`}
        </p>
      </form>

      {tried && kept.length === 0 && (
        <p className="mt-3 text-[13px] font-medium text-error">Keep at least one category.</p>
      )}
    </Sheet>
  );
}
