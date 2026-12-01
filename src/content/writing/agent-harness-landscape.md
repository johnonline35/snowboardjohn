---
title: The Agent Harness Landscape
description: "How do different agent architectures turn intelligence into work?"
published: 2026-12-01
status: published
kind: survey
tags: [harnesses, agents]
---

In my previous article, I explored the infrastructure we might need to build for a world of abundant intelligence. One of the ideas I developed was separating the decisions a model makes from the mechanisms required to execute those decisions.

I've been looking at agent harnesses as a starting point for investigating those mechanisms.

There are now a considerable number of open-source harnesses, frameworks and execution environments. I've been reading through their implementations to understand how they differ architecturally and where I should begin my investigation.

What interests me is the relationship between the architecture of a harness, the execution characteristics of the work it performs and the resources required to support that work.

## From intelligence to execution

Consider a deep research agent given the task of investigating an industry and producing a report.

The model might decide to search the web, retrieve documents, analyse a dataset, write a program or delegate parts of the investigation to other agents. Each decision creates work that needs to be executed somewhere.

The harness provides the mechanisms through which the model can perform that work.

At its simplest, a harness assembles context, invokes a model, executes the actions the model requests and returns the results. The process continues until the model produces a final response or execution is otherwise terminated.

:::figure{caption="Figure 1. A simplified agent execution loop. Production implementations also have termination conditions, error handling and interruption mechanisms."}

```mermaid
flowchart TD
    Task["Task"] --> Context["Assemble context"]
    Context --> Model["Invoke model"]
    Model --> Decision{"Action requested?"}
    Decision -->|Yes| Execute["Execute action"]
    Execute --> Record["Record result"]
    Record --> Context
    Decision -->|No| Result["Final response"]
```

:::

As tasks become more complex, the software surrounding this loop grows.

Context needs to be managed as information accumulates. Tools need execution environments. Subagents need their own contexts and lifecycles. Intermediate results need somewhere to live. Execution may need to survive interruptions.

How a harness implements these mechanisms influences the computational characteristics of the workload.

:::figure{caption="Figure 2. Extending the analytical model from my previous article to include the role of the harness."}

```mermaid
flowchart TD
    A["Workload"]
    B["Model and harness"]
    C["Execution characteristics"]
    D["Resource demand"]
    E["Infrastructure"]

    A --> B --> C --> D --> E
```

:::

Two agents using the same model to perform the same task might generate quite different execution trajectories.

One might accumulate information in a single context. Another might distribute the work across several subagents. A third might generate a program that retrieves, filters and processes information before returning the result to the model.

These approaches have different implications for inference requests, context growth, concurrency, storage and conventional computation.

The harnesses I've been investigating expose different architectural decisions at each of these boundaries.

## The architectural design space

I've found it useful to distinguish several dimensions of agent architecture.

| Dimension | Question |
| --- | --- |
| Composition | How is harness behaviour assembled? |
| Control flow | What controls the progression of execution? |
| Action representation | How does the model express the work it wants performed? |
| Execution state | How is the work represented and recorded? |
| Lifecycle | How long does an agent exist, and how does it resume work? |
| Resource management | Where does computation happen, and how is it coordinated? |

These dimensions overlap. A harness might have a composable middleware architecture, an event-based representation of execution and support for durable execution environments.

The following eight projects illustrate different approaches to these problems. I've included references to specific repository commits so the architectural descriptions can be examined against the source.

The diagrams are simplified representations of the relevant implementation boundaries.

## 1. Pi: a minimal execution core

[Pi](https://github.com/earendil-works/pi) is a useful starting point because its core execution machinery is relatively small.

The repository separates model-provider communication, agent execution and the higher-level coding-agent application.

The `pi-ai` package provides abstractions for interacting with different model providers. The `pi-agent-core` package contains the agent execution loop, state management and tool execution machinery. The coding-agent package adds session management, compaction, extensions and other application-level capabilities.

:::figure{caption="Figure 3. Pi's package and responsibility boundaries."}

```mermaid
flowchart TD
    App["Coding agent application"]
    Session["AgentSession<br/>Sessions · Compaction · Extensions"]
    Core["pi-agent-core<br/>packages/agent"]
    Loop["Agent execution loop"]
    Tools["Tool execution<br/>Sequential or parallel"]
    AI["pi-ai<br/>Model-provider abstraction"]
    Providers["Model providers"]

    App --> Session
    Session --> Core
    Core --> Loop
    Loop --> Tools
    Loop --> AI
    AI --> Providers
```

:::

The core loop is implemented in `packages/agent/src/agent-loop.ts`. It invokes the model, processes the response, executes requested tools and incorporates their results into the agent context.

The tool execution implementation supports both sequential and parallel execution.

Session-level functionality is implemented separately in the coding-agent package. `AgentSession`, for example, manages automatic and manual context compaction.

I find this separation useful because it provides a relatively small implementation against which more elaborate harnesses can be compared.

If I want to understand how a model response becomes a tool invocation, how execution state changes or when another model request is issued, I can begin with the core loop before investigating the additional capabilities.

Pi could also serve as a baseline for measuring the effects of more sophisticated context management and orchestration mechanisms.

**Source references**

- [Repository snapshot: e44181f](https://github.com/earendil-works/pi/tree/e44181f237a1fbe641ce71055a79ff214530aba4)
- [Agent execution loop](https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/agent/src/agent-loop.ts#L172-L389)
- [Tool execution](https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/agent/src/agent-loop.ts#L518-L592)
- [AgentSession](https://github.com/earendil-works/pi/blob/e44181f237a1fbe641ce71055a79ff214530aba4/packages/coding-agent/src/core/agent-session.ts)

## 2. Deep Agents: middleware composition

[LangChain Deep Agents](https://github.com/langchain-ai/deepagents) assembles a more extensive set of harness capabilities through middleware.

The `create_deep_agent()` function constructs the middleware configuration before passing it to LangChain's `create_agent()`, which produces an agent backed by LangGraph.

The middleware includes mechanisms for planning, filesystem access, subagent delegation, context summarisation, memory and skills. The precise composition depends on the agent's configuration.

:::figure{caption="Figure 4. Deep Agents composes harness behaviour above a graph-based execution runtime. Middleware capabilities are configuration-dependent."}

```mermaid
flowchart TD
    App["Application"]
    Create["create_deep_agent()"]

    subgraph Middleware["Harness middleware"]
        Planning["Planning"]
        Filesystem["Filesystem"]
        Subagents["Subagents"]
        Summary["Summarisation"]
        Memory["Memory"]
        Skills["Skills"]
    end

    LC["LangChain create_agent()"]
    LG["LangGraph execution graph"]
    Backend["Storage and execution backend"]
    Checkpoint["Optional checkpointer"]
    Model["Model provider"]

    App --> Create
    Create --> Middleware
    Middleware --> LC
    LC --> LG
    Filesystem -.-> Backend
    LG -.-> Checkpoint
    LG --> Model
```

:::

What interests me about this architecture is that several mechanisms affecting resource consumption are implemented within the same system.

Consider filesystem offloading. If a tool returns a large amount of information, the harness can store that information outside the active model context and retain a reference to it. The model can retrieve the relevant portions when needed.

This potentially changes the relationship between the amount of information an agent encounters and the amount of information processed by subsequent inference requests.

Subagent delegation introduces another set of trade-offs. A parent agent can delegate a task to another agent with its own context, allowing intermediate work to remain outside the parent's context.

The delegated work may require additional model requests, duplicate some information already available to the parent and introduce coordination overhead. Depending on the execution mechanism, it may also allow concurrent work.

Summarisation introduces a different trade-off. Reducing context size may decrease the computational cost of subsequent inference, but the summarisation itself requires computation and may discard information that becomes relevant later.

There is also a distinction between the backend used for files and execution and the checkpointer used to preserve graph state. Filesystem persistence and execution persistence solve different problems.

Deep Agents provides a useful environment in which to investigate these mechanisms and their interactions during a long-running task.

**Source references**

- [Repository snapshot: 865eacb](https://github.com/langchain-ai/deepagents/tree/865eacb852b2a337b619d189bc7bd391e2eec069)
- [Middleware composition and agent construction](https://github.com/langchain-ai/deepagents/blob/865eacb852b2a337b619d189bc7bd391e2eec069/libs/deepagents/deepagents/graph.py#L926-L1050)
- [Deep Agents implementation](https://github.com/langchain-ai/deepagents/tree/865eacb852b2a337b619d189bc7bd391e2eec069/libs/deepagents/deepagents)

## 3. Pydantic AI: composable capabilities

[Pydantic AI Harness](https://pydantic.dev/docs/ai/harness/) provides a library of capabilities that can be composed around a Pydantic AI agent.

The underlying agent machinery handles execution, while capabilities extend its behaviour through hooks, tools and other extension mechanisms.

The harness library includes workspaces, memory, subagents, context management and generated-code execution. Pydantic AI also provides integrations with durable execution systems.

:::figure{caption="Figure 5. Harness capabilities extend the Pydantic AI agent. Durable execution is an optional integration."}

```mermaid
flowchart TD
    App["Application"]
    Agent["Pydantic AI Agent"]

    subgraph Capabilities["Composable capabilities"]
        Workspace["Workspace"]
        Memory["Memory"]
        Subagents["Subagents"]
        Compact["Compaction"]
        Code["Code Mode"]
    end

    Graph["Agent execution graph"]
    Model["Model provider"]
    Durable["Optional durable execution integration"]

    App --> Agent
    Capabilities --> Agent
    Agent --> Graph
    Graph --> Model
    Durable -.-> Graph
```

:::

There are similarities between this architecture and Deep Agents. Both allow agent behaviour to be assembled from smaller mechanisms.

One particularly interesting aspect of Pydantic AI is the range of context-compaction strategies exposed by the harness library.

These include sliding-window, relevance-based, summarising and tiered compaction. There are also mechanisms for pruning and clearing tool results.

Each strategy changes the representation of information available to the model in a different way.

A sliding window removes older information. Relevance-based compaction attempts to identify what remains useful. Summarisation replaces information with a compressed representation.

From an infrastructure perspective, I'm interested in how these strategies affect subsequent inference requests.

Reducing the number of input tokens is one consideration. Preserving information needed to complete the task is another. Changes to the structure of the context may also affect the reuse of previously computed model state through prefix caching.

Pydantic AI is particularly interesting as a potential experimental platform because multiple implementations of these mechanisms are already available within a common agent framework.

Its durable execution integrations also provide an opportunity to investigate how the same agent behaviour can be executed under different persistence and recovery models.

**Source references**

- [Repository snapshot: 8085ad7](https://github.com/pydantic/pydantic-ai/tree/8085ad743d6b0b1cbb97c445abe2a745119f2524)
- [Harness capability exports](https://github.com/pydantic/pydantic-ai/blob/8085ad743d6b0b1cbb97c445abe2a745119f2524/src/pydantic_ai_harness/pydantic_ai_harness/__init__.py)
- [Agent implementation](https://github.com/pydantic/pydantic-ai/blob/8085ad743d6b0b1cbb97c445abe2a745119f2524/pydantic_ai_slim/pydantic_ai/agent/__init__.py)

## 4. DeepSeek: a replaceable execution loop

[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) has an interesting separation between the agent contract and the implementation of the execution loop.

The `AgentRegistry` accepts an implementation of `AgentFactory` through its `setFactory()` method.

The supplied `AgentLoop` plugin implements this contract and creates instances of `ReactLoopAgent`.

:::figure{caption="Figure 6. DeepSeek separates the agent factory contract from its supplied execution-loop implementation. The alternative implementation is illustrative."}

```mermaid
flowchart TD
    App["Application"]
    Registry["AgentRegistry"]
    Contract["AgentFactory contract"]
    Default["AgentLoop plugin"]
    React["ReactLoopAgent"]
    Alternative["Alternative factory implementation"]

    App --> Registry
    Registry --> Contract
    Default -->|Implements| Contract
    Default -->|Registers with| Registry
    Default -->|Creates| React
    Alternative -.->|Possible implementation| Contract
```

:::

The public contract allows components that use the agent registry to remain independent of the concrete execution-loop package.

This is a useful architectural boundary for investigating execution policies.

Suppose I wanted to compare a conventional model-tool loop with an implementation that dynamically delegates some operations to generated programs or other agents.

Changing the loop within an existing harness could require modifying several components and inadvertently changing other aspects of the system. The factory boundary offers a potential way to introduce another implementation while preserving more of the surrounding environment.

How much of the existing infrastructure an alternative implementation could reuse would depend on the requirements of the contract and the internal dependencies of the new loop.

This is something I would like to investigate further, particularly in the context of heterogeneous execution.

**Source references**

- [Repository snapshot: 841f76d](https://github.com/deepseek-ai/deepseek-harness/tree/841f76d3c51966375ebed9b25512ebce4ac02079)
- [Agent factory contract and registry](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/core/agent/src/index.ts#L178-L257)
- [AgentLoop implementation and registration](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/core/agent-loop/src/index.ts#L289-L334)

## 5. OpenHands: execution represented as events

[OpenHands](https://github.com/OpenHands/software-agent-sdk) represents agent interactions through a typed event system.

A conversation contains events representing messages, actions, observations and other aspects of execution.

The source includes a mechanism for converting compatible events into messages that can be supplied to the model: `LLMConvertibleEvent.events_to_messages()`.

:::figure{caption="Figure 7. A conceptual execution cycle based on OpenHands' event representation and event-to-message conversion."}

```mermaid
flowchart TD
    Conversation["LocalConversation"]
    History["Conversation event history"]
    Projection["Event-to-message projection"]
    Agent["Agent and model"]
    Action["Action event"]
    Tool["Tool executor"]
    Observation["Observation event"]
    Workspace["Execution workspace"]

    Conversation --> History
    History --> Projection
    Projection --> Agent
    Agent --> Action
    Action --> History
    Action --> Tool
    Tool --> Workspace
    Tool --> Observation
    Observation --> History
```

:::

This introduces a useful distinction between execution history and model context.

The history describes what happened during execution. The context contains a representation of information selected for a particular model invocation.

Those representations need not be identical.

An execution history might contain details about an operation that are useful for debugging or recovery but unnecessary for the model's next decision. Conversely, the context might contain information derived from several earlier events.

As agents perform longer tasks, the amount of execution information they generate could grow considerably.

Consider an agent that spends several hours investigating a problem, repeatedly executing programs, retrieving information and revising its work. Understanding its behaviour afterwards may require reconstructing the sequence of decisions and actions that led to the result.

A structured event representation provides a foundation for investigating these trajectories.

There are also implications for execution recovery. A record of actions and observations can help identify which operations have completed and which may need to be resumed.

Whether an operation can safely be replayed depends on the semantics of the operation and the guarantees provided by the execution environment.

I'm interested in what information needs to be preserved to make agent execution observable, reproducible and recoverable, and how that information relates to what the model needs to see.

**Source references**

- [Repository snapshot: 7b954a3](https://github.com/OpenHands/software-agent-sdk/tree/7b954a3e9f27e806ca97c7e8901daf891f526096)
- [Event representation and conversion to model messages](https://github.com/OpenHands/software-agent-sdk/blob/7b954a3e9f27e806ca97c7e8901daf891f526096/openhands-sdk/openhands/sdk/event/base.py#L109)
- [LocalConversation implementation](https://github.com/OpenHands/software-agent-sdk/blob/7b954a3e9f27e806ca97c7e8901daf891f526096/openhands-sdk/openhands/sdk/conversation/impl/local_conversation.py)

## 6. Codex: exposing the harness as a service

[OpenAI Codex](https://github.com/openai/codex) provides an example of a production agent execution engine that can be exposed to other applications.

Its Rust implementation contains a core library responsible for much of the execution machinery. The App Server depends on this library and exposes agent capabilities through an application protocol.

:::figure{caption="Figure 8. The Codex application-server integration. Other Codex interfaces may interact with the core through different paths."}

```mermaid
flowchart TD
    Client["App-server client"]
    Server["Codex App Server<br/>Requests · Responses · Events"]

    subgraph Core["codex-core"]
        Loop["Agent execution"]
        Context["Context and compaction"]
        Lifecycle["Agent lifecycle"]
        Execution["Execution and sandboxing"]
        Approvals["Approval handling"]
    end

    Model["Model provider"]
    Environment["Execution environment"]

    Client <-->|Protocol| Server
    Server --> Core
    Loop --> Model
    Execution --> Environment
```

:::

Exposing an agent harness through an application protocol introduces a different set of engineering requirements from embedding it directly within an application.

The execution engine needs to represent threads, turns and progress in a way that can be understood by a client. It needs to handle interruptions, approval requests and interactions that occur while an agent is working.

The interface also provides a boundary between the execution engine and the product through which a user interacts with it.

This is interesting in the context of autonomous work because I expect agents to increasingly be invoked by other software and other agents.

An execution engine might be used by a human interacting through an IDE, an automated system submitting tasks or an orchestration layer coordinating multiple agents.

These consumers have different requirements for observing progress, supplying additional information, cancelling work and retrieving results.

Codex provides a substantial implementation through which to investigate how these requirements influence the architecture of an agent execution engine.

OpenAI has also published engineering articles about the execution loop and application-server architecture, providing useful context for a subsequent source-code investigation.

**Source references**

- [Repository snapshot: 8c04e25](https://github.com/openai/codex/tree/8c04e2529c7793ab55d4d29457f2aef3fbdb4125)
- [App Server Cargo manifest](https://github.com/openai/codex/blob/8c04e2529c7793ab55d4d29457f2aef3fbdb4125/codex-rs/app-server/Cargo.toml#L48-L49)
- [Core library module declarations](https://github.com/openai/codex/blob/8c04e2529c7793ab55d4d29457f2aef3fbdb4125/codex-rs/core/src/lib.rs)
- [Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/)
- [Unlocking the Codex harness](https://openai.com/index/unlocking-the-codex-harness/)

## 7. smolagents: different representations of an action

[Hugging Face smolagents](https://github.com/huggingface/smolagents) provides two implementations of a multistep agent.

`ToolCallingAgent` produces structured tool calls. `CodeAgent` produces executable Python code.

Both inherit from `MultiStepAgent`, sharing elements of the surrounding agent machinery.

:::figure{caption="Figure 9. Two action representations implemented around shared multistep agent machinery."}

```mermaid
flowchart TD
    Base["MultiStepAgent"]

    ToolAgent["ToolCallingAgent"]
    CodeAgent["CodeAgent"]

    Calls["Structured tool calls"]
    Code["Generated Python"]

    Tools["Tool execution<br/>Parallel calls supported"]
    Executor["Python executor<br/>Local or remote"]

    Observation["Observation"]

    Base -->|Specialised by| ToolAgent
    Base -->|Specialised by| CodeAgent

    ToolAgent --> Calls --> Tools
    CodeAgent --> Code --> Executor

    Tools --> Observation
    Executor --> Observation
```

:::

The difference becomes interesting when a task contains several dependent operations.

Consider an agent investigating the financial performance of a group of companies. It has access to tools for retrieving company information, retrieving financial statements and calculating financial ratios.

A conventional tool-calling approach might involve retrieving information, passing the results back to the model, identifying the relevant statements, retrieving them and then requesting the required calculations.

A generated program could express some of those dependencies directly.

:::figure{caption="Figure 10. Two possible trajectories for a dependent-tool workload. The number of model invocations is illustrative."}

```mermaid
flowchart TD
    subgraph A["Model-mediated execution"]
        M1["Model"] --> T1["Retrieve companies"]
        T1 --> M2["Model"]
        M2 --> T2["Retrieve statements"]
        T2 --> M3["Model"]
        M3 --> T3["Calculate ratios"]
        T3 --> M4["Model"]
    end

    subgraph B["Generated-code execution"]
        N1["Model"] --> Program

        subgraph Program["Generated program"]
            P1["Retrieve companies"]
            P2["Retrieve statements"]
            P3["Calculate ratios"]

            P1 --> P2 --> P3
        end

        Program --> N2["Model"]
    end
```

:::

The generated program can retain intermediate results, perform calculations and implement control flow without requiring another model invocation for each operation.

This is particularly interesting when the intermediate operations can be expressed deterministically.

The conventional tool-calling implementation in smolagents also supports parallel execution. Independent tool calls can therefore be issued together, reducing the number of model round trips.

The potential advantage of generated code becomes clearer when operations are dependent on one another but the dependencies can be expressed programmatically.

There are additional costs and requirements. The model needs to generate a correct program. The program needs an appropriate execution environment. Errors need to be handled, and access to tools and external resources needs to be controlled.

I'm interested in how different representations of an action change the distribution of computation between the model and conventional execution environments.

smolagents provides a useful starting point because both mechanisms are implemented within the same library.

**Source references**

- [Repository snapshot: 81a339c](https://github.com/huggingface/smolagents/tree/81a339c3b29e5896023e14116a90b40139af1f71)
- [MultiStepAgent](https://github.com/huggingface/smolagents/blob/81a339c3b29e5896023e14116a90b40139af1f71/src/smolagents/agents.py#L268)
- [ToolCallingAgent](https://github.com/huggingface/smolagents/blob/81a339c3b29e5896023e14116a90b40139af1f71/src/smolagents/agents.py#L1217)
- [Parallel tool execution](https://github.com/huggingface/smolagents/blob/81a339c3b29e5896023e14116a90b40139af1f71/src/smolagents/agents.py#L1428-L1432)
- [CodeAgent](https://github.com/huggingface/smolagents/blob/81a339c3b29e5896023e14116a90b40139af1f71/src/smolagents/agents.py#L1507)

## 8. Cloudflare Think: the lifecycle of an agent

[Cloudflare Agents](https://github.com/cloudflare/agents) introduces another architectural dimension through its use of Durable Objects.

The source makes the relationship between its harness and runtime particularly clear.

`Think` extends `Agent`, which extends Cloudflare's `DurableObject` class.

:::figure{caption="Figure 11. The class hierarchy underlying Cloudflare Think, with simplified responsibility annotations."}

```mermaid
flowchart TD
    Think["Think<br/>Chat agent harness"]
    Agent["Agent<br/>Lifecycle and durable capabilities"]
    DO["DurableObject<br/>Cloudflare runtime"]

    Think -->|extends| Agent
    Agent -->|extends| DO

    Think --- Execution["Model and tool execution"]
    Agent --- Scheduling["Scheduling and lifecycle"]
    DO --- Storage["Persistent storage"]
    DO --- Identity["Object identity"]
```

:::

Durable Objects provide independently addressable computational entities with persistent storage.

An agent associated with a Durable Object can maintain an identity and state beyond the lifetime of an individual in-memory instance.

This provides an environment in which agents can be modelled as persistent entities with their own lifecycles.

:::figure{caption="Figure 12. A possible deployment of independently addressable agents. Communication paths are illustrative rather than a prescribed Think topology."}

```mermaid
flowchart TD
    App["Application or coordinating agent"]

    subgraph Runtime["Cloudflare execution infrastructure"]
        subgraph A["Durable Object A"]
            HA["Harness"]
            SA["Stored state"]
        end

        subgraph B["Durable Object B"]
            HB["Harness"]
            SB["Stored state"]
        end

        subgraph C["Durable Object C"]
            HC["Harness"]
            SC["Stored state"]
        end
    end

    App --> HA
    App --> HB
    App --> HC
    HA <--> HB
    HB <--> HC

    HA <--> SA
    HB <--> SB
    HC <--> SC
```

:::

Consider a research agent delegating investigations to a hundred other agents.

Those agents might have different execution durations, require different resources and encounter different failure conditions. Some might be waiting for external operations while others are making inference requests or executing programs.

There needs to be a mechanism for identifying each agent, maintaining its state, scheduling work and coordinating the results.

There is also the problem of interruption.

Suppose an agent requests an external operation, but its execution environment disappears before the result has been recorded. When execution resumes, the system needs to determine what happened to the operation.

Persistent state alone cannot establish whether an external operation completed. The required recovery mechanism depends on the operation's semantics and whether it can be safely repeated.

Cloudflare Think contains mechanisms for durable chat execution and recovery. These provide a concrete implementation to investigate when examining these problems.

Cloudflare's separation of execution infrastructure from the harness is particularly relevant to my broader research direction. Different harnesses can operate within the same infrastructure, allowing questions about agent behaviour to be distinguished from questions about the environment in which it executes.

**Source references**

- [Repository snapshot: 0dce3aa](https://github.com/cloudflare/agents/tree/0dce3aa106b0b3c6efd4245269bcdd61c76de23f)
- [Think implementation](https://github.com/cloudflare/agents/blob/0dce3aa106b0b3c6efd4245269bcdd61c76de23f/packages/think/src/think.ts#L1100-L1104)
- [Agent implementation](https://github.com/cloudflare/agents/blob/0dce3aa106b0b3c6efd4245269bcdd61c76de23f/packages/agents/src/index.ts#L442-L448)
- [Cloudflare Agents documentation](https://developers.cloudflare.com/agents/)

## The broader landscape

There are many other projects that expose interesting architectural decisions.

Some provide complete agent applications. Some provide primitives for constructing agents. Others provide execution infrastructure.

| Project | Area of interest |
| --- | --- |
| [Claude Agent SDK](https://code.claude.com/docs/en/agent-sdk) | Context engineering, delegation and long-running execution |
| [OpenCode](https://github.com/sst/opencode) | Model-independent coding-agent execution |
| [Gemini CLI](https://github.com/google-gemini/gemini-cli) | Extensible terminal-based agents |
| [Qwen Code](https://github.com/QwenLM/qwen-code) | Coding agents within open-model ecosystems |
| [Mistral Vibe](https://github.com/mistralai/mistral-vibe) | Model-oriented coding agents |
| [Goose](https://github.com/block/goose) | Extensible local agents and tool integration |
| [Cline](https://github.com/cline/cline) | Human approval and IDE integration |
| [Aider](https://github.com/Aider-AI/aider) | Repository representation and code editing |
| [mini-SWE-agent](https://github.com/SWE-agent/mini-swe-agent) | Minimal coding-agent experiments |
| [Continue](https://github.com/continuedev/continue) | IDE-based agent integration |
| [OpenAI Agents SDK](https://github.com/openai/openai-agents-python) | Orchestration, handoffs and tracing |
| [Google ADK](https://github.com/google/adk-python) | Agent composition and hierarchical execution |
| [Microsoft Agent Framework](https://github.com/microsoft/agent-framework) | Agent workflows and persistence |
| [Mastra](https://github.com/mastra-ai/mastra) | TypeScript agent and workflow infrastructure |
| [AWS Strands Agents](https://github.com/strands-agents/sdk-python) | Model-driven orchestration |
| [CrewAI](https://github.com/crewAIInc/crewAI) | Multi-agent collaboration |
| [LlamaIndex](https://github.com/run-llama/llama_index) | Data-oriented agent workflows |
| [Vercel AI SDK](https://github.com/vercel/ai) | Model interaction and tool-execution primitives |
| [Letta](https://github.com/letta-ai/letta) | Persistent identity and mutable agent memory |
| [OpenClaw](https://github.com/openclaw/openclaw) | Persistent personal agents |
| [Hermes Agent](https://github.com/NousResearch/hermes-agent) | Long-term memory and cross-session execution |
| [Browser Use](https://github.com/browser-use/browser-use) | Browser-oriented action execution |
| [Agent Zero](https://github.com/frdel/agent-zero) | General-purpose autonomous environments |
| [AutoGPT](https://github.com/Significant-Gravitas/AutoGPT) | Autonomous task execution |
| [YC QM](https://labs.ycombinator.com/qm/) | Shared agent environments and organisational coordination |
| [LangGraph](https://github.com/langchain-ai/langgraph) | Graph execution and checkpointing |
| [Temporal](https://temporal.io/) | Durable workflow execution |
| [Restate](https://restate.dev/) | Durable execution and service coordination |
| [DBOS](https://www.dbos.dev/) | Database-backed durable execution |
| [AWS Bedrock AgentCore](https://aws.amazon.com/bedrock/agentcore/) | Managed agent execution infrastructure |

Several of these systems warrant their own investigations.

Letta is particularly interesting for understanding persistent agent identity and how information evolves across tasks.

YC's QM operates at another architectural boundary. It provides a shared environment within which agents can operate as part of an organisation, introducing questions about coordination, permissions and shared resources.

Temporal, Restate and DBOS provide existing approaches to durable computation that could be used to investigate which properties of agent execution differ from those of conventional distributed applications.

The table reflects an initial review of the broader ecosystem. My source-level examination for this article concentrated on the eight implementations described above.

## Where these systems fit

Looking across these projects, it becomes apparent that their architectural differences exist at several levels.

:::figure{caption="Figure 13. An analytical model of the different architectural concerns involved in autonomous execution. Real implementations can span several of these levels, and interactions between them are not strictly hierarchical."}

```mermaid
flowchart TD
    A["Application and organisational environment<br/>Research · Coding · Shared workspaces"]
    B["Harness composition<br/>Tools · Context · Memory · Delegation"]
    C["Execution policy<br/>Agent loop · Control flow · Action representation"]
    D["Execution state and representation<br/>Events · Messages · Checkpoints"]
    E["Runtime infrastructure<br/>Scheduling · Persistence · Isolation"]
    F["Inference infrastructure<br/>Model serving · KV cache · GPU scheduling"]

    A --> B --> C --> D --> E --> F
```

:::

Deep Agents and Pydantic AI expose interesting mechanisms for composing harness behaviour.

Pi and DeepSeek provide useful boundaries for investigating the execution loop itself.

smolagents provides a way to investigate different representations of actions.

OpenHands provides an interesting representation of execution history, while Codex exposes its execution engine through an application protocol.

Cloudflare provides an environment in which agents can have persistent identities and independently managed lifecycles.

The projects overlap considerably in their capabilities. I'm interested in these particular aspects because they expose architectural boundaries that can be investigated independently.

## Architectural decisions and computational consequences

The relationship between architecture and infrastructure becomes clearer when considering the computational consequences of individual mechanisms.

| Mechanism | Potential benefit | Additional costs or requirements |
| --- | --- | --- |
| Context compaction | Smaller subsequent inference inputs | Compaction computation, information loss, possible changes to cache reuse |
| Filesystem offloading | Reduced active context | Storage, retrieval and additional tool operations |
| Subagent delegation | Context isolation and concurrent work | Additional inference requests, duplicated information, coordination |
| Parallel tool execution | Reduced elapsed execution time | Resource contention and concurrent operation management |
| Generated-code execution | Fewer model-mediated operations | Program generation, sandbox execution and error handling |
| Event-based execution | Observable and reconstructable trajectories | Event persistence and processing |
| Checkpointing | Recovery of execution state | Storage, checkpoint overhead and recovery semantics |
| Persistent agent identity | Continuity across tasks | State retention, retrieval and lifecycle management |
| Remote execution environments | Isolation and independent resource allocation | Provisioning, networking and environment management |

These are potential consequences. Their magnitude depends on the implementation and the characteristics of the workload.

Parallel delegation, for example, could reduce the time required to complete a research task while increasing the total number of tokens processed.

Context compaction could reduce the size of subsequent inference requests while introducing an additional model invocation and changing which parts of the context remain eligible for prefix-cache reuse.

Generated-code execution could reduce the number of inference round trips while increasing computation in a sandbox.

The infrastructure implications depend on how these mechanisms are used in practice.

## Characterising execution

I want to investigate these differences by examining the execution trajectories generated by agentic workloads.

An execution trajectory could include model invocations, tool calls, generated programs, subagent lifecycles, context changes, state transitions and other operations performed during a task.

Consider two possible execution trajectories for the same research task.

:::figure{caption="Figure 14. Illustrative trajectories for a single-context and delegated research workload."}

```mermaid
flowchart TD
    Task["Research task"]

    subgraph A["Single-context execution"]
        A1["Model"]
        A2["Retrieve information"]
        A3["Model"]
        A4["Analyse information"]
        A5["Model"]

        A1 --> A2 --> A3 --> A4 --> A5
    end

    subgraph B["Delegated execution"]
        B1["Parent agent"]
        B2["Research agent A"]
        B3["Research agent B"]
        B4["Research agent C"]
        B5["Parent synthesis"]

        B1 --> B2
        B1 --> B3
        B1 --> B4
        B2 --> B5
        B3 --> B5
        B4 --> B5
    end

    Task --> A1
    Task --> B1

    A5 --> RA["Resource profile A"]
    B5 --> RB["Resource profile B"]
```

:::

These trajectories might differ in several measurable ways.

| Characteristic | Possible measurements |
| --- | --- |
| Inference | Request count, input tokens, output tokens |
| Context | Context growth, compaction frequency, information retained |
| Concurrency | Active agents, concurrent requests, dependency structure |
| Time | Task duration, inference time, tool execution time |
| Execution | Tool calls, program executions, retries and failures |
| Persistence | State size, checkpoint frequency, recovery operations |
| Inference efficiency | Cached prefix tokens, prefill computation, throughput |
| Outcome | Task completion, factual accuracy, information coverage |

Some of these measurements can be captured entirely within the harness. Others require visibility into the execution environment or inference infrastructure.

Prefix-cache reuse, for example, cannot be reliably determined solely from the number of input tokens observed by the harness. It requires information about the inference server's cache behaviour.

This is one of the reasons I'm interested in eventually connecting harness-level instrumentation with inference-level telemetry.

It should allow me to investigate how the decisions made at one layer influence computation at another.

## Where I'm going to start

My plan is to begin with Pi and then undertake a more detailed investigation of Deep Agents.

Pi's relatively small execution core will allow me to establish a clearer understanding of the fundamental mechanics: how context is assembled, how a model response becomes an action, how tool execution changes state and how the loop progresses.

Deep Agents provides several of the mechanisms I want to investigate within a single implementation. These include context compaction, filesystem offloading, subagent delegation and graph-based execution.

I also intend to examine Pydantic AI as a potential experimental platform because of the different implementations of context-management and execution capabilities available within its architecture.

My initial workload will be deep research.

Research tasks can generate large amounts of information, require repeated interactions with external tools and contain work that can potentially be delegated or expressed as programs. These characteristics should make several of the mechanisms described in this article observable.

The first step is to reconstruct the execution machinery from the source, instrument it and establish a reproducible baseline.

Once I understand what is happening during execution, I'll begin investigating how the different mechanisms affect the characteristics of the workload.

## Research notes

This article is an architectural survey based on public documentation and inspection of selected implementation files at the referenced repository commits.

The architectural diagrams describe selected implementation boundaries and conceptual execution paths. They are not complete dependency graphs or measured execution traces.

The computational implications discussed throughout the article are questions for subsequent investigation. I have yet to establish controlled measurements of the relative performance, efficiency or reliability of these systems.
