/** Проверка живости для хостинга и мониторинга. Данных не раскрывает. */
export function GET() {
  return Response.json({ status: "ok" });
}
