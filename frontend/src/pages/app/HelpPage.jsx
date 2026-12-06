import React from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, GraduationCap, ShieldCheck, GitBranch, BookOpen } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function HelpPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-txt-main">Help & Support</h1>
        <p className="mt-1 text-sm text-txt-secondary">
          Troubleshooting guides, BYOK setup documentation, and ZYNOR TECH support resources.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card hover>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-brand-secondary" />
              API Learning Centre
            </CardTitle>
            <CardDescription>
              Step-by-step instructions to get an OpenRouter (:free), Google Gemini, or Anthropic key.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/app/api-learning">
              <Button variant="secondary">Open API Learning Centre</Button>
            </Link>
          </CardContent>
        </Card>

        <Card hover>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitBranch className="h-5 w-5 text-brand-secondary" />
              Failover & Rate Limit Diagnostics
            </CardTitle>
            <CardDescription>
              Inspect exact failure reasons, cooldown skips, and winning models for every request.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/app/routing-history">
              <Button variant="secondary">Open Routing History</Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-brand-secondary" />
              Common Error Resolutions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs text-txt-secondary">
            <p>
              <strong className="text-txt-main">Invalid API Key:</strong> Replace the key in API Keys
              and verify there are no leading/trailing spaces or expired dates.
            </p>
            <p>
              <strong className="text-txt-main">All Free Options Exhausted:</strong> Wait for
              provider quota reset or connect a second free provider (e.g., Google Gemini alongside OpenRouter).
            </p>
            <p>
              <strong className="text-txt-main">Paid Model Blocked:</strong> Enable Allow Paid Model
              Fallback in Settings only after confirming your provider credit limit.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-brand-secondary" />
              FAQ & Legal Policies
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link to="/faq">
              <Button variant="secondary" size="sm">
                <HelpCircle className="h-4 w-4" />
                FAQ
              </Button>
            </Link>
            <Link to="/privacy">
              <Button variant="secondary" size="sm">Privacy Policy</Button>
            </Link>
            <Link to="/terms">
              <Button variant="secondary" size="sm">Terms of Service</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
