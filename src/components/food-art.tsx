import type { ReactNode } from "react";

export type Art = "diner" | "chef" | "map" | "heart" | "scrapbook" | "phone" | "visit" | "empty" | "coffee" | "pizza" | "biryani" | "burger" | "plate";

const cream = "var(--color-background)";
const lime = "var(--color-highlight)";
const red = "var(--color-tomato)";
const pink = "var(--color-bubblegum)";
const apricot = "var(--color-apricot)";
const ink = "var(--color-ink)";
const lavender = "var(--color-lavender)";

function Star({ x, y, size = .8, fill = red }: { x: number; y: number; size?: number; fill?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${size})`} d="M0-10C1-3 3-1 10 0 3 1 1 3 0 10-1 3-3 1-10 0-3-1-1-3 0-10Z" fill={fill} stroke="none" />;
}

function Steam({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x} ${y})`} d="M0 17c-5-5 7-9 2-15m11 13c-4-5 6-9 3-15m10 18c-4-5 7-10 3-15" fill="none" />;
}

function Head({ x, y, hair = ink, face = cream }: { x: number; y: number; hair?: string; face?: string }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M-26 10C-35 0-27-18-13-21 1-28 18-21 24-10 31 1 26 9 20 13L-17 24Z" fill={hair} />
    <path d="M-19 1c9 0 10-13 15-13 7 8 13 10 24 8l1 15c11-3 10 11-1 13-4 12-14 18-24 15-9-2-15-10-15-19-10-1-11-12 0-12Z" fill={face} />
    <path d="M-12 14v2m18-5v2m-12 7 3 2m-2 6c3 2 7 1 10-2" fill="none" />
    <path d="M14 22c-3-2-6 0-5 2 2 3 6 2 7 0m-31 1c-2-2-5-1-5 1 1 2 4 3 6 2" fill={pink} stroke="none" />
  </g>;
}

const artwork: Record<Art, ReactNode> = {
  diner: <>
    <path d="M49 164c-15-20-24-50-3-73 22-24 47-20 62-7 15 13 28 39 39 43l-9 38Z" fill={pink} />
    <path d="m56 94-4 55m14-60 3 75m15-80 3 80m13-79 6 78m13-62 8 62m10-39 8 31" fill="none" />
    <path d="M83 70v19c6 10 21 8 23-3l-3-20Z" fill={cream} />
    <g transform="rotate(-13 93 57)"><Head x={93} y={54} hair={red} /></g>
    <path d="M95 36c-16-8-27-4-36 2 1-13 17-24 34-17 11 4 16 10 20 18Z" fill={red} />
    <path d="M118 123c-6-13 2-22 8-33l-1-11c0-5 4-6 6-2l4 7 8-9c4-4 8 1 4 5l-2 4c6-6 10-1 6 3l-7 9c-10 22-8 34-26 37Z" fill={cream} />
    <path d="m128 83 24-40m-3-5-4 9m10-6-5 10m10-7-6 10-9-7" fill="none" />
    <path d="M19 160h151m-133-5c11-5 28-6 45-1m63 1h23" fill="none" />
    <Star x={35} y={53} size={.86} /><Star x={175} y={59} size={.66} fill={red} /><Star x={161} y={118} size={.35} />
  </>,
  chef: <>
    <path d="M39 165c3-25 18-47 39-57l42 3c18 8 36 26 44 54Z" fill={lime} />
    <path d="M72 108c4 14 14 26 26 33 13-9 21-18 25-28m-25 28v24m9-18 16 1m-41-9-6 26" fill="none" />
    <path d="M88 90v24c5 9 17 10 23 0l-2-24Z" fill={cream} />
    <Head x={98} y={66} />
    <path d="M76 61 71 42c-15 0-20-18-10-24 7-4 14-2 18 1 0-12 12-19 22-14 7 1 10 7 10 12 10-7 25 1 23 11-1 10-10 14-16 13l-2 19c-15-5-28-4-40 1Z" fill={cream} />
    <path d="M81 45c10-3 21-3 35 1m-26-13 1 8m12-9-1 9" fill="none" />
    <path d="M121 151c18-7 43-2 49-15-10-4-23-1-31-4l-6-6c-4-4-8 1-4 6l3 4-15 3" fill={cream} />
    <path d="M133 120h58l-10 10h-39Z" fill={pink} /><path d="M138 120c1-28 43-30 47 0Z" fill={red} />
    <path d="M153 104c3-3 7-4 10-4m-2-7v-3" fill="none" />
    <Star x={169} y={69} /><Star x={40} y={84} size={.54} fill={red} />
  </>,
  map: <>
    <path d="M33 166c6-38 22-70 60-82 28 10 48 24 56 42l-5 40Z" fill={apricot} />
    <g transform="rotate(10 86 61)"><Head x={85} y={58} hair={ink} /></g>
    <path d="M57 55c3-27 32-38 53-24 8 6 10 15 6 22-19-7-37-6-59 2Z" fill={pink} />
    <path d="M72 56c24-8 40-8 57-5 7 2 8 6 3 8-13 4-23-2-35-3" fill={pink} />
    <path d="m39 98 41 8 38-12 43 12 2 51-45-9-40 10-42-10Z" fill={cream} />
    <path d="m80 106-2 52m40-64v54m-76-12 19-8 18 8 39-18 41 13m-114-19 28 7" fill="none" />
    <path d="M130 100c-1-11 13-14 17-4 3 7-2 12-6 19-5-6-11-9-11-15Z" fill={red} /><circle cx="138" cy="99" r="2.5" fill={cream} stroke="none" />
    <path d="M38 121c-11-4-16 4-13 11s12 11 15 7m121-22c12 0 17 6 11 13-4 6-12 8-15 6" fill={cream} />
    <Star x={158} y={65} size={.94} /><Star x={34} y={72} size={.54} />
  </>,
  heart: <>
    <path d="M100 149C78 131 39 105 37 72c-3-33 39-49 64-16 25-32 67-18 65 15-2 34-43 62-66 78Z" fill={red} />
    <path d="M100 134c-19-13-50-37-51-62-1-20 23-34 43-12l9 10 9-10c22-24 46-9 44 13-2 23-32 48-54 61Z" fill={apricot} />
    <path d="M99 128c-14-11-42-33-44-55-2-18 22-27 37-9l9 10 9-11c17-18 39-10 39 9-1 21-26 42-50 56Z" fill={pink} stroke="none" />
    <circle cx="72" cy="76" r="8" fill={red} /><circle cx="97" cy="99" r="7" fill={red} />
    <circle cx="126" cy="76" r="8" fill={red} /><path d="M75 98c12 1 13 8 8 13-6-2-10-6-8-13Zm30-17c5-8 13-6 16 0-4 8-11 8-16 0Zm7 28c3-8 10-13 16-8-2 8-9 11-16 8Z" fill={lime} />
    <Star x={34} y={39} size={.8} /><Star x={170} y={37} size={.65} /><Star x={171} y={126} size={.58} />
  </>,
  scrapbook: <>
    <path d="m51 43 101 2 7 101-100-3Z" fill={pink} /><path d="m62 36 91 5-4 95-94-2Z" fill={cream} />
    <path d="m48 46 88-14 16 96-89 17Z" fill={red} />
    <path d="m55 42 88-13 15 96-91 16Z" fill={pink} />
    <path d="m70 51 63-10 11 69-63 12Z" fill={cream} /><path d="M97 96c-10-2-15-10-14-20l31-5c4 11 1 19-5 22l3 6-15 3m18-24c15-8 17 9 5 10h-4" fill={lime} />
    <path d="m91 65 4-5m7 3 4-5m-46-3-12 2m15 13-14 3m17 11-13 3m15 12-13 3m15 12-13 3m16 12-12 3" fill="none" />
    <path d="m118 32 9-2 5 30-6-5-5 6Z" fill={red} />
    <Star x={33} y={108} size={.7} /><Star x={164} y={61} /><Star x={175} y={107} size={.42} />
  </>,
  phone: <>
    <path d="M26 166c3-36 27-57 54-62 35-6 55 16 61 62Z" fill={lavender} />
    <path d="M52 111c-15 14-17 33-18 53m61-52-5 53m19-49-2 48" fill="none" />
    <path d="m62 85 4 26c11 10 28 8 31-5l-8-21Z" fill={cream} />
    <g transform="rotate(-14 76 64)"><Head x={76} y={65} hair={red} /></g>
    <path d="M62 44C41 32 31 49 43 60l16-6Z" fill={red} />
    <path d="m118 100 10-45c1-4 3-5 8-4l24 5c4 1 6 4 5 8l-10 46c-1 4-5 6-9 5l-24-6c-5-1-5-4-4-9Z" fill={ink} />
    <path d="m123 99 8-41 28 6-9 43Z" fill={lime} />
    <path d="M136 90c-6-5-8-10-3-12 3-1 5 0 6 3 4-6 11-2 9 3-2 3-8 6-12 6Z" fill={red} />
    <path d="M107 155c2-14 8-22 18-32l4-16c1-4 6-4 7 1v6l11-7c4-2 7 1 4 4l-8 7c7-4 11 0 6 4l-11 9c-5 13-9 23-21 29Z" fill={cream} />
    <Star x={159} y={36} size={.8} /><Star x={173} y={91} size={.5} /><Star x={33} y={85} size={.67} />
  </>,
  visit: <>
    <path d="M32 157c2-26 18-53 47-59 34-8 56 17 67 58Z" fill={lime} />
    <g transform="rotate(7 85 65)"><Head x={85} y={64} hair={red} /></g>
    <path d="M55 51c2-20 11-21 22-20 12-9 23 0 27 8-17-1-17 12-36 17Z" fill={red} />
    <path d="M64 113c10 15 34 21 42-3m-8 49 6-27" fill="none" />
    <path d="M60 148c13-3 24-8 37-14l14-1c5 0 7-5 2-7l-12-1c-11-1-15 3-26 4l-7 1" fill={cream} />
    <path d="M119 159c3-15 10-23 19-30l-2-10c0-6 4-8 7-3l4 5c9-3 11 4 5 8l-3 3c0 12-6 19-14 27Z" fill={cream} />
    <path d="m141 119 15-31m-3-4-4 8m11-5-4 9m9-7-4 9-12-6" fill="none" />
    <ellipse cx="91" cy="158" rx="65" ry="7" fill={pink} /><path d="M69 155c5-13 14-20 29-18 8 1 11 5 14 16Z" fill={apricot} />
    <Star x={148} y={56} size={.78} /><Star x={42} y={83} size={.52} />
  </>,
  empty: <>
    <path d="M41 122c2-26 22-57 48-65 35-11 63 6 73 31 13 37-14 60-47 66-36 6-60-5-72-16Z" fill={pink} />
    <ellipse cx="101" cy="101" rx="58" ry="43" fill={cream} /><ellipse cx="101" cy="101" rx="42" ry="29" fill="none" />
    <path d="M82 110c9 4 22 5 35 0m-22-20c9-2 16 1 20 4M29 126l3-68m-8-6v17m8-19v20m8-18-1 18-15-1m147 58 1-44c-10-4-8-18 1-27 5 6 8 21 8 27l-1 44" fill="none" />
    <Star x={139} y={42} size={.8} /><Star x={71} y={39} size={.53} /><Star x={153} y={147} size={.45} />
  </>,
  coffee: <>
    <ellipse cx="100" cy="131" rx="62" ry="14" fill={pink} />
    <path d="M128 80c15-12 28-3 27 10s-15 24-30 22Z" fill={cream} /><path d="M136 87c12-6 14 9 1 15" fill="none" />
    <path d="M55 79c-1 31 16 48 42 49 25 0 40-22 40-48Z" fill={red} /><ellipse cx="96" cy="80" rx="41" ry="12" fill={cream} />
    <ellipse cx="96" cy="81" rx="33" ry="7" fill={apricot} stroke="none" />
    <path d="M93 83c-10-2-9-6-2-6 4 0 7 2 7 4 3-4 13-5 11-1-3 4-11 4-16 3Z" fill={cream} stroke="none" />
    <Steam x={79} y={42} /><Star x={142} y={52} size={.71} /><Star x={50} y={65} size={.64} />
  </>,
  pizza: <>
    <path d="M40 49c27-28 81-33 119 3l-39 91c-4 10-12 9-17 3Z" fill={apricot} />
    <path d="M48 58c23-24 71-27 103 3l-37 81-13-15-3 23c0 7-6 7-8 0l-5-39Z" fill={lime} />
    <path d="M49 59c26-23 72-25 101 2m-75-5 7-3m22-8 9 1m14 9 7 4" fill="none" />
    <circle cx="91" cy="76" r="10" fill={red} /><circle cx="118" cy="87" r="9" fill={red} /><circle cx="109" cy="116" r="8" fill={red} />
    <path d="M74 67c-5 9 0 15 5 15 1-6 0-11-5-15Zm41 0c4 6 14 7 18 2-5-5-11-7-18-2Z" fill={cream} />
    <Star x={48} y={111} size={.76} /><Star x={156} y={111} size={.68} /><Star x={167} y={76} size={.47} />
  </>,
  biryani: <>
    <ellipse cx="100" cy="129" rx="57" ry="15" fill={pink} />
    <path d="M50 92c8-31 28-41 48-41 25-2 43 15 52 38Z" fill={apricot} />
    <path d="M41 90c3 29 25 43 60 44s58-21 60-45c-40 12-83 14-120 1Z" fill={red} />
    <path d="M53 91c31 8 68 8 97-1m-79-9 5-6m10-4 5 3m10-11 7 6m9 12 6-5m9 7 5 2m-39 2 7-5m-18 6 3-3" fill="none" />
    <path d="M90 70c-9-16-23-16-25-9 3 8 11 13 25 9Zm16 4c5-15 18-19 23-13-2 9-12 14-23 13Z" fill={lime} />
    <Steam x={78} y={26} /><Star x={153} y={51} size={.64} /><Star x={45} y={62} size={.6} />
  </>,
  burger: <>
    <path d="M42 76c6-32 29-44 57-44 29 0 53 13 59 43Z" fill={apricot} />
    <path d="m73 53 6 3m17-12 6 3m18 8 6-3m13 9 4 4" fill="none" />
    <path d="M40 77c12-8 16 7 28 1 9-6 13 3 21 3 10 0 12-8 22-4 10 6 12 3 20 0 12-5 13 6 27 1l-1 19H41Z" fill={lime} />
    <rect x="39" y="92" width="122" height="15" rx="7.5" fill={red} />
    <path d="M43 107h113c-2 15-11 23-26 24H72c-18-1-27-10-29-24Z" fill={apricot} />
    <Star x={35} y={57} size={.6} /><Star x={162} y={48} size={.78} />
  </>,
  plate: <>
    <ellipse cx="100" cy="108" rx="65" ry="45" fill={cream} />
    <ellipse cx="100" cy="108" rx="53" ry="34" fill={pink} />
    <path d="M64 112c-3-9 8-20 13-24 10-9 23-6 28 1 4 5 2 13-6 22l-12 8c-7 4-20 1-23-7Z" fill={apricot} />
    <path d="M71 106c7-8 15-15 25-16m-24 23c7 1 14-4 19-8m16 13c11-17 27-21 36-12 7 9-5 23-15 25-9 3-14-2-21-13Z" fill={lime} />
    <path d="M111 120c11-2 16-5 26-11m-13 17 4-9" fill="none" />
    <Steam x={80} y={33} /><Star x={149} y={52} size={.8} /><Star x={42} y={53} size={.45} />
  </>,
};

export function FoodArt({ art, className }: { art: Art; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 200 170" className={className} fill="none" stroke={ink}
    strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{artwork[art]}</svg>;
}

export function categoryArt(type: string, cuisines: string[]): Art {
  const words = [type, ...cuisines].join(" ").toLowerCase();
  if (/caf[eé]|coffee|bakery/u.test(words)) return "coffee";
  if (/pizza|italian/u.test(words)) return "pizza";
  if (/biryani|andhra|indian|karnataka/u.test(words)) return "biryani";
  if (/burger|fast food/u.test(words)) return "burger";
  return "plate";
}
