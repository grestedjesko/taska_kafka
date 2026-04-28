export default function ProductHeader({ title, price }) {
  return (
    <div className="sticky top-16 z-10 bg-header-bg border-b border-card-border h-16 flex items-center justify-between px-6 md:px-12">
      <h1 className="font-inter text-lg md:text-2xl font-semibold text-text-main truncate mr-4">
        {title}
      </h1>
      <span className="font-inter text-lg md:text-2xl font-semibold text-text-main tracking-tight flex-shrink-0">
        {price}
      </span>
    </div>
  )
}
