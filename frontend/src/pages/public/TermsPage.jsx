import React, { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { DEFAULT_TERMS_OF_SERVICE } from '../../config/legalContent';
import { api } from '../../services/apiClient';

export function TermsPage() {
  const [terms, setTerms] = useState(DEFAULT_TERMS_OF_SERVICE);

  useEffect(() => {
    api
      .get('/api/v1/public/legal', { requireAuth: false })
      .then((res) => {
        if (res?.termsOfService?.sections?.length) {
          setTerms(res.termsOfService);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
      <Badge variant="purple">
        <FileText className="h-3.5 w-3.5" />
        Legal Agreement
      </Badge>
      <h1 className="mt-4 text-3xl font-extrabold text-txt-main sm:text-4xl">Terms of Service</h1>
      <p className="mt-2 text-sm text-txt-secondary">
        ZYNOR HUMANIZE by ZYNOR TECH • Last updated: {terms.lastUpdated}
      </p>

      <div className="mt-8 space-y-4">
        {terms.sections.map((section) => (
          <Card key={section.title}>
            <CardContent className="space-y-2">
              <h2 className="text-base font-semibold text-txt-main">{section.title}</h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-txt-secondary">
                {section.body}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
