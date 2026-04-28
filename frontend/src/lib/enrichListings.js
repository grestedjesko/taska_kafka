import { gatewayFetch } from '@/lib/gateway'

async function fetchUserMap(userIds) {
  const uniqueIds = [...new Set(userIds.filter(Boolean).map((id) => Number(id)).filter(Number.isFinite))]
  if (uniqueIds.length === 0) return new Map()

  const entries = await Promise.all(
    uniqueIds.map(async (id) => {
      try {
        const res = await gatewayFetch(`/auth/users/${id}`)
        if (!res.ok) return null
        const user = await res.json()
        return [id, user]
      } catch {
        return null
      }
    }),
  )

  return new Map(entries.filter(Boolean))
}

function enrichListing(listing, usersById) {
  const userId = listing.user_id ?? listing.userId
  const authUser = usersById.get(Number(userId))
  if (!authUser) return listing

  const name =
    listing.user?.name ??
    listing.author_name ??
    listing.authorName ??
    authUser.name ??
    authUser.username ??
    null

  const avatarUrl =
    listing.user?.avatar_url ??
    listing.user?.avatarUrl ??
    listing.author_avatar_url ??
    listing.authorAvatarUrl ??
    authUser.avatar_url ??
    authUser.avatarUrl ??
    null

  return {
    ...listing,
    author_name: listing.author_name ?? name,
    author_avatar_url: listing.author_avatar_url ?? avatarUrl,
    user: {
      ...(listing.user || {}),
      id: listing.user?.id ?? userId,
      name,
      avatar_url: avatarUrl,
    },
  }
}

export async function enrichListings(listings) {
  if (!Array.isArray(listings) || listings.length === 0) return listings
  const usersById = await fetchUserMap(listings.map((listing) => listing.user_id ?? listing.userId))
  return listings.map((listing) => enrichListing(listing, usersById))
}

export async function enrichFeed(feed) {
  const promoted = await enrichListings(feed?.promoted || [])
  const regular = await enrichListings(feed?.regular || [])
  return {
    ...(feed || {}),
    promoted,
    regular,
    meta: feed?.meta || {},
  }
}
