import { redirect } from 'next/navigation'

export default function PromoteRedirect({ params }) {
  redirect(`/profile/listing/promote?id=${params.id}`)
}
