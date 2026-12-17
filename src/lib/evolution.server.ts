import { validateEvolutionUrl } from './crm-schemas';
export async function encryptionKey(secret: string) {
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw',bytes,{name:'AES-GCM'},false,['encrypt','decrypt']);
}
export async function encrypt(value: string, secret: string) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await encryptionKey(secret),new TextEncoder().encode(value));
  return btoa(String.fromCharCode(...iv))+'.'+btoa(String.fromCharCode(...new Uint8Array(data)));
}
export async function decrypt(value: string, secret: string) {
  const [a,b]=value.split('.');if(!a||!b) throw new Error('Configuração protegida inválida.');
  const iv=Uint8Array.from(atob(a),c=>c.charCodeAt(0));
  const data=Uint8Array.from(atob(b),c=>c.charCodeAt(0));
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv},await encryptionKey(secret),data));
}
export class EvolutionRequestError extends Error {
  status: number | undefined;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'EvolutionRequestError';
    this.status = status;
  }
}
export async function evolutionRequest(url:string,key:string,path:string,body?:unknown,method?:string):Promise<any> {
  const base=validateEvolutionUrl(url);
  let response: Response;
  try {
    response=await fetch(base+path,{method:method??(body?'POST':'GET'),headers:{apikey:key,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(15000),redirect:'error'});
  } catch {
    throw new EvolutionRequestError('Não foi possível alcançar a Evolution. Confira o servidor e tente novamente.');
  }
  if(!response.ok) throw new EvolutionRequestError(`Evolution não aceitou a operação (${response.status}). Confira servidor, chave e instância.`,response.status);
  if(response.status===204) return {};
  return response.json();
}
