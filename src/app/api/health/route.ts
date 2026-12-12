import { dataSource } from "@/server/repositories";

/**
 * Проверка живости для хостинга и мониторинга. Ключей и данных не раскрывает;
 * data — откуда сейчас идёт каталог: "supabase" или "mock".
 */
export function GET() {
  return Response.json({ status: "ok", data: dataSource });
}
