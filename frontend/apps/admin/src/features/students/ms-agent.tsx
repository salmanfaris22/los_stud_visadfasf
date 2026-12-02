"use client";
import * as React from "react";
import Link from "next/link";
import { Check, Copy, Lock, LockOpen, Send, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { type MsAgentStudent, MsAgentService, useRpcMutation, useRpcQuery } from "@lms/api-client";
import {
  Badge, Button, Card, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, EmptyState, Field, Input, MultiSelect, Pagination,
  SearchInput, Select, Skeleton, StatusBadge, TBody, TD, TH, THead, TR, Table, Textarea, formatDate, timeAgo, toast,
} from "@lms/ui";

import { feedback } from "@/lib/feedback";
import { Can } from "@/lib/session";
import { useCourseOptions } from "@/features/common/options";

const inr = (p?: bigint | number) => "₹" + (Number(p ?? 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** Count of students waiting for approval, for the tab label. */
export function useMsAgentPending() {
  const c = useRpcQuery(MsAgentService.method.getMsAgentCounts, {}, { refetchInterval: 60_000 });
  return c.data?.counts?.pending ?? 0;
}

function LockBadge({ s }: { s: MsAgentStudent }) {
  if (s.status !== "approved") return null;
  return s.locked ? <Badge variant="destructive"><Lock className="size-3" /> Locked</Badge> : <Badge variant="success"><LockOpen className="size-3" /> Open</Badge>;
}

/** Students pushed from the MS Agent CRM after a payment. Pending → admin checks courses → approve. */
export function MsAgentStudents() {
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState("pending");
  const [page, setPage] = React.useState(1);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const list = useRpcQuery(MsAgentService.method.listMsAgentStudents, { q: q || undefined, status: status || undefined, page, perPage: 20 });

  return (
    <Card className="p-4">
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Name, email, phone or order…" />
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="">All</option>
        </Select>
      </div>
      {list.isLoading ? <Skeleton className="h-72" /> : list.data?.items.length === 0 ? (
        <EmptyState icon={<Send />} title={status === "pending" ? "Nothing waiting" : "No students here"} description="Students appear here when sales staff press “Push to LMS” on a paid order in MS Agent." />
      ) : (
        <Table>
          <THead><TR><TH>Student</TH><TH>Order</TH><TH>Courses</TH><TH>Paid / total</TH><TH>Next due</TH><TH>Status</TH><TH>Pushed</TH></TR></THead>
          <TBody>
            {list.data?.items.map((s) => (
              <TR key={s.id} className="cursor-pointer" onClick={() => setOpenId(s.id)}>
                <TD>
                  <span className="block truncate font-medium">{s.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{s.email || s.phone}</span>
                </TD>
                <TD className="text-xs"><span className="font-mono">{s.orderCode || "—"}</span><span className="block text-muted-foreground">{s.staffName}</span></TD>
                <TD className="max-w-56 truncate text-xs">{s.courses.map((c) => c.title).join(", ") || "—"}</TD>
                <TD className="text-xs">{inr(s.paidPaise + s.pendingPaise)} / {inr(s.totalPaise)}</TD>
                <TD className="text-xs">{s.duePaise > 0n ? <>{inr(s.duePaise)}<span className="block text-muted-foreground">{s.dueOn ? formatDate(s.dueOn) : "no date"}</span></> : <span className="text-muted-foreground">Paid in full</span>}</TD>
                <TD><div className="flex flex-wrap gap-1"><StatusBadge status={s.status} /><LockBadge s={s} />{s.studentCode && <Badge variant="outline" className="font-mono">{s.studentCode}</Badge>}</div></TD>
                <TD className="text-xs text-muted-foreground">{timeAgo(s.lastPushAt)}{s.pushCount > 1 && <span className="block">{s.pushCount} pushes</span>}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
      {list.data && <Pagination page={page} perPage={list.data.perPage} total={list.data.total} onPage={setPage} />}
      {openId && <MsAgentDialogLoader id={openId} onClose={() => setOpenId(null)} />}
    </Card>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return <div className="flex justify-between gap-4 py-1 text-sm"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{v || "—"}</span></div>;
}

function MsAgentDialogLoader({ id, onClose }: { id: string; onClose: () => void }) {
  const one = useRpcQuery(MsAgentService.method.getMsAgentStudent, { id });
  const s = one.data?.student;
  return s ? <MsAgentDialog key={s.id} s={s} onClose={onClose} /> : null;
}

function MsAgentDialog({ s, onClose }: { s: MsAgentStudent; onClose: () => void }) {
  const qc = useQueryClient();
  const courses = useCourseOptions();
  const [form, setForm] = React.useState({ name: s.name, email: s.email, phone: s.phone, password: "" });
  const [courseIds, setCourseIds] = React.useState<string[]>(s.courses.map((c) => c.id));
  const [rejecting, setRejecting] = React.useState(false);
  const [note, setNote] = React.useState("");
  const approve = useRpcMutation(MsAgentService.method.approveMsAgentStudent, feedback(qc, "Student approved", [MsAgentService]));
  const reject = useRpcMutation(MsAgentService.method.rejectMsAgentStudent, feedback(qc, "Rejected", [MsAgentService], onClose));
  const lock = useRpcMutation(MsAgentService.method.setMsAgentLock, feedback(qc, null, [MsAgentService]));
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const pending = s.status === "pending";
  const phoneDigits = form.phone.replace(/\D/g, "");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    approve.mutate({ id: s.id, input: { name: form.name, email: form.email, phone: form.phone, password: form.password || undefined, courseIds } });
  };
  const copy = (t: string) => { void navigator.clipboard.writeText(t); toast.success("Copied"); };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent size="lg">
        <DialogHeader><DialogTitle className="flex items-center gap-2">{s.name} <StatusBadge status={s.status} /><LockBadge s={s} /></DialogTitle></DialogHeader>
        <div className="grid gap-x-8 sm:grid-cols-2">
          <div>
            <Row k="Order" v={s.orderCode} />
            <Row k="Sales staff" v={s.staffName} />
            <Row k="Age / gender" v={[s.age || "", s.gender].filter(Boolean).join(" · ")} />
            <Row k="Country" v={s.country} />
            <Row k="CRM lead" v={`#${s.crmLeadId}`} />
          </div>
          <div>
            <Row k="Total" v={inr(s.totalPaise)} />
            <Row k="Paid" v={inr(s.paidPaise)} />
            {s.pendingPaise > 0n && <Row k="Payment in check" v={inr(s.pendingPaise)} />}
            <Row k="Still due" v={s.duePaise > 0n ? <span className="text-destructive">{inr(s.duePaise)}</span> : "Nothing"} />
            <Row k="Next due date" v={s.dueOn ? formatDate(s.dueOn) : ""} />
          </div>
        </div>
        {s.duePaise > 0n && s.dueOn && <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">The whole account locks the day after {formatDate(s.dueOn)} if MS Agent hasn&apos;t pushed a new payment by then. A new push unlocks it.</p>}

        {s.status === "approved" ? (
          <div className="grid gap-3 rounded-2xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm">Student <Link href={s.studentId ? `/students/${s.studentId}` : "#"} className="font-mono font-semibold underline">{s.studentCode}</Link></span>
              <Can module="students" action="edit">
                <Button size="sm" variant="outline" disabled={lock.isPending} onClick={() => lock.mutate({ id: s.id, locked: !s.locked })}>{s.locked ? <><LockOpen /> Unlock</> : <><Lock /> Lock</>}</Button>
              </Can>
            </div>
            <Row k="Sign-in email" v={s.email} />
            {s.tempPassword && (
              <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">First password</span>
                <button type="button" onClick={() => copy(s.tempPassword)} className="flex items-center gap-1 font-mono font-semibold">{s.tempPassword} <Copy className="size-3.5" /></button></div>
            )}
            <Row k="Courses" v={s.courses.map((c) => c.title).join(", ")} />
          </div>
        ) : s.status === "rejected" ? (
          <p className="text-sm text-muted-foreground">Rejected{s.note ? `: ${s.note}` : ""}. If MS Agent pushes this student again, they come back as pending.</p>
        ) : rejecting ? (
          <div className="grid gap-3">
            <Field label="Why reject? (optional)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} /></Field>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setRejecting(false)}>Back</Button>
              <Button variant="destructive" disabled={reject.isPending} onClick={() => reject.mutate({ id: s.id, note })}><X /> Reject</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required><Input required minLength={2} value={form.name} onChange={set("name")} /></Field>
              <Field label="Email (sign-in)" required><Input type="email" required value={form.email} onChange={set("email")} /></Field>
              <Field label="Phone"><Input value={form.phone} onChange={set("phone")} /></Field>
              <Field label="First password" hint={phoneDigits.length >= 8 ? `Empty = phone number (${phoneDigits})` : "Empty = a random code"}>
                <Input minLength={8} value={form.password} onChange={set("password")} placeholder={phoneDigits.length >= 8 ? phoneDigits : "auto"} autoComplete="off" />
              </Field>
            </div>
            <Field label="Courses to enroll" hint="Sent from the MS Agent order. Change them if needed." required>
              <MultiSelect options={(courses.data ?? []).map((c) => ({ value: c.id, label: c.title }))} value={courseIds} onChange={setCourseIds} placeholder="Choose courses…" />
            </Field>
            <DialogFooter>
              <Can module="students" action="edit"><Button type="button" variant="ghost" onClick={() => setRejecting(true)}>Reject</Button></Can>
              <Can module="students" action="create"><Button type="submit" disabled={approve.isPending || courseIds.length === 0}><Check /> Approve &amp; create student</Button></Can>
            </DialogFooter>
          </form>
        )}
        {!pending && <p className="text-xs text-muted-foreground">Last push {timeAgo(s.lastPushAt)}{s.reviewedAt ? ` · reviewed ${formatDate(s.reviewedAt)}` : ""}</p>}
      </DialogContent>
    </Dialog>
  );
}
