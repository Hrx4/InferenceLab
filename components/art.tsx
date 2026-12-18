export function Stack() {
  return (
    <svg
      className="stack"
      viewBox="0 0 560 390"
      aria-label="Inference stages diagram"
      role="img"
    >
      <defs>
        <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".85" fill="currentColor" opacity=".25" />
        </pattern>
        <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      <rect width="560" height="390" fill="url(#dots)" className="dots" />
      {["#68b7ff", "#b196ff", "#54efc0"].map((c, i) => (
        <g
          key={c}
          transform={"translate(276 " + (272 - i * 80) + ")"}
          stroke={c}
          fill="none"
        >
          {[-148, 0, 148].map((x) => (
            <path
              key={x}
              d={"M" + x + " 0v-80"}
              strokeDasharray="3 5"
              opacity=".55"
            />
          ))}
          <path d="M-150 0L0 76 150 0v10L0 87 -150 10Z" fill="#111922" />
          <path d="M-150 6L0 82 150 6" strokeWidth="3" filter="url(#glow)" />
          <g transform="matrix(1 .51 -1 .51 0 -76)">
            <rect width="150" height="150" fill="#101820" />
            {Array.from({ length: 64 }, (_, k) => {
              const hot = (k * 13 + i * 7) % 23 < 4;
              return (
                <rect
                  key={k}
                  x={(k % 8) * 18.75 + 1.4}
                  y={Math.floor(k / 8) * 18.75 + 1.4}
                  width="16"
                  height="16"
                  rx="2"
                  fill={c}
                  fillOpacity={hot ? 0.92 : 0.08 + (k % 5) * 0.04}
                  strokeOpacity=".55"
                  strokeWidth=".8"
                />
              );
            })}
          </g>
          <path
            d={i === 1 ? "M-102 -28h-45l-28 -28h-72" : "M108 -22h44l24 -24h75"}
            opacity=".75"
          />
          <circle
            cx={i === 1 ? -102 : 108}
            cy={i === 1 ? -28 : -22}
            r="3"
            fill={c}
          />
          <text
            x={i === 1 ? -246 : 178}
            y={i === 1 ? -65 : -55}
            fill="currentColor"
            stroke="none"
            fontSize="13"
            fontFamily="monospace"
          >
            {["Prefill", "KV cache", "Decode"][i]}
          </text>
        </g>
      ))}
    </svg>
  );
}
export function Mini({ i }: { i: number }) {
  if (i >= 19)
    return (
      <svg viewBox="0 0 320 126" width="100%" aria-hidden>
        {Array.from({ length: 32 }, (_, n) => {
          const x = n % 8,
            y = Math.floor(n / 8),
            active =
              i === 20
                ? x < 8 - y * 2
                : i === 21
                  ? true
                  : i === 22 || i === 23
                    ? x + y < 8
                    : x < [3, 7, 4, 6][(i + y) % 4];
          return (
            <rect
              key={n}
              x={27 + x * 34}
              y={21 + y * 22}
              width="29"
              height="17"
              rx="4"
              fill={
                (i === 21 && x >= 8 - y * 2) || (i === 22 && y < 2)
                  ? "var(--mem)"
                  : "currentColor"
              }
              opacity={active ? 0.84 : 0.13}
            />
          );
        })}
      </svg>
    );
  if (i >= 11)
    return (
      <svg viewBox="0 0 320 126" width="100%" aria-hidden>
        {Array.from({ length: 8 }, (_, j) => {
          const group = i === 16 ? Math.floor(j / 4) : i === 17 ? 0 : j;
          const x = 48 + j * 32,
            y = i === 17 ? 160 : i === 16 ? 96 + group * 128 : x;
          return (
            <g key={j}>
              {i >= 15 && i <= 17 ? (
                <>
                  <rect
                    x={x - 11}
                    y="22"
                    width="22"
                    height="18"
                    rx="4"
                    fill="currentColor"
                  />
                  <path
                    d={"M" + x + " 40 L" + y + " 82"}
                    stroke="currentColor"
                    opacity=".65"
                  />
                  <rect
                    x={y - 12}
                    y="82"
                    width="24"
                    height="20"
                    rx="4"
                    fill="var(--mem)"
                  />
                </>
              ) : (
                Array.from({ length: 4 }, (_, r) => (
                  <rect
                    key={r}
                    x={x - 13}
                    y={22 + r * 22}
                    width="26"
                    height="16"
                    rx="3"
                    fill="currentColor"
                    fillOpacity={
                      i === 18
                        ? (j + 1) / 9
                        : j <
                            (i === 11
                              ? 3 + r
                              : i === 12
                                ? 7 - r
                                : i === 13
                                  ? 4
                                  : 6)
                          ? 0.8
                          : 0.1
                    }
                    stroke={i === 14 && j > 3 ? "var(--mem)" : "currentColor"}
                  />
                ))
              )}
            </g>
          );
        })}
      </svg>
    );
  if (i >= 5)
    return (
      <svg viewBox="0 0 320 126" width="100%" aria-hidden>
        {i === 5 || i === 7
          ? ["the", "cat", "sat", "on", "the", "mat"].map((x, j) => (
              <g key={j} transform={"translate(" + (20 + j * 47) + " 44)"}>
                <rect
                  width="40"
                  height="32"
                  fill="currentColor"
                  fillOpacity={i === 7 && j > 1 ? 0.05 : 0.2}
                  rx="6"
                  stroke="currentColor"
                />
                <text
                  x="20"
                  y="21"
                  fontSize="13"
                  fontFamily="monospace"
                  textAnchor="middle"
                  fill="currentColor"
                >
                  {x}
                </text>
                {i === 5 &&
                  [0, 1, 2, 3].map((k) => (
                    <rect
                      key={k}
                      x={k * 11}
                      y="40"
                      width="7"
                      height="7"
                      fill="currentColor"
                      opacity={0.25 + ((j + k) % 4) * 0.23}
                    />
                  ))}
              </g>
            ))
          : [0, 1, 2, 3, 4].map((j) => (
              <g key={j}>
                <rect
                  x="50"
                  y={20 + j * 19}
                  width="220"
                  height="11"
                  rx="4"
                  fill="currentColor"
                  opacity=".1"
                />
                <rect
                  x="50"
                  y={20 + j * 19}
                  width={
                    [
                      [35, 100, 160, 115, 198],
                      [],
                      [75, 144, 44, 110, 53],
                      [200, 121, 74, 27, 10],
                      [213, 132, 0, 0, 0],
                    ][i - 6][j]
                  }
                  height="11"
                  rx="4"
                  fill="currentColor"
                  opacity=".8"
                />
              </g>
            ))}
      </svg>
    );
  return (
    <svg viewBox="0 0 320 126" width="100%" aria-hidden>
      {[0, 1, 2, 3, 4, 5, 6].map((j) => (
        <g key={j}>
          {i === 0 ? (
            <>
              <rect
                x={36 + j * 37}
                y="25"
                width="30"
                height="26"
                rx="4"
                fill="currentColor"
                opacity={j < 4 ? 0.85 : 0.14}
              />
              <path
                d={"M" + (51 + j * 37) + " 54v18"}
                stroke="currentColor"
                strokeDasharray="3 3"
              />
              <rect
                x={36 + j * 37}
                y="76"
                width="30"
                height="26"
                rx="4"
                stroke="currentColor"
                fill="currentColor"
                fillOpacity={j === 4 ? 0.9 : 0.08}
                opacity={j > 4 ? 0.3 : 1}
              />
            </>
          ) : i === 1 ? (
            Array.from({ length: 7 }, (_, k) => (
              <rect
                key={k}
                x={76 + k * 25}
                y={12 + j * 15}
                width="21"
                height="12"
                rx="2"
                fill="currentColor"
                opacity={k > j ? 0.08 : 0.28 + ((k * 3 + j * 7) % 10) / 14}
              />
            ))
          ) : i === 4 ? (
            <path
              d="M42 16V108H284M45 105L156 25H280"
              stroke="currentColor"
              fill="none"
              opacity=".45"
            />
          ) : (
            <>
              {[0, 1, 2, 3].map((k) => (
                <rect
                  key={k}
                  x={41 + j * 35}
                  y={22 + k * 22}
                  width="30"
                  height="17"
                  rx="3"
                  stroke="currentColor"
                  fill="currentColor"
                  fillOpacity={(i === 2 ? j < 6 - k : (j + k) % 3) ? 0.7 : 0.07}
                />
              ))}
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
