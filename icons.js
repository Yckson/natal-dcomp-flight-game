const paths={
  plane:'M7 0h2v2h1v4h2v1h2v1h2v3l-6-1v3h2v2H4v-2h2v-3l-6 1V8h2V7h2V6h2V2h1Z',
  wifi:'M3 2h10v1h2v1h1v2h-2V5h-2V4H4v1H2v1H0V4h1V3h2ZM5 6h6v1h2v2h-3V8H6v1H3V7h2ZM7 11h2v3H7Z',
  keyboard:'M0 3h16v10H0ZM2 5v1h2V5ZM5 5v1h2V5ZM8 5v1h2V5ZM11 5v1h3V5ZM2 7v1h3V7ZM6 7v1h2V7ZM9 7v1h2V7ZM12 7v1h2V7ZM4 10v1h8v-1Z',
  scores:'M1 9h4v5H1ZM6 2h4v12H6ZM11 6h4v8h-4Z',
  cup:'M3 1h10v2h3v5h-2v1h-3v1H9v3h4v2H3v-2h4v-3H5V9H2V8H0V3h3ZM2 5v2h2V5ZM12 5v2h2V5Z',
  help:'M0 5h5V3h6v2h5v8h-5v-2H5v2H0ZM3 6v1H2v2h1v1h2V9h1V7H5V6ZM10 8v2h2V8ZM13 6v2h2V6Z',
  mapTitle:'M0 3l5-2 6 2 5-2v12l-5 2-6-2-5 2ZM5 3v8l1 1V4ZM10 4v8l1 1V5Z',
  pause:'M3 2h4v12H3ZM9 2h4v12H9Z',
  back:'M0 7l6-6v4h8v2h2v6H9v-3h4V8H6v4Z',
  boost:'M8 0h6l-5 6h5L4 16l2-7H2Z',
  target:'M7 0h2v2h4v2h1v3h2v2h-2v4h-2v1H9v2H7v-2H3v-2H2V9H0V7h2V3h2V2h3ZM4 4v8h8V4ZM7 7h2v2H7Z',
  right:'M4 1h3v2h2v2h2v2h2v2h-2v2H9v2H7v2H4v-3h2v-2h2V6H6V4H4Z'
}
const rotations={left:180,up:270,down:90}
export function icon(key){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 16 16')
  svg.setAttribute('aria-hidden','true')
  const path=document.createElementNS(svg.namespaceURI,'path')
  path.setAttribute('fill-rule','evenodd')
  path.setAttribute('d',paths[key]||paths.right)
  if(rotations[key])path.setAttribute('transform','rotate('+rotations[key]+' 8 8)')
  svg.append(path)
  return svg
}
for(const el of document.querySelectorAll('[data-icon]'))el.prepend(icon(el.dataset.icon))
