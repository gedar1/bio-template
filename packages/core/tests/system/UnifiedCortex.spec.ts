import { describe, expect, it, vi } from "vitest";
import { UnifiedCortex } from "../../src/system/implementations/UnifiedCortex.js";
import type { ILLMProvider } from "../../src/system/providers/ILLMProvider.js";
import type {
  LLMRequest,
  LLMResponse,
  LLMStreamEvent,
} from "../../src/system/providers/providerTypes.js";
import { ProviderError } from "../../src/errors.js";
import type { IReflexExecutor } from "../../src/system/strategies/IReflexExecutor.js";
import { DefaultPendingChainStore } from "../../src/system/strategies/DefaultPendingChainStore.js";
import {
  PENDING_DISCARDED_WARNING,
  PENDING_GAVE_UP_WARNING,
} from "../../src/atoms/chainExtraction.js";
import type { ChainDefinition } from "../../src/config/chainSchema.js";
import { BaseOrganisms } from "../../src/organisms/BaseOrganisms.js";

function reflexExecutor(): IReflexExecutor {
  return {
    initialize: async () => undefined,
    trackInput: () => undefined,
    recordStep: () => undefined,
    queryReflex: async () => null,
    saveReflex: async () => undefined,
  };
}

function chainReflexExecutor(sequence: string): IReflexExecutor {
  return {
    ...reflexExecutor(),
    queryReflex: async () => ({
      record: {
        id: 0,
        taskSummary: "prueba",
        sequence,
        steps: [],
        successCount: 0,
        failureCount: 0,
        lastUsed: Date.now(),
        schemaVersions: null,
      },
      similarity: 0.9,
      compositeScore: 0.9,
      mode: "hint",
    }),
  };
}

function chain(overrides: Partial<ChainDefinition> = {}): ChainDefinition {
  return {
    id: "cadena-prueba",
    description: "Cadena de prueba",
    requires: [],
    steps: [{ cell: "memory", tool: "db_find", args: {} }],
    setup: [],
    done: "Cadena completada.",
    ...overrides,
  };
}

class FakeChainOrganism extends BaseOrganisms {
  constructor() {
    super("Tenant-test", ["memory"]);
  }

  async process(_intention: unknown): Promise<unknown> {
    return null;
  }

  override async stimulate(_customType: string): Promise<void> {}
}

class ViewChainOrganism extends BaseOrganisms {
  constructor(private readonly result: unknown) {
    super("Tenant-test", ["memory"]);
  }

  async process(_intention: unknown): Promise<unknown> {
    return null;
  }

  override async stimulate(_customType: string): Promise<void> {}

  override async inspectTools(): Promise<Array<{ name: string }>> {
    return [{ name: "db_find" }];
  }

  override async callTool(): Promise<unknown> {
    return this.result;
  }
}

function response(
  text: string,
  toolCalls: LLMResponse["toolCalls"] = [],
): LLMResponse {
  return {
    text,
    toolCalls,
    usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
    finishReason: toolCalls.length ? "tool_use" : "stop",
  };
}

class MockProvider implements ILLMProvider {
  readonly name = "gemini" as const;
  readonly model = "mock";
  readonly requests: LLMRequest[] = [];
  completeCalls = 0;
  streamCalls = 0;

  async complete(request: LLMRequest): Promise<LLMResponse> {
    this.requests.push(request);
    this.completeCalls += 1;
    if (this.completeCalls === 1) {
      return response("", [{ id: "call-1", name: "do", arguments: {} }]);
    }
    return response("final");
  }

  async *stream(_request: LLMRequest): AsyncGenerator<LLMStreamEvent> {
    this.streamCalls += 1;
    yield { type: "text_delta", text: "streamed" };
    yield { type: "completed", response: response("streamed") };
  }
}

class FailingProvider implements ILLMProvider {
  readonly name = "gemini" as const;
  readonly model = "mock";
  async complete(): Promise<LLMResponse> {
    throw new ProviderError("gemini", "timeout", "transport timeout", {
      retryable: true,
    });
  }
  async *stream(): AsyncGenerator<LLMStreamEvent> {
    throw new ProviderError("gemini", "timeout", "transport timeout", {
      retryable: true,
    });
  }
}

class FallbackProvider implements ILLMProvider {
  readonly name = "claude" as const;
  readonly model = "mock";
  async complete(): Promise<LLMResponse> {
    return response("fallback");
  }
  async *stream(): AsyncGenerator<LLMStreamEvent> {
    yield { type: "completed", response: response("fallback") };
  }
}

describe("UnifiedCortex coordination", () => {
  it("records structured assistant/tool messages and continues with the same provider", async () => {
    const provider = new MockProvider();
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", provider]]),
      singleProvider: true,
      reflexExecutor: reflexExecutor(),
    });
    vi.spyOn(cortex, "executeAction").mockResolvedValue("ok");

    await cortex.chat("ejecuta");

    expect(provider.completeCalls).toBe(2);
    expect(
      provider.requests[1].messages.map((message) => message.role),
    ).toEqual(["system", "user", "assistant", "tool"]);
    expect(provider.requests[1].messages[3]).toMatchObject({
      role: "tool",
      toolCallId: "call-1",
      content: "ok",
      isError: false,
    });
    expect(cortex.getHistory().at(-1)?.content).toBe("final");
  });

  it("consumes a stream once and publishes only final text", async () => {
    const provider = new MockProvider();
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", provider]]),
      singleProvider: true,
      reflexExecutor: reflexExecutor(),
    });

    const chunks: string[] = [];
    for await (const chunk of cortex.chatStream("hola")) chunks.push(chunk);

    expect(provider.streamCalls).toBe(1);
    expect(chunks).toEqual(["streamed"]);
  });

  it("evaluates reflex input once for a streamed conversation", async () => {
    const executor = reflexExecutor();
    const trackInput = vi.spyOn(executor, "trackInput");
    const queryReflex = vi.spyOn(executor, "queryReflex");
    const provider = new MockProvider();
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", provider]]),
      singleProvider: true,
      reflexExecutor: executor,
    });

    for await (const _chunk of cortex.chatStream("hola")) {
      // consume the complete stream
    }

    expect(trackInput).toHaveBeenCalledOnce();
    expect(queryReflex).toHaveBeenCalledOnce();
  });

  it("merges hot-reload updates queued during an active session", async () => {
    let release: () => void = () => undefined;
    const blocked = new Promise<void>((resolve) => {
      release = resolve;
    });
    const provider: ILLMProvider = {
      name: "gemini",
      model: "mock",
      complete: async () => {
        await blocked;
        return response("done");
      },
      async *stream() {
        yield { type: "completed", response: response("done") };
      },
    };
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      fallbackOrder: ["claude", "nvidia"],
      providers: new Map([["gemini", provider]]),
      reflexExecutor: reflexExecutor(),
    });
    const task = cortex.chat("reload");
    await vi.waitFor(() => expect(cortex.isSessionActive()).toBe(true));
    cortex.reconfigure({ primaryProvider: "claude" });
    cortex.reconfigure({ fallbackOrder: ["nvidia"] });
    release();
    await task;

    expect(cortex.getProviderConfig()).toEqual({
      primaryProvider: "claude",
      fallbackOrder: ["nvidia"],
    });
  });

  it("falls back before effects and keeps the attempt list for total failure", async () => {
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      fallbackOrder: ["claude"],
      providers: new Map([
        ["gemini", new FailingProvider()],
        ["claude", new FallbackProvider()],
      ]),
      reflexExecutor: reflexExecutor(),
    });

    await cortex.chat("fallback");
    expect(cortex.getHistory().at(-1)?.content).toBe("fallback");
    expect(cortex.geminiBreaker.getFailureCount()).toBe(1);
  });

  it("responde con el texto de la herramienta cuando la cadena declara respond tool", async () => {
    const provider = new MockProvider();
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", provider]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [chain({ respond: "tool" })],
    });
    cortex.registerOrganism(new FakeChainOrganism());
    const executeAction = vi
      .spyOn(cortex, "executeAction")
      .mockResolvedValue("resultado de la herramienta");

    await cortex.chat("ejecuta la cadena");

    expect(executeAction).toHaveBeenCalledWith("db_find", {});
    expect(provider.completeCalls).toBe(0);
    expect(cortex.getHistory().at(-1)?.content).toBe(
      "resultado de la herramienta",
    );
  });

  it("mantiene done cuando la cadena no declara respond", async () => {
    const provider = new MockProvider();
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", provider]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [chain()],
    });
    cortex.registerOrganism(new FakeChainOrganism());
    vi.spyOn(cortex, "executeAction").mockResolvedValue(
      "resultado de la herramienta",
    );

    await cortex.chat("ejecuta la cadena");

    expect(provider.completeCalls).toBe(0);
    expect(cortex.getHistory().at(-1)?.content).toBe("Cadena completada.");
  });

  it("usa done si respond tool no produce texto", async () => {
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", new MockProvider()]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [chain({ respond: "tool" })],
    });
    cortex.registerOrganism(new FakeChainOrganism());
    vi.spyOn(cortex, "executeAction").mockResolvedValue("");

    await cortex.chat("ejecuta la cadena");

    expect(cortex.getHistory().at(-1)?.content).toBe("Cadena completada.");
  });
});

describe("cadenas con varios datos", () => {
  const textAndUrl = chain({
    requires: [
      { name: "texto", extractor: "text", ask: "¿Qué texto?" },
      { name: "url", extractor: "url", ask: "¿Qué URL?" },
    ],
    steps: [
      {
        cell: "memory",
        tool: "db_find",
        args: { texto: "$requires.texto", url: "$requires.url" },
      },
    ],
  });

  it("pide el dato que falta y conserva el que ya tenía", async () => {
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", new MockProvider()]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [textAndUrl],
    });
    cortex.registerOrganism(new FakeChainOrganism());
    const executeAction = vi
      .spyOn(cortex, "executeAction")
      .mockResolvedValue("ok");

    await cortex.chat("hola");
    expect(cortex.getHistory().at(-1)?.content).toBe("¿Qué URL?");
    expect(executeAction).not.toHaveBeenCalled();

    await cortex.chat("https://example.com");
    expect(executeAction).toHaveBeenCalledWith("db_find", {
      texto: "hola",
      url: "https://example.com/",
    });
  });

  it("un opcional ausente no se pregunta y llega como undefined", async () => {
    const optionalChain = chain({
      requires: [
        { name: "texto", extractor: "text", ask: "¿Qué texto?" },
        {
          name: "url",
          extractor: "url",
          ask: "¿Qué URL?",
          optional: true,
        },
      ],
      steps: [
        {
          cell: "memory",
          tool: "db_find",
          args: { texto: "$requires.texto", url: "$requires.url" },
        },
      ],
    });
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", new MockProvider()]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [optionalChain],
    });
    cortex.registerOrganism(new FakeChainOrganism());
    const executeAction = vi
      .spyOn(cortex, "executeAction")
      .mockResolvedValue("ok");

    await cortex.chat("hola");

    expect(executeAction).toHaveBeenCalledWith("db_find", {
      texto: "hola",
      url: undefined,
    });
  });
});

describe("consulta pendiente con retry", () => {
  const retry = "No veo una URL. ¿Puedes repetirla?";
  const chainWithRetry = (withRetry: boolean) =>
    chain({
      requires: [
        {
          name: "url",
          extractor: "url",
          ask: "¿Qué URL?",
          ...(withRetry ? { retry } : {}),
        },
      ],
    });

  it("mantiene la consulta pendiente mientras queden intentos", async () => {
    const pendingChains = new DefaultPendingChainStore();
    const cortex = new UnifiedCortex({
      providers: new Map(),
      reflexExecutor: reflexExecutor(),
      chains: [chainWithRetry(true)],
      pendingChains,
    });
    pendingChains.set(cortex.getSessionId(), "cadena-prueba", {
      missing: "url",
    });

    await cortex.chat("primer intento sin URL");
    expect(cortex.getHistory().at(-1)?.content).toBe(retry);
    expect(pendingChains.get(cortex.getSessionId())).toBeTruthy();

    await cortex.chat("segundo intento sin URL");
    expect(cortex.getHistory().at(-1)?.content).toBe(PENDING_GAVE_UP_WARNING);
    expect(pendingChains.get(cortex.getSessionId())).toBeFalsy();
  });

  it("sin retry, descarta la consulta con el aviso general", async () => {
    const pendingChains = new DefaultPendingChainStore();
    const cortex = new UnifiedCortex({
      providers: new Map(),
      reflexExecutor: reflexExecutor(),
      chains: [chainWithRetry(false)],
      pendingChains,
    });
    pendingChains.set(cortex.getSessionId(), "cadena-prueba", {
      missing: "url",
    });

    await cortex.chat("respuesta sin URL");

    expect(cortex.getHistory().at(-1)?.content).toBe(PENDING_DISCARDED_WARNING);
    expect(pendingChains.get(cortex.getSessionId())).toBeFalsy();
  });
});

describe("guarda de cadenas por términos", () => {
  it("no ejecuta una cadena cuando el mensaje contiene un avoidTerm", async () => {
    const provider = new FallbackProvider();
    const cortex = new UnifiedCortex({
      primaryProvider: "claude",
      providers: new Map([["claude", provider]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [chain({ avoidTerms: ["bloqueado"] })],
    });
    cortex.registerOrganism(new FakeChainOrganism());
    const executeAction = vi.spyOn(cortex, "executeAction");

    await cortex.chat("hola bloqueado");

    expect(executeAction).not.toHaveBeenCalled();
    expect(cortex.getHistory().at(-1)?.content).toBe("fallback");
  });

  it("ejecuta la cadena cuando el mensaje no contiene los avoidTerms", async () => {
    const provider = new MockProvider();
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", provider]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [chain({ avoidTerms: ["bloqueado"] })],
    });
    cortex.registerOrganism(new FakeChainOrganism());
    const executeAction = vi
      .spyOn(cortex, "executeAction")
      .mockResolvedValue("ok");

    await cortex.chat("hola");

    expect(executeAction).toHaveBeenCalledWith("db_find", {});
    expect(provider.completeCalls).toBe(0);
  });
});

describe("vistas de cadenas", () => {
  const card = {
    type: "card" as const,
    titleKey: "chat.test",
    params: {},
    items: [{ key: "total", format: "cents" as const, value: 100 }],
  };

  function viewResult(view: unknown) {
    return {
      content: [{ type: "text", text: "texto herramienta" }],
      structuredContent: { view },
    };
  }

  it("expone la vista producida y responde con done cuando coincide", async () => {
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", new MockProvider()]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [chain({ respond: "tool", view: "card", done: "Vista lista." })],
    });
    cortex.registerOrganism(new ViewChainOrganism(viewResult(card)));

    await cortex.chat("ejecuta la cadena");

    expect(cortex.currentView()).toEqual(card);
    expect(cortex.getHistory().at(-1)?.content).toBe("Vista lista.");
  });

  it("descarta una vista que no coincide con el tipo declarado", async () => {
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", new MockProvider()]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [chain({ respond: "tool", view: "table", done: "Vista lista." })],
    });
    cortex.registerOrganism(new ViewChainOrganism(viewResult(card)));

    await cortex.chat("ejecuta la cadena");

    expect(cortex.currentView()).toBeNull();
    expect(cortex.getHistory().at(-1)?.content).toBe("texto herramienta");
  });

  it("acepta cualquier vista si la cadena no declara tipo", async () => {
    const cortex = new UnifiedCortex({
      primaryProvider: "gemini",
      providers: new Map([["gemini", new MockProvider()]]),
      singleProvider: true,
      reflexExecutor: chainReflexExecutor("db_find"),
      chains: [chain({ respond: "tool", done: "Vista lista." })],
    });
    cortex.registerOrganism(new ViewChainOrganism(viewResult(card)));

    await cortex.chat("ejecuta la cadena");

    expect(cortex.currentView()).toEqual(card);
    expect(cortex.getHistory().at(-1)?.content).toBe("Vista lista.");
  });
});
