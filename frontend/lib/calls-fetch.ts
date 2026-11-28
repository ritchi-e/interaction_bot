import { api, rows, type CallRow } from "@/lib/api";

/** Fetch enough call history for dashboards (pagination defaults to 20). */
export async function fetchCalls(pageSize = 200): Promise<CallRow[]> {
  const data = await api<CallRow[] | { results: CallRow[] }>(`/api/calls/?page_size=${pageSize}`);
  return rows(data);
}
