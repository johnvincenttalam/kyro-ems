import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Infinity as InfinityIcon,
  Lock,
  MailPlus,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { PageHero } from "@/shared/ui/PageHero";
import { StatCard } from "@/shared/ui/StatCard";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { InitialsAvatar } from "@/shared/ui/InitialsAvatar";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Switch } from "@/shared/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import { toast } from "@/shared/lib/toast";
import { cn, initials as monogram } from "@/shared/lib/utils";
import { settingsPath } from "@/shared/config/settings";
import { getModule, modules, type ModuleKey } from "@/shared/config/modules";
import { useCurrentCompany } from "@/entities/company";
import { getCurrentUser, setCurrentUser, useCurrentUser } from "@/entities/user";
import {
  ROLES,
  USER_STATUS_BADGE_VARIANT,
  USER_STATUS_LABEL,
  addInvitedUser,
  platformAsOf,
  roleDefs,
  setUserGrants,
  useRoster,
  type PlatformUser,
  type Role,
} from "@/entities/platform";

const BILLING_PATH = settingsPath("billing");

/**
 * Unlimited-seat user administration — and the place the two-gate model is
 * made legible.
 *
 * Granting a module the *company* never bought does nothing: `getModuleAccess`
 * returns `not-subscribed`, and that denial outranks the grant. So a module the
 * company doesn't subscribe to is shown locked here rather than as an inviting
 * switch that silently buys the user nothing — with the fix (Billing) one click
 * away, because that is where the actual blocker lives.
 *
 * Every row is a real credential (the three accounts on the sign-in screen, plus
 * anyone invited since), and every switch writes through the roster store — so
 * revoking Human Resource from the HR officer here and signing in as them
 * actually locks them out. Owner/Admin only; `RequireRole` guards the route.
 */
export default function UsersSettingsPage() {
  useDocumentTitle("Users & Roles · Settings");
  const company = useCurrentCompany();
  const signedIn = useCurrentUser();
  const subscribed = useMemo(
    () => company?.subscribedModules ?? [],
    [company],
  );

  // The tenant's people, live from the roster store — not page state. An edit
  // here is the same fact the next sign-in reads, which is the only reason these
  // switches mean anything (`entities/platform/roster.ts`).
  const users = useRoster();
  const [editing, setEditing] = useState<PlatformUser | null>(null);
  const [inviting, setInviting] = useState(false);

  const counts = users.reduce(
    (acc, u) => ({ ...acc, [u.status]: acc[u.status] + 1 }),
    { active: 0, invited: 0, suspended: 0 },
  );

  function saveGrants(user: PlatformUser, grants: ModuleKey[]) {
    setUserGrants(user.email, grants);

    // Editing your own row must land immediately, not at your next sign-in —
    // the sidebar and module selector read the *session*, so leaving it stale
    // would show an owner who just revoked their own Payroll a Payroll they can
    // still open.
    const me = getCurrentUser();
    if (me.email.toLowerCase() === user.email.toLowerCase()) {
      setCurrentUser({ ...me, grantedModules: grants });
    }

    toast.success({
      title: `Access updated for ${user.name}`,
      description:
        grants.length === 0
          ? "No systems granted — they can still reach their own settings."
          : `${grants.length} of ${modules.length} systems granted. Applies at their next sign-in.`,
    });
    setEditing(null);
  }

  function invite(email: string, role: Role, grants: ModuleKey[]) {
    const name = nameFromEmail(email);
    addInvitedUser({
      id: `USR-${String(users.length + 1).padStart(2, "0")}`,
      name,
      email,
      initials: monogram(name),
      hue: (users.length * 47) % 360,
      role,
      status: "invited",
      lastActive: `${platformAsOf}T00:00:00`,
      grantedModules: grants,
    });
    setInviting(false);
    toast.success({
      title: "Invitation sent",
      description: `${email} was invited as ${role}. Seats are unlimited — this doesn't change your bill.`,
    });
  }

  return (
    <>
      <PageHero
        eyebrow="Account"
        title="Users & Roles"
        description="Who can sign in, what role they hold, and which systems each of them can open. A grant you change here is what that account gets the next time it signs in."
        aside={
          <Button onClick={() => setInviting(true)}>
            <UserPlus className="h-4 w-4" />
            Invite user
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Users"
          value={String(users.length)}
          icon={Users}
          hint="Unlimited on your plan — no per-seat fees"
        />
        <StatCard
          label="Active"
          value={String(counts.active)}
          icon={UserCheck}
          tone="present"
        />
        <StatCard
          label="Invited"
          value={String(counts.invited)}
          icon={MailPlus}
          tone="late"
          hint="Awaiting first sign-in"
        />
        <StatCard
          label="Suspended"
          value={String(counts.suspended)}
          icon={Lock}
          tone="absent"
        />
      </div>

      {subscribed.length < modules.length ? (
        <Card className="mt-4">
          <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-late-muted">
                <InfinityIcon className="h-[18px] w-[18px] text-late-ink" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  Grants can't outrun the subscription
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Your company subscribes to{" "}
                  <span className="figure">{subscribed.length}</span> of{" "}
                  <span className="figure">{modules.length}</span> systems.
                  Granting one of the others to a person does nothing until it's
                  on the plan.
                </p>
              </div>
            </div>
            <Button variant="outline" asChild className="shrink-0">
              <Link to={BILLING_PATH}>Go to Billing</Link>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      <Card className="mt-4">
        <CardContent className="p-0">
          {users.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Users}
                title="No users yet"
                description="Invite someone to give them a login."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-5">User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last active</TableHead>
                    <TableHead>Granted systems</TableHead>
                    <TableHead className="pr-5 text-right">Access</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="pl-5">
                        <div className="flex items-center gap-2.5">
                          <InitialsAvatar
                            initials={u.initials}
                            hue={u.hue}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 truncate text-sm font-medium">
                              {u.name}
                              {u.email.toLowerCase() ===
                              signedIn.email.toLowerCase() ? (
                                <Badge variant="outline">You</Badge>
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-sm">
                          <ShieldCheck
                            className="h-4 w-4 text-muted-foreground"
                            aria-hidden
                          />
                          {u.role}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant={USER_STATUS_BADGE_VARIANT[u.status]}>
                          {USER_STATUS_LABEL[u.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="figure text-sm text-muted-foreground">
                        {u.lastActive.slice(0, 10)}
                      </TableCell>
                      <TableCell>
                        <GrantChips
                          grants={u.grantedModules}
                          subscribed={subscribed}
                        />
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditing(u)}
                        >
                          <SlidersHorizontal className="h-4 w-4" />
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <RolesReference />

      <GrantsDialog
        key={editing?.id ?? "no-user"}
        user={editing}
        subscribed={subscribed}
        onClose={() => setEditing(null)}
        onSave={saveGrants}
      />
      <InviteDialog
        open={inviting}
        subscribed={subscribed}
        onClose={() => setInviting(false)}
        onInvite={invite}
      />
    </>
  );
}

function GrantChips({
  grants,
  subscribed,
}: {
  grants: ModuleKey[];
  subscribed: ModuleKey[];
}) {
  if (grants.length === 0) {
    return <span className="text-xs text-muted-foreground">No systems granted</span>;
  }
  return (
    <div className="flex flex-wrap gap-1">
      {grants.map((key) => {
        const m = getModule(key);
        const live = subscribed.includes(key);
        return (
          <Badge
            key={key}
            variant={live ? "default" : "late"}
            title={
              live
                ? undefined
                : "Granted, but the company doesn't subscribe to this system"
            }
          >
            {!live ? <Lock className="h-3 w-3" aria-hidden /> : null}
            {m?.name ?? key}
          </Badge>
        );
      })}
    </div>
  );
}

/** The grant switch list, shared by the edit and invite dialogs. */
function ModuleGrantList({
  idPrefix,
  grants,
  subscribed,
  onChange,
}: {
  idPrefix: string;
  grants: ModuleKey[];
  subscribed: ModuleKey[];
  onChange: (grants: ModuleKey[]) => void;
}) {
  function toggle(key: ModuleKey, next: boolean) {
    onChange(next ? [...grants, key] : grants.filter((k) => k !== key));
  }

  return (
    <div className="divide-y divide-border rounded-lg border border-border">
      {modules.map((m) => {
        const locked = !subscribed.includes(m.key);
        const id = `${idPrefix}-${m.key}`;
        const Icon = m.icon;
        return (
          <div
            key={m.key}
            className={cn(
              "flex items-center gap-3 px-3.5 py-3",
              locked && "bg-muted/40",
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                locked ? "text-muted-foreground" : "text-foreground",
              )}
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <label
                htmlFor={id}
                className={cn(
                  "block truncate text-sm font-medium",
                  locked ? "text-muted-foreground" : "text-foreground",
                )}
              >
                {m.name}
              </label>
              {locked ? (
                <p className="mt-0.5 flex items-center gap-1 text-xs text-late-ink">
                  <Lock className="h-3 w-3 shrink-0" aria-hidden />
                  Not on the company's plan — a grant here would do nothing.
                </p>
              ) : null}
            </div>
            {locked ? (
              <Badge variant="late">Locked</Badge>
            ) : (
              <Switch
                id={id}
                checked={grants.includes(m.key)}
                onCheckedChange={(next) => toggle(m.key, next)}
                aria-label={`${grants.includes(m.key) ? "Revoke" : "Grant"} ${m.name}`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

function LockedHint({ subscribed }: { subscribed: ModuleKey[] }) {
  if (subscribed.length === modules.length) return null;
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      Locked systems aren't on your company's plan. Add them in{" "}
      <Link
        to={BILLING_PATH}
        className="font-medium text-foreground underline underline-offset-4"
      >
        Billing &amp; Subscription
      </Link>
      , then grant them here.
    </p>
  );
}

function GrantsDialog({
  user,
  subscribed,
  onClose,
  onSave,
}: {
  user: PlatformUser | null;
  subscribed: ModuleKey[];
  onClose: () => void;
  onSave: (user: PlatformUser, grants: ModuleKey[]) => void;
}) {
  // Remounted per user (keyed below), so the draft always starts from that
  // user's real grants rather than a stale one from the last row opened.
  const [draft, setDraft] = useState<ModuleKey[]>(user?.grantedModules ?? []);

  return (
    <Dialog open={user !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        {user ? (
          <>
            <DialogHeader>
              <DialogTitle>Module access — {user.name}</DialogTitle>
              <DialogDescription>
                {user.email} · {user.role}. A user only opens a system when the
                company subscribes to it{" "}
                <span className="font-medium text-foreground">and</span> it's
                granted here.
              </DialogDescription>
            </DialogHeader>

            <ModuleGrantList
              idPrefix={`grant-${user.id}`}
              grants={draft}
              subscribed={subscribed}
              onChange={setDraft}
            />
            <LockedHint subscribed={subscribed} />

            <DialogFooter>
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={() => onSave(user, draft)}>Save access</Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function InviteDialog({
  open,
  subscribed,
  onClose,
  onInvite,
}: {
  open: boolean;
  subscribed: ModuleKey[];
  onClose: () => void;
  onInvite: (email: string, role: Role, grants: ModuleKey[]) => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("Member");
  const [grants, setGrants] = useState<ModuleKey[]>([]);

  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite a user</DialogTitle>
          <DialogDescription>
            Seats are unlimited on every plan — inviting someone never changes
            what you pay.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-1.5">
            <label htmlFor="invite-email" className="text-sm font-medium text-foreground">
              Email
            </label>
            <Input
              id="invite-email"
              type="email"
              value={email}
              placeholder="name@company.com.ph"
              autoComplete="off"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="invite-role" className="text-sm font-medium text-foreground">
              Role
            </label>
            <Select value={role} onValueChange={(v) => setRole(v as Role)}>
              <SelectTrigger id="invite-role">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <p className="text-sm font-medium text-foreground">Module access</p>
            <ModuleGrantList
              idPrefix="invite-grant"
              grants={grants}
              subscribed={subscribed}
              onChange={setGrants}
            />
            <LockedHint subscribed={subscribed} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!valid}
            onClick={() => {
              onInvite(email, role, grants);
              setEmail("");
              setRole("Member");
              setGrants([]);
            }}
          >
            <MailPlus className="h-4 w-4" />
            Send invitation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RolesReference() {
  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle>What each role can do</CardTitle>
        <CardDescription>
          Roles decide the actions available; module grants decide where those
          actions apply.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {roleDefs.map((r) => (
          <div key={r.role} className="rounded-lg border border-border p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-muted-foreground" aria-hidden />
              <p className="text-sm font-semibold text-foreground">{r.role}</p>
            </div>
            <p className="mt-1 text-xs leading-snug text-muted-foreground">
              {r.summary}
            </p>
            <ul className="mt-3 space-y-1.5">
              {r.can.map((line) => (
                <li
                  key={line}
                  className="flex gap-2 text-xs leading-snug text-muted-foreground"
                >
                  <span
                    aria-hidden
                    className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground"
                  />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/** "juan.dela.cruz@company.com.ph" → "Juan Dela Cruz". */
function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? email;
  return (
    local
      .split(/[._-]+/)
      .filter(Boolean)
      .map((part) => part[0].toUpperCase() + part.slice(1))
      .join(" ") || email
  );
}
