import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAiChatSseBlock } from '../src/services/ai-chat/ai-chat-stream-parser.ts';
import {
  applyAiChatSseFrame,
  createEmptyTurn,
  hydrateTurnFromRun,
} from '../src/services/ai-chat/ai-chat-timeline-reducer.ts';

test('parseAiChatSseBlock keeps durable id and ignores keepalive comments', () => {
  assert.equal(parseAiChatSseBlock(': keepalive'), null);

  const durable = parseAiChatSseBlock(
    [
      'id: 4',
      'event: tool_start',
      'data: {"seq":4,"run_id":"run-1","session_id":"sess-1","summary":"Running","payload":{"call_id":"c1","tool":"list_node_incidents","args_preview":{"asset_ref":"node:chennie"}},"timestamp":"2027-01-01T00:00:01Z"}',
    ].join('\n')
  );
  assert.ok(durable);
  assert.equal(durable.id, '4');
  assert.equal(durable.seq, 4);
  assert.equal(durable.event, 'tool_start');

  const delta = parseAiChatSseBlock(
    [
      'event: answer.delta',
      'data: {"seq":null,"run_id":"run-1","session_id":"sess-1","summary":"","payload":{"turn":2,"delta":"Phát hiện lỗi OOMKilled"},"timestamp":"2027-01-01T00:00:02Z"}',
    ].join('\n')
  );
  assert.ok(delta);
  assert.equal(delta.id, null);
  assert.equal(delta.seq, null);
  assert.equal(delta.payload.delta, 'Phát hiện lỗi OOMKilled');
});

test('applyAiChatSseFrame builds thinking, matched tool cards, answer delta, and final lock', () => {
  let turns = [
    createEmptyTurn({
      run_id: 'run-1',
      session_id: 'sess-1',
      userMessage: 'Investigate node-chennie',
    }),
  ];

  const frames = [
    {
      id: '2',
      event: 'run_start',
      seq: 2,
      run_id: 'run-1',
      session_id: 'sess-1',
      summary: 'Analyzing',
      payload: { intent: 'incident_investigation' },
      timestamp: '2027-01-01T00:00:01.000Z',
    },
    {
      id: null,
      event: 'thinking.delta',
      seq: null,
      run_id: 'run-1',
      session_id: 'sess-1',
      summary: '',
      payload: { turn: 1, delta: 'Checking history ' },
      timestamp: '2027-01-01T00:00:01.200Z',
    },
    {
      id: null,
      event: 'thinking.delta',
      seq: null,
      run_id: 'run-1',
      session_id: 'sess-1',
      summary: '',
      payload: { turn: 1, delta: 'and metrics.' },
      timestamp: '2027-01-01T00:00:02.400Z',
    },
    {
      id: '3',
      event: 'tool_start',
      seq: 3,
      run_id: 'run-1',
      session_id: 'sess-1',
      summary: 'Running list_node_incidents',
      payload: {
        call_id: 'call-1',
        tool: 'list_node_incidents',
        args_preview: { asset_ref: 'node:chennie' },
      },
      timestamp: '2027-01-01T00:00:02.500Z',
    },
    {
      id: '4',
      event: 'tool_end',
      seq: 4,
      run_id: 'run-1',
      session_id: 'sess-1',
      summary: 'Done',
      payload: {
        call_id: 'call-1',
        tool: 'list_node_incidents',
        ok: true,
        duration_ms: 118,
        result_summary: 'Tìm thấy 3 sự cố',
      },
      timestamp: '2027-01-01T00:00:02.618Z',
    },
    {
      id: null,
      event: 'answer.delta',
      seq: null,
      run_id: 'run-1',
      session_id: 'sess-1',
      summary: '',
      payload: { turn: 2, delta: 'Likely OOMKilled ' },
      timestamp: '2027-01-01T00:00:03.000Z',
    },
    {
      id: '5',
      event: 'answer.final',
      seq: 5,
      run_id: 'run-1',
      session_id: 'sess-1',
      summary: 'Completed',
      payload: {
        answer: 'Likely OOMKilled on pg-primary.',
        detected_intent: 'incident_investigation',
        status: 'ok',
        citations: [{ doc_id: 'RB-OOM-04', title: 'OOM Runbook' }],
        missing_data: ['host.thermal'],
      },
      timestamp: '2027-01-01T00:00:03.500Z',
    },
  ];

  for (const frame of frames) {
    turns = applyAiChatSseFrame(turns, frame);
  }

  const turn = turns[0];
  assert.equal(turn.status, 'COMPLETED');
  assert.equal(turn.thinkingText, 'Checking history and metrics.');
  assert.equal(turn.thinkingDurationMs, 1200);
  assert.equal(turn.toolCards.length, 1);
  assert.equal(turn.toolCards[0].status, 'done');
  assert.equal(turn.toolCards[0].duration_ms, 118);
  assert.equal(turn.toolCards[0].result_summary, 'Tìm thấy 3 sự cố');
  assert.equal(turn.isStreamingAnswer, false);
  assert.equal(turn.answerMarkdown, 'Likely OOMKilled on pg-primary.');
  assert.deepEqual(turn.missingData, ['host.thermal']);
  assert.equal(turn.citations[0].doc_id, 'RB-OOM-04');
});

test('hydrateTurnFromRun reconstructs durable milestones after reload', () => {
  const turn = hydrateTurnFromRun({
    run_id: 'run-9',
    session_id: 'sess-9',
    status: 'COMPLETED',
    message: 'Check node-a',
    answer: 'All healthy.',
    detected_intent: 'metric_health_check',
    response_payload: {
      status: 'degraded',
      citations: [{ doc_id: 'RB-01' }],
      missing_data: ['host.thermal'],
    },
    error: null,
    events: [
      {
        seq: 1,
        event: 'tool_start',
        summary: 'Checking metrics',
        payload: { call_id: 'tc-1', tool: 'query_metrics_catalog' },
        timestamp: '2027-01-01T00:00:01Z',
      },
      {
        seq: 2,
        event: 'tool_end',
        summary: 'Done',
        payload: {
          call_id: 'tc-1',
          tool: 'query_metrics_catalog',
          ok: true,
          duration_ms: 85,
          result_summary: '4 nhóm metric',
        },
        timestamp: '2027-01-01T00:00:02Z',
      },
    ],
    created_at: '2027-01-01T00:00:00Z',
    updated_at: '2027-01-01T00:00:03Z',
  });

  assert.equal(turn.status, 'COMPLETED');
  assert.equal(turn.answerStatus, 'degraded');
  assert.equal(turn.toolCards.length, 1);
  assert.equal(turn.toolCards[0].status, 'done');
  assert.equal(turn.answerMarkdown, 'All healthy.');
  assert.deepEqual(turn.missingData, ['host.thermal']);
});
