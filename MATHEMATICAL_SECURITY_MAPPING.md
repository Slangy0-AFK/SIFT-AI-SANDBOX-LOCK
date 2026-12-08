# Mathematical basis for sandbox graph analysis

## Scope

This document separates the user's Hamiltonian-path research from the graph-reachability analysis implemented in this application. The application does **not** compute Hamiltonian paths, prove the user's circuit-complexity conjecture, or enforce operating-system isolation. It applies two structural patterns to a different, explicitly defined graph property.

## Implemented graph property

The analyzer accepts a finite directed graph \(G=(V,E)\), a source node \(s\), and a target node \(t\). Define

\[
R(G;s,t)=1 \quad\Longleftrightarrow\quad
\text{there is a directed path from }s\text{ to }t.
\]

Each edge represents a possible access step in the supplied model. A found path means only that the entered graph contains such a route. The user must decide whether the modeled edges are actually permitted, forbidden, authenticated, or otherwise meaningful.

## Implemented analogues

For an edge \(e\in E\), the critical-edge predicate is

\[
Q_e(G;s,t)=R(G;s,t)\land\neg R(G-e;s,t).
\]

This is the reachability analogue of the user's exact HAMPATH identity

\[
P_e(x)=H_v(x)\land\neg H_{v,\neg e}(x).
\]

For a set of internal vertices \(U\subseteq V\setminus\{s,t\}\), the minimal vertex-blocker predicate is

\[
Q_U(G;s,t)=\neg R(G-U;s,t)\land
\bigwedge_{u\in U}R(G-(U\setminus\{u\});s,t).
\]

This mirrors the structure of

\[
P_U(x)=\neg H_{R_v\setminus U}(x)\land
\bigwedge_{i\in U}H_{R_v\setminus(U\setminus\{i\})}(x).
\]

The implementation reports:
- one example source-to-target path, when one exists;
- edges whose individual removal eliminates all such paths;
- internal vertices whose individual removal eliminates all such paths;
- inclusion-minimal vertex sets whose removal disconnects source from target.

The implementation uses directed breadth-first search. It does not treat undirected connectivity bounds as applicable to directed graphs.

## Bounded enumeration

The graph input is limited to 40 nodes and 120 edges. Minimal vertex-blocker enumeration is bounded to at most 16 candidate internal nodes and blocker sets of size at most 6. When the graph exceeds those enumeration limits, the result explicitly says enumeration is incomplete. Critical single-edge and single-vertex checks are still performed against the supplied graph.

These limits prevent the UI from attempting unbounded subset enumeration. A result with incomplete enumeration must not be described as a complete list of all minimal blockers.

## Hamiltonian-path research status supplied for context

The following statements describe the user's separate HAMPATH research. They are not used as executable facts or security guarantees by this application.

### Predicate definitions

\[
P_U(x)=1\iff
\neg H_{R_v\setminus U}(x)\land
\bigwedge_{i\in U}H_{R_v\setminus(U\setminus\{i\})}(x).
\]

\[
P_e(x)=H_v(x)\land\neg H_{v,\neg e}(x).
\]

The first describes a minimal vertex-deletion set that destroys the stated Hamiltonian-path property. The second describes an edge whose deletion destroys that property.

### Circuit bounds and conditional consequence

The research notes state

\[
C(P_U)\leq (|U|+1)C(H_v)+O(|U|)
\]

and

\[
C(P_e)\leq 2C(H_v)+O(1).
\]

The first bound requires a valid construction/reduction for each restricted Hamiltonian-path predicate with the stated circuit overhead. This repository does not independently prove that reduction; the exact encoding and construction should accompany the formal proof before the bound is treated as independently verified.

The proposed hypothesis is

\[
(H):\quad \exists\epsilon,k>0,\ U_v:
|U_v|\leq v^k
\quad\text{and}\quad
C(P_{U_v})\geq 2^{v^\epsilon}
\]

for all sufficiently large relevant values of \(v\) (the quantifier and infinite-family convention must be fixed in the formal statement).

If (H) and the stated circuit upper bound are both valid, then

\[
C(H_v)\geq
\frac{2^{v^\epsilon}-O(v^k)}{v^k+1}
=2^{\Omega(v^\epsilon)}.
\]

That consequence is conditional. The notes do not establish (H), and this application does not claim \(P\ne NP\). The standard implication from \(NP\not\subseteq P/poly\) to \(P\ne NP\) is valid, but the required lower bound is not established here. No equivalence between (H) and a standard unrestricted lower bound is claimed.

### Identities and rejected shortcut

The edge decomposition

\[
H_v=H_{v,\neg e}\lor P_e
\]

is exact from the definition of \(P_e\). It does not by itself yield a lower bound: the resulting circuit inequality is circular when the comparison term is bounded only by a polynomial multiple of \(C(H_v)\).

The proposed vertex identity \(H_v=H_{v-1}\lor P_0\) is not valid as stated; the supplied check reports a counterexample rate of \(7/64\) at \(v=3\). This identity is not used.

### Partition-rank data and open steps

The supplied directed incident-to-0 partition has

\[
|A|=2(v-1),\qquad |B|=(v-1)(v-2),
\]

with the elementary rank ceiling

\[
\operatorname{rk}_{\mathrm{part}}\leq
\min(2^{|A|},2^{|B|}).
\]

The supplied finite-field observations over \(GF(1000003)\) are:

| Function | v=3 | v=4 | v=5 |
|---|---:|---:|---:|
| \(P_e\) partition rank | 4 | 28 | 125 |
| Directed partition ceiling | 4 | 64 | 256 |
| \(f_v\) | 3 | 11 | 19 |

The supplied fixed-\(P_U\), \(|U|=2\) values are 17 at \(v=4\) and 108 at \(v=5\). These finite values do not establish an asymptotic lower bound. The undirected \(2^{v-1}\) ceiling is not used for this directed partition.

Two major steps remain open in the supplied research program:

1. Prove a combinatorial lower bound such as
   \[
   \operatorname{rk}_{\mathrm{part}}(P_{U_v})\geq 2^{\Omega(v^\epsilon)}
   \]
   for an appropriate polynomial-size family \(U_v\).
2. Prove a transfer theorem from the relevant partition rank to unrestricted Boolean circuit complexity, for example
   \[
   \operatorname{rk}_{\mathrm{part}}(T_v)\geq s(v)
   \Longrightarrow
   C_{\mathrm{Bool}}(g_v)\geq s(v)^{1/c}.
   \]

Neither step is implemented or claimed as proved here. The transfer step is identified in the research notes as at least as hard as \(NP\not\subseteq P/poly\).

## Security interpretation and limits

The reachability analyzer is a practical graph-analysis prototype inspired by the *shape* of the critical-edge and minimal-blocker definitions. It is not a theorem transfer from HAMPATH. It does not establish that a real agent cannot escape a sandbox, and it does not enforce access control.

Actual isolation must be supplied by operating-system/container/VM controls, least-privilege credentials, filesystem and network policy, and a trusted execution boundary. The analyzer can help inspect a graph model of those controls; it cannot replace them.
