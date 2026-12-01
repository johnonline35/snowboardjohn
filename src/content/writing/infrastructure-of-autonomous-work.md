---
title: The Infrastructure of Autonomous Work
description: "How do computational workloads and the systems that execute them change as intelligence becomes more capable, autonomous, concurrent and increasingly inexpensive?"
published: 2026-12-01
status: published
kind: perspective
tags: [infrastructure, agents]
---

One of the difficulties with engineering software around AI models is that the problem you're solving today might disappear with the next model release.

You can spend months building a system to help a model plan, reason or select tools, only for a new model to arrive that does those things perfectly well on its own.

I've become interested in how engineering problems change as models improve. Which problems disappear? Which become more difficult? What new problems emerge as the amount and nature of work performed by agents changes?

I've been approaching these questions from three directions: how responsibilities are divided between models and the systems around them, how the nature of autonomous work is changing, and what the companies building agents are actually buying.

## What the model eats

An agent harness is the software surrounding a model that enables it to perform work. It manages context, exposes tools, executes actions and handles the interaction between the model and its environment.

Some of what we build into harnesses today compensates for limitations in model intelligence.

Consider a deep research agent. We could build a sophisticated routing system that decides whether the agent should perform another web search, write a Python program to analyse some data or delegate an investigation to a subagent.

But I suspect increasingly capable models will learn to make many of these decisions themselves.

Once a model decides to execute a program, however, something needs to provide an execution environment, isolate it from other workloads, manage its resources and handle failures. If it decides to spawn a hundred subagents, something needs to schedule them and coordinate their execution.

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

Model providers are increasingly incorporating execution mechanisms into their platforms. Sandboxing, context management and session persistence can all be exposed through the same API that provides access to the model. An application that previously implemented these mechanisms itself may eventually delegate much of that responsibility to its model provider.

Better models could also change the execution mechanisms we need. A model that reliably completes a task in a single execution path may have little use for a system designed to coordinate multiple competing approaches.

I'm interested in understanding which mechanisms are a consequence of the limitations of today's models and which arise from the characteristics of the work itself.

## The changing workload

Having separated the decision from its execution, the next thing to understand is the nature of the work being executed.

Most of my experience with agents has involved giving them discrete tasks. Implement a feature. Investigate a bug. Research a company.

But consider the difference between asking an agent to research a company and asking it to continuously identify commercial opportunities in an emerging market.

The second has no obvious completion point. The agent needs to monitor its environment, recognise opportunities, schedule investigations and accumulate knowledge over time.

The agent becomes responsible for discovering the work.

LangChain has been exploring this transition through proactive agents that respond to environmental events and schedule their own work in pursuit of longer-term goals.

Now imagine an agent that exists for six months. It has performed thousands of tasks, accumulated knowledge, interacted with hundreds of external resources and delegated work to other agents. Its underlying model may have been replaced several times.

What constitutes the identity of that agent? Where does its state reside? Which parts of its accumulated experience are portable?

An agent whose lifetime extends beyond that of any individual model presents an interesting state management problem. Its identity, objectives, knowledge and execution progress may need to persist through changes to the model and the software responsible for executing its work.

Hundreds of these agents operating across shared systems would also introduce problems around concurrency, consistency, resource allocation and authority.

There's another resource whose supply isn't increasing: human attention.

I've experienced a version of this while building software with coding agents. Generating implementations is increasingly easy. Independently understanding them, evaluating architectural decisions and establishing correctness still takes considerable effort.

Imagine twenty agents independently pursuing objectives you've given them. Each occasionally needs something clarified, reviewed or approved. Individually, every interruption might be reasonable. Collectively, they could consume your entire working day.

How we schedule and coordinate autonomous work may therefore be constrained as much by the availability of human attention as by computational resources.

These are quite different workload characteristics from those of the agents I've mostly worked with: persistent processes that discover their own work, operate concurrently, maintain state over time and occasionally require human involvement.

I'm curious how existing systems behave under these conditions.

## Not all agents do the same work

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

These differences become particularly interesting when we look at how systems represent and manage the state of an agent's work.

Software engineering provides an example.

[Entire](https://entire.io/) extends Git workflows to preserve the history of agent activity associated with changes to source code. This allows future engineers and agents to investigate how particular changes came about.

[DeltaDB](https://delta.dev/deltadb), developed by Zed, uses conflict-free replicated data types to support distributed collaboration and preserve a continuously synchronised history of edits and conversations.

Both address problems around state and the history of work, but their abstractions are shaped by software development.

What would the equivalent of Entire look like for deep research?

Perhaps it would preserve the relationships between sources, evidence, claims and conclusions, allowing subsequent agents to understand how a conclusion was reached and reconsider it when new information becomes available.

The underlying problem of provenance exists in both domains. The systems implementing it may need to understand very different objects.

I find this distinction interesting. How much of the machinery for preserving the history of autonomous work can be generalised across domains, and how much depends on understanding the work itself?

## Understanding infrastructure demand

Other mechanisms support capabilities that agents use across many different kinds of work.

A financial research agent might generate Python to analyse financial statements. A legal agent might write a program to compare documents. A scientific agent might execute a simulation.

Software engineering is a workload. Code execution is a capability.

This helps explain why Entire and [Daytona](https://www.daytona.io/) address different markets. Entire's abstractions are closely tied to software development, while Daytona provides computational environments that agents across many domains can consume.

The same applies to research. Deep research can be a standalone product, but it's also a capability within sales, financial analysis, legal work and personal assistance.

These examples made me realise that categorising infrastructure companies according to the types of agents they support was insufficient.

I've started organising the landscape around four concepts:

| Concept | Question | Example |
|---|---|---|
| Workload | What needs to be accomplished? | Analyse a company's financial performance |
| Capability | What must the agent be able to do? | Generate and execute Python |
| Execution characteristics | What computational demands does this create? | Dynamic execution of potentially untrusted code |
| Infrastructure | What mechanisms support those demands? | Isolated computational environments |

The third is particularly useful when comparing agent systems.

A coding agent and an insurance agent might have little in common from a product perspective. But if both perform long-running operations that need to survive failures without repeating completed work, they share an engineering problem: durable execution.

| Execution characteristic | Supporting mechanisms |
|---|---|
| Long-running tasks | Durable execution and recovery |
| High concurrency | Scheduling and coordination |
| Generated programs | Isolated execution environments |
| Growing context | Context and memory management |
| Concurrent state modification | Consistency and conflict resolution |
| External side effects | Authority and transaction management |
| Uncertain outcomes | Evaluation and verification |
| High inference volumes | Caching and inference optimisation |

This gives me a way to compare systems independently of the industries in which they're deployed or the architectural boundaries of their implementations.

Two agents may perform very different work but exhibit similar execution characteristics. Conversely, two agents performing the same work may exhibit quite different execution characteristics because of differences in their models, harnesses or execution environments.

The latter is something we can investigate experimentally.

## Follow the customers

I spent much of my career working in enterprise infrastructure businesses before becoming a software engineer. One thing I learned is that you can often understand a technology market better by examining what customers buy than by examining how vendors position themselves.

I've been looking at customer relationships to understand which computational problems companies building agents are encountering in practice.

A few examples illustrate the distinctions above.

**Replit and Restate.** [Replit uses Restate](https://restate.dev/use-cases/replit) to orchestrate coding agents. Long sequences of model calls, tool invocations and filesystem operations need to survive failures. Durable execution is an existing distributed systems problem occurring in a new kind of workload.

**Rogo and E2B.** Rogo builds AI products for financial institutions and appears among [E2B's customers](https://e2b.dev/customers). The same isolated execution infrastructure that supports coding agents can support financial analysis.

**DeltaDB and Cloudflare.** [DeltaDB synchronises each thread](https://delta.dev/blog/fine-grained-version-control-for-agents) to its own Cloudflare Durable Object. Here, a company building specialised infrastructure for software development consumes more general-purpose distributed computing primitives.

**LangChain and enterprise operations.** [LangChain's customers](https://www.langchain.com/customers) span financial research, customer support, enterprise automation and software development. These teams share requirements around observing agent behaviour, diagnosing failures and evaluating changes despite building very different applications.

These customer stories provide examples of how computational requirements cross conventional industry boundaries.

They also reflect architectural decisions made under current conditions. A company buying an execution environment today may eventually consume one directly from its model provider. Another may bring more of its execution infrastructure in-house as its workload grows.

What interests me about these relationships is what they reveal about the work being performed and the engineering problems companies are encountering today.

## Producing, applying and improving intelligence

Looking at the customers of these infrastructure companies revealed something else. Some of the organisations consuming agent execution environments are using them to improve models rather than deliver autonomous work to end users.

Consider a production coding agent asked to fix a bug. It receives an objective, interacts with an environment, performs a series of actions and produces an outcome. We can evaluate that outcome using a test suite.

A reinforcement learning rollout intended to improve a model's coding abilities can follow a remarkably similar pattern. The model interacts with an environment and produces an outcome that is evaluated through a reward mechanism.

Both can require execution environments, inference, tools, isolation and verification. Both can benefit from executing multiple trajectories concurrently.

This helps explain why Daytona, E2B and [Modal](https://modal.com/) serve organisations involved in model training alongside companies deploying production agents.

There's also a third computational workload I've been looking at: improving deployed agents through their accumulated experience, without necessarily retraining the underlying model.

LangChain has been exploring this through a process it calls *dreaming*. Background jobs examine execution trajectories, human feedback and outcomes to identify information that might improve future agent behaviour.

A personal email agent, for example, can learn from corrections made to its drafts. But a correction might reflect a permanent preference or something specific to a single conversation. The agent needs to infer which interpretation is more likely from incomplete evidence.

It may also need to reconsider previously learned preferences as new evidence accumulates.

Maintaining the agent's memory becomes a workload in its own right.

We have three related activities:

- **Producing intelligence:** training models and evaluating their behaviour.
- **Applying intelligence:** executing autonomous work.
- **Improving deployed agents:** learning from accumulated experience through memory, skills and configuration.

Many infrastructure primitives are shared across all three.

I'm interested in how similar these workloads actually are from a computational perspective. A reinforcement learning rollout and a production agent execution may use similar primitives but have quite different requirements around latency, resource allocation, recovery and verification.

Understanding those differences might also help explain which engineering techniques developed for one kind of workload are applicable to another.

## What I'm going to investigate

Having looked at what models may absorb, how autonomous workloads are changing and what infrastructure companies are actually selling, I keep returning to three connected engineering problems.

**Execution.** How do different mechanisms for tool calling, generated code and subagent delegation behave under different workload conditions?

**State.** Semantic memory, execution progress, workspace state, provenance and inference caches have very different lifecycles and consistency requirements. How do these forms of state interact as agents become persistent and concurrent?

**Inference.** Decisions made in an agent harness affect the computational behaviour of the inference engine. Context compaction can affect prefix-cache reuse. Parallel agent execution may create opportunities to share computation. Under what conditions do these interactions become significant?

I'll start with deep research agents because they exhibit several useful characteristics for experimentation: growing context, heterogeneous tools, generated code and parallel investigations.

I'm interested in comparing three execution mechanisms:

- Direct model-driven tool calling.
- Dynamically generated code that coordinates tool execution.
- Delegation to independently executing subagents.

I'll start by studying Pi's source code to understand the execution path of a relatively small agent harness. From there, I'll examine implementations such as LangChain Deep Agents and Cloudflare Agents to understand how they approach different execution and state management problems.

I want to understand under which conditions one execution mechanism offers an advantage over another, and what accounts for that difference.

Generated code might reduce the number of model round trips required to complete a task but introduce additional failure modes. Subagent delegation might reduce elapsed time while increasing total inference consumption. Direct tool calling might prove more reliable as models become better at coordinating complex operations.

I'll compare task completion and correctness alongside execution time, inference consumption, recovery costs and any human intervention required.

Because agent execution is stochastic, I'll need repeated runs of the same tasks to distinguish differences in execution mechanisms from variation in model behaviour. I'll use initial experiments to understand that variation before determining the sample sizes for subsequent comparisons.

I'd also like to understand how sensitive the results are to changes in the underlying model.

I'll publish the code, experiments and findings here, including the things that don't work.

## Engineering for abundant intelligence

I don't know what the dominant architecture for autonomous computing will look like in five years, or how responsibilities will be divided between models, their surrounding platforms and applications.

But I've found a useful question for deciding which engineering problems to investigate:

**Does the problem become more or less important as models become more intelligent?**

The answer may depend on the workload, the model, the scale at which the system operates and the mechanisms available to it.

Some of the problems I'm interested in today may disappear before I've finished investigating them. Others may turn out to be familiar distributed systems problems with slightly different workload characteristics.

We've spent much of the last few years working out how to make intelligence available to software. I want to understand how software infrastructure evolves as intelligence becomes one of its largest consumers.

That's what I want to explore here.
