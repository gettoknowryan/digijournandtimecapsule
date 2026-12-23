// Seeded scatter keeps the printed landscape identical on the server and client.
import { memo } from "react";
export default memo(function Landscape() {
  let seed = 8147;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const repeat = (n: number, f: (i: number) => React.ReactNode) =>
    Array.from({ length: n }, (_, i) => <g key={i}>{f(i)}</g>);
  function pine(x: number, y: number, h: number, color: string) {
    return (
      <g transform={`translate(${x} ${y}) scale(${h / 100})`} fill={color}>
        <path d="M-2 0L0 -100 2 0Z" />
        {repeat(8, (i) => {
          const w = (i + 2) * 1.8,
            y = -100 + i * 10;
          return (
            <path
              d={`M0 ${y}l${w} ${18 + i} -4 -2 6 7 -${w + 2} -3 -${w + 3} 4 4 -8 -4 2Z`}
            />
          );
        })}
      </g>
    );
  }
  return (
    <svg
      className="landscape"
      viewBox="0 0 1200 300"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#f7b899" />
          <stop offset=".6" stopColor="#ffe2b3" />
          <stop offset="1" stopColor="#ffefce" />
        </linearGradient>
        <linearGradient id="mist">
          <stop stopColor="#fff1da" />
          <stop offset=".29" stopColor="#fff1da" stopOpacity=".97" />
          <stop offset=".64" stopColor="#ffedcf" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="lake" x2="0" y2="1">
          <stop stopColor="#fae4bd" />
          <stop offset="1" stopColor="#87adac" />
        </linearGradient>
        <filter id="paper">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".62"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#sky)" d="M0 0H1200V300H0Z" />
      <circle cx="825" cy="108" r="55" fill="#fff6cc" />
      {[
        [620, 73, 1],
        [875, 92, 0.6],
        [1124, 44, 1.25],
        [760, 128, 0.5],
        [474, 126, 1],
      ].map(([x, y, k]) => (
        <g
          key={x}
          transform={`translate(${x} ${y}) scale(${k})`}
          fill="#fff0cf"
          opacity=".78"
        >
          <path d="M-128 0Q-75 -6 -52 -6Q-38 -19 -16 -13Q4 -33 30 -10Q61 -13 73 -5L130 0Z" />
          <path d="M-60 7L50 4 90 7Z" />
        </g>
      ))}
      <path
        fill="#e9ad8b"
        d="M325 189L500 111 559 143 626 109 662 120 691 111 824 170 886 142 932 147 1030 81 1070 91 1200 22V300H325Z"
      />
      <path
        fill="#ba9690"
        d="M300 211L487 134 532 151 596 132 684 166 722 160 813 190 912 154 947 159 1076 91 1120 111 1200 48V300H300Z"
      />
      <path
        fill="#868e8a"
        d="M300 183Q461 110 614 168L799 212 970 165Q1030 169 1200 76V300H300Z"
      />
      <path
        fill="#587975"
        d="M300 150Q550 160 628 199L723 215H300ZM841 212Q1020 148 1200 143V230Z"
      />
      <path fill="url(#lake)" d="M300 209H1200V300H300Z" />
      {repeat(85, () => {
        let x = 450 + rand() * 540;
        return (
          <rect
            x={x}
            y={210 + rand() * 88}
            width={rand() * 55 + 5}
            height={rand() * 2}
            fill={Math.abs(x - 805) < 50 ? "#fff1bf" : "white"}
            opacity={rand() * 0.8}
          />
        );
      })}
      <path fill="#5c7967" d="M300 168Q540 187 578 219L680 233 300 241Z" />
      {repeat(45, () => {
        const x = 400 + rand() * 210;
        return pine(x, 190 + (x - 400) * 0.18, rand() * 46 + 14, "#5c7967");
      })}
      {repeat(78, () => {
        const x = 870 + rand() * 350;
        return pine(x, 223 - (x - 870) * 0.17, rand() * 70 + 18, "#476962");
      })}
      <path fill="#426459" d="M807 226Q1000 180 1200 143V300H1010Z" />
      <path fill="#a6ab6c" d="M779 253Q915 184 1200 195V300H710Z" />
      <path
        fill="#eec084"
        d="M944 217Q850 232 922 247T834 300H930Q996 261 942 246T944 217"
      />
      <g transform="translate(910 147)">
        <path d="M0 38L40 2 120 6 120 67 0 74Z" fill="#ffdaa1" />
        <path d="M67 35L120 25V67L67 70Z" fill="#ba7451" />
        <path fill="#814639" d="M88 17V-6H98V17Z" />
        <path fill="#bf5235" d="M-10 42L31 -4 101 0 135 38H65L31 5 0 42Z" />
        <path fill="#783e34" d="M-10 42L31 -4 67 34 135 34V39H63L31 5 0 42Z" />
        <path
          fill="#5d4c3a"
          d="M23 73V45H40V72ZM6 48H17V61H6ZM46 46H57V59H46ZM80 45H91V58H80ZM102 44H113V57H102Z"
        />
        <circle fill="#85503b" cx="31" cy="27" r="6" />
        <path
          d="M92 -12C66 -36 121 -28 92 -58S38 -53 40 -97"
          fill="none"
          stroke="#fff3db"
          opacity=".56"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
      {repeat(15, () => {
        let x = 1045 + rand() * 160;
        return pine(
          x,
          214 + rand() * 36,
          (x - 1030) * 0.68 + rand() * 75 + 40,
          "#294f47",
        );
      })}
      {pine(886, 227, 96, "#386052")}
      {pine(863, 230, 61, "#386052")}
      <path
        d="M0 237Q270 277 454 255T727 300H0ZM901 300Q1049 212 1200 214V300Z"
        fill="#6e8857"
      />
      <path
        d="M0 253Q435 225 535 300H0ZM973 300Q1097 220 1200 248V300Z"
        fill="#385944"
      />
      {repeat(235, () => {
        const x = rand() * 290,
          y = 303 - rand() * (x * 0.23);
        return (
          <g transform={`translate(${930 + x} ${y})`}>
            <path d="M0 2L-4 -12 0 -5 6 -10Z" fill="#9da355" />
            <circle
              cy="-12"
              r={rand() * 3.7}
              fill={
                ["#f68c56", "#fcd38a", "#fff1c7", "#e36a38"][
                  Math.floor(rand() * 4)
                ]
              }
            />
          </g>
        );
      })}
      <path d="M0 0H1200V300H0Z" fill="url(#mist)" />
      <g fill="none" stroke="#694e42" strokeWidth="2.4" strokeLinecap="round">
        <path d="M675 84q8 0 13 7q1 -8 12 -11M716 60q6 0 10 6q3 -9 12 -10M736 96q5 -1 9 4q3 -6 9 -7" />
      </g>
      <path
        d="M0 0H1200V300H0Z"
        filter="url(#paper)"
        opacity=".24"
        style={{ mixBlendMode: "multiply" }}
      />
    </svg>
  );
});
