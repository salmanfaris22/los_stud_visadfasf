"use client";
import * as React from "react";
import { FileText, Link2, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { errorMessage, uploadFile } from "@lms/api-client";
import { Button, Input, toast } from "@lms/ui";
import { api } from "@/lib/api";

export type ResourceDraft = { key: string; title: string; url: string; kind: "link" | "file"; uploading?: boolean };

export const MAX_RESOURCES = 30;
const newKey = () => Math.random().toString(36).slice(2);

/** Turns saved resources into editable rows. */
export function toDrafts(list: { title: string; url: string; kind: string }[] = []): ResourceDraft[] {
  return list.map((r) => ({ key: newKey(), title: r.title, url: r.url, kind: r.kind === "file" ? "file" : "link" }));
}

/** Links and files shown to students under the video (slides, templates, prompt packs...). */
export function ResourcesEditor({ value, onChange }: { value: ResourceDraft[]; onChange: React.Dispatch<React.SetStateAction<ResourceDraft[]>> }) {
  const fileInput = React.useRef<HTMLInputElement>(null);
  const patch = (key: string, p: Partial<ResourceDraft>) => onChange((list) => list.map((r) => (r.key === key ? { ...r, ...p } : r)));
  const remove = (key: string) => onChange((list) => list.filter((r) => r.key !== key));
  const full = value.length >= MAX_RESOURCES;

  const addLink = () => onChange((list) => [...list, { key: newKey(), title: "", url: "", kind: "link" }]);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const room = MAX_RESOURCES - value.length;
    Array.from(files).slice(0, Math.max(room, 0)).forEach((file) => {
      const key = newKey();
      const title = file.name.replace(/\.[^.]+$/, "");
      onChange((list) => [...list, { key, title, url: "", kind: "file", uploading: true }]);
      uploadFile(api, file, "resource")
        .then((u) => patch(key, { url: u.url, uploading: false }))
        .catch((e) => {
          toast.error(`${file.name}: ${errorMessage(e)}`);
          remove(key);
        });
    });
    if (files.length > room) toast.error(`Up to ${MAX_RESOURCES} resources per video`);
  };

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Resources</span>
        <span className="text-xs text-muted-foreground">{value.length}/{MAX_RESOURCES}</span>
      </div>
      <p className="text-xs text-muted-foreground">Links and files students get with this lesson: slides, templates, prompt packs, downloads.</p>

      {value.length > 0 && (
        <ul className="grid gap-2">
          {value.map((r) => (
            <li key={r.key} className="flex items-start gap-2 rounded-lg border p-2">
              <span className="mt-2 grid size-5 shrink-0 place-items-center text-muted-foreground">
                {r.uploading ? <Loader2 className="size-4 animate-spin" /> : r.kind === "file" ? <FileText className="size-4" /> : <Link2 className="size-4" />}
              </span>
              <div className="grid min-w-0 flex-1 gap-1.5">
                <Input aria-label="Resource title" placeholder="Title, e.g. Lesson slides" value={r.title} maxLength={200} onChange={(e) => patch(r.key, { title: e.target.value })} />
                {r.kind === "link" ? (
                  <Input aria-label="Resource link" type="url" placeholder="https://…" value={r.url} maxLength={1000} onChange={(e) => patch(r.key, { url: e.target.value })} />
                ) : (
                  <span className="truncate px-1 text-xs text-muted-foreground">{r.uploading ? "Uploading…" : "File uploaded"}</span>
                )}
              </div>
              <Button type="button" variant="ghost" size="icon" aria-label="Remove resource" onClick={() => remove(r.key)}><Trash2 /></Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={addLink} disabled={full}><Plus /> Add link</Button>
        <Button type="button" variant="outline" size="sm" onClick={() => fileInput.current?.click()} disabled={full}><Upload /> Upload file</Button>
        <input ref={fileInput} type="file" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
      </div>
    </div>
  );
}

/** What gets saved: filled-in rows only. */
export function readyResources(list: ResourceDraft[]) {
  return list.filter((r) => !r.uploading && r.title.trim() && r.url.trim()).map((r) => ({ title: r.title.trim(), url: r.url.trim(), kind: r.kind }));
}

/** Rows the admin started but did not finish (title or link missing). */
export function unfinishedResources(list: ResourceDraft[]) {
  return list.filter((r) => !r.uploading && (!r.title.trim() || !r.url.trim())).length;
}
