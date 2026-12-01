"use client";
import * as React from "react";
import { CheckCircle2, Send } from "lucide-react";
import { errorMessage, SiteService, useRpcMutation } from "@lms/api-client";
import { Button, Field, Input, Textarea } from "@lms/ui";

/** Enquiry form → creates a lead in the admin panel and emails the school. */
export function LeadForm({ courseId, source = "website", compact }: { courseId?: string; source?: string; compact?: boolean }) {
  const [f, setF] = React.useState({ name: "", email: "", phone: "", message: "" });
  const send = useRpcMutation(SiteService.method.sendEnquiry);
  if (send.isSuccess) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-[20px] border bg-success/10 p-8 text-center text-success">
        <CheckCircle2 className="size-8" /><p className="font-semibold">Thanks, {f.name.split(" ")[0]}!</p><p className="text-sm">{send.data.message}</p>
      </div>
    );
  }
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); send.mutate({ input: { ...f, courseId, source } }); }}>
      <div className={compact ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"}>
        <Field label="Your name" required><Input required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Phone / WhatsApp" required><Input type="tel" required minLength={8} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
      </div>
      <Field label="Email" required><Input type="email" required maxLength={200} autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Your enquiry" required><Textarea required minLength={3} maxLength={3000} rows={compact ? 3 : 5} placeholder="Which course are you interested in, and what would you like to know?" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
      {send.error && <p className="text-sm text-destructive">{errorMessage(send.error)}</p>}
      <Button type="submit" size="lg" loading={send.isPending}><Send /> Send enquiry</Button>
    </form>
  );
}
