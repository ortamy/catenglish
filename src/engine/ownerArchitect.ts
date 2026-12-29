/** Role-derived render-only ID. Not a public outfit or reward entitlement. */
export const OWNER_ARCHITECT_ID = 'owner-architect' as const;
export function isOwnerArchitectActive(roleAllowed:boolean,status:string,descriptor:unknown):boolean {
  if(!roleAllowed||status!=='saved'||!descriptor||typeof descriptor!=='object'||Array.isArray(descriptor))return false;
  const d=descriptor as {kind?:unknown;id?:unknown};
  return Object.keys(d).length===2&&d.kind==='outfit'&&d.id===OWNER_ARCHITECT_ID;
}
