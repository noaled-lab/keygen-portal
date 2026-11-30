import config from "@/keygen/config"
import client from "@/keygen/client"

import { APIError } from "@/types/api"

config.validate()

interface RemoveProps {
  id: string
}

export default async function remove({ id }: RemoveProps): Promise<null> {
  const response = await client.request(`/accounts/${config.id}/keys/${id}`, {
    method: "DELETE",
  })

  if (response.errors) {
    throw new APIError(response.errors[0])
  }

  return null
}
