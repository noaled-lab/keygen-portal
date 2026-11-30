import type { SeedContext } from "./context"
import { SERVER_DEFAULTS } from "./policies"
import { MOCK_PRODUCTS } from "./universe"

const POOL_SIZE = 14

// seeded last so the extra rng draws don't reshuffle any other demo data
export function seedMockKeys(seed: SeedContext): void {
  if (seed.profile === "fresh") return

  const account = seed.accountRef()
  const created = seed.daysAgo(96, 3)

  const policy = seed.insert(
    "policies",
    {
      ...SERVER_DEFAULTS,
      name: "Reseller Key Pool",
      usePool: true,
      strict: true,
      maxMachines: 1,
      metadata: {
        description:
          "Pre-issued keys printed on reseller cards; each new license takes one key from the pool.",
        product: MOCK_PRODUCTS.wallet.code,
        tier: "reseller",
      },
    },
    {
      account,
      environment: null,
      product: { type: "products", id: MOCK_PRODUCTS.wallet.id },
    },
    { created, updated: created },
  )

  for (let i = 0; i < POOL_SIZE; i++) {
    const keyCreated = seed.later(created, 90)
    const key = [4, 4, 4, 4]
      .map((length) => seed.rng.hex(length).toUpperCase())
      .join("-")

    seed.insert(
      "keys",
      { key: `RSL-${key}` },
      {
        account,
        environment: null,
        policy: { type: "policies", id: policy.id },
      },
      { created: keyCreated, updated: keyCreated },
    )
  }
}
