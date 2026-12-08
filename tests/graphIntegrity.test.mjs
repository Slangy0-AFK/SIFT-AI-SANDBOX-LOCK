import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeAccessGraph } from '../src/security/graphIntegrity.js';

const singleRoute = {
  nodes: ['agent', 'workspace', 'secret'],
  edges: [
    { id: 'e-agent-workspace', from: 'agent', to: 'workspace' },
    { id: 'e-workspace-secret', from: 'workspace', to: 'secret' }
  ],
  source: 'agent',
  target: 'secret'
};

test('finds a permitted route and its critical edges and vertex blocker', () => {
  const result = analyzeAccessGraph(singleRoute);
  assert.equal(result.status, 'path-found');
  assert.deepEqual(result.path.nodes, ['agent', 'workspace', 'secret']);
  assert.deepEqual(result.criticalEdges, ['e-agent-workspace', 'e-workspace-secret']);
  assert.deepEqual(result.criticalVertices, ['workspace']);
  assert.deepEqual(result.minimalVertexBlockers, [['workspace']]);
  assert.equal(result.blockerEnumerationComplete, true);
});

test('does not call an alternative route edge critical', () => {
  const graph = {
    nodes: ['agent', 'left', 'right', 'secret'],
    edges: [
      { id: 'a', from: 'agent', to: 'left' },
      { id: 'b', from: 'left', to: 'secret' },
      { id: 'c', from: 'agent', to: 'right' },
      { id: 'd', from: 'right', to: 'secret' }
    ],
    source: 'agent',
    target: 'secret'
  };
  const result = analyzeAccessGraph(graph);
  assert.equal(result.status, 'path-found');
  assert.deepEqual(result.criticalEdges, []);
  assert.deepEqual(result.criticalVertices, []);
  assert.deepEqual(result.minimalVertexBlockers, [['left', 'right']]);
});

test('reports no route without inventing blockers', () => {
  const graph = {
    nodes: ['agent', 'workspace', 'secret'],
    edges: [{ id: 'a', from: 'agent', to: 'workspace' }],
    source: 'agent',
    target: 'secret'
  };
  const result = analyzeAccessGraph(graph);
  assert.equal(result.status, 'no-path');
  assert.equal(result.path, null);
  assert.deepEqual(result.criticalEdges, []);
  assert.deepEqual(result.minimalVertexBlockers, []);
});

test('rejects unknown endpoints and malformed graph data', () => {
  assert.throws(() => analyzeAccessGraph({ ...singleRoute, target: 'missing' }), /Source and target/);
  assert.throws(() => analyzeAccessGraph({ ...singleRoute, edges: [{ id: 'bad', from: 'agent', to: 'missing' }] }), /unknown node/);
});

test('handles multiple independent routes and finds the smallest shared cut', () => {
  const graph = {
    nodes: ['agent', 'a', 'b', 'shared', 'secret'],
    edges: [
      { id: '1', from: 'agent', to: 'a' },
      { id: '2', from: 'a', to: 'shared' },
      { id: '3', from: 'agent', to: 'b' },
      { id: '4', from: 'b', to: 'shared' },
      { id: '5', from: 'shared', to: 'secret' }
    ],
    source: 'agent',
    target: 'secret'
  };
  const result = analyzeAccessGraph(graph);
  assert.deepEqual(result.criticalEdges, ['5']);
  assert.deepEqual(result.criticalVertices, ['shared']);
  assert.deepEqual(result.minimalVertexBlockers, [['shared']]);
});
