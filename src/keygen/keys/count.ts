import config from "@/keygen/config"
import client from "@/keygen/client"
import { KeyListResponse } from "@/types/keys"

config.validate()

interface CountProps {
  policyId: string
}

// keyset (cursor) pagination doesn't return a total, so ask for a single
// offset page and read the total from links.meta.count
export default async function count({
  policyId,
}: CountProps): Promise<KeyListResponse> {
  const params = new URLSearchParams()
  params.set("policy", policyId)
  params.set("page[number]", "1")
  params.set("page[size]", "1")

  const result = (await client.request(
    `/accounts/${config.id}/keys?${params.toString()}`,
    {
      method: "GET",
    },
  )) as KeyListResponse

  return result
}
