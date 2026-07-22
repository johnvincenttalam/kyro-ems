import {
  Banknote,
  Building2,
  CalendarRange,
  FolderKanban,
  Globe,
  Landmark,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Users,
} from "lucide-react";
import { PageHeader } from "@/shared/ui/PageHeader";
import { StatCard } from "@/shared/ui/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { useDocumentTitle } from "@/shared/lib/use-document-title";
import {
  company,
  companyStats,
  headcountByDepartment,
} from "@/entities/payroll";
import { pesoK } from "@/shared/lib/currency";

export default function CompanyProfilePage() {
  useDocumentTitle("Company Profile");
  const stats = companyStats();
  const depts = headcountByDepartment();

  return (
    <>
      <PageHeader
        eyebrow="Organization"
        title="Company Profile"
        description="Your company details, employer registration numbers, and payroll configuration."
        actions={
          <Button variant="outline">
            <Pencil className="h-4 w-4" />
            Edit Profile
          </Button>
        }
      />

      {/* Company header card */}
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <img
            src="/images/logo-mark.svg"
            alt="Company logo"
            className="h-16 w-16 rounded-xl shadow-soft"
          />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-xl font-semibold tracking-tight">
              {company.name}
            </h2>
            <p className="text-sm text-muted-foreground">{company.legalName}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge variant="default">{company.industry}</Badge>
              <Badge variant="secondary">Est. {company.founded}</Badge>
            </div>
          </div>
          <div className="shrink-0 text-sm text-muted-foreground">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> {company.address}
            </p>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Employees" value={String(stats.employees)} icon={Users} />
        <StatCard
          label="Departments"
          value={String(stats.departments)}
          icon={Building2}
          tone="primary"
        />
        <StatCard
          label="Active Projects"
          value={String(stats.activeProjects)}
          icon={FolderKanban}
          tone="late"
        />
        <StatCard
          label="Monthly Payroll"
          value={pesoK(stats.monthlyPayroll)}
          icon={Banknote}
          tone="present"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* Company information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              Company Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Row icon={Building2} label="Legal Name" value={company.legalName} />
            <Row icon={MapPin} label="Address" value={company.address} />
            <Row icon={Phone} label="Phone" value={company.phone} />
            <Row icon={Mail} label="Email" value={company.email} />
            <Row icon={Globe} label="Website" value={company.website} />
          </CardContent>
        </Card>

        {/* Government registration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-primary" />
              Employer Registration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Row icon={Landmark} label="SSS Employer No." value={company.sssEmployerNo} />
            <Row icon={Landmark} label="PhilHealth Employer No." value={company.philhealthEmployerNo} />
            <Row icon={Landmark} label="Pag-IBIG Employer No." value={company.pagibigEmployerNo} />
            <Row icon={Landmark} label="BIR TIN" value={company.tin} />
            <Row icon={Landmark} label="RDO" value={company.rdo} />
          </CardContent>
        </Card>

        {/* Departments */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              Departments
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {depts.map((d) => (
              <div
                key={d.department}
                className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
              >
                {/* The name shrinks and truncates; the count never does. Without
                    min-w-0 the department name refuses to shrink below its own
                    text and pushes the badge off the right edge of a phone. */}
                <span className="min-w-0 truncate font-medium text-foreground">
                  {d.department}
                </span>
                <Badge variant="secondary" className="figure shrink-0">
                  {d.count} staff
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Payroll settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarRange className="h-4 w-4 text-primary" />
              Payroll Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Row icon={CalendarRange} label="Pay Schedule" value={company.paySchedule} />
            <Row icon={CalendarRange} label="Pay Dates" value={company.cutoffNote} />
            <Row icon={Banknote} label="Currency" value={company.currency} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function Row({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Building2;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
          {label}
        </p>
        <p className="truncate text-sm font-medium text-foreground">{value}</p>
      </div>
    </div>
  );
}
