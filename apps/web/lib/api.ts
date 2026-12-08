export const API=process.env.NEXT_PUBLIC_API_URL||'http://localhost:3001';
export function token(){if(typeof window==='undefined')return '';return localStorage.getItem('learnhub_token')||''}
export async function api(path:string,init:RequestInit={}){const headers:Record<string,string>={'Content-Type':'application/json',...(init.headers as Record<string,string>||{})};const t=token();if(t)headers.Authorization=`Bearer ${t}`;const r=await fetch(`${API}${path}`,{...init,headers,cache:'no-store'});if(!r.ok)throw new Error((await r.text())||`Request failed (${r.status})`);return r.json()}
