import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractCodeLanguage,
  resolveCitationLink,
  sanitizeLinkHref,
} from '../src/features/web-dashboard/incidents/components/copilot/ai-markdown-utils.ts';

test('sanitizeLinkHref allows safe protocols and relative links', () => {
  assert.equal(sanitizeLinkHref('https://example.com/runbook'), 'https://example.com/runbook');
  assert.equal(sanitizeLinkHref('http://localhost:3000/incidents'), 'http://localhost:3000/incidents');
  assert.equal(sanitizeLinkHref('mailto:sre@example.com'), 'mailto:sre@example.com');
  assert.equal(sanitizeLinkHref('/incidents/INC-1'), '/incidents/INC-1');
  assert.equal(sanitizeLinkHref('#summary'), '#summary');
});

test('sanitizeLinkHref rejects unsafe or empty links', () => {
  assert.equal(sanitizeLinkHref('javascript:alert(1)'), null);
  assert.equal(sanitizeLinkHref('JAVASCRIPT:alert(1)'), null);
  assert.equal(sanitizeLinkHref('vbscript:msgbox(1)'), null);
  assert.equal(sanitizeLinkHref('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeLinkHref('//evil.example.com/phish'), null);
  assert.equal(sanitizeLinkHref(''), null);
  assert.equal(sanitizeLinkHref(undefined), null);
});

test('extractCodeLanguage parses language token case-insensitively', () => {
  assert.equal(extractCodeLanguage('language-mermaid'), 'mermaid');
  assert.equal(extractCodeLanguage('hljs language-PromQL'), 'promql');
  assert.equal(extractCodeLanguage('language-typescript extra'), 'typescript');
  assert.equal(extractCodeLanguage('no-lang-class'), null);
  assert.equal(extractCodeLanguage(undefined), null);
});

test('resolveCitationLink classifies web, incident, asset, runbook, and unsafe links', () => {
  const web = resolveCitationLink({
    doc_id: 'postgresql.org',
    title: 'PostgreSQL Tuning',
    source: 'web',
    source_uri: 'https://www.postgresql.org/docs/current/runtime-config-resource.html',
  });
  assert.equal(web.kind, 'web');
  assert.equal(web.external, true);
  assert.equal(web.domain, 'postgresql.org');
  assert.equal(
    web.href,
    'https://www.postgresql.org/docs/current/runtime-config-resource.html'
  );

  const inc = resolveCitationLink({
    doc_id: 'inc-123',
    title: 'High CPU on LENOVO CHENIEE 01',
    source: 'incident',
  });
  assert.equal(inc.kind, 'incident');
  assert.equal(inc.external, false);
  assert.equal(inc.href, '/incidents/inc-123');

  const asset = resolveCitationLink({
    doc_id: 'asset-1',
    title: 'LENOVO CHENIEE 01',
    source: 'asset',
    source_uri: '/assets',
  });
  assert.equal(asset.kind, 'asset');
  assert.equal(asset.href, '/assets');

  const runbook = resolveCitationLink({
    doc_id: 'RB-OOM-01',
    title: 'OOMKilled Runbook',
  });
  assert.equal(runbook.kind, 'runbook');
  assert.equal(runbook.href, null);

  const unsafe = resolveCitationLink({
    doc_id: 'bad',
    title: 'XSS attempt',
    source_uri: 'javascript:alert(1)',
  });
  assert.equal(unsafe.href, null);
  assert.equal(unsafe.kind, 'runbook');
});
