import { useMemo, useState } from "react";
import {
  Activity,
  Archive,
  FileClock,
  Filter,
  ShieldAlert,
  X,
} from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { StatCard } from "@/shared/ui/StatCard";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { EmptyState } from "@/shared/ui/EmptyState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { cn } from "@/shared/lib/utils";
import { getModule, modules } from "@/shared/config/modules";
import {
  AUDIT_RETENTION_MONTHS,
  auditActions,
  auditActors,
  auditEvents,
  eventsToday,
  failedSignIns,
  isDestructiveEvent,
  recordsChangedThisWeek,
  type AuditEvent,
} from "@/entities/platform";

/** "any" is the unfiltered state; "account" collects the module-less events. */
const ANY = "any";
const ACCOUNT = "account";

/**
 * The proposal's "full audit trail".
 *
 * Every filter here narrows the same newest-first list — an audit log that
 * can't answer "what did this person do in Payroll last week?" in one screen is
 * a log nobody reads.
 */
export default function AuditSettingsPage() {
  useDocumentTitle("Audit Log · Settings");

  const [moduleFilter, setModuleFilter] = useState<string>(ANY);
  const [actorFilter, setActorFilter] = useState<string>(ANY);
  const [actionFilter, setActionFilter] = useState<string>(ANY);

  const actors = useMemo(() => auditActors(), []);
  const actions = useMemo(() => auditActions(), []);

  const filtered = useMemo(
    () =>
      auditEvents.filter((e) => {
        if (moduleFilter === ACCOUNT && e.module !== null) return false;
        if (moduleFilter !== ANY && moduleFilter !== ACCOUNT && e.module !== moduleFilter) {
          return false;
        }
        if (actorFilter !== ANY && e.actor !== actorFilter) return false;
        if (actionFilter !== ANY && e.action !== actionFilter) return false;
        return true;
      }),
    [moduleFilter, actorFilter, actionFilter],
  );

  const filtering =
    moduleFilter !== ANY || actorFilter !== ANY || actionFilter !== ANY;

  function clearFilters() {
    setModuleFilter(ANY);
    setActorFilter(ANY);
    setActionFilter(ANY);
  }

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Audit Log"
        description="Every action taken in this tenant — who did it, in which system, from where, and whether it worked."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Events today"
          value={String(eventsToday())}
          icon={Activity}
          hint="Recorded since midnight"
        />
        <StatCard
          label="Failed sign-ins"
          value={String(failedSignIns())}
          icon={ShieldAlert}
          tone="absent"
          hint="Across the retained trail"
        />
        <StatCard
          label="Records changed this week"
          value={String(recordsChangedThisWeek())}
          icon={FileClock}
          tone="late"
        />
        <StatCard
          label="Retention"
          value={`${AUDIT_RETENTION_MONTHS} months`}
          icon={Archive}
          hint="Then events roll off"
        />
      </div>

      <Card className="mt-4">
        <CardContent className="p-0">
          <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
            <Filter className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            <Select value={moduleFilter} onValueChange={setModuleFilter}>
              <SelectTrigger className="w-[200px]" aria-label="Filter by module">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All systems</SelectItem>
                <SelectItem value={ACCOUNT}>Account &amp; billing</SelectItem>
                {modules.map((m) => (
                  <SelectItem key={m.key} value={m.key}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={actorFilter} onValueChange={setActorFilter}>
              <SelectTrigger className="w-[200px]" aria-label="Filter by actor">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All users</SelectItem>
                {actors.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-[220px]" aria-label="Filter by action">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ANY}>All actions</SelectItem>
                {actions.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {filtering ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4" />
                Clear
              </Button>
            ) : null}

            <span className="ml-auto text-xs text-muted-foreground">
              <span className="figure">{filtered.length}</span> of{" "}
              <span className="figure">{auditEvents.length}</span> events
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={FileClock}
                title="No matching events"
                description="Nothing in the retained trail matches these filters. Clear one to widen the search."
                action={
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">Timestamp</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>System</TableHead>
                    <TableHead>Target</TableHead>
                    <TableHead>IP address</TableHead>
                    <TableHead className="pr-5">Result</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((e) => (
                    <EventRow key={e.id} event={e} />
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        The trail is append-only: entries can be read and exported, never edited
        or deleted, and they roll off after{" "}
        <span className="figure">{AUDIT_RETENTION_MONTHS}</span> months.
      </p>
    </>
  );
}

function EventRow({ event: e }: { event: AuditEvent }) {
  const m = e.module ? getModule(e.module) : undefined;
  const Icon = m?.icon;
  const flagged = isDestructiveEvent(e);

  return (
    <TableRow>
      <TableCell className="pl-5">
        <p className="figure text-sm">{e.timestamp.slice(0, 10)}</p>
        <p className="figure text-xs text-muted-foreground">
          {e.timestamp.slice(11, 19)}
        </p>
      </TableCell>
      <TableCell>
        <p className="text-sm font-medium">{e.actor}</p>
        <p className="figure text-xs text-muted-foreground">{e.actorId}</p>
      </TableCell>
      <TableCell>
        <span
          className={cn(
            "text-sm",
            flagged ? "font-medium text-absent-ink" : "text-foreground",
          )}
        >
          {e.action}
        </span>
      </TableCell>
      <TableCell>
        {m && Icon ? (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm">
            <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
            {m.name}
          </span>
        ) : (
          <span className="text-sm text-muted-foreground">Account</span>
        )}
      </TableCell>
      <TableCell className="max-w-[220px] truncate text-sm text-muted-foreground">
        {e.target}
      </TableCell>
      <TableCell className="figure text-sm text-muted-foreground">{e.ip}</TableCell>
      <TableCell className="pr-5">
        <Badge variant={e.result === "failed" ? "absent" : "present"}>
          {e.result === "failed" ? "Failed" : "Success"}
        </Badge>
      </TableCell>
    </TableRow>
  );
}
