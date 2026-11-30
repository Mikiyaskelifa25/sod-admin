"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CreditCard,
  Info,
  Layers,
  Link2,
  Save,
  Search,
  X,
} from "lucide-react";
import { ICON_MAP, iconFor } from "@/components/icon-map";
import {
  createBookAction,
  updateBookAction,
} from "@/app/admin/(dashboard)/books/actions";
import type { BookFormState } from "@/lib/admin/book-form";
import type { BookInput } from "@/lib/admin/book-validation";
import { CALCULATORS } from "@/lib/calculators/registry";
import { isGumroadReady } from "@/lib/checkout";
import { fmtUSD } from "@/lib/format";
import { SITE_URL } from "@/lib/site";
import type { BookStatus } from "@/lib/admin/store";

const inputClass =
  "h-11 w-full rounded-xl border border-linestrong bg-white px-3 text-[0.92rem] text-ink outline-none transition focus:border-lawn-600 focus:ring-2 focus:ring-lawn-100";

function SubmitButton({ mode }: { mode: "create" | "edit" }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-lawn-700 px-5 py-3 text-[0.9rem] font-bold text-white shadow-lg shadow-lawn-900/15 transition hover:bg-lawn-900 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
    >
      <Save className="size-4" />
      {pending ? "Saving…" : mode === "create" ? "Save new book" : "Save changes"}
    </button>
  );
}

function StepProgress({
  steps,
  activeStep,
  onSelect,
}: {
  steps: {
    key: string;
    label: string;
    done: boolean;
    optional?: boolean;
  }[];
  activeStep: number;
  onSelect: (index: number) => void;
}) {
  const completed = steps.filter((step) => step.done).length;
  const percent = Math.round((completed / steps.length) * 100);

  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_2px_12px_rgba(30,41,33,0.04)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="m-0 text-[0.66rem] font-bold uppercase tracking-[0.16em] text-ink-faint">
            Setup progress
          </p>
          <p className="m-0 mt-1 text-[0.84rem] font-semibold text-ink">
            Step {activeStep + 1} of {steps.length} · {completed} complete
          </p>
        </div>
        <span className="rounded-full bg-lawn-50 px-3 py-1 text-[0.78rem] font-bold tabular-nums text-lawn-800">
          {percent}%
        </span>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-lawn-50"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-lawn-700 transition-[width] duration-500 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => {
          const active = index === activeStep;
          return (
            <li key={step.key}>
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-current={active ? "step" : undefined}
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all ${
                  active
                    ? "border-lawn-600 bg-white text-lawn-900 shadow-[0_0_0_3px_rgba(51,120,74,0.12)]"
                    : step.done
                      ? "border-lawn-100 bg-lawn-50 text-lawn-800 hover:border-lawn-600"
                      : "border-line bg-paper text-ink-soft hover:border-lawn-600"
                }`}
              >
                <span
                  className={`grid size-6 shrink-0 place-items-center rounded-full text-[0.68rem] font-bold transition-colors ${
                    step.done
                      ? "bg-lawn-700 text-white"
                      : active
                        ? "bg-lawn-100 text-lawn-800"
                        : "border border-linestrong bg-white text-ink-faint"
                  }`}
                >
                  {step.done ? <Check className="size-3.5" /> : index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.78rem] font-semibold">{step.label}</span>
                  <span className="block text-[0.68rem] opacity-70">
                    {step.done ? "Complete" : step.optional ? "Optional" : "Not finished"}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[0.8rem] font-semibold text-ink-soft">{label}</span>
      {children}
      {hint ? <span className="text-[0.74rem] text-ink-faint">{hint}</span> : null}
      {error ? (
        <span className="inline-flex items-center gap-1 text-[0.76rem] font-semibold text-danger">
          <AlertCircle className="size-3.5" />
          {error}
        </span>
      ) : null}
    </label>
  );
}

function Section({
  id,
  step,
  title,
  description,
  icon: Icon,
  isHidden,
  children,
}: {
  id: string;
  step: string;
  title: string;
  description: string;
  icon: typeof Layers;
  isHidden?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-hidden={isHidden || undefined}
      className={`scroll-mt-24 rounded-2xl border border-line bg-white p-5 shadow-[0_2px_12px_rgba(30,41,33,0.04)] sm:p-6 ${
        isHidden
          ? "hidden"
          : "animate-in fade-in-0 slide-in-from-bottom-3 duration-300 ease-out"
      }`}
    >
      <div className="mb-5 flex items-start gap-3 border-b border-line pb-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-lawn-100 bg-lawn-50 text-lawn-800">
          <Icon className="size-[1.1rem]" strokeWidth={1.8} />
        </span>
        <div>
          <p className="m-0 text-[0.66rem] font-bold uppercase tracking-[0.16em] text-ink-faint">
            Step {step}
          </p>
          <h2 className="m-0 mt-0.5 font-serif text-[1.15rem] font-semibold text-ink">{title}</h2>
          <p className="m-0 mt-0.5 text-[0.78rem] text-ink-soft">{description}</p>
        </div>
      </div>
      <div className="grid gap-4">{children}</div>
    </section>
  );
}

function ListEditor({
  name,
  label,
  hint,
  error,
  items,
  onChange,
}: {
  name: string;
  label: string;
  hint: string;
  error?: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const move = (index: number, direction: -1 | 1) => {
    const next = [...items];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="grid gap-2">
      <span className="text-[0.8rem] font-semibold text-ink-soft">{label}</span>
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <input type="hidden" name={name} value={item} />
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-paper text-[0.72rem] font-bold tabular-nums text-ink-faint">
            {index + 1}
          </span>
          <input
            value={item}
            onChange={(event) => {
              const next = [...items];
              next[index] = event.target.value;
              onChange(next);
            }}
            className={inputClass}
            aria-label={`${label} ${index + 1}`}
          />
          <button
            type="button"
            onClick={() => move(index, -1)}
            disabled={index === 0}
            className="iconBtn"
            aria-label={`Move ${label} ${index + 1} up`}
          >
            <ArrowUp className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => move(index, 1)}
            disabled={index === items.length - 1}
            className="iconBtn"
            aria-label={`Move ${label} ${index + 1} down`}
          >
            <ArrowDown className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
            className="iconBtn danger"
            aria-label={`Remove ${label} ${index + 1}`}
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...items, ""])}
        className="justify-self-start rounded-xl border border-lawn-100 bg-lawn-50 px-3 py-2 text-[0.78rem] font-bold text-lawn-800 hover:bg-lawn-100"
      >
        Add item
      </button>
      <span className="text-[0.74rem] text-ink-faint">{hint}</span>
      {error ? <span className="text-[0.76rem] font-semibold text-danger">{error}</span> : null}
    </div>
  );
}

export function BookEditor({
  mode,
  initial,
  catalog,
}: {
  mode: "create" | "edit";
  initial: BookInput;
  catalog: { id: string; price: number; status: BookStatus }[];
}) {
  const [createState, createAction] = useActionState<BookFormState, FormData>(
    createBookAction,
    {},
  );
  const [updateState, updateAction] = useActionState<BookFormState, FormData>(
    updateBookAction.bind(null, initial.id),
    {},
  );
  const state = mode === "create" ? createState : updateState;
  const action = mode === "create" ? createAction : updateAction;
  const [input, setInput] = useState<BookInput>(initial);
  const [activeStep, setActiveStep] = useState(0);

  const set = <K extends keyof BookInput>(key: K, value: BookInput[K]) =>
    setInput((current) => ({ ...current, [key]: value }));

  const bundleSavings = useMemo(() => {
    const byId = new Map(catalog.map((book) => [book.id, book]));
    byId.set(input.id, {
      id: input.id,
      price: input.price,
      status: input.status,
    });
    const bundle = byId.get("complete-bundle");
    const singles = [...byId.values()]
      .filter((book) => book.id !== "complete-bundle" && book.status === "published")
      .reduce((total, book) => total + Math.round(book.price * 100), 0);
    return Math.max(0, singles - Math.round((bundle?.price ?? 0) * 100)) / 100;
  }, [catalog, input.id, input.price, input.status]);

  const steps = useMemo(
    () => [
      {
        key: "details",
        label: "Book details",
        done:
          /^[a-z0-9-]+$/.test(input.id) &&
          Boolean(
            input.title.trim() && input.subtitle.trim() && input.format.trim() && input.size.trim(),
          ) &&
          Number.isFinite(input.price),
      },
      {
        key: "content",
        label: "Book content",
        done:
          input.calculatorIds.length > 0 &&
          input.chapters.some(Boolean) &&
          input.includes.some(Boolean),
      },
      {
        key: "checkout",
        label: "Checkout",
        done: !input.gumroadUrl?.trim() || isGumroadReady(input.gumroadUrl),
        optional: true,
      },
      {
        key: "seo",
        label: "SEO listing",
        done: Boolean(
          input.seoTitle?.trim() || input.seoDescription?.trim() || input.focusKeyword?.trim(),
        ),
        optional: true,
      },
    ],
    [input],
  );

  useEffect(() => {
    const keys = Object.keys(state.errors ?? {});
    if (keys.length === 0) return;
    const stepForField: Record<string, number> = {
      id: 0, title: 0, subtitle: 0, price: 0, compareAt: 0, format: 0, size: 0, icon: 0, sortOrder: 0,
      calculatorIds: 1, chapters: 1, includes: 1,
      gumroadUrl: 2,
      seoTitle: 3, seoDescription: 3, focusKeyword: 3,
    };
    const target = Math.max(0, ...keys.map((key) => stepForField[key] ?? 0));
    setActiveStep(target);
  }, [state.errors]);

  const goToStep = (index: number) => {
    const next = Math.max(0, Math.min(steps.length - 1, index));
    setActiveStep(next);
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        document.getElementById("book-wizard")?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      });
    }
  };

  const PreviewIcon = iconFor(input.icon);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <form id="book-wizard" action={action} noValidate className="grid gap-5">
        {state.error ? (
          <p className="flex items-center gap-2 rounded-xl border border-danger/20 bg-danger-bg px-4 py-3 text-[0.84rem] font-semibold text-danger">
            <AlertCircle className="size-4" />
            {state.error}
          </p>
        ) : null}
        {!state.error && Object.keys(state.errors ?? {}).length > 0 ? (
          <p className="flex items-center gap-2 rounded-xl border border-amber-100 bg-amber-50 px-4 py-3 text-[0.84rem] font-semibold text-amber-900">
            <AlertCircle className="size-4" />
            Check the highlighted fields, then save again.
          </p>
        ) : null}

        <StepProgress steps={steps} activeStep={activeStep} onSelect={goToStep} />

        <Section
          id="book-step-details"
          step="01"
          title="Book details"
          description="Identity, pricing, and where this book sits in the catalog."
          icon={Info}
          isHidden={activeStep !== 0}
        >
          <Field label="Book id (slug)" error={state.errors?.id} hint="Immutable after creation.">
            <input
              name="id"
              value={input.id}
              onChange={(event) => set("id", event.target.value)}
              disabled={mode === "edit"}
              className={inputClass}
              required
            />
            {mode === "edit" ? <input type="hidden" name="id" value={input.id} /> : null}
          </Field>
          <Field label="Title" error={state.errors?.title}>
            <input
              name="title"
              value={input.title}
              onChange={(event) => set("title", event.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <Field label="Subtitle" error={state.errors?.subtitle}>
            <input
              name="subtitle"
              value={input.subtitle}
              onChange={(event) => set("subtitle", event.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Price (USD)" error={state.errors?.price}>
              <input
                type="number"
                name="price"
                min="0"
                step="0.01"
                value={Number.isFinite(input.price) ? input.price : ""}
                onChange={(event) => set("price", Number(event.target.value))}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Compare-at price" error={state.errors?.compareAt}>
              <input
                type="number"
                name="compareAt"
                min="0"
                step="0.01"
                value={input.compareAt ?? ""}
                onChange={(event) =>
                  set("compareAt", event.target.value ? Number(event.target.value) : undefined)
                }
                className={inputClass}
                placeholder="Optional"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Format" error={state.errors?.format}>
              <input
                name="format"
                value={input.format}
                onChange={(event) => set("format", event.target.value)}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Size" error={state.errors?.size}>
              <input
                name="size"
                value={input.size}
                onChange={(event) => set("size", event.target.value)}
                className={inputClass}
                required
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Icon" error={state.errors?.icon}>
              <select
                name="icon"
                value={input.icon}
                onChange={(event) => set("icon", event.target.value)}
                className={inputClass}
              >
                {Object.keys(ICON_MAP).map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Status" error={state.errors?.status}>
              <select
                name="status"
                value={input.status}
                onChange={(event) => set("status", event.target.value as BookInput["status"])}
                className={inputClass}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-6 rounded-xl border border-line bg-paper/60 p-3">
            <label className="flex cursor-pointer items-center gap-2 text-[0.84rem] font-semibold text-ink-soft">
              <input
                type="checkbox"
                name="featured"
                checked={input.featured}
                onChange={(event) => set("featured", event.target.checked)}
                className="size-4 accent-[#2c6b3f]"
              />
              Featured book
            </label>
            <Field label="Sort order" error={state.errors?.sortOrder}>
              <input
                type="number"
                name="sortOrder"
                value={input.sortOrder}
                onChange={(event) => set("sortOrder", Number(event.target.value))}
                className="h-10 w-24 rounded-xl border border-linestrong px-2 text-[0.88rem]"
              />
            </Field>
          </div>
        </Section>

        <Section
          id="book-step-content"
          step="02"
          title="Book content"
          description="Chapters, includes, and the calculators connected to this book."
          icon={Layers}
          isHidden={activeStep !== 1}
        >
          <Field label="Linked calculators" error={state.errors?.calculatorIds}>
            <select
              name="calculatorIds"
              multiple
              value={input.calculatorIds}
              onChange={(event) =>
                set(
                  "calculatorIds",
                  Array.from(event.target.selectedOptions).map((option) => option.value),
                )
              }
              className="min-h-[8rem] w-full rounded-xl border border-linestrong bg-white p-2 text-[0.88rem]"
            >
              {CALCULATORS.map((calculator) => (
                <option key={calculator.id} value={calculator.id}>
                  {calculator.name}
                </option>
              ))}
            </select>
          </Field>
          <ListEditor
            name="chapters"
            label="Chapters"
            hint="Use the arrows to control the order."
            error={state.errors?.chapters}
            items={input.chapters}
            onChange={(items) => set("chapters", items)}
          />
          <ListEditor
            name="includes"
            label="Includes"
            hint="Files, worksheets, and extras bundled with the book."
            error={state.errors?.includes}
            items={input.includes}
            onChange={(items) => set("includes", items)}
          />
        </Section>

        <Section
          id="book-step-checkout"
          step="03"
          title="Gumroad checkout"
          description="Add this book's product link. Book files stay on Gumroad, not on this site."
          icon={CreditCard}
          isHidden={activeStep !== 2}
        >
          <Field
            label="Gumroad product link"
            error={state.errors?.gumroadUrl}
            hint="The public Buy button opens this link. Leave empty to use the fallback link from Settings."
          >
            <input
              type="url"
              name="gumroadUrl"
              value={input.gumroadUrl ?? ""}
              onChange={(event) => set("gumroadUrl", event.target.value)}
              className={inputClass}
              placeholder="https://yourname.gumroad.com/l/your-product"
            />
          </Field>
        </Section>

        <Section
          id="book-step-seo"
          step="04"
          title="Search engine listing"
          description="Choose the title and description Google shows for this book."
          icon={Search}
          isHidden={activeStep !== 3}
        >
          <Field
            label="SEO title"
            error={state.errors?.seoTitle}
            hint={`${(input.seoTitle ?? "").length}/60 characters. Site name is added automatically.`}
          >
            <input
              type="text"
              name="seoTitle"
              value={input.seoTitle ?? ""}
              onChange={(event) => set("seoTitle", event.target.value)}
              className={inputClass}
              placeholder={input.title || "e.g. Lawn Math Handbook"}
              maxLength={60}
            />
          </Field>
          <Field
            label="Meta description"
            error={state.errors?.seoDescription}
            hint={`${(input.seoDescription ?? "").length}/160 characters. Leave blank to use the subtitle.`}
          >
            <textarea
              name="seoDescription"
              value={input.seoDescription ?? ""}
              onChange={(event) => set("seoDescription", event.target.value)}
              className={`${inputClass} h-auto py-2.5`}
              rows={3}
              placeholder="A clear, benefit-led summary of this book."
              maxLength={160}
            />
          </Field>
          <Field
            label="Focus keyword"
            error={state.errors?.focusKeyword}
            hint="The main phrase people might search for this book."
          >
            <input
              type="text"
              name="focusKeyword"
              value={input.focusKeyword ?? ""}
              onChange={(event) => set("focusKeyword", event.target.value)}
              className={inputClass}
              placeholder="e.g. lawn math handbook"
              maxLength={80}
            />
          </Field>
          <div className="rounded-xl border border-line bg-paper p-4">
            <p className="m-0 text-[0.66rem] font-bold uppercase tracking-[0.16em] text-ink-faint">
              Google preview
            </p>
            <p className="m-0 mt-2 truncate text-[1rem] font-medium text-[#1a0dab]">
              {input.seoTitle || input.title || "Your book title"}
            </p>
            <p className="m-0 mt-0.5 truncate text-[0.78rem] text-lawn-700">
              {SITE_URL}/books/{input.id || "book-id"}
            </p>
            <p className="m-0 mt-1 text-[0.82rem] leading-relaxed text-ink-soft">
              {input.seoDescription ||
                input.subtitle ||
                "Add a meta description to control this snippet."}
            </p>
          </div>
        </Section>

        <div className="sticky bottom-3 z-10 flex flex-col gap-3 rounded-2xl border border-line bg-white/95 p-3 shadow-xl backdrop-blur-xl sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {activeStep > 0 ? (
              <button
                type="button"
                onClick={() => goToStep(activeStep - 1)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-linestrong bg-white px-4 py-3 text-[0.88rem] font-semibold text-ink-soft transition hover:border-lawn-600 hover:text-lawn-800 sm:w-auto"
              >
                <ArrowLeft className="size-4" />
                Previous
              </button>
            ) : null}
            <Link
              href="/admin/books"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-3 py-3 text-[0.84rem] font-semibold text-ink-faint no-underline hover:text-lawn-800 sm:w-auto"
            >
              Exit
            </Link>
            <span className="hidden text-[0.74rem] text-ink-faint lg:block">
              Files are hosted by Gumroad
            </span>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
            {activeStep < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => goToStep(activeStep + 1)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-lawn-700 px-5 py-3 text-[0.9rem] font-bold text-white shadow-lg shadow-lawn-900/15 transition hover:bg-lawn-900 sm:w-auto"
              >
                Next: {steps[activeStep + 1].label}
                <ArrowRight className="size-4" />
              </button>
            ) : (
              <SubmitButton mode={mode} />
            )}
          </div>
        </div>
      </form>

      <aside className="xl:sticky xl:top-[5.5rem]">
        <div className="overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_10px_36px_rgba(30,41,33,0.09)]">
          <div className="relative overflow-hidden bg-[linear-gradient(135deg,#173324_0%,#2c6b3f_55%,#437d4e_100%)] px-5 py-6 text-white">
            <div className="pointer-events-none absolute -right-10 -top-12 size-40 rounded-full bg-white/10 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <span className="grid size-14 place-items-center rounded-2xl border border-white/20 bg-white/15 backdrop-blur-sm">
                <PreviewIcon className="size-7" />
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[0.66rem] font-bold uppercase tracking-[0.1em]">
                <span className="size-1.5 rounded-full bg-lawn-300" />
                Live preview
              </span>
            </div>
            <p className="relative m-0 mt-5 text-[0.66rem] font-bold uppercase tracking-[0.18em] text-lawn-200">
              Customer view
            </p>
            <h2 className="relative m-0 mt-1 font-serif text-[1.45rem] font-semibold leading-snug break-words">
              {input.title || "Untitled book"}
            </h2>
            <p className="relative m-0 mt-1.5 text-[0.82rem] leading-relaxed text-white/70 break-words">
              {input.subtitle || "Your subtitle will appear here."}
            </p>
          </div>

          <div className="grid gap-4 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full border px-2.5 py-1 text-[0.7rem] font-bold uppercase tracking-[0.08em] ${
                  input.status === "published"
                    ? "border-lawn-100 bg-lawn-50 text-lawn-800"
                    : input.status === "draft"
                      ? "border-amber-100 bg-amber-50 text-amber-800"
                      : "border-slate-200 bg-slate-100 text-slate-600"
                }`}
              >
                {input.status}
              </span>
              {input.featured ? (
                <span className="rounded-full border border-lawn-100 bg-lawn-50 px-2.5 py-1 text-[0.7rem] font-bold text-lawn-800">
                  Featured
                </span>
              ) : null}
            </div>

            <div className="flex items-end justify-between gap-3 rounded-2xl bg-paper p-4">
              <div>
                <p className="m-0 text-[0.7rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                  Price
                </p>
                <p className="m-0 mt-1 font-serif text-[1.9rem] font-bold leading-none tabular-nums text-ink">
                  {fmtUSD(input.price)}
                </p>
                {input.compareAt !== undefined && input.compareAt > 0 ? (
                  <p className="m-0 mt-1 text-[0.78rem] text-ink-faint line-through">
                    {fmtUSD(input.compareAt)}
                  </p>
                ) : null}
              </div>
              <span className="rounded-xl bg-lawn-700 px-4 py-2.5 text-[0.82rem] font-bold text-white shadow-lg shadow-lawn-900/15">
                Buy now
              </span>
            </div>

            <dl className="m-0 grid grid-cols-2 gap-2.5 text-[0.78rem]">
              <div className="rounded-xl border border-line bg-white p-3">
                <dt className="m-0 text-ink-faint">Format</dt>
                <dd className="m-0 mt-1 font-semibold text-ink break-words">
                  {input.format || "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-line bg-white p-3">
                <dt className="m-0 text-ink-faint">Size</dt>
                <dd className="m-0 mt-1 font-semibold text-ink break-words">
                  {input.size || "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-line bg-white p-3">
                <dt className="m-0 text-ink-faint">Chapters</dt>
                <dd className="m-0 mt-1 font-semibold tabular-nums text-ink">
                  {input.chapters.filter(Boolean).length}
                </dd>
              </div>
              <div className="rounded-xl border border-line bg-white p-3">
                <dt className="m-0 text-ink-faint">Includes</dt>
                <dd className="m-0 mt-1 font-semibold tabular-nums text-ink">
                  {input.includes.filter(Boolean).length}
                </dd>
              </div>
            </dl>

            <div className="rounded-xl border border-line bg-paper p-3">
              <p className="m-0 text-[0.66rem] font-bold uppercase tracking-[0.12em] text-ink-faint">
                Product URL
              </p>
              <p className="m-0 mt-1 truncate font-mono text-[0.72rem] text-ink-soft">
                {SITE_URL}/books/{input.id || "book-id"}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-[0.76rem]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-ink-soft">
                <Link2 className="size-3.5 text-ink-faint" />
                Gumroad link
              </span>
              <span
                className={
                  isGumroadReady(input.gumroadUrl)
                    ? "font-bold text-lawn-800"
                    : "text-ink-faint"
                }
              >
                {isGumroadReady(input.gumroadUrl) ? "Ready" : "Not set"}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-lawn-100 bg-lawn-50 p-4">
          <p className="m-0 inline-flex items-center gap-1.5 text-[0.76rem] font-semibold text-lawn-800">
            <Check className="size-3.5" />
            Bundle savings
          </p>
          <p className="m-0 mt-1 font-serif text-[1.35rem] font-bold tabular-nums text-lawn-900">
            {fmtUSD(bundleSavings)}
          </p>
          <p className="m-0 mt-0.5 text-[0.72rem] text-lawn-800/70">
            Based on current catalog prices.
          </p>
        </div>
      </aside>
    </div>
  );
}
