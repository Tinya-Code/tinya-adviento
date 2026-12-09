/* Formas SVG estáticas (cadenas fijas, nunca datos del usuario). */
const rama=()=>{
  let h='<path d="M0 6Q100 20 195 120" stroke="#2b6b45" stroke-width="3" fill="none"/>';
  for(let i=1;i<=9;i++){
    const t=i/10,u=1-t,x=2*u*t*100+t*t*195,y=u*u*6+2*u*t*20+t*t*120,L=26-i*1.6;
    const a=Math.atan2(2*u*14+2*t*100,2*u*100+2*t*95)*180/Math.PI;
    for(const s of [-1,1]) h+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${L}" ry="6.5" transform="rotate(${(a+s*58).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)}) translate(${L*.8} 0)" fill="${(i+(s>0?1:0))%2?"#2f8f5b":"#1f6b45"}"/>`;
  }
  return h;
};
const caja3=(cuerpo: string,tapa: string,cinta: string,lazo: string)=>`<rect x="10" y="42" width="100" height="74" rx="5" fill="${cuerpo}"/><rect x="4" y="30" width="112" height="22" rx="5" fill="${tapa}"/><rect x="52" y="30" width="16" height="86" fill="${cinta}"/><path d="M60 30C28 2 14 22 42 28ZM60 30C92 2 106 22 78 28Z" fill="${lazo}"/><circle cx="60" cy="29" r="7" fill="${cinta}"/>`;
export const FORMAS: Record<string, [number, number, string]> = {
  rama:[200,140,rama()],
  regalo:[120,120,caja3("#b3202a","#8f1822","#e8c88a","#f0d49b")],
  regalo2:[120,120,caja3("#2f6b45","#1f4f33","#d6334c","#e5586c")+'<g fill="#fff" fill-opacity=".35"><circle cx="28" cy="70" r="3"/><circle cx="90" cy="88" r="3"/><circle cx="30" cy="100" r="3"/><circle cx="92" cy="62" r="3"/></g>'],
  baston:[60,120,'<path d="M16 116V40a18 18 0 0 1 36 0" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round"/><path d="M16 116V40a18 18 0 0 1 36 0" fill="none" stroke="#c62833" stroke-width="12" stroke-dasharray="9 11"/><path d="M16 64l-13-8v16zM16 64l13-8v16z" fill="#2f8f5b"/><circle cx="16" cy="64" r="3.5" fill="#1f6b45"/>'],
  muerdago:[100,110,'<path d="M50 0V46" stroke="#6b4226" stroke-width="3"/><ellipse cx="30" cy="52" rx="24" ry="10" transform="rotate(35 30 52)" fill="#2f8f5b"/><ellipse cx="70" cy="52" rx="24" ry="10" transform="rotate(-35 70 52)" fill="#1f6b45"/><ellipse cx="27" cy="84" rx="22" ry="9" transform="rotate(-30 27 84)" fill="#1f6b45"/><ellipse cx="73" cy="84" rx="22" ry="9" transform="rotate(30 73 84)" fill="#2f8f5b"/><circle cx="50" cy="62" r="8" fill="#fff"/><circle cx="42" cy="73" r="7" fill="#f4f4f4"/><circle cx="58" cy="74" r="7" fill="#fff"/><path d="M50 20l-17-10v20zM50 20l17-10v20z" fill="#b3202a"/><circle cx="50" cy="20" r="5" fill="#8f1822"/>'],
  bola:[60,80,'<path d="M30 0V14" stroke="#e8d9b0" stroke-width="2"/><rect x="25" y="12" width="10" height="8" rx="2" fill="#b98a2f"/><circle cx="30" cy="48" r="26" fill="#e8b84a"/><path d="M6 44l8 8 8-8 8 8 8-8 8 8 8-8" fill="none" stroke="#c62833" stroke-width="4"/>'],
  bola2:[60,80,'<path d="M30 0V14" stroke="#e8d9b0" stroke-width="2"/><rect x="25" y="12" width="10" height="8" rx="2" fill="#b98a2f"/><circle cx="30" cy="48" r="26" fill="#fff"/><path d="M6 42H54M5 54H55" stroke="#2f8f5b" stroke-width="6"/><circle cx="30" cy="48" r="26" fill="none" stroke="#2f8f5b" stroke-width="2"/>'],
  media:[70,110,'<path d="M16 8H46V58C46 70 66 74 66 92C66 106 50 108 38 104C20 98 10 84 16 60Z" fill="#c1202b"/><rect x="12" y="4" width="38" height="14" rx="5" fill="#fff"/><path d="M48 88C58 92 62 100 52 104C44 104 40 96 48 88Z" fill="#2f8f5b"/><g fill="#fff"><circle cx="30" cy="34" r="2.5"/><circle cx="38" cy="48" r="2.5"/><circle cx="26" cy="58" r="2.5"/></g>']
};

export interface DecorItem { id: string; cls: string; hideInSanta?: boolean }
const BRANCH = 'w-[clamp(110px,19vw,250px)]', GIFT = 'w-[clamp(75px,13vw,170px)]', CANE = 'w-[clamp(30px,5vw,64px)]';
const SWAY = 'origin-top animate-mece';
/** Cada elemento decorativo y dónde va. Los de abajo ("bottom-") se ocultan en móvil. */
export const DECOR_ITEMS: DecorItem[] = [
  { id: 'rama', cls: `top-[-1%] left-[-1%] ${BRANCH}` },
  { id: 'rama', cls: `top-[-1%] right-[-1%] ${BRANCH} -scale-x-100` },
  { id: 'muerdago', cls: `top-0 left-[17%] w-[clamp(48px,7vw,95px)] ${SWAY}` },
  { id: 'bola', cls: `top-0 right-[18%] w-[clamp(30px,4vw,56px)] ${SWAY} [animation-delay:-2s]` },
  { id: 'bola2', cls: `top-0 left-[27%] w-[clamp(24px,3.4vw,46px)] ${SWAY} [animation-delay:-1s]` },
  { id: 'regalo', cls: `bottom-[1%] left-[1%] ${GIFT} max-sm:hidden` },
  { id: 'baston', cls: `bottom-[1%] left-[12%] ${CANE} -rotate-12 max-sm:hidden` },
  { id: 'regalo2', cls: `bottom-[1%] right-[1%] ${GIFT} max-sm:hidden`, hideInSanta: true },
  { id: 'media', cls: 'bottom-[1%] right-[13%] w-[clamp(36px,5.5vw,72px)] max-sm:hidden', hideInSanta: true },
];
