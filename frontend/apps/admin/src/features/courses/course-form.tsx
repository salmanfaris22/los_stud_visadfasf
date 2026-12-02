"use client";
import * as React from "react";
import { Plus, X } from "lucide-react";
import type { Course, CourseInput as CourseInputMessage, Draft } from "@lms/api-client";
import { Button, Field, Input, MultiSelect, Select, Switch, Textarea } from "@lms/ui";
import { useCertificateTemplateOptions, useStaffOptions } from "@/features/common/options";
import { ImageUpload } from "@lms/shared";
import { useSession } from "@/lib/session";

export type CourseInput = Draft<CourseInputMessage>;

export function emptyCourse(c?: Course): CourseInput {
  return {
    title: c?.title ?? "", slug: c?.slug ?? "", subtitle: c?.subtitle ?? "", description: c?.description ?? "", thumbnailUrl: c?.thumbnailUrl ?? "",
    level: (c?.level as CourseInput["level"]) ?? "beginner", language: c?.language ?? "English", category: c?.category ?? "",
    status: (c?.status as CourseInput["status"]) ?? "draft", isPublic: c?.isPublic ?? true, priceLabel: c?.priceLabel ?? "",
    whatYouLearn: c?.whatYouLearn ?? [], mentorIds: c?.mentors.map((m) => m.id) ?? [], feePaise: c?.feePaise ?? 0n,
    certificateEnabled: c?.certificateEnabled ?? true, certificateTemplateId: c?.certificateTemplateId ?? "", certificateText: c?.certificateText ?? "",
  };
}

/**
 * All course fields; used on the course page and in the "new course" dialog.
 * onThumbnailChange, when given, takes over the thumbnail (the course page saves it right away).
 */
export function CourseForm({ value, onChange, compact, onThumbnailChange }: {
  value: CourseInput; onChange: (v: CourseInput) => void; compact?: boolean; onThumbnailChange?: (url: string) => void;
}) {
  const staff = useStaffOptions();
  const templates = useCertificateTemplateOptions();
  const defaultTemplate = templates.data?.find((t) => t.isDefault);
  const { me } = useSession();
  const set = <K extends keyof CourseInput>(k: K, v: CourseInput[K]) => onChange({ ...value, [k]: v });
  const learn = value.whatYouLearn ?? [];
  return (
    <div className="grid gap-4">
      <Field label="Title" required><Input required minLength={3} value={value.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Go Backend Mastery" /></Field>
      <Field label="Subtitle"><Input value={value.subtitle} onChange={(e) => set("subtitle", e.target.value)} placeholder="One line that sells the course" /></Field>
      {!compact && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Thumbnail" hint={onThumbnailChange ? "Saved as soon as it uploads · PNG, JPG, WEBP or GIF, up to 2 MB" : "PNG, JPG, WEBP or GIF, up to 2 MB"}>
              <ImageUpload value={value.thumbnailUrl} onChange={(u) => (onThumbnailChange ? onThumbnailChange(u) : set("thumbnailUrl", u))} />
            </Field>
            <div className="grid content-start gap-4">
              <Field label="URL slug" hint="Used in the public course link"><Input value={value.slug} pattern="[a-z0-9-]*" onChange={(e) => set("slug", e.target.value.toLowerCase())} placeholder="auto from title" /></Field>
              <Field label="Category"><Input value={value.category} onChange={(e) => set("category", e.target.value)} placeholder="Backend, Design…" /></Field>
              <Field label="Price label" hint="Shown on the website only"><Input value={value.priceLabel} onChange={(e) => set("priceLabel", e.target.value)} placeholder="₹4,999 or Free" /></Field>
              <Field label="Fee (₹)" hint="Course price for sales orders in MS Agent"><Input type="number" min={0} step="1" value={Number(value.feePaise ?? 0n) / 100 || ""} onChange={(e) => set("feePaise", BigInt(Math.round((Number(e.target.value) || 0) * 100)))} placeholder="0" /></Field>
            </div>
          </div>
          <Field label="Description" hint="Markdown supported"><Textarea rows={6} value={value.description} onChange={(e) => set("description", e.target.value)} /></Field>
          <Field label="What students will learn">
            <div className="grid gap-2">
              {learn.map((l, i) => (
                <div key={i} className="flex gap-2">
                  <Input value={l} onChange={(e) => set("whatYouLearn", learn.map((x, j) => (j === i ? e.target.value : x)))} />
                  <Button type="button" variant="ghost" size="icon" onClick={() => set("whatYouLearn", learn.filter((_, j) => j !== i))} aria-label="Remove"><X /></Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => set("whatYouLearn", [...learn, ""])}><Plus /> Add point</Button>
            </div>
          </Field>
          <div className="grid gap-4 rounded-lg border p-3 sm:grid-cols-[minmax(0,280px)_1fr]">
            <Field label="Certificate" hint="Given automatically when every task is approved">
              <Select
                value={value.certificateEnabled === false ? "off" : value.certificateTemplateId || ""}
                onChange={(e) => {
                  const v = e.target.value;
                  onChange({ ...value, certificateEnabled: v !== "off", certificateTemplateId: v === "off" ? value.certificateTemplateId : v });
                }}
              >
                <option value="">Default template{defaultTemplate ? ` (${defaultTemplate.name})` : ""}</option>
                {templates.data?.filter((t) => !t.isDefault).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                <option value="off">No certificate</option>
              </Select>
            </Field>
            <Field label="Certificate text" hint="Printed after the course name, e.g. what the course covered">
              <Textarea rows={2} maxLength={1000} disabled={value.certificateEnabled === false} value={value.certificateText ?? ""} onChange={(e) => set("certificateText", e.target.value)}
                placeholder="The course covered AI-assisted scriptwriting, AI image and video generation…" />
            </Field>
          </div>
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Level"><Select value={value.level} onChange={(e) => set("level", e.target.value as CourseInput["level"])}><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="all">All levels</option></Select></Field>
        <Field label="Language"><Input value={value.language} onChange={(e) => set("language", e.target.value)} /></Field>
        <Field label="Status"><Select value={value.status} onChange={(e) => set("status", e.target.value as CourseInput["status"])}><option value="draft">Draft (hidden)</option><option value="published">Published</option><option value="archived">Archived</option></Select></Field>
      </div>
      {!me?.scoped && (
        <Field label="Mentors" hint="Mentors with a scoped role only see their courses">
          <MultiSelect value={value.mentorIds ?? []} onChange={(v) => set("mentorIds", v)} options={(staff.data ?? []).map((s) => ({ value: s.id, label: s.name, hint: s.email }))} placeholder="Choose mentors" />
        </Field>
      )}
      <label className="flex items-center justify-between rounded-lg border p-3 text-sm">
        <span><span className="font-medium">Show on website</span><span className="block text-xs text-muted-foreground">Published public courses appear in the catalog</span></span>
        <Switch checked={value.isPublic} onCheckedChange={(v) => set("isPublic", v)} />
      </label>
    </div>
  );
}
