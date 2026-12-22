import type { CSSProperties } from 'react'

/** The LearnX mark: an open book whose pages form an "X". Use <Logo /> everywhere the brand appears. */
export function LogoMark({ style }: { style?: CSSProperties }) {
  return (
    <span className="brand-mark" style={style} aria-hidden>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M4 6.5c2.6-.9 5.2-.6 8 1.2 2.8-1.8 5.4-2.1 8-1.2v11c-2.6-.9-5.2-.6-8 1.2-2.8-1.8-5.4-2.1-8-1.2z"
          opacity=".55"
        />
        <path d="M8.5 9.5l7 6M15.5 9.5l-7 6" stroke="#fcd34d" />
      </svg>
    </span>
  )
}

/** The mark and the name LearnX together. */
export function Logo() {
  return (
    <>
      <LogoMark />
      <span className="brand-name">
        Learn<span className="brand-x">X</span>
      </span>
    </>
  )
}
