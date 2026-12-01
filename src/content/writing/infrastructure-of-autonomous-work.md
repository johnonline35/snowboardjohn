---
title: The Infrastructure of Autonomous Work
description: "What infrastructure becomes necessary when intelligence is abundant, autonomous, concurrent and increasingly inexpensive?"
published: 2026-12-01
status: published
kind: essay
tags: [infrastructure, agents]
---

I've been thinking about where to spend the next few years of my time as a software engineer.

A lot of the work happening in AI today is focused on making agents more intelligent. Better planning, better reasoning, better tool selection, better ways to break down complex tasks. But much of this work has an unusual characteristic: the next generation of models could make it unnecessary.

If you build an elaborate system to help a model decide which tool to use, and six months later the model learns to make that decision itself, what remains of the system you built?

I've become increasingly interested in the engineering problems that go in the opposite direction. Problems that become more important as models get better.

The question I keep coming back to is this:

**What infrastructure becomes necessary when intelligence is abundant, autonomous, concurrent and increasingly inexpensive?**

I've spent some time looking at the companies building in this space, their architectural decisions, and, perhaps most importantly, who their customers are. I'm starting to develop a mental model of the industry and where I think some of the more interesting engineering problems will emerge.

## What the model eats

An agent harness is the software surrounding a model that enables it to perform work. It manages context, exposes tools, executes actions and controls the interaction between the model and its environment.

Today, harnesses also compensate for deficiencies in model intelligence. We write software to help models plan, decompose tasks, select tools, recover from mistakes and decide when they've done enough.

I suspect much of this will eventually become learned behaviour.

Consider a research agent. We could build a sophisticated routing system that decides whether the agent should perform another web search, write a Python program to analyse some data, or delegate an investigation to a subagent.

But why should we assume that an increasingly capable model won't learn to make those decisions better than our routing system?

Now consider what happens after the model decides to execute a program.

Someone still needs to provision an execution environment, isolate it from other workloads, manage its resources, capture its output and deal with the possibility that it fails.

If the model decides to spawn a hundred subagents, someone needs to schedule them, coordinate their execution and manage their shared state.

If it decides to purchase something on behalf of a user, there needs to be a mechanism that establishes its authority to do so.

I find the distinction between deciding and executing particularly useful.

| Decision | Execution mechanism |
|---|---|
| What should I remember? | Persistent storage and retrieval |
| Should I delegate this task? | Distributed execution and coordination |
| Should I run this program? | Isolated computation |
| Should I retry this operation? | Recovery and idempotency |
| Is this result correct? | Independent verification |
| Should I access this resource? | Authentication and authorisation |

The model may eventually make every decision on the left. The mechanisms on the right still need to exist somewhere.

In fact, if better models result in substantially more autonomous work, those mechanisms may become considerably more sophisticated.

## What becomes scarce?

The history of computing is full of examples of infrastructure emerging in response to something becoming abundant.

As computers became more powerful, operating systems developed increasingly sophisticated mechanisms for managing processes, memory and resources.

As organisations accumulated more data, databases evolved to manage storage, retrieval, consistency and concurrent access.

As computing moved into the cloud, we needed better ways to provision, orchestrate and observe distributed applications.

Each of these developments was a response to a change in the economics of computation.

I wonder whether we're at the beginning of something similar with intelligence.

Imagine a software company where every engineer can delegate work to fifty agents. Those agents can investigate problems, implement features, explore alternative approaches and run tests independently.

Even if every agent is exceptionally intelligent, there are some difficult questions.

What happens when two agents modify the same part of a system? How does an agent know that another agent has already investigated a problem? How do we establish which changes are safe to deploy? How much computation should be allocated to each task? How does a human make sense of everything that has happened?

These are familiar problems in distributed systems, but the actors are different. The processes can determine their own control flow, create additional processes, interact with external systems and change their objectives in response to what they discover.

We're introducing a new kind of computational workload into infrastructure largely designed before that workload existed.

## Not all agents do the same work

One mistake I initially made when looking at the agent infrastructure landscape was treating agents as a relatively uniform category.

A coding agent, a deep research agent and a personal assistant all involve a model interacting with tools. At that level, they look quite similar. But the environments they operate in, the state they accumulate and the way we establish whether they've succeeded are fundamentally different.

A coding agent operates on a repository. It reads files, makes changes, runs tests and produces software. We have decades of tooling and engineering practices for representing and verifying this work.

A research agent operates on a body of evidence. It discovers sources, extracts information, evaluates claims and develops conclusions. There is rarely a test suite that can tell us whether its final answer is correct.

A personal assistant operates on someone's digital life. It needs to understand relationships, preferences, commitments and intentions that evolve over time. It interacts with applications where its actions can have consequences outside its own execution environment.

An enterprise agent might process an insurance claim, qualify a sales opportunity or resolve a customer support issue. Its success depends on the state of business systems, organisational policies and the validity of the transactions it performs.

| Workload | Primary state | Verification |
|---|---|---|
| Software engineering | Repositories and code | Tests and builds |
| Deep research | Sources and evidence | Accuracy and corroboration |
| Personal assistance | Preferences and commitments | User intent and outcomes |
| Enterprise operations | Business records | Policies and transaction validity |
| Legal work | Documents and matters | Evidence and professional judgement |
| Scientific discovery | Hypotheses and experiments | Reproducibility |

These distinctions matter when thinking about infrastructure.

[Entire](https://entire.io/) is building around the history of software development. Its checkpoint abstraction associates agent activity with the code being produced. This is valuable because Git was designed primarily to represent the evolution of source code, rather than the conversations and execution trajectories that produced it.

[DeltaDB](https://delta.dev/deltadb), developed by Zed, approaches a related problem through a continuously synchronised history of edits and conversations. Its architecture uses conflict-free replicated data types to support collaboration between distributed actors.

Both companies are doing interesting work around state and provenance. But their abstractions are shaped by software development.

What would the equivalent of Entire look like for deep research? Instead of associating conversations with Git commits, perhaps it would associate investigations with sources, claims, evidence and conclusions. It might allow a subsequent agent to understand how a conclusion was reached, identify which evidence it depended on and reconsider it when new information becomes available.

The general problem of provenance exists across both domains. The representation of that provenance is different.

## Workloads, capabilities and infrastructure

The more companies I looked at, the more I realised that classifying them according to the type of agent they support was insufficient.

Take coding.

Writing software is a workload. Executing code is a capability that can be useful across many workloads.

A financial research agent might generate Python to analyse a company's financial statements. A legal agent might write a program to compare thousands of documents. A scientific agent might execute a simulation.

None of these agents are primarily software engineers.

This helps explain why companies such as [E2B](https://e2b.dev/) and [Daytona](https://www.daytona.io/) are interesting infrastructure businesses. Their products provide isolated computational environments in which agents can execute code. Their market extends well beyond software development.

The same applies to research.

Deep research can be a standalone product, as it is within Perplexity or ChatGPT. But research is also a capability used by sales agents investigating prospective customers, financial agents analysing companies and legal agents examining precedents.

A company such as [Exa](https://exa.ai/), which provides search infrastructure for AI applications, can therefore serve customers across many different industries.

I've started thinking about the landscape in terms of four things:

1. **Workloads:** What is the agent trying to accomplish?
2. **Capabilities:** What must it be able to do?
3. **Execution characteristics:** What computational demands does the work create?
4. **Infrastructure:** What mechanisms are necessary to support those demands?

The third category is the one I find most interesting.

A coding agent and an insurance agent might have little in common from a product perspective. But if both perform long-running operations, interact with external systems and need to recover from failures without repeating completed work, they share an infrastructure problem.

That problem is durable execution.

| Execution characteristic | Infrastructure demand |
|---|---|
| Long-running tasks | Durable execution and recovery |
| High concurrency | Scheduling and coordination |
| Generated programs | Isolated execution environments |
| Growing context | Memory and context management |
| Concurrent state modification | Consistency and conflict resolution |
| External side effects | Authority and transaction management |
| Uncertain outcomes | Evaluation and verification |
| High inference volumes | Caching and inference optimisation |

This gives us a way to reason about infrastructure demand independently of the industries in which agents are being deployed.

## Follow the customers

I've spent a significant part of my career working in enterprise infrastructure businesses. One thing I learned is that you can often understand a technology market better by looking at what customers are buying than by looking at how vendors describe themselves.

The published customer stories from companies building agent infrastructure are particularly revealing.

[Restate](https://restate.dev/) describes how Replit uses its durable execution infrastructure to orchestrate coding agents. Replit's problem involves maintaining reliable execution across complex, long-running tasks.

E2B's [customer stories](https://e2b.dev/customers) span coding agents, financial research, enterprise knowledge work and model evaluation. The common requirement is somewhere to execute generated programs safely and at scale.

[LangChain's customers](https://www.langchain.com/customers) include companies working on financial research, customer support, enterprise automation and software development. Across these domains, engineering teams need to understand how their agents behave, diagnose failures and evaluate changes.

[Browserbase](https://www.browserbase.com/) has customers using browser automation for financial and healthcare operations. The browser becomes a programmable execution environment through which agents can interact with systems originally designed for humans.

These relationships suggest that some infrastructure categories are genuinely horizontal. Their value comes from solving a computational problem common to multiple workloads.

Other products are deliberately domain-specific. Entire's close relationship with Git makes it particularly relevant to software engineering teams.

There is also an interesting layering effect. DeltaDB uses Cloudflare Durable Objects as part of its distributed architecture. A company building specialised infrastructure for coding agents is itself a customer of a company providing general-purpose distributed computing primitives.

The infrastructure companies become each other's customers.

This is reminiscent of how the conventional software infrastructure industry developed. A database company might purchase compute from a cloud provider. An application company might purchase database services. The application company then sells a product to an organisation solving a specific business problem.

We're beginning to see a comparable ecosystem forming around autonomous work.

## Producing intelligence and applying intelligence

Something I hadn't fully appreciated before examining these companies was the extent to which the same infrastructure is used for model training and production agent execution.

Consider an agent that has been asked to fix a software bug.

It receives an objective, accesses an environment, executes a series of actions and produces an outcome. We can evaluate that outcome using a test suite.

Now consider a reinforcement learning rollout intended to improve a model's ability to fix software bugs.

The model receives an objective, accesses an environment, executes a series of actions and produces an outcome. A reward mechanism evaluates that outcome.

The objectives of these two systems are different, but many of their computational requirements overlap.

Both need execution environments, tools, inference, isolation, telemetry and verification. Both can benefit from running multiple trajectories concurrently.

This helps explain why companies such as Daytona, E2B and [Modal](https://modal.com/) are serving both agent application companies and organisations involved in model training and evaluation.

There are effectively two interconnected markets:

**Producing intelligence.** Training models, generating trajectories, constructing environments and evaluating behaviour.

**Applying intelligence.** Executing autonomous tasks that deliver useful outcomes for people and organisations.

Better models flow from the first market into the second. The experience accumulated through production execution can, in turn, inform evaluation and future training.

There is an appealing property to infrastructure that serves both markets. It can benefit from the computational demands of making models more capable and from the increased volume of work those capabilities enable.

## State is becoming a more interesting problem

I keep finding that different companies use the word *memory* to describe quite different things.

An agent might need to remember something about a user. It might need to know which steps of a workflow have completed. It might need to reconstruct a filesystem from an earlier point in its execution. It might need to retrieve evidence gathered by another agent.

An inference engine might retain intermediate computations that can be reused by subsequent requests.

All of these involve preserving state, but the engineering requirements are different.

| State | What is being preserved? |
|---|---|
| Semantic state | Knowledge, observations and preferences |
| Execution state | Completed operations and pending work |
| Workspace state | Files and evolving artefacts |
| Causal history | Relationships between actions and outcomes |
| Inference state | Reusable intermediate computation |

[Letta](https://www.letta.com/) is exploring persistent agents and their memory. Restate is concerned with reliable execution state. DeltaDB is concerned with synchronised workspace state. Entire preserves the context and history of engineering work. Inference engines such as vLLM manage computational state.

I'm particularly interested in the relationships between these different forms of state.

What is the minimum amount of information required to suspend an agent and resume it elsewhere? Can a running agent be forked without reconstructing its entire environment? Can an execution runtime anticipate which inference state will be useful later? Can we reconstruct the causal history of a task across multiple agents and execution environments?

These questions become more interesting when an agent is no longer a short-lived process responding to a single request.

Imagine an agent that exists for six months. It has performed thousands of tasks, accumulated knowledge, interacted with hundreds of external resources and delegated work to other agents. Its underlying model may have been replaced several times.

What constitutes the identity of that agent? Where does its state reside? Which parts of its accumulated experience are portable?

I suspect that answering these questions will require some interesting combinations of existing ideas from databases, distributed systems, operating systems and machine learning infrastructure.

## The computational cost of autonomous work

Another area I want to understand is the relationship between agent execution and model inference.

These two layers are often treated separately.

An agent harness determines what context to send to a model, when to invoke tools, when to compact a conversation and when to create additional agents.

An inference engine receives requests and attempts to execute them efficiently across available computational resources.

But decisions made in the harness have consequences for the inference engine.

Consider context compaction. A model might be very good at determining which information in a conversation is worth retaining. However, changing the context can also affect the ability of an inference engine to reuse previously computed KV-cache entries.

The model understands the semantic importance of the information. The inference engine understands its computational cost and cache residency. Neither necessarily has a complete view of the other's state.

Similar questions emerge around parallel agents, shared context, scheduling and speculative execution.

If multiple agents begin with substantial amounts of identical context, can their execution be coordinated to improve prefix-cache reuse? Can an inference scheduler use information about an agent's execution dependencies to make better scheduling decisions? Can expensive context operations be performed while an agent is waiting for an external tool?

I'm interested in measuring these interactions rather than assuming that any particular optimisation will work.

As models become more capable, some of the algorithms used to make execution decisions may themselves become learned behaviour. The information required to make good decisions, however, still needs to be exposed across the relevant layers of the system.

## Where I'm going to start

I want to spend the next few months investigating the architecture and behaviour of agent execution systems.

I'm going to start with deep research agents because they exhibit several characteristics that make them an interesting experimental workload: long execution trajectories, growing context, heterogeneous tools, generated code, parallel investigations and uncertain outcomes.

My first project will examine three execution mechanisms:

- Direct model-driven tool calling.
- Dynamically generated code that coordinates tool execution.
- Delegation to independently executing subagents.

I want to understand how existing systems implement these mechanisms, reproduce their behaviour and instrument their execution.

How much inference does each approach require? Where is time spent? How does context grow? What happens to information as it moves between execution environments? How do the approaches behave when tools fail? What changes when the underlying model changes?

I don't want to begin by assuming that I need to invent a better execution architecture. There is already a substantial amount of interesting engineering happening in projects such as LangChain Deep Agents, Cloudflare Agents and existing research systems.

I'd rather understand those systems properly, establish reproducible baselines and allow the observations to determine what is worth building.

From there, I want to investigate durable execution, state management, concurrency and the relationship between execution behaviour and inference efficiency.

Deep research will be my initial workload. An important part of the investigation will be determining which findings are specific to research agents and which apply more broadly to autonomous computation.

I'll be publishing the source code, experiments, measurements and architectural investigations as I go. I expect some of the assumptions in this article will turn out to be wrong, and I'm interested in discovering which ones.

## Engineering for abundant intelligence

I don't know what the dominant architecture for autonomous computing will look like in five years.

Perhaps frontier labs will absorb much of the infrastructure currently being developed by independent companies. Perhaps existing distributed systems will prove entirely sufficient for most agent workloads. Perhaps new abstractions will emerge that make some of today's architectural distinctions irrelevant.

But I think there is a useful question to ask when evaluating an engineering problem in this space:

**Does the problem become more or less important as models become more intelligent?**

I'm drawn to the problems where increasing intelligence increases the demand for better engineering.

More autonomous agents create more concurrent execution. Longer tasks create more persistent state. Greater autonomy creates more consequential questions about authority and correctness. Cheaper inference makes it economically feasible to explore more alternatives, creating additional demand for isolated environments, coordination and verification.

We have spent much of the last few years working out how to make intelligence available to software.

I'm interested in what happens to software infrastructure when intelligence becomes one of its largest consumers.

That's what I'm going to investigate here.
