function getAvatarColor(name) {
  const colors = ['#5CC6A0', '#7C6EF0', '#F0A06E', '#E06B8F', '#4EA8DE', '#F5C26B']
  if (!name) return colors[0]
  const idx = name.charCodeAt(0) % colors.length
  return colors[idx]
}

export default function Avatar({ src, name, size = 40 }) {
  const fontSize = Math.round(size * 0.38)
  const initial = name ? name.charAt(0).toUpperCase() : '?'

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Аватар'}
        width={size}
        height={size}
        className="rounded-full object-cover flex-shrink-0"
        style={{ width: size, height: size }}
        onError={(e) => {
          e.currentTarget.style.display = 'none'
          e.currentTarget.nextSibling?.style.removeProperty('display')
        }}
      />
    )
  }

  return (
    <div
      className="rounded-full flex items-center justify-center text-white font-semibold font-inter flex-shrink-0 select-none"
      style={{
        width: size,
        height: size,
        backgroundColor: getAvatarColor(name),
        fontSize,
      }}
    >
      {initial}
    </div>
  )
}
