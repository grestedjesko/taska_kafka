import Header from '@/components/Header'
import ListingsGrid from '@/components/ListingsGrid'
import { gatewayFetch } from '@/lib/gateway'

export const revalidate = 60 // ISR: revalidate every 60 seconds

export default async function HomePage() {
  let initialListings = []

  try {
    const res = await gatewayFetch('/feed/')
    if (res.ok) {
      const data = await res.json()
      initialListings = [...(data.promoted || []), ...(data.regular || [])]
    }
  } catch {
    // Gateway not available — show empty state
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col">
      <Header />

      <main className="flex-1 w-full">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8">
          <ListingsGrid initialListings={initialListings} />
        </div>
      </main>
    </div>
  )
}
