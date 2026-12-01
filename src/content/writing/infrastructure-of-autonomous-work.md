---
title: The Infrastructure of Autonomous Work
description: "What infrastructure becomes necessary when intelligence is abundant, autonomous, concurrent and increasingly inexpensive?"
published: 2026-12-01
status: published
kind: thesis
tags: [infrastructure, agents]
---

One of the difficulties with engineering software around AI models is that the problem you're solving today might disappear with the next model release.

You can spend months building a system to help a model plan, reason or select tools, only for a new model to arrive that does those things perfectly well on its own.

I've become interested in the opposite kind of problem: engineering problems that become more important as models improve.

I've been looking at the companies building infrastructure for agents, reading about their architectures and investigating who their customers are. A few patterns have emerged that have changed how I think about the industry and where I want to spend my time as an engineer.

## What the model eats

Consider a deep research agent. We could build a sophisticated routing system that decides whether the agent should perform another web search, write a Python program to analyse some data or delegate an investigation to a subagent.

But I suspect increasingly capable models will learn to make many of these decisions themselves.

Once a model decides to execute a program, however, something needs to provision an execution environment, isolate it from other workloads, manage its resources and handle failures. If it decides to spawn a hundred subagents, something needs to schedule them and coordinate their execution.

I've found it useful to separate decisions from execution mechanisms.

| Decision | Mechanism |
|---|---|
| What should I remember? | Persistent storage and retrieval |
| Should I delegate? | Distributed execution |
| Should I execute this program? | Isolated computation |
| Should I retry? | Recovery and idempotency |
| Is this result correct? | Independent verification |
| Should I access this resource? | Authentication and authorisation |

The model may eventually make every decision on the left. The mechanisms on the right still need to exist somewhere.

This distinction matters when deciding what to build. A company whose value depends on compensating for model weaknesses is making a different bet from one whose value increases with the amount of work models perform.

## The changing workload

Most of my experience with agents has involved giving them discrete tasks. Implement a feature. Investigate a bug. Research a company.

But consider the difference between asking an agent to research a company and asking it to continuously identify commercial opportunities in an emerging market.

The second has no obvious completion point. The agent needs to monitor its environment, recognise opportunities, schedule investigations and accumulate knowledge over time.

The agent becomes responsible for discovering the work.

LangChain has been exploring this transition through proactive agents that respond to environmental events and schedule their own work in pursuit of longer-term goals.

An agent pursuing an objective over six months needs persistent identity, memory, event subscriptions and durable execution. Hundreds of these agents operating across shared systems introduce problems around concurrency, consistency, resource allocation and authority.

Imagine an agent that exists for six months. It has performed thousands of tasks, accumulated knowledge, interacted with hundreds of external resources and delegated work to other agents. Its underlying model may have been replaced several times.

What constitutes the identity of that agent? Where does its state reside? Which parts of its accumulated experience are portable?

If the intelligence powering an agent can be replaced without losing its identity, perhaps the more enduring abstraction is the state, accumulated experience, objectives and authority that persist across those changes.

This raises an interesting architectural question: what infrastructure is necessary to support an autonomous computational actor whose lifetime is substantially longer than that of any individual model powering it?

There's also a resource whose supply isn't increasing: human attention.

I've experienced this while building software with coding agents. Generating implementations is increasingly easy. Independently understanding them, evaluating architectural decisions and establishing correctness still takes considerable effort.

As agents become more autonomous, I suspect managing the work they generate for humans will become an increasingly important engineering problem in its own right.

## Understanding infrastructure demand

When I first started looking at the agent infrastructure landscape, I made the mistake of treating agents as a relatively uniform category.

A coding agent, a research agent and a personal assistant all involve a model interacting with tools. But the environments they operate in, the state they accumulate and the ways we establish whether they've succeeded are quite different.

[Entire](https://entire.io/) extends Git workflows to preserve the history of agent activity associated with changes to source code. [DeltaDB](https://delta.dev/deltadb), developed by Zed, uses conflict-free replicated data types to support collaboration between distributed actors working on shared files.

Both address problems around state and provenance, but their abstractions are shaped by software development.

What would the equivalent of Entire look like for deep research? Perhaps it would preserve the relationships between sources, evidence, claims and conclusions, allowing subsequent agents to understand how a conclusion was reached and reconsider it when new information becomes available.

The underlying problem exists across domains. Its representation differs.

Conversely, some capabilities transcend individual workloads.

A financial research agent might generate Python to analyse financial statements. A legal agent might write a program to compare documents. A scientific agent might execute a simulation.

Software engineering is a workload. Code execution is a capability.

The same applies to research. Deep research can be a standalone product, but it's also a capability within sales, financial analysis, legal work and personal assistance.

I've started organising the landscape around four concepts:

1. **Workload:** What is the agent trying to accomplish?
2. **Capability:** What must it be able to do?
3. **Execution characteristics:** What computational demands does the work create?
4. **Infrastructure:** What mechanisms support those demands?

The third is particularly interesting.

A coding agent and an insurance agent might have little in common from a product perspective. But if both perform long-running operations that need to survive failures without repeating completed work, they share an infrastructure problem: durable execution.

| Execution characteristic | Infrastructure demand |
|---|---|
| Long-running tasks | Durable execution and recovery |
| High concurrency | Scheduling and coordination |
| Generated programs | Isolated execution environments |
| Growing context | Context and memory management |
| Concurrent state modification | Consistency and conflict resolution |
| External side effects | Authority and transaction management |
| Uncertain outcomes | Evaluation and verification |
| High inference volumes | Caching and inference optimisation |

These characteristics help explain why some infrastructure companies specialise in particular industries while others serve customers across seemingly unrelated markets.

## Follow the customers

I spent much of my career working in enterprise infrastructure businesses before becoming a software engineer. One thing I learned is that you can often understand a technology market better by examining what customers buy than by examining how vendors position themselves.

A few customer relationships illustrate the distinction.

**Replit and Restate.** [Replit uses Restate](https://restate.dev/use-cases/replit) to orchestrate coding agents. A long sequence of model calls, tool invocations and filesystem operations needs to survive failures. Durable execution is an existing distributed systems problem finding a new source of demand.

**Rogo and E2B.** Rogo builds AI products for financial institutions and appears among [E2B's customers](https://e2b.dev/customers). The same isolated execution infrastructure that supports coding agents can support financial analysis. The market for programmable execution environments extends beyond software development.

**DeltaDB and Cloudflare.** DeltaDB uses Cloudflare Durable Objects as part of its distributed architecture. Here, a company building specialised infrastructure for software development consumes more general-purpose distributed computing primitives. We're beginning to see infrastructure companies become each other's customers.

**LangChain and enterprise operations.** [LangChain's customers](https://www.langchain.com/customers) span financial research, customer support, enterprise automation and software development. These teams share requirements around observing agent behaviour, diagnosing failures and evaluating changes despite building very different applications.

These customer stories don't tell us how revenue is distributed across markets, but they demonstrate how computational requirements can cross conventional industry boundaries.

I think execution characteristics are a particularly useful lens through which to understand the addressable market of an infrastructure company.

## Producing, applying and improving intelligence

Something I hadn't appreciated before investigating these companies was how much overlap exists between the infrastructure used to deploy agents and the infrastructure used to train them.

Consider a production coding agent asked to fix a bug. It receives an objective, interacts with an environment, performs a series of actions and produces an outcome. We can evaluate that outcome using a test suite.

A reinforcement learning rollout intended to improve a model's coding abilities can follow a remarkably similar pattern. The model interacts with an environment and produces an outcome that is evaluated through a reward mechanism.

Both require execution environments, inference, tools, isolation and verification. Both can benefit from executing multiple trajectories concurrently.

This helps explain why [Daytona](https://www.daytona.io/), E2B and [Modal](https://modal.com/) serve organisations involved in model training alongside companies deploying production agents.

There's also a third computational workload emerging: improving deployed agents without necessarily retraining the underlying model.

LangChain has been exploring this through a process it calls *dreaming*. Background jobs examine execution trajectories, human feedback and outcomes to identify information that might improve future agent behaviour.

A personal email agent, for example, can learn from corrections made to its drafts. But a correction might reflect a permanent preference or something specific to a single conversation. Distinguishing between the two requires additional computation.

Maintaining the agent's memory becomes a workload in its own right.

We have three related markets:

- **Producing intelligence:** training models and evaluating their behaviour.
- **Applying intelligence:** executing autonomous work.
- **Improving deployed agents:** learning from accumulated experience through memory, skills and configuration.

Many infrastructure primitives are shared across all three.

An execution environment provider can therefore benefit from both the computational demands of making models more capable and the increased volume of work those capabilities enable.

## What I'm going to investigate

Three areas have consistently caught my attention while investigating this landscape.

**Execution.** How do different mechanisms for tool calling, generated code and subagent delegation behave under different workload conditions?

**State.** Semantic memory, execution progress, workspace state, provenance and inference caches are frequently discussed together, despite having very different lifecycles and consistency requirements. I'm interested in how these forms of state interact as agents become persistent and concurrent.

**Inference.** Decisions made in an agent harness affect the computational efficiency of the inference engine. Context compaction can affect prefix-cache reuse. Parallel agent execution creates opportunities to share computation. I want to understand what can be gained by exposing more information across this boundary.

I'll start with deep research agents because they exhibit several useful characteristics for experimentation: growing context, heterogeneous tools, generated code and parallel investigations.

My first project will compare direct model-driven tool calling, dynamically generated code and subagent delegation. I'll study existing implementations, including LangChain Deep Agents and Cloudflare Agents, reconstruct their execution paths and establish reproducible baselines.

Then I'll instrument them to understand where time is spent, how context grows, how much inference is consumed and how the systems behave when operations fail.

I'm starting with measurement rather than a proposed optimisation. I want the observations to determine which problems are worth solving.

I'll publish the code, experiments and findings here, including the things that don't work.

I don't know what the dominant architecture for autonomous computing will look like in five years. But I've found a useful question for deciding which engineering problems to investigate:

**Does the problem become more or less important as models become more intelligent?**

I'm drawn to the problems where increasing intelligence increases the demand for better engineering.

We've spent much of the last few years working out how to make intelligence available to software. I want to understand what happens to software infrastructure when intelligence becomes one of its largest consumers.

That's what I'm going to investigate here.
