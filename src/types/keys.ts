import { APIResponse, Resource, Relationship, Linkage } from "@/types/api"

export type KeyAttributes = {
  key: string
  created: string
  updated: string
}

export type KeyRelationships = {
  account: Relationship<Linkage<"accounts">>
  environment: Relationship<Linkage<"environments"> | null>
  product: Relationship<Linkage<"products">>
  policy: Relationship<Linkage<"policies">>
}

export type Key = Resource<"keys", KeyAttributes, KeyRelationships>

export type KeyResponse = APIResponse<Key>
export type KeyListResponse = APIResponse<Key[]>

export const KeyAttributeDescriptions: Readonly<
  Record<keyof Pick<KeyAttributes, "key">, string>
> = {
  key: "The key value added to the policy's pool. When a license is created for this policy, a key is taken from the pool and used as the license key. Keys must be unique, are case-sensitive, and must be at least 8 characters.",
} as const
