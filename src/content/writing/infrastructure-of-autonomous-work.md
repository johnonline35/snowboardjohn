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

To understand where those problems might emerge, I've been looking at three things: which responsibilities remain outside the model as intelligence improves, how the nature of autonomous work is changing, and what the companies building agents are actually buying.

Together, these offer some clues about the infrastructure we might need.

## What the model eats

An agent harness is the software surrounding a model that enables it to perform work. It manages context, exposes tools, executes actions and handles the interaction between the model and its environment.

Some of what we build into harnesses today compensates for limitations in model intelligence.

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

The model may eventually make every decision on the left. The mechanisms on the right still need to exist somewhere, whether they're provided by a frontier lab, an infrastructure company or the application itself.

This gives us a starting point for answering the original question. As intelligence improves, we may need less software to help models make decisions and considerably more infrastructure to carry those decisions out reliably.

## The changing workload

Having separated the decision from its execution, the next thing to understand is the nature of the work being executed.

Most of my experience with agents has involved giving them discrete tasks. Implement a feature. Investigate a bug. Research a company.

But consider the difference between asking an agent to research a company and asking it to continuously identify commercial opportunities in an emerging market.

The second has no obvious completion point. The agent needs to monitor its environment, recognise opportunities, schedule investigations and accumulate knowledge over time.

The agent becomes responsible for discovering the work.

LangChain has been exploring this transition through proactive agents that respond to environmental events and schedule their own work in pursuit of longer-term goals.

Now imagine an agent that exists for six months. It has performed thousands of tasks, accumulated knowledge, interacted with hundreds of external resources and delegated work to other agents. Its underlying model may have been replaced several times.

What constitutes the identity of that agent? Where does its state reside? Which parts of its accumulated experience are portable?

If agents become persistent actors whose lifetimes extend beyond those of the models powering them, we will need infrastructure capable of preserving their identity, objectives, knowledge and execution state independently of any particular model.

Hundreds of these agents operating across shared systems would also introduce problems around concurrency, consistency, resource allocation and authority.

There's another resource whose supply isn't increasing: human attention.

I've experienced a version of this while building software with coding agents. Generating implementations is increasingly easy. Independently understanding them, evaluating architectural decisions and establishing correctness still takes considerable effort.

Imagine twenty agents independently pursuing objectives you've given them. Each occasionally needs something clarified, reviewed or approved. Individually, every interruption might be reasonable. Collectively, they could consume your entire working day.

Infrastructure for autonomous work may therefore need to manage the allocation of human attention alongside computational resources.

We're beginning to see the requirements of a different kind of computational workload: persistent, concurrent processes that discover their own work, maintain state over time and occasionally require human involvement.

## Not all agents do the same work

These requirements help explain why we need infrastructure for autonomous agents in general. But they don't explain why so many different kinds of infrastructure companies are emerging.

When I first started looking at the landscape, I made the mistake of treating agents as a relatively uniform category.

A coding agent, a research agent and a personal assistant all involve a model interacting with tools. But the environments they operate in, the state they accumulate and the ways we establish whether they've succeeded are quite different.

| Workload | Primary state | Verification |
|---|---|---|
| Software engineering | Repositories and code | Tests and builds |
| Deep research | Sources and evidence | Accuracy and corroboration |
| Personal assistance | Preferences and commitments | User intent and outcomes |
| Enterprise operations | Business records | Policies and transaction validity |
| Legal work | Documents and matters | Evidence and professional judgement |
| Scientific discovery | Hypotheses and experiments | Reproducibility |

These differences help explain why some infrastructure companies are specialising in particular types of work. When agents operate on different kinds of state, the mechanisms required to preserve, coordinate and verify their work can also differ.

Software engineering provides an interesting example.

[Entire](https://entire.io/) extends Git workflows to preserve the history of agent activity associated with changes to source code. This allows future engineers and agents to investigate how particular changes came about.

[DeltaDB](https://delta.dev/deltadb), developed by Zed, uses conflict-free replicated data types to support distributed collaboration and preserve a continuously synchronised history of edits and conversations.

Both address problems around state and the history of work, but their abstractions are shaped by software development.

What would the equivalent of Entire look like for deep research?

Perhaps it would preserve the relationships between sources, evidence, claims and conclusions, allowing subsequent agents to understand how a conclusion was reached and reconsider it when new information becomes available.

The underlying problem of provenance exists in both domains. The systems implementing it may need to understand very different objects.

This suggests that some infrastructure for autonomous work will be domain-specific, even when the fundamental engineering problems are shared across domains.

## Understanding infrastructure demand

Other infrastructure requirements emerge from capabilities that agents use across many different kinds of work.

A financial research agent might generate Python to analyse financial statements. A legal agent might write a program to compare documents. A scientific agent might execute a simulation.

Software engineering is a workload. Code execution is a capability.

This explains why Entire and [Daytona](https://www.daytona.io/) address different markets. Entire's abstractions are closely tied to software development, while Daytona provides computational environments that agents across many domains can consume.

The same applies to research. Deep research can be a standalone product, but it's also a capability within sales, financial analysis, legal work and personal assistance.

These examples made me realise that categorising infrastructure companies according to the types of agents they support was insufficient.

I've started organising the landscape around four concepts:

| Concept | Question | Example |
|---|---|---|
| Workload | What needs to be accomplished? | Analyse a company's financial performance |
| Capability | What must the agent be able to do? | Generate and execute Python |
| Execution characteristics | What computational demands does this create? | Dynamic execution of potentially untrusted code |
| Infrastructure | What mechanisms support those demands? | Isolated computational environments |

The third is particularly useful for understanding why infrastructure markets emerge.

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

This gives us a more specific way to approach the original question. We can examine the computational characteristics of autonomous work and identify the infrastructure requirements they create, independently of the industries in which agents are deployed.

## Follow the customers

If this way of thinking about infrastructure is useful, we should be able to see it reflected in what companies actually buy.

I spent much of my career working in enterprise infrastructure businesses before becoming a software engineer. One thing I learned is that you can often understand a technology market better by examining what customers buy than by examining how vendors position themselves.

A few customer relationships illustrate the distinction.

**Replit and Restate.** [Replit uses Restate](https://restate.dev/use-cases/replit) to orchestrate coding agents. Long sequences of model calls, tool invocations and filesystem operations need to survive failures. Durable execution is an existing distributed systems problem finding a new source of demand.

**Rogo and E2B.** Rogo builds AI products for financial institutions and appears among [E2B's customers](https://e2b.dev/customers). The same isolated execution infrastructure that supports coding agents can support financial analysis. The market for programmable execution environments extends beyond software development.

**DeltaDB and Cloudflare.** DeltaDB uses Cloudflare Durable Objects as part of its distributed architecture. Here, a company building specialised infrastructure for software development consumes more general-purpose distributed computing primitives. Infrastructure companies are becoming each other's customers.

**LangChain and enterprise operations.** [LangChain's customers](https://www.langchain.com/customers) span financial research, customer support, enterprise automation and software development. These teams share requirements around observing agent behaviour, diagnosing failures and evaluating changes despite building very different applications.

These customer stories don't tell us how revenue is distributed across markets, but they provide evidence that computational requirements cross conventional industry boundaries.

A company's infrastructure requirements can have more in common with those of a company in an entirely different industry than with those of another company in its own.

## Producing, applying and improving intelligence

Looking at the customers of these infrastructure companies revealed something else. Some of the organisations consuming agent execution environments are using them to improve models rather than deliver autonomous work to end users.

Consider a production coding agent asked to fix a bug. It receives an objective, interacts with an environment, performs a series of actions and produces an outcome. We can evaluate that outcome using a test suite.

A reinforcement learning rollout intended to improve a model's coding abilities can follow a remarkably similar pattern. The model interacts with an environment and produces an outcome that is evaluated through a reward mechanism.

Both require execution environments, inference, tools, isolation and verification. Both can benefit from executing multiple trajectories concurrently.

This helps explain why Daytona, E2B and [Modal](https://modal.com/) serve organisations involved in model training alongside companies deploying production agents.

There's also a third computational workload emerging: improving deployed agents through their accumulated experience, without necessarily retraining the underlying model.

LangChain has been exploring this through a process it calls *dreaming*. Background jobs examine execution trajectories, human feedback and outcomes to identify information that might improve future agent behaviour.

A personal email agent, for example, can learn from corrections made to its drafts. But a correction might reflect a permanent preference or something specific to a single conversation. Distinguishing between the two requires additional computation.

Maintaining the agent's memory becomes a workload in its own right.

We have three related activities:

- **Producing intelligence:** training models and evaluating their behaviour.
- **Applying intelligence:** executing autonomous work.
- **Improving deployed agents:** learning from accumulated experience through memory, skills and configuration.

Many infrastructure primitives are shared across all three.

This expands the answer to our original question. Infrastructure demand is being shaped by the computational requirements of making intelligence more capable, putting it to work and maintaining the systems that accumulate experience from that work.

## What I'm going to investigate

Having looked at what models may absorb, how autonomous workloads are changing and what infrastructure companies are actually selling, I keep returning to three connected engineering problems.

**Execution.** How do different mechanisms for tool calling, generated code and subagent delegation behave under different workload conditions?

**State.** Semantic memory, execution progress, workspace state, provenance and inference caches have very different lifecycles and consistency requirements. I want to understand how these forms of state interact as agents become persistent and concurrent.

**Inference.** Decisions made in an agent harness affect the computational efficiency of the inference engine. Context compaction can affect prefix-cache reuse. Parallel agent execution can create opportunities to share computation. I want to understand what can be gained by exposing more information across this boundary.

I'll start with deep research agents because they exhibit several useful characteristics for experimentation: growing context, heterogeneous tools, generated code and parallel investigations.

My first project will compare three execution mechanisms:

- Direct model-driven tool calling.
- Dynamically generated code that coordinates tool execution.
- Delegation to independently executing subagents.

I'll study the source code of existing systems, including LangChain Deep Agents and Cloudflare Agents, reconstruct their execution paths and establish reproducible baselines.

Then I'll instrument them to understand where time is spent, how context grows, how much inference is consumed and how the systems behave when operations fail.

I'm starting with measurement rather than a proposed optimisation. I want the observations to determine which problems are worth solving, and eventually to understand which findings generalise beyond deep research.

I'll publish the code, experiments and findings here, including the things that don't work.

## Engineering for abundant intelligence

So, what infrastructure becomes necessary when intelligence is abundant, autonomous, concurrent and increasingly inexpensive?

My working hypothesis is that we will need increasingly sophisticated systems for executing work durably, coordinating concurrent activity, preserving evolving state, enforcing authority, verifying outcomes and managing computational and human resources.

Some of these mechanisms will be general-purpose. Others will need to understand the particular domains in which agents operate. Many already exist in conventional distributed systems, while others may require new abstractions.

I want to understand which is which.

I don't know what the dominant architecture for autonomous computing will look like in five years. But I've found a useful question for deciding which engineering problems to investigate:

**Does the problem become more or less important as models become more intelligent?**

I'm drawn to the problems where increasing intelligence increases the demand for better engineering.

We've spent much of the last few years working out how to make intelligence available to software. I want to understand what happens to software infrastructure when intelligence becomes one of its largest consumers.

That's what I'm going to investigate here.
