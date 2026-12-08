const MAX_NODES = 40;
const MAX_EDGES = 120;
const MAX_BLOCKER_CANDIDATES = 16;
const MAX_BLOCKER_SIZE = 6;

function validateGraph(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Graph must be a JSON object.');
  }
  if (!Array.isArray(input.nodes) || !Array.isArray(input.edges)) {
    throw new TypeError('Graph must contain nodes and edges arrays.');
  }
  if (input.nodes.length < 2 || input.nodes.length > MAX_NODES) {
    throw new RangeError(`Graph must contain 2 to ${MAX_NODES} nodes.`);
  }
  if (input.edges.length > MAX_EDGES) {
    throw new RangeError(`Graph may contain at most ${MAX_EDGES} edges.`);
  }

  const nodes = new Set();
  for (const node of input.nodes) {
    if (typeof node !== 'string' || !node.trim() || node.length > 80 || nodes.has(node)) {
      throw new TypeError('Node IDs must be unique, non-empty strings of at most 80 characters.');
    }
    nodes.add(node);
  }

  const edgeIds = new Set();
  const edges = input.edges.map((edge) => {
    if (!edge || typeof edge !== 'object' || Array.isArray(edge)) {
      throw new TypeError('Each edge must be an object.');
    }
    const { id, from, to } = edge;
    if (typeof id !== 'string' || !id.trim() || id.length > 80 || edgeIds.has(id)) {
      throw new TypeError('Edge IDs must be unique, non-empty strings of at most 80 characters.');
    }
    if (!nodes.has(from) || !nodes.has(to)) {
      throw new TypeError(`Edge "${id}" references an unknown node.`);
    }
    edgeIds.add(id);
    return { id, from, to };
  });

  if (!nodes.has(input.source) || !nodes.has(input.target) || input.source === input.target) {
    throw new TypeError('Source and target must be different node IDs in the graph.');
  }

  return {
    nodes: [...nodes],
    edges,
    source: input.source,
    target: input.target
  };
}

function findPath(graph, removedNodes = new Set(), removedEdges = new Set()) {
  const { source, target, edges } = graph;
  if (removedNodes.has(source) || removedNodes.has(target)) return null;

  const adjacency = new Map(graph.nodes.map((node) => [node, []]));
  for (const edge of edges) {
    if (!removedEdges.has(edge.id) && !removedNodes.has(edge.from) && !removedNodes.has(edge.to)) {
      adjacency.get(edge.from).push(edge);
    }
  }

  const queue = [source];
  const visited = new Set([source]);
  const parent = new Map();

  for (let index = 0; index < queue.length; index += 1) {
    const current = queue[index];
    if (current === target) break;
    for (const edge of adjacency.get(current)) {
      if (visited.has(edge.to)) continue;
      visited.add(edge.to);
      parent.set(edge.to, { node: current, edgeId: edge.id });
      queue.push(edge.to);
    }
  }

  if (!visited.has(target)) return null;

  const path = [target];
  const edgeIds = [];
  let current = target;
  while (current !== source) {
    const step = parent.get(current);
    path.push(step.node);
    edgeIds.push(step.edgeId);
    current = step.node;
  }
  path.reverse();
  edgeIds.reverse();
  return { nodes: path, edges: edgeIds };
}

function combinations(values, size, start = 0, prefix = [], output = []) {
  if (prefix.length === size) {
    output.push([...prefix]);
    return output;
  }
  for (let index = start; index <= values.length - (size - prefix.length); index += 1) {
    prefix.push(values[index]);
    combinations(values, size, index + 1, prefix, output);
    prefix.pop();
  }
  return output;
}

function containsKnownBlocker(candidate, knownBlockers) {
  const candidateSet = new Set(candidate);
  return knownBlockers.some((blocker) => blocker.every((item) => candidateSet.has(item)));
}

/**
 * Analyze directed reachability between a source principal and a target resource.
 *
 * P_e analogue: a present source-to-target path is destroyed by removing one edge.
 * P_U analogue: removing U destroys reachability, while restoring any one member
 * of U restores reachability. This is a minimal vertex cut for this reachability
 * property, not a claim about the HAMPATH predicate itself.
 */
export function analyzeAccessGraph(input) {
  const graph = validateGraph(input);
  const path = findPath(graph);
  if (!path) {
    return {
      status: 'no-path',
      path: null,
      criticalEdges: [],
      criticalVertices: [],
      minimalVertexBlockers: [],
      blockerEnumerationComplete: true,
      blockerEnumerationNote: 'No source-to-target path exists in the supplied graph.'
    };
  }

  const criticalEdges = graph.edges
    .filter((edge) => !findPath(graph, new Set(), new Set([edge.id])))
    .map((edge) => edge.id);

  const internalNodes = graph.nodes.filter(
    (node) => node !== graph.source && node !== graph.target
  );
  const criticalVertices = internalNodes.filter(
    (node) => !findPath(graph, new Set([node]))
  );

  const minimalVertexBlockers = [];
  const candidateLimitReached = internalNodes.length > MAX_BLOCKER_CANDIDATES;
  const candidates = candidateLimitReached
    ? []
    : internalNodes;
  const searchSize = Math.min(candidates.length, MAX_BLOCKER_SIZE);

  for (let size = 1; size <= searchSize; size += 1) {
    for (const blocker of combinations(candidates, size)) {
      if (containsKnownBlocker(blocker, minimalVertexBlockers)) continue;
      if (findPath(graph, new Set(blocker))) continue;

      const isMinimal = blocker.every((restoredNode) => {
        const reduced = new Set(blocker.filter((node) => node !== restoredNode));
        return Boolean(findPath(graph, reduced));
      });
      if (isMinimal) minimalVertexBlockers.push(blocker);
    }
  }

  const blockerEnumerationComplete = !candidateLimitReached
    && candidates.length <= MAX_BLOCKER_SIZE;

  return {
    status: 'path-found',
    path,
    criticalEdges,
    criticalVertices,
    minimalVertexBlockers,
    blockerEnumerationComplete,
    blockerEnumerationNote: blockerEnumerationComplete
      ? 'All minimal vertex blockers in this graph were enumerated.'
      : `Enumeration was bounded to at most ${MAX_BLOCKER_SIZE}-node blockers and ${MAX_BLOCKER_CANDIDATES} candidate nodes; larger blockers may be omitted.`
  };
}

export const ACCESS_GRAPH_LIMITS = Object.freeze({
  maxNodes: MAX_NODES,
  maxEdges: MAX_EDGES,
  maxBlockerCandidates: MAX_BLOCKER_CANDIDATES,
  maxBlockerSize: MAX_BLOCKER_SIZE
});
