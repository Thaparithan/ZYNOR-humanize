import React, { useEffect, useState } from 'react';
import { Download, FileBarChart } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { api } from '../../services/apiClient';

export function AdminReportsPage() {
  const [report, setReport] = useState(null);

  useEffect(() => {
    api
      .get('/api/v1/admin/reports')
      .then((res) => setReport(res))
      .catch(() => {});
  }, []);

  const downloadJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zynor-platform-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-txt-main">Platform Reports</h1>
          <p className="mt-1 text-sm text-txt-secondary">
            Operational summaries covering adoption, routing resilience, and provider activity.
          </p>
        </div>
        <Button onClick={downloadJson} disabled={!report}>
          <Download className="h-4 w-4" />
          Export JSON Report
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileBarChart className="h-5 w-5 text-brand-secondary" />
            Executive Summary Snapshot
          </CardTitle>
          <CardDescription>
            Generated: {report?.generatedAt ? new Date(report.generatedAt).toLocaleString() : 'Loading…'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="max-h-96 overflow-auto rounded-xl border border-border-subtle bg-bg-secondary p-4 font-mono text-xs text-txt-secondary">
            {report ? JSON.stringify(report, null, 2) : 'Loading report…'}
          </pre>
        </CardContent>
      </Card>
    </div>
  );
}
