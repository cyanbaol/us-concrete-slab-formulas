import test from 'node:test';
import assert from 'node:assert/strict';
import { handleMcpRequest } from '../src/mcp-server.mjs';

test('MCP server exposes 4 concrete takeoff tools and returns accurate 24x24x4 calculation', () => {
  const init = handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'initialize' });
  assert.equal(init.result.serverInfo.name, 'us-concrete-slab-formulas');

  const list = handleMcpRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  assert.equal(list.result.tools.length, 4);

  const call = handleMcpRequest({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: {
      name: 'calculate_concrete_slab_volume',
      arguments: { lengthFt: 24, widthFt: 24, thicknessIn: 4, wastePercent: 5 },
    },
  });
  const payload = JSON.parse(call.result.content[0].text);
  assert.equal(payload.netAreaSqFt, 576);
  assert.equal(payload.quarterYardTicketOrder, 7.5);
  assert.equal(payload.methodologyUrl, 'https://slabcostpro.com/methodology/');
});
