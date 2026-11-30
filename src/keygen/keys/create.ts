import config from "@/keygen/config"
import client from "@/keygen/client"

import { KeyResponse } from "@/types/keys"

import * as Schemas from "@/schemas"

config.validate()

interface CreateProps {
  policyId: string
  values: Schemas.Keys.CreateKeyValues
}

export default async function create({
  policyId,
  values,
}: CreateProps): Promise<KeyResponse> {
  const body = {
    data: {
      type: "keys",
      attributes: {
        key: values.key,
      },
      relationships: {
        policy: {
          data: {
            type: "policies",
            id: policyId,
          },
        },
      },
    },
  }

  const result = (await client.request(`/accounts/${config.id}/keys`, {
    method: "POST",
    body: JSON.stringify(body),
  })) as KeyResponse

  return result
}
