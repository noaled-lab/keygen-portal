import config from "@/keygen/config"
import client from "@/keygen/client"
import { KeyListResponse } from "@/types/keys"

config.validate()

interface ListProps {
  policyId: string
  pageCursor?: string | null
  pageSize?: number
}

export default async function list({
  policyId,
  pageCursor,
  pageSize,
}: ListProps): Promise<KeyListResponse> {
  const params = new URLSearchParams()
  params.set("policy", policyId)
  if (pageSize != null) {
    params.set("page[size]", pageSize.toString())
    params.set("page[cursor]", pageCursor ?? "")
  }

  const result = (await client.request(
    `/accounts/${config.id}/keys?${params.toString()}`,
    {
      method: "GET",
    },
  )) as KeyListResponse

  return result
}
