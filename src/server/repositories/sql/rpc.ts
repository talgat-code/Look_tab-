/**
 * Вызов функции Postgres. Репозитории на SQL зависят только от этого интерфейса:
 * в приложении его реализует Supabase (PostgREST /rpc), в тестах — PGlite.
 */
export interface RpcClient {
  call<T>(fn: string, args?: Record<string, unknown>): Promise<T>;
}

interface SupabaseRpcLike {
  rpc(
    fn: string,
    args?: Record<string, unknown>,
  ): PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>;
}

export class RpcError extends Error {
  constructor(
    readonly fn: string,
    message: string,
    readonly code?: string,
  ) {
    super(`RPC ${fn}: ${message}`);
    this.name = "RpcError";
  }
}

export function supabaseRpc(client: SupabaseRpcLike): RpcClient {
  return {
    async call<T>(fn: string, args: Record<string, unknown> = {}) {
      const { data, error } = await client.rpc(fn, args);
      if (error) throw new RpcError(fn, error.message, error.code);
      return data as T;
    },
  };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Строка — UUID? Старые id из localStorage («p-001») в базу не отправляем. */
export const isUuid = (value: string): boolean => UUID.test(value);
