import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import { useEnvironment } from "@/hooks/use-environment"

import * as Schemas from "@/schemas"

import { APIError } from "@/types/api"
import { Key } from "@/types/keys"

import * as keygen from "@/keygen"

export function useListPolicyKeys(
  policyId: string,
  params?: {
    cursor?: string | null
    pageSize?: number
  },
  options?: { enabled?: boolean },
) {
  const { code } = useEnvironment()

  const query = useQuery({
    queryKey: ["policies", policyId, "keys", { environment: code, ...params }],
    queryFn: async () => {
      const response = await keygen.keys.list({
        policyId,
        pageCursor: params?.cursor,
        pageSize: params?.pageSize,
      })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response
    },
    enabled: !!policyId && (options?.enabled ?? true),
  })

  return {
    ...query,
    data: query.data?.data ?? [],
    links: query.data?.links,
  }
}

export function useCountPolicyKeys(
  policyId: string,
  options?: { enabled?: boolean },
) {
  const { code } = useEnvironment()

  return useQuery({
    queryKey: ["policies", policyId, "keys", "count", { environment: code }],
    queryFn: async () => {
      const response = await keygen.keys.count({ policyId })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response.links?.meta?.count ?? null
    },
    enabled: !!policyId && (options?.enabled ?? true),
  })
}

export function useCreatePolicyKey(policyId: string) {
  const queryClient = useQueryClient()

  return useMutation<Key, APIError, Schemas.Keys.CreateKeyValues>({
    mutationFn: async (values) => {
      const response = await keygen.keys.create({ policyId, values })

      if (response.errors) {
        throw new APIError(response.errors[0])
      }

      return response.data
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["policies", policyId, "keys"],
      })
    },
  })
}

export function useRemovePolicyKey(policyId: string) {
  const queryClient = useQueryClient()

  return useMutation<null, APIError, { id: string }>({
    mutationFn: ({ id }) => keygen.keys.remove({ id }),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["policies", policyId, "keys"],
      })
    },
  })
}
