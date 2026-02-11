import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            Help and Disclaimer
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Shieldify IP Anti-Piracy Portal is a workflow management tool for handling alleged
            infringement reports and reporting outcomes.
          </p>
        </div>
        <Button asChild variant="secondary">
          <Link href="/">Back</Link>
        </Button>
      </div>

      <div className="mt-8 grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Disclaimer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              This portal does not provide legal advice. It helps customers and
              administrators organize and track reports of alleged infringement,
              reported URLs, communications, and deadlines.
            </p>
            <p>
              Do not use this portal to access infringing content, bypass
              restrictions, evade enforcement, or collect private data. The
              product is designed for compliance-oriented workflow management.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Support</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              For account access, organization setup, or operational questions,
              contact your administrator or support team.
            </p>
            <p>
              If you believe a report was submitted in error, use the case detail
              view to review the reported URLs and supporting description, then
              follow your internal escalation process.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
