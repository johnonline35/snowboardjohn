---
title: Measuring Agent Systems
description: "What recent research tells us about investigating the behaviour of autonomous software."
published: 2026-12-02
status: published
kind: engineering
tags: [research review, agents]
---

In [The Infrastructure of Autonomous Work](/writing/infrastructure-of-autonomous-work/), I wrote about the infrastructure that might become necessary as intelligence becomes increasingly abundant, autonomous, concurrent and inexpensive.

I want to investigate some of those questions by looking at how existing agent systems work, beginning with the harnesses that coordinate their execution.

Before starting those experiments, I've been reading research on how these systems are evaluated, alongside engineering articles from teams building and operating them.

My initial intention was to compare several harnesses, understand their implementations and measure their performance.

What I hadn't appreciated was how much of their behaviour a benchmark could hide.

Reading across this research has changed how I'm thinking about those experiments. I'm increasingly interested in how we measure the behaviour of agent systems in a way that helps us make better engineering decisions.

## Comparing agent harnesses

[HarnessTax](https://harnesstax.github.io/), a study by researchers at UC Berkeley and Arena, investigates how much the choice of harness affects the performance and cost of coding agents.

The researchers evaluated seven models across three harnesses — Pi, Claude Code and Codex — using 30 tasks from SWE-bench Lite and another 30 from Terminal-Bench 2.0, with three attempts per task.

One of their more interesting findings is that changing the harness can substantially affect the cost of completing a task without a corresponding change in the observed success rate.

Claude Fable 5, for example, produced the following results on their SWE-bench Lite sample:

| | Claude Code | Codex | Pi |
|---|---:|---:|---:|
| Task success | 97.8% | 96.7% | 96.7% |
| Mean token cost per attempt | $1.33 | $0.89 | $0.67 |

:::figure{caption="Mean token cost per attempt, using the study's fixed API price list. Observed success rates do not establish equivalence."}

```chart
{
  "type": "bars",
  "title": "Figure 1. Same model, different execution costs",
  "subtitle": "Claude Fable 5 · SWE-bench Lite · 90 attempts per harness",
  "unit": "$",
  "max": 1.5,
  "rows": [
    { "label": "Claude Code", "value": 1.33, "note": "97.8% success" },
    { "label": "Codex", "value": 0.89, "note": "96.7% success" },
    { "label": "Pi", "value": 0.67, "note": "96.7% success" }
  ]
}
```

:::

*Source: [HarnessTax](https://harnesstax.github.io/), Finding 1. Claude Fable 5 on SWE-bench Lite, 90 attempts per harness.*

The observed success rates are close, although this doesn't establish statistical equivalence. The difference in cost is considerably larger.

Across the study, the researchers report cost differences reaching approximately fivefold between configurations with similar observed success rates.

Another study, [Finding the Right Fit: Model–Harness Interactions across Agent Tasks](https://arxiv.org/html/2610.00917v1), finds substantial differences in task performance under a different set of experimental conditions.

The researchers evaluated five models across four configurable harnesses — OpenHands, DeepSeek Harness, Pi and openJiuwen — alongside the native Claude Code and Codex pairings, across three benchmarks.

On their Terminal-Bench 4 task set, Claude Opus 5 outperformed GPT-6 Astra when using OpenHands. In Pi, the ranking reversed.

:::figure{caption="Published Terminal-Bench 4 scores for Claude Opus 5 and GPT-6 Astra across four harnesses."}

```chart
{
  "type": "columns",
  "title": "Figure 2. The relative performance of models changes with the harness",
  "subtitle": "Terminal-Bench 4 · Published benchmark scores",
  "unit": "%",
  "max": 80,
  "groups": ["OpenHands", "DeepSeek Harness", "Pi", "openJiuwen"],
  "series": [
    { "name": "Claude Opus 5", "values": [57.14, 34.92, 30.16, 41.27] },
    { "name": "GPT-6 Astra", "values": [49.21, 52.38, 60.32, 53.97] }
  ]
}
```

:::

*Source: [Finding the Right Fit](https://arxiv.org/html/2610.00917v1), Table 1.*

Claude leads GPT by approximately eight percentage points in OpenHands but trails it by approximately 30 points in Pi.

For four of the five models in the study, the highest-scoring harness also changed depending on the benchmark.

I don't think these findings contradict HarnessTax. The studies use different models, harnesses, workloads and execution constraints. Even where they use the same benchmark family, they use different versions and task selections.

HarnessTax imposes a 100-turn limit, while Finding the Right Fit uses time limits alongside harness-specific execution constraints. Both use high reasoning-effort settings, but a turn and a reasoning-effort setting don't necessarily represent equivalent amounts of computation across implementations.

The studies illustrate different ways in which a harness can influence the behaviour of an agent system. In some configurations, the effects are primarily economic. In others, they affect whether the agent can complete the task.

For my experiments, this means I need to consider the model, harness, workload and execution configuration together.

But the aggregate results only tell me that differences exist. To make an engineering decision, I need to understand what produces them.

## Understanding what causes the differences

One of the things I particularly liked about Finding the Right Fit was its examination of execution trajectories to investigate why particular configurations failed.

In the version of Pi the researchers evaluated (0.84.4), shell commands did not have a default timeout. Models could supply an explicit timeout when invoking the shell, but Pi didn't enforce one by default.

The researchers identified 34 runs across TUA-Bench and Terminal-Bench 4 that ended while waiting for a shell command that never returned.

They also observed differences in how models used the shell. GPT-6, for example, supplied explicit timeouts on between 56% and 67% of its Pi shell calls.

One of the paper's case studies concerns a task in which Kimi K3 encounters a blocking GIMP command in both Pi and openJiuwen.

In Pi, the command never returns and the trial eventually reaches its 40-minute deadline. In openJiuwen, a 300-second shell timeout returns control to the model, allowing it to continue working and ultimately complete the task.

:::figure{caption="Simplified reconstruction of the matched recovery case in Finding the Right Fit, Section 5.1."}

```mermaid
flowchart TD
    A[Model issues blocking command]
    A --> B[Pi]
    A --> C[openJiuwen]

    B --> D[No timeout supplied]
    D --> E[Command remains blocked]
    E --> F[Trial deadline reached]

    C --> G[Harness enforces timeout]
    G --> H[Failure returned to model]
    H --> I[Execution can continue]
```

:::

The paper identifies other interactions involving malformed tool calls and model responses that reach their generation limits.

These observations don't establish that shell timeouts explain the overall performance differences between models in Pi. They do identify a mechanism that can be investigated independently.

This is the kind of architectural question I'm interested in. When is it reasonable to rely on a model to manage an aspect of execution, and when should the surrounding software enforce it?

I could investigate this by reproducing the behaviour on the version of Pi used in the paper, then comparing it with an implementation that enforces a default timeout. Varying command duration, model behaviour and recovery feedback would allow me to examine the conditions under which that intervention is useful.

[An Empirical Study of Harness Design for Coding Agents](https://arxiv.org/html/2609.20804) takes a related approach at a larger scale.

The researchers construct a configurable harness and evaluate changes to planning, available actions and context management while retaining the underlying execution loop.

They evaluate 176 experimental settings across four models and two benchmarks, including different context-window budgets and context-management strategies.

Where a comparison between existing harnesses can identify differences in system behaviour, these controlled interventions can help establish which mechanisms contribute to those differences.

:::figure{caption="Comparisons between implementations identify behaviours; controlled interventions investigate their causes."}

```mermaid
flowchart LR
    subgraph A["Native comparison"]
        A1[Harness A]
        A2[Harness B]
        A3[Harness C]
    end

    subgraph B["Controlled intervention"]
        B1[Baseline implementation]
        B2[Change one mechanism]
        B3[Measure effect]
        B1 --> B2 --> B3
    end

    A -->|Identify behaviours worth investigating| B
```

:::

I want to combine these approaches: use comparisons between existing implementations to discover interesting behaviours, then investigate those behaviours under more controlled conditions.

Before doing that, though, I need to establish what constitutes desirable system behaviour.

## When successful execution isn't correct execution

Consider an agent performing an operation against an external system.

The operation succeeds, but the connection fails before the agent receives confirmation. When execution resumes, the agent repeats the operation.

Depending on the operation and how the task is evaluated, the resulting state might satisfy the original success criteria even though the operation was performed twice.

From the perspective of the benchmark, nothing went wrong.

Anthropic discusses a related distinction in [Demystifying Evals for AI Agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents), explaining why evaluation should inspect the actual state of the environment rather than rely on the agent's account of what it accomplished.

[Trial by Trace](https://arxiv.org/html/2610.32285) goes further, investigating the behaviour of harness mechanisms separately from task performance.

The researchers evaluate 95 mechanism-oriented tasks across four harnesses and nine models, covering areas including execution, lifecycle management, tool use, context management and governance.

Of the 3,420 evaluated runs, 31.1% achieved task success despite failing at least one harness criterion.

The distinction is worth making carefully. A failed harness criterion is not necessarily evidence of a confirmed implementation defect. The evaluation incorporates model-based assessment, and the authors distinguish candidate failure explanations from established causal relationships.

Nevertheless, their results illustrate the limitations of evaluating execution solely through its outcome.

:::figure{caption="Task success alone is insufficient to establish execution correctness."}

```chart
{
  "type": "matrix",
  "title": "Execution correctness",
  "columns": ["Correct", "Incorrect"],
  "rows": ["Task success", "Task failure"],
  "cells": [
    [
      { "label": "Desired result", "note": "Correct behaviour", "tone": "good" },
      { "label": "Hidden failure", "note": "Misleading success", "tone": "warn" }
    ],
    [
      { "label": "Task failure", "note": "Correct behaviour", "tone": "neutral" },
      { "label": "System failure", "note": "Incorrect behaviour", "tone": "bad" }
    ]
  ]
}
```

:::

A redundant operation during a research task might simply increase cost. A redundant operation against a transactional system could have more serious consequences.

In my earlier article, I identified recovery, persistence and verification as areas of infrastructure that may become more important as autonomous workloads grow.

Investigating these mechanisms requires evidence about what occurred during execution, independently of whether the agent completed its task.

Even when two systems accomplish the same work correctly, however, they may consume very different resources in doing so.

## The workload generated by execution

Imagine a research task that requires an agent to retrieve a collection of documents, extract information from them and produce a synthesis.

There are several ways it might accomplish this.

It could repeatedly invoke the model to decide which document to retrieve, examine the result and determine the next operation.

It could generate a program that retrieves and processes several documents before returning the relevant information to the model.

It could delegate parts of the investigation to independent agents, each with its own execution loop and context, before combining their findings.

:::figure{caption="Three illustrative execution strategies for the same research task."}

```mermaid
flowchart TD
    subgraph A["Model-mediated tool execution"]
        A1[Model] --> A2[Retrieve document]
        A2 --> A3[Model]
        A3 --> A4[Retrieve document]
        A4 --> A5[Model]
    end

    subgraph B["Generated code"]
        B1[Model] --> B2[Generated program]
        B2 --> B3[Retrieve documents]
        B3 --> B4[Process results]
        B4 --> B5[Model]
    end

    subgraph C["Delegated execution"]
        C1[Parent agent] --> C2[Subagent A]
        C1 --> C3[Subagent B]
        C1 --> C4[Subagent C]
        C2 --> C5[Parent agent]
        C3 --> C5
        C4 --> C5
    end
```

:::

All three could produce an equally good answer. A benchmark concerned only with answer quality would score them equally.

But the workloads they generate could be quite different.

The first approach might accumulate information in a single context, repeatedly submitting it for inference. The second might perform much of its coordination and filtering in a conventional execution environment. The third might maintain several independent contexts, creating opportunities for parallel execution alongside additional coordination and synthesis work.

None of these approaches is inherently more efficient. That depends on the work, the model, the implementation and the available resources.

Several engineering teams are already investigating these differences.

In [How We Build Evals for Deep Agents](https://www.langchain.com/blog/how-we-build-evals-for-deep-agents), LangChain describes evaluating execution efficiency alongside task performance. Where a task has a known efficient solution, the team can compare the observed execution against that reference in terms of steps, tool calls and elapsed time.

Perplexity provides an interesting example of this kind of work in its November article on [improvements to the Agent API effort levels](https://www.perplexity.ai/en-GB/hub/blog/improvements-to-every-agent-api-effort-level).

The updated `xhigh` configuration maintains a WANDR score of 76.5% while running at roughly one-quarter of the cost of its August configuration.

The improvement incorporates multiple changes, including resource budgeting, context management, retrieval and execution strategy. We can't attribute the overall result to a single mechanism, but it demonstrates how much scope there can be for improving execution without improving the underlying benchmark score.

[The Control-Flow Tax](https://arxiv.org/abs/2611.32365) investigates a more specific aspect of execution efficiency: the cost of model-mediated workflow coordination.

In the documentation workflow it examines, routing decisions account for 42.5% of the baseline reference cost on the initial task. The researchers evaluate an architecture in which a specialised decision model controls workflow transitions while a separate model produces the documentation.

The results suggest that there are workloads where specialising coordination decisions can materially reduce execution costs. The experiments cover a relatively narrow class of workflows, so I wouldn't assume the same savings are available in more general-purpose agents.

What interests me across these investigations is that the work we give an agent and the workload it generates are two different things. We might know a great deal about the former and surprisingly little about the latter.

To characterise that workload, I want to observe properties including:

| Characteristic | What I want to measure |
|---|---|
| Inference | Request frequency, duration and token consumption |
| Context | Growth, mutations and information introduced by tools |
| Tool execution | Frequency, duration and dependency relationships |
| Concurrency | Independent operations, overlap and critical-path latency |
| State | Volume, lifetime and recovery requirements |
| Waiting | Time spent waiting on external systems |
| Repeated work | Computation resulting from retries, recovery and redundant operations |

These properties are likely to be more informative than a single measure of cost when investigating the infrastructure needed to support autonomous work.

The infrastructure required to serve one execution strategy may be quite different from that required to serve another, even when both accomplish the same task.

## When is a mechanism worth using?

The empirical harness-design study provides some interesting examples of how the usefulness of a mechanism changes with the conditions under which it operates.

Its context-management interventions became more valuable as the available context budget decreased, much of the benefit coming from avoiding overflow. Planning had different effects across models, and the usefulness of specialised tools depended partly on a model's ability to work effectively through the shell.

Context compaction is a particularly interesting mechanism to investigate.

As an agent executes, information accumulates in its context. A harness may eventually replace some of this information with a more compact representation.

This can reduce subsequent input sizes and allow the session to continue. But summarisation requires computation, relevant information may be lost, and the changes to context may disrupt the reuse of previously computed inference state.

The balance also depends on how much work remains.

A session that compacts its context immediately before completing a task has little opportunity to recover the computational cost of compaction. A session that continues for hundreds of inference requests may have considerably more.

Microsoft's [Benchmarking Long-Horizon Agent Context Compaction with CompactionBench](https://www.microsoft.com/en-us/research/publication/benchmarking-long-horizon-agent-context-compaction-with-compactionbench/) provides a good example of how to investigate this problem.

The researchers analysed 13.5 million GitHub Copilot agent sessions, comprising 760 million model calls.

Although only 7.8% of sessions involved compaction, those sessions accounted for 44.2% of total token consumption.

That doesn't mean compaction caused the disproportionate consumption. Longer and more demanding sessions are both more likely to require compaction and to consume more tokens.

It does suggest that understanding the behaviour of this particular class of session matters considerably to the overall efficiency of the system.

The researchers use these production observations to develop CompactionBench, a benchmark that allows them to evaluate repeated compaction as software evolves across persistent coding sessions.

They then introduce APEC, a mechanism that prepares summaries asynchronously and preserves reusable context prefixes. Their evaluation reports cost reductions of up to 25.4% and an execution-time reduction of 9.6%, alongside improved task quality.

What particularly interests me is the progression from characterising a workload to identifying an engineering problem, developing a representative experiment and evaluating an implementation.

The same approach could be applied to other execution mechanisms.

| Mechanism | Potential benefit | Potential cost |
|---|---|---|
| Planning | More effective execution | Additional inference |
| Delegation | Parallel execution and separate contexts | Coordination and duplicated computation |
| Generated code | Less model-mediated coordination | Execution and verification complexity |
| Compaction | Reduced context pressure | Summarisation and information loss |
| Persistence | Recovery and continuity | State-management overhead |
| Timeouts | Bounded waiting and recovery | Premature termination of useful work |

For the Pi shell-timeout example, the appropriate behaviour might depend on the duration and predictability of the operation, the model's ability to recover and whether the external operation can safely be repeated.

For delegation, it might depend on the amount of independent work available and the overhead of exchanging and synthesising information.

For compaction, it might depend on context growth, remaining execution length, information retention and prefix-cache behaviour.

Rather than trying to establish which mechanisms are generally preferable, I want to determine the conditions under which they become useful and investigate whether those conditions are predictable.

That requires more control over the characteristics of a workload than most end-to-end benchmarks provide.

## Designing workloads

There are now a number of useful benchmarks for evaluating agents across different kinds of work.

[SWE-bench](https://www.swebench.com/) evaluates the ability to resolve software engineering issues. [Terminal-Bench](https://github.com/harbor-framework/terminal-bench) provides executable tasks in terminal environments. [Harness-Bench](https://arxiv.org/abs/2605.27922) evaluates harness implementations across a broader range of workflows.

For the research workloads I'm particularly interested in, there are some interesting alternatives.

[BrowseComp](https://openai.com/index/browsecomp/) evaluates difficult information-discovery tasks. [BrowseComp-Plus](https://arxiv.org/abs/2508.06600) provides a fixed document corpus, removing much of the environmental variability associated with searching the live web.

Perplexity's [WANDR](https://arxiv.org/abs/2608.14747) introduces research tasks involving breadth and depth, making it interesting for investigating how agents distribute and coordinate work.

Its more recent [Time Machine](https://www.perplexity.ai/en-GB/hub/blog/freeze-the-web-with-perplexity-time-machine) work addresses a related problem by allowing search and retrieval to operate against archived web content bounded by a particular date.

A fixed corpus or historical cutoff can improve experimental reproducibility, although the latter doesn't necessarily guarantee identical retrieval results between runs or prevent a model from using information acquired during training.

These benchmarks provide useful evidence about whether agents can accomplish representative work.

But suppose I want to understand how a context-management mechanism behaves as the volume of information returned by tools increases.

I could run several hundred realistic research tasks and examine the relationship between retrieved information volume and execution cost.

The difficulty is that those tasks would also differ in complexity, information relevance, dependency depth and the amount of reasoning required.

An alternative would be to construct a workload in which the volume of information returned by a tool is an explicit experimental parameter. It would be deliberately less representative of real research.

For some of these experiments, realism is a source of noise.

LangChain describes its own approach to combining narrower tests with representative end-to-end tasks in [How We Benchmark Deep Agents](https://www.langchain.com/blog/how-we-benchmark-deep-agents).

A recent paper, [Complex Agents, Shallow Tests](https://arxiv.org/abs/2610.04921), provides another reason to retain those narrower tests.

Its examination of real-world agent implementations found that existing tests covered less than half of the lines and branches associated with model-dependent harness code.

The authors developed HarnessTester to exercise implementation paths using test inputs that conform to the contract between the model and the harness. Their testing identified 122 bugs, including 88 previously unknown bugs. Developers confirmed 69 of the reported bugs.

This is particularly relevant to the parts of a harness that process model responses, dispatch operations and decide how execution should continue.

For some of the questions I want to investigate, I don't initially need a real model. If I'm investigating what happens when a shell command blocks, I can supply a scripted model response that invokes a command with known behaviour.

I'm going to approach the experiments at three levels.

### Deterministic mechanism tests

The first level is concerned with establishing how an implementation behaves under known conditions.

I want to control model responses, tool behaviour, execution delays and failures.

Returning to the Pi timeout example, I could script a model response that invokes a blocking command, then examine whether the command is terminated, whether execution resumes and what information is returned to the model.

These tests will also be useful for validating the instrumentation. If I know which operations should occur, I can check whether they're recorded correctly.

### Controlled agent workloads

The second level introduces real models operating against tasks with controllable characteristics.

Rather than scripting the model's decisions, I want to vary properties of the environment and observe how the model and harness respond.

| Characteristic | Experimental variation |
|---|---|
| Dependency depth | Number of sequentially dependent operations |
| Available parallelism | Number of independent operations |
| Information volume | Size of tool responses |
| Information relevance | Proportion of irrelevant retrieved material |
| External latency | Duration of tool execution |
| Reliability | Type and frequency of injected failures |
| Session lifetime | Execution duration and interruptions |
| Resource constraints | Available time, context and inference budgets |

For example, I could construct a retrieval workload in which the agent needs to perform a fixed sequence of operations, then vary the amount of irrelevant information returned by each operation.

This would allow me to investigate how context accumulates, whether information is retained or discarded, and how those changes affect subsequent execution.

### Representative benchmarks

The third level investigates whether findings from controlled experiments remain relevant to realistic work.

BrowseComp-Plus is particularly interesting for the initial research experiments because it provides a fixed retrieval environment. WANDR introduces broader opportunities to investigate coordination and delegation. Terminal-Bench and Harness-Bench provide opportunities to examine whether the findings generalise beyond research tasks.

:::figure{caption="The three experimental levels, and the path back from unexpected observations."}

```mermaid
flowchart TD
    A[Deterministic mechanism tests]
    B[Controlled agent workloads]
    C[Representative benchmarks]

    A -->|Establish implementation behaviour| B
    B -->|Investigate practical relevance| C
    C -. Unexpected observations .-> A
```

:::

These aren't necessarily sequential stages. An unexpected observation in a realistic benchmark might lead back to a deterministic test designed to reproduce the behaviour.

### Running the experiments

Rather than build a complete experiment runner myself, I'm going to start with [Harbor](https://github.com/harbor-framework/harbor).

Harbor provides infrastructure for defining task environments, executing agents, verifying outcomes and collecting trajectories. It's also the runner LangChain has adopted for its end-to-end Deep Agents evaluations.

I'll need to establish which of its abstractions are appropriate for controlled mechanism tests and which require additional instrumentation.

There are some experimental properties I want to preserve regardless of the runner:

- Pin harness implementations, model configurations and task environments.
- Record execution constraints, including time, context and tool-call budgets.
- Compare configurations on matched tasks and repeat stochastic trials.
- Randomise execution order where appropriate.
- Preserve failed, interrupted and timed-out executions.
- Report task-level results and uncertainty alongside aggregate measurements.
- Evaluate execution cost alongside task quality, rather than considering successful runs in isolation.

The objective is to establish a reproducible baseline before introducing changes to an implementation.

There is another complication, however. The usefulness of these experiments depends on whether the measurements accurately represent what the system actually did.

## Can we trust the measurements?

While looking through Harbor's [changelog](https://github.com/harbor-framework/harbor/blob/main/CHANGELOG.md), I came across an interesting example of how execution measurements can become incorrect.

Newer versions of Claude Code began recording delegated agents' activity in separate JSONL files rather than including all of their events in the primary session transcript.

Harbor's converter continued reading the primary files. The resulting trajectories and trial token totals excluded the delegated work.

The changelog documents a correction that collects these additional transcripts, retains their execution lineage and includes their token consumption in the totals.

A separate changelog entry describes a similar omission in the Qwen Code adapter.

:::figure{caption="Reconstruction of the Claude Code measurement defect described in Harbor's changelog under Unreleased."}

```mermaid
flowchart TD
    subgraph A["Recorded execution"]
        A1[Parent transcript]
        A2[Subagent transcript]
        A3[Subagent transcript]
    end

    A1 --> B[Trajectory converter]
    A2 -. Not collected .-> B
    A3 -. Not collected .-> B

    B --> C[Incomplete trajectory]
    C --> D[Undercounted token usage]
```

:::

I don't know how many historical trials were affected, how much consumption was omitted, or whether the problem affected any published evaluations.

What I find interesting is that every other part of the system could have operated correctly. The agent might have completed its task. The provider might have accounted for every request. The benchmark might have verified the outcome.

An entire branch of execution could disappear from the measurements without disappearing from the system.

If I were comparing a harness that delegates extensively with one that doesn't, I could end up attributing an improvement in efficiency to work that simply wasn't being measured.

Harbor's [Agent Trajectory Interchange Format](https://github.com/harbor-framework/harbor/blob/main/rfcs/0001-trajectory-format.md), or ATIF, provides a common representation of execution trajectories across different harnesses.

That is useful for comparative analysis. But normalising observations doesn't establish that they are complete, and a step-oriented trajectory may not contain all the timing, concurrency and transport information needed to explain a system's behaviour.

For the experiments I'm interested in, I want to collect evidence at several boundaries.

:::figure{caption="Evidence collected at five boundaries describes the same execution."}

```mermaid
flowchart TD
    R[Experiment runner]
    H[Agent harness]
    P[Provider transport]
    E[Execution environment]
    V[Independent verifier]

    R --> T[Correlated execution observations]
    H --> T
    P --> T
    E --> T
    V --> T

    T --> A[Experimental analysis]
```

:::

| Observation boundary | Evidence |
|---|---|
| Experiment runner | Task identity, configuration and budgets |
| Agent harness | Lifecycle events, context changes and tool execution |
| Provider transport | Inference requests, responses, retries and reported usage |
| Execution environment | Process activity, external operations and side effects |
| Verifier | Task outcomes and relevant execution properties |

Each boundary provides a different account of what occurred.

A harness might record one logical model interaction that results in multiple provider requests because of retries. A tool invocation recorded in a transcript doesn't necessarily establish that the external operation completed.

Even timing measurements require care. Concurrent tool operations cannot be understood by summing their individual durations, and monotonic timestamps collected in different processes or machines don't necessarily share a comparable clock.

Where possible, I want to reconcile observations across these boundaries, retaining the original evidence alongside any normalised representation.

This is another aspect of the methodology in [Trial by Trace](https://arxiv.org/html/2610.32285) that I want to carry into my experiments: collecting evidence from multiple sources and establishing which observations are authoritative for the particular question being investigated.

Similar requirements arise in production systems. Cloudflare's work on [agent infrastructure](https://blog.cloudflare.com/agents-on-cloudflare/) and the [OpenTelemetry GenAI semantic conventions](https://github.com/open-telemetry/semantic-conventions-genai) provide useful starting points for representing and correlating execution events.

I don't intend to build a general-purpose observability platform. I want enough instrumentation to investigate the behaviour of the systems I'm studying, with independent evidence against which I can check the measurements.

I'm going to start with Pi.

Its [extension API](https://docs.pi.dev/latest/extensions) exposes events around the agent lifecycle, model interactions, tool execution and context management.

Before using these events to compare Pi with another harness, I want to understand where they originate in the implementation, what they represent and what they might omit.

The first experiments will therefore be concerned as much with the behaviour of the measurement system as with the behaviour of Pi.

## Beyond the harness

There is a limitation to much of what I've discussed so far.

These measurements describe execution primarily from the perspective of the agent. They tell us about inference requests, context growth, tool operations, concurrency and session lifetimes, but not necessarily how the infrastructure underneath the agent serves those demands.

This distinction becomes important when considering the agent session as a whole.

[From Requests to Sessions: A Large-Scale Characterization of Human-Driven Agentic Workloads](https://opendata.agentic-system.org/pdf/paper/from-requests-to-sessions) analyses 3.7 months of production traffic from FreeInference, comprising 209 billion input tokens across approximately 12,000 sessions and 13 harnesses.

The researchers identify properties of coding-agent workloads that aren't apparent from examining individual inference requests in isolation.

Sessions are long-lived and bursty. Contexts grow over time while generated outputs remain relatively short. Opportunities for prefix reuse are affected by changes to context and periods of inactivity.

These findings have implications for how inference infrastructure handles agent workloads.

An agent may repeatedly submit increasingly large contexts for inference without requiring a proportionate increase in newly computed KV state, provided that the serving infrastructure can reuse the relevant prefixes.

Counting input tokens tells us how much information the agent submitted, but not how much of it the inference system had to process afresh.

Retaining the previously computed state, however, consumes memory that could otherwise serve other requests.

[Understanding KV Residency in Production-Scale Agentic LLM Workloads](https://arxiv.org/abs/2610.22863) examines this problem using traces from four Microsoft M365 workloads, comprising more than 121 million model calls.

The study illustrates why understanding the lifetime and reuse of computational state matters alongside measuring the number of tokens an agent submits.

NVIDIA's work on [session-aware agentic inference with Dynamo](https://pytorch.org/blog/session-aware-agentic-inference-with-nvidia-dynamo/) explores another aspect of this relationship: making information about agent execution available to the inference infrastructure serving it.

These papers suggest that there are several related objects of measurement.

| | Question |
|---|---|
| Capability | What work can the system accomplish? |
| Execution | How does the system accomplish that work? |
| Workload | What computational demands does execution create? |
| Infrastructure | How are those demands served? |

The first three have been the primary focus of this article.

The fourth is important because measurements made at the harness boundary don't necessarily describe what happens at the infrastructure boundary.

An agent that delegates work may finish a task faster while increasing contention for inference resources. An agent that compacts its context may reduce its logical input size while disrupting the reuse of previously computed state.

Whether these execution decisions improve overall system efficiency depends on mechanisms outside the harness.

I started reading this research because I wanted to understand how to compare different agent harnesses.

What I want from the experiments now is evidence about how particular execution mechanisms behave, why they behave that way and the conditions under which changing them improves the system.

Ultimately, I want to understand what infrastructure autonomous work requires. That means following the workload beyond the software coordinating its execution.

To understand the consequences of the decisions made in an agent harness, I also need to understand what happens on the other side of the inference request.

That's what I'm going to investigate next.
