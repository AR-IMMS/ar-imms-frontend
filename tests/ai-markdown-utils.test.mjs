import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractCodeLanguage,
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
