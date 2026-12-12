/**
 * CSS-only fallback for devices without WebGL (or if the 3D context is lost):
 * a lit subwoofer driver with breathing cone, expanding pressure rings and a
 * pair of line-array silhouettes — all in CSS, respecting reduced motion.
 */
export default function FallbackScene() {
  return (
    <div className="se-fallback" aria-hidden="true">
      <div className="se-fallback__haze" />
      <div className="se-fallback__array se-fallback__array--left">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} style={{ '--i': i }} />
        ))}
      </div>
      <div className="se-fallback__array se-fallback__array--right">
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} style={{ '--i': i }} />
        ))}
      </div>
      <div className="se-fallback__sub">
        <div className="se-fallback__rings">
          <span />
          <span />
          <span />
        </div>
        <div className="se-fallback__driver">
          <div className="se-fallback__cone">
            <div className="se-fallback__cap" />
          </div>
        </div>
      </div>
      <div className="se-fallback__floor" />
    </div>
  )
}
